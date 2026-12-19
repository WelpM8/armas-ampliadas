/**
 * Ajustes universales y modulares de Herbolario y Alquimia.
 */
import { MODULE_ID } from "./constants.mjs";

export const SETTINGS_DEFAULTS = Object.freeze({
  defaultBiome: "forest",
  dcModifier: 0,
  pickDC: 25,
  toxicityBaseDC: 10,
  useToxicity: true,
  mpCommonDC: 5,
  mpUncommonDC: 11,
  mpRareDC: 18,
  unifiedForage: true,
  requireHerbIdentification: true,
  autoSyncItems: true,
  lastSeenVersion: ""
});

export function getSetting(key) {
  try {
    return game.settings.get(MODULE_ID, key);
  } catch {
    return SETTINGS_DEFAULTS[key];
  }
}

export async function setSetting(key, value) {
  return game.settings.set(MODULE_ID, key, value);
}

const num = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export function getDCMod() {
  return Math.round(num(getSetting("dcModifier"), 0));
}

export function getPickDC() {
  return Math.max(1, Math.round(num(getSetting("pickDC"), 25)) + getDCMod());
}

export function getToxicityBaseDC() {
  return Math.max(1, Math.round(num(getSetting("toxicityBaseDC"), 10)));
}

export function isToxicityEnabled() {
  return getSetting("useToxicity") !== false;
}

export function isUnifiedForage() {
  return getSetting("unifiedForage") !== false;
}

export function getMpDCs() {
  const mod = getDCMod();
  return {
    common: Math.max(1, Math.round(num(getSetting("mpCommonDC"), 5)) + mod),
    uncommon: Math.max(1, Math.round(num(getSetting("mpUncommonDC"), 11)) + mod),
    rare: Math.max(1, Math.round(num(getSetting("mpRareDC"), 18)) + mod)
  };
}

export function getRules() {
  const dcMod = getDCMod();
  const useToxicity = isToxicityEnabled();
  return {
    dcMod,
    pickDC: getPickDC(),
    toxicityBaseDC: getToxicityBaseDC(),
    useToxicity,
    mpDCs: getMpDCs(),
    extras: { hamundToxicity: useToxicity }
  };
}

export function registerSettings() {
  game.settings.register(MODULE_ID, "defaultBiome", {
    name: "Bioma por defecto",
    hint: "Bioma inicial al abrir el Herbolario (p. ej., «Barovia», «Bosque» o «Pantano»).",
    scope: "world",
    config: true,
    type: String,
    choices: {
      barovia: "Barovia (Curse of Strahd)",
      forest: "Bosque",
      swamp: "Pantano",
      mountain: "Montaña",
      arctic: "Ártico / Alpino",
      grassland: "Llanura / Pradera",
      coastal: "Costa",
      desert: "Desierto",
      underdark: "Infraoscuridad / Subterráneo",
      urban: "Urbano"
    },
    default: "forest"
  });

  game.settings.register(MODULE_ID, "dcModifier", {
    name: "Modificador global de CDs",
    hint: "Se suma a todas las CDs del módulo: recolección dirigida, toxicidad, adicción, venenos y forrajeo botánico (0 = estándar).",
    scope: "world",
    config: true,
    type: Number,
    range: { min: -5, max: 10, step: 1 },
    default: 0
  });

  game.settings.register(MODULE_ID, "pickDC", {
    name: "CD base de recolección dirigida (Picking)",
    hint: "CD base de Sabiduría (Supervivencia) para buscar una hierba concreta durante 8 horas (por defecto 25 según Hamund).",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 5, max: 40, step: 1 },
    default: 25
  });

  game.settings.register(MODULE_ID, "useToxicity", {
    name: "Activar toxicidad diaria",
    hint: "Si está activo, usar otra hierba estando bajo el efecto de una anterior exige una salvación de Constitución.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "toxicityBaseDC", {
    name: "CD base de toxicidad",
    hint: "CD inicial de la salvación de Constitución (se suma +5 por cada hierba consumida ese día más el modificador global).",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 1, max: 30, step: 1 },
    default: 10
  });

  game.settings.register(MODULE_ID, "mpCommonDC", {
    name: "Medica Plantarum · CD base común",
    hint: "Resultado mínimo de Inteligencia (Naturaleza) para encontrar ingredientes comunes (por defecto 5).",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 1, max: 30, step: 1 },
    default: 5
  });

  game.settings.register(MODULE_ID, "mpUncommonDC", {
    name: "Medica Plantarum · CD base poco común",
    hint: "Resultado mínimo de Inteligencia (Naturaleza) para encontrar ingredientes poco comunes (por defecto 11).",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 1, max: 30, step: 1 },
    default: 11
  });

  game.settings.register(MODULE_ID, "mpRareDC", {
    name: "Medica Plantarum · CD base rara",
    hint: "Resultado mínimo de Inteligencia (Naturaleza) para encontrar ingredientes raros (por defecto 18).",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 1, max: 35, step: 1 },
    default: 18
  });

  game.settings.register(MODULE_ID, "unifiedForage", {
    name: "Forrajeo unificado (todo en una tirada)",
    hint: "Al pulsar Forrajear, una sola tirada entrega hierbas de Hamund, hierbas medicinales e ingredientes de Medica Plantarum según el bioma y las CDs configuradas.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "requireHerbIdentification", {
    name: "Identificar hierbas en descansos",
    hint: "Las hierbas forrajeadas o halladas llegan sin identificar hasta examinarlas como actividad ligera (1 intento en descanso corto, 3 en descanso largo) con Naturaleza o Supervivencia.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "autoSyncItems", {
    name: "Sincronizar compendios al iniciar",
    hint: "Mantiene actualizados los compendios de objetos (450 entradas) y manual para el DJ.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "lastSeenVersion", {
    scope: "world",
    config: false,
    type: String,
    default: ""
  });
}
