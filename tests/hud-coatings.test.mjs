import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 2.7.12: los recubrimientos (aceite, hierba, veneno) se ven en el arma con su cuenta atrás, en la barra de BG3 y en
// el panel; y las armas con cargas propias enseñan cuántas les quedan.
const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

const ES = { "AA.Hud.UnitFt": "pies", "AA.Hud.CardRange": "Alcance", "AA.Hud.CardHands": "Manos", "AA.Hud.CardCrit": "Crítico", "AA.Hud.CardMastery": "Maestría" };
globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => d };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.foundry = {
  utils: { mergeObject: (a, b) => ({ ...a, ...b }), getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), debounce: (fn) => fn },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
globalThis.game = {
  release: { generation: 14 },
  user: { isGM: true, targets: new Set() },
  settings: { get: () => false },
  time: { worldTime: 100000 },
  i18n: { lang: "es", localize: (k) => ES[k] ?? k, format: (k, d) => `${ES[k] ?? k}:${JSON.stringify(d)}` }
};

const { hudModel, weaponCells, hudHTML, coatingsOf } = await importScript("apps/hud.mjs");
const { byId } = await importScript("data/catalog.mjs");
const { buildItem } = await importScript("build.mjs");
const M = "armas-ampliadas";
function makeItem(doc, extra = {}) {
  const it = structuredClone(doc);
  Object.assign(it.system, extra.system ?? {});
  it.id = extra.id; it.flags = { ...(it.flags ?? {}), [M]: { ...(it.flags?.[M] ?? {}), ...(extra.flags ?? {}) } };
  it.system.properties = new Set(it.system.properties ?? []);
  it.system.activities = new Map(Object.entries(it.system.activities ?? {}));
  it.getFlag = (ns, k) => it.flags?.[ns]?.[k];
  return it;
}
const now = 100000;
const sword = makeItem(buildItem(byId("longsword")), { id: "sword", system: { equipped: true }, flags: {
  coatedOil: { name: "Aceite del cazador", appliedWorldTime: now - 1800 },                       // quedan 30 min de 60
  herbCoating: { herb: "icestoneTrunk", name: "Tronco de piedra helada", appliedWorldTime: now - 3600, seconds: 4 * 3600, permanent: false, untilRest: false }, // 3 h de 4
  coatedPoison: { id: "drow-poison", name: "Veneno drow", dc: 13, ability: "con", hitsRemaining: 2 }
} });
const dagger = makeItem(buildItem(byId("dagger")), { id: "dagger", system: { equipped: true, uses: { max: 7, spent: 2, recovery: [] } } });
const actor = { id: "pj", name: "PJ", items: [sword, dagger], flags: {}, isOwner: true, system: { abilities: { str: { mod: 3 }, dex: { mod: 2 } }, attributes: { prof: 2, ac: { value: 15 } } } };
actor.getFlag = () => undefined;
for (const i of actor.items) { i.actor = actor; i.parent = actor; }

// 1. Lista de recubrimientos del arma: tipo, lo que queda (corto) y la fracción; el que antes se acaba, primero.
const c = coatingsOf(actor, sword);
assert.deepEqual(c.map(x => x.kind), ["oil", "herb", "poison"], "aceite (30 min), hierba (3 h), veneno (2 golpes)");
assert.equal(c[0].left, "30m"); assert.equal(c[0].frac, 0.5);
assert.equal(c[1].left, "3h"); assert.equal(c[1].frac, 0.75);
assert.equal(c[2].left, "×2"); assert.equal(c[2].frac, null);
assert.ok(c.every(x => x.name && x.icon && x.tip));
assert.deepEqual(coatingsOf(actor, dagger), []);
// Caducado: no sale.
const old = makeItem(buildItem(byId("longsword")), { id: "old", flags: { coatedOil: { name: "Viejo", appliedWorldTime: now - 4000 } } });
assert.deepEqual(coatingsOf(actor, old), []);

// 2. Barra de BG3: la casilla de ataque lleva el recubrimiento que antes se acaba, su tiempo y su barra, y «+2» si hay más.
const m = hudModel(actor);
const w = m.weapons.find(x => x.id === "sword");
const cell = weaponCells(w).find(x => /data-aa-hud="attack"/.test(x));
assert.match(cell, /class="aa-bg3-slot-coat is-oil" style="--v: 0.5"/);
assert.match(cell, /<em>30m<\/em>/);
assert.match(cell, /class="aa-bg3-slot-coat-more">\+2</);

// 3. Panel: fila de recubrimientos con cada uno, su tiempo y su barra; sin repetirlos en los estados.
const html = hudHTML(m);
const art = html.slice(html.indexOf('data-item="sword"'));
assert.match(art, /class="aa-hud-coats"/);
assert.equal((art.match(/class="aa-hud-coat is-(oil|herb|poison)"/g) ?? []).length, 3);
assert.ok(!/aa-hud-state good"[^>]*><i class="fa-solid fa-flask"/.test(art.slice(0, art.indexOf("</article>"))), "el aceite no sale otra vez como estado");

// 4. Cargas propias del arma (system.uses): en los estados y en la esquina de la casilla de ataque.
const wd = m.weapons.find(x => x.id === "dagger");
assert.ok(wd.states.some(s => s.key === "itemCharges" && s.rem === 5 && s.max === 7 && /ItemCharges/.test(s.label)), "estado: 5/7 cargas");
assert.match(weaponCells(wd).find(x => /data-aa-hud="attack"/.test(x)), /class="aa-bg3-slot-tr">5\/7</);
console.log("hud-coatings OK");
