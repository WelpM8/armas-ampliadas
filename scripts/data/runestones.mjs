/**
 * Las 37 piedras rúnicas de *The Complete Armorer's Handbook* (heavyarms).
 * Requieren la mejora «Rúnico» (aaRunic) en el arma, armadura o escudo (máx. 1 por objeto, o 2 con infusión) y sintonización.
 *
 * `slot`: "weapon" | "armor" | "both" (en qué pestaña/tipo de objeto aparecen)
 * `filter`: restricción exacta del libro ("melee", "heavyMelee", "ammoWeapon", "armorOnly", "heavyArmor", "lightMediumArmor", "shieldOnly", null)
 */
export const RUNESTONE_ELEMENTS = Object.freeze(["acid", "cold", "fire", "lightning", "thunder"]);
export const RUNESTONE_CREATURES = Object.freeze(["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"]);

export const RUNESTONES = Object.freeze([
  // --- Armas (21 total: 14 exclusivas + 7 compartidas con armaduras) ---
  { key: "mariner", itemId: "runestone-mariner", slot: "weapon", rarity: "common", cost: 100, en: "Runestone of the Mariner", es: "Piedra rúnica del marino" },
  { key: "warrior", itemId: "runestone-warrior", slot: "weapon", rarity: "common", cost: 100, en: "Runestone of the Warrior", es: "Piedra rúnica del guerrero" },
  { key: "boundWeapon", itemId: "runestone-bound-weapon", slot: "weapon", rarity: "uncommon", cost: 400, en: "Runestone of the Bound Weapon", es: "Piedra rúnica del arma vinculada" },
  { key: "cat", itemId: "runestone-cat", slot: "weapon", rarity: "uncommon", cost: 400, en: "Runestone of the Cat", es: "Piedra rúnica del gato" },
  { key: "chaos", itemId: "runestone-chaos", slot: "weapon", rarity: "uncommon", cost: 400, en: "Runestone of Chaos", es: "Piedra rúnica del caos" },
  { key: "serpent", itemId: "runestone-serpent", slot: "weapon", rarity: "uncommon", cost: 400, en: "Runestone of the Serpent", es: "Piedra rúnica de la serpiente" },
  { key: "berserker", itemId: "runestone-berserker", slot: "weapon", rarity: "rare", cost: 1500, en: "Runestone of the Berserker", es: "Piedra rúnica del berserker" },
  { key: "death", itemId: "runestone-death", slot: "weapon", rarity: "rare", cost: 1500, en: "Runestone of Death", es: "Piedra rúnica de la muerte" },
  { key: "hunt", itemId: "runestone-hunt", slot: "weapon", filter: "ammoWeapon", rarity: "rare", cost: 1500, en: "Runestone of the Hunt", es: "Piedra rúnica de la caza" },
  { key: "magebane", itemId: "runestone-magebane", slot: "weapon", rarity: "rare", cost: 1500, en: "Runestone of Magebane", es: "Piedra rúnica azote de magos" },
  { key: "soultrap", itemId: "runestone-soultrap", slot: "weapon", rarity: "rare", cost: 1500, en: "Runestone of Soultrap", es: "Piedra rúnica atrapaalmas" },
  { key: "superconductor", itemId: "runestone-superconductor", slot: "weapon", rarity: "rare", cost: 1500, en: "Runestone of the Superconductor", es: "Piedra rúnica del superconductor" },
  { key: "bloodWeapon", itemId: "runestone-blood-weapon", slot: "weapon", filter: "melee", rarity: "veryRare", cost: 5000, en: "Runestone of the Blood Weapon", es: "Piedra rúnica del arma sangrienta" },
  { key: "dragonbane", itemId: "runestone-dragonbane", slot: "weapon", filter: "martialWeapon", rarity: "veryRare", cost: 5000, en: "Runestone of Dragonbane", es: "Piedra rúnica matadragones" },
  { key: "earthshaker", itemId: "runestone-earthshaker", slot: "weapon", filter: "heavyMelee", rarity: "veryRare", cost: 5000, en: "Runestone of the Earthshaker", es: "Piedra rúnica sacudetierras" },
  { key: "giantSlayer", itemId: "runestone-giant-slayer", slot: "weapon", filter: "martialWeapon", rarity: "veryRare", cost: 5000, en: "Runestone of the Giant Slayer", es: "Piedra rúnica matagigantes" },
  { key: "wolfsbane", itemId: "runestone-wolfsbane", slot: "weapon", filter: "melee", rarity: "veryRare", cost: 5000, en: "Runestone of Wolfsbane", es: "Piedra rúnica matalobos" },
  { key: "tempest", itemId: "runestone-tempest", slot: "weapon", rarity: "legendary", cost: 15000, en: "Runestone of the Tempest", es: "Piedra rúnica de la tempestad" },

  // --- Compartidas (Armas, Armaduras o Escudos) ---
  { key: "featherfoot", itemId: "runestone-featherfoot", slot: "both", rarity: "uncommon", cost: 400, en: "Runestone of Featherfoot", es: "Piedra rúnica de paso ligero" },
  { key: "nondetection", itemId: "runestone-nondetection", slot: "both", rarity: "uncommon", cost: 400, en: "Runestone of Nondetection", es: "Piedra rúnica de indetectabilidad" },
  { key: "chalice", itemId: "runestone-chalice", slot: "both", rarity: "rare", cost: 1500, en: "Runestone of the Chalice", es: "Piedra rúnica del cáliz" },
  { key: "mime", itemId: "runestone-mime", slot: "both", rarity: "legendary", cost: 15000, en: "Runestone of the Mime", es: "Piedra rúnica del mimo" },

  // --- Armaduras y escudos (15 exclusivas) ---
  { key: "alchemist", itemId: "runestone-alchemist", slot: "armor", filter: "armorOnly", rarity: "common", cost: 100, en: "Runestone of the Alchemist", es: "Piedra rúnica del alquimista" },
  { key: "thief", itemId: "runestone-thief", slot: "armor", filter: "armorOnly", rarity: "common", cost: 100, en: "Runestone of the Thief", es: "Piedra rúnica del ladrón" },
  { key: "arrowCatcher", itemId: "runestone-arrow-catcher", slot: "armor", filter: "shieldOnly", rarity: "uncommon", cost: 400, en: "Runestone of the Arrow-Catcher", es: "Piedra rúnica atrapaflechas" },
  { key: "boundArmor", itemId: "runestone-bound-armor", slot: "armor", filter: "armorOnly", rarity: "uncommon", cost: 400, en: "Runestone of the Bound Armor", es: "Piedra rúnica de la armadura vinculada" },
  { key: "daywalker", itemId: "runestone-daywalker", slot: "armor", filter: "armorOnly", rarity: "uncommon", cost: 400, en: "Runestone of the Daywalker", es: "Piedra rúnica del caminadiurno" },
  { key: "elementalShield", itemId: "runestone-elemental-shield", slot: "armor", rarity: "uncommon", cost: 400, choice: "element", en: "Runestone of the Elemental Shield", es: "Piedra rúnica del escudo elemental" },
  { key: "knock", itemId: "runestone-knock", slot: "armor", filter: "armorOnly", rarity: "uncommon", cost: 400, en: "Runestone of Knock", es: "Piedra rúnica de apertura" },
  { key: "bastion", itemId: "runestone-bastion", slot: "armor", rarity: "rare", cost: 1500, en: "Runestone of the Bastion", es: "Piedra rúnica del bastión" },
  { key: "journey", itemId: "runestone-journey", slot: "armor", filter: "armorOnly", rarity: "rare", cost: 1500, en: "Runestone of the Journey", es: "Piedra rúnica del viajero" },
  { key: "phoenix", itemId: "runestone-phoenix", slot: "armor", filter: "armorOnly", rarity: "rare", cost: 1500, en: "Runestone of the Phoenix", es: "Piedra rúnica del fénix" },
  { key: "warmage", itemId: "runestone-warmage", slot: "armor", rarity: "rare", cost: 1500, en: "Runestone of the Warmage", es: "Piedra rúnica del mago de guerra" },
  { key: "displacement", itemId: "runestone-displacement", slot: "armor", filter: "lightMediumArmor", rarity: "veryRare", cost: 5000, en: "Runestone of Displacement", es: "Piedra rúnica de desplazamiento" },
  { key: "markRecall", itemId: "runestone-mark-recall", slot: "armor", filter: "armorOnly", rarity: "veryRare", cost: 5000, en: "Runestone of Mark & Recall", es: "Piedra rúnica de marca y retorno" },
  { key: "overshield", itemId: "runestone-overshield", slot: "armor", filter: "heavyArmor", rarity: "veryRare", cost: 5000, en: "Runestone of the Overshield", es: "Piedra rúnica del sobreescudo" },
  { key: "retribution", itemId: "runestone-retribution", slot: "armor", rarity: "veryRare", cost: 5000, en: "Runestone of Retribution", es: "Piedra rúnica de represalia" },
  { key: "forceOfWill", itemId: "runestone-force-of-will", slot: "armor", filter: "armorOnly", rarity: "legendary", cost: 15000, en: "Runestone of Force of Will", es: "Piedra rúnica de la fuerza de voluntad" },
  { key: "volant", itemId: "runestone-volant", slot: "armor", filter: "armorOnly", rarity: "legendary", cost: 15000, en: "Runestone of the Volant", es: "Piedra rúnica volante" },

  // --- Runas de Arcanis (Forged in Magic: REFORGED — 25 runas) ---
  { key: "fimr:air", itemId: "fimr-rune-air", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Air", es: "Runa de Arcanis: Aire" },
  { key: "fimr:artifice", itemId: "fimr-rune-artifice", slot: "both", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Artifice", es: "Runa de Arcanis: Artificio" },
  { key: "fimr:avalanche", itemId: "fimr-rune-avalanche", slot: "both", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Avalanche", es: "Runa de Arcanis: Avalancha" },
  { key: "fimr:defense", itemId: "fimr-rune-defense", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Defense", es: "Runa de Arcanis: Defensa" },
  { key: "fimr:endurance", itemId: "fimr-rune-endurance", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Endurance", es: "Runa de Arcanis: Aguante" },
  { key: "fimr:fire", itemId: "fimr-rune-fire", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Fire", es: "Runa de Arcanis: Fuego" },
  { key: "fimr:frost", itemId: "fimr-rune-frost", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Frost", es: "Runa de Arcanis: Escarcha" },
  { key: "fimr:hatred", itemId: "fimr-rune-hatred", slot: "weapon", book: "fimr", choice: "creature", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Hatred", es: "Runa de Arcanis: Odio" },
  { key: "fimr:life", itemId: "fimr-rune-life", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Life", es: "Runa de Arcanis: Vida" },
  { key: "fimr:lightning", itemId: "fimr-rune-lightning", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Lightning", es: "Runa de Arcanis: Relámpago" },
  { key: "fimr:might", itemId: "fimr-rune-might", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Might", es: "Runa de Arcanis: Poderío" },
  { key: "fimr:necrotic", itemId: "fimr-rune-necrotic", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Necrotic", es: "Runa de Arcanis: Necrótica" },
  { key: "fimr:perseverance", itemId: "fimr-rune-perseverance", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Perseverance", es: "Runa de Arcanis: Perseverancia" },
  { key: "fimr:precision", itemId: "fimr-rune-precision", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Precision", es: "Runa de Arcanis: Precisión" },
  { key: "fimr:reflection", itemId: "fimr-rune-reflection", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Reflection", es: "Runa de Arcanis: Reflejo" },
  { key: "fimr:sanctified", itemId: "fimr-rune-sanctified", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Sanctified", es: "Runa de Arcanis: Santificada" },
  { key: "fimr:serenity", itemId: "fimr-rune-serenity", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Serenity", es: "Runa de Arcanis: Serenidad" },
  { key: "fimr:shadow", itemId: "fimr-rune-shadow", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Shadow", es: "Runa de Arcanis: Sombra" },
  { key: "fimr:sorcery", itemId: "fimr-rune-sorcery", slot: "both", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Sorcery", es: "Runa de Arcanis: Hechicería" },
  { key: "fimr:spell", itemId: "fimr-rune-spell", slot: "both", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Spell", es: "Runa de Arcanis: Conjuro" },
  { key: "fimr:stone", itemId: "fimr-rune-stone", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Stone", es: "Runa de Arcanis: Piedra" },
  { key: "fimr:titan", itemId: "fimr-rune-titan", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Titan", es: "Runa de Arcanis: Titán" },
  { key: "fimr:thunder", itemId: "fimr-rune-thunder", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Thunder", es: "Runa de Arcanis: Trueno" },
  { key: "fimr:unassailable", itemId: "fimr-rune-unassailable", slot: "armor", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Unassailable", es: "Runa de Arcanis: Inexpugnable" },
  { key: "fimr:vampiric", itemId: "fimr-rune-vampiric", slot: "weapon", book: "fimr", rarity: "uncommon", cost: 1000, en: "Arcanis Rune: Vampiric", es: "Runa de Arcanis: Vampírica" }
]);

export const RUNESTONE_BY_KEY = Object.freeze(Object.fromEntries(RUNESTONES.map(r => [r.key, r])));
