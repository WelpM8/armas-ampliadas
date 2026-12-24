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
globalThis.ChatMessage = { create: async (d) => d, getSpeaker: ({ actor } = {}) => ({ alias: actor?.name ?? "" }) };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] }, grid: null };
globalThis.foundry = {
  CONST: { ACTIVE_EFFECT_MODES: { ADD: 2, OVERRIDE: 5 } },
  utils: {
    deepClone: (x) => structuredClone(x),
    escapeHTML: (s) => String(s ?? ""),
    randomID: () => "adtest12",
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
const { INTOXICATION_LEVELS, ADDICTION_RISKS, AD_ALCOHOL, AD_DRUGS, AD_GEAR, AD_ICONS } = await importScript("data/alcohol-drugs.mjs");
const { GEAR } = await importScript("data/gear.mjs");
const { ITEM_ICONS } = await importScript("data/icons.mjs");
const { buildGear, buildTables } = await importScript("build.mjs");
const {
  intoxicationPenaltiesFor,
  intoxicationEffectChanges,
  addictionRiskSpec,
  hasPoisonTrait,
  isFeyOrElf,
  computeIntoxicationGain,
  getIntoxicationState,
  setIntoxicationLevel,
  adjustIntoxication,
  recoverIntoxication,
  recordAddictionState,
  clearAddictionState,
  registerHeridasGravesAddictions,
  SECONDS_PER_DAY,
  expiredAddictions,
  applyWithdrawalEffect,
  checkAddictionWithdrawals
} = await importScript("engine/intoxication.mjs");
const { MERCHANT_SPECIALTIES, merchantShopItems, normalizeMerchant } = await importScript("merchants.mjs");

// 1. Data integrity
assert.equal(INTOXICATION_LEVELS.length, 10, "10 intoxication levels expected");
assert.equal(Object.keys(ADDICTION_RISKS).length, 6, "6 addiction risk tiers expected");
// Se pueden añadir (docs/anadir-contenido.md); perder alguna, no.
assert.ok(AD_ALCOHOL.length >= 59, "59 alcohols (50 standard + 9 magical) or more");
assert.ok(AD_DRUGS.length >= 25, "25 drugs or more");
assert.equal(AD_GEAR.length, AD_ALCOHOL.length + AD_DRUGS.length, "all of them on sale");

const gearIds = new Set(GEAR.map(g => g.id));
const adIds = new Set();
for (const entry of AD_GEAR) {
  assert.ok(!adIds.has(entry.id), `Duplicate AD_GEAR id: ${entry.id}`);
  adIds.add(entry.id);
  assert.ok(gearIds.has(entry.id), `Missing in GEAR: ${entry.id}`);
  assert.ok(AD_ICONS[entry.id], `Missing in AD_ICONS: ${entry.id}`);
  assert.ok(ITEM_ICONS[entry.id]?.endsWith(".webp"), `Invalid ITEM_ICONS path for ${entry.id}`);
}

// 2. buildGear() & RollTable
for (const entry of AD_GEAR) {
  const doc = buildGear(entry);
  assert.equal(doc.type, "consumable", `Expected consumable for ${entry.id}`);
  assert.equal(doc.flags?.[MODULE_ID]?.book, "alcoholDrugs");
  assert.ok(Object.keys(doc.system.activities).length >= 1, `Expected >=1 activity on ${entry.id}`);
}

const glitterMead = buildGear(AD_GEAR.find(g => g.id === "glitter-mead"));
assert.equal(glitterMead.system.activities.aaGearUse0000000.type, "heal");

const bloodVictory = buildGear(AD_GEAR.find(g => g.id === "blood-is-victory"));
assert.equal(bloodVictory.system.activities.aaGearUse0000000.damage.parts[0].bonus, "6");

const iceEight = buildGear(AD_GEAR.find(g => g.id === "ice-eight-champagne"));
assert.equal(iceEight.system.uses.max, "3");
assert.ok(iceEight.system.activities.aaGearExtra00000, "Ice Eight needs smash bottle extra activity");

const inkDrug = buildGear(AD_GEAR.find(g => g.id === "ink-drug"));
assert.equal(inkDrug.system.uses.max, "10");

const luhix = buildGear(AD_GEAR.find(g => g.id === "luhix"));
assert.ok(luhix.effects.some(e => e.statuses?.includes("stunned")), "Luhix should include stunned effect");
assert.ok(luhix.effects.some(e => e.changes?.length === 6), "Luhix should include +2 all ability buff");

const tables = buildTables();
const adTable = tables.find(t => t.name === es.AA.Table["ad-tavern-drinks"].Name);
assert.ok(adTable, "ad-tavern-drinks RollTable missing");
assert.equal(adTable.results.length, AD_ALCOHOL.length, "ad-tavern-drinks should contain all 59 alcohols");

// 3. Intoxication engine
assert.equal(intoxicationPenaltiesFor(0).length, 0);
assert.equal(intoxicationPenaltiesFor(5).length, 5);
assert.equal(intoxicationPenaltiesFor(12).length, 10);

const mockActor = {
  name: "Test Drinker",
  uuid: "Actor.testdrinker01",
  system: { details: { level: 5 }, traits: { dr: { value: new Set(["poison"]) }, di: { value: new Set() } } },
  flags: {},
  effects: {
    list: [],
    find(fn) { return this.list.find(fn); }
  },
  async setFlag(scope, key, val) {
    this.flags[scope] = this.flags[scope] || {};
    this.flags[scope][key] = val;
  },
  getFlag(scope, key) {
    return this.flags[scope]?.[key];
  },
  async createEmbeddedDocuments(_type, docs) {
    for (const d of docs) {
      const rec = {
        ...d,
        async update(patch) { Object.assign(this, patch); },
        async delete() { mockActor.effects.list = mockActor.effects.list.filter(x => x !== rec); }
      };
      this.effects.list.push(rec);
    }
  }
};

assert.equal(hasPoisonTrait(mockActor, "dr"), true);
assert.equal(hasPoisonTrait(mockActor, "di"), false);

const lvl8Changes = intoxicationEffectChanges(8, mockActor);
assert.ok(lvl8Changes.some(c => c.key === "system.attributes.movement.walk" && c.value === "-5"));
assert.ok(lvl8Changes.some(c => c.key === "system.attributes.hp.tempmax" && c.value === "-5"));
assert.ok(lvl8Changes.some(c => c.key === "system.attributes.prof" && c.value === "0"));
assert.ok(lvl8Changes.some(c => c.key === "system.abilities.cha.save.roll.mode" && c.value === "-1"));
assert.equal(isFeyOrElf({ system: { details: { type: { value: "fey" } } } }), true);

assert.equal(computeIntoxicationGain(AD_ALCOHOL.find(a => a.dc < 17), true), 0);
assert.equal(computeIntoxicationGain(AD_ALCOHOL.find(a => a.dc < 17), false), 1);
assert.equal(computeIntoxicationGain(AD_DRUGS.find(d => d.id === "tobacco"), false), 0.17);
assert.equal(addictionRiskSpec("vicious").dc, 20);

await setIntoxicationLevel(mockActor, 3);
assert.equal(getIntoxicationState(mockActor).level, 3);
assert.equal(mockActor.effects.list.length, 1);

await adjustIntoxication(mockActor, 3);
assert.equal(getIntoxicationState(mockActor).level, 6);

await recoverIntoxication(mockActor, 6);
assert.equal(getIntoxicationState(mockActor).level, 0);
assert.equal(mockActor.effects.list.length, 0);

await recordAddictionState(mockActor, AD_DRUGS.find(d => d.id === "luhix"), true);
assert.equal(getIntoxicationState(mockActor).addictions["luhix"].dc, 20);

// 4. Merchants & i18n
assert.ok(MERCHANT_SPECIALTIES.tavern, "tavern specialty missing");
const tavern = normalizeMerchant({ name: "El Poni Pisador", settlement: "metropolis", specialty: "tavern" });
const tavernStock = merchantShopItems(tavern, "all");
assert.ok(tavernStock.length > 0 && tavernStock.every(i => i.entry.book === "alcoholDrugs" && !i.entry.addiction), "Tavern should only sell alcoholic drinks");

const alchemist = normalizeMerchant({ name: "Boticario", settlement: "metropolis", specialty: "alchemist" });
const alchStock = merchantShopItems(alchemist, "potions");
assert.ok(alchStock.some(i => i.id === "luhix"), "Alchemist should stock Alcohol & Drugs substances");

for (const k of [
  "AA.Build.SourceAlcoholDrugs",
  "AA.Table.ad-tavern-drinks.Name",
  "AA.Table.ad-tavern-drinks.Desc",
  "AA.Merchant.Specialty.tavern",
  "AA.Merchant.Preset.tavernShop",
  "AA.Loot.Book.alcoholDrugs",
  "AA.Engine.IntoxEffectName",
  "AA.Engine.IntoxImmune",
  "AA.Engine.IntoxSave",
  "AA.Engine.IntoxSaveResist",
  "AA.Engine.IntoxGain",
  "AA.Engine.IntoxAddiction",
  "AA.Engine.IntoxLevelShort",
  "AA.Engine.IntoxUpdated",
  "AA.Engine.AddictionRisk.vicious",
  "AA.Engine.IntoxLevel9Warn",
  "AA.Engine.IntoxFeyImmune",
  "AA.Hud.IntoxChip",
  "AA.Hud.IntoxTip"
]) {
  assert.ok(getPath(es, k), `Missing ES i18n key: ${k}`);
  assert.ok(getPath(en, k), `Missing EN i18n key: ${k}`);
}


for (const drugId of ["absinthe", "baccaran", "devilweed", "dream-herb", "inebriating-mint", "mandrake-root", "vodare", "white-magnolia"]) {
  const dDoc = buildGear(AD_GEAR.find(g => g.id === drugId));
  assert.ok(dDoc.effects.length >= 1, `${drugId} should include an ActiveEffect`);
}
await recordAddictionState(mockActor, AD_GEAR.find(g => g.id === "vodare"), true);
assert.equal(getIntoxicationState(mockActor).addictions.vodare?.addicted, true);
await clearAddictionState(mockActor, "vodare");
assert.equal(getIntoxicationState(mockActor).addictions.vodare, undefined);

const hudSrc = fs.readFileSync(path.join(SCRIPTS, "apps/hud.mjs"), "utf8");
assert.ok(hudSrc.includes("aa-hud-addict") && hudSrc.includes("clearAddiction"), "HUD must render addiction chip even at intoxication level 0");


// 5. Calendar-based withdrawal tracking & ActiveEffect
globalThis.game.time.worldTime = 1000;
await clearAddictionState(mockActor, "luhix");
await recordAddictionState(mockActor, AD_GEAR.find(g => g.id === "vodare"), true);
assert.equal(expiredAddictions(mockActor, 1000 + SECONDS_PER_DAY).length, 0, "Vodare (medium, 5d) not due at 1d");
const dueList = await checkAddictionWithdrawals(mockActor, { worldTime: 1000 + 5 * SECONDS_PER_DAY });
assert.equal(dueList.length, 1, "Vodare should be due after 5 days");
const dueAgain = await checkAddictionWithdrawals(mockActor, { worldTime: 1000 + 6 * SECONDS_PER_DAY });
assert.equal(dueAgain.length, 0, "Should warn only once per satiation cycle");

await applyWithdrawalEffect(mockActor, "vodare");
assert.ok(mockActor.effects.list.some(e => e.flags?.[MODULE_ID]?.withdrawalEffect && e.flags?.[MODULE_ID]?.drugId === "vodare"), "Withdrawal ActiveEffect applied");
await clearAddictionState(mockActor, "vodare");
assert.ok(!mockActor.effects.list.some(e => e.flags?.[MODULE_ID]?.withdrawalEffect && e.flags?.[MODULE_ID]?.drugId === "vodare"), "Clearing addiction removes withdrawal ActiveEffect");

console.log("alcohol-drugs.test.mjs: all assertions passed");

// Puente de adicciones con Heridas Graves
{
  let registered = null;
  globalThis.game.modules = new Map([["heridas-graves", {
    active: true,
    api: { afflictions: { register: (p) => { registered = p; }, log: async () => {} } }
  }]]);
  assert.equal(registerHeridasGravesAddictions(), true);
  assert.ok(registered && typeof registered.list === "function" && typeof registered.treat === "function");
  const abs = AD_DRUGS.find(d => d.id === "absinthe");
  await recordAddictionState(mockActor, abs, true);
  const listed = registered.list(mockActor);
  assert.equal(listed.length, 1);
  assert.equal(listed[0].key, "absinthe");
  await registered.treat(mockActor, "absinthe", { result: "botch" });
  assert.ok(mockActor.effects.list.some(e => e.flags?.[MODULE_ID]?.withdrawalEffect && e.flags?.[MODULE_ID]?.drugId === "absinthe"), "botch dispara abstinencia");
  assert.equal(registered.list(mockActor)[0].stage, 2);
  await registered.treat(mockActor, "absinthe", { result: "advantage" });
  assert.ok(!mockActor.effects.list.some(e => e.flags?.[MODULE_ID]?.withdrawalEffect && e.flags?.[MODULE_ID]?.drugId === "absinthe"), "advantage alivia abstinencia");
  await registered.treat(mockActor, "absinthe", { result: "improve" });
  assert.equal(registered.list(mockActor).length, 0, "improve cura adicción");
}
