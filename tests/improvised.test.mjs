// Arma improvisada (1.67): catálogo, reconstrucción con el constructor, aviso al DJ, ventana y paso previo al ataque.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
const settings = new Map();
globalThis.foundry = {
  applications: { api: { ApplicationV2: class { constructor(o = {}) { this.options = o; } render() { return this; } }, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => JSON.parse(JSON.stringify(x)), debounce: (f) => f,
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => { const ks = p.split("."), l = ks.pop(); let c = o; for (const k of ks) c = (c[k] ??= {}); c[l] = v; },
    randomID: () => Math.random().toString(36).slice(2, 18)
  }
};
globalThis.game = {
  i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  time: { worldTime: 1000 }, release: { generation: 14 },
  settings: { get: (m, k) => settings.get(k), set: async (m, k, v) => settings.set(k, v), register() {}, registerMenu() {} },
  user: { isGM: true, id: "gm" }, users: [], modules: { get: () => null }, packs: { get: () => null, contents: [] }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" },
  damageTypes: { bludgeoning: { label: "Contundente" }, piercing: { label: "Perforante" }, slashing: { label: "Cortante" }, fire: { label: "Fuego" }, cold: { label: "Frío" } } } };
globalThis.ChatMessage = { create: async () => ({}) };
globalThis.ui = { notifications: { info() {}, warn() {}, error() {} } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };

const { CATALOG } = await imp("data/catalog.mjs");
const { buildItem } = await imp("build.mjs");
const { equipmentPool } = await imp("loot.mjs");


// 1. En el catálogo: simple cuerpo a cuerpo, 1d4 contundente, gratis, con «Cambiar objeto improvisado», fuera del botín.
{
  const e = CATALOG.find(c => c.id === "improvised-weapon");
  assert.ok(e, "existe en el catálogo");
  assert.equal(e.category, "simpleM");
  assert.deepEqual([e.damage.number, e.damage.die, e.damage.types[0]], [1, 4, "bludgeoning"]);
  assert.equal(Number(e.cost?.value) || 0, 0, "sin coste (la tienda descarta lo que cuesta 0)");
  const built = buildItem(e);
  assert.equal(built.flags["armas-ampliadas"].id, "improvised-weapon");
  assert.equal(built.system.activities.aaImprovise000000?.type, "utility", "actividad para cambiar el objeto");
  assert.ok(!equipmentPool("legendary", "weapon").some(x => x.entry?.id === "improvised-weapon"), "fuera del botín");
  assert.ok(!equipmentPool("legendary", "all").some(x => x.entry?.id === "improvised-weapon"));
}

console.log("improvised: all assertions passed");
