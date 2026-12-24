import assert from "node:assert/strict";

globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "") }, applications: { api: { ApplicationV2: class {} } } };
globalThis.game = { modules: new Map(), i18n: { lang: "es", localize: (k) => k, format: (k) => k } };
globalThis.Hooks = { on: () => {}, callAll: () => {} };
globalThis.ui ??= { notifications: { info() {}, warn() {}, error() {} } };
globalThis.CONFIG ??= { DND5E: { weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" }, itemProperties: {} } };

const {
  FB_CLASSES, FB_MECHANISMS, FB_BODY_MATERIALS, FB_BARRELS, FB_STOCKS,
  FB_SIMPLE_R, FB_MARTIAL_R, FB_AMMO, FB_GEAR, FB_FEATS, buildFazFirearm
} = await import("../scripts/data/faz-bindlestick.mjs");

assert.equal(Object.keys(FB_CLASSES).length, 5, "5 clases de arma");
assert.equal(Object.keys(FB_MECHANISMS).length, 6, "6 mecanismos");
assert.equal(Object.keys(FB_BODY_MATERIALS).length, 12, "12 materiales de armazón");
assert.equal(Object.keys(FB_BARRELS).length, 5, "5 cañones");
assert.equal(Object.keys(FB_STOCKS).length, 5, "5 culatas");
assert.equal(FB_SIMPLE_R.length + FB_MARTIAL_R.length, 20, "20 armas de muestra");
assert.equal(FB_AMMO.length, 14, "6 municiones base + 8 variantes");
assert.equal(FB_FEATS.length, 9, "9 dotes");

// Constructor modular: revólver de muestra (p. 5)
const rev = buildFazFirearm({ cls: "pistol", mech: "cylinderAction", body: "cedar", barrel: "short", stock: "noStock" });
assert.equal(rev.weight, 3);
assert.equal(rev.cost, 520);
assert.deepEqual(rev.range, [30, 60]);
assert.equal(rev.light, true);

// Límite de peso por material: Crank Gun en cedro (máx 10 lb) debe fallar
assert.throws(() => buildFazFirearm({ cls: "crankGun", mech: "cylinderAction", body: "cedar", barrel: "normal", stock: "standardStock" }), /supports max 10 lb/);

// Crank Gun en hickory (máx 70 lb) -> 60 + 4 + 3 = 67 lb, STR 16
const cg = buildFazFirearm({ cls: "crankGun", mech: "cylinderAction", body: "hickory", barrel: "normal", stock: "standardStock" });
assert.equal(cg.heavy, true);
assert.equal(cg.strReq, 16);

// Material de Faz en arco/ballesta
const { applyFazBodyMaterial, isBowOrCrossbow } = await import("../scripts/materials.mjs");
const bow = {
  name: "Longbow", type: "weapon",
  system: { type: { baseItem: "longbow" }, weight: { value: 2 }, price: { value: 50 }, range: { value: 150, long: 600 }, properties: new Set(["amm", "hvy", "two"]) },
  flags: {},
  async update(upd) {
    if (upd["system.weight.value"] != null) this.system.weight.value = upd["system.weight.value"];
    if (upd["system.price.value"] != null) this.system.price.value = upd["system.price.value"];
    if (upd["system.range.value"] != null) this.system.range.value = upd["system.range.value"];
    if (upd["flags.armas-ampliadas.fbBody"]) this.flags["armas-ampliadas"] = { fbBody: upd["flags.armas-ampliadas.fbBody"] };
  }
};
assert.equal(isBowOrCrossbow(bow), true);
await applyFazBodyMaterial(bow, "mithral");
assert.equal(bow.flags["armas-ampliadas"].fbBody, "mithral");
assert.equal(bow.system.weight.value, 1);
assert.equal(bow.system.range.value, 165);


// Fiabilidad, fallo y noJam en buildFazFirearm
assert.equal(rev.reliability, 8);
assert.equal(rev.misfire, 1);
assert.equal(rev.ability, "dex");
assert.equal(cg.reliability, 6);
assert.equal(cg.misfire, 2);
assert.equal(cg.ability, "str");

const copperPistol = buildFazFirearm({ cls: "pistol", mech: "flintlock", body: "mechanusCopper", barrel: "short", stock: "noStock" });
assert.equal(copperPistol.noJam, true);
assert.equal(copperPistol.reliability, 10);
assert.equal(copperPistol.misfire, 0);
assert.ok(!copperPistol.props.includes("aaMisfire"));

const slipRifle = buildFazFirearm({ cls: "rifle", mech: "matchlock", body: "cedar", barrel: "normal", stock: "standardStock", attachments: ["fbSlipperiness"] });
assert.equal(slipRifle.noJam, true);
assert.equal(slipRifle.misfire, 0);

// misfireOf respeta mechanusCopper y fbSlipperiness
const { misfireOf } = await import("../scripts/engine/guns.mjs");
const mockMisfireGun = {
  type: "weapon",
  system: { properties: new Set(["aaBlackpowder", "aaMisfire"]) },
  flags: { "armas-ampliadas": { props: { aaMisfire: "2" }, fbBody: "mechanusCopper" } }
};
assert.equal(misfireOf(mockMisfireGun), 0, "mechanusCopper no se encasquilla en modo Misfire");

// Cambio de material en arco no acumula alcance ni coste
await applyFazBodyMaterial(bow, "walnut");
assert.equal(bow.flags["armas-ampliadas"].fbBody, "walnut");
assert.equal(bow.system.range.value, 165, "walnut (+15) sustituye a mithral (+15) sin sumar +30");

// Todos los objetos FB tienen icono propio y descripción en ES y EN
import { readFileSync } from "node:fs";
const { ITEM_ICONS } = await import("../scripts/data/icons.mjs");
const es = JSON.parse(readFileSync("lang/es.json", "utf8")).AA;
const en = JSON.parse(readFileSync("lang/en.json", "utf8")).AA;
for (const row of [...FB_SIMPLE_R, ...FB_MARTIAL_R, ...FB_AMMO]) {
  const id = row[0];
  assert.ok(ITEM_ICONS[id], `Falta icono para ${id}`);
  assert.ok(es.ItemDesc?.[id] || es.Special?.[id], `Falta descripción ES para ${id}`);
  assert.ok(en.ItemDesc?.[id] || en.Special?.[id], `Falta descripción EN para ${id}`);
}
for (const g of FB_GEAR) {
  assert.ok(ITEM_ICONS[g.id], `Falta icono para equipo ${g.id}`);
  assert.ok(es.Gear?.[g.id] || es.ItemDesc?.[g.id], `Falta descripción ES para equipo ${g.id}`);
  assert.ok(en.Gear?.[g.id] || en.ItemDesc?.[g.id], `Falta descripción EN para equipo ${g.id}`);
}


// Forja: materialOptions, materialPlan y filterMaterials por asentamiento
const { materialOptions, materialPlan } = await import("../scripts/materials.mjs");
const { filterMaterials, merchantShopItems } = await import("../scripts/merchants.mjs");
const { equipmentPool, lootThemeMatches } = await import("../scripts/loot.mjs");

const bowOpts = materialOptions(bow);
assert.ok(bowOpts.includes("fb_mithral"), "Forja ofrece fb_mithral para arco");
assert.ok(!bowOpts.includes("fb_iron"), "Forja no ofrece fb_iron para arco");
assert.ok(!bowOpts.includes("fb_walnut"), "Forja excluye fb_walnut ya aplicado");

const gunOpts = materialOptions(mockMisfireGun);
assert.ok(gunOpts.includes("fb_iron") && gunOpts.includes("fb_steel"), "Forja ofrece metales FB para armas de fuego");

const planOk = materialPlan(null, bow, "fb_mithral", false);
assert.equal(planOk.error, null);
assert.equal(planOk.cost, 5000);

const heavyGun = {
  name: "Heavy Gun", type: "weapon",
  system: { weight: { value: 35 }, price: { value: 200 }, properties: new Set(["aaBlackpowder"]) },
  flags: { "armas-ampliadas": { book: "fazBindlestick" } }
};
const planHeavy = materialPlan(null, heavyGun, "fb_cedar", false);
assert.ok(planHeavy.error, "Cedro (máx 10 lb) bloqueado en la Forja para arma de 35 lb");

const hamletMats = filterMaterials(bowOpts, { settlement: "hamlet" });
assert.ok(hamletMats.includes("fb_cedar") && !hamletMats.includes("fb_mechanusCopper"), "Aldea limita materiales FB avanzados");
const metroMats = filterMaterials(bowOpts, { settlement: "metropolis" });
assert.ok(metroMats.includes("fb_mechanusCopper"), "Metrópolis permite cobre de Mechanus");

// Tienda de armero de fuego incluye equipo táctico FB
const gsShop = merchantShopItems({ specialty: "gunsmith", settlement: "town", priceMult: 1 }, "wondrous");
assert.ok(gsShop.some(i => i.id === "fb-speedloader"), "Tienda de armero de fuego vende fb-speedloader");
assert.ok(gsShop.some(i => i.id === "fb-crank-stand"), "Tienda de armero de fuego vende fb-crank-stand");

// Generador de botín incluye equipo FB y temática pólvora
const poolAll = equipmentPool("rare", "all");
assert.ok(poolAll.some(x => x.entry.id === "fb-stripper-clip"), "Pool de botín incluye equipo Faz Bindlestick");
const fbGearEntry = poolAll.find(x => x.entry.id === "fb-stripper-clip").entry;
assert.equal(lootThemeMatches(fbGearEntry, "gunpowder"), true, "Temática pólvora acepta equipo Faz Bindlestick");


// Compatibilidad dnd5e 6.1.2 (moveKey)
const { moveKey } = await import("../scripts/engine/util.mjs");
globalThis.game.system = { version: "6.1.2" };
assert.equal(moveKey("walk"), "system.attributes.movement.speeds.walk");
globalThis.game.system = { version: "5.2.0" };
assert.equal(moveKey("walk"), "system.attributes.movement.walk");


// Dotes jugables (buildFazFeat) y compendio equipo
const { buildFazFeat } = await import("../scripts/build.mjs");
const featDoc = buildFazFeat(FB_FEATS.find(f => f.id === "fb-feat-gunslinger"));
assert.equal(featDoc.type, "feat");
assert.equal(featDoc.effects.length, 1, "Gunslinger incluye efecto de iniciativa");
assert.equal(featDoc.effects[0].changes[0].value, "@prof");

// Reglas ambientales mecha / chispa (onPreAttack)
const { onPreAttack } = await import("../scripts/engine/attack.mjs");
const matchlockGun = {
  name: "Matchlock", type: "weapon",
  system: { properties: new Set(["aaBlackpowder"]) },
  flags: { "armas-ampliadas": { fbMeta: { mech: "matchlock" } } },
  getFlag: () => false
};
const rainActor = { statuses: new Set(), flags: { "armas-ampliadas": { heavyRain: true } } };
assert.equal(onPreAttack({ subject: { item: matchlockGun, actor: rainActor } }), false, "Mecha bloqueada bajo lluvia intensa");

const flintlockGun = {
  name: "Flintlock", type: "weapon",
  system: { properties: new Set(["aaBlackpowder"]) },
  flags: { "armas-ampliadas": { fbMeta: { mech: "flintlock" } } },
  getFlag: () => false
};
assert.equal(onPreAttack({ subject: { item: flintlockGun, actor: rainActor } }), undefined, "Chispa sí dispara bajo lluvia");
const uwActor = { statuses: new Set(["underwater"]), flags: {} };
assert.equal(onPreAttack({ subject: { item: flintlockGun, actor: uwActor } }), false, "Chispa bloqueada bajo el agua");

// installFazAttachment en Banco de Armero
const { installFazAttachment } = await import("../scripts/engine/gunsmith.mjs");
const modTarget = {
  name: "Rifle", type: "weapon",
  system: { weight: { value: 10 }, range: { value: 60, long: 120 }, properties: new Set(["aaBlackpowder"]) },
  flags: { "armas-ampliadas": { fbMeta: { barrel: "normal" } } },
  async update(upd) {
    if (upd["flags.armas-ampliadas.fbAttachments"]) this.flags["armas-ampliadas"].fbAttachments = upd["flags.armas-ampliadas.fbAttachments"];
    if (upd["system.range.value"]) this.system.range.value = upd["system.range.value"];
  }
};
const instRes = await installFazAttachment({ items: [] }, modTarget, "fbScope", { pay: false });
assert.equal(instRes.ok, true);
assert.equal(modTarget.system.range.value, 160);
assert.ok(modTarget.flags["armas-ampliadas"].fbAttachments.includes("fbScope"));

console.log("faz-bindlestick: all assertions passed");
