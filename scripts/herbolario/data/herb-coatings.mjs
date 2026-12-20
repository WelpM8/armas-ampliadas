/**
 * Hierbas que se aplican a un arma o a munición (Hamund's Herbalism Handbook). No se ingieren: no ocupan el hueco
 * de hierba activa ni cuentan para la toxicidad. Al usarlas se elige el arma o la munición y el motor de la Armería
 * (scripts/engine/herb-coatings.mjs) aplica lo que dicen mientras duren:
 *  - minutes: duración (null = hasta un descanso largo; permanent = no caduca).
 *  - magical / silvered: el arma cuenta como mágica / plateada mientras dure.
 *  - damage: daño extra al impactar (firstPerTurn: solo el primer impacto de cada turno).
 *  - save: salvación de quien recibe el impacto; status = estado si falla; vs = solo contra ese tipo de criatura;
 *    autoPassResist = la superan automáticamente las criaturas con resistencia o inmunidad a ese daño.
 *  - effect: qué pasa si falla (texto de la tarjeta). note: recordatorio en la tirada de ataque.
 *  - kinds: a qué se puede aplicar ("melee", "ammo"); damageTypes: solo armas con esos tipos de daño.
 * Las cifras son las de la ficha de cada hierba (hamund-descriptions.mjs); si cambias una, cámbiala en los dos sitios.
 */
const T = (es, en) => ({ es, en });
const plusDie = (type, es, en) => ({ minutes: 60, magical: true, kinds: ["melee", "ammo"], damage: { formula: "1d8", type, firstPerTurn: true }, note: T(`+1d8 de daño ${es} al primer impacto de cada turno`, `+1d8 ${en} damage on the first hit each turn`) });

export const HERB_COATINGS = Object.freeze({
  icicleMoss: plusDie("cold", "de frío", "cold"),
  sungi: plusDie("radiant", "radiante", "radiant"),
  jellyfishVine: plusDie("acid", "de ácido", "acid"),
  fireFlower: plusDie("fire", "de fuego", "fire"),
  crackleBark: plusDie("lightning", "de relámpago", "lightning"),
  echoWood: plusDie("thunder", "de trueno", "thunder"),
  corpseHands: plusDie("necrotic", "necrótico", "necrotic"),
  silverRoot: {
    minutes: 60, magical: true, silvered: true, kinds: ["melee", "ammo"],
    note: T("Cuenta como mágica y plateada", "Counts as magical and silvered")
  },
  icestoneTrunk: {
    minutes: 240, magical: true, kinds: ["melee", "ammo"], damageTypes: ["slashing", "piercing"],
    save: { ability: "con", dc: 17, autoPassResist: "cold" },
    effect: T("velocidad a la mitad y desventaja en salvaciones de Destreza durante 1 minuto; si falla por 5 o más, además queda apresado y sin reacciones (repite la salvación al final de cada turno)", "speed halved and disadvantage on Dexterity saving throws for 1 minute; if it fails by 5 or more, it is also restrained and can't take reactions (it repeats the save at the end of each turn)"),
    note: T("Mágica; impacto: salvación de Constitución CD 17", "Magical; on hit: DC 17 Constitution saving throw")
  },
  magicMistletoe: {
    minutes: 240, kinds: ["melee", "ammo"],
    save: { ability: "con", dc: 18, status: "poisoned" },
    effect: T("envenenado durante 1 minuto y, mientras lo esté, pierde todas sus resistencias al daño", "poisoned for 1 minute and, while poisoned this way, loses all damage resistances"),
    note: T("Impacto: salvación de Constitución CD 18 o envenenado", "On hit: DC 18 Constitution saving throw or poisoned")
  },
  goldenPine: {
    minutes: 60, kinds: ["melee", "ammo"],
    save: { ability: "con", dc: 15, vs: "dragon" },
    effect: T("todos los ataques contra él tienen ventaja hasta el inicio de tu siguiente turno", "all attacks against it have advantage until the start of your next turn"),
    note: T("Contra dragones: salvación de Constitución CD 15", "Against dragons: DC 15 Constitution saving throw")
  },
  peacekeepersLily: {
    minutes: 60, kinds: ["melee", "ammo"], damageTypes: ["slashing", "piercing"],
    save: { ability: "con", dc: 15, status: "poisoned" },
    effect: T("envenenado hasta el inicio de tu siguiente turno; mientras lo esté, necesita superar una salvación de Sabiduría CD 15 para cualquier acción que dañe directamente a otra criatura", "poisoned until the start of your next turn; while poisoned this way, it must succeed on a DC 15 Wisdom saving throw to take any action that directly harms another creature"),
    note: T("Impacto: salvación de Constitución CD 15 o envenenado", "On hit: DC 15 Constitution saving throw or poisoned")
  },
  basiliskTongue: {
    minutes: 10, kinds: ["melee", "ammo"],
    save: { ability: "con", dc: 12 },
    effect: T("avanza un nivel de petrificación (1: velocidad a la mitad; 2: apresado; 3: petrificado); repite la salvación al final de cada turno para bajar un nivel", "advances one stage of petrification (1: speed halved; 2: restrained; 3: petrified); it repeats the save at the end of each turn to drop a stage"),
    note: T("Impacto: salvación de Constitución CD 12 o avanza hacia petrificado", "On hit: DC 12 Constitution saving throw or advances toward petrified")
  },
  mudBane: {
    minutes: 10, kinds: ["melee", "ammo"],
    save: { ability: "con", dc: 18, status: "poisoned" },
    effect: T("envenenado durante 1 minuto; si falla por 5 o más, además queda incapacitado por convulsiones (repite la salvación al inicio de cada turno y al recibir daño)", "poisoned for 1 minute; if it fails by 5 or more, it is also incapacitated by convulsions (it repeats the save at the start of each turn and when it takes damage)"),
    note: T("Impacto: salvación de Constitución CD 18 o envenenado", "On hit: DC 18 Constitution saving throw or poisoned")
  },
  naturesCurse: {
    minutes: 10, kinds: ["melee", "ammo"],
    save: { ability: "con", dc: 18, status: "poisoned" },
    effect: T("envenenado durante 1 minuto, con desventaja en todas las salvaciones, velocidad a la mitad y pérdida automática de la concentración al inicio de su turno", "poisoned for 1 minute, with disadvantage on all saving throws, speed halved, and automatically losing concentration at the start of its turn"),
    note: T("Impacto: salvación de Constitución CD 18 o envenenado", "On hit: DC 18 Constitution saving throw or poisoned")
  },
  interrogatorsBaton: {
    minutes: 10, kinds: ["melee", "ammo"],
    note: T("Su daño no cuenta como dañino para terminar el estado hechizado", "Its damage doesn't count as harmful for ending the charmed condition")
  },
  specterflower: {
    minutes: null, kinds: ["melee", "ammo"],
    note: T("Daño completo contra criaturas incorpóreas y espectrales hasta que falles un ataque", "Full damage against incorporeal and spectral creatures until you miss an attack")
  },
  finMoss: {
    permanent: true, kinds: ["melee", "ammo"],
    note: T("Sin penalización bajo el agua", "No penalty underwater")
  },
  merrowTrap: {
    permanent: true, kinds: ["ammo"],
    note: T("La munición no sufre penalización bajo el agua", "The ammunition has no penalty underwater")
  }
});

/** ¿Esta hierba se aplica a un arma o munición (y no se ingiere)? */
export const isHerbCoating = (herbId) => Object.prototype.hasOwnProperty.call(HERB_COATINGS, herbId);
