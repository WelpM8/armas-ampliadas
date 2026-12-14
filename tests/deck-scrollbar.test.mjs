import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 1.73.2: barra de desplazamiento propia bajo las armas de la barra de BG3. La nativa no se veía en Foundry (barras
// superpuestas de Windows/Electron): cuando las armas no caben, una barra siempre visible que se arrastra o se pulsa.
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
  i18n: { lang: "es", localize: (k) => ES[k] ?? k, format: (k, d) => `${ES[k] ?? k}:${JSON.stringify(d)}` }
};

const { hudModel, bg3BarHTML } = await importScript("apps/hud.mjs");
const { byId } = await importScript("data/catalog.mjs");
const { buildItem } = await importScript("build.mjs");

function makeItem(doc, extra = {}) {
  const it = structuredClone(doc);
  Object.assign(it.system, extra.system ?? {});
  it.id = extra.id; it.flags ??= {};
  it.system.properties = new Set(it.system.properties ?? []);
  it.system.activities = new Map(Object.entries(it.system.activities ?? {}));
  it.getFlag = () => undefined;
  return it;
}
function mkActor(items) {
  const a = { id: "pj", name: "PJ", items, flags: {}, isOwner: true,
    system: { abilities: { str: { mod: 3 }, dex: { mod: 2 } }, attributes: { prof: 2, ac: { value: 15 } } } };
  a.getFlag = () => undefined;
  for (const i of items) { i.actor = a; i.parent = a; }
  return a;
}
const { syncDeckBar, deckBarScrollTo } = await importScript("apps/hud.mjs");

// 1. El HTML lleva la barra (oculta hasta saber si hace falta) y la franja tiene id para aria-controls.
const items = ["arming-sword", "longbow", "ll-coat-pistol"].map((id, k) => makeItem(buildItem(byId(id)), { id: `w${k}`, system: { equipped: true } }));
const bar = bg3BarHTML(hudModel(mkActor(items)));
assert.match(bar, /<div class="aa-bg3-scroll" id="aa-bg3-scroll"/);
assert.match(bar, /<div class="aa-bg3-hbar" role="scrollbar" aria-controls="aa-bg3-scroll" aria-orientation="horizontal"[^>]*hidden>/);
assert.match(bar, /<div class="aa-bg3-hbar-thumb"><\/div>/);
assert.doesNotMatch(bg3BarHTML(hudModel(mkActor([]))), /aa-bg3-hbar/, "sin armas, sin barra");

// Un DOM mínimo para la barra: franja, rejilla, barra y su asa.
function mkDom({ scrollWidth, clientWidth, scrollLeft = 0, offsetLeft = 0 }) {
  const cls = (set) => ({ toggle: (c, on) => (on ? set.add(c) : set.delete(c)), contains: (c) => set.has(c) });
  const thumb = { style: {} };
  const hbar = { hidden: true, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, querySelector: () => thumb };
  const sc = { scrollWidth, clientWidth, scrollLeft, offsetLeft };
  const gridCls = new Set();
  const grid = { classList: cls(gridCls), querySelector: (s) => (s === ".aa-bg3-scroll" ? sc : s === ".aa-bg3-hbar" ? hbar : null) };
  const root = { querySelector: (s) => (s === ".aa-bg3-grid" ? grid : null) };
  return { root, sc, hbar, thumb, gridCls };
}

// 2. Si todo cabe, la barra sigue oculta y la rejilla no reserva sitio.
let d = mkDom({ scrollWidth: 300, clientWidth: 300 });
syncDeckBar(d.root);
assert.equal(d.hbar.hidden, true);
assert.equal(d.gridCls.has("is-overflow"), false);

// 3. Si no cabe: barra visible, del ancho de la franja; asa proporcional (400/1000 de 400 = 160) y al principio.
d = mkDom({ scrollWidth: 1000, clientWidth: 400, offsetLeft: 12 });
syncDeckBar(d.root);
assert.equal(d.hbar.hidden, false);
assert.equal(d.gridCls.has("is-overflow"), true);
assert.equal(d.hbar.style.left, "12px");
assert.equal(d.hbar.style.width, "400px");
assert.equal(d.thumb.style.width, "160px");
assert.equal(d.thumb.style.transform, "translateX(0px)");
assert.equal(d.hbar.attrs["aria-valuenow"], "0");

// 4. Desplazada al final: el asa toca el borde derecho (400 − 160 = 240) y el valor es 100.
d.sc.scrollLeft = 600;
syncDeckBar(d.root);
assert.equal(d.thumb.style.transform, "translateX(240px)");
assert.equal(d.hbar.attrs["aria-valuenow"], "100");

// 5. Muchas armas: el asa nunca baja de 24 px para poder agarrarla.
d = mkDom({ scrollWidth: 20000, clientWidth: 400 });
syncDeckBar(d.root);
assert.equal(d.thumb.style.width, "24px");

// 6. Pulsar o arrastrar en la barra: la posición x (relativa a la barra) lleva el centro del asa ahí.
d = mkDom({ scrollWidth: 1000, clientWidth: 400 });
deckBarScrollTo(d.sc, 200, 400);          // centro de la barra → mitad del recorrido (600 / 2)
assert.equal(d.sc.scrollLeft, 300);
deckBarScrollTo(d.sc, 0, 400);
assert.equal(d.sc.scrollLeft, 0, "no baja de 0");
deckBarScrollTo(d.sc, 400, 400);
assert.equal(d.sc.scrollLeft, 600, "no pasa del final");

console.log("deck-scrollbar: OK");
