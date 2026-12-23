// dnd5e 6 decide ventaja o desventaja antes de construir la tirada: la del arma se pone en `preRollAttack`, donde la
// cuentan dnd5e, Midi-QOL y AC5E. Antes solo salía escrito el motivo y se tiraba un dado.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (r) => import(pathToFileURL(path.join(root, "scripts", r)).href);
const hooks = {};
const on = (name, fn) => { (hooks[name] ??= []).push(fn); return hooks[name].length; };
Object.assign(globalThis, {
  Hooks: { on, once: on, callAll() {}, call: () => true },
  CONFIG: { DND5E: { weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" }, itemProperties: {}, damageTypes: {} } },
  ChatMessage: { create: async (d) => d, getSpeaker: () => ({}) },
  ui: { notifications: { warn() {}, info() {}, error() {} } },
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id" }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  game: { release: { generation: 14 }, user: { isGM: true, targets: new Set() }, settings: { get: () => false }, modules: { get: () => null }, time: { worldTime: 0 }, i18n: { lang: "es", localize: (k) => k, format: (k) => k } }
});
const { MODULE_ID } = await imp("constants.mjs");
const { registerAttack } = await imp("engine/attack.mjs");
await imp("engine/artillery.mjs");
registerAttack();
const fire = (name, ...args) => (hooks[name] ?? []).forEach(fn => fn(...args));

let n = 0;
function attack({ props = [], str = 16, type = "martialM", flags = {}, target = null, mode = "oneHanded", process = {}, options = {}, id = "act" }) {
  const actor = { name: "J", uuid: "Actor.a", system: { abilities: { str: { value: str, mod: 0 }, dex: { value: 10, mod: 0 } }, traits: { size: "med" }, attributes: {}, details: {} }, items: [], statuses: new Set(), effects: [], getFlag: () => null };
  const item = { uuid: `Item.${++n}`, id: `w${n}`, name: "Arma", type: "weapon", actor, flags: { [MODULE_ID]: flags }, getFlag: () => null, system: { properties: new Set(props), type: { value: type }, attackType: type.endsWith("R") ? "ranged" : "melee", range: { value: 80, long: 320 }, damage: { base: { number: 1, denomination: 8 } } } };
  if (props.includes("aaStrength")) item.flags[MODULE_ID].props = { aaStrength: 18 };
  game.user.targets = new Set(target ? [{ actor: target }] : []);
  return { subject: { id, item, actor }, attackMode: mode, rolls: [{ parts: ["@mod"], data: {}, options: { attackMode: mode, criticalSuccess: 20, ...options } }], ...process };
}
/** Lo que hace D20Roll.applyKeybindings de dnd5e 6 sin teclas pulsadas, y luego la construcción. */
function roll(process, app = null) {
  fire("dnd5e.preRollAttack", process);
  const r = process.rolls[0];
  const adv = !!(r.options.advantage || process.advantage), dis = !!(r.options.disadvantage || process.disadvantage);
  r.options.advantageMode = adv === dis ? 0 : adv ? 1 : -1;
  const built = structuredClone(r);
  if (app?.mode) built.options.attackMode = app.mode;
  fire("dnd5e.postBuildAttackRollConfig", process, built, 0, { app });
  return built;
}
const knight = { name: "Caballero", uuid: "Actor.k", system: { attributes: { ac: { value: 21 } }, details: { type: { value: "humanoid" } } }, items: [], effects: [], statuses: new Set() };

assert.equal(roll(attack({ props: ["aaArmorPiercing"], target: knight })).options.advantageMode, 1, "Perforante: con ventaja");
assert.equal(roll(attack({ props: ["aaArmorPiercing"] })).options.advantageMode, 0, "sin objetivo, normal");
assert.equal(roll(attack({ props: ["aaCompositeDraw"], str: 10, type: "martialR" })).options.advantageMode, -1, "sin la Fuerza que pide: con desventaja");
assert.equal(roll(attack({ props: ["aaArmorPiercing", "aaCompositeDraw"], str: 10, target: knight })).options.advantageMode, 0, "se anulan");
assert.equal(roll(attack({ props: ["aaArmorPiercing"], target: knight, process: { disadvantage: true } })).options.advantageMode, 0, "se anula con la desventaja de fuera");
assert.equal(roll(attack({ props: ["aaArmorPiercing"], target: knight })).parts.length, 1, "probar la tirada no añade nada");

// La ventana: el botón se corrige si el modo elegido cambia la ventaja; si no, no se toca lo que marquen otros módulos.
{
  const app = { options: { defaultButton: "deotro" } };
  roll(attack({ props: ["aaAdaptable"] }), app);
  assert.equal(app.options.defaultButton, "deotro");
  app.mode = "aaOpportunity";
  roll(attack({ props: ["aaAdaptable"] }), app);
  assert.equal(app.options.defaultButton, "advantage");
}

// Con Midi-QOL: queda en su recuento con el motivo, y A quemarropa quita solo la de tener un enemigo al lado.
const tracker = (sources) => {
  let count = sources.length, adv = 0;
  const t = {
    attribution: { DIS: Object.fromEntries(sources.map(s => [s, s])), ADV: {} }, legacyAttribution: new Set(sources.map(s => `DIS:${s}`)),
    disadvantage: { get get() { return { count, suppressed: false, override: false }; }, get isActive() { return count > 0 || undefined; }, restore: (s) => { count = s.count; }, add: (k, l) => { count++; t.attribution.DIS[k] = l; } },
    advantage: { get isActive() { return adv > 0 || undefined; }, add: (k, l) => { adv++; t.attribution.ADV[k] = l; } }
  };
  return t;
};
{
  const t = tracker([]);
  roll(attack({ props: ["aaArmorPiercing"], target: knight, process: { workflow: { attackRollModifierTracker: t } } }));
  assert.ok(t.advantage.isActive && t.attribution.ADV[`${MODULE_ID}.adv`], "Midi-QOL enseña el motivo");
}
{
  const t = tracker(["nearbyFoe"]);
  const p = attack({ props: ["aaPointBlank"], type: "martialR", process: { disadvantage: true, workflow: { attackRollModifierTracker: t } } });
  assert.equal(roll(p).options.advantageMode, 0, "A quemarropa: sin desventaja");
  assert.ok(!t.legacyAttribution.has("DIS:nearbyFoe"));
  const t2 = tracker(["nearbyFoe", "Hidden foe"]);
  assert.equal(roll(attack({ props: ["aaPointBlank"], type: "martialR", process: { disadvantage: true, workflow: { attackRollModifierTracker: t2 } } })).options.advantageMode, -1, "la de no verlo sigue");
  const t3 = tracker(["nearbyFoe"]);
  assert.equal(roll(attack({ props: ["aaPointBlank"], type: "martialM", process: { disadvantage: true, workflow: { attackRollModifierTracker: t3 } } })).options.advantageMode, -1, "solo armas a distancia");
}
console.log("ATTACK_SIDES_OK");
