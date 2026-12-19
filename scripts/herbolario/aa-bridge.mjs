/**
 * Puente de catálogo para Armas y Armaduras Ampliadas (opcional):
 * Expone las hierbas de Hamund, ingredientes y pociones de Medica Plantarum,
 * remedios de Medicina Herbal, pociones y remedios para el Generador de Botín y Tiendas.
 */
import { loc } from "./constants.mjs";
import { getDCMod } from "./settings.mjs";
import { HAMUND_HERBS, HERBS_BY_ID, herbIconFor, herbItemData } from "./data/hamund-herbs.mjs";
import { HERBAL_MEDICINE_ITEMS, HM_BY_ID, hmItemData } from "./data/herbal-medicine.mjs";
import { MP_INGREDIENTS, MP_ING_BY_ID, MP_RECIPES, MP_REC_BY_ID, mpIngredientItemData, mpPotionItemData } from "./data/medica-plantarum.mjs";
import { EXPEDITION_POTIONS, potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData } from "./data/remedies.mjs";
import { AMETHYST_FLORA_BY_ID, AMETHYST_FLORA_HERBS, adFloraItemData } from "./data/amethyst-dragon-flora.mjs";

const MP_RARITY_COST = { common: 25, uncommon: 75, rare: 200, veryRare: 500, legendary: 1500 };

let _cacheLang = null;
let _cacheList = null;

/** Devuelve el catálogo unificado de objetos botánicos y alquímicos de Herbolario y Alquimia. */
export function catalogEntries() {
  const lang = globalThis.game?.i18n?.lang ?? "es";
  if (_cacheList && _cacheLang === lang) return _cacheList;

  const out = [];

  for (const h of HAMUND_HERBS) {
    out.push({
      id: `hya_herb_${h.id}`,
      rawId: h.id,
      source: "herbolario",
      chultKind: "herb",
      book: "hamund",
      cat: "herbs",
      es: h.name,
      en: h.en || h.name,
      rarity: h.rarity || "common",
      cost: Math.max(1, Number(h.price) || 1),
      env: h.env || "forest",
      tags: Array.isArray(h.tags) ? [...h.tags] : [],
      img: herbIconFor(h)
    });
  }

  for (const hm of HERBAL_MEDICINE_ITEMS) {
    const cost = Math.max(1, Number(hm.price) || 10);
    out.push({
      id: `hya_hm_${hm.id}`,
      rawId: hm.id,
      source: "herbolario",
      chultKind: "herbalMed",
      book: "herbalMedicine",
      cat: "potions",
      es: hm.name,
      en: hm.enName || hm.name,
      rarity: cost >= 150 ? "rare" : cost >= 30 ? "uncommon" : "common",
      cost,
      tags: ["herbal", hm.ingested ? "ingested" : "topical"],
      img: hm.img || "icons/svg/regen.svg"
    });
  }

  for (const ing of MP_INGREDIENTS) {
    out.push({
      id: `hya_mp_ing_${ing.id}`,
      rawId: ing.id,
      source: "herbolario",
      chultKind: "mpIngredient",
      book: "medicaPlantarum",
      cat: "herbs",
      es: ing.name,
      en: ing.en || ing.name,
      rarity: "common",
      cost: 2,
      biomes: ing.biomes && typeof ing.biomes === "object" ? Object.keys(ing.biomes) : [],
      tags: ["medicaPlantarum", ...(ing.dmg ? [ing.dmg] : [])],
      img: ing.img || "icons/svg/oak.svg"
    });
  }

  for (const rec of MP_RECIPES) {
    const rarity = rec.rarity || "common";
    out.push({
      id: `hya_mp_pot_${rec.id}`,
      rawId: rec.id,
      source: "herbolario",
      chultKind: "mpPotion",
      book: "medicaPlantarum",
      cat: "potions",
      es: rec.name,
      en: rec.en || rec.name,
      rarity,
      cost: MP_RARITY_COST[rarity] ?? 25,
      tags: ["medicaPlantarum", ...(rec.standard ? ["standard"] : [])],
      img: rec.img || "icons/svg/regen.svg"
    });
  }

  for (const p of Object.values(EXPEDITION_POTIONS)) {
    const label = loc(`Potion.${p.key}.name`);
    const safeName = label && label !== `EXP.Potion.${p.key}.name` ? label : p.key;
    out.push({
      id: `hya_pot_${p.key}`,
      rawId: p.key,
      source: "herbolario",
      chultKind: "expPotion",
      book: "herbolarioAlquimia",
      cat: "potions",
      es: safeName,
      en: safeName,
      rarity: p.rarity || "common",
      cost: Math.max(1, Number(p.price) || 25),
      tags: ["expedition", p.kind],
      img: p.img || "icons/svg/regen.svg"
    });
  }

  for (const [disease, r] of Object.entries(REMEDIES)) {
    const label = loc(`Remedy.${r.key}.name`);
    const safeName = label && label !== `EXP.Remedy.${r.key}.name` ? label : r.key;
    out.push({
      id: `hya_rem_${disease}`,
      rawId: disease,
      source: "herbolario",
      chultKind: "remedy",
      book: "herbolarioAlquimia",
      cat: "potions",
      es: safeName,
      en: safeName,
      rarity: "common",
      cost: Math.max(1, Number(r.price) || 10),
      tags: ["expedition", "remedy"],
      img: r.img || "icons/svg/regen.svg"
    });
  }


  for (const af of AMETHYST_FLORA_HERBS) {
    out.push({
      id: `hya_adflora_${af.id}`,
      rawId: af.id,
      source: "herbolario",
      chultKind: "herb",
      book: "amethystDragon",
      cat: "herbs",
      es: af.name,
      en: af.en || af.name,
      rarity: af.rarity || "common",
      cost: Math.max(1, Number(af.price) || 1),
      env: af.env || "forest",
      tags: Array.isArray(af.tags) ? [...af.tags] : [],
      img: af.img || "icons/svg/oak.svg"
    });
  }

  _cacheLang = lang;
  _cacheList = Object.freeze(out);
  return _cacheList;
}

/** Construye los datos completos de ítem Foundry dnd5e 6.1+ para cualquier entrada del catálogo. */
export function buildCatalogItem(id, qty = 1, { dcMod = null } = {}) {
  const mod = dcMod ?? getDCMod();
  const q = Math.max(1, Number(qty) || 1);
  if (!id || typeof id !== "string") return null;

  if (id.startsWith("hya_adflora_")) {
    const raw = id.slice(12);
    return AMETHYST_FLORA_BY_ID[raw] ? adFloraItemData(raw, q) : null;
  }
  if (id.startsWith("hya_herb_")) {
    const raw = id.slice(9);
    return HERBS_BY_ID[raw] ? herbItemData(raw, q) : null;
  }
  if (id.startsWith("hya_hm_")) {
    const raw = id.slice(7);
    if (!HM_BY_ID[raw]) return null;
    const base = HM_BY_ID[raw];
    const customDC = base.dc ? Math.max(1, base.dc + mod) : null;
    return hmItemData(raw, q, { customDC });
  }
  if (id.startsWith("hya_mp_ing_")) {
    const raw = id.slice(11);
    return MP_ING_BY_ID[raw] ? mpIngredientItemData(raw, q) : null;
  }
  if (id.startsWith("hya_mp_pot_")) {
    const raw = id.slice(11);
    return MP_REC_BY_ID[raw] ? mpPotionItemData(raw, q, { dcMod: mod }) : null;
  }
  if (id.startsWith("hya_pot_")) {
    const raw = id.slice(8);
    return EXPEDITION_POTIONS[raw] ? potionItemData(raw, q) : null;
  }
  if (id.startsWith("hya_rem_")) {
    const raw = id.slice(8);
    return REMEDIES[raw] ? remedyItemData(raw, q) : null;
  }
  return null;
}
