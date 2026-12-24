// Ventajas y desventajas de pociones, drogas, hierbas, materiales, armaduras y borrachera: se leen los efectos como lo
// hacen dnd5e 6, Midi-QOL 14.7 y AC5E 14, y cada uno tiene que tocar solo las tiradas que dice.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
Object.assign(globalThis, {
  Hooks: { on() {}, once() {}, callAll() {} },
  CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } },
  ChatMessage: { create: async (d) => d, getSpeaker: () => ({}) }, ui: { notifications: { warn() {}, info() {}, error() {} } }, canvas: {},
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id", mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, DialogV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  game: { release: { generation: 14 }, time: { worldTime: 0 }, user: { isGM: true, targets: new Set() }, settings: { get: () => false }, modules: { get: () => null },
    i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (_, a) => d[a] ?? "") } }
});
const { buildGear, buildItem } = await imp("build.mjs");
const { GEAR } = await imp("data/gear.mjs");
const { CATALOG } = await imp("data/catalog.mjs");
const { itemDocs } = await imp("herbolario/items-pack.mjs");
const { HERB_EFFECT_SPECS } = await imp("herbolario/data/hamund-effects.mjs");
const { intoxicationEffectChanges } = await imp("engine/intoxication.mjs");
const R = await imp("roll-modes.mjs");

/* ---------- cómo lee cada uno ---------- */
const AB = ["str", "dex", "con", "int", "wis", "cha"];
const SKILLS = { ste: "dex", prc: "wis", ath: "str", sur: "wis", ins: "wis", per: "cha", itm: "cha", prf: "cha", ani: "wis", dec: "cha", arc: "int" };
const ROLLS = [
  ...AB.map(a => ({ id: `save:${a}`, hook: "save", ability: a, native: [`abilities.${a}.save.roll`, "rolls.ability.save"] })),
  { id: "concentration", hook: "save", ability: "con", conc: true, native: ["abilities.con.save.roll", "rolls.ability.save", "attributes.concentration.roll"] },
  ...AB.map(a => ({ id: `check:${a}`, hook: "check", ability: a, native: [`abilities.${a}.check.roll`, "rolls.ability.check"] })),
  ...Object.entries(SKILLS).map(([s, a]) => ({ id: `skill:${s}`, hook: "check", ability: a, skill: s, native: [`abilities.${a}.check.roll`, "rolls.ability.check", "rolls.ability.skill", `skills.${s}.roll`] })),
  { id: "init", hook: "check", ability: "dex", init: true, native: ["abilities.dex.check.roll", "attributes.init.roll", "rolls.ability.check"] },
  { id: "attack", hook: "attack", ability: "str", native: ["abilities.str.attack.roll", "rolls.attack", "rolls.attack.mwak"] }
];
const sandbox = (ctx) => new Proxy(ctx, { has: () => true, get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : false) });
export function readRoll(changes, roll, scene = {}) {
  const out = { adv: false, dis: false };
  const put = (adv) => { out[adv ? "adv" : "dis"] = true; };
  for (const { key, value, type } of changes) {
    if (roll.native.some(n => key === `system.${n}.mode`)) { if (type === "override" && String(value) === "0") return { adv: false, dis: false }; put(Number(value) > 0); }
    if (/^flags\.(ac5e|automated-conditions-5e)\./.test(key) && /advantage/.test(key)) {
      const kind = key.includes(roll.hook) || key.includes("all") || (roll.skill && key.includes("skill")) || (roll.conc && key.includes("conc")) || (roll.init && key.includes("init"));
      const ctx = { ability: { [roll.ability]: true }, skill: roll.skill ? { [roll.skill]: true } : {}, item: {}, activity: {}, rollingActor: {}, opponentActor: {}, riderStatuses: {}, ...scene };
      if (kind && (/^(1|true)$/.test(value) || new Function("s", `with (s) { return !!(${value}); }`)(sandbox(ctx)))) put(!key.includes("disadvantage"));
    }
  }
  return out;
}
const touched = (changes, scene) => ROLLS.map(r => [r.id, readRoll(changes, r, scene)]).filter(([, o]) => o.adv || o.dis).map(([id, o]) => `${id}${o.adv && o.dis ? "±" : o.adv ? "+" : "-"}`).sort();
const only = (changes, want, scene) => assert.deepEqual(touched(changes, scene), [...want].sort());

/* ---------- todo lo que construye el módulo ---------- */
const effects = [];
for (const g of GEAR) for (const e of buildGear(g)?.effects ?? []) effects.push([`equipo ${g.id}`, e.changes ?? []]);
for (const c of CATALOG) for (const e of buildItem(c)?.effects ?? []) effects.push([`catálogo ${c.id}`, e.changes ?? []]);
for (const d of itemDocs()) for (const e of d.effects ?? []) effects.push([`herbolario ${d.name}`, e.changes ?? []]);
for (const [id, s] of Object.entries(HERB_EFFECT_SPECS)) effects.push([`hierba ${id}`, s.changes({ system: { attributes: { ac: { value: 10 } } } })]);
for (let n = 1; n <= 10; n++) effects.push([`intoxicación ${n}`, intoxicationEffectChanges(n, { system: { details: { level: 5 } } })]);
assert.ok(effects.length > 200, `${effects.length} efectos`);

// 1. Ninguna clave que Midi-QOL o AC5E ya no lean, ni campos que dnd5e no tenga.
const DEAD = /^flags\.ac5e\.|^flags\.midi-qol\.(dis)?advantage\.(?!tool\.)|^flags\.midi-qol\.no(Dis)?[aA]dvantage$|^flags\.dnd5e\.(initiative|concentration)|weaponBypass|amount\.all$/;
for (const [who, changes] of effects) for (const c of changes) {
  assert.doesNotMatch(c.key, DEAD, who);
  if (/mode$/.test(c.key)) assert.match(c.key, /^system\.(rolls\.(attack(\.[mr][ws]ak)?|ability\.(save|check|skill))|abilities\.\w{3}\.(save|check|attack)\.roll|skills\.\w{3}\.roll|attributes\.(init|concentration|death)\.roll)\.mode$/, who);
  assert.equal(R.modernRollChanges([c]), null, `${who}: ${c.key} ya está al día`);
  if (/OverTime/.test(c.key)) assert.doesNotMatch(c.value, /tempHP/, who);
}

// 2. Cada una toca lo que dice su texto y nada más.
const gear = (id) => buildGear(GEAR.find(g => g.id === id)).effects.flatMap(e => e.changes);
const herb = (id) => HERB_EFFECT_SPECS[id].changes({});
only(gear("coca-leaf"), ["save:con+", "concentration+"]);
only(gear("bee-gee"), ["skill:prc+"]);
only(gear("cannabis"), ["save:int-", "check:int-", "skill:arc-"]);
only(gear("poppy"), ["init-"]);
only(gear("mandrake-root"), [...AB.flatMap(a => [`check:${a}-`, `save:${a}-`]), "concentration-", ...Object.keys(SKILLS).map(s => `skill:${s}-`), "init-"]);
only(herb("flumphFungi"), ["skill:ins+"]);
only(herb("numbingBush"), ["save:dex-", "check:dex-", "skill:ste-", "init-"]);
only(herb("hmAllnight"), ROLLS.filter(r => r.hook !== "attack").map(r => `${r.id}-`));
only(herb("twiceBlessedClover"), ROLLS.map(r => `${r.id}+`));
only([...herb("heartstopperWeed"), ...R.rollMode("save:dex", "adv")], [], {});

// 3. Las condicionales, solo cuando toca.
only(gear("shadow-oil"), []);
only(gear("shadow-oil"), ["skill:ste+"], { rollingActor: { lightLevel: { dim: true } } });
only(gear("shadow-oil"), ["skill:ste+"], { rollingActor: { lightLevel: { darkness: true } } });
only(gear("shadow-oil"), [], { rollingActor: { lightLevel: { bright: true } } });
only(gear("bluestone"), []);
only(gear("bluestone"), [...AB.map(a => `save:${a}+`), "concentration+"], { riderStatuses: { poisoned: true } });
only(gear("armor-insulation-foam"), ["save:con+", "concentration+"], { item: { name: "Cone of Cold" } });
only(gear("armor-insulation-foam"), [], { item: { name: "Fireball" } });

// 4. Los ya repartidos se convierten a lo mismo que los nuevos, sin repetir.
const old = (key, value = "1") => ({ key, type: "override", value, priority: null });
assert.deepEqual(R.modernRollChanges([old("flags.midi-qol.advantage.ability.save.con"), old("flags.ac5e.advantage.ability.save.con")]), R.rollMode("save:con", "adv"));
assert.deepEqual(R.modernRollChanges([old("flags.ac5e.disadvantage.initiative"), old("flags.dnd5e.initiativeDisadv")]), R.rollMode("init", "dis"));
assert.deepEqual(R.modernRollChanges([old("flags.ac5e.advantage.skill.ste", "dimLight || darkness")]), [R.rollWhen("skill:ste", "adv", R.WHEN.dark)]);
assert.deepEqual(R.modernRollChanges([old("flags.ac5e.advantage.save.all", "statuses?.poisoned || item?.system?.type?.value === 'poison'")]), [R.rollWhen("save:all", "adv", R.WHEN.poison)]);
assert.equal(R.modernRollChanges([{ key: "system.attributes.ac.bonus", type: "add", value: "1" }]), null);
{
  const calls = [];
  const eff = (id, key, flags) => ({ id, flags, _source: { system: { changes: [old(key)] } } });
  const actor = { name: "Ana", effects: [eff("a", "flags.ac5e.advantage.skill.prc", { "armas-ampliadas": {} }), eff("b", "flags.ac5e.advantage.skill.prc", {})], items: [], updateEmbeddedDocuments: async (_t, u) => calls.push(...u) };
  game.actors = [actor]; game.items = []; game.scenes = [];
  assert.equal(await R.migrateRollModes((e) => !!e.flags["armas-ampliadas"]), 1);
  assert.deepEqual(calls, [{ _id: "a", "system.changes": R.rollMode("skill:prc", "adv") }], "solo los nuestros");
}
// 5. Borrachera: la competencia perdida llega a la tirada (dnd5e la monta después y respeta `rolls[0].data`).
{
  const hooks = {};
  globalThis.Hooks.on = (n, f) => { hooks[n] = f; };
  const { registerIntoxication } = await imp("engine/intoxication.mjs");
  registerIntoxication();
  const drunk = (level) => ({ getFlag: (_m, k) => (k === "intoxication" ? { points: level } : undefined), flags: {} });
  const cfg = (level, skill) => { const c = { subject: drunk(level), skill, rolls: [{ options: {} }] }; hooks["dnd5e.preRollSkill"](c); return c.rolls[0].data?.prof; };
  assert.deepEqual([cfg(1, "per"), cfg(1, "prc"), cfg(2, "prc"), cfg(4, "ath"), cfg(5, "ath")], [0, undefined, 0, undefined, 0]);
}
// 6. El mismo archivo en Expedición por Chult.
const twin = path.resolve(ROOT, "../expedici-n-chult/scripts/roll-modes.mjs");
if (fs.existsSync(twin)) assert.equal(fs.readFileSync(twin, "utf8"), fs.readFileSync(path.join(ROOT, "scripts/roll-modes.mjs"), "utf8"));
console.log(`ROLL_MODES_OK (${effects.length} efectos)`);
