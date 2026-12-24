/**
 * Refresca las fichas del Herbolario que ya están en el mundo y en los personajes (hierbas de Hamund, flora y
 * herbolario de Amethyst Dragon, Herbal Medicine, Medica Plantarum, dotes, conjuros, útiles, pociones y remedios):
 * pone el nombre, la descripción, las acciones y los efectos de la ficha al día, en el idioma actual de Foundry.
 *  - Toca `name`, `system.description.value`, `system.activities` y los efectos propios del objeto (p. ej. el estado
 *    que un veneno aplica a su víctima), y le pone dosis si no tenía. Cantidad, cargas, lo gastado e identificación quedan como estaban; de cada
 *    acción se conservan sus usos propios. Las acciones o efectos que haya añadido el DJ no se borran.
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

/** ¿`a` (lo que construye el módulo) está contenido en `b` (lo que tiene el objeto)? Ignora lo que añade el esquema. */
function subsetEqual(a, b) {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => subsetEqual(x, b[i]));
  if (a && typeof a === "object") return !!b && typeof b === "object" && Object.keys(a).every(k => subsetEqual(a[k], b[k]));
  return a === b || (a == null && b == null) || (a === "" && b == null);
}

const plain = (item) => (typeof item?.toObject === "function" ? item.toObject() : item) ?? {};

/** Acciones al día (conservando los usos propios de cada acción), o null si ya lo están. */
function activitiesPatch(item, now) {
  const built = now.system?.activities;
  if (!built || !Object.keys(built).length) return null;
  const cur = plain(item).system?.activities ?? {};
  const out = {};
  let changed = false;
  for (const [id, act] of Object.entries(built)) {
    const merged = cur[id]?.uses ? { ...act, uses: cur[id].uses } : act;
    if (!subsetEqual(merged, cur[id])) changed = true;
    out[id] = merged;
  }
  return changed ? out : null;
}

/** Dosis que faltaban (la flora y las bebidas de Amethyst Dragon no se gastaban) y el envase vacío que no se iba. Lo ya gastado se respeta. */
function usesPatch(item, now) {
  const built = now.system?.uses, cur = plain(item).system?.uses ?? {};
  if (!built?.max) return {};
  return { ...(cur.max ? {} : { "system.uses.max": built.max }), ...(built.autoDestroy && !cur.autoDestroy ? { "system.uses.autoDestroy": true } : {}) };
}

/** Efectos de la ficha que faltan o han cambiado ({ create, update }). */
export function herbalRefreshEffects(item) {
  const build = herbalBuilder(item);
  if (!build || unidentified(item)) return { create: [], update: [] };
  const wanted = build()?.effects ?? [];
  const have = new Map((plain(item).effects ?? []).map(e => [e._id, e]));
  const create = [], update = [];
  for (const ef of wanted) {
    const cur = have.get(ef._id);
    if (!cur) create.push(ef);
    else if (!subsetEqual(ef, cur)) update.push(ef);
  }
  return { create, update };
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
  const acts = activitiesPatch(item, now);
  if (acts) patch["system.activities"] = acts;
  Object.assign(patch, usesPatch(item, now));
  return patch;
}

const all = (c) => [...(c?.contents ?? c ?? [])];

/** Refresca todas las fichas del Herbolario del mundo y de los personajes. */
export async function refreshHerbalItems({ dryRun = false, texts = true } = {}) {
  let inspected = 0;
  let updated = 0;
  const one = async (item) => {
    if (!herbalBuilder(item)) return;
    inspected++;
    const patch = herbalRefreshPatch(item);
    // `texts: false` (al actualizar el módulo): solo lo que hace, sin tocar nombre ni descripción.
    if (!texts) { delete patch.name; delete patch["system.description.value"]; }
    const fx = herbalRefreshEffects(item);
    if (!Object.keys(patch).length && !fx.create.length && !fx.update.length) return;
    updated++;
    if (dryRun) return;
    if (fx.create.length && item.createEmbeddedDocuments) await item.createEmbeddedDocuments("ActiveEffect", fx.create, { keepId: true });
    if (fx.update.length && item.updateEmbeddedDocuments) await item.updateEmbeddedDocuments("ActiveEffect", fx.update);
    if (Object.keys(patch).length && item.update) await item.update(patch);
  };
  for (const item of all(globalThis.game?.items)) await one(item);
  for (const actor of all(globalThis.game?.actors)) for (const item of all(actor.items)) await one(item);
  return { inspected, updated, dryRun };
}
