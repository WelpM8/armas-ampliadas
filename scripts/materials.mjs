/**
 * Materiales: versiones de adamantina, plata, mithral, hierro frío, acero oscuro, madera oscura,
 * cristal profundo, piel de dragón, maderaférrea y seda sombría, con su precio y sus reglas.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { purseCp } from "./money.mjs";
import { hasProp } from "./registry.mjs";
import { aeChange, unsetPath } from "./engine/util.mjs";
import { syncWeaponBane } from "./bane-bridge.mjs";

export const DRAGONHIDE_TYPES = Object.freeze(["acid", "cold", "fire", "lightning", "poison"]);

const COST = {
  adamantine: { weapon: 500, armor: 10000 },
  silver: { weapon: 100 },
  coldIron: { weapon: 200 },
  mithral: { armor: 1000 },
  darksteel: { armor: 1500 },
  darkwood: { special: 500 },
  deepCrystal: { special: 1000 },
  dragonhide: { special: 2000 },
  ironwood: { special: 800 },
  shadowsilk: { special: 600 },
  tamahagane: { special: 400 },
  azurite: { weapon: 3000, armor: 3000 },
  fervidite: { weapon: 1000, armor: 2000 },
  glassSteel: { weapon: 1000, armor: 1000 },
  sarishanSteel: { weapon: 200, armor: 1000 },
  temperedSarishan: { weapon: 2000 },
  // Materials of the Realms
  abyssalBloodiron: { weapon: 1200 },
  arambarium: { armor: 2500 },
  arandur: { weapon: 1200 },
  astralDriftmetal: { armor: 2500 },
  aurorum: { special: 1500 },
  baatorianGreenSteel: { weapon: 1200 },
  blendedQuartz: { special: 1200 },
  bloodGlass: { special: 250 },
  bloodMetal: { weapon: 2500 },
  blueIce: { armor: 500 },
  bluewood: { special: 500 },
  bronzewood: { special: 200 },
  byeshk: { weapon: 1500 },
  calomel: { weapon: 450 },
  chitin: { armor: 1200 },
  crysteel: { special: 200 },
  darkleaf: { armor: 1200 },
  deepCoral: { armor: 1200 },
  dendritic: { armor: 1200 },
  densewood: { special: 500 },
  dlarun: { weapon: 450 },
  duskwood: { special: 500 },
  elukianClay: { armor: 1200 },
  entropium: { armor: 1500 },
  feverIron: { weapon: 450 },
  firebrass: { armor: 500 },
  flametouchedIron: { weapon: 1200 },
  frystalline: { armor: 1200 },
  fyrite: { armor: 1500 },
  gehennanMorghuth: { weapon: 1200 },
  githsilver: { special: 5000 },
  greenStarmetal: { weapon: 1200 },
  hizagkuur: { armor: 5000 },
  kheferu: { weapon: 450 },
  livewood: { armor: 1200 },
  orichalcum: { weapon: 500 },
  pandemicSilver: { weapon: 1200 },
  pearlsteel: { special: 450 },
  purpleMournlode: { weapon: 2500 },
  rimefireIce: { special: 1200 },
  riverine: { armor: 1500 },
  serren: { special: 500 },
  shadowstuff: { special: 1200 },
  soarwood: { special: 800 },
  solarianTruesteel: { weapon: 500 },
  stygianIce: { weapon: 1200 },
  susalianChainweave: { armor: 1200 },
  targath: { armor: 1200 },
  thinaun: { special: 5000 },
  urdukar: { armor: 500 },
  ysgardianHeartwire: { armor: 1200 },
  zardazik: { weapon: 1200 }
};

export const MATERIAL_PROPS = {
  adamantine: "ada",
  silver: "sil",
  coldIron: "aaColdIron",
  darksteel: "aaDarksteel",
  darkwood: "aaDarkwood",
  deepCrystal: "aaDeepCrystal",
  dragonhide: "aaDragonhide",
  ironwood: "aaIronwood",
  shadowsilk: "aaShadowsilk",
  tamahagane: "aaTamahagane",
  azurite: "aaAzurite",
  fervidite: "aaFervidite",
  glassSteel: "aaGlassSteel",
  sarishanSteel: "aaSarishanSteel",
  temperedSarishan: "aaTemperedSarishan",
  abyssalBloodiron: "aaAbyssalBloodiron",
  arambarium: "aaArambarium",
  arandur: "aaArandur",
  astralDriftmetal: "aaAstralDriftmetal",
  aurorum: "aaAurorum",
  baatorianGreenSteel: "aaBaatorianSteel",
  blendedQuartz: "aaBlendedQuartz",
  bloodGlass: "aaBloodGlass",
  bloodMetal: "aaBloodMetal",
  blueIce: "aaBlueIce",
  bluewood: "aaBluewood",
  bronzewood: "aaBronzewood",
  byeshk: "aaByeshk",
  calomel: "aaCalomel",
  chitin: "aaChitin",
  crysteel: "aaCrysteel",
  darkleaf: "aaDarkleaf",
  deepCoral: "aaDeepCoral",
  dendritic: "aaDendritic",
  densewood: "aaDensewood",
  dlarun: "aaDlarun",
  duskwood: "aaDuskwood",
  elukianClay: "aaElukianClay",
  entropium: "aaEntropium",
  feverIron: "aaFeverIron",
  firebrass: "aaFirebrass",
  flametouchedIron: "aaFlametouched",
  frystalline: "aaFrystalline",
  fyrite: "aaFyrite",
  gehennanMorghuth: "aaGehennanMorghuth",
  githsilver: "aaGithsilver",
  greenStarmetal: "aaGreenStarmetal",
  hizagkuur: "aaHizagkuur",
  kheferu: "aaKheferu",
  livewood: "aaLivewood",
  orichalcum: "aaOrichalcum",
  pandemicSilver: "aaPandemicSilver",
  pearlsteel: "aaPearlsteel",
  purpleMournlode: "aaPurpleMournlode",
  rimefireIce: "aaRimefireIce",
  riverine: "aaRiverine",
  serren: "aaSerren",
  shadowstuff: "aaShadowstuff",
  soarwood: "aaSoarwood",
  solarianTruesteel: "aaSolarianTruesteel",
  stygianIce: "aaStygianIce",
  susalianChainweave: "aaSusalian",
  targath: "aaTargath",
  thinaun: "aaThinaun",
  urdukar: "aaUrdukar",
  ysgardianHeartwire: "aaYsgardian",
  zardazik: "aaZardazik"
};

const ARMOR = ["light", "medium", "heavy"];
const CP = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };

const isBowOrCrossbow = (item) => {
  if (item?.type !== "weapon") return false;
  const base = String(item.system?.type?.baseItem ?? "");
  const name = String(item.name ?? "");
  return /bow|crossbow|arco|ballesta/i.test(base) || /bow|crossbow|arco|ballesta/i.test(name);
};

const isWoodenShield = (item) => {
  if (item?.type !== "equipment" || item.system?.type?.value !== "shield") return false;
  const id = item.flags?.[MODULE_ID]?.id ?? item.system?.identifier ?? "";
  return id !== "steel-buckler" && !/steel|acero|iron|hierro/i.test(item.name ?? "");
};

const isWoodenWeapon = (item) => {
  if (item?.type !== "weapon") return false;
  const base = String(item.system?.type?.baseItem ?? "");
  const name = String(item.name ?? "");
  return /club|staff|bow|crossbow|spear|javelin|blowgun|wood|garrote|bast[oó]n|arco|ballesta|lanza|jabalina|cerbatana|madera/i.test(`${base} ${name}`);
};

const isWoodenArmor = (item) => {
  if (item?.type !== "equipment") return false;
  const cat = item.system?.type?.value;
  if (cat === "shield") return isWoodenShield(item);
  if (!ARMOR.includes(cat)) return false;
  const id = item.flags?.[MODULE_ID]?.id ?? item.system?.identifier ?? "";
  return ["wooden-cuirass", "wooden-slat", "hide", "leather", "padded"].includes(id) || /wood|madera|hide|cuero/i.test(item.name ?? "");
};

const kindOf = (item) => {
  if (item.type === "weapon" && CONFIG.DND5E.weaponTypeMap?.[item.system?.type?.value] === "melee") return "weapon";
  if (item.type === "consumable" && item.system?.type?.value === "ammo") return "ammo";
  if (item.type === "equipment" && ARMOR.includes(item.system?.type?.value)) return "armor";
  return null;
};

const supportsSpecialMaterial = (item, material) => {
  if (!item) return false;
  if (material === "darkwood") return isBowOrCrossbow(item) || isWoodenShield(item);
  if (material === "deepCrystal") return item.type === "weapon";
  if (material === "dragonhide") return item.type === "equipment" && ["light", "medium"].includes(item.system?.type?.value);
  if (material === "ironwood") return isWoodenArmor(item) || isWoodenWeapon(item);
  if (material === "shadowsilk") return item.type === "equipment" && ["light", "clothing"].includes(item.system?.type?.value);
  if (material === "mithral" && item.type === "equipment" && item.system?.type?.value === "clothing") return true;
  if (material === "azurite" && (item.type === "weapon" || (item.type === "equipment" && ARMOR.includes(item.system?.type?.value)))) return true;
  if (material === "fervidite" && (item.type === "weapon" || (item.type === "equipment" && ARMOR.includes(item.system?.type?.value)))) return true;
  if (material === "glassSteel" && (item.type === "weapon" || (item.type === "equipment" && item.system?.type?.value === "shield"))) return true;
  if (material === "sarishanSteel" && (item.type === "weapon" || (item.type === "equipment" && [...ARMOR, "shield"].includes(item.system?.type?.value)))) return true;
  if (material === "temperedSarishan" && item.type === "weapon") return true;
  if (material === "tamahagane") {
    if (item.type !== "weapon") return false;
    const types = item.system?.damage?.base?.types;
    return types?.has?.("slashing") || types?.has?.("piercing") || types?.includes?.("slashing") || types?.includes?.("piercing");
  }
  const cat = item.system?.type?.value;
  const id = item.flags?.[MODULE_ID]?.id ?? item.system?.identifier ?? "";
  const isShield = item.type === "equipment" && cat === "shield";
  const isArmor = item.type === "equipment" && ARMOR.includes(cat);
  const isMedHvyNoHide = item.type === "equipment" && ["medium", "heavy"].includes(cat) && id !== "hide" && !/hide|pieles/i.test(item.name ?? "");
  const isMeleeWpn = item.type === "weapon" && CONFIG.DND5E.weaponTypeMap?.[cat] === "melee";
  const isAmmo = item.type === "consumable" && cat === "ammo";
  const isMetallicWpn = item.type === "weapon" && !isWoodenWeapon(item);

  if (["abyssalBloodiron", "arandur", "bloodGlass", "crysteel"].includes(material)) return isMetallicWpn || isAmmo;
  if (["byeshk", "calomel", "dlarun", "feverIron", "gehennanMorghuth", "greenStarmetal", "kheferu", "orichalcum", "pandemicSilver", "purpleMournlode", "solarianTruesteel", "stygianIce", "zardazik"].includes(material)) return isMetallicWpn;
  if (material === "baatorianGreenSteel") {
    if (!isMetallicWpn) return false;
    const types = item.system?.damage?.base?.types;
    return types?.has?.("slashing") || types?.has?.("piercing") || types?.includes?.("slashing") || types?.includes?.("piercing");
  }
  if (material === "bloodMetal") return isMeleeWpn && !isWoodenWeapon(item);
  if (material === "flametouchedIron" || material === "thinaun") return item.type === "weapon";
  if (material === "githsilver") return item.type === "weapon" && (/longsword|espada larga/i.test(`${id} ${item.system?.type?.baseItem ?? ""} ${item.name ?? ""}`));
  if (material === "pearlsteel") return isMeleeWpn;
  if (material === "rimefireIce") return isWoodenWeapon(item);
  if (material === "serren") return isWoodenWeapon(item) || isAmmo;

  if (["arambarium", "astralDriftmetal", "blueIce", "chitin", "darkleaf", "dendritic", "elukianClay", "entropium", "firebrass", "fyrite", "riverine"].includes(material)) return isMedHvyNoHide;
  if (material === "blendedQuartz") return isShield || isMedHvyNoHide;
  if (material === "bluewood") return isMedHvyNoHide || isShield || item.type === "weapon";
  if (["bronzewood", "aurorum", "shadowstuff"].includes(material)) return item.type === "weapon" || isArmor || isShield;
  if (material === "deepCoral" || material === "hizagkuur") return item.type === "equipment" && cat === "heavy";
  if (["frystalline", "targath", "urdukar"].includes(material)) return isArmor;
  if (material === "livewood") return isArmor && !/chain|cota/i.test(`${id} ${item.name ?? ""}`);
  if (material === "susalianChainweave" || material === "ysgardianHeartwire") return item.type === "equipment" && ["medium", "heavy"].includes(cat);
  if (["densewood", "duskwood", "soarwood"].includes(material)) return isWoodenArmor(item) || isWoodenWeapon(item) || isWoodenShield(item);
  return false;
};

/** Obra maestra: cualquier arma, una vez; cuesta 4 veces su precio (queda en 5 veces). */
const canMasterwork = (item) => item?.type === "weapon" && !hasProp(item, "aaMasterwork");
const priceGp = (item) => { const p = item.system?.price ?? {}; return (Number(p.value) || 0) * (CP[p.denomination ?? "gp"] ?? 100) / 100; };

/** ¿De qué se puede hacer? (Un material por objeto; la obra maestra, además.) */
export function materialOptions(item) {
  if (!item) return [];
  const k = kindOf(item);
  let mats = [];
  if (!item.flags?.[MODULE_ID]?.material) {
    mats = Object.keys(COST).filter(m => {
      if (COST[m].special !== undefined) return supportsSpecialMaterial(item, m);
      if (supportsSpecialMaterial(item, m)) return true;
      return k && COST[m][k === "ammo" ? "weapon" : k] !== undefined;
    });
  }
  return canMasterwork(item) ? [...mats, "masterwork"] : mats;
}

const nameWith = (item, material, choice = null) => {
  const label = loc(`Material.${material}`).toLowerCase();
  const extra = material === "dragonhide" && choice ? ` · ${loc(`Damage.${choice}`).toLowerCase()}` : "";
  return `${item.name} (${label}${extra})`;
};

/** Coste en po de hacer el objeto de este material (munición: por cada 10 piezas, redondeando hacia arriba). */
export function materialCost(item, material) {
  if (material === "masterwork") return item?.type === "weapon" ? Math.round(priceGp(item) * 4 * 100) / 100 : null;
  if (COST[material]?.special !== undefined) return supportsSpecialMaterial(item, material) ? COST[material].special : null;
  if (material === "mithral" && supportsSpecialMaterial(item, "mithral")) return COST.mithral.armor;
  if (material === "azurite" && supportsSpecialMaterial(item, "azurite")) return COST.azurite[item.type === "weapon" ? "weapon" : "armor"];
  if (["fervidite", "glassSteel", "sarishanSteel", "temperedSarishan"].includes(material) && supportsSpecialMaterial(item, material)) return COST[material][item.type === "weapon" ? "weapon" : "armor"];
  const k = kindOf(item);
  if (supportsSpecialMaterial(item, material)) {
    const slot = (item.type === "weapon" || k === "ammo") ? "weapon" : "armor";
    const sp = COST[material]?.[slot] ?? COST[material]?.weapon ?? COST[material]?.armor;
    if (sp !== undefined) return k === "ammo" ? sp * Math.ceil((Number(item.system?.quantity) || 0) / 10) : sp;
  }
  const add = COST[material]?.[k === "ammo" ? "weapon" : k];
  if (add === undefined) return null;
  return k === "ammo" ? add * Math.ceil((Number(item.system?.quantity) || 0) / 10) : add;
}

export function findMaterialIngot(actor, material) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .find(i => i.flags?.[MODULE_ID]?.forMaterial === material && Number(i.system?.quantity) > 0) ?? null;
}

export function materialPlan(actor, item, material, pay = true, choice = null, useIngot = true) {
  if (!item) return { cost: 0, name: "", error: loc("Material.Err.kind") };
  const rawCost = materialCost(item, material);
  const ingotItem = (rawCost !== null && useIngot) ? findMaterialIngot(actor, material) : null;
  const ingotValue = ingotItem ? Number(ingotItem.system?.price?.value) || 0 : 0;
  const cost = rawCost === null ? 0 : ingotItem ? Math.max(0, Math.round((rawCost - ingotValue) * 100) / 100) : rawCost;
  const chosen = material === "dragonhide" ? (DRAGONHIDE_TYPES.includes(choice) ? choice : DRAGONHIDE_TYPES[2]) : null;
  const plan = { cost, ingotItem, ingotName: ingotItem?.name ?? null, choice: chosen, name: nameWith(item, material, chosen), error: null };
  if (rawCost === null) {
    const errKey = (material === "mithral" || material === "darksteel" || material === "dragonhide") ? "Material.Err.armor" : "Material.Err.kind";
    return { ...plan, error: loc(errKey) };
  }
  if (material === "masterwork") {
    if (!canMasterwork(item)) return { ...plan, error: loc("Material.Err.masterwork") };
  } else if (item.flags?.[MODULE_ID]?.material) {
    return { ...plan, error: loc("Material.Err.already", { material: loc(`Material.${item.flags[MODULE_ID].material}`) }) };
  }
  if (pay && purseCp(actor) < cost * 100) return { ...plan, error: loc("Enchant.Err.gold", { cost }) };
  return plan;
}

/** Convierte el objeto a su versión del material (sube el precio y aplica sus reglas). */
export async function applyMaterial(item, material, choice = null) {
  if (material === "masterwork") {
    if (!canMasterwork(item)) throw new Error(loc(item?.type === "weapon" ? "Material.Err.masterwork" : "Material.Err.kind"));
    const price = item.system?.price ?? { value: 0, denomination: "gp" };
    const orig = item.flags?.[MODULE_ID]?.materialOrig ?? {
      name: item.name, price: Number(price.value) || 0, weight: Number(item.system?.weight?.value) || 0,
      strength: item.system?.strength ?? null, stealthDis: item.system?.properties?.has?.("stealthDisadvantage") ?? false,
      hadFoc: item.system?.properties?.has?.("foc") ?? false
    };
    await item.update({
      "system.price.value": Math.round(Number(price.value) * 5 * 100) / 100,
      "system.properties": [...new Set([...(item.system?.properties ?? []), "aaMasterwork"])],
      [`flags.${MODULE_ID}.masterwork`]: true,
      [`flags.${MODULE_ID}.materialOrig`]: orig
    });
    return item;
  }
  const add = materialCost(item, material);
  if (add === null) {
    throw new Error(loc((material === "mithral" || material === "darksteel" || material === "dragonhide") ? "Material.Err.armor" : "Material.Err.kind"));
  }
  if (item.flags?.[MODULE_ID]?.material) throw new Error(loc("Material.Err.already", { material: loc(`Material.${item.flags[MODULE_ID].material}`) }));
  const k = kindOf(item);
  const per = k === "ammo" ? (COST[material]?.weapon ?? add) / 10 : (COST[material]?.special ?? COST[material]?.[k] ?? add);
  const price = item.system?.price ?? { value: 0, denomination: "gp" };
  const value = price.denomination === "gp" ? Number(price.value) + per : Number(price.value) + per * 100 / (CP[price.denomination] ?? 1);
  const props = new Set(item.system?.properties ?? []);
  const chosen = material === "dragonhide" ? (DRAGONHIDE_TYPES.includes(choice) ? choice : DRAGONHIDE_TYPES[2]) : null;
  const orig = item.flags?.[MODULE_ID]?.materialOrig ?? {
    name: item.name, price: Number(price.value) || 0, weight: Number(item.system?.weight?.value) || 0,
    strength: item.system?.strength ?? null, armorDex: item.system?.armor?.dex ?? null,
    stealthDis: props.has("stealthDisadvantage"), hadFoc: props.has("foc"), hadMgc: props.has("mgc")
  };
  const update = {
    "system.price.value": Math.round(value * 100) / 100,
    [`flags.${MODULE_ID}.material`]: material,
    [`flags.${MODULE_ID}.materialOrig`]: orig
  };
  if (chosen) update[`flags.${MODULE_ID}.materialChoice`] = chosen;
  if (MATERIAL_PROPS[material]) props.add(MATERIAL_PROPS[material]);
  if (material === "mithral" || material === "fervidite") { props.delete("stealthDisadvantage"); update["system.strength"] = null; }
  if (material === "glassSteel") {
    props.add("foc");
    if (item.system?.type?.value === "shield") update["system.weight.value"] = 3;
    else { const w = Number(item.system?.weight?.value); if (Number.isFinite(w) && w > 0) update["system.weight.value"] = Math.round(w * 50) / 100; }
  }
  if (material === "deepCrystal" || material === "flametouchedIron") props.add("foc");
  if (material === "githsilver" || material === "thinaun") props.add("mgc");
  if (material === "darkwood") {
    props.delete("hvy");
    const w = Number(item.system?.weight?.value);
    if (Number.isFinite(w) && w > 0) update["system.weight.value"] = Math.round(w * 50) / 100;
  }
  // Materials of the Realms: peso, sigilo, fuerza y destreza máxima
  const scaleW = (pct) => { const w = Number(item.system?.weight?.value); if (Number.isFinite(w) && w > 0) update["system.weight.value"] = Math.round(w * pct) / 100; };
  if (["bloodGlass", "bronzewood"].includes(material)) scaleW(90);
  if (["chitin", "entropium", "duskwood"].includes(material)) scaleW(75);
  if (["bluewood", "soarwood"].includes(material)) scaleW(50);
  if (material === "densewood") scaleW(150);
  if (["blueIce", "chitin", "entropium", "firebrass"].includes(material)) props.delete("stealthDisadvantage");
  if (material === "elukianClay") props.add("stealthDisadvantage");
  if (["entropium", "firebrass"].includes(material)) update["system.strength"] = null;
  if (material === "blueIce" && Number(item.system?.strength) > 0) update["system.strength"] = Math.max(0, Number(item.system.strength) - 2) || null;
  if (material === "darkleaf") {
    const curDex = item.system?.armor?.dex;
    if (curDex !== null && curDex !== undefined) update["system.armor.dex"] = Number(curDex) + 1;
    else if (item.system?.type?.value === "medium") update["system.armor.dex"] = 3;
  }
  update["system.properties"] = [...props];
  if (material === "dlarun") {
    update["system.activities.aaDlarunRes00000"] = {
      _id: "aaDlarunRes00000", type: "utility", name: loc("Build.Act.dlarunRes"),
      activation: { type: "reaction", value: 1, condition: "" },
      uses: { max: "1", spent: 0, recovery: [{ period: "sr", type: "recoverAll" }] }
    };
  }
  if (material === "feverIron") {
    update["system.activities.aaFeverRes000000"] = {
      _id: "aaFeverRes000000", type: "utility", name: loc("Build.Act.feverRes"),
      activation: { type: "reaction", value: 1, condition: "" },
      uses: { max: "1", spent: 0, recovery: [{ period: "sr", type: "recoverAll" }] }
    };
  }
  if (material === "purpleMournlode") {
    update["system.activities.aaMournlode00000"] = {
      _id: "aaMournlode00000", type: "utility", name: loc("Build.Act.purpleMournlode"),
      activation: { type: "bonus", value: 1, condition: "" },
      target: { affects: { type: "creature", count: "1" } }
    };
  }
  if (material === "zardazik") {
    update["system.activities.aaZardazik000000"] = {
      _id: "aaZardazik000000", type: "utility", name: loc("Build.Act.zardazikDraw"),
      activation: { type: "bonus", value: 1, condition: "" },
      target: { affects: { type: "self" } }
    };
  }
  if (material === "aurorum") {
    update["system.activities.aaAurorumMend000"] = {
      _id: "aaAurorumMend000", type: "utility", name: loc("Build.Act.aurorumMend"),
      activation: { type: "action", value: 1, condition: "" },
      target: { affects: { type: "self" } }
    };
  }
  await item.update(update);

  if (material === "darksteel" && item.createEmbeddedDocuments && !item.effects?.some?.(e => e.flags?.[MODULE_ID]?.darksteel)) {
    await item.createEmbeddedDocuments("ActiveEffect", [{
      name: loc("Material.darksteel"),
      img: "icons/commodities/stone/ore-chunk-black.webp",
      transfer: true,
      disabled: false,
      changes: [aeChange("system.traits.dr.value", "add", "lightning")],
      flags: { [MODULE_ID]: { darksteel: true } }
    }]);
  }
  if (material === "azurite" && k === "armor" && item.createEmbeddedDocuments && !item.effects?.some?.(e => e.flags?.[MODULE_ID]?.azurite)) {
    await item.createEmbeddedDocuments("ActiveEffect", [{
      name: loc("Material.azurite"),
      img: "icons/commodities/gems/gem-faceted-blue.webp",
      transfer: true,
      disabled: false,
      changes: [aeChange("flags.ac5e.advantage.save.all", "override", "isSpell || item?.type === 'spell'")],
      flags: { [MODULE_ID]: { azurite: true } }
    }]);
  }
  if (material === "dragonhide" && chosen && item.createEmbeddedDocuments && !item.effects?.some?.(e => e.flags?.[MODULE_ID]?.dragonhide)) {
    await item.createEmbeddedDocuments("ActiveEffect", [{
      name: `${loc("Material.dragonhide")} (${loc(`Damage.${chosen}`)})`,
      img: "icons/equipment/chest/breastplate-scale-grey.webp",
      transfer: true,
      disabled: false,
      changes: [aeChange("system.traits.dr.value", "add", chosen)],
      flags: { [MODULE_ID]: { dragonhide: true, choice: chosen } }
    }]);
  }
  const MOTR_AC = new Set(["darkleaf", "deepCoral", "dendritic", "elukianClay", "entropium", "fyrite", "hizagkuur", "livewood", "susalianChainweave"]);
  const motrChanges = [];
  if (MOTR_AC.has(material) || (material === "duskwood" && (k === "armor" || item.system?.type?.value === "shield"))) {
    motrChanges.push(aeChange("system.attributes.ac.bonus", "add", "+1"));
  }
  if (material === "arambarium") {
    for (const d of ["acid", "cold", "fire"]) motrChanges.push(aeChange("system.traits.dr.value", "add", d));
  }
  if (material === "fyrite") motrChanges.push(aeChange("system.traits.dr.value", "add", "cold"));
  if (material === "livewood") motrChanges.push(aeChange("system.traits.dr.value", "add", "fire"));
  if (material === "riverine") {
    motrChanges.push(aeChange("system.traits.dr.value", "add", "fire"));
    motrChanges.push(aeChange("system.traits.dr.value", "add", "force"));
  }
  if (material === "targath") {
    motrChanges.push(aeChange("system.traits.dr.value", "add", "poison"));
    motrChanges.push(aeChange("flags.ac5e.advantage.save.all", "override", "statuses?.poisoned || item?.system?.type?.value === 'poison'"));
  }
  if (material === "shadowstuff") motrChanges.push(aeChange("flags.ac5e.advantage.skill.ste", "override", "dimLight || darkness"));
  if (material === "calomel") motrChanges.push(aeChange("flags.ac5e.disadvantage.skill.ste", "override", "brightLight"));
  if (material === "flametouchedIron" || material === "purpleMournlode") {
    motrChanges.push(aeChange("system.rolls.attack.msak.bonus", "add", "+1"));
    motrChanges.push(aeChange("system.rolls.attack.rsak.bonus", "add", "+1"));
  }
  if (material === "astralDriftmetal") {
    motrChanges.push(aeChange("flags.ac5e.advantage.save.cha", "override", "/possess|posesi[oó]n/i.test(activity?.name ?? item?.name ?? '')"));
  }
  if (material === "elukianClay") {
    motrChanges.push(aeChange("flags.midi-qol.DR.all", "add", "1"));
  }
  if (material === "soarwood" && (k === "armor" || item.system?.type?.value === "shield")) {
    motrChanges.push(aeChange("flags.ac5e.advantage.skill.ath", "override", "/swim|nadar/i.test(activity?.name ?? '')"));
  }
  if (material === "urdukar") {
    motrChanges.push(aeChange("flags.ac5e.advantage.save.wis", "override", "/scry|escudriñ/i.test(activity?.name ?? item?.name ?? '')"));
  }
  if (motrChanges.length && item.createEmbeddedDocuments && !item.effects?.some?.(e => e.flags?.[MODULE_ID]?.motrEffect === material)) {
    await item.createEmbeddedDocuments("ActiveEffect", [{
      name: loc(`Material.${material}`),
      img: item.img || "icons/commodities/metal/ingot-stamped-bronze.webp",
      transfer: true,
      disabled: false,
      changes: motrChanges,
      flags: { [MODULE_ID]: { motrEffect: material } }
    }]);
  }
  await syncWeaponBane(item).catch(() => {});
  return item;
}

/** Retira el material especial o la calidad de obra maestra de un objeto. */
export async function removeMaterial(item) {
  if (!item) return item;
  const f = item.flags?.[MODULE_ID] ?? {};
  const m = f.material;
  const isMw = !!f.masterwork;
  if (!m && !isMw) return item;

  const orig = f.materialOrig ?? null;
  const props = new Set(item.system?.properties ?? []);
  if (m && MATERIAL_PROPS[m]) props.delete(MATERIAL_PROPS[m]);
  if ((m === "deepCrystal" || m === "flametouchedIron") && !orig?.hadFoc && !props.has("aaDecorated")) props.delete("foc");
  if ((m === "githsilver" || m === "thinaun") && !orig?.hadMgc) props.delete("mgc");
  if (["mithral", "fervidite", "blueIce", "chitin", "entropium", "firebrass"].includes(m) && orig?.stealthDis) props.add("stealthDisadvantage");
  if (m === "elukianClay" && !orig?.stealthDis) props.delete("stealthDisadvantage");
  if (m === "glassSteel" && !orig?.hadFoc && !props.has("aaDecorated")) props.delete("foc");
  if (m === "darkwood") props.delete("hvy");
  if (isMw) props.delete("aaMasterwork");

  const update = { "system.properties": [...props] };
  unsetPath(update, `flags.${MODULE_ID}.material`);
  unsetPath(update, `flags.${MODULE_ID}.materialChoice`);
  unsetPath(update, `flags.${MODULE_ID}.masterwork`);
  unsetPath(update, `flags.${MODULE_ID}.materialOrig`);
  for (const aid of ["aaDlarunRes00000", "aaFeverRes000000", "aaMournlode00000", "aaZardazik000000", "aaAurorumMend000"]) {
    if (item.system?.activities?.[aid]) unsetPath(update, `system.activities.${aid}`);
  }
  if (orig) {
    if (orig.name && /\s*\[[^\]]*\]\s*$/.test(String(item.name ?? ""))) update.name = orig.name;
    if (Number.isFinite(orig.price)) update["system.price.value"] = orig.price;
    if (Number.isFinite(orig.weight) && orig.weight > 0) update["system.weight.value"] = orig.weight;
    if (kindOf(item) === "armor") { update["system.strength"] = orig.strength ?? null; if (m === "darkleaf") update["system.armor.dex"] = orig.armorDex ?? null; }
  } else {
    const cleanName = String(item.name ?? "")
      .replace(/\s*\[[^\]]*\]\s*$/, "")
      .trim();
    if (cleanName) update.name = cleanName;
  }
  await item.update(update);

  const effIds = (item.effects ?? []).filter(e => e.flags?.[MODULE_ID]?.darksteel || e.flags?.[MODULE_ID]?.azurite || e.flags?.[MODULE_ID]?.dragonhide || e.flags?.[MODULE_ID]?.motrEffect).map(e => e.id);
  if (effIds.length && item.deleteEmbeddedDocuments) await item.deleteEmbeddedDocuments("ActiveEffect", effIds);
  await syncWeaponBane(item).catch(() => {});
  return item;
}
