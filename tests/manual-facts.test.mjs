/** El manual y el del Herbolario: sin marcas de formato a la vista, con las cifras de los datos y las novedades del HUD y del Herbolario. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (f) => import(pathToFileURL(path.join(ROOT, "scripts", f)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const get = (k) => k.split(".").reduce((o, p) => o?.[p], es);
globalThis.game = { i18n: { lang: "es", localize: k => get(k) ?? k, format: (k, d = {}) => String(get(k) ?? k).replace(/\{(\w+)\}/g, (_, x) => d[x] ?? ""), has: k => get(k) != null },
  modules: { get: () => null }, settings: { get: () => null }, packs: { get: () => null }, user: { isGM: true }, actors: [] };
globalThis.foundry = { utils: { deepClone: structuredClone, mergeObject: (a, b) => Object.assign(a, b), escapeHTML: s => String(s), debounce: f => f, setProperty() {}, getProperty() {} },
  applications: { api: { ApplicationV2: class {}, DialogV2: class {}, HandlebarsApplicationMixin: x => x } } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.CONFIG = {}; globalThis.ui = {}; globalThis.CONST = {};

const { manualDoc } = await imp("manual.mjs");
const { buildManualDoc } = await imp("herbolario/manual-pack.mjs");
const { HAMUND_HERBS, HAMUND_TABLES, HERB_BIOMES } = await imp("herbolario/data/hamund-herbs.mjs");
const { AMETHYST_FLORA_HERBS } = await imp("herbolario/data/amethyst-dragon-flora.mjs");
const { HERB_COATINGS } = await imp("herbolario/data/herb-coatings.mjs");
const { HERB_IDENTIFY_DC } = await imp("herbolario/hamund.mjs");

const plain = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const main = manualDoc().pages, herbal = buildManualDoc().pages;
const text = (pages, name) => { const p = pages.find(x => x.name.includes(name)); assert.ok(p, `falta la página «${name}»`); return plain(p.text.content); };

for (const p of [...main, ...herbal]) {
  const t = plain(p.text.content);
  assert.ok(!/\*\*|(^|\s)#{2,4} /.test(t), `${p.name}: formato sin convertir: ${t.match(/.{30}(\*\*|#{2,4} ).{30}/)?.[0]}`);
  assert.ok(!/undefined|\[object|NaN/.test(t), `${p.name}: ${t.match(/.{30}(undefined|\[object|NaN).{30}/)?.[0]}`);
  assert.ok(!/\b(vosotros|podáis|podéis|tenéis|queréis|lleváis)\b/.test(t) || p.name.includes("Objetos mágicos"), `${p.name}: «vosotros»`);
  assert.ok(p.text.content.length < 700_000, `${p.name}: página demasiado larga (${p.text.content.length})`);
}
const ids = main.map(p => p._id);
assert.equal(new Set(ids).size, ids.length, "ids de página únicos");
// Todas las páginas están en el índice, y sus enlaces llevan a páginas que existen.
const intro = main[0].text.content;
for (const [, id] of main.map(p => p.text.content).join("").matchAll(/@UUID\[\.([A-Za-z0-9]{16})\]/g)) assert.ok(ids.includes(id), `enlace roto a ${id}`);
for (const p of main.slice(1)) assert.ok(intro.includes(p._id), `el índice no enlaza «${p.name}»`);

const hud = text(main, "Panel de armas");
for (const s of ["Identificar hierbas", "Recubrir", "cargas"]) assert.ok(hud.includes(s), `HUD: falta «${s}»`);
const tools = text(main, "Herramientas, ajustes");
for (const s of Object.values(es.AA.Settings).filter(x => x?.Name)) assert.ok(tools.includes(s.Name), `ajustes: falta «${s.Name}»`);
assert.ok(tools.includes(es.AA.Diag.Title) && tools.includes(es.AA.Update.RefreshHerbsBtn));

const all = HAMUND_HERBS.length + AMETHYST_FLORA_HERBS.length;
const guide = text(herbal, "Guía rápida"), find = text(herbal, "Forrajeo");
assert.ok(guide.includes(`${HAMUND_HERBS.length} hierbas`) && text(main, "Herbolario, Flora").includes(`${all} `));
assert.ok(find.includes(`${HAMUND_TABLES.barovia.common.length} comunes y ${HAMUND_TABLES.barovia.rare.length} raras`) && HERB_BIOMES.includes("barovia"));
const ident = text(herbal, "Identificar");
for (const dc of Object.values(HERB_IDENTIFY_DC)) assert.ok(ident.includes(String(dc)), `CD ${dc} de identificar`);
assert.ok(ident.includes(`${Object.keys(HERB_COATINGS).length} hierbas`));
for (const s of Object.values(es.AA.Herbal.Setting).filter(x => x?.Name)) assert.ok(guide.includes(s.Name), `ajustes del Herbolario: falta «${s.Name}»`);
for (const bad of [/\b247 hierbas/, /\b271\b/, /439 entradas/, /\(v1\.\d/]) for (const p of [...main, ...herbal]) assert.ok(!bad.test(plain(p.text.content)), `${p.name}: queda ${bad}`);
console.log("manual-facts OK");
