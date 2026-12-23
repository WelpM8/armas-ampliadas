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
globalThis.ChatMessage = { create: async (d) => d };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] }, grid: null };
globalThis.foundry = {
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id123456", mergeObject: (t, s) => { const o = structuredClone(t); for (const [k, v] of Object.entries(s || {})) o[k] = (v && typeof v === "object" && !Array.isArray(v) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) ? globalThis.foundry.utils.mergeObject(o[k], v) : structuredClone(v); return o; } },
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
const { FIMR_PROPERTIES } = await importScript("data/fimr-properties.mjs");
const { FIMR_SPELLS } = await importScript("data/fimr-spells.mjs");
const { FIMR_CATALOG_ITEMS } = await importScript("data/fimr-weapons.mjs");
const { FIMR_GEAR, FIMR_RUNES } = await importScript("data/fimr-gear.mjs");
const { materialCost, materialOptions } = await importScript("materials.mjs");
const { onBuildAttack } = await importScript("engine/attack.mjs");
const { onPreDamage, onBuildDamage, onCalculateDamage } = await importScript("engine/damage.mjs");
const { buildBrandPartsPatch } = await importScript("brands.mjs");
const { ssressenBonus, glassSteelBonus, sarishanShieldBonus } = await importScript("engine/ac.mjs");
const { buildTables } = await importScript("build.mjs");

const makeItem = (data) => ({
  id: data.id ?? "item1",
  uuid: data.uuid ?? "Item.item1",
  ...data,
  getFlag(ns, k) { return this.flags?.[ns]?.[k]; }
});

const makeActor = (data) => {
  const items = data.items ?? [];
  const itemTypes = {};
  for (const it of items) (itemTypes[it.type] ??= []).push(it);
  return ({
  id: data.id ?? "actor1",
  uuid: data.uuid ?? "Actor.actor1",
  items: data.items ?? [],
  effects: data.effects ?? [],
  ...data,
  itemTypes,
  getFlag(ns, k) { return this.flags?.[ns]?.[k]; }
});};

// 1. Catálogo y propiedades FiMR
assert.equal(FIMR_PROPERTIES.length, 10, "6 cualidades + 4 materiales FiMR");
assert.equal(FIMR_SPELLS.length, 21, "21 conjuros FiMR");
assert.equal(FIMR_RUNES.length, 25, "25 Runas de Arcanis");
assert.ok(FIMR_CATALOG_ITEMS.length >= 130, "Armas, armaduras y munición FiMR");
assert.ok(FIMR_GEAR.length >= 380, "Objetos, consumibles y runas FiMR");

// 2. Materiales especiales FiMR
const sword = makeItem({
  name: "Espada larga",
  type: "weapon",
  system: { type: { value: "martialM" }, properties: new Set(["ver"]), damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } }
});
const mats = materialOptions(sword);
for (const m of ["fervidite", "glassSteel", "sarishanSteel", "temperedSarishan"]) {
  assert.ok(mats.includes(m), `Material ${m} disponible para arma`);
}
assert.equal(materialCost(sword, "fervidite"), 1000);
assert.equal(materialCost(sword, "glassSteel"), 1000);
assert.equal(materialCost(sword, "sarishanSteel"), 200);
assert.equal(materialCost(sword, "temperedSarishan"), 2000);

// 3. Penetrating: ventaja contra objetivo con armadura a <= 15 pies
const armorTarget = makeActor({
  name: "Caballero",
  items: [makeItem({ name: "Cota de mallas", type: "equipment", system: { equipped: true, type: { value: "heavy" } } })]
});
const attacker = makeActor({ name: "Héroe" });
const penWeapon = makeItem({
  name: "Lanza penetrante",
  type: "weapon",
  actor: attacker,
  system: { type: { value: "martialM" }, properties: new Set(["aaPenetrating"]), damage: { base: { number: 1, denomination: 8, types: ["piercing"] } } }
});
globalThis.game.user.targets = new Set([{ actor: armorTarget, x: 10, y: 0 }]);
globalThis.canvas.tokens.controlled = [{ actor: attacker, x: 0, y: 0 }];
const atkCfg = { parts: [], options: {} };
onBuildAttack({ subject: { item: penWeapon, actor: attacker } }, atkCfg);
assert.equal(atkCfg.options.advantage, true, "aaPenetrating da ventaja contra objetivo con armadura a <= 15 pies");

// 4. Versatile Damage: cambia el tipo de daño en modo aaVersatileDamage
const cesto = makeItem({
  name: "Cesto (Myrmex)",
  type: "weapon",
  actor: attacker,
  system: { type: { value: "simpleM" }, properties: new Set(["aaVersatileDamage"]), damage: { base: { number: 1, denomination: 4, types: ["bludgeoning"] } } },
  flags: { [MODULE_ID]: { props: { aaVersatileDamage: "piercing" } } }
});
const dmgCfg = {
  subject: { item: cesto, actor: attacker, attackMode: "aaVersatileDamage" },
  rolls: [{ base: true, parts: ["1d4", "@mod"], options: { type: "bludgeoning", types: ["bludgeoning"] } }]
};
onPreDamage(dmgCfg);
assert.equal(dmgCfg.rolls[0].options.type, "piercing", "aaVersatileDamage cambia el tipo de daño");

// 5. Tempered Sarishan Steel: +1d6 radiante vs fiend (+1d10 con Castigo)
const fiend = makeActor({ name: "Diablo", system: { details: { type: { value: "fiend" } } } });
globalThis.game.user.targets = new Set([{ actor: fiend, x: 5, y: 0 }]);
const sarWeapon = makeItem({
  name: "Espada sarishana templada",
  type: "weapon",
  actor: attacker,
  system: { type: { value: "martialM" }, properties: new Set(["aaTemperedSarishan", "aaFervidite"]), damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } }
});
const sarCfg = {
  subject: { item: sarWeapon, actor: attacker },
  rolls: [{ base: true, parts: ["1d8", "@mod"], options: { type: "slashing", properties: new Set() } }]
};
onPreDamage(sarCfg);
assert.ok(sarCfg.rolls.some(r => r.parts?.includes("1d6") && r.options?.type === "radiant"), "aaTemperedSarishan añade 1d6 radiante vs infernal");
assert.ok(sarCfg.rolls[0].options.properties.has("ada") && sarCfg.rolls[0].options.properties.has("sil"), "aaFervidite añade ada y sil");

// 6. Armadura de escamas ss'ressen: +1 CA con Armadura natural
const lizard = makeActor({
  name: "Ss'ressen",
  system: { attributes: { ac: { calc: "natural" } } },
  items: [makeItem({
    name: "Armadura de escamas ss'ressen",
    type: "equipment",
    system: { equipped: true, type: { value: "light" } },
    flags: { [MODULE_ID]: { id: "fimr-ssressen-scale" } }
  })]
});
assert.equal(ssressenBonus(lizard), 1, "Escamas ss'ressen dan +1 CA con Armadura natural");

// 7. Armadura de acero de Sarish: -1 daño de infernales
const sarArmorActor = makeActor({
  name: "Paladín",
  system: {
    attributes: {
      ac: {
        equippedArmor: makeItem({
          name: "Armadura sarishana",
          type: "equipment",
          system: { equipped: true, type: { value: "heavy" }, properties: new Set(["aaSarishanSteel"]) }
        })
      }
    }
  }
});
const dmgArr = [{ type: "slashing", value: 10 }];
onCalculateDamage(sarArmorActor, dmgArr, { attacker: fiend });
assert.equal(dmgArr[0].value, 9, "aaSarishanSteel reduce en 1 el daño de infernales");

// 8. Tablas FiMR
const tables = buildTables();
const runeTable = tables.find(t => t.name === "Runas de Arcanis");
const treasTable = tables.find(t => t.name === "Tesoros de Arcanis");
assert.ok(runeTable && runeTable.results.length === 25, "Tabla fimr-runes con 25 resultados");
assert.ok(treasTable && treasTable.results.length >= 20, "Tabla fimr-treasures poblada");


// 9. Acero vítreo y Escudo sarishano en ac.mjs
const gsActor = makeActor({
  name: "Mago",
  items: [
    makeItem({ name: "Daga vítrea", type: "weapon", system: { equipped: true, properties: new Set(["aaGlassSteel"]) } }),
    makeItem({ name: "Escudo sarishano", type: "equipment", system: { equipped: true, type: { value: "shield" }, properties: new Set(["aaSarishanSteel"]) } })
  ]
});
assert.equal(glassSteelBonus(gsActor), 1, "aaGlassSteel detectado en arma equipada");
assert.equal(sarishanShieldBonus(gsActor), 1, "aaSarishanSteel detectado en escudo equipado");


// 10. Marcas de arma: horneado de partes activas + respaldo en onBuildDamage (Midi-QOL)
const lvl10 = makeActor({ name: "Guerrero 10", system: { details: { level: 10 } } });
const lvl3 = makeActor({ name: "Guerrero 3", system: { details: { level: 3 } } });
const brandList = [{ key: "magicalPlus1", level: 1 }, { key: "elementalStrike", level: 5, choice: "cold" }];
const shakujo = makeItem({
  uuid: "Item.shakujo",
  name: "Shakujo Yari",
  type: "weapon",
  actor: lvl10,
  system: {
    type: { value: "martialM" },
    properties: new Set(["mgc"]),
    damage: { base: { number: 1, denomination: 6, types: ["bludgeoning"] } },
    activities: [{ id: "actAtk0000000000", type: "attack", damage: { parts: [] } }]
  },
  flags: { [MODULE_ID]: { brands: brandList } }
});
const patch10 = buildBrandPartsPatch(shakujo, lvl10);
assert.equal(Object.keys(patch10).length, 0, "No hornea partes duplicadas de marca (se aplican dinámicamente en damage.mjs)");
const patch3 = buildBrandPartsPatch(shakujo, lvl3);
assert.equal(Object.keys(patch3).length, 0, "Level 3 no hornea marca de nivel 5");
const midiCfg = { parts: ["1d6", "@mod"], options: {} };
onBuildDamage({ subject: { item: shakujo, actor: lvl10 } }, midiCfg, 0);
assert.ok(midiCfg.parts.includes("1"), "onBuildDamage añade +1 de Magical +1 en Midi-QOL");

// 11. Validación de esquema dnd5e 6.1.1 (peso, precio y cantidad numéricos en CATALOG y GEAR)
const { CATALOG } = await importScript("data/catalog.mjs");
const { GEAR } = await importScript("data/gear.mjs");
const { buildItem, buildGear } = await importScript("build.mjs");
for (const [src, list, fn] of [["CATALOG", CATALOG, buildItem], ["GEAR", GEAR, buildGear]]) {
  for (const e of list) {
    const doc = fn(e);
    assert.equal(typeof doc.system?.weight?.value, "number", `${src} ${e.id} weight.value debe ser número`);
    assert.ok(Number.isFinite(doc.system.weight.value), `${src} ${e.id} weight.value finito`);
    assert.equal(typeof doc.system?.price?.value, "number", `${src} ${e.id} price.value debe ser número`);
    assert.ok(Number.isFinite(doc.system.price.value), `${src} ${e.id} price.value finito`);
    assert.ok(["cp", "sp", "ep", "gp", "pp"].includes(doc.system?.price?.denomination), `${src} ${e.id} price.denomination válido`);
    assert.ok(typeof doc.system?.quantity === "number" && Number.isFinite(doc.system.quantity), `${src} ${e.id} quantity finito`);
  }
}

// 12. Loot pool incluye FiMR wondrous/consumables y recuperación Midi-QOL de magicalPlus1
const { equipmentPool, consumablesPool } = await importScript("loot.mjs");
const wondrousAll = equipmentPool("legendary", "wondrous");
assert.ok(wondrousAll.some(x => x.entry.book === "fimr"), "equipmentPool(wondrous) incluye objetos de FiMR");
const consAll = consumablesPool("legendary");
assert.ok(consAll.some(x => x.entry.book === "fimr"), "consumablesPool incluye consumibles de FiMR");

// 13. Si Midi-QOL reconstruye config.parts tras preRollDamageV2, onBuildDamage reinyecta magicalPlus1
const rebuiltCfg = { parts: ["1d6", "@mod"], options: { _aaBrandsApplied: true, _aaBrandTokens: ["1"] } };
onBuildDamage({ subject: { item: shakujo, actor: lvl10 } }, rebuiltCfg, 0);
assert.ok(rebuiltCfg.parts.includes("1"), "onBuildDamage reinyecta +1 cuando Midi-QOL reconstruye parts");

// 14. Automatizaciones FiMR v1.54.0: armaduras, anillos, fetiches y munición de asedio
const byId = (arr, id) => arr.find(x => x.id === id);
const iceArmor = buildItem(byId(CATALOG, "fimr-ice-shard-armor"));
assert.ok(iceArmor.effects.some(e => e.transfer && e.changes.some(c => c.key === "system.traits.dr.value" && c.value === "cold")), "Ice Shard Armor otorga resistencia al frío");
const yarrisArmor = buildItem(byId(CATALOG, "fimr-scales-of-yarris"));
assert.ok(yarrisArmor.effects.some(e => e.transfer && e.changes.some(c => c.key === "system.attributes.movement.swim" && c.value === "30")), "Scales of Yarris otorga velocidad de nado 30");
const shadeHunter = buildItem(byId(CATALOG, "fimr-shade-hunter"));
assert.ok(shadeHunter.effects.some(e => e.transfer && e.changes.some(c => c.key === "system.traits.dr.value" && c.value === "necrotic")), "Shade Hunter otorga resistencia necrótica");
assert.ok(Object.values(shadeHunter.system.activities).some(a => a.type === "save" && a.save?.ability?.includes("cha")), "Shade Hunter tiene actividad de salvación Carisma");
const lucidityG = buildGear(byId(GEAR, "fimr-ring-lucidity-greater"));
assert.ok(lucidityG.effects.some(e => e.transfer && e.changes.some(c => c.value === "charmed") && e.changes.some(c => c.value === "stunned")), "Ring of Lucidity, Greater inmuniza contra charmed y stunned");
const horseFetish = buildGear(byId(GEAR, "fimr-fetish-horse"));
assert.ok(horseFetish.effects.some(e => e.transfer && e.changes.some(c => c.key === "system.attributes.movement.walk" && c.value === "5")), "Horse Fetish suma +5 pies de velocidad");
const behirFetish = buildGear(byId(GEAR, "fimr-fetish-behir"));
assert.ok(Object.values(behirFetish.system.activities).some(a => a.type === "save" && a.damage?.parts?.[0]?.number === 9), "Behir Fetish tiene actividad de aliento 9d6");
const siegeRed = buildItem(byId(CATALOG, "fimr-siege-pale-red"));
assert.ok(Object.values(siegeRed.system.activities).some(a => a.type === "save" && a.damage?.parts?.[0]?.number === 8 && a.damage?.parts?.[0]?.denomination === 6), "Siege Pale Red tiene actividad Bola de fuego 8d6");
const humming = buildItem(byId(CATALOG, "fimr-humming-shot"));
assert.equal(humming.system?.damage?.base?.number, 2, "Humming Shot tiene 2d6 de daño base");
assert.ok(humming.system?.damage?.base?.types?.includes("thunder"), "Humming Shot inflige daño de trueno");

// 15. Motor FiMR: Beltine's Kiss (+2d6 radiante vs undead) y críticos de Hoja de Natüs / Rompetierras
const undead = makeActor({ name: "Esqueleto", system: { details: { type: { value: "undead" } } } });
const beltine = makeItem({ name: "Beso de Beltine", type: "weapon", actor: lvl10, system: { type: { value: "simpleM" }, properties: new Set(["mgc"]), damage: { base: { number: 1, denomination: 6, types: ["bludgeoning"] } } }, flags: { [MODULE_ID]: { id: "fimr-beltines-kiss" } } });
globalThis.game.user.targets = new Set([{ actor: undead }]);
const bkConfig = { subject: { item: beltine, actor: lvl10, damage: { includeBase: true } }, rolls: [{ base: true, parts: ["1d6", "@mod"], data: {}, options: { type: "bludgeoning", types: ["bludgeoning"], properties: ["mgc"] } }] };
onPreDamage(bkConfig);
assert.ok(bkConfig.rolls.some(r => r.parts.includes("2d6") && r.options?.types?.includes("radiant")), "Beltine's Kiss añade 2d6 radiante contra no muertos");
const natus = makeItem({ name: "Hoja de Natüs", type: "weapon", actor: lvl10, system: { type: { value: "martialM" }, properties: new Set(["mgc"]), damage: { base: { number: 1, denomination: 6, types: ["piercing"] } } }, flags: { [MODULE_ID]: { id: "fimr-blade-of-natus" } } });
const natCritCfg = { parts: ["1d6", "@mod"], options: { isCritical: true } };
onBuildDamage({ subject: { item: natus, actor: lvl10 } }, natCritCfg, 0);
assert.ok((natCritCfg.options.aaNotes ?? []).some(n => /CD 16|DC 16/i.test(n)), "Blade of Natüs añade nota de crítico CD 16");
globalThis.game.user.targets = new Set();


// 16. Runas de Arcanis (FIMR) y propiedades FIMR desde la Forja
const { RUNESTONES } = await import("../scripts/data/runestones.mjs");
const { runestoneOptions, runestonePlan, applyRunestone } = await import("../scripts/runestones.mjs");
const { upgradeOptions } = await import("../scripts/upgrades.mjs");

const fimrRunesInCatalog = RUNESTONES.filter(r => r.book === "fimr");
assert.equal(fimrRunesInCatalog.length, 25, "Todas las 25 runas FIMR están en RUNESTONES");

const plainSword = makeItem({
  name: "Espada larga", type: "weapon", actor: lvl10,
  system: { type: { value: "martialM" }, properties: new Set(), damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } }
});
const plainArmor = makeItem({
  name: "Cota de malla", type: "equipment", actor: lvl10,
  system: { type: { value: "heavy" }, armor: { value: 16 }, properties: new Set() }
});

assert.ok(runestoneOptions(plainSword).some(r => r.key === "fimr:fire"), "fimr:fire disponible para armas");
assert.ok(runestoneOptions(plainArmor).some(r => r.key === "fimr:defense"), "fimr:defense disponible para armaduras");

const firePlanNoRunic = runestonePlan(lvl10, plainSword, "fimr:fire", null, "craft", false);
assert.equal(firePlanNoRunic.error, null, "Runa FIMR no exige mejora aaRunic");

plainSword.flags ??= {}; plainSword.flags[MODULE_ID] ??= {}; plainSword.update = async (p) => { for (const [k, v] of Object.entries(p)) { if (k.startsWith("flags.armas-ampliadas.")) plainSword.flags[MODULE_ID][k.slice(22)] = v; else if (k === "system.properties") plainSword.system.properties = new Set(v); } return plainSword; };
await applyRunestone(lvl10, plainSword, "fimr:fire", null, { pay: false });
assert.equal(plainSword.flags[MODULE_ID].runestone.key, "fimr:fire", "applyRunestone inscribe fimr:fire");
const fireDmgCfg = { subject: { item: plainSword, actor: lvl10, damage: { includeBase: true } }, rolls: [{ base: true, parts: ["1d8", "@mod"], data: {}, options: { type: "slashing", types: ["slashing"], properties: ["mgc"] } }] };
onPreDamage(fireDmgCfg);
assert.ok(fireDmgCfg.rolls.some(r => r.parts.includes("1d6") && r.options?.types?.includes("fire")), "fimr:fire añade 1d6 fuego al daño");

const precSword = makeItem({
  name: "Estoque preciso", type: "weapon", actor: lvl10,
  flags: { [MODULE_ID]: { runestone: { key: "fimr:precision" } } },
  system: { type: { value: "martialM" }, properties: new Set(["mgc"]) }
});
const precAtk = { parts: [], options: {} };
onBuildAttack({ subject: { item: precSword, actor: lvl10, type: "attack" } }, precAtk);
assert.ok(precAtk.parts.includes("1"), "fimr:precision añade +1 al ataque");

const swUpg = upgradeOptions(plainSword).map(u => u.key);
assert.ok(swUpg.includes("aaAmbush") && swUpg.includes("aaBasketHilt") && swUpg.includes("aaPenetrating"), "upgradeOptions ofrece propiedades FIMR de arma");


// 17. Automatizaciones FIMR: aaAmbush, fimr:hatred, fimr:vampiric, aaWorn
const { onDamageRolled } = await import("../scripts/engine/damage.mjs");
const { toggleEquipItem } = await import("../scripts/apps/hud.mjs");

const ambushWeapon = makeItem({
  name: "Daga de emboscada", type: "weapon", actor: lvl10,
  system: { type: { value: "simpleM" }, properties: new Set(["aaAmbush"]) }
});
globalThis.game.combat = { round: 1, turn: 0, turns: [] };
const ambushAtk = { parts: [], options: {} };
onBuildAttack({ subject: { item: ambushWeapon, actor: lvl10, type: "attack" } }, ambushAtk);
assert.equal(ambushAtk.options.advantage, true, "aaAmbush otorga ventaja en asalto 1");
globalThis.game.combat = null;

const hatredSword = makeItem({
  name: "Espada de odio", type: "weapon", actor: lvl10,
  flags: { [MODULE_ID]: { runestone: { key: "fimr:hatred", choice: "undead" } } },
  system: { type: { value: "martialM" }, properties: new Set(["mgc"]), damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } }
});
globalThis.game.user.targets = new Set([{ actor: undead }]);
const hatCfg = { subject: { item: hatredSword, actor: lvl10, damage: { includeBase: true } }, rolls: [{ base: true, parts: ["1d8", "@mod"], data: {}, options: { type: "slashing", types: ["slashing"], properties: ["mgc"] } }] };
onPreDamage(hatCfg);
assert.ok(hatCfg.rolls.some(r => r.parts.includes("1d6") && r.options?.types?.includes("slashing")), "fimr:hatred añade 1d6 contra enemigo jurado");

const vampActor = makeActor({ name: "Vampiro", system: { attributes: { hp: { value: 20, max: 40, temp: 0 } } } });
let updatedTemp = 0;
vampActor.update = async (p) => { updatedTemp = p["system.attributes.hp.temp"]; };
const vampSword = makeItem({
  name: "Hoja vampírica", type: "weapon", actor: vampActor,
  flags: { [MODULE_ID]: { runestone: { key: "fimr:vampiric" } } },
  system: { type: { value: "martialM" }, properties: new Set(["mgc"]) }
});
const livingTarget = { actor: { name: "Bandido", system: { details: { type: { value: "humanoid" } } } } };
globalThis.game.user.isGM = true;
onDamageRolled([{ total: 16 }], { workflow: { targets: new Set([livingTarget]) }, subject: { item: vampSword, actor: vampActor, type: "attack" } });
assert.equal(updatedTemp, 4, "fimr:vampiric otorga floor(16/4)=4 PG temporales contra criatura viva");
globalThis.game.user.targets = new Set();

const wornActor = makeActor({ name: "Guerrero" });
const greatsword = makeItem({ id: "gs1", name: "Espadón", type: "weapon", actor: wornActor, system: { equipped: true, properties: new Set(["two"]) } });
const tailBracer = makeItem({ id: "tb1", name: "Arnés", type: "weapon", actor: wornActor, system: { equipped: false, properties: new Set(["aaWorn"]) } });
tailBracer.update = async (p) => { tailBracer.system.equipped = p["system.equipped"]; };
wornActor.items = [greatsword, tailBracer];
await toggleEquipItem(wornActor, tailBracer);
assert.equal(greatsword.system.equipped, true, "aaWorn no guarda el arma de 2 manos al equiparse");
assert.equal(tailBracer.system.equipped, true, "aaWorn queda equipado junto al espadón");

console.log("FIMR TESTS PASSED");
