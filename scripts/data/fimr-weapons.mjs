/**
 * *Forged in Magic: REFORGED* (Arcanis 5E) — Cap. 2 (Armaduras y Escudos), Cap. 7 (Armas y Munición) y Cap. 9 (Equipo base).
 */

const W = (p) => `icons/weapons/${p}.webp`;
const E = (p) => `icons/equipment/${p}.webp`;

// ── Cap. 9: Armas base nuevas ────────────────────────────────────────────────
export const FIMR_BASE_WEAPONS = Object.freeze([
  {
    id: "fimr-cestus-myrmex", en: "Cestus (Myrmex)", es: "Cesto (Myrmex)",
    kind: "weapon", category: "simpleM", base: "cestus",
    damage: { number: 1, die: 4, types: ["bludgeoning"] },
    props: ["spc", "aaWorn", "aaVersatileDamage"], values: { aaVersatileDamage: "piercing" },
    cost: 5, weight: 2, book: "fimr"
  },
  {
    id: "fimr-cestus-sphairai", en: "Cestus (Sphairai)", es: "Cesto (Sphairai)",
    kind: "weapon", category: "simpleM", base: "cestus",
    damage: { number: 1, die: 4, types: ["bludgeoning"] },
    props: ["spc", "aaWorn", "aaVersatileDamage"], values: { aaVersatileDamage: "slashing" },
    cost: 5, weight: 2, book: "fimr"
  },
  {
    id: "fimr-cutlass", en: "Cutlass (Arcanis)", es: "Sable de abordaje (Arcanis)",
    kind: "weapon", category: "martialM", base: "cutlass",
    damage: { number: 1, die: 6, types: ["slashing"] },
    props: ["fin", "lgt", "aaBasketHilt"],
    cost: 30, weight: 3, book: "fimr"
  },
  {
    id: "fimr-gladius", en: "Gladius (Arcanis)", es: "Gladio (Arcanis)",
    kind: "weapon", category: "martialM", base: "gladius",
    damage: { number: 1, die: 6, types: ["piercing"] },
    props: ["fin", "lgt", "aaVersatileDamage"], values: { aaVersatileDamage: "slashing" },
    cost: 40, weight: 3, book: "fimr"
  },
  {
    id: "fimr-khopesh", en: "Khopesh (Arcanis)", es: "Jopesh (Arcanis)",
    kind: "weapon", category: "martialM", base: "khopesh",
    damage: { number: 1, die: 8, types: ["slashing"] },
    props: ["hvy"],
    cost: 30, weight: 3, book: "fimr"
  },
  {
    // «Atrapahombres» / «Man catcher» ya es el de The Asinine Armory: éste lleva otro nombre y guarda el original.
    id: "fimr-man-catcher", en: "Catchpole", es: "Pértiga atrapahombres", original: "Man Catcher",
    kind: "weapon", category: "martialM", base: "mancatcher",
    damage: { number: 1, die: 4, types: ["piercing"] },
    props: ["hvy", "two", "spc", "rch"],
    cost: 40, weight: 3, book: "fimr"
  },
  {
    id: "fimr-spiked-chain", en: "Spiked Chain (Arcanis)", es: "Cadena con púas (Arcanis)",
    kind: "weapon", category: "martialM", base: "spikedchain",
    damage: { number: 1, die: 6, types: ["piercing"] },
    props: ["fin", "two", "spc", "rch"],
    cost: 30, weight: 3, book: "fimr"
  },
  {
    id: "fimr-tail-bracer", en: "Tail Bracer", es: "Brazalete de cola",
    kind: "weapon", category: "martialM", base: "tailbracer",
    damage: { number: 1, die: 8, types: ["bludgeoning"] },
    props: ["aaWorn"],
    cost: 20, weight: 3, book: "fimr"
  },
  {
    id: "fimr-tralian-hammer", en: "Tralian Hammer", es: "Martillo traliano",
    kind: "weapon", category: "martialM", base: "tralianhammer",
    damage: { number: 1, die: 12, types: ["bludgeoning"] },
    props: ["hvy", "two", "aaVersatileDamage"], values: { aaVersatileDamage: "piercing" },
    cost: 70, weight: 10, book: "fimr"
  },
  {
    id: "fimr-war-scythe", en: "War Scythe (Arcanis)", es: "Guadaña de guerra (Arcanis)",
    kind: "weapon", category: "martialM", base: "warscythe",
    damage: { number: 1, die: 12, types: ["slashing"] },
    props: ["hvy", "two"],
    cost: 30, weight: 8, book: "fimr"
  },
  {
    id: "fimr-flintlock-pistol", en: "Flintlock Pistol (Altherian)", es: "Pistola de chispa (Altheria)",
    kind: "weapon", category: "martialR", base: "flintlockpistol",
    damage: { number: 1, die: 10, types: ["piercing"] },
    range: { value: 50, long: 300 },
    props: ["amm", "lod"],
    cost: 300, weight: 5, book: "fimr"
  },
  {
    id: "fimr-flintlock-rifle", en: "Flintlock Rifle (Altherian)", es: "Fusil de chispa (Altheria)",
    kind: "weapon", category: "martialR", base: "flintlockrifle",
    damage: { number: 2, die: 6, types: ["piercing"] },
    range: { value: 100, long: 500 },
    props: ["amm", "lod", "aaMeleeUse", "aaPenetrating", "spc", "two"], values: { aaMeleeUse: "greatclub" },
    cost: 500, weight: 10, book: "fimr"
  }
]);

// ── Cap. 9: Armaduras base nuevas ────────────────────────────────────────────
export const FIMR_BASE_ARMORS = Object.freeze([
  {
    id: "fimr-armored-coat", en: "Armored Coat", es: "Abrigo blindado",
    kind: "armor", category: "light", base: "leather",
    ac: 11, dexMax: null, str: 0, props: [],
    cost: 10, weight: 10, book: "fimr"
  },
  {
    id: "fimr-ssressen-scale", en: "Ss'ressen Scale Armor", es: "Armadura de escamas ss'ressen",
    kind: "armor", category: "light", base: "leather",
    ac: 11, dexMax: null, str: 0, props: [],
    cost: 10, weight: 10, book: "fimr"
  },
  {
    id: "fimr-lorica-segmentata", en: "Lorica Segmentata", es: "Loriga segmentata",
    kind: "armor", category: "medium", base: "halfplate",
    ac: 15, dexMax: 2, str: 0, props: [],
    cost: 900, weight: 40, book: "fimr"
  }
]);

// ── Cap. 7 y Cap. 9: Munición ────────────────────────────────────────────────
export const FIMR_AMMO = Object.freeze([
  {
    id: "fimr-blastpowder-shot", en: "Blastpowder and Shot (10)", es: "Pólvora explosiva y munición (10)",
    kind: "ammo", ammoType: "firearmBullet", cost: { value: 25, denomination: "gp" }, weight: 0.2, quantity: 10,
    props: [], book: "fimr"
  },
  {
    id: "fimr-burrowing-arrow", en: "Burrowing Arrow", es: "Flecha perforadora",
    kind: "ammo", ammoType: "arrow", cost: { value: 150, denomination: "gp" }, weight: 0.05, quantity: 1,
    rarity: "uncommon", props: ["mgc"], book: "fimr"
  },
  {
    id: "fimr-humming-shot", en: "Humming Shot (Bullet)", es: "Bala zumbadora",
    kind: "ammo", ammoType: "slingBullet", cost: { value: 200, denomination: "gp" }, weight: 0.1, quantity: 1,
    damage: { number: 2, denomination: 6, types: ["thunder"] },
    rarity: "uncommon", magicalBonus: 1, props: ["mgc"], book: "fimr"
  },
  {
    id: "fimr-maggot-arrows", en: "Maggot Arrows (5)", es: "Flechas de gusanos (5)",
    kind: "ammo", ammoType: "arrow", cost: { value: 250, denomination: "gp" }, weight: 0.05, quantity: 5,
    rarity: "uncommon", props: ["mgc"], book: "fimr"
  },
  // Munición de asedio (10 colores)
  { id: "fimr-siege-dark-green", en: "Siege Ammunition: Dark Green (Entangle)", es: "Munición de asedio: Verde oscuro (Enredar)", kind: "ammo", ammoType: "arrow", cost: { value: 50, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "common", props: ["mgc"], act: { type: "save", ability: "str", dc: 13, onSave: "none", area: ["square", 20], status: "restrained", seconds: 60 }, book: "fimr" },
  { id: "fimr-siege-white", en: "Siege Ammunition: White (Fog Cloud)", es: "Munición de asedio: Blanca (Nube de niebla)", kind: "ammo", ammoType: "arrow", cost: { value: 50, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "common", props: ["mgc"], act: { type: "utility", area: ["radius", 20] }, book: "fimr" },
  { id: "fimr-siege-pale-blue", en: "Siege Ammunition: Pale Blue (Web)", es: "Munición de asedio: Azul pálido (Telaraña)", kind: "ammo", ammoType: "arrow", cost: { value: 150, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "uncommon", props: ["mgc"], act: { type: "save", ability: "dex", dc: 14, onSave: "none", area: ["square", 20], status: "restrained", seconds: 60 }, book: "fimr" },
  { id: "fimr-siege-black", en: "Siege Ammunition: Black (Darkness)", es: "Munición de asedio: Negra (Oscuridad)", kind: "ammo", ammoType: "arrow", cost: { value: 150, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "uncommon", props: ["mgc"], act: { type: "utility", area: ["radius", 15] }, book: "fimr" },
  { id: "fimr-siege-orange", en: "Siege Ammunition: Orange (Silence)", es: "Munición de asedio: Naranja (Silencio)", kind: "ammo", ammoType: "arrow", cost: { value: 150, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "uncommon", props: ["mgc"], act: { type: "utility", area: ["radius", 20], status: "deafened", seconds: 60 }, book: "fimr" },
  { id: "fimr-siege-pale-green", en: "Siege Ammunition: Pale Green (Stinking Cloud)", es: "Munición de asedio: Verde pálido (Nube apestosa)", kind: "ammo", ammoType: "arrow", cost: { value: 400, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "rare", props: ["mgc"], act: { type: "save", ability: "con", dc: 15, onSave: "none", area: ["radius", 20], status: "poisoned", seconds: 60 }, book: "fimr" },
  { id: "fimr-siege-pale-red", en: "Siege Ammunition: Pale Red (Fireball)", es: "Munición de asedio: Rojo pálido (Bola de fuego)", kind: "ammo", ammoType: "arrow", cost: { value: 500, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "rare", props: ["mgc"], act: { type: "save", ability: "dex", dc: 15, onSave: "half", area: ["radius", 20], damage: [[8, 6, "fire"]] }, book: "fimr" },
  { id: "fimr-siege-crimson", en: "Siege Ammunition: Crimson (Wall of Fire)", es: "Munición de asedio: Carmesí (Muro de fuego)", kind: "ammo", ammoType: "arrow", cost: { value: 1500, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "veryRare", props: ["mgc"], act: { type: "save", ability: "dex", dc: 16, onSave: "half", area: ["line", 60, 5], damage: [[5, 8, "fire"]] }, book: "fimr" },
  { id: "fimr-siege-yellow", en: "Siege Ammunition: Yellow (Cloudkill)", es: "Munición de asedio: Amarilla (Nube aniquiladora)", kind: "ammo", ammoType: "arrow", cost: { value: 2500, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "veryRare", props: ["mgc"], act: { type: "save", ability: "con", dc: 16, onSave: "half", area: ["radius", 20], damage: [[5, 8, "poison"]] }, book: "fimr" },
  { id: "fimr-siege-black-crimson", en: "Siege Ammunition: Black & Crimson (Incendiary Cloud)", es: "Munición de asedio: Negra y carmesí (Nube incendiaria)", kind: "ammo", ammoType: "arrow", cost: { value: 10000, denomination: "gp" }, weight: 0.1, quantity: 1, rarity: "legendary", props: ["mgc"], act: { type: "save", ability: "dex", dc: 17, onSave: "half", area: ["radius", 20], damage: [[10, 8, "fire"]] }, book: "fimr" }
]);

// ── Cap. 2: Armaduras y escudos mágicos ──────────────────────────────────────
export const FIMR_ARMORS = Object.freeze([
  { id: "fimr-aegis-crusader", en: "Aegis of the Crusader", es: "Égida del cruzado", kind: "armor", category: "medium", base: "breastplate", ac: 14, dexMax: 2, str: 0, magicalBonus: 1, props: ["mgc"], cost: 3500, weight: 20, rarity: "rare", attunement: "required", uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-armor-illiirs-light", en: "Armor of Illiir's Light", es: "Armadura de la luz de Illiir", kind: "armor", category: "medium", base: "halfplate", ac: 15, dexMax: 2, str: 0, magicalBonus: 1, props: ["stealthDisadvantage", "mgc"], cost: 3000, weight: 40, rarity: "rare", uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-battledress-mercenary", en: "Battledress of the Mercenary Captain", es: "Armadura de batalla del capitán mercenario", kind: "armor", category: "heavy", base: "plate", ac: 18, dexMax: 0, str: 15, magicalBonus: 1, props: ["stealthDisadvantage", "mgc"], cost: 4000, weight: 65, rarity: "rare", book: "fimr" },
  { id: "fimr-brotherhood-scar-armor", en: "Brotherhood of the Scar Armor", es: "Armadura de la Hermandad de la Cicatriz", kind: "armor", category: "light", base: "leather", ac: 11, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 2500, weight: 10, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-campaign-armor", en: "Campaign Armor", es: "Armadura de campaña", kind: "armor", category: "medium", base: "breastplate", ac: 14, dexMax: 2, str: 0, props: ["mgc"], cost: 650, weight: 20, rarity: "uncommon", book: "fimr" },
  { id: "fimr-corselet-duelist", en: "Corselet of the Duelist", es: "Coselete del duelista", kind: "armor", category: "light", base: "studded", ac: 12, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 2800, weight: 13, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-cuirass-hussar", en: "Cuirass of the Hussar", es: "Coraza del húsar", kind: "armor", category: "medium", base: "breastplate", ac: 14, dexMax: 2, str: 0, magicalBonus: 1, props: ["mgc"], cost: 3000, weight: 20, rarity: "rare", uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-garb-foresters", en: "Garb of the Foresters of the Golden Boughs", es: "Atavío de los forestales de las Ramas Doradas", kind: "armor", category: "light", base: "studded", ac: 12, dexMax: null, str: 0, props: ["mgc"], cost: 600, weight: 13, rarity: "uncommon", book: "fimr" },
  { id: "fimr-hide-of-the-beast", en: "Hide of the Beast", es: "Piel de la bestia", kind: "armor", category: "medium", base: "hide", ac: 12, dexMax: 2, str: 0, magicalBonus: 1, props: ["mgc"], cost: 12000, weight: 12, rarity: "veryRare", attunement: "required", uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-horsehair-cuirass", en: "Horsehair Cuirass", es: "Coraza de crin de caballo", kind: "armor", category: "medium", base: "breastplate", ac: 14, dexMax: 2, str: 0, magicalBonus: 1, props: ["mgc"], cost: 2600, weight: 20, rarity: "rare", book: "fimr" },
  { id: "fimr-ice-shard-armor", en: "Ice Shard Armor", es: "Armadura de esquirlas de hielo", kind: "armor", category: "medium", base: "scalemail", ac: 14, dexMax: 2, str: 0, resist: ["cold"], props: ["stealthDisadvantage", "mgc"], cost: 2800, weight: 45, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-khitani-rune-robe", en: "Khitani Rune Robe", es: "Túnica rúnica khitani", kind: "armor", category: "light", base: "padded", ac: 10, dexMax: null, str: 0, props: ["mgc"], cost: 14000, weight: 5, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-marines-brigandine", en: "Marine's Brigandine", es: "Brigantina de marino", kind: "armor", category: "light", base: "leather", ac: 11, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 13000, weight: 10, rarity: "veryRare", uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-minstrels-mail", en: "Minstrel's Mail", es: "Cota del juglar", kind: "armor", category: "medium", base: "chainshirt", ac: 13, dexMax: 2, str: 0, props: ["mgc"], cost: 500, weight: 20, rarity: "uncommon", book: "fimr" },
  { id: "fimr-roofwalkers-hauberk", en: "Roofwalker's Hauberk", es: "Cota del caminante de tejados", kind: "armor", category: "light", base: "studded", ac: 12, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 2400, weight: 13, rarity: "rare", book: "fimr" },
  { id: "fimr-scales-of-yarris", en: "Scales of Yarris", es: "Escamas de Yarris", kind: "armor", category: "medium", base: "scalemail", ac: 14, dexMax: 2, str: 0, swim: 30, props: ["stealthDisadvantage", "mgc"], cost: 600, weight: 45, rarity: "uncommon", attunement: "required", book: "fimr" },
  { id: "fimr-shade-hunter", en: "Shade Hunter", es: "Cazador de sombras", kind: "armor", category: "heavy", base: "splint", ac: 17, dexMax: 0, str: 15, magicalBonus: 2, resist: ["necrotic"], armorAct: { type: "save", activation: "bonus", area: ["radius", 30], ability: "cha", dc: 16, onSave: "half", damage: [[4, 6, "radiant"]] }, props: ["stealthDisadvantage", "mgc"], cost: 16000, weight: 60, rarity: "veryRare", attunement: "required", uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-tourney-armor", en: "Tourney Armor", es: "Armadura de torneo", kind: "armor", category: "heavy", base: "plate", ac: 18, dexMax: 0, str: 15, props: ["stealthDisadvantage", "mgc"], cost: 1800, weight: 65, rarity: "uncommon", uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-ymandrake-spellweaver", en: "Ymandrake Spellweaver Armor", es: "Armadura de tejeconjuros ymandrake", kind: "armor", category: "light", base: "studded", ac: 12, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 15000, weight: 13, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-bodice-sacred-harlot", en: "Bodice of the Sacred Harlot", es: "Corpiño de la ramera sagrada", kind: "armor", category: "light", base: "leather", ac: 11, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 12000, weight: 10, rarity: "veryRare", attunement: "required", cursed: true, book: "fimr" },
  { id: "fimr-lorica-black-sun", en: "Lorica of the Black Sun", es: "Loriga del Sol Negro", kind: "armor", category: "medium", base: "halfplate", ac: 15, dexMax: 2, str: 0, magicalBonus: 1, resist: ["fire"], props: ["mgc"], cost: 14000, weight: 40, rarity: "veryRare", attunement: "required", cursed: true, book: "fimr" },
  // 7 Escudos
  { id: "fimr-cradok-morket", en: "Cradok Morket, \"The Earthwall\"", es: "Cradok Morket, «El Muro de Tierra»", kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 45000, weight: 12, rarity: "legendary", attunement: "required", uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-gillicar-shield", en: "Gillicar Shield", es: "Escudo de gillicar", kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0, props: ["mgc"], cost: 450, weight: 6, rarity: "uncommon", book: "fimr" },
  { id: "fimr-scale-fire-dragon", en: "Scale of the Fire Dragon", es: "Escama del Dragón de Fuego", kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 2800, weight: 6, rarity: "rare", attunement: "required", uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-scutum-burnished-steel", en: "Scutum of the Burnished Steel", es: "Escudo de acero bruñido", kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc", "aaSarishanSteel"], cost: 14000, weight: 8, rarity: "veryRare", attunement: "required", uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-shield-defender", en: "Shield of the Defender", es: "Escudo del Defensor", kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0, magicalBonus: 2, props: ["mgc"], cost: 12000, weight: 6, rarity: "veryRare", attunement: "required", uses: { max: "6", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-shield-ujchki", en: "Shield of the Ujch'ki", es: "Escudo del Ujch'ki", kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 13500, weight: 5, rarity: "veryRare", attunement: "required", uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-viperfang-shield", en: "Viperfang Shield", es: "Escudo colmillo de víbora", kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0, magicalBonus: 1, props: ["mgc"], cost: 40000, weight: 6, rarity: "legendary", attunement: "required", uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" }
]);

// ── Cap. 7: Armas mágicas ────────────────────────────────────────────────────
export const FIMR_MAGIC_WEAPONS = Object.freeze([
  // Marciales cuerpo a cuerpo
  { id: "fimr-battle-harness-manticore", en: "Battle-Harness of the Manticore", es: "Arnés de batalla de la mantícora", kind: "weapon", category: "martialM", base: "tailbracer", damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["mgc", "aaWorn"], magicalBonus: 1, cost: 3200, weight: 3, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-blade-of-natus", en: "The Blade of Natüs", es: "La Hoja de Natüs", kind: "weapon", category: "martialM", base: "shortsword", damage: { number: 1, die: 6, types: ["piercing"] }, props: ["fin", "lgt", "mgc"], magicalBonus: 2, cost: 45000, weight: 2, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-canceri-champion-blade", en: "Canceri Champion's Blade", es: "Hoja del campeón de Canceri", kind: "weapon", category: "martialM", base: "greatsword", damage: { number: 2, die: 6, types: ["slashing"] }, props: ["hvy", "two", "mgc"], magicalBonus: 1, cost: 3500, weight: 6, rarity: "rare", book: "fimr" },
  { id: "fimr-capharran-war-glaive", en: "Capharran War Glaive", es: "Guja de guerra capharrana", kind: "weapon", category: "martialM", base: "glaive", damage: { number: 1, die: 10, types: ["slashing"] }, props: ["hvy", "rch", "two", "mgc"], magicalBonus: 1, cost: 3200, weight: 6, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-culdari", en: "Culdari, \"Final Repose\"", es: "Culdari, «Reposo Final»", kind: "weapon", category: "martialM", base: "warscythe", damage: { number: 1, die: 12, types: ["slashing"] }, props: ["hvy", "two", "mgc"], magicalBonus: 3, bonusDamage: "2d6 necrotic", cost: 50000, weight: 8, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-cutlass-buccaneer", en: "Cutlass of the Buccaneer", es: "Sable del bucanero", kind: "weapon", category: "martialM", base: "cutlass", damage: { number: 1, die: 6, types: ["slashing"] }, props: ["fin", "lgt", "aaBasketHilt", "mgc"], magicalBonus: 1, cost: 650, weight: 3, rarity: "uncommon", book: "fimr" },
  { id: "fimr-despair", en: "Despair", es: "Desesperación", kind: "weapon", category: "martialM", base: "warscythe", damage: { number: 1, die: 12, types: ["slashing"] }, props: ["hvy", "two", "mgc"], magicalBonus: 2, cost: 16000, weight: 8, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-devil-kings-lash", en: "Devil King's Lash", es: "Látigo del Rey Demonio", kind: "weapon", category: "martialM", base: "whip", damage: { number: 1, die: 4, types: ["slashing"] }, props: ["fin", "rch", "mgc"], magicalBonus: 1, bonusDamage: "2d6 fire", cost: 48000, weight: 3, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-duelists-surprise", en: "Duelists' Surprise", es: "Sorpresa del duelista", kind: "weapon", category: "martialM", base: "rapier", damage: { number: 1, die: 8, types: ["piercing"] }, props: ["fin", "mgc"], cost: 500, weight: 2, rarity: "uncommon", book: "fimr" },
  { id: "fimr-duelists-surprise-1", en: "Duelists' Surprise +1", es: "Sorpresa del duelista +1", kind: "weapon", category: "martialM", base: "rapier", damage: { number: 1, die: 8, types: ["piercing"] }, props: ["fin", "mgc"], magicalBonus: 1, cost: 2500, weight: 2, rarity: "rare", book: "fimr" },
  { id: "fimr-earthbreaker", en: "Earthbreaker", es: "Rompetierras", kind: "weapon", category: "martialM", base: "tralianhammer", damage: { number: 1, die: 12, types: ["bludgeoning"] }, props: ["hvy", "two", "aaVersatileDamage", "mgc"], values: { aaVersatileDamage: "piercing" }, magicalBonus: 3, cost: 45000, weight: 10, rarity: "legendary", book: "fimr" },
  { id: "fimr-emerald-scale-tail-bracer", en: "Emerald Scale Tail Bracer", es: "Brazalete de cola de escamas esmeralda", kind: "weapon", category: "martialM", base: "tailbracer", damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["mgc", "aaWorn"], magicalBonus: 1, cost: 600, weight: 3, rarity: "uncommon", attunement: "required", book: "fimr" },
  { id: "fimr-firecrux-flamberge", en: "Firecrux Flamberge", es: "Flamígera Firecrux", kind: "weapon", category: "martialM", base: "greatsword", damage: { number: 2, die: 6, types: ["slashing"] }, props: ["hvy", "two", "mgc"], magicalBonus: 1, bonusDamage: "1d6 fire", cost: 14000, weight: 6, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-flail-kihuk-mak", en: "Flail of Kihuk-Mak", es: "Mayal de Kihuk-Mak", kind: "weapon", category: "martialM", base: "flail", damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["rch", "mgc"], magicalBonus: 1, cost: 2800, weight: 2, rarity: "rare", book: "fimr", baneActs: [{ nameKey: "Build.Act.vsFiend2d8", number: 2, die: 8, type: "necrotic" }] },
  { id: "fimr-forestbane", en: "Forestbane", es: "Azote del bosque", kind: "weapon", category: "martialM", base: "battleaxe", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 3, cost: 42000, weight: 4, rarity: "legendary", book: "fimr" },
  { id: "fimr-gauilfur", en: "Gauilfur", es: "Gauilfur", kind: "weapon", category: "martialM", base: "warhammer", damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, cost: 3000, weight: 2, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-geraccios-wondrous-hammer", en: "Geraccio's Wondrous Hammer", es: "Martillo prodigioso de Geraccio", kind: "weapon", category: "martialM", base: "warhammer", damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, cost: 3000, weight: 2, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-gladius-of-glory", en: "Gladius of Glory", es: "Gladio de la gloria", kind: "weapon", category: "martialM", base: "gladius", damage: { number: 1, die: 6, types: ["piercing"] }, props: ["fin", "lgt", "aaVersatileDamage", "mgc"], values: { aaVersatileDamage: "slashing" }, magicalBonus: 3, cost: 45000, weight: 3, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-gladius-of-light", en: "Gladius of Light", es: "Gladio de luz", kind: "weapon", category: "martialM", base: "gladius", damage: { number: 1, die: 6, types: ["piercing"] }, props: ["fin", "lgt", "aaVersatileDamage", "mgc"], values: { aaVersatileDamage: "slashing" }, magicalBonus: 2, cost: 16000, weight: 3, rarity: "veryRare", attunement: "required", book: "fimr", baneActs: [{ nameKey: "Build.Act.vsUnlight1d10", number: 1, die: 10, type: "radiant" }] },
  { id: "fimr-gladius-indomitable-gladiator", en: "Gladius of the Indomitable Gladiator", es: "Gladio del gladiador indomable", kind: "weapon", category: "martialM", base: "gladius", damage: { number: 1, die: 6, types: ["piercing"] }, props: ["fin", "lgt", "aaVersatileDamage", "mgc"], values: { aaVersatileDamage: "slashing" }, magicalBonus: 1, cost: 600, weight: 3, rarity: "uncommon", book: "fimr" },
  { id: "fimr-grand-gladius-coryan", en: "Grand Gladius of Coryan", es: "Gran gladio de Coryan", kind: "weapon", category: "martialM", base: "gladius", damage: { number: 1, die: 6, types: ["piercing"] }, props: ["fin", "lgt", "aaVersatileDamage", "mgc"], values: { aaVersatileDamage: "slashing" }, magicalBonus: 1, cost: 2800, weight: 3, rarity: "rare", book: "fimr" },
  { id: "fimr-gravebinder", en: "Gravebinder", es: "Atatumbas", kind: "weapon", category: "martialM", base: "warscythe", damage: { number: 1, die: 12, types: ["slashing"] }, props: ["hvy", "two", "mgc"], magicalBonus: 1, cost: 3000, weight: 8, rarity: "rare", book: "fimr" },
  { id: "fimr-greendeath", en: "Greendeath", es: "Muerteverde", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, cost: 3000, weight: 3, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-harmony", en: "Harmony", es: "Armonía", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, cost: 18000, weight: 3, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-hearts-fang", en: "Heart's Fang", es: "Colmillo del corazón", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, cost: 3200, weight: 3, rarity: "rare", attunement: "required", book: "fimr", baneActs: [{ nameKey: "Build.Act.vsCelestial3d6", number: 3, die: 6, type: "slashing" }] },
  { id: "fimr-infernal-harvest", en: "Infernal Harvest", es: "Cosecha infernal", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc", "aaSarishanSteel"], values: { ver: "1d10" }, magicalBonus: 1, cost: 14000, weight: 3, rarity: "veryRare", book: "fimr" },
  { id: "fimr-kelisar", en: "Kelisar, \"Serpent Eater\"", es: "Kelisar, «Devorador de Serpientes»", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 3, cost: 45000, weight: 3, rarity: "legendary", book: "fimr" },
  { id: "fimr-lance-errant-knight", en: "Lance of the Errant Knight", es: "Lanza del caballero errante", kind: "weapon", category: "martialM", base: "lance", damage: { number: 1, die: 12, types: ["piercing"] }, props: ["rch", "spc", "mgc"], magicalBonus: 1, cost: 2800, weight: 6, rarity: "rare", book: "fimr" },
  { id: "fimr-lantas-dalo", en: "Lantas Dalo: Cleaver of Trolls", es: "Lantas Dalo: Hendidora de troles", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, cost: 18000, weight: 3, rarity: "veryRare", book: "fimr", baneActs: [{ nameKey: "Build.Act.vsTroll2d6", number: 2, die: 6, type: "fire" }] },
  { id: "fimr-lion-of-winter", en: "Lion of Winter", es: "León del invierno", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 2, bonusDamage: "2d8 cold", cost: 48000, weight: 3, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-mastbreaker", en: "Mastbreaker", es: "Rompemástiles", kind: "weapon", category: "martialM", base: "bardiche", damage: { number: 1, die: 10, types: ["slashing"] }, props: ["hvy", "rch", "two", "mgc"], magicalBonus: 1, cost: 3000, weight: 6, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-moon-blade", en: "Moon Blade", es: "Hoja lunar", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, cost: 16000, weight: 3, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-screaming-sword", en: "Screaming Sword", es: "Espada aullante", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, bonusDamage: "1d6 psychic", cost: 42000, weight: 3, rarity: "legendary", attunement: "required", uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-sea-rover", en: "Sea Rover", es: "Corsaria", kind: "weapon", category: "martialM", base: "scimitar", damage: { number: 1, die: 6, types: ["slashing"] }, props: ["fin", "lgt", "mgc"], magicalBonus: 1, cost: 2800, weight: 3, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-shadow-mother", en: "Shadow Mother", es: "Madre de las Sombras", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 3, bonusDamage: "2d6 necrotic", cost: 50000, weight: 3, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-sickle-sword-myrantian", en: "Sickle Sword of the Myrantian Lord", es: "Espada hoz del señor myrantiano", kind: "weapon", category: "martialM", base: "khopesh", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["hvy", "mgc"], magicalBonus: 2, cost: 42000, weight: 3, rarity: "legendary", book: "fimr" },
  { id: "fimr-spear-wind-wave", en: "Spear of Wind and Wave", es: "Lanza de viento y ola", kind: "weapon", category: "martialM", base: "spear", damage: { number: 1, die: 6, types: ["piercing"] }, props: ["thr", "ver", "mgc"], values: { ver: "1d8" }, range: { value: 20, long: 60 }, magicalBonus: 1, cost: 3000, weight: 3, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-spell-spinner", en: "Spell Spinner", es: "Tejedora de conjuros", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 2, cost: 45000, weight: 3, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-stalwart", en: "Stalwart", es: "Inquebrantable", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 3, cost: 48000, weight: 3, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-sword-soldier-saints", en: "Sword of the Soldier Saints of Dagha", es: "Espada de los Santos Soldados de Dagha", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 2, bonusDamage: "1d8 radiant", cost: 46000, weight: 3, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-sword-of-wonder-1", en: "Sword of Wonder +1", es: "Espada de las maravillas +1", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 1, cost: 650, weight: 3, rarity: "uncommon", book: "fimr" },
  { id: "fimr-sword-of-wonder-2", en: "Sword of Wonder +2", es: "Espada de las maravillas +2", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 2, cost: 2800, weight: 3, rarity: "rare", book: "fimr" },
  { id: "fimr-warhammer-clarity", en: "Warhammer of Clarity", es: "Martillo de guerra de la claridad", kind: "weapon", category: "martialM", base: "warhammer", damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 2, cost: 16000, weight: 2, rarity: "veryRare", attunement: "required", uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "fimr" },
  { id: "fimr-whip-hussuma", en: "Whip of the Hussuma", es: "Látigo de la hussuma", kind: "weapon", category: "martialM", base: "whip", damage: { number: 1, die: 4, types: ["slashing"] }, props: ["fin", "rch", "mgc"], magicalBonus: 2, cost: 15000, weight: 3, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-wrath", en: "Wrath", es: "Ira", kind: "weapon", category: "martialM", base: "greatsword", damage: { number: 2, die: 6, types: ["slashing"] }, props: ["hvy", "two", "mgc"], magicalBonus: 3, bonusDamage: "2d6 fire", cost: 50000, weight: 6, rarity: "legendary", attunement: "required", book: "fimr" },
  // Marciales a distancia
  { id: "fimr-addertongue", en: "Addertongue", es: "Lengua de víbora", kind: "weapon", category: "martialR", base: "blowgun", damage: { number: 1, die: 1, types: ["piercing"] }, range: { value: 25, long: 100 }, props: ["amm", "lod", "mgc"], magicalBonus: 1, cost: 13000, weight: 1, rarity: "veryRare", book: "fimr" },
  { id: "fimr-althares-gift", en: "Althares' Gift", es: "Don de Althares", kind: "weapon", category: "martialR", base: "flintlockpistol", damage: { number: 1, die: 10, types: ["piercing"] }, range: { value: 50, long: 300 }, props: ["amm", "lod", "mgc"], magicalBonus: 1, cost: 15000, weight: 5, rarity: "veryRare", book: "fimr" },
  { id: "fimr-bow-five-peoples", en: "Bow of the Five Peoples", es: "Arco de los Cinco Pueblos", kind: "weapon", category: "martialR", base: "longbow", damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 }, props: ["amm", "hvy", "two", "mgc"], magicalBonus: 1, cost: 16000, weight: 2, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-silverbow", en: "Silverbow", es: "Arco argénteo", kind: "weapon", category: "martialR", base: "longbow", damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 }, props: ["amm", "hvy", "two", "mgc", "sil"], magicalBonus: 1, bonusDamage: "1d6 cold", cost: 14500, weight: 2, rarity: "veryRare", book: "fimr" },
  { id: "fimr-thunderbow", en: "Thunderbow", es: "Arco atronador", kind: "weapon", category: "martialR", base: "longbow", damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 }, props: ["amm", "hvy", "two", "mgc"], magicalBonus: 1, bonusDamage: "1d6 thunder", cost: 3200, weight: 2, rarity: "rare", attunement: "required", book: "fimr" },
  // Simples cuerpo a cuerpo
  { id: "fimr-athame-high-magic", en: "Athame of High Magic", es: "Atame de alta magia", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc"], magicalBonus: 2, cost: 15000, weight: 1, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-bandoleer-foe-daggers", en: "Bandoleer of Foe Daggers", es: "Bandolera de dagas enemigas", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "ret", "mgc"], magicalBonus: 1, cost: 650, weight: 2, rarity: "uncommon", attunement: "required", book: "fimr", baneActs: [{ nameKey: "Build.Act.foeDagger", flavorKey: "Build.Act.foeDaggerHint", number: 1, die: 6, type: "piercing" }] },
  { id: "fimr-beltines-kiss", en: "Beltine's Kiss", es: "Beso de Beltine", kind: "weapon", category: "simpleM", base: "mace", damage: { number: 1, die: 6, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d8" }, magicalBonus: 1, cost: 14000, weight: 4, rarity: "veryRare", book: "fimr", baneActs: [{ nameKey: "Build.Act.vsUndead2d6", number: 2, die: 6, type: "radiant" }, { kind: "save", nameKey: "Build.Act.vsUndeadSave", saveAbility: "wis", dc: 15 }] },
  { id: "fimr-clubs-of-deuce", en: "Clubs of Deuce", es: "Clavas del doble", kind: "weapon", category: "simpleM", base: "club", damage: { number: 1, die: 4, types: ["bludgeoning"] }, props: ["lgt", "mgc", "ret"], magicalBonus: 2, cost: 14000, weight: 4, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-cradok-durass", en: "Cradok Durass \"Earthshaker\"", es: "Cradok Durass, «Sacudetierras»", kind: "weapon", category: "simpleM", base: "greatclub", damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["two", "mgc"], magicalBonus: 1, cost: 16000, weight: 10, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-dagger-thousand-cuts", en: "Dagger of One Thousand Cuts", es: "Daga de los mil cortes", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc", "aaTemperedSarishan", "ret"], magicalBonus: 1, cost: 15000, weight: 1, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-demonsbane", en: "Demonsbane", es: "Matademonios", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc", "aaSarishanSteel"], magicalBonus: 1, cost: 14000, weight: 1, rarity: "veryRare", attunement: "required", book: "fimr", baneActs: [{ nameKey: "Build.Act.vsFiendPlus3", bonus: "+2" }] },
  { id: "fimr-doomherald", en: "Doomherald", es: "Heraldo de la perdición", kind: "weapon", category: "simpleM", base: "handaxe", damage: { number: 1, die: 6, types: ["slashing"] }, range: { value: 20, long: 60 }, props: ["lgt", "thr", "mgc", "ret"], magicalBonus: 1, cost: 15000, weight: 2, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-fangs-of-vapriss", en: "Fangs of Vapriss", es: "Colmillos de Vapriss", kind: "weapon", category: "simpleM", base: "javelin", damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 30, long: 120 }, props: ["thr", "mgc", "aaSarishanSteel"], magicalBonus: 1, cost: 2800, weight: 2, rarity: "rare", book: "fimr" },
  { id: "fimr-forger-of-chains", en: "Forger of Chains", es: "Forjador de cadenas", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc"], magicalBonus: 1, cost: 2600, weight: 1, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-kurs-tooth", en: "Kur's Tooth", es: "Diente de Kur", kind: "weapon", category: "simpleM", base: "spear", damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["thr", "ver", "mgc"], values: { ver: "1d8" }, magicalBonus: 1, cost: 14000, weight: 3, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-legionspear", en: "Legionspear", es: "Lanza de la legión", kind: "weapon", category: "simpleM", base: "spear", damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["thr", "ver", "mgc"], values: { ver: "1d8" }, magicalBonus: 1, cost: 2500, weight: 3, rarity: "rare", book: "fimr" },
  { id: "fimr-mercy", en: "Mercy", es: "Misericordia", kind: "weapon", category: "simpleM", base: "quarterstaff", damage: { number: 1, die: 6, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d8" }, magicalBonus: 3, cost: 45000, weight: 4, rarity: "legendary", book: "fimr" },
  { id: "fimr-nerothian-assassins-blade", en: "Nerothian Assassin's Blade", es: "Hoja del asesino nerothiano", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc"], magicalBonus: 2, cost: 600, weight: 1, rarity: "uncommon", book: "fimr" },
  { id: "fimr-nightfire", en: "Nightfire", es: "Fuego nocturno", kind: "weapon", category: "simpleM", base: "mace", damage: { number: 1, die: 6, types: ["bludgeoning"] }, props: ["mgc"], magicalBonus: 2, bonusDamage: "1d6 necrotic", cost: 42000, weight: 4, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-oathmaker", en: "Oathmaker", es: "Forjajuramentos", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc"], magicalBonus: 1, cost: 2800, weight: 1, rarity: "rare", book: "fimr" },
  { id: "fimr-pathfinder", en: "Pathfinder", es: "Abrecaminos", kind: "weapon", category: "simpleM", base: "spear", damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["thr", "ver", "mgc"], values: { ver: "1d8" }, magicalBonus: 3, cost: 45000, weight: 3, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-petrus-kafan", en: "Petrus Kafan: \"Hope's Dart\"", es: "Petrus Kafan: «Dardo de la Esperanza»", kind: "weapon", category: "simpleM", base: "spear", damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["thr", "ver", "mgc"], values: { ver: "1d8" }, magicalBonus: 1, cost: 15000, weight: 3, rarity: "veryRare", attunement: "required", book: "fimr" },
  { id: "fimr-shadowsong", en: "Shadowsong", es: "Canción sombría", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "ret", "mgc"], magicalBonus: 1, cost: 14000, weight: 1, rarity: "veryRare", attunement: "required", book: "fimr", baneActs: [{ nameKey: "Build.Act.bonusStrike3d6", activation: "bonus", number: 3, die: 6, type: "piercing" }] },
  { id: "fimr-sickle-mighty-oak", en: "Sickle of the Mighty Oak", es: "Hoz del roble poderoso", kind: "weapon", category: "simpleM", base: "sickle", damage: { number: 1, die: 4, types: ["slashing"] }, props: ["lgt", "mgc"], magicalBonus: 1, cost: 2800, weight: 2, rarity: "rare", attunement: "required", book: "fimr" },
  { id: "fimr-torment", en: "Torment", es: "Tormento", kind: "weapon", category: "simpleM", base: "dagger", damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc"], magicalBonus: 2, cost: 45000, weight: 1, rarity: "legendary", attunement: "required", book: "fimr" },
  { id: "fimr-wind-staff", en: "Wind Staff", es: "Bastón del viento", kind: "weapon", category: "simpleM", base: "quarterstaff", damage: { number: 1, die: 6, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d8" }, magicalBonus: 1, cost: 14000, weight: 4, rarity: "veryRare", attunement: "required", book: "fimr" },
  // Simples a distancia
  { id: "fimr-seeking-sling", en: "Seeking Sling", es: "Honda buscadora", kind: "weapon", category: "simpleR", base: "sling", damage: { number: 1, die: 4, types: ["bludgeoning"] }, range: { value: 30, long: 120 }, props: ["amm", "mgc"], magicalBonus: 1, cost: 13000, weight: 0.5, rarity: "veryRare", book: "fimr" },
  { id: "fimr-silent-death", en: "Silent Death", es: "Muerte silenciosa", kind: "weapon", category: "simpleR", base: "shortbow", damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 80, long: 320 }, props: ["amm", "two", "mgc"], magicalBonus: 3, cost: 45000, weight: 2, rarity: "legendary", attunement: "required", book: "fimr" },
  // Malditas
  { id: "fimr-fleshripper", en: "Fleshripper", es: "Desgarracarne", kind: "weapon", category: "martialM", base: "longsword", damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" }, magicalBonus: 2, cost: 12000, weight: 3, rarity: "veryRare", cursed: true, book: "fimr" },
  { id: "fimr-soulshrieker", en: "Soulshrieker", es: "Aullador de almas", kind: "weapon", category: "martialR", base: "longbow", damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 }, props: ["amm", "hvy", "two", "mgc"], magicalBonus: 1, cost: 40000, weight: 2, rarity: "legendary", attunement: "required", cursed: true, book: "fimr" }
]);

export const FIMR_CATALOG_ITEMS = Object.freeze([
  ...FIMR_BASE_WEAPONS,
  ...FIMR_BASE_ARMORS,
  ...FIMR_AMMO,
  ...FIMR_ARMORS,
  ...FIMR_MAGIC_WEAPONS
]);

export const FIMR_WEAPON_ICONS = Object.freeze({
  "fimr-cestus-myrmex": E("hand/gauntlet-simple-leather-brown-gold"),
  "fimr-cestus-sphairai": E("hand/gauntlet-simple-leather-brown-gold"),
  "fimr-cutlass": W("swords/sword-hooked"),
  "fimr-gladius": W("swords/shortsword-broad"),
  "fimr-khopesh": W("swords/sword-hooked-engraved"),
  "fimr-man-catcher": W("polearms/spear-hooked-double"),
  "fimr-spiked-chain": W("maces/flail-spiked-grey"),
  "fimr-tail-bracer": E("hand/gauntlet-simple-leather-brown-gold"),
  "fimr-tralian-hammer": W("hammers/hammer-drilling-spiked"),
  "fimr-war-scythe": W("sickles/sickle-hooked-purple"),
  "fimr-flintlock-pistol": W("guns/gun-purple"),
  "fimr-flintlock-rifle": W("guns/gun-blunderbuss-gold"),
  "fimr-armored-coat": E("chest/coat-leather-blue"),
  "fimr-ssressen-scale": E("chest/breastplate-scale-leather"),
  "fimr-lorica-segmentata": E("chest/breastplate-layered-steel"),
  "fimr-blastpowder-shot": W("ammunition/bullets-cartridge-shell-gray"),
  "fimr-burrowing-arrow": W("ammunition/arrow-broadhead-glowing-orange"),
  "fimr-humming-shot": W("ammunition/shot-round-lead"),
  "fimr-maggot-arrows": W("ammunition/arrow-broadhead"),
  "fimr-siege-dark-green": W("ammunition/arrow-broadhead"),
  "fimr-siege-white": W("ammunition/arrow-broadhead"),
  "fimr-siege-pale-blue": W("ammunition/arrow-broadhead-glowing-orange"),
  "fimr-siege-black": W("ammunition/arrow-broadhead"),
  "fimr-siege-orange": W("ammunition/arrow-broadhead-glowing-orange"),
  "fimr-siege-pale-green": W("ammunition/arrow-broadhead"),
  "fimr-siege-pale-red": W("ammunition/arrow-broadhead-glowing-orange"),
  "fimr-siege-crimson": W("ammunition/arrow-broadhead-glowing-orange"),
  "fimr-siege-yellow": W("ammunition/arrow-broadhead-glowing-orange"),
  "fimr-siege-black-crimson": W("ammunition/arrow-broadhead-glowing-orange"),
  "fimr-aegis-crusader": E("chest/breastplate-cuirass-steel-grey"),
  "fimr-armor-illiirs-light": E("chest/breastplate-banded-steel-gold"),
  "fimr-battledress-mercenary": E("chest/breastplate-helmet-metal"),
  "fimr-brotherhood-scar-armor": E("chest/breastplate-collared-leather-brown"),
  "fimr-campaign-armor": E("chest/breastplate-cuirass-steel-grey"),
  "fimr-corselet-duelist": E("chest/breastplate-banded-simple-leather-brown"),
  "fimr-cuirass-hussar": E("chest/breastplate-cuirass-steel-grey"),
  "fimr-garb-foresters": E("chest/breastplate-layered-leather-green"),
  "fimr-hide-of-the-beast": E("chest/breastplate-layered-leather-blue"),
  "fimr-horsehair-cuirass": E("chest/breastplate-rivited-red"),
  "fimr-ice-shard-armor": E("chest/breastplate-scale-grey"),
  "fimr-khitani-rune-robe": E("chest/vest-cloth-tattered-tan"),
  "fimr-marines-brigandine": E("chest/breastplate-layered-leather-blue"),
  "fimr-minstrels-mail": E("chest/breastplate-collared-steel-grey"),
  "fimr-roofwalkers-hauberk": E("chest/breastplate-banded-simple-leather-brown"),
  "fimr-scales-of-yarris": E("chest/breastplate-scale-grey"),
  "fimr-shade-hunter": E("chest/breastplate-layered-steel-black"),
  "fimr-tourney-armor": E("chest/breastplate-layered-gilded-black"),
  "fimr-ymandrake-spellweaver": E("chest/breastplate-banded-blue"),
  "fimr-bodice-sacred-harlot": E("chest/breastplate-collared-leather-brown"),
  "fimr-lorica-black-sun": E("chest/breastplate-layered-steel-black"),
  "fimr-cradok-morket": E("shield/pavise-wooden-wings-blue-white"),
  "fimr-gillicar-shield": E("shield/round-wooden-boss-steel-brown"),
  "fimr-scale-fire-dragon": E("shield/pavise-wooden-wings-blue-white"),
  "fimr-scutum-burnished-steel": E("shield/pavise-wooden-wings-blue-white"),
  "fimr-shield-defender": E("shield/pavise-wooden-wings-blue-white"),
  "fimr-shield-ujchki": E("shield/round-wooden-boss-steel-brown"),
  "fimr-viperfang-shield": E("shield/round-wooden-boss-gold-brown"),
  "fimr-battle-harness-manticore": E("hand/gauntlet-simple-leather-brown-gold"),
  "fimr-blade-of-natus": W("swords/shortsword-guard-steel-worn"),
  "fimr-canceri-champion-blade": W("swords/greatsword-crossguard-steel"),
  "fimr-capharran-war-glaive": W("polearms/glaive-simple"),
  "fimr-culdari": W("sickles/sickle-hooked-purple"),
  "fimr-cutlass-buccaneer": W("swords/sword-hooked"),
  "fimr-despair": W("sickles/sickle-hooked-purple"),
  "fimr-devil-kings-lash": W("misc/whip-red-yellow"),
  "fimr-duelists-surprise": W("swords/sword-guard-flanged"),
  "fimr-duelists-surprise-1": W("swords/sword-guard-flanged"),
  "fimr-earthbreaker": W("hammers/hammer-drilling-spiked"),
  "fimr-emerald-scale-tail-bracer": E("hand/gauntlet-simple-leather-brown-gold"),
  "fimr-firecrux-flamberge": W("swords/greatsword-flamberge"),
  "fimr-flail-kihuk-mak": W("maces/flail-spiked-grey"),
  "fimr-forestbane": W("axes/axe-battle-worn"),
  "fimr-gauilfur": W("hammers/hammer-war-spiked"),
  "fimr-geraccios-wondrous-hammer": W("hammers/hammer-war-gold"),
  "fimr-gladius-of-glory": W("swords/shortsword-broad"),
  "fimr-gladius-of-light": W("swords/shortsword-broad"),
  "fimr-gladius-indomitable-gladiator": W("swords/shortsword-broad"),
  "fimr-grand-gladius-coryan": W("swords/shortsword-broad"),
  "fimr-gravebinder": W("sickles/sickle-hooked-purple"),
  "fimr-greendeath": W("swords/sword-guard"),
  "fimr-harmony": W("swords/sword-broad-steel"),
  "fimr-hearts-fang": W("swords/sword-guard"),
  "fimr-infernal-harvest": W("swords/sword-guard-engraved"),
  "fimr-kelisar": W("swords/sword-guard"),
  "fimr-lance-errant-knight": W("polearms/pike-flared-red"),
  "fimr-lantas-dalo": W("swords/sword-guard-engraved"),
  "fimr-lion-of-winter": W("swords/sword-broad-blue"),
  "fimr-mastbreaker": W("polearms/halberd-crescent-steel"),
  "fimr-moon-blade": W("swords/sword-broad-blue"),
  "fimr-screaming-sword": W("swords/sword-guard-worn"),
  "fimr-sea-rover": W("swords/scimitar-guard-brown"),
  "fimr-shadow-mother": W("swords/sword-guard-worn"),
  "fimr-sickle-sword-myrantian": W("swords/sword-hooked-engraved"),
  "fimr-spear-wind-wave": W("polearms/spear-simple-engraved"),
  "fimr-spell-spinner": W("swords/sword-guard-gold-red"),
  "fimr-stalwart": W("swords/sword-guard"),
  "fimr-sword-soldier-saints": W("swords/sword-guard-gold-red"),
  "fimr-sword-of-wonder-1": W("swords/sword-guard"),
  "fimr-sword-of-wonder-2": W("swords/sword-guard-engraved"),
  "fimr-warhammer-clarity": W("hammers/hammer-war-spiked"),
  "fimr-whip-hussuma": W("misc/whip-leather-brown"),
  "fimr-wrath": W("swords/greatsword-crossguard-steel"),
  "fimr-addertongue": "icons/commodities/tech/pipe-cylinder.webp",
  "fimr-althares-gift": W("guns/gun-purple"),
  "fimr-bow-five-peoples": W("bows/longbow-recurve-brown"),
  "fimr-silverbow": W("bows/longbow-recurve-brown"),
  "fimr-thunderbow": W("bows/longbow-recurve-leather-brown"),
  "fimr-athame-high-magic": W("daggers/dagger-jeweled-purple"),
  "fimr-bandoleer-foe-daggers": W("daggers/dagger-straight-blue"),
  "fimr-beltines-kiss": W("maces/mace-round-steel"),
  "fimr-clubs-of-deuce": W("clubs/club-banded-brown"),
  "fimr-cradok-durass": W("clubs/club-heavy-barbed-grey"),
  "fimr-dagger-thousand-cuts": W("daggers/dagger-double-engraved-black"),
  "fimr-demonsbane": W("daggers/dagger-straight-blue"),
  "fimr-doomherald": W("axes/axe-broad-black"),
  "fimr-fangs-of-vapriss": W("polearms/javelin-simple"),
  "fimr-forger-of-chains": W("daggers/dagger-black"),
  "fimr-kurs-tooth": W("polearms/spear-simple-engraved"),
  "fimr-legionspear": W("polearms/spear-simple-engraved"),
  "fimr-mercy": W("staves/staff-simple"),
  "fimr-nerothian-assassins-blade": W("daggers/dagger-black"),
  "fimr-nightfire": W("maces/mace-round-spiked-black"),
  "fimr-oathmaker": W("daggers/dagger-straight-blue"),
  "fimr-pathfinder": W("polearms/spear-flared-wrapped"),
  "fimr-petrus-kafan": W("polearms/spear-simple-engraved"),
  "fimr-shadowsong": W("daggers/dagger-curved-black"),
  "fimr-sickle-mighty-oak": W("sickles/sickle-curved"),
  "fimr-torment": W("daggers/dagger-curved-red"),
  "fimr-wind-staff": W("staves/staff-simple-wrapped"),
  "fimr-seeking-sling": W("ammunition/shot-round-brown"),
  "fimr-silent-death": W("bows/shortbow-recurve"),
  "fimr-fleshripper": W("swords/sword-guard-serrated"),
  "fimr-soulshrieker": W("bows/longbow-recurve-black")
});
