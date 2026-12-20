// Verificación v2.7.3: ADHoE (curva adaptada 8–17 + grado Extremo intoxLevel 2) + Hamund + PFR hamund-effects.mjs
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;

globalThis.game = { i18n: { lang: "es", localize: (k) => k, format: (k) => k }, settings: { get: () => true }, modules: { get: () => null }, time: { worldTime: 0 }, user: { isGM: true }, users: { activeGM: { isSelf: true } }, release: { generation: 14 } };
globalThis.Hooks = { on: () => {}, once: () => {}, callAll: () => {} };
globalThis.foundry = { utils: { mergeObject: (a, b) => ({ ...a, ...b }), duplicate: (x) => structuredClone(x) } };

const { AD_HERB_ITEMS, ad_herbItemData } = await import(url("scripts/herbolario/data/amethyst-dragon-herbalism.mjs"));
const { AMETHYST_FLORA_BY_ID, adFloraItemData } = await import(url("scripts/herbolario/data/amethyst-dragon-flora.mjs"));
const { HERBS_BY_ID } = await import(url("scripts/herbolario/data/hamund-herbs.mjs"));
const { buildHerbEffectData } = await import(url("scripts/herbolario/data/hamund-effects.mjs"));
const { resolveIntoxEntry } = await import(url("scripts/engine/intoxication.mjs"));
const { useHamundHerb } = await import(url("scripts/herbolario/hamund.mjs"));
const { MODULE_ID } = await import(url("scripts/constants.mjs"));

const byId = Object.fromEntries(AD_HERB_ITEMS.map(e => [e.id, e]));

// 1. Adapted Alcohol DCs (8–17) + Extreme tier (intoxLevel: 2)
const EXPECTED = {
  "ad-alc-small-beer": [8, 1],
  "ad-alc-grog": [9, 1],
  "ad-alc-ale": [9, 1],
  "ad-alc-kumis": [9, 1],
  "ad-alc-chicha": [10, 1],
  "ad-alc-cider": [10, 1],
  "ad-alc-gnomish-tonic": [11, 1],
  "ad-alc-mead": [11, 1],
  "ad-alc-wine-common": [11, 1],
  "ad-alc-blackroot-ale": [12, 1],
  "ad-alc-sapphiriate": [12, 1],
  "ad-alc-sylvan-wine": [12, 1],
  "ad-alc-wine-fine": [12, 1],
  "ad-alc-brandy": [13, 1],
  "ad-alc-kasani-sake": [13, 1],
  "ad-alc-rum": [13, 1],
  "ad-alc-halfling-bourbon": [14, 1],
  "ad-alc-moonshine": [15, 1],
  "ad-alc-whisky": [14, 1],
  "ad-alc-shadowkarst-vodka": [16, 1],
  "ad-alc-orcish-rotgut": [18, 2]
};

for (const [id, [dc, lvl]] of Object.entries(EXPECTED)) {
  assert.equal(byId[id]?.alcoholDC, dc, `${id}: alcoholDC debe ser ${dc}`);
  const itemDoc = ad_herbItemData(byId[id], MODULE_ID);
  const resolved = resolveIntoxEntry(itemDoc);
  assert.ok(resolved, `${id}: debe resolverse en resolveIntoxEntry`);
  assert.equal(resolved.dc, dc, `${id}: resolveIntoxEntry.dc debe ser ${dc}`);
  assert.equal(resolved.intoxLevel, lvl, `${id}: intoxLevel debe ser ${lvl}`);
}

// 2. Non-potable alcohols (poison only, no alcoholDC)
for (const [id, poisonDC] of [["ad-alc-cleaning", 16], ["ad-alc-disinfectant", 9]]) {
  assert.equal(byId[id].alcoholDC, undefined, `${id}: no debe tener alcoholDC`);
  assert.equal(byId[id].nonPotable, true, `${id}: debe marcarse nonPotable`);
  const resolved = resolveIntoxEntry(ad_herbItemData(byId[id], MODULE_ID));
  assert.ok(resolved, `${id}: debe resolverse como veneno no potable`);
  assert.equal(resolved.nonPotable, true);
  assert.equal(resolved.intoxLevel, 0);
  assert.equal(resolved.poisonDC, poisonDC);
}

// 3. Special properties
assert.equal(resolveIntoxEntry(ad_herbItemData(byId["ad-alc-gnomish-tonic"], MODULE_ID)).curesHangover, true);
assert.equal(resolveIntoxEntry(ad_herbItemData(byId["ad-alc-orcish-rotgut"], MODULE_ID)).orcishRotgut, true);
assert.equal(resolveIntoxEntry(ad_herbItemData(byId["ad-blue-life-elixir"], MODULE_ID)).addiction, "medium");

// 4. Ch. 13 flora reference & intoxication resolution
assert.match(AMETHYST_FLORA_BY_ID.ad_blueYew.summary, /Sapphiriate \(Alcohol CD 12\)/);
assert.equal(resolveIntoxEntry(adFloraItemData("ad_iceLandPoppy")).intoxLevel, 1);
assert.equal(resolveIntoxEntry(adFloraItemData("ad_greenFaerieMushroom")).intoxLevel, 1);
assert.equal(resolveIntoxEntry(adFloraItemData("ad_darkOpalTea")).addiction, "medium");

// 5. Hamund active-herb & toxicity integration for ADHoE Ch. 13 flora
const flags = {};
const actor = {
  name: "Tester",
  flags,
  getFlag: (ns, k) => flags[ns]?.[k],
  setFlag: async (ns, k, v) => { (flags[ns] ??= {})[k] = v; },
  unsetFlag: async (ns, k) => { if (flags[ns]) delete flags[ns][k]; },
  toggleStatusEffect: async () => {},
  effects: []
};
const floraItem = { ...adFloraItemData("ad_blueYew"), update: async () => {}, delete: async () => {} };
const res = await useHamundHerb(actor, floraItem);
assert.equal(res.ok, true, "useHamundHerb debe aceptar plantas ADHoE Ch. 13");
assert.equal(flags[MODULE_ID]?.hamundActive?.id, "ad_blueYew");

// 6. PFR ActiveEffect automation (13 entries in hamund-effects.mjs)
const PFR_EFFECTS = {
  pfr_butterspiceWeed: { changeKey: "system.abilities.dex.bonuses.save" },
  pfr_bloodspinePoison: { status: "paralyzed" },
  pfr_calacazaPoison: { status: "poisoned" },
  pfr_chokingCinderFungus: { status: "poisoned" },
  pfr_devilsCrownOil: { status: "poisoned" },
  pfr_dragonsBreathPoison: { status: "poisoned" },
  pfr_firethornPoison: { status: "poisoned" },
  pfr_greenSleepingDust: { status: "unconscious" },
  pfr_maragaPoison: { status: "paralyzed" },
  pfr_scarletHeartMushroom: { status: "blinded" },
  pfr_serpentSweatPoison: { status: "paralyzed" },
  pfr_tormentToadstool: { status: "incapacitated" },
  pfr_violetSlime: { changeKey: "flags.midi-qol.OverTime" }
};
// 2.7.5: los venenos y peligros llevan su efecto en la ficha, enlazado a la salvación de la VÍCTIMA (no se aplican a
// quien usa el objeto); solo Butterspice Weed, que se fuma, es un efecto propio (buildHerbEffectData).
const { herbItemData } = await import(url("scripts/herbolario/data/hamund-herbs.mjs"));
for (const [id, expect] of Object.entries(PFR_EFFECTS)) {
  const eff = id === "pfr_butterspiceWeed" ? buildHerbEffectData(actor, HERBS_BY_ID[id]) : herbItemData(id, 1).effects?.[0];
  assert.ok(eff, `${id}: debe tener su ActiveEffect`);
  if (id !== "pfr_butterspiceWeed") assert.equal(buildHerbEffectData(actor, HERBS_BY_ID[id]), null, `${id}: no se aplica a quien lo usa`);
  if (expect.status) assert.ok(eff.statuses?.includes(expect.status), `${id}: falta status ${expect.status}`);
  if (expect.changeKey) assert.ok(eff.changes?.some(c => c.key === expect.changeKey), `${id}: falta change ${expect.changeKey}`);
}


// 7. Cross-book unified alcohol ladder (PFR + AD_GEAR floor >= 8)
for (const [id, dc] of [["pfr_helmthornWine", 10], ["pfr_angelWine", 12], ["pfr_sunberryWine", 12], ["pfr_blackcornWhiskey", 15]]) {
  assert.equal(HERBS_BY_ID[id].alcoholDC, dc, `${id}: alcoholDC debe ser ${dc}`);
  assert.equal(resolveIntoxEntry({ flags: { [MODULE_ID]: { hamundHerb: id } } }).dc, dc);
}
console.log("adhoe-integration-v27 OK (21 alcohols 8-17 + Extrema + 2 non-potable + flora toxicity + 13 PFR effects)");
