import assert from "node:assert/strict";

globalThis.foundry = {
  utils: {
    deepClone: (x) => JSON.parse(JSON.stringify(x, (_k, v) => v instanceof Set ? [...v] : v)),
    mergeObject: (a, b) => ({ ...a, ...b }),
    escapeHTML: (x) => String(x ?? ""),
    randomID: () => Math.random().toString(36).slice(2, 18).padEnd(16, "0").slice(0, 16)
  }
};

let chultActive = true;
const ecPath = "../../../expedicion-chult/expedici-n-chult-9fdfd8fe2e0391d63dbc859769b39566906131d0/scripts/aa-bridge.mjs";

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
const ecApi = {
  chultCatalog: ecBridge.chultCatalogEntries,
  buildCatalogItem: ecBridge.buildChultCatalogItem
};

const { chultCatalog, buildChultItem } = await import("../scripts/chult-bridge.mjs");
const { LOOT_THEMES, addLootEntry, addSpecificLootEntry, generateLoot, searchLootCatalog } = await import("../scripts/loot.mjs");
const { MERCHANT_SPECIALTIES, buyShopItem, inspectShopEntry, merchantShopItems, normalizeMerchant } = await import("../scripts/merchants.mjs");

// 1. Catálogo expuesto cuando Expedición por Chult está activo
const cat = chultCatalog();
assert.equal(cat.length, 360);
assert.ok(LOOT_THEMES.includes("herbalist"));
assert.ok(MERCHANT_SPECIALTIES.herbalist);
assert.ok(MERCHANT_SPECIALTIES.chultTrader);

// 2. Generador de Botín con temática Herbolario y Chult
const herbLoot = generateLoot({ theme: "herbalist", tier: "t2", equipmentCount: 0, materialsCount: 0, consumablesCount: 5 });
assert.equal(herbLoot.items.length, 5);
assert.ok(herbLoot.items.every(x => ["consumable", "loot"].includes(x.itemData?.type)));

addLootEntry(herbLoot, "herbs", { theme: "chult", maxRarity: "rare" });
assert.equal(herbLoot.items.length, 6);
assert.equal(herbLoot.items[5].source, "chult");
assert.equal(herbLoot.items[5].category, "herbs");

// Búsqueda directa e inserción específica
const hits = searchLootCatalog("Carolina Reaper", 5);
assert.ok(hits.some(h => h.source === "chult" && h.id.startsWith("ec_mp_ing_")));
const added = addSpecificLootEntry(herbLoot, "chult", hits.find(h => h.source === "chult").id);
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

// 4. Modo sin Expedición por Chult activo (sin fallos)
chultActive = false;
assert.equal(chultCatalog().length, 0);
assert.equal(buildChultItem(sampleEntry.id), null);
const fallbackLoot = generateLoot({ theme: "herbalist", equipmentCount: 0, materialsCount: 0, consumablesCount: 2 });
assert.equal(fallbackLoot.items.length, 2);

console.log("CHULT_INTEGRATION_OK");
