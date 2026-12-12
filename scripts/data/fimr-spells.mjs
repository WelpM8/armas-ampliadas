/**
 * 21 conjuros nuevos de *Forged in Magic: REFORGED* (Arcanis 5E, Cap. 9).
 */

export const FIMR_SPELLS = Object.freeze([
  {
    id: "fimr-arcane-sight", en: "Arcane Sight", es: "Visión arcana",
    level: 3, school: "div", classes: ["bard", "sorcerer", "wizard"],
    activation: "action", range: { units: "self" }, duration: { value: "1", units: "hour" },
    book: "fimr",
    descEs: "Concentración, hasta 1 hora. Percibes la presencia de magia a 60 pies y, con una acción, ves un aura alrededor de criaturas u objetos mágicos visibles (conociendo su escuela). Al concentrarte en una criatura lanzadora de conjuros, debe superar una salvación con su característica de lanzamiento o revelas si su magia es arcana, divina o primigenia y su rango de poder.",
    descEn: "Concentration, up to 1 hour. You sense magic within 60 feet and as an action see auras and learn the school of magic on visible creatures/objects. Focusing on a spellcaster forces a spellcasting ability save or reveals their tradition (arcane, divine, or primal) and tier."
  },
  {
    id: "fimr-black-ice", en: "Black Ice", es: "Hielo negro",
    level: 1, school: "con", classes: ["druid", "sorcerer", "wizard"],
    activation: "action", range: { value: 30, units: "ft" }, duration: { value: "1", units: "minute" },
    area: ["square", 10], save: "dex", material: "una gota de agua",
    book: "fimr",
    descEs: "Cubres un área de 10 pies de hielo negro (terreno difícil durante 1 minuto). Toda criatura que empiece su turno o se mueva por el hielo debe superar una salvación de Destreza o caer derribada. El daño de fuego derrite esa sección. A niveles superiores: +10 pies por nivel sobre 1.º.",
    descEn: "A 10-foot area becomes difficult terrain of black ice for 1 minute. Creatures starting their turn in or moving through it must make a Dexterity save or fall prone. Fire damage turns affected sections into normal terrain."
  },
  {
    id: "fimr-enemy-of-my-enemy", en: "Enemy of my Enemy", es: "Enemigo de mi enemigo",
    level: 2, school: "enc", classes: ["bard", "sorcerer", "warlock", "wizard"],
    activation: "action", range: { value: 30, units: "ft" }, duration: { units: "inst" },
    save: "wis", material: "una gota de sangre",
    book: "fimr",
    descEs: "Tuerces la mente de una criatura a 30 pies para que confunda a un aliado con su peor enemigo. Si falla una salvación de Sabiduría, considerará a la criatura elegida como su enemigo más odiado hasta el final de su siguiente turno y la atacará como tal.",
    descEn: "A creature within 30 feet makes a Wisdom save or regards another chosen creature within range as its most hated foe until the end of its next turn, attacking it accordingly."
  },
  {
    id: "fimr-enlarge-item", en: "Enlarge Item", es: "Agrandar objeto",
    level: 3, school: "trs", classes: ["artificer", "sorcerer", "wizard"],
    activation: "action", range: { units: "touch" }, duration: { value: "24", units: "hour" },
    book: "fimr",
    descEs: "Un objeto Pequeño no mágico crece cuatro veces en todas sus dimensiones (aumenta 2 categorías de tamaño) durante 24 horas. Puedes devolverlo a su tamaño normal con una acción adicional. A niveles superiores: +1 categoría de tamaño inicial por nivel sobre 3.º.",
    descEn: "A Small non-magical item grows to four times its dimensions (+2 size categories) for 24 hours; you can shrink it back as a bonus action."
  },
  {
    id: "fimr-evil-eye", en: "Evil Eye", es: "Mal de ojo",
    level: 1, school: "enc", classes: ["bard", "cleric", "warlock", "wizard"],
    activation: "bonus", range: { value: 30, units: "ft" }, duration: { value: "1", units: "minute" },
    save: "wis",
    book: "fimr",
    descEs: "Concentración, hasta 1 minuto. Maldices a una criatura visible a 30 pies: infliges +1d6 de daño adicional cuando la impactas con un ataque de arma o conjuro, y puedes usar tu acción para forzar una salvación de Sabiduría o darle desventaja en su siguiente ataque. A niveles 3-4 dura 8 h; a 5+, 24 h.",
    descEn: "Concentration, up to 1 minute. You curse a creature within 30 feet, dealing +1d6 extra damage whenever you hit it with a weapon or spell attack, and as an action forcing a Wisdom save or imposing disadvantage on its next attack roll."
  },
  {
    id: "fimr-mind-fog", en: "Mind Fog", es: "Niebla mental",
    level: 5, school: "enc", classes: ["bard", "sorcerer", "wizard"],
    activation: "action", range: { value: 100, units: "ft" }, duration: { value: "10", units: "minute" },
    area: ["cylinder", 20], save: "wis",
    book: "fimr",
    descEs: "Concentración, hasta 10 minutos. Niebla tenue en un cilindro de 20 pies de radio y 20 pies de alto que no obstruye la visión. Quienes empiecen su turno dentro fallan o superan una salvación de Sabiduría; si fallan, sufren desventaja en pruebas y salvaciones de Sabiduría e Inteligencia hasta empezar su turno fuera.",
    descEn: "Concentration, up to 10 minutes. A 20-foot-radius, 20-foot-high mist slows thoughts. Creatures starting their turn inside make a Wisdom save or suffer disadvantage on Wisdom and Intelligence checks and saves until they start a turn outside."
  },
  {
    id: "fimr-neroths-embrace", en: "Neroth's Embrace", es: "Abrazo de Neroth",
    level: 4, school: "nec", classes: ["cleric", "warlock", "wizard"],
    activation: "action", range: { units: "touch" }, duration: { units: "inst" },
    damage: [[4, 10, "necrotic"]], material: "un escarabajo desecado",
    book: "fimr",
    descEs: "Conjuro secreto (fieles de Neroth / linaje val'Mordane). Ataque de conjuro cuerpo a cuerpo (con desventaja si apuntas a una extremidad concreta): inflige 4d10 de daño necrótico y el objetivo hace una salvación de Constitución o una extremidad se marchita (desventaja en toda acción con ella; si es una pierna, no puede levantarse; se cura con restauración menor).",
    descEn: "Secret Spell (Neroth / val'Mordane). Melee spell attack (disadvantage to target a specific limb) dealing 4d10 necrotic damage; on a failed CON save, one limb shrivels, imposing disadvantage on actions using it until cured with lesser restoration."
  },
  {
    id: "fimr-niers-blade", en: "Nier's Blade", es: "Hoja de Nier",
    level: 2, school: "evo", classes: ["cleric", "paladin", "sorcerer", "warlock"],
    activation: "bonus", range: { units: "self" }, duration: { value: "10", units: "minute" },
    damage: [[3, 8, "fire"]],
    book: "fimr",
    descEs: "Concentración, hasta 10 minutos. Invocas un mandoble de fuego vivo en ambas manos (luz brillante 10 pies, tenue +10 pies). Con tu acción realizas un ataque de conjuro cuerpo a cuerpo que inflige 3d8 de daño de fuego (+1d8 cada dos niveles por encima de 2.º).",
    descEn: "Concentration, up to 10 minutes. You summon a greatsword of living flame requiring both hands, shedding bright light 10 ft / dim 10 ft. Melee spell attack deals 3d8 fire damage (+1d8 per two slot levels above 2nd)."
  },
  {
    id: "fimr-precognition", en: "Precognition", es: "Precognición",
    level: 3, school: "div", classes: ["cleric", "bard", "wizard"],
    activation: "minute", range: { units: "self" }, duration: { value: "24", units: "hour" },
    material: "incienso oracular por valor de 100 po",
    book: "fimr",
    descEs: "Conjuro secreto (Larissa / val'Sheem). Dura 24 horas hasta que lo consumas para uno de estos dones: repetir con ventaja una prueba fallida de Percepción; obligar a un atacante a repetir su tirada con desventaja; repetir con ventaja una salvación fallida; o ganar ventaja en Iniciativa.",
    descEn: "Secret Spell (Larissa / val'Sheem). Lasts 24 hours until you end it for one gift: reroll a failed Perception check with advantage, force an attacker to reroll with disadvantage, reroll a failed saving throw with advantage, or gain advantage on Initiative."
  },
  {
    id: "fimr-repulsion", en: "Repulsion", es: "Repulsión",
    level: 6, school: "abj", classes: ["cleric", "wizard"],
    activation: "action", range: { units: "self" }, duration: { value: "1", units: "minute" },
    area: ["radius", 20], save: "wis", material: "un pequeño escudo de platino de 150 po",
    book: "fimr",
    descEs: "Eriges un resguardo mágico durante 1 minuto. Toda criatura a 20 pies debe superar una salvación de Sabiduría o no podrá moverse hacia ti durante el conjuro.",
    descEn: "For 1 minute, creatures within 20 feet must succeed on a Wisdom save or be unable to move toward you for the duration."
  },
  {
    id: "fimr-return-to-thy-rest", en: "Return to thy Rest", es: "Regresa a tu descanso",
    level: 3, school: "nec", classes: ["cleric", "paladin"],
    activation: "action", range: { units: "self" }, duration: { units: "inst" },
    area: ["radius", 30], save: "cha", damage: [[4, 6, "radiant"]],
    book: "fimr",
    descEs: "Todos los muertos vivientes a 30 pies sufren 4d6 de daño radiante (salvación de Carisma para mitad) y deben superar una salvación de Sabiduría o quedar aturdidos hasta el final de su siguiente turno (bonificaciones según deidad: Neroth, Belisarda o Beltine). +1d6 radiante por nivel sobre 3.º.",
    descEn: "Undead within 30 feet make a Charisma save taking 4d6 radiant damage (half on success) and a Wisdom save or be stunned until the end of their next turn. +1d6 radiant per slot level above 3rd."
  },
  {
    id: "fimr-revelation", en: "Revelation", es: "Revelación",
    level: 7, school: "div", classes: ["cleric", "paladin"],
    activation: "action", range: { units: "self" }, duration: { units: "inst" },
    area: ["radius", 30], save: "cha",
    book: "fimr",
    descEs: "La luz de Illiir a 30 pies obliga a toda criatura invisible, oculta o en forma alternativa a superar una salvación de Carisma o hacerse visible y volver a su forma real. Revela automáticamente objetos ocultos y puertas secretas y disipa ilusiones independientes.",
    descEn: "All invisible, hidden, or shapechanged creatures within 30 feet make a Charisma save or become visible and revert to true form; hidden objects and secret doors are revealed and freestanding illusions dispelled."
  },
  {
    id: "fimr-righteous-fury", en: "Righteous Fury", es: "Furia justa",
    level: 1, school: "evo", classes: ["cleric", "paladin"],
    activation: "bonus", range: { units: "self" }, duration: { value: "1", units: "minute" },
    damage: [[1, 10, "radiant"]],
    book: "fimr",
    descEs: "Concentración, hasta 1 minuto. Eliges una criatura a tu alcance: infliges +1d10 de daño adicional cada vez que la impactas con un ataque cuerpo a cuerpo y tienes ventaja en ataques de oportunidad contra ella.",
    descEn: "Concentration, up to 1 minute. Choose a creature within range; you deal +1d10 extra damage on melee hits against it and gain advantage on opportunity attacks against it."
  },
  {
    id: "fimr-sarishan-oath", en: "Sarishan Oath", es: "Juramento sarishano",
    level: 1, school: "enc", classes: ["cleric", "warlock", "wizard"],
    activation: "minute", range: { value: 30, units: "ft" }, duration: { units: "perm" },
    book: "fimr",
    descEs: "Conjuro secreto (Sarish / val'Mehan, ritual). Sellas mágicamente un contrato acordado por todas las partes presentes. Quien lo incumpla sufre la Maldición del Perjuro (hasta 3 niveles de cansancio permanentes hasta disipar magia + levantar maldición).",
    descEn: "Secret Spell (Sarish / val'Mehan, ritual). Seals a willingly agreed contract; breaking it inflicts the Curse of the Oath Breaker (exhaustion until dispelled and removed)."
  },
  {
    id: "fimr-shadow-step", en: "Shadow Step", es: "Paso sombrío",
    level: 1, school: "con", classes: ["bard", "ranger", "sorcerer", "warlock", "wizard"],
    activation: "bonus", range: { units: "self" }, duration: { units: "inst" },
    book: "fimr",
    descEs: "Solo puede lanzarse en luz tenue u oscuridad. Te teletransportas hasta 30 pies a un espacio desocupado visible en luz tenue u oscuridad. A partir del tercer uso entre descansos cortos hay un 15% (+5% por uso adicional) de invocar una sombra hostil.",
    descEn: "Cast only in dim light or darkness. Teleport up to 30 feet to an unoccupied space in dim light or darkness. Casting three or more times between short rests risks summoning a hostile shadow (15% +5% per extra cast)."
  },
  {
    id: "fimr-silent-steps", en: "Silent Steps", es: "Pasos silenciosos",
    level: 2, school: "ill", classes: ["bard", "ranger", "sorcerer", "wizard"],
    activation: "action", range: { units: "self" }, duration: { value: "1", units: "minute" },
    book: "fimr",
    descEs: "Durante 1 minuto tienes ventaja en todas las pruebas de Destreza (Sigilo). A niveles superiores: +1 minuto por nivel sobre 2.º.",
    descEn: "For 1 minute you gain advantage on all Dexterity (Stealth) checks. +1 minute per slot level above 2nd."
  },
  {
    id: "fimr-smite-heretic", en: "Smite Heretic", es: "Castigar al hereje",
    level: 1, school: "evo", classes: ["cleric", "paladin"],
    activation: "bonus", range: { units: "self" }, duration: { value: "1", units: "minute" },
    save: "wis", damage: [[2, 6, "radiant"]],
    book: "fimr",
    descEs: "Concentración, hasta 1 minuto. La próxima vez que impactes con un arma a una criatura inteligente de otra secta religiosa, infliges +2d6 de daño radiante adicional y debe superar una salvación de Sabiduría o sufrir desventaja contra tus conjuros divinos (repite al final de su turno). +1d6 por nivel sobre 2.º.",
    descEn: "Concentration, up to 1 minute. Your next weapon hit against an intelligent creature outside your religious sect deals +2d6 radiant damage, and it makes a Wisdom save or suffers disadvantage on saves against your divine spells."
  },
  {
    id: "fimr-smiths-hammer", en: "Smith's Hammer", es: "Martillo del herrero",
    level: 0, school: "evo", classes: ["artificer", "cleric", "sorcerer", "wizard"],
    activation: "action", range: { value: 120, units: "ft" }, duration: { units: "inst" },
    damage: [[1, 10, "force"]],
    book: "fimr",
    descEs: "Un haz de fuerza impacta a un constructo u objeto desatendido a 120 pies. Ataque de conjuro a distancia que inflige 1d10 de daño de fuerza ignorando resistencias e inmunidades (siempre daño completo a objetos). Escala a 2d10 (nv 5), 3d10 (nv 11) y 4d10 (nv 17).",
    descEn: "Ranged spell attack against a construct or unattended object within 120 feet dealing 1d10 force damage, bypassing all resistances and immunities and always dealing full damage to objects. Scales at 5th (2d10), 11th (3d10), and 17th (4d10)."
  },
  {
    id: "fimr-thunderous-strike", en: "Thunderous Strike", es: "Impacto atronador",
    level: 4, school: "evo", classes: ["cleric", "druid", "sorcerer", "wizard"],
    activation: "action", range: { value: 120, units: "ft" }, duration: { units: "inst" },
    area: ["sphere", 20], save: "dex", damage: [[3, 6, "lightning"], [3, 6, "thunder"]], material: "un pequeño clavo de hierro",
    book: "fimr",
    descEs: "Un rayo golpea una esfera de 20 pies de radio a 120 pies. Salvación de Destreza o 3d6 de daño de relámpago y 3d6 de trueno (mitad si supera), además de salvación de Constitución o quedar cegado y ensordecido hasta el final de su siguiente turno. +1d6 de cada tipo por nivel sobre 4.º.",
    descEn: "Creatures in a 20-foot-radius sphere within 120 feet make a Dexterity save taking 3d6 lightning and 3d6 thunder damage (half on success), and a Constitution save or be blinded and deafened until the end of their next turn."
  },
  {
    id: "fimr-visions-of-the-oracle", en: "Visions of the Oracle", es: "Visiones del oráculo",
    level: 2, school: "div", classes: ["cleric", "bard", "wizard"],
    activation: "action", range: { units: "self" }, duration: { value: "1", units: "minute" },
    material: "una copa de vino que se bebe al lanzar el conjuro",
    book: "fimr",
    descEs: "Conjuro secreto (Larissa / val'Sheem, ritual). Entras en trance incapacitado durante 1 minuto recibiendo visiones del futuro. Prueba de Perspicacia CD 15 para captar la emoción y de Investigación CD 15 para recordar detalles.",
    descEn: "Secret Spell (Larissa / val'Sheem, ritual). You fall into an incapacitated trance for 1 minute experiencing prophetic visions (DC 15 Insight / Investigation)."
  },
  {
    id: "fimr-wail-of-the-banshee", en: "Wail of the Banshee", es: "Lamento de la banshee",
    level: 8, school: "nec", classes: ["bard", "sorcerer", "warlock", "wizard"],
    activation: "action", range: { units: "self" }, duration: { units: "inst" },
    area: ["radius", 20], save: "wis", damage: [[10, 8, "necrotic"]],
    book: "fimr",
    descEs: "Toda criatura a 20 pies debe superar una salvación de Sabiduría o sufrir 10d8 de daño necrótico; si queda con 20 PG o menos tras el daño, muere al instante. Sin efecto en constructos, elementales o muertos vivientes.",
    descEn: "Creatures within 20 feet make a Wisdom save or take 10d8 necrotic damage (no damage on success); any creature left with 20 HP or fewer dies instantly. No effect on constructs, elementals, or undead."
  }
]);
