import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const MODULE_ID = "armas-ampliadas";
const esRaw = JSON.parse(readFileSync(new URL("../lang/es.json", import.meta.url), "utf8"));
const flat = (obj, pfx = "") => Object.entries(obj).reduce((a, [k, v]) => {
  const key = pfx ? `${pfx}.${k}` : k;
  return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a);
}, {});
const ES = flat(esRaw);

globalThis.foundry = {
  applications: { api: { ApplicationV2: class {}, DialogV2: {} } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => JSON.parse(JSON.stringify(x)),
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => {
      const ks = p.split("."), last = ks.pop();
      let cur = o;
      for (const k of ks) cur = (cur[k] ??= {});
      cur[last] = v;
    }
  }
};
globalThis.game = {
  i18n: {
    lang: "es",
    localize: (k) => ES[k] ?? k,
    format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k)
  },
  time: { worldTime: 1000 },
  settings: { get: () => true }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async () => ({}) };
globalThis.ui = { notifications: { info: () => {}, warn: () => {}, error: () => {} } };

const { CATALOG, byId } = await import("../scripts/data/catalog.mjs");
const { GEAR } = await import("../scripts/data/gear.mjs");
const { LL_BRANDS, LL_OILS, LL_MOD_ITEMS } = await import("../scripts/data/locked-loaded.mjs");
const { buildItem, buildGear } = await import("../scripts/build.mjs");
const { llMaxReload, llReloadOf, llMaxRel, llRelOf, llReloadWeapon, llMaintainWeapon, llHummingbirdReload, llQualityOf, isLLMalfunctioned, llFixMalfunction, llLoudDistance, llUseHexBreaker, llTriggerSpellSink, onGunPreAttack, onGunRolled } = await import("../scripts/engine/guns.mjs");
const { coatFirearmWithLLOil, llOilsOf } = await import("../scripts/engine/oils.mjs");
const { applyFirearmBrand, removeFirearmBrand, applyFirearmQuality, applyUpgrade, removeUpgrade, upgradeDefFor, upgradeOptions } = await import("../scripts/upgrades.mjs");
const { hudModel, hudHTML, hudAction } = await import("../scripts/apps/hud.mjs");
const { consumablesPool } = await import("../scripts/loot.mjs");
const { onBuildAttack } = await import("../scripts/engine/attack.mjs");
const { onPreDamage, onCalculateDamage } = await import("../scripts/engine/damage.mjs");

function makeItem(doc, actor = null) {
  const item = globalThis.foundry.utils.deepClone(doc);
  if (!item.id) item.id = item._id ?? Math.random().toString(36).slice(2, 18);
  item.actor = actor;
  item.system.properties = new Set(item.system.properties ?? []);
  item.system.activities = new Map(Object.entries(item.system.activities ?? {}));
  item.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "system.properties") item.system.properties = new Set(v);
      else if (k.includes(".-=")) {
        const [parent, delKey] = k.split(".-=");
        const obj = globalThis.foundry.utils.getProperty(item, parent);
        if (obj) delete obj[delKey];
      } else {
        globalThis.foundry.utils.setProperty(item, k, v);
      }
    }
    return item;
  };
  item.setFlag = async (ns, k, v) => { (item.flags[ns] ??= {})[k] = v; return item; };
  item.delete = async () => { if (actor) actor.items = actor.items.filter(x => x !== item); };
  return item;
}

// 1. Catalog counts & build
const llWeapons = CATALOG.filter(e => e.book === "lockedLoaded" && e.kind === "weapon");
assert.equal(llWeapons.length, 26, "Expected 26 Locked & Loaded firearms");
assert.equal(LL_BRANDS.length, 11, "Expected 11 Firearm Brands");
assert.equal(LL_OILS.length, 21, "Expected 21 Firearm Oils");
assert.equal(LL_MOD_ITEMS.length, 26, "Expected 26 Firearm Mod items");

const coatPistol = buildItem(byId("ll-coat-pistol"));
assert.equal(coatPistol.system.damage.base.bonus, "2", "Coat Pistol deals flat 2 piercing");

const cyclone = buildItem(byId("ll-cyclone"));
assert.equal(cyclone.system.activities.aaAttack00000000.attack.ability, "str", "Bulky firearm uses STR");
assert.ok(cyclone.system.activities.aaReload00000000, "Reload activity built");
assert.ok(cyclone.system.activities.aaMaintain000000, "Maintain activity built");

// 2. Reload & Reliability & Maintenance
const gunOilDoc = buildGear(GEAR.find(g => g.id === "ll-gun-oil"));
const actor = { name: "Artillero", items: [], system: { abilities: { str: { mod: 2 }, dex: { mod: 4 } }, attributes: { prof: 3 }, traits: { size: "med" } } };
const oilInv = makeItem({ ...gunOilDoc, system: { ...gunOilDoc.system, quantity: 2 } }, actor);
const gun = makeItem(cyclone, actor);
actor.items.push(gun, oilInv);

assert.equal(llMaxReload(gun), 10);
assert.equal(llReloadOf(gun), 10);
assert.equal(llMaxRel(gun), 6);
assert.equal(llRelOf(gun), 6);

await gun.setFlag(MODULE_ID, "llReload", 0);
await gun.setFlag(MODULE_ID, "llRel", 2);
await llReloadWeapon(gun);
assert.equal(llReloadOf(gun), 10);
assert.equal(llRelOf(gun), 1, "Reloading drops reliability to 1");

// Blocked at rel 1 without Young Junker
const blocked = await llReloadWeapon(gun);
assert.equal(blocked, 0, "Cannot reload at reliability 1");

// 1.72.0: el mantenimiento pide kit de armero y aceite de arma (L&L: «requires the use of a gunsmith's kit and gun oil»).
assert.equal(await llMaintainWeapon(actor, gun), false, "Sin kit de armero no se puede mantener");
assert.equal(llRelOf(gun), 1);
assert.equal(oilInv.system.quantity, 2, "Sin kit no se gasta aceite");
actor.items.push(makeItem(buildGear(GEAR.find(g => g.id === "ll-gunsmiths-kit")), actor));
// 1.73.0: con el kit, el panel ofrece el banco de armero y cuenta las armas que piden atención (fiabilidad ≤ 2).
const gm = hudModel(actor);
assert.ok(gm?.gunsmith, "el modelo del panel sabe que hay kit de armero");
assert.equal(gm.gunsmith.attention, 1, "el ciclón con fiabilidad 1 pide atención");
assert.match(hudHTML(gm), /data-aa-hud="gunsmith"/, "botón del banco de armero en el panel");

// Maintain restores reliability and consumes 1 gun oil
const maintained = await llMaintainWeapon(actor, gun);
assert.equal(maintained, true);
assert.equal(llRelOf(gun), 6);
assert.equal(oilInv.system.quantity, 1);

// 3. Firearm Oils & Oil Tank (2 oils)
const elemOil = makeItem(buildGear(GEAR.find(g => g.id === "ll-oil-elemental")), actor);
const vicOil = makeItem(buildGear(GEAR.find(g => g.id === "ll-oil-vicious")), actor);
await coatFirearmWithLLOil(actor, elemOil, gun, "lightning");
await coatFirearmWithLLOil(actor, vicOil, gun, null);
assert.equal(llOilsOf(gun).length, 1, "Without Oil Tank only 1 oil active");
gun.system.properties.add("aaModOilTank");
await coatFirearmWithLLOil(actor, elemOil, gun, "lightning");
assert.equal(llOilsOf(gun).length, 2, "With Oil Tank 2 different oils active");

// 4. Firearm Brands
await applyFirearmBrand(gun, "bunkerBreaker");
assert.equal(llMaxReload(gun), 11, "Bunker Breaker adds +1 max reload");
await applyFirearmBrand(gun, "shootersStock");
assert.equal(llMaxRel(gun), 8, "Shooter's Stock uses d8 reliability");
await applyFirearmBrand(gun, "vortex");
assert.equal(gun.flags[MODULE_ID].props.aaLLAuto, "6", "Vortex adds +2 to Auto (4 -> 6)");
await removeFirearmBrand(gun);
assert.equal(gun.flags[MODULE_ID].props.aaLLAuto, "4", "Removing Vortex restores Auto (4)");

// 5. Slot conflicts in upgrades
gun.system.properties.add("aaModLightBuild");
assert.equal(upgradeDefFor(gun, "aaModTechScope")?.conflicts?.includes("aaModLightBuild"), true, "Light Build conflicts with Sight mods");

// 6. Attack & Damage engine integration
gun.system.properties.add("aaModArcaneReceiver2");
const atkCfg = { parts: [], options: {}, subject: { item: gun, actor, type: "attack" } };
onBuildAttack({ subject: { item: gun, actor, type: "attack" } }, atkCfg);
assert.ok(atkCfg.parts.includes("2"), "Arcane Receiver +2 adds +2 to attack");

const dmgCfg = {
  rolls: [{ parts: ["4d4"], options: { type: "slashing", types: ["slashing"], properties: [...gun.system.properties] } }],
  subject: { item: gun, actor, type: "attack" }
};
onPreDamage(dmgCfg);
assert.ok(dmgCfg.rolls[0].parts.includes("2"), "Arcane Receiver +2 adds +2 to damage");
assert.ok(dmgCfg.rolls.some(r => r.options?.type === "lightning" && r.parts.includes("1d4")), "Elemental Oil adds 1d4 lightning");


// 7. Prismatic Focuser damage type override
gun.system.properties.add("aaModPrismaticFocuser");
await gun.setFlag(MODULE_ID, "prismaticType", "radiant");
const pDmgCfg = {
  rolls: [{ parts: ["4d4"], options: { type: "slashing", types: ["slashing"], properties: [...gun.system.properties] } }],
  subject: { item: gun, actor, type: "attack" }
};
onPreDamage(pDmgCfg);
assert.equal(pDmgCfg.rolls[0].options.type, "radiant", "Prismatic Focuser overrides damage type");

// 8. Firearm Quality & Malfunction
await applyFirearmQuality(gun, "broken");
assert.equal(llQualityOf(gun), "broken");
assert.equal(onGunPreAttack({ subject: { item: gun, actor } }), false, "Broken firearm blocks attack");

await applyFirearmQuality(gun, "poor");
{ // Sin reglas de fallo conserva la de su libro; con ellas, la calidad pobre suma 1 al número (misfires.test).
  const before = globalThis.game.settings?.get;
  globalThis.game.settings = { ...(globalThis.game.settings ?? {}), get: (m, k) => k === "misfireRules" ? "off" : before?.(m, k) };
  await onGunRolled([{ d20: { total: 1 } }], { subject: { item: gun, actor } });
  globalThis.game.settings = { ...globalThis.game.settings, get: before };
}
assert.equal(isLLMalfunctioned(gun), true, "Poor firearm malfunctions on natural 1");
assert.equal(onGunPreAttack({ subject: { item: gun, actor } }), false, "Malfunctioned firearm blocks attack");
await llFixMalfunction(gun);
assert.equal(isLLMalfunctioned(gun), false, "Fix malfunction clears state");
await applyFirearmQuality(gun, "premium");

// 9. Hummingbird Free Reload & Maintenance Reset
await applyFirearmBrand(gun, "hummingbird");
await gun.setFlag(MODULE_ID, "llReload", 2);
assert.equal(await llHummingbirdReload(gun), 10, "Hummingbird free reload works once");
await gun.setFlag(MODULE_ID, "llReload", 1);
assert.equal(await llHummingbirdReload(gun), 0, "Hummingbird free reload blocked until maintained");
const oilInv2 = makeItem({ ...gunOilDoc, system: { ...gunOilDoc.system, quantity: 1 } }, actor);
actor.items.push(oilInv2);
await llMaintainWeapon(actor, gun);
assert.equal(await llHummingbirdReload(gun), 10, "Hummingbird free reload works again after maintenance");

// 10. Loud Distance
assert.equal(llLoudDistance(gun), 1600, "Cyclone 4d4 audible distance = 1600 ft");
gun.system.properties.add("aaModSuppressor");
assert.equal(llLoudDistance(gun), 30, "Suppressor reduces audible distance to 30 ft");

// 11. HUD Model integration
gun.system.equipped = true;
await gun.setFlag(MODULE_ID, "llReload", 0);
await gun.setFlag(MODULE_ID, "llRel", 2);
const hm = hudModel(actor);
assert.equal(hm.weapons.length, 1);
const hw = hm.weapons[0];
assert.ok(hw.states.some(s => s.key === "llLoaded" && s.css === "bad"), "HUD shows empty reload state");
assert.ok(hw.states.some(s => s.key === "llRel" && s.css === "warn"), "HUD shows low reliability warn state");
assert.ok(hw.states.some(s => s.key === "llQuality"), "HUD shows firearm quality");
assert.ok(hw.states.some(s => s.key === "prismatic"), "HUD shows prismatic type");
assert.ok(hw.states.some(s => s.key === "llMods"), "HUD shows installed mods count");
assert.ok(hw.actions.some(a => a.activity === "aaReload00000000" && a.urgent), "HUD marks Reload urgent when 0");
assert.ok(hw.actions.some(a => a.activity === "aaMaintain000000" && a.urgent), "HUD marks Maintain urgent when rel <= 2");


// 12. Shotproof Armor (immunity to <5 projectile piercing/slashing)
const shotArmor = makeItem({
  name: "Cuero antibalas",
  type: "equipment",
  flags: { [MODULE_ID]: {} },
  system: { equipped: true, type: { value: "light" }, properties: ["aaShotproof"], price: { value: 110, denomination: "gp" } }
}, actor);
actor.system.attributes = { ...actor.system.attributes, ac: { equippedArmor: shotArmor } };
const dmgsLow = [{ type: "piercing", value: 4, properties: new Set(["amm"]) }];
onCalculateDamage(actor, dmgsLow, {});
assert.equal(dmgsLow[0].value, 0, "Shotproof negates <5 projectile piercing damage");
const dmgsHigh = [{ type: "piercing", value: 5, properties: new Set(["amm"]) }];
onCalculateDamage(actor, dmgsHigh, {});
assert.equal(dmgsHigh[0].value, 5, "Shotproof allows >=5 projectile piercing damage");

// 13. Repeating Crossbow conversion & revert
const lxb = makeItem({
  name: "Ballesta ligera",
  type: "weapon",
  flags: { [MODULE_ID]: {} },
  system: { type: { value: "simpleR", baseItem: "lightcrossbow" }, properties: ["amm", "lod", "two"], price: { value: 25, denomination: "gp" }, activities: {} }
}, actor);
await applyUpgrade(actor, lxb, "aaLLRepeatingCrossbow", null, { pay: false });
assert.equal(lxb.system.properties.has("lod"), false, "Repeating Crossbow removes Loading");
assert.equal(lxb.system.properties.has("aaLLReload"), true, "Repeating Crossbow adds aaLLReload");
assert.equal(lxb.system.properties.has("aaLLRepeating"), true, "Repeating Crossbow adds aaLLRepeating");
assert.equal(lxb.flags[MODULE_ID].props.aaLLReload, "6", "Light Crossbow gains Reload (6)");
assert.equal(lxb.system.type.value, "martialR", "Repeating Crossbow becomes martial");
await removeUpgrade(actor, lxb, "aaLLRepeatingCrossbow");
assert.equal(lxb.system.properties.has("lod"), true, "Removing Repeating Crossbow restores Loading");
assert.equal(lxb.system.type.value, "simpleR", "Removing Repeating Crossbow restores simpleR");


// 14. Loot consumablesPool includes L&L oils
const cPool = consumablesPool("legendary");
assert.ok(cPool.some(x => x.entry?.id === "ll-oil-elemental"), "consumablesPool includes L&L oils");
assert.ok(cPool.some(x => x.entry?.id === "ll-gun-oil"), "consumablesPool includes L&L Gun Oil");

// 15. Spell Sink & Hex-Breaker Rifling
gun.system.properties.add("aaModSpellSink");
gun.system.properties.add("aaModHexBreakerRifling");
gun.system.attunement = "required";
gun.system.attuned = true;
await gun.setFlag(MODULE_ID, "llReload", 2);
const refilled = await llTriggerSpellSink({ item: { type: "spell", system: { level: 3 } }, actor });
assert.equal(refilled, 1, "Spell Sink refilled 1 firearm");
assert.equal(llReloadOf(gun), 5, "Spell Sink added +3 reload (2 -> 5)");

assert.equal(await llUseHexBreaker(gun), true, "Hex-Breaker can be triggered");
assert.equal(gun.flags[MODULE_ID].hexBreakerUsed, true);
const hm2 = hudModel(actor);
assert.ok(hm2.weapons[0].states.some(s => s.key === "hexBreaker" && s.css === "warn"), "HUD shows Hex-Breaker used");


// 16. Bipod (+2 while prone) & Siege + Bunker Breaker vs objects
gun.system.properties.add("aaModBipodLL");
actor.statuses = new Set(["prone"]);
const bipodAtk = { parts: [], options: {}, subject: { item: gun, actor, type: "attack" } };
onBuildAttack({ subject: { item: gun, actor, type: "attack" } }, bipodAtk);
assert.ok(bipodAtk.parts.includes("2"), "Bipod adds +2 attack while prone");

gun.system.properties.add("aaLLSiege");
await applyFirearmBrand(gun, "bunkerBreaker");
const objTarget = { actor: { type: "vehicle", name: "Carreta", system: { details: { type: { value: "object" } } } } };
globalThis.game.user = { targets: new Set([objTarget]), isGM: false };
const siegeDmg = {
  rolls: [{ parts: ["4d4"], options: { type: "slashing", types: ["slashing"], properties: [...gun.system.properties] } }],
  subject: { item: gun, actor, type: "attack" }
};
onPreDamage(siegeDmg);
assert.ok(siegeDmg.rolls[0].parts.some(p => String(p).includes("* 2") && String(p).includes("3")), "Siege doubles and Bunker Breaker adds +prof against objects");
globalThis.game.user.targets = new Set();

// 17. HUD Illuminator & Double-Barrel tools
gun.system.properties.add("aaModIlluminator");
gun.system.properties.add("aaModDoubleBarrel");
await gun.setFlag(MODULE_ID, "llReload", 4);
const hm3 = hudModel(actor);
assert.ok(hm3.weapons[0].tools.some(t => t.action === "illuminator"), "HUD shows Illuminator toggle");
assert.ok(hm3.weapons[0].tools.some(t => t.action === "doubleBarrel"), "HUD shows Double-Barrel attack");


// 18. Clean weapon name on upgrade + Dedicated HUD Upgrades & Firearm Maintenance panel
const cleanSword = makeItem({
  name: "Espada larga",
  type: "weapon",
  flags: { [MODULE_ID]: {} },
  system: { equipped: true, type: { value: "martialM" }, properties: ["ver"], price: { value: 15, denomination: "gp" }, damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } }
}, actor);
await applyUpgrade(actor, cleanSword, "aaBleeding", null, { pay: false });
assert.equal(cleanSword.name, "Espada larga", "Upgrade must NOT alter weapon name");

const hm4 = hudModel(actor);
const gunHud = hm4.weapons.find(w => w.name === gun.name);
assert.ok(gunHud.upgrades.length > 0, "HUD lists structured weapon upgrades & mods");
assert.ok(gunHud.upgrades.some(u => u.kind === "mod" && u.slot && u.desc), "HUD shows mod slot tag & visible description");
assert.ok(gunHud.firearm && gunHud.firearm.reload && gunHud.firearm.rel, "HUD includes dedicated firearm maintenance panel");
const collapsedHud = hudHTML(hm4);
assert.ok(collapsedHud.includes('data-aa-hud="toggleUpgrades"') && collapsedHud.includes('data-aa-hud="toggleFirearm"') && collapsedHud.includes('data-aa-hud="rename"'), "HUD shows upgrades button, firearm maintenance button, and rename button");
await hudAction(actor, "toggleUpgrades", { item: gun.id });
await hudAction(actor, "toggleFirearm", { item: gun.id });
const renderedHud = hudHTML(hm4);
assert.ok(renderedHud.includes("aa-hud-upgrades") && renderedHud.includes("aa-hud-upg-desc") && renderedHud.includes("aa-hud-firearm-drawer"), "Expanded HUD renders upgrade descriptions and firearm maintenance drawer");


// 19. Regression check: all GEAR ActiveEffect changes have valid v14 string type >= 3 chars
for (const g of GEAR) {
  const built = buildGear(g);
  for (const ef of (built.effects ?? [])) {
    for (const ch of (ef.changes ?? [])) {
      assert.equal(typeof ch.type, "string", `${g.id} ActiveEffect change.type must be string`);
      assert.ok(ch.type.length >= 3, `${g.id} ActiveEffect change.type '${ch.type}' must be >= 3 chars`);
    }
  }
}

// 20. Regression check: upgradeOptions runs cleanly on all item types & all UPGRADES craft keys exist
for (const it of [gun, cleanSword]) {
  for (const u of upgradeOptions(it)) {
    assert.ok(ES[`AA.Upgrade.Craft.${u.craft}`], `Missing Upgrade.Craft.${u.craft} for ${u.key}`);
  }
}
const lightArm = makeItem({ name: "Cuero", type: "equipment", system: { type: { value: "light" }, properties: [], price: { value: 10, denomination: "gp" } }, flags: {} }, actor);
const heavyArm = makeItem({ name: "Placas", type: "equipment", system: { type: { value: "heavy" }, properties: [], price: { value: 1500, denomination: "gp" } }, flags: {} }, actor);
const shieldIt = makeItem({ name: "Escudo", type: "equipment", system: { type: { value: "shield" }, properties: [], price: { value: 10, denomination: "gp" } }, flags: {} }, actor);
for (const it of [lightArm, heavyArm, shieldIt]) {
  for (const u of upgradeOptions(it)) {
    assert.ok(ES[`AA.Upgrade.Craft.${u.craft}`], `Missing Upgrade.Craft.${u.craft} for ${u.key}`);
  }
}
assert.ok(upgradeOptions(lightArm).some(u => u.key === "aaShotproof"), "aaShotproof available on light armor");
assert.ok(upgradeOptions(heavyArm).length > 0, "upgradeOptions works on heavy armor");
assert.ok(upgradeOptions(shieldIt).length > 0, "upgradeOptions works on shield");
assert.ok(upgradeOptions(gun).length > 0, "upgradeOptions works on firearm");


// 21. Regression check: enchant / material / runestone / arcane / nybor must NOT mutate item.name
const { enchant } = await import("../scripts/enchant.mjs");
const { applyMaterial } = await import("../scripts/materials.mjs");
const { applyRunestone } = await import("../scripts/runestones.mjs");
const { applyArcane } = await import("../scripts/arcane.mjs");
const { applyNybor } = await import("../scripts/nybor.mjs");
const pureSword = makeItem({
  name: "Espada larga",
  type: "weapon",
  flags: { [MODULE_ID]: {} },
  system: { equipped: true, type: { value: "martialM" }, properties: ["ver"], price: { value: 15, denomination: "gp" }, damage: { base: { number: 1, denomination: 8, types: ["slashing"] } }, activities: { aaAttack00000000: { id: "aaAttack00000000", type: "attack", damage: { parts: [] } } } }
}, actor);
await applyMaterial(pureSword, "masterwork");
assert.equal(pureSword.name, "Espada larga", "Masterwork must NOT rename weapon");
await enchant(actor, pureSword, "aaVoltaic", null, { pay: false });
assert.equal(pureSword.name, "Espada larga", "Enchant must NOT rename weapon");
await applyUpgrade(actor, pureSword, "aaRunic", null, { pay: false });
await applyRunestone(actor, pureSword, "tempest", null, { pay: false });
assert.equal(pureSword.name, "Espada larga", "Runestone must NOT rename weapon");
await applyArcane(actor, pureSword, "improvedCritical", 0, null, { pay: false });
assert.equal(pureSword.name, "Espada larga", "Arcane must NOT rename weapon");
const pureShield = makeItem({
  name: "Escudo",
  type: "equipment",
  flags: { [MODULE_ID]: {} },
  system: { equipped: true, type: { value: "shield" }, armor: { value: 2 }, properties: [], price: { value: 10, denomination: "gp" } }
}, actor);
await applyNybor(actor, pureShield, "ofLuck", "rare", null, { pay: false });
assert.equal(pureShield.name, "Escudo", "Nybor must NOT rename item");


// 22. Regression check: ForgeApp renders upgrades tab cleanly for firearms (no this.pick undefined)
globalThis.foundry.applications.api.ApplicationV2 = class {
  constructor() {}
  render() {}
};
globalThis.game.actors = { contents: [actor], get: (id) => (id === actor.id ? actor : null), [Symbol.iterator]: () => [actor][Symbol.iterator]() };
const { ForgeApp } = await import("../scripts/apps/forge-app.mjs");
const app = new ForgeApp({ actor });
app.sel.tab = "upgrades";
app.sel.uitem = gun.id;
const forgeHtml = await app._renderHTML();
assert.ok(forgeHtml.includes('name="llBrand"') && forgeHtml.includes('name="llQuality"'), "ForgeApp renders llBrand and llQuality on firearms without error");


// 23. Unified firearm rules & firearmRules world setting (unified / lockedLoadedOnly / classic)
const { isLLFirearm, capacityOf, misfireOf } = await import("../scripts/engine/guns.mjs");
const corePistol = makeItem(CATALOG.find(e => e.id === "blackpowder-pistol") ? buildItem(CATALOG.find(e => e.id === "blackpowder-pistol")) : {
  name: "Pistola de pólvora negra", type: "weapon", flags: { [MODULE_ID]: { id: "blackpowder-pistol" } },
  system: { equipped: true, ammunition: { type: "firearmBullet" }, properties: ["amm", "aaBlackpowder", "lod", "lgt"], damage: { base: { number: 1, denomination: 10, types: ["piercing"] } } }
}, actor);
const matchlock = makeItem(buildItem(CATALOG.find(e => e.id === "matchlock-musket")), actor);
const leverRifle = makeItem(buildItem(CATALOG.find(e => e.id === "aa-lever-action-rifle")), actor);
const galoreArq = makeItem(buildItem(CATALOG.find(e => e.id === "arquebus")), actor);
const chukonu = makeItem(buildItem(CATALOG.find(e => e.id === "chu-ko-nu")), actor);

assert.equal(isLLFirearm(corePistol), true, "Unified: Core pistol uses L&L rules");
assert.equal(llMaxReload(corePistol), 1, "Unified: Core pistol reload = 1");
assert.equal(llMaxRel(corePistol), 6, "Unified: Core pistol reliability = d6");
assert.equal(llMaxRel(matchlock), 4, "Unified: Matchlock reliability = d4");
assert.equal(llMaxReload(leverRifle), 6, "Unified: Lever-action rifle reload = 6");
assert.equal(llMaxRel(leverRifle), 8, "Unified: Lever-action rifle reliability = d8");
assert.equal(misfireOf(galoreArq), 2, "Unified: misfires too");
assert.equal(isLLFirearm(chukonu), false, "Chu-ko-nu crossbow is NOT a firearm");
assert.equal(capacityOf(chukonu), 6, "Chu-ko-nu keeps classic aaCapacity = 6");
assert.ok(corePistol.system.activities.get("aaMaintain000000"), "Core pistol has Maintain activity");

const origSettingsGet = globalThis.game.settings?.get;
globalThis.game.settings = { ...(globalThis.game.settings ?? {}), get: (m, k) => k === "firearmRules" ? "classic" : origSettingsGet?.(m, k) };
assert.equal(isLLFirearm(gun), false, "Classic mode disables L&L rules on gun");
assert.equal(llMaxRel(gun), 0, "Classic mode disables L&L reliability");
assert.equal(misfireOf(galoreArq), 2, "Classic: same number");
assert.equal(capacityOf(galoreArq), 1, "Classic mode restores Galore capacity");

globalThis.game.settings = { ...(globalThis.game.settings ?? {}), get: (m, k) => k === "firearmRules" ? "lockedLoadedOnly" : origSettingsGet?.(m, k) };
assert.equal(isLLFirearm(gun), true, "lockedLoadedOnly enables L&L gun");
assert.equal(isLLFirearm(galoreArq), false, "lockedLoadedOnly leaves Galore gun classic");
assert.equal(misfireOf(galoreArq), 2, "lockedLoadedOnly: same number");

globalThis.game.settings = { ...(globalThis.game.settings ?? {}), get: (m, k) => k === "firearmRules" ? "unified" : origSettingsGet?.(m, k) };


// 24. Environmental protection: Hunter-Killer & Waterproofing Oil block setWet(true)
const { setWet } = await import("../scripts/engine/attack.mjs");
const hkGun = makeItem({
  name: "Hunter Gun", type: "weapon",
  flags: { [MODULE_ID]: { llBrand: "hunterKiller" } },
  system: { properties: ["aaBlackpowder", "aaLLReload", "aaLLReliability"], ammunition: { type: "firearmBullet" } }
}, actor);
assert.equal(await setWet(hkGun, true), false, "Hunter-Killer gun is immune to getting wet");
assert.ok(!hkGun.flags[MODULE_ID].wet, "Hunter-Killer wet flag remains unset");


// 25. Dragonslayer Oil vs Dragon (including accented 'Dragón' & Midi workflow.targets) + ranged onBuildAttack
const dragonTarget = { actor: { name: "Dragón joven", system: { details: { type: { value: "dragon", custom: "Dragón" } } } }, center: { x: 100, y: 0 } };
globalThis.game.user = { targets: new Set([dragonTarget]), isGM: true };
globalThis.canvas = { tokens: { placeables: [dragonTarget] }, grid: { measurePath: () => ({ distance: 30 }) } };
const dragonAtk = { parts: [], options: {}, subject: { item: gun, actor, type: "attack" } };
onBuildAttack({ subject: { item: gun, actor, type: "attack" } }, dragonAtk);

const dragonSword = makeItem({
  name: "Espada larga", type: "weapon",
  flags: { [MODULE_ID]: { coatedOil: { id: "oil-dragonslayer-1", baseKey: "dragonslayer", name: "Dragonslayer's Oil", creature: "dragon", dmg: "1d6" } } },
  system: { properties: ["mgc"], damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } }
}, actor);
globalThis.game.user = { targets: new Set(), isGM: true };
const oilDmgCfg = {
  workflow: { targets: new Set([{ document: dragonTarget }]) },
  rolls: [{ parts: ["1d8", "@mod"], options: { type: "slashing", types: ["slashing"], properties: ["mgc"] } }],
  subject: { item: dragonSword, actor, type: "attack" }
};
onPreDamage(oilDmgCfg);
assert.ok(oilDmgCfg.rolls[0].parts.includes("1d6"), "Dragonslayer Oil adds 1d6 to base damage parts against dragon even via workflow.targets");


// 26. Monster Hunter oil save cards (Dragonslayer, Dismantling, Nerve) + aa-mh-oil-save action
const { mhOilSaveSpec } = await import("../scripts/engine/oils.mjs");
const { onDamageRolled } = await import("../scripts/engine/damage.mjs");
const { onCardAction } = await import("../scripts/engine/cards.mjs");

assert.equal(mhOilSaveSpec({ baseKey: "dragonslayer", tier: 1, dc: 10 }, dragonTarget.actor)?.ability, "con", "Dragonslayer triggers CON save vs Dragon");
assert.equal(mhOilSaveSpec({ baseKey: "dragonslayer", tier: 1, dc: 10 }, { name: "Goblin", system: { details: { type: { value: "humanoid" } } } }), null, "Dragonslayer does not trigger save vs Humanoid");
assert.equal(mhOilSaveSpec({ baseKey: "dismantling", tier: 1, dc: 10 }, { name: "Golem", system: { details: { type: { value: "construct" } } } }), null, "Dismantling T1 has no save");
assert.equal(mhOilSaveSpec({ baseKey: "dismantling", tier: 2, dc: 14 }, { name: "Golem", system: { details: { type: { value: "construct" } } } })?.ability, "dex", "Dismantling T2 triggers DEX save vs Construct");
assert.equal(mhOilSaveSpec({ baseKey: "nerve", tier: 3, dc: 18 }, { name: "Bandit", system: { details: { type: { value: "humanoid" } } } })?.status, "prone", "Nerve T3 sets prone status on fail");

const createdCards = [];
globalThis.ChatMessage = { create: async (d) => { createdCards.push(d); return d; } };
dragonTarget.actor.uuid = "Actor.dragon01";
onDamageRolled([{ total: 10 }], { workflow: { targets: new Set([{ document: dragonTarget }]) }, subject: { item: dragonSword, actor, type: "attack" } });
assert.equal(createdCards.length, 1, "onDamageRolled creates MH oil save card for Dragonslayer's Oil");
assert.equal(createdCards[0].flags[MODULE_ID].kind, "mhOilSave", "Card flagged as mhOilSave");
assert.ok(createdCards[0].content.includes('data-aa-action="aa-mh-oil-save"'), "Card contains aa-mh-oil-save button");

let toggledStatus = null;
let updatedContent = null;
const saveTarget = {
  name: "Bandit",
  isOwner: true,
  rollSavingThrow: async () => [{ total: 8 }],
  toggleStatusEffect: async (st, opts) => { if (opts?.active) toggledStatus = st; }
};
globalThis.fromUuid = async () => saveTarget;
const cardMsg = { id: "msg1", content: createdCards[0].content, update: async (d) => { updatedContent = d.content; } };
const passedRes = await onCardAction(cardMsg, "aa-mh-oil-save", { target: "Actor.bandit1", ability: "con", dc: "18", baseKey: "nerve", tier: "3", status: "prone" });
assert.equal(passedRes, false, "Save roll 8 vs DC 18 returns false");
assert.equal(toggledStatus, "prone", "Failed Nerve T3 save applies prone status");
assert.ok(updatedContent && !updatedContent.includes('data-aa-action="aa-mh-oil-save"'), "Resolved MH oil card removes action button");

console.log("ALL LOCKED & LOADED TESTS PASSED");
