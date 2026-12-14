import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 1.71.4: cada objeto cita su libro de origen (los mods de Locked & Loaded y 3 kits orientales decían «Expanded Armoury»),
// y el kit de armero y el aceite de arma explican para qué sirven.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
globalThis.foundry = { applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: { escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => JSON.parse(JSON.stringify(x)), debounce: (f) => f, getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), setProperty() {}, randomID: () => "x" } };
globalThis.game = { i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  settings: { get: () => undefined }, release: { generation: 14 }, user: { isGM: true }, modules: { get: () => null } };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponIds: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.ui = { notifications: { info() {}, warn() {}, error() {} } };
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const { buildGear } = await imp("build.mjs");
const { GEAR } = await imp("data/gear.mjs");
const byId = (id) => GEAR.find(g => g.id === id);
const text = (doc) => doc.system.description.value.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&");
const sourceLine = (doc) => (doc.system.description.value.match(/<p class="aa-source">([\s\S]*?)<\/p>/)?.[1] ?? "").replace(/&amp;/g, "&");

assert.match(sourceLine(buildGear(byId("mod-bayonet"))), /Locked & Loaded/, "un mod de L&L cita Locked & Loaded");
assert.doesNotMatch(sourceLine(buildGear(byId("mod-bayonet"))), /Expanded Armoury/);
assert.match(sourceLine(buildGear(byId("kit-pop-out-knife"))), /Oriental/, "los kits orientales citan Oriental Campaigns");
for (const g of GEAR.filter(x => x.kind === "loot" && x.book === "lockedLoaded")) {
  assert.doesNotMatch(sourceLine(buildGear(g)), /Expanded Armoury/, `${g.id} no es de Expanded Armoury`);
}
const kit = text(buildGear(byId("ll-gunsmiths-kit")));
assert.match(kit, /Mantenimiento/, "el kit explica el mantenimiento");
assert.match(kit, /acoplar o quitar mods/, "el kit explica cuándo se acoplan los mods");
assert.match(text(buildGear(byId("ll-gun-oil"))), /fiabilidad al máximo/);
assert.doesNotMatch(text(buildGear(byId("mod-suppressor"))), /manitas o herrero/, "los mods no piden herramientas que el módulo no usa");

// 1.72.0, contra el libro de Locked & Loaded.
assert.match(kit, /CD 10/); assert.match(kit, /[Rr]eparar/, "las CD del kit son para reparar un arma rota o saboteada");
assert.match(kit, /modificador de Destreza/, "el mantenimiento cubre tantas armas como el modificador de Destreza");
assert.match(kit, /[Ss]abotear/);
const oil = text(buildGear(byId("ll-oil-peacemaker")));
assert.match(oil, /10 minutos/, "los aceites se aplican durante el mantenimiento o en 10 minutos con el kit");
assert.doesNotMatch(oil, /como acción/);
const pack = buildGear(byId("ll-gunners-pack"));
assert.match(text(pack), /farol/); assert.doesNotMatch(text(pack), /cuerda/, "el paquete de pistolero no lleva cuerda");
assert.equal(pack.system.weight.value, 39, "peso del paquete de pistolero con su contenido");
assert.match(text(buildGear(byId("mod-suppressor"))), /1 minuto/, "los mods se acoplan en 1 minuto o durante el mantenimiento");
// Las acciones de equipo con nombre propio lo usan (antes salían todas como «Usar»).
assert.equal(buildGear(byId("death-whistle")).system.activities.aaGearUse0000000.name, "Soplar el silbato");
assert.equal(buildGear(byId("ll-gunsmiths-kit")).system.activities.aaGearUse0000000.name, "Banco de armero");
console.log("descriptions: OK");
