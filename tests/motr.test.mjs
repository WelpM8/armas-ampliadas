import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPTS = path.join(ROOT, "scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const en = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8"));
const getPath = (obj, k) => k.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), obj);

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
const postedMsgs = [];
globalThis.ChatMessage = { create: async (d) => { postedMsgs.push(d); return d; } };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] }, grid: null };
globalThis.foundry = {
  utils: {
    deepClone: (x) => structuredClone(x),
    escapeHTML: (s) => String(s ?? ""),
    randomID: () => "motr1234",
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
const { MOTR_PROPERTIES, MOTR_POISONS, MOTR_GEMS, MOTR_ALCHEMIST, MOTR_INGOTS, MOTR_GEAR, MOTR_PROP_ICONS } = await importScript("data/motr.mjs");
const { ITEM_ICONS } = await importScript("data/icons.mjs");
const { buildGear, buildTables } = await importScript("build.mjs");
const { applyMaterial, findMaterialIngot, materialCost, materialPlan, removeMaterial } = await importScript("materials.mjs");
const { onBuildAttack } = await importScript("engine/attack.mjs");
const { onPreDamage, onBuildDamage, onDamageRolled } = await importScript("engine/damage.mjs");
const { MERCHANT_SPECIALTIES, merchantShopItems } = await importScript("merchants.mjs");

// 1. Catálogo y propiedades de Materials of the Realms
assert.equal(MOTR_PROPERTIES.length, 52, "52 propiedades de Materials of the Realms");
assert.equal(MOTR_PROPERTIES.filter(p => p.how === "note").length, 0, "0 propiedades en estado note");
assert.equal(MOTR_POISONS.length, 29, "29 venenos MotR");
assert.equal(MOTR_GEMS.length, 46, "46 gemas MotR");
assert.equal(MOTR_ALCHEMIST.length, 16, "16 objetos alquímicos MotR");
assert.equal(MOTR_INGOTS.length, 21, "21 lingotes/núcleos MotR");
assert.equal(MOTR_GEAR.length, 112, "112 objetos totales de MotR");

for (const p of MOTR_PROPERTIES) {
  assert.ok(MOTR_PROP_ICONS[p.key], `Icono faltante para ${p.key}`);
  assert.ok(es.AA.Prop[p.key] && en.AA.Prop[p.key], `i18n Prop faltante para ${p.key}`);
  assert.ok(es.AA.PropDesc[p.key] && en.AA.PropDesc[p.key], `i18n PropDesc faltante para ${p.key}`);
}

for (const g of MOTR_GEAR) {
  assert.ok(ITEM_ICONS[g.id], `Icono faltante en ITEM_ICONS para ${g.id}`);
  assert.ok(g.esDesc && g.enDesc, `Descripción ES/EN faltante para ${g.id}`);
}

// 2. Actividades y buffs reales en Alquimia (16/16) y Gemas activas (26)
for (const a of MOTR_ALCHEMIST) {
  const doc = buildGear(a);
  assert.ok(Object.keys(doc.system.activities ?? {}).length >= 1, `${a.id} debe tener al menos 1 actividad`);
}
const foamDoc = buildGear(MOTR_ALCHEMIST.find(x => x.id === "armor-insulation-foam"));
assert.equal(foamDoc.effects.length, 1, "Espuma aislante incluye ActiveEffect 24 h");
assert.equal(foamDoc.effects[0].duration.seconds, 86400);
assert.ok(!String(foamDoc.effects[0].description).startsWith("AA."), "Descripción del efecto resuelta");

const activeGems = MOTR_GEMS.filter(g => g.kind === "consumable");
assert.equal(activeGems.length, 26, "26 gemas activas con actividades");
for (const gem of activeGems) {
  const doc = buildGear(gem);
  assert.ok(Object.keys(doc.system.activities ?? {}).length >= 1, `Gema ${gem.id} debe tener actividad`);
}
for (const reusableId of ["chardalyn", "malacon", "rogue-stone"]) {
  const doc = buildGear(MOTR_GEMS.find(x => x.id === reusableId));
  assert.equal(doc.system.uses.autoDestroy, false, `${reusableId} no debe autodestruirse`);
}
for (const buffGemId of ["bluestone", "greenstone", "irtios"]) {
  const doc = buildGear(MOTR_GEMS.find(x => x.id === buffGemId));
  assert.equal(doc.effects.length, 1, `${buffGemId} incluye ActiveEffect de 1 h`);
}

// 3. Lingotes y descuento opcional en materialPlan
const mkIngotItem = (forMaterial, cost) => ({
  id: `ing-${forMaterial}`,
  name: `Lingote ${forMaterial}`,
  system: { quantity: 1, price: { value: cost, denomination: "gp" } },
  flags: { [MODULE_ID]: { forMaterial } }
});
const plainSword = {
  id: "sw1", name: "Espada larga", type: "weapon",
  system: { type: { value: "martialM" }, properties: new Set(["ver"]), price: { value: 15, denomination: "gp" }, weight: { value: 3 }, damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } },
  flags: {}, effects: []
};
const actorWithIngot = {
  items: [mkIngotItem("orichalcum", 500)],
  system: { currency: { pp: 0, gp: 5000, ep: 0, sp: 0, cp: 0 } }
};
assert.ok(findMaterialIngot(actorWithIngot, "orichalcum"), "Detecta lingote de oricalco en inventario");
const planWithIngot = materialPlan(actorWithIngot, plainSword, "orichalcum", true, null, true);
const planNoIngot = materialPlan(actorWithIngot, plainSword, "orichalcum", true, null, false);
assert.ok(planWithIngot.ingotItem, "Usa lingote cuando useIngot=true");
assert.equal(planWithIngot.cost, Math.max(0, materialCost(plainSword, "orichalcum") - 500));
assert.equal(planNoIngot.ingotItem, null, "No consume lingote cuando useIngot=false");
assert.equal(planNoIngot.cost, materialCost(plainSword, "orichalcum"));

// 4. Tablas aleatorias MotR
const tables = buildTables();
const tMats = tables.find(t => t.name === es.AA.Table["motr-materials"].Name);
const tAlch = tables.find(t => t.name === es.AA.Table["motr-alchemy-poisons"].Name);
assert.ok(tMats && tMats.results.length === MOTR_GEMS.length + MOTR_INGOTS.length, "motr-materials contiene las 46 gemas + 21 lingotes");
assert.ok(tAlch && tAlch.results.length === MOTR_POISONS.length + MOTR_ALCHEMIST.length, "motr-alchemy-poisons contiene los 29 venenos + 16 alquímicos");

// 5. Mercader Joyero / Gemólogo y Alquimista MotR
assert.ok(MERCHANT_SPECIALTIES.jeweler, "Existe especialidad jeweler");
const cityJeweler = { settlement: "city", specialty: "jeweler", priceMult: 1, sellMult: 0.5 };
const jewelerItems = merchantShopItems(cityJeweler, "all");
assert.ok(jewelerItems.some(x => x.id === "amber" && x.cat === "materials"), "El joyero vende gemas MotR");
assert.ok(!jewelerItems.some(x => x.cat === "weapons" || x.cat === "armor"), "El joyero no vende armas ni armaduras");

const townAlchemist = { settlement: "town", specialty: "alchemist", priceMult: 1, sellMult: 0.5 };
const alchItems = merchantShopItems(townAlchemist, "potions");
assert.ok(alchItems.some(x => x.id === "weapon-black"), "El alquimista vende consumibles alquímicos MotR en carpeta gear");

// 6. Combate: aaFrystalline (curación r1) y aaBronzewood (alerta de crítico)
const frystArmor = {
  id: "arm1", name: "Coraza cristalina", type: "equipment",
  system: { equipped: true, properties: new Set(["aaFrystalline"]) }, flags: {}
};
const healedActor = {
  name: "Clérigo", uuid: "Actor.cl1", type: "character",
  items: [frystArmor],
  system: { details: { type: { value: "humanoid" } } }
};
const healSpell = { id: "sp1", name: "Curar heridas", type: "spell", system: { properties: new Set() }, flags: {} };
const healCfg = { subject: { item: healSpell }, rolls: [{ parts: ["2d8", "@mod"], options: { type: "healing", types: ["healing"] } }] };
globalThis.game.user.targets = new Set([{ actor: healedActor }]);
onPreDamage(healCfg);
assert.equal(healCfg.rolls[0].parts[0], "2d8r1", "aaFrystalline añade r1 en onPreDamage para conjuros de curación");
const healRollCfg = { parts: ["2d8", "@mod"], options: { type: "healing", types: ["healing"] } };
onBuildDamage({ subject: { item: healSpell } }, healRollCfg, 0);
assert.equal(healRollCfg.parts[0], "2d8r1", "aaFrystalline añade r1 en onBuildDamage para conjuros de curación");

postedMsgs.length = 0;
const bwSword = { id: "bw1", name: "Espada de broncemadera", type: "weapon", system: { type: { value: "martialM" }, properties: new Set(["aaBronzewood"]), damage: { base: { types: ["slashing"] } } }, flags: {} };
onDamageRolled([{ total: 14, isCritical: true }], { item: bwSword, isCritical: true, subject: { item: bwSword, actor: healedActor } });
assert.ok(postedMsgs.some(m => m.flags?.[MODULE_ID]?.kind === "bronzewoodCrit"), "aaBronzewood emite tarjeta al sufrir/asestar crítico");

// 7. Ataque con aaDensewood
const dwClub = { id: "dw1", name: "Garrote de madera densa", type: "weapon", system: { type: { value: "simpleM" }, properties: new Set(["aaDensewood"]) }, flags: {} };
const atkCfg = { parts: [], options: {} };
onBuildAttack({ subject: { item: dwClub, actor: healedActor } }, atkCfg, 0);
assert.ok(atkCfg.options?.aaNotes?.some(n => n.includes(es.AA.Engine.Densewood)), "aaDensewood añade recordatorio táctico en ataque");


// 8. Cobertura exhaustiva de los 29 venenos, 21 lingotes y combate MotR
for (const poison of MOTR_POISONS) {
  const doc = buildGear(poison);
  assert.ok(doc.system.activities?.aaGearUse0000000, `Veneno ${poison.id} debe tener actividad de salvación`);
  assert.ok(doc.effects?.length >= 1, `Veneno ${poison.id} debe incluir ActiveEffect de condición`);
}

const plainArmor = {
  id: "ar1", name: "Cota de placas", type: "equipment",
  system: { type: { value: "heavy" }, properties: new Set(), price: { value: 1500, denomination: "gp" }, weight: { value: 65 }, armor: { value: 18, dex: 0 }, strength: 15 },
  flags: {}, effects: []
};
for (const ing of MOTR_INGOTS) {
  const tgtItem = materialCost(plainSword, ing.forMaterial) !== null ? plainSword : plainArmor;
  const plan = materialPlan({ items: [mkIngotItem(ing.forMaterial, ing.cost)], system: { currency: { pp: 0, gp: 50000, ep: 0, sp: 0, cp: 0 } } }, tgtItem, ing.forMaterial, true, null, true);
  assert.ok(plan.ingotItem, `Lingote ${ing.id} (${ing.forMaterial}) reconocido en materialPlan`);
}

// Combate MotR: Abyssal Bloodiron (crit 19), Githsilver (+3 / +3d10 psychic), Serren (ventaja vs undead)
const mkMotrWpn = (prop) => ({
  id: `w-${prop}`, name: prop, type: "weapon",
  system: { type: { value: "martialM" }, properties: new Set([prop]), damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } },
  flags: {}
});
const undeadTarget = { name: "Espectro", uuid: "Actor.und1", type: "npc", system: { details: { type: { value: "undead", subtype: "ghost" } } }, items: [] };
globalThis.game.user.targets = new Set([{ actor: undeadTarget }]);

const abCfg = { parts: [], options: {} };
onBuildAttack({ subject: { item: mkMotrWpn("aaAbyssalBloodiron"), actor: healedActor } }, abCfg, 0);
assert.equal(abCfg.options.criticalSuccess, 19, "aaAbyssalBloodiron reduce crítico a 19");

const serCfg = { parts: [], options: {} };
onBuildAttack({ subject: { item: mkMotrWpn("aaSerren"), actor: healedActor } }, serCfg, 0);
assert.equal(serCfg.options.advantage, true, "aaSerren otorga ventaja contra muertos vivientes");

const githRoll = { parts: ["1d8", "@mod"], options: {} };
const githCfg = { subject: { item: mkMotrWpn("aaGithsilver"), actor: healedActor }, rolls: [githRoll] };
onPreDamage(githCfg);
assert.ok(githRoll.parts.includes("3"), "aaGithsilver suma +3 al daño");
assert.ok(githCfg.rolls.some(r => r.parts?.includes("3d10") && r.options?.type === "psychic"), "aaGithsilver suma +3d10 psíquico");

// Byeshk y Metal estelar verde contra infernales: antes fallaban con «tTypeFimr is not defined».
{
  const fiend = { name: "Diablillo", uuid: "Actor.f1", type: "npc", system: { details: { type: { value: "fiend" } } }, items: [] };
  globalThis.game.user.targets = new Set([{ actor: fiend }]);
  const bRoll = { parts: ["1d8", "@mod"], options: { properties: new Set() } };
  assert.doesNotThrow(() => onPreDamage({ subject: { item: mkMotrWpn("aaByeshk"), actor: healedActor }, rolls: [bRoll] }), "Byeshk no rompe el daño");
  assert.ok(bRoll.options.properties.has("mgc"), "Byeshk cuenta como mágica contra infernales");
  const gRoll = { parts: ["1d8", "@mod"], options: {} };
  assert.doesNotThrow(() => onPreDamage({ subject: { item: mkMotrWpn("aaGreenStarmetal"), actor: healedActor }, rolls: [gRoll] }), "Metal estelar verde no rompe el daño");
  assert.ok(gRoll.parts.includes("1"), "y sigue sumando su +1");
  globalThis.game.user.targets = new Set([{ actor: undeadTarget }]);
}

// Tras tirar el daño, un arma de Materiales de los Reinos no debe romper el resto (p. ej. la runa vampírica).
{
  let temp = 0;
  const owner = { name: "Portador", system: { attributes: { hp: { value: 20, max: 40, temp: 0 } } }, update: async (p) => { temp = p["system.attributes.hp.temp"]; } };
  const w = mkMotrWpn("aaBluewood");
  w.actor = owner; w.parent = owner;
  w.flags = { [MODULE_ID]: { runestone: { key: "fimr:vampiric" } } };
  const living = { actor: { name: "Bandido", system: { details: { type: { value: "humanoid" } } } } };
  assert.doesNotThrow(() => onDamageRolled([{ total: 12 }], { workflow: { targets: new Set([living]) }, subject: { item: w, actor: owner, type: "attack" } }), "Madera azul no rompe onDamageRolled");
  assert.equal(temp, 3, "la runa vampírica funciona también en armas de Materiales de los Reinos");
  const bs = mkMotrWpn("aaBaatorianSteel"); bs.actor = owner;
  assert.doesNotThrow(() => onDamageRolled([{ total: 8 }], { workflow: { targets: new Set([living]) }, subject: { item: bs, actor: owner, type: "attack" } }), "Acero baatoriano tampoco");
}

console.log("MOTR TESTS PASSED (52 materials, 112 gear, 2 tables, jeweler, combat)");
