/**
 * Creador de Forjas y Mercaderes: perfiles por asentamiento y especialidad.
 * Filtra mejoras, encantamientos, arcanos, runas, materiales y suministros según el nivel del lugar,
 * gestiona el inventario diario (stock + reroll), compra/carrito y recompra de equipo de jugadores.
 */
import { chatCard } from "./chat-card.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { buildGear, buildItem } from "./build.mjs";
import { damageTypeLabel, propIcon, propName, propTooltip, propValueText } from "./badges.mjs";
import { applyTacticalRebalance } from "./data/rebalance.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { isFirearm } from "./data/weapon-styles.mjs";
import { GEAR } from "./data/gear.mjs";
import { PROP } from "./data/properties.mjs";
import { ITEM_ICONS } from "./data/icons.mjs";
import { englishName } from "./names.mjs";
import { addGold, payGold, purseCp } from "./money.mjs";
import { getSetting, isMeatgrinder, setSetting } from "./settings.mjs";
import { asGM, emit, register } from "./socket.mjs";
import { buildChultItem, chultCatalog, guideBargain, isTravelGear, journeyWares } from "./chult-bridge.mjs";
import { VOLO_GOODS, VOLO_SHELF } from "./data/volo-goods.mjs";
import { buildVoloWare, voloWares } from "./volo-bridge.mjs";
import { HARD_SHARE, OUTFIT_ROTATES, OUTFIT_SHELF, outfitCat } from "./data/outfitter.mjs";

export const RARITY_ORDER = ["common", "uncommon", "rare", "veryRare", "legendary"];
const rarityIdx = (r) => {
  if (r === "artifact") return RARITY_ORDER.length;
  const i = RARITY_ORDER.indexOf(r || "common");
  return i >= 0 ? i : 0;
};

export const SETTLEMENT_TIERS = {
  hamlet: {
    key: "hamlet",
    maxMartialRank: 0,
    paths: [],
    crafts: ["weaponsmith", "armourer", "leatherworker", "bowyer", "alchemist"],
    maxRarity: "common",
    allowEnchantE: false,
    maxArcaneRank: 0,
    allowArcaneMajor: false,
    maxRuneRarity: "common",
    materials: ["woodenArmor", "silver", "coldIron", "bronzewood", "bloodGlass", "crysteel", "fb_cedar", "fb_pine", "fb_cherry"],
    stockSize: 9
  },
  village: {
    key: "village",
    maxMartialRank: 1,
    paths: ["aaPathBrutal", "aaPathSwift"],
    crafts: ["weaponsmith", "armourer", "leatherworker", "bowyer", "alchemist"],
    maxRarity: "uncommon",
    allowEnchantE: false,
    maxArcaneRank: 1,
    allowArcaneMajor: false,
    maxRuneRarity: "uncommon",
    materials: ["woodenArmor", "silver", "coldIron", "masterwork", "darkwood", "shadowsilk", "bronzewood", "bloodGlass", "crysteel", "blueIce", "bluewood", "calomel", "densewood", "dlarun", "duskwood", "feverIron", "firebrass", "kheferu", "orichalcum", "pearlsteel", "serren", "soarwood", "solarianTruesteel", "urdukar", "fb_cedar", "fb_pine", "fb_cherry", "fb_mahogany", "fb_walnut", "fb_oak", "fb_hickory", "fb_iron", "fb_steel"],
    stockSize: 14
  },
  town: {
    key: "town",
    maxMartialRank: 2,
    paths: ["aaPathArcane", "aaPathBrutal", "aaPathSwift"],
    crafts: ["weaponsmith", "armourer", "leatherworker", "masterArmourer", "bowyer", "arcanist", "alchemist"],
    maxRarity: "rare",
    allowEnchantE: true,
    maxArcaneRank: 2,
    allowArcaneMajor: false,
    maxRuneRarity: "rare",
    materials: ["woodenArmor", "peachwood", "waveWashedSteel", "silver", "coldIron", "masterwork", "darkwood", "shadowsilk", "tamahagane", "ironwood", "mithral", "sarishanSteel", "bronzewood", "bloodGlass", "crysteel", "blueIce", "bluewood", "calomel", "densewood", "dlarun", "duskwood", "feverIron", "firebrass", "kheferu", "orichalcum", "pearlsteel", "serren", "soarwood", "solarianTruesteel", "urdukar", "abyssalBloodiron", "arandur", "aurorum", "baatorianGreenSteel", "blendedQuartz", "byeshk", "chitin", "darkleaf", "deepCoral", "dendritic", "elukianClay", "entropium", "flametouchedIron", "frystalline", "fyrite", "gehennanMorghuth", "greenStarmetal", "livewood", "pandemicSilver", "rimefireIce", "riverine", "shadowstuff", "stygianIce", "susalianChainweave", "targath", "ysgardianHeartwire", "zardazik", "fb_cedar", "fb_pine", "fb_cherry", "fb_mahogany", "fb_walnut", "fb_oak", "fb_hickory", "fb_iron", "fb_steel"],
    stockSize: 20
  },
  city: {
    key: "city",
    maxMartialRank: 3,
    paths: ["aaPathArcane", "aaPathBrutal", "aaPathSwift"],
    crafts: ["weaponsmith", "armourer", "leatherworker", "masterArmourer", "bowyer", "arcanist", "alchemist"],
    maxRarity: "veryRare",
    allowEnchantE: true,
    maxArcaneRank: 3,
    allowArcaneMajor: true,
    maxRuneRarity: "veryRare",
    materials: ["woodenArmor", "peachwood", "waveWashedSteel", "masterforged", "silver", "coldIron", "masterwork", "darkwood", "shadowsilk", "tamahagane", "ironwood", "mithral", "sarishanSteel", "deepCrystal", "darksteel", "dragonhide", "adamantine", "fervidite", "glassSteel", "bronzewood", "bloodGlass", "crysteel", "blueIce", "bluewood", "calomel", "densewood", "dlarun", "duskwood", "feverIron", "firebrass", "kheferu", "orichalcum", "pearlsteel", "serren", "soarwood", "solarianTruesteel", "urdukar", "abyssalBloodiron", "arandur", "aurorum", "baatorianGreenSteel", "blendedQuartz", "byeshk", "chitin", "darkleaf", "deepCoral", "dendritic", "elukianClay", "entropium", "flametouchedIron", "frystalline", "fyrite", "gehennanMorghuth", "greenStarmetal", "livewood", "pandemicSilver", "rimefireIce", "riverine", "shadowstuff", "stygianIce", "susalianChainweave", "targath", "ysgardianHeartwire", "zardazik", "arambarium", "astralDriftmetal", "bloodMetal", "purpleMournlode", "fb_cedar", "fb_pine", "fb_cherry", "fb_mahogany", "fb_walnut", "fb_oak", "fb_hickory", "fb_iron", "fb_steel", "fb_mithral", "fb_adamantine"],
    stockSize: 28
  },
  metropolis: {
    key: "metropolis",
    maxMartialRank: 3,
    paths: ["aaPathArcane", "aaPathBrutal", "aaPathSwift"],
    crafts: ["weaponsmith", "armourer", "leatherworker", "masterArmourer", "bowyer", "arcanist", "alchemist"],
    maxRarity: "legendary",
    allowEnchantE: true,
    maxArcaneRank: 3,
    allowArcaneMajor: true,
    maxRuneRarity: "legendary",
    materials: ["woodenArmor", "peachwood", "waveWashedSteel", "masterforged", "silver", "coldIron", "masterwork", "darkwood", "shadowsilk", "tamahagane", "ironwood", "mithral", "sarishanSteel", "deepCrystal", "darksteel", "dragonhide", "adamantine", "fervidite", "glassSteel", "temperedSarishan", "azurite", "bronzewood", "bloodGlass", "crysteel", "blueIce", "bluewood", "calomel", "densewood", "dlarun", "duskwood", "feverIron", "firebrass", "kheferu", "orichalcum", "pearlsteel", "serren", "soarwood", "solarianTruesteel", "urdukar", "abyssalBloodiron", "arandur", "aurorum", "baatorianGreenSteel", "blendedQuartz", "byeshk", "chitin", "darkleaf", "deepCoral", "dendritic", "elukianClay", "entropium", "flametouchedIron", "frystalline", "fyrite", "gehennanMorghuth", "greenStarmetal", "livewood", "pandemicSilver", "rimefireIce", "riverine", "shadowstuff", "stygianIce", "susalianChainweave", "targath", "ysgardianHeartwire", "zardazik", "arambarium", "astralDriftmetal", "bloodMetal", "purpleMournlode", "githsilver", "hizagkuur", "thinaun", "fb_cedar", "fb_pine", "fb_cherry", "fb_mahogany", "fb_walnut", "fb_oak", "fb_hickory", "fb_iron", "fb_steel", "fb_mithral", "fb_adamantine", "fb_mechanusCopper"],
    stockSize: 38
  }
};

export const MERCHANT_SPECIALTIES = {
  all: { key: "all", tabs: ["upgrades", "enchant", "arcane", "nybor", "runestones", "materials", "rounds", "shop"] },
  smith: { key: "smith", tabs: ["upgrades", "materials", "rounds", "shop"] },
  arcanist: { key: "arcanist", tabs: ["upgrades", "enchant", "arcane", "nybor", "runestones", "shop"] },
  alchemist: { key: "alchemist", tabs: ["rounds", "shop"] },
  jeweler: { key: "jeweler", tabs: ["shop"] },
  tavern: { key: "tavern", tabs: ["shop"] },
  gunsmith: { key: "gunsmith", tabs: ["upgrades", "materials", "rounds", "shop"] },
  weaponsDealer: { key: "weaponsDealer", tabs: ["upgrades", "materials", "rounds", "shop"] },
  monsterHunter: { key: "monsterHunter", tabs: ["upgrades", "materials", "rounds", "shop"] },
  blackMarket: { key: "blackMarket", tabs: ["upgrades", "enchant", "nybor", "runestones", "materials", "rounds", "shop"] },
  herbalist: { key: "herbalist", tabs: ["rounds", "shop"] },
  chultTrader: { key: "chultTrader", tabs: ["upgrades", "materials", "rounds", "shop"] },
  // Lo suyo y lo de sus libros, sin mirar el tamaño del pueblo: la tienda viaja con él.
  volo: { key: "volo", tabs: ["shop"] },
  // Lo de Expedición por Chult y lo que le pega de aquí (`data/outfitter.mjs`).
  expedition: { key: "expedition", tabs: ["shop"] }
};

/** Plantillas del creador de mercaderes (su nombre, en `Merchant.PresetName.<clave>`). */
export const MERCHANT_PRESETS = {
  villageSmith: { settlement: "village", specialty: "smith", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: true },
  royalArmory: { settlement: "city", specialty: "all", priceMult: 1.15, sellMult: 0.5, allowBuy: true, allowCraft: true },
  arcaneTower: { settlement: "metropolis", specialty: "arcanist", priceMult: 1.25, sellMult: 0.5, allowBuy: true, allowCraft: true },
  alchemistShop: { settlement: "town", specialty: "alchemist", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: false },
  jewelerShop: { settlement: "city", specialty: "jeweler", priceMult: 1.1, sellMult: 0.6, allowBuy: true, allowCraft: false },
  tavernShop: { settlement: "town", specialty: "tavern", priceMult: 1, sellMult: 0.4, allowBuy: true, allowCraft: false },
  weaponsDealerShop: { settlement: "town", specialty: "weaponsDealer", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: true },
  gunsmithShop: { settlement: "town", specialty: "gunsmith", priceMult: 1.05, sellMult: 0.5, allowBuy: true, allowCraft: true },
  monsterHunterGuild: { settlement: "city", specialty: "monsterHunter", priceMult: 1.1, sellMult: 0.55, allowBuy: true, allowCraft: true },
  blackMarketShop: { settlement: "city", specialty: "blackMarket", priceMult: 1.25, sellMult: 0.45, allowBuy: true, allowCraft: true },
  herbalistShop: { settlement: "town", specialty: "herbalist", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: false },
  chultTraderShop: { settlement: "city", specialty: "chultTrader", priceMult: 1.05, sellMult: 0.5, allowBuy: true, allowCraft: true },
  voloShop: { settlement: "city", specialty: "volo", priceMult: 1.2, sellMult: 0.3, allowBuy: true, allowCraft: false },
  expeditionShop: { settlement: "city", specialty: "expedition", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: false, restock: 3 }
};
/** Nombre y, si la tiene, la frase con la que se presenta una tienda recién creada (`Merchant.PresetNote.<clave>`). */
export const presetText = (key) => ({ name: loc(`Merchant.PresetName.${key}`), notes: game.i18n?.has?.(`AA.Merchant.PresetNote.${key}`) ? loc(`Merchant.PresetNote.${key}`) : "" });

export function tierOf(merchant) {
  return SETTLEMENT_TIERS[merchant?.settlement] ?? SETTLEMENT_TIERS.town;
}

export function getMerchants() {
  try {
    const raw = getSetting("merchants");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export async function saveMerchants(list) {
  return setSetting("merchants", Array.isArray(list) ? list : []);
}

export function getMerchantById(id) {
  if (!id) return null;
  return getMerchants().find(m => m.id === id) ?? null;
}

function normalizeDailyStock(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const r of raw) {
    if (!r?.id || seen.has(r.id)) continue;
    seen.add(r.id);
    out.push({ id: String(r.id), qty: Math.max(0, Math.floor(Number(r.qty) || 0)) });
  }
  return out;
}

/**
 * Lo que cambia las existencias va en fila: leer, descontar y guardar. Si no, dos que compran a la vez leen lo mismo, y el segundo en guardar
 * borra la compra del primero.
 */
let line = Promise.resolve();
const inLine = (fn) => { const next = line.catch(() => {}).then(fn); line = next.catch(() => {}); return next; };

/** Cada cuántos días puede reponer una tienda; 0 es nunca. */
export const RESTOCK_STEPS = Object.freeze([0, 1, 3, 7]);

export function normalizeMerchant(data = {}) {
  const settlement = SETTLEMENT_TIERS[data.settlement] ? data.settlement : "town";
  const specialty = MERCHANT_SPECIALTIES[data.specialty] ? data.specialty : "all";
  const mult = Number(data.priceMult);
  const sMult = Number(data.sellMult);
  return {
    id: data.id || foundry.utils?.randomID?.() || `m${Date.now().toString(36)}`,
    name: String(data.name || loc("Merchant.DefaultName")).trim(),
    settlement,
    specialty,
    priceMult: Number.isFinite(mult) && mult > 0 ? Math.round(mult * 100) / 100 : 1,
    sellMult: Number.isFinite(sMult) && sMult >= 0 && sMult <= 1 ? Math.round(sMult * 100) / 100 : 0.5,
    allowCraft: data.allowCraft !== false,
    allowBuy: data.allowBuy !== false,
    // Encargos: con plazo (el objeto se queda en el taller hasta el día) o al momento.
    workMode: data.workMode === "instant" ? "instant" : "timed",
    notes: String(data.notes || "").trim(),
    actorUuid: data.actorUuid ? String(data.actorUuid) : "",
    dailyStock: normalizeDailyStock(data.dailyStock),
    stockUpdatedAt: Number(data.stockUpdatedAt) || 0,
    // Cada cuántos días cambia sola lo que tiene (0: solo cuando lo pida el DJ) y desde qué día cuenta.
    restock: RESTOCK_STEPS.includes(Number(data.restock ?? NaN)) ? Number(data.restock) : specialty === "expedition" ? 3 : 0,
    stockDay: data.stockDay !== null && data.stockDay !== undefined && Number.isFinite(Number(data.stockDay)) ? Number(data.stockDay) : null,
    // Con la Picadora de carne, menos variedad y menos unidades (solo la tienda de expedición).
    scarce: data.scarce !== false
  };
}

function stockQtyFor(entry) {
  const r = rarityIdx(entry.rarity);
  if (entry.cat === "ammo") return r >= 2 ? (1 + Math.floor(Math.random() * 3)) : r === 1 ? ((1 + Math.floor(Math.random() * 2)) * 5) : ((1 + Math.floor(Math.random() * 4)) * 5);
  if (entry.cat === "weapons" || entry.cat === "armor") return r >= 2 ? 1 : (1 + Math.floor(Math.random() * 2));
  return r >= 2 ? (1 + Math.floor(Math.random() * 2)) : (1 + Math.floor(Math.random() * 4));
}

function pickRandom(arr, n) {
  const pool = [...arr];
  const out = [];
  while (pool.length && out.length < n) {
    const i = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

/** Cuánto sitio ocupa cada estantería: en una herrería hay sobre todo armas y armaduras, no una de cada cosa. */
const SHELF_WEIGHT = Object.freeze({ weapons: 3, armor: 2 });
const shelfWeight = (cat) => SHELF_WEIGHT[cat] ?? 1;

/** Lo que Volo cambia de un día para otro: de lo suyo casi todo, sus mapas de cuatro en cuatro y el escaparate, a su aire. */
const VOLO_ROTATES = Object.freeze({ curios: 9, maps: 4, shelf: 7 });
/** Sus libros y su instrumental están siempre. De eso y de los mapas lleva un ejemplar de cada: van numerados y firmados. */
function voloStock(catalog) {
  const shelfOf = (x) => (x.source !== "volo" ? (x.cat === "curios" ? "curios" : "shelf") : x.cat === "maps" ? "maps" : "always"), rows = {};
  for (const x of catalog) (rows[shelfOf(x)] ??= []).push(x);
  return Object.entries(rows).flatMap(([k, list]) => pickRandom(list, VOLO_ROTATES[k] ?? Infinity)).map(x => ({ id: x.id, qty: x.source === "volo" ? 1 : stockQtyFor(x) }));
}

/** Lo de hoy en la tienda de expedición: las provisiones siempre, y de lo demás un poco. Con la Picadora, menos cosas y menos de cada una, salvo que el DJ lo quite en esa tienda. */
function outfitStock(catalog, scarce) {
  const hard = scarce && isMeatgrinder("merchants"), rows = {}, few = (n) => (hard ? Math.max(1, Math.floor(n * HARD_SHARE.units)) : n);
  for (const x of catalog) (rows[x.cat] ??= []).push(x);
  const count = (x) => { const [a, b] = x.entry.stock ?? []; return few(b ? a + Math.floor(Math.random() * (b - a + 1)) : stockQtyFor(x)); };
  return Object.entries(rows).flatMap(([c, list]) => (c === "supplies" ? list : pickRandom(list, Math.ceil((OUTFIT_ROTATES[c] ?? 6) * (hard ? HARD_SHARE.kinds : 1))))).map(x => ({ id: x.id, qty: count(x) }));
}

export function rollDailyStock(merchant) {
  const m = normalizeMerchant(merchant);
  const catalog = merchantShopItems(m, "all");
  const size = tierOf(m).stockSize ?? 14;
  if (!catalog.length) return { dailyStock: [], stockUpdatedAt: Date.now() };
  if (m.specialty === "volo") return { dailyStock: voloStock(catalog), stockUpdatedAt: Date.now() };
  if (m.specialty === "expedition") return { dailyStock: outfitStock(catalog, m.scarce), stockUpdatedAt: Date.now() };
  const byCat = {};
  for (const item of catalog) (byCat[item.cat] ??= []).push(item);
  const cats = Object.keys(byCat).sort((a, b) => shelfWeight(b) - shelfWeight(a)), total = cats.reduce((n, c) => n + shelfWeight(c), 0);
  const picked = [];
  const used = new Set();
  for (const c of cats) {
    for (const item of pickRandom(byCat[c], Math.max(1, Math.floor(size * shelfWeight(c) / total)))) {
      if (!used.has(item.id)) { used.add(item.id); picked.push(item); }
    }
  }
  if (picked.length < size) {
    const rest = catalog.filter(x => !used.has(x.id));
    for (const item of pickRandom(rest, size - picked.length)) picked.push(item);
  }
  return {
    dailyStock: picked.slice(0, size).map(x => ({ id: x.id, qty: stockQtyFor(x) })),
    stockUpdatedAt: Date.now()
  };
}

export async function upsertMerchant(data) {
  let m = normalizeMerchant(data);
  if (m.allowBuy && !m.dailyStock.length) {
    m = { ...m, ...rollDailyStock(m), stockDay: shopDay() };
  }
  const list = [...getMerchants()];
  const idx = list.findIndex(x => x.id === m.id);
  if (idx >= 0) list[idx] = m;
  else list.push(m);
  await saveMerchants(list);
  try { emit("merchantUpdated", { merchantId: m.id }, "all"); } catch { /* noop */ }
  return m;
}

export async function rerollMerchantStock(merchantOrId) {
  const m = typeof merchantOrId === "string" ? getMerchantById(merchantOrId) : normalizeMerchant(merchantOrId);
  if (!m) return null;
  const updated = await upsertMerchant({ ...m, ...rollDailyStock(m), stockDay: shopDay() });
  try { emit("merchantUpdated", { merchantId: updated.id }, "all"); } catch { /* noop */ }
  return updated;
}

const DAY = 86400;
/** El día de hoy: el de Expedición por Chult si está activa (sus amaneceres no siempre mueven el reloj) o el del reloj del mundo. */
export function shopDay() {
  const ec = globalThis.game?.modules?.get?.("expedicion-chult"), day = ec?.active ? Number(ec.api?.today?.()) : NaN;
  return Number.isFinite(day) ? day : Math.floor((Number(globalThis.game?.time?.worldTime) || 0) / DAY);
}
/** Repone las tiendas a las que les toca, en una sola escritura. Solo el DJ activo. Devuelve cuántas. */
export function restockShops() {
  if (!game.user?.isGM || (game.users?.activeGM && !game.users.activeGM.isSelf)) return Promise.resolve(0);
  const run = async () => {
    const day = shopDay(), done = []; let dirty = false;
    const list = getMerchants().map(raw => {
      const m = normalizeMerchant(raw);
      if (!m.restock || !m.allowBuy) return raw;
      // La primera vez, o si el DJ ha vuelto atrás el calendario, se empieza a contar hoy.
      if (m.stockDay === null || m.stockDay > day) { dirty = true; return { ...m, stockDay: day }; }
      if (day - m.stockDay < m.restock) return raw;
      dirty = true; done.push(m.id);
      return { ...m, ...rollDailyStock(m), stockDay: day };
    });
    if (dirty) await saveMerchants(list);
    for (const merchantId of done) { try { emit("merchantUpdated", { merchantId }, "all"); } catch { /* noop */ } }
    return done.length;
  };
  return inLine(run);
}
export function registerRestock() {
  const go = () => restockShops().catch(err => console.warn(`${MODULE_ID} | reponer tiendas`, err));
  Hooks.on("updateWorldTime", go);
  Hooks.on("expedicion-chult.newDay", go);
  go();
}

export async function deleteMerchant(id) {
  const list = getMerchants().filter(m => m.id !== id);
  await saveMerchants(list);
  return list;
}

export function resolveMerchant(merchantOrId, npcActor = null) {
  if (!merchantOrId && npcActor) {
    const flag = npcActor.getFlag?.(MODULE_ID, "merchant");
    if (flag?.id) return getMerchantById(flag.id) ?? normalizeMerchant(flag);
  }
  if (!merchantOrId) return null;
  if (typeof merchantOrId === "string") return getMerchantById(merchantOrId);
  return normalizeMerchant(merchantOrId);
}

export function merchantTabs(merchant) {
  if (!merchant) return ["upgrades", "enchant", "arcane", "nybor", "runestones", "brands", "materials", "rounds"];
  const spec = MERCHANT_SPECIALTIES[merchant.specialty] ?? MERCHANT_SPECIALTIES.all;
  const tier = tierOf(merchant);
  return spec.tabs.filter(t => {
    if (t === "enchant" && !tier.allowEnchantE) return false;
    if (t === "arcane" && tier.maxArcaneRank <= 0) return false;
    if (t === "nybor" && tier.maxArcaneRank <= 0) return false;
    if (t === "shop" && !merchant.allowBuy) return false;
    return true;
  });
}

/** Lo que cobra. `fixed`: el precio ya está cerrado (lo ha puesto el DJ en Expedición, o lleva dentro la Picadora) y esta no le suma nada. */
export function merchantPrice(cost, merchant, { fixed = false } = {}) {
  const n = Number(cost) || 0;
  if (!merchant || n <= 0) return n;
  const mg = !fixed && isMeatgrinder("merchants") ? 1.25 : 1;
  if (fixed && priceFactor(merchant) === 1) return cents(n);
  return roundPrice(n * priceFactor(merchant) * mg);
}
/** Por cuánto multiplica: el ajuste de la tienda y la rebaja del guía de Expedición por Chult. */
const priceFactor = (merchant) => (Number(merchant.priceMult) || 1) * (1 - guideBargain(merchant.specialty).pct / 100);
/** Desde 10 po, sin decimales; hasta 10, con su plata; por debajo de 1, también con cobre (una cerveza cuesta 4 pc, no una moneda de oro). Siempre hacia arriba: si no, revender lo recién comprado podría dar algo de dinero. */
const up = (n, step) => Math.ceil(n / step - 1e-6) * step;
const roundPrice = (gp) => (gp >= 10 ? up(gp, 1) : Math.max(0.01, cents(up(gp, gp >= 1 ? 0.1 : 0.01))));
const cents = (gp) => Math.round(gp * 100) / 100;

export function filterUpgradeOptions(opts, item, merchant, currentTierFn) {
  if (!merchant) return opts;
  const tier = tierOf(merchant);
  return opts.filter(d => {
    if (merchant.specialty === "arcanist" && d.craft !== "arcanist" && d.key !== "aaPathArcane") return false;
    if ((merchant.specialty === "smith" || merchant.specialty === "gunsmith" || merchant.specialty === "monsterHunter" || merchant.specialty === "weaponsDealer" || merchant.specialty === "chultTrader") && d.craft === "arcanist") return false;
    if (merchant.specialty === "gunsmith" && !["weaponsmith", "bowyer", "alchemist"].includes(d.craft)) return false;
    if (merchant.specialty === "weaponsDealer" && !["weaponsmith", "bowyer"].includes(d.craft)) return false;
    if (!tier.crafts.includes(d.craft)) return false;
    if (d.key === "aaMartialImp") {
      const cur = currentTierFn ? currentTierFn(item, d.key) : 0;
      if (cur + 1 > tier.maxMartialRank) return false;
    }
    if (["aaPathArcane", "aaPathBrutal", "aaPathSwift"].includes(d.key)) {
      if (!tier.paths.includes(d.key)) return false;
    }
    return true;
  });
}

export function filterArcaneOptions(opts, merchant) {
  if (!merchant) return opts;
  const tier = tierOf(merchant);
  if (tier.maxArcaneRank <= 0) return [];
  return opts.filter(d => tier.allowArcaneMajor || d.slot !== "major");
}

export function maxArcaneTierIndex(merchant) {
  if (!merchant) return 2;
  const tier = tierOf(merchant);
  return Math.max(0, tier.maxArcaneRank - 1);
}

export function filterNyborOptions(opts, merchant) {
  if (!merchant) return opts;
  const tier = tierOf(merchant);
  if (tier.maxArcaneRank <= 0) return [];
  const allowRare = tier.allowArcaneMajor || rarityIdx(tier.maxRarity) >= rarityIdx("rare");
  return opts.filter(d => (!d.forceRare || allowRare) && d.kind !== "curse" && d.kind !== "sentient");
}

export function maxNyborTier(merchant) {
  if (!merchant) return "rare";
  const tier = tierOf(merchant);
  return (tier.allowArcaneMajor || rarityIdx(tier.maxRarity) >= rarityIdx("rare")) ? "rare" : "uncommon";
}

export function filterRunestones(opts, merchant) {
  if (!merchant) return opts;
  const maxIdx = rarityIdx(tierOf(merchant).maxRuneRarity);
  return opts.filter(r => rarityIdx(r.rarity) <= maxIdx);
}

export function filterMaterials(opts, merchant) {
  if (!merchant) return opts;
  const allowed = tierOf(merchant).materials;
  return opts.filter(m => allowed.includes(m));
}

const DENOM_GP = { pp: 10, gp: 1, ep: 0.5, sp: 0.1, cp: 0.01 };
function entryCostGp(cost) {
  if (typeof cost === "number") return cost;
  if (cost && typeof cost === "object") {
    const gp = (Number(cost.value) || 0) * (DENOM_GP[cost.denomination] ?? 1);
    return gp > 0 ? roundPrice(gp) : 0;
  }
  return 0;
}

const WONDROUS_BOOKS = new Set(["nybor", "fimr", "lockedLoaded", "fazBindlestick"]);
/** Objeto maravilloso: los de los libros de magia y, de los demás, los que no son corrientes. Lo de Volo solo lo vende Volo. */
export const isWondrous = (g) => g?.kind === "equipment" && g.book !== "volo" && (WONDROUS_BOOKS.has(g.book) || rarityIdx(g.rarity) > 0);
/** Equipo de aventura: ropa, herramientas, repuestos y objetos de uso que no van en ninguna otra estantería. */
const isGearShelf = (g) => g.book !== "volo" && ["equipment", "consumable", "tool", "loot"].includes(g.kind) && (!g.folder || !["materials", "runestones", "weaponOils", "bombs", "traps", "potions", "poisons"].includes(g.folder))
  && !isWondrous(g) && g.book !== "monsterHunterOils" && !(g.book === "materialsRealms" && g.kind === "consumable") && !(g.kind === "loot" && (g.forUpgrade || g.forEnchant || g.forMaterial));
const POWDER_GEAR = /gun|powder|pistol|firearm|cartridge|bullet|bandolier|musket/i;
const GEAR_SELLERS = new Set(["all", "smith", "arcanist", "gunsmith", "weaponsDealer", "monsterHunter", "blackMarket", "chultTrader"]);
/** Qué parte del equipo de aventura vende cada especialidad. */
function sellsGear(sp, g) {
  if (!GEAR_SELLERS.has(sp)) return false;
  const powder = POWDER_GEAR.test(`${g.id} ${g.en}`) || ["lockedLoaded", "gunpowderCodex", "fazBindlestick"].includes(g.book);
  if (sp === "gunsmith") return powder;
  if (sp === "chultTrader") return !powder;
  if (sp === "arcanist") return rarityIdx(g.rarity) > 0 || g.book === "fimr";
  if (sp === "smith") return g.kind === "tool" || /blade|spike|plate|whetstone|repair|wire|rope/i.test(g.id);
  if (sp === "weaponsDealer") return !powder && /bandolier|quiver|sheath|scabbard|blade|strap|belt/i.test(g.id);
  return true;
}

const DEFAULT_IMG = {
  weapons: "icons/weapons/swords/sword-guard-steel.webp",
  armor: "icons/equipment/chest/breastplate-collared-steel.webp",
  oils: "icons/consumables/potions/bottle-round-corked-green.webp",
  bombs: "icons/weapons/thrown/bomb-spiked-purple.webp",
  potions: "icons/consumables/potions/bottle-round-corked-green.webp",
  ammo: "icons/weapons/ammunition/arrow-broadhead.webp",
  materials: "icons/commodities/metal/ingot-stamped-steel.webp",
  herbs: "icons/svg/oak.svg",
  wondrous: "icons/equipment/neck/pendant-gem-white.webp",
  gear: "icons/containers/bags/pack-leather-brown.webp"
};

/** Lo que hay en la Tienda Patentada de Volo: lo que firma él, lo que tiene de otros y lo que traen Heridas Graves y Expedición. */
function voloShopItems(merchant, category) {
  const byId = new Map(GEAR.map(g => [g.id, g]));
  const own = [...VOLO_GOODS.map(g => [g, "curios"]), ...VOLO_SHELF.map(id => [byId.get(id), "wondrous"])].filter(([g]) => g)
    .map(([g, cat]) => ({ id: g.id, source: "gear", cat, en: englishName(g.en), es: g.es, img: ITEM_ICONS[g.id] ?? DEFAULT_IMG.wondrous, rarity: g.rarity || "common", cost: merchantPrice(entryCostGp(g.cost), merchant), entry: g }));
  const guests = voloWares().map(e => ({ id: e.id, source: "volo", cat: e.cat, en: e.en, es: e.es, img: e.img || DEFAULT_IMG.gear, rarity: e.rarity || "common", cost: merchantPrice(e.cost, merchant), entry: e }));
  return [...own, ...guests].filter(x => category === "all" || x.cat === category);
}
/** La tienda de expedición: provisiones, equipo, platos, remedios y pociones de Expedición por Chult, y lo que pone este módulo. */
function outfitItems(merchant, category) {
  const max = rarityIdx(tierOf(merchant).maxRarity), byId = new Map(GEAR.map(g => [g.id, g]));
  const own = Object.entries(OUTFIT_SHELF).map(([id, cat]) => [byId.get(id), cat]).filter(([g]) => g)
    .map(([g, cat]) => ({ id: g.id, source: "gear", cat, en: englishName(g.en), es: g.es, img: ITEM_ICONS[g.id] ?? DEFAULT_IMG.gear, rarity: g.rarity || "common", cost: merchantPrice(entryCostGp(g.cost), merchant), entry: g }));
  const theirs = journeyWares().map(e => ({ id: e.id, source: "chult", cat: outfitCat(e), en: e.en, es: e.es, img: e.img || DEFAULT_IMG.gear, rarity: e.rarity || "common", cost: merchantPrice(e.cost, merchant, e), entry: e }));
  return [...theirs, ...own].filter(x => rarityIdx(x.rarity) <= max && (category === "all" || x.cat === category));
}
const byName = (items) => {
  const isEs = (game.i18n?.lang ?? "es").startsWith("es");
  return items.sort((a, b) => (isEs ? a.es : a.en).localeCompare(isEs ? b.es : b.en, isEs ? "es" : "en"));
};

export function merchantShopItems(merchant, category = "all") {
  if (!merchant) return [];
  if (merchant.specialty === "volo") return byName(voloShopItems(merchant, category));
  if (merchant.specialty === "expedition") return byName(outfitItems(merchant, category));
  const tier = tierOf(merchant);
  const maxR = rarityIdx(tier.maxRarity);
  const items = [];
  const imgOf = (id, cat, baseId = null) => ITEM_ICONS[id] ?? (baseId && ITEM_ICONS[baseId]) ?? DEFAULT_IMG[cat];
  const sp = merchant.specialty;
  const isFirearmWeapon = (c) => isFirearm(c) || c.book === "lockedLoaded" || c.book === "gunpowderCodex" || c.book === "fazBindlestick" || c.book === "arcaneArtillery" || c.props?.has?.("aaLLReload") || c.props?.has?.("aaBlackpowder") || c.props?.has?.("aaMisfire") || c.group === "firearm";
  if ((category === "all" || category === "weapons") && ["all", "smith", "arcanist", "gunsmith", "monsterHunter", "blackMarket", "weaponsDealer", "chultTrader"].includes(sp)) {
    for (const c of CATALOG) {
      if (c.kind !== "weapon") continue;
      if (sp === "arcanist" && !c.rarity && !c.props?.has?.("mgc")) continue;
      if (sp === "gunsmith" && !isFirearmWeapon(c)) continue;
      if ((sp === "weaponsDealer" || sp === "chultTrader") && isFirearmWeapon(c)) continue;
      if (sp === "blackMarket" && !(c.props?.has?.("lgt") || c.props?.has?.("fin") || c.props?.has?.("aaConcealable") || c.book === "nybor" || c.book === "exotic" || c.book === "lockedLoaded" || c.book === "gunpowderCodex" || c.book === "fazBindlestick")) continue;
      if (rarityIdx(c.rarity) > maxR) continue;
      const r = applyTacticalRebalance(c);
      const gp = entryCostGp(r.cost);
      if (gp <= 0) continue;
      items.push({ id: r.id, source: "catalog", cat: "weapons", en: r.en, es: r.es, img: imgOf(r.id, "weapons"), rarity: r.rarity || "common", cost: merchantPrice(gp, merchant), entry: r });
    }
  }
  if ((category === "all" || category === "armor") && ["all", "smith", "arcanist", "monsterHunter", "blackMarket", "chultTrader"].includes(sp)) {
    for (const c of CATALOG) {
      if (c.kind !== "armor" && c.kind !== "shield") continue;
      if (sp === "arcanist" && !c.rarity && !c.props?.has?.("mgc")) continue;
      if ((sp === "blackMarket" || sp === "chultTrader") && c.category === "heavy") continue;
      if (rarityIdx(c.rarity) > maxR) continue;
      const r = applyTacticalRebalance(c);
      const gp = entryCostGp(r.cost);
      if (gp <= 0) continue;
      items.push({ id: r.id, source: "catalog", cat: "armor", en: r.en, es: r.es, img: imgOf(r.id, "armor"), rarity: r.rarity || "common", cost: merchantPrice(gp, merchant), entry: r });
    }
  }
  if ((category === "all" || category === "oils") && !["smith", "jeweler", "tavern", "weaponsDealer"].includes(sp)) {
    for (const g of GEAR) {
      const isOil = g.book === "monsterHunterOils" || g.folder === "weaponOils";
      if (!isOil) continue;
      if (sp === "gunsmith" && g.folder !== "weaponOils") continue;
      if (sp === "herbalist" && g.folder !== "weaponOils" && g.book !== "monsterHunterOils") continue;
      if (rarityIdx(g.rarity) > maxR) continue;
      items.push({ id: g.id, source: "gear", cat: "oils", en: g.en, es: g.es, img: imgOf(g.id, "oils"), rarity: g.rarity || "common", cost: merchantPrice(g.cost, merchant), entry: g });
    }
  }
  if ((category === "all" || category === "bombs") && !["arcanist", "jeweler", "tavern", "weaponsDealer", "herbalist", "chultTrader"].includes(sp)) {
    for (const g of GEAR) {
      const isTrap = g.folder === "traps" && ["all", "smith", "monsterHunter", "blackMarket"].includes(sp);
      if (g.folder !== "bombs" && !isTrap) continue;
      if (rarityIdx(g.rarity) > maxR) continue;
      items.push({ id: g.id, source: "gear", cat: "bombs", en: g.en, es: g.es, img: imgOf(g.id, "bombs"), rarity: g.rarity || "common", cost: merchantPrice(g.cost, merchant), entry: g });
    }
  }
  if ((category === "all" || category === "potions") && !["smith", "jeweler", "gunsmith", "weaponsDealer"].includes(sp)) {
    for (const g of GEAR) {
      const isMotrAlchGear = g.book === "materialsRealms" && g.kind === "consumable" && g.folder === "gear";
      if (g.folder !== "potions" && g.folder !== "poisons" && !isMotrAlchGear) continue;
      if (sp === "tavern" && (g.book !== "alcoholDrugs" || g.addiction)) continue;
      if (sp === "monsterHunter" && g.book === "alcoholDrugs") continue;
      if (sp === "blackMarket" && g.folder !== "poisons" && g.book !== "alcoholDrugs") continue;
      if (rarityIdx(g.rarity) > maxR) continue;
      items.push({ id: g.id, source: "gear", cat: "potions", en: g.en, es: g.es, img: imgOf(g.id, "potions"), rarity: g.rarity || "common", cost: merchantPrice(g.cost, merchant), entry: g });
    }
    for (const c of chultCatalog()) {
      if (c.cat !== "potions") continue;
      if (sp === "tavern" && c.chultKind !== "expPotion" && c.chultKind !== "remedy") continue;
      if (sp === "blackMarket" && c.chultKind !== "mpPotion" && c.chultKind !== "herbalMed") continue;
      if (rarityIdx(c.rarity) > maxR) continue;
      items.push({ id: c.id, source: "chult", cat: "potions", en: c.en, es: c.es, img: c.img || DEFAULT_IMG.potions, rarity: c.rarity || "common", cost: merchantPrice(c.cost, merchant, c), entry: c });
    }
  }
  if ((category === "all" || category === "herbs") && ["all", "herbalist", "alchemist", "chultTrader", "monsterHunter", "blackMarket"].includes(sp)) {
    for (const c of chultCatalog()) {
      if (c.cat !== "herbs") continue;
      if (rarityIdx(c.rarity) > maxR) continue;
      items.push({ id: c.id, source: "chult", cat: "herbs", en: c.en, es: c.es, img: c.img || DEFAULT_IMG.herbs, rarity: c.rarity || "common", cost: merchantPrice(c.cost, merchant, c), entry: c });
    }
  }
  if ((category === "all" || category === "ammo") && !["alchemist", "jeweler", "tavern", "herbalist"].includes(sp)) {
    for (const c of CATALOG) {
      if (c.kind !== "ammo") continue;
      if (sp === "smith" && c.book === "enchantedAmmo") continue;
      if (sp === "arcanist" && c.book !== "enchantedAmmo") continue;
      if (sp === "gunsmith" && !["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "grenadeRound", "cannonball"].includes(c.ammoType)) continue;
      if ((sp === "weaponsDealer" || sp === "chultTrader") && ["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "grenadeRound", "cannonball"].includes(c.ammoType)) continue;
      if (rarityIdx(c.rarity) > maxR) continue;
      const r = applyTacticalRebalance(c);
      const gp = entryCostGp(r.cost);
      if (gp <= 0) continue;
      items.push({ id: r.id, source: "catalog", cat: "ammo", ammoType: r.ammoType, en: r.en, es: r.es, img: imgOf(r.id, "ammo", r.baseId), rarity: r.rarity || "common", cost: merchantPrice(gp, merchant), entry: r });
    }
  }
  if ((category === "all" || category === "materials") && !["alchemist", "tavern", "weaponsDealer"].includes(sp)) {
    for (const g of GEAR) {
      if (g.folder !== "materials") continue;
      if (sp === "jeweler" && g.book !== "materialsRealms") continue;
      if (sp === "gunsmith" && g.book !== "lockedLoaded" && g.forMaterial !== "coldIron" && g.forMaterial !== "silver") continue;
      if (sp === "herbalist" && !/wood|amber|leaf|coral|chitin|livewood|herb/i.test(g.id ?? "")) continue;
      if (sp === "chultTrader" && g.book === "lockedLoaded") continue;
      if (rarityIdx(g.rarity) > maxR) continue;
      const gp = entryCostGp(g.cost);
      if (gp <= 0) continue;
      items.push({ id: g.id, source: "gear", cat: "materials", en: g.en, es: g.es, img: imgOf(g.id, "materials"), rarity: g.rarity || "common", cost: merchantPrice(gp, merchant), entry: g });
    }
  }
  if ((category === "all" || category === "wondrous") && ["all", "arcanist", "jeweler", "monsterHunter", "blackMarket", "gunsmith"].includes(sp)) {
    for (const g of GEAR) {
      if (!isWondrous(g)) continue;
      if (sp === "gunsmith" && g.book !== "lockedLoaded" && g.book !== "fazBindlestick") continue;
      if (sp === "jeweler" && (g.book === "lockedLoaded" || g.book === "fazBindlestick")) continue;
      if (rarityIdx(g.rarity) > maxR) continue;
      const gp = entryCostGp(g.cost);
      if (gp <= 0) continue;
      items.push({ id: g.id, source: "gear", cat: "wondrous", en: g.en, es: g.es, img: imgOf(g.id, "wondrous"), rarity: g.rarity || (g.book === "fazBindlestick" ? "common" : "uncommon"), cost: merchantPrice(gp, merchant), entry: g });
    }
  }
  if ((category === "all" || category === "gear") && GEAR_SELLERS.has(sp)) {
    for (const g of GEAR) {
      if (!isGearShelf(g) || !sellsGear(sp, g) || rarityIdx(g.rarity) > maxR) continue;
      const gp = entryCostGp(g.cost);
      if (gp <= 0) continue;
      items.push({ id: g.id, source: "gear", cat: "gear", en: g.en, es: g.es, img: imgOf(g.id, "gear"), rarity: g.rarity || "common", cost: merchantPrice(gp, merchant), entry: g });
    }
  }
  // De Expedición por Chult: machetes, botas y mosquiteras, en la tienda general y el mercader de Chult. Los platos de viaje,
  // también en la taberna.
  if ((category === "all" || category === "gear") && ["all", "chultTrader", "tavern"].includes(sp)) {
    for (const c of chultCatalog()) {
      if (!isTravelGear(c) || (sp === "tavern" && c.chultKind !== "meal") || rarityIdx(c.rarity) > maxR) continue;
      items.push({ id: c.id, source: "chult", cat: "gear", en: c.en, es: c.es, img: c.img || DEFAULT_IMG.gear, rarity: c.rarity || "common", cost: merchantPrice(c.cost, merchant, c), entry: c });
    }
  }
  return byName(items);
}

export function merchantDailyItems(merchant, category = "all") {
  if (!merchant) return [];
  const all = merchantShopItems(merchant, "all");
  const byId = new Map(all.map(x => [x.id, x]));
  const stockList = merchant.dailyStock?.length ? merchant.dailyStock : rollDailyStock(merchant).dailyStock;
  const out = [];
  for (const s of stockList) {
    const entry = byId.get(s.id);
    if (!entry) continue;
    if (category !== "all" && entry.cat !== category) continue;
    out.push({ ...entry, stock: s.qty });
  }
  return out;
}

function buildRawShopItem(shopEntry) {
  if (!shopEntry) return null;
  if (shopEntry.source === "volo") return buildVoloWare(shopEntry.id);
  if (shopEntry.source === "chult") return buildChultItem(shopEntry.id, 1, { meatgrinder: isMeatgrinder("merchants") });
  return shopEntry.source === "catalog" ? buildItem(shopEntry.entry) : buildGear(shopEntry.entry);
}

export function inspectShopEntry(shopEntry) {
  if (!shopEntry?.entry && !shopEntry?.built) return null;
  const built = shopEntry.built ?? buildRawShopItem(shopEntry);
  const sys = built.system ?? {};
  const stats = [];
  const baseDmg = sys.damage?.base;
  if (baseDmg?.number && baseDmg?.denomination) {
    const types = [...(baseDmg.types ?? [])].map(damageTypeLabel).join("/");
    stats.push(`${baseDmg.number}d${baseDmg.denomination}${types ? ` ${types}` : ""}`);
  }
  if (sys.magicalBonus) stats.push(`+${sys.magicalBonus}`);
  if (shopEntry.entry?.extraDamage?.formula) {
    const dt = damageTypeLabel(shopEntry.entry.extraDamage.type);
    stats.push(`+${shopEntry.entry.extraDamage.formula}${dt ? ` ${dt}` : ""}`);
  }
  if (built.type === "consumable" && sys.type?.value === "ammo" && sys.type?.subtype) {
    const sub = sys.type.subtype;
    const subLabel = CONFIG?.DND5E?.consumableTypes?.ammo?.subtypes?.[sub]?.label ?? loc(`AmmoType.${sub}`);
    if (subLabel && subLabel !== `AA.AmmoType.${sub}`) stats.push(subLabel);
  }
  if (sys.quantity > 1) stats.push(loc("Merchant.InspPackQty", { n: sys.quantity }));
  if (sys.armor?.value) {
    const dex = sys.armor.dex === 0 ? "" : (sys.armor.dex ? loc("Merchant.InspMaxDex", { n: sys.armor.dex }) : loc("Merchant.InspPlusDex"));
    const mb = sys.armor.magicalBonus ? ` (+${sys.armor.magicalBonus})` : "";
    stats.push((built.type === "equipment" && sys.type?.value === "shield" ? loc("Merchant.InspShieldAC", { ac: sys.armor.value }) : `${loc("Merchant.InspAC", { ac: sys.armor.value })}${dex}`) + mb);
  }
  if (sys.attunement === "required") stats.push(loc("Merchant.InspAttune"));
  // Lo que no se recupera son usos, no cargas al día; y lo de un solo uso no necesita decirlo.
  if (sys.uses?.max && sys.uses.recovery?.length) stats.push(loc("Merchant.InspCharges", { n: sys.uses.max }));
  else if (sys.uses?.max && String(sys.uses.max) !== "1") stats.push(loc("Merchant.InspUses", { n: sys.uses.max }));
  if (sys.range?.value) {
    const long = sys.range.long ? `/${sys.range.long}` : "";
    stats.push(`${sys.range.value}${long} ${(sys.range.units || "ft") === "ft" ? loc("Hud.UnitFt") : sys.range.units}`);
  }
  if (sys.mastery) {
    const mLabel = CONFIG?.DND5E?.weaponMasteries?.[sys.mastery]?.label ?? sys.mastery;
    stats.push(`${loc("Merchant.InspMastery")}: ${mLabel}`);
  }
  if (sys.weight?.value) stats.push(`${sys.weight.value} lb`);

  const rawProps = [...(sys.properties ?? [])];
  const vals = shopEntry.entry?.values ?? {};
  const props = rawProps.map(key => {
    const val = vals[key] !== undefined ? propValueText(key, vals[key]) : "";
    const label = val ? `${propName(key)} (${val})` : propName(key);
    const tip = propTooltip(key);
    const rule = tip && tip.includes(": ") ? tip.split(": ").slice(1).join(": ") : "";
    return { key, icon: propIcon(key), label, rule };
  });

  return {
    id: shopEntry.id,
    name: built.name,
    img: built.img,
    rarity: shopEntry.rarity || "common",
    stats,
    props,
    description: sys.description?.value || ""
  };
}

const _summaryCache = new Map();
const _builtCache = new Map();

function builtOf(shopEntry) {
  if (!shopEntry?.entry && !shopEntry?.built) return null;
  if (shopEntry.built) return shopEntry.built;
  const key = `${shopEntry.source}:${shopEntry.id}`;
  if (!_builtCache.has(key)) {
    try { _builtCache.set(key, buildRawShopItem(shopEntry)); }
    catch { _builtCache.set(key, null); }
  }
  return _builtCache.get(key);
}

/** Lo que pesa una compra, en libras: `[{ entrada, qty }]`. Un paquete pesa lo de todas sus unidades. */
export function cartLb(entries) {
  return Math.round((entries ?? []).reduce((n, c) => { const s = builtOf(c)?.system ?? {}; return n + (Number(s.weight?.value) || 0) * Math.max(1, Number(s.quantity) || 1) * (Number(c.qty) || 1); }, 0) * 10) / 10;
}
/**
 * Cómo quedaría de cargado: `{ lb, cur, max, pct, tier }`, o null si no se sabe lo que aguanta. `tier`: 1 cargado, 2 muy cargado, con la regla que
 * use la mesa (la de *Heridas Graves* si está activa; si no, la de dnd5e).
 */
export function loadAfter(actor, lb) {
  const enc = actor?.system?.attributes?.encumbrance, max = Number(enc?.max) || 0, read = (mod, key) => { try { return game.settings.get(mod, key); } catch { return undefined; } };
  if (!max || !lb) return null;
  const metric = read("dnd5e", "metricWeightUnits") === true ? 6.8 / 15 : 1, cur = Math.round(((Number(enc.value) || 0) + lb * metric) * 10) / 10, pct = cur / max;
  const hg = game.modules?.get?.("heridas-graves")?.active && read("heridas-graves", "autoEncumbrance") !== false, variant = hg ? read("heridas-graves", "encumbranceMode") === "variant5e" : read("dnd5e", "encumbrance") === "variant";
  const [a, b] = variant ? [1 / 3, 2 / 3] : hg ? [0.5, 0.75] : [1, 1.0001];
  return { lb, cur, max: Math.round(max), pct: Math.round(pct * 100), tier: pct >= b ? 2 : pct >= a ? 1 : 0 };
}

const _traitsCache = new Map();
/** Los rasgos de un arma o armadura de la tienda (se guardan: la lista se repinta con cada letra del buscador). */
export function shopTraits(shopEntry) {
  if (!shopEntry?.id) return [];
  const key = `${game.i18n?.lang ?? ""}:${shopEntry.source}:${shopEntry.id}`;
  if (!_traitsCache.has(key)) _traitsCache.set(key, itemTraits(builtOf(shopEntry)));
  return _traitsCache.get(key);
}

/** Línea corta para la fila de la tienda: «1d8 cortante · 3 lb». Vacía si no hay datos. */
export function shopSummary(shopEntry) {
  if (!shopEntry?.id) return "";
  const key = `${game.i18n?.lang ?? ""}:${shopEntry.source}:${shopEntry.id}`;
  if (!_summaryCache.has(key)) {
    let line = "";
    try { line = (inspectShopEntry(shopEntry)?.stats ?? []).join(" · "); } catch { line = ""; }
    _summaryCache.set(key, line);
  }
  return _summaryCache.get(key);
}

const BODY_ARMOR = new Set(["light", "medium", "heavy"]);
const armorKind = (it) => (it?.type === "equipment" ? it.system?.type?.value ?? "" : "");
/** CA que daría la pieza a este personaje: base + bonificador mágico + Destreza según el tope de la armadura. */
function armorAC(it, dexMod = 0) {
  const ar = it?.system?.armor ?? {};
  const base = (Number(ar.value) || 0) + (Number(ar.magicalBonus) || 0);
  const kind = armorKind(it);
  if (kind === "shield" || kind === "heavy") return base;
  const cap = ar.dex === null || ar.dex === undefined || ar.dex === "" ? Infinity : Number(ar.dex);
  return base + Math.min(dexMod, Number.isFinite(cap) ? cap : dexMod);
}
/** Propiedades que son una pega, y las que dan una cosa a cambio de otra. Las demás del módulo son ventajas. */
const TRAIT_BAD = new Set(["aaNoisy", "aaCumbersomeArmor", "aaWoodenArmor", "aaBulky", "aaCumbersome", "aaMisfire", "aaGoblinFit", "aaLongLoad", "aaStrength", "aaLLBulky", "aaKnockback"]);
const TRAIT_MIXED = new Set(["aaPlated", "aaChainLinked", "aaLeathered", "aaBolstered", "aaLightened", "aaRooted", "aaCamouflaged", "aaSpikedArmor", "aaHeavyArmorMod",
  "aaBurnished", "aaTowerShield", "aaLockable", "aaInsulated", "aaColdWeather",
  "aaUnwieldy", "aaBlackpowder", "aaCapacity", "aaReload", "aaLLReload", "aaLLReliability", "aaMagazine", "aaStrongDraw", "aaCompositeDraw", "aaAiming", "aaGripped", "aaStrengthened"]);
/** Propiedades de dnd5e que se enseñan en un arma, y cuáles son pega. El resto (Munición, Especial) ya se ve en otra parte. */
const SYS_TRAITS = { fin: "plain", lgt: "plain", ver: "plain", rch: "plain", thr: "plain", hvy: "plain", two: "plain", lod: "bad" };
/** Se enseñan sin color, pero al comparar cuentan como algo que se deja de cargar. */
const DRAWBACK = new Set(["hvy", "two"]);
/**
 * Lo que distingue a una pieza además de su CA o su daño: sus propiedades (con su regla como ayuda) y, en una armadura, la
 * desventaja en Sigilo y la Fuerza que pide. `tone`: «good», «mixed», «plain» (dnd5e) o «bad», en ese orden.
 */
export function itemTraits(it) {
  const kind = armorKind(it);
  const weapon = it?.type === "weapon";
  if (!weapon && kind !== "shield" && kind !== "clothing" && !BODY_ARMOR.has(kind)) return [];
  const sys = it.system ?? {}, props = [...(sys.properties ?? [])];
  const vals = it.flags?.[MODULE_ID]?.props ?? {};
  const out = props.filter(k => PROP[k] || (weapon && SYS_TRAITS[k])).map(key => {
    const die = weapon && key === "ver" && sys.damage?.versatile?.denomination ? `${sys.damage.versatile.number}d${sys.damage.versatile.denomination}` : "";
    const val = die || (vals[key] !== undefined ? propValueText(key, vals[key]) : "");
    return { key, label: val ? `${propName(key)} (${val})` : propName(key), tip: propTooltip(key), icon: propIcon(key), tone: SYS_TRAITS[key] ?? (TRAIT_BAD.has(key) ? "bad" : TRAIT_MIXED.has(key) ? "mixed" : "good") };
  });
  const flaw = (key, label, icon) => out.push({ key, label, without: loc(`Merchant.Without.${key}`), tip: "", icon: `<i class="fa-solid ${icon}" inert></i>`, tone: "bad" });
  if (props.includes("stealthDisadvantage") && !props.includes("aaMuffled")) flaw("stealth", loc("Merchant.TraitStealth"), "fa-shoe-prints");
  if (Number(sys.strength) > 0) flaw("strength", loc("Merchant.TraitStr", { n: sys.strength }), "fa-dumbbell");
  const order = { good: 0, mixed: 1, plain: 2, bad: 3 };
  return out.sort((a, b) => order[a.tone] - order[b.tone]);
}

/**
 * Qué gana y qué pierde el personaje al cambiar lo que lleva por lo de la tienda, sin contar la CA ni el daño: armadura por
 * armadura, escudo por escudo y arma por la mejor equipada del mismo alcance.
 * @returns {{name: string, gain: string[], lose: string[]}|null}
 */
export function compareTraits(actor, shopEntry) {
  const built = builtOf(shopEntry), kind = armorKind(built);
  const reach = weaponReach(built);
  if (!actor || (!reach && kind !== "shield" && !BODY_ARMOR.has(kind))) return null;
  const worn = [...(actor.items ?? [])].filter(it => it?.system?.equipped);
  const mine = reach ? worn.filter(it => weaponReach(it) === reach).sort((x, y) => avgDamage(y) - avgDamage(x))[0]
    : worn.find(it => (kind === "shield" ? armorKind(it) === "shield" : BODY_ARMOR.has(armorKind(it))));
  if (!mine) return null;
  const a = itemTraits(mine), b = itemTraits(built);
  const burden = (t) => t.tone === "bad" || DRAWBACK.has(t.key);
  const only = (x, y, bad) => x.filter(t => burden(t) === bad && !y.some(o => o.key === t.key));
  // Quitarse una pega es ganar, y cargar con una nueva es perder.
  const gain = [...only(b, a, false).map(t => t.label), ...only(a, b, true).map(t => t.without ?? loc("Merchant.Without.trait", { trait: t.label }))];
  const lose = [...only(a, b, false), ...only(b, a, true)].map(t => t.label);
  return gain.length || lose.length ? { name: mine.name, gain, lose } : null;
}

const weaponReach = (it) => (it?.type === "weapon" ? String(it.system?.type?.value ?? "").slice(-1) : "");
function avgDamage(it) {
  const b = it?.system?.damage?.base;
  const n = Number(b?.number) || 0, d = Number(b?.denomination) || 0;
  return n && d ? n * (d + 1) / 2 : 0;
}
const signed = (n) => ({ sign: n > 0 ? "+" : "\u2212", n: Math.abs(n).toLocaleString(game.i18n?.lang ?? "es", { maximumFractionDigits: 1 }) });

/**
 * Compara un objeto de la tienda con lo que el personaje lleva equipado.
 * Armadura ↔ armadura del cuerpo, escudo ↔ escudo (CA); arma ↔ la mejor equipada del mismo alcance (daño medio del dado).
 * @returns {{label: string, better: boolean}|null} null si es igual o no hay con qué comparar
 */
export function compareWithEquipped(actor, shopEntry) {
  const built = builtOf(shopEntry);
  if (!actor || !built) return null;
  const items = [...(actor.items ?? [])].filter(it => it?.system?.equipped);
  const kind = armorKind(built);
  if (kind === "shield" || BODY_ARMOR.has(kind)) {
    const same = kind === "shield" ? (k) => k === "shield" : (k) => BODY_ARMOR.has(k);
    const refs = items.filter(it => same(armorKind(it)));
    if (!refs.length || !Number(built.system?.armor?.value)) return null;
    const dex = Number(actor.system?.abilities?.dex?.mod) || 0;
    const diff = armorAC(built, dex) - Math.max(...refs.map(it => armorAC(it, dex)));
    return diff ? { label: loc("Merchant.CmpAC", signed(diff)), better: diff > 0 } : null;
  }
  const reach = weaponReach(built);
  if (!reach) return null;
  const refs = items.filter(it => weaponReach(it) === reach).map(avgDamage).filter(Boolean);
  const mine = avgDamage(built);
  if (!refs.length || !mine) return null;
  const diff = mine - Math.max(...refs);
  return diff ? { label: loc("Merchant.CmpDmg", signed(diff)), better: diff > 0 } : null;
}

export async function buyShopItem(actor, merchant, shopEntry, qty = 1, pay = true, useStock = true) {
  if (!actor) throw new Error(loc("Forge.NoActor"));
  if (!shopEntry?.entry) throw new Error(loc("Merchant.ItemNotFound"));
  const built = buildRawShopItem(shopEntry);
  if (!built) throw new Error(loc("Merchant.ItemNotFound"));
  const amount = Math.max(1, Math.floor(Number(qty) || 1));
  const totalCost = cents(shopEntry.cost * amount);
  const trackStock = Boolean(useStock && merchant?.id && merchant?.dailyStock?.length && shopEntry.stock !== undefined);
  if (trackStock && amount > shopEntry.stock) {
    throw new Error(loc("Merchant.OutOfStock", { stock: shopEntry.stock }));
  }
  if (pay && purseCp(actor) < Math.round(totalCost * 100)) {
    throw new Error(loc("Enchant.Err.gold", { cost: totalCost }));
  }
  const paid = Boolean(pay && totalCost > 0);
  if (paid && !(await payGold(actor, totalCost))) {
    throw new Error(loc("Enchant.Err.gold", { cost: totalCost }));
  }
  if (trackStock) {
    try {
      await asGM("consumeMerchantStock", { merchantId: merchant.id, items: [{ id: shopEntry.id, qty: amount }] });
    } catch (err) {
      if (paid) await addGold(actor, totalCost);
      throw err;
    }
  }
  delete built._id;
  built.system ??= {};
  built.system.quantity = Math.max(1, Number(built.system.quantity) || 1) * amount;
  const [created] = await actor.createEmbeddedDocuments("Item", [built]);
  return created;
}

export async function buyCartItems(actor, merchant, cartEntries, pay = true, useStock = true) {
  if (!actor) throw new Error(loc("Forge.NoActor"));
  const valid = (cartEntries || []).filter(c => c?.entry && c.qty > 0);
  if (!valid.length) throw new Error(loc("Merchant.CartEmpty"));
  const totalCost = cents(valid.reduce((s, c) => s + c.cost * c.qty, 0));
  const tracked = (useStock && merchant?.id && merchant?.dailyStock?.length)
    ? valid.filter(c => c.stock !== undefined)
    : [];
  for (const c of tracked) {
    if (c.qty > c.stock) throw new Error(loc("Merchant.OutOfStock", { stock: c.stock }));
  }
  if (pay && purseCp(actor) < Math.round(totalCost * 100)) {
    throw new Error(loc("Enchant.Err.gold", { cost: totalCost }));
  }
  const paid = Boolean(pay && totalCost > 0);
  if (paid && !(await payGold(actor, totalCost))) {
    throw new Error(loc("Enchant.Err.gold", { cost: totalCost }));
  }
  if (tracked.length) {
    try {
      await asGM("consumeMerchantStock", { merchantId: merchant.id, items: tracked.map(c => ({ id: c.id, qty: c.qty })) });
    } catch (err) {
      if (paid) await addGold(actor, totalCost);
      throw err;
    }
  }
  const docs = valid.map(c => {
    const built = buildRawShopItem(c);
    if (!built) return null;
    delete built._id;
    built.system ??= {};
    built.system.quantity = Math.max(1, Number(built.system.quantity) || 1) * c.qty;
    return built;
  }).filter(Boolean);
  return actor.createEmbeddedDocuments("Item", docs);
}

/** Lo que paga por cada moneda de valor. Nunca más de lo que él cobra, o comprar y revender daría dinero. */
export const sellRate = (merchant) => Math.min(merchant?.sellMult ?? 0.5, merchant ? priceFactor(merchant) : 1);

/** Lo que vale una unidad. Con diezmilésimas: una bala de honda suelta no llega a un cobre, y redondearla daría dinero. */
const unitSale = (baseGp, mult) => (mult <= 0 ? 0 : Math.floor(baseGp * mult * 10000 + 1e-6) / 10000);

const SELLABLE_TYPES = new Set(["weapon", "equipment", "consumable", "tool", "loot"]);

export function sellableItems(actor, merchant = null) {
  if (!actor?.items) return [];
  const mult = sellRate(merchant);
  const out = [];
  for (const item of actor.items) {
    if (!SELLABLE_TYPES.has(item.type)) continue;
    const price = item.system?.price;
    const baseGp = (Number(price?.value) || 0) * (DENOM_GP[price?.denomination] ?? 1);
    if (baseGp <= 0) continue;
    const qty = Math.max(1, Math.floor(Number(item.system?.quantity) || 1));
    const unitGp = unitSale(baseGp, mult);
    out.push({
      id: item.id,
      name: item.name,
      img: item.img || "icons/containers/bags/coinpouch-simple-leather-brown.webp",
      qty,
      equipped: !!item.system?.equipped,
      attuned: !!item.system?.attuned,
      baseGp: Math.round(baseGp * 100) / 100,
      unitGp,
      item
    });
  }
  const isEs = (game.i18n?.lang ?? "es").startsWith("es");
  return out.sort((a, b) => a.name.localeCompare(b.name, isEs ? "es" : "en"));
}

export async function sellActorItem(actor, item, qty = 1, merchant = null) {
  if (!actor) throw new Error(loc("Forge.NoActor"));
  if (!item) throw new Error(loc("Merchant.ItemNotFound"));
  const curQty = Math.max(1, Math.floor(Number(item.system?.quantity) || 1));
  const amount = Math.max(1, Math.min(curQty, Math.floor(Number(qty) || 1)));
  const price = item.system?.price;
  const baseGp = (Number(price?.value) || 0) * (DENOM_GP[price?.denomination] ?? 1);
  if (baseGp <= 0) throw new Error(loc("Merchant.NoSellValue"));
  const mult = sellRate(merchant);
  const unitGp = unitSale(baseGp, mult);
  const totalGp = Math.round(unitGp * amount * 100) / 100;
  if (amount >= curQty) await item.delete();
  else await item.update({ "system.quantity": curQty - amount });
  await addGold(actor, totalGp);
  return { name: item.name, qty: amount, gp: totalGp };
}

export async function sellAllLootItems(actor, merchant = null) {
  if (!actor) throw new Error(loc("Forge.NoActor"));
  const candidates = sellableItems(actor, merchant).filter(x => x.item.type === "loot" && !x.equipped);
  if (!candidates.length) return { count: 0, gp: 0 };
  const totalGp = Math.round(candidates.reduce((s, x) => s + x.unitGp * x.qty, 0) * 100) / 100;
  await actor.deleteEmbeddedDocuments("Item", candidates.map(x => x.id));
  await addGold(actor, totalGp);
  return { count: candidates.length, gp: totalGp };
}

export async function logShopTransaction(text) {
  if (!text || !globalThis.ChatMessage?.create) return null;
  const gms = (game.users?.contents ?? [...(game.users ?? [])]).filter(u => u.isGM).map(u => u.id);
  const whisper = [...new Set([...gms, game.user?.id].filter(Boolean))];
  return ChatMessage.create({
    content: `<p class="aa-shop-chat-log"><i class="fa-solid fa-coins" inert></i> ${esc(text)}</p>`,
    whisper
  });
}

export async function openMerchantForAll(merchantOrId) {
  const m = typeof merchantOrId === "string" ? getMerchantById(merchantOrId) : await upsertMerchant(merchantOrId);
  if (!m) return null;
  emit("openMerchantWindow", { merchantId: m.id }, "all");
  return m;
}

/* Para otros módulos (Expedición por Chult los pone en la tarjeta de la ciudad). Abrir la ventana es cosa de `main.mjs`. */
/** Los mercaderes guardados, sin su género: `[{ id, name, specialty, label }]`. */
export const merchantList = () => getMerchants().map(m => ({ id: m.id, name: m.name, specialty: m.specialty, label: loc(`Merchant.Specialty.${m.specialty}`) }));
/** Las plantillas con las que se puede crear uno: `[{ key, name, specialty }]`. */
export const merchantPresets = () => Object.entries(MERCHANT_PRESETS).map(([key, p]) => ({ key, name: loc(`Merchant.PresetName.${key}`), specialty: p.specialty }));
/** El DJ: guarda uno nuevo a partir de una plantilla, con su género de hoy, y devuelve su id. */
export async function addMerchant(key) {
  const p = MERCHANT_PRESETS[key];
  if (!p || !game.user?.isGM) return null;
  return (await upsertMerchant({ workMode: "timed", ...p, ...presetText(key) })).id;
}

export function registerMerchantSockets(onOpenWindow, onMerchantUpdated) {
  register("consumeMerchantStock", ({ merchantId, items }) => inLine(async () => {
    const list = [...getMerchants()];
    const idx = list.findIndex(m => m.id === merchantId);
    if (idx < 0) return { ok: true };
    const m = normalizeMerchant(list[idx]);
    if (!m.dailyStock?.length) return { ok: true };
    for (const req of items || []) {
      const row = m.dailyStock.find(x => x.id === req.id);
      if (!row) continue;
      if (row.qty < req.qty) throw new Error(loc("Merchant.OutOfStock", { stock: row.qty }));
    }
    for (const req of items || []) {
      const row = m.dailyStock.find(x => x.id === req.id);
      if (row) row.qty -= req.qty;
    }
    list[idx] = m;
    await saveMerchants(list);
    emit("merchantUpdated", { merchantId: m.id }, "all");
    return { ok: true };
  }));
  register("openMerchantWindow", async ({ merchantId }) => {
    const m = getMerchantById(merchantId);
    if (m && onOpenWindow) onOpenWindow(m);
  });
  register("merchantUpdated", async ({ merchantId }) => {
    if (onMerchantUpdated) onMerchantUpdated(merchantId);
  });
}

export async function sendMerchantToChat(merchant) {
  const m = await upsertMerchant(merchant);
  const sub = `${loc(`Merchant.Settlement.${m.settlement}`)} · ${loc(`Merchant.Specialty.${m.specialty}`)}`;
  const multNote = m.priceMult !== 1 ? `<p class="aa-muted">${esc(loc("Merchant.PriceMultInfo", { mult: m.priceMult }))}</p>` : "";
  const notesHtml = m.notes ? `<p>${esc(m.notes)}</p>` : "";
  return ChatMessage.create({
    content: chatCard({
      icon: "fa-solid fa-store",
      title: m.name,
      subtitle: sub,
      body: `${notesHtml}${multNote}<p class="aa-muted">${esc(loc("Merchant.ChatHint"))}</p>`,
      buttons: [{ action: "aa-open-merchant", icon: "fa-solid fa-store", label: loc("Merchant.OpenBtn"), data: { merchantId: m.id } }]
    }),
    flags: { [MODULE_ID]: { kind: "merchant", merchantId: m.id } }
  });
}

export async function linkMerchantToActor(merchant, actor) {
  if (!actor) throw new Error(loc("Merchant.SelectNpc"));
  const m = normalizeMerchant(merchant);
  await actor.setFlag(MODULE_ID, "merchant", m);
  await upsertMerchant({ ...m, actorUuid: actor.uuid });
  return m;
}

export async function unlinkMerchantFromActor(actor) {
  if (!actor) return;
  await actor.unsetFlag(MODULE_ID, "merchant");
}
