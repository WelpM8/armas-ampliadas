/** Ajustes del mundo. */
import { MODULE_ID } from "./constants.mjs";

export function registerSettings() {
  const reg = (key, cfg) => game.settings.register(MODULE_ID, key, { scope: "world", config: true, ...cfg });
  reg("smallHeavy", { name: "AA.Settings.smallHeavy.Name", hint: "AA.Settings.smallHeavy.Hint", type: Boolean, default: true });
  reg("rainDay", { config: false, type: String, default: "" });
  reg("migrated", { config: false, type: String, default: "" });
  reg("merchants", { config: false, type: Array, default: [] });
  reg("meatgrinder", {
    name: "AA.Settings.meatgrinder.Name", hint: "AA.Settings.meatgrinder.Hint", type: String, default: "off",
    choices: { off: "AA.Settings.meatgrinder.off", on: "AA.Settings.meatgrinder.on", auto: "AA.Settings.meatgrinder.auto" }
  });
  reg("meatgrinderDrugs", { name: "AA.Settings.meatgrinderDrugs.Name", hint: "AA.Settings.meatgrinderDrugs.Hint", type: Boolean, default: true });
  reg("meatgrinderGuns", { name: "AA.Settings.meatgrinderGuns.Name", hint: "AA.Settings.meatgrinderGuns.Hint", type: Boolean, default: true });
  reg("meatgrinderMerchants", { name: "AA.Settings.meatgrinderMerchants.Name", hint: "AA.Settings.meatgrinderMerchants.Hint", type: Boolean, default: true });
  reg("chultFirearms", { name: "AA.Settings.chultFirearms.Name", hint: "AA.Settings.chultFirearms.Hint", type: Boolean, default: false });
  reg("chultCaches", { name: "AA.Settings.chultCaches.Name", hint: "AA.Settings.chultCaches.Hint", type: Boolean, default: true });
  reg("handsRule", {
    name: "AA.Settings.handsRule.Name", hint: "AA.Settings.handsRule.Hint", type: String, default: "pcs",
    choices: { pcs: "AA.Settings.handsRule.pcs", all: "AA.Settings.handsRule.all", off: "AA.Settings.handsRule.off" },
    onChange: () => globalThis.ArmasAmpliadas?.renderHud?.()
  });
  reg("chultCacheChance", { name: "AA.Settings.chultCacheChance.Name", hint: "AA.Settings.chultCacheChance.Hint", type: Number, range: { min: 0, max: 100, step: 5 }, default: 50 });
  const client = (key, cfg) => game.settings.register(MODULE_ID, key, { scope: "client", config: true, ...cfg, onChange: () => globalThis.ArmasAmpliadas?.renderHud?.() });
  client("showHud", { name: "AA.Settings.showHud.Name", hint: "AA.Settings.showHud.Hint", type: Boolean, default: true });
  client("hudMode", {
    name: "AA.Settings.hudMode.Name",
    hint: "AA.Settings.hudMode.Hint",
    type: String,
    choices: {
      auto: "AA.Settings.hudMode.auto",
      compact: "AA.Settings.hudMode.compact",
      full: "AA.Settings.hudMode.full"
    },
    default: "auto"
  });
  client("bg3BarSize", {
    name: "AA.Settings.bg3BarSize.Name", hint: "AA.Settings.bg3BarSize.Hint", type: String, default: "big",
    choices: { bg3: "AA.Hud.BarSize.bg3", big: "AA.Hud.BarSize.big", bigger: "AA.Hud.BarSize.bigger", huge: "AA.Hud.BarSize.huge" }
  });
  client("hudCollapsed", { config: false, type: Boolean, default: false });
  client("hudPos", { config: false, type: Object, default: null });
  game.settings.register(MODULE_ID, "forgeMemory", { scope: "client", config: false, type: Object, default: {} });
  game.settings.register(MODULE_ID, "lootConfig", { scope: "client", config: false, type: Object, default: {} });
  game.settings.register(MODULE_ID, "customLootPresets", { scope: "world", config: false, type: Array, default: [] });
  game.settings.register(MODULE_ID, "lootHistory", { scope: "client", config: false, type: Array, default: [] });
  reg("exoticProficiency", { name: "AA.Settings.exoticProficiency.Name", hint: "AA.Settings.exoticProficiency.Hint", type: String,
    choices: { own: "AA.Settings.exoticProficiency.own", martial: "AA.Settings.exoticProficiency.martial" }, default: "own", requiresReload: true });
  reg("firearmsCommon", { name: "AA.Settings.firearmsCommon.Name", hint: "AA.Settings.firearmsCommon.Hint", type: Boolean, default: false });
  reg("misfireRules", { name: "AA.Settings.misfireRules.Name", hint: "AA.Settings.misfireRules.Hint", type: String, default: "wild",
    choices: { wild: "AA.Settings.misfireRules.wild", simple: "AA.Settings.misfireRules.simple", off: "AA.Settings.misfireRules.off" },
    onChange: () => globalThis.ArmasAmpliadas?.renderHud?.() });
  reg("firearmRules", {
    name: "AA.Settings.firearmRules.Name",
    hint: "AA.Settings.firearmRules.Hint",
    type: String,
    choices: {
      unified: "AA.Settings.firearmRules.unified",
      lockedLoadedOnly: "AA.Settings.firearmRules.lockedLoadedOnly",
      classic: "AA.Settings.firearmRules.classic"
    },
    default: "unified",
    onChange: () => globalThis.ArmasAmpliadas?.renderHud?.()
  });
}

export const getSetting = (key) => game.settings.get(MODULE_ID, key);
export const setSetting = (key, value) => game.settings.set(MODULE_ID, key, value);

const MG_PART_KEYS = { drugs: "meatgrinderDrugs", guns: "meatgrinderGuns", merchants: "meatgrinderMerchants" };

/**
 * ¿Está activo el modo Picadora de carne (global o para un subsistema: "drugs" | "guns" | "merchants")?
 */
export function isMeatgrinder(part = null, mode = null) {
  let v = mode;
  if (v === null || v === undefined) {
    try { v = getSetting("meatgrinder"); } catch (_err) { v = "off"; }
  }
  let active = false;
  if (v === "on") active = true;
  else if (v === "auto") {
    try {
      const exp = globalThis.game?.modules?.get("expedicion-chult");
      if (exp?.active && exp.api?.isMeatgrinder?.()) active = true;
    } catch (_err) { /* noop */ }
    if (!active) try {
      const hg = globalThis.game?.modules?.get("heridas-graves");
      if (hg?.active && hg.api?.isMeatgrinder?.()) active = true;
    } catch (_err) { /* noop */ }
    if (!active) try {
      const toa = globalThis.game?.modules?.get("dnd-tomb-annihilation");
      if (toa?.active && globalThis.game?.settings?.get("dnd-tomb-annihilation", "meatgrinder")) active = true;
    } catch (_err) { /* noop */ }
  }
  if (!active) return false;
  const subKey = part ? MG_PART_KEYS[part] : null;
  if (!subKey) return true;
  try {
    const subVal = getSetting(subKey);
    return subVal === undefined ? true : Boolean(subVal);
  } catch (_err) {
    return true;
  }
}
