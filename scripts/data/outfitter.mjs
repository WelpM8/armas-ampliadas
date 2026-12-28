/**
 * La tienda de expedición (2.18.0): lo que lleva quien se mete en la selva. Casi todo es de *Expedición por Chult* y llega por su API
 * (`supplyCatalog` y `chultCatalog`): ficha, estantería y precio son los suyos y aquí no se copian. Lo de este módulo, en `OUTFIT_SHELF`.
 */
/** Las estanterías, en el orden en que se enseñan (`Merchant.ShopCat.<clave>`). */
export const OUTFIT_CATS = Object.freeze(["supplies", "water", "camp", "trail", "wear", "care", "brews"]);
/** Dónde va cada cosa de Expedición: el equipo trae su estantería (`shelf`). */
export const outfitCat = (e) => ({ supply: "supplies", meal: "water", remedy: "care", expPotion: "brews" })[e.chultKind] ?? (OUTFIT_CATS.includes(e.shelf) ? e.shelf : "camp");

/** Lo que pone Armería: `id` del equipo → estantería. */
export const OUTFIT_SHELF = Object.freeze({
  "outdoorsmans-pack": "camp", "toh-insectbane-candle": "camp", moonrod: "camp", "toh-campaign-field-tent": "camp", "fimr-lantern-archaeologist": "camp",
  "rope-kit": "trail", "folding-ladder": "trail", "waterproof-case": "trail", "kama-ikada": "trail", mizugumo: "trail", "toh-wormsilk-rope": "trail", "toh-grappling-rod": "trail", "toh-cw-lantern": "trail",
  "toh-glidecloak": "trail", "fimr-rope-security": "trail", "fimr-spiderhook": "trail",
  "ad-boots-traveler": "wear", "toh-silt-mask": "wear", "toh-elven-adaptive-leaves": "wear", "fimr-boots-balance": "wear", "fimr-boots-far-traveled": "wear",
  "thirst-pills": "care", "potion-healing": "care", "elixir-health": "care", "fimr-oil-beast-repulsion": "care"
});

/** Cuántas cosas distintas tiene hoy de cada estantería. Las provisiones están siempre. Con la Picadora hay menos de todo: `HARD_SHARE`. */
export const OUTFIT_ROTATES = Object.freeze({ water: 9, camp: 8, trail: 11, wear: 7, care: 14, brews: 6 });
export const HARD_SHARE = Object.freeze({ kinds: 2 / 3, units: 1 / 2 });
