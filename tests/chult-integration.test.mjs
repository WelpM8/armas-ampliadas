import assert from "node:assert/strict";
import process from "node:process";

globalThis.foundry = {
  utils: {
    deepClone: (x) => JSON.parse(JSON.stringify(x, (_k, v) => v instanceof Set ? [...v] : v)),
    mergeObject: (a, b) => ({ ...a, ...b }),
    escapeHTML: (x) => String(x ?? ""),
    randomID: () => Math.random().toString(36).slice(2, 18).padEnd(16, "0").slice(0, 16)
  }
};

let chultActive = true;
// Expedición por Chult al lado (misma carpeta que este repositorio), o la ruta de AA_EXPEDICION_PATH.
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ecCandidates = [
  process.env.AA_EXPEDICION_PATH,
  path.resolve(HERE, "../../expedici-n-chult/scripts/aa-bridge.mjs"),
  path.resolve(HERE, "../../expedicion-chult/scripts/aa-bridge.mjs")
].filter(Boolean);
const ecFile = ecCandidates.find(f => existsSync(f));
if (!ecFile) {
  console.log("chult-integration: SKIP (no está Expedición por Chult al lado; AA_EXPEDICION_PATH para indicarla)");
  process.exit(0);
}
const ecPath = pathToFileURL(ecFile).href;

globalThis.game = {
  i18n: {
    lang: "es",
    localize: (k) => k,
    format: (k, d) => `${k}:${JSON.stringify(d ?? {})}`
  },
  settings: {
    get: () => false
  },
  modules: {
    get: (id) => id === "expedicion-chult" ? { active: chultActive, api: ecApi } : null
  }
};

const ecBridge = await import(ecPath);
const ecPrices = await import(new URL("./prices.mjs", ecPath)).catch(() => null);
const ecApi = {
  supplyCatalog: ecPrices?.supplyCatalog,
  chultCatalog: ecBridge.chultCatalogEntries,
  buildCatalogItem: ecBridge.buildChultCatalogItem
};

// Como en la mesa: las hierbas las pone el Herbolario de este módulo; Expedición, su equipo de viaje.
const hya = await import("../scripts/herbolario/aa-bridge.mjs");
globalThis.HerbolarioAlquimia = { catalog: hya.catalogEntries, buildCatalogItem: hya.buildCatalogItem };
const { chultCatalog, buildChultItem } = await import("../scripts/chult-bridge.mjs");
const { LOOT_THEMES, addLootEntry, addSpecificLootEntry, generateLoot, searchLootCatalog } = await import("../scripts/loot.mjs");
const { MERCHANT_SPECIALTIES, buyShopItem, inspectShopEntry, merchantShopItems, normalizeMerchant } = await import("../scripts/merchants.mjs");

// 1. Catálogo expuesto cuando Expedición por Chult está activo
const cat = chultCatalog();
// Expedición crece (comidas, clima, carros…): basta con que estén todas y sin ids repetidos.
assert.ok(cat.length >= 360, `catálogo de Chult: ${cat.length}`);
{ const gear = cat.filter(e => e.chultKind === "shelterGear"); assert.ok(gear.length >= 42 && cat.filter(e => e.chultKind === "meal").length === 15, "el equipo y los platos de Expedición, también"); assert.ok(buildChultItem(gear[0].id)); }
assert.equal(new Set(cat.map(e => e.id)).size, cat.length, "ids únicos en el catálogo de Chult");
assert.ok(LOOT_THEMES.includes("herbalist"));
assert.ok(MERCHANT_SPECIALTIES.herbalist);
assert.ok(MERCHANT_SPECIALTIES.chultTrader);

// 2.11.4: con Expedición, sus pociones y remedios (que son los que ella reconoce), una vez cada uno y con su nombre.
{ const med = cat.filter(e => ["expPotion", "remedy"].includes(e.chultKind));
  assert.equal(med.length, 50); assert.ok(med.every(e => e.id.startsWith("ec_")), "los de Expedición, no la copia");
  assert.ok(buildChultItem("ec_rem_malaria")?.flags?.["expedicion-chult"]?.remedy === "malaria"); assert.ok(buildChultItem("hya_rem_malaria"), "los que ya estaban en una tienda guardada se siguen pudiendo hacer"); }

// 2. Generador de Botín con temática Herbolario y Chult
const herbLoot = await generateLoot({ theme: "herbalist", tier: "t2", equipmentCount: 0, materialsCount: 0, consumablesCount: 5 });
assert.equal(herbLoot.items.length, 5);
assert.ok(herbLoot.items.every(x => ["consumable", "loot"].includes(x.itemData?.type)));
// 2.7.37: el equipo de expedición no sale con temática de herbolario, y en la de Chult cuenta como equipo, no como hierba.
for (let i = 0; i < 60; i++) {
  const herbs = await generateLoot({ theme: "herbalist", tier: "t2", equipmentCount: 0, materialsCount: 0, consumablesCount: 5 });
  assert.ok(herbs.items.every(x => x.itemData?.type !== "equipment"), "herbolario sin machetes ni botas");
  const chult = await generateLoot({ theme: "chult", tier: "t2", equipmentCount: 0, materialsCount: 0, consumablesCount: 5 });
  assert.ok(chult.items.filter(x => x.itemData?.type === "equipment").every(x => x.category !== "herbs"), "el equipo no va en hierbas");
}

await addLootEntry(herbLoot, "herbs", { theme: "chult", maxRarity: "rare" });
assert.equal(herbLoot.items.length, 6);
assert.equal(herbLoot.items[5].source, "chult");
assert.equal(herbLoot.items[5].category, "herbs");

// Búsqueda directa e inserción específica
const hits = searchLootCatalog("Carolina Reaper", 5);
assert.ok(hits.some(h => h.source === "chult" && h.id.startsWith("hya_mp_ing_")));
const added = await addSpecificLootEntry(herbLoot, "chult", hits.find(h => h.source === "chult").id);
assert.ok(added);
assert.equal(added.source, "chult");

// 3. Tiendas: Herbolario y Mercader de Chult
const herbShop = normalizeMerchant({ name: "Botica", settlement: "town", specialty: "herbalist", allowBuy: true });
const herbItems = merchantShopItems(herbShop, "herbs");
assert.ok(herbItems.length >= 250);
assert.ok(herbItems.every(x => x.source === "chult" && x.cat === "herbs"));

const herbPotions = merchantShopItems(herbShop, "potions");
assert.ok(herbPotions.some(x => x.source === "chult" && x.entry.book === "medicaPlantarum"));
assert.ok(herbPotions.some(x => x.source === "chult" && x.entry.book === "herbalMedicine"));

const chultShop = normalizeMerchant({ name: "Puerto Nyanzaru", settlement: "city", specialty: "chultTrader", allowBuy: true });
const chultAll = merchantShopItems(chultShop, "all");
assert.ok(chultAll.some(x => x.cat === "herbs"));
assert.ok(chultAll.some(x => x.cat === "weapons"));
assert.ok(!chultAll.some(x => x.cat === "bombs"));
{ const kit = merchantShopItems(chultShop, "gear").filter(x => x.entry.chultKind === "shelterGear"); assert.ok(kit.length > 0 && inspectShopEntry(kit[0])?.name, "el mercader de Chult vende equipo de viaje"); }
{ const tavern = merchantShopItems(normalizeMerchant({ name: "La Rosa Aullante", settlement: "city", specialty: "tavern", allowBuy: true }), "gear");
  assert.ok(tavern.length > 0 && tavern.every(x => x.entry.chultKind === "meal"), "la taberna vende los platos de viaje, no los machetes");
  const plate = inspectShopEntry(tavern[0]); assert.ok(plate?.name && plate.description);
  assert.equal(new Set(merchantShopItems(chultShop, "gear").map(x => x.id)).size, merchantShopItems(chultShop, "gear").length, "nada sale dos veces"); }

// La tienda de expedición (2.18.0) vende todo lo que Expedición ha creado, cada cosa en su estantería, y lo monta.
{ const { OUTFIT_CATS, OUTFIT_SHELF } = await import("../scripts/data/outfitter.mjs"), dry = normalizeMerchant({ name: "x", settlement: "metropolis", specialty: "expedition", allowBuy: true }), all = merchantShopItems(dry), ids = new Set(all.map(x => x.id));
  for (const e of [...(ecApi.supplyCatalog?.() ?? []), ...ecApi.chultCatalog()]) assert.ok(ids.has(e.id), e.id);
  assert.equal(ids.size, all.length); assert.ok(OUTFIT_CATS.slice(ecApi.supplyCatalog ? 0 : 1).every(c => all.some(x => x.cat === c && !OUTFIT_SHELF[x.id])), "ninguna estantería vacía");
  for (const x of all) { const seen = inspectShopEntry(x); assert.ok(seen?.name && seen.description && x.cost >= 0, x.id); } }

// Inspección y compra de un objeto de Chult
const sampleEntry = herbPotions.find(x => x.source === "chult");
const insp = inspectShopEntry(sampleEntry);
assert.ok(insp && insp.name && insp.description);

const buyer = {
  system: { currency: { pp: 0, gp: 500, ep: 0, sp: 0, cp: 0 } },
  async update(patch) { Object.assign(this.system.currency, patch["system.currency"] ?? {}); },
  async createEmbeddedDocuments(_type, docs) { return docs; }
};
const bought = await buyShopItem(buyer, herbShop, sampleEntry, 1, false);
assert.ok(bought && bought.type === "consumable");

{ const L = await generateLoot({ theme: "any", equipmentCount: 0, materialsCount: 0, consumablesCount: 0, herbsCount: 24 });
  assert.ok(L.items.length === 24 && L.items.every(i => i.category === "herbs"), "quien pide hierbas, recibe hierbas"); }

// 4. Modo sin Expedición por Chult activo (sin fallos)
chultActive = false;
assert.ok(chultCatalog().length >= 360 && !chultCatalog().some(e => e.chultKind === "shelterGear"), "las hierbas no dependen de Expedición");
assert.ok(buildChultItem(sampleEntry.id));
const fallbackLoot = await generateLoot({ theme: "herbalist", equipmentCount: 0, materialsCount: 0, consumablesCount: 2 });
assert.equal(fallbackLoot.items.length, 2);

// 2.4.9: los textos EXP.* compartidos con Expedición tienen que ser idénticos: con los dos módulos activos, el último en
// cargar pisa los del otro (antes 7 diferían: ayuda al orientador, forrajeo, catálogo vacío…).
{
  const { readFileSync } = await import("node:fs");
  const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => (v && typeof v === "object" ? Object.assign(a, flat(v, p ? `${p}.${k}` : k)) : (a[p ? `${p}.${k}` : k] = v, a)), {});
  const ecRoot = path.resolve(path.dirname(ecFile), "..");
  for (const lang of ["es", "en"]) {
    const aa = flat(JSON.parse(readFileSync(path.resolve(HERE, `../lang/${lang}.json`), "utf8")));
    const ec = flat(JSON.parse(readFileSync(path.join(ecRoot, `lang/${lang}.json`), "utf8")));
    const diff = Object.keys(aa).filter(k => k.startsWith("EXP.") && k in ec && aa[k] !== ec[k]);
    assert.deepEqual(diff, [], `${lang}: textos EXP.* distintos entre Armería y Expedición`);
  }
}

console.log("CHULT_INTEGRATION_OK");
