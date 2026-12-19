// 2.4.8: Tiro fuerte (Grim Hollow) usaba una variable inexistente (`actor`) y rompía todo el daño del arma.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => d };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.foundry = {
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id123456" },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
globalThis.game = {
  release: { generation: 14 },
  user: { isGM: true, targets: new Set() },
  settings: { get: () => false },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k}:${JSON.stringify(d)}` }
};
const { onPreDamage } = await importScript("engine/damage.mjs");
const actor = { name: "Arquera", system: { abilities: { str: { mod: 3, value: 16 }, dex: { mod: 2, value: 14 } } }, items: [] };
const bow = { uuid: "Actor.a.Item.bow", name: "Arco de tiro fuerte", type: "weapon", actor, flags: {}, getFlag: () => null,
  system: { properties: new Set(["aaStrongDraw"]), damage: { base: { number: 1, denomination: 8, types: new Set(["piercing"]) } }, type: { value: "martialR" } } };
const cfg = { subject: { id: "dnd5eactivity000", item: bow, actor }, attackMode: "oneHanded",
  rolls: [{ base: true, parts: ["1d8", "@mod"], data: { mod: 2 }, options: { type: "piercing", types: ["piercing"] } }] };
onPreDamage(cfg);
assert.deepEqual(cfg.rolls[0].parts, ["1d8", "@mod", "2"], "Tiro fuerte: +1 + mitad del mod. de FUE (3 → +2)");
console.log("regressions-2-4: OK");
