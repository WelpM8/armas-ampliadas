/**
 * Constantes compartidas del pilar de Herbolario, Forrajeo y Botica
 * dentro de Armería y Botica Ampliadas (id técnico preservado: "armas-ampliadas").
 */
export const MODULE_ID = "armas-ampliadas";
export const LEGACY_HYA_ID = "herbolario-y-alquimia";
export const MODULE_PATH = `modules/${MODULE_ID}`;
export const PACK_ITEMS = `${MODULE_ID}.objetos`;
export const PACK_BOTICA_MANUAL = `${MODULE_ID}.manual`;

/** Traduce una clave bajo `EXP.*` o `HYA.*` (reutiliza las traducciones existentes de herbolario). */
export const loc = (key, data) => {
  const full = key.startsWith("EXP.") || key.startsWith("HYA.") || key.startsWith("AA.") ? key : `EXP.${key}`;
  if (globalThis.game?.i18n?.format && data) return game.i18n.format(full, data);
  return globalThis.game?.i18n?.localize?.(full) ?? full;
};

export const log = (...args) => console.log(`${MODULE_ID} | herbolario |`, ...args);
export const logError = (...args) => console.error(`${MODULE_ID} | herbolario |`, ...args);

export const PHASE = Object.freeze({ IDLE: "idle", TRAVEL: "travel", CAMP: "camp", NIGHT: "night" });
