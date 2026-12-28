import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importScript = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);

const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const flat = {};
function flatten(obj, prefix = "") {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") flatten(v, key);
    else flat[key] = v;
  }
}
flatten(es);

globalThis.foundry = {
  utils: {
    escapeHTML: (s) => String(s ?? ""),
    mergeObject: (a, b) => {
      const out = { ...a };
      for (const [k, v] of Object.entries(b || {})) {
        out[k] = (v && typeof v === "object" && !Array.isArray(v) && out[k] && typeof out[k] === "object")
          ? globalThis.foundry.utils.mergeObject(out[k], v)
          : v;
      }
      return out;
    },
    randomID: () => `id${Math.random().toString(36).slice(2, 10)}`,
    deepClone: (o) => JSON.parse(JSON.stringify(o, (_k, v) => (v instanceof Set ? [...v] : v)))
  },
  applications: {
    api: { ApplicationV2: class {} }
  }
};

globalThis.game = {
  i18n: {
    lang: "es",
    localize: (k) => flat[k] ?? k,
    format: (k, d = {}) => {
      let s = flat[k] ?? k;
      for (const [dk, dv] of Object.entries(d)) s = s.replaceAll(`{${dk}}`, String(dv));
      return s;
    }
  },
  user: { isGM: true, id: "gm1" },
  users: { contents: [{ id: "gm1", isGM: true }] },
  actors: { contents: [] },
  settings: { get: () => ({}), set: async () => {} },
  socket: { emit: () => {}, on: () => {} }
};

const { LOOT_THEMES, addSpecificLootEntry, equipmentPool, generateLoot, rerollLootEntry, searchLootCatalog, splitCoinsToParty } = await importScript("loot.mjs");
const { MERCHANT_SPECIALTIES, buyShopItem, buyCartItems, merchantShopItems } = await importScript("merchants.mjs");

const wPool = equipmentPool("legendary", "wondrous");
assert.ok(wPool.length > 0, "wondrous pool should not be empty");
assert.ok(wPool.every(x => x.source === "gear" && x.entry?.kind === "equipment" && (["nybor", "fimr", "lockedLoaded"].includes(x.entry.book) || !["common", undefined].includes(x.entry.rarity))));

const allPool = equipmentPool("legendary", "all");
assert.ok(allPool.some(x => x.source === "gear") && allPool.some(x => x.source === "catalog"));

const loot = await generateLoot({ tier: "t4", maxRarity: "legendary", equipmentCount: 3, equipmentScope: "wondrous", materialsCount: 0, consumablesCount: 0, includeCoins: false });
assert.equal(loot.items.length, 3);
for (const item of loot.items) {
  assert.equal(item.source, "gear");
  assert.equal(item.category, "wondrous");
  assert.ok(item.name && !item.name.includes("undefined"));
}
await rerollLootEntry(loot, loot.items[0].uid, { equipmentScope: "wondrous" });
assert.equal(loot.items[0].category, "wondrous");
assert.equal(loot.items[0].source, "gear");

const makeActor = (name, gp = 100) => ({
  name,
  type: "character",
  hasPlayerOwner: true,
  system: { currency: { pp: 0, gp, sp: 0, cp: 0 } },
  items: [],
  async update(patch) {
    for (const [k, v] of Object.entries(patch)) {
      const parts = k.split(".");
      let cur = this;
      for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
      cur[parts[parts.length - 1]] = v;
    }
  },
  async createEmbeddedDocuments(_type, docs) {
    return docs.map((d, i) => ({ id: `new${i}`, ...d }));
  }
});

const p1 = makeActor("P1", 10);
const p2 = makeActor("P2", 10);
const p3 = makeActor("P3", 10);
globalThis.game.actors.contents = [p1, p2, p3];

const tinyLoot = { coins: { pp: 0, gp: 0, sp: 0, cp: 2 } };
const tinyRes = await splitCoinsToParty(tinyLoot);
assert.equal(tinyRes.eachGp, 0);
assert.equal(tinyLoot.coins.cp, 2);

const normalLoot = { coins: { pp: 0, gp: 30, sp: 0, cp: 0 } };
const normalRes = await splitCoinsToParty(normalLoot);
assert.equal(normalRes.eachGp, 10);
assert.equal(p1.system.currency.gp, 20);
assert.equal(normalLoot.coins.gp, 0);

const merchant = { id: "m1", settlement: "city", specialty: "all", priceMult: 1, sellMult: 0.5, dailyStock: [{ id: "dummy", qty: 1 }] };
const shopList = merchantShopItems(merchant, "weapons");
assert.ok(shopList.length > 0);
const sampleEntry = { ...shopList[0], cost: 50, stock: 1 };

const poorActor = makeActor("Poor", 5);
await assert.rejects(() => buyShopItem(poorActor, merchant, sampleEntry, 1, true, true), /po\.|oro|gold/i);

const richActor = makeActor("Rich", 500);
await assert.rejects(() => buyShopItem(richActor, merchant, sampleEntry, 2, true, true), /Quedan|left|stock/i);
assert.equal(richActor.system.currency.gp, 500);

await assert.rejects(() => buyCartItems(richActor, merchant, [{ ...sampleEntry, qty: 2 }], true, true), /Quedan|left|stock/i);
assert.equal(richActor.system.currency.gp, 500);

const forgeSrc = fs.readFileSync(path.join(ROOT, "scripts/apps/forge-app.mjs"), "utf8");
assert.ok(forgeSrc.includes('opt("wondrous", loc("Merchant.ShopCat.wondrous"), st.shopCat)'));

const spLoot = await generateLoot({ tier: "t1", maxRarity: "common", equipmentCount: 5, equipmentScope: "weapon", materialsCount: 0, consumablesCount: 0, includeCoins: false, includeBrands: false, includeMaterials: false });
assert.ok(spLoot.items.every(x => Number.isFinite(x.priceGp) && x.priceGp >= 0));


const { imbueWeaponWithBrands } = await import("../scripts/loot.mjs");
const { buildItem } = await import("../scripts/build.mjs");
const plainLongsword = buildItem({ id: "test-sword", en: "Sword", es: "Espada", kind: "weapon", category: "martialM", damage: { number: 1, die: 8, types: ["slashing"] }, props: [], values: {} });
globalThis.CONFIG ??= { DND5E: { weaponTypeMap: { martialM: "melee", simpleM: "melee", martialR: "ranged", simpleR: "ranged" } } };
const imbued = imbueWeaponWithBrands(plainLongsword, "uncommon");
assert.ok(imbued.flags?.["armas-ampliadas"]?.brands?.length >= 1, "imbueWeaponWithBrands funciona en objetos planos con activities no iterables");

// Escala, temática y búsqueda rápida en Loot
assert.ok(LOOT_THEMES.includes("gunpowder") && LOOT_THEMES.includes("arcanis"));
const scaledLoot = await generateLoot({ tier: "t1", maxRarity: "uncommon", equipmentCount: 2, materialsCount: 0, consumablesCount: 1, scale: 3, theme: "gunpowder", includeCoins: false, includeBrands: false, includeMaterials: false });
assert.equal(scaledLoot.items.length, 9, "scale=3 triplica los objetos generados");
const hits = searchLootCatalog("espada", 5);
assert.ok(hits.length > 0, "searchLootCatalog encuentra objetos en español");
const added = await addSpecificLootEntry(scaledLoot, hits[0].source, hits[0].id);
assert.ok(added && scaledLoot.items.length === 10, "addSpecificLootEntry añade el objeto exacto");
assert.ok(forgeSrc.includes("static _lastTab") && forgeSrc.includes("shopRarity") && forgeSrc.includes("sellSelected") && forgeSrc.includes("resetShopFilters") && forgeSrc.includes("selectAllSell"));
const merchSrc = fs.readFileSync(path.join(ROOT, "scripts/apps/merchant-app.mjs"), "utf8");
assert.ok(merchSrc.includes("addStockItem") && merchSrc.includes("clearStock"));
const lootAppSrc = fs.readFileSync(path.join(ROOT, "scripts/apps/loot-app.mjs"), "utf8");
assert.ok(lootAppSrc.includes("resetLootFilters"));

globalThis.CONFIG.DND5E.itemProperties ??= {};
// Nuevas temáticas, especialidades, presets y carpeta gems en materiales
for (const t of ["tavern", "alchemist", "realms"]) {
  assert.ok(LOOT_THEMES.includes(t), `Missing LOOT_THEME ${t}`);
  const themed = await generateLoot({ tier: "t2", theme: t, equipmentCount: 1, materialsCount: 1, consumablesCount: 2 });
  assert.ok(themed.items.length >= 2, `Theme ${t} should generate items`);
}
for (const sp of ["gunsmith", "monsterHunter", "blackMarket"]) {
  assert.ok(MERCHANT_SPECIALTIES[sp], `Missing MERCHANT_SPECIALTIES.${sp}`);
  const mItems = merchantShopItems({ settlement: "city", specialty: sp }, "all");
  assert.ok(mItems.length > 0, `Specialty ${sp} should return shop items`);
}
const gunItems = merchantShopItems({ settlement: "city", specialty: "gunsmith" }, "oils");
assert.ok(gunItems.some(i => i.entry?.folder === "weaponOils"), "Gunsmith should sell firearm weaponOils");
const { buildAll, buildFolders } = await importScript("build.mjs");
const allPacks = buildAll();
const folders = buildFolders();
for (const [packName, docs] of Object.entries(allPacks)) {
  const fids = new Set((folders[packName] ?? []).map(f => f._id));
  const orphans = docs.filter(d => d.folder && !fids.has(d.folder));
  assert.equal(orphans.length, 0, `Pack ${packName} has ${orphans.length} orphan folder docs`);
}
assert.ok(lootAppSrc.includes("tavernBrawl") && lootAppSrc.includes("gunpowderCache") && lootAppSrc.includes("relicVault"));
{ const { MERCHANT_PRESETS } = await import("../scripts/merchants.mjs"); for (const p of ["gunsmithShop", "monsterHunterGuild", "blackMarketShop"]) assert.ok(MERCHANT_PRESETS[p] && merchSrc.includes("MERCHANT_PRESETS"), p); };

// 1.75.0: Vendedor de armas — armas sin armas de fuego, munición (flechas y virotes), sin aceites, bombas ni pociones.
{
  assert.ok(MERCHANT_SPECIALTIES.weaponsDealer, "especialidad Vendedor de armas");
  const dealer = { settlement: "city", specialty: "weaponsDealer" };
  const dw = merchantShopItems(dealer, "weapons");
  assert.ok(dw.length > 50, `vende armas (${dw.length})`);
  assert.ok(!dw.some(x => x.entry?.book === "lockedLoaded" || x.entry?.props?.has?.("aaBlackpowder")), "sin armas de fuego");
  for (const cat of ["oils", "bombs", "potions"]) assert.equal(merchantShopItems(dealer, cat).length, 0, `sin ${cat}`);
  assert.ok((await import("../scripts/merchants.mjs")).MERCHANT_PRESETS.weaponsDealerShop, "plantilla en la ventana de mercaderes");
}

console.log(`LOOT & MERCHANTS TESTS PASSED (wondrous=${wPool.length}, all=${allPool.length})`);
