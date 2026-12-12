/**
 * Regla opcional del PDF: en mundos donde las armas de fuego son comunes, cuestan la centésima parte y hacen un dado
 * de daño más en vez de sumar el modificador (lo del daño, en el motor). El precio se cambia al crear el objeto, una vez.
 */
import { MODULE_ID } from "./constants.mjs";
import { getSetting } from "./settings.mjs";

export function onPreCreateItem(doc) {
  if (!getSetting("firearmsCommon") || doc.pack) return; // en los compendios, el precio del PDF
  const f = doc.flags?.[MODULE_ID];
  if (!f?.id || f.cheap) return;
  const props = doc.system?.properties ?? [];
  if (!(props.includes?.("aaBlackpowder") || props.has?.("aaBlackpowder"))) return;
  const price = doc.system.price ?? {};
  doc.updateSource({ "system.price.value": Math.round((Number(price.value) || 0)) / 100, [`flags.${MODULE_ID}.cheap`]: true });
}

export function registerFirearms() { Hooks.on("preCreateItem", (doc) => { try { onPreCreateItem(doc); } catch (err) { console.warn(`${MODULE_ID} | armas de fuego`, err); } }); }
