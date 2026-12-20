import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPTS = path.join(ROOT, "scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const getPath = (obj, k) => k.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), obj);

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => d, getSpeaker: ({ actor } = {}) => ({ alias: actor?.name ?? "" }) };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] }, grid: null };
globalThis.foundry = {
  utils: {
    deepClone: (x) => structuredClone(x),
    escapeHTML: (s) => String(s ?? ""),
    randomID: () => "fixtest1",
    mergeObject: (t, s) => {
      const o = structuredClone(t);
      for (const [k, v] of Object.entries(s || {})) {
        o[k] = (v && typeof v === "object" && !Array.isArray(v) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k]))
          ? globalThis.foundry.utils.mergeObject(o[k], v)
          : structuredClone(v);
      }
      return o;
    }
  },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
globalThis.game = {
  release: { generation: 14 },
  time: { worldTime: 1000 },
  user: { isGM: true, targets: new Set() },
  settings: { get: () => false },
  i18n: {
    lang: "es",
    localize: (k) => getPath(es, k) ?? k,
    has: (k) => getPath(es, k) !== undefined,
    format: (k, d = {}) => String(getPath(es, k) ?? k).replace(/\{(\w+)\}/g, (_, a) => d[a] ?? "")
  }
};

const { MODULE_ID } = await importScript("constants.mjs");
// Firmas de los ganchos de dnd5e 6.x (2.5.3): el módulo debe leer los argumentos como los pasa dnd5e 6.1.2.
const { woundClosingHitDie } = await importScript("engine/damage.mjs");
const { sluggishInitiative } = await importScript("engine/attack.mjs");

// Cicatriza-heridas: dnd5e 6 llama dnd5e.preRollHitDieV2(config, dialog, message), con config.subject = actor y la
// fórmula en config.rolls[0].parts (Actor5e#rollHitDie). Antes el módulo esperaba (actor, config.formula) y no hacía nada.
{
  const armor = { system: { equipped: true, properties: new Set(["aaWoundClosing"]) }, flags: { [MODULE_ID]: { props: { aaWoundClosing: true } } } };
  const actor = { items: [armor] };
  const config = { subject: actor, rolls: [{ parts: ["max(0, 1d8 + @abilities.con.mod)"], data: {} }] };
  assert.equal(woundClosingHitDie(config, {}, {}), true, "con la armadura equipada, aplica");
  assert.deepEqual(config.rolls[0].parts, ["2 * (max(0, 1d8 + @abilities.con.mod))"], "duplica lo recuperado");
  const plain = { subject: { items: [] }, rolls: [{ parts: ["1d8"] }] };
  assert.equal(woundClosingHitDie(plain, {}, {}), false, "sin la propiedad, nada");
  assert.deepEqual(plain.rolls[0].parts, ["1d8"]);
  armor.system.equipped = false;
  const off = { subject: actor, rolls: [{ parts: ["1d8"] }] };
  assert.equal(woundClosingHitDie(off, {}, {}), false, "guardada en la mochila, nada");
  assert.equal(woundClosingHitDie(null), false, "sin configuración, no rompe");
}

// Lentitud (maldición de Nybor): dnd5e 6 llama dnd5e.preRollInitiative(actor, roll) con un D20Roll ya preparado.
// La desventaja se pone en roll.options.advantageMode y se vuelve a configurar la tirada; con ventaja, se anulan.
{
  const cursed = { items: [{ system: { equipped: true }, flags: { [MODULE_ID]: { nybor: [{ key: "cursedSluggish" }] } } }] };
  const mkRoll = (mode) => { const r = { constructor: { ADV_MODE: { NORMAL: 0, ADVANTAGE: 1, DISADVANTAGE: -1 } }, options: { advantageMode: mode }, reconfigured: 0 }; r.configureModifiers = () => { r.reconfigured++; }; return r; };
  const r1 = mkRoll(0);
  assert.equal(sluggishInitiative(cursed, r1), true);
  assert.equal(r1.options.advantageMode, -1, "desventaja en la iniciativa");
  assert.equal(r1.reconfigured, 1, "la tirada se vuelve a configurar");
  const r2 = mkRoll(1);
  sluggishInitiative(cursed, r2);
  assert.equal(r2.options.advantageMode, 0, "ventaja y desventaja se anulan");
  const r3 = mkRoll(0);
  assert.equal(sluggishInitiative({ items: [] }, r3), false, "sin la maldición, nada");
  assert.equal(r3.options.advantageMode, 0);
  assert.equal(sluggishInitiative(cursed, null), false, "sin tirada, no rompe");
}

// Los ganchos se registran con el nombre de dnd5e 6 (V2 para los Dados de Golpe).
{
  const dmg = fs.readFileSync(path.join(SCRIPTS, "engine/damage.mjs"), "utf8");
  assert.match(dmg, /Hooks\.on\("dnd5e\.preRollHitDieV2", woundClosingHitDie\)/);
  assert.doesNotMatch(dmg, /Hooks\.on\("dnd5e\.preRollHitDie",/, "sin el gancho antiguo (si no, duplicaría dos veces)");
  const atk = fs.readFileSync(path.join(SCRIPTS, "engine/attack.mjs"), "utf8");
  assert.match(atk, /Hooks\.on\("dnd5e\.preRollInitiative", sluggishInitiative\)/);
}
console.log("hooks-dnd5e6 OK");
