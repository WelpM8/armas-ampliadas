/**
 * Locked & Loaded: A Guide to Firearms & The Gunslinger (Drev):
 * - 26 armas de fuego (Simples y Marciales: Heavy, Long, Scatter, Small)
 * - Munición, equipo de aventura y herramientas (Gunsmith's Kit, Gun Oil, Bandolier, Gunner's Pack)
 * - 5 objetos mágicos del Apéndice A
 * - 11 Marcas de fabricante de armas de fuego (Firearm Brands)
 * - 22 Accesorios/Mods de arma de fuego en 5 ranuras (Barrel, Frame, Gear, Receiver, Sight)
 * - 21 Aceites de arma de fuego (24 h o hasta Fiabilidad 1)
 */
const W = (s) => `icons/weapons/${s}.webp`;
const E = (s) => `icons/equipment/${s}.webp`;
const M = (s) => `icons/magic/${s}.webp`;

const LL_SIMPLE_R = { book: "lockedLoaded", group: "firearm", llClass: "simple" };
const LL_MARTIAL_R = { book: "lockedLoaded", group: "firearm", llClass: "martial" };

export const LL_FIREARMS_SIMPLE_R = [
  // Simple Heavy (3)
  ["ll-demolisher", "Demolisher", "Demoledor", "200 gp", "2d4 fire", "10 lb.", "ammunition (range 40/120), ll-explosive (1d4 fire), ll-reliability, ll-reload (2), ll-siege", null, { ...LL_SIMPLE_R, llType: "heavy" }],
  ["ll-jet-blaster", "Jet Blaster", "Cañón de chorro", "150 gp", "---", "25 lb.", "ammunition (range 20/60), ll-bulky, heavy, ll-reliability, ll-reload (3), special, two-handed", null, { ...LL_SIMPLE_R, llType: "heavy" }],
  ["ll-recurve-bolter", "Recurve Bolter", "Ballesta de pólvora", "125 gp", "2d6 piercing", "20 lb.", "ammunition (range 80/160), ll-reliability, ll-reload (4), two-handed", null, { ...LL_SIMPLE_R, llType: "heavy" }],
  // Simple Long (3)
  ["ll-dart-rifle", "Dart Rifle", "Rifle de dardos", "70 gp", "1d6 piercing", "6 lb.", "ammunition (range 60/180), ll-reliability, ll-reload (3), two-handed", null, { ...LL_SIMPLE_R, llType: "long" }],
  ["ll-hunters-rifle", "Hunter's Rifle", "Rifle de cazador", "110 gp", "1d10 piercing", "8 lb.", "ammunition (range 120/480), heavy, ll-reliability, ll-reload (2), two-handed", null, { ...LL_SIMPLE_R, llType: "long" }],
  ["ll-light-carbine", "Light Carbine", "Carabina ligera", "85 gp", "1d8 piercing", "6 lb.", "ammunition (range 80/320), ll-reliability, ll-reload (4), two-handed", null, { ...LL_SIMPLE_R, llType: "long" }],
  // Simple Scatter (2)
  ["ll-blockbuster", "Blockbuster", "Rompemuros", "175 gp", "3d4 bludgeoning", "10 lb.", "ammunition (range 20/60), ll-bulky, heavy, ll-reliability, ll-reload (2), ll-scatter, two-handed", null, { ...LL_SIMPLE_R, llType: "scatter" }],
  ["ll-scattergun", "Scattergun", "Escopeta de perdigones", "125 gp", "2d4 bludgeoning", "8 lb.", "ammunition (range 30/90), ll-reliability, ll-reload (4), ll-scatter, two-handed", null, { ...LL_SIMPLE_R, llType: "scatter" }],
  // Simple Small (4)
  ["ll-coat-pistol", "Coat Pistol", "Pistola de bolsillo", "25 gp", "2 piercing", "1 lb.", "ammunition (range 20/60), light, ll-reliability, ll-reload (2), special", null, { ...LL_SIMPLE_R, llType: "small" }],
  ["ll-hammershot", "Hammershot", "Martillazo", "100 gp", "1d6 piercing", "4 lb.", "ammunition (range 60/240), light, ll-reliability, ll-reload (6)", null, { ...LL_SIMPLE_R, llType: "small" }],
  ["ll-messenger-pistol", "Messenger Pistol", "Pistola mensajera", "110 gp", "1d4 piercing", "3 lb.", "ammunition (range 40/160), light, ll-reliability, ll-reload (5), ll-repeating", null, { ...LL_SIMPLE_R, llType: "small" }],
  ["ll-signal-gun", "Signal Gun", "Pistola de bengalas", "20 gp", "1d4 fire", "2 lb.", "ammunition (range 80/320), light, ll-reliability, ll-reload (2), special", null, { ...LL_SIMPLE_R, llType: "small" }]
];

export const LL_FIREARMS_MARTIAL_R = [
  // Martial Heavy (3)
  ["ll-cyclone", "Cyclone", "Ciclón", "1500 gp", "4d4 slashing", "50 lb.", "ammunition (range 60/240), ll-auto (4), ll-bulky, ll-burst (15ft cube), heavy, ll-reliability, ll-reload (10), ll-repeating, two-handed", null, { ...LL_MARTIAL_R, llType: "heavy" }],
  ["ll-dragon-maw", "Dragon Maw", "Fauces de dragón", "1000 gp", "3d6 fire", "50 lb.", "ammunition (range 30/30), ll-bulky, ll-burst (30ft line), heavy, ll-reliability, ll-reload (6), two-handed", null, { ...LL_MARTIAL_R, llType: "heavy" }],
  ["ll-thunder-cannon", "Thunder Cannon", "Cañón de trueno", "750 gp", "2d6 thunder", "40 lb.", "ammunition (range 60/180), ll-bulky, ll-explosive (1d6 thunder), heavy, ll-reliability, ll-reload (4), ll-siege, two-handed", null, { ...LL_MARTIAL_R, llType: "heavy" }],
  // Martial Long (4)
  ["ll-combat-rifle", "Combat Rifle", "Rifle de combate", "300 gp", "1d12 piercing", "10 lb.", "ammunition (range 150/600), ll-auto (3), heavy, ll-reliability, ll-reload (6), two-handed", null, { ...LL_MARTIAL_R, llType: "long" }],
  ["ll-mariners-carbine", "Mariner's Carbine", "Carabina de marino", "175 gp", "1d8 piercing", "6 lb.", "ammunition (range 80/320), ll-reliability, ll-reload (5), two-handed, special", null, { ...LL_MARTIAL_R, llType: "long" }],
  ["ll-overcharge-rifle", "Overcharge Rifle", "Rifle sobrecargado", "500 gp", "2d10 piercing", "20 lb.", "ammunition (range 500/2000), heavy, ll-reliability, ll-reload (1), two-handed", null, { ...LL_MARTIAL_R, llType: "long" }],
  ["ll-repeating-carbine", "Repeating Carbine (L&L)", "Carabina de repetición (L&L)", "275 gp", "1d10 piercing", "7 lb.", "ammunition (range 100/400), ll-reliability, ll-reload (5), ll-repeating, two-handed", null, { ...LL_MARTIAL_R, llType: "long" }],
  // Martial Scatter (3)
  ["ll-scatter-pistol", "Scatter Pistol", "Pistola de perdigones", "150 gp", "2d4 bludgeoning", "5 lb.", "ammunition (range 20/60), ll-bulky, light, ll-reliability, ll-reload (6), ll-scatter", null, { ...LL_MARTIAL_R, llType: "scatter" }],
  ["ll-shotbolt", "Shotbolt", "Rayo de perdigones", "275 gp", "2d8 bludgeoning", "10 lb.", "ammunition (range 60/180), heavy, ll-reliability, ll-reload (4), ll-repeating, ll-scatter, two-handed", null, { ...LL_MARTIAL_R, llType: "scatter" }],
  ["ll-war-drummer", "War Drummer", "Tambor de guerra", "350 gp", "2d6 bludgeoning", "12 lb.", "ammunition (range 30/90), ll-auto (2), ll-bulky, heavy, ll-reliability, ll-reload (5), ll-scatter, two-handed", null, { ...LL_MARTIAL_R, llType: "scatter" }],
  // Martial Small (4)
  ["ll-arclight-gun", "Arclight Gun", "Pistola de arco voltaico", "100 gp", "1d8 lightning", "2 lb.", "ammunition (range 30/90), light, ll-reliability, ll-reload (4), ll-scatter, special", null, { ...LL_MARTIAL_R, llType: "small" }],
  ["ll-hand-cannon", "Hand Cannon (L&L)", "Cañón de mano (L&L)", "200 gp", "2d6 piercing", "5 lb.", "ammunition (range 80/320), ll-bulky, light, ll-reliability, ll-reload (5)", null, { ...LL_MARTIAL_R, llType: "small" }],
  ["ll-rapid-pistol", "Rapid Pistol", "Pistola rápida", "225 gp", "2d4 piercing", "4 lb.", "ammunition (range 50/200), ll-auto (2), light, ll-reliability, ll-reload (8)", null, { ...LL_MARTIAL_R, llType: "small" }],
  ["ll-tempest", "Tempest", "Tempestad", "275 gp", "2d4 piercing", "6 lb.", "ammunition (range 60/240), ll-auto (3), ll-reliability, ll-reload (10), ll-repeating, two-handed", null, { ...LL_MARTIAL_R, llType: "small" }]
];

export const LL_AMMO = [
  ["ll-firearm-ammo", "Firearm Ammunition (20)", "Munición de arma de fuego (20)", "3 gp", "2 lb.", "firearmBullet", 20, null, { book: "lockedLoaded" }]
];

export const LL_SPECIAL = [
  "ll-arclight-gun",
  "ll-coat-pistol",
  "ll-jet-blaster",
  "ll-mariners-carbine",
  "ll-signal-gun"
];

export const LL_PROPERTIES = [
  { key: "aaLLAuto", en: "Auto", kind: "weapon", param: "number", book: "lockedLoaded", how: "auto" },
  { key: "aaLLBulky", en: "Bulky (L&L)", kind: "weapon", book: "lockedLoaded", how: "auto" },
  { key: "aaLLBurst", en: "Burst", kind: "weapon", param: "text", book: "lockedLoaded", how: "auto" },
  { key: "aaLLExplosive", en: "Explosive", kind: "weapon", param: "text", book: "lockedLoaded", how: "auto" },
  { key: "aaLLReliability", en: "Reliability", kind: "weapon", book: "lockedLoaded", how: "auto" },
  { key: "aaLLReload", en: "Reload (L&L)", kind: "weapon", param: "number", book: "lockedLoaded", how: "activity" },
  { key: "aaLLRepeating", en: "Repeating", kind: "weapon", book: "lockedLoaded", how: "activity" },
  { key: "aaLLScatter", en: "Scatter (L&L)", kind: "weapon", book: "lockedLoaded", how: "auto" },
  { key: "aaLLSiege", en: "Siege", kind: "weapon", book: "lockedLoaded", how: "auto" },
  // Firearm Mods (19 familias / 22 niveles en 5 ranuras: barrel, frame, gear, receiver, sight)
  { key: "aaModBayonet", en: "Bayonet Mod", kind: "weapon", forge: true, modSlot: "gear", book: "lockedLoaded", how: "activity" },
  { key: "aaModEnhancedRail", en: "Enhanced Rail", kind: "weapon", forge: true, modSlot: "sight", book: "lockedLoaded", how: "auto" },
  { key: "aaModIlluminator", en: "Illuminator", kind: "weapon", forge: true, modSlot: "gear", book: "lockedLoaded", how: "auto" },
  { key: "aaModKnockOutBarrel", en: "Knock-Out Barrel", kind: "weapon", forge: true, modSlot: "barrel", book: "lockedLoaded", how: "auto" },
  { key: "aaModSling", en: "Sling Mod", kind: "weapon", forge: true, modSlot: "gear", book: "lockedLoaded", how: "auto" },
  { key: "aaModArcaneReceiver0", en: "Arcane Receiver", kind: "weapon", forge: true, modSlot: "receiver", book: "lockedLoaded", how: "auto" },
  { key: "aaModClarifierScope", en: "Clarifier Scope", kind: "weapon", forge: true, modSlot: "sight", book: "lockedLoaded", how: "note" },
  { key: "aaModDoubleBarrel", en: "Double-Barrel", kind: "weapon", forge: true, modSlot: "barrel", book: "lockedLoaded", how: "auto" },
  { key: "aaModHammerheadChoke", en: "Hammerhead Choke", kind: "weapon", forge: true, modSlot: "barrel", book: "lockedLoaded", how: "auto" },
  { key: "aaModLightBuild", en: "Light Build", kind: "weapon", forge: true, modSlot: "frame", book: "lockedLoaded", how: "auto" },
  { key: "aaModSuppressor", en: "Suppressor", kind: "weapon", forge: true, modSlot: "barrel", book: "lockedLoaded", how: "auto" },
  { key: "aaModArcaneReceiver1", en: "Arcane Receiver (+1)", kind: "weapon", forge: true, modSlot: "receiver", book: "lockedLoaded", how: "auto" },
  { key: "aaModBipodLL", en: "Bipod (L&L)", kind: "weapon", forge: true, modSlot: "gear", book: "lockedLoaded", how: "auto" },
  { key: "aaModExpandedMag", en: "Expanded Magazine", kind: "weapon", forge: true, modSlot: "frame", book: "lockedLoaded", how: "auto" },
  { key: "aaModProofedCasing", en: "Proofed Casing", kind: "weapon", forge: true, modSlot: "frame", book: "lockedLoaded", how: "auto" },
  { key: "aaModTechScope", en: "Tech-Scope", kind: "weapon", forge: true, modSlot: "sight", book: "lockedLoaded", how: "auto" },
  { key: "aaModArcaneReceiver2", en: "Arcane Receiver (+2)", kind: "weapon", forge: true, modSlot: "receiver", book: "lockedLoaded", how: "auto" },
  { key: "aaModHexBreakerRifling", en: "Hex-Breaker Rifling", kind: "weapon", forge: true, modSlot: "barrel", book: "lockedLoaded", how: "auto" },
  { key: "aaModOilTank", en: "Oil Tank", kind: "weapon", forge: true, modSlot: "gear", book: "lockedLoaded", how: "auto" },
  { key: "aaModSeekerScope", en: "Seeker Scope", kind: "weapon", forge: true, modSlot: "sight", book: "lockedLoaded", how: "auto" },
  { key: "aaModSpellSink", en: "Spell Sink", kind: "weapon", forge: true, modSlot: "frame", book: "lockedLoaded", how: "auto" },
  { key: "aaModArcaneReceiver3", en: "Arcane Receiver (+3)", kind: "weapon", forge: true, modSlot: "receiver", book: "lockedLoaded", how: "auto" },
  { key: "aaModDevilScope", en: "Devil Scope", kind: "weapon", forge: true, modSlot: "sight", book: "lockedLoaded", how: "auto" },
  { key: "aaModMasterworkBuild", en: "Masterwork Build", kind: "weapon", forge: true, modSlot: "frame", book: "lockedLoaded", how: "auto" },
  { key: "aaModPrismaticFocuser", en: "Prismatic Focuser", kind: "weapon", forge: true, modSlot: "gear", book: "lockedLoaded", how: "auto" },
  { key: "aaModVolcanicRifling", en: "Volcanic Rifling", kind: "weapon", forge: true, modSlot: "barrel", book: "lockedLoaded", how: "auto" },
  { key: "aaLLRepeatingCrossbow", en: "Repeating Crossbow", kind: "weapon", forge: true, book: "lockedLoaded", how: "auto" },
  { key: "aaShotproof", en: "Shotproof", kind: "equipment", forge: true, book: "lockedLoaded", how: "auto" }
];

export const LL_PROP_ICONS = {
  aaLLAuto: "fa-solid fa-forward-fast",
  aaLLBulky: "fa-solid fa-dumbbell",
  aaLLBurst: "fa-solid fa-burst",
  aaLLExplosive: "fa-solid fa-explosion",
  aaLLReliability: "fa-solid fa-wrench",
  aaLLReload: "fa-solid fa-rotate",
  aaLLRepeating: "fa-solid fa-repeat",
  aaLLScatter: "fa-solid fa-braille",
  aaLLSiege: "fa-solid fa-tower-observation",
  aaModBayonet: "fa-solid fa-khanda",
  aaModEnhancedRail: "fa-solid fa-grip-lines",
  aaModIlluminator: "fa-solid fa-lightbulb",
  aaModKnockOutBarrel: "fa-solid fa-bed",
  aaModSling: "fa-solid fa-link",
  aaModArcaneReceiver0: "fa-solid fa-wand-sparkles",
  aaModClarifierScope: "fa-solid fa-eye",
  aaModDoubleBarrel: "fa-solid fa-equals",
  aaModHammerheadChoke: "fa-solid fa-compress",
  aaModLightBuild: "fa-solid fa-feather",
  aaModSuppressor: "fa-solid fa-volume-xmark",
  aaModArcaneReceiver1: "fa-solid fa-wand-magic",
  aaModBipodLL: "fa-solid fa-arrows-to-dot",
  aaModExpandedMag: "fa-solid fa-battery-full",
  aaModProofedCasing: "fa-solid fa-shield-halved",
  aaModTechScope: "fa-solid fa-crosshairs",
  aaModArcaneReceiver2: "fa-solid fa-wand-magic-sparkles",
  aaModHexBreakerRifling: "fa-solid fa-ban",
  aaModOilTank: "fa-solid fa-oil-can",
  aaModSeekerScope: "fa-solid fa-bullseye",
  aaModSpellSink: "fa-solid fa-bolt",
  aaModArcaneReceiver3: "fa-solid fa-star",
  aaModDevilScope: "fa-solid fa-ghost",
  aaModMasterworkBuild: "fa-solid fa-crown",
  aaModPrismaticFocuser: "fa-solid fa-gem",
  aaModVolcanicRifling: "fa-solid fa-volcano",
  aaLLRepeatingCrossbow: "fa-solid fa-crosshairs",
  aaShotproof: "fa-solid fa-shield-halved"
};

/** 11 Marcas de Fabricante de Armas de Fuego (pp. 24-25). */
export const LL_BRANDS = Object.freeze([
  { key: "aweSons", costMult: 1.5, en: "Awe & Sons", es: "Awe & Sons", motto: "Awe & Sons: Awesome" },
  { key: "bigBrain", costMult: 1, en: "Big Brain Incorporated", es: "Big Brain Incorporated", motto: "Big Brains; Bigger Guns" },
  { key: "bunkerBreaker", costMult: 1.25, en: "Bunker Breaker", es: "Bunker Breaker", motto: "Once a Bunker, Now a Crater" },
  { key: "harrionArms", costMult: 1, en: "Harrion Arms", es: "Harrion Arms", motto: "Everyone's Edge" },
  { key: "hummingbird", costMult: 1.5, en: "Hummingbird", es: "Hummingbird", motto: "Never Stop" },
  { key: "hunterKiller", costMult: 1.5, en: "Hunter-Killer", es: "Hunter-Killer", motto: "All Pain, All Terrain" },
  { key: "progressCo", costMult: 2, en: "The Progress Company", es: "The Progress Company", motto: "Ahead of the Curve" },
  { key: "shootersStock", costMult: 3, en: "The Shooter's Stock", es: "The Shooter's Stock", motto: "Keep Calm and Carry on Shooting" },
  { key: "vortex", costMult: 1.25, en: "Vortex", es: "Vortex", motto: "Get Sucked In" },
  { key: "whisper", costMult: 1.25, en: "Whisper", es: "Whisper", motto: "Don't Get Careless" },
  { key: "youngJunker", costMult: 0.5, en: "The Young Junker", es: "The Young Junker", motto: "Another One's Treasure" }
]);
export const LL_BRAND_BY_KEY = Object.freeze(Object.fromEntries(LL_BRANDS.map(b => [b.key, b])));

/** 21 Aceites de Arma de Fuego (pp. 28-30). */
export const LL_OILS = Object.freeze([
  { id: "ll-oil-peacemaker", baseKey: "peacemaker", en: "Peacemaker Oil", es: "Aceite pacificador", cost: 10, rarity: "common", magical: false,
    enDesc: "Reducing a creature to 0 HP with this firearm knocks it unconscious and stable.",
    esDesc: "Al reducir a una criatura a 0 PG con esta arma de fuego, cae inconsciente y estable." },
  { id: "ll-oil-walloping", baseKey: "walloping", en: "Oil of Walloping", es: "Aceite de impacto", cost: 50, rarity: "common", magical: false, dc: 10,
    enDesc: "Creature hit must succeed on a DC 10 STR save or be knocked prone.",
    esDesc: "La criatura golpeada debe superar una salvación de FUE CD 10 o caer derribada." },
  { id: "ll-oil-silversteam", baseKey: "silversteam", en: "Silversteam Oil", es: "Aceite de vapor argénteo", cost: 100, rarity: "common", magical: false,
    enDesc: "Projectiles count as silvered for overcoming resistance and immunity.",
    esDesc: "Los proyectiles cuentan como plateados para superar resistencias e inmunidades." },
  { id: "ll-oil-arcane-0", baseKey: "arcane", en: "Arcane Oil", es: "Aceite arcano", cost: 200, rarity: "uncommon", magical: true, bonus: 0,
    enDesc: "Projectiles count as magical for overcoming resistance and immunity.",
    esDesc: "Los proyectiles cuentan como mágicos para superar resistencias e inmunidades." },
  { id: "ll-oil-cold-resistant", baseKey: "coldResistant", en: "Cold-Resistant Oil", es: "Aceite anticongelante", cost: 75, rarity: "uncommon", magical: false,
    enDesc: "Cannot lose reliability due to low temperatures and cold weather.",
    esDesc: "No pierde fiabilidad por bajas temperaturas ni clima gélido." },
  { id: "ll-oil-heat-resistant", baseKey: "heatResistant", en: "Heat-Resistant Oil", es: "Aceite termorresistente", cost: 75, rarity: "uncommon", magical: false,
    enDesc: "Cannot lose reliability due to high temperatures and hot weather.",
    esDesc: "No pierde fiabilidad por altas temperaturas ni clima cálido." },
  { id: "ll-oil-silence", baseKey: "silence", en: "Oil of Silence", es: "Aceite del silencio", cost: 100, rarity: "uncommon", magical: true,
    enDesc: "Ranged weapon attacks made with this firearm are silent.",
    esDesc: "Los ataques a distancia realizados con esta arma de fuego son silenciosos." },
  { id: "ll-oil-waterproofing", baseKey: "waterproofing", en: "Waterproofing Oil", es: "Aceite impermeabilizante", cost: 75, rarity: "uncommon", magical: false,
    enDesc: "Cannot lose reliability due to being submerged in water.",
    esDesc: "No pierde fiabilidad por sumergirse en agua." },
  { id: "ll-oil-arcane-1", baseKey: "arcane", en: "Arcane Oil (+1)", es: "Aceite arcano (+1)", cost: 400, rarity: "rare", magical: true, bonus: 1,
    enDesc: "Projectiles are magical and gain a +1 bonus to attack and damage rolls.",
    esDesc: "Los proyectiles son mágicos y otorgan +1 a las tiradas de ataque y daño." },
  { id: "ll-oil-desecrated", baseKey: "desecrated", en: "Desecrated Oil", es: "Aceite profanado", cost: 200, rarity: "rare", magical: true, dmg: "1d6", dmgType: "necrotic", creature: "celestial",
    enDesc: "Ranged attacks deal +1d6 necrotic damage to celestials.",
    esDesc: "Los ataques a distancia infligen +1d6 de daño necrótico a celestiales." },
  { id: "ll-oil-elemental", baseKey: "elemental", en: "Elemental Oil", es: "Aceite elemental", cost: 300, rarity: "rare", magical: true, dmg: "1d4",
    enDesc: "Ranged attacks deal +1d4 acid, cold, fire, lightning, or poison damage.",
    esDesc: "Los ataques a distancia infligen +1d4 de daño de ácido, frío, fuego, relámpago o veneno." },
  { id: "ll-oil-hallowed", baseKey: "hallowed", en: "Hallowed Oil", es: "Aceite consagrado", cost: 250, rarity: "rare", magical: true, dmg: "1d6", dmgType: "radiant", creature: "fiend|undead",
    enDesc: "Ranged attacks deal +1d6 radiant damage to fiends and undead.",
    esDesc: "Los ataques a distancia infligen +1d6 de daño radiante a infernales y no muertos." },
  { id: "ll-oil-supreme-proofing", baseKey: "supremeProofing", en: "Oil of Supreme Proofing", es: "Aceite de sellado supremo", cost: 175, rarity: "rare", magical: false,
    enDesc: "Cannot lose reliability due to harsh environmental conditions (water, mud, temperature).",
    esDesc: "No pierde fiabilidad por inmersión ni condiciones ambientales extremas." },
  { id: "ll-oil-tracer", baseKey: "tracer", en: "Tracer Oil", es: "Aceite trazador", cost: 300, rarity: "rare", magical: true,
    enDesc: "Damaged creature sheds dim light in a 10-ft radius and can't benefit from invisibility until start of your next turn.",
    esDesc: "La criatura dañada emite luz tenue en 10 pies y no se beneficia de invisibilidad hasta el inicio de tu siguiente turno." },
  { id: "ll-oil-arcane-2", baseKey: "arcane", en: "Arcane Oil (+2)", es: "Aceite arcano (+2)", cost: 750, rarity: "veryRare", magical: true, bonus: 2,
    enDesc: "Projectiles are magical and gain a +2 bonus to attack and damage rolls.",
    esDesc: "Los proyectiles son mágicos y otorgan +2 a las tiradas de ataque y daño." },
  { id: "ll-oil-blessed", baseKey: "blessed", en: "Blessed Oil", es: "Aceite bendito", cost: 750, rarity: "veryRare", magical: true,
    enDesc: "On a hit, target takes no damage and instead regains HP equal to half the damage it would have taken.",
    esDesc: "Al impactar, el objetivo no sufre daño y recupera PG iguales a la mitad del daño que habría recibido." },
  { id: "ll-oil-cursed", baseKey: "cursed", en: "Cursed Oil", es: "Aceite maldito", cost: 400, rarity: "veryRare", magical: true,
    enDesc: "Damaged creature can't regain hit points until the start of your next turn.",
    esDesc: "La criatura dañada no puede recuperar puntos de golpe hasta el inicio de tu siguiente turno." },
  { id: "ll-oil-ricochet", baseKey: "ricochet", en: "Ricochet Oil", es: "Aceite de rebote", cost: 500, rarity: "veryRare", magical: true,
    enDesc: "When you miss a ranged attack roll, you can reroll the attack against a different target within 30 feet of the original target.",
    esDesc: "Cuando fallas un ataque a distancia, puedes repetir la tirada contra otro objetivo a 30 pies o menos del original." },
  { id: "ll-oil-vicious", baseKey: "vicious", en: "Vicious Oil", es: "Aceite sañudo", cost: 300, rarity: "veryRare", magical: true, critDmg: 7,
    enDesc: "When you roll a 20 on the attack roll, the target takes +7 extra damage of the firearm's damage type.",
    esDesc: "Con un 20 natural en la tirada de ataque, el objetivo recibe +7 de daño extra del tipo del arma." },
  { id: "ll-oil-arcane-3", baseKey: "arcane", en: "Arcane Oil (+3)", es: "Aceite arcano (+3)", cost: 1250, rarity: "legendary", magical: true, bonus: 3,
    enDesc: "Projectiles are magical and gain a +3 bonus to attack and damage rolls.",
    esDesc: "Los proyectiles son mágicos y otorgan +3 a las tiradas de ataque y daño." },
  { id: "ll-oil-slaying", baseKey: "slaying", en: "Oil of Slaying (Firearm)", es: "Aceite matador (arma de fuego)", cost: 3000, rarity: "legendary", magical: true, dc: 17, slayDmg: "2d8",
    enDesc: "Chosen creature type damaged must make a DC 17 CON save or take +2d8 damage of the firearm's type (half on success).",
    esDesc: "El tipo de criatura elegido debe superar una salvación de CON CD 17 o sufrir +2d8 de daño adicional del tipo del arma (mitad si supera)." }
]);
export const LL_OIL_BY_ID = Object.freeze(Object.fromEntries(LL_OILS.map(o => [o.id, o])));

/** 26 Mods de Arma de Fuego como piezas instalables en La Forja y botín. */
export const LL_MOD_ITEMS = [
  { id: "mod-bayonet", en: "Bayonet (Mod)", es: "Bayoneta (Mod)", cost: 4, weight: 1, kind: "loot", folder: "materials", forUpgrade: "aaModBayonet", book: "lockedLoaded" },
  { id: "mod-enhanced-rail", en: "Enhanced Rail (Mod)", es: "Riel mejorado (Mod)", cost: 20, weight: 1, kind: "loot", folder: "materials", forUpgrade: "aaModEnhancedRail", book: "lockedLoaded" },
  { id: "mod-illuminator", en: "Illuminator (Mod)", es: "Iluminador (Mod)", cost: 40, weight: 1, kind: "loot", folder: "materials", forUpgrade: "aaModIlluminator", book: "lockedLoaded" },
  { id: "mod-knockout-barrel", en: "Knock-Out Barrel (Mod)", es: "Cañón aturdidor (Mod)", cost: 50, weight: 1, kind: "loot", folder: "materials", forUpgrade: "aaModKnockOutBarrel", book: "lockedLoaded" },
  { id: "mod-sling", en: "Sling (Mod)", es: "Correa táctica (Mod)", cost: 2, weight: 1, kind: "loot", folder: "materials", forUpgrade: "aaModSling", book: "lockedLoaded" },
  { id: "mod-arcane-receiver-0", en: "Arcane Receiver (Mod)", es: "Receptor arcano (Mod)", cost: 400, weight: 1, kind: "loot", folder: "materials", rarity: "uncommon", forUpgrade: "aaModArcaneReceiver0", book: "lockedLoaded" },
  { id: "mod-clarifier-scope", en: "Clarifier Scope (Mod)", es: "Mira clarificadora (Mod)", cost: 250, weight: 1, kind: "loot", folder: "materials", rarity: "uncommon", forUpgrade: "aaModClarifierScope", book: "lockedLoaded" },
  { id: "mod-double-barrel", en: "Double-Barrel (Mod)", es: "Doble cañón (Mod)", cost: 200, weight: 1, kind: "loot", folder: "materials", rarity: "uncommon", forUpgrade: "aaModDoubleBarrel", book: "lockedLoaded" },
  { id: "mod-hammerhead-choke", en: "Hammerhead Choke (Mod)", es: "Estrangulador martillo (Mod)", cost: 250, weight: 1, kind: "loot", folder: "materials", rarity: "uncommon", forUpgrade: "aaModHammerheadChoke", book: "lockedLoaded" },
  { id: "mod-light-build", en: "Light Build (Mod)", es: "Armazón ligero (Mod)", cost: 150, weight: 1, kind: "loot", folder: "materials", rarity: "uncommon", forUpgrade: "aaModLightBuild", book: "lockedLoaded" },
  { id: "mod-suppressor", en: "Suppressor (Mod)", es: "Supresor (Mod)", cost: 200, weight: 1, kind: "loot", folder: "materials", rarity: "uncommon", forUpgrade: "aaModSuppressor", book: "lockedLoaded" },
  { id: "mod-arcane-receiver-1", en: "Arcane Receiver +1 (Mod)", es: "Receptor arcano +1 (Mod)", cost: 800, weight: 1, kind: "loot", folder: "materials", rarity: "rare", forUpgrade: "aaModArcaneReceiver1", book: "lockedLoaded" },
  { id: "mod-bipod-ll", en: "Bipod (L&L Mod)", es: "Bípode (L&L Mod)", cost: 300, weight: 1, kind: "loot", folder: "materials", rarity: "rare", forUpgrade: "aaModBipodLL", book: "lockedLoaded" },
  { id: "mod-expanded-mag", en: "Expanded Magazine (Mod)", es: "Cargador ampliado (Mod)", cost: 600, weight: 1, kind: "loot", folder: "materials", rarity: "rare", forUpgrade: "aaModExpandedMag", book: "lockedLoaded" },
  { id: "mod-proofed-casing", en: "Proofed Casing (Mod)", es: "Carcasa sellada (Mod)", cost: 400, weight: 1, kind: "loot", folder: "materials", rarity: "rare", forUpgrade: "aaModProofedCasing", book: "lockedLoaded" },
  { id: "mod-tech-scope", en: "Tech-Scope (Mod)", es: "Mira táctica avanzada (Mod)", cost: 750, weight: 1, kind: "loot", folder: "materials", rarity: "rare", forUpgrade: "aaModTechScope", book: "lockedLoaded" },
  { id: "mod-arcane-receiver-2", en: "Arcane Receiver +2 (Mod)", es: "Receptor arcano +2 (Mod)", cost: 1600, weight: 1, kind: "loot", folder: "materials", rarity: "veryRare", forUpgrade: "aaModArcaneReceiver2", book: "lockedLoaded" },
  { id: "mod-hex-breaker-rifling", en: "Hex-Breaker Rifling (Mod)", es: "Ánima rompeconjuros (Mod)", cost: 2000, weight: 1, kind: "loot", folder: "materials", rarity: "veryRare", forUpgrade: "aaModHexBreakerRifling", book: "lockedLoaded" },
  { id: "mod-oil-tank", en: "Oil Tank (Mod)", es: "Depósito de aceite (Mod)", cost: 1000, weight: 1, kind: "loot", folder: "materials", rarity: "veryRare", forUpgrade: "aaModOilTank", book: "lockedLoaded" },
  { id: "mod-seeker-scope", en: "Seeker Scope (Mod)", es: "Mira buscadora (Mod)", cost: 2500, weight: 1, kind: "loot", folder: "materials", rarity: "veryRare", forUpgrade: "aaModSeekerScope", book: "lockedLoaded" },
  { id: "mod-spell-sink", en: "Spell Sink (Mod)", es: "Sumidero arcano (Mod)", cost: 1500, weight: 1, kind: "loot", folder: "materials", rarity: "veryRare", forUpgrade: "aaModSpellSink", book: "lockedLoaded" },
  { id: "mod-arcane-receiver-3", en: "Arcane Receiver +3 (Mod)", es: "Receptor arcano +3 (Mod)", cost: 3200, weight: 1, kind: "loot", folder: "materials", rarity: "legendary", forUpgrade: "aaModArcaneReceiver3", book: "lockedLoaded" },
  { id: "mod-devil-scope", en: "Devil Scope (Mod)", es: "Mira diabólica (Mod)", cost: 8000, weight: 1, kind: "loot", folder: "materials", rarity: "legendary", forUpgrade: "aaModDevilScope", book: "lockedLoaded" },
  { id: "mod-masterwork-build", en: "Masterwork Build (Mod)", es: "Armazón maestro (Mod)", cost: 7500, weight: 1, kind: "loot", folder: "materials", rarity: "legendary", forUpgrade: "aaModMasterworkBuild", book: "lockedLoaded" },
  { id: "mod-prismatic-focuser", en: "Prismatic Focuser (Mod)", es: "Focalizador prismático (Mod)", cost: 6000, weight: 1, kind: "loot", folder: "materials", rarity: "legendary", forUpgrade: "aaModPrismaticFocuser", book: "lockedLoaded" },
  { id: "mod-volcanic-rifling", en: "Volcanic Rifling (Mod)", es: "Ánima volcánica (Mod)", cost: 10000, weight: 1, kind: "loot", folder: "materials", rarity: "legendary", forUpgrade: "aaModVolcanicRifling", book: "lockedLoaded" }
];

/** Equipo de aventura, herramientas y objetos mágicos de Locked & Loaded. */
export const LL_GEAR = [
  { id: "ll-bandolier", en: "Bandolier (L&L)", es: "Bandolera (L&L)", cost: 2, weight: 2, kind: "equipment", folder: "gear", book: "lockedLoaded" },
  { id: "ll-gun-oil", en: "Gun Oil", es: "Aceite de mantenimiento", cost: 1, weight: 0.5, kind: "consumable", folder: "gear", book: "lockedLoaded",
    use: { type: "utility", activation: "special" } },
  { id: "ll-gunsmiths-kit", en: "Gunsmith's Kit", es: "Kit de armero de fuego", cost: 25, weight: 6, kind: "tool", folder: "gear", book: "lockedLoaded",
    baseItem: "gunsmith", ability: "dex", use: { type: "utility", activation: "special" } },
  { id: "ll-gunners-pack", en: "Gunner's Pack", es: "Equipo de pistolero", cost: 45, weight: 39, kind: "equipment", folder: "gear", book: "lockedLoaded" },
  // Apéndice A: Objetos mágicos
  { id: "ll-duergar-gunner-hat", en: "Duergar Gunner Hat", es: "Sombrero de artillero duergar", cost: 2500, weight: 1, kind: "equipment", folder: "gear", rarity: "rare", attunement: true, book: "lockedLoaded",
    passiveEffects: [["system.traits.languages.value", "add", "undercommon"]] },
  { id: "ll-efficient-bandolier", en: "Efficient Bandolier", es: "Bandolera eficiente", cost: 500, weight: 2, kind: "equipment", folder: "gear", rarity: "uncommon", book: "lockedLoaded" },
  { id: "ll-holster-of-holding", en: "Holster of Holding", es: "Funda de contención", cost: 500, weight: 2, kind: "equipment", folder: "gear", rarity: "uncommon", attunement: true, book: "lockedLoaded" },
  { id: "ll-pocket-dragon", en: "Pocket Dragon", es: "Dragón de bolsillo", cost: 100, weight: 0.5, kind: "equipment", folder: "gear", rarity: "common", book: "lockedLoaded",
    use: { type: "utility", activation: "action" } },
  { id: "ll-scabbard-of-holding", en: "Scabbard of Holding", es: "Vaina de contención", cost: 500, weight: 2, kind: "equipment", folder: "gear", rarity: "uncommon", attunement: true, book: "lockedLoaded" },
  // Aceites de arma de fuego
  ...LL_OILS.map(o => ({
    id: o.id,
    en: o.en,
    es: o.es,
    cost: o.cost,
    weight: 0.5,
    kind: "consumable",
    folder: "weaponOils",
    rarity: o.rarity,
    book: "lockedLoaded",
    use: { type: "utility", activation: "special" }
  })),
  ...LL_MOD_ITEMS
];

export const LL_ICONS = {
  "ll-demolisher": W("guns/gun-blunderbuss-gold"),
  "ll-jet-blaster": "icons/commodities/tech/tube-chamber-lightning.webp",
  "ll-recurve-bolter": W("crossbows/crossbow-heavy-black"),
  "ll-dart-rifle": W("guns/gun-blunderbuss-gold"),
  "ll-hunters-rifle": W("guns/gun-blunderbuss-gold"),
  "ll-light-carbine": W("guns/gun-blunderbuss-gold"),
  "ll-blockbuster": W("guns/gun-blunderbuss-gold"),
  "ll-scattergun": W("guns/gun-blunderbuss-gold"),
  "ll-coat-pistol": W("guns/gun-purple"),
  "ll-hammershot": W("guns/gun-purple"),
  "ll-messenger-pistol": W("guns/gun-purple"),
  "ll-signal-gun": W("guns/gun-purple"),
  "ll-cyclone": W("guns/gun-blunderbuss-gold"),
  "ll-dragon-maw": M("fire/beam-jet-stream-embers"),
  "ll-thunder-cannon": W("guns/gun-blunderbuss-gold"),
  "ll-combat-rifle": W("guns/gun-blunderbuss-gold"),
  "ll-mariners-carbine": W("guns/gun-blunderbuss-gold"),
  "ll-overcharge-rifle": W("guns/gun-blunderbuss-gold"),
  "ll-repeating-carbine": W("guns/gun-blunderbuss-gold"),
  "ll-scatter-pistol": W("guns/gun-purple"),
  "ll-shotbolt": W("guns/gun-blunderbuss-gold"),
  "ll-war-drummer": W("guns/gun-blunderbuss-gold"),
  "ll-arclight-gun": W("guns/gun-purple"),
  "ll-hand-cannon": W("guns/gun-purple"),
  "ll-rapid-pistol": W("guns/gun-purple"),
  "ll-tempest": W("guns/gun-blunderbuss-gold"),
  "ll-firearm-ammo": W("ammunition/bullets-cartridge-shell-gray"),
  "ll-bandolier": "icons/sundries/survival/leather-strap-brown.webp",
  "ll-gun-oil": "icons/commodities/materials/liquid-orange.webp",
  "ll-gunsmiths-kit": "icons/tools/smith/tongs-steel-grey.webp",
  "ll-gunners-pack": "icons/containers/bags/pack-leather-brown.webp",
  "ll-duergar-gunner-hat": E("head/hat-wide-brim-leather-brown"),
  "ll-efficient-bandolier": "icons/sundries/survival/leather-strap-brown.webp",
  "ll-holster-of-holding": "icons/containers/bags/pouch-leather-brown.webp",
  "ll-pocket-dragon": M("fire/flame-burning-embers-orange"),
  "ll-scabbard-of-holding": "icons/containers/bags/pouch-leather-red.webp",
  ...Object.fromEntries(LL_OILS.map(o => [o.id, o.magical ? "icons/consumables/potions/potion-flask-corked-blue.webp" : "icons/consumables/potions/potion-flask-corked-orange.webp"])),
  ...Object.fromEntries(LL_MOD_ITEMS.map(m => [m.id, "icons/commodities/tech/cog-steel.webp"]))
};
