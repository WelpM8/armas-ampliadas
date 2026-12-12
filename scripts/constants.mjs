/** Identificadores y utilidades compartidas de Armas y Armaduras Ampliadas. */
export const MODULE_ID = "armas-ampliadas";
export const VERSION = "1.57.0";

/** Texto traducido (claves bajo `AA.`). */
export const loc = (key, data) => data ? game.i18n.format(`AA.${key}`, data) : game.i18n.localize(`AA.${key}`);

/** Texto escapado para HTML. */
export const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
