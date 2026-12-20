/** Iconos de las hierbas (aparte para que hamund-herbs.mjs y hamund-effects.mjs no se importen en círculo). */

export const HERB_ICONS = Object.freeze({
  arctic: "icons/svg/ice-aura.svg",
  cave: "icons/svg/oak.svg",
  coast: "icons/svg/oak.svg",
  desert: "icons/svg/sun.svg",
  forest: "icons/svg/oak.svg",
  grassland: "icons/svg/oak.svg",
  mountain: "icons/svg/oak.svg",
  swamp: "icons/svg/acid.svg"
});


/** Selecciona un icono botánico temático verificado de Foundry según el tipo de hierba. */
export function herbIconFor(h) {
  if (h.img && !Object.values(HERB_ICONS).includes(h.img)) return h.img;
  const s = `${h.id} ${h.en}`.toLowerCase();
  if (/mushroom|fungi|mold|truffle/.test(s)) return "icons/svg/poison.svg";
  if (/cactus|thorn|fang/.test(s)) return "icons/svg/acid.svg";
  if (/flower|rose|bloom|poppy|lily|daisy|lotus|peony|jasmine|begonia|lavender|wisteria|blossom|sunflower|shunflower|star/.test(s)) {
    return "icons/svg/sun.svg";
  }
  if (/fern|frost|ice|winter|cold|glacier|snow/.test(s)) return "icons/svg/ice-aura.svg";
  return HERB_ICONS[h.env] || "icons/svg/oak.svg";
}

