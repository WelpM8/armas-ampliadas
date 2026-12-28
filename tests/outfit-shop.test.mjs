/** 2.18.0: la tienda de expedición. Con Expedición por Chult de mentira; con el de verdad, en `chult-integration`. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const L = Object.fromEntries(["es", "en"].map(l => [l, JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8"))]));
const at = (o, k) => k.split(".").reduce((x, p) => x?.[p], o), mods = new Map(), store = { meatgrinder: "off" };
const fmt = (k, d = {}) => String(at(L.en, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m);
Object.assign(globalThis, {
  Hooks: { on() {}, once() {}, callAll() {} }, CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, creatureTypes: {} } },
  foundry: { utils: { deepClone: structuredClone, escapeHTML: (s) => String(s ?? ""), randomID: () => `r${Math.random()}`, mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  ui: { notifications: { warn() {}, info() {}, error() {} } },
  game: { release: { generation: 14 }, user: { isGM: true, id: "gm" }, users: { contents: [], activeGM: null }, actors: { contents: [] }, socket: { on() {}, emit() {} }, settings: { get: (_m, k) => store[k], set: async (_m, k, v) => { store[k] = v; } }, modules: { get: (id) => mods.get(id) ?? null }, i18n: { lang: "en", localize: fmt, format: fmt, has: (k) => at(L.en, k) !== undefined } }
});
const M = await imp("merchants.mjs"), O = await imp("data/outfitter.mjs"), { GEAR } = await imp("data/gear.mjs"), B = await imp("build.mjs");
const shop = (more = {}) => M.normalizeMerchant({ id: "o", name: "x", settlement: "city", specialty: "expedition", allowBuy: true, ...more });

// 1. Lo que pone Armería existe, se puede montar y va en una estantería con nombre.
for (const [id, cat] of Object.entries(O.OUTFIT_SHELF)) { const g = GEAR.find(x => x.id === id); assert.ok(g, id); assert.ok(O.OUTFIT_CATS.includes(cat), id); assert.ok(B.buildGear(g)?.name, id); }
for (const l of ["es", "en"]) { const T = L[l].AA.Merchant; for (const c of O.OUTFIT_CATS) assert.ok(T.ShopCat[c], `${l} ${c}`); assert.ok(T.Specialty.expedition && T.Preset.expeditionShop && T.PresetName.expeditionShop && T.PresetNote.expeditionShop); }

// 2. Sin Expedición abre igual, con lo de aquí. Es una tienda: ni forja ni encargos.
assert.deepEqual(M.merchantTabs(shop()), ["shop"]); assert.equal(M.merchantShopItems(shop()).length, Object.keys(O.OUTFIT_SHELF).length);

// 3. Con Expedición, cada cosa en su sitio.
const w = (id, chultKind, cost, more = {}) => ({ id, chultKind, cost, en: id, es: id, img: "i.webp", rarity: "common", ...more });
const supplies = [w("ec_sup_food", "supply", 0.8, { cat: "supplies", fixed: true, stock: [30, 60] }), w("ec_sup_rope", "supply", 1, { cat: "supplies", fixed: false, stock: [4, 8] }), w("ec_sup_jug", "supply", 0, { cat: "supplies", fixed: true, stock: [1, 1] })];
const rest = [...Array.from({ length: 20 }, (_, i) => w(`ec_shlt_${i}`, "shelterGear", 100, { shelf: "camp" })), w("ec_shlt_mine", "shelterGear", 37.5, { shelf: "wear", fixed: true }), w("ec_shlt_salt", "shelterGear", 12000, { shelf: "water", rarity: "legendary" }), w("ec_meal_a", "meal", 0.5), w("ec_pot_a", "expPotion", 25), w("ec_rem_a", "remedy", 10), w("ec_otro", "raro", 1)];
mods.set("expedicion-chult", { active: true, api: { supplyCatalog: () => supplies, chultCatalog: () => rest, buildCatalogItem: (id, q) => ({ name: id, type: "loot", system: { quantity: q, price: { value: 1, denomination: "gp" } } }) } });
const cat = (m, id) => M.merchantShopItems(m).find(x => x.id === id);
for (const [id, c] of [["ec_sup_food", "supplies"], ["ec_shlt_1", "camp"], ["ec_shlt_mine", "wear"], ["ec_meal_a", "water"], ["ec_pot_a", "brews"], ["ec_rem_a", "care"]]) assert.equal(cat(shop(), id)?.cat, c, id);
assert.ok(!cat(shop(), "ec_shlt_salt"), "lo legendario, solo en una metrópolis"); assert.ok(cat(shop({ settlement: "metropolis" }), "ec_shlt_salt")); assert.ok(!cat(shop(), "ec_otro"));
for (const sp of Object.keys(M.MERCHANT_SPECIALTIES).filter(k => k !== "expedition")) assert.ok(!M.merchantShopItems(shop({ specialty: sp, settlement: "metropolis" })).some(x => x.id.startsWith("ec_sup_")), `${sp}: las provisiones, solo aquí`);

// 4. El precio que pone el DJ es el que se cobra: la Picadora encarece lo demás, no eso. El ajuste de la tienda sí cuenta.
assert.equal(cat(shop(), "ec_shlt_1").cost, 100); assert.equal(cat(shop(), "ec_shlt_mine").cost, 37.5); assert.equal(cat(shop(), "ec_sup_food").cost, 0.8);
store.meatgrinder = "on";
assert.equal(cat(shop(), "ec_shlt_1").cost, 125); assert.equal(cat(shop(), "ec_shlt_mine").cost, 37.5); assert.equal(cat(shop(), "ec_sup_food").cost, 0.8); assert.equal(cat(shop(), "ec_sup_rope").cost, 1.3);
assert.equal(cat(shop({ priceMult: 2 }), "ec_shlt_mine").cost, 75); assert.equal(cat(shop({ specialty: "chultTrader" }), "ec_shlt_mine").cost, 37.5, "en las demás tiendas, igual");

// 5. Lo de hoy: las provisiones siempre y lo demás por turnos; con la Picadora, menos cosas y menos de cada una.
const day = () => M.rollDailyStock(shop()).dailyStock, camp = (s) => s.filter(x => /^ec_shlt_\d/.test(x.id) || O.OUTFIT_SHELF[x.id] === "camp").length, food = (s) => s.find(x => x.id === "ec_sup_food").qty;
for (let i = 0; i < 25; i++) { const s = day(); assert.equal(camp(s), 6); assert.ok(food(s) >= 15 && food(s) <= 30); assert.equal(s.find(x => x.id === "ec_sup_jug").qty, 1, "nunca cero"); assert.equal(s.filter(x => x.id.startsWith("ec_sup_")).length, 3); }
store.meatgrinder = "off"; for (let i = 0; i < 25; i++) { const s = day(); assert.equal(camp(s), 8); assert.ok(food(s) >= 30 && food(s) <= 60); assert.equal(new Set(s.map(x => x.id)).size, s.length); }

// 6. La plantilla: se presenta con nombre y frase. Una gratis se compra sin cobrar.
const id = await M.addMerchant("expeditionShop"), made = M.getMerchantById(id); assert.equal(made.name, "The Dry Boot"); assert.match(made.notes, /jungle/); assert.ok(made.dailyStock.length > 20);
assert.equal(M.getMerchantById(await M.addMerchant("voloShop")).notes, "", "las demás, sin frase");
const buyer = { id: "a", items: [], system: { currency: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 } }, update: async () => assert.fail("no cobra"), createEmbeddedDocuments: async (_t, d) => { buyer.items.push(...d); return d; } };
await M.buyShopItem(buyer, shop(), cat(shop(), "ec_sup_jug"), 2); assert.equal(buyer.items[0].system.quantity, 2);
mods.set("expedicion-chult", { active: true, api: { supplyCatalog: () => { throw new Error("roto"); } } }); const warn = console.warn; console.warn = () => {}; assert.ok(M.merchantShopItems(shop()).length > 20, "un módulo roto no cierra la tienda"); console.warn = warn;
mods.clear();

// 7. La escasez se quita en cada tienda.
mods.set("expedicion-chult", { active: true, api: { supplyCatalog: () => supplies, chultCatalog: () => rest, today: () => day7 } }); let day7 = 10; store.meatgrinder = "on";
assert.equal(M.normalizeMerchant({}).scarce, true); for (let i = 0; i < 15; i++) { const s = M.rollDailyStock(shop({ scarce: false })).dailyStock; assert.equal(camp(s), 8); assert.ok(food(s) >= 30); } store.meatgrinder = "off";

// 8. Reponer: a los días que toque, una vez, y solo quien lo tenga puesto. El día es el de Expedición; sin ella, el del reloj.
{
  store.merchants = []; const a = await M.addMerchant("expeditionShop"), b = await M.addMerchant("villageSmith"), get = M.getMerchantById, empty = async (id) => { store.merchants = store.merchants.map(m => (m.id === id ? { ...m, dailyStock: [{ id: "ec_sup_food", qty: 0 }] } : m)); };
  assert.equal(get(a).restock, 3); assert.equal(get(b).restock, 0); assert.equal(get(a).stockDay, 10); await empty(a); await empty(b);
  day7 = 12; assert.equal(await M.restockShops(), 0); day7 = 13; assert.deepEqual(await Promise.all([M.restockShops(), M.restockShops()]), [1, 0], "dos avisos del mismo día reponen una vez");
  assert.ok(get(a).dailyStock.length > 20); assert.equal(get(a).stockDay, 13); assert.equal(get(b).dailyStock.length, 1); day7 = 4; assert.equal(await M.restockShops(), 0); assert.equal(get(a).stockDay, 4, "si el calendario vuelve atrás, cuenta desde ahí");
  store.merchants = store.merchants.map(({ stockDay, restock, scarce, ...m }) => m); await M.restockShops(); assert.equal(get(a).stockDay, 4, "una tienda de antes empieza a contar hoy, sin perder su género");
  game.user.isGM = false; day7 = 50; assert.equal(await M.restockShops(), 0); game.user.isGM = true; mods.clear(); game.time = { worldTime: 86400 * 5 + 10 }; assert.equal(M.shopDay(), 5);
}

// 9. Dos que compran a la vez: se descuentan las dos compras, y de lo que no queda no se vende dos veces.
{
  const S = await imp("socket.mjs"), slow = game.settings.set; store.merchants = [{ ...shop({ id: "q" }), dailyStock: [{ id: "moonrod", qty: 5 }, { id: "rope-kit", qty: 1 }] }]; M.registerMerchantSockets(); game.settings.set = async (m, k, v) => { await new Promise(r => setTimeout(r, 5)); return slow(m, k, v); };
  const take = (id, qty) => S.asGM("consumeMerchantStock", { merchantId: "q", items: [{ id, qty }] }), left = (id) => M.getMerchantById("q").dailyStock.find(x => x.id === id).qty;
  await Promise.all([take("moonrod", 2), take("moonrod", 1)]); assert.equal(left("moonrod"), 2); const r = await Promise.allSettled([take("rope-kit", 1), take("rope-kit", 1)]); assert.deepEqual(r.map(x => x.status).sort(), ["fulfilled", "rejected"]); assert.equal(left("rope-kit"), 0); game.settings.set = slow;
}
// 10. Precios pequeños, en su moneda.
{ const { priceHTML } = await imp("apps/forge-app.mjs"), t = (n) => priceHTML(n).replace(/<[^>]+>/g, ""); assert.deepEqual([0.5, 0.54, 0.01, 1.5, 21, 1200, 0].map(t), ["5 sp", "54 cp", "1 cp", "1.5 gp", "21 gp", "1,200 gp", fmt("AA.Forge.Free")]); }
// 11. Lo que pesa el carrito y cómo quedaría de cargado, con la regla de la mesa.
{ const moon = GEAR.find(g => g.id === "moonrod"), e = (qty) => ({ id: "moonrod", source: "gear", entry: moon, qty }), one = B.buildGear(moon).system; const w1 = one.weight.value * (one.quantity ?? 1); assert.ok(w1 > 0); assert.ok(Math.abs(M.cartLb([e(3)]) - w1 * 3) < 0.11);
  const who = { system: { attributes: { encumbrance: { value: 60, max: 150 } } } }; assert.equal(M.loadAfter(who, 0), null); assert.equal(M.loadAfter({ system: {} }, 5), null); assert.deepEqual(M.loadAfter(who, 30), { lb: 30, cur: 90, max: 150, pct: 60, tier: 0 });
  mods.set("heridas-graves", { active: true, api: {} }); assert.equal(M.loadAfter(who, 30).tier, 1); assert.equal(M.loadAfter(who, 60).tier, 2); mods.clear(); }
console.log("OUTFIT_SHOP_OK");
