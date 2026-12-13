/**
 * Piezas comunes de las ventanas (Forja, Tienda, Generador de botín, Creador de tiendas).
 */
import { esc, loc } from "../constants.mjs";

/** Rareza como etiqueta con su color de siempre (gris, verde, azul, morado, naranja). */
export function rarityPill(rarity) {
  const r = rarity || "common";
  return `<span class="aa-rarity aa-rarity-${esc(r)}">${esc(loc(`Rarity.${r}`))}</span>`;
}
