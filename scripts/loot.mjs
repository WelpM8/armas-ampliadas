/**
 * Generador de Botín (*Creador de Loot*):
 * Genera tesoros para encuentros y enemigos derrotados usando los compendios de Armas Ampliadas,
 * materiales/lingotes/runas, consumibles (aceites, bombas, munición), monedas y Marcas de Arma + Lore.
 */
import { chatCard, closeCard } from "./chat-card.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { buildGear, buildItem } from "./build.mjs";
import { BRAND_BY_KEY, BRAND_ELEMENTS, BRAND_MILESTONES } from "./data/brands.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { generateWeaponLore } from "./data/fr-lore.mjs";
import { GEAR } from "./data/gear.mjs";
import { brandEligible, buildBrandPartsPatch, buildDescriptionWithBrandsAndLore, rollBrandForMilestone } from "./brands.mjs";
import { RARITY_ORDER, inspectShopEntry } from "./merchants.mjs";
import { addGold } from "./money.mjs";
import { asGM } from "./socket.mjs";
import { actorFromUuid } from "./engine/onhit.mjs";
import { materialOptions } from "./materials.mjs";
import { FB_BODY_MATERIALS } from "./data/faz-bindlestick.mjs";
import { aeChange } from "./engine/util.mjs";
import { buildChultItem, chultCatalog } from "./chult-bridge.mjs";
import { getSetting, isMeatgrinder } from "./settings.mjs";

export const LOOT_THEMES = Object.freeze(["any", "gunpowder", "arcanis", "underdark", "undead", "monsterHunter", "tavern", "alchemist", "herbalist", "healing", "blacksmith", "barovia", "realms", "chult"]);

export const LOOT_TIERS = Object.freeze({
  t1: { key: "t1", maxRarity: "uncommon", brandMilestone: 1, brandChance: 0.2, pp: [0, 0], gp: [2, 6, 5], sp: [3, 6, 10] },
  t2: { key: "t2", maxRarity: "rare", brandMilestone: 5, brandChance: 0.4, pp: [1, 4, 5], gp: [4, 6, 25], sp: [0, 0] },
  t3: { key: "t3", maxRarity: "veryRare", brandMilestone: 11, brandChance: 0.6, pp: [2, 6, 20], gp: [4, 6, 100], sp: [0, 0] },
  t4: { key: "t4", maxRarity: "legendary", brandMilestone: 17, brandChance: 0.8, pp: [3, 6, 50], gp: [4, 6, 500], sp: [0, 0] }
});

const DENOM_GP = { pp: 10, gp: 1, ep: 0.5, sp: 0.1, cp: 0.01 };
const rarityIdx = (r) => {
  if (r === "artifact") return RARITY_ORDER.length;
  const i = RARITY_ORDER.indexOf(r || "common");
  return i >= 0 ? i : 0;
};

const pick = (arr) => arr?.length ? arr[Math.floor(Math.random() * arr.length)] : null;
/** Pólvora: armas de fuego, su munición y las bombas (en Chult no se encuentran). */
const FIREARM_AMMO = ["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "cannonball", "grenadeRound", "bellowsCanister"];
const allowChultFirearms = () => { try { return getSetting("chultFirearms") === true; } catch { return false; } };
const isGunpowder = (e) => e.group === "firearm" || e.book === "lockedLoaded" || e.book === "gunpowderCodex" || e.book === "fazBindlestick" || e.book === "arcaneArtillery" || e.folder === "bombs"
  || ["aaLLReload", "aaBlackpowder", "aaMisfire"].some(p => e.props?.has?.(p) || (Array.isArray(e.props) && e.props.includes(p)))
  || FIREARM_AMMO.includes(e.ammoType) || FIREARM_AMMO.includes(e.ammo);
/** Materiales que se encuentran en la selva: maderas, escamas de dinosaurio, ámbar, obsidiana y el agua de río encantada. */
const CHULT_MATERIAL = /wood|timber|lumber|dragonhide|amber|obsidian|riverine/i;

/** ¿Encaja esta entrada del catálogo con la temática del botín? */
export function lootThemeMatches(entry, theme) {
  if (!theme || theme === "any" || !entry) return true;
  if (entry.source === "chult" || entry.source === "herbolario") {
    if (theme === "barovia") return Array.isArray(entry.tags) && entry.tags.includes("barovia");
    if (theme === "chult") return true;
    // El equipo de expedición (machetes, botas, mosquiteros…) no es cosa de herbolario.
    if (theme === "herbalist") return entry.chultKind !== "shelterGear";
    if (theme === "alchemist") return ["mpPotion", "herbalMed", "mpIngredient", "expPotion", "remedy"].includes(entry.chultKind);
    if (theme === "monsterHunter") return ["herbalMed", "remedy", "mpPotion", "herb"].includes(entry.chultKind);
    if (theme === "underdark") return entry.env === "cave" || (entry.biomes ?? []).includes("caverns");
    if (theme === "tavern") return entry.chultKind === "herb" || entry.chultKind === "expPotion";
    if (theme === "healing") return ["herbalMed", "remedy", "mpPotion", "expPotion"].includes(entry.chultKind) || /heal|curac|cure|remed|antidot|ant[ií]dot|balm|b[aá]lsamo|salve|ung[uü]ento|elixir|tonic|t[oó]nico|poultice|cataplasma/i.test(`${entry.en ?? ""} ${entry.es ?? ""} ${entry.id ?? ""}`);
    if (theme === "blacksmith") return false;
    return false;
  }
  if (theme === "herbalist") {
    return entry.folder === "potions" || entry.folder === "poisons" || entry.book === "monsterHunterOils" || entry.folder === "weaponOils"
      || (entry.folder === "materials" && /wood|timber|amber|leaf|coral|chitin|livewood/i.test(entry.id ?? ""));
  }
  if (theme === "chult") {
    if (isGunpowder(entry) && allowChultFirearms() !== true) return false;
    if (entry.kind === "armor") return entry.category === "light";
    if (["weapon", "shield", "ammo"].includes(entry.kind)) return true;
    if (entry.folder === "materials") return CHULT_MATERIAL.test(entry.id ?? "");
    if (entry.kind === "equipment" && entry.rarity && (entry.book === "nybor" || entry.book === "fimr")) return true;
    return ["poisons", "weaponOils", "potions"].includes(entry.folder) || entry.book === "monsterHunterOils";
  }
  const txt = `${entry.en ?? ""} ${entry.es ?? ""} ${entry.id ?? ""}`;
  if (theme === "gunpowder") return entry.book === "lockedLoaded" || entry.book === "gunpowderCodex" || entry.book === "fazBindlestick" || entry.book === "arcaneArtillery" || entry.folder === "bombs" || entry.folder === "weaponOils" || entry.group === "firearm" || entry.props?.has?.("aaBlackpowder") || ["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "cannonball"].includes(entry.ammoType);
  if (theme === "arcanis") return entry.book === "nybor" || entry.book === "fimr" || entry.folder === "runestones" || entry.book === "enchantedAmmo" || (entry.book === "materialsRealms" && entry.folder === "materials") || ["chardalyn", "jargoon", "jasmal", "malacon", "rogue-stone", "amaratha", "euclase", "astral-driftmetal-ingot", "byeshk-ingot", "hizagkuur-ingot", "aurorum-ingot"].includes(entry.id) || ["rare", "veryRare", "legendary"].includes(entry.rarity);
  if (theme === "underdark") return ["aaShadowsilk", "aaDarksteel", "aaDeepCrystal", "aaDarkwood", "aaUrdukar", "aaShadowstuff", "aaDuskwood"].includes(entry.material) || entry.folder === "poisons" || (entry.book === "alcoholDrugs" && entry.addiction) || ["byeshk-ingot", "arandur-ingot", "hizagkuur-ingot", "rogue-stone", "rainbow-obsidian", "shadowlight-oil"].includes(entry.id) || /drow|shadow|sombra|veneno|poison|oscuro|dark|underdark/i.test(txt);
  if (theme === "undead") return entry.book === "monsterHunterOils" || ["boneshard-paste", "celestial-essence", "gravedust", "hsskala", "lichbane", "liquid-mortality", "sunlight-oil", "embalming-fire", "ghostwall-shellac", "epidote", "samarskite", "purple-mournlode-ingot", "thinaun-ingot"].includes(entry.id) || /silver|plata|sun|sol|radiant|radiante|holy|sagrado|undead|muerto|blood|sangre|necro/i.test(txt);
  if (theme === "monsterHunter") return entry.book === "monsterHunterOils" || entry.book === "monsterHunter" || entry.folder === "traps" || entry.folder === "bombs" || (entry.book === "materialsRealms" && (entry.folder === "poisons" || entry.folder === "gear")) || ["silver-stake-gas-bombs", "dragonsbane-amber", "variscite", "stone-salve", "scentbreaker", "dwarfbane", "belladonna"].includes(entry.id) || /silver|plata|coldIron|hierro fr[ií]o|hunter|cazador|slay|matar/i.test(txt);
  if (theme === "tavern") return entry.book === "alcoholDrugs" || entry.folder === "potions" || (entry.kind === "weapon" && (entry.props?.has?.("lgt") || entry.props?.has?.("fin") || entry.props?.has?.("thr") || entry.category === "simpleM"));
  if (theme === "alchemist") return entry.folder === "potions" || entry.folder === "poisons" || entry.folder === "bombs" || entry.folder === "weaponOils" || entry.book === "monsterHunterOils" || (entry.book === "materialsRealms" && (entry.folder === "materials" || entry.folder === "gear")) || entry.book === "alcoholDrugs";
  if (theme === "healing") return entry.folder === "potions" || /heal|curac|curar|cure|remed|antidot|ant[ií]dot|balm|b[aá]lsamo|salve|ung[uü]ento|elixir|tonic|t[oó]nico|poultice|cataplasma|restor|vital/i.test(txt);
  if (theme === "blacksmith") return entry.kind === "weapon" || entry.kind === "armor" || entry.kind === "shield" || entry.folder === "materials" || entry.folder === "runestones" || entry.folder === "weaponOils" || /ingot|lingote|ore|mineral|steel|acero|iron|hierro|mithral|adamant|forge|forja|anvil|yunque|hammer|martillo|whetstone|afilar/i.test(txt);
  if (theme === "realms") return entry.book === "materialsRealms" || entry.book === "fimr" || entry.folder === "runestones" || entry.folder === "materials";
  return true;
}
function pickThemed(arr, theme) {
  if (!arr?.length) return null;
  if (!theme || theme === "any") return pick(arr);
  const sub = arr.filter(x => lootThemeMatches(x?.entry ?? x, theme));
  return sub.length ? pick(sub) : pick(arr);
}
function entryKey(x) {
  const e = x?.entry ?? x;
  return `${x?.source ?? "gear"}:${e?.id ?? e?.es ?? e?.en ?? ""}`;
}
function pickThemedUnique(arr, theme, used = null) {
  if (!arr?.length) return null;
  if (!used) return pickThemed(arr, theme);
  const base = (!theme || theme === "any") ? arr : arr.filter(x => lootThemeMatches(x?.entry ?? x, theme));
  const pool = base.length ? base : arr;
  const fresh = pool.filter(x => !used.has(entryKey(x)));
  const chosen = pick(fresh.length ? fresh : pool);
  if (chosen) used.add(entryKey(chosen));
  return chosen;
}
const rollDice = (n, d, mult = 1) => {
  if (!n || !d) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += 1 + Math.floor(Math.random() * d);
  return Math.round(sum * mult);
};

function sanitizeItemData(raw) {
  const data = foundry?.utils?.deepClone ? foundry.utils.deepClone(raw) : JSON.parse(JSON.stringify(raw, (_k, v) => v instanceof Set ? [...v] : v));
  delete data._id;
  if (data.system?.properties instanceof Set) data.system.properties = [...data.system.properties];
  else if (Array.isArray(raw?.system?.properties)) data.system.properties = [...raw.system.properties];
  else if (raw?.system?.properties instanceof Set) data.system.properties = [...raw.system.properties];
  return data;
}

/** Aplica marcas progresivas y lore de los Reinos Olvidados a un objeto de arma recién generado. */
export function imbueWeaponWithBrands(itemData, maxMilestone = 5, { region = null } = {}) {
  const targetMilestone = BRAND_MILESTONES.includes(Number(maxMilestone)) ? Number(maxMilestone) : 5;
  const milestones = BRAND_MILESTONES.filter(m => m <= targetMilestone);
  const brands = [];
  const fakeItem = {
    name: itemData.name,
    type: itemData.type,
    system: itemData.system,
    flags: { [MODULE_ID]: { ...(itemData.flags?.[MODULE_ID] ?? {}), brands } }
  };

  for (const m of milestones) {
    fakeItem.flags[MODULE_ID].brands = brands;
    let key = m === 1 ? "magicalPlus1" : rollBrandForMilestone(fakeItem, m);
    if (!key || !brandEligible(fakeItem, key, m)) continue;
    const def = BRAND_BY_KEY[key];
    const choice = def?.choice === "element" ? pick(BRAND_ELEMENTS) : null;
    brands.push({ key, level: m, ...(choice ? { choice } : {}) });
  }

  if (!brands.length) return itemData;

  const props = new Set(itemData.system?.properties ?? []);
  props.add("mgc");
  if (brands.some(b => b.key === "thrown")) props.add("thr");
  if (brands.some(b => b.key === "returning")) props.add("ret");
  if (brands.some(b => b.key === "forceReach")) props.add("rch");

  itemData.system ??= {};
  itemData.system.properties = [...props];
  if (brands.some(b => b.key === "thrown") && !itemData.system.range?.value) {
    itemData.system.range = { ...(itemData.system.range ?? {}), value: 20, long: 30, units: "ft" };
  }
  if (brands.some(b => b.key === "forceReach")) {
    itemData.system.range = { ...(itemData.system.range ?? {}), reach: (Number(itemData.system?.range?.reach) || 5) + 5 };
  }
  const brandPatch = buildBrandPartsPatch(itemData, { system: { details: { level: 20 } } }, brands);
  for (const [pathKey, partsVal] of Object.entries(brandPatch)) {
    const m = /^system\.activities\.([^.]+)\.damage\.parts$/.exec(pathKey);
    if (m && itemData.system?.activities?.[m[1]]) {
      itemData.system.activities[m[1]].damage ??= {};
      itemData.system.activities[m[1]].damage.parts = partsVal;
    }
  }

  const lang = game?.i18n?.lang ?? "es";
  const lore = generateWeaponLore(itemData, brands, lang, Math.random, { region });
  itemData.flags ??= {};
  itemData.flags[MODULE_ID] ??= {};
  itemData.flags[MODULE_ID].brands = brands;
  itemData.flags[MODULE_ID].lore = lore;
  itemData.system.description ??= {};
  itemData.system.description.value = buildDescriptionWithBrandsAndLore(itemData.system.description.value ?? "", brands, lore);

  for (const b of brands) {
    if (b.key === "holy" || b.key === "unholy") {
      const dmgType = b.key === "holy" ? "radiant" : "necrotic";
      itemData.effects ??= [];
      itemData.effects.push({
        name: `${loc(`Brand.Name.${b.key}`)} (${loc("Brand.Milestone", { level: b.level })})`,
        img: itemData.img, transfer: true, disabled: false,
        changes: [aeChange("system.traits.dr.value", "add", dmgType)],
        flags: { [MODULE_ID]: { brandKey: b.key, brandLevel: b.level } }
      });
    }
  }

  const maxLvl = brands[brands.length - 1].level;
  const rarityByLvl = { 1: "uncommon", 5: "rare", 11: "veryRare", 17: "legendary" };
  if (rarityIdx(rarityByLvl[maxLvl]) > rarityIdx(itemData.system.rarity)) {
    itemData.system.rarity = rarityByLvl[maxLvl];
  }

  return itemData;
}

export function equipmentPool(maxRarity = "rare", scope = "all") {
  const maxR = rarityIdx(maxRarity);
  const mapGear = (g) => ({ source: "gear", entry: g });
  const mapCat = (e) => ({ source: "catalog", entry: e });
  if (scope === "wondrous") {
    return GEAR.filter(g => (g.book === "nybor" || g.book === "fimr" || g.book === "lockedLoaded") && g.kind === "equipment" && g.rarity && rarityIdx(g.rarity) <= maxR).map(mapGear);
  }
  const kinds = scope === "weapon" ? ["weapon"] : scope === "armor" ? ["armor", "shield"] : ["weapon", "armor", "shield"];
  // El arma improvisada es lo que se coge del entorno: nunca sale como botín.
  const catItems = CATALOG.filter(e => kinds.includes(e.kind) && e.id !== "improvised-weapon" && rarityIdx(e.rarity) <= maxR).map(mapCat);
  if (scope !== "all") return catItems;
  const wondrous = GEAR.filter(g => (((g.book === "nybor" || g.book === "fimr" || g.book === "lockedLoaded") && g.rarity) || g.book === "fazBindlestick") && g.kind === "equipment" && rarityIdx(g.rarity) <= maxR).map(mapGear);
  return [...catItems, ...wondrous];
}

export function materialsPool(maxRarity = "rare") {
  const maxR = rarityIdx(maxRarity);
  return GEAR.filter(g => (g.folder === "materials" || g.folder === "runestones") && rarityIdx(g.rarity) <= maxR);
}

export function ammoPool(maxRarity = "rare") {
  const maxR = rarityIdx(maxRarity);
  return CATALOG.filter(c => c.kind === "ammo" && rarityIdx(c.rarity) <= maxR).map(c => ({ source: "catalog", entry: c }));
}

export function herbsPool(maxRarity = "rare") {
  const maxR = rarityIdx(maxRarity);
  return chultCatalog().filter(e => rarityIdx(e.rarity) <= maxR).map(e => ({ source: "chult", entry: e }));
}

export function drugsAlcoholPool(maxRarity = "rare") {
  const maxR = rarityIdx(maxRarity);
  return GEAR.filter(g => g.book === "alcoholDrugs" && rarityIdx(g.rarity) <= maxR).map(g => ({ source: "gear", entry: g }));
}

export function consumablesPool(maxRarity = "rare") {
  const maxR = rarityIdx(maxRarity);
  const gearCons = GEAR
    .filter(g => (g.book === "monsterHunterOils" || g.book === "alcoholDrugs" || g.folder === "bombs" || g.folder === "traps" || g.folder === "potions" || g.folder === "poisons" || g.folder === "weaponOils" || (g.book === "fimr" && g.kind === "consumable") || (g.book === "lockedLoaded" && g.kind === "consumable") || (g.book === "materialsRealms" && g.kind === "consumable")) && rarityIdx(g.rarity) <= maxR)
    .map(g => ({ source: "gear", entry: g }));
  return [...gearCons, ...ammoPool(maxRarity), ...herbsPool(maxRarity)];
}


const MATERIAL_RARITY = {
  silver: "common", coldIron: "uncommon", masterwork: "uncommon", darkwood: "uncommon", shadowsilk: "uncommon",
  tamahagane: "rare", ironwood: "rare", mithral: "rare",
  deepCrystal: "veryRare", darksteel: "veryRare", dragonhide: "veryRare", adamantine: "veryRare", azurite: "legendary",
  fervidite: "rare", glassSteel: "veryRare", sarishanSteel: "rare", temperedSarishan: "veryRare",
  bloodGlass: "common", bronzewood: "common", crysteel: "common",
  blueIce: "uncommon", bluewood: "uncommon", calomel: "uncommon", densewood: "uncommon", dlarun: "uncommon",
  duskwood: "uncommon", feverIron: "uncommon", firebrass: "uncommon", kheferu: "uncommon", orichalcum: "uncommon",
  pearlsteel: "uncommon", serren: "uncommon", soarwood: "uncommon", solarianTruesteel: "uncommon", urdukar: "uncommon",
  abyssalBloodiron: "rare", arandur: "rare", aurorum: "rare", baatorianGreenSteel: "rare", blendedQuartz: "rare",
  byeshk: "rare", chitin: "rare", darkleaf: "rare", deepCoral: "rare", dendritic: "rare", elukianClay: "rare",
  entropium: "rare", flametouchedIron: "rare", frystalline: "rare", fyrite: "rare", gehennanMorghuth: "rare",
  greenStarmetal: "rare", livewood: "rare", pandemicSilver: "rare", rimefireIce: "rare", riverine: "rare",
  shadowstuff: "rare", stygianIce: "rare", susalianChainweave: "rare", targath: "rare", ysgardianHeartwire: "rare", zardazik: "rare",
  arambarium: "veryRare", astralDriftmetal: "veryRare", bloodMetal: "veryRare", purpleMournlode: "veryRare",
  githsilver: "legendary", hizagkuur: "legendary", thinaun: "legendary"
};
const MATERIAL_PROP = {
  adamantine: "ada", silver: "sil", coldIron: "aaColdIron", darksteel: "aaDarksteel", darkwood: "aaDarkwood",
  deepCrystal: "aaDeepCrystal", dragonhide: "aaDragonhide", ironwood: "aaIronwood", shadowsilk: "aaShadowsilk",
  tamahagane: "aaTamahagane", azurite: "aaAzurite",
  fervidite: "aaFervidite", glassSteel: "aaGlassSteel", sarishanSteel: "aaSarishanSteel", temperedSarishan: "aaTemperedSarishan",
  abyssalBloodiron: "aaAbyssalBloodiron", arambarium: "aaArambarium", arandur: "aaArandur", astralDriftmetal: "aaAstralDriftmetal",
  aurorum: "aaAurorum", baatorianGreenSteel: "aaBaatorianSteel", blendedQuartz: "aaBlendedQuartz", bloodGlass: "aaBloodGlass",
  bloodMetal: "aaBloodMetal", blueIce: "aaBlueIce", bluewood: "aaBluewood", bronzewood: "aaBronzewood", byeshk: "aaByeshk",
  calomel: "aaCalomel", chitin: "aaChitin", crysteel: "aaCrysteel", darkleaf: "aaDarkleaf", deepCoral: "aaDeepCoral",
  dendritic: "aaDendritic", densewood: "aaDensewood", dlarun: "aaDlarun", duskwood: "aaDuskwood", elukianClay: "aaElukianClay",
  entropium: "aaEntropium", feverIron: "aaFeverIron", firebrass: "aaFirebrass", flametouchedIron: "aaFlametouched",
  frystalline: "aaFrystalline", fyrite: "aaFyrite", gehennanMorghuth: "aaGehennanMorghuth", githsilver: "aaGithsilver",
  greenStarmetal: "aaGreenStarmetal", hizagkuur: "aaHizagkuur", kheferu: "aaKheferu", livewood: "aaLivewood",
  orichalcum: "aaOrichalcum", pandemicSilver: "aaPandemicSilver", pearlsteel: "aaPearlsteel", purpleMournlode: "aaPurpleMournlode",
  rimefireIce: "aaRimefireIce", riverine: "aaRiverine", serren: "aaSerren", shadowstuff: "aaShadowstuff", soarwood: "aaSoarwood",
  solarianTruesteel: "aaSolarianTruesteel", stygianIce: "aaStygianIce", susalianChainweave: "aaSusalian", targath: "aaTargath",
  thinaun: "aaThinaun", urdukar: "aaUrdukar", ysgardianHeartwire: "aaYsgardian", zardazik: "aaZardazik"
};

function imbueRandomMaterial(itemData, maxRarity) {
  const fake = { ...itemData, system: { ...itemData.system, properties: new Set(itemData.system?.properties ?? []) } };
  const maxR = rarityIdx(maxRarity);
  const fbRarity = { fb_cedar: "common", fb_pine: "common", fb_cherry: "common", fb_mahogany: "uncommon", fb_walnut: "uncommon", fb_oak: "uncommon", fb_hickory: "uncommon", fb_iron: "uncommon", fb_steel: "uncommon", fb_mithral: "rare", fb_adamantine: "rare", fb_mechanusCopper: "veryRare" };
  const elig = materialOptions(fake).filter(m => rarityIdx(fbRarity[m] || MATERIAL_RARITY[m] || "rare") <= maxR);
  if (!elig.length) return itemData;
  const mat = pick(elig);
  if (mat.startsWith("fb_")) {
    const fk = mat.slice(3);
    const fbm = FB_BODY_MATERIALS[fk];
    if (!fbm) return itemData;
    const isGun = itemData.flags?.[MODULE_ID]?.book === "fazBindlestick" || (itemData.system?.properties ?? []).some(p => ["aaBlackpowder", "aaLLReload", "aaLLReliability"].includes(p));
    const curW = Number(itemData.system?.weight?.value ?? 0) || 0;
    if (isGun) {
      const prevW = itemData.flags?.[MODULE_ID]?.fbBody ? (FB_BODY_MATERIALS[itemData.flags[MODULE_ID].fbBody]?.weight ?? 0) : 0;
      const newW = Math.max(1, curW - prevW + fbm.weight);
      const maxW = fbm.weightClass === Infinity ? Infinity : fbm.weightClass * 10;
      if (newW > maxW) return itemData;
      itemData.system.weight = { ...(itemData.system.weight ?? {}), value: newW };
      itemData.system.price = { ...(itemData.system.price ?? { denomination: "gp" }), value: Math.max(1, (Number(itemData.system?.price?.value) || 0) + fbm.cost) };
    } else if (fbm.bow) {
      const newW = fbm.bow.weightMult ? Math.max(0.5, Math.round(curW * fbm.bow.weightMult * 10) / 10) : Math.max(1, curW + (fbm.bow.weightDelta || 0));
      itemData.system.weight = { ...(itemData.system.weight ?? {}), value: newW };
      if (fbm.bow.rangeDelta && itemData.system?.range?.value) {
        itemData.system.range.value += fbm.bow.rangeDelta;
        if (itemData.system.range.long) itemData.system.range.long += fbm.bow.rangeDelta * 2;
      }
      if (fbm.bow.siege) itemData.system.properties = [...new Set([...(itemData.system.properties ?? []), "siege"])];
      itemData.system.price = { ...(itemData.system.price ?? { denomination: "gp" }), value: Math.max(1, (Number(itemData.system?.price?.value) || 0) + fbm.cost) };
    }
    itemData.flags ??= {};
    itemData.flags[MODULE_ID] ??= {};
    itemData.flags[MODULE_ID].fbBody = fk;
    itemData.name = `${itemData.name} (${loc(`Material.${mat}`)})`;
    if (rarityIdx(fbRarity[mat]) > rarityIdx(itemData.system?.rarity)) itemData.system.rarity = fbRarity[mat];
    return itemData;
  }
  const props = new Set(itemData.system?.properties ?? []);
  if (MATERIAL_PROP[mat]) props.add(MATERIAL_PROP[mat]);
  if (mat === "mithral" || mat === "fervidite") {
    props.delete("stealthDisadvantage");
    if (mat === "mithral" && itemData.system?.weight?.value) itemData.system.weight.value = Math.max(0.5, Math.round(itemData.system.weight.value * 50) / 100);
    if (itemData.type === "equipment" && itemData.system) itemData.system.strength = null;
  }
  if (mat === "glassSteel" || mat === "deepCrystal" || mat === "flametouchedIron") props.add("foc");
  if (mat === "githsilver" || mat === "thinaun") props.add("mgc");
  const scaleLootW = (pct) => { if (itemData.system?.weight?.value) itemData.system.weight.value = Math.max(0.25, Math.round(itemData.system.weight.value * pct) / 100); };
  if (["bloodGlass", "bronzewood"].includes(mat)) scaleLootW(90);
  if (["chitin", "entropium", "duskwood"].includes(mat)) scaleLootW(75);
  if (["bluewood", "soarwood", "darkwood"].includes(mat)) scaleLootW(50);
  if (mat === "densewood") scaleLootW(150);
  if (["blueIce", "chitin", "entropium", "firebrass"].includes(mat)) props.delete("stealthDisadvantage");
  if (mat === "elukianClay") props.add("stealthDisadvantage");
  if (["entropium", "firebrass"].includes(mat) && itemData.type === "equipment" && itemData.system) itemData.system.strength = null;
  if (mat === "blueIce" && Number(itemData.system?.strength) > 0) itemData.system.strength = Math.max(0, Number(itemData.system.strength) - 2) || null;
  if (mat === "darkleaf" && itemData.type === "equipment" && itemData.system) {
    itemData.system.armor ??= {};
    itemData.system.armor.dex = (itemData.system.armor.dex ?? (itemData.system.type?.value === "medium" ? 2 : 0)) + 1;
  }
  const MOTR_AC_LOOT = new Set(["darkleaf", "deepCoral", "dendritic", "elukianClay", "entropium", "fyrite", "hizagkuur", "livewood", "susalianChainweave"]);
  const motrLootChanges = [];
  if (MOTR_AC_LOOT.has(mat) || (mat === "duskwood" && itemData.type === "equipment")) motrLootChanges.push(aeChange("system.attributes.ac.bonus", "add", "+1"));
  if (mat === "arambarium") for (const d of ["acid", "cold", "fire"]) motrLootChanges.push(aeChange("system.traits.dr.value", "add", d));
  if (mat === "fyrite") motrLootChanges.push(aeChange("system.traits.dr.value", "add", "cold"));
  if (mat === "livewood") motrLootChanges.push(aeChange("system.traits.dr.value", "add", "fire"));
  if (mat === "riverine") { motrLootChanges.push(aeChange("system.traits.dr.value", "add", "fire")); motrLootChanges.push(aeChange("system.traits.dr.value", "add", "force")); }
  if (mat === "targath") { motrLootChanges.push(aeChange("system.traits.dr.value", "add", "poison")); motrLootChanges.push(aeChange("flags.ac5e.advantage.save.all", "override", "statuses?.poisoned || item?.system?.type?.value === 'poison'")); }
  if (mat === "shadowstuff") motrLootChanges.push(aeChange("flags.ac5e.advantage.skill.ste", "override", "dimLight || darkness"));
  if (mat === "calomel") motrLootChanges.push(aeChange("flags.ac5e.disadvantage.skill.ste", "override", "brightLight"));
  if (mat === "flametouchedIron" || mat === "purpleMournlode") {
    motrLootChanges.push(aeChange("system.rolls.attack.msak.bonus", "add", "+1"));
    motrLootChanges.push(aeChange("system.rolls.attack.rsak.bonus", "add", "+1"));
  }
  if (mat === "elukianClay") motrLootChanges.push(aeChange("flags.midi-qol.DR.all", "add", "1"));
  if (motrLootChanges.length) {
    itemData.effects ??= [];
    itemData.effects.push({
      name: loc(`Material.${mat}`), img: itemData.img || "icons/commodities/metal/ingot-stamped-bronze.webp",
      transfer: true, disabled: false, changes: motrLootChanges, flags: { [MODULE_ID]: { motrEffect: mat } }
    });
  }
  itemData.system.properties = [...props];
  itemData.flags ??= {};
  itemData.flags[MODULE_ID] ??= {};
  if (mat === "masterwork") itemData.flags[MODULE_ID].masterwork = true;
  else itemData.flags[MODULE_ID].material = mat;
  itemData.name = `${itemData.name} (${loc(`Material.${mat}`)})`;
  if (rarityIdx(MATERIAL_RARITY[mat]) > rarityIdx(itemData.system?.rarity)) {
    itemData.system.rarity = MATERIAL_RARITY[mat];
  }
  return itemData;
}

/**
 * Una entrada de botín a partir del catálogo. `opts`: includeMaterials / materialChance (0.25), includeBrands /
 * brandChance / brandMaxMilestone, maxRarity y `region` (lore de las Marcas; p. ej. "chult").
 */
export function buildLootEntry(source, entry, opts = {}) {
  const raw = source === "chult"
    ? buildChultItem(entry.id, 1, { meatgrinder: isMeatgrinder("loot") })
    : (source === "catalog" ? buildItem(entry) : buildGear(entry));
  if (!raw) return null;
  const itemData = sanitizeItemData(raw);

  if (source === "catalog" && entry.kind === "ammo") {
    itemData.system.quantity = Math.max(1, rollDice(1, 5, 1) * (entry.book === "enchantedAmmo" ? 1 : 2));
  }

  if ((itemData.type === "weapon" || itemData.type === "equipment") && opts.includeMaterials && Math.random() < Number(opts.materialChance ?? 0.25)) {
    imbueRandomMaterial(itemData, opts.maxRarity ?? "rare");
  }
  if (itemData.type === "weapon" && opts.includeBrands) {
    const chance = Number(opts.brandChance ?? 0.35);
    if (Math.random() < chance) {
      imbueWeaponWithBrands(itemData, opts.brandMaxMilestone ?? 5, { region: opts.region ?? null });
    }
  }

  // Armas de fuego halladas en Chult: llegan necesitando mantenimiento/reparación automática.
  if (opts.region === "chult" && itemData.type === "weapon" && isGunpowder(entry) && allowChultFirearms()) {
    itemData.flags ??= {};
    itemData.flags[MODULE_ID] ??= {};
    itemData.flags[MODULE_ID].broken = true;
    const propsArr = Array.isArray(itemData.system?.properties) ? itemData.system.properties : [...(itemData.system?.properties ?? [])];
    if (propsArr.includes("aaBlackpowder")) itemData.flags[MODULE_ID].wet = true;
    if (propsArr.includes("aaLLReliability") || propsArr.includes("aaLLReload")) itemData.flags[MODULE_ID].llQuality = "poor";
    const note = loc("Loot.ChultFirearmNeedsRepair");
    itemData.system ??= {};
    itemData.system.description ??= { value: "" };
    itemData.system.description.value = `<p class="aa-chult-repair-note"><em>${esc(note)}</em></p>` + (itemData.system.description.value ?? "");
  }

  const brands = itemData.flags?.[MODULE_ID]?.brands ?? [];
  const lore = itemData.flags?.[MODULE_ID]?.lore ?? "";
  return {
    uid: foundry?.utils?.randomID?.() ?? `l${Math.random().toString(36).slice(2, 10)}`,
    source,
    book: entry.book ?? itemData.flags?.[MODULE_ID]?.book ?? "expanded",
    category: source === "chult" ? (entry?.chultKind === "shelterGear" ? "equipment" : "herbs")
      : entry.book === "alcoholDrugs" ? "drugs"
      : entry.kind === "ammo" ? "ammo"
      : entry.kind === "weapon" ? "weapon"
      : (entry.kind === "armor" || entry.kind === "shield") ? "armor"
      : ((((entry.book === "nybor" || entry.book === "fimr" || entry.book === "lockedLoaded") && entry.rarity) || entry.book === "fazBindlestick") && entry.kind === "equipment") ? "wondrous"
      : (entry.folder === "materials" || entry.folder === "runestones") ? "material"
      : "consumable",
    name: itemData.name,
    img: itemData.img,
    rarity: itemData.system?.rarity || entry.rarity || "common",
    quantity: Number(itemData.system?.quantity) || 1,
    priceGp: itemData.system?.price?.value != null
      ? Math.round((Number(itemData.system.price.value) || 0) * (DENOM_GP[itemData.system.price.denomination] ?? 1) * 100) / 100
      : (Number(entry.cost) || 0),
    brands,
    lore,
    itemData
  };
}

export function rollCoins(tierKey = "t2", mult = 1) {
  const t = LOOT_TIERS[tierKey] ?? LOOT_TIERS.t2;
  const m = Math.max(0.25, Number(mult) || 1);
  return {
    pp: t.pp[0] ? rollDice(t.pp[0], t.pp[1], (t.pp[2] ?? 1) * m) : 0,
    gp: t.gp[0] ? rollDice(t.gp[0], t.gp[1], (t.gp[2] ?? 1) * m) : 0,
    sp: t.sp[0] ? rollDice(t.sp[0], t.sp[1], (t.sp[2] ?? 1) * m) : 0,
    cp: 0
  };
}

export function generateLoot(opts = {}) {
  const tierKey = LOOT_TIERS[opts.tier] ? opts.tier : "t2";
  const tier = LOOT_TIERS[tierKey];
  const maxRarity = RARITY_ORDER.includes(opts.maxRarity) ? opts.maxRarity : tier.maxRarity;
  const scale = Math.max(1, Math.min(4, Math.floor(Number(opts.scale ?? 1)) || 1));
  const theme = LOOT_THEMES.includes(opts.theme) ? opts.theme : "any";
  const eqCount = Math.max(0, Math.min(24, Math.floor(Number(opts.equipmentCount ?? 1)) * scale));
  const matCount = Math.max(0, Math.min(24, Math.floor(Number(opts.materialsCount ?? 1)) * scale));
  const ammoCount = Math.max(0, Math.min(24, Math.floor(Number(opts.ammoCount ?? 0)) * scale));
  const herbsCount = Math.max(0, Math.min(24, Math.floor(Number(opts.herbsCount ?? 0)) * scale));
  const drugsCount = Math.max(0, Math.min(24, Math.floor(Number(opts.drugsCount ?? 0)) * scale));
  const conCount = Math.max(0, Math.min(24, Math.floor(Number(opts.consumablesCount ?? 1)) * scale));
  const includeCoins = opts.includeCoins !== false;
  const coinMult = (Number(opts.coinMult ?? 1) || 1) * scale;
  const includeBrands = opts.includeBrands !== false;
  const includeMaterials = opts.includeMaterials !== false;
  const noDuplicates = opts.noDuplicates !== false;
  const usedKeys = noDuplicates ? new Set() : null;
  const brandChance = Math.max(0, Math.min(1, Number(opts.brandChance ?? tier.brandChance)));
  const brandMaxMilestone = BRAND_MILESTONES.includes(Number(opts.brandMaxMilestone)) ? Number(opts.brandMaxMilestone) : tier.brandMilestone;
  const equipmentScope = ["all", "weapon", "armor", "wondrous"].includes(opts.equipmentScope) ? opts.equipmentScope : "all";

  const items = [];
  const eqPool = equipmentPool(maxRarity, equipmentScope);
  const matPool = materialsPool(maxRarity);
  const conPool = consumablesPool(maxRarity);

  for (let i = 0; i < eqCount && eqPool.length; i++) {
    const c = pickThemedUnique(eqPool, theme, usedKeys);
    const built = buildLootEntry(c.source, c.entry, { includeBrands, includeMaterials, maxRarity, brandChance, brandMaxMilestone });
    if (built) items.push(built);
  }
  for (let i = 0; i < matCount && matPool.length; i++) {
    const built = buildLootEntry("gear", pickThemedUnique(matPool, theme, usedKeys));
    if (built) items.push(built);
  }
  const ammoP = ammoCount ? ammoPool(maxRarity) : [];
  for (let i = 0; i < ammoCount && ammoP.length; i++) {
    const c = pickThemedUnique(ammoP, theme, usedKeys);
    const built = buildLootEntry(c.source, c.entry);
    if (built) items.push(built);
  }
  const herbsP = herbsCount ? herbsPool(maxRarity) : [];
  for (let i = 0; i < herbsCount && herbsP.length; i++) {
    const c = pickThemedUnique(herbsP, theme, usedKeys);
    const built = buildLootEntry(c.source, c.entry);
    if (built) items.push(built);
  }
  const drugsP = drugsCount ? drugsAlcoholPool(maxRarity) : [];
  for (let i = 0; i < drugsCount && drugsP.length; i++) {
    const c = pickThemedUnique(drugsP, theme, usedKeys);
    const built = buildLootEntry(c.source, c.entry);
    if (built) items.push(built);
  }
  for (let i = 0; i < conCount && conPool.length; i++) {
    const c = pickThemedUnique(conPool, theme, usedKeys);
    const built = buildLootEntry(c.source, c.entry);
    if (built) items.push(built);
  }

  return {
    id: foundry?.utils?.randomID?.() ?? `loot${Date.now().toString(36)}`,
    tier: tierKey,
    maxRarity,
    theme,
    scale,
    sourceName: String(opts.sourceName || "").trim(),
    coins: includeCoins ? rollCoins(tierKey, coinMult) : { pp: 0, gp: 0, sp: 0, cp: 0 },
    items
  };
}


export function addLootEntry(loot, category = "equipment", opts = {}) {
  if (!loot) return loot;
  loot.items ??= [];
  const maxRarity = opts.maxRarity ?? loot.maxRarity ?? "rare";
  const theme = opts.theme ?? loot.theme ?? "any";
  if (category === "material") {
    const pool = materialsPool(maxRarity);
    if (pool.length) loot.items.push(buildLootEntry("gear", pickThemed(pool, theme)));
  } else if (category === "ammo") {
    const pool = CATALOG.filter(c => c.kind === "ammo" && rarityIdx(c.rarity) <= rarityIdx(maxRarity));
    if (pool.length) loot.items.push(buildLootEntry("catalog", pickThemed(pool, theme)));
  } else if (category === "herbs") {
    const pool = chultCatalog().filter(e => e.cat === "herbs" && rarityIdx(e.rarity) <= rarityIdx(maxRarity)).map(e => ({ source: "chult", entry: e }));
    if (pool.length) { const c = pickThemed(pool, theme); const built = buildLootEntry(c.source, c.entry); if (built) loot.items.push(built); }
    else {
      const fallback = consumablesPool(maxRarity);
      if (fallback.length) { const c = pickThemed(fallback, theme); const built = buildLootEntry(c.source, c.entry); if (built) loot.items.push(built); }
    }
  } else if (category === "drugs") {
    const pool = drugsAlcoholPool(maxRarity);
    if (pool.length) { const c = pickThemed(pool, theme); const built = buildLootEntry(c.source, c.entry); if (built) loot.items.push(built); }
  } else if (category === "consumable") {
    const pool = consumablesPool(maxRarity);
    if (pool.length) { const c = pickThemed(pool, theme); const built = buildLootEntry(c.source, c.entry); if (built) loot.items.push(built); }
  } else if (category === "brandedWeapon") {
    const pool = equipmentPool(maxRarity, "weapon");
    if (pool.length) {
      const c = pickThemed(pool, theme);
      loot.items.push(buildLootEntry(c.source, c.entry, { ...opts, maxRarity, includeBrands: true, brandChance: 1 }));
    }
  } else {
    const pool = equipmentPool(maxRarity, opts.equipmentScope ?? "all");
    if (pool.length) {
      const c = pickThemed(pool, theme);
      loot.items.push(buildLootEntry(c.source, c.entry, { ...opts, maxRarity }));
    }
  }
  return loot;
}

export function searchLootCatalog(query, limit = 10) {
  const q = String(query || "").trim().toLowerCase();
  if (q.length < 2) return [];
  const isEs = (game?.i18n?.lang ?? "es").startsWith("es");
  const out = [];
  for (const c of CATALOG) {
    if (`${c.es ?? ""} ${c.en ?? ""} ${c.id ?? ""}`.toLowerCase().includes(q)) {
      out.push({ source: "catalog", id: c.id, name: (isEs ? c.es : c.en) || c.id, rarity: c.rarity || "common" });
      if (out.length >= limit) return out;
    }
  }
  for (const g of GEAR) {
    if (`${g.es ?? ""} ${g.en ?? ""} ${g.id ?? ""}`.toLowerCase().includes(q)) {
      out.push({ source: "gear", id: g.id, name: (isEs ? g.es : g.en) || g.id, rarity: g.rarity || "common" });
      if (out.length >= limit) return out;
    }
  }
  for (const c of chultCatalog()) {
    if (`${c.es ?? ""} ${c.en ?? ""} ${c.id ?? ""}`.toLowerCase().includes(q)) {
      out.push({ source: "chult", id: c.id, name: (isEs ? c.es : c.en) || c.id, rarity: c.rarity || "common" });
      if (out.length >= limit) return out;
    }
  }
  return out;
}

export function addSpecificLootEntry(loot, source, id, opts = {}) {
  if (!loot || !id) return null;
  loot.items ??= [];
  const entry = source === "chult" ? chultCatalog().find(c => c.id === id)
    : source === "catalog" ? CATALOG.find(c => c.id === id) : GEAR.find(g => g.id === id);
  if (!entry) return null;
  const built = buildLootEntry(source, entry, { ...opts, includeBrands: false, includeMaterials: false });
  loot.items.push(built);
  return built;
}

export function lootTotalValueGp(loot) {
  if (!loot) return 0;
  const c = loot.coins ?? {};
  let gp = (Number(c.pp) || 0) * 10 + (Number(c.gp) || 0) + (Number(c.sp) || 0) * 0.1 + (Number(c.cp) || 0) * 0.01;
  for (const x of (loot.items ?? [])) gp += (Number(x.priceGp) || 0) * (Number(x.quantity) || 1);
  return Math.round(gp);
}

export function rerollLootEntry(loot, uid, opts = {}) {
  if (!loot?.items) return loot;
  const idx = loot.items.findIndex(x => x.uid === uid);
  if (idx < 0) return loot;
  const old = loot.items[idx];
  let next = null;
  const theme = opts.theme ?? loot.theme ?? "any";
  if (old.category === "weapon" || old.category === "armor" || old.category === "wondrous") {
    const scope = old.category === "wondrous" ? "wondrous" : (opts.equipmentScope ?? "all");
    const pool = equipmentPool(loot.maxRarity, scope);
    if (pool.length) {
      const c = pickThemed(pool, theme);
      next = buildLootEntry(c.source, c.entry, opts);
    }
  } else if (old.category === "material") {
    const pool = materialsPool(loot.maxRarity);
    if (pool.length) next = buildLootEntry("gear", pickThemed(pool, theme));
  } else if (old.category === "herbs") {
    const pool = chultCatalog().filter(e => e.cat === "herbs" && rarityIdx(e.rarity) <= rarityIdx(loot.maxRarity)).map(e => ({ source: "chult", entry: e }));
    if (pool.length) { const c = pickThemed(pool, theme); next = buildLootEntry(c.source, c.entry); }
  } else {
    const pool = consumablesPool(loot.maxRarity);
    if (pool.length) { const c = pickThemed(pool, theme); next = buildLootEntry(c.source, c.entry); }
  }
  if (next) loot.items[idx] = next;
  return loot;
}

export async function awardLootToActor(actor, loot) {
  if (!actor) throw new Error(loc("Loot.Err.noActor"));
  if (!loot) throw new Error(loc("Loot.Err.empty"));
  const c = loot.coins ?? {};
  const hasCoins = (c.pp || 0) + (c.gp || 0) + (c.sp || 0) + (c.cp || 0) > 0;
  if (hasCoins) {
    const cur = actor.system?.currency ?? {};
    await actor.update({
      "system.currency.pp": (Number(cur.pp) || 0) + (Number(c.pp) || 0),
      "system.currency.gp": (Number(cur.gp) || 0) + (Number(c.gp) || 0),
      "system.currency.sp": (Number(cur.sp) || 0) + (Number(c.sp) || 0),
      "system.currency.cp": (Number(cur.cp) || 0) + (Number(c.cp) || 0)
    });
  }
  const docs = (loot.items ?? []).map(x => sanitizeItemData(x.itemData));
  if (docs.length) await actor.createEmbeddedDocuments("Item", docs);
  return { actor, count: docs.length, coins: c };
}

export function formatCoins(coins = {}) {
  return ["pp", "gp", "sp", "cp"]
    .filter(k => Number(coins[k]) > 0)
    .map(k => `${Number(coins[k]).toLocaleString(game?.i18n?.lang ?? "es")} ${loc(`Coin.${k}`)}`)
    .join(", ");
}

function lootCardBody(loot) {
  const coinsStr = formatCoins(loot.coins);
  const coinLine = coinsStr ? `<p><strong>${esc(loc("Loot.CoinsLabel"))}:</strong> ${esc(coinsStr)}</p>` : "";
  const itemRows = (loot.items ?? []).map(x => {
    const qty = x.quantity > 1 ? ` ×${x.quantity}` : "";
    const brandTag = x.brands?.length
      ? ` <span class="aa-forge-pill is-brand">${esc(x.brands.map(b => `${loc(`Brand.Name.${b.key}`)} (${b.level})`).join(" · "))}</span>`
      : "";
    const loreLine = x.lore ? `<br><small class="aa-muted"><em>${esc(x.lore)}</em></small>` : "";
    return `<li><strong>${esc(x.name)}${esc(qty)}</strong> <em>(${esc(loc(`Rarity.${x.rarity}`))})</em>${brandTag}${loreLine}</li>`;
  }).join("");
  const listHtml = itemRows ? `<ul>${itemRows}</ul>` : `<p class="aa-muted">${esc(loc("Loot.NoItems"))}</p>`;
  const totalGp = lootTotalValueGp(loot);
  const valLine = totalGp > 0 ? `<p class="aa-muted"><strong>${esc(loc("Loot.TotalValue"))}:</strong> ${totalGp.toLocaleString(game?.i18n?.lang ?? "es")} ${esc(loc("Coin.gp"))}</p>` : "";
  return `${coinLine}${listHtml}${valLine}`;
}

export async function sendLootToChat(loot) {
  if (!loot || (!loot.items?.length && !formatCoins(loot.coins))) throw new Error(loc("Loot.Err.empty"));
  const sub = loot.sourceName
    ? `${loot.sourceName} · ${loc(`Rarity.${loot.maxRarity}`)}`
    : `${loc(`Loot.Tier.${loot.tier}`)} · ${loc(`Rarity.${loot.maxRarity}`)}`;
  const serial = JSON.parse(JSON.stringify(loot));
  return ChatMessage.create({
    content: chatCard({
      icon: "fa-solid fa-treasure-chest",
      title: loc("Loot.CardTitle"),
      subtitle: sub,
      body: lootCardBody(loot),
      buttons: [{ action: "aa-claim-loot", icon: "fa-solid fa-hand-holding-hand", label: loc("Loot.ClaimBtn") }]
    }),
    flags: { [MODULE_ID]: { kind: "loot", loot: serial, claimedBy: null } }
  });
}

export async function claimLootImpl({ messageId, actorUuid }) {
  const msg = game.messages.get(messageId);
  const f = msg?.flags?.[MODULE_ID];
  if (!f || f.kind !== "loot" || !f.loot) return null;
  if (f.claimedBy) throw new Error(loc("Loot.Err.alreadyClaimed", { name: f.claimedBy }));
  const actor = actorFromUuid(actorUuid);
  if (!actor) throw new Error(loc("Loot.Err.noActor"));
  await awardLootToActor(actor, f.loot);
  const note = loc("Loot.ClaimedBy", { name: actor.name });
  await msg.update({
    content: closeCard(msg.content, note),
    [`flags.${MODULE_ID}.claimedBy`]: actor.name
  });
  return actor.name;
}

export async function claimLootFromMessage(messageId, actor) {
  const msg = game.messages.get(messageId);
  const f = msg?.flags?.[MODULE_ID];
  if (!f || f.kind !== "loot" || !f.loot) return null;
  if (f.claimedBy) throw new Error(loc("Loot.Err.alreadyClaimed", { name: f.claimedBy }));
  if (!actor) throw new Error(loc("Loot.Err.noActor"));
  if (!actor.isOwner && !game.user?.isGM) throw new Error(loc("Errors.notOwner"));
  return asGM("claimLoot", { messageId, actorUuid: actor.uuid });
}

/** El grupo: personajes con dueño jugador; si no hay ninguno, todos los personajes. */
export function partyMembers() {
  const allChars = (game.actors?.contents ?? [...(game.actors ?? [])]).filter(a => a?.type === "character");
  const party = allChars.filter(a => a.hasPlayerOwner);
  return party.length ? party : allChars;
}

/**
 * Entrega cada objeto asignado a su personaje (las monedas no se tocan) y lo quita del botín.
 * @param {object} loot
 * @param {Record<string, string>} assignments uid del objeto → id del personaje ("" = sin asignar)
 * @returns {Promise<{given: {actor: string, items: string[]}[], count: number, failed: string[]}>}
 */
export async function distributeLoot(loot, assignments = {}) {
  const out = { given: [], count: 0, failed: [] };
  if (!loot?.items?.length || !assignments) return out;
  const groups = new Map();
  for (const x of loot.items) {
    const id = assignments[x.uid];
    const actor = id ? game.actors?.get?.(id) : null;
    if (!actor) continue;
    if (!groups.has(actor.id)) groups.set(actor.id, { actor, entries: [] });
    groups.get(actor.id).entries.push(x);
  }
  const done = new Set();
  for (const { actor, entries } of groups.values()) {
    try {
      await actor.createEmbeddedDocuments("Item", entries.map(x => sanitizeItemData(x.itemData)));
    } catch (err) {
      console.error(`${MODULE_ID} | reparto a ${actor.name}`, err);
      out.failed.push(actor.name);
      continue;
    }
    for (const x of entries) done.add(x.uid);
    out.given.push({ actor: actor.name, items: entries.map(x => `${x.name}${x.quantity > 1 ? ` ×${x.quantity}` : ""}`) });
  }
  loot.items = loot.items.filter(x => !done.has(x.uid));
  out.count = done.size;
  if (out.given.length && globalThis.ChatMessage?.create) {
    const body = `<ul class="aa-loot-split">${out.given.map(g => `<li><strong>${esc(g.actor)}</strong>: ${esc(g.items.join(", "))}</li>`).join("")}</ul>`;
    await ChatMessage.create({
      content: chatCard({
        icon: "fa-solid fa-people-arrows",
        title: loc("Loot.DistributeTitle"),
        subtitle: loot.sourceName || loc("Loot.DistributeCount", { n: out.count }),
        body
      })
    });
  }
  return out;
}

export async function splitCoinsToParty(loot) {
  if (!loot?.coins) return { count: 0, totalGp: 0, eachGp: 0 };
  const c = loot.coins;
  const totalGp = Math.round(((Number(c.pp) || 0) * 10 + (Number(c.gp) || 0) + (Number(c.sp) || 0) * 0.1 + (Number(c.cp) || 0) * 0.01) * 100) / 100;
  const targets = partyMembers();
  if (!targets.length || totalGp <= 0) return { count: targets.length, totalGp, eachGp: 0 };
  const eachGp = Math.floor((totalGp / targets.length) * 100) / 100;
  if (eachGp <= 0) return { count: targets.length, totalGp, eachGp: 0 };
  for (const a of targets) await addGold(a, eachGp);
  loot.coins = { pp: 0, gp: 0, sp: 0, cp: 0 };
  if (globalThis.ChatMessage?.create) {
    await ChatMessage.create({ content: `<p>${loc("Loot.SplitCoinsChat", { total: totalGp.toLocaleString(game.i18n.lang), count: targets.length, each: eachGp.toLocaleString(game.i18n.lang) })}</p>` });
  }
  return { count: targets.length, totalGp, eachGp };
}

export function inspectLootEntry(entry) {
  if (!entry?.itemData) return null;
  return inspectShopEntry({ id: entry.uid, rarity: entry.rarity, built: entry.itemData });
}
