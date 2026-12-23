// Herbolario 2.6.4: como en la Tienda de armas, las filas no llevan resumen; al pulsar el nombre se despliega la ficha
// completa (la misma del compendio) y el botón del libro abre el objeto del compendio.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const LANG = { es: flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8"))), en: flat(JSON.parse(readFileSync(path.join(ROOT, "lang/en.json"), "utf8"))) };
let lang = "en";
globalThis.foundry = {
  applications: { api: { ApplicationV2: class { constructor(o = {}) { this.options = o; } render() { return this; } }, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: { escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => structuredClone(x), debounce: (f) => f, getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), randomID: () => "x" }
};
globalThis.game = {
  i18n: { get lang() { return lang; }, has: (k) => k in LANG[lang], localize: (k) => LANG[lang][k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), LANG[lang][k] ?? k) },
  settings: { get: (m, k) => (k === "requireHerbIdentification" ? true : undefined), set: async () => {}, register() {}, registerMenu() {} },
  user: { isGM: true, id: "gm" }, modules: { get: () => null }, packs: { get: () => null }, release: { generation: 14 }, time: { worldTime: 0 }
};
globalThis.ui = { notifications: { info() {}, warn() {} } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.CONFIG = { DND5E: {} };

const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const { hamundHerbDocs, amethystFloraDocs, herbalMedicineDocs, mpPotionDocs, mpIngredientDocs, herbalCompendiumId, openHerbalSheet } = await imp("scripts/herbolario/items-pack.mjs");
const { herbItemData } = await imp("scripts/herbolario/data/hamund-herbs.mjs");
const { adFloraItemData } = await imp("scripts/herbolario/data/amethyst-dragon-flora.mjs");
const { hmItemData } = await imp("scripts/herbolario/data/herbal-medicine.mjs");
const { mpPotionItemData } = await imp("scripts/herbolario/data/medica-plantarum.mjs");
const { HamundApp } = await imp("scripts/herbolario/apps/hamund-app.mjs");

// 1. Ids del compendio: una sola fuente para el compendio y la ventana.
const idOf = (docs, flag, key, value) => docs.find(d => d.flags["armas-ampliadas"][flag] === value || d[key] === value)?._id;
assert.equal(herbalCompendiumId("herb", "nofallLeaves"), idOf(hamundHerbDocs(), "hamundHerb", null, "nofallLeaves"));
assert.equal(herbalCompendiumId("herb", "ad_hellPepper"), idOf(amethystFloraDocs(), "hamundHerb", null, "ad_hellPepper"));
assert.equal(herbalCompendiumId("hm", "hmTrollOil"), idOf(herbalMedicineDocs(), "herbalMed", null, "hmTrollOil"));
assert.equal(herbalCompendiumId("mp", "mpHaste"), idOf(mpPotionDocs(), "mpPotion", null, "mpHaste"));
assert.equal(herbalCompendiumId("mpIng", "kudzu"), idOf(mpIngredientDocs(), "mpIngredient", null, "kudzu"));
assert.equal(herbalCompendiumId("herb", "noExiste"), null);

// 2. Abrir desde el compendio.
let opened = null;
game.packs = { get: (k) => (k === "armas-ampliadas.herbolario" ? { getDocument: async (id) => ({ id, sheet: { render: (f) => { opened = { id, f }; } } }) } : null) };
assert.equal(await openHerbalSheet("herb", "nofallLeaves"), true);
assert.deepEqual(opened, { id: herbalCompendiumId("herb", "nofallLeaves"), f: { force: true } });
game.packs = { get: () => null };
assert.equal(await openHerbalSheet("herb", "nofallLeaves"), false, "sin compendio no revienta");

// 3. Filas sin resumen y con sus dos botones; la ficha desplegada es la del compendio.
const actor = { id: "a1", name: "Kaelen", isOwner: true, type: "character", flags: {}, system: { currency: { gp: 120 }, abilities: {} }, getFlag: () => undefined, items: [] };
actor.items.get = () => null;
const app = new HamundApp();
app._visibleActors = () => [actor];
for (const l of ["en", "es"]) {
  lang = l;
  for (const tab of ["catalog", "shop"]) {
    app.tab = tab; app.search = "nofall"; app.inspect = null;
    let html = await app._renderHTML();
    assert.doesNotMatch(html, /exp-hamund-more/, `${l}/${tab}: ya no hay «Leer completo» con resumen`);
    assert.match(html, /data-action="inspectHerb" data-kind="herb" data-id="nofallLeaves"[^>]*aria-expanded="false"/, `${l}/${tab}: el nombre despliega`);
    assert.match(html, /data-action="openHerbSheet" data-kind="herb" data-id="nofallLeaves"/, `${l}/${tab}: botón del compendio`);
    assert.ok(!html.includes(herbItemData("nofallLeaves").system.description.value), "cerrada no muestra la ficha");
    app.inspect = "herb:nofallLeaves";
    html = await app._renderHTML();
    assert.ok(html.includes(herbItemData("nofallLeaves").system.description.value), `${l}/${tab}: desplegada muestra la ficha completa`);
    assert.match(html, /aria-expanded="true"/);
  }
  app.tab = "catalog"; app.search = "hell pepper"; app.inspect = "herb:ad_hellPepper";
  assert.ok((await app._renderHTML()).includes(adFloraItemData("ad_hellPepper").system.description.value), `${l}: flora de Amethyst Dragon`);
  app.tab = "apothecary"; app.search = ""; app.inspect = "hm:hmTrollOil";
  let html = await app._renderHTML();
  assert.doesNotMatch(html, /exp-hamund-more/);
  assert.ok(html.includes(hmItemData("hmTrollOil").system.description.value), `${l}: preparado de Herbal Medicine`);
  app.tab = "medica"; app.mpSearch = ""; app.inspect = "mp:mpHaste";
  html = await app._renderHTML();
  assert.ok(html.includes(mpPotionItemData("mpHaste", 1, { dcMod: 0 }).system.description.value), `${l}: fórmula de Medica Plantarum`);
  assert.match(html, /data-action="openHerbSheet" data-kind="mp" data-id="mpHaste"/);
}
// 4. Pestaña «Usar»: lo que lleva el personaje despliega su propia ficha; sin identificar no revela nada.
{
  lang = "en";
  const own = { ...herbItemData("nofallLeaves", 2), id: "i0", system: { ...herbItemData("nofallLeaves", 2).system, description: { value: "<p>Mi nota del DJ</p>" } } };
  let sheetOpened = false;
  own.sheet = { render: () => { sheetOpened = true; } };
  const hidden = { ...herbItemData("ghostLeaf", 1), id: "i1", name: "Unidentified herb (Rare)", system: { ...herbItemData("ghostLeaf", 1).system, identified: false } };
  hidden.flags["armas-ampliadas"].identified = false;
  actor.items.push(own, hidden);
  actor.items.get = (id) => actor.items.find(i => i.id === id);
  app.tab = "use"; app.inspect = null;
  let html = await app._renderHTML();
  assert.doesNotMatch(html, /exp-hamund-more/);
  assert.match(html, /data-action="inspectHerb" data-kind="own" data-id="i0"/);
  assert.doesNotMatch(html, /data-kind="own" data-id="i1"/, "una hierba sin identificar no se despliega");
  assert.doesNotMatch(html, /Ghost Leaf|ghostLeaf"/, "ni deja ver qué hierba es");
  app.inspect = "own:i0";
  html = await app._renderHTML();
  assert.match(html, /Mi nota del DJ/, "se ve la ficha del propio objeto (con lo que el DJ le haya cambiado)");
  app._selectedActor = () => actor;
  await HamundApp.DEFAULT_OPTIONS.actions.openHerbSheet.call(app, null, { dataset: { kind: "own", id: "i0" } });
  assert.ok(sheetOpened, "el libro abre la hoja del objeto del personaje");
  actor.items.splice(0);
}
// 5. Pulsar el nombre abre y cierra.
app.inspect = null;
await HamundApp.DEFAULT_OPTIONS.actions.inspectHerb.call(app, null, { dataset: { kind: "herb", id: "fanana" } });
assert.equal(app.inspect, "herb:fanana");
await HamundApp.DEFAULT_OPTIONS.actions.inspectHerb.call(app, null, { dataset: { kind: "herb", id: "fanana" } });
assert.equal(app.inspect, null);
console.log("hamund-app-inspect OK");
