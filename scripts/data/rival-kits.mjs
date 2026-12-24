/**
 * Equipo de los rivales según su papel. Todo son armas y piezas corrientes del catálogo: lo que un jugador saquea vale lo
 * que cuesta en la tienda.
 *
 * - `main`: arma principal (se elige una que le vaya a su Fuerza o su Destreza). `side`: la segunda, si no lleva otra a distancia.
 * - `ranged`: a distancia. `guns`: de pólvora, solo con el ajuste de armas de fuego en Chult.
 * - `armor`, `shield` y `shieldChance` (solo si el arma principal deja una mano libre). `extras`: lo que puede llevar encima.
 */
export const RIVAL_KITS = Object.freeze({
  guard: { icon: "fa-solid fa-tower-observation", main: ["longspear", "partisan", "spetum", "halberd", "mace", "broadsword", "shortspear"], side: ["truncheon", "shortsword"], ranged: ["light-crossbow", "javelin"],
    armor: ["chain-shirt", "chain-mail", "ring-mail", "metal-cuirass"], shield: ["round", "heater-shield"], shieldChance: 0.6, extras: ["flash-bomb", "potion-healing", "north-brew"] },
  soldier: { icon: "fa-solid fa-helmet-battle", main: ["longsword", "battleaxe", "warhammer", "morningstar", "poleax", "bec-de-corbin", "swordstaff"], side: ["dagger", "shortsword"], ranged: ["heavy-crossbow", "longbow", "pilum"], guns: ["matchlock-musket", "gond-hand-gonne"],
    armor: ["breastplate", "half-plate", "splint", "laminar-plate"], shield: ["heater-shield", "toh-kite-shield"], shieldChance: 0.7, extras: ["potion-healing", "whetstone-oil", "barbed-caltrops"] },
  knight: { icon: "fa-solid fa-chess-knight", main: ["bastard-sword", "gh-knightly-sword", "estoc", "war-pick", "riding-hammer", "hand-and-a-half-sword", "lance"], side: ["parrying-dagger", "mace"], ranged: [],
    armor: ["plate", "half-plate", "bronze-plate-mail"], shield: ["toh-kite-shield", "heater-shield"], shieldChance: 0.8, extras: ["potion-healing", "whetstone-oil", "abbey-red"] },
  bandit: { icon: "fa-solid fa-mask", main: ["cudgel", "handaxe", "studded-mace", "cleaver", "shortsword", "scimitar", "weighted-chain"], side: ["shiv", "spiked-knuckle-duster"], ranged: ["shortbow", "sling", "light-crossbow", "throwing-knife"],
    armor: ["leather", "padded", "hide", "studded-leather"], shield: ["buckler"], shieldChance: 0.25, extras: ["eggshell-pepper", "hog-piss", "stinkpot", "thirst-pills"] },
  assassin: { icon: "fa-solid fa-user-ninja", main: ["shikomizue", "canesword", "rapier", "shortsword", "toh-joining-dirks", "hidden-blade"], side: ["parrying-dagger", "hidden-knife", "toh-wrist-knife"], ranged: ["assassins-crossbow", "hand-crossbow", "throwing-star", "wristbow"],
    armor: ["thiefs-armour", "studded-leather", "assassins-armour", "leather"], extras: ["assassins-blood", "truth-serum", "smoke-bomb", "eggshell-smoke"] },
  cultist: { icon: "fa-solid fa-book-skull", main: ["kukri", "sickle", "scourge", "ceremonial-dagger", "harvest-scythe", "flail"], side: ["ceremonial-dagger"], ranged: ["dart", "throwing-knife"],
    armor: ["leather", "padded"], extras: ["belladonna", "sleepsmoke", "black-eye", "timmask"] },
  mage: { icon: "fa-solid fa-hat-wizard", main: ["quarterstaff", "steel-capped-staff", "dagger", "ceremonial-dagger"], side: ["dagger"], ranged: ["dart"],
    armor: [], extras: ["potion-healing", "elixir-health", "ad-thunderstone", "toh-bottle-lightning"] },
  gladiator: { icon: "fa-solid fa-trophy", main: ["trident", "gladius", "falcata", "spiked-gauntlet", "man-catcher", "flail"], side: ["shortsword"], ranged: ["net", "harpoon"],
    armor: ["studded-leather", "hide", "lamellar-armor"], shield: ["round", "buckler"], shieldChance: 0.6, extras: ["potion-healing", "armor-insulation-foam"] },
  brute: { icon: "fa-solid fa-hand-fist", main: ["greataxe", "maul", "greatclub", "warclub", "heavy-flail", "executioner-axe", "orc-double-axe"], side: ["handaxe"], ranged: ["heavy-javelin", "javelin", "heavy-throwing-axe"],
    armor: ["hide", "ring-mail", "bone-armor"], extras: ["goblin-boblin", "dragons-breath-ale", "bear-trap"] },
  hunter: { icon: "fa-solid fa-paw", main: ["boar-spear", "hatchet", "hunting-spear", "machete", "billhook", "shortsword"], side: ["dagger"], ranged: ["longbow", "hunting-bow", "composite-bow", "bolas"],
    armor: ["hunters-short-coat", "leather", "hide", "studded-leather"], extras: ["bear-trap", "fimr-refreshing-brew", "potion-healing", "blackroot"] },
  pirate: { icon: "fa-solid fa-skull-crossbones", main: ["cutlass", "saber", "scimitar", "hatchet", "cat-o-nine-tails", "fimr-cutlass"], side: ["hidden-knife", "dagger", "bladed-knuckle-duster"], ranged: ["boarding-spear", "throwing-knife", "hand-crossbow", "rope-harpoon"], guns: ["gond-axe-pistol", "gc-flintlock-pistol", "blackpowder-pistol", "blunderbuss"],
    armor: ["leather", "padded", "studded-leather"], shield: ["buckler"], shieldChance: 0.2, extras: ["seawine", "shasta", "eggshell-flash", "smoke-bomb"] },
  chultan: { icon: "fa-solid fa-leaf", main: ["macuahuitl", "tepoztopilli", "huitzauhqui", "hunting-spear", "kpinga", "ikwa", "toh-shotel", "machete"], side: ["stone-knife", "knobbed-club"], ranged: ["atlatl", "hunting-bow", "blowgun", "javelin"],
    armor: ["hide", "bone-armor", "cord-armor", "glade-leathers"], shield: ["rattan-shield"], shieldChance: 0.6, extras: ["blackroot", "fimr-refreshing-brew", "coca-leaf", "potion-healing"] },
  batiri: { icon: "fa-solid fa-khanda", goblin: true, main: ["goblin-gouger", "goblins-grin-dagger", "goblins-grasper", "snicker-snack-sword", "scuttleblade", "goblin-bone", "throttlewhip"], side: ["shiv"], ranged: ["sneaks-shiv", "goblins-gambit", "goblin-tooth-bow", "ratcatchers-net", "blowgun"], guns: ["gond-tooth-spitter"],
    armor: ["bone-armor", "bark-armor", "hide", "wicker-armor"], shield: ["rattan-shield"], shieldChance: 0.35, extras: ["stinkpot", "goblin-boblin", "psilocybe", "thirst-pills"] },
  yuanti: { icon: "fa-solid fa-staff-snake", main: ["khopesh", "scimitar", "falcata", "kopis", "hook-swords", "double-bladed-scimitar", "toh-khopesh"], side: ["kukri", "whip"], ranged: ["composite-bow", "longbow", "chakram", "fukiya"],
    armor: ["scale-mail", "plated-scale", "lamellar-armor", "fimr-ssressen-scale"], shield: ["round", "buckler"], shieldChance: 0.4, extras: ["assassins-blood", "tongue-of-madness", "toh-bottle-poison", "belladonna"] }
});

/** Corriente; con una pieza trabajada; o con un arma con historia. */
export const RIVAL_QUALITY = Object.freeze({
  plain: { extra: 0.25, material: 0, armorMaterial: 0, brand: null, coins: [2, 6, 1] },
  veteran: { extra: 0.6, material: 1, armorMaterial: 0.25, maxRarity: "uncommon", brand: null, coins: [3, 6, 5] },
  chief: { extra: 1, material: 0, armorMaterial: 0.75, maxRarity: "rare", brand: 5, coins: [4, 6, 15] }
});
/** Munición corriente que pide cada arma. */
export const RIVAL_AMMO = Object.freeze({ arrow: "arrows", crossbowBolt: "crossbow-bolts", blowgunNeedle: "blowgun-needles", slingBullet: "sling-bullets", firearmBullet: "paper-cartridges" });
