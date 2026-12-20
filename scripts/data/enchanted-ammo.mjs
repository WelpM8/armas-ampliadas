/**
 * Munición encantada y alquímica de Thieves' Cant Games:
 * - Enchanted Ammunition: 101 Alchemical Arrows and Booming Bolts
 * - Enchanted Ammunition: The Legendary Locker
 */

export const EA_PROPERTIES = Object.freeze([
  { key: "aaAlchemical", en: "Alchemical", kind: "enchant", on: ["ammo"], book: "enchantedAmmo", how: "info" },
  { key: "aaHeavyAmmo", en: "Heavy (Ammo)", kind: "enchant", on: ["ammo"], book: "enchantedAmmo", how: "auto" },
  { key: "aaImpact", en: "Impact", kind: "enchant", on: ["ammo"], book: "enchantedAmmo", how: "info" },
  { key: "aaUnwieldyAmmo", en: "Unwieldy (Ammo)", kind: "enchant", on: ["ammo"], book: "enchantedAmmo", how: "auto" }
]);

export const EA_PROP_ICONS = Object.freeze({
  aaAlchemical: "fa-solid fa-flask",
  aaHeavyAmmo: "fa-solid fa-weight-hanging",
  aaImpact: "fa-solid fa-bullseye",
  aaUnwieldyAmmo: "fa-solid fa-scale-unbalanced"
});

const ea = (id, en, es, cost, rarity, props = [], opts = {}) => ({
  id, en, es, kind: "ammo", ammoType: opts.ammoType ?? "arrow", quantity: 1, weight: opts.weight ?? 0.05,
  cost: { value: cost, denomination: "gp" }, rarity,
  props: props.includes("aaAlchemical") ? props : ["mgc", ...props],
  book: opts.book ?? "enchantedAmmo",
  ...opts
});

const leg = (id, en, es, cost, props = [], opts = {}) => ea(id, en, es, cost, "legendary", props, { book: "legendaryLocker", ...opts });

export const ENCHANTED_AMMO = Object.freeze([
  // === Enchanted Ammunition: 101 Alchemical Arrows and Booming Bolts ===
  ea("acid-bulb", "Acid Bulb", "Bulbo ácido", 28, "common", ["aaAlchemical", "aaImpact", "aaUnwieldyAmmo"], {
    available: "3d6", replaceDamage: true, damage: { number: 2, denomination: 6, types: ["acid"] }
  }),
  ea("aid-ammo", "Ammunition of Aid", "Munición de auxilio", 50, "common", [], {
    available: "2d6", replaceDamage: true, act: { type: "heal", heal: [2, 4, "2"] }
  }),
  ea("aid-ammo-greater", "Ammunition of Greater Aid", "Munición de auxilio mayor", 200, "uncommon", [], {
    available: "1d6", replaceDamage: true, act: { type: "heal", heal: [4, 4, "4"] }
  }),
  ea("aid-ammo-superior", "Ammunition of Superior Aid", "Munición de auxilio superior", 2000, "rare", [], {
    available: "1d4", replaceDamage: true, act: { type: "heal", heal: [8, 4, "8"] }
  }),
  ea("aid-ammo-supreme", "Ammunition of Supreme Aid", "Munición de auxilio supremo", 20000, "veryRare", [], {
    available: "1d2", replaceDamage: true, act: { type: "heal", heal: [10, 4, "20"] }
  }),
  ea("alchemists-firestarter", "Alchemist's Firestarter", "Iniciador de fuego de alquimista", 28, "common", ["aaAlchemical", "aaImpact", "aaUnwieldyAmmo"], {
    available: "3d6", replaceDamage: true,
    act: { type: "damage", activation: "turnStart", damage: [[1, 4, "fire"]] }
  }),
  ea("backbiting-ammo", "Ammunition of Backbiting", "Munición de traición", 7500, "veryRare", [], {
    available: "1d6", magicalBonus: 2, cursed: true
  }),
  ea("baffleshot", "Baffleshot", "Disparo desconcertante", 8000, "rare", ["aaImpact"], {
    available: "1d3", magicalBonus: 1,
    act: { type: "save", ability: "wis", dc: 15, area: ["radius", 10] }
  }),
  ea("banishing-ammo", "Banishing Ammunition", "Munición de destierro", 9000, "rare", [], {
    available: "1d2",
    act: { type: "save", ability: "cha", dc: 15, status: "incapacitated", seconds: 12 }
  }),
  ea("beguiling-ammo", "Ammunition of Beguiling", "Munición seductora", 22000, "veryRare", [], {
    available: "1d2", extraDamage: { formula: "1d8", type: "psychic" },
    act: { type: "save", ability: "wis", dc: 16, status: "charmed", seconds: 6 }
  }),
  ea("black-powder-standard", "Black Powder Ammunition (Standard)", "Munición de pólvora negra (estándar)", 35, "common", ["aaAlchemical", "aaImpact", "aaUnwieldyAmmo"], {
    available: "2d4+2", replaceDamage: true,
    act: { type: "save", ability: "dex", dc: 12, area: ["radius", 10], damage: [[2, 6, "fire"]], onSave: "half" }
  }),
  ea("black-powder-boomstick", "Black Powder Ammunition (Boomstick)", "Munición de pólvora negra (tronadora)", 50, "common", ["aaAlchemical", "aaHeavyAmmo", "aaImpact", "aaUnwieldyAmmo"], {
    available: "1d6", replaceDamage: true,
    act: { type: "save", ability: "dex", dc: 12, area: ["radius", 20], damage: [[4, 6, "fire"]], onSave: "half" }
  }),
  ea("blast-ammo", "Blast Ammunition", "Munición de voladura", 6000, "rare", ["aaImpact"], {
    available: "1d4+1",
    act: { type: "save", ability: "dex", dc: 15, area: ["radius", 10], damage: [[4, 6, "fire"]], onSave: "half" }
  }),
  ea("bonfire-ammo", "Bonfire Ammunition", "Munición de hoguera", 325, "uncommon", ["aaImpact"], {
    available: "1d8",
    act: { type: "save", ability: "dex", dc: 13, area: ["cube", 5], damage: [[1, 8, "fire"]], onSave: "none" }
  }),
  ea("booming-ammo", "Ammunition of Booming", "Munición retumbante", 6200, "rare", [], {
    available: "1d8",
    act: { type: "damage", activation: "special", damage: [[2, 8, "thunder"]] }
  }),
  ea("bubbleshot", "Bubbleshot", "Disparo burbuja", 17500, "veryRare", [], {
    available: "1d3",
    act: { type: "save", ability: "str", dc: 16, area: ["radius", 5], status: "restrained", seconds: 24 }
  }),
  ea("bumpershot", "Bumpershot", "Disparo de choque", 25, "uncommon", [], {
    available: "3d4",
    act: { type: "save", ability: "str", dc: 14 }
  }),
  ea("burning-radiance-ammo", "Ammunition of Burning Radiance", "Munición de resplandor ardiente", 34, "uncommon", [], {
    available: "2d4",
    act: { type: "damage", activation: "special", area: ["radius", 5], damage: [[1, 6, "radiant"]] }
  }),
  ea("bursting-ammo", "Bursting Ammunition", "Munición de estallido", 5600, "rare", [], {
    available: "1d5",
    act: { type: "damage", activation: "special", area: ["radius", 10], damage: [[2, 6, "force"]] }
  }),
  ea("chaostide-ammo", "Chaostide Ammunition", "Munición de marea del caos", 12000, "veryRare", [], {
    available: "1d6"
  }),
  ea("chasers-ammo", "Chasers", "Perseguidoras", 10000, "veryRare", [], {
    available: "2d4+2"
  }),
  ea("chilling-ammo", "Ammunition of Chilling", "Munición escalofriante", 7200, "rare", [], {
    available: "2d6", magicalBonus: 1, extraDamage: { formula: "1d8", type: "necrotic" }
  }),
  ea("cloudkiller-10", "Cloudkiller (10')", "Matanubes (10 pies)", 20000, "veryRare", ["aaImpact"], {
    available: "1d2",
    act: { type: "save", ability: "con", dc: 15, area: ["radius", 10], damage: [[3, 8, "poison"]], onSave: "half" }
  }),
  ea("cloudkiller-20", "Cloudkiller (20')", "Matanubes (20 pies)", 87500, "legendary", ["aaImpact"], {
    available: "1",
    act: { type: "save", ability: "con", dc: 17, area: ["radius", 20], damage: [[5, 8, "poison"]], onSave: "half" }
  }),
  ea("cooker-ammo", "Cooker Ammunition", "Munición abrasametales", 4500, "rare", [], {
    available: "2d6", extraDamage: { formula: "2d8", type: "fire", vs: "metal" }
  }),
  ea("curving-ammo", "Curving Ammunition", "Munición curva", 5000, "rare", [], {
    available: "1d6+2"
  }),
  ea("disruption-ammo", "Ammunition of Disruption", "Munición de disrupción", 7000, "rare", [], {
    available: "1d8", extraDamage: { formula: "2d6", type: "radiant", vs: ["fiend", "undead"] },
    act: { type: "save", ability: "wis", dc: 15, status: "frightened", seconds: 12 }
  }),
  ea("domination-ammo", "Ammunition of Domination", "Munición de dominación", 17800, "veryRare", [], {
    available: "1d5",
    act: { type: "save", ability: "wis", dc: 15, status: "charmed", seconds: 24 }
  }),
  ea("dragontooth-ammo", "Dragontooth Ammunition", "Munición diente de dragón", 6750, "rare", [], {
    available: "3d4", magicalBonus: 1, extraDamage: { formula: "1d6", type: "fire", dragonFormula: "2d6" }
  }),
  ea("draining-ammo", "Draining Ammunition", "Munición drenadora", 7200, "rare", [], {
    available: "1d6+2", magicalBonus: 1, extraDamage: { formula: "2d6", type: "necrotic" },
    act: { type: "save", ability: "con", dc: 14 }
  }),
  ea("druidthorn-ammo", "Druidthorn Ammunition", "Munición espina de druida", 150, "uncommon", [], {
    available: "3d4+2"
  }),
  ea("drying-ammo", "Ammunition of Drying", "Munición desecante", 200, "uncommon", ["aaImpact"], {
    available: "1d6",
    act: { type: "save", ability: "con", dc: 13, area: ["cube", 15], damage: [[10, 6, "necrotic"]], onSave: "half" }
  }),
  ea("earsplitter", "Earsplitter", "Rompetímpanos", 200, "uncommon", ["aaImpact"], {
    available: "1d8",
    act: { type: "save", ability: "con", dc: 13, area: ["radius", 5], status: "deafened", seconds: 60 }
  }),
  ea("elemental-ammo-1d6", "Elemental Ammunition (1d6)", "Munición elemental (1d6)", 400, "uncommon", [], {
    available: "2d4+1", magicalBonus: 1, extraDamage: { formula: "1d6", type: "fire" }
  }),
  ea("elemental-ammo-2d6", "Elemental Ammunition (2d6)", "Munición elemental (2d6)", 4000, "rare", [], {
    available: "1d4+2", magicalBonus: 1, extraDamage: { formula: "2d6", type: "fire" }
  }),
  ea("enfeeblement-ammo", "Ammunition of Enfeeblement", "Munición de debilitamiento", 7000, "rare", [], {
    available: "1d5", extraDamage: { formula: "2d6", type: "necrotic" },
    act: { type: "save", ability: "con", dc: 16 }
  }),
  ea("exhaustion-ammo", "Ammunition of Exhaustion", "Munición de agotamiento", 20000, "veryRare", [], {
    available: "1d4", magicalBonus: 1,
    act: { type: "save", ability: "con", dc: 17 }
  }),
  ea("fear-ammo", "Fear Ammunition", "Munición de miedo", 400, "uncommon", [], {
    available: "1d6+2",
    act: { type: "save", ability: "wis", dc: 13, status: "frightened", seconds: 6 }
  }),
  ea("feythorn-ammo", "Feythorn Ammunition", "Munición espina feérica", 18000, "legendary", [], {
    available: "1d3", magicalBonus: 1,
    act: { type: "save", ability: "wis", dc: 17, status: "charmed", seconds: 24 }
  }),
  ea("firecracker-ea", "Firecracker (Alchemical)", "Petardo (alquímico)", 15, "common", ["aaAlchemical", "aaImpact"], {
    available: "4d4+4"
  }),
  ea("firefly-ammo", "Firefly", "Luciérnaga", 20, "common", [], {
    available: "3d4+2"
  }),
  ea("flash-ammo-common", "Flash Ammunition (Single Target)", "Munición cegadora (objetivo único)", 40, "common", ["aaAlchemical", "aaImpact"], {
    available: "1d6+2",
    act: { type: "save", ability: "con", dc: 13, status: "blinded", seconds: 6 }
  }),
  ea("flash-ammo-uncommon", "Flash Ammunition (10' Radius)", "Munición cegadora (radio 10 pies)", 170, "uncommon", ["aaAlchemical", "aaImpact"], {
    available: "1d6",
    act: { type: "save", ability: "con", dc: 14, area: ["radius", 10], status: "blinded", seconds: 6 }
  }),
  ea("fog-ammo", "Fog Ammunition", "Munición de niebla", 185, "uncommon", ["aaImpact"], {
    available: "2d6",
    act: { type: "utility", area: ["radius", 25] }
  }),
  ea("freezing-ammo", "Ammunition of Freezing", "Munición congelante", 7000, "rare", [], {
    available: "1d8", magicalBonus: 1, extraDamage: { formula: "2d6", type: "cold" },
    act: { type: "save", ability: "str", dc: 14, status: "paralyzed", seconds: 24 }
  }),
  ea("frost-ammo", "Frost Ammunition", "Munición de escarcha", 6300, "rare", [], {
    available: "2d4", extraDamage: { formula: "2d6", type: "cold" },
    act: { type: "save", ability: "con", dc: 14 }
  }),
  ea("gatecrasher", "Gatecrasher", "Ariete", 225, "uncommon", [], {
    available: "2d4", replaceDamage: true
  }),
  ea("giggler", "Giggler", "Risueña", 300, "common", [], {
    available: "1d4+2",
    act: { type: "save", ability: "wis", dc: 13, status: "incapacitated", seconds: 24 }
  }),
  ea("grasping-ammo", "Grasping Ammunition", "Munición apresadora", 8000, "rare", [], {
    available: "1d6+2", extraDamage: { formula: "2d6", type: "poison" },
    act: { type: "damage", activation: "turnStart", damage: [[2, 6, "slashing"]] }
  }),
  ea("green-flame-ammo", "Green-Flame Ammunition", "Munición de llama verde", 5500, "rare", [], {
    available: "1d8+2"
  }),
  ea("grounding-ammo", "Ammunition of Grounding", "Munición de derribo", 20000, "veryRare", [], {
    available: "1d3", magicalBonus: 1,
    act: { type: "save", ability: "str", dc: 17 }
  }),
  ea("growth-ammo", "Growth Ammunition", "Munición de crecimiento", 115, "uncommon", [], {
    available: "1d4",
    act: { type: "save", ability: "con", dc: 13 }
  }),
  ea("guiding-ammo", "Guiding Ammunition", "Munición guiadora", 6000, "rare", [], {
    available: "2d4+2", extraDamage: { formula: "2d6", type: "radiant" }
  }),
  ea("hasted-ammo", "Hasted Ammunition", "Munición apresurada", 17500, "veryRare", [], {
    available: "1d6", attackOnlyBonus: 2
  }),
  ea("healing-mist-ammo", "Ammunition of Healing Mist", "Munición de niebla sanadora", 16000, "veryRare", ["aaImpact"], {
    available: "2d4", replaceDamage: true,
    act: { type: "heal", area: ["radius", 15], heal: [1, 6, "4"] }
  }),
  ea("holy-ammo", "Holy Ammunition", "Munición sagrada", 18000, "veryRare", [], {
    available: "2d4", magicalBonus: 2, extraDamage: { formula: "2d10", type: "radiant", vs: ["fiend", "undead"] }
  }),
  ea("hunter-killer", "Hunter-Killer", "Cazadora-asesina", 22000, "veryRare", [], {
    available: "1d6",
    act: { type: "save", ability: "dex", dc: 16, damage: [[2, 6, "force"]], onSave: "half" }
  }),
  ea("hushing-ammo", "Hushing Ammunition", "Munición silenciadora", 9000, "rare", [], {
    available: "1d4+1",
    act: { type: "save", ability: "wis", dc: 15, seconds: 24 }
  }),
  ea("icicle-ammo", "Icicle Ammunition", "Munición carámbano", 5500, "rare", ["aaImpact"], {
    available: "1d6+2",
    act: { type: "save", ability: "dex", dc: 13, area: ["radius", 5], damage: [[2, 6, "cold"]], onSave: "none" }
  }),
  ea("inferno-ammo", "Inferno Ammunition", "Munición infernal", 100000, "legendary", ["aaImpact"], {
    available: "1",
    act: { type: "save", ability: "dex", dc: 15, area: ["radius", 20], damage: [[8, 6, "fire"]], onSave: "half" }
  }),
  ea("infestation-ammo", "Ammunition of Infestation", "Munición de infestación", 90, "uncommon", [], {
    available: "1d8+2",
    act: { type: "save", ability: "con", dc: 14, damage: [[1, 6, "poison"]], onSave: "none" }
  }),
  ea("lifting-ammo", "Ammunition of Lifting", "Munición elevadora", 7000, "rare", [], {
    available: "2d4",
    act: { type: "save", ability: "con", dc: 14 }
  }),
  ea("lightning-ammo", "Ammunition of Lightning", "Munición relampagueante", 800, "uncommon", [], {
    available: "1d4", magicalBonus: 1, extraDamage: { formula: "2d6", type: "lightning" },
    act: { type: "save", ability: "dex", dc: 13, area: ["line", 120, 5], damage: [[2, 6, "lightning"]], onSave: "half" }
  }),
  ea("marking-ammo", "Ammunition of Marking", "Munición marcadora", 80, "common", ["aaAlchemical", "aaImpact"], {
    available: "5d4"
  }),
  ea("medusas-fang", "Medusa's Fang", "Colmillo de medusa", 30000, "veryRare", [], {
    available: "1d2", magicalBonus: 1,
    act: { type: "save", ability: "con", dc: 15, status: "restrained", seconds: 3600 }
  }),
  ea("messenger-ammo", "Messenger", "Mensajera", 25, "common", ["aaImpact"], {
    available: "5d4"
  }),
  ea("mind-control-beast", "Ammunition of Mind Control (Beast)", "Munición de control mental (bestia)", 6000, "rare", [], {
    available: "1d10",
    act: { type: "save", ability: "wis", dc: 15, status: "charmed", seconds: 3600 }
  }),
  ea("mind-control-humanoid", "Ammunition of Mind Control (Humanoid)", "Munición de control mental (humanoide)", 8000, "rare", [], {
    available: "1d8",
    act: { type: "save", ability: "wis", dc: 17, status: "charmed", seconds: 3600 }
  }),
  ea("mind-control-monster", "Ammunition of Mind Control (Monster)", "Munición de control mental (monstruo)", 17000, "veryRare", [], {
    available: "1d4",
    act: { type: "save", ability: "wis", dc: 17, status: "charmed", seconds: 3600 }
  }),
  ea("mindshatter-ammo", "Mindshatter Ammunition", "Munición quiebramentes", 120000, "legendary", [], {
    available: "1", magicalBonus: 2, extraDamage: { formula: "3d6", type: "psychic" },
    act: { type: "save", ability: "int", dc: 18 }
  }),
  ea("moon-ammo", "Moon Ammunition", "Munición lunar", 7700, "rare", [], {
    available: "1d6", magicalBonus: 1,
    act: { type: "save", ability: "con", dc: 15, damage: [[2, 10, "radiant"]], onSave: "half" }
  }),
  ea("nightbringer-ammo", "Nightbringer", "Portadora de la noche", 200, "uncommon", ["aaImpact"], {
    available: "2d4",
    act: { type: "utility", area: ["radius", 15] }
  }),
  ea("phantasmal-delusion-ammo", "Ammunition of Phantasmal Delusion", "Munición de delirio fantasmal", 7300, "rare", [], {
    available: "1d4",
    act: { type: "save", ability: "int", dc: 14, damage: [[1, 6, "psychic"]], onSave: "none" }
  }),
  ea("piercing-ammo", "Ammunition of Piercing", "Munición de perforación", 5500, "rare", [], {
    available: "1d4+1", replaceDamage: true,
    act: { type: "save", ability: "dex", dc: 15, area: ["line", 30, 1], damage: [[1, 6, "piercing"]], onSave: "half" }
  }),
  ea("pixieduster", "Pixieduster", "Polvo de pixie", 180, "uncommon", [], {
    available: "1d6+2",
    act: { type: "save", ability: "wis", dc: 13 }
  }),
  ea("quakeshot", "Quakeshot", "Disparo sísmico", 88000, "legendary", ["aaImpact"], {
    available: "1d3",
    act: { type: "save", ability: "con", dc: 15, area: ["radius", 30], status: "stunned", seconds: 60 }
  }),
  ea("retrieving-ammo", "Ammunition of Retrieving", "Munición de recuperación", 4500, "rare", [], {
    available: "2d4",
    act: { type: "save", ability: "str", dc: 14, status: "grappled", seconds: 60 }
  }),
  ea("rusting-ammo", "Ammunition of Rusting", "Munición oxidante", 5500, "rare", ["aaImpact"], {
    available: "1d6", extraDamage: { formula: "2d6", type: "force", vs: ["construct"] }
  }),
  ea("sapper", "Sapper", "Zapadora", 8000, "rare", [], {
    available: "1d4", extraDamage: { formula: "1d6", type: "necrotic" }
  }),
  ea("shadow-ea", "Shadow Ammunition", "Munición de sombra", 7000, "rare", [], {
    available: "1d6", extraDamage: { formula: "2d6", type: "psychic" },
    act: { type: "save", ability: "wis", dc: 15 }
  }),
  ea("shock-ammo", "Shock Ammunition", "Munición de descarga", 200, "uncommon", [], {
    available: "2d4", extraDamage: { formula: "1d8", type: "lightning" }
  }),
  ea("shrinking-ammo", "Shrinking Ammunition", "Munición reductora", 200, "uncommon", [], {
    available: "1d8",
    act: { type: "save", ability: "con", dc: 13 }
  }),
  ea("silencer-ammo", "Silencer", "Silenciadora", 8000, "rare", ["aaImpact"], {
    available: "1d3",
    act: { type: "utility", area: ["radius", 20], status: "deafened", seconds: 24 }
  }),
  ea("sleep-ammo", "Sleep Ammunition", "Munición somnífera", 6600, "rare", [], {
    available: "1d4+1",
    act: { type: "utility", status: "unconscious", seconds: 24 }
  }),
  ea("slicker", "Slicker", "Resbaladiza", 85, "uncommon", ["aaAlchemical", "aaImpact"], {
    available: "3d4",
    act: { type: "utility", area: ["square", 10] }
  }),
  ea("slowing-ammo", "Ammunition of Slowing", "Munición ralentizadora", 175, "uncommon", [], {
    available: "1d4+2",
    act: { type: "save", ability: "wis", dc: 14 }
  }),
  ea("smiting-ammo", "Ammunition of Smiting", "Munición castigadora", 5500, "rare", [], {
    available: "2d4+2", magicalBonus: 1, extraDamage: { formula: "2d8", type: "radiant", smiteVs: ["fiend", "undead"] }
  }),
  ea("smokeshot", "Smokeshot", "Disparo humeante", 150, "uncommon", ["aaAlchemical", "aaImpact"], {
    available: "2d4+2",
    act: { type: "utility", area: ["radius", 15] }
  }),
  ea("sovereign-stickler", "Sovereign Stickler", "Adhesiva soberana", 150, "uncommon", ["aaAlchemical", "aaUnwieldyAmmo"], {
    available: "2d4+2", replaceDamage: true
  }),
  ea("spellbound-cantrip", "Spellbound Ammunition (Cantrip)", "Munición ligada a conjuro (Truco)", 175, "uncommon", ["aaImpact"], {
    available: "1d8",
    act: { type: "save", ability: "dex", dc: 13 }
  }),
  ea("spellbound-minor", "Spellbound Ammunition (Minor, 1st-3rd)", "Munición ligada a conjuro (Menor, nv. 1-3)", 5500, "rare", ["aaImpact"], {
    available: "1d4+1",
    act: { type: "save", ability: "dex", dc: 14 }
  }),
  ea("spellbound-major", "Spellbound Ammunition (Major, 4th-6th)", "Munición ligada a conjuro (Mayor, nv. 4-6)", 20000, "veryRare", ["aaImpact"], {
    available: "1d3",
    act: { type: "save", ability: "dex", dc: 16 }
  }),
  ea("spellbound-arcanus", "Spellbound Ammunition (Arcanus Maximus, 7th-9th)", "Munición ligada a conjuro (Arcanus Maximus, nv. 7-9)", 90000, "legendary", ["aaImpact"], {
    available: "1d2",
    act: { type: "save", ability: "dex", dc: 18 }
  }),
  ea("spellbreaker-ammo", "Spellbreaker", "Rompeconjuros", 180, "uncommon", [], {
    available: "1d5", magicalBonus: 1
  }),
  ea("splashshot", "Splashshot", "Disparo acuoso", 20, "common", ["aaAlchemical", "aaImpact"], {
    available: "2d8", extraDamage: { formula: "2d6", type: "force", vs: ["elemental"] }
  }),
  ea("stickysparkler", "Stickysparkler", "Chispa pegajosa", 100, "uncommon", ["aaAlchemical", "aaImpact", "aaUnwieldyAmmo"], {
    available: "2d6", proposed: true
  }),
  ea("stinker", "Stinker", "Pestilente", 60, "uncommon", ["aaAlchemical", "aaImpact"], {
    available: "2d6",
    act: { type: "save", ability: "con", dc: 13, area: ["radius", 10] }
  }),
  ea("stinktagger", "Stinktagger", "Marcadora fétida", 80, "uncommon", ["aaAlchemical"], {
    available: "1d12",
    act: { type: "save", ability: "con", dc: 13 }
  }),
  ea("storm-ammo", "Storm Ammunition", "Munición de tormenta", 300, "uncommon", [], {
    available: "2d4", extraDamage: { formula: "3d4", type: "thunder" },
    act: { type: "save", ability: "con", dc: 13, status: "stunned", seconds: 12 }
  }),
  ea("tanglefoot-ammo", "Tanglefoot Ammunition", "Munición enredadera", 120, "uncommon", ["aaAlchemical", "aaImpact", "aaUnwieldyAmmo"], {
    available: "2d4",
    act: { type: "save", ability: "str", dc: 13, area: ["radius", 5], status: "restrained", seconds: 60 }
  }),
  ea("terror-ammo", "Ammunition of Terror", "Munición de terror", 6000, "rare", [], {
    available: "1d6",
    act: { type: "save", ability: "wis", dc: 15, status: "frightened", seconds: 60 }
  }),
  ea("thornshot", "Thornshot", "Disparo de espinas", 200, "uncommon", [], {
    available: "2d8",
    act: { type: "save", ability: "dex", dc: 14, area: ["radius", 5], damage: [[1, 10, "piercing"]], onSave: "half" }
  }),
  ea("thumper", "Thumper", "Aturdidora", 40, "common", [], {
    available: "4d4",
    act: { type: "save", ability: "con", dc: 13, status: "stunned", seconds: 24 }
  }),
  ea("thunderstone-stone", "Thunderstone Ammunition (Stone)", "Munición piedra de trueno (piedra)", 175, "uncommon", ["aaAlchemical", "aaImpact"], {
    available: "3d4",
    act: { type: "save", ability: "con", dc: 13, area: ["radius", 10], status: "stunned", seconds: 12 }
  }),
  ea("thunderstone-crystalline", "Thunderstone Ammunition (Crystalline)", "Munición piedra de trueno (cristalina)", 200, "uncommon", ["aaAlchemical", "aaImpact"], {
    available: "2d4+1",
    act: { type: "save", ability: "con", dc: 13, area: ["radius", 10], status: "prone", seconds: 6 }
  }),
  ea("twinshot", "Twinshot", "Disparo gemelo", 5500, "rare", [], {
    available: "1d8"
  }),
  ea("vampiric-ammo", "Vampiric Ammunition", "Munición vampírica", 19500, "veryRare", [], {
    available: "1d5", attackOnlyBonus: 1, extraDamage: { formula: "3d6", type: "necrotic" }
  }),
  ea("warding-ammo", "Ammunition of Warding", "Munición de guarda", 150, "uncommon", [], {
    available: "3d4",
    act: { type: "save", ability: "wis", dc: 14 }
  }),
  ea("weavebreaker", "Weavebreaker", "Rompetrama", 115000, "legendary", ["aaImpact"], {
    available: "1",
    act: { type: "utility", area: ["radius", 10] }
  }),
  ea("whistler", "Whistler", "Silbante", 15, "common", ["aaAlchemical"], {
    available: "5d4"
  }),
  ea("windfeather", "Windfeather", "Pluma de viento", 18000, "veryRare", ["aaImpact"], {
    available: "1d6",
    act: { type: "save", ability: "str", dc: 16, area: ["line", 10, 1], damage: [[3, 6, "bludgeoning"]], onSave: "half" }
  }),
  ea("wisper", "Wisper", "Susurro etéreo", 5800, "rare", [], {
    available: "1d8",
    act: { type: "save", ability: "con", dc: 15 }
  }),
  ea("wounding-ammo", "Ammunition of Wounding", "Munición hiriente", 7400, "rare", [], {
    available: "1d4+2",
    act: { type: "damage", activation: "turnStart", damage: [[1, 4, "necrotic"]] }
  }),
  ea("zephyr-ammo", "Zephyr Ammunition", "Munición céfiro", 25, "common", ["aaImpact"], {
    available: "2d4+2",
    act: { type: "utility", area: ["radius", 10] }
  }),

  // === Enchanted Ammunition: The Legendary Locker ===
  leg("ashfall-ammo", "Ashfall Ammunition", "Munición caída de ceniza", 100000, ["aaImpact"], {
    available: "1d2",
    act: { type: "save", ability: "dex", dc: 17, area: ["radius", 20], damage: [[10, 8, "fire"]], onSave: "half" }
  }),
  leg("blackshard", "Blackshard", "Fragmento negro", 90000, [], {
    available: "1", magicalBonus: 3, extraDamage: { formula: "2d8", type: "necrotic" }
  }),
  leg("chaostorm-ammo", "Chaostorm Ammunition", "Munición tormenta del caos", 96000, ["aaImpact", "aaUnwieldyAmmo"], {
    available: "1d3",
    act: { type: "utility", area: ["radius", 30] }
  }),
  leg("devestation-air", "Ammunition of Devestation (Air)", "Munición de devastación (Aire)", 170000, ["aaHeavyAmmo", "aaImpact"], {
    available: "1",
    act: { type: "save", ability: "con", dc: 18, area: ["radius", 200], damage: [[1, 4, "bludgeoning"]], onSave: "none" }
  }),
  leg("devestation-earth", "Ammunition of Devestation (Earth)", "Munición de devastación (Tierra)", 170000, ["aaHeavyAmmo", "aaImpact"], {
    available: "1",
    act: { type: "save", ability: "dex", dc: 18, area: ["radius", 200] }
  }),
  leg("devestation-fire", "Ammunition of Devestation (Fire)", "Munición de devastación (Fuego)", 170000, ["aaHeavyAmmo", "aaImpact"], {
    available: "1",
    act: { type: "utility", area: ["radius", 200] }
  }),
  leg("devestation-water", "Ammunition of Devestation (Water)", "Munición de devastación (Agua)", 170000, ["aaHeavyAmmo", "aaImpact"], {
    available: "1",
    act: { type: "utility", area: ["radius", 200] }
  }),
  leg("disintegration-ammo", "Ammunition of Disintegration", "Munición de desintegración", 105000, ["aaImpact"], {
    available: "1d2", attackOnlyBonus: 1,
    act: { type: "damage", activation: "special", damage: [[10, 6, "force", "40"]] }
  }),
  leg("mass-disintegration-ammo", "Ammunition of Mass Disintegration", "Munición de desintegración en masa", 105000, ["aaImpact"], {
    available: "1d2",
    act: { type: "save", ability: "dex", dc: 15, area: ["radius", 10], damage: [[10, 6, "force", "40"]], onSave: "half" }
  }),
  leg("falling-star-ammo", "Falling Star", "Estrella fugaz", 85000, ["aaImpact"], {
    available: "1d3",
    act: { type: "save", ability: "dex", dc: 17, area: ["radius", 10], damage: [[10, 6, "fire"], [10, 6, "bludgeoning"]], onSave: "half" }
  }),
  leg("hemmorhaging-ammo", "Ammunition of Hemmorhaging", "Munición de hemorragia", 87500, [], {
    available: "1d3", magicalBonus: 2, extraDamage: { formula: "3d8", type: "piercing" }
  }),
  leg("ironclaw-ammo", "Ironclaw Ammunition", "Munición garra de hierro", 97500, [], {
    available: "1d2",
    act: { type: "save", ability: "wis", dc: 17 }
  }),
  leg("mabaran-nightbolt", "Mabaran Nightbolt", "Virote nocturno de Mabar", 82000, [], {
    available: "1d2", ammoType: "crossbowBolt", attackOnlyBonus: 2, extraDamage: { formula: "3d6", type: "necrotic" }
  }),
  leg("mousebolt", "Mousebolt", "Virote ratón", 22000, [], {
    available: "1d3", ammoType: "crossbowBolt",
    act: { type: "save", ability: "wis", dc: 18 }
  }),
  leg("nightwalkers-breath", "Nightwalker's Breath", "Aliento del caminante nocturno", 129000, ["aaImpact"], {
    available: "1",
    act: { type: "save", ability: "con", dc: 21, area: ["radius", 20], damage: [[4, 6, "necrotic"]], onSave: "none" }
  }),
  leg("phantasmal-hysteria-ammo", "Ammunition of Phantasmal Hysteria", "Munición de histeria fantasmal", 126000, ["aaImpact"], {
    available: "1d2",
    act: { type: "save", ability: "int", dc: 17, area: ["radius", 20], damage: [[1, 6, "psychic"]], onSave: "none" }
  }),
  leg("planecaster", "Planecaster", "Desterradora planar", 140000, [], {
    available: "1",
    act: { type: "save", ability: "cha", dc: 18 }
  }),
  leg("randylls-lullaby", "Randylls' Lullaby", "Nana de Randyll", 120000, ["aaImpact"], {
    available: "1d3",
    act: { type: "utility", area: ["radius", 20], status: "unconscious", seconds: 60 }
  }),
  leg("rictavios-ravenclaw", "Rictavio's Ravenclaw", "Garra de cuervo de Rictavio", 88500, [], {
    available: "1d3", extraDamage: { formula: "3d8", type: "radiant", vs: ["undead"] },
    act: { type: "save", ability: "wis", dc: 15, status: "paralyzed", seconds: 60 }
  }),
  leg("rift-ripper", "Rift Ripper", "Desgarradora de fisuras", 87500, ["aaImpact"], {
    available: "1d3",
    act: { type: "save", ability: "cha", dc: 17, area: ["radius", 20], damage: [[2, 10, "psychic"]], onSave: "none" }
  }),
  leg("solarshot", "Solarshot", "Disparo solar", 100000, [], {
    available: "1d2", magicalBonus: 1, replaceDamage: true,
    act: { type: "save", ability: "con", dc: 17, area: ["line", 120, 5], damage: [[6, 8, "radiant"]], onSave: "half", status: "blinded", seconds: 12 }
  }),
  leg("spell-sink-ammo", "Spell Sink Ammunition", "Munición sumidero de conjuros", 122000, [], {
    available: "1d3", magicalBonus: 1,
    act: { type: "save", ability: "wis", dc: 18, area: ["radius", 10] }
  }),
  leg("true-seeing-ammo", "Ammunition of True Seeing", "Munición de visión verdadera", 88000, ["aaImpact"], {
    available: "1d4",
    act: { type: "utility", area: ["radius", 120] }
  }),
  leg("wyllows-whirlwind", "Wyllow's Whirlwind", "Torbellino de Wyllow", 128000, ["aaImpact"], {
    available: "1d2",
    act: { type: "save", ability: "dex", dc: 17, area: ["cylinder", 10, 30], damage: [[10, 6, "bludgeoning"]], onSave: "half", status: "restrained", seconds: 48 }
  })
]);

export const EA_SPECIAL = Object.freeze(ENCHANTED_AMMO.map(e => e.id));

const W = (p) => `icons/weapons/ammunition/${p}.webp`;
const M = (p) => `icons/magic/${p}.webp`;

export const EA_ICONS = Object.freeze({
  "acid-bulb": W("arrow-broadhead-glowing-orange"),
  "aid-ammo": M("life/heart-cross-green"),
  "aid-ammo-greater": M("life/heart-cross-green"),
  "aid-ammo-superior": M("life/heart-cross-purple-orange"),
  "aid-ammo-supreme": M("life/heart-cross-purple-orange"),
  "alchemists-firestarter": M("fire/flame-burning-embers-orange"),
  "backbiting-ammo": W("arrows-war-red"),
  "baffleshot": M("control/hypnosis-mesmerism-swirl"),
  "banishing-ammo": M("light/explosion-star-glow-blue-purple"),
  "beguiling-ammo": M("life/heart-cross-green"),
  "black-powder-standard": "icons/commodities/tech/smoke-bomb-purple.webp",
  "black-powder-boomstick": "icons/weapons/thrown/bomb-spiked-purple.webp",
  "blast-ammo": W("arrow-broadhead-glowing-orange"),
  "bonfire-ammo": M("fire/flame-burning-campfire-orange"),
  "booming-ammo": M("sonic/explosion-shock-wave-teal"),
  "bubbleshot": M("water/snowflake-ice-blue"),
  "bumpershot": M("control/buff-flight-wings-runes-blue-white"),
  "burning-radiance-ammo": M("light/explosion-star-glow-orange"),
  "bursting-ammo": M("sonic/explosion-shock-wave-teal"),
  "chaostide-ammo": M("symbols/runes-star-pentagon-magenta"),
  "chasers-ammo": W("arrows-war-white"),
  "chilling-ammo": M("unholy/silhouette-robe-evil-power"),
  "cloudkiller-10": M("acid/dissolve-pool-bubbles"),
  "cloudkiller-20": M("acid/dissolve-pool-bubbles"),
  "cooker-ammo": M("fire/blast-jet-stream-embers-red"),
  "curving-ammo": W("arrows-fletching-white"),
  "disruption-ammo": M("holy/prayer-hands-glowing-yellow"),
  "domination-ammo": M("control/hypnosis-mesmerism-swirl"),
  "dragontooth-ammo": "icons/commodities/bones/skull-hollow-brown-red.webp",
  "draining-ammo": M("unholy/silhouette-robe-evil-power"),
  "druidthorn-ammo": M("control/debuff-chains-ropes-net-white"),
  "drying-ammo": M("earth/strike-fist-stone"),
  "earsplitter": M("sonic/bell-alarm-red-purple"),
  "elemental-ammo-1d6": M("fire/projectile-fireball-smoke-orange"),
  "elemental-ammo-2d6": M("fire/projectile-fireball-smoke-orange"),
  "enfeeblement-ammo": M("unholy/silhouette-robe-evil-power"),
  "exhaustion-ammo": M("unholy/silhouette-robe-evil-power"),
  "fear-ammo": M("control/fear-fright-white"),
  "feythorn-ammo": M("life/heart-cross-green"),
  "firecracker-ea": M("fire/explosion-fireball-small-orange"),
  "firefly-ammo": M("light/explosion-star-glow-orange"),
  "flash-ammo-common": M("light/explosion-star-glow-orange"),
  "flash-ammo-uncommon": M("light/explosion-star-glow-orange"),
  "fog-ammo": M("air/wind-weather-snow-gusts"),
  "freezing-ammo": M("water/snowflake-ice-blue"),
  "frost-ammo": W("arrow-broadhead-glowing-orange"),
  "gatecrasher": M("earth/strike-fist-stone-gray"),
  "giggler": M("control/hypnosis-mesmerism-swirl"),
  "grasping-ammo": M("control/debuff-energy-snare-purple-pink"),
  "green-flame-ammo": M("fire/flame-burning-embers-orange"),
  "grounding-ammo": M("air/wind-weather-snow-gusts"),
  "growth-ammo": M("life/heart-cross-green"),
  "guiding-ammo": M("light/beam-rays-yellow-blue"),
  "hasted-ammo": M("control/buff-flight-wings-runes-blue-white"),
  "healing-mist-ammo": M("life/heart-area-circle-red-green"),
  "holy-ammo": W("arrow-broadhead-glowing-orange"),
  "hunter-killer": W("arrow-broadhead-glowing-orange"),
  "hushing-ammo": M("sonic/bell-alarm-red-purple"),
  "icicle-ammo": M("water/snowflake-ice-blue"),
  "inferno-ammo": M("fire/explosion-fireball-medium-orange"),
  "infestation-ammo": M("acid/dissolve-pool-bubbles"),
  "lifting-ammo": M("air/wind-vortex-swirl-purple"),
  "lightning-ammo": M("lightning/bolt-strike-blue"),
  "marking-ammo": "icons/commodities/materials/liquid-orange.webp",
  "medusas-fang": M("defensive/armor-stone-skin"),
  "messenger-ammo": M("sonic/explosion-shock-wave-teal"),
  "mind-control-beast": M("control/hypnosis-mesmerism-swirl"),
  "mind-control-humanoid": M("control/hypnosis-mesmerism-swirl"),
  "mind-control-monster": M("control/hypnosis-mesmerism-swirl"),
  "mindshatter-ammo": M("control/hypnosis-mesmerism-swirl"),
  "moon-ammo": M("light/explosion-star-glow-blue-purple"),
  "nightbringer-ammo": M("unholy/silhouette-evil-horned-giant"),
  "phantasmal-delusion-ammo": M("control/fear-fright-white"),
  "piercing-ammo": W("arrows-war-white"),
  "pixieduster": M("light/explosion-star-glow-blue-purple"),
  "quakeshot": M("earth/strike-fist-stone"),
  "retrieving-ammo": M("control/debuff-chains-shackle-movement-red"),
  "rusting-ammo": M("acid/dissolve-pool-bubbles"),
  "sapper": W("arrow-broadhead"),
  "shadow-ea": W("arrow-broadhead"),
  "shock-ammo": W("arrow-broadhead-glowing-orange"),
  "shrinking-ammo": M("control/silhouette-hold-change-blue"),
  "silencer-ammo": M("sonic/bell-alarm-red-purple"),
  "sleep-ammo": M("control/debuff-chains-ropes-net-white"),
  "slicker": "icons/commodities/materials/liquid-orange.webp",
  "slowing-ammo": M("control/debuff-chains-shackles-movement-blue"),
  "smiting-ammo": M("holy/prayer-hands-glowing-yellow"),
  "smokeshot": M("air/wind-weather-snow-gusts"),
  "sovereign-stickler": "icons/commodities/materials/liquid-orange.webp",
  "spellbound-cantrip": M("symbols/runes-star-pentagon-blue"),
  "spellbound-minor": M("symbols/runes-star-pentagon-blue"),
  "spellbound-major": M("symbols/runes-star-pentagon-magenta"),
  "spellbound-arcanus": M("symbols/runes-star-pentagon-orange-purple"),
  "spellbreaker-ammo": M("defensive/shield-barrier-glowing-blue"),
  "splashshot": M("water/snowflake-ice-blue"),
  "stickysparkler": M("fire/flame-burning-embers-orange"),
  "stinker": M("acid/dissolve-pool-bubbles"),
  "stinktagger": M("acid/dissolve-pool-bubbles"),
  "storm-ammo": M("lightning/bolt-beam-strike-blue"),
  "tanglefoot-ammo": M("control/debuff-chains-ropes-net-white"),
  "terror-ammo": M("control/fear-fright-white"),
  "thornshot": M("control/debuff-chains-ropes-net-white"),
  "thumper": M("sonic/explosion-shock-wave-teal"),
  "thunderstone-stone": M("sonic/explosion-shock-wave-teal"),
  "thunderstone-crystalline": M("sonic/explosion-shock-wave-teal"),
  "twinshot": W("arrows-bodkin-yellow-red"),
  "vampiric-ammo": W("arrows-war-red"),
  "warding-ammo": M("defensive/barrier-shield-dome-blue-purple"),
  "weavebreaker": M("defensive/shield-barrier-glowing-blue"),
  "whistler": W("arrow-broadhead"),
  "windfeather": M("air/wind-weather-snow-gusts"),
  "wisper": M("air/wind-weather-snow-gusts"),
  "wounding-ammo": W("arrows-war-red"),
  "zephyr-ammo": M("air/wind-vortex-swirl-purple"),
  // Legendary Locker
  "ashfall-ammo": M("fire/explosion-fireball-medium-orange"),
  "blackshard": W("arrow-broadhead"),
  "chaostorm-ammo": M("symbols/runes-star-pentagon-magenta"),
  "devestation-air": M("air/wind-vortex-swirl-purple"),
  "devestation-earth": M("earth/strike-fist-stone"),
  "devestation-fire": M("fire/explosion-fireball-medium-orange"),
  "devestation-water": M("defensive/shield-barrier-blue"),
  "disintegration-ammo": M("acid/dissolve-pool-bubbles"),
  "mass-disintegration-ammo": M("acid/dissolve-pool-bubbles"),
  "falling-star-ammo": M("fire/projectile-fireball-smoke-orange"),
  "hemmorhaging-ammo": W("arrows-war-red"),
  "ironclaw-ammo": "icons/commodities/claws/claw-pincer-grey.webp",
  "mabaran-nightbolt": W("arrow-broadhead"),
  "mousebolt": M("nature/polymorph-rat-brown"),
  "nightwalkers-breath": M("unholy/silhouette-robe-evil-power"),
  "phantasmal-hysteria-ammo": M("control/fear-fright-white"),
  "planecaster": M("light/explosion-star-glow-blue-purple"),
  "randylls-lullaby": M("control/debuff-chains-ropes-net-white"),
  "rictavios-ravenclaw": M("holy/prayer-hands-glowing-yellow"),
  "rift-ripper": M("control/hypnosis-mesmerism-swirl"),
  "solarshot": M("light/beam-rays-yellow-blue"),
  "spell-sink-ammo": M("defensive/shield-barrier-glowing-blue"),
  "true-seeing-ammo": M("perception/eye-ringed-glow-angry-teal"),
  "wyllows-whirlwind": M("air/wind-vortex-swirl-purple")
});
