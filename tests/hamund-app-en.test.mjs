// La ventana del Herbolario en inglés (2.6.3): todas las pestañas sin texto en español.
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
const { herbItemData } = await imp("scripts/herbolario/data/hamund-herbs.mjs");
const { hmItemData } = await imp("scripts/herbolario/data/herbal-medicine.mjs");
const { mpIngredientItemData } = await imp("scripts/herbolario/data/medica-plantarum.mjs");
const { HamundApp } = await imp("scripts/herbolario/apps/hamund-app.mjs");
const actor = { id: "a1", name: "Kaelen", isOwner: true, type: "character", flags: {}, system: { currency: { gp: 120 }, abilities: {} }, getFlag: () => undefined };
actor.items = [herbItemData("nofallLeaves", 2), hmItemData("hmAntidoteKit"), mpIngredientItemData("kudzu", 3)].map((d, i) => ({ ...d, id: `i${i}`, system: { ...d.system, quantity: 2 } }));
actor.items.get = (id) => actor.items.find(i => i.id === id);
const app = new HamundApp();
app._visibleActors = () => [actor];
const text = (h) => h.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ");
for (const tab of ["forage", "use", "apothecary", "medica", "shop", "catalog"]) {
  app.tab = tab;
  const html = await app._renderHTML();
  const leftovers = text(html).match(/[^\s]*[áéíóúñ¿¡][^\s]*/g) ?? [];
  assert.deepEqual(leftovers, [], `${tab}: quedan palabras en español: ${leftovers.slice(0, 8).join(" ")}`);
  assert.doesNotMatch(text(html), /\b\d+ po\b|\busos\b/, `${tab}: monedas o usos en español`);
}
assert.equal(app.title, "Herbalism & Apothecary");
lang = "es";
app.tab = "catalog";
assert.match(await app._renderHTML(), /Hojas antihundimiento/, "en español, como siempre");
assert.equal(app.title, LANG.es["AA.Herbal.WindowTitle"]);
console.log("hamund-app-en OK");
