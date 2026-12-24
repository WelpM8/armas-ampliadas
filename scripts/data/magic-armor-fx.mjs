/**
 * Lo que hacen solas las armaduras y los escudos mágicos con nombre propio (Nybor y Forged in Magic). El texto de cada
 * pieza sigue en `ItemDesc.<id>`; aquí solo va lo que se automatiza, y `magic-armor.mjs` lo convierte en efectos y actividades.
 *
 * - `enchants`: encantamientos de la forja que la pieza trae de fábrica (los lee el motor con `enchantsOf`).
 * - `passive`: efecto mientras está puesta y sintonizada. Cada elemento: ["dr"|"di"|"dv"|"ci", tipo], ["adv"|"dis", tirada]
 *   (ver `rollMode`), ["when", tirada, "adv"|"dis", condición de AC5E] o ["raw", clave, modo, valor].
 * - `cast`: conjuros del SRD: [conjuro, cargas (0 = sin gasto; "day" = una vez al amanecer), { dc, on, scale, ability, hide }].
 * - `acts`: acciones propias: { k (nombre en MagicArmor.Act), type, on, cost, save, dmg, onSave, area, range, fx, … }.
 * - `notes`: avisos en la tirada de una habilidad: { ath: "climb" } → MagicArmor.Note.climb.
 * - `recharge`: cargas que recupera al amanecer, si no son todas (como dice su texto).
 * - `pool`: false si la pieza no gasta cargas del objeto (sus acciones llevan la cuenta por separado).
 * - `proficient`: 1 si se es competente con ella aunque el personaje no lo sea.
 */
const FIEND = "opponentActor?.creatureType?.includes('fiend')";
const SPELL = "isSpell || item?.type === 'spell'";
const DARK = "rollingActor.lightLevel?.dim || rollingActor.lightLevel?.darkness";
const SHOVE = "/shove|push|prone|knock|empuj|derrib/i.test(`${activity?.name ?? ''} ${item?.name ?? ''}`)";
const SWIM = "/swim|nadar|nado/i.test(activity?.name ?? '')";
const CLIMB = "/climb|trep/i.test(activity?.name ?? '')";
const BPS = [["dr", "bludgeoning"], ["dr", "piercing"], ["dr", "slashing"], ["raw", "system.traits.dr.bypasses", "add", "mgc"]];
const AC = (n) => ["raw", "system.attributes.ac.bonus", "add", `+${n}`];
const FOOTING = [["when", "check:str", "adv", SHOVE], ["when", "save:str", "adv", SHOVE], ["when", "save:dex", "adv", SHOVE]];

/** Conjuros del SRD (compendios de dnd5e): las reglas de 2014 primero; dos que el SRD 5.1 no trae, de las de 2024. */
export const SRD_SPELLS = Object.freeze({
  aid: ["Opwh2PdX4runSBlm", 2], alterSelf: ["8RTDOt80u8aBv9qx", 2], augury: ["4v2H3hHb3Ph9XLNd", 2], bless: ["8dzaICjGy6mTUaUr", 1],
  blink: ["GSvLWcdCZLQkilXT", 3], chromaticOrb: ["phbsplChromaticO", 1, "spells24"], disguiseSelf: ["A3q2gTNqG6fvNGrv", 1],
  dispelMagic: ["15Fa6q1nH27XfbR8", 3], divineFavor: ["8MICCMeOXT3aJUy9", 1], dragonsBreath: ["phbsplDragonsBre", 2, "spells24"],
  enhanceAbility: ["9eOZDBImVKxbeOyZ", 2], faerieFire: ["nqBDWkVOfcGZt4YU", 1], falseLife: ["7e3QXF10hLNDEdr6", 1], fly: ["yfbK8gZqESlaoY5t", 3],
  fogCloud: ["IBJmWjzbQGu7M4UX", 1], guardianOfFaith: ["TgHsuhNasPbhu8MO", 4], invisibility: ["1N8dDMMgZ1h1YJ3B", 2], jump: ["ZrTc23tToJ0JpH2h", 1],
  lesserRestoration: ["F0GsG0SJzsIOacwV", 2], longstrider: ["B0pnIcc52O6G8hi8", 1], majorImage: ["nslx2nT3p4lNkmdp", 3], message: ["icZokbgV1jIMpNCv", 0],
  minorIllusion: ["oIzA2MEHwxhtQneU", 0], mirrorImage: ["X4c8xCkmF8U9HUMz", 2], mislead: ["MBMaQLwoy05qzMJ3", 5], mistyStep: ["wqfAVANuQonNBgnL", 2],
  passWithoutTrace: ["pRMvmknwLf2tdMTj", 2], prayerOfHealing: ["MOEmz9N0j0QPkKEE", 2], seeInvisibility: ["DQzlB5Y3k791W5bH", 2],
  seeming: ["mbFw57uyfLkyiw5k", 5], shatter: ["wJKpSvSTbSkTjqyb", 2], speakWithAnimals: ["aL1F8fvYLtNzUbKu", 1], thunderwave: ["WTbOQBsarsL1LuXJ", 1],
  wallOfStone: ["NmoRmM1mhuM3pqnY", 5], waterWalk: ["YBda6nLKjxdT1LbS", 3], windWall: ["ew6GA8dJy2spQmFW", 3]
});
/** Criaturas del SRD en las que transforman algunas piezas. */
export const SRD_FORMS = Object.freeze({
  cockatrice: "EpYl7qifM5pq6W6B", gorgon: "nZthq6WHLhcdu3te", giantShark: "MWlwLlKXh8jUUxOL", bulette: "1ES45ODWg3pCrkzv"
});

export const MAGIC_ARMOR_FX = Object.freeze({
  /* ---------- Nybor: ligeras ---------- */
  "nyb-battlemages-armor": {
    acts: [
      { k: "erudite", type: "utility", on: "special", day: 1, fx: { adv: ["skill:arc", "skill:his", "skill:nat", "skill:rel"], until: ["isSkill"], secs: 60 } },
      { k: "contingency", type: "utility", on: "special", day: 1 }
    ]
  },
  "nyb-doppelganger-leather": { cast: [["minorIllusion", "day"], ["disguiseSelf", 1], ["alterSelf", 2]] },
  "nyb-elusive-armor": { acts: [{ k: "glamour", type: "utility", on: "bonus" }], cast: [["fogCloud", 1], ["passWithoutTrace", 2]] },
  "nyb-feyguard": { passive: [["adv", "init"], ["ci", "charmed"]], cast: [["faerieFire", 1, { dc: 15 }], ["blink", 2], ["seeming", 5, { dc: 15 }]] },
  "nyb-leather-invisibility": {
    acts: [
      { k: "spectacle", type: "utility", on: "action" },
      { k: "invisible", type: "utility", on: "action", day: 1, fx: { statuses: ["invisible"], until: ["1Attack", "1Spell"], secs: 60 } }
    ]
  },
  "nyb-shadowtop-leather": {
    enchants: [{ key: "shadowtop", tier: "uncommon" }], cast: [["message", "day"]],
    passive: [["when", "check:str", "adv", DARK], ["when", "check:dex", "adv", DARK], ["when", "save:str", "adv", DARK], ["when", "save:dex", "adv", DARK]]
  },
  /* ---------- Nybor: medias ---------- */
  "nyb-any-armor": { acts: [{ k: "reshape", type: "utility", on: "bonus" }], cast: [["jump", 1, { self: true }], ["longstrider", 1, { self: true }], ["enhanceAbility", 2, { self: true }]] },
  "nyb-birds-cage": {
    passive: [["dv", "bludgeoning"]],
    acts: [{ k: "wings", type: "utility", on: "action", day: 1, fx: { raw: [["system.attributes.movement.fly", "upgrade", "60"]], secs: 600 } }]
  },
  "nyb-constructs-armor": { enchants: [{ key: "adamantine", tier: "uncommon" }], passive: [["dr", "force"]] },
  "nyb-half-plate-empathy": {
    enchants: [{ key: "cursedMagnet" }],
    acts: [{ k: "empathy", type: "save", on: "bonus", day: 1, range: 30, save: ["con", 13] }]
  },
  "nyb-ghostscale": {
    passive: [["dr", "necrotic"]],
    acts: [{ k: "spectral", type: "utility", on: "bonus", cost: 1, fx: { list: BPS, until: ["turnEnd"], rounds: 1 } }]
  },
  "nyb-gnomish-chain": {
    passive: [["when", "save:wis", "adv", SPELL], ["when", "save:int", "adv", SPELL], ["when", "save:cha", "adv", SPELL],
      ...["wis", "int", "cha"].map(a => ["raw", `flags.midi-qol.semiSuperSaver.${a}`, "override", "item?.type === 'spell' || item?.properties?.mgc"])],
    cast: [["dispelMagic", 1, { on: "bonus", ability: "con" }]]
  },
  "nyb-illithids-crest": { passive: [["dr", "psychic"]], cast: [["majorImage", 1, { dc: 15 }], ["mislead", 2]] },
  "nyb-quicksilver-cuirass": {
    proficient: 1,
    acts: [
      { k: "charm", type: "utility", on: "action", day: 1 },
      { k: "celerity", type: "utility", on: "special", cost: 1, fx: { raw: [["system.attributes.movement.walk", "multiply", "2"], ["system.attributes.ac.bonus", "add", "+2"]], adv: ["save:dex"], until: ["turnStart"], rounds: 1 } }
    ]
  },
  "nyb-scale-mail-gorgon": {
    enchants: [{ key: "cursedBerserk" }],
    acts: [{ k: "cockatrice", type: "transform", on: "action", cost: 1, forms: ["cockatrice"] }, { k: "gorgon", type: "transform", on: "action", cost: 3, forms: ["gorgon"] }]
  },
  "nyb-scorn": {
    enchants: [{ key: "skirmisher", tier: "uncommon" }],
    acts: [{ k: "scorn", type: "save", on: "reaction", range: 5, save: ["wis", 13], dmg: [1, 6, "psychic"], onSave: "none", fx: { dis: ["attack:all"], until: ["1Attack", "turnEnd"], rounds: 1, target: true } }]
  },
  "nyb-solars-half-plate": { passive: [["dr", "radiant"]], cast: [["divineFavor", 1, { on: "bonus" }], ["guardianOfFaith", 4, { dc: 15 }]] },
  "nyb-trolls-hide": {
    enchants: [{ key: "troll", tier: "uncommon" }],
    acts: [{ k: "odor", type: "utility", on: "bonus" }, { k: "regrow", type: "heal", on: "turnStart", temp: "5" }]
  },
  /* ---------- Nybor: pesadas ---------- */
  "nyb-abyssal-plate": {
    passive: [["when", "attack:all", "dis", FIEND], ["when", "save:all", "dis", FIEND]],
    acts: [
      { k: "balorHeat", type: "utility", on: "bonus", fx: { mark: true } },
      { k: "balorBurn", type: "damage", on: "special", range: 5, dmg: [1, 6, "fire"] },
      { k: "balorDeath", type: "save", on: "special", area: ["radius", 10], save: ["dex", 15], dmg: [8, 6, "fire"], onSave: "half" }
    ]
  },
  "nyb-darksteel-ring-mail": {
    enchants: [{ key: "darksteel", tier: "uncommon" }],
    passive: ["str", "con", "dex"].map(a => ["raw", `flags.midi-qol.semiSuperSaver.${a}`, "override", "item?.type === 'spell' || item?.properties?.mgc"])
  },
  "nyb-djinnis-plate": { passive: [["dr", "thunder"]], cast: [["thunderwave", 1, { dc: 13, scale: true }], ["shatter", 2, { dc: 13, scale: true }]] },
  "nyb-dragonscale-plate": {
    enchants: [{ key: "dragonscale", tier: "rare" }],
    cast: [["chromaticOrb", 1, { scale: true }], ["dragonsBreath", 2, { on: "bonus", scale: true }], ["fly", 3, { scale: true }]]
  },
  "nyb-golems-stone-splint": {
    enchants: [{ key: "cursedSluggish" }], passive: [["dis", "init"]],
    acts: [
      { k: "golemSlow", type: "save", on: "special", range: 5, save: ["wis", 15], fx: { raw: [["system.attributes.movement.walk", "multiply", "0.5"]], until: ["turnEnd"], rounds: 1, target: true } },
      { k: "petrify", type: "utility", on: "bonus", fx: { statuses: ["petrified"], until: ["turnStart"], rounds: 1 } }
    ]
  },
  "nyb-magnetic-chain-mail": { acts: [{ k: "compass", type: "utility", on: "action" }, { k: "magnet", type: "check", on: "reaction", range: 5, check: ["ath", 13] }] },
  "nyb-plate-savior": {
    acts: [
      { k: "unicorn", type: "utility", on: "bonus", range: 30, fx: { list: [AC(2)], until: ["turnEnd"], rounds: 1, target: true } },
      { k: "swap", type: "utility", on: "reaction", cost: 1, range: 30 },
      { k: "unbroken", type: "utility", on: "special", fx: { raw: [["system.traits.di.value", "add", "ALL"]], until: ["turnStart"], rounds: 1 } }
    ]
  },
  "nyb-rearguards-chain": { acts: [{ k: "undying", type: "utility", on: "special", day: 1 }] },
  "nyb-spellplate": { acts: [{ k: "returnSpell", type: "utility", on: "special", day: 1, fx: { adv: ["save:all"], until: ["isSave"], rounds: 1 } }] },
  "nyb-splint-shark": { passive: [["when", "skill:ath", "adv", SWIM]], notes: { ath: "swim" }, acts: [{ k: "sharkForm", type: "transform", on: "action", day: 1, forms: ["giantShark", "bulette"] }] },
  /* ---------- Nybor: escudos ---------- */
  "nyb-bulls-eye": { acts: [{ k: "drawAttack", type: "utility", on: "reaction", range: 5 }, { k: "doom", type: "utility", on: "special", day: 1 }] },
  "nyb-legion-steady-shield": { passive: FOOTING, notes: { ath: "footing", acr: "footing" } },
  "nyb-mirror-shield": { cast: [["mirrorImage", "day"]], acts: [{ k: "reflect", type: "utility", on: "special", day: 1 }] },
  "nyb-protective-shield": { acts: [{ k: "beacon", type: "utility", on: "bonus" }, { k: "protect", type: "utility", on: "reaction", range: 5 }] },
  "nyb-third-eye-shield": { passive: [["adv", "skill:prc"]], acts: [{ k: "animate", type: "utility", on: "bonus", day: 1, fx: { mark: true, secs: 60 } }] },

  /* ---------- Forged in Magic: armaduras ---------- */
  "fimr-aegis-crusader": {
    recharge: "1",
    cast: ["seeInvisibility", "mistyStep", "prayerOfHealing", "invisibility", "aid", "bless", "augury", "lesserRestoration"].map(s => [s, 1, { on: "action", hide: true }])
      .concat([["falseLife", 1, { on: "action", hide: true, level: 2 }]])
  },
  "fimr-armor-illiirs-light": { acts: [{ k: "sunlight", type: "utility", on: "action", day: 1, fx: { mark: true, secs: 60 } }] },
  "fimr-battledress-mercenary": { notes: { per: "captain" } },
  "fimr-corselet-duelist": { acts: [{ k: "parry", type: "utility", on: "reaction", fx: { list: [AC(1)], until: ["isAttacked", "turnStart"], rounds: 1 } }] },
  "fimr-cuirass-hussar": {
    recharge: "1d3",
    acts: [
      { k: "mountSpeed", type: "utility", on: "bonus", cost: 1, range: 5, fx: { raw: [["system.attributes.movement.walk", "add", "+20"]], rounds: 1, until: ["turnEnd"], target: true } },
      { k: "mountJump", type: "utility", on: "bonus", cost: 1, range: 5 }
    ]
  },
  "fimr-hide-of-the-beast": { notes: { itm: "rage" }, acts: [{ k: "wildShape", type: "utility", on: "action", day: 1 }] },
  "fimr-horsehair-cuirass": { cast: [["speakWithAnimals", 0]] },
  "fimr-marines-brigandine": { recharge: "1d3", cast: [["waterWalk", 1]] },
  "fimr-minstrels-mail": { acts: [{ k: "inspiration", type: "utility", on: "bonus", range: 60, rest: 1 }] },
  "fimr-roofwalkers-hauberk": { passive: [["when", "skill:ath", "adv", CLIMB]], notes: { ath: "climb" } },
  "fimr-tourney-armor": { pool: false, passive: [["adv", "skill:prf"]] },
  "fimr-khitani-rune-robe": { acts: [{ k: "chargeRobe", type: "utility", on: "action", slot: true }] },
  /* ---------- Forged in Magic: escudos ---------- */
  "fimr-cradok-morket": { recharge: "1d3", passive: FOOTING, notes: { ath: "footing", acr: "footing" }, cast: [["wallOfStone", 1, { dc: 17 }]] },
  "fimr-gillicar-shield": { passive: [["when", "skill:ath", "adv", SWIM]], notes: { ath: "swim", ste: "flotsam" } },
  "fimr-scale-fire-dragon": { recharge: "1d3", acts: [{ k: "shieldAlly", type: "utility", on: "reaction", cost: 1, range: 30, fx: { list: [AC(4)], until: ["turnStart"], rounds: 1, target: true } }] },
  "fimr-scutum-burnished-steel": { acts: [{ k: "blindingLight", type: "save", on: "action", day: 1, area: ["radius", 20], save: ["dex", 15], fx: { statuses: ["blinded"], rounds: 4, target: true } }] },
  "fimr-shield-defender": { recharge: "1d4 + 1", acts: [{ k: "stormRetort", type: "save", on: "reaction", cost: 1, range: 60, save: ["con", 15], dmg: [3, 6, "lightning"], onSave: "half" }] },
  "fimr-shield-ujchki": { recharge: "1", cast: [["windWall", 1, { dc: 14 }]], acts: [{ k: "controlWinds", type: "utility", on: "action", cost: 1 }, { k: "healBird", type: "heal", on: "action", cost: 1, range: 5, heal: [3, 10] }] },
  "fimr-viperfang-shield": {
    passive: [["di", "poison"], ["ci", "poisoned"]],
    acts: [{ k: "vipers", type: "save", on: "action", day: 1, area: ["cone", 15], save: ["con", 15], dmg: [4, 6, "poison"], onSave: "half", fx: { statuses: ["poisoned"], rounds: 4, target: true } }]
  }
});
