/**
 * Catálogo de *Arms and Equipment Guide for Oriental Campaigns* (Frédéric Leclair).
 * Añade armas, armaduras, escudos, munición, equipo ninja, modificaciones de forja y acero Tamahagane,
 * evitando duplicados ya presentes en el catálogo principal y combinando propiedades del módulo con nuevas reglas orientales.
 */

const OR = { book: "oriental" };
const OR_PIERCE_SLASH = { book: "oriental", damageTypes: ["piercing", "slashing"] };
const OR_PIERCE_BLUDGEON = { book: "oriental", damageTypes: ["piercing", "bludgeoning"] };

export const ORIENTAL_SIMPLE_M = [
  ["bo-staff", "Bo (staff)", "Bō (bastón)", "2 sp", "1d6 bludgeoning", "4 lb.", "versatile (1d8), monk, block", null, OR],
  ["chopsticks-weapon", "Combat chopsticks", "Palillos de combate", "1 cp", "1d4 piercing", "0.1 lb.", "light, finesse, monk, glove, hidden", null, OR],
  ["fang-goad", "Fang", "Horquilla Fang", "5 gp", "1d6 piercing", "3 lb.", "monk, trap, disarm", null, OR],
  ["gunsen", "Gunsen (war fan)", "Abanico de guerra (Gunsen)", "10 gp", "1d4 slashing", "1 lb.", "light, finesse, monk, block, hidden", null, OR],
  ["hanbo", "Hanbo (half staff)", "Hanbō (medio bastón)", "5 cp", "1d4 bludgeoning", "1 lb.", "light, finesse, monk, dual-wielder, disarm", null, OR],
  ["jo-stick", "Jo (stick)", "Jō (vara)", "1 sp", "1d6 bludgeoning", "2 lb.", "finesse, monk", null, OR],
  ["kawanaga", "Kawanaga (grapnel)", "Kawanaga (garfio de cuerda)", "1 gp", "1d4 piercing", "1 lb.", "finesse, light, reach, thrown (range 20/60), monk, hook, drag", null, OR],
  ["kiseru", "Kiseru (pipe)", "Kiseru (pipa metálica)", "1 gp", "1d4 bludgeoning", "1 lb.", "light, finesse, hidden, monk", null, OR],
  ["yari", "Yari (spear)", "Yari (lanza oriental)", "1 gp", "1d6 piercing", "3 lb.", "thrown (range 20/60), versatile (1d8), charge-breaker", null, OR],
  ["parang", "Parang (chopping blade)", "Parang", "5 gp", "1d6 slashing", "5 lb.", "light", null, OR],
  ["siangkam", "Siangkam", "Siangkam", "1 gp", "1d4 piercing", "1 lb.", "light, finesse, monk", null, OR],
  ["uchi-ne", "Uchi-ne (short javelin)", "Uchi-ne (jabalina corta)", "1 gp", "1d4 piercing", "1 lb.", "light, thrown (range 15/45), monk, drag", null, OR],
  ["yoroi-toshi", "Yoroi-toshi", "Yoroi-tōshi", "5 gp", "1d4 piercing", "0.5 lb.", "light, finesse, penetrate, execute", null, OR]
];

export const ORIENTAL_SIMPLE_R = [
  ["pellet-bow", "Pellet bow", "Arco de bodoques", "3 gp", "1d4 bludgeoning", "5 lb.", "ammunition (range 60/240), light, loading", null, OR],
  ["hankyu", "Hankyu (half bow)", "Hankyū (medio arco)", "25 gp", "1d6 piercing", "2 lb.", "ammunition (range 80/320), two-handed, mount", null, OR]
];

export const ORIENTAL_MARTIAL_M = [
  ["large-shuriken", "Large shuriken", "Shuriken grande", "5 sp", "1d6 piercing", "0.5 lb.", "finesse, light, thrown (range 20/60), monk", null, OR],
  ["shakujo-yari", "Shakujo yari (staff spear)", "Shakujō yari (lanza de monje oculta)", "2 gp", "1d6 bludgeoning", "4 lb.", "thrown (range 20/60), versatile (1d8), hidden, monk", null, OR_PIERCE_BLUDGEON],
  ["butterfly-knives", "Butterfly knife", "Cuchillo mariposa", "5 gp", "1d4 slashing", "2 lb.", "light, finesse, block, disarm, dual-wielder", null, OR],
  ["bagua-broadsword", "Bagua broadsword", "Espada ancha de Bagua", "20 gp", "2d4 slashing", "4 lb.", "two-handed, heavy, block, monk", null, OR],
  ["double-jiang", "Double jiang", "Jian doble", "60 gp", "1d6 slashing", "5 lb.", "finesse, light, split, monk", null, OR],
  ["double-dao", "Double dao", "Dao doble", "35 gp", "1d8 slashing", "5 lb.", "finesse, light, split, monk", null, OR],
  ["deer-horns", "Deer horns", "Cuernos de ciervo", "5 gp", "1d4 slashing", "1 lb.", "finesse, light, thrown (range 20/60), dual-wielder, trap, monk", null, OR_PIERCE_SLASH],
  ["melon-hammers", "Melon hammers", "Martillos melón", "5 gp", "1d6 bludgeoning", "3 lb.", "versatile (1d8), light, dual-wielder, monk", null, OR],
  ["sun-moon-rings", "Sun & moon ring", "Anillo de sol y luna", "5 gp", "1d4 slashing", "1 lb.", "finesse, light, dual-wielder, trap, monk", null, OR],
  ["sun-moon-spear-swords", "Sun & moon spear swords", "Espada-lanza de sol y luna", "15 gp", "1d4 slashing", "2 lb.", "light, finesse, block, disarm, dual-wielder", null, OR],
  ["kau-sin-ke", "Kau sin ke (whipping chain)", "Kau sin ke (cadena de 9 eslabones)", "15 gp", "1d4 piercing", "10 lb.", "two-handed, reach, finesse, disarm", null, OR],
  ["kyogetsu-shogi", "Kyogetsu-shogi (cord-and-dagger)", "Kyōgetsu-shōge (daga con cuerda)", "2 gp", "1d4 piercing", "1 lb.", "two-handed, reach, finesse, hook, monk", null, OR],
  ["light-horse-lance", "Lance, light horse", "Lanza ligera de caballería", "6 gp", "1d8 piercing", "5 lb.", "thrown (range 20/60), mount, momentum (2d8)", null, OR],
  ["manriki-gusari", "Manriki-gusari (chain whip)", "Manriki-gusari (cadena lastrada)", "5 gp", "1d4 bludgeoning", "2 lb.", "thrown (range 20/60), monk, hook", null, OR],
  ["chigiriki", "Chigiriki (flail)", "Chigiriki (mayal japonés)", "10 gp", "1d8 bludgeoning", "6 lb.", "monk, bypass", null, OR],
  ["sang-kauw", "Sang kauw (two-headed spear)", "Sang kauw (lanza bicéfala)", "2 gp", "2d6 piercing", "10 lb.", "two-handed, heavy, block, polearm", null, OR],
  ["bokken", "Bokken (wooden sword)", "Bokken (espada de madera)", "10 gp", "1d4 bludgeoning", "6 lb.", "versatile (1d6), monk", null, OR],
  ["darn-den", "Darn den (Japanese broadsword)", "Darn den (espada ancha japonesa)", "20 gp", "2d4 slashing", "4 lb.", "heavy", null, OR],
  ["tetsu-to", "Tetsu-to (iron sword)", "Tetsu-tō (espada pesada de hierro)", "35 gp", "3d6 bludgeoning", "15 lb.", "two-handed, heavy, unwieldy", null, OR],
  ["lajatang", "Lajatang", "Lajatang", "20 gp", "1d10 slashing", "6 lb.", "two-handed, heavy, double, disarm, polearm", null, OR_PIERCE_SLASH],
  // Polearms
  ["sode-garami", "Sode garami (sleeve entangler)", "Sodegarami (atrapamangas)", "5 gp", "1d4 bludgeoning", "5 lb.", "two-handed, heavy, reach, polearm, trap, disarm", null, OR],
  ["ge-halberd", "Ge (dagger-axe)", "Ge (hacha-daga)", "10 gp", "1d8 slashing", "9 lb.", "two-handed, heavy, reach, polearm, hook", null, OR],
  ["ji-halberd", "Ji (dagger-axe with spear)", "Ji (alabarda china)", "15 gp", "1d8 slashing", "11 lb.", "two-handed, heavy, reach, polearm, hook", null, OR_PIERCE_SLASH],
  ["qinglong-ji", "Qinglong ji (crescent spear)", "Qinglong ji (lanza creciente)", "15 gp", "1d8 slashing", "10 lb.", "two-handed, heavy, reach, polearm", null, OR_PIERCE_SLASH],
  ["fangtian-ji", "Fangtian ji (twin-crescent spear)", "Fangtian ji (alabarda doble creciente)", "20 gp", "2d6 slashing", "12 lb.", "two-handed, heavy, reach, polearm", null, OR_PIERCE_SLASH],
  ["podao", "Podao", "Podao", "15 gp", "2d6 slashing", "11 lb.", "two-handed, heavy, reach, polearm, charge-breaker", null, OR],
  ["ngao", "Ngao", "Ngao", "20 gp", "1d10 slashing", "10 lb.", "two-handed, heavy, reach, polearm, mount", null, OR],
  ["yue-ya-chen", "Yue Ya Chen (Monk's spade)", "Yue Ya Chan (pala de monje)", "25 gp", "2d4 slashing", "13 lb.", "two-handed, heavy, reach, polearm, disarm, monk", null, OR_PIERCE_SLASH],
  ["dragon-long-pole", "Dragon long pole", "Palo largo de dragón", "8 gp", "1d10 bludgeoning", "5 lb.", "two-handed, heavy, reach, polearm, monk", null, OR],
  ["fishermans-fork", "Fisherman's fork", "Tridente de pescador", "5 gp", "1d6 piercing", "9 lb.", "two-handed, heavy, reach, polearm, charge-breaker", null, OR],
  ["monks-staff", "Monk's staff", "Bastón de monje Shaolin", "15 gp", "1d8 bludgeoning", "10 lb.", "two-handed, heavy, reach, polearm, disarm, monk", null, OR],
  ["wolf-teeth-club", "Wolf teeth club (Lang Ya Bang)", "Garrote dientes de lobo (Lang Ya Bang)", "20 gp", "2d6 piercing", "14 lb.", "two-handed, heavy, reach, polearm", null, OR],
  ["woldo", "Woldo", "Woldo", "25 gp", "1d12 slashing", "11 lb.", "two-handed, heavy, reach, polearm", null, OR],
  ["kumade", "Kumade (rake)", "Kumade (rastrillo ninja)", "5 gp", "1d6 piercing", "4 lb.", "two-handed, heavy, reach, polearm, hidden", null, OR_PIERCE_BLUDGEON],
  ["nagamaki", "Nagamaki", "Nagamaki", "15 gp", "1d8 slashing", "6 lb.", "heavy, versatile (1d10), polearm, mount, momentum (2d8)", null, OR]
];

export const ORIENTAL_MARTIAL_R = [
  ["daikyu", "Daikyu (great bow)", "Daikyū (gran arco)", "50 gp", "1d8 piercing", "2 lb.", "ammunition (range 150/600), heavy, two-handed", null, OR]
];

export const ORIENTAL_AMMO = [
  ["pellet-bolts", "Pellet bolts (20)", "Bodoques de plomo (20)", "1 gp", "2 lb.", "slingBullet", 20, null, OR],
  ["fukimi-bari", "Fukimi-bari (mouth darts, 10)", "Fukimi-bari (dardos bucales, 10)", "1 gp", "0.1 lb.", "blowgunNeedle", 10, null, OR],
  ["metsubishi", "Metsubishi (blinding powder)", "Metsubishi (polvo cegador)", "1 sp", "1 lb.", "blowgunNeedle", 1, null, OR]
];

export const ORIENTAL_ARMOR = [
  ["bark-armor", "Bark armor", "Armadura de corteza", "light", "10 gp", 11, null, 0, false, null, "", "10 lb.", null, OR],
  ["wicker-armor", "Wicker armor", "Armadura de mimbre", "light", "5 gp", 11, null, 0, false, null, "", "8 lb.", null, OR],
  ["bone-armor", "Bone armor", "Armadura de hueso", "light", "25 gp", 12, null, 0, false, null, "", "14 lb.", null, OR],
  ["cord-armor", "Cord armor", "Armadura de cuerda", "light", "10 gp", 11, null, 0, false, null, "", "10 lb.", null, OR],
  ["coin-armor", "Coin armor", "Armadura de monedas", "medium", "50 gp", 13, 2, 0, true, null, "", "25 lb.", null, OR],
  ["lamellar-armor", "Lamellar armor", "Armadura laminar", "medium", "60 gp", 14, 2, 0, false, null, "", "24 lb.", null, OR],
  ["bronze-plate-mail", "Bronze plate mail", "Coraza de bronce Han", "heavy", "200 gp", 16, 0, 13, true, null, "", "45 lb.", null, OR],
  ["sode-shield", "Sode (shoulder buckler)", "Sode (rodela de hombro)", "shield", "5 gp", 1, null, 0, false, null, "deflect", "3 lb.", null, OR],
  ["rattan-shield", "Rattan shield", "Escudo de ratán", "shield", "8 gp", 2, null, 0, false, null, "", "4 lb.", null, OR]
];

export const ORIENTAL_GEAR = Object.freeze([
  // Ropa y equipo ninja / oriental
  { id: "ninja-night-suit", en: "Ninja night-suit", es: "Atuendo nocturno ninja", cost: 5, weight: 2, kind: "equipment", folder: "gear", book: "oriental" },
  { id: "tear-away-clothes", en: "Tear-away disguise", es: "Atuendo separable de disfraz", cost: 5, weight: 1, kind: "equipment", folder: "gear", book: "oriental" },
  { id: "kimono", en: "Silk kimono", es: "Kimono de seda", cost: 60, weight: 3, kind: "equipment", folder: "gear", book: "oriental" },
  { id: "hito-washi", en: "Hito washi (glider)", es: "Hito-washi (planeador ninja)", cost: 75, weight: 50, kind: "equipment", folder: "gear", book: "oriental" },
  { id: "kama-ikada", en: "Kama ikada (collapsible raft)", es: "Kama-ikada (balsa plegable)", cost: 20, weight: 20, kind: "equipment", folder: "gear", book: "oriental" },
  { id: "folding-ladder", en: "Folding ladder (10 ft)", es: "Escalera plegable (10 pies)", cost: 10, weight: 10, kind: "equipment", folder: "gear", book: "oriental" },
  { id: "mizugumo", en: "Mizugumo (water pontoons)", es: "Mizugumo (pontones de agua)", cost: 50, weight: 6, kind: "equipment", folder: "gear", book: "oriental" },
  { id: "thirst-pills", en: "Thirst pills (5)", es: "Píldoras contra la sed (5)", cost: 10, weight: 0.1, kind: "consumable", subtype: "potion", uses: 5, folder: "potions", book: "oriental",
    use: { type: "utility", range: "self" } },
  // Granadas de cáscara de huevo, nage teppo y stinkpot
  { id: "nage-teppo", en: "Nage teppo (ninja grenade)", es: "Nage teppō (granada ninja)", cost: 15, weight: 0.5, kind: "consumable", subtype: "trinket", folder: "bombs", book: "oriental",
    use: { type: "save", ability: "con", dc: 12, area: ["cube", 10], range: 20, damage: [[1, 8, "force"]] } },
  { id: "stinkpot", en: "Stinkpot (quicklime vessel)", es: "Vasija fétida de cal viva", cost: 5, weight: 1, kind: "consumable", subtype: "trinket", folder: "bombs", book: "oriental",
    use: { type: "save", ability: "con", dc: 12, area: ["cube", 15], range: 30 } },
  { id: "tetsu-bishi", en: "Tetsu-bishi (ninja caltrops, 20)", es: "Tetsu-bishi (abrojos ninja, 20)", cost: 1, weight: 2, kind: "consumable", subtype: "trinket", folder: "traps", book: "oriental",
    use: { type: "save", ability: "dex", dc: 15, area: ["cube", 5], range: 5, damage: [[1, 4, "piercing"]] } },
  { id: "eggshell-dust", en: "Eggshell grenade (dust)", es: "Granada cáscara de polvo", cost: 2, weight: 0.1, kind: "consumable", subtype: "trinket", folder: "bombs", book: "oriental",
    use: { type: "save", ability: "con", dc: 14, range: 20, affects: "creature", blind: true, seconds: 36 } },
  { id: "eggshell-flash", en: "Eggshell grenade (flash powder)", es: "Granada cáscara de destello", cost: 25, weight: 0.1, kind: "consumable", subtype: "trinket", folder: "bombs", book: "oriental",
    use: { type: "save", ability: "wis", dc: 15, area: ["radius", 30], range: 20, blind: true, seconds: 18 } },
  { id: "eggshell-pepper", en: "Eggshell grenade (pepper)", es: "Granada cáscara de pimienta", cost: 5, weight: 0.1, kind: "consumable", subtype: "trinket", folder: "bombs", book: "oriental",
    use: { type: "save", ability: "con", dc: 14, range: 20, affects: "creature", incapacitated: true } },
  { id: "eggshell-smoke", en: "Eggshell grenade (smoke)", es: "Granada cáscara de humo", cost: 25, weight: 0.1, kind: "consumable", subtype: "trinket", folder: "bombs", book: "oriental",
    use: { type: "utility", area: ["cube", 10], range: 20 } },
  // Materiales y modificaciones de forja orientales (compendio materiales)
  { id: "tamahagane-ingot", en: "Tamahagane steel ingot", es: "Lingote de acero tamahagane", cost: 400, weight: 3, kind: "loot", folder: "materials", book: "oriental", forMaterial: "tamahagane" },
  { id: "kit-pop-out-knife", en: "Spring-loaded knife blade kit", es: "Kit de hoja oculta retráctil", cost: 40, weight: 0.5, kind: "loot", folder: "materials", book: "oriental", forUpgrade: "aaPopOutKnife" },
  { id: "kit-pop-out-spear", en: "Spring-loaded spear head kit", es: "Kit de punta de lanza retráctil", cost: 60, weight: 2, kind: "loot", folder: "materials", book: "oriental", forUpgrade: "aaPopOutSpear" },
  { id: "kit-secret-compartment", en: "Secret compartment kit", es: "Kit de compartimento secreto", cost: 20, weight: 0.25, kind: "loot", folder: "materials", book: "oriental", forUpgrade: "aaSecretCompartment" }
]);

export const ORIENTAL_SPECIAL = Object.freeze([
  "chopsticks-weapon", "gunsen", "kawanaga", "yari", "yoroi-toshi", "pellet-bow",
  "shakujo-yari", "double-jiang", "double-dao", "sun-moon-rings", "kau-sin-ke",
  "kyogetsu-shogi", "light-horse-lance", "manriki-gusari", "tetsu-to", "lajatang",
  "sode-garami", "podao", "dragon-long-pole", "fishermans-fork", "nagamaki",
  "fukimi-bari", "metsubishi", "nage-teppo", "stinkpot",
  "ninja-night-suit", "tear-away-clothes", "hito-washi", "mizugumo", "thirst-pills",
  "eggshell-dust", "eggshell-flash", "eggshell-pepper", "eggshell-smoke"
]);

export const ORIENTAL_ICONS = Object.freeze({
  "bo-staff": "icons/commodities/wood/wood-pole.webp",
  "chopsticks-weapon": "icons/commodities/wood/kindling-stick-brown.webp",
  "fang-goad": "icons/weapons/polearms/spear-flared-steel.webp",
  "gunsen": "icons/sundries/gaming/playing-cards.webp",
  "hanbo": "icons/commodities/wood/wood-pole.webp",
  "jo-stick": "icons/commodities/wood/wood-pole.webp",
  "kawanaga": "icons/sundries/survival/climbing-anchor-steel-grey.webp",
  "kiseru": "icons/commodities/tech/pipe-cylinder.webp",
  "yari": "icons/weapons/polearms/spear-flared-steel.webp",
  "parang": "icons/weapons/swords/sword-guard-brown.webp",
  "siangkam": "icons/weapons/swords/sword-guard.webp",
  "uchi-ne": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "yoroi-toshi": "icons/weapons/daggers/dagger-straight-blue.webp",
  "pellet-bow": "icons/weapons/bows/shortbow-recurve.webp",
  "hankyu": "icons/weapons/bows/shortbow-recurve.webp",
  "large-shuriken": "icons/commodities/tech/cog-steel.webp",
  "shakujo-yari": "icons/commodities/wood/wood-pole.webp",
  "butterfly-knives": "icons/weapons/swords/sword-guard-brown.webp",
  "bagua-broadsword": "icons/weapons/swords/greatsword-guard.webp",
  "double-jiang": "icons/weapons/swords/sword-guard.webp",
  "double-dao": "icons/weapons/swords/sword-guard.webp",
  "deer-horns": "icons/commodities/claws/claw-blue-grey.webp",
  "melon-hammers": "icons/weapons/hammers/hammer-double-sledge-engraved.webp",
  "sun-moon-rings": "icons/commodities/tech/cog-bronze.webp",
  "sun-moon-spear-swords": "icons/weapons/swords/sword-guard.webp",
  "kau-sin-ke": "icons/magic/control/debuff-chains-shackles-movement-blue.webp",
  "kyogetsu-shogi": "icons/commodities/metal/clasp-steel-braid.webp",
  "light-horse-lance": "icons/weapons/polearms/spear-flared-steel.webp",
  "manriki-gusari": "icons/magic/control/debuff-chains-shackles-movement-blue.webp",
  "chigiriki": "icons/weapons/hammers/hammer-double-sledge-engraved.webp",
  "sang-kauw": "icons/weapons/swords/greatsword-crossguard-steel.webp",
  "bokken": "icons/commodities/wood/wood-pole.webp",
  "darn-den": "icons/weapons/swords/greatsword-guard.webp",
  "tetsu-to": "icons/weapons/swords/greatsword-crossguard-steel.webp",
  "lajatang": "icons/weapons/swords/greatsword-guard.webp",
  "sode-garami": "icons/sundries/survival/climbing-anchor-steel-grey.webp",
  "ge-halberd": "icons/weapons/swords/greatsword-crossguard-steel.webp",
  "ji-halberd": "icons/weapons/swords/greatsword-crossguard-steel.webp",
  "qinglong-ji": "icons/weapons/swords/greatsword-crossguard-steel.webp",
  "fangtian-ji": "icons/weapons/swords/greatsword-crossguard-steel.webp",
  "podao": "icons/weapons/swords/greatsword-guard.webp",
  "ngao": "icons/weapons/swords/greatsword-guard.webp",
  "yue-ya-chen": "icons/tools/hand/shovel-spade-steel-grey.webp",
  "dragon-long-pole": "icons/commodities/wood/wood-pole.webp",
  "fishermans-fork": "icons/weapons/polearms/trident-curved-steel.webp",
  "monks-staff": "icons/commodities/wood/wood-pole.webp",
  "wolf-teeth-club": "icons/weapons/hammers/hammer-double-sledge-engraved.webp",
  "woldo": "icons/weapons/swords/greatsword-crossguard-steel.webp",
  "kumade": "icons/sundries/survival/climbing-anchor-steel-grey.webp",
  "nagamaki": "icons/weapons/swords/greatsword-guard.webp",
  "daikyu": "icons/weapons/bows/longbow-recurve.webp",
  "pellet-bolts": "icons/commodities/metal/fragments-steel-barbed.webp",
  "fukimi-bari": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "metsubishi": "icons/commodities/tech/smoke-bomb-purple.webp",
  "bark-armor": "icons/equipment/chest/breastplate-collared-leather-brown.webp",
  "wicker-armor": "icons/equipment/chest/breastplate-quilted-brown.webp",
  "bone-armor": "icons/equipment/chest/breastplate-scale-grey.webp",
  "cord-armor": "icons/equipment/chest/breastplate-quilted-brown.webp",
  "coin-armor": "icons/equipment/chest/breastplate-scale-grey.webp",
  "lamellar-armor": "icons/equipment/chest/breastplate-banded-steel.webp",
  "bronze-plate-mail": "icons/equipment/chest/breastplate-banded-steel-gold.webp",
  "sode-shield": "icons/equipment/chest/breastplate-layered-gilded-black.webp",
  "rattan-shield": "icons/equipment/shield/round-wooden-boss-gold-brown.webp",
  "ninja-night-suit": "icons/equipment/back/cloak-collared-purple-gold.webp",
  "tear-away-clothes": "icons/equipment/chest/shirt-collared-brown.webp",
  "kimono": "icons/equipment/chest/shirt-collared-brown.webp",
  "hito-washi": "icons/commodities/cloth/cloth-roll-worn-blue.webp",
  "kama-ikada": "icons/commodities/wood/wood-pole.webp",
  "folding-ladder": "icons/sundries/survival/climbing-anchor-steel-grey.webp",
  "mizugumo": "icons/equipment/feet/boots-armored-iron.webp",
  "thirst-pills": "icons/magic/life/heart-area-circle-red-green.webp",
  "nage-teppo": "icons/commodities/tech/smoke-bomb-purple.webp",
  "stinkpot": "icons/commodities/materials/liquid-orange.webp",
  "tetsu-bishi": "icons/commodities/metal/fragments-steel-barbed.webp",
  "eggshell-dust": "icons/commodities/tech/smoke-bomb-purple.webp",
  "eggshell-flash": "icons/magic/symbols/star-yellow.webp",
  "eggshell-pepper": "icons/commodities/tech/smoke-bomb-purple.webp",
  "eggshell-smoke": "icons/commodities/tech/smoke-bomb-purple.webp",
  "tamahagane-ingot": "icons/commodities/metal/barstock-broken-steel.webp",
  "kit-pop-out-knife": "icons/weapons/daggers/dagger-straight-blue.webp",
  "kit-pop-out-spear": "icons/weapons/swords/greatsword-crossguard-steel.webp",
  "kit-secret-compartment": "icons/commodities/cloth/cloth-roll-worn-blue.webp"
});
