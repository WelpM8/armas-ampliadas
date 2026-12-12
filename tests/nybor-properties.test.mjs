import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

const hooks = new Map();
globalThis.Hooks = {
  on(name, fn) {
    if (!hooks.has(name)) hooks.set(name, []);
    hooks.get(name).push(fn);
  },
  once() {}
};
globalThis.CONFIG = {
  DND5E: {
    weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged", natural: "melee" }
  },
  Dice: { randomUniform: () => 0.5 }
};
const createdMessages = [];
globalThis.ChatMessage = {
  create(data) { createdMessages.push(data); return Promise.resolve(data); }
};
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "") }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } };
globalThis.fromUuidSync = (uuid) => uuid === "Actor.dragon1.Item.breath1" ? { name: "Fire Breath" } : null;
globalThis.game = {
  release: { generation: 14 },
  user: { isGM: true, targets: new Set() },
  combat: null,
  settings: { get: () => false },
  i18n: {
    localize: (k) => k,
    format: (k, d) => `${k}:${JSON.stringify(d)}`
  }
};

const { registerAttack } = await importScript("engine/attack.mjs");
const { registerDamage, onPreDamage, onCalculateDamage } = await importScript("engine/damage.mjs");

registerAttack();
registerDamage();

const runHook = (name, ...args) => {
  for (const fn of hooks.get(name) ?? []) fn(...args);
};

const sword = {
  id: "w1", uuid: "Actor.a1.Item.w1", name: "Longsword", type: "weapon",
  system: { type: { value: "martialM" }, properties: new Set(["ver"]), damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } },
  flags: { "armas-ampliadas": { nybor: [{ key: "berserker", tier: "uncommon" }] } }
};
const unarmed = {
  id: "u1", uuid: "Actor.a1.Item.u1", name: "Unarmed Strike", type: "weapon",
  system: { type: { value: "natural" }, properties: new Set(), damage: { base: { number: 1, denomination: 4, types: ["bludgeoning"] } } },
  flags: {}
};
const standardAxe = {
  id: "a2", uuid: "Actor.a1.Item.a2", name: "Battleaxe", type: "weapon",
  system: { type: { value: "martialM" }, properties: new Set(), damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } },
  flags: {}
};
const balancedArmor = {
  id: "arm1", name: "Half Plate", type: "equipment",
  system: { equipped: true, type: { value: "medium" }, properties: new Set(["aaBalanced", "aaBreathable", "aaClimbingHarness", "aaPocketed", "aaFingerblades"]) },
  flags: {
    "armas-ampliadas": {
      nybor: [
        { key: "barbarian", tier: "uncommon" },
        { key: "ranger", tier: "uncommon" },
        { key: "monk", tier: "uncommon" },
        { key: "dragonscale", tier: "uncommon" },
        { key: "cursedSluggish", tier: "uncommon" },
        { key: "darksteel", tier: "uncommon" },
        { key: "shadowtop", tier: "uncommon" },
        { key: "troll", tier: "uncommon" },
        { key: "cursedBerserk", tier: "uncommon" }
      ]
    }
  }
};
const actor = {
  id: "a1", uuid: "Actor.a1", name: "Tester", isOwner: true,
  statuses: new Set(["rage"]),
  effects: [],
  system: {
    abilities: {
      str: { value: 14, mod: 2 },
      dex: { value: 18, mod: 4 }
    }
  },
  items: [sword, unarmed, standardAxe, balancedArmor]
};
sword.parent = actor;
unarmed.parent = actor;
standardAxe.parent = actor;

const targetActor = {
  id: "t1", uuid: "Actor.t1", name: "Prey",
  effects: [{ disabled: false, name: "Hunter's Mark" }],
  system: { details: { type: { value: "beast" } }, attributes: { ac: { value: 14 } } }
};
game.user.targets = new Set([{ actor: targetActor }]);

const dmgCfg1 = {
  subject: { item: sword, actor, ability: "str" },
  rolls: [{ base: true, parts: ["1d8", "@mod"], data: { mod: 2 }, options: { type: "slashing", properties: [] } }]
};
onPreDamage(dmgCfg1);
assert(dmgCfg1.rolls.some(r => r.parts[0] === "2"), "Nybor berserker & barbarian should add +2 damage rolls");
assert(dmgCfg1.rolls.some(r => r.parts[0] === "1d4"), "Nybor ranger should add 1d4 vs marked prey");
assert.equal(dmgCfg1.rolls[0].data.mod, 4, "aaBalanced armor should apply DEX mod (4) to melee damage");

const atkCfg = { parts: [], data: { mod: 2 }, options: { ability: "str" } };
runHook("dnd5e.postBuildAttackRollConfig", { subject: { item: standardAxe, actor } }, atkCfg, 0);
assert.equal(atkCfg.options.ability, "dex", "aaBalanced armor should switch standard melee attack to DEX");
assert.equal(atkCfg.data.mod, 4, "aaBalanced armor should update attack data.mod to DEX mod");

const dmgCfg2 = {
  subject: { item: unarmed, actor, ability: "dex" },
  rolls: [{ base: true, parts: ["1d4[bludgeoning]", "@mod"], data: { mod: 4 }, options: { type: "bludgeoning", properties: [] } }]
};
onPreDamage(dmgCfg2);
assert.equal(dmgCfg2.rolls[0].options.type, "force", "Nybor monk should convert unarmed to force");
assert(dmgCfg2.rolls[0].parts[0].includes("[force]"), "Nybor monk should rewrite [bludgeoning] to [force] for Midi-QOL");
assert(dmgCfg2.rolls[0].options.properties.includes("mgc"), "Nybor monk should add mgc property");
assert(dmgCfg2.rolls.some(r => r.parts[0] === "1" && r.options.type === "slashing"), "aaFingerblades should add 1 slashing on standard unarmed");

const saveCfg = { options: {} };
runHook("dnd5e.postBuildSavingThrowRollConfig", { subject: actor, ability: "dex", origin: "Actor.dragon1.Item.breath1" }, saveCfg, 0);
assert.equal(saveCfg.options.advantage, true, "dragonscale should grant advantage when origin UUID resolves to Fire Breath");
assert.equal(saveCfg.options.disadvantage, true, "cursedSluggish should grant disadvantage on DEX save");

const conSaveCfg = { options: {} };
runHook("dnd5e.postBuildSavingThrowRollConfig", { subject: actor, ability: "con" }, conSaveCfg, 0);
assert(conSaveCfg.options.aaNotes?.length >= 1, "aaBreathable should add CON save note");

const surCfg = { options: {} };
runHook("dnd5e.postBuildSkillRollConfig", { subject: actor, skill: "sur" }, surCfg, 0);
assert.equal(surCfg.options.advantage, true, "Nybor ranger should grant advantage on Survival");

const athCfg = { options: {} };
runHook("dnd5e.postBuildSkillRollConfig", { subject: actor, skill: "ath" }, athCfg, 0);
assert(athCfg.options.aaNotes?.length === 1, "aaClimbingHarness should add Athletics note");

createdMessages.length = 0;
onCalculateDamage(actor, [{ type: "fire", value: 10 }], {});
assert.equal(createdMessages.length, 1, "cursedBerserk should post wisdom save card on taking damage");
assert(createdMessages[0].content.includes("aa-berserk-save"), "Card should have aa-berserk-save button");

createdMessages.length = 0;
runHook("updateCombat", { combatant: { actor } }, { turn: 1 });
assert.equal(createdMessages.length, 0, "Troll regen should be suppressed on turn after fire damage");

runHook("updateCombat", { combatant: { actor } }, { turn: 2 });
assert.equal(createdMessages.length, 1, "Troll regen card should post on next turn without acid/fire");
assert(createdMessages[0].content.includes("aa-troll-regen"), "Card should have aa-troll-regen button");

console.log("NYBOR & PROPERTIES TESTS PASSED");
