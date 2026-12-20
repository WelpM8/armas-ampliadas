/**
 * Idioma del Herbolario (2.6.1). Lo decide Foundry (`game.i18n.lang`): en español todo queda como estaba;
 * en cualquier otro idioma, en inglés.
 *  - Frases de interfaz: claves `AA.Herbal.*` de lang/es.json y lang/en.json → `HT(clave, datos)`.
 *  - Piezas de datos (rarezas, biomas, tablas de efectos, fichas): objetos `{ es, en }` → `L(valor)`.
 *    Si falta el inglés se muestra el español, nunca un texto vacío.
 * Vocabulario de reglas: docs/glosario-srd.md (SRD 5.1).
 */

let LANG_OVERRIDE = null;

/** "es" o "en". */
export const herbLang = () => LANG_OVERRIDE ?? (String(globalThis.game?.i18n?.lang ?? "es").toLowerCase().startsWith("es") ? "es" : "en");

/** Ejecuta `fn` como si Foundry estuviera en `lang` ("es"/"en"); solo afecta a los textos `{ es, en }` (no a lang/*.json). */
export function withLang(lang, fn) {
  const prev = LANG_OVERRIDE;
  LANG_OVERRIDE = lang;
  try { return fn(); } finally { LANG_OVERRIDE = prev; }
}

/** Resuelve un texto bilingüe `{ es, en }`; cualquier otro valor se devuelve tal cual. */
export const L = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v) || !("es" in v || "en" in v)) return v;
  return herbLang() === "en" ? (v.en ?? v.es) : (v.es ?? v.en);
};

/** Frase de interfaz `AA.Herbal.<clave>`, con datos opcionales para {marcadores}. */
export const HT = (key, data) => {
  const k = `AA.Herbal.${key}`;
  const i18n = globalThis.game?.i18n;
  return data ? (i18n?.format?.(k, data) ?? k) : (i18n?.localize?.(k) ?? k);
};

const RARITY = Object.freeze({
  common: { es: "Común", en: "Common" },
  uncommon: { es: "Poco común", en: "Uncommon" },
  rare: { es: "Rara", en: "Rare" },
  veryRare: { es: "Muy rara", en: "Very rare" },
  legendary: { es: "Legendaria", en: "Legendary" },
  artifact: { es: "Artefacto", en: "Artifact" }
});

/** Etiqueta de rareza en el idioma de Foundry. */
export const rarityLabel = (r) => L(RARITY[r]) ?? r;

/** Nombre de una hierba en el idioma de Foundry (los datos guardan `name` en español y `en` en inglés). */
export const herbName = (spec) => (herbLang() === "en" ? (spec?.en ?? spec?.name) : (spec?.name ?? spec?.en)) ?? "";

/** Rótulos compartidos de las fichas del Herbolario. */
export const LBL = Object.freeze({
  effect: { es: "Efecto", en: "Effect" },
  preparation: { es: "Preparación", en: "Preparation" },
  initialCharges: { es: "Cargas iniciales", en: "Starting charges" },
  medicinalHerb: { es: "Hierba medicinal", en: "Medicinal herb" },
  tincture: { es: "Tintura alquímica", en: "Alchemical tincture" },
  oneUse: { es: "1 uso", en: "1 use" },
  charges: { es: "{n} cargas", en: "{n} charges" },
  herbolario: { es: "Herbolario y Alquimia", en: "Herbalism & Apothecary" }
});

/** Rótulo con {n}. */
export const Ln = (v, n) => String(L(v)).replaceAll("{n}", String(n));
