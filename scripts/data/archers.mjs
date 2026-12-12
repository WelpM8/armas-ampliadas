/**
 * The Archer's Armory (Will Zielinski) — Armas a distancia mágicas y mundanas, y munición especializada.
 */

export const ARCHERS_WEAPONS = [
  // Armas mágicas (pp. 7-8)
  {
    id: "stormcaller-longbow", en: "Stormcaller Longbow", es: "Arco largo invocador de tormentas",
    category: "martialR", base: "longbow", kind: "weapon", weight: 3, cost: 2500, rarity: "rare", magicalBonus: 1,
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 },
    props: ["amm", "two", "mgc"], book: "archersArmory",
    archersAct: "stormcaller"
  },
  {
    id: "clockwork-crossbow", en: "Clockwork Crossbow", es: "Ballesta de relojería",
    category: "martialR", base: "handcrossbow", kind: "weapon", weight: 3, cost: 2500, rarity: "rare", magicalBonus: 1,
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 30, long: 120 },
    props: ["lgt", "amm", "lod", "mgc"], book: "archersArmory",
    archersAct: "clockwork"
  },
  {
    id: "phantom-string-longbow", en: "Phantom String Longbow", es: "Arco largo de cuerda espectral",
    category: "martialR", base: "longbow", kind: "weapon", weight: 2, cost: 2500, rarity: "rare", magicalBonus: 1,
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 },
    props: ["hvy", "amm", "two", "mgc"], book: "archersArmory",
    archersAct: "phantom"
  },
  {
    id: "volatic-crossbow", en: "Volatic Crossbow", es: "Ballesta voltaica",
    category: "martialR", base: "heavycrossbow", kind: "weapon", weight: 6, cost: 8000, rarity: "veryRare", magicalBonus: 1,
    damage: { number: 1, die: 10, types: ["force"] }, range: { value: 80, long: 320 },
    props: ["amm", "mgc"], book: "archersArmory",
    uses: { max: "8", recovery: [] },
    archersAct: "volatic"
  },
  {
    id: "tricksters-shortbow", en: "Trickster's Shortbow", es: "Arco corto del embaucador",
    category: "simpleR", base: "shortbow", kind: "weapon", weight: 2, cost: 2500, rarity: "rare", magicalBonus: 1,
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 80, long: 320 },
    props: ["amm", "two", "mgc"], book: "archersArmory",
    archersAct: "trickster"
  },
  {
    id: "ghasts-kiss", en: "Ghast's Kiss", es: "Beso de ghast",
    category: "martialR", base: "lightcrossbow", kind: "weapon", weight: 5, cost: 7500, rarity: "veryRare", magicalBonus: 1, attunement: "required",
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 80, long: 320 },
    props: ["amm", "two", "lod", "mgc"], book: "archersArmory",
    uses: { max: "3", recovery: [{ period: "day", type: "recoverAll" }] },
    archersAct: "ghast"
  },
  {
    id: "lifestealer-crossbow", en: "Lifestealer Crossbow", es: "Ballesta robavida",
    category: "martialR", base: "lightcrossbow", kind: "weapon", weight: 5, cost: 7500, rarity: "veryRare", magicalBonus: 1, attunement: "required",
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 80, long: 320 },
    props: ["amm", "two", "lod", "mgc"], book: "archersArmory",
    uses: { max: "3", recovery: [{ period: "day", type: "recoverAll" }] },
    archersAct: "lifestealer"
  },
  {
    id: "the-imitator", en: "The Imitator", es: "La imitadora",
    category: "simpleR", base: "shortbow", kind: "weapon", weight: 2, cost: 6500, rarity: "veryRare", magicalBonus: 1, attunement: "required",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 80, long: 320 },
    props: ["amm", "two", "mgc"], book: "archersArmory",
    uses: { max: "1", recovery: [{ period: "lr", type: "recoverAll" }] },
    archersAct: "imitator"
  },
  {
    id: "venomfang", en: "Venomfang", es: "Colmillo venenoso",
    category: "martialR", base: "handcrossbow", kind: "weapon", weight: 3, cost: 2800, rarity: "rare", magicalBonus: 1,
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 30, long: 120 },
    props: ["lgt", "amm", "lod", "mgc"], book: "archersArmory",
    uses: { max: "1", recovery: [{ period: "day", type: "recoverAll" }] },
    archersAct: "venomfang"
  },

  // Armas no mágicas (pp. 9-10)
  {
    id: "whisperwind-bow", en: "Whisperwind Bow", es: "Arco susurraviento",
    category: "simpleR", base: "shortbow", kind: "weapon", weight: 2, cost: 150, rarity: "uncommon",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 80, long: 320 },
    props: ["amm", "two", "aaCovert", "aaWhisperString"], book: "archersArmory"
  },
  {
    id: "quickshot-crossbow", en: "Quickshot Crossbow", es: "Ballesta de tiro rápido",
    category: "martialR", base: "handcrossbow", kind: "weapon", weight: 1, cost: 250, rarity: "uncommon",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 30, long: 120 },
    props: ["lgt", "amm", "aaRepeater"], book: "archersArmory"
  },
  {
    id: "snipers-longbow", en: "Sniper's Longbow", es: "Arco largo de francotirador",
    category: "martialR", base: "longbow", kind: "weapon", weight: 4, cost: 200, rarity: "uncommon",
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 },
    props: ["hvy", "amm", "two", "aaTrueFlight"], book: "archersArmory"
  },
  {
    id: "enforcers-crossbow", en: "Enforcer's Crossbow", es: "Ballesta de ejecutor",
    category: "martialR", base: "heavycrossbow", kind: "weapon", weight: 20, cost: 150, rarity: "uncommon",
    damage: { number: 1, die: 12, types: ["piercing"] }, range: { value: 100, long: 400 },
    props: ["hvy", "amm", "two", "lod", "aaStrength"], values: { aaStrength: 14 }, book: "archersArmory"
  },
  {
    id: "dragonbane-crossbow", en: "Dragonbane Crossbow", es: "Ballesta matadragones",
    category: "martialR", base: "heavycrossbow", kind: "weapon", weight: 30, cost: 5000, rarity: "veryRare",
    damage: { number: 1, die: 10, types: ["piercing"] }, range: { value: 100, long: 400 },
    props: ["hvy", "amm", "two", "lod", "aaSlaying"], values: { aaSlaying: "dragon" }, book: "archersArmory"
  },
  {
    id: "volleyshot-shortbow", en: "Volleyshot Shortbow", es: "Arco corto de descarga",
    category: "simpleR", base: "shortbow", kind: "weapon", weight: 3, cost: 180, rarity: "uncommon",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 80, long: 320 },
    props: ["amm", "two", "aaScatter"], values: { aaScatter: { shape: "cone", size: 15 } }, scatterDamage: { number: 1, denomination: 4, types: ["piercing"] }, book: "archersArmory"
  },
  {
    id: "bladed-longbow", en: "Bladed Longbow", es: "Arco largo con hojas",
    category: "martialR", base: "longbow", kind: "weapon", weight: 5, cost: 120, rarity: "uncommon",
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 },
    props: ["hvy", "amm", "two"], book: "archersArmory"
  },
  {
    id: "netcaster-crossbow", en: "Netcaster Crossbow", es: "Ballesta lanzaredes",
    category: "martialR", base: "lightcrossbow", kind: "weapon", weight: 3, cost: 150, rarity: "uncommon",
    damage: { number: 1, die: 4, types: ["bludgeoning"] }, range: { value: 80, long: 320 },
    props: ["amm", "two", "lod"], book: "archersArmory"
  },
  {
    id: "handheld-ballista", en: "Handheld Ballista", es: "Balista portátil",
    category: "martialR", base: "heavycrossbow", kind: "weapon", weight: 30, cost: 750, rarity: "rare",
    damage: { number: 1, die: 10, types: ["piercing"] }, range: { value: 100, long: 400 },
    props: ["hvy", "amm", "two", "lod", "aaStrength", "aaDemolish", "spc"], values: { aaStrength: 15 }, book: "archersArmory"
  },
  {
    id: "boomerang-bow", en: "Boomerang Bow", es: "Arco búmeran",
    category: "simpleR", base: "shortbow", kind: "weapon", weight: 2, cost: 120, rarity: "uncommon",
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 80, long: 320 },
    props: ["amm", "two", "thr", "aaReturn"], book: "archersArmory"
  },
  {
    id: "excessively-curved-bow", en: "Excessively Curved Bow", es: "Arco excesivamente curvo",
    category: "martialR", base: "longbow", kind: "weapon", weight: 3, cost: 600, rarity: "rare",
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 },
    props: ["hvy", "amm", "two", "aaCurvedLimbs"], book: "archersArmory"
  }
];

export const ARCHERS_AMMO = [
  { id: "ice-arrows", en: "Ice Arrows (5)", es: "Flechas de hielo (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.25, cost: { value: 100, denomination: "gp" }, book: "archersArmory" },
  { id: "lightning-arrows", en: "Lightning Arrows (5)", es: "Flechas de rayo (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.25, cost: { value: 100, denomination: "gp" }, book: "archersArmory" },
  { id: "poison-arrows", en: "Poison Arrows (5)", es: "Flechas de veneno (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.25, cost: { value: 100, denomination: "gp" }, book: "archersArmory" },
  { id: "acid-arrows", en: "Acid Arrows (5)", es: "Flechas de ácido (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.25, cost: { value: 100, denomination: "gp" }, book: "archersArmory" },
  { id: "thunder-arrows", en: "Thunder Arrows (5)", es: "Flechas de trueno (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.25, cost: { value: 175, denomination: "gp" }, book: "archersArmory" },
  { id: "rope-arrows", en: "Rope Arrows (5)", es: "Flechas con cuerda (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 1, cost: { value: 15, denomination: "gp" }, book: "archersArmory" },
  { id: "smoke-arrows", en: "Smoke Arrows (5)", es: "Flechas de humo (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.5, cost: { value: 100, denomination: "gp" }, book: "archersArmory" },
  { id: "armor-piercing-arrows", en: "Armor-Piercing Arrows (5)", es: "Flechas perforacorazas (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.5, cost: { value: 200, denomination: "gp" }, book: "archersArmory" },
  { id: "charm-arrows", en: "Charm Arrows (1)", es: "Flechas de hechizo (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 60, denomination: "gp" }, book: "archersArmory" },
  { id: "mark-hunter-arrows", en: "Mark of the Hunter Arrows (1)", es: "Flechas de marca del cazador (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 50, denomination: "gp" }, book: "archersArmory" },
  { id: "suppressing-arrows", en: "Suppressing Arrows (1)", es: "Flechas supresoras (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 75, denomination: "gp" }, book: "archersArmory" },
  { id: "flash-arrows", en: "Flash Arrows (1)", es: "Flechas de destello (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 60, denomination: "gp" }, book: "archersArmory" },
  { id: "holy-arrows", en: "Holy Arrows (5)", es: "Flechas sagradas (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.25, cost: { value: 250, denomination: "gp" }, book: "archersArmory" },
  { id: "corruption-arrows", en: "Arrows of Corruption (1)", es: "Flechas de corrupción (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 100, denomination: "gp" }, book: "archersArmory" },
  { id: "life-leeching-arrows", en: "Life-Leeching Arrows (1)", es: "Flechas drenavida (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 175, denomination: "gp" }, book: "archersArmory" },
  { id: "cowardice-arrows", en: "Arrows of Cowardice (1)", es: "Flechas de cobardía (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 60, denomination: "gp" }, book: "archersArmory" },
  { id: "polymorph-arrows", en: "Polymorph Arrows (1)", es: "Flechas de polimorfia (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 500, denomination: "gp" }, book: "archersArmory" },
  { id: "razor-arrows", en: "Razor Arrows (5)", es: "Flechas de cuchilla (5)", kind: "ammo", ammoType: "arrow", quantity: 5, weight: 0.25, cost: { value: 125, denomination: "gp" }, book: "archersArmory" },
  { id: "explosive-arrows", en: "Explosive Arrows (1)", es: "Flechas explosivas (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 60, denomination: "gp" }, book: "archersArmory" },
  { id: "boxing-arrows", en: "Boxing Arrows (1)", es: "Flechas de boxeo (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 60, denomination: "gp" }, book: "archersArmory" },
  { id: "teleportation-arrows", en: "Teleportation Arrows (1)", es: "Flechas de teletransporte (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 300, denomination: "gp" }, book: "archersArmory" },
  { id: "disruptor-arrows", en: "Disruptor Arrows (1)", es: "Flechas disruptoras (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 300, denomination: "gp" }, book: "archersArmory" },
  { id: "seeker-arrows", en: "Seeker Arrows (1)", es: "Flechas buscadoras (1)", kind: "ammo", ammoType: "arrow", quantity: 1, weight: 0.05, cost: { value: 450, denomination: "gp" }, book: "archersArmory" },
  { id: "net-canister", en: "Net Canisters (5)", es: "Cápsulas de red (5)", kind: "ammo", ammoType: "crossbowBolt", quantity: 5, weight: 2.5, cost: { value: 25, denomination: "gp" }, book: "archersArmory" }
];

export const ARCHERS_ICONS = {
  "stormcaller-longbow": "icons/weapons/bows/longbow-recurve-blue.webp",
  "clockwork-crossbow": "icons/weapons/crossbows/crossbow-golden-bolt.webp",
  "phantom-string-longbow": "icons/weapons/bows/longbow-recurve-white-blue.webp",
  "volatic-crossbow": "icons/weapons/crossbows/crossbow-heavy-steel.webp",
  "tricksters-shortbow": "icons/weapons/bows/shortbow-feather-gold.webp",
  "ghasts-kiss": "icons/weapons/crossbows/crossbow-skull-purple.webp",
  "lifestealer-crossbow": "icons/weapons/crossbows/crossbow-ornate-gold.webp",
  "the-imitator": "icons/weapons/bows/shortbow-ornate-purple.webp",
  "venomfang": "icons/weapons/crossbows/crossbow-green-venom.webp",
  "whisperwind-bow": "icons/weapons/bows/shortbow-white.webp",
  "quickshot-crossbow": "icons/weapons/crossbows/crossbow-hand-wood.webp",
  "snipers-longbow": "icons/weapons/bows/longbow-steel-dark.webp",
  "enforcers-crossbow": "icons/weapons/crossbows/crossbow-heavy-iron.webp",
  "dragonbane-crossbow": "icons/weapons/crossbows/crossbow-heavy-black.webp",
  "volleyshot-shortbow": "icons/weapons/bows/shortbow-recurve.webp",
  "bladed-longbow": "icons/weapons/bows/longbow-recurve-brown.webp",
  "netcaster-crossbow": "icons/weapons/crossbows/crossbow-net-brown.webp",
  "handheld-ballista": "icons/weapons/crossbows/crossbow-siege-iron.webp",
  "boomerang-bow": "icons/weapons/bows/shortbow-recurve.webp",
  "excessively-curved-bow": "icons/weapons/bows/longbow-curved-ornate.webp",
  "ice-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "lightning-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "poison-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "acid-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "thunder-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "rope-arrows": "icons/weapons/ammunition/arrow-broadhead.webp",
  "smoke-arrows": "icons/weapons/ammunition/arrow-broadhead.webp",
  "armor-piercing-arrows": "icons/weapons/ammunition/arrows-war-white.webp",
  "charm-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "mark-hunter-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "suppressing-arrows": "icons/weapons/ammunition/arrows-war-white.webp",
  "flash-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "holy-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "corruption-arrows": "icons/weapons/ammunition/arrow-broadhead.webp",
  "life-leeching-arrows": "icons/weapons/ammunition/arrows-war-red.webp",
  "cowardice-arrows": "icons/weapons/ammunition/arrow-broadhead.webp",
  "polymorph-arrows": "icons/weapons/ammunition/arrows-fletching-white.webp",
  "razor-arrows": "icons/weapons/ammunition/arrows-war-red.webp",
  "explosive-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "boxing-arrows": "icons/weapons/ammunition/arrows-bodkin-yellow-red.webp",
  "teleportation-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "disruptor-arrows": "icons/weapons/ammunition/arrow-broadhead.webp",
  "seeker-arrows": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "net-canister": "icons/magic/control/debuff-chains-ropes-net-white.webp"
};

export const ARCHERS_SPECIAL = [...ARCHERS_WEAPONS, ...ARCHERS_AMMO].map(e => e.id);
