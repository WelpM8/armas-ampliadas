import fs from "node:fs";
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

const { guardBonus, steelBonus, platedBonus, weaponShieldBonus, isBalancedActive, syncGuard } = await importScript("engine/ac.mjs");
const { applyRunestone, removeRunestone, runestoneOptions } = await importScript("runestones.mjs");
const { applyArcane, disenchant, arcaneOptions } = await importScript("arcane.mjs");
const { applyBrand, removeBrand } = await importScript("brands.mjs");

function makeItem(init) {
  const doc = structuredClone(init);
  doc.system.properties = new Set(init.system.properties ?? []);
  const actMap = new Map(Object.entries(init.system.activities ?? {}));
  doc.system.activities = actMap;
  doc.effects = [];
  doc.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "name") doc.name = v;
      else if (k === "system.properties") doc.system.properties = new Set(v);
      else if (k === "system.price.value") doc.system.price.value = v;
      else if (k === "system.rarity") doc.system.rarity = v;
      else if (k === "system.description.value") doc.system.description.value = v;
      else if (k.startsWith("system.activities.-=")) actMap.delete(k.slice("system.activities.-=".length));
      else if (k.startsWith("system.activities.")) actMap.set(k.slice("system.activities.".length), v);
      else if (k.startsWith("flags.armas-ampliadas.")) {
        const sub = k.slice("flags.armas-ampliadas.".length);
        doc.flags["armas-ampliadas"] ??= {};
        if (sub.startsWith("-=")) delete doc.flags["armas-ampliadas"][sub.slice(2)];
        else doc.flags["armas-ampliadas"][sub] = v;
      }
    }
    return doc;
  };
  doc.createEmbeddedDocuments = async (_t, list) => {
    const out = [];
    for (const e of list) {
      const created = { ...e, id: `eff_${doc.effects.length}` };
      doc.effects.push(created);
      out.push(created);
    }
    return out;
  };
  doc.deleteEmbeddedDocuments = async (_t, ids) => {
    doc.effects = doc.effects.filter(e => !ids.includes(e.id));
  };
  return doc;
}

// 1. AC helpers & syncGuard
const acActor = {
  isOwner: true,
  effects: [],
  system: { abilities: { str: { value: 14, mod: 2 }, dex: { value: 16, mod: 3 } }, attributes: { prof: 3 } },
  items: [
    makeItem({ id: "w1", type: "weapon", name: "Parrying Dagger", system: { equipped: true, properties: ["fin", "aaParry", "aaDefensive"] }, flags: {} }),
    makeItem({ id: "w2", type: "weapon", name: "Shortsword", system: { equipped: true, properties: ["fin", "aaShield"] }, flags: { "armas-ampliadas": { props: { aaShield: 2 } } } }),
    makeItem({ id: "a1", type: "equipment", name: "Plated Chainmail", system: { equipped: true, identifier: "plated-chainmail", type: { value: "heavy" }, properties: ["aaBalanced", "aaShadowsilk"] }, flags: { "armas-ampliadas": { id: "plated-chainmail" } } })
  ],
  async createEmbeddedDocuments(_t, list) {
    for (const e of list) this.effects.push({ ...e, id: `aef_${this.effects.length}`, update: async (p) => Object.assign(e, p) });
  },
  async deleteEmbeddedDocuments(_t, ids) {
    this.effects = this.effects.filter(e => !ids.includes(e.id));
  }
};

assert.equal(guardBonus(acActor), 2, "Defensive + Parry should give +2 guard bonus");
assert.equal(platedBonus(acActor), 1, "Plated chainmail caps DEX at +1");
assert.equal(weaponShieldBonus(acActor), 2, "Weapon Shield(2) should give +2 when no real shield");
assert.equal(isBalancedActive(acActor), true, "|14 - 16| <= 4 activates aaBalanced");
assert.equal(steelBonus(acActor), 0, "Heavy armor gets no steel-plates bonus");
await syncGuard(acActor);
assert.ok(acActor.effects.some(e => e.flags["armas-ampliadas"]?.armorShadowsilk), "syncGuard creates armorShadowsilk AE");
assert.ok(acActor.effects.some(e => e.flags["armas-ampliadas"]?.armorBalanced), "syncGuard creates armorBalanced AE");

// 2. Runestones apply -> remove
const rsItem = makeItem({
  id: "rs1", name: "Longsword", type: "weapon",
  system: { type: { value: "martialM" }, price: { value: 15, denomination: "gp" }, properties: ["aaRunic"], description: { value: "" }, damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } },
  flags: {}
});
const richActor = { name: "Hero", system: { currency: { gp: 10000 } }, items: [rsItem] };
const firstRune = runestoneOptions(rsItem)[0];
await applyRunestone(richActor, rsItem, firstRune.key, firstRune.choice ? "fire" : null, { pay: false });
assert.equal(rsItem.flags["armas-ampliadas"]?.runestone?.key, firstRune.key);
await removeRunestone(richActor, rsItem);
assert.equal(rsItem.flags["armas-ampliadas"]?.runestone, undefined);

// 3. Arcane apply -> remove
const firstArc = arcaneOptions(rsItem)[0];
await applyArcane(richActor, rsItem, firstArc.key, 0, firstArc.choice === "damage" ? "fire" : firstArc.choice === "creature" ? "dragon" : null, { pay: false });
assert.ok((rsItem.flags["armas-ampliadas"]?.arcane ?? []).length === 1);
await disenchant(richActor, rsItem, { pay: false });
assert.equal((rsItem.flags["armas-ampliadas"]?.arcane ?? []).length, 0);

// 4. Brands apply -> remove
await applyBrand(richActor, rsItem, 1, "magicalPlus1", null);
assert.equal((rsItem.flags["armas-ampliadas"]?.brands ?? []).length, 1);
await removeBrand(rsItem, 1);
assert.equal((rsItem.flags["armas-ampliadas"]?.brands ?? []).length, 0);


// 5. Bane Weapons 5e bridge + Midi-QOL base.parts fallback
const { baneSpecOf, isBaneHandled, syncWeaponBane } = await import("../scripts/bane-bridge.mjs");
const { onPreDamage } = await import("../scripts/engine/damage.mjs");

const slaySword = {
  uuid: "Item.slay1",
  name: "Espada matamuertos",
  type: "weapon",
  system: { properties: new Set(["aaSlaying", "mgc"]), damage: { base: { types: new Set(["slashing"]) } } },
  flags: { "armas-ampliadas": { props: { aaSlaying: "undead" } } },
  setFlag: async (m, k, v) => { slaySword.flags[m] ??= {}; slaySword.flags[m][k] = v; },
  unsetFlag: async (m, k) => { if (slaySword.flags[m]) delete slaySword.flags[m][k]; }
};
const spec = baneSpecOf(slaySword);
assert.equal(spec?.source, "prop:aaSlaying", "baneSpecOf detecta aaSlaying");
assert.deepEqual(spec?.creatureTypes, ["undead"], "baneSpecOf extrae undead");
assert.equal(spec?.dieCount, 2, "baneSpecOf usa 2d6 para aaSlaying");
assert.equal(spec?.dieFaces, 6);

const createdCalls = [];
const origMods = globalThis.game.modules;
const origUser = globalThis.game.user;
globalThis.game.modules = { get: (id) => (id === "bane-weapons-5e" || id === "midi-qol") ? { active: true } : origMods?.get?.(id) };
globalThis.game.user = { ...(origUser ?? {}), isGM: true, targets: new Set([{ actor: { name: "Zombi", system: { details: { type: { value: "undead" } } } } }]) };
globalThis.fromUuid = async (u) => (u === slaySword.uuid ? slaySword : null);
globalThis.BaneWeapons = {
  CreateBaneWeapon: async (uuid, types, faces, count, dType, hrs) => {
    createdCalls.push({ uuid, types, faces, count, dType, hrs });
    slaySword.flags["bane-weapons-5e"] = { bane: { creatureTypes: types, dieFaces: faces, dieCount: count, damageType: dType, durationHours: hrs } };
    return { ok: true };
  },
  RemoveBaneWeapon: async () => ({ ok: true }),
  getBane: (it) => it.flags?.["bane-weapons-5e"]?.bane ?? null
};

assert.equal(await syncWeaponBane({ ...slaySword, pack: "armas-ampliadas.armas", uuid: "Compendium.armas-ampliadas.armas.Item.x1" }), false, "syncWeaponBane ignora compendios bloqueados");
assert.equal(await syncWeaponBane(slaySword), true, "syncWeaponBane sincroniza con BaneWeapons");
assert.equal(createdCalls.length, 1, "CreateBaneWeapon llamado una vez");
assert.equal(isBaneHandled(slaySword, "prop:aaSlaying"), true, "isBaneHandled marca aaSlaying como cubierto por bane-weapons-5e");

// Con bane-weapons-5e activo, onPreDamage NO duplica el 2d6
const cfgDedup = { subject: { item: slaySword, actor: richActor }, rolls: [{ base: true, parts: ["1d8", "@mod"], data: {}, options: { type: "slashing", types: ["slashing"] } }] };
onPreDamage(cfgDedup);
assert.ok(!cfgDedup.rolls[0].parts.some(p => String(p).includes("2d6")) && cfgDedup.rolls.length === 1, "No duplica 2d6 cuando bane-weapons-5e está activo");

// Sin bane-weapons-5e pero con Midi-QOL activo, onPreDamage inyecta en base.parts
globalThis.game.modules = { get: (id) => id === "midi-qol" ? { active: true } : undefined };
const cfgFallback = { subject: { item: slaySword, actor: richActor }, rolls: [{ base: true, parts: ["1d8", "@mod"], data: {}, options: { type: "slashing", types: ["slashing"] } }] };
onPreDamage(cfgFallback);
assert.ok(cfgFallback.rolls[0].parts.includes("2d6"), "Sin bane-weapons-5e, Midi-QOL recibe 2d6 directo en base.parts");

globalThis.game.modules = origMods;
globalThis.game.user = origUser;
delete globalThis.BaneWeapons;

// --- Nuevas automatizaciones: aaDeflect, aaDoubleEnded, aaExplosive, runas clásicas y marca instantSwitch ---
const { applyUpgrade } = await import("../scripts/upgrades.mjs");
const { onDamageRolled } = await import("../scripts/engine/damage.mjs");
const { hudAction } = await import("../scripts/apps/hud.mjs");

const mkTestActor = (items, extra = {}) => {
  const act = {
    name: "Heroe", uuid: "Actor.heroe1", type: "character", isOwner: true,
    items,
    system: {
      details: { level: 5 },
      attributes: { prof: 3, hp: { value: 10, max: 30, temp: 0 } },
      abilities: { dex: { mod: 3 } },
      currency: { pp: 0, gp: 500, ep: 0, sp: 0, cp: 0 }
    },
    flags: {},
    getFlag: (ns, k) => act.flags[ns]?.[k],
    setFlag: async (ns, k, v) => { (act.flags[ns] ??= {})[k] = v; },
    update: async (patch) => {
      if (patch["system.attributes.hp.value"] !== undefined) act.system.attributes.hp.value = patch["system.attributes.hp.value"];
      if (patch["system.attributes.hp.temp"] !== undefined) act.system.attributes.hp.temp = patch["system.attributes.hp.temp"];
    },
    updateEmbeddedDocuments: async (_t, updates) => {
      for (const u of updates) {
        const it = act.items.find(x => x.id === u._id);
        if (it && u["system.equipped"] !== undefined) it.system.equipped = u["system.equipped"];
      }
    },
    ...extra
  };
  act.items.get = (id) => act.items.find(x => x.id === id);
  return act;
};

const staff = makeItem({ id: "staff1", name: "Bastón de prueba", type: "weapon", system: { type: { value: "simpleM" }, properties: ["two", "aaDeflect"], price: { value: 10 }, damage: { base: { number: 1, denomination: 6, types: ["bludgeoning"] } }, equipped: true }, flags: {} });
const staffActor = mkTestActor([staff]);
await applyUpgrade(staffActor, staff, "aaDoubleEnded", { pay: false });
assert.ok(staff.system.activities.get("aaDoubleEnded000"), "aaDoubleEnded crea actividad de extremo opuesto");

const deflectBlade = makeItem({ id: "def1", name: "Daga deflectora", type: "weapon", system: { type: { value: "simpleM" }, properties: [], price: { value: 10 }, damage: { base: { number: 1, denomination: 4, types: ["piercing"] } }, equipped: true }, flags: {} });
const deflectActor = mkTestActor([deflectBlade]);
await applyUpgrade(deflectActor, deflectBlade, "aaDeflect", { pay: false });
assert.ok(deflectBlade.system.activities.get("aaDeflect0000000"), "aaDeflect crea actividad de reacción Desviar golpe");

// aaExplosive + magebane en onDamageRolled
const posted = [];
const origCreate = globalThis.ChatMessage.create;
globalThis.ChatMessage.create = async (d) => { posted.push(d); return d; };
const expWeapon = makeItem({
  id: "exp1", name: "Rifle explosivo", type: "weapon",
  system: { type: { value: "martialR" }, properties: ["aaExplosive"], price: { value: 100 }, damage: { base: { number: 1, denomination: 8, types: ["piercing"] } }, activities: { aaRuneAct0000000: { uses: { max: 3, spent: 0 } } } },
  flags: { "armas-ampliadas": { runestone: { key: "magebane" } } }
});
const expOwner = mkTestActor([expWeapon]);
expWeapon.actor = expOwner;
expWeapon.isOwner = true;
const expTarget = { name: "Mago", uuid: "Actor.mago1", type: "npc", system: { details: { type: { value: "humanoid" } }, attributes: { hp: { value: 20, max: 20 } }, traits: { size: "med" } }, items: [] };
globalThis.game.user = { ...(origUser ?? {}), isGM: true, targets: new Set([{ actor: expTarget }]) };
onDamageRolled([{ total: 10 }], { item: expWeapon, subject: { item: expWeapon, actor: expOwner } });
assert.ok(posted.some(m => m.flags?.["armas-ampliadas"]?.kind === "explosiveSave"), "aaExplosive emite tarjeta de salvación");
assert.ok(posted.some(m => m.content?.includes("aa-rune-magebane")), "magebane emite botón de disipar");

// bloodWeapon cura en crítico cuerpo a cuerpo
const bloodBlade = makeItem({
  id: "blood1", name: "Hoja sangrienta", type: "weapon",
  system: { type: { value: "martialM" }, properties: [], price: { value: 100 }, damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } },
  flags: { "armas-ampliadas": { runestone: { key: "bloodWeapon" } } }
});
const bloodOwner = mkTestActor([bloodBlade]);
bloodBlade.actor = bloodOwner;
bloodBlade.isOwner = true;
onDamageRolled([{ total: 12, isCritical: true }], { item: bloodBlade, isCritical: true, subject: { item: bloodBlade, actor: bloodOwner } });
assert.equal(bloodOwner.system.attributes.hp.value, 22, "bloodWeapon cura al atacante en crítico cuerpo a cuerpo");

// Marca instantSwitch intercambia armas equipadas sin coste de acción
const sw1 = makeItem({ id: "sw1", name: "Espada rápida", type: "weapon", system: { equipped: true, type: { value: "martialM" }, properties: [], price: { value: 50 } }, flags: { "armas-ampliadas": { brands: [{ key: "instantSwitch", minLevel: 1 }] } } });
const sw2 = makeItem({ id: "sw2", name: "Arco largo", type: "weapon", system: { equipped: false, type: { value: "martialR" }, properties: [], price: { value: 50 } }, flags: {} });
const swActor = mkTestActor([sw1, sw2]);
const swRes = await hudAction(swActor, "instantSwitch", { item: sw1.id });
assert.equal(swRes?.stowed, sw1.id, "instantSwitch guarda el arma equipada");
assert.equal(swRes?.equipped, sw2.id, "instantSwitch equipa el arma secundaria");
assert.equal(sw1.system.equipped, false);
assert.equal(sw2.system.equipped, true);

globalThis.ChatMessage.create = origCreate;
globalThis.game.user = origUser;


// ── Ghesh & FIMR: 11 propiedades recién automatizadas ─────────────────────
{
  const { PROPERTIES } = await import("../scripts/data/properties.mjs");
  const newlyAutomated = [
    "aaClimbingSpikes", "aaFrightening", "aaJarring", "aaSlick", "aaWoundClosing",
    "aaShadowWreathed", "aaTransfusion", "aaTwinNock", "aaBloodied", "aaLucky", "aaAmbush"
  ];
  for (const k of newlyAutomated) {
    const p = PROPERTIES.find(x => x.key === k);
    assert.ok(p && p.how !== "info", `${k} debe tener how !== 'info' (actual: ${p?.how})`);
  }

  // twinNock steps down damage die in onBuildDamage
  const { onBuildDamage } = await import("../scripts/engine/damage.mjs");
  const bow = {
    id: "bow1", type: "weapon", name: "Arco",
    system: { properties: new Set(["aaTwinNock"]), damage: { base: { number: 1, denomination: 8, types: ["piercing"] } } },
    flags: { "armas-ampliadas": { id: "longbow" } }
  };
  const cfg = { attackMode: "twinNock", parts: ["1d8", "@mod"], options: {} };
  onBuildDamage({ subject: { item: bow, actor: { id: "a1", items: [] }, attackMode: "twinNock", damage: { includeBase: true } }, attackMode: "twinNock" }, cfg, 0);
  assert.equal(cfg.parts[0], "1d6", "twinNock debe bajar 1d8 a 1d6");
}


// --- Materials of the Realms ---
import { MOTR_PROPERTIES, MOTR_GEAR, MOTR_POISONS, MOTR_GEMS, MOTR_ALCHEMIST, MOTR_INGOTS } from "../scripts/data/motr.mjs";
import { PROPERTIES, PROP_ICONS } from "../scripts/data/properties.mjs";
import { GEAR } from "../scripts/data/gear.mjs";
import { ITEM_ICONS } from "../scripts/data/icons.mjs";
import { materialOptions, materialCost, applyMaterial, removeMaterial } from "../scripts/materials.mjs";

{
  const propKeys = new Set(PROPERTIES.map(p => p.key));
  for (const p of MOTR_PROPERTIES) {
    assert.ok(propKeys.has(p.key), `MOTR property ${p.key} missing from PROPERTIES`);
    assert.ok(PROP_ICONS[p.key], `MOTR property ${p.key} missing from PROP_ICONS`);
  }
  const gearIds = new Set(GEAR.map(g => g.id));
  for (const g of MOTR_GEAR) {
    assert.ok(gearIds.has(g.id), `MOTR gear ${g.id} missing from GEAR`);
    assert.ok(ITEM_ICONS[g.id], `MOTR gear ${g.id} missing from ITEM_ICONS`);
  }
  assert.equal(MOTR_POISONS.length, 29);
  assert.equal(MOTR_GEMS.length, 46);
  assert.equal(MOTR_ALCHEMIST.length, 16);
  assert.equal(MOTR_INGOTS.length, 21);

  const mkItem = (overrides) => {
    const item = {
      name: "Test Item",
      type: "weapon",
      img: "icons/weapons/swords/sword-long-steel.webp",
      system: {
        type: { value: "martialM", baseItem: "longsword" },
        price: { value: 15, denomination: "gp" },
        weight: { value: 3, units: "lb" },
        properties: new Set(),
        damage: { base: { number: 1, denomination: 8, types: new Set(["slashing"]) } },
        armor: { dex: null },
        strength: null
      },
      effects: [],
      flags: {},
      async update(patch) {
        for (const [k, v] of Object.entries(patch)) {
          if (k === "system.properties") this.system.properties = new Set(v);
          else if (k === "system.price.value") this.system.price.value = v;
          else if (k === "system.weight.value") this.system.weight.value = v;
          else if (k === "system.strength") this.system.strength = v;
          else if (k === "system.armor.dex") this.system.armor.dex = v;
          else if (k.startsWith("flags.armas-ampliadas.")) {
            const sub = k.slice("flags.armas-ampliadas.".length);
            this.flags["armas-ampliadas"] ??= {};
            if (v === null && sub.startsWith("-=")) delete this.flags["armas-ampliadas"][sub.slice(2)];
            else this.flags["armas-ampliadas"][sub] = v;
          }
        }
      },
      async createEmbeddedDocuments(_t, arr) {
        for (let i = 0; i < arr.length; i++) this.effects.push({ id: `eff${this.effects.length + i}`, ...arr[i] });
      },
      async deleteEmbeddedDocuments(_t, ids) {
        this.effects = this.effects.filter(e => !ids.includes(e.id));
      },
      ...overrides
    };
    return item;
  };

  // Test weapon material: abyssalBloodiron & githsilver
  const sword = mkItem({});
  const opts = materialOptions(sword);
  assert.ok(opts.includes("abyssalBloodiron"), "abyssalBloodiron should be valid on longsword");
  assert.ok(opts.includes("githsilver"), "githsilver should be valid on longsword");
  assert.equal(materialCost(sword, "abyssalBloodiron"), 1200);
  await applyMaterial(sword, "abyssalBloodiron");
  assert.ok(sword.system.properties.has("aaAbyssalBloodiron"));
  await removeMaterial(sword);
  assert.ok(!sword.system.properties.has("aaAbyssalBloodiron"));

  // Test armor material: darkleaf (+1 AC, +1 max DEX)
  const breastplate = mkItem({
    name: "Breastplate",
    type: "equipment",
    system: {
      type: { value: "medium", baseItem: "breastplate" },
      price: { value: 400, denomination: "gp" },
      weight: { value: 20, units: "lb" },
      properties: new Set(),
      armor: { dex: 2 },
      strength: null
    }
  });
  assert.ok(materialOptions(breastplate).includes("darkleaf"));
  await applyMaterial(breastplate, "darkleaf");
  assert.ok(breastplate.system.properties.has("aaDarkleaf"));
  assert.equal(breastplate.system.armor.dex, 3);
  assert.equal(breastplate.effects.length, 1);
  await removeMaterial(breastplate);
  assert.ok(!breastplate.system.properties.has("aaDarkleaf"));
  assert.equal(breastplate.system.armor.dex, 2);
  assert.equal(breastplate.effects.length, 0);

  // Verify MaterialDesc i18n parity & MOTR forge effects/activities
  const esJsonMotr = JSON.parse(fs.readFileSync("lang/es.json", "utf8")).AA;
  const enJsonMotr = JSON.parse(fs.readFileSync("lang/en.json", "utf8")).AA;
  for (const mat of Object.keys(esJsonMotr.Material)) {
    if (["Err", "DoRemove", "SearchPlaceholder", "NoMatch", "Removed"].includes(mat)) continue;
    assert.ok(esJsonMotr.MaterialDesc?.[mat], `Missing ES MaterialDesc.${mat}`);
    assert.ok(enJsonMotr.MaterialDesc?.[mat], `Missing EN MaterialDesc.${mat}`);
  }

  // Test flametouchedIron (foc + spell attack effect)
  const ftSword = mkItem({});
  await applyMaterial(ftSword, "flametouchedIron");
  assert.ok(ftSword.system.properties.has("aaFlametouched"));
  assert.ok(ftSword.system.properties.has("foc"));
  assert.equal(ftSword.effects.length, 1);
  await removeMaterial(ftSword);
  assert.ok(!ftSword.system.properties.has("foc"));
  assert.equal(ftSword.effects.length, 0);

  // Test dlarun activity creation & cleanup
  const dlSword = mkItem({ system: { ...mkItem({}).system, activities: {} } });
  const origUpdate = dlSword.update.bind(dlSword);
  dlSword.update = async (patch) => {
    await origUpdate(patch);
    for (const [k, v] of Object.entries(patch)) {
      if (k.startsWith("system.activities.")) {
        const sub = k.slice("system.activities.".length);
        dlSword.system.activities ??= {};
        if (v === null && sub.startsWith("-=")) delete dlSword.system.activities[sub.slice(2)];
        else dlSword.system.activities[sub] = v;
      }
    }
  };
  await applyMaterial(dlSword, "dlarun");
  assert.ok(dlSword.system.activities.aaDlarunRes00000);
  await removeMaterial(dlSword);
  assert.ok(!dlSword.system.activities.aaDlarunRes00000);

  // Verify 0 note-only properties remain in MOTR_PROPERTIES
  assert.equal(MOTR_PROPERTIES.filter(p => p.how === "note").length, 0, "All 52 MOTR properties are automated (auto/effect)");

  // Test aurorum activity creation & cleanup
  const aurSword = mkItem({ system: { ...mkItem({}).system, activities: {} } });
  const aurOrigUpdate = aurSword.update.bind(aurSword);
  aurSword.update = async (patch) => {
    await aurOrigUpdate(patch);
    for (const [k, v] of Object.entries(patch)) {
      if (k.startsWith("system.activities.")) {
        const sub = k.slice("system.activities.".length);
        aurSword.system.activities ??= {};
        if (v === null && sub.startsWith("-=")) delete aurSword.system.activities[sub.slice(2)];
        else aurSword.system.activities[sub] = v;
      }
    }
  };
  await applyMaterial(aurSword, "aurorum");
  assert.ok(aurSword.system.properties.has("aaAurorum"));
  assert.ok(aurSword.system.activities.aaAurorumMend000);
  await removeMaterial(aurSword);
  assert.ok(!aurSword.system.activities.aaAurorumMend000);

  // Test soarwood (armor) & urdukar (armor) motrEffect ActiveEffects
  const soarArmor = mkItem({
    name: "Escudo de madera", type: "equipment",
    system: { type: { value: "shield" }, properties: new Set(["wood"]), price: { value: 10 }, weight: { value: 10 }, armor: { value: 2, dex: null }, strength: null }
  });
  await applyMaterial(soarArmor, "soarwood");
  assert.equal(soarArmor.effects.length, 1);
  assert.equal(soarArmor.system.weight.value, 5);
  await removeMaterial(soarArmor);
  assert.equal(soarArmor.effects.length, 0);

  const urdArmor = mkItem({
    name: "Coraza", type: "equipment",
    system: { type: { value: "medium" }, properties: new Set(), price: { value: 400 }, weight: { value: 20 }, armor: { value: 14, dex: 2 }, strength: null }
  });
  await applyMaterial(urdArmor, "urdukar");
  assert.equal(urdArmor.effects.length, 1);
  await removeMaterial(urdArmor);
  assert.equal(urdArmor.effects.length, 0);
}

console.log("EXTRA SYSTEMS TESTS PASSED (AC, Runestones, Arcane, Brands)");

// 6. Regresiones v1.75.3: baneSpecOf Nybor Greater foeSlayer, syncWeaponBane en applyArcane/removeNybor/removeRunestone y sintonización en removeRunestone
{
  const greaterFoe = {
    type: "weapon",
    system: { properties: new Set(["mgc"]), damage: { base: { types: new Set(["slashing"]) } } },
    flags: { "armas-ampliadas": { nybor: [{ key: "foeSlayer", tier: "rare", choice: "fiend" }] } }
  };
  const foeSpec = baneSpecOf(greaterFoe);
  assert.equal(foeSpec?.source, "nybor:foeSlayer", "baneSpecOf detecta nybor:foeSlayer");
  assert.equal(foeSpec?.dieCount, 2, "baneSpecOf usa 2d6 cuando nybFoe.tier === 'rare'");

  const { applyArcane } = await import("../scripts/arcane.mjs");
  const { removeNybor } = await import("../scripts/nybor.mjs");
  const { removeRunestone } = await import("../scripts/runestones.mjs");

  const origMods2 = globalThis.game.modules;
  const origUser2 = globalThis.game.user;
  const origChat = globalThis.ChatMessage;
  const origFromUuid = globalThis.fromUuid;
  const origBane = globalThis.BaneWeapons;
  const origDnd5e = globalThis.CONFIG.DND5E;
  globalThis.CONFIG.DND5E = { ...(origDnd5e ?? {}), creatureTypes: { dragon: { label: "Dragon" }, fiend: { label: "Fiend" }, undead: { label: "Undead" } } };

  const baneCalls = [];
  const removeCalls = [];
  const mkSyncItem = (extra = {}) => {
    const it = {
      id: "itSync1", uuid: "Item.sync1", name: "Espada larga", type: "weapon", img: "sword.webp",
      system: { properties: new Set(), damage: { base: { types: new Set(["slashing"]) } }, activities: new Map(), attunement: "" },
      flags: { "armas-ampliadas": {} },
      effects: [],
      update: async (patch) => {
        for (const [k, v] of Object.entries(patch)) {
          const parts = k.split(".");
          const last = parts.at(-1);
          if ((v && (v._isDeletion || v?.constructor?.name === "ForcedDeletion")) || last.startsWith("-=")) {
            let cur = it;
            for (let i = 0; i < parts.length - 1; i++) cur = cur?.[parts[i]];
            if (cur) delete cur[last.startsWith("-=") ? last.slice(2) : last];
            continue;
          }
          if (k === "system.properties") { it.system.properties = new Set(v); continue; }
          if (k === "system.attunement") { it.system.attunement = v; continue; }
          if (k === "name") { it.name = v; continue; }
          let cur = it;
          for (let i = 0; i < parts.length - 1; i++) {
            cur[parts[i]] ??= {};
            cur = cur[parts[i]];
          }
          cur[parts.at(-1)] = v;
        }
      },
      setFlag: async (m, k, v) => { (it.flags[m] ??= {})[k] = v; },
      unsetFlag: async (m, k) => { if (it.flags[m]) delete it.flags[m][k]; },
      deleteEmbeddedDocuments: async () => [],
      createEmbeddedDocuments: async () => [],
      ...extra
    };
    return it;
  };

  let curItem = null;
  globalThis.game.modules = { get: (id) => (id === "bane-weapons-5e" || id === "midi-qol") ? { active: true } : origMods2?.get?.(id) };
  globalThis.game.user = { ...(origUser2 ?? {}), isGM: true };
  globalThis.ChatMessage = { create: async () => ({}) };
  globalThis.fromUuid = async (u) => (u === curItem?.uuid ? curItem : null);
  globalThis.BaneWeapons = {
    CreateBaneWeapon: async (uuid, types, faces, count) => {
      baneCalls.push({ uuid, types, faces, count });
      curItem.flags["bane-weapons-5e"] = { bane: { creatureTypes: types, dieFaces: faces, dieCount: count } };
      return { ok: true };
    },
    RemoveBaneWeapon: async (uuid) => {
      removeCalls.push(uuid);
      delete curItem.flags["bane-weapons-5e"];
      return { ok: true };
    },
    getBane: async (it) => it.flags?.["bane-weapons-5e"]?.bane ?? null
  };

  const richSmith = {
    name: "Herrero", uuid: "Actor.smith1", type: "character",
    items: [],
    system: { currency: { pp: 0, gp: 5000, ep: 0, sp: 0, cp: 0 } }
  };

  // applyArcane creatureSlaying sincroniza BaneWeapons
  curItem = mkSyncItem();
  await applyArcane(richSmith, curItem, "creatureSlaying", 0, "dragon", { pay: false });
  assert.equal(baneCalls.length, 1, "applyArcane sincroniza BaneWeapons al aplicar creatureSlaying");
  assert.deepEqual(baneCalls[0].types, ["dragon"]);
  assert.equal(isBaneHandled(curItem, "arcane:creatureSlaying"), true, "isBaneHandled funciona aunque BaneWeapons.getBane sea async");

  // removeNybor limpia BaneWeapons
  curItem = mkSyncItem({
    flags: { "armas-ampliadas": { nybor: [{ key: "foeSlayer", tier: "rare", choice: "fiend" }], nyborBaseName: "Espada larga", baneSyncedSource: "nybor:foeSlayer" }, "bane-weapons-5e": { bane: { creatureTypes: ["fiend"], dieFaces: 6, dieCount: 2 } } }
  });
  await removeNybor(richSmith, curItem, "foeSlayer");
  assert.equal(removeCalls.length, 1, "removeNybor limpia BaneWeapons al quitar foeSlayer");

  // removeRunestone limpia BaneWeapons y conserva attunement si queda Nybor
  curItem = mkSyncItem({
    system: { properties: new Set(["mgc"]), damage: { base: { types: new Set(["slashing"]) } }, activities: new Map(), attunement: "required" },
    flags: {
      "armas-ampliadas": {
        runestone: { key: "dragonbane" },
        runestoneBaseName: "Espada larga",
        baneSyncedSource: "rune:dragonbane",
        nybor: [{ key: "keen", tier: "uncommon" }]
      },
      "bane-weapons-5e": { bane: { creatureTypes: ["dragon"], dieFaces: 6, dieCount: 2 } }
    }
  });
  await removeRunestone(richSmith, curItem);
  assert.equal(removeCalls.length, 2, "removeRunestone limpia BaneWeapons al quitar runa matadora");
  assert.equal(curItem.system.attunement, "required", "removeRunestone conserva system.attunement cuando el arma mantiene Nybor");

  // disenchant y removeNybor limpian actividades aaArc* / aaNyb* cuando system.activities es Map/ActivityCollection
  const { disenchant } = await import("../scripts/arcane.mjs");
  const arcActItem = mkSyncItem({
    system: { properties: new Set(["mgc"]), damage: { base: { types: new Set(["slashing"]) } }, activities: new Map([["aaArcTest0000001", { _id: "aaArcTest0000001" }], ["keepAtk000000001", { _id: "keepAtk000000001" }]]) },
    flags: { "armas-ampliadas": { arcane: [{ key: "creatureSlaying", tier: 0, choice: "dragon" }], arcaneBaseName: "Espada larga" } }
  });
  let arcPatchKeys = [];
  arcActItem.update = async (patch) => { arcPatchKeys = Object.keys(patch); };
  await disenchant(richSmith, arcActItem, { pay: false });
  assert.ok(arcPatchKeys.some(k => k.includes("aaArcTest0000001")), "disenchant limpia aaArc* en ActivityCollection (Map)");
  assert.ok(!arcPatchKeys.some(k => k.includes("keepAtk000000001")), "disenchant conserva actividades ajenas");

  const nybActItem = mkSyncItem({
    system: { properties: new Set(["mgc"]), damage: { base: { types: new Set(["slashing"]) } }, activities: new Map([["aaNybTest0000001", { _id: "aaNybTest0000001" }], ["keepAtk000000001", { _id: "keepAtk000000001" }]]) },
    flags: { "armas-ampliadas": { nybor: [{ key: "foeSlayer", tier: "rare", choice: "fiend" }], nyborBaseName: "Espada larga" } }
  });
  let nybPatchKeys = [];
  nybActItem.update = async (patch) => { nybPatchKeys = Object.keys(patch); };
  await removeNybor(richSmith, nybActItem, "foeSlayer");
  assert.ok(nybPatchKeys.some(k => k.includes("aaNybTest0000001")), "removeNybor limpia aaNyb* en ActivityCollection (Map)");
  assert.ok(!nybPatchKeys.some(k => k.includes("keepAtk000000001")), "removeNybor conserva actividades ajenas");

  globalThis.game.modules = origMods2;
  globalThis.game.user = origUser2;
  globalThis.ChatMessage = origChat;
  globalThis.fromUuid = origFromUuid;
  globalThis.BaneWeapons = origBane;
  globalThis.CONFIG.DND5E = origDnd5e;
}
