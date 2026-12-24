/**
 * The Gunpowder Codex v1.1 (Fey Rune Labs) — Armas de fuego marciales y avanzadas,
 * bayoneta, munición, pólvora, bomba, 10 armas encantadas y tablas de fabricación.
 * Todas las armas de fuego incluyen tanto `aaLLReliability`/`aaLLReload` (Locked & Loaded)
 * como `aaMisfire`/`aaCapacity` para respetar cualquier modo configurado en el módulo.
 */

const GC_MARTIAL = { book: "gunpowderCodex", group: "firearm", gcTier: "martial" };
const GC_ADV = { book: "gunpowderCodex", group: "firearm", gcTier: "advanced", gcAdvanced: true };

export const GC_SIMPLE_M = [
  ["gc-bayonet", "Bayonet (GC)", "Bayoneta (GC)", "5 gp", "1d6 piercing", "1 lb.", "versatile (1d8), special", null, { book: "gunpowderCodex" }]
];

export const GC_MARTIAL_R = [
  ["gc-arquebus", "Arquebus (GC)", "Arcabuz (GC)", "200 gp", "1d10 piercing", "12 lb.",
    "ammunition (range 30/90), blackpowder, capacity (1), ll-reliability (4), ll-reload (1), loading, misfire (3), two-handed", null, GC_MARTIAL],
  ["gc-flintlock-pistol", "Flintlock Pistol (GC)", "Pistola de chispa (GC)", "150 gp", "1d8 piercing", "2 lb.",
    "ammunition (range 15/60), blackpowder, capacity (1), light, ll-reliability (6), ll-reload (1), loading, misfire (2)", null, GC_MARTIAL],
  ["gc-musket", "Musket (GC)", "Mosquete (GC)", "750 gp", "1d12 piercing", "10 lb.",
    "ammunition (range 40/120), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), loading, misfire (2), two-handed", null, GC_MARTIAL],
  ["gc-pocket-pistol", "Pocket Pistol (GC)", "Pistola de bolsillo (GC)", "125 gp", "1d8 piercing", "1 lb.",
    "ammunition (range 10/40), blackpowder, capacity (1), covert, light, ll-reliability (4), ll-reload (1), loading, misfire (3)", null, GC_MARTIAL],
  ["gc-scattergun", "Scattergun (GC)", "Trabuco de perdigones (GC)", "500 gp", "1d8 piercing", "10 lb.",
    "ammunition (range 15/30), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), ll-scatter, misfire (2), scatter (cone 15), two-handed", null, GC_MARTIAL]
];

export const GC_ADVANCED_R = [
  ["gc-double-hunting-rifle", "Double Hunting Rifle", "Rifle de caza doble", "3500 gp", "2d10 piercing", "10 lb.",
    "ammunition (range 100/400), blackpowder, capacity (2), ll-reliability (6), ll-reload (2), misfire (2), two-handed", null, GC_ADV],
  ["gc-gatling-gun", "Gatling Gun", "Ametralladora Gatling", "7500 gp", "2d8 piercing", "20 lb.",
    "ammunition (range 30/90), blackpowder, burst fire, capacity (40), heavy, ll-burst (15ft cube), ll-reliability (4), ll-reload (40), misfire (3), two-handed", null, GC_ADV],
  ["gc-harmonica-gun", "Harmonica Gun (GC)", "Pistola armónica (GC)", "3000 gp", "2d6 piercing", "3 lb.",
    "ammunition (range 40/120), blackpowder, capacity (9), ll-reliability (6), ll-reload (9), misfire (2)", null, GC_ADV],
  ["gc-howdah-pistol", "Howdah Pistol", "Pistola Howdah", "2000 gp", "2d10 piercing", "4 lb.",
    "ammunition (range 60/200), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), misfire (2)", null, GC_ADV],
  ["gc-hunting-rifle", "Hunting Rifle", "Rifle de caza", "3000 gp", "2d10 piercing", "9 lb.",
    "ammunition (range 100/400), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), misfire (2), two-handed", null, GC_ADV],
  ["gc-lever-action-rifle", "Lever-Action Rifle (GC)", "Rifle de palanca (GC)", "7000 gp", "2d8 piercing", "8 lb.",
    "ammunition (range 80/240), blackpowder, capacity (15), ll-reliability (6), ll-reload (15), misfire (2), two-handed", null, GC_ADV],
  ["gc-pepperbox", "Pepperbox (GC)", "Pimentero (GC)", "1000 gp", "1d10 piercing", "4 lb.",
    "ammunition (range 40/120), blackpowder, capacity (4), light, ll-reliability (6), ll-reload (4), misfire (2)", null, GC_ADV],
  ["gc-pistol", "Pistol (GC)", "Pistola (GC)", "600 gp", "1d10 piercing", "3 lb.",
    "ammunition (range 30/90), blackpowder, capacity (2), light, ll-reliability (8), ll-reload (2), loading, misfire (1)", null, GC_ADV],
  ["gc-revolver", "Revolver (GC)", "Revólver (GC)", "3000 gp", "2d8 piercing", "3 lb.",
    "ammunition (range 40/120), blackpowder, capacity (6), light, ll-reliability (8), ll-reload (6), misfire (1)", null, GC_ADV],
  ["gc-shotgun", "Shotgun (GC)", "Escopeta (GC)", "1250 gp", "2d8 piercing", "7 lb.",
    "ammunition (range 15/30), blackpowder, capacity (2), ll-reliability (6), ll-reload (2), ll-scatter, misfire (2), scatter (cone 15), two-handed", null, GC_ADV],
  ["gc-sniper-rifle", "Sniper Rifle", "Rifle de francotirador", "5000 gp", "2d12 piercing", "15 lb.",
    "ammunition (range 150/600), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), misfire (2), two-handed", null, GC_ADV],
  ["gc-sniper-rifle-revolver", "Sniper Rifle, Revolver", "Rifle de francotirador revólver", "6000 gp", "2d12 piercing", "17 lb.",
    "ammunition (range 150/600), blackpowder, capacity (4), ll-reliability (6), ll-reload (4), misfire (2), two-handed", null, GC_ADV]
];

export const GC_AMMO = [
  ["gc-musketball", "Musketball (10)", "Bala de mosquete (10)", "2 gp", "1 lb.", "firearmBullet", 10, null, { book: "gunpowderCodex" }],
  ["gc-cartridge", "Cartridge (10)", "Cartucho (10)", "4 gp", "1 lb.", "firearmBullet", 10, null, { book: "gunpowderCodex" }],
  ["gc-buckshot", "Buckshot (10)", "Postas (10)", "4 gp", "1 lb.", "shotgunShell", 10, null, { book: "gunpowderCodex" }],
  ["gc-concussive-cartridge", "Concussive Cartridge (Alchemical)", "Cartucho concusivo (alquímico)", "25 gp", "0.1 lb.", "firearmBullet", 1, null,
    { book: "gunpowderCodex", rarity: "uncommon", gcAmmo: { dmg: "2d6", type: "thunder", misfire: 2 } }],
  ["gc-explosive-cartridge", "Explosive Cartridge (Alchemical)", "Cartucho explosivo (alquímico)", "25 gp", "0.1 lb.", "firearmBullet", 1, null,
    { book: "gunpowderCodex", rarity: "uncommon", gcAmmo: { dmg: "2d6", type: "fire", misfire: 2 } }]
];

export const GC_GEAR = [
  { id: "gc-gunpowder-horn", en: "Gunpowder Horn", es: "Cuerno de pólvora", cost: 35, weight: 2, kind: "equipment", folder: "gear", book: "gunpowderCodex",
    uses: { max: "100", recovery: [] } },
  { id: "gc-gunpowder-keg", en: "Gunpowder Keg", es: "Barril de pólvora", cost: 250, weight: 20, kind: "equipment", folder: "gear", book: "gunpowderCodex",
    uses: { max: "1000", recovery: [] } },
  { id: "gc-bomb", en: "Bomb (GC)", es: "Bomba (GC)", cost: 150, weight: 1, kind: "consumable", folder: "bombs", book: "gunpowderCodex",
    use: { type: "save", ability: "dex", dc: 13, area: ["radius", 5], range: 20, damage: [[2, 6, "fire"], [2, 6, "piercing"]] } }
];

export const GC_ENCHANTED_WEAPONS = [
  {
    id: "gc-cowboys-sidearm", en: "Cowboy's Sidearm", es: "Revólver del vaquero",
    category: "advancedR", kind: "weapon", weight: 3, cost: 600, rarity: "uncommon",
    damage: { number: 2, die: 8, types: ["piercing"] }, range: { value: 40, long: 120 },
    props: ["amm", "lgt", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "6", aaLLReload: "6", aaLLReliability: "8", aaMisfire: "1" },
    uses: { max: "3", recovery: [{ period: "dawn", type: "formula", formula: "1" }] },
    book: "gunpowderCodex", gcAct: "cowboy"
  },
  {
    id: "gc-fancy-firearm", en: "Fancy Firearm", es: "Arma de fuego ostentosa",
    category: "advancedR", kind: "weapon", weight: 3, cost: 15000, rarity: "veryRare", magicalBonus: 1, attunement: "required",
    damage: { number: 1, die: 10, types: ["piercing"] }, range: { value: 30, long: 90 },
    props: ["amm", "lgt", "lod", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "2", aaLLReload: "2", aaLLReliability: "8", aaMisfire: "1" },
    book: "gunpowderCodex", gcAct: "fancy"
  },
  {
    id: "gc-fiercebane-rifle", en: "Fiercebane Rifle", es: "Rifle matador feroz",
    category: "advancedR", kind: "weapon", weight: 9, cost: 6000, rarity: "rare", magicalBonus: 1, attunement: "required",
    damage: { number: 2, die: 10, types: ["piercing"] }, range: { value: 100, long: 400 },
    props: ["amm", "two", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "2" },
    book: "gunpowderCodex", gcAct: "fiercebane"
  },
  {
    id: "gc-reapers-hand", en: "Reaper's Hand", es: "Mano de la Parca",
    category: "advancedR", kind: "weapon", weight: 3, cost: 50000, rarity: "artifact", magicalBonus: 3, attunement: "required",
    damage: { number: 2, die: 8, types: ["piercing"] }, range: { value: 40, long: 120 },
    props: ["amm", "lgt", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "6", aaLLReload: "6", aaLLReliability: "8", aaMisfire: "1" },
    book: "gunpowderCodex", gcAct: "reaper"
  },
  {
    id: "gc-seers-pistol", en: "Seer's Pistol", es: "Pistola del vidente",
    category: "advancedR", kind: "weapon", weight: 3, cost: 15000, rarity: "veryRare", magicalBonus: 2, attunement: "required",
    damage: { number: 1, die: 10, types: ["piercing"] }, range: { value: 30, long: 90 },
    props: ["amm", "lgt", "lod", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "2", aaLLReload: "2", aaLLReliability: "8", aaMisfire: "1" },
    uses: { max: "3", recovery: [{ period: "dawn", type: "formula", formula: "1d3" }] },
    book: "gunpowderCodex", gcAct: "seer"
  },
  {
    id: "gc-smoking-gun", en: "Smoking Gun", es: "Arma humeante",
    category: "advancedR", kind: "weapon", weight: 3, cost: 15000, rarity: "veryRare", magicalBonus: 1, attunement: "required",
    damage: { number: 2, die: 8, types: ["piercing"] }, range: { value: 40, long: 120 },
    props: ["amm", "lgt", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "6", aaLLReload: "6", aaLLReliability: "8", aaMisfire: "1" },
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] },
    book: "gunpowderCodex", gcAct: "smoking",
    extraParts: [{ number: 1, denomination: 10, types: ["necrotic"] }]
  },
  {
    id: "gc-songfire", en: "Songfire", es: "Cantofuego",
    category: "advancedR", kind: "weapon", weight: 3, cost: 5000, rarity: "rare", magicalBonus: 1, attunement: "required",
    damage: { number: 1, die: 10, types: ["piercing"] }, range: { value: 30, long: 90 },
    props: ["amm", "lgt", "lod", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "2", aaLLReload: "2", aaLLReliability: "8", aaMisfire: "1" },
    book: "gunpowderCodex", gcAct: "songfire"
  },
  {
    id: "gc-travellers-rifle", en: "Traveller's Rifle", es: "Rifle del viajero",
    category: "advancedR", kind: "weapon", weight: 15, cost: 8000, rarity: "rare", magicalBonus: 1, attunement: "required",
    damage: { number: 2, die: 12, types: ["piercing"] }, range: { value: 150, long: 600 },
    props: ["amm", "two", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "2" },
    uses: { max: "3", recovery: [{ period: "dawn", type: "formula", formula: "1d3" }] },
    book: "gunpowderCodex", gcAct: "traveller"
  },
  {
    id: "gc-wellspring-cannon", en: "Wellspring Cannon", es: "Cañón manantial",
    category: "advancedR", kind: "weapon", weight: 4, cost: 2500, rarity: "uncommon",
    damage: { number: 2, die: 10, types: ["piercing"] }, range: { value: 60, long: 200 },
    props: ["amm", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"],
    values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "2" },
    book: "gunpowderCodex", gcAct: "wellspring"
  },
  {
    id: "gc-winters-breath", en: "Winter's Breath", es: "Aliento del invierno",
    category: "advancedR", kind: "weapon", weight: 7, cost: 5000, rarity: "rare", magicalBonus: 1, attunement: "required",
    damage: { number: 2, die: 8, types: ["piercing"] }, range: { value: 15, long: 30 },
    props: ["amm", "two", "mgc", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire", "aaLLScatter", "aaScatter"],
    values: { aaCapacity: "2", aaLLReload: "2", aaLLReliability: "6", aaMisfire: "2", aaScatter: { shape: "cone", size: 15 } },
    book: "gunpowderCodex", gcAct: "wintersBreath",
    extraParts: [{ number: 1, denomination: 6, types: ["cold"] }]
  }
];

export const GC_SPECIAL = [
  "gc-bayonet",
  "gc-cowboys-sidearm", "gc-fancy-firearm", "gc-fiercebane-rifle", "gc-reapers-hand",
  "gc-seers-pistol", "gc-smoking-gun", "gc-songfire", "gc-travellers-rifle",
  "gc-wellspring-cannon", "gc-winters-breath"
];

/** Tabla de fabricación de armas de fuego (p. 11 del Gunpowder Codex); el material, en la misma proporción del precio que en el libro. */
export const GC_CRAFT_FIREARMS = Object.freeze([
  { id: "gc-arquebus", costGp: 32, complexity: "basic", days: 2, checks: 1, dc: 15 },
  { id: "gc-flintlock-pistol", costGp: 21, complexity: "basic", days: 2, checks: 1, dc: 15 },
  { id: "gc-musket", costGp: 75, complexity: "basic", days: 2, checks: 1, dc: 15 },
  { id: "gc-pocket-pistol", costGp: 25, complexity: "basic", days: 2, checks: 1, dc: 15 },
  { id: "gc-scattergun", costGp: 50, complexity: "basic", days: 2, checks: 2, dc: 20 },
  { id: "gc-double-hunting-rifle", costGp: 750, complexity: "moderate", days: 5, checks: 2, dc: 20 },
  { id: "gc-gatling-gun", costGp: 3750, complexity: "intricate", days: 20, checks: 4, dc: 30 },
  { id: "gc-harmonica-gun", costGp: 867, complexity: "complex", days: 10, checks: 3, dc: 25 },
  { id: "gc-howdah-pistol", costGp: 600, complexity: "complex", days: 10, checks: 3, dc: 25 },
  { id: "gc-hunting-rifle", costGp: 450, complexity: "moderate", days: 5, checks: 2, dc: 20 },
  { id: "gc-lever-action-rifle", costGp: 1425, complexity: "intricate", days: 20, checks: 4, dc: 30 },
  { id: "gc-pepperbox", costGp: 240, complexity: "moderate", days: 5, checks: 2, dc: 20 },
  { id: "gc-pistol", costGp: 150, complexity: "moderate", days: 5, checks: 2, dc: 20 },
  { id: "gc-revolver", costGp: 1125, complexity: "intricate", days: 20, checks: 4, dc: 30 },
  { id: "gc-shotgun", costGp: 350, complexity: "moderate", days: 5, checks: 2, dc: 20 },
  { id: "gc-sniper-rifle", costGp: 1467, complexity: "complex", days: 10, checks: 3, dc: 25 },
  { id: "gc-sniper-rifle-revolver", costGp: 2250, complexity: "intricate", days: 20, checks: 4, dc: 30 }
]);

const W = (s) => `icons/weapons/${s}.webp`;
const M = (s) => `icons/magic/${s}.webp`;
export const GC_ICONS = {
  "gc-bayonet": W("daggers/dagger-straight-blue"),
  "gc-arquebus": W("guns/gun-blunderbuss-gold"),
  "gc-flintlock-pistol": W("guns/gun-purple"),
  "gc-musket": W("guns/gun-blunderbuss-gold"),
  "gc-pocket-pistol": W("guns/gun-purple"),
  "gc-scattergun": W("guns/gun-blunderbuss-gold"),
  "gc-double-hunting-rifle": W("guns/gun-blunderbuss-gold"),
  "gc-gatling-gun": W("guns/gun-blunderbuss-gold"),
  "gc-harmonica-gun": W("guns/gun-purple"),
  "gc-howdah-pistol": W("guns/gun-purple"),
  "gc-hunting-rifle": W("guns/gun-blunderbuss-gold"),
  "gc-lever-action-rifle": W("guns/gun-blunderbuss-gold"),
  "gc-pepperbox": W("guns/gun-purple"),
  "gc-pistol": W("guns/gun-purple"),
  "gc-revolver": W("guns/gun-purple"),
  "gc-shotgun": W("guns/gun-blunderbuss-gold"),
  "gc-sniper-rifle": W("guns/gun-blunderbuss-gold"),
  "gc-sniper-rifle-revolver": W("guns/gun-blunderbuss-gold"),
  "gc-musketball": W("ammunition/bullets-cartridge-shell-gray"),
  "gc-cartridge": W("ammunition/bullets-cartridge-shell-gray"),
  "gc-buckshot": W("ammunition/bullets-cartridge-shell-gray"),
  "gc-concussive-cartridge": M("sonic/explosion-shock-wave-teal"),
  "gc-explosive-cartridge": M("fire/explosion-fireball-medium-orange"),
  "gc-gunpowder-horn": "icons/containers/bags/pouch-leather-brown.webp",
  "gc-gunpowder-keg": "icons/containers/barrels/barrel-oak-wood-brown.webp",
  "gc-bomb": "icons/weapons/thrown/bomb-spiked-purple.webp",
  "gc-cowboys-sidearm": W("guns/gun-purple"),
  "gc-fancy-firearm": W("guns/gun-purple"),
  "gc-fiercebane-rifle": W("guns/gun-blunderbuss-gold"),
  "gc-reapers-hand": W("guns/gun-purple"),
  "gc-seers-pistol": W("guns/gun-purple"),
  "gc-smoking-gun": W("guns/gun-purple"),
  "gc-songfire": W("guns/gun-purple"),
  "gc-travellers-rifle": W("guns/gun-blunderbuss-gold"),
  "gc-wellspring-cannon": W("guns/gun-purple"),
  "gc-winters-breath": W("guns/gun-blunderbuss-gold")
};
