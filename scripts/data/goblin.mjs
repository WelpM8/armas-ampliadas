/**
 * Arsenal Goblin (*Goblin Arsenal*, One Page Arsenal):
 * 20 armas únicas diseñadas por goblins; cualquier criatura no goblin ataca con desventaja.
 */
const W = (s) => `icons/weapons/${s}.webp`;
const M = (s) => `icons/magic/${s}.webp`;

export const GOBLIN_SIMPLE_M = [
  ["goblin-gouger", "Goblin Gouger", "Sajadora goblin", "10 gp", "1d6 piercing", "1 lb.", "light, finesse, goblin fit", "dagger", { book: "goblinArsenal" }],
  ["goblins-grin-dagger", "Goblin's Grin Dagger", "Daga mueca goblin", "6 gp", "1d4 piercing", "0.5 lb.", "finesse, light, goblin fit", "dagger", { book: "goblinArsenal" }],
  ["goblins-grasper", "Goblin's Grasper", "Garrote prensil goblin", "8 gp", "1d6 bludgeoning", "3 lb.", "light, goblin fit", "club", { book: "goblinArsenal" }]
];

export const GOBLIN_MARTIAL_M = [
  ["snicker-snack-sword", "Snicker-Snack Sword", "Espada tris-tras", "15 gp", "1d8 slashing", "3 lb.", "versatile (1d10), goblin fit", "shortsword", { book: "goblinArsenal" }],
  ["scuttleblade", "Scuttleblade", "Hoja escabullida", "10 gp", "1d6 slashing", "2 lb.", "finesse, goblin fit", "shortsword", { book: "goblinArsenal" }],
  ["bristleback-blade", "Bristleback Blade", "Hoja lomo de cerdas", "25 gp", "1d10 piercing", "6 lb.", "two-handed, goblin fit", "longsword", { book: "goblinArsenal" }],
  ["fangblade", "Fangblade", "Hoja colmillo", "18 gp", "1d6 slashing", "4 lb.", "finesse, goblin fit", "scimitar", { book: "goblinArsenal" }],
  ["squeakhammer", "Squeakhammer", "Martillo chillón", "30 gp", "1d10 bludgeoning", "8 lb.", "two-handed, goblin fit", "warhammer", { book: "goblinArsenal" }],
  ["goblin-bone", "Goblin Bone", "Hueso goblin", "22 gp", "1d8 bludgeoning", "5 lb.", "versatile (1d10), goblin fit", "flail", { book: "goblinArsenal" }],
  ["throttlewhip", "Throttlewhip", "Látigo estrangulador", "14 gp", "1d6 slashing", "3 lb.", "reach, goblin fit", "whip", { book: "goblinArsenal" }],
  ["goblins-grasp", "Goblin's Grasp", "Alcance goblin", "28 gp", "1d10 piercing", "7 lb.", "reach, goblin fit", "pike", { book: "goblinArsenal" }]
];

export const GOBLIN_SIMPLE_R = [
  ["sneaks-shiv", "Sneak's Shiv", "Pincho del furtivo", "5 gp", "1d4 piercing", "0.5 lb.", "finesse, thrown (20/60), goblin fit", "dart", { book: "goblinArsenal" }],
  ["goblins-gambit", "Goblin's Gambit", "Gambito goblin", "4 gp", "1d4 bludgeoning", "0.5 lb.", "ammunition (30/120), goblin fit", "sling", { book: "goblinArsenal" }]
];

export const GOBLIN_MARTIAL_R = [
  ["goblin-tooth-bow", "Goblin Tooth Bow", "Arco diente de goblin", "20 gp", "1d8 piercing", "2 lb.", "ammunition (80/320), two-handed, goblin fit", "longbow", { book: "goblinArsenal" }],
  ["cackling-cracklebow", "Cackling Cracklebow", "Ballesta risotada", "25 gp", "1d8 piercing", "4 lb.", "ammunition (80/320), two-handed, goblin fit", "lightcrossbow", { book: "goblinArsenal" }],
  ["goblin-firestick", "Goblin Firestick", "Escopeta chatarra goblin", "35 gp", "1d4 piercing", "5 lb.", "ammunition (30/120), two-handed, goblin fit, misfire (1), blackpowder", null, { book: "goblinArsenal", bonusDamage: "1d4 fire", group: "firearm" }]
];

export const GOBLIN_EXOTIC_R = [
  ["ratcatchers-net", "Ratcatcher's Net", "Red cazarratas", "10 gp", null, "2 lb.", "special, thrown (5/15), goblin fit", "net", { book: "goblinArsenal" }],
  ["sticky-bomb", "Sticky Bomb", "Bomba pegajosa", "12 gp", null, "1 lb.", "special, thrown (20/60), goblin fit", null, { book: "goblinArsenal" }],
  ["gobblerang", "Gobblerang", "Goblerán", "8 gp", "1d6 bludgeoning", "1 lb.", "thrown (20/60), return, goblin fit", null, { book: "goblinArsenal" }],
  ["big-rock", "Big Rock", "Piedra gorda", "0 gp", "1d4 piercing", "0.5 lb.", "thrown (20/60), goblin fit", null, { book: "goblinArsenal" }]
];

export const GOBLIN_ICONS = {
  "goblin-gouger": W("daggers/knife-green"),
  "goblins-grin-dagger": W("daggers/dagger-curved-red"),
  "goblins-grasper": W("clubs/club-baton-barbed"),
  "snicker-snack-sword": W("swords/shortsword-guard-steel-worn"),
  "scuttleblade": W("swords/shortsword-hooked-blue"),
  "bristleback-blade": W("swords/sword-guard-serrated"),
  "fangblade": W("swords/scimitar-guard-brown"),
  "squeakhammer": W("hammers/hammer-drilling-spiked"),
  "goblin-bone": W("maces/flail-spiked-grey"),
  "throttlewhip": W("misc/whip-red-yellow"),
  "goblins-grasp": W("polearms/pike-flared-brown"),
  "sneaks-shiv": W("thrown/dart-feathered"),
  "goblins-gambit": W("ammunition/shot-round-brown"),
  "goblin-tooth-bow": W("bows/longbow-recurve-brown"),
  "cackling-cracklebow": W("crossbows/crossbow-simple-brown"),
  "goblin-firestick": W("guns/gun-blunderbuss-gold"),
  "ratcatchers-net": M("control/debuff-chains-ropes-net-white"),
  "sticky-bomb": W("thrown/bomb-spiked-purple"),
  "gobblerang": W("thrown/bomb-spiked-purple"),
  "big-rock": W("ammunition/shot-round-lead")
};

export const GOBLIN_SPECIAL = [
  "goblin-firestick",
  "ratcatchers-net",
  "sticky-bomb",
  "gobblerang",
  "big-rock"
];
