/**
 * Propiedades, cualidades de armas y materiales especiales de *Forged in Magic: REFORGED* (Arcanis 5E).
 */

export const FIMR_PROPERTIES = Object.freeze([
  // Cualidades de arma (Cap. 9)
  { key: "aaAmbush", en: "Ambush", kind: "weapon", book: "fimr", how: "note" },
  { key: "aaBasketHilt", en: "Basket Hilt", kind: "weapon", book: "fimr", how: "activity" },
  { key: "aaMeleeUse", en: "Melee Use", kind: "weapon", book: "fimr", param: "text", how: "activity" },
  { key: "aaPenetrating", en: "Penetrating", kind: "weapon", book: "fimr", how: "auto" },
  { key: "aaVersatileDamage", en: "Versatile Damage", kind: "weapon", book: "fimr", param: "damageType", how: "mode" },
  { key: "aaWorn", en: "Worn", kind: "weapon", book: "fimr", how: "info" },

  // Materiales especiales (Cap. 9)
  { key: "aaFervidite", en: "Fervidite", kind: "weapon", on: ["equipment"], book: "fimr", how: "auto" },
  { key: "aaGlassSteel", en: "Glass Steel", kind: "weapon", on: ["equipment"], book: "fimr", how: "effect" },
  { key: "aaSarishanSteel", en: "Sarishan Steel", kind: "weapon", on: ["equipment"], book: "fimr", how: "auto" },
  { key: "aaTemperedSarishan", en: "Tempered Sarishan Steel", kind: "weapon", book: "fimr", how: "auto" }
]);

export const FIMR_PROP_ICONS = Object.freeze({
  aaAmbush: "fa-solid fa-user-ninja",
  aaBasketHilt: "fa-solid fa-hand-fist",
  aaMeleeUse: "fa-solid fa-hammer",
  aaPenetrating: "fa-solid fa-bullseye",
  aaVersatileDamage: "fa-solid fa-arrows-left-right",
  aaWorn: "fa-solid fa-hand",
  aaFervidite: "fa-solid fa-meteor",
  aaGlassSteel: "fa-solid fa-gem",
  aaSarishanSteel: "fa-solid fa-fire-flame-curved",
  aaTemperedSarishan: "fa-solid fa-fire"
});
