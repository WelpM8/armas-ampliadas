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
const { activeBrands, actorLevel, buildBrandPartsPatch } = await importScript("brands.mjs");
const { onPreDamage } = await importScript("engine/damage.mjs");
const { isCoatablePoison, coatWeaponWithPoison, consumePoisonHit, cleanWeaponPoison } = await importScript("engine/poisons.mjs");
const { ITEM_ICONS } = await importScript("data/icons.mjs");
const { intoxicationEffectChanges } = await importScript("engine/intoxication.mjs");
const { baneSpecOf } = await importScript("bane-bridge.mjs");
const { matchesCreatureType } = await importScript("engine/util.mjs");
const { expireOilsForActor } = await importScript("engine/oils.mjs");
const { refreshImportedItems } = await importScript("migrate.mjs");

// 1. No 404 Foundry v14 icon paths anywhere in ITEM_ICONS
const KNOWN_404 = [
  "heater-steel-red.webp", "heater-steel-blue.webp", "round-steel-blue.webp", "pauldron-spiked-steel.webp",
  "breastplate-leather-brown.webp", "breastplate-banded-red.webp", "breastplate-scale-green.webp",
  "bomb-spiked-iron.webp", "bracer-studded-leather-brown.webp", "sword-broad-steel-gold.webp",
  "greatsword-guard-red.webp", "longbow-bladed-steel.webp", "crossbow-bone-red.webp",
  "dagger-jewelled-green.webp", "crossbow-light-brown.webp", "shortbow-curved-wood.webp", "shortbow-oak.webp",
  "dart-feathered-blue.webp", "staff-crystal-blue.webp", "amulet-sun-gold.webp", "hat-cap-feather-red.webp",
  "bracer-gold-red.webp", "bracer-leather-brown.webp", "wave-blast-blue.webp", "ice-crystal-blue.webp",
  "acid-cloud-green.webp", "projectile-orb-yellow.webp", "projectile-missile-blue.webp",
  "sleep-bubble-purple.webp", "debuff-energy-snare-purple.webp", "sparkles-blue-white.webp",
  "orb-lightbulb-yellow.webp", "wolf-paw-glow-teal.webp", "skull-horned-white.webp",
  "projectile-bolt-black.webp", "flame-spiral-orange-yellow.webp", "orb-blue.webp",
  "belt-pouches-leather-brown.webp", "net-simple-brown.webp"
];
for (const [id, p] of Object.entries(ITEM_ICONS)) {
  for (const bad of KNOWN_404) {
    assert.ok(!p.endsWith("/" + bad), `404 icon path still present for ${id}: ${p}`);
  }
}

// 2. Brands: no baking & no dormant damage & no double 1d4
const lvl3Actor = { name: "Lvl 3", system: { details: { level: 3 } }, items: [] };
const lvl5Actor = { name: "Lvl 5", system: { details: { level: 5 } }, items: [] };
const zweihander = {
  id: "zw1",
  name: "Zweihänder",
  type: "weapon",
  system: {
    properties: new Set(),
    damage: { base: { number: 2, denomination: 8, types: ["slashing"] } },
    activities: {
      atk1: {
        id: "atk1",
        type: "attack",
        damage: { parts: [{ number: 2, denomination: 8, types: ["slashing"] }] }
      }
    }
  },
  flags: {
    [MODULE_ID]: {
      brands: [
        { level: 1, key: "magicalPlus1" },
        { level: 5, key: "elementalStrike", choice: "lightning" }
      ]
    }
  }
};

assert.equal(actorLevel({ system: { details: {} }, items: [{ type: "class", system: { levels: 4 } }] }), 4);
assert.deepEqual(buildBrandPartsPatch(zweihander, lvl5Actor), {}, "Should not bake brand parts into activity");
assert.equal(activeBrands(zweihander, lvl3Actor).length, 1, "Level 5 brand must stay dormant on level 3 actor");
assert.equal(activeBrands(zweihander, lvl5Actor).length, 2, "Level 5 brand active on level 5 actor");

const dlg3 = { subject: { type: "attack", item: { ...zweihander, parent: lvl3Actor }, actor: lvl3Actor }, config: { rolls: [{ parts: ["2d8", "@mod"], options: { type: "slashing", types: ["slashing"] } }] } };
onPreDamage({ subject: dlg3.subject, rolls: dlg3.config.rolls });
assert.equal(dlg3.config.rolls.length, 1, "Dormant Elemental Strike (5) must NOT add a damage roll on level 3 actor");

const dlg5 = { subject: { type: "attack", item: { ...zweihander, parent: lvl5Actor }, actor: lvl5Actor }, config: { rolls: [{ parts: ["2d8", "@mod"], options: { type: "slashing", types: ["slashing"] } }] } };
onPreDamage({ subject: dlg5.subject, rolls: dlg5.config.rolls });
const elecRolls = dlg5.config.rolls.filter(r => r.options?.type === "lightning" || r.options?.types?.includes?.("lightning"));
assert.equal(elecRolls.length, 1, "Active Elemental Strike (5) must add 1d4 lightning ONCE, not twice");
assert.deepEqual(elecRolls[0].parts, ["1d4"]);

// 3. Poisons automation
const serpentPoison = {
  id: "p1",
  name: "Veneno de serpiente",
  type: "consumable",
  img: "icons/consumables/potions/bottle-round-corked-green.webp",
  system: { type: { value: "poison" } },
  flags: { [MODULE_ID]: { id: "serpent-venom" } }
};
const dagger = {
  id: "d1",
  name: "Daga",
  type: "weapon",
  flags: {},
  async update(patch) {
    for (const [k, v] of Object.entries(patch)) {
      if (k.startsWith("flags.")) {
        const parts = k.split(".");
        if (k.includes("-=")) {
          delete this.flags[MODULE_ID].coatedPoison;
        } else {
          this.flags[MODULE_ID] = this.flags[MODULE_ID] || {};
          if (parts.length === 3) this.flags[MODULE_ID][parts[2]] = v;
          if (parts.length === 4) this.flags[MODULE_ID][parts[2]][parts[3]] = v;
        }
      }
    }
  }
};
assert.equal(isCoatablePoison(serpentPoison), true);
await coatWeaponWithPoison(lvl5Actor, serpentPoison, dagger);
assert.equal(dagger.flags[MODULE_ID].coatedPoison.dc, 11);
assert.equal(dagger.flags[MODULE_ID].coatedPoison.hitsRemaining, 1);
await consumePoisonHit(dagger);
assert.equal(dagger.flags[MODULE_ID].coatedPoison, undefined);

await coatWeaponWithPoison(lvl5Actor, serpentPoison, dagger);
await cleanWeaponPoison(dagger);
assert.equal(dagger.flags[MODULE_ID].coatedPoison, undefined);


// 4. Ammo poison coating (3 hits) + HUD & oil polish checks
const arrows = {
  id: "arr1",
  name: "Flechas (20)",
  type: "consumable",
  system: { type: { value: "ammo" }, quantity: 20 },
  flags: {},
  update: dagger.update
};
await coatWeaponWithPoison(lvl5Actor, serpentPoison, arrows);
assert.equal(arrows.flags[MODULE_ID].coatedPoison.hitsRemaining, 3);
await consumePoisonHit(arrows);
assert.equal(arrows.flags[MODULE_ID].coatedPoison.hitsRemaining, 2);
await consumePoisonHit(arrows);
assert.equal(arrows.flags[MODULE_ID].coatedPoison.hitsRemaining, 1);
await consumePoisonHit(arrows);
assert.equal(arrows.flags[MODULE_ID].coatedPoison, undefined);

const hudSrc = fs.readFileSync(path.join(SCRIPTS, "apps/hud.mjs"), "utf8");
assert.ok(!hudSrc.includes('activeBrands(item, actor).includes("keen")'), "hud.mjs must use .some() for keen brand");
assert.ok(!hudSrc.includes('activeBrands(item, actor).includes("instantSwitch")'), "hud.mjs must use .some() for instantSwitch brand");
assert.ok(hudSrc.includes('f.coatedPoison?.name') && hudSrc.includes('action: "cleanPoison"'), "hud.mjs must show coatedPoison pill and cleanPoison button");

const chg6 = intoxicationEffectChanges(6, { system: { details: {} }, items: [{ type: "class", system: { levels: 5 } }] });
assert.ok(chg6.some(c => c.key === "system.attributes.hp.tempmax" && c.value === "-5"), "Intox level 6 must use class-summed level");


// 5. Time-based oil expiration
globalThis.game.time.worldTime = 10000;
const oiledSword = {
  id: "sw_oil",
  name: "Espada",
  type: "weapon",
  system: { properties: new Set(["mgc"]) },
  flags: {
    [MODULE_ID]: {
      coatedOil: { id: "oil-fire", name: "Aceite de fuego", prep: "normal", addedMgc: true, appliedWorldTime: 1000 },
      llOils: [{ id: "ll-oil-accuracy", name: "Aceite de precisión", appliedWorldTime: 1000 }]
    }
  },
  async update(patch) {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "system.properties") this.system.properties = new Set(v);
      else if (k.includes(".-=")) {
        const key = k.split(".-=")[1];
        delete this.flags[MODULE_ID][key];
      }
    }
  }
};
const oilActor = { name: "Oil Tester", items: [oiledSword] };
const expNotDue = await expireOilsForActor(oilActor, { notify: false });
// At worldTime=10000, elapsed=9000 >= 3600 (coatedOil expired!), llOil elapsed=9000 < 86400 (still active)
assert.equal(expNotDue, 1, "coatedOil should expire after 1h while llOil lasts 24h");
assert.equal(oiledSword.flags[MODULE_ID].coatedOil, undefined);
assert.equal(oiledSword.system.properties.has("mgc"), false, "addedMgc should be removed on oil expiration");
assert.equal(oiledSword.flags[MODULE_ID].llOils.length, 1);

globalThis.game.time.worldTime = 1000 + 90000;
const expLL = await expireOilsForActor(oilActor, { notify: false });
assert.equal(expLL, 1, "llOil should expire after 24h");
assert.equal(oiledSword.flags[MODULE_ID].llOils, undefined);

// 6. Selective refresh of imported items (preserving aa-brands-block & aa-lore)
const customBrands = '<div class="aa-brands-block"><p>Custom Brand</p></div>';
const customLore = '<blockquote class="aa-lore"><p>Forjado en el Monte</p></blockquote>';
const importedItem = {
  name: "Daga",
  img: "icons/old-wrong-icon.webp",
  flags: { [MODULE_ID]: { id: "dagger" } },
  system: { description: { value: `<p>Vieja descripción</p>${customBrands}${customLore}` } },
  async update(patch) {
    if (patch.img) this.img = patch.img;
    if (patch["system.description.value"]) this.system.description.value = patch["system.description.value"];
  }
};
globalThis.game.items = [importedItem];
globalThis.game.actors = [];
const refRes = await refreshImportedItems({ dryRun: false });
assert.equal(refRes.updated, 1);
assert.ok(importedItem.img !== "icons/old-wrong-icon.webp", "Icon should be refreshed");
assert.ok(importedItem.system.description.value.includes(customBrands), "aa-brands-block must be preserved");
assert.ok(importedItem.system.description.value.includes(customLore), "aa-lore must be preserved");

// 7. HUD Addiction selector, Arsenal property filters & BG3 Deck pills
assert.ok(hudSrc.includes("AddictSelectTitle") && hudSrc.includes("DialogV2?.prompt"), "HUD must show addiction selector when multiple addictions exist");
assert.ok(hudSrc.includes("arsenalProp") && hudSrc.includes("ArsenalPropMagic"), "HUD must support Arsenal property filters");
// 1.60: en la barra de BG3, intoxicación y adicciones van en el riel (recoverIntox / clearAddiction) y limpiar
// veneno, aceite o hierba es una casilla del arma (sale de toolsOf: cleanPoison / cleanOil / cleanHerb; lo comprueba
// weapon-coatings con la barra de verdad); en el panel siguen las pastillas (AddictChip).
const deckSrc = hudSrc.slice(hudSrc.indexOf("function weaponCells"), hudSrc.indexOf("/** HTML del panel. */"));
assert.ok(deckSrc.includes('"recoverIntox"') && deckSrc.includes('"clearAddiction"') && deckSrc.includes("for (const tool of w.tools)") && hudSrc.includes("AddictChip"), "BG3 Deck must surface intoxication, addictions and the weapon tools (coating cleaning)");


// 8. Cold Iron +1d4 vs Fey (value, subtype or custom) & HUD inspect action
const coldIronUrumi = {
  id: "urumi_ci",
  name: "Urumi",
  type: "weapon",
  system: { properties: new Set(["aaColdIron"]), damage: { base: { number: 3, denomination: 4, types: ["slashing"] } } },
  flags: { [MODULE_ID]: { material: "coldIron" } }
};
const feySubtypeTarget = { actor: { system: { details: { type: { value: "humanoid", subtype: "fey" } } } } };
globalThis.game.user.targets = new Set([feySubtypeTarget]);
const ciCfg = { subject: { type: "attack", item: coldIronUrumi, actor: lvl5Actor }, rolls: [{ parts: ["3d4", "@mod"], options: { type: "slashing", types: ["slashing"] } }] };
onPreDamage(ciCfg);
assert.equal(ciCfg.rolls.length, 2, "Cold Iron must add 1d4 extra damage against fey (even in subtype/custom)");
assert.deepEqual(ciCfg.rolls[1].parts, ["1d4"]);
globalThis.game.user.targets = new Set();

assert.ok(hudSrc.includes('{ action: "inspect", label: loc("Forge.InspectItem")'), "Inspect item button must use action: inspect, not close");
const ciBane = baneSpecOf(coldIronUrumi);
assert.deepEqual(ciBane, { source: "material:aaColdIron", creatureTypes: ["fey"], dieCount: 1, dieFaces: 4, damageType: "slashing", durationHours: 0 });


assert.equal(matchesCreatureType({ system: { details: { type: { value: "humanoid", subtype: "Feérico" } } } }, "fey"), true);
assert.equal(matchesCreatureType({ system: { details: { type: { value: "undead" } } } }, ["fiend", "undead"]), true);
assert.deepEqual(baneSpecOf({
  type: "weapon",
  system: { properties: new Set(["aaSlaying"]), damage: { base: { types: ["piercing"] } } },
  flags: { [MODULE_ID]: { id: "dragonbane-crossbow", props: { aaSlaying: "dragon" } } }
}), { source: "prop:aaSlaying", creatureTypes: ["dragon"], dieCount: 2, dieFaces: 10, damageType: "piercing", durationHours: 0 });
assert.deepEqual(baneSpecOf({
  type: "weapon",
  system: { properties: new Set(), damage: { base: { types: ["slashing"] } } },
  flags: { [MODULE_ID]: { nybor: [{ key: "sacred", tier: "rare" }], nyborTier: "rare" } }
}), { source: "nybor:sacred", creatureTypes: ["fiend", "undead"], dieCount: 2, dieFaces: 6, damageType: "radiant", durationHours: 0 });

console.log("fixes-poisons-brands.test.mjs: all assertions passed");

// Regresión v1.75.7: poisonSpecOf con ActivityCollection (Map) en venenos personalizados
{
  const { poisonSpecOf } = await importScript("engine/poisons.mjs");
  const customPoison = {
    id: "custPoison1",
    name: "Veneno de araña casero",
    system: {
      activities: new Map([
        ["save1", { type: "save", save: { dc: { formula: "14" }, ability: ["con"] }, damage: { parts: [{ number: 2, denomination: 8, types: ["poison"] }] } }]
      ])
    }
  };
  const sp = poisonSpecOf(customPoison);
  assert.equal(sp.dc, 14, "poisonSpecOf lee CD desde Map/ActivityCollection");
  assert.equal(sp.damage, "2d8", "poisonSpecOf lee daño desde Map/ActivityCollection");
}
