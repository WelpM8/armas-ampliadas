import { loc } from "./constants.mjs";

/**
 * Objetos mágicos del catálogo: las armas, armaduras, escudos y municiones con nombre propio de Forged in Magic, Nybor,
 * The Archer's Armory, Enchanted Ammunition y The Legendary Locker. Son tesoro o recompensa (como los objetos mágicos
 * de la Guía del DJ), no equipo de tienda: van en su propia carpeta de los compendios y en su propia página del manual.
 * Es mágico lo que tiene la propiedad Mágica o una rareza de poco común en adelante (la munición alquímica común, como el
 * bulbo ácido, no lo es).
 */
export const MAGIC_RARITIES = ["common", "uncommon", "rare", "veryRare", "legendary", "artifact"];

export function isMagicItem(entry) {
  if (!entry) return false;
  const props = entry.props instanceof Set ? entry.props : new Set(entry.props ?? []);
  if (props.has("mgc")) return true;
  return MAGIC_RARITIES.indexOf(entry.rarity) >= 1;
}

/** Rareza para agrupar (los mágicos sin rareza indicada cuentan como comunes). */
export const magicRarity = (entry) => MAGIC_RARITIES.includes(entry?.rarity) ? entry.rarity : "common";

/** El texto de efecto del objeto (el mismo que abre su descripción en el juego). */
export function magicItemText(entry) {
  const ref = entry?.baseId ?? entry?.id;
  for (const ns of ["Special", "ItemDesc"]) {
    const k = `${ns}.${ref}`;
    const v = loc(k);
    if (v && v !== k && v !== `AA.${k}`) return v;
  }
  return "";
}
