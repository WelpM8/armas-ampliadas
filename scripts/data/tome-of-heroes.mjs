/**
 * *Tome of Heroes* (Kobold Press, 2022) — Capítulo 4: Equipo de aventuras (pp. 187–213)
 * y Capítulo 7: Objetos mágicos (pp. 309–316).
 *
 * - 31 armas nuevas/variantes ToH (sencillas y marciales, c/c y a distancia)
 * - 4 armaduras y escudos nuevos (Cota de monedas en seda, Acero pétreo, Escudo cometa, Mánica)
 * - 4 propiedades y materiales nuevos (Doble cabeza, Pólvora, Madera de melocotonero, Acero ligado al alma,
 *   Acero lavado por las olas, Acero forjado por el viento; reutiliza `aaMagazine` de Grim Hollow y `coldIron`)
 * - 4 municiones (2 mundanas + 2 flechas mágicas)
 * - 8 armas mágicas del Cap. 7
 * - Herramientas de artesano, bombas, pólvora, botellas elementales, equipo de aventura, 10 venenos,
 *   7 creaciones de relojería + 9 mejoras, 4 vehículos, 4 materiales de forja y 19 objetos mágicos del Cap. 7.
 */

const W = (s) => `icons/weapons/${s}.webp`;
const E = (s) => `icons/equipment/${s}.webp`;
const C = (s) => `icons/consumables/${s}.webp`;
const M = (s) => `icons/magic/${s}.webp`;
const T = (s) => `icons/tools/${s}.webp`;
const COM = (s) => `icons/commodities/${s}.webp`;
const CONT = (s) => `icons/containers/${s}.webp`;
const ENV = (s) => `icons/environment/${s}.webp`;
const SUN = (s) => `icons/sundries/${s}.webp`;

export const TOH_PROPERTIES = Object.freeze([
  { key: "aaDoubleHeaded", en: "Double-Headed", kind: "weapon", book: "tomeOfHeroes", param: "dice", how: "activity" },
  { key: "aaGunpowder", en: "Gunpowder", kind: "weapon", book: "tomeOfHeroes", how: "info" },
  // Materiales especiales (pp. 194–195; Hierro frío ya existe en el módulo)
  { key: "aaPeachwood", en: "Peachwood", kind: "weapon", book: "tomeOfHeroes", how: "auto" },
  { key: "aaSoulboundSteel", en: "Soulbound Steel", kind: "weapon", on: ["equipment"], book: "tomeOfHeroes", how: "activity" },
  { key: "aaWaveWashedSteel", en: "Wave-Washed Steel", kind: "weapon", book: "tomeOfHeroes", how: "auto" },
  { key: "aaWindforgedSteel", en: "Windforged Steel", kind: "weapon", on: ["equipment"], book: "tomeOfHeroes", how: "auto" }
]);

export const TOH_PROP_ICONS = Object.freeze({
  aaDoubleHeaded: "fa-solid fa-arrows-left-right",
  aaGunpowder: "fa-solid fa-burst",
  aaPeachwood: "fa-solid fa-tree",
  aaSoulboundSteel: "fa-solid fa-ghost",
  aaWaveWashedSteel: "fa-solid fa-water",
  aaWindforgedSteel: "fa-solid fa-wind"
});

const TOH = { book: "tomeOfHeroes" };
const TOH_FA = { book: "tomeOfHeroes", group: "firearm" };

// ── Armas sencillas cuerpo a cuerpo (p. 190) ─────────────────────────────────
export const TOH_SIMPLE_M = [
  ["toh-barge-pole", "Barge pole", "Pértiga de barcaza", "1 sp", "1d6 bludgeoning", "5 lb.", "polearm, reach, special, two-handed, watertravel", null, TOH],
  ["toh-granite-fist", "Granite fist", "Puño de granito", "10 gp", "1d6 bludgeoning", "5 lb.", "bludgeon, brawler, demolish, glove", null, TOH],
  ["toh-light-pick", "Light pick", "Pico ligero", "3 gp", "1d4 piercing", "2 lb.", "light, nimble, penetrate, thrown (range 20/60)", null, TOH],
  ["toh-stone-rake", "Stone rake", "Rastrillo de piedra", "5 gp", "1d8 piercing", "5 lb.", "demolish, drag, polearm, two-handed", null, TOH]
];

// ── Armas sencillas a distancia (p. 190) ─────────────────────────────────────
export const TOH_SIMPLE_R = [
  ["toh-clockwork-crossbow", "Clockwork crossbow (ToH)", "Ballesta de relojería (ToH)", "100 gp", "1d8 piercing", "8 lb.", "ammunition (range 60/240), magazine (6), steady, two-handed", "lightcrossbow", TOH],
  ["toh-pistol", "Pistol (ToH)", "Pistola de pólvora (ToH)", "25 gp", "1d6 piercing", "5 lb.", "ammunition (range 30/120), close quarters, gunpowder, light, loading", "pistol", TOH_FA]
];

// ── Armas marciales cuerpo a cuerpo (pp. 190–194) ────────────────────────────
export const TOH_MARTIAL_M = [
  ["toh-axespear", "Axespear", "Lanza-hacha", "25 gp", "1d8 slashing", "8 lb.", "double-headed (1d4), lacerate, polearm, two-handed", null, TOH],
  ["toh-bladed-scarf", "Bladed scarf", "Bufanda con hojas", "75 gp", "1d4 slashing", "3 lb.", "disarm, entangling, finesse, hidden, reach, special", null, TOH],
  ["toh-double-axe", "Double axe (ToH)", "Hacha doble (ToH)", "50 gp", "1d8 slashing", "10 lb.", "double-headed (1d6), heavy, lacerate, two-handed", null, TOH],
  ["toh-chain-hook", "Chain hook", "Gancho de cadena", "15 gp", "1d6 slashing", "3 lb.", "drag, hook, reach, special, thrown (range 10/20)", null, TOH],
  ["toh-chakram", "Chakram (ToH)", "Chakram (ToH)", "15 gp", "1d6 slashing", "1 lb.", "lacerate, nimble, returning, thrown (range 20/60)", null, TOH],
  ["toh-climbing-adze", "Climbing adze", "Azuela de escalada", "6 gp", "1d6 slashing", "3 lb.", "gripped, hook, light, special", null, TOH],
  ["toh-club-shield", "Club shield", "Escudo garrote", "25 gp", "1d4 bludgeoning", "2 lb.", "block, defensive, light, shield, special", null, TOH],
  ["toh-dwarven-axe", "Dwarven axe (ToH)", "Hacha enana (ToH)", "20 gp", "2d4 slashing", "6 lb.", "lacerate, momentum (1d10), special, versatile (1d10)", "battleaxe", TOH],
  ["toh-elven-dueling-blade", "Elven dueling blade", "Hoja de duelo élfica", "50 gp", "2d4 slashing", "4 lb.", "agile, defensive, finesse, parry, two-handed", null, TOH],
  ["toh-joining-dirks", "Joining dirks", "Puñales acoplables", "50 gp", "1d6 slashing", "2 lb.", "covert, finesse, hidden, light, special", "dagger", TOH],
  ["toh-khopesh", "Khopesh (ToH)", "Khopesh (ToH)", "15 gp", "1d6 slashing", "4 lb.", "bypass, disarm, hook, versatile (1d8)", null, TOH],
  ["toh-pneumatic-war-pick", "Pneumatic war pick", "Pico de guerra neumático", "50 gp", "2d4 piercing", "4 lb.", "armor piercing, cover breaking, demolish, special", "warpick", TOH],
  ["toh-shashka", "Shashka", "Shashka", "20 gp", "1d8 slashing", "4 lb.", "mount, special, swift, versatile (1d10)", "longsword", TOH],
  ["toh-shotel", "Shotel", "Shotel", "35 gp", "1d6 slashing", "3 lb.", "bypass, finesse, lacerate, special", "scimitar", TOH],
  ["toh-temple-sword", "Temple sword", "Espada de templo", "25 gp", "1d6 slashing", "3 lb.", "finesse, light, monk, precise", "shortsword", TOH],
  ["toh-whipsaw", "Whipsaw", "Sierra látigo", "15 gp", "1d8 slashing", "2 lb.", "finesse, lacerate, shredding, special", null, TOH],
  ["toh-wormsilk-whip", "Wormsilk whip", "Látigo de seda de gusano", "25 gp", "1d4 slashing", "3 lb.", "disarm, entangling, finesse, reach, tripping", "whip", TOH],
  ["toh-wrist-knife", "Wrist knife", "Cuchillo de muñeca", "4 gp", "1d4 slashing", "1 lb.", "covert, execute, finesse, glove, hidden, light", "dagger", TOH]
];

// ── Armas marciales a distancia (pp. 190–194) ────────────────────────────────
export const TOH_MARTIAL_R = [
  ["toh-blunderbuss", "Blunderbuss (ToH)", "Trabuco (ToH)", "75 gp", "2d4 piercing", "12 lb.", "ammunition, close quarters, cover breaking, gunpowder, loading, special, two-handed", null, TOH_FA],
  ["toh-bolas", "Bolas (ToH)", "Bolas (ToH)", "5 gp", "---", "2 lb.", "entangling, special, thrown (range 5/15), tripping", null, TOH],
  ["toh-dwarven-arquebus", "Dwarven arquebus", "Arcabuz enano", "100 gp", "2d6 piercing", "20 lb.", "ammunition (range 25/100), armor piercing, gunpowder, heavy, loading, two-handed", null, TOH_FA],
  ["toh-dwarven-revolving-musket", "Dwarven revolving musket", "Mosquete giratorio enano", "350 gp", "1d8 piercing", "12 lb.", "ammunition (range 80/320), gunpowder, magazine (8), steady, two-handed", "musket", TOH_FA],
  ["toh-hand-trebuchet", "Hand trebuchet", "Trabuquete de mano", "10 gp", "---", "3 lb.", "ammunition (range 60/240), knockback, special", null, TOH],
  ["toh-musket", "Musket (ToH)", "Mosquete (ToH)", "50 gp", "1d10 piercing", "10 lb.", "ammunition (range 80/320), armor piercing, gunpowder, loading, two-handed", "musket", TOH_FA],
  ["toh-wormsilk-net", "Wormsilk net", "Red de seda de gusano", "45 gp", "---", "2 lb.", "entangling, restraining, special, thrown (range 10/20)", "net", TOH]
];

// ── Armaduras y escudos nuevos (p. 189; Brigandine ya existe) ────────────────
export const TOH_ARMOR = [
  ["toh-coin-mail-silk", "Silk-Backed Coin Mail", "Cota de monedas en seda", "medium", "750 gp", 14, 2, null, true, null, "chain-linked, leathered, special", "50 lb.", null, TOH],
  ["toh-stonesteel", "Stonesteel Armor", "Armadura de acero pétreo", "heavy", "4500 gp", 19, 0, 16, true, null, "bolstered, bulky, cumbersome, plated, rooted, special", "80 lb.", "plate", TOH],
  ["toh-kite-shield", "Kite Shield (ToH)", "Escudo cometa (ToH)", "shield", "15 gp", 2, null, null, false, null, "block, mount, special", "10 lb.", "shield", TOH],
  ["toh-manica", "Manica", "Mánica", "shield", "10 gp", 1, null, null, false, null, "balanced, defensive, special", "4 lb.", null, TOH]
];

// ── Munición (pp. 195, 309–312) ──────────────────────────────────────────────
export const TOH_AMMO = [
  ["toh-alchemical-bolts", "Alchemical Bolts (5)", "Virotes alquímicos (5)", "1 gp", "1/2 lb.", "crossbowBolt", 5, null, TOH],
  ["toh-paper-cartridges", "Paper Cartridges (ToH, 10)", "Cartuchos de papel (ToH, 10)", "2 gp", "1 lb.", "firearmBullet", 10, null, TOH],
  ["toh-phase-arrow", "Phase Arrow", "Flecha de fase", "250 gp", "0.05 lb.", "arrow", 1, null, { ...TOH, rarity: "uncommon", props: ["mgc"] }],
  ["toh-shattershot-arrow", "Shattershot Arrow", "Flecha fragmentadora", "250 gp", "0.05 lb.", "arrow", 1, null, { ...TOH, rarity: "uncommon", props: ["mgc"] }]
];

// ── Armas mágicas del Cap. 7 (pp. 309–316) ───────────────────────────────────
export const TOH_MAGIC_WEAPONS = [
  {
    id: "toh-axe-of-many-strikes", en: "Axe of Many Strikes", es: "Hacha de muchos golpes",
    kind: "weapon", category: "martialM", base: "battleaxe",
    damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc", "spc", "aaLacerate", "aaMomentum"], values: { ver: "1d10", aaMomentum: "1d10" },
    cost: 400, weight: 4, rarity: "uncommon", attunement: true, magicalBonus: 1, ...TOH
  },
  {
    id: "toh-cestus-1", en: "Cestus +1", es: "Cesto +1",
    kind: "weapon", category: "simpleM", base: "cestus",
    damage: { number: 1, die: 4, types: ["bludgeoning"] }, props: ["lgt", "mgc", "spc", "aaBrawler", "aaGlove"],
    cost: 500, weight: 1, rarity: "uncommon", magicalBonus: 1, ...TOH
  },
  {
    id: "toh-deepstone-cestus", en: "Deepstone Cestus", es: "Cesto de roca profunda",
    kind: "weapon", category: "simpleM", base: "cestus",
    damage: { number: 1, die: 4, types: ["bludgeoning"] }, props: ["lgt", "mgc", "spc", "aaBrawler", "aaDemolish", "aaGlove"],
    cost: 8000, weight: 3, rarity: "veryRare", attunement: true, magicalBonus: 2, ...TOH
  },
  {
    id: "toh-giantstrike-cestus", en: "Giantstrike Cestus", es: "Cesto golpe de gigante",
    kind: "weapon", category: "simpleM", base: "cestus",
    damage: { number: 1, die: 4, types: ["bludgeoning"] }, props: ["lgt", "mgc", "spc", "aaBrawler", "aaGlove", "aaKnockback"],
    cost: 12000, weight: 2, rarity: "veryRare", attunement: true, magicalBonus: 2, ...TOH
  },
  {
    id: "toh-javelin-of-teleportation", en: "Javelin of Teleportation", es: "Jabalina de teletransporte",
    kind: "weapon", category: "simpleM", base: "javelin",
    damage: { number: 1, die: 6, types: ["piercing"] }, props: ["thr", "mgc", "ret", "spc"], range: { value: 30, long: 120 },
    cost: 500, weight: 2, rarity: "uncommon", magicalBonus: 1, ...TOH
  },
  {
    id: "toh-momentblade", en: "Momentblade", es: "Hoja del instante",
    kind: "weapon", category: "martialM", base: "longsword",
    damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc", "spc", "aaPrecise", "aaSwift"], values: { ver: "1d10" },
    cost: 3500, weight: 3, rarity: "rare", attunement: true, magicalBonus: 1, ...TOH
  },
  {
    id: "toh-ninefold-swarmdagger", en: "Ninefold Swarmdagger", es: "Daga enjambre óctuple",
    kind: "weapon", category: "simpleM", base: "dagger",
    damage: { number: 1, die: 4, types: ["piercing"] }, props: ["fin", "lgt", "thr", "mgc", "ret", "spc", "aaExecute"], range: { value: 20, long: 60 },
    cost: 3000, weight: 1, rarity: "rare", attunement: true, magicalBonus: 1, ...TOH
  },
  {
    id: "toh-stormheart-bow", en: "Stormheart Bow", es: "Arco corazón de tormenta",
    kind: "weapon", category: "martialR", base: "longbow",
    damage: { number: 1, die: 8, types: ["piercing"] }, props: ["amm", "hvy", "two", "mgc", "spc", "aaVolley"], range: { value: 150, long: 600 },
    cost: 4000, weight: 2, rarity: "rare", attunement: true, magicalBonus: 1, bonusDamage: ["1d6", "lightning"], ...TOH
  }
];

export const TOH_SPECIAL = Object.freeze([
  "toh-barge-pole", "toh-bladed-scarf", "toh-chain-hook", "toh-climbing-adze",
  "toh-club-shield", "toh-dwarven-axe", "toh-joining-dirks", "toh-pneumatic-war-pick",
  "toh-shashka", "toh-shotel", "toh-whipsaw", "toh-blunderbuss", "toh-bolas",
  "toh-hand-trebuchet", "toh-wormsilk-net", "toh-coin-mail-silk", "toh-stonesteel",
  "toh-kite-shield", "toh-manica",
  "toh-phase-arrow", "toh-shattershot-arrow",
  "toh-axe-of-many-strikes", "toh-cestus-1", "toh-deepstone-cestus", "toh-giantstrike-cestus",
  "toh-javelin-of-teleportation", "toh-momentblade", "toh-ninefold-swarmdagger", "toh-stormheart-bow"
]);

// ── Equipo, herramientas, bombas, pólvora, venenos, relojería, vehículos y magia ─
export const TOH_GEAR = Object.freeze([
  // Herramientas de artesano (p. 195)
  { id: "toh-beekeepers-tools", en: "Beekeeper's Tools", es: "Herramientas de apicultor", cost: 50, weight: 10, kind: "tool", subtype: "art", folder: "gear", ...TOH },
  { id: "toh-chandlers-tools", en: "Chandler's Tools", es: "Herramientas de cerero", cost: 20, weight: 6, kind: "tool", subtype: "art", folder: "gear", ...TOH },
  { id: "toh-gardeners-tools", en: "Gardener's Tools", es: "Herramientas de jardinero", cost: 8, weight: 10, kind: "tool", subtype: "art", folder: "gear", ...TOH },
  { id: "toh-gunsmiths-tools", en: "Gunsmith's Tools (ToH)", es: "Herramientas de armero (ToH)", cost: 50, weight: 8, kind: "tool", subtype: "art", folder: "gear", ...TOH },

  // Bombas de pólvora (pp. 195–196)
  { id: "toh-bomb-fireorb", en: "Fireorb", es: "Orbe ígneo", cost: 100, weight: 0.5, kind: "consumable", subtype: "trinket", folder: "bombs", ...TOH,
    use: { type: "save", ability: "dex", dc: 12, area: ["radius", 5], range: 20, damage: [[1, 6, "fire"]] } },
  { id: "toh-bomb-handheld", en: "Handheld Bomb", es: "Bomba de mano (ToH)", cost: 60, weight: 1, kind: "consumable", subtype: "trinket", folder: "bombs", ...TOH,
    use: { type: "attack", range: 20, damage: [[1, 6, "fire"]] } },
  { id: "toh-bomb-mining", en: "Mining Bomb", es: "Bomba de minería", cost: 150, weight: 10, kind: "consumable", subtype: "trinket", folder: "bombs", ...TOH,
    use: { type: "save", ability: "dex", dc: 12, area: ["radius", 10], range: 5, damage: [[2, 6, "fire"]] } },

  // Pólvora (pp. 196–197)
  { id: "toh-gunpowder-barrel", en: "Gunpowder Barrel", es: "Barril grande de pólvora (ToH)", cost: 125, weight: 100, kind: "consumable", subtype: "trinket", folder: "bombs", ...TOH,
    use: { type: "save", ability: "dex", dc: 12, area: ["radius", 15], range: 5, damage: [[5, 6, "fire"], [2, 4, "piercing"]] } },
  { id: "toh-gunpowder-horn", en: "Gunpowder Horn (ToH)", es: "Cuerno de pólvora (ToH)", cost: 3, weight: 1, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-gunpowder-keg", en: "Gunpowder Keg (ToH)", es: "Cuñete de pólvora (ToH)", cost: 65, weight: 50, kind: "consumable", subtype: "trinket", folder: "bombs", ...TOH,
    use: { type: "save", ability: "dex", dc: 12, area: ["radius", 10], range: 5, damage: [[3, 6, "fire"], [1, 4, "piercing"]] } },
  { id: "toh-gunpowder-ounce", en: "Gunpowder (1 oz)", es: "Pólvora (1 onza)", cost: 0.1, weight: 0.06, kind: "consumable", subtype: "trinket", folder: "gear", ...TOH },

  // Botellas elementales (p. 197)
  { id: "toh-bottle-acid", en: "Acid Bottle (ToH)", es: "Botella de ácido (ToH)", cost: 25, weight: 1, kind: "consumable", subtype: "potion", folder: "bombs", ...TOH,
    use: { type: "attack", range: 20, damage: [[2, 6, "acid"]] } },
  { id: "toh-bottle-cold", en: "Cold Bottle", es: "Botella de frío", cost: 50, weight: 1, kind: "consumable", subtype: "potion", folder: "bombs", ...TOH },
  { id: "toh-bottle-fire", en: "Fire Bottle", es: "Botella de fuego", cost: 50, weight: 1, kind: "consumable", subtype: "potion", folder: "bombs", ...TOH,
    extra: { type: "damage", activation: "turnStart", range: 5, damage: [[1, 4, "fire"]] }, use: { type: "attack", range: 20, damage: [[1, 4, "fire"]] } },
  { id: "toh-bottle-lightning", en: "Lightning Bottle", es: "Botella de relámpago", cost: 100, weight: 1, kind: "consumable", subtype: "potion", folder: "bombs", ...TOH,
    use: { type: "save", ability: "con", dc: 10, range: 20, damage: [[1, 6, "lightning"]] } },
  { id: "toh-bottle-poison", en: "Poison Bottle", es: "Botella de veneno", cost: 100, weight: 1, kind: "consumable", subtype: "potion", folder: "bombs", ...TOH,
    use: { type: "save", ability: "con", dc: 10, range: 20, damage: [[1, 4, "poison"]] } },
  { id: "toh-bottle-thunder", en: "Thunder Bottle", es: "Botella de trueno", cost: 75, weight: 1, kind: "consumable", subtype: "potion", folder: "bombs", ...TOH,
    use: { type: "save", ability: "con", dc: 10, range: 20, damage: [[1, 4, "thunder"]] } },

  // Equipo de aventura (pp. 196–200)
  { id: "toh-bandolier", en: "Bandolier (ToH)", es: "Bandolera (ToH)", cost: 0.1, weight: 1, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-camel-saddle", en: "Camel Saddle", es: "Silla de camello", cost: 60, weight: 40, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-cartridge-pouch", en: "Cartridge Pouch", es: "Cartuchera ignífuga", cost: 1, weight: 1, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-elephant-saddle", en: "Elephant Saddle", es: "Silla de elefante", cost: 150, weight: 90, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-elven-adaptive-leaves", en: "Elven Adaptive Leaves", es: "Hojas adaptativas élficas", cost: 100, weight: 3, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-elven-spellbook", en: "Elven Spellbook", es: "Libro de conjuros élfico", cost: 75, weight: 4, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-glidecloak", en: "Glidecloak", es: "Capa planeadora", cost: 200, weight: 2, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-grappling-rod", en: "Grappling Rod", es: "Vara de agarre mecánica", cost: 200, weight: 10, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-insectbane-candle", en: "Insectbane Candle", es: "Vela repelente de insectos", cost: 1, weight: 0.1, kind: "consumable", subtype: "trinket", folder: "gear", ...TOH },
  { id: "toh-mag-clockwork-crossbow", en: "Magazine (Clockwork Crossbow)", es: "Cargador (ballesta de relojería)", cost: 0.5, weight: 0.5, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-mag-revolving-musket", en: "Magazine (Dwarven Revolving Musket)", es: "Cargador (mosquete giratorio)", cost: 1, weight: 1, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-mantlet-heavy-large", en: "Mantlet, Heavy Large", es: "Mantelete pesado grande", cost: 100, weight: 100, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-mantlet-heavy-personal", en: "Mantlet, Heavy Personal", es: "Mantelete pesado personal", cost: 50, weight: 50, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-mantlet-light-personal", en: "Mantlet, Light Personal", es: "Mantelete ligero personal", cost: 25, weight: 15, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-memory-sphere", en: "Memory Sphere", es: "Esfera de memoria", cost: 300, weight: 0.5, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-sapper-tar", en: "Sapper Tar", es: "Brea de zapador", cost: 50, weight: 1, kind: "consumable", subtype: "trinket", folder: "gear", ...TOH },
  { id: "toh-silt-mask", en: "Silt Mask", es: "Máscara de cieno", cost: 5, weight: 0.5, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-slughide-cylinder", en: "Slughide Dissolvent (Cylinder)", es: "Disolvente de piel de babosa (cilindro)", cost: 350, weight: 1.5, kind: "consumable", subtype: "trinket", folder: "gear", ...TOH },
  { id: "toh-slughide-sphere", en: "Slughide Dissolvent (Sphere)", es: "Disolvente de piel de babosa (esfera)", cost: 75, weight: 1, kind: "consumable", subtype: "trinket", folder: "gear", ...TOH },
  { id: "toh-surgery-kit", en: "Surgery Kit", es: "Kit de cirugía", cost: 50, weight: 4, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-trip-sphere", en: "Trip Sphere", es: "Esfera de tropiezo", cost: 100, weight: 1, kind: "consumable", subtype: "trinket", folder: "traps", ...TOH },
  { id: "toh-wormsilk-cloak", en: "Wormsilk Cloak", es: "Capa de seda de gusano", cost: 200, weight: 3, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-wormsilk-rope", en: "Wormsilk Rope (50 ft)", es: "Cuerda de seda de gusano (50 pies)", cost: 20, weight: 4, kind: "equipment", folder: "gear", ...TOH },

  // Venenos (pp. 200–201)
  { id: "toh-poison-bee-venom", en: "Bee Venom", es: "Veneno de abeja", cost: 350, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["injury"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 15, range: "touch", affects: "creature", damage: [[3, 6, "poison"]], paralyze: true } },
  { id: "toh-poison-dark-dream", en: "Dark Dream", es: "Sueño oscuro", cost: 250, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["inhaled"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 13, range: 20, area: ["radius", 10], affects: "creature", unconscious: true } },
  { id: "toh-poison-ghoul-saliva", en: "Ghoul Saliva Paste", es: "Pasta de saliva de gul", cost: 100, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["injury"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 10, range: "touch", affects: "creature", paralyze: true } },
  { id: "toh-poison-gu", en: "Gu", es: "Veneno gu", cost: 1800, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["ingested"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 19, range: "touch", affects: "creature", damage: [[10, 10, "poison"]] } },
  { id: "toh-poison-karaskara", en: "Karaskara Powder", es: "Polvo de karaskara", cost: 600, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["inhaled"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 13, range: "touch", affects: "creature", damage: [[3, 6, "poison"]], incapacitated: true } },
  { id: "toh-poison-maddening-blindness", en: "Maddening Blindness", es: "Ceguera enloquecedora", cost: 500, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["contact","injury"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 15, range: "touch", affects: "creature", blind: true } },
  { id: "toh-poison-monkshood", en: "Monkshood Resin", es: "Resina de acónito", cost: 400, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["injury"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 13, range: "touch", affects: "creature", damage: [[4, 6, "poison"]] } },
  { id: "toh-poison-shadowmaker", en: "Shadowmaker", es: "Hacedor de sombras", cost: 1000, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["injury"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 19, range: "touch", affects: "creature", poison: true } },
  { id: "toh-poison-sweet-vengeance", en: "Sweet Vengeance", es: "Dulce venganza", cost: 1500, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["ingested"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 17, range: "touch", affects: "creature", restrain: true } },
  { id: "toh-poison-upas-sap", en: "Upas Sap", es: "Savia de upas", cost: 350, weight: 0.25, kind: "consumable", subtype: "poison", delivery: ["contact"], folder: "poisons", ...TOH,
    use: { type: "save", ability: "con", dc: 13, range: "touch", affects: "creature", poison: true } },

  // Materiales de forja (pp. 194–195)
  { id: "peachwood-plank", en: "Peachwood Timber", es: "Madera de melocotonero", cost: 100, weight: 2, kind: "loot", folder: "materials", rarity: "uncommon", forMaterial: "peachwood", ...TOH },
  { id: "soulbound-steel-ingot", en: "Soulbound Steel Ingot", es: "Lingote de acero ligado al alma", cost: 500, weight: 2, kind: "loot", folder: "materials", rarity: "rare", forMaterial: "soulboundSteel", ...TOH },
  { id: "wave-washed-steel-ingot", en: "Wave-Washed Steel Ingot", es: "Lingote de acero lavado por las olas", cost: 250, weight: 2, kind: "loot", folder: "materials", rarity: "uncommon", forMaterial: "waveWashedSteel", ...TOH },
  { id: "windforged-steel-ingot", en: "Windforged Steel Ingot", es: "Lingote de acero forjado por el viento", cost: 200, weight: 1.5, kind: "loot", folder: "materials", rarity: "uncommon", forMaterial: "windforgedSteel", ...TOH },

  // Creaciones de relojería (pp. 201–203)
  { id: "toh-cw-assassin-snake", en: "Clockwork Assassin Snake", es: "Serpiente asesina de relojería", cost: 200, weight: 8, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-cw-gardener", en: "Clockwork Gardener", es: "Jardinero de relojería", cost: 150, weight: 12, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-cw-kestrel", en: "Clockwork Kestrel", es: "Cernícalo de relojería", cost: 250, weight: 6, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-cw-lantern", en: "Clockwork Lantern", es: "Linterna de relojería", cost: 100, weight: 5, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-cw-tutor", en: "Clockwork Tutor", es: "Tutor de relojería", cost: 1000, weight: 15, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-cw-warhorse", en: "Clockwork Warhorse", es: "Caballo de guerra de relojería", cost: 500, weight: 550, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-cw-watch-owl", en: "Clockwork Watch Owl", es: "Búho centinela de relojería", cost: 150, weight: 10, kind: "equipment", folder: "gear", ...TOH },

  // Mejoras de relojería (pp. 203–204)
  { id: "toh-cwmod-control-rod", en: "Clockwork Mod: Additional Control Rod", es: "Mejora de relojería: vara de control adicional", cost: 1000, weight: 1, kind: "loot", folder: "gear", ...TOH },
  { id: "toh-cwmod-language", en: "Clockwork Mod: Additional Language", es: "Mejora de relojería: idioma adicional", cost: 500, weight: 0, kind: "loot", folder: "gear", ...TOH },
  { id: "toh-cwmod-armor", en: "Clockwork Mod: Armor", es: "Mejora de relojería: armadura", cost: 150, weight: 5, kind: "loot", folder: "gear", ...TOH },
  { id: "toh-cwmod-chem-res", en: "Clockwork Mod: Chemical Reservoir", es: "Mejora de relojería: depósito químico", cost: 500, weight: 2, kind: "loot", folder: "gear", ...TOH },
  { id: "toh-cwmod-exp-res", en: "Clockwork Mod: Expanded Reservoir", es: "Mejora de relojería: depósito ampliado", cost: 250, weight: 2, kind: "loot", folder: "gear", ...TOH },
  { id: "toh-cwmod-familiar", en: "Clockwork Mod: Familiar", es: "Mejora de relojería: familiar", cost: 200, weight: 0, kind: "loot", folder: "gear", ...TOH },
  { id: "toh-cwmod-hidden-comp", en: "Clockwork Mod: Hidden Compartment", es: "Mejora de relojería: compartimento oculto", cost: 50, weight: 0, kind: "loot", folder: "gear", ...TOH },
  { id: "toh-cwmod-recounting-crystal", en: "Clockwork Mod: Recounting Crystal", es: "Mejora de relojería: cristal de recuento", cost: 750, weight: 0.5, kind: "loot", folder: "gear", ...TOH },
  { id: "toh-cwmod-speed-boost", en: "Clockwork Mod: Speed Boost", es: "Mejora de relojería: impulso de velocidad", cost: 150, weight: 2, kind: "loot", folder: "gear", ...TOH },

  // Vehículos (pp. 204–206)
  { id: "toh-veh-canoe", en: "Canoe", es: "Canoa", cost: 30, weight: 50, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-veh-river-barge", en: "River Barge", es: "Barcaza fluvial", cost: 1500, weight: 2000, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-veh-sand-skimmer", en: "Sand Skimmer", es: "Deslizador de arena", cost: 50, weight: 50, kind: "equipment", folder: "gear", ...TOH },
  { id: "toh-veh-war-wagon", en: "War Wagon", es: "Carromato de guerra", cost: 250, weight: 800, kind: "equipment", folder: "gear", ...TOH },

  // Objetos mágicos del Cap. 7 (pp. 309–316)
  { id: "toh-fletchers-retort-gloves", en: "Fletcher's Retort Gloves", es: "Guantes de réplica del arquero", cost: 3000, weight: 1, kind: "equipment", folder: "gear", rarity: "rare", attunement: "required", ...TOH },
  { id: "toh-soulbound-wraps", en: "Soulbound Wraps", es: "Vendas ligadas al alma", cost: 2500, weight: 0.5, kind: "equipment", folder: "gear", rarity: "rare", attunement: "required", ...TOH },
  { id: "toh-stasis-stone", en: "Stasis Stone", es: "Piedra de estasis", cost: 8000, weight: 1, kind: "equipment", folder: "gear", rarity: "veryRare", ...TOH },
  { id: "toh-victory-banner", en: "Victory Banner", es: "Estandarte de victoria", cost: 10000, weight: 6, kind: "equipment", folder: "gear", rarity: "veryRare", attunement: "required", ...TOH },
  { id: "toh-campaign-field-tent", en: "Campaign Field Tent", es: "Tienda de campaña mágica", cost: 2500, weight: 20, kind: "equipment", folder: "gear", rarity: "rare", ...TOH },
  { id: "toh-heartglow-lantern", en: "Heartglow Lantern", es: "Linterna de fulgor del corazón", cost: 500, weight: 2, kind: "equipment", folder: "gear", rarity: "uncommon", ...TOH },
  { id: "toh-potion-belt", en: "Potion Belt", es: "Cinturón de pociones", cost: 200, weight: 1, kind: "equipment", folder: "gear", rarity: "common", ...TOH },
  { id: "toh-pouch-of-runestones", en: "Pouch of Runestones", es: "Bolsa de piedras rúnicas", cost: 2500, weight: 1, kind: "equipment", folder: "gear", rarity: "rare", ...TOH },
  { id: "toh-argent-mantle", en: "Argent Mantle", es: "Manto argénteo", cost: 3000, weight: 3, kind: "equipment", folder: "gear", rarity: "rare", ...TOH },
  { id: "toh-knight-sergeants-surcoat", en: "Knight-Sergeant's Surcoat", es: "Sobrevesta de sargento caballero", cost: 500, weight: 2, kind: "equipment", folder: "gear", rarity: "uncommon", attunement: "required", ...TOH },
  { id: "toh-beads-of-contemplation", en: "Beads of Contemplation", es: "Cuentas de contemplación", cost: 400, weight: 0.5, kind: "equipment", folder: "gear", rarity: "uncommon", attunement: "required", ...TOH },
  { id: "toh-bloodspeed-elixir", en: "Bloodspeed Elixir", es: "Elixir de velocidad sanguínea", cost: 2000, weight: 0.25, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", ...TOH },
  { id: "toh-chain-cilice", en: "Chain Cilice", es: "Cilicio de cadena", cost: 500, weight: 2, kind: "equipment", folder: "gear", rarity: "uncommon", ...TOH },
  { id: "toh-cloak-of-tentacles", en: "Cloak of Tentacles", es: "Capa de tentáculos", cost: 3500, weight: 3, kind: "equipment", folder: "gear", rarity: "rare", attunement: "required", ...TOH },
  { id: "toh-esquires-rowels", en: "Esquire's Rowels", es: "Espuelas del escudero", cost: 2500, weight: 1, kind: "equipment", folder: "gear", rarity: "rare", attunement: "required", ...TOH },
  { id: "toh-medics-sash", en: "Medic's Sash", es: "Banda del médico", cost: 500, weight: 0.5, kind: "equipment", folder: "gear", rarity: "uncommon", attunement: "required", ...TOH },
  { id: "toh-paired-gauntlets-of-striking", en: "Paired Gauntlets of Striking", es: "Guanteletes gemelos de golpeo", cost: 600, weight: 2, kind: "equipment", folder: "gear", rarity: "uncommon", attunement: "required", ...TOH },
  { id: "toh-potion-of-infinite-possibilities", en: "Potion of Infinite Possibilities", es: "Poción de infinitas posibilidades", cost: 10000, weight: 0.25, kind: "consumable", subtype: "potion", folder: "potions", rarity: "veryRare", ...TOH,
    use: { type: "utility", range: "self", affects: "self" } },
  { id: "toh-serpentine-sandals", en: "Serpentine Sandals", es: "Sandalias serpentinas", cost: 3000, weight: 1, kind: "equipment", folder: "gear", rarity: "rare", attunement: "required", ...TOH }
]);

// ── Iconos (todos rutas válidas del núcleo de Foundry) ───────────────────────
export const TOH_ICONS = Object.freeze({
  // Armas sencillas y marciales
  "toh-barge-pole": W("staves/staff-simple"),
  "toh-granite-fist": W("fist/fist-knuckles-stone"),
  "toh-light-pick": W("hammers/hammer-pick-iron"),
  "toh-stone-rake": W("polearms/trident-silver"),
  "toh-clockwork-crossbow": W("crossbows/crossbow-slotted"),
  "toh-pistol": W("guns/gun-pistol-flintlock"),
  "toh-axespear": W("polearms/halberd-crescent-glowing"),
  "toh-bladed-scarf": E("back/cloak-scarf-brown"),
  "toh-double-axe": W("axes/axe-double-battle-steel"),
  "toh-chain-hook": W("sickles/sickle-curved-chain"),
  "toh-chakram": W("thrown/chakram-ring-steel"),
  "toh-climbing-adze": W("axes/axe-broad-brown"),
  "toh-club-shield": "icons/svg/shield.svg",
  "toh-dwarven-axe": W("axes/axe-double-engraved-brown"),
  "toh-elven-dueling-blade": W("swords/sword-curved-ornate-silver"),
  "toh-joining-dirks": W("daggers/dagger-paired-blue"),
  "toh-khopesh": W("swords/sword-curved-khopesh"),
  "toh-pneumatic-war-pick": W("hammers/hammer-pick-steel"),
  "toh-shashka": W("swords/saber-curved-steel"),
  "toh-shotel": W("sickles/sickle-curved-steel"),
  "toh-temple-sword": W("swords/shortsword-curved-ornate"),
  "toh-whipsaw": W("misc/whip-leather-brown"),
  "toh-wormsilk-whip": W("misc/whip-purple-glow"),
  "toh-wrist-knife": W("daggers/dagger-straight-simple"),
  "toh-blunderbuss": W("guns/gun-blunderbuss-brown"),
  "toh-bolas": W("thrown/bolas-stone-brown"),
  "toh-dwarven-arquebus": W("guns/gun-rifle-musket-brown"),
  "toh-dwarven-revolving-musket": W("guns/gun-rifle-ornate-gold"),
  "toh-hand-trebuchet": W("slings/sling-leather-brown"),
  "toh-musket": W("guns/gun-rifle-flintlock"),
  "toh-wormsilk-net": W("misc/net-rope-brown"),
  // Armaduras y escudos
  "toh-coin-mail-silk": E("chest/breastplate-scale-gold"),
  "toh-stonesteel": E("chest/breastplate-cuirass-steel-grey"),
  "toh-kite-shield": E("shield/heater-wooden-brown"),
  "toh-manica": "icons/svg/shield.svg",
  // Munición
  "toh-alchemical-bolts": W("ammunition/bolts-glowing-green"),
  "toh-paper-cartridges": W("ammunition/shot-round-lead"),
  "toh-phase-arrow": W("ammunition/arrow-head-blue"),
  "toh-shattershot-arrow": W("ammunition/arrow-head-red"),
  // Armas mágicas
  "toh-axe-of-many-strikes": W("axes/axe-double-gold"),
  "toh-cestus-1": W("fist/claw-gauntlet-gray"),
  "toh-deepstone-cestus": W("fist/fist-knuckles-stone"),
  "toh-giantstrike-cestus": W("fist/fist-knuckles-glowing"),
  "toh-javelin-of-teleportation": W("polearms/javelin-glowing-blue"),
  "toh-momentblade": W("swords/longsword-magic-blue"),
  "toh-ninefold-swarmdagger": W("daggers/dagger-arcane-purple"),
  "toh-stormheart-bow": W("bows/longbow-recurve-lightning"),
  // Herramientas y equipo
  "toh-beekeepers-tools": T("artisan/alchemy-kit"),
  "toh-chandlers-tools": SUN("lights/candle-white"),
  "toh-gardeners-tools": T("artisan/herbalism-kit"),
  "toh-gunsmiths-tools": T("smithing/hammer-anvil"),
  "toh-bomb-fireorb": M("fire/orb-fire-orange"),
  "toh-bomb-handheld": W("thrown/bomb-fuse-iron"),
  "toh-bomb-mining": W("thrown/bomb-iron-spiked"),
  "toh-gunpowder-barrel": CONT("barrels/barrel-wood-brown"),
  "toh-gunpowder-horn": COM("materials/powder-grey"),
  "toh-gunpowder-keg": CONT("barrels/barrel-wood-dark"),
  "toh-gunpowder-ounce": COM("materials/powder-black"),
  "toh-bottle-acid": C("potions/bottle-round-corked-green"),
  "toh-bottle-cold": C("potions/bottle-round-corked-blue"),
  "toh-bottle-fire": C("potions/bottle-round-corked-orange"),
  "toh-bottle-lightning": C("potions/bottle-round-corked-yellow"),
  "toh-bottle-poison": C("potions/bottle-round-corked-purple"),
  "toh-bottle-thunder": C("potions/bottle-round-corked-white"),
  "toh-bandolier": E("waist/belt-leather-brown"),
  "toh-camel-saddle": E("back/cloak-leather-brown"),
  "toh-cartridge-pouch": CONT("bags/pouch-leather-brown"),
  "toh-elephant-saddle": E("back/cloak-leather-red"),
  "toh-elven-adaptive-leaves": COM("flora/leaf-green"),
  "toh-elven-spellbook": SUN("books/book-embossed-green"),
  "toh-glidecloak": E("back/cloak-layered-blue"),
  "toh-grappling-rod": W("polearms/spear-hook-iron"),
  "toh-insectbane-candle": SUN("lights/candle-yellow"),
  "toh-mag-clockwork-crossbow": W("ammunition/bolts-simple"),
  "toh-mag-revolving-musket": W("ammunition/shot-round-lead"),
  "toh-mantlet-heavy-large": E("shield/shield-tower-steel"),
  "toh-mantlet-heavy-personal": E("shield/heater-wood-brown"),
  "toh-mantlet-light-personal": "icons/svg/shield.svg",
  "toh-memory-sphere": M("symbols/orb-crystal-blue"),
  "toh-sapper-tar": C("potions/vial-dark-black"),
  "toh-silt-mask": E("head/mask-cloth-brown"),
  "toh-slughide-cylinder": C("potions/vial-green-glowing"),
  "toh-slughide-sphere": C("potions/bottle-round-green"),
  "toh-surgery-kit": T("artisan/healers-kit"),
  "toh-trip-sphere": M("control/orb-iron-spiked"),
  "toh-wormsilk-cloak": E("back/cloak-hooded-purple"),
  "toh-wormsilk-rope": SUN("survival/rope-coil-brown"),
  // Venenos
  "toh-poison-bee-venom": C("potions/vial-yellow"),
  "toh-poison-dark-dream": C("potions/vial-purple"),
  "toh-poison-ghoul-saliva": C("potions/vial-green"),
  "toh-poison-gu": C("potions/vial-red-dark"),
  "toh-poison-karaskara": COM("materials/powder-red"),
  "toh-poison-maddening-blindness": C("potions/vial-black"),
  "toh-poison-monkshood": C("potions/vial-blue-dark"),
  "toh-poison-shadowmaker": C("potions/vial-smoke-black"),
  "toh-poison-sweet-vengeance": C("potions/vial-pink"),
  "toh-poison-upas-sap": C("potions/vial-green-dark"),
  // Materiales de forja
  "peachwood-plank": COM("wood/log-cut-light"),
  "soulbound-steel-ingot": COM("metal/ingot-iron-blue"),
  "wave-washed-steel-ingot": COM("metal/ingot-silver"),
  "windforged-steel-ingot": COM("metal/ingot-steel"),
  // Relojería
  "toh-cw-assassin-snake": COM("tech/gear-bronze"),
  "toh-cw-gardener": COM("tech/gear-brass"),
  "toh-cw-kestrel": COM("tech/gear-gold"),
  "toh-cw-lantern": SUN("lights/lantern-iron-yellow"),
  "toh-cw-tutor": SUN("books/book-embossed-gold"),
  "toh-cw-warhorse": COM("tech/gear-iron"),
  "toh-cw-watch-owl": COM("tech/gear-silver"),
  "toh-cwmod-control-rod": W("staves/rod-metal-gold"),
  "toh-cwmod-language": SUN("scrolls/scroll-rolled-gold"),
  "toh-cwmod-armor": E("chest/breastplate-steel"),
  "toh-cwmod-chem-res": C("potions/bottle-round-green"),
  "toh-cwmod-exp-res": CONT("barrels/keg-metal"),
  "toh-cwmod-familiar": M("symbols/star-solid-gold"),
  "toh-cwmod-hidden-comp": CONT("boxes/chest-wood-small"),
  "toh-cwmod-recounting-crystal": COM("gems/crystal-blue"),
  "toh-cwmod-speed-boost": M("movement/boots-speed-yellow"),
  // Vehículos
  "toh-veh-canoe": ENV("settlement/boat-canoe"),
  "toh-veh-river-barge": ENV("settlement/boat-river"),
  "toh-veh-sand-skimmer": ENV("wilderness/desert-dune"),
  "toh-veh-war-wagon": ENV("settlement/wagon-wood"),
  // Objetos mágicos Cap. 7
  "toh-fletchers-retort-gloves": E("hand/gloves-leather-brown"),
  "toh-soulbound-wraps": E("hand/wraps-cloth-blue"),
  "toh-stasis-stone": COM("gems/gem-blue-faceted"),
  "toh-victory-banner": SUN("flags/banner-red-gold"),
  "toh-campaign-field-tent": ENV("settlement/tent-canvas"),
  "toh-heartglow-lantern": SUN("lights/lantern-gold-glow"),
  "toh-potion-belt": E("waist/belt-leather-potion"),
  "toh-pouch-of-runestones": CONT("bags/pouch-runes-blue"),
  "toh-argent-mantle": E("back/cloak-silver-trimmed"),
  "toh-knight-sergeants-surcoat": E("chest/tabard-red-white"),
  "toh-beads-of-contemplation": E("neck/necklace-beads-gold"),
  "toh-bloodspeed-elixir": C("potions/bottle-round-red"),
  "toh-chain-cilice": E("waist/belt-chain-iron"),
  "toh-cloak-of-tentacles": E("back/cloak-purple-dark"),
  "toh-esquires-rowels": E("feet/boots-leather-brown"),
  "toh-medics-sash": E("waist/sash-white-red"),
  "toh-paired-gauntlets-of-striking": E("hand/gauntlet-iron-spiked"),
  "toh-potion-of-infinite-possibilities": C("potions/bottle-round-rainbow"),
  "toh-serpentine-sandals": E("feet/sandals-leather-green")
});
