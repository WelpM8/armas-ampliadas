/**
 * Refresca las fichas del Herbolario que ya están en el mundo y en los personajes (hierbas de Hamund, flora y
 * herbolario de Amethyst Dragon, Herbal Medicine, Medica Plantarum, dotes, conjuros, útiles, pociones y remedios):
 * pone el nombre y la descripción en el idioma actual de Foundry, con los textos de esta versión.
 *  - Solo toca `name` y `system.description.value`: cantidad, cargas, usos e identificación quedan como estaban.
 *  - El nombre solo cambia si es uno de los del módulo (en español o en inglés); uno puesto a mano se respeta.
 *  - Las hierbas sin identificar no se tocan (su nombre y su texto son el aviso de «sin identificar»).
 *  - Se conservan los bloques propios del DJ (`aa-lore`, `aa-brands-block`).
 */
import { MODULE_ID } from "./constants.mjs";
import { withLang } from "./i18n.mjs";
import { herbItemData } from "./data/hamund-herbs.mjs";
import { adFloraItemData } from "./data/amethyst-dragon-flora.mjs";
import { AD_HERB_ITEMS, ad_herbItemData } from "./data/amethyst-dragon-herbalism.mjs";
import { HM_BY_ID, hmCoreExtraDocs, hmItemData } from "./data/herbal-medicine.mjs";
import { MP_ING_BY_ID, MP_REC_BY_ID, mpIngredientItemData, mpPotionItemData } from "./data/medica-plantarum.mjs";
import { hamundExtraDocs } from "./data/hamund-extras.mjs";
import { EXPEDITION_POTIONS, potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData } from "./data/remedies.mjs";
import { herbalToolsDocs } from "./items-pack.mjs";

const AD_BY_ID = new Map(AD_HERB_ITEMS.map(e => [e.id, e]));
const byFlag = (docs, key, value) => docs.find(d => d.flags?.[MODULE_ID]?.[key] === value) ?? null;

/** Constructor de la ficha actual de un objeto del Herbolario, o null si el objeto no es del Herbolario. */
export function herbalBuilder(item) {
  const f = item?.flags?.[MODULE_ID];
  if (!f) return null;
  if (f.hamundHerb) {
    const id = f.hamundHerb;
    if (String(id).startsWith("ad_")) return () => adFloraItemData(id);
    return () => herbItemData(id, 1, { tincture: !!f.tincture });
  }
  if (f.herbalMed && HM_BY_ID[f.herbalMed]) {
    const dc = Number(item.system?.activities?.expHmSave0000001?.save?.dc?.formula) || null;
    return () => hmItemData(f.herbalMed, 1, { customDC: dc });
  }
  if (f.mpIngredient && MP_ING_BY_ID[f.mpIngredient]) return () => mpIngredientItemData(f.mpIngredient);
  if (f.mpPotion && MP_REC_BY_ID[f.mpPotion]) {
    const base = MP_REC_BY_ID[f.mpPotion].saveDC;
    const dcMod = base && f.saveDC ? Number(f.saveDC) - base : 0;
    return () => mpPotionItemData(f.mpPotion, 1, { dcMod });
  }
  if (f.adId && AD_BY_ID.has(f.adId)) return () => ad_herbItemData(AD_BY_ID.get(f.adId), MODULE_ID);
  if (f.hamundExtra) return () => byFlag(hamundExtraDocs(), "hamundExtra", f.hamundExtra);
  if (f.herbalMedExtra) return () => byFlag(hmCoreExtraDocs(), "herbalMedExtra", f.herbalMedExtra);
  if (f.herbalTool) return () => byFlag(herbalToolsDocs(), "herbalTool", f.herbalTool);
  if (f.potion && EXPEDITION_POTIONS[f.potion]) return () => potionItemData(f.potion);
  if (f.remedy && REMEDIES[f.remedy]) return () => remedyItemData(f.remedy);
  return null;
}

const unidentified = (item) => item?.flags?.[MODULE_ID]?.identified === false || item?.system?.identified === false;

function keepCustomBlocks(next, cur) {
  let out = String(next ?? "");
  const blocks = [
    ...(String(cur ?? "").match(/<div\s+class="aa-brands-block"[\s\S]*?<\/div>/gi) ?? []),
    ...(String(cur ?? "").match(/<blockquote\s+class="aa-lore"[\s\S]*?<\/blockquote>/gi) ?? [])
  ];
  for (const b of blocks) if (!out.includes(b)) out += b;
  return out;
}

/** Cambios que necesita un objeto ({} si ya está al día o no es del Herbolario). */
export function herbalRefreshPatch(item) {
  const build = herbalBuilder(item);
  if (!build || unidentified(item)) return {};
  const now = build();
  if (!now) return {};
  const patch = {};
  const names = new Set([now.name, withLang("es", build)?.name, withLang("en", build)?.name].filter(Boolean));
  if (item.name !== now.name && names.has(item.name)) patch.name = now.name;
  const cur = String(item.system?.description?.value ?? "");
  const next = keepCustomBlocks(now.system?.description?.value ?? "", cur);
  if (next && next !== cur) patch["system.description.value"] = next;
  return patch;
}

const all = (c) => [...(c?.contents ?? c ?? [])];

/** Refresca todas las fichas del Herbolario del mundo y de los personajes. */
export async function refreshHerbalItems({ dryRun = false } = {}) {
  let inspected = 0;
  let updated = 0;
  const one = async (item) => {
    if (!herbalBuilder(item)) return;
    inspected++;
    const patch = herbalRefreshPatch(item);
    if (!Object.keys(patch).length) return;
    updated++;
    if (!dryRun && item.update) await item.update(patch);
  };
  for (const item of all(globalThis.game?.items)) await one(item);
  for (const actor of all(globalThis.game?.actors)) for (const item of all(actor.items)) await one(item);
  return { inspected, updated, dryRun };
}
