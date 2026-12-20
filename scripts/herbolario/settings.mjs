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
    name: "AA.Herbal.Setting.defaultBiome.Name",
    hint: "AA.Herbal.Setting.defaultBiome.Hint",
    scope: "world",
    config: true,
    type: String,
    choices: {
      barovia: "AA.Herbal.Biome.barovia",
      forest: "AA.Herbal.Biome.forest",
      swamp: "AA.Herbal.Biome.swamp",
      mountain: "AA.Herbal.Biome.mountain",
      arctic: "AA.Herbal.Biome.arctic",
      grassland: "AA.Herbal.Biome.grassland",
      coastal: "AA.Herbal.Biome.coastal",
      desert: "AA.Herbal.Biome.desert",
      underdark: "AA.Herbal.Biome.underdark",
      urban: "AA.Herbal.Biome.urban"
    },
    default: "forest"
  });

  game.settings.register(MODULE_ID, "dcModifier", {
    name: "AA.Herbal.Setting.dcModifier.Name",
    hint: "AA.Herbal.Setting.dcModifier.Hint",
    scope: "world",
    config: true,
    type: Number,
    range: { min: -5, max: 10, step: 1 },
    default: 0
  });

  game.settings.register(MODULE_ID, "pickDC", {
    name: "AA.Herbal.Setting.pickDC.Name",
    hint: "AA.Herbal.Setting.pickDC.Hint",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 5, max: 40, step: 1 },
    default: 25
  });

  game.settings.register(MODULE_ID, "useToxicity", {
    name: "AA.Herbal.Setting.useToxicity.Name",
    hint: "AA.Herbal.Setting.useToxicity.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "toxicityBaseDC", {
    name: "AA.Herbal.Setting.toxicityBaseDC.Name",
    hint: "AA.Herbal.Setting.toxicityBaseDC.Hint",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 1, max: 30, step: 1 },
    default: 10
  });

  game.settings.register(MODULE_ID, "mpCommonDC", {
    name: "AA.Herbal.Setting.mpCommonDC.Name",
    hint: "AA.Herbal.Setting.mpCommonDC.Hint",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 1, max: 30, step: 1 },
    default: 5
  });

  game.settings.register(MODULE_ID, "mpUncommonDC", {
    name: "AA.Herbal.Setting.mpUncommonDC.Name",
    hint: "AA.Herbal.Setting.mpUncommonDC.Hint",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 1, max: 30, step: 1 },
    default: 11
  });

  game.settings.register(MODULE_ID, "mpRareDC", {
    name: "AA.Herbal.Setting.mpRareDC.Name",
    hint: "AA.Herbal.Setting.mpRareDC.Hint",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 1, max: 35, step: 1 },
    default: 18
  });

  game.settings.register(MODULE_ID, "unifiedForage", {
    name: "AA.Herbal.Setting.unifiedForage.Name",
    hint: "AA.Herbal.Setting.unifiedForage.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "requireHerbIdentification", {
    name: "AA.Herbal.Setting.requireHerbIdentification.Name",
    hint: "AA.Herbal.Setting.requireHerbIdentification.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "autoSyncItems", {
    name: "AA.Herbal.Setting.autoSyncItems.Name",
    hint: "AA.Herbal.Setting.autoSyncItems.Hint",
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
