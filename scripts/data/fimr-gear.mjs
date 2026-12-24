/**
 * *Forged in Magic: REFORGED* (Arcanis 5E) — Cap. 1 (Alquimia, Elixires, Aceites y Pociones),
 * Cap. 3 (Artefactos), Cap. 4 (Fetiches), Cap. 5 (Anillos), Cap. 6 (Varas, Bastones y Varitas),
 * Cap. 8 (Objetos Maravillosos), Cap. 9 (Lingotes de materiales) y Cap. 10 (25 Runas de Arcanis).
 */

const E = (p) => `icons/equipment/${p}.webp`;
const M = (p) => `icons/magic/${p}.webp`;
const C = (p) => `icons/commodities/${p}.webp`;
const W = (p) => `icons/weapons/${p}.webp`;
const T = (p) => `icons/tools/${p}.webp`;

const g = (id, en, es, { cost = 100, weight = 1, kind = "equipment", folder = "gear", rarity = "uncommon", attunement = "", subtype, use, extra, uses, cursed, passiveEffects } = {}) => ({
  id, en, es, cost, weight, kind, folder, rarity, ...(attunement ? { attunement } : {}), ...(subtype ? { subtype } : {}),
  ...(use ? { use } : {}), ...(extra ? { extra } : {}), ...(uses ? { uses } : {}), ...(cursed ? { cursed: true } : {}),
  ...(passiveEffects ? { passiveEffects } : {}), book: "fimr"
});

// ── Cap. 9: Lingotes de materiales especiales ────────────────────────────────
export const FIMR_MATERIAL_INGOTS = Object.freeze([
  { id: "fervidite-ingot", en: "Fervidite ingot", es: "Lingote de fervidita", cost: 1000, weight: 2, kind: "loot", folder: "materials", rarity: "rare", forMaterial: "fervidite", book: "fimr" },
  { id: "glass-steel-ingot", en: "Glass steel ingot", es: "Lingote de acero vítreo", cost: 1000, weight: 1, kind: "loot", folder: "materials", rarity: "rare", forMaterial: "glassSteel", book: "fimr" },
  { id: "sarishan-steel-ingot", en: "Sarishan steel ingot", es: "Lingote de acero de Sarish", cost: 200, weight: 2, kind: "loot", folder: "materials", rarity: "uncommon", forMaterial: "sarishanSteel", book: "fimr" },
  { id: "tempered-sarishan-ingot", en: "Tempered Sarishan steel ingot", es: "Lingote de acero de Sarish templado", cost: 2000, weight: 2, kind: "loot", folder: "materials", rarity: "veryRare", forMaterial: "temperedSarishan", book: "fimr" }
]);

// ── Cap. 1: Alquimia (10) ────────────────────────────────────────────────────
export const FIMR_ALCHEMICAL = Object.freeze([
  g("fimr-blood-paste", "Blood Paste", "Pasta de sangre", { cost: 40, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "common", use: { type: "heal", heal: [1, 6], activation: "special", range: "self", affects: "self" } }),
  g("fimr-combustible-sphere", "Combustible Sphere", "Esfera combustible", { cost: 50, weight: 1, kind: "consumable", subtype: "trinket", folder: "bombs", rarity: "common", use: { type: "damage", range: 20, damage: [[1, 6, "fire"], [1, 6, "thunder"]] } }),
  g("fimr-flash-sphere", "Flash Sphere", "Esfera cegadora", { cost: 50, weight: 1, kind: "consumable", subtype: "trinket", folder: "bombs", rarity: "common", use: { type: "save", ability: "con", dc: 10, area: ["radius", 5], range: 20, blind: true } }),
  g("fimr-frost-sphere", "Frost Sphere", "Esfera gélida", { cost: 50, weight: 1, kind: "consumable", subtype: "trinket", folder: "bombs", rarity: "common", use: { type: "damage", range: 20, damage: [[2, 6, "cold"]] } }),
  g("fimr-glow-dust", "Glow Dust", "Polvo luminoso", { cost: 25, weight: 0.5, kind: "consumable", subtype: "trinket", folder: "gear", rarity: "common", use: { type: "utility", area: ["square", 10], range: "touch" } }),
  g("fimr-gum-bag", "Gum Bag", "Bolsa de goma", { cost: 50, weight: 1, kind: "consumable", subtype: "trinket", folder: "bombs", rarity: "common", use: { type: "save", ability: "str", dc: 15, range: 20, restrain: true } }),
  g("fimr-moon-ink", "Moon Ink", "Tinta lunar", { cost: 25, weight: 0.1, kind: "consumable", subtype: "trinket", folder: "gear", rarity: "common" }),
  g("fimr-refreshing-brew", "Refreshing Brew", "Brebaje refrescante", { cost: 40, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "common", use: { type: "utility", activation: "special", range: "self", affects: "self" } }),
  g("fimr-smelling-salts", "Smelling Salts", "Sales aromáticas", { cost: 40, weight: 0.1, kind: "consumable", subtype: "potion", folder: "potions", rarity: "common", use: { type: "utility", range: "touch" } }),
  g("fimr-sweet-water", "Sweet Water", "Agua dulce", { cost: 25, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "common", use: { type: "utility", range: "touch" } })
]);

// ── Cap. 1: Elixires, Aceites y Pociones (28) ────────────────────────────────
export const FIMR_POTIONS = Object.freeze([
  g("fimr-draught-saddle-born", "Draught of the Saddle Born", "Brebaje del nacido en la silla", { cost: 350, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-elixir-longevity", "Elixir of Longevity", "Elixir de longevidad", { cost: 15000, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "legendary", use: { type: "save", ability: "con", dc: 25, range: "self", affects: "self" } }),
  g("fimr-elixir-red-fury", "Elixir of Red Fury", "Elixir de furia roja", { cost: 500, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-elixir-skins", "Elixir of Skins", "Elixir de pieles", { cost: 450, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", activation: "bonus", range: "self", affects: "self" } }),
  g("fimr-elixir-oracle", "Elixir of the Oracle", "Elixir del oráculo", { cost: 2500, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "veryRare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-elixir-valinor-heart", "Elixir of the Valinor's Heart", "Elixir del corazón del Valinor", { cost: 3500, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "veryRare", use: { type: "utility", range: "self", affects: "self" }, extra: { type: "damage", activation: "special", range: "self", damage: [[4, 10, "poison"]] } }),
  g("fimr-fury-elixir", "Fury Elixir", "Elixir de furia", { cost: 200, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "uncommon", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-ghost-guard-potion", "Ghost Guard Potion", "Poción de guardia espectral", { cost: 400, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-ghoststep-draught", "Ghoststep Draught", "Brebaje de paso fantasmal", { cost: 2000, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "veryRare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-holy-tiger-draught", "Holy Tiger Draught", "Brebaje del tigre sagrado", { cost: 500, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-mindfire", "Mindfire", "Fuego mental", { cost: 2500, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "veryRare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-oil-beast-repulsion", "Oil of Beast Repulsion", "Aceite de repulsión de bestias", { cost: 400, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "save", ability: "wis", dc: 19, area: ["radius", 30], range: "self", fear: true } }),
  g("fimr-oil-deflection", "Oil of Deflection", "Aceite de desvío", { cost: 600, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", activation: "minute", range: "self", affects: "self" }, uses: { max: "3", recovery: [], autoDestroy: true } }),
  g("fimr-oil-puissance", "Oil of Puissance", "Aceite de pujanza", { cost: 450, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "heal", temp: "10", range: "self", affects: "self" } }),
  g("fimr-oil-pyrotechnics", "Oil of Pyrotechnics", "Aceite de pirotecnia", { cost: 400, weight: 0.5, kind: "consumable", subtype: "potion", folder: "bombs", rarity: "rare", use: { type: "save", ability: "dex", dc: 14, area: ["radius", 10], range: 20, damage: [[3, 8, "fire"], [3, 8, "thunder"]] } }),
  g("fimr-oil-scent-masking", "Oil of Scent Masking", "Aceite enmascarador de olor", { cost: 150, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "uncommon", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-potion-bloodmastery-lesser", "Potion of Bloodmastery, Lesser", "Poción de maestría sanguínea menor", { cost: 600, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-potion-bloodmastery-greater", "Potion of Bloodmastery, Greater", "Poción de maestría sanguínea mayor", { cost: 3000, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "veryRare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-potion-mist", "Potion of Mist", "Poción de niebla", { cost: 500, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", activation: "reaction", range: "self", affects: "self" } }),
  g("fimr-potion-poison-spittle", "Potion of Poison Spittle", "Poción de saliva venenosa", { cost: 450, weight: 0.5, kind: "consumable", subtype: "potion", folder: "poisons", rarity: "rare", use: { type: "save", ability: "con", dc: 13, range: 30, damage: [[3, 8, "poison"]], poison: true } }),
  g("fimr-potion-putrescence", "Potion of Putrescence", "Poción de putrefacción", { cost: 150, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "uncommon", use: { type: "save", ability: "con", dc: 15, area: ["radius", 10], range: "self", poison: true } }),
  g("fimr-potion-satiety", "Potion of Satiety", "Poción de saciedad", { cost: 300, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-potion-steely-nerves", "Potion of Steely Nerves", "Poción de nervios de acero", { cost: 150, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "uncommon", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-potion-uncanny-alertness", "Potion of Uncanny Alertness", "Poción de alerta sobrenatural", { cost: 400, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-sanctified-oil", "Sanctified Oil", "Aceite santificado", { cost: 200, weight: 0.5, kind: "consumable", subtype: "potion", folder: "weaponOils", rarity: "uncommon" }),
  g("fimr-voei-skin-salve", "Voei Skin Salve", "Ungüento de piel voei", { cost: 3000, weight: 1, kind: "consumable", subtype: "potion", folder: "potions", rarity: "veryRare", use: { type: "utility", range: "self", affects: "self" } }),
  g("fimr-war-paints-skohir", "War Paints of the Skohir", "Pinturas de guerra de los Skohir", { cost: 2500, weight: 1, kind: "consumable", subtype: "potion", folder: "potions", rarity: "veryRare" }),
  g("fimr-elixir-deceiver", "Elixir of the Deceiver", "Elixir del engañador", { cost: 500, weight: 0.5, kind: "consumable", subtype: "potion", folder: "potions", rarity: "rare", cursed: true, use: { type: "utility", range: "self", affects: "self" } })
]);

// ── Cap. 3: Artefactos (12) ──────────────────────────────────────────────────
export const FIMR_ARTIFACTS = Object.freeze([
  g("fimr-amulet-tatlakli", "Amulet of Tatlakli", "Amuleto de Tatlakli", { cost: 50000, weight: 1, rarity: "artifact", attunement: "required" }),
  g("fimr-brazen-heads", "Brazen Heads", "Cabezas de bronce", { cost: 50000, weight: 10, rarity: "artifact" }),
  g("fimr-crown-of-shadows", "Crown of Shadows", "Corona de las sombras", { cost: 50000, weight: 2, rarity: "artifact", attunement: "required" }),
  g("fimr-dagger-of-yig", "Dagger of Yig", "Daga de Yig", { cost: 50000, weight: 1, rarity: "artifact" }),
  g("fimr-glory", "Glory", "Gloria", { cost: 50000, weight: 3, rarity: "artifact", attunement: "required" }),
  g("fimr-hand-dark-splendor", "Hand of Dark Splendor", "Mano del esplendor oscuro", { cost: 50000, weight: 2, rarity: "artifact", attunement: "required" }),
  g("fimr-horn-of-sohbuk", "Horn of Sohbuk", "Cuerno de Sohbuk", { cost: 50000, weight: 4, rarity: "artifact", attunement: "required" }),
  g("fimr-kroneus-hourglass", "Kroneus' Hourglass", "Reloj de arena de Kroneus", { cost: 50000, weight: 3, rarity: "artifact", attunement: "required" }),
  g("fimr-moon-cauldron", "Moon Cauldron", "Caldero lunar", { cost: 50000, weight: 20, rarity: "artifact", attunement: "required" }),
  g("fimr-orb-moon-tribe", "Orb of the Moon Tribe", "Orbe de la tribu lunar", { cost: 50000, weight: 3, rarity: "artifact", attunement: "required" }),
  g("fimr-scepter-of-man", "The Scepter of Man", "El Cetro del Hombre", { cost: 50000, weight: 4, rarity: "artifact", attunement: "required" }),
  g("fimr-sskoreth-staff-dominion", "Ss'koreth's Staff of Dominion", "Bastón del dominio de Ss'koreth", { cost: 50000, weight: 5, rarity: "artifact", attunement: "required" })
]);

// ── Cap. 4: Fetiches (29) ────────────────────────────────────────────────────
const FETISH_ANIMALS = [
  ["horse", "Horse Fetish", "Fetiche de caballo", 50, { passiveEffects: [["system.attributes.movement.walk", "add", "5"]] }],
  ["hyena", "Hyena Fetish", "Fetiche de hiena", 50, { passiveEffects: [["system.skills.itm.bonuses.check", "add", "+2"]] }],
  ["monkey", "Monkey Fetish", "Fetiche de mono", 50, { passiveEffects: [["system.skills.acr.bonuses.check", "add", "+2"]] }],
  ["owl", "Owl Fetish", "Fetiche de búho", 50, { passiveEffects: [["system.skills.inv.bonuses.check", "add", "+2"]] }],
  ["panther", "Panther Fetish", "Fetiche de pantera", 50, { passiveEffects: [["system.skills.ste.bonuses.check", "add", "+2"]] }],
  ["rhino", "Rhino Fetish", "Fetiche de rinoceronte", 50, { passiveEffects: [["system.skills.ath.bonuses.check", "add", "+2"]] }],
  ["tiger", "Tiger Fetish", "Fetiche de tigre", 150],
  ["wolf", "Wolf Fetish", "Fetiche de lobo", 50, { passiveEffects: [["system.skills.prc.bonuses.check", "add", "+2"]] }]
];
const FETISH_MONSTERS = [
  ["aboleth", "Aboleth Fetish", "Fetiche de aboleth", 1500, "veryRare"],
  ["ankheg", "Ankheg Fetish", "Fetiche de ankheg", 1500, "veryRare"],
  ["basilisk", "Basilisk Fetish", "Fetiche de basilisco", 1500, "veryRare", { use: { type: "save", activation: "action", range: 30, ability: "con", dc: 12, restrain: true } }],
  ["behir", "Behir Fetish", "Fetiche de behir", 1500, "veryRare", { use: { type: "save", activation: "action", area: ["line", 20, 5], ability: "dex", dc: 17, damage: [[9, 6, "lightning"]] } }],
  ["blink-dog", "Blink Dog Fetish", "Fetiche de perro intermitente", 1500, "veryRare"],
  ["bulette", "Bulette Fetish", "Fetiche de bulette", 150, "uncommon"],
  ["cockatrice", "Cockatrice Fetish", "Fetiche de cocatriz", 1500, "veryRare"],
  ["darkmantle", "Darkmantle Fetish", "Fetiche de mantoscuro", 400, "rare"],
  ["ettercap", "Ettercap Fetish", "Fetiche de ettercap", 400, "rare"],
  ["giant-spider", "Giant Spider Fetish", "Fetiche de araña gigante", 400, "rare"],
  ["lamia", "Lamia Fetish", "Fetiche de lamia", 150, "uncommon"],
  ["mimic", "Mimic Fetish", "Fetiche de mímico", 1500, "veryRare"],
  ["remorhaz", "Remorhaz Fetish", "Fetiche de remorhaz", 1500, "veryRare", { use: { type: "damage", activation: "reaction", range: "touch", damage: [[3, 6, "fire"]] }, uses: { max: "3", recovery: [], autoDestroy: true } }],
  ["rust-monster", "Rust Monster Fetish", "Fetiche de monstruo corrosivo", 1500, "veryRare"],
  ["venomous-scale", "Venomous Scale Fetish", "Fetiche de escama venenosa", 1500, "veryRare"],
  ["winter-wolf", "Winter Wolf Fetish", "Fetiche de lobo invernal", 1500, "veryRare", { attunement: "required" }]
];
const FETISH_OTHER = [
  ["artisans", "Artisan's Fetish", "Fetiche del artesano", 400, "rare"],
  ["bone-rattle", "Bone Rattle", "Sonajero de hueso", 400, "rare"],
  ["gris-gris-bag", "Gris-Gris Bag", "Bolsa gris-gris", 400, "rare"],
  ["shrunken-head", "Shrunken Head", "Cabeza reducida", 400, "rare"],
  ["spirit-rattle", "Spirit Rattle", "Sonajero de espíritus", 400, "rare"]
];

export const FIMR_FETISHES = Object.freeze([
  ...FETISH_ANIMALS.map(([k, en, es, cost, opts]) => g(`fimr-fetish-${k}`, en, es, { cost, weight: 0.2, kind: "consumable", subtype: "trinket", folder: "gear", rarity: cost >= 150 ? "uncommon" : "common", ...opts })),
  ...FETISH_MONSTERS.map(([k, en, es, cost, rarity, opts]) => g(`fimr-fetish-${k}`, en, es, { cost, weight: 0.2, kind: "consumable", subtype: "trinket", folder: "gear", rarity, ...opts })),
  ...FETISH_OTHER.map(([k, en, es, cost, rarity]) => g(`fimr-${k}`, en, es, { cost, weight: 0.5, kind: "equipment", folder: "gear", rarity }))
]);

// ── Cap. 5: Anillos (30 entradas) ────────────────────────────────────────────
export const FIMR_RINGS = Object.freeze([
  g("fimr-adders-rings", "Adder's Rings", "Anillos de la víbora", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-monks-ring", "Monk's Ring", "Anillo del monje", { cost: 14000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-ring-awareness", "Ring of Awareness", "Anillo de percepción alerta", { cost: 2500, weight: 0.1, rarity: "rare", attunement: "required" }),
  g("fimr-ring-bilocation", "Ring of Bilocation", "Anillo de bilocación", { cost: 40000, weight: 0.1, rarity: "legendary", attunement: "required" }),
  g("fimr-ring-communication", "Ring of Communication", "Anillo de comunicación", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-ring-earths-mettle", "Ring of Earth's Mettle", "Anillo del temple de la tierra", { cost: 400, weight: 0.1, rarity: "uncommon", attunement: "required" }),
  g("fimr-ring-fractured-focus", "Ring of Fractured Focus", "Anillo del foco fracturado", { cost: 12000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-ring-grace", "Ring of Grace", "Anillo de gracia", { cost: 2500, weight: 0.1, rarity: "rare" }),
  g("fimr-ring-illusionary-life", "Ring of Illusionary Life", "Anillo de vida ilusoria", { cost: 12000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-ring-lucidity-lesser", "Ring of Lucidity, Lesser", "Anillo de lucidez menor", { cost: 8000, weight: 0.1, rarity: "veryRare", attunement: "required", passiveEffects: [["system.traits.ci.value", "add", "charmed"]] }),
  g("fimr-ring-lucidity-greater", "Ring of Lucidity, Greater", "Anillo de lucidez mayor", { cost: 16000, weight: 0.1, rarity: "veryRare", attunement: "required", passiveEffects: [["system.traits.ci.value", "add", "charmed"], ["system.traits.ci.value", "add", "stunned"]] }),
  g("fimr-ring-master-thievery", "Ring of Master Thievery", "Anillo de maestría ladrona", { cost: 42000, weight: 0.1, rarity: "legendary", attunement: "required" }),
  g("fimr-ring-niers-flame", "Ring of Nier's Flame", "Anillo de la llama de Nier", { cost: 2500, weight: 0.1, rarity: "rare", attunement: "required" }),
  g("fimr-ring-perpetual-magic", "Ring of Perpetual Magic", "Anillo de magia perpetua", { cost: 45000, weight: 0.1, rarity: "legendary", attunement: "required" }),
  g("fimr-ring-puissance-arms-1", "Ring of Puissance at Arms +1", "Anillo de pujanza en armas +1", { cost: 12000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-ring-puissance-arms-2", "Ring of Puissance at Arms +2", "Anillo de pujanza en armas +2", { cost: 40000, weight: 0.1, rarity: "legendary", attunement: "required" }),
  g("fimr-ring-reptilian-regeneration", "Ring of Reptilian Regeneration", "Anillo de regeneración reptiliana", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-ring-resilience", "Ring of Resilience", "Anillo de resiliencia", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-ring-respite", "Ring of Respite", "Anillo de respiro", { cost: 12000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-ring-silence", "Ring of Silence", "Anillo de silencio", { cost: 2500, weight: 0.1, rarity: "rare" }),
  g("fimr-ring-spirits-warning", "Ring of Spirit's Warning", "Anillo de advertencia espiritual", { cost: 2500, weight: 0.1, rarity: "rare", attunement: "required" }),
  g("fimr-ring-subtlety", "Ring of Subtlety", "Anillo de sutileza", { cost: 12000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-ring-scaly-hide", "Ring of the Scaly Hide", "Anillo de piel escamosa", { cost: 2500, weight: 0.1, rarity: "rare", attunement: "required" }),
  g("fimr-ring-shocking-palm", "Ring of the Shocking Palm", "Anillo de la palma chocante", { cost: 2500, weight: 0.1, rarity: "rare" }),
  g("fimr-sarishan-ring-infernal-protection", "Sarishan Ring of Infernal Protection", "Anillo sarishano de protección infernal", { cost: 14000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-ymandrake-dueling-ring", "Ymandrake Dueling Ring", "Anillo de duelo ymandrake", { cost: 14000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-zephyr-ring-sky-knights", "Zephyr Ring of the Sky Knights", "Anillo céfiro de los caballeros del cielo", { cost: 2500, weight: 0.1, rarity: "rare" }),
  g("fimr-ring-nightmares", "Ring of Nightmares", "Anillo de pesadillas", { cost: 2500, weight: 0.1, rarity: "rare", attunement: "required", cursed: true }),
  g("fimr-ring-stolen-mind", "Ring of the Stolen Mind", "Anillo de la mente robada", { cost: 12000, weight: 0.1, rarity: "veryRare", attunement: "required", cursed: true }),
  g("fimr-uhxbractits-ring-warding", "Uhxbractit's Ring of Warding", "Anillo de resguardo de Uhxbractit", { cost: 40000, weight: 0.1, rarity: "legendary", attunement: "required", cursed: true })
]);

// ── Cap. 6: Varas, Bastones y Varitas (24) ───────────────────────────────────
export const FIMR_RODS_STAVES_WANDS = Object.freeze([
  // 4 Varas
  g("fimr-archaeologists-rod", "Archaeologist's Rod", "Vara del arqueólogo", { cost: 12000, weight: 2, rarity: "veryRare", attunement: "optional" }),
  g("fimr-imperial-rod-judgment", "Imperial Rod of Judgment", "Vara imperial del juicio", { cost: 14000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-rod-of-the-reaper", "Rod of the Reaper", "Vara del segador", { cost: 42000, weight: 2, rarity: "legendary", attunement: "required" }),
  g("fimr-rod-sky-kings", "Rod of the Sky Kings", "Vara de los reyes del cielo", { cost: 15000, weight: 2, rarity: "veryRare", attunement: "required" }),
  // 15 Bastones
  g("fimr-anshar-pilgrims-staff", "Ansharan Pilgrim's Staff", "Bastón del peregrino de Anshar", { cost: 12000, weight: 4, rarity: "veryRare", attunement: "required" }),
  g("fimr-beroes-staff-deep", "Beröe's Staff of the Deep", "Bastón de las profundidades de Beröe", { cost: 12000, weight: 4, rarity: "veryRare", attunement: "required" }),
  g("fimr-cadics-staff-night", "Cadic's Staff of Night", "Bastón de la noche de Cadic", { cost: 12000, weight: 4, rarity: "veryRare", attunement: "required" }),
  g("fimr-hurrianic-stormlords-staff", "Hurrianic Stormlord's Staff", "Bastón del señor de la tormenta hurriánico", { cost: 12000, weight: 4, rarity: "veryRare", attunement: "required" }),
  g("fimr-mhyrs-sentinel-staff", "Mhyr's Sentinel Staff", "Bastón centinela de Mhyr", { cost: 12000, weight: 4, rarity: "veryRare", attunement: "required" }),
  g("fimr-myrantian-necromancer-staff", "Myrantian Necromancer Lord's Staff", "Bastón del señor nigromante myrantiano", { cost: 42000, weight: 4, rarity: "legendary", attunement: "required" }),
  g("fimr-staff-of-cats", "Staff of Cats", "Bastón de los gatos", { cost: 12000, weight: 4, rarity: "veryRare", attunement: "required" }),
  g("fimr-staff-of-clouds", "Staff of Clouds", "Bastón de las nubes", { cost: 40000, weight: 4, rarity: "legendary", attunement: "required" }),
  g("fimr-staff-deadly-wards", "Staff of Deadly Wards", "Bastón de resguardos mortales", { cost: 14000, weight: 4, rarity: "veryRare", attunement: "required" }),
  g("fimr-staff-of-dreams", "Staff of Dreams", "Bastón de los sueños", { cost: 14000, weight: 4, rarity: "veryRare", attunement: "required" }),
  g("fimr-staff-oceanwalker", "Staff of the Oceanwalker", "Bastón del caminante oceánico", { cost: 42000, weight: 4, rarity: "legendary", attunement: "required" }),
  g("fimr-staff-of-wizardry", "Staff of Wizardry", "Bastón de mago supremo", { cost: 45000, weight: 4, rarity: "legendary", attunement: "required" }),
  g("fimr-sylabs-staff", "Sylab's Staff", "Bastón de Sylab", { cost: 45000, weight: 4, rarity: "legendary", attunement: "required" }),
  g("fimr-tzizhets-gibbering-staff", "Tzizhet's Gibbering Staff", "Bastón balbuceante de Tzizhet", { cost: 42000, weight: 4, rarity: "legendary", attunement: "required", cursed: true }),
  // 5 Varitas
  g("fimr-wand-anshars-blessing", "Wand of Anshar's Blessing", "Varita de la bendición de Anshar", { cost: 8000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-wand-dancing-spirits", "Wand of Dancing Spirits", "Varita de espíritus danzantes", { cost: 400, weight: 1, rarity: "uncommon", attunement: "required" }),
  g("fimr-wand-distraction", "Wand of Distraction", "Varita de distracción", { cost: 400, weight: 1, rarity: "uncommon", attunement: "required" }),
  g("fimr-wand-grasping-earth", "Wand of Grasping Earth", "Varita de tierra aferradora", { cost: 400, weight: 1, rarity: "uncommon", attunement: "required" }),
  g("fimr-wand-of-ice", "Wand of Ice", "Varita de hielo", { cost: 400, weight: 1, rarity: "uncommon", attunement: "required" })
]);

// ── Cap. 8: Objetos Maravillosos (selección completa de las tablas del Apéndice I) ─
export const FIMR_WONDROUS = Object.freeze([
  g("fimr-amulet-belisardas-fury", "Amulet of Belisarda's Fury", "Amuleto de la furia de Belisarda", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-amulet-illiirs-brilliance", "Amulet of Illiir's Perfect Brilliance", "Amuleto del brillo perfecto de Illiir", { cost: 2500, weight: 0.5, rarity: "rare", attunement: "required" }),
  g("fimr-amulet-faithful", "Amulet of the Faithful", "Amuleto de los fieles", { cost: 2000, weight: 0.5, rarity: "rare", attunement: "required" }),
  g("fimr-amulet-vigilance", "Amulet of Vigilance", "Amuleto de vigilancia", { cost: 500, weight: 0.5, rarity: "uncommon", attunement: "required" }),
  g("fimr-anklet-harlot", "Anklet of the Harlot", "Tobillera de la ramera", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-apron-artificer", "Apron of the Artificer", "Delantal del artífice", { cost: 2500, weight: 2, rarity: "rare" }),
  g("fimr-armbands-blade-turning", "Armbands of Blade Turning", "Brazaletes desvía-hojas", { cost: 2500, weight: 1, rarity: "rare" }),
  g("fimr-armguard-talisos", "Armguard of Talisos", "Brazal de Talisos", { cost: 12000, weight: 2, rarity: "veryRare" }),
  g("fimr-armillus-laurel-vigilance", "Armillus of the Laurel of Vigilance", "Armilo del laurel de vigilancia", { cost: 2500, weight: 1, rarity: "rare", attunement: "optional" }),
  g("fimr-aros-unforgettable-mark", "Aros' Unforgettable Mark", "Marca inolvidable de Aros", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-baduas-eerie-warder", "Badua's Eerie Warder", "Guardián inquietante de Badua", { cost: 400, weight: 1, rarity: "uncommon", attunement: "required" }),
  g("fimr-barding-grace", "Barding of Grace", "Barda de gracia", { cost: 2500, weight: 30, rarity: "rare" }),
  g("fimr-barding-stamina", "Barding of Stamina", "Barda de aguante", { cost: 400, weight: 30, rarity: "uncommon" }),
  g("fimr-belt-of-the-shield", "Belt of the Shield", "Cinturón del escudo", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-beltines-blessed-relief", "Beltine's Blessed Relief", "Alivio bendito de Beltine", { cost: 400, weight: 0.5, rarity: "uncommon", attunement: "required" }),
  g("fimr-black-lotus-manual", "Black Lotus Manual", "Manual del loto negro", { cost: 15000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-blood-robe", "Blood Robe", "Túnica de sangre", { cost: 14000, weight: 3, rarity: "veryRare", attunement: "required" }),
  g("fimr-bonding-bridle", "Bonding Bridle", "Brida vinculante", { cost: 2000, weight: 2, rarity: "rare" }),
  g("fimr-bones-divination", "Bones of Divination", "Huesos de adivinación", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  g("fimr-boots-balance", "Boots of Balance", "Botas de equilibrio", { cost: 400, weight: 1, rarity: "uncommon", attunement: "optional" }),
  g("fimr-boots-far-traveled", "Boots of the Far-Traveled", "Botas del viajero lejano", { cost: 500, weight: 1, rarity: "uncommon", attunement: "required" }),
  g("fimr-boots-knocking", "Boots of Knocking", "Botas de derribo", { cost: 2500, weight: 2, rarity: "rare" }),
  g("fimr-boots-relentless-hunter", "Boots of the Relentless Hunter", "Botas del cazador implacable", { cost: 500, weight: 1, rarity: "uncommon" }),
  g("fimr-boots-toad", "Boots of the Toad", "Botas del sapo", { cost: 2000, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-box-mundane", "Box of the Mundane", "Caja de lo mundano", { cost: 40000, weight: 5, rarity: "legendary" }),
  g("fimr-bracers-arrow-deflection", "Bracers of Arrow Deflection", "Brazales de desvío de flechas", { cost: 2500, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-bracers-obfuscation", "Bracers of Obfuscation", "Brazales de ofuscación", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-bracers-reverberation", "Bracers of Reverberation", "Brazales de reverberación", { cost: 12000, weight: 1, rarity: "veryRare" }),
  g("fimr-bracers-shattering-silence", "Bracers of Shattering Silence", "Brazales del silencio demoledor", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-bracers-spell-deflection", "Bracers of Spell Deflection", "Brazales de desvío de conjuros", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-bracers-thunderer", "Bracers of the Thunderer", "Brazales del tronador", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-bracers-yeomanry", "Bracers of Yeomanry", "Brazales de arquero libre", { cost: 500, weight: 1, rarity: "uncommon" }),
  g("fimr-bridle-horsemanship-lesser", "Bridle of Horsemanship, Lesser", "Brida de equitación menor", { cost: 400, weight: 2, rarity: "uncommon" }),
  g("fimr-bridle-horsemanship", "Bridle of Horsemanship", "Brida de equitación", { cost: 2000, weight: 2, rarity: "rare" }),
  g("fimr-brigade-bucket", "Brigade Bucket", "Cubo de brigada", { cost: 100, weight: 2, rarity: "common" }),
  g("fimr-brooch-golden-boughs", "Brooch of the Golden Boughs of Saluwé", "Broche de las Ramas Doradas de Saluwé", { cost: 2500, weight: 0.2, rarity: "rare" }),
  g("fimr-candle-revealing", "Candle of Revealing", "Vela reveladora", { cost: 12000, weight: 0.5, rarity: "veryRare" }),
  g("fimr-cape-feline-form", "Cape of Feline Form", "Capa de forma felina", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-cape-of-glory", "Cape of Glory", "Capa de gloria", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-cauldron-combining", "Cauldron of Combining", "Caldero de combinación", { cost: 2500, weight: 15, rarity: "rare" }),
  g("fimr-censer-raven", "Censer of the Raven", "Incensario del cuervo", { cost: 2500, weight: 2, rarity: "rare" }),
  g("fimr-centurions-pin", "Centurion's Pin", "Broche del centurión", { cost: 2000, weight: 0.1, rarity: "rare", attunement: "required" }),
  g("fimr-circlet-sagacity", "Circlet of Sagacity", "Diadema de sagacidad", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-cloak-grunwilde", "Cloak of the Grunwilde", "Capa de Grunwilde", { cost: 2500, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-cloak-invincible-warrior", "Cloak of the Invincible Warrior", "Capa del guerrero invencible", { cost: 2500, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-clock-chaos-confinement", "Clock of Chaos Confinement", "Reloj de confinamiento del caos", { cost: 40000, weight: 5, rarity: "legendary" }),
  g("fimr-cloud-cape", "Cloud Cape", "Capa de nubes", { cost: 12000, weight: 1, rarity: "veryRare" }),
  g("fimr-collar-key-submission", "Collar & Key of Submission", "Collar y llave de sumisión", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "optional" }),
  g("fimr-collar-kinship", "Collar of Kinship", "Collar de parentesco", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  g("fimr-collar-protection", "Collar of Protection", "Collar de protección", { cost: 2000, weight: 0.5, rarity: "rare" }),
  g("fimr-collar-resistance", "Collar of Resistance", "Collar de resistencia", { cost: 2000, weight: 0.5, rarity: "rare" }),
  g("fimr-corsairs-cloak", "Corsair's Cloak", "Capa del corsario", { cost: 400, weight: 1, rarity: "uncommon" }),
  g("fimr-cosmetics-comeliness", "Cosmetics of Comeliness", "Cosméticos de hermosura", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  g("fimr-cramors-catalogue", "Cramor's Catalogue of Creatures", "Catálogo de criaturas de Cramor", { cost: 40000, weight: 3, rarity: "legendary", attunement: "required" }),
  g("fimr-crotalus-gauntlet", "Crotalus Gauntlet", "Guantelete crótalo", { cost: 12000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-crown-darkness", "Crown of Darkness", "Corona de oscuridad", { cost: 14000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-decanter-copious-libations", "Decanter of Copious Libations", "Decantador de libaciones copiosas", { cost: 2000, weight: 2, rarity: "rare" }),
  g("fimr-deck-crazemu", "Deck of Crazemu", "Baraja de Crazemu", { cost: 2500, weight: 0.5, rarity: "rare" }),
  g("fimr-demon-hide-cloak", "Demon-Hide Cloak", "Capa de piel de demonio", { cost: 42000, weight: 3, rarity: "legendary", attunement: "required" }),
  g("fimr-devilskin-knot", "Devilskin Knot", "Nudo de piel de diablo", { cost: 40000, weight: 0.5, rarity: "legendary", attunement: "required" }),
  g("fimr-diadem-mental-clarity", "Diadem of Mental Clarity", "Diadema de claridad mental", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-dimitris-doorknob", "Dimitri's Dimensional Doorknob", "Pomo dimensional de Dimitri", { cost: 40000, weight: 1, rarity: "legendary" }),
  g("fimr-dolphin-tabard", "Dolphin Tabard", "Tabardo del delfín", { cost: 2000, weight: 1, rarity: "rare" }),
  g("fimr-doom-bell-canceri", "Doom Bell of Canceri", "Campana de perdición de Canceri", { cost: 40000, weight: 5, rarity: "legendary", attunement: "required" }),
  g("fimr-dust-ephemeral-allies", "Dust of Ephemeral Allies", "Polvo de aliados efímeros", { cost: 400, weight: 0.5, kind: "consumable", subtype: "trinket", rarity: "uncommon" }),
  g("fimr-dust-mirages", "Dust of Mirages", "Polvo de espejismos", { cost: 10000, weight: 0.5, kind: "consumable", subtype: "trinket", rarity: "veryRare" }),
  g("fimr-dust-shrinking-enlargement", "Dust of Shrinking and Enlargement", "Polvo de encoger y agrandar", { cost: 2000, weight: 0.5, kind: "consumable", subtype: "trinket", rarity: "rare" }),
  g("fimr-dust-warding", "Dust of Warding", "Polvo de resguardo", { cost: 10000, weight: 0.5, kind: "consumable", subtype: "trinket", rarity: "veryRare" }),
  g("fimr-earring-awareness", "Earring of Awareness", "Pendiente de alerta", { cost: 2500, weight: 0.1, rarity: "rare" }),
  g("fimr-eelskin-cloak", "Eelskin Cloak", "Capa de piel de anguila", { cost: 2500, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-eloisas-dancing-shoes", "Eloisa's Dancing Shoes", "Zapatos de baile de Eloisa", { cost: 12000, weight: 1, rarity: "veryRare" }),
  g("fimr-everburning-coal", "Everburning Coal", "Carbón eterno", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  g("fimr-eyepatch-corsair", "Eyepatch of the Corsair", "Parche del corsario", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-eyes-arcane-sight", "Eyes of Arcane Sight", "Ojos de visión arcana", { cost: 12000, weight: 0.1, rarity: "veryRare" }),
  g("fimr-fan-courtesan", "Fan of the Courtesan", "Abanico de la cortesana", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-fan-voice-throwing", "Fan of Voice Throwing", "Abanico lanzavoz", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  // 8 Figurines of Wondrous Power
  g("fimr-figurine-emerald-hedgehog", "Figurine of Wondrous Power: Emerald Hedgehog", "Figurilla de poder maravilloso: Erizo esmeralda", { cost: 500, weight: 0.5, rarity: "uncommon" }),
  g("fimr-figurine-adamantine-ants", "Figurine of Wondrous Power: Adamantine Ants", "Figurilla de poder maravilloso: Hormigas de adamantina", { cost: 2500, weight: 0.5, rarity: "rare" }),
  g("fimr-figurine-jade-scorpion", "Figurine of Wondrous Power: Jade Scorpion", "Figurilla de poder maravilloso: Escorpión de jade", { cost: 2500, weight: 0.5, rarity: "rare" }),
  g("fimr-figurine-adamantine-spider", "Figurine of Wondrous Power: Adamantine Spider", "Figurilla de poder maravilloso: Araña de adamantina", { cost: 12000, weight: 0.5, rarity: "veryRare" }),
  g("fimr-figurine-bone-leviathan", "Figurine of Wondrous Power: Bone Leviathan", "Figurilla de poder maravilloso: Leviatán de hueso", { cost: 14000, weight: 0.5, rarity: "veryRare" }),
  g("fimr-figurine-brass-monkey", "Figurine of Wondrous Power: Brass Monkey", "Figurilla de poder maravilloso: Mono de latón", { cost: 12000, weight: 0.5, rarity: "veryRare" }),
  g("fimr-figurine-obsidian-monkey", "Figurine of Wondrous Power: Obsidian Monkey", "Figurilla de poder maravilloso: Mono de obsidiana", { cost: 12000, weight: 0.5, rarity: "veryRare" }),
  g("fimr-figurine-sapphire-serpent", "Figurine of Wondrous Power: Sapphire Serpent", "Figurilla de poder maravilloso: Serpiente de zafiro", { cost: 12000, weight: 0.5, rarity: "veryRare" }),
  g("fimr-figurine-slate-monkey", "Figurine of Wondrous Power: Slate Monkey", "Figurilla de poder maravilloso: Mono de pizarra", { cost: 12000, weight: 0.5, rarity: "veryRare" }),
  g("fimr-fins-yarris", "Fins of Yarris", "Aletas de Yarris", { cost: 12000, weight: 1, rarity: "veryRare" }),
  g("fimr-fire-beads", "Fire Beads", "Cuentas de fuego", { cost: 2000, weight: 0.1, kind: "consumable", subtype: "trinket", rarity: "rare" }),
  g("fimr-fire-gloves", "Fire Gloves", "Guantes de fuego", { cost: 2500, weight: 1, rarity: "rare" }),
  g("fimr-flagon-conviviality", "Flagon of Conviviality", "Jarra de la convivialidad", { cost: 2000, weight: 2, rarity: "rare" }),
  g("fimr-flask-verdant-glory", "Flask of Verdant Glory", "Frasco de gloria verdosa", { cost: 500, weight: 1, rarity: "uncommon" }),
  g("fimr-garment-hidden-gift", "Garment of the Hidden Gift", "Prenda del don oculto", { cost: 2500, weight: 1, rarity: "rare" }),
  g("fimr-gauntlet-immaculate-defense", "Gauntlet of Immaculate Defense", "Guantelete de defensa inmaculada", { cost: 2500, weight: 2, rarity: "rare" }),
  g("fimr-gauntlet-yhgi", "Gauntlet of the Yh'gi", "Guantelete de los Yh'gi", { cost: 2500, weight: 2, rarity: "rare" }),
  g("fimr-gauntlets-force", "Gauntlets of Force", "Guanteletes de fuerza", { cost: 12000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-gem-sarishs-oath", "Gem of Sarish's Oath", "Gema del juramento de Sarish", { cost: 12000, weight: 0.1, rarity: "veryRare" }),
  g("fimr-gerrards-pavilion", "Gerrard's Luxurious Pavilion", "Pabellón lujoso de Gerrard", { cost: 12000, weight: 5, rarity: "veryRare" }),
  g("fimr-girdle-grand-gladiator", "Girdle of the Grand Gladiator", "Faja del gran gladiador", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-girdle-marok", "Girdle of Mârok", "Faja de Mârok", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-glove-shadow-storage", "Glove of Shadow Storage", "Guante de almacenamiento sombrío", { cost: 8000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-gloves-arcane-manipulation", "Gloves of Arcane Manipulation", "Guantes de manipulación arcana", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-gloves-skillful-manipulation", "Gloves of Skillful Manipulation", "Guantes de manipulación hábil", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-gloves-diplomat", "Gloves of the Diplomat", "Guantes del diplomático", { cost: 12000, weight: 0.5, rarity: "veryRare" }),
  g("fimr-gloves-mortis-ceres", "Gloves of the Mortis Ceres", "Guantes de la Mortis Ceres", { cost: 2500, weight: 0.5, rarity: "rare", attunement: "required" }),
  g("fimr-gloves-scoundrel", "Gloves of the Scoundrel", "Guantes del bribón", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  g("fimr-hairpins-coiffure", "Hairpins of Prehensile Coiffure", "Horquillas de peinado prensil", { cost: 12000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-harness-carrying", "Harness of Carrying", "Arnés de carga", { cost: 400, weight: 3, rarity: "uncommon" }),
  g("fimr-headdress-osalian", "Headdress of Osalian", "Tocado de Osalian", { cost: 400, weight: 1, rarity: "uncommon" }),
  g("fimr-heros-heart", "Hero's Heart", "Corazón del héroe", { cost: 40000, weight: 0.5, rarity: "legendary", attunement: "required" }),
  g("fimr-holiday-hat", "Holiday Hat", "Sombrero festivo", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  g("fimr-hood-cats-meow", "Hood of the Cat's Meow", "Capucha del maullido felino", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  g("fimr-horn-saluwes-bounty", "Horn of Saluwé's Bounty", "Cuerno de la generosidad de Saluwé", { cost: 12000, weight: 2, rarity: "veryRare" }),
  g("fimr-horn-saluwes-plenty", "Horn of Saluwé's Plenty", "Cuerno de la abundancia de Saluwé", { cost: 400, weight: 2, rarity: "uncommon" }),
  g("fimr-horn-terror", "Horn of Terror", "Cuerno del terror", { cost: 12000, weight: 2, rarity: "veryRare" }),
  g("fimr-horn-war", "Horn of War", "Cuerno de la guerra", { cost: 12000, weight: 2, rarity: "veryRare" }),
  g("fimr-horn-winter", "Horn of Winter", "Cuerno del invierno", { cost: 2500, weight: 2, rarity: "rare", attunement: "required" }),
  g("fimr-icon-spirit-storing", "Icon of Spirit Storing", "Icono almacenaespíritus", { cost: 40000, weight: 1, rarity: "legendary", attunement: "required" }),
  g("fimr-jar-preservation", "Jar of Preservation", "Tarro de preservación", { cost: 40000, weight: 3, rarity: "legendary" }),
  g("fimr-kirtle-keepsakes", "Kirtle of Keepsakes", "Saya de recuerdos", { cost: 400, weight: 1, rarity: "uncommon" }),
  g("fimr-lantern-archaeologist", "Lantern of the Archaeologist", "Linterna del arqueólogo", { cost: 2000, weight: 2, rarity: "rare" }),
  g("fimr-lantern-restless-warding", "Lantern of Restless Warding", "Linterna de guardia incansable", { cost: 12000, weight: 2, rarity: "veryRare" }),
  g("fimr-larissas-coin", "Larissa's Coin", "Moneda de Larissa", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-laurel-glory", "Laurel of Glory", "Laurel de la gloria", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "optional" }),
  g("fimr-legionnaires-crest", "Legionnaire's Crest", "Cresta del legionario", { cost: 400, weight: 1, rarity: "uncommon", attunement: "optional" }),
  g("fimr-legionnaires-pin", "Legionnaire's Pin", "Broche del legionario", { cost: 2500, weight: 0.1, rarity: "rare", attunement: "optional" }),
  g("fimr-locker-lost-mariner", "Locker of the Lost Mariner", "Cofre del marinero perdido", { cost: 40000, weight: 10, rarity: "legendary", attunement: "required" }),
  g("fimr-lord-anesches-bags-lesser", "Lord Anesche's Bags, Lesser", "Bolsas menores de Lord Anesche", { cost: 2000, weight: 2, rarity: "rare" }),
  g("fimr-lord-anesches-bags", "Lord Anesche's Bags", "Bolsas de Lord Anesche", { cost: 12000, weight: 2, rarity: "veryRare" }),
  g("fimr-lord-khidaths-guard", "Lord Khidath's Guard", "Guardia de Lord Khidath", { cost: 12000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-lydes-veil-persuasion", "Lyde's Veil of Persuasion", "Velo de persuasión de Lyde", { cost: 2500, weight: 0.2, rarity: "rare" }),
  g("fimr-maliars-laboratory", "Maliar's Magnificent Laboratory", "Laboratorio magnífico de Maliar", { cost: 2500, weight: 5, rarity: "rare" }),
  g("fimr-manacles-ymandragore", "Manacles of Ymandragore", "Grilletes de Ymandragore", { cost: 12000, weight: 3, rarity: "veryRare", attunement: "required" }),
  g("fimr-mask-ancient-yahssremore", "Mask of Ancient Yahssremore", "Máscara de la antigua Yahssremore", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-mask-death", "Mask of Death", "Máscara de la muerte", { cost: 40000, weight: 1, rarity: "legendary", attunement: "required" }),
  g("fimr-mask-larissas-blessing", "Mask of Larissa's Blessing", "Máscara de la bendición de Larissa", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-mask-steely-countenance", "Mask of Steely Countenance", "Máscara de semblante férreo", { cost: 2500, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-mask-voei-witchdoctor", "Mask of the Voei Witchdoctor", "Máscara del brujo voei", { cost: 2500, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-mirror-minions", "Mirror of Minions", "Espejo de esbirros", { cost: 12000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-mockingbird-collar", "Mockingbird Collar", "Collar del sinsonte", { cost: 400, weight: 0.2, rarity: "uncommon", attunement: "required" }),
  g("fimr-monkey-gloves", "Monkey Gloves", "Guantes de mono", { cost: 400, weight: 0.5, rarity: "uncommon", attunement: "required" }),
  // 8 Monster Whistles
  g("fimr-whistle-azure-lizard", "Monster Whistle: Azure Lizard", "Silbato de monstruo: Lagarto azur", { cost: 2500, weight: 0.2, rarity: "rare" }),
  g("fimr-whistle-bird-omens", "Monster Whistle: Bird of Omens", "Silbato de monstruo: Ave de augurios", { cost: 2500, weight: 0.2, rarity: "rare" }),
  g("fimr-whistle-glistening-crawlers", "Monster Whistle: Glistening Crawlers", "Silbato de monstruo: Reptantes relucientes", { cost: 2500, weight: 0.2, rarity: "rare" }),
  g("fimr-whistle-silken-spinner", "Monster Whistle: Silken Spinner", "Silbato de monstruo: Hilandero sedoso", { cost: 2500, weight: 0.2, rarity: "rare" }),
  g("fimr-whistle-blood-wing", "Monster Whistle: Blood Wing", "Silbato de monstruo: Ala sangrienta", { cost: 8000, weight: 0.2, rarity: "veryRare" }),
  g("fimr-whistle-grim-hounds", "Monster Whistle: Grim Hounds", "Silbato de monstruo: Sabuesos lúgubres", { cost: 8000, weight: 0.2, rarity: "veryRare" }),
  g("fimr-whistle-iron-eater", "Monster Whistle: Iron Eater", "Silbato de monstruo: Devorador de hierro", { cost: 8000, weight: 0.2, rarity: "veryRare" }),
  g("fimr-whistle-marrow-men", "Monster Whistle: Marrow Men", "Silbato de monstruo: Hombres de tuétano", { cost: 8000, weight: 0.2, rarity: "veryRare" }),
  g("fimr-necklace-beroe", "Necklace of Beröe", "Collar de Beröe", { cost: 2500, weight: 0.5, rarity: "rare", attunement: "optional" }),
  g("fimr-necromantic-shroud", "Necromantic Shroud", "Sudario nigromántico", { cost: 40000, weight: 2, rarity: "legendary", attunement: "required" }),
  g("fimr-needle-mending", "Needle of Mending", "Aguja de remendar", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-niers-heart", "Nier's Heart", "Corazón de Nier", { cost: 2500, weight: 0.5, rarity: "rare", attunement: "optional" }),
  g("fimr-olymeds-armband", "Olymed's Armband of Ever-Ready Blades", "Brazalete de hojas siempre listas de Olymed", { cost: 2500, weight: 1, rarity: "rare" }),
  g("fimr-orb-hidden-flame", "Orb of the Hidden Flame", "Orbe de la llama oculta", { cost: 400, weight: 2, rarity: "uncommon", attunement: "required" }),
  g("fimr-orb-lore", "Orb of Lore", "Orbe del saber", { cost: 12000, weight: 2, rarity: "veryRare" }),
  g("fimr-orb-nikenes", "Orb of Nikenes val'Mehan", "Orbe de Nikenes val'Mehan", { cost: 12000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-orb-opalescence", "Orb of Opalescence", "Orbe de opalescencia", { cost: 40000, weight: 2, rarity: "legendary", attunement: "required" }),
  g("fimr-orb-seer", "Orb of the Seer", "Orbe del vidente", { cost: 400, weight: 2, rarity: "uncommon" }),
  g("fimr-orb-vision-lesser", "Orb of Vision, Lesser", "Orbe de visión menor", { cost: 2500, weight: 2, rarity: "rare", attunement: "required" }),
  g("fimr-orb-vision-greater", "Orb of Vision, Greater", "Orbe de visión mayor", { cost: 12000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-pacorus-gauntlet", "Pacorus' Gauntlet", "Guantelete de Pacorus", { cost: 12000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-pengik-memory-beads", "Pengik Memory Beads", "Cuentas de memoria pengik", { cost: 50, weight: 0.5, rarity: "common" }),
  g("fimr-periapt-proof-perfidy", "Periapt of Proof against Perfidy", "Periapto contra la perfidia", { cost: 12000, weight: 0.2, rarity: "veryRare", attunement: "required" }),
  g("fimr-phantom-steed-saddle", "Phantom Steed Saddle", "Silla del corcel fantasmal", { cost: 2000, weight: 15, rarity: "rare" }),
  g("fimr-pin-illiirs-radiance", "Pin of Illiir's Radiance", "Broche del resplandor de Illiir", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-pin-neroths-blessing", "Pin of Neroth's Blessing", "Broche de la bendición de Neroth", { cost: 40000, weight: 0.1, rarity: "legendary", attunement: "required" }),
  g("fimr-pin-sarishs-might", "Pin of Sarish's Might", "Broche del poder de Sarish", { cost: 2500, weight: 0.1, rarity: "rare", attunement: "required" }),
  g("fimr-pipe-underworld", "Pipe of the Underworld", "Pipa del inframundo", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-pipes-madcap-minstrel", "Pipes of the Madcap Minstrel", "Flauta del juglar loco", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-plume-righteous-victory", "Plume of Righteous Victory", "Penacho de la victoria justa", { cost: 12000, weight: 0.2, rarity: "veryRare" }),
  g("fimr-pomander-purity", "Pomander of Purity", "Pomander de pureza", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-pot-simmering", "Pot of Simmering", "Olla de cocción lenta", { cost: 400, weight: 5, rarity: "uncommon", attunement: "optional" }),
  g("fimr-raiment-illiir", "Raiment of Illiir", "Vestimenta de Illiir", { cost: 14000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-red-howler-mask", "Red Howler Mask", "Máscara del aullador rojo", { cost: 2500, weight: 1, rarity: "rare", attunement: "optional" }),
  g("fimr-robe-shadowshaping", "Robe of Shadowshaping", "Túnica de moldeo sombrío", { cost: 14000, weight: 3, rarity: "veryRare", attunement: "required" }),
  g("fimr-rope-compelling", "Rope of Compelling", "Cuerda de compulsión", { cost: 14000, weight: 3, rarity: "veryRare" }),
  g("fimr-rope-security", "Rope of Security", "Cuerda de seguridad", { cost: 400, weight: 3, rarity: "uncommon" }),
  g("fimr-saddle-mount-mastery", "Saddle of Mount Mastery", "Silla de maestría ecuestre", { cost: 400, weight: 15, rarity: "uncommon" }),
  g("fimr-saraphs-spanning-rug", "Saraph's Spanning Rug", "Alfombra expansiva de Saraph", { cost: 2500, weight: 10, rarity: "rare" }),
  g("fimr-sarishan-seal", "Sarishan Seal", "Sello sarishano", { cost: 400, weight: 0.2, rarity: "uncommon" }),
  g("fimr-sash-keleos", "Sash of Keleos", "Fajín de Keleos", { cost: 14000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-scabbard-blessed", "Scabbard of the Blessed", "Vaina de los benditos", { cost: 400, weight: 1, rarity: "uncommon", attunement: "optional" }),
  g("fimr-scabbard-elements", "Scabbard of the Elements", "Vaina de los elementos", { cost: 400, weight: 1, rarity: "uncommon", attunement: "optional" }),
  g("fimr-scarab-bronze-catacombs", "Scarab of the Bronze Catacombs", "Escarabajo de las catacumbas de bronce", { cost: 14000, weight: 0.1, rarity: "veryRare", attunement: "required" }),
  g("fimr-sentinel-necklace", "Sentinel Necklace", "Collar centinela", { cost: 14000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-serpent-boots-lesser", "Serpent Boots, Lesser", "Botas de serpiente menores", { cost: 400, weight: 1, rarity: "uncommon" }),
  g("fimr-serpent-boots", "Serpent Boots", "Botas de serpiente", { cost: 2500, weight: 1, rarity: "rare" }),
  g("fimr-shawl-starry-witchcraft", "Shawl of Starry Witchcraft", "Chal de brujería estelar", { cost: 400, weight: 1, rarity: "uncommon" }),
  g("fimr-shroud-initiate", "Shroud of the Initiate", "Sudario del iniciado", { cost: 2500, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-skeleton-key", "Skeleton Key", "Llave maestra esquelética", { cost: 400, weight: 0.1, rarity: "uncommon" }),
  g("fimr-sphere-dark-heritage", "Sphere of Dark Heritage", "Esfera de herencia oscura", { cost: 2500, weight: 1, rarity: "rare", attunement: "required" }),
  g("fimr-spiderhook", "Spiderhook", "Garfio arácnido", { cost: 400, weight: 2, rarity: "uncommon" }),
  g("fimr-starfire-pendant", "Starfire Pendant of Nol Dappa", "Colgante fuegoestelar de Nol Dappa", { cost: 2500, weight: 0.2, rarity: "rare", attunement: "required" }),
  g("fimr-stone-althares-foresight", "Stone of Althares' Foresight", "Piedra de la previsión de Althares", { cost: 14000, weight: 0.5, rarity: "veryRare", attunement: "optional" }),
  g("fimr-stone-bridge", "Stone Bridge", "Puente pétreo", { cost: 2500, weight: 2, rarity: "rare" }),
  g("fimr-stone-glib-discourse", "Stone of Glib Discourse", "Piedra de elocuencia fácil", { cost: 2500, weight: 0.2, rarity: "rare" }),
  g("fimr-stone-dead", "Stone of the Dead", "Piedra de los muertos", { cost: 400, weight: 0.5, rarity: "uncommon" }),
  g("fimr-stone-weightlessness", "Stone of Weightlessness", "Piedra de ingravidez", { cost: 400, weight: 0.2, rarity: "uncommon" }),
  g("fimr-stormhorn", "Stormhorn", "Cuerno de tormenta", { cost: 14000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-tabard-stealth", "Tabard of Stealth", "Tabardo de sigilo", { cost: 14000, weight: 1, rarity: "veryRare", attunement: "required" }),
  g("fimr-tabard-tenacity", "Tabard of Tenacity", "Tabardo de tenacidad", { cost: 2500, weight: 1, rarity: "rare" }),
  g("fimr-tabard-sea", "Tabard of the Sea", "Tabardo del mar", { cost: 14000, weight: 1, rarity: "veryRare" }),
  g("fimr-talisman-lost-love", "Talisman of Lost Love's Despair", "Talismán de la desesperación del amor perdido", { cost: 14000, weight: 0.2, rarity: "veryRare", attunement: "required" }),
  g("fimr-tapestry-portals", "Tapestry of Portals", "Tapiz de portales", { cost: 40000, weight: 10, rarity: "legendary", attunement: "required" }),
  g("fimr-tapestry-tomb-guarding", "Tapestry of Tomb Guarding", "Tapiz guardatumbas", { cost: 40000, weight: 10, rarity: "legendary", attunement: "required" }),
  g("fimr-thurible-guarding", "Thurible of Guarding and Warding", "Incensario de guardia y resguardo", { cost: 14000, weight: 2, rarity: "veryRare", attunement: "required" }),
  g("fimr-tiara-white-prophetess", "Tiara of the White Prophetess", "Tiara de la profetisa blanca", { cost: 2500, weight: 0.5, rarity: "rare", attunement: "required" }),
  g("fimr-timepiece-hazanko", "Timepiece of Hazanko", "Cronómetro de Hazanko", { cost: 14000, weight: 0.5, rarity: "veryRare", attunement: "required" }),
  g("fimr-titan-bone-altar", "Titan-Bone Altar", "Altar de hueso de titán", { cost: 45000, weight: 50, rarity: "legendary", attunement: "required" }),
  g("fimr-toga-office", "Toga of Office", "Toga de cargo", { cost: 400, weight: 2, rarity: "uncommon" }),
  g("fimr-trolls-lament", "Troll's Lament", "Lamento del trol", { cost: 2500, weight: 1, rarity: "rare", attunement: "optional" }),
  g("fimr-urn-fools-booty", "Urn of Fool's Booty", "Urna del botín del necio", { cost: 14000, weight: 5, rarity: "veryRare" }),
  g("fimr-valor-guards", "Valor Guards", "Guardabrazos del valor", { cost: 400, weight: 2, rarity: "uncommon" }),
  g("fimr-veil-silt-sea", "Veil of the Silt Sea", "Velo del Mar de Limo", { cost: 2500, weight: 0.5, rarity: "rare", attunement: "required" }),
  g("fimr-vestment-defender", "Vestment of the Defender", "Vestidura del defensor", { cost: 2500, weight: 2, rarity: "rare", attunement: "required" }),
  g("fimr-ymandrake-coif-sorrow", "Ymandrake Coif of Sorrow", "Cofia de pesar ymandrake", { cost: 14000, weight: 1, rarity: "veryRare", attunement: "required" }),
  // Malditos Cap. 8
  g("fimr-fangs-night", "Fangs of the Night", "Colmillos de la noche", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required", cursed: true }),
  g("fimr-headband-delusion", "Headband of Delusion", "Cinta de delirio", { cost: 2500, weight: 0.2, rarity: "rare", attunement: "required", cursed: true }),
  g("fimr-holy-symbol-rages-fury", "Holy Symbol of Rage's Fury", "Símbolo sagrado de la furia rabiosa", { cost: 2500, weight: 0.5, rarity: "rare", attunement: "required", cursed: true }),
  g("fimr-ordainer-circlet", "Ordainer Circlet", "Diadema ordenadora", { cost: 12000, weight: 0.5, rarity: "veryRare", attunement: "required", cursed: true }),
  g("fimr-slave-bracelets-larissa", "Slave Bracelets of Larissa", "Brazaletes de esclava de Larissa", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "required", cursed: true }),
  g("fimr-tabard-reluctant-warrior", "Tabard of the Reluctant Warrior", "Tabardo del guerrero renuente", { cost: 12000, weight: 1, rarity: "veryRare", attunement: "optional", cursed: true })
]);

// ── Cap. 10: Las 25 Runas de Arcanis ─────────────────────────────────────────
export const FIMR_RUNES = Object.freeze([
  { key: "air", en: "Arcanis Rune: Air", es: "Runa de Arcanis: Aire", cost: 1000, rarity: "uncommon" },
  { key: "artifice", en: "Arcanis Rune: Artifice", es: "Runa de Arcanis: Artificio", cost: 1000, rarity: "uncommon" },
  { key: "avalanche", en: "Arcanis Rune: Avalanche", es: "Runa de Arcanis: Avalancha", cost: 1000, rarity: "uncommon" },
  { key: "defense", en: "Arcanis Rune: Defense", es: "Runa de Arcanis: Defensa", cost: 1000, rarity: "uncommon" },
  { key: "endurance", en: "Arcanis Rune: Endurance", es: "Runa de Arcanis: Aguante", cost: 1000, rarity: "uncommon" },
  { key: "fire", en: "Arcanis Rune: Fire", es: "Runa de Arcanis: Fuego", cost: 1000, rarity: "uncommon" },
  { key: "frost", en: "Arcanis Rune: Frost", es: "Runa de Arcanis: Escarcha", cost: 1000, rarity: "uncommon" },
  { key: "hatred", en: "Arcanis Rune: Hatred", es: "Runa de Arcanis: Odio", cost: 1000, rarity: "uncommon" },
  { key: "life", en: "Arcanis Rune: Life", es: "Runa de Arcanis: Vida", cost: 1000, rarity: "uncommon" },
  { key: "lightning", en: "Arcanis Rune: Lightning", es: "Runa de Arcanis: Relámpago", cost: 1000, rarity: "uncommon" },
  { key: "might", en: "Arcanis Rune: Might", es: "Runa de Arcanis: Poderío", cost: 1000, rarity: "uncommon" },
  { key: "necrotic", en: "Arcanis Rune: Necrotic", es: "Runa de Arcanis: Necrótica", cost: 1000, rarity: "uncommon" },
  { key: "perseverance", en: "Arcanis Rune: Perseverance", es: "Runa de Arcanis: Perseverancia", cost: 1000, rarity: "uncommon" },
  { key: "precision", en: "Arcanis Rune: Precision", es: "Runa de Arcanis: Precisión", cost: 1000, rarity: "uncommon" },
  { key: "reflection", en: "Arcanis Rune: Reflection", es: "Runa de Arcanis: Reflejo", cost: 1000, rarity: "uncommon" },
  { key: "sanctified", en: "Arcanis Rune: Sanctified", es: "Runa de Arcanis: Santificada", cost: 1000, rarity: "uncommon" },
  { key: "serenity", en: "Arcanis Rune: Serenity", es: "Runa de Arcanis: Serenidad", cost: 1000, rarity: "uncommon" },
  { key: "shadow", en: "Arcanis Rune: Shadow", es: "Runa de Arcanis: Sombra", cost: 1000, rarity: "uncommon" },
  { key: "sorcery", en: "Arcanis Rune: Sorcery", es: "Runa de Arcanis: Hechicería", cost: 1000, rarity: "uncommon" },
  { key: "spell", en: "Arcanis Rune: Spell", es: "Runa de Arcanis: Conjuro", cost: 1000, rarity: "uncommon" },
  { key: "stone", en: "Arcanis Rune: Stone", es: "Runa de Arcanis: Piedra", cost: 1000, rarity: "uncommon" },
  { key: "titan", en: "Arcanis Rune: Titan", es: "Runa de Arcanis: Titán", cost: 1000, rarity: "uncommon" },
  { key: "thunder", en: "Arcanis Rune: Thunder", es: "Runa de Arcanis: Trueno", cost: 1000, rarity: "uncommon" },
  { key: "unassailable", en: "Arcanis Rune: Unassailable", es: "Runa de Arcanis: Inexpugnable", cost: 1000, rarity: "uncommon" },
  { key: "vampiric", en: "Arcanis Rune: Vampiric", es: "Runa de Arcanis: Vampírica", cost: 1000, rarity: "uncommon" }
]);

export const FIMR_RUNES_LOOT = Object.freeze(
  FIMR_RUNES.map(r => ({
    id: `fimr-rune-${r.key}`,
    en: r.en,
    es: r.es,
    cost: r.cost,
    weight: 0.2,
    kind: "loot",
    folder: "runestones",
    rarity: r.rarity,
    forRunestone: `fimr:${r.key}`,
    book: "fimr"
  }))
);

export const FIMR_GEAR = Object.freeze([
  ...FIMR_MATERIAL_INGOTS,
  ...FIMR_ALCHEMICAL,
  ...FIMR_POTIONS,
  ...FIMR_ARTIFACTS,
  ...FIMR_FETISHES,
  ...FIMR_RINGS,
  ...FIMR_RODS_STAVES_WANDS,
  ...FIMR_WONDROUS,
  ...FIMR_RUNES_LOOT
]);

export function fimrGearIcon(id) {
  if (id.endsWith("-ingot")) return C("metal/ingot-stamped-bronze");
  if (id.startsWith("fimr-rune-")) return M("symbols/runes-star-pentagon-orange-purple");
  if (id.startsWith("fimr-fetish-")) return M("control/debuff-energy-snare-purple-pink");
  if (id.startsWith("fimr-ring-") || id === "fimr-adders-rings" || id === "fimr-monks-ring" || id === "fimr-sarishan-ring-infernal-protection" || id === "fimr-ymandrake-dueling-ring" || id === "fimr-zephyr-ring-sky-knights" || id === "fimr-uhxbractits-ring-warding")
    return E("finger/ring-band-gold");
  if (id.includes("-wand-") || id.startsWith("fimr-wand-")) return W("staves/wand-orb-blue");
  if (id.includes("-rod-") || id.startsWith("fimr-rod-") || id.endsWith("-rod")) return W("staves/staff-ornate-blue");
  if (id.includes("-staff") || id.startsWith("fimr-staff-")) return W("staves/staff-simple");
  if (id.includes("elixir") || id.includes("potion") || id.includes("draught") || id.includes("brew") || id.includes("salve"))
    return C("materials/liquid-orange");
  if (id.includes("oil")) return C("materials/liquid-green");
  if (id.includes("sphere") || id.includes("gum-bag")) return W("thrown/bomb-spiked-purple");
  if (id.includes("boots") || id.includes("shoes")) return E("feet/boots-leather-red");
  if (id.includes("cloak") || id.includes("cape") || id.includes("shawl") || id.includes("shroud")) return E("back/cloak-collared-purple-gold");
  if (id.includes("bracer") || id.includes("armband") || id.includes("armguard") || id.includes("armillus")) return E("hand/glove-tooled-leather-red");
  if (id.includes("gloves") || id.includes("gauntlet") || id.includes("glove")) return E("hand/gloves-leather-tan");
  if (id.includes("amulet") || id.includes("necklace") || id.includes("pendant") || id.includes("periapt") || id.includes("collar") || id.includes("talisman")) return E("neck/pendant-gem-white");
  if (id.includes("mask") || id.includes("circlet") || id.includes("diadem") || id.includes("crown") || id.includes("tiara") || id.includes("hood") || id.includes("hat") || id.includes("headdress") || id.includes("coif")) return E("chest/vest-cloth-tattered-tan");
  if (id.includes("figurine")) return "icons/commodities/stone/ore-chunk-black.webp";
  if (id.includes("whistle")) return T("instruments/lute-brown");
  if (id.includes("orb")) return M("lightning/orb-ball-blue");
  if (id.includes("horn")) return T("instruments/lute-brown");
  if (id.includes("girdle") || id.includes("belt") || id.includes("sash")) return E("hand/gauntlet-simple-leather-brown-gold");
  return M("symbols/runes-star-pentagon-magenta");
}
