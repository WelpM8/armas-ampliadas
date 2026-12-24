/**
 * Fabricantes de armas de fuego de los Reinos (invención del módulo). Solo dan nombre e historia: así una pistola de chispa de
 * Vellamo y otra de Cormyr son dos modelos distintos, como en la vida real. No dan ningún beneficio; eso es cosa de las marcas de
 * Locked & Loaded (`LL_BRANDS`), que se ponen en la Forja encima de cualquiera.
 *
 * Nombre e historia: `AA.Maker.<clave>.Name` y `AA.Maker.<clave>.Story`.
 */
export const MAKERS = Object.freeze(["vellamo", "cormyr", "ironbeard", "quickcog", "embersea", "wolfhill", "carbonell", "thay", "altheria", "gond", "bindlestick", "waterdeep", "nailbiter"]);

const BY_BOOK = { gond: "gond", fazBindlestick: "bindlestick", lockedLoaded: "waterdeep", goblinArsenal: "nailbiter", fimr: "altheria" };
const OWN = Object.fromEntries(Object.entries({
  vellamo: "flintlock-pistol gh-blackpowder-pistol gc-revolver gc-pepperbox four-barrelled-pistol percussion-revolver wheel-lock-musket aa-break-action-pistol aa-repeater-pistol",
  cormyr: "aa-flintlock-pistol aa-musket aa-blunderbuss aa-arquebus aa-shotgun carbine aa-dragoon aa-repeating-carbine gc-pistol rifled-musket nock-rifle flintlock-musket cavalry-pistol aa-pump-action-shotgun aa-repeating-rifle aa-rifleblade",
  ironbeard: "blackpowder-pistol gh-blackpowder-rifle blunderbuss arquebus aa-revolver aa-hand-cannon matchlock-musket aa-anti-material-rifle aa-shoulder-cannon toh-dwarven-arquebus toh-dwarven-revolving-musket dwarven-drakegun",
  quickcog: "aa-burst-rifle gc-harmonica-gun aa-double-barrel-shotgun aa-lever-action-rifle aa-lever-action-shotgun blackpowder-repeater-rifle gyro-pistol grenade-launcher crank-rifle turret-rifle aa-automatic-pistol gc-gatling-gun gc-sniper-rifle-revolver",
  embersea: "gc-flintlock-pistol gh-blunderbuss gc-arquebus gh-dragon-pistol gc-scattergun musketoon harpoon-rifle cannon duckfoot-pistol aa-pistolblade aa-nock-gun gh-dragon-rifle",
  wolfhill: "blackpowder-rifle aa-carbine gc-musket gc-shotgun gc-lever-action-rifle aa-bolt-action-rifle aa-break-action-rifle aa-heavy-bolt-action-rifle gc-double-hunting-rifle gc-howdah-pistol gc-hunting-rifle gc-sniper-rifle",
  carbonell: "toh-pistol gc-pocket-pistol aa-pepperbox cane-gun palm-pistol sawed-off-shotgun gh-hand-blunderbuss",
  thay: "toh-blunderbuss toh-musket harmonica-pistol burst-rifle gh-flame-bellows hydra-pistol hydra-shotgun chain-revolver flame-thrower aa-drum-fed-shotgun aa-automatic-rifle"
}).flatMap(([maker, ids]) => ids.split(" ").map(id => [id, maker])));

/** Nombre nuevo de las que se llamaban igual que otra: [español, inglés]. */
const NAMES = {
  "flintlock-pistol": ["Pistola de chispa Vellamo", "Vellamo Flintlock Pistol"],
  "aa-flintlock-pistol": ["Pistola de chispa de Cormyr", "Cormyrean Flintlock Pistol"],
  "gc-flintlock-pistol": ["Pistola de chispa Brasamar", "Embersea Flintlock Pistol"],
  "fimr-flintlock-pistol": ["Pistola de chispa altheriana", "Altherian Flintlock Pistol"],
  "fb-flintlock-pistol": ["Pistola de chispa Bindlestick", "Bindlestick Flintlock Pistol"],
  "blackpowder-pistol": ["Pistola de pólvora Barbaférrea", "Ironbeard Blackpowder Pistol"],
  "gh-blackpowder-pistol": ["Pistola de pólvora Vellamo", "Vellamo Blackpowder Pistol"],
  "toh-pistol": ["Pistola de pólvora Carbonell", "Carbonell Blackpowder Pistol"],
  "gc-pistol": ["Pistola de oficial de Cormyr", "Cormyrean Officer's Pistol"],
  "ll-coat-pistol": ["Pistola de bolsillo del Gremio", "Guild Coat Pistol"],
  "gc-pocket-pistol": ["Pistola de bolsillo Carbonell", "Carbonell Pocket Pistol"],
  "aa-dragoon": ["Pistola dragón de Cormyr", "Cormyrean Dragoon"],
  "gh-dragon-pistol": ["Pistola dragón Brasamar", "Embersea Dragon Pistol"],
  "harmonica-pistol": ["Pistola armónica de Thay", "Thayan Harmonica Pistol"],
  "gc-harmonica-gun": ["Pistola armónica Tuercapronta", "Quickcog Harmonica Gun"],
  "aa-pepperbox": ["Pimentero Carbonell", "Carbonell Pepperbox"],
  "gc-pepperbox": ["Pimentero Vellamo", "Vellamo Pepperbox"],
  "aa-revolver": ["Revólver Barbaférrea", "Ironbeard Revolver"],
  "gc-revolver": ["Revólver Vellamo", "Vellamo Revolver"],
  "fb-revolver": ["Revólver Bindlestick", "Bindlestick Revolver"],
  "aa-hand-cannon": ["Cañón de mano Barbaférrea", "Ironbeard Hand Cannon"],
  "ll-hand-cannon": ["Cañón de mano del Gremio", "Guild Hand Cannon"],
  "fb-handcannon": ["Cañón de mano Bindlestick", "Bindlestick Hand Cannon"],
  "fb-derringer": ["Derringer Bindlestick", "Bindlestick Derringer"],
  "blackpowder-rifle": ["Fusil de pólvora Montelobo", "Wolfhill Blackpowder Rifle"],
  "gh-blackpowder-rifle": ["Fusil de pólvora Barbaférrea", "Ironbeard Blackpowder Rifle"],
  "fimr-flintlock-rifle": ["Fusil de chispa altheriano", "Altherian Flintlock Rifle"],
  "fb-flintlock-rifle": ["Fusil de chispa Bindlestick", "Bindlestick Flintlock Rifle"],
  "arquebus": ["Arcabuz Barbaférrea", "Ironbeard Arquebus"],
  "aa-arquebus": ["Arcabuz de Cormyr", "Cormyrean Arquebus"],
  "gc-arquebus": ["Arcabuz Brasamar", "Embersea Arquebus"],
  "aa-musket": ["Mosquete de Cormyr", "Cormyrean Musket"],
  "gc-musket": ["Mosquete Montelobo", "Wolfhill Musket"],
  "toh-musket": ["Mosquete de Thay", "Thayan Musket"],
  "carbine": ["Carabina de Cormyr", "Cormyrean Carbine"],
  "aa-carbine": ["Carabina Montelobo", "Wolfhill Carbine"],
  "aa-repeating-carbine": ["Carabina de repetición de Cormyr", "Cormyrean Repeating Carbine"],
  "ll-repeating-carbine": ["Carabina de repetición del Gremio", "Guild Repeating Carbine"],
  "burst-rifle": ["Rifle de ráfagas de Thay", "Thayan Burst Rifle"],
  "aa-burst-rifle": ["Rifle de ráfagas Tuercapronta", "Quickcog Burst Rifle"],
  "aa-lever-action-rifle": ["Rifle de palanca Tuercapronta", "Quickcog Lever-Action Rifle"],
  "gc-lever-action-rifle": ["Rifle de palanca Montelobo", "Wolfhill Lever-Action Rifle"],
  "fb-lever-rifle": ["Rifle de palanca Bindlestick", "Bindlestick Lever-Action Rifle"],
  "aa-bolt-action-rifle": ["Rifle de cerrojo Montelobo", "Wolfhill Bolt-Action Rifle"],
  "fb-bolt-rifle": ["Rifle de cerrojo Bindlestick", "Bindlestick Bolt-Action Rifle"],
  "blunderbuss": ["Trabuco Barbaférrea", "Ironbeard Blunderbuss"],
  "aa-blunderbuss": ["Trabuco de Cormyr", "Cormyrean Blunderbuss"],
  "gh-blunderbuss": ["Trabuco Brasamar", "Embersea Blunderbuss"],
  "toh-blunderbuss": ["Trabuco de Thay", "Thayan Blunderbuss"],
  "ll-scattergun": ["Escopeta de perdigones del Gremio", "Guild Scattergun"],
  "gc-scattergun": ["Trabuco de perdigones Brasamar", "Embersea Scattergun"],
  "aa-shotgun": ["Escopeta de Cormyr", "Cormyrean Shotgun"],
  "gc-shotgun": ["Escopeta Montelobo", "Wolfhill Shotgun"],
  "aa-double-barrel-shotgun": ["Escopeta de dos cañones Tuercapronta", "Quickcog Double-Barreled Shotgun"],
  "fb-double-shotgun": ["Escopeta de dos cañones Bindlestick", "Bindlestick Double-Barreled Shotgun"],
  "aa-lever-action-shotgun": ["Escopeta de palanca Tuercapronta", "Quickcog Lever-Action Shotgun"],
  "fb-lever-shotgun": ["Escopeta de palanca Bindlestick", "Bindlestick Lever-Action Shotgun"],
  "gh-flame-bellows": ["Fuelle de llamas de Thay", "Thayan Flame Bellows"]
};

const isGun = (e) => e.props.has("aaMisfire") || OWN[e.id];
/** Las mágicas tienen su propia historia. */
const isMagic = (e) => e.props.has("mgc") || !["", "common", undefined, null].includes(e.rarity);
export const makerOf = (e) => e?.kind === "weapon" && isGun(e) && !isMagic(e) ? OWN[e.id] ?? BY_BOOK[e.book] ?? null : null;

/** Cómo se llamaban antes (para poner al día las que ya hay en el mundo). */
export const OLD_NAMES = {};
/** La entrada del catálogo con su fabricante y, si su nombre se repetía, con el nuevo. */
export function withMaker(e) {
  const maker = makerOf(e), name = NAMES[e.id];
  if (name) OLD_NAMES[e.id] = [e.es, e.en];
  return maker || name ? { ...e, ...(maker ? { maker } : {}), ...(name ? { es: name[0], en: name[1] } : {}) } : e;
}
