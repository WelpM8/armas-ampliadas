/**
 * Lo que hacen solas las armas mágicas con nombre propio (Nybor, Forged in Magic y Tome of Heroes). El texto de cada una
 * sigue en `Special.<id>` o `ItemDesc.<id>`; aquí solo va lo que se automatiza. Formato común en `magic-parts.mjs`. Además:
 *
 * - `dmg`: daño que hace siempre, en la propia actividad de ataque: [dados, caras, tipo]. Manda sobre `bonusDamage`.
 * - `types`, `props`, `drop`, `reach`, `magic`: cambian los tipos de daño elegibles, las propiedades, el alcance o el bonificador.
 * - `bonus`: [{ n, … }] al ataque y al daño; `hit`: [{ dice, type, … }] de daño. Condiciones de los dos: `vs`/`notVs` (tipo del
 *   objetivo), `self` (tipo de quien ataca), `thrown`, `object`, `concentrating`, `while` (efecto propio activo; `spend`: se gasta).
 * - `crit`: [dados] que suma un crítico, sin doblarse.
 * - `offer`: [{ on: "hit" | "20" | "kill", act, vs, alive, once, hpMax }]: tarjeta con un botón que usa esa acción contra el objetivo.
 *   `hpMax`: solo si le quedan esos PG o menos (con `after`, contando el golpe).
 * - `riders`: [{ k, on, vs, alive, fx, save, cancel }]: efecto que se pone solo al impactar (o tras fallar la salvación de la tarjeta).
 *   Con `onSelf` lo recibe quien ataca. Un valor «{2d10}» se tira al ponerlo y «{dmg}» es el daño del golpe.
 * - `coverIf`: sin cobertura para la criatura que lleve esa marca (la honda buscadora).
 * - `gain`: gana una carga la primera vez que impacta en cada turno.
 * - `say`: aviso en la tirada de daño (MagicItem.Note).
 */
const FIEND = "opponentActor?.creatureType?.includes('fiend')";
const UNDEAD = "opponentActor?.creatureType?.includes('undead')";
const SPELL = "isSpell || item?.type === 'spell'";
const CHARM = "riderStatuses?.charmed";
const FEAR = "riderStatuses?.frightened";
const SHOVE = "/shove|push|empuj/i.test(`${activity?.name ?? ''} ${item?.name ?? ''}`)";
const AC = (n) => ["raw", "system.attributes.ac.bonus", "add", `+${n}`];
const NO_HEAL = { list: [["di", "healing"]], until: ["turnStartSource"], rounds: 1 };
const LESS_MAX = (dice) => ({ raw: [["system.attributes.hp.tempmax", "add", `-{${dice}}`]] });
const HOLY = ["fiend", "undead"];
const CELERITY = { raw: [["system.attributes.movement.walk", "multiply", "2"], ["system.attributes.ac.bonus", "add", "+2"]], adv: ["save:dex"], until: ["turnStart"], rounds: 1 };

export const MAGIC_WEAPON_FX = Object.freeze({
  /* ---------- Forged in Magic: marciales ---------- */
  "fimr-battle-harness-manticore": { uses: 6, recharge: "1d4", types: ["bludgeoning", "piercing"], acts: [{ k: "tailSpike", type: "attack", on: "action", cost: 1, range: 60, atk: { melee: false }, dmg: [1, 10, "piercing", "@mod + 1"] }] },
  "fimr-seeking-sling": { coverIf: "whisperName", acts: [{ k: "whisperName", type: "utility", on: "bonus", range: 120, fx: { mark: true, target: true } }] },
  "fimr-blade-of-natus": {
    acts: [{ k: "corrodeSoul", type: "save", on: "special", range: 5, save: ["con", 16], dmg: [2, 10, "necrotic"] }, { k: "reapLife", type: "heal", on: "special", temp: "20" },
      { k: "deathServant", type: "summon", on: "special", range: 5, creatures: [["zombie"]] }, { k: "bladeCurse", type: "damage", on: "turnStart", dmg: [3, 10, "necrotic"] }],
    offer: [{ on: "20", act: "corrodeSoul" }, { on: "kill", act: "reapLife" }]
  },
  "fimr-canceri-champion-blade": { acts: [{ k: "bloodPrize", type: "heal", on: "special", temp: "1d10" }], offer: [{ on: "kill", act: "bloodPrize" }] },
  "fimr-capharran-war-glaive": { acts: [{ k: "glaiveGuard", type: "utility", on: "reaction", range: 5, fx: { list: [AC(2)], until: ["isAttacked", "turnStart"], rounds: 1, target: true } }] },
  "fimr-culdari": { dmg: [], hit: [{ dice: "3d6", vs: ["dragon", "ssethric"] }], acts: [{ k: "tombLord", type: "utility", on: "action", range: 120, count: 6, fx: { statuses: ["charmed"], secs: 86400, target: true } }] },
  "fimr-cutlass-buccaneer": { acts: [{ k: "trueNorth", type: "utility", on: "action" }] },
  "fimr-despair": { riders: [{ k: "despair", on: "20", fx: LESS_MAX("2d10") }] },
  "fimr-devil-kings-lash": {
    dmg: [], bonus: [{ n: 1, self: ["fiend", "tiefling"] }], hit: [{ dice: "2d6", type: "fire", self: ["fiend", "tiefling"] }],
    acts: [{ k: "scorchingMist", type: "utility", on: "action", day: 1, fx: { mark: true, secs: 60 } }]
  },
  "fimr-duelists-surprise": { notes: { slt: "miniature" }, acts: [{ k: "shrinkWeapon", type: "utility", on: "bonus" }] },
  "fimr-duelists-surprise-1": { notes: { slt: "miniature" }, acts: [{ k: "shrinkWeapon", type: "utility", on: "bonus" }] },
  "fimr-earthbreaker": {
    uses: 3, recharge: "1d3",
    acts: [{ k: "quakeSlam", type: "save", on: "action", cost: 1, area: ["cone", 30], save: ["dex", 16], fx: { statuses: ["prone", "stunned"], until: ["turnEndSource"], rounds: 1, target: true } },
      { k: "earthAlly", type: "summon", on: "action", cost: 2, range: 30, creatures: [["earthElemental"]] }]
  },
  "fimr-emerald-scale-tail-bracer": { dmg: [[1, 4, "piercing"]], passive: [["when", "check:str", "adv", SHOVE]], notes: { ath: "shove" } },
  "fimr-firecrux-flamberge": {
    dmg: [], acts: [{ k: "igniteBlade", type: "utility", on: "bonus", fx: { mark: true } }, { k: "quench", type: "save", on: "special", range: 5, save: ["con", 15], fx: { statuses: ["dead"], target: true } }],
    hit: [{ dice: "2d6", type: "fire", while: "igniteBlade" }], offer: [{ on: "20", act: "quench", vs: ["elemental"] }]
  },
  "fimr-flail-kihuk-mak": { hit: [{ dice: "2d8", type: "necrotic", vs: ["fiend"] }] },
  "fimr-forestbane": { uses: 1, cast: [["blight", 1, { dc: 16 }]], acts: [{ k: "stolenSap", type: "heal", on: "action", cost: 1, temp: "2d10" }] },
  "fimr-gauilfur": { passive: [["dr", "fire"]] },
  "fimr-geraccios-wondrous-hammer": { acts: [{ k: "heatForge", type: "utility", on: "action" }] },
  "fimr-gladius-of-glory": { uses: 3, recharge: "1d3", cast: [["holyAura", 1]], hit: [{ dice: "1d8", type: "radiant", vs: HOLY }], say: "onlyUnholy" },
  "fimr-gladius-of-light": { hit: [{ dice: "1d10", type: "radiant", vs: ["undead"] }, { dice: "2d10", type: "radiant", vs: ["fiend"] }], say: "onlyUnholyLight" },
  "fimr-gladius-indomitable-gladiator": { types: ["bludgeoning"], notes: { per: "gladiator", itm: "gladiator" } },
  "fimr-grand-gladius-coryan": { passive: [["when", "save:all", "adv", CHARM]], acts: [{ k: "majesty", type: "save", on: "action", day: 1, area: ["radius", 60], save: ["wis", 15], fx: { statuses: ["incapacitated"], secs: 60, target: true } }] },
  "fimr-gravebinder": { bonus: [{ n: 1, vs: ["undead"] }], hit: [{ dice: "1d4", type: "radiant", vs: ["undead"] }], passive: [["dr", "necrotic"], ["when", "save:all", "adv", UNDEAD]] },
  "fimr-greendeath": { acts: [{ k: "greenVenom", type: "save", on: "special", range: 5, save: ["con", 17], dmg: [2, 10, "poison"], onSave: "full", fx: { statuses: ["poisoned"], secs: 60, target: true } }], offer: [{ on: "20", act: "greenVenom" }] },
  "fimr-harmony": { cast: [["thunderwave", "day", { dc: 17 }]] },
  "fimr-hearts-fang": { hit: [{ dice: "3d6", type: "slashing", vs: ["celestial"] }] },
  "fimr-infernal-harvest": { acts: [{ k: "stalkFiend", type: "utility", on: "bonus" }] },
  "fimr-kelisar": {
    crit: [{ dice: "2d8", vs: ["ssethric"] }],
    acts: [{ k: "serpentEater", type: "save", on: "special", range: 5, save: ["con", 15], fx: { statuses: ["dead"], target: true } }, { k: "serpentDread", type: "save", on: "special", area: ["radius", 30], save: ["wis", 15], fx: { statuses: ["frightened"], secs: 60, target: true } }],
    offer: [{ on: "20", act: "serpentEater", vs: ["ssethric"] }]
  },
  "fimr-lance-errant-knight": { acts: [{ k: "mountedGuard", type: "utility", on: "special", fx: { list: [AC(1)] } }] },
  "fimr-lantas-dalo": { hit: [{ dice: "2d6", type: "fire", vs: ["troll"] }], say: "slowHealing" },
  "fimr-lion-of-winter": { cast: [["wallOfIce", "day", { dc: 17 }]] },
  "fimr-mastbreaker": { bonus: [{ n: 2, object: true }], hit: [{ dice: "2d8", type: "force", object: true }], notes: { ath: "batter" } },
  "fimr-moon-blade": { acts: [{ k: "trueShape", type: "save", on: "special", range: 5, save: ["con", 12], fx: { mark: true, secs: 86400, target: true } }], offer: [{ on: "hit", act: "trueShape", vs: ["shapechanger"] }], notes: { sur: "shapeTrack" } },
  "fimr-screaming-sword": { dmg: [], recharge: "1", acts: [{ k: "psiscream", type: "save", on: "bonus", cost: 1, area: ["radius", 15], save: ["wis", 14], dmg: [2, 8, "psychic"], onSave: "half" }], say: "psionicFoe" },
  "fimr-shadow-mother": { dmg: [[1, 10, "necrotic"]], say: "shadowToll" },
  "fimr-sickle-sword-myrantian": { acts: [{ k: "reap", type: "save", on: "special", day: 1, range: 5, save: ["con", 17], fx: { statuses: ["dead"], target: true } }, { k: "myrantianBlood", type: "damage", on: "turnStart", dmg: [3, 10, "necrotic"] }], offer: [{ on: "20", act: "reap" }] },
  "fimr-spear-wind-wave": { passive: [["raw", "system.attributes.movement.swim", "upgrade", "30"]] },
  "fimr-spell-spinner": { acts: [{ k: "interposeBlade", type: "check", on: "reaction", check: ["", 15, "dex"], fx: { adv: ["save:all"], until: ["isSave"], rounds: 1 } }] },
  "fimr-stalwart": { dmg: [[2, 8, "lightning"], [2, 8, "thunder"]] },
  "fimr-sword-soldier-saints": {
    dmg: [], uses: 3, recharge: "1d3", cast: [["spiritGuardians", 1, { on: "action" }]],
    acts: [{ k: "luckyBlessing", type: "utility", on: "reaction", cost: 1, fx: { adv: ["save:all"], until: ["isSave"], rounds: 1 } }]
  },
  "fimr-sword-of-wonder-1": { acts: [{ k: "reshapeSword", type: "utility", on: "bonus" }] },
  "fimr-sword-of-wonder-2": { acts: [{ k: "reshapeSword", type: "utility", on: "bonus" }] },
  "fimr-warhammer-clarity": { uses: 0, dmg: [[2, 8, "radiant"]], passive: [["raw", "flags.dnd5e.jackOfAllTrades", "override", "1"]] },
  "fimr-whip-hussuma": { magic: 1, dmg: [[2, 6, "poison"]], acts: [{ k: "entanglingRope", type: "save", on: "action", day: 1, range: 20, save: ["dex", 15], fx: { statuses: ["restrained"], target: true } }] },
  "fimr-wrath": {
    dmg: [[2, 8, "fire"]],
    acts: [
      { k: "wrathHaste", type: "utility", on: "action", rest: 1, fx: { mark: true, secs: 60 } }, { k: "wrathStrike", type: "attack", on: "bonus", weapon: true, dmg: [2, 8, "fire"] },
      { k: "fireWard", type: "utility", on: "reaction", rest: 1, fx: { list: [["di", "fire"]], secs: 60 } }
    ]
  },
  "fimr-fleshripper": {
    passive: [["raw", "system.skills.itm.bonuses.check", "add", "+2"]],
    riders: [{ k: "devouredFlesh", on: "hit", alive: true, save: ["con", 12], fx: LESS_MAX("dmg") }]
  },
  /* ---------- Forged in Magic: a distancia ---------- */
  "fimr-addertongue": {
    acts: [{ k: "whisperVenom", type: "save", on: "bonus", day: 1, range: 25, save: ["con", 15], dmg: [2, 8, "poison"], onSave: "full", fx: { statuses: ["poisoned"], secs: 60, target: true } }],
    notes: { prf: "didgeridoo" }
  },
  "fimr-althares-gift": { acts: [{ k: "altharesPrayer", type: "utility", on: "action", roll: "1d4 + 1" }] },
  "fimr-bow-five-peoples": {
    acts: [{ k: "lineageArrow", type: "damage", on: "special", range: 150, dmg: [1, 6, ["radiant", "cold", "fire", "acid", "lightning"]] }],
    cast: [["magicCircle", "day"], ["sleetStorm", "day", { dc: 16 }], ["fireball", "day", { dc: 16 }], ["wallOfStone", "day"], ["windWall", "day"]]
  },
  "fimr-silent-death": {
    reach: { value: 320, long: 320 },
    acts: [{ k: "silentBubble", type: "utility", on: "special", area: ["sphere", 30], fx: { statuses: ["deafened"], list: [["di", "thunder"]], secs: 60, target: true } }], offer: [{ on: "hit", act: "silentBubble" }]
  },
  "fimr-silverbow": { acts: [{ k: "frozenBlood", type: "save", on: "special", range: 150, save: ["con", 12], fx: { statuses: ["paralyzed"], until: ["turnEnd"], rounds: 1, target: true } }], offer: [{ on: "hit", act: "frozenBlood", weakTo: "cold" }] },
  "fimr-soulshrieker": { uses: 3, recharge: "1d3", dmg: [[1, 8, "necrotic"]], cast: [["bane", 1, { on: "bonus", dc: 15 }]], acts: [{ k: "milandirsBane", type: "damage", on: "bonus", cost: 1, range: 150, dmg: [2, 6, "necrotic"] }] },
  "fimr-thunderbow": {
    dmg: [], acts: [{ k: "stormArrow", type: "save", on: "bonus", day: 1, range: 150, save: ["str", 16], dmg: [2, 6, "thunder"], onSave: "full", fx: { statuses: ["prone"], target: true } }]
  },
  /* ---------- Forged in Magic: sencillas ---------- */
  "fimr-athame-high-magic": { props: ["foc"], uses: 3, recharge: "1d3", acts: [{ k: "raiseSpell", type: "utility", on: "bonus", cost: 1 }] },
  "fimr-bandoleer-foe-daggers": { hit: [{ dice: "1d6", type: "piercing", vs: ["aberration", "beast", "construct", "goblinoid", "giant", "fiend", "monstrosity", "ssethric"] }] },
  "fimr-beltines-kiss": { acts: [{ k: "lastKiss", type: "save", on: "special", range: 5, save: ["wis", 15], fx: { statuses: ["dead"], target: true } }], offer: [{ on: "hit", act: "lastKiss", vs: ["undead"], hpMax: 25, after: true }] },
  "fimr-clubs-of-deuce": { types: ["bludgeoning", "piercing"], props: ["thr"], reach: { value: 20, long: 40 }, hit: [{ dice: "1d8", type: "fire", offhand: "cold", thrown: true }] },
  "fimr-cradok-durass": { crit: [{ dice: "2d8", type: "bludgeoning" }], acts: [{ k: "breakShield", type: "attack", on: "special", range: 5, dmg: null }] },
  "fimr-dagger-thousand-cuts": { hit: [{ dice: "swarm", thrown: true }] },
  "fimr-demonsbane": { bonus: [{ n: 2, vs: ["fiend"] }], passive: [["when", "save:all", "adv", `(${SPELL}) && ${FIEND}`]] },
  "fimr-doomherald": { hit: [{ dice: "1d8", type: "thunder", thrown: true, notVs: ["giant"] }, { dice: "2d8", type: "thunder", thrown: true, vs: ["giant"] }], acts: [{ k: "seeThroughStone", type: "utility", on: "action", fx: { mark: true, secs: 600 } }] },
  "fimr-fangs-of-vapriss": { acts: [{ k: "viperJavelin", type: "summon", on: "action", day: 1, range: 30, creatures: [["giantPoisonousSnake"]] }] },
  "fimr-forger-of-chains": { drop: ["thr"], props: ["aaWorn"], reach: null, acts: [{ k: "bindSpirit", type: "save", on: "special", range: 5, save: ["cha", 12], fx: { statuses: ["paralyzed"], secs: 604800, target: true } }], offer: [{ on: "hit", act: "bindSpirit", vs: ["celestial", "elemental", "fiend", "undead"] }] },
  "fimr-kurs-tooth": { uses: 1, cast: [["animateDead", 1]], acts: [{ k: "graveTide", type: "save", on: "action", cost: 1, area: ["radius", 60], save: ["wis", 15], fx: { statuses: ["dead"], target: true } }] },
  "fimr-legionspear": { acts: [{ k: "legionStrike", type: "damage", on: "special", range: 20, dmg: [1, 6, "piercing"] }] },
  "fimr-mercy": {
    magic: null, uses: 10, recharge: "1d6 + 4", bonus: [{ n: 2, vs: ["undead"] }], hit: [{ dice: "3d10", type: "radiant", vs: ["undead"] }], say: "onlyUndead",
    cast: [["cureWounds", 1, { scale: true }], ["lesserRestoration", 2], ["massCureWounds", 5], ["regenerate", 10]]
  },
  "fimr-nerothian-assassins-blade": { cast: [["contagion", "day", { on: "special", dc: 14 }]], offer: [{ on: "crit", act: "cast:contagion" }] },
  "fimr-nightfire": {
    dmg: [], types: ["radiant"],
    acts: [{ k: "nightfireStun", type: "save", on: "special", range: 5, save: ["con", 15], fx: { statuses: ["stunned"], until: ["turnEnd"], rounds: 1, target: true } }, { k: "nightfireWave", type: "save", on: "action", day: 1, area: ["cone", 30], save: ["dex", 15], dmg: [6, 8, "radiant"], onSave: "half" }],
    offer: [{ on: "20", act: "nightfireStun" }]
  },
  "fimr-oathmaker": {
    acts: [{ k: "senseTaint", type: "utility", on: "bonus" }, { k: "oathWard", type: "utility", on: "action", day: 1, fx: { raw: [["flags.automated-conditions-5e.grants.attack.disadvantage", "override", FIEND]], list: [["when", "save:all", "adv", `${FIEND} && (${CHARM} || ${FEAR})`]], secs: 60 } }]
  },
  "fimr-pathfinder": { cast: [["findThePath", "day"]], notes: { sur: "track", ins: "track" } },
  "fimr-petrus-kafan": { uses: 5, recharge: "none", destroy: true, hit: [{ dice: "2d8", type: "lightning", vs: ["fiend"] }], acts: [{ k: "banishFiend", type: "save", on: "action", cost: 1, range: 60, save: ["cha", 17], fx: { mark: true, target: true } }] },
  "fimr-shadowsong": { bonus: [{ n: 1, vs: ["fiend"] }] },
  "fimr-sickle-mighty-oak": { cast: [["protectionFromPoison", "day"]] },
  "fimr-torment": { riders: [{ k: "torment", on: "hit", alive: true, fx: LESS_MAX("1d4") }] },
  "fimr-wind-staff": { passive: [["raw", "system.attributes.movement.fly", "upgrade", "30"]], acts: [{ k: "callAir", type: "summon", on: "action", week: 1, range: 120, creatures: [["airElemental"]] }] },

  /* ---------- Nybor ---------- */
  "nyb-imp-sting": {
    cast: [["invisibility", "day"]],
    acts: [{ k: "impVenom", type: "save", on: "special", range: 5, save: ["con", 15], fx: { statuses: ["poisoned"], until: ["turnEndSource"], rounds: 1, target: true } }, { k: "releaseImp", type: "summon", on: "action", day: 1, range: 30, creatures: [["imp"]] }],
    offer: [{ on: "hit", act: "impVenom" }]
  },
  "nyb-nullify": {
    hit: [{ dice: "2d6", type: "bludgeoning", concentrating: true }], offer: [{ on: "hit", act: "spellLock", once: true }],
    acts: [
      { k: "spellLock", type: "save", on: "special", range: 5, save: ["con", 15], fx: { mark: true, until: ["turnEnd"], rounds: 1, target: true } },
      { k: "nullSphere", type: "utility", on: "action", cost: 1, area: ["radius", 10] }, { k: "extendNull", type: "utility", on: "bonus", cost: 1 }
    ]
  },
  "nyb-generals-bow": { cast: [["heroism", 1, { scale: true }]], acts: [{ k: "warLeader", type: "utility", on: "action" }, { k: "commandAttack", type: "utility", on: "reaction", range: 30, fx: { adv: ["attack:all"], until: ["1Attack", "turnEnd"], rounds: 1, target: true } }] },
  "nyb-scourge-phlegethos": { cast: [["hellishRebuke", 1, { on: "reaction", dc: 13, scale: true }]] },
  "nyb-brightcheer": {
    passive: [["raw", "system.attributes.death.roll.mode", "add", "1"], ["when", "save:all", "adv", FEAR]],
    cast: [["hideousLaughter", 1, { dc: 15 }], ["enthrall", 2, { dc: 15 }], ["irresistibleDance", 5, { dc: 15 }], ["suggestion", "day", { dc: 15 }]],
    riders: [{ k: "cheered", on: "crit", onSelf: true, fx: { adv: ["attack:all"], until: ["1Attack", "turnEnd"], rounds: 2 } }]
  },
  "nyb-mindshear": {
    passive: [["adv", "init"]], cast: [["detectThoughts", 0, { dc: 16 }]],
    acts: [{ k: "intrusion", type: "utility", on: "special", cost: 1, range: 5, fx: { mark: true, secs: 60, target: true } }, { k: "devourBrain", type: "utility", on: "special", day: 1, range: 5 }]
  },
  "nyb-deflecting-club": { acts: [{ k: "deflectShot", type: "utility", on: "reaction", roll: "1d4 + max(@abilities.str.mod, @abilities.dex.mod)" }] },
  "nyb-damnation": {
    uses: 5, empty: true, gain: true, riders: [{ k: "profane", on: "hit", fx: NO_HEAL }], cast: [["blight", 3, { dc: 15 }], ["fingerOfDeath", 5, { dc: 15 }]],
    acts: [{ k: "inevitableEnd", type: "utility", on: "reaction", cost: 1, scale: true, range: 30, roll: "1d4" }]
  },
  "nyb-soldiers-rest": { passive: [["ci", "frightened"]], acts: [{ k: "undying", type: "utility", on: "special", cost: 1 }] },
  "nyb-strife": {
    riders: [{ k: "corrosion", on: "hit", fx: { raw: [["flags.midi-qol.OverTime", "override", "turn=end, damageRoll=1d6, damageType=acid, label=Strife"]], until: ["turnEnd"], rounds: 1 } }],
    acts: [{ k: "discord", type: "save", on: "special", cost: 1, range: 5, save: ["int", 13], fx: { mark: true, secs: 60, target: true } }], offer: [{ on: "hit", act: "discord" }]
  },
  "nyb-rising-sun": {
    uses: 3, empty: true, gain: true,
    acts: [{ k: "risingSun", type: "utility", on: "special", cost: 1, scale: true, roll: "1d4" }, { k: "dawnLight", type: "save", on: "action", cost: 3, range: 60, area: ["cylinder", 30], save: ["con", 13], dmg: [4, 10, "radiant"], onSave: "half" }]
  },
  "nyb-longsword-hope": { cast: [["shieldOfFaith", 1, { on: "bonus", scale: true }], ["aid", 2, { scale: true }]] },
  "nyb-haunt": { cast: [["minorIllusion", "day"]], acts: [{ k: "raiseShadow", type: "summon", on: "action", day: 1, range: 30, creatures: [["shadow"]] }] },
  "nyb-rapier-haste": { acts: [{ k: "celerity", type: "utility", on: "special", cost: 1, fx: CELERITY }] },
  "nyb-nycaloth-claw": { acts: [{ k: "bleedWound", type: "utility", on: "bonus", range: 5, fx: { raw: [["flags.midi-qol.OverTime", "override", "turn=start, damageRoll=1d4, damageType=necrotic, saveAbility=con, saveDC=13, damageBeforeSave=true, label=Nycaloth"]], target: true } }], offer: [{ on: "hit", act: "bleedWound" }] },
  "nyb-petrifying-whip": { acts: [{ k: "petrifyingLash", type: "save", on: "special", range: 10, save: ["con", 13], fx: { statuses: ["restrained"], secs: 60, target: true } }], offer: [{ on: "20", act: "petrifyingLash" }] },
  "nyb-polymorph-greatclub": {
    acts: [{ k: "howl", type: "utility", on: "action" }, { k: "newShape", type: "save", on: "special", range: 5, save: ["wis", 13], fx: { mark: true, secs: 60, target: true } }, { k: "shapeRoll", type: "utility", on: "special", roll: "1d8" }],
    offer: [{ on: "20", act: "newShape" }]
  },
  "nyb-phaseblade": {
    uses: 5, empty: true, gain: true, cast: [["resilientSphere", 3, { dc: 15 }]],
    acts: [
      { k: "phaseStep", type: "utility", on: "special" }, { k: "swiftStrike", type: "attack", on: "bonus", weapon: true }, { k: "indomitable", type: "utility", on: "reaction", cost: 1, scale: true, roll: "1d4" },
      { k: "steelStorm", type: "attack", on: "action", cost: 5, range: 30, count: 5, atk: { spell: true, flat: true, bonus: 7 }, dmg: [6, 10, "force"] }
    ]
  },
  "nyb-war-mages-blade": { hit: [{ dice: "1d6", type: "force", while: "arcaneCharge", spend: true }], onSpell: "arcaneCharge" },
  "nyb-keen-flail-luck": { acts: [{ k: "luck", type: "utility", on: "special", cost: 1, roll: "1d20" }] },
  "nyb-sacred-mace": { cast: [["divineFavor", 1, { on: "bonus" }]] },
  "nyb-thunderous-maul": { cast: [["thunderwave", 1, { dc: 15, scale: true }], ["shatter", 2, { dc: 15, scale: true }]], acts: [{ k: "thunderStep", type: "save", on: "action", cost: 3, area: ["radius", 10], save: ["con", 15], dmg: [3, 10, "thunder"], onSave: "half" }] },
  "nyb-devils-night": { passive: [["raw", "system.attributes.senses.darkvision", "upgrade", "60"]], cast: [["darkness", 2]], acts: [{ k: "hadarsArms", type: "save", on: "action", cost: 1, area: ["radius", 10], save: ["str", "spell"], dmg: [2, 6, "necrotic"], onSave: "half" }] },
  "nyb-duergars-war-pick": { cast: [["majorImage", 1, { dc: 15 }], ["mislead", 2, { dc: 15 }]] },
  "nyb-siegebreaker": { hit: [{ dice: "2d6", type: "bludgeoning", object: true }], acts: [{ k: "impetuous", type: "damage", on: "special", range: 5, dmg: [2, 6, "bludgeoning"] }] },
  "nyb-whisper": {
    cast: [["message", "day"]],
    acts: [
      { k: "ambushShot", type: "damage", on: "special", range: 30, dmg: [2, 6, "piercing"] }, { k: "serpentVenom", type: "save", on: "special", cost: 1, range: 30, save: ["con", 11], dmg: [3, 6, "poison"], onSave: "half" },
      { k: "drowPoison", type: "save", on: "special", cost: 2, range: 30, save: ["con", 13], fx: { statuses: ["poisoned"], secs: 3600, target: true } }, { k: "wyvernPoison", type: "save", on: "special", cost: 3, range: 30, save: ["con", 15], dmg: [7, 6, "poison"], onSave: "half" }
    ]
  },
  "nyb-snowstorm": {
    riders: [{ k: "freezing", on: "hit", fx: { raw: [["system.attributes.movement.bonus", "add", "-10"]], until: ["turnStartSource"], rounds: 1 } }],
    acts: [{ k: "gust", type: "save", on: "action", day: 1, range: 30, save: ["str", "spell"] }, { k: "arrowSwarm", type: "attack", on: "action", day: 1, weapon: true, count: 6 }]
  },
  "nyb-false-shot": {
    cast: [["minorIllusion", "day"], ["mirrorImage", "day"]], riders: [{ k: "mocking", on: "hit", fx: { dis: ["attack:all"], until: ["1Attack", "turnEnd"], rounds: 1 } }],
    acts: [{ k: "feint", type: "check", on: "bonus", range: 30, check: ["dec", 10] }]
  },
  "nyb-godsend": { acts: [{ k: "blindingLight", type: "save", on: "special", range: 80, save: ["con", 13], dmg: [2, 8, "radiant"], onSave: "half", fx: { statuses: ["blinded"], until: ["turnEnd"], rounds: 1, target: true } }], offer: [{ on: "20", act: "blindingLight" }] },
  "nyb-grudgebearer": { acts: [{ k: "avenge", type: "damage", on: "special", range: 10, dmg: [2, 6, "slashing"] }, { k: "riposte", type: "attack", on: "reaction", weapon: true }] },
  "nyb-nybor": {
    cast: [["holdPerson", "day", { dc: 17 }]], acts: [{ k: "releaseSpell", type: "utility", on: "special", range: 5 }, { k: "soulTheft", type: "save", on: "special", day: 1, range: 5, save: ["con", 15], fx: { statuses: ["dead"], target: true } }],
    offer: [{ on: "20", act: "soulTheft", hpMax: 99, notVs: ["construct", "undead"] }]
  },
  "nyb-executioners-axe": { cast: [["thaumaturgy", "day"]] },

  /* ---------- Tome of Heroes ---------- */
  "toh-stormheart-bow": {
    uses: 5, recharge: "1d4 + 1",
    acts: [{ k: "iceShards", type: "damage", on: "special", cost: 3, range: 150, count: 3, dmg: [1, 6, "cold"] }, { k: "thunderArrow", type: "save", on: "special", cost: 2, range: 150, area: ["sphere", 15], save: ["con", 15], dmg: [2, 6, "thunder"], onSave: "half" }]
  },
  "toh-ninefold-swarmdagger": { uses: 6, acts: [{ k: "phantomDagger", type: "attack", on: "bonus", cost: 1, range: 30, atk: { melee: false }, dmg: [1, 4, "force"] }] },
  "toh-axe-of-many-strikes": { acts: [{ k: "storeStrike", type: "utility", on: "special" }, { k: "axeBurst", type: "damage", on: "special", roll: "", dmg: [2, 6, "force"] }] },
  "toh-momentblade": { acts: [{ k: "timeSkip", type: "utility", on: "special", range: 5, fx: { mark: true, until: ["turnEndSource"], rounds: 1, target: true } }], offer: [{ on: "20", act: "timeSkip" }] },
  /* ---------- Talleres de Gond ---------- */
  "gond-old-reliable": { acts: [{ k: "seventhBullet", type: "utility", on: "bonus", day: 1, fx: { mark: true, adv: ["attack:all"], until: ["turnEnd"], rounds: 1 } }], hit: [{ dice: "2d8", type: "radiant", while: "seventhBullet", spend: true }] },
  "gond-lady-patience": { acts: [{ k: "heldBreath", type: "utility", on: "bonus", day: 1, fx: { mark: true, adv: ["attack:all"], until: ["turnEnd"], rounds: 1 } }], hit: [{ dice: "2d10", type: "piercing", while: "heldBreath", spend: true }] },
  "gond-last-word": { acts: [{ k: "hammerBlow", type: "save", on: "action", day: 1, area: ["cone", 30], save: ["con", 15], dmg: [6, 8, "thunder"], onSave: "half", fx: { statuses: ["prone"], target: true } }] },
  "gond-mezro-requiem": { hit: [{ dice: "1d8", type: "radiant", vs: ["undead"] }], passive: [["when", "save:all", "adv", `(${FEAR}) && (${UNDEAD})`]] },
  "gond-dendars-tongue": { dmg: [[1, 6, "poison"]], acts: [{ k: "nightmare", type: "save", on: "special", day: 1, range: 90, save: ["wis", 15], fx: { statuses: ["frightened"], secs: 60, target: true } }], offer: [{ on: "hit", act: "nightmare" }] },
  "gond-flame-peak": { passive: [["dr", "fire"]], acts: [{ k: "eruption", type: "save", on: "action", day: 1, area: ["line", 60, 5], save: ["dex", 16], dmg: [8, 6, "fire"], onSave: "half" }] },
  "toh-javelin-of-teleportation": { acts: [{ k: "banishStep", type: "save", on: "special", day: 1, range: 30, save: ["wis", 13] }], offer: [{ on: "hit", act: "banishStep" }] }
});

/** Armas mágicas cuyo texto no se puede (o no conviene) automatizar: luces de aviso, normas de la mesa o rasgos de clase. */
export const WEAPON_TEXT_ONLY = Object.freeze({
  "fimr-sea-rover": "table", "nyb-watchers-trident": "table", "toh-cestus-1": "bonus", "toh-deepstone-cestus": "class", "toh-giantstrike-cestus": "class"
});
