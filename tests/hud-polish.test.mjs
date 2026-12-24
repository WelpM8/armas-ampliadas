import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Pulido del HUD (1.68): daño fijo, unidades en español, ficha con alcance/manos/crítico, nombres en casillas (ajuste
// de BG3), riel equilibrado.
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

const { damageFormula, rangeText, hudModel, bg3BarHTML, hudHTML, weaponDetailsHTML } = await importScript("apps/hud.mjs");
const { byId } = await importScript("data/catalog.mjs");
const { buildItem } = await importScript("build.mjs");

const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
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

// 1. Fórmula de daño: dados, dados + fijo, daño fijo (pistola de bolsillo: 2), 1d1 (cerbatana: 1), fórmula propia.
assert.equal(damageFormula({ number: 1, denomination: 8 }), "1d8");
assert.equal(damageFormula({ number: 2, denomination: 6, bonus: "1" }), "2d6 + 1");
assert.equal(damageFormula({ number: null, denomination: 0, bonus: "2" }), "2", "daño fijo");
assert.equal(damageFormula({ number: 1, denomination: 1, bonus: "" }), "1", "1d1 es 1");
assert.equal(damageFormula({ number: 1, denomination: 4, custom: { enabled: true, formula: "1d4 + @mod" } }), "1d4 + @mod");
assert.equal(damageFormula({ number: null, denomination: 0, bonus: "" }), "", "sin daño");
assert.equal(damageFormula(null), "");

// 2. Alcance con unidades en español («pies»), y sin unidad inventada para otras.
assert.equal(rangeText({ value: 20, long: 60, units: "ft" }), "20/60 pies");
assert.equal(rangeText({ value: 30, units: "ft" }), "30 pies");
assert.equal(rangeText({ value: 9, long: 18, units: "m" }), "9/18 m");
assert.equal(rangeText({ value: null, units: "ft" }), "");

// 3. El modelo, el panel y los detalles muestran el daño fijo y las unidades.
const pistol = makeItem(buildItem(byId("ll-coat-pistol")), { id: "pistol", system: { equipped: true } });
const blowgun = makeItem(buildItem(byId("blowgun")), { id: "blow", system: { equipped: false } });
const sword = makeItem(buildItem(byId("longsword")), { id: "sword", system: { equipped: true } });
const great = makeItem(buildItem(byId("greatsword")), { id: "great", system: { equipped: false } });
const actor = mkActor([pistol, blowgun, sword, great]);
const m = hudModel(actor);
const mp = m.weapons.find(w => w.id === "pistol");
assert.match(mp.damage, /^2 /, "la pistola de bolsillo hace 2 de daño");
assert.match(mp.damage, /20\/60 pies/);
assert.doesNotMatch(mp.damage, /\bft\b/);
assert.match(m.unequipped.find(u => u.id === "blow").damage, /^1 /, "la cerbatana hace 1, no 1d1");
assert.match(hudHTML(m), /2 [^<]*20\/60 pies/);
const det = weaponDetailsHTML(actor, pistol);
assert.match(det, /<strong>2 [^<]+<\/strong>/, "detalles: daño fijo");
assert.match(det, /20\/60 pies/);

// 4. Ficha de BG3: alcance, manos y crítico en su línea; el daño sin el alcance pegado.
const bar = bg3BarHTML(m);
const tips = [...bar.matchAll(/data-aa-hud="attack"[^>]*data-tooltip="([^"]*)"/g)].map(x => unesc(x[1]));
const pTip = tips.find(t => t.includes("Pistola") || t.includes("pistol")) ?? tips[0];
assert.match(pTip, /Alcance:<\/strong> <span class="bg3-tt-stat-value">20\/60 pies/);
assert.match(pTip, /Hud\.CardDamage:<\/strong> <span class="bg3-tt-stat-value">2 [^<·]+<\/span>/, "el daño va sin el alcance");
assert.match(pTip, /Manos:<\/strong> <span class="bg3-tt-stat-value">1</);
const sTip = tips.find(t => /Hud\.HandsVer/.test(t));
assert.ok(sTip, "la espada larga (versátil) dice que va a una o dos manos");
// El arsenal enseña también el ataque y las manos del arma guardada (para decidir el cambio).
const pop = bg3BarHTML({ ...m, weapons: [] });
const gTip = unesc(pop.match(/data-item="great"[^>]*data-tooltip="([^"]*)"/)[1]);
assert.match(gTip, /Hud\.CardAttack:<\/strong> <span class="bg3-tt-stat-value">\+5/);
assert.match(gTip, /Manos:<\/strong> <span class="bg3-tt-stat-value">2</);
// Crítico ampliado en la ficha (afilada: 19–20).
{
  const keen = makeItem(buildItem(byId("longsword")), { id: "keen", system: { equipped: true } });
  keen.system.properties.add("aaKeen");
  const a2 = mkActor([keen]);
  const t = unesc(bg3BarHTML(hudModel(a2)).match(/data-aa-hud="attack"[^>]*data-tooltip="([^"]*)"/)[1]);
  assert.match(t, /Crítico:<\/strong> <span class="bg3-tt-stat-value">[^<]*19–20/);
}

// 5. Nombres en las casillas (los muestra el CSS sólo si BG3 tiene «Mostrar nombres» activado).
assert.match(bar, /<span class="aa-bg3-slot-name(?: is-long)?">[^<]+<\/span>/);
const pistolCell = bar.match(/<button[^>]*data-aa-hud="attack"[^>]*data-item="pistol"[^>]*>[\s\S]*?<\/button>/)[0];
assert.match(pistolCell, /aa-bg3-slot-name is-long">Pistola de bolsillo del Gremio</);
assert.match(pop, /aa-bg3-slot-name">Mandoble</, "también en el arsenal");

// 6. Riel: con 7 botones, dos filas de 4 (no una fila suelta de 1); con 4 o menos, las 2 columnas de siempre.
const many = { ...m, intoxication: { level: 1, summary: "x" }, addictions: { count: 1, list: "y" }, oils: [{ id: "o" }] };
const railCols = (html) => Number(html.match(/aa-bg3-rail-btns"(?: style="--aa-rail-cols:(\d+)")?/)[1] ?? 2);
const nBtns = (html) => (html.match(/<div class="aa-bg3-rail-btns"[^>]*>([\s\S]*?)<\/div><\/div>/)[1].match(/class="aa-bg3-mini-btn/g) ?? []).length;
const hMany = bg3BarHTML(many);
const n = nBtns(hMany), cols = railCols(hMany);
assert.ok(n >= 7, `muchos botones (${n})`);
assert.ok(Math.ceil(n / cols) <= 2 || n % cols === 0 || n % cols >= cols - 1, `sin un botón suelto en la última fila (${n} en ${cols} columnas)`);
assert.equal(railCols(bg3BarHTML({ ...m, unequipped: [], oils: [] })), 2);

// 7. Panel sin BG3 (1.69): la imagen del arma lleva la misma ficha (HTML de Foundry: data-tooltip-html), con su clase
// para el estilo propio; el arsenal del panel también.
{
  const panel = hudHTML(m);
  const img = panel.match(/<img class="aa-hud-img"[^>]*data-item="pistol"[^>]*>/)?.[0] ?? "";
  assert.match(img, /data-tooltip-html="/, "ficha HTML en la imagen");
  assert.match(img, /data-tooltip-class="aa-tt-tooltip"/);
  const card = unesc(img.match(/data-tooltip-html="([^"]*)"/)[1]);
  assert.match(card, /class="dnd5e2 bg3-tt-card aa-tt aa-tt-core"/);
  assert.match(card, /Alcance:<\/strong> <span class="bg3-tt-stat-value">20\/60 pies/);
  assert.match(card, /Hud\.PanelCardHint/, "ayuda del panel: clic abre la ficha, clic derecho los detalles");
  assert.doesNotMatch(img, / data-tooltip="/, "sin el tooltip de texto a la vez");
  // Arsenal del panel abierto: cada fila con su ficha.
  const { hudAction } = await importScript("apps/hud.mjs");
  await hudAction(actor, "toggleArsenal");
  const ars = hudHTML(hudModel(actor));
  await hudAction(actor, "toggleArsenal");
  const row = ars.match(/<div class="aa-hud-arsenal-row"[^>]*>\s*<img[^>]*>/)?.[0] ?? "";
  assert.match(row, /data-tooltip-html="[^"]*aa-tt-core/, "el arsenal del panel también enseña la ficha");
}

// 8. Barra de BG3 con desplazamiento (1.69.1): las casillas de las armas van en una franja que se desplaza a lo ancho
// cuando no caben; el relleno de casillas vacías queda fuera de ella.
{
  const bar = bg3BarHTML(m);
  const sc = bar.indexOf('<div class="aa-bg3-scroll"'), fill = bar.indexOf('class="aa-bg3-fill"'), grp = bar.indexOf('class="aa-bg3-group"');
  assert.ok(sc > -1, "franja desplazable");
  assert.ok(sc < grp && grp < fill, "las armas dentro, el relleno después");
  assert.match(bar, /<div class="aa-bg3-scroll"[^>]*tabindex="-1"/, "se puede desplazar también con la rueda");
}

console.log("hud-polish: ok");

// cleanOil preserva propiedad mgc cuando el arma tiene flags.enchanted
{
  const enchSword = {
    id: "itEnchOil",
    name: "Espada encantada con aceite",
    type: "weapon",
    system: { properties: new Set(["mgc"]) },
    flags: { "armas-ampliadas": { enchanted: "aaBlessed", coatedOil: { name: "Aceite", addedMgc: true } } },
    update: async (patch) => {
      if (patch["system.properties"]) enchSword.system.properties = new Set(patch["system.properties"]);
      for (const k of Object.keys(patch)) {
        if (k.includes("-=coatedOil") || patch[k]?.constructor?.name === "ForcedDeletion") delete enchSword.flags["armas-ampliadas"].coatedOil;
      }
    }
  };
  const { hudAction } = await import("../scripts/apps/hud.mjs");
  const actorMock = { items: [enchSword] };
  await hudAction(actorMock, "cleanOil", { item: enchSword.id });
  assert.equal(enchSword.system.properties.has("mgc"), true, "cleanOil conserva mgc cuando el arma tiene flags.enchanted");
}
