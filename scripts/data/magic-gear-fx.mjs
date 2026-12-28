/**
 * Lo que hacen solos los objetos maravillosos con nombre propio (Nybor, Forged in Magic y Tome of Heroes). El texto de cada
 * uno sigue en `Gear.<id>`; aquí solo va lo que se automatiza. Formato común en `magic-parts.mjs`. Además:
 *
 * - `bare`: efecto solo sin armadura ni escudo; `unarmored`: solo sin armadura (los pone y quita el motor al equiparse).
 * - `fists`: golpes sin armas: { bonus, dice: [dados, tipo], type, magic, while } o `byLevel`: [[nivel, bonificador, veneno]].
 * - `onSpell`: { k, min, fx }: efecto al lanzar un conjuro de nivel `min` o más.
 * - `notes`: aviso en la tirada de una habilidad (MagicItem.Note).
 * - `props`: propiedades que gana («foc»: sirve de canalizador).
 */
import { VOLO_FX } from "./volo-goods.mjs";

const SPELL = "isSpell || item?.type === 'spell'";
const CHARM = "riderStatuses?.charmed", FEAR = "riderStatuses?.frightened", SLEEP = "riderStatuses?.unconscious";
const POISON = "riderStatuses?.poisoned || damageTypes?.poison || item?.type?.value === 'poison'";
const FIRE = "damageTypes?.fire";
const DRAIN = "/divin|scry|detect|escudriñ|adivin/i.test(`${activity?.name ?? ''} ${item?.name ?? ''}`)";
const GRAPPLE = "/grapple|escape|agarr|presa|zafar/i.test(`${activity?.name ?? ''} ${item?.name ?? ''}`)";
const S = (...ids) => ids.map(id => ["adv", `skill:${id}`]);
const raw = (key, type, value) => ["raw", key, type, String(value)];
const AC = (n) => raw("system.attributes.ac.bonus", "add", `+${n}`);
const SAVES = (n) => raw("system.bonuses.abilities.save", "add", `+${n}`);
const PASSIVE_PRC = raw("system.skills.prc.bonuses.passive", "add", "+5");
const SPEED = (kind, n, type = "upgrade") => raw(`system.attributes.movement.${kind}`, type, n);
const DARKVISION = raw("system.attributes.senses.darkvision", "upgrade", "60");
const BPS = [["dr", "bludgeoning"], ["dr", "piercing"], ["dr", "slashing"], raw("system.traits.dr.bypasses", "add", "mgc")];
const PROF = (sk) => raw(`system.skills.${sk}.value`, "upgrade", "1");
const MELEE = (n) => ["system.bonuses.mwak.damage", "add", `+${n}`];
const ALL_ATTACK = (n) => ["mwak", "rwak", "msak", "rsak"].map(k => [`system.bonuses.${k}.damage`, "add", `+${n}`]);
const ADV_SAVE = { adv: ["save:all"], until: ["isSave"], rounds: 1 };
const FOCUS = ["foc"];
const CELERITY = { raw: [["system.attributes.movement.walk", "multiply", "2"], ["system.attributes.ac.bonus", "add", "+2"]], adv: ["save:dex"], until: ["turnStart"], rounds: 1 };
/** Bonificador de la Daga de Yig según el nivel del anfitrión. */
const YIG = "floor((@details.level - 1) / 5)";
/** Golpe con un bastón o una vara que el libro deja usar de arma. */
const strike = (k, n, dmg, extra = []) => ({ k, type: "attack", on: "action", range: 5, atk: { bonus: n }, dmg: [[...dmg, n ? `@mod + ${n}` : "@mod"], ...extra] });
const STAFF = (n, extra) => strike("staffStrike", n, [1, 6, "bludgeoning"], extra);
const frighten = (k, dc, radius, opt = {}) => ({ k, type: "save", on: "action", area: ["radius", radius], save: ["wis", dc], fx: { statuses: ["frightened"], until: ["turnEnd"], rounds: 1, target: true }, ...opt });

export const MAGIC_GEAR_FX = Object.freeze({
  /* ---------- Forged in Magic ---------- */
  "fimr-fan-courtesan": { uses: 3, recharge: "1d3", passive: S("ins", "dec"), cast: [["charmPerson", 1], ["disguiseSelf", 1], ["suggestion", 1]] },
  "fimr-fan-voice-throwing": { uses: 6, recharge: "1d4 + 1", acts: [{ k: "throwVoice", type: "save", on: "bonus", cost: 1, range: 30, save: ["wis", 18] }] },
  "fimr-needle-mending": { cast: [["mending", 0]], acts: [{ k: "stitchWounds", type: "heal", on: "special", day: 1, range: 5, heal: [2, 8] }] },
  "fimr-fins-yarris": { passive: [SPEED("swim", 60)], cast: [["speakWithAnimals", 0]] },
  "fimr-saraphs-spanning-rug": { acts: [{ k: "spanRug", type: "utility", on: "action" }] },
  "fimr-beltines-blessed-relief": { passive: [raw("system.attributes.death.roll.mode", "add", "1")] },
  "fimr-titan-bone-altar": { acts: [{ k: "altarCall", type: "save", on: "special", save: ["cha", 18], range: 60, fx: { statuses: ["charmed"], target: true } }], cast: [["animateDead", 0], ["createUndead", 0]] },
  "fimr-amulet-belisardas-fury": { uses: 3, recharge: "1d3", acts: [{ k: "divineFrenzy", type: "utility", on: "action", cost: 1, fx: { raw: [MELEE("1d4")], adv: ["check:str"], secs: 60 } }] },
  "fimr-amulet-tatlakli": { cast: [["regenerate", 0]], acts: [{ k: "detachPart", type: "utility", on: "action" }] },
  "fimr-amulet-vigilance": { passive: [PASSIVE_PRC, ...S("prc")], acts: [{ k: "neverSurprised", type: "utility", on: "special", day: 1 }] },
  "fimr-amulet-illiirs-brilliance": { uses: 3, recharge: "1d3", props: FOCUS, cast: [["daylight", 1]], acts: [{ k: "candleGlow", type: "utility", on: "special" }] },
  "fimr-zephyr-ring-sky-knights": { notes: { ani: "flyingMount" }, acts: [{ k: "softFall", type: "utility", on: "special" }] },
  "fimr-ring-spirits-warning": { passive: [PASSIVE_PRC] },
  "fimr-ring-grace": { passive: [SPEED("walk", "+10", "add"), ...S("acr")] },
  "fimr-ring-niers-flame": { uses: 3, recharge: "1", acts: [{ k: "burnArrows", type: "utility", on: "reaction", cost: 1, fx: { mark: true, until: ["turnStart"], rounds: 1 } }] },
  "fimr-ring-stolen-mind": { notes: { dec: "stolenMind" }, acts: [{ k: "stealMind", type: "utility", on: "reaction", range: 10 }] },
  "fimr-ring-shocking-palm": {
    fists: { dice: ["2d4", "lightning"], while: "shockingPalm" },
    acts: [{ k: "shockingPalm", type: "utility", on: "bonus", fx: { mark: true, until: ["1Hit"], secs: 60 } }, { k: "palmDischarge", type: "damage", on: "special", range: 5, dmg: [1, 6, "lightning"], fx: { mark: true, until: ["turnStart"], rounds: 1, target: true } }]
  },
  "fimr-ring-master-thievery": { uses: 6, recharge: "1d4 + 1", passive: [raw("system.attributes.senses.darkvision", "upgrade", "20")], cast: [["invisibility", 2, { self: true }], ["knock", 2]], acts: [{ k: "nimbleFingers", type: "utility", on: "bonus", cost: 1, fx: { adv: ["check:dex"], secs: 60 } }] },
  "fimr-ring-bilocation": { acts: [{ k: "bilocate", type: "utility", on: "action", day: 1, fx: { mark: true, secs: 21600 } }] },
  "fimr-stormhorn": {
    uses: 10, recharge: "2d4 + 2", proficient: 1,
    acts: [STAFF(1), { k: "behirGift", type: "save", on: "action", cost: 5, area: ["line", 20, 5], save: ["dex", 16], dmg: [6, 10, "lightning"], onSave: "half" }, { k: "thunderSmite", type: "damage", on: "bonus", cost: 1, range: 5, dmg: [2, 12, "thunder"] }]
  },
  "fimr-sanctified-oil": {
    uses: 1, recharge: "none", destroy: true,
    acts: [{ k: "sanctifyWeapon", type: "utility", on: "action", cost: 1, range: 5, fx: { raw: ["attack", "damage"].flatMap(r => ["mwak", "rwak"].map(k => [`system.rolls.${r}.${k}.bonus`, "add", "+1"])), secs: 3600, target: true } },
      { k: "sanctifyArmor", type: "utility", on: "action", cost: 1, range: 5, fx: { list: [AC(1)], secs: 3600, target: true } }]
  },
  "fimr-brazen-heads": {
    uses: 3, cast: [["comprehendLanguages", 0, { self: true }], ["tongues", 0, { self: true }], ["guidance", 0], ["identify", "day", { times: 4 }], ["locateAnimalsOrPlants", 1], ["locateObject", 1], ["clairvoyance", "day", { times: 3 }], ["divination", "day"]]
  },
  "fimr-ring-awareness": { passive: S("prc"), notes: { ins: "paranoia" } },
  "fimr-ring-nightmares": { cast: [["dream", 0, { dc: 18 }]] },
  "fimr-ring-scaly-hide": { passive: [raw("system.attributes.ac.calcs", "add", "mage"), ["dis", "check:cha"], ["adv", "skill:itm"]] },
  "fimr-ring-puissance-arms-1": { acts: [{ k: "puissanceOffense", type: "utility", on: "bonus", fx: { raw: ALL_ATTACK(1), until: ["turnStart"], rounds: 1 } }, { k: "puissanceDefense", type: "utility", on: "bonus", fx: { list: [AC(1)], until: ["turnStart"], rounds: 1 } }] },
  "fimr-ring-puissance-arms-2": { acts: [{ k: "puissanceOffense", type: "utility", on: "bonus", fx: { raw: ALL_ATTACK(2), until: ["turnStart"], rounds: 1 } }, { k: "puissanceDefense", type: "utility", on: "bonus", fx: { list: [AC(2)], until: ["turnStart"], rounds: 1 } }] },
  "fimr-ring-reptilian-regeneration": { uses: 6, recharge: "1d3", acts: [{ k: "viperBite", type: "heal", on: "action", cost: 1, heal: [4, 4, "4"] }] },
  "fimr-uhxbractits-ring-warding": { passive: BPS, acts: [{ k: "infernalBurn", type: "damage", on: "turnStart", dmg: [5, 10, "fire"] }] },
  "fimr-ring-resilience": { acts: [{ k: "steelMind", type: "utility", on: "reaction", day: 1, fx: ADV_SAVE }] },
  "fimr-ring-respite": { acts: [{ k: "respite", type: "utility", on: "special", week: 1 }] },
  "fimr-ring-silence": { uses: 3, cast: [["silence", 1, { on: "action", self: true }]] },
  "fimr-ring-earths-mettle": { fists: { magic: true } },
  "fimr-sarishan-ring-infernal-protection": { acts: [{ k: "infernalWard", type: "save", on: "special", range: 60, save: ["cha", 14] }] },
  "fimr-adders-rings": { fists: { dice: ["1d4", "piercing"], magic: true }, acts: [{ k: "serpentVenom", type: "save", on: "bonus", day: 1, range: 5, save: ["con", 11], dmg: [3, 6, "poison"], onSave: "half" }] },
  "fimr-armillus-laurel-vigilance": { passive: [AC(1), SAVES(1)], notes: { per: "empire" } },
  "fimr-deck-crazemu": { uses: 3, recharge: "1d3", passive: [raw("system.skills.per.bonuses.check", "add", "+2"), raw("system.skills.dec.bonuses.check", "add", "+2")], acts: [{ k: "drawCard", type: "utility", on: "bonus", cost: 1, fx: { adv: ["skill:per", "skill:dec"], until: ["isSkill"], secs: 600 } }] },
  "fimr-barding-stamina": { passive: [["adv", "save:con"]] },
  "fimr-barding-grace": { passive: [AC(1), ["adv", "save:dex"]] },
  "fimr-tzizhets-gibbering-staff": {
    uses: 20, recharge: "2d8 + 4", proficient: 1, cast: [["magicMouth", 2, { on: "action" }], ["arcaneEye", 4], ["confusion", 4], ["seeInvisibility", 2]],
    acts: [STAFF(1), { k: "maddeningBlow", type: "save", on: "bonus", cost: 1, range: 5, save: ["wis", 14], dmg: [1, 6, "psychic"], onSave: "full", fx: { mark: true, until: ["turnEnd"], rounds: 1, target: true } }, { k: "gibberingForm", type: "summon", on: "action", cost: 10, range: 30, creatures: [["gibberingMouther"]] }]
  },
  "fimr-mhyrs-sentinel-staff": { uses: 10, recharge: "2d6 + 3", proficient: 1, cast: [["animalMessenger", 1], ["conjureAnimals", 3], ["communeWithNature", 5, { on: "action" }]], acts: [STAFF(2), { k: "verdantSentinel", type: "utility", on: "special", cost: 10 }] },
  "fimr-cadics-staff-night": { uses: 10, recharge: "1d4 + 1", proficient: 1, cast: [["darkness", 2], ["fimr-shadow-step", 2], ["silence", 2, { on: "action" }]], acts: [STAFF(1), { k: "shapelessStaff", type: "utility", on: "action", cost: 1 }, frighten("eerieMelody", 16, 30, { cost: 2 })] },
  "fimr-staff-of-clouds": { uses: 10, recharge: "1d6 + 4", proficient: 1, cast: [["featherFall", 1], ["fogCloud", 1], ["levitate", 2], ["lightningBolt", 3], ["stinkingCloud", 3], ["cloudkill", 5]], acts: [STAFF(1), { ...STAFF(3), k: "staffSerpents" }] },
  "fimr-beroes-staff-deep": { uses: 10, recharge: "1d8 + 2", proficient: 1, cast: [["fogCloud", 1], ["waterBreathing", 2, { on: "action" }], ["controlWater", 4], ["conjureMinorElementals", 6, { on: "action" }]], acts: [STAFF(1)] },
  "fimr-staff-of-cats": { uses: 3, recharge: "1", proficient: 1, acts: [{ ...STAFF(0), atk: { ability: "dex" } }, { k: "catsFavour", type: "utility", on: "special", cost: 1 }] },
  "fimr-staff-of-dreams": { uses: 10, recharge: "1d6 + 4", proficient: 1, cast: [["protectionFromEvilAndGood", 1], ["seeInvisibility", 2], ["magicCircle", 3, { on: "action" }], ["dream", 5, { on: "action" }]], acts: [STAFF(0)] },
  "fimr-staff-of-wizardry": { uses: 50, recharge: "6d6 + 6", proficient: 1, passive: [["adv", "save:all"]], acts: [STAFF(3), { k: "raiseSpell", type: "utility", on: "reaction", cost: 1, scale: true }, { k: "absorbSpell", type: "utility", on: "reaction" }] },
  "fimr-staff-deadly-wards": { uses: 20, recharge: "1d6 + 4", proficient: 1, cast: [["alarm", 1, { on: "action" }], ["glyphOfWarding", 3, { on: "action" }], ["nondetection", 3], ["faithfulHound", 4], ["guardsAndWards", 6, { on: "action" }]], acts: [STAFF(1)] },
  "fimr-sylabs-staff": { uses: 20, recharge: "2d8 + 4", proficient: 1, cast: [["command", 1], ["holdPerson", 2], ["invisibility", 2], ["web", 3], ["holdMonster", 5]], acts: [STAFF(1), { k: "staffShapes", type: "utility", on: "special" }] },
  "fimr-staff-oceanwalker": { uses: 20, recharge: "2d8 + 4", proficient: 1, cast: [["createOrDestroyWater", 1], ["speakWithAnimals", 1], ["waterBreathing", 3, { on: "action" }], ["waterWalk", 3, { on: "action" }], ["conjureMinorElementals", 4, { on: "action" }], ["conjureElemental", 5, { on: "action" }]], acts: [STAFF(2)] },
  "fimr-sskoreth-staff-dominion": {
    uses: 75, recharge: "6d6 + 6", proficient: 1, acts: [{ ...STAFF(3), range: 10 }],
    cast: [["charmPerson", 1], ["hideousLaughter", 1], ["magicMissile", 1], ["sleep", 1], ["holdPerson", 2], ["rayOfEnfeeblement", 2], ["shatter", 2], ["dispelMagic", 3], ["fireball", 3], ["protectionFromEnergy", 3], ["banishment", 4], ["confusion", 4], ["conjureMinorElementals", 4, { on: "action" }]].map(([s, n, o = {}]) => [s, n, { ...o, scale: true }])
  },
  "fimr-anshar-pilgrims-staff": { uses: 10, recharge: "1d6 + 4", proficient: 1, passive: [SPEED("walk", "+5", "add")], cast: [["light", 0], ["longstrider", 1], ["createFoodAndWater", 3], ["freedomOfMovement", 4]], acts: [STAFF(1)] },
  "fimr-hurrianic-stormlords-staff": {
    uses: 6, recharge: "1", proficient: 1,
    acts: [STAFF(1), { k: "stormBlessing", type: "utility", on: "reaction", cost: 1, fx: { list: [["dr", "lightning"], ["dr", "thunder"]], until: ["turnEnd"], rounds: 1 } }, frighten("thunderVoice", 14, 10, { cost: 1 }),
      { k: "stormPower", type: "utility", on: "action", cost: 1, fx: { adv: ["check:str"], secs: 60 } }, { k: "stormBlood", type: "utility", on: "bonus", cost: 1, fx: { mark: true, secs: 60 } }]
  },
  "fimr-myrantian-necromancer-staff": {
    uses: 10, recharge: "1d4 + 6", proficient: 1, cast: [["animateDead", 3, { on: "action" }], ["createUndead", 6, { on: "action" }], ["dominateMonster", 7]],
    acts: [STAFF(2), { k: "commandDead", type: "save", on: "action", cost: 7, range: 60, count: 6, save: ["wis", 15], fx: { statuses: ["charmed"], target: true } }, { k: "riseMine", type: "save", on: "special", cost: 3, range: 5, save: ["con", 15], fx: { statuses: ["dead"], target: true } }]
  },
  "fimr-boots-knocking": { uses: 3, recharge: "1d3", cast: [["knock", 1]], notes: { itm: "kickedDoor" } },
  "fimr-boots-balance": { passive: S("acr"), cast: [["enhanceAbility", "day", { self: true }]] },
  "fimr-serpent-boots": { passive: [["when", "save:all", "adv", POISON]], acts: [{ k: "serpentTracks", type: "utility", on: "bonus", rest: 1, fx: { mark: true, secs: 3600 } }] },
  "fimr-serpent-boots-lesser": { acts: [{ k: "serpentTracks", type: "utility", on: "bonus", rest: 1, fx: { mark: true, secs: 3600 } }] },
  "fimr-boots-relentless-hunter": { notes: { sur: "tracking" }, acts: [{ k: "forcedMarch", type: "utility", on: "special", fx: { adv: ["save:con"], until: ["isSave"], secs: 3600 } }] },
  "fimr-boots-toad": { passive: [SPEED("climb", "@attributes.movement.speeds.walk"), ["dis", "check:cha"]], acts: [{ k: "toadLeap", type: "utility", on: "special" }] },
  "fimr-boots-far-traveled": { passive: [SPEED("walk", "0.5", "multiply")] },
  "fimr-armguard-talisos": { notes: {}, acts: [{ k: "osalianWinds", type: "utility", on: "bonus", short: 1, fx: { adv: ["attack:rwak"], until: ["1Attack"], rounds: 1 } }] },
  "fimr-bracers-yeomanry": { passive: [raw("system.traits.weaponProf.value", "add", "longbow"), raw("system.traits.weaponProf.value", "add", "shortbow")] },
  "fimr-bracers-spell-deflection": { uses: 3, recharge: "1d3", acts: [{ k: "deflectSpell", type: "utility", on: "reaction", cost: 1, roll: "1d10 + @abilities.dex.mod" }] },
  "fimr-bracers-arrow-deflection": { acts: [{ k: "arrowGuard", type: "utility", on: "special", fx: { list: [["dr", "piercing"], raw("system.traits.dr.bypasses", "add", "mgc")], until: ["isAttacked"], rounds: 1 } }] },
  "fimr-bracers-obfuscation": { passive: S("ste") },
  "fimr-bracers-reverberation": { cast: [["shatter", "sr", { dc: 15 }]], acts: [{ k: "absorbBlow", type: "utility", on: "reaction", fx: { list: [["dr", "bludgeoning"], ["dr", "piercing"], ["dr", "slashing"]], until: ["isAttacked", "turnEnd"], rounds: 1 } }, { k: "reverberation", type: "utility", on: "special", fx: { mark: true, secs: 60 } }] },
  "fimr-bracers-shattering-silence": { bare: [AC(2)], cast: [["thunderwave", "day", { on: "bonus", dc: 15 }]] },
  "fimr-bracers-thunderer": { passive: [["dr", "thunder"], ["dr", "lightning"]], acts: [{ k: "chargeBracers", type: "utility", on: "reaction", fx: { mark: true, secs: 60 } }, { k: "thunderWaveCone", type: "save", on: "action", day: 1, area: ["cone", 25], save: ["con", 16], dmg: [5, 10, "thunder"], onSave: "half" }] },
  "fimr-slave-bracelets-larissa": { bare: [raw("system.attributes.ac.calcs", "add", "mage")], passive: S("ins", "per") },
  "fimr-armbands-blade-turning": { uses: 3, recharge: "1d3", acts: [{ k: "turnBlade", type: "utility", on: "reaction", cost: 1, fx: { list: [["dr", "slashing"]], until: ["turnEnd"], rounds: 2 } }] },
  "fimr-saddle-mount-mastery": { notes: { ani: "mount" }, acts: [{ k: "tameMount", type: "save", on: "special", range: 5, save: ["wis", 15] }] },
  "fimr-bridle-horsemanship-lesser": { notes: { ani: "mount" } },
  "fimr-bridle-horsemanship": { notes: { ani: "mount" } },
  "fimr-pin-neroths-blessing": { passive: [["di", "poison"], ["ci", "poisoned"], ["dr", "necrotic"], ...BPS, raw("system.traits.dr.bypasses", "add", "sil")] },
  "fimr-brooch-golden-boughs": { uses: 3, recharge: "1d3", cast: [["bane", 1, { dc: 16 }]], notes: { prc: "forestSenses" } },
  "fimr-collar-key-submission": { cast: [["command", 0], ["suggestion", 0], ["dominatePerson", "day", { dc: 18 }]], acts: [{ k: "lockCollar", type: "save", on: "special", range: 5, save: ["wis", 17] }] },
  "fimr-hairpins-coiffure": {
    acts: [{ k: "livingHair", type: "utility", on: "action", rest: 1, fx: { mark: true, secs: 300 } }, { k: "hairStrike", type: "attack", on: "action", range: 10, atk: { ability: "dex" }, dmg: [1, 6, "bludgeoning", "@mod"] },
      { k: "hairpinStab", type: "attack", on: "action", range: 5, atk: { ability: "dex" }, dmg: [1, 4, "piercing", "@mod"] }]
  },
  "fimr-ring-illusionary-life": { acts: [{ k: "seeThrough", type: "save", on: "special", range: 5, save: ["wis", 16] }, { k: "livingToll", type: "damage", on: "turnStart", dmg: [2, 8, "necrotic"] }] },
  "fimr-amulet-faithful": { props: FOCUS, acts: [{ k: "faithBlessing", type: "heal", on: "special", temp: "1d10" }] },
  "fimr-gloves-diplomat": { acts: [{ k: "diplomatShake", type: "save", on: "special", range: 5, save: ["wis", 14], fx: { dis: ["skill:ins", "skill:dec", "skill:per"], secs: 3600, target: true } }] },
  "fimr-pipes-madcap-minstrel": { uses: 10, recharge: "1d6 + 4", cast: [["enthrall", 2], ["confusion", 4], ["massSuggestion", 6]] },
  "fimr-centurions-pin": { passive: [["ci", "charmed"], ["ci", "frightened"]], cast: [["message", 0]] },
  "fimr-legionnaires-pin": { passive: [["when", "save:all", "adv", `${CHARM} || ${FEAR}`]] },
  "fimr-pin-sarishs-might": { acts: [{ k: "infernalWard", type: "save", on: "special", range: 60, save: ["wis", 14], fx: { mark: true, secs: 60, target: true } }] },
  "fimr-pin-illiirs-radiance": { acts: [{ k: "truthlight", type: "save", on: "special", range: 30, save: ["wis", 13], fx: { mark: true, secs: 60, target: true } }] },
  "fimr-shrunken-head": { uses: 3, recharge: "1d3", cast: [["speakWithDead", 1]] },
  "fimr-box-mundane": { uses: 3, recharge: "none", acts: [{ k: "disenchant", type: "utility", on: "special", cost: 1 }] },
  "fimr-moon-cauldron": {
    cast: [["heroesFeast", "day", { on: "action" }], ["speakWithDead", "day"], ["speakWithAnimals", "day", { times: 3 }], ["scrying", "day", { on: "action" }]],
    acts: [{ k: "ritualSong", type: "check", on: "action", check: ["prf", 16] }, { k: "moonDraught", type: "heal", on: "action", day: 3, range: 5, heal: [4, 4, "4"] }]
  },
  "fimr-doom-bell-canceri": { acts: [{ k: "doomToll", type: "save", on: "action", day: 1, area: ["radius", 60], save: ["wis", 17], dmg: [10, 8, "necrotic"], onSave: "none" }] },
  "fimr-cape-feline-form": { passive: S("acr", "ste"), cast: [["speakWithAnimals", 0]], acts: [{ k: "catForm", type: "transform", on: "action", rest: 1, forms: ["cat"] }] },
  "fimr-cape-of-glory": {
    passive: [raw("system.bonuses.abilities.check", "add", "+1"), SAVES(1), ["when", "save:all", "adv", FEAR]],
    acts: [{ k: "battleSpeech", type: "utility", on: "special", day: 1, area: ["radius", 100], fx: { raw: ALL_ATTACK(1), list: [["when", "save:all", "adv", FEAR]], secs: 3600, target: true } }, { k: "speechVigor", type: "heal", on: "special", range: 100, count: 12, temp: "1d4" }]
  },
  "fimr-cloak-grunwilde": { passive: [["when", "skill:ath", "adv", GRAPPLE], ["when", "skill:acr", "adv", GRAPPLE]], notes: { ath: "grapple", acr: "grapple" }, cast: [["silence", 0, { on: "bonus", self: true }]], acts: [{ k: "crushingHold", type: "damage", on: "special", range: 5, dmg: [1, 4, "bludgeoning"] }] },
  "fimr-cloud-cape": { notes: { ste: "flying" }, cast: [["featherFall", 0, { self: true }], ["levitate", 0, { self: true }]] },
  "fimr-eelskin-cloak": { passive: [["dr", "lightning"]], notes: { ste: "underwater", per: "eelSmell" }, cast: [["shockingGrasp", 0, { ability: "dex" }]] },
  "fimr-demon-hide-cloak": { passive: [AC(1), ["dr", "acid"], ["dr", "cold"], ["dr", "fire"]], cast: [["fear", "day", { dc: 16 }]] },
  "fimr-corsairs-cloak": { notes: { itm: "crew", per: "crew", ath: "atSea", acr: "atSea" } },
  "fimr-everburning-coal": { acts: [{ k: "burningCoal", type: "damage", on: "special", range: 5, dmg: [1, 6, "fire"] }] },
  "fimr-cramors-catalogue": { uses: 50, recharge: "none", acts: [{ k: "cataloguePage", type: "save", on: "action", cost: 1, scale: true, range: 60, save: ["wis", 23], fx: { mark: true, target: true } }] },
  "fimr-shawl-starry-witchcraft": { props: FOCUS, passive: [raw("system.bonuses.msak.attack", "add", "+1"), raw("system.bonuses.rsak.attack", "add", "+1"), raw("system.bonuses.spell.dc", "add", "+1")] },
  "fimr-headband-delusion": { uses: 3, recharge: "none", destroy: true, acts: [{ k: "falseHealing", type: "utility", on: "action", cost: 1, fx: { raw: [["flags.midi-qol.OverTime", "override", "turn=start, damageRoll=5, damageType=healing, label=Delusion"]], rounds: 10 } }] },
  "fimr-belt-of-the-shield": { uses: 3, recharge: "1d3", cast: [["invisibility", 1, { self: true }], ["nondetection", 1, { self: true }]] },
  "fimr-ymandrake-coif-sorrow": { acts: [{ k: "coifSorrow", type: "save", on: "special", range: 5, save: ["wis", 20], fx: { raw: [["system.abilities.int.value", "override", "1"], ["system.abilities.cha.value", "override", "1"]], target: true } }] },
  "fimr-locker-lost-mariner": { uses: 3, recharge: "1d3", cast: [["fogCloud", 1]], acts: [{ k: "drownedDead", type: "summon", on: "action", cost: 1, range: 60, creatures: [["zombie", 6], ["skeleton", 6], ["specter", 1]] }] },
  "fimr-starfire-pendant": { passive: [["di", "fire"], ["dv", "cold"]] },
  "fimr-sentinel-necklace": { passive: [["when", "save:all", "adv", SLEEP]], acts: [{ k: "sleepless", type: "utility", on: "special", fx: { dis: ["check:int", "check:wis"] } }] },
  "fimr-necklace-beroe": { cast: [["waterBreathing", 0, { on: "action", self: true }], ["speakWithAnimals", 0], ["conjureAnimals", "day"]], acts: [{ k: "underTheSea", type: "utility", on: "special", fx: { list: [AC(1)] } }] },
  "fimr-collar-kinship": { passive: S("ani"), cast: [["animalFriendship", "day", { dc: 14 }]] },
  "fimr-collar-protection": { passive: [AC(1), SAVES(1)] },
  "fimr-mockingbird-collar": { acts: [{ k: "mimicVoice", type: "utility", on: "action", fx: { adv: ["skill:prf"], secs: 3600 } }] },
  "fimr-fangs-night": { passive: [DARKVISION], acts: [{ k: "nightHunter", type: "utility", on: "special", fx: { adv: ["attack:all", "save:all", "check:all"], secs: 28800 } }, { k: "viridisMoon", type: "save", on: "special", save: ["con", 15] }] },
  "fimr-niers-heart": { passive: [["when", "save:all", "adv", FIRE]], cast: [["flameBlade", "day"], ["fimr-niers-blade", "day"]] },
  "fimr-heros-heart": {
    acts: [
      { k: "heroicMemory", type: "save", on: "action", week: 1, save: ["wis", 15] },
      { k: "heroSpirit", type: "utility", on: "special", fx: { list: [["ci", "frightened"]], secs: 60 } }, { k: "heroVigor", type: "heal", on: "turnStart", temp: "2d6" },
      { k: "heroMoment", type: "utility", on: "special", fx: { adv: ["attack:all", "check:all", "save:all"], until: ["1Attack", "isSave", "isCheck", "isSkill"], rounds: 1 } }
    ]
  },
  "fimr-crown-of-shadows": { passive: [["adv", "save:all"], AC(3), ["dr", "radiant"], ["di", "psychic"], ["ci", "charmed"]], cast: [["detectMagic", "day"], ["detectEvilAndGood", "day"], ["magicCircle", "day", { on: "action" }], ["harm", "day"], ["createUndead", "day", { on: "action" }]] },
  "fimr-crown-darkness": { uses: 3, recharge: "1d3", cast: [["darkness", 1], ["vampiricTouch", 2, { ability: "int" }], ["blackTentacles", 2, { dc: 15 }]], acts: [{ k: "graveShiver", type: "save", on: "reaction", cost: 1, range: 5, save: ["cha", 14], dmg: [3, 8, "cold"], fx: { dis: ["attack:all"], until: ["turnEnd"], rounds: 1, target: true } }] },
  "fimr-cosmetics-comeliness": { uses: 3, recharge: "none", cast: [["disguiseSelf", 1, { on: "minute", dc: 15 }]], notes: { dec: "disguised" } },
  "fimr-legionnaires-crest": { cast: [["enhanceAbility", "sr", { self: true }]] },
  "fimr-timepiece-hazanko": { uses: 3, recharge: "1d3", cast: [["haste", 1], ["slow", 1, { dc: 14 }], ["timeStop", 3]] },
  "fimr-fire-beads": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "fireBead", type: "save", on: "action", cost: 1, range: 30, area: ["sphere", 10], save: ["dex", 15], dmg: [5, 10, "fire"], onSave: "half", fx: { statuses: ["prone"], target: true } }] },
  "fimr-pengik-memory-beads": { passive: S("his"), notes: { inv: "recall" } },
  "fimr-rope-compelling": {
    acts: [{ k: "compellingRope", type: "save", on: "action", day: 1, range: 20, save: ["dex", 15], fx: { statuses: ["restrained"], target: true } }, { k: "ropeEscape", type: "check", on: "action", check: ["", 15, "str"] }, { k: "ropeTruth", type: "save", on: "action", range: 30, save: ["cha", 15], fx: { mark: true, target: true } }],
    notes: { ins: "ropeQuestion" }
  },
  "fimr-horn-of-sohbuk": { passive: [raw("system.abilities.con.value", "upgrade", "19"), ["di", "necrotic"]], acts: [{ k: "hornOfDead", type: "save", on: "action", area: ["radius", 30], save: ["con", 20], dmg: [10, 10, "necrotic"], onSave: "half" }, frighten("tornSpirit", 20, 100, { on: "special" }), { k: "deadFear", type: "save", on: "special", range: 30, save: ["wis", 20], fx: { mark: true, secs: 86400, target: true } }] },
  "fimr-horn-winter": { passive: [["dr", "cold"]], cast: [["coneOfCold", "day", { dc: 15 }]] },
  "fimr-horn-terror": { acts: [frighten("hornTerror", 17, 60, { day: 1 })] },
  // Su veneno y su bonificador crecen con el nivel del anfitrión: 2d6 y +0 al principio, 5d6 y +3 desde el 16.
  "fimr-dagger-of-yig": {
    passive: [["di", "poison"], ["ci", "poisoned"]], fists: { byLevel: [[1, 0, "2d6"], [6, 1, "3d6"], [11, 2, "4d6"], [16, 3, "5d6"]] },
    acts: [{ ...strike("yigDagger", 0, [1, 4, "piercing"]), atk: { ability: "", bonus: YIG }, dmg: [[1, 4, "piercing", `@mod + ${YIG}`], { formula: `(${YIG} + 2)d6`, type: "poison" }] }]
  },
  "fimr-diadem-mental-clarity": { uses: 3, recharge: "1d3", acts: [{ k: "clearMind", type: "utility", on: "reaction", cost: 1, fx: ADV_SAVE }] },
  "fimr-circlet-sagacity": { passive: [PASSIVE_PRC] },
  "fimr-ordainer-circlet": { uses: 3, recharge: "1d3", cast: [["detectMagic", 0], ["fimr-arcane-sight", 1]], acts: [{ k: "spellInsistence", type: "utility", on: "reaction", cost: 1 }, { k: "spellReturn", type: "utility", on: "special", cost: 1 }] },
  "fimr-scepter-of-man": { cast: [["geas", "day", { on: "action", dc: 18 }], ["divineWord", 0, { on: "legendary", dc: 18 }]], acts: [{ k: "prostration", type: "utility", on: "legendary", range: 60, fx: { dis: ["check:all", "save:all", "attack:all"], until: ["turnEnd"], rounds: 1, target: true } }, { k: "resistOrder", type: "utility", on: "legendary", fx: ADV_SAVE }, { k: "lingeringVoice", type: "utility", on: "special", day: 1 }] },
  "fimr-sphere-dark-heritage": { props: FOCUS, cast: [["scrying", "day", { on: "action", dc: 17 }]] },
  "fimr-mirror-minions": { acts: [{ k: "mirrorDoubles", type: "utility", on: "action", day: 1, fx: { mark: true, secs: 3600 } }] },
  "fimr-girdle-marok": { passive: [raw("system.abilities.str.value", "upgrade", "19"), ["dr", "acid"]] },
  "fimr-girdle-grand-gladiator": { passive: S("itm"), unarmored: [raw("system.attributes.ac.calcs", "add", "mage"), AC(1)] },
  "fimr-sash-keleos": { passive: [["dr", "fire"]], cast: [["produceFlame", 0, { ability: "cha" }]] },
  "fimr-fetish-aboleth": { uses: 1, acts: [{ k: "tentacle", type: "attack", on: "action", cost: 1, range: 10, atk: { flat: true, bonus: 9 }, dmg: [2, 6, "bludgeoning", "5"] }, { k: "abolethDisease", type: "save", on: "special", range: 10, save: ["con", 14], fx: { statuses: ["diseased"], target: true } }] },
  "fimr-fetish-cockatrice": { uses: 0, passive: [["ci", "petrified"]] },
  "fimr-fetish-venomous-scale": { uses: 1, acts: [{ k: "scaleRattle", type: "save", on: "action", cost: 1, range: 10, save: ["con", 14], dmg: [5, 8, "poison"], onSave: "half" }] },
  "fimr-fetish-ettercap": { uses: 3, recharge: "none", destroy: true, cast: [["web", 1, { dc: 15 }]] },
  "fimr-fetish-lamia": { uses: 3, recharge: "none", destroy: true, cast: [["disguiseSelf", 1]] },
  "fimr-fetish-darkmantle": { uses: 3, recharge: "none", destroy: true, cast: [["darkness", 1]] },
  "fimr-fetish-rust-monster": { uses: 1, acts: [{ k: "rustMetal", type: "utility", on: "reaction", cost: 1, fx: { mark: true, until: ["turnStart"], rounds: 1 } }] },
  "fimr-figurine-emerald-hedgehog": { uses: 3, acts: [{ k: "figurineHedgehog", type: "utility", on: "action", day: 1, range: 60 }, { k: "hedgehogQuills", type: "utility", on: "action", cost: 1 }] },
  "fimr-figurine-obsidian-monkey": { acts: [{ k: "figurineBaboon", type: "summon", on: "action", week: 1, range: 60, creatures: [["baboon"]] }] },
  "fimr-figurine-slate-monkey": { acts: [{ k: "figurineBaboon", type: "summon", on: "action", week: 1, range: 60, creatures: [["baboon"]] }] },
  "fimr-flask-verdant-glory": { acts: [{ k: "verdantDraught", type: "heal", on: "action", day: 1, heal: [2, 10] }] },
  "fimr-spiderhook": { acts: [{ k: "spiderhook", type: "utility", on: "action" }] },
  "fimr-gem-sarishs-oath": { acts: [{ k: "bloodOath", type: "utility", on: "action", range: 30, fx: { mark: true, target: true } }, { k: "oathPrice", type: "utility", on: "special", fx: { raw: [["system.attributes.hp.tempmax", "add", "-4"]] } }, { k: "oathStrike", type: "damage", on: "special", range: 5, dmg: [1, 6, "force"] }] },
  "fimr-glory": {
    uses: 7, recharge: "1d4 + 3", passive: [["adv", "save:all"]], cast: [["daylight", 1, { dc: 18 }], ["sunbeam", 4, { dc: 18 }], ["holyAura", 6, { dc: 18 }], ["gentleRepose", 0]],
    acts: [{ k: "battleSpeech", type: "utility", on: "special", day: 1, area: ["radius", 100], fx: { raw: [...["mwak", "rwak", "msak", "rsak"].map(k => [`system.bonuses.${k}.attack`, "add", "+1d4"]), ["system.bonuses.abilities.save", "add", "+1d4"]], secs: 3600, target: true } }, { k: "courageAura", type: "utility", on: "special", area: ["radius", 60], fx: { list: [["when", "save:all", "adv", FEAR]], target: true } }]
  },
  "fimr-manacles-ymandragore": { acts: [{ k: "manacleBurn", type: "damage", on: "special", range: 60, dmg: [6, 6, "force"] }, { k: "openManacles", type: "check", on: "action", check: ["", 20, "dex"] }] },
  "fimr-crotalus-gauntlet": {
    uses: 3, recharge: "1d3", props: FOCUS,
    acts: [{ k: "arcanePrecision", type: "utility", on: "special", cost: 1, fx: { adv: ["attack:msak", "attack:rsak"], until: ["1Attack"], rounds: 1 } }, { k: "crotalusForce", type: "utility", on: "special", cost: 1 }, { k: "bloodPriceTen", type: "damage", on: "special", dmg: [null, null, "necrotic", "10"] }]
  },
  "fimr-gauntlet-immaculate-defense": { passive: [AC(1)] },
  "fimr-gauntlet-yhgi": { acts: [{ k: "spiritHawk", type: "summon", on: "action", day: 1, range: 30, creatures: [["hawk"]] }] },
  "fimr-pacorus-gauntlet": { uses: 5, recharge: "1d4 + 1", fists: { type: "slashing", magic: true }, cast: [["hideousLaughter", 1], ["fear", 3], ["blight", 4], ["contagion", 5]] },
  "fimr-gauntlets-force": { proficient: 1, acts: [{ k: "forceBolt", type: "attack", on: "action", range: 20, long: 60, atk: { melee: false }, dmg: [1, 6, "bludgeoning", "@mod"] }, { k: "forceBlast", type: "attack", on: "action", day: 1, range: 20, long: 60, atk: { melee: false }, dmg: [5, 8, "bludgeoning"] }, { k: "forcePush", type: "save", on: "special", range: 60, save: ["str", 15], fx: { statuses: ["prone"], target: true } }] },
  "fimr-fire-gloves": { uses: 3, recharge: "1d3", cast: [["burningHands", 1, { ability: "cha" }], ["scorchingRay", 1, { ability: "cha" }], ["fimr-niers-blade", 1, { ability: "cha" }]] },
  "fimr-gloves-mortis-ceres": { uses: 3, recharge: "1d3", cast: [["vampiricTouch", 2, { ability: "cha" }]], acts: [{ k: "deathPower", type: "utility", on: "bonus", cost: 1 }, { k: "feedOnDead", type: "heal", on: "bonus", cost: 1, temp: "10" }] },
  "fimr-gloves-arcane-manipulation": { acts: [{ k: "seizeSpell", type: "utility", on: "reaction", fx: ADV_SAVE }, { k: "absorbSpell", type: "utility", on: "special", day: 1 }] },
  "fimr-gloves-skillful-manipulation": { uses: 3, recharge: "1d3", acts: [{ k: "greyHands", type: "utility", on: "action", cost: 1, range: 30 }] },
  "fimr-monkey-gloves": { passive: [SPEED("climb", "@attributes.movement.speeds.walk")], acts: [{ k: "breakFall", type: "utility", on: "reaction", roll: "5 * @details.level" }] },
  "fimr-gloves-scoundrel": { passive: S("slt"), cast: [["mageHand", 0]] },
  "fimr-valor-guards": { acts: [{ k: "steelHeart", type: "utility", on: "reaction", fx: ADV_SAVE }] },
  "fimr-baduas-eerie-warder": { acts: [{ k: "setWarder", type: "utility", on: "special", rest: 1 }] },
  "fimr-thurible-guarding": { uses: 12, recharge: "none", cast: [["guardsAndWards", 1, { on: "action", dc: 19 }]] },
  "fimr-censer-raven": { acts: [{ k: "ravenCenser", type: "save", on: "action", day: 1, area: ["radius", 30], save: ["wis", 15], fx: { statuses: ["dead"], target: true } }] },
  "fimr-flagon-conviviality": { acts: [{ k: "goodCompany", type: "save", on: "action", area: ["radius", 30], save: ["wis", 15], fx: { mark: true, secs: 3600, target: true } }] },
  "fimr-maliars-laboratory": { acts: [{ k: "unfoldLab", type: "save", on: "action", area: ["cube", 20], save: ["dex", 15], dmg: [10, 10, "bludgeoning"], onSave: "half" }] },
  "fimr-trolls-lament": { fists: { bonus: 1, magic: true, dice: ["1d4", "fire"], while: "flamingFist" }, cast: [["fireBolt", 0, { ability: "con" }]], acts: [{ k: "flamingFist", type: "utility", on: "bonus", fx: { mark: true } }] },
  "fimr-laurel-glory": { passive: [["when", "save:all", "adv", `${CHARM} || ${FEAR}`]], cast: [["bless", "day", { on: "bonus", self: true }]] },
  "fimr-lantern-restless-warding": { cast: [["magicCircle", "day", { on: "action", dc: 16 }]] },
  "fimr-lantern-archaeologist": { uses: 3, recharge: "1d3", cast: [["comprehendLanguages", 1], ["findTraps", 1]] },
  "fimr-skeleton-key": { cast: [["knock", "day"]] },
  "fimr-hand-dark-splendor": { passive: [raw("system.abilities.cha.value", "add", "2"), raw("system.attributes.attunement.max", "add", "2")], cast: [["planarAlly", "day", { on: "action" }]], acts: [{ k: "partedHand", type: "damage", on: "special", dmg: [1, 10, "necrotic"] }] },
  "fimr-black-lotus-manual": { notes: { nat: "poisonLore", med: "poisonLore" } },
  "fimr-aros-unforgettable-mark": { acts: [{ k: "recallBook", type: "utility", on: "special", fx: { adv: ["check:int"], until: ["isCheck", "isSkill"], secs: 600 } }] },
  "fimr-mask-larissas-blessing": { passive: [raw("system.abilities.cha.value", "upgrade", "19")], cast: [["augury", 0, { on: "action" }], ["callLightning", 0, { dc: 17 }]] },
  "fimr-mask-death": { uses: 3, recharge: "1d3", cast: [["fear", 1, { dc: 15 }], ["fingerOfDeath", 2, { dc: 16 }]] },
  "fimr-mask-steely-countenance": { passive: [["when", "save:all", "adv", DRAIN]] },
  "fimr-red-howler-mask": { passive: [DARKVISION], cast: [["fear", "day", { dc: 15 }]], acts: [{ k: "howlerBite", type: "attack", on: "action", range: 5, unarmed: true, dmg: [1, 6, "piercing", "@mod"] }] },
  "fimr-mask-voei-witchdoctor": { uses: 3, recharge: "1d3", passive: S("itm"), cast: [["bane", 1, { dc: 15 }], ["bestowCurse", 2, { dc: 15 }]] },
  "fimr-devilskin-knot": { acts: [{ k: "devilKnot", type: "save", on: "action", range: 30, save: ["dex", 15], fx: { statuses: ["restrained"], target: true } }, { k: "knotDrain", type: "save", on: "action", range: 60, save: ["con", 15], dmg: [2, 10, "necrotic"] }, { k: "knotEscape", type: "save", on: "action", range: 60, save: [["str", "dex"], 15] }] },
  "fimr-eyes-arcane-sight": { uses: 3, recharge: "1d3", cast: [["detectMagic", 1], ["seeInvisibility", 1], ["fimr-arcane-sight", 1]] },
  "fimr-orb-moon-tribe": { cast: [["light", 0]], acts: [{ k: "wolfForm", type: "transform", on: "action", day: 1, forms: ["werewolf"] }] },
  "fimr-orb-nikenes": { props: FOCUS, passive: [["adv", "concentration"]], acts: [{ k: "storeFocus", type: "utility", on: "bonus", day: 1, fx: { mark: true, rounds: 5 } }] },
  "fimr-orb-opalescence": { uses: 3, recharge: "1d3", props: FOCUS, cast: [["prismaticSpray", 1, { dc: 16 }], ["prismaticWall", 1, { dc: 18 }]] },
  "fimr-orb-vision-greater": { uses: 3, recharge: "1d3", cast: [["seeInvisibility", 1], ["arcaneEye", 1], ["trueSeeing", 2]] },
  "fimr-orb-vision-lesser": { uses: 3, recharge: "1d3", cast: [["seeInvisibility", 1], ["arcaneEye", 1]] },
  "fimr-orb-lore": { uses: 3, recharge: "1d3", props: FOCUS, cast: [["comprehendLanguages", 1], ["identify", 1, { on: "action" }], ["legendLore", 2, { on: "action" }]] },
  "fimr-orb-seer": { props: FOCUS, acts: [{ k: "seerFlash", type: "check", on: "minute", check: ["ins", 15] }, { k: "seerDetail", type: "check", on: "special", check: ["inv", 15] }] },
  "fimr-gerrards-pavilion": { acts: [{ k: "unfoldTent", type: "utility", on: "action" }] },
  "fimr-eyepatch-corsair": { notes: { acr: "atSea", sur: "atSea" }, cast: [["fear", "day", { dc: 16 }]] },
  "fimr-plume-righteous-victory": { cast: [["fimr-righteous-fury", "day", { on: "bonus", dc: 13 }], ["fimr-smite-heretic", "day", { on: "bonus", dc: 13 }]] },
  "fimr-earring-awareness": { notes: { prc: "hearing" }, acts: [{ k: "farHearing", type: "utility", on: "action", day: 1, range: 30, fx: { mark: true, secs: 600 } }] },
  "fimr-periapt-proof-perfidy": { passive: S("ins"), acts: [{ k: "truthWard", type: "utility", on: "bonus", fx: { mark: true, secs: 60 } }, { k: "wardedTarget", type: "save", on: "special", range: 60, save: ["wis", 15] }] },
  "fimr-stone-glib-discourse": { uses: 3, recharge: "1d3 + 1", acts: [{ k: "glibTongue", type: "utility", on: "reaction", cost: 1, fx: { adv: ["skill:inv", "skill:ins", "skill:dec", "skill:per"], until: ["isSkill"], rounds: 2 } }] },
  "fimr-stone-althares-foresight": { uses: 3, recharge: "1d3 + 1", cast: [["identify", 1, { on: "minute" }]], acts: [{ k: "foresight", type: "utility", on: "special", cost: 1, fx: { adv: ["check:int"], until: ["isCheck", "isSkill"], rounds: 2 } }] },
  "fimr-stone-dead": { cast: [["speakWithDead", "day", { on: "action", dc: 15 }]] },
  "fimr-pipe-underworld": { props: FOCUS },
  "fimr-pomander-purity": { acts: [{ k: "purifyRoom", type: "utility", on: "action", area: ["cube", 10], fx: { list: [["dr", "poison"], ["when", "save:all", "adv", POISON]], secs: 3600, target: true } }] },
  "fimr-clock-chaos-confinement": { cast: [["magicCircle", 0, { on: "special" }], ["antipathySympathy", 0, { on: "action", dc: 23 }]] },
  "fimr-kirtle-keepsakes": { notes: { slt: "hiddenPockets" }, acts: [{ k: "findPockets", type: "check", on: "special", check: ["inv", 25] }] },
  "fimr-sarishan-seal": { props: FOCUS, cast: [["fimr-sarishan-oath", 0]] },
  "fimr-holy-symbol-rages-fury": { props: FOCUS, acts: [{ k: "ragingSoul", type: "utility", on: "bonus", short: 1, fx: { raw: [MELEE(2)], secs: 60 } }] },
  "fimr-spirit-rattle": { uses: 3, recharge: "none", cast: [["banishment", 1, { dc: 15 }]] },
  "fimr-bone-rattle": { uses: 3, recharge: "none", cast: [["fear", 1, { dc: 15 }]] },
  "fimr-shroud-initiate": { acts: [{ k: "changeShroud", type: "utility", on: "action", short: 1, fx: { adv: ["skill:ste", "skill:dec"], secs: 60 } }] },
  "fimr-necromantic-shroud": { acts: [{ k: "shroudGhoul", type: "summon", on: "minute", range: 5, creatures: [["ghoul"]] }] },
  "fimr-tabard-stealth": { uses: 3, recharge: "1d3", cast: [["invisibility", 1, { on: "bonus", self: true }], ["fimr-silent-steps", 1, { on: "bonus" }], ["greaterInvisibility", 3, { self: true }]] },
  "fimr-dolphin-tabard": { passive: [SPEED("swim", 60)], notes: { per: "milandir" } },
  "fimr-tabard-reluctant-warrior": { cast: [["shieldOfFaith", "day", { on: "action" }]] },
  "fimr-tabard-sea": { uses: 3, recharge: "1d3", cast: [["charmMonster", 1, { dc: 13 }], ["sanctuary", 1, { on: "action", dc: 14 }], ["waterWalk", 1, { on: "action", self: true }]] },
  "fimr-talisman-lost-love": { acts: [{ k: "lostFace", type: "save", on: "special", range: 60, save: ["wis", 15], fx: { dis: ["attack:all", "save:all"], secs: 60, target: true } }] },
  "fimr-tapestry-tomb-guarding": { acts: [{ k: "tapestryPull", type: "save", on: "special", range: 5, save: ["wis", 20], fx: { mark: true, target: true } }, { k: "tapestryEscape", type: "check", on: "action", check: ["", 20, "wis"] }, { k: "tapestryHunt", type: "damage", on: "special", range: 5, dmg: [2, 10, "piercing"] }] },
  "fimr-anklet-harlot": { passive: [["ci", "poisoned"]], cast: [["sleep", "day", { dc: 12 }]] },
  "fimr-toga-office": { passive: S("per"), acts: [{ k: "belittle", type: "save", on: "bonus", short: 1, range: 20, save: ["cha", 16], fx: { dis: ["skill:per"], secs: 60, target: true } }] },
  "fimr-robe-shadowshaping": { uses: 3, recharge: "1d3", passive: [DARKVISION], cast: [["fimr-shadow-step", 1, { on: "bonus" }]], acts: [{ k: "shadowEmbrace", type: "utility", on: "bonus", cost: 1, fx: { statuses: ["invisible"], until: ["1Attack", "1Spell"], secs: 3600 } }, { k: "shadowServants", type: "summon", on: "action", cost: 2, range: 30, creatures: [["shadow", 2]] }] },
  "fimr-blood-robe": { bare: [raw("system.attributes.hp.tempmax", "add", "-10"), AC(2), SAVES(2)] },
  "fimr-urn-fools-booty": { acts: [{ k: "foolsGold", type: "save", on: "action", week: 1, range: 5, save: ["int", 15] }] },
  "fimr-scabbard-blessed": { cast: [["fimr-smite-heretic", "day", { ability: "wis" }]], acts: [{ k: "blessBlade", type: "utility", on: "bonus", day: 1, fx: { raw: [["system.bonuses.mwak.attack", "add", "+1"], MELEE(1)], secs: 3600 } }] },
  "fimr-scabbard-elements": {
    acts: ["acid", "cold", "thunder", "fire"].map(t => ({ k: `infuse_${t}`, type: "utility", on: "bonus", fx: { raw: [["system.bonuses.mwak.attack", "add", "+1"], ["system.bonuses.mwak.damage", "add", `+1 + 1d4[${t}]`]], secs: 3600 } }))
  },
  "fimr-rod-sky-kings": { uses: 1, proficient: 1, notes: { ani: "flyers" }, cast: [["fly", 1], ["windWall", 1]], acts: [strike("rodLance", 1, [1, 12, "piercing"])] },
  "fimr-archaeologists-rod": { passive: [PROF("his")], notes: { his: "stonework" } },
  "fimr-rod-of-the-reaper": { proficient: 1, acts: [{ k: "raiseServant", type: "summon", on: "special", range: 30, creatures: [["zombie"]] }, strike("rodMace", 0, [1, 6, "bludgeoning"], [[2, 8, "necrotic"]]), { k: "deathWave", type: "save", on: "reaction", day: 1, range: 5, save: ["con", 16], dmg: [7, 8, "necrotic", "30"], onSave: "half" }] },
  "fimr-wand-distraction": { uses: 7, recharge: "1d4 + 1", acts: [{ k: "distraction", type: "save", on: "reaction", cost: 1, range: 30, save: ["dex", 16], fx: { dis: ["attack:all", "check:all", "save:all"], until: ["turnEnd"], rounds: 1, target: true } }] },
  "fimr-wand-dancing-spirits": { uses: 7, recharge: "1d6 + 1", cast: [["faerieFire", 1, { dc: 14 }]] },
  "fimr-wand-of-ice": { uses: 7, recharge: "1d6 + 1", cast: [["fimr-black-ice", 1, { dc: 14 }]] },
  "fimr-wand-anshars-blessing": { uses: 7, recharge: "1d6 + 1", acts: [{ k: "thornVines", type: "save", on: "action", cost: 1, range: 60, save: ["con", 16], dmg: [3, 6, "piercing"], onSave: "full", fx: { statuses: ["paralyzed"], secs: 60, target: true } }] },
  "fimr-wand-grasping-earth": { uses: 7, recharge: "1d6 + 1", cast: [["entangle", 1, { dc: 15 }]] },
  "fimr-candle-revealing": { uses: 10, recharge: "none", destroy: true, acts: [{ k: "revealingLight", type: "save", on: "minute", cost: 1, area: ["radius", 60], save: ["cha", 16], fx: { mark: true, secs: 60, target: true } }] },
  "fimr-lydes-veil-persuasion": { uses: 3, recharge: "1d3", passive: S("dec", "per", "ins"), cast: [["charmPerson", 1, { dc: 13 }]] },
  "fimr-raiment-illiir": { passive: [AC(1), SAVES(1)] },
  "fimr-eloisas-dancing-shoes": { passive: [AC(1), ...S("acr")], notes: { prf: "dancing" } },

  /* ---------- Nybor ---------- */
  "nyb-archfeys-amulet": { passive: [["ci", "charmed"], ["when", "save:all", "adv", SLEEP]], cast: [["faerieFire", 1, { dc: 15 }], ["blink", 2], ["seeming", 5, { dc: 15 }]] },
  "nyb-ring-asmodeus": { passive: [PROF("per")] },
  "nyb-ring-feather": { cast: [["featherFall", 1, { on: "reaction" }], ["levitate", 2], ["fly", 3]], acts: [{ k: "gust", type: "save", on: "action", day: 1, range: 30, save: ["str", "spell"] }] },
  "nyb-adepts-ring": { cast: [["guidance", "day"]] },
  "nyb-rogues-ring": { cast: [["message", "day"]], acts: [{ k: "rogueVigor", type: "heal", on: "special", temp: "ceil(@classes.rogue.levels / 2)" }] },
  "nyb-healthy-ring-restoration": { passive: [["ci", "diseased"]], cast: [["lesserRestoration", 1, { self: true }], ["greaterRestoration", 2, { self: true }]] },
  "nyb-masters-staff": {
    passive: [PROF("arc"), raw("system.skills.arc.roll.min", "upgrade", "10")],
    acts: [{ k: "masterAura", type: "utility", on: "action", day: 1, area: ["radius", 30], fx: { list: [["when", "save:all", "adv", SPELL]], secs: 60, target: true } }, { k: "raiseSpell", type: "utility", on: "special", cost: 1 }]
  },
  "nyb-staff-dragon-magus": { cast: [["chromaticOrb", 1, { scale: true }], ["dragonsBreath", 2, { on: "bonus", scale: true }], ["fly", 3, { scale: true }]] },
  "nyb-battle-masters-boots": { acts: [{ k: "celerity", type: "utility", on: "special", cost: 1, fx: CELERITY }] },
  "nyb-worms-boots-far-step": { passive: [raw("system.attributes.senses.tremorsense", "upgrade", "30")], cast: [["mistyStep", 1, { on: "bonus" }]] },
  "nyb-ascetics-bracers": { bare: [AC(1)], fists: { type: "force", magic: true } },
  "nyb-shirt-undying": { acts: [{ k: "undying", type: "utility", on: "special", cost: 1 }] },
  "nyb-hunters-cloak": { passive: [PROF("ste"), raw("system.skills.ste.roll.min", "upgrade", "10")] },
  "nyb-cloak-command": { cast: [["command", 1, { dc: 13, scale: true }], ["holdPerson", 2, { dc: 13, scale: true }]], acts: [{ k: "erudite", type: "utility", on: "special", day: 1, fx: { adv: ["skill:arc", "skill:his", "skill:nat", "skill:rel"], until: ["isSkill"], secs: 60 } }] },
  "nyb-magejacket": { acts: [{ k: "subtleSpell", type: "utility", on: "special", cost: 1 }, { k: "quickenedSpell", type: "utility", on: "special", cost: 2 }, { k: "heightenedSpell", type: "utility", on: "special", cost: 3 }] },
  "nyb-fighters-belt": { acts: [{ k: "warLeader", type: "utility", on: "action" }] },
  "nyb-moonstone-pendant": { acts: [{ k: "moonClaws", type: "damage", on: "special", range: 5, slot: true, dmg: [1, 8, ["bludgeoning", "piercing", "slashing"]] }] },
  "nyb-phantasmal-pendant": { passive: [["dv", "force"]], acts: [{ k: "phantomShape", type: "utility", on: "bonus", cost: 1, fx: { list: BPS, until: ["turnEnd"], rounds: 2 } }] },
  "nyb-heart-agathys": {
    cast: [["fireShield", 4]],
    acts: [{ k: "agathysArmor", type: "heal", on: "action", cost: 1, scale: true, temp: "5 * @scaling" }, { k: "agathysRetort", type: "damage", on: "special", range: 5, dmg: [null, null, "cold", "5"] }]
  },
  "nyb-war-casters-circlet": {
    passive: [...["wis", "int", "cha"].map(a => ["when", `save:${a}`, "adv", SPELL]), ...["wis", "int", "cha"].map(a => raw(`flags.midi-qol.semiSuperSaver.${a}`, "override", "item?.type === 'spell' || item?.properties?.mgc"))],
    onSpell: { k: "warCasting", min: 1, fx: { list: [AC(2), SAVES(2)], until: ["turnEnd"], rounds: 2 } }
  },
  "nyb-bards-cap-charm": { cast: [["charmPerson", 1, { dc: 13, scale: true }], ["suggestion", 2, { dc: 13, scale: true }]] },
  "nyb-gloves-yellow-rose": { cast: [["guidance", "day"]], fists: { bonus: 1, magic: true } },
  "nyb-mask-shadows": { bare: [AC(2)], cast: [["disguiseSelf", 1, { dc: 15 }], ["alterSelf", 2], ["polymorph", 4, { dc: 15 }]], acts: [{ k: "raiseShadow", type: "summon", on: "action", day: 1, range: 30, creatures: [["shadow"]], bonuses: { hp: "@details.level", ac: "@prof", attackDamage: "@prof" } }] },
  "nyb-spell-duelists-rod": { cast: [["shield", 1, { on: "reaction" }], ["mageArmor", 1], ["stoneskin", 4]] },
  "nyb-empowering-rod": { acts: [{ k: "empowerSpell", type: "utility", on: "bonus", fx: { mark: true, until: ["1Spell", "turnEnd"], rounds: 1 } }] },
  "nyb-lore-bards-violin": { acts: [{ k: "scorn", type: "save", on: "reaction", range: 60, save: ["wis", 13], dmg: [1, 6, "psychic"], fx: { dis: ["attack:all"], until: ["1Attack", "turnEnd"], rounds: 1, target: true } }] },
  "nyb-constructs-helm": { uses: 0, passive: [["dr", "force"]], acts: [], cast: [["counterspell", "day", { ability: "" }], ["dispelMagic", "day"]] },

  /* ---------- Tome of Heroes ---------- */
  "toh-medics-sash": { uses: 3, cast: [["spareTheDying", 1], ["cureWounds", 2, { ability: "cha" }]] },
  "toh-pouch-of-runestones": { acts: [{ k: "castRune", type: "check", on: "action", check: ["", 12, "wis"] }, { k: "runeResult", type: "utility", on: "special", roll: "1d12" }] },
  "toh-cloak-of-tentacles": { acts: [{ k: "iridescentHide", type: "save", on: "action", day: 1, area: ["radius", 10], save: ["wis", 15], fx: { statuses: ["incapacitated"], until: ["turnEnd"], rounds: 1, target: true } }, { k: "writhingTentacles", type: "utility", on: "bonus", day: 1, fx: { mark: true, secs: 60 } }, { k: "tentacle", type: "attack", on: "special", range: 10, atk: { flat: true, bonus: 7 }, dmg: [2, 10, "bludgeoning"] }] },
  "toh-chain-cilice": { acts: [{ k: "tightenCilice", type: "damage", on: "turnStart", dmg: [1, 6, "piercing"] }] },
  "toh-beads-of-contemplation": { acts: [{ k: "storeKi", type: "utility", on: "special" }, { k: "drawKi", type: "utility", on: "bonus" }] },
  "toh-bloodspeed-elixir": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "bloodspeed", type: "utility", on: "action", cost: 1, fx: { raw: [["system.attributes.movement.walk", "multiply", "3"]], secs: 60 } }, { k: "bloodspeedToll", type: "damage", on: "special", dmg: [2, 6, "poison"] }] },
  "toh-esquires-rowels": { acts: [{ k: "mountedReady", type: "utility", on: "special", fx: { raw: [["system.attributes.init.bonus", "add", "+1"]] } }, { k: "mountGuard", type: "utility", on: "special", range: 5, fx: { list: [AC(2)], target: true } }] },
  "toh-victory-banner": { uses: 3, acts: [{ k: "raiseBanner", type: "utility", on: "special", cost: 1, fx: { adv: ["attack:mwak", "attack:rwak"], secs: 60 } }, { k: "victoryRush", type: "utility", on: "special", cost: 1 }] },
  "toh-paired-gauntlets-of-striking": { acts: [{ k: "pairedStrike", type: "utility", on: "special", fx: { adv: ["attack:all"], until: ["1Attack", "turnEnd"], rounds: 1 } }] },
  "toh-heartglow-lantern": { acts: [{ k: "giveLife", type: "utility", on: "action", rest: 1, fx: { raw: [["system.attributes.hp.tempmax", "add", "-@attributes.prof"]] } }, { k: "deadGlow", type: "utility", on: "action", fx: { mark: true, secs: 3600 } }] },
  "toh-argent-mantle": { acts: [{ k: "goldenNimbus", type: "utility", on: "bonus", area: ["radius", 20], fx: { adv: ["init"], target: true } }, { k: "endearingLeader", type: "utility", on: "action", day: 1, fx: { raw: [["system.abilities.cha.value", "upgrade", "20"]], secs: 600 } }] },
  "toh-stasis-stone": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "stasis", type: "save", on: "action", cost: 1, range: 30, area: ["sphere", 10], save: ["con", 15], fx: { statuses: ["petrified"], until: ["turnEnd"], rounds: 1, target: true } }] },
  "toh-serpentine-sandals": { passive: [["when", "skill:ath", "adv", GRAPPLE], ["when", "skill:acr", "adv", GRAPPLE]], notes: { ath: "escapeHold", acr: "escapeHold" } },
  "toh-knight-sergeants-surcoat": { notes: { ani: "horses", per: "rank" } },
  "toh-campaign-field-tent": { acts: [{ k: "unfoldFieldTent", type: "save", on: "action", area: ["cube", 15], save: ["dex", 15], dmg: [5, 10, "bludgeoning"], onSave: "half" }] },
  /* ---------- Arcanis: silbatos, figurillas y conjuros que solo estaban en el texto ---------- */
  ...Object.fromEntries([["azure-lizard", "giantLizard", 8], ["bird-omens", "swarmOfRavens", 8], ["glistening-crawlers", "swarmOfInsects", 4], ["silken-spinner", "giantSpider", 2], ["blood-wing", "stirge", 8], ["grim-hounds", "mastiff", 8], ["iron-eater", "rustMonster", 4], ["marrow-men", "zombie", 8]]
    .map(([k, who, n]) => [`fimr-whistle-${k}`, { acts: [{ k: "blowWhistle", type: "summon", on: "action", week: 1, range: 60, creatures: [[who, n]] }] }])),
  ...Object.fromEntries([["jade-scorpion", "giantScorpion"], ["adamantine-spider", "giantSpider"], ["brass-monkey", "ape"], ["sapphire-serpent", "giantConstrictorSnake"]]
    .map(([k, who]) => [`fimr-figurine-${k}`, { acts: [{ k: "wakeFigurine", type: "summon", on: "action", week: 1, range: 60, creatures: [[who]] }] }])),
  "fimr-figurine-adamantine-ants": { acts: [{ k: "wakeFigurine", type: "utility", on: "action", week: 1, range: 60 }] },
  "fimr-figurine-bone-leviathan": { acts: [{ k: "wakeFigurine", type: "utility", on: "action", week: 1 }] },
  "fimr-headdress-osalian": { acts: [["Eagle", "eagle"], ["Hawk", "hawk"], ["Owl", "owl"], ["Raven", "raven"]].map(([k, who]) => ({ k: `feather${k}`, type: "summon", on: "action", day: 1, range: 60, creatures: [[who]] })) },
  "fimr-horn-war": { uses: 1, cast: [["bless", 1]], acts: [{ k: "callMastiffs", type: "summon", on: "action", cost: 1, range: 60, creatures: [["mastiff", 4]] }] },
  "fimr-horn-saluwes-bounty": { cast: [["heroesFeast", "week"]] },
  "fimr-horn-saluwes-plenty": { cast: [["createFoodAndWater", "day"]] },
  "fimr-ring-communication": { cast: [["message", 0]] },
  "fimr-ring-subtlety": { cast: [["dominatePerson", "day", { dc: 20 }]] },
  "fimr-imperial-rod-judgment": { cast: [["detectEvilAndGood", 0], ["detectThoughts", 0]], acts: [strike("rodStrike", 0, [1, 8, "bludgeoning"])] },
  "fimr-bones-divination": { cast: [["augury", "day"]] },
  "fimr-cloak-invincible-warrior": { cast: [["shieldOfFaith", 0, { on: "bonus" }]] },
  "fimr-vestment-defender": { cast: [["shieldOfFaith", 0, { on: "bonus" }]] },
  "fimr-hood-cats-meow": { cast: [["speakWithAnimals", 0]] },
  "fimr-orb-hidden-flame": { cast: [["locateCreature", 0]] },
  "fimr-phantom-steed-saddle": { cast: [["phantomSteed", 0]] },
  "fimr-pot-simmering": { cast: [["purifyFoodAndDrink", 0]] },
  "fimr-scarab-bronze-catacombs": { cast: [["maze", "day"]] },
  "fimr-tiara-white-prophetess": { cast: [["fimr-precognition", "day"]] },
  "fimr-kroneus-hourglass": { cast: [["haste", 0], ["slow", 0], ["timeStop", "day"]], acts: [{ k: "stillTime", type: "utility", on: "action", area: ["radius", 50], fx: { mark: true, secs: 86400 } }] },
  "fimr-larissas-coin": { acts: [{ k: "flipCoin", type: "utility", on: "action", day: 1, roll: "1d2" }] },
  "fimr-rope-security": { acts: [{ k: "raiseWard", type: "utility", on: "action", day: 1, area: ["radius", 20], fx: { mark: true, secs: 28800 } }] },
  "fimr-tabard-tenacity": { acts: [{ k: "shrugCrit", type: "utility", on: "reaction", day: 1 }] },
  "fimr-tapestry-portals": { acts: [{ k: "openPortal", type: "utility", on: "action", day: 1, range: 500 }] },
  "fimr-stone-bridge": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "growBridge", type: "utility", on: "action", cost: 1 }] },
  "fimr-holiday-hat": { acts: [{ k: "festiveRest", type: "utility", on: "special", rest: 1 }] },
  "fimr-lord-khidaths-guard": { acts: [{ k: "unfoldArmor", type: "utility", on: "bonus", day: 1,
    fx: { raw: [["system.attributes.ac.calc", "override", "custom"], ["system.attributes.ac.formula", "override", "15 + min(@abilities.dex.mod, 2)"], ["system.attributes.senses.darkvision", "upgrade", "60"]], secs: 600 } }] },
  "fimr-harness-carrying": { passive: [raw("system.attributes.encumbrance.bonuses.overall", "add", "60")] },
  "fimr-stone-weightlessness": { passive: [raw("system.attributes.encumbrance.bonuses.overall", "add", "90")] },
  "fimr-veil-silt-sea": { notes: { ste: "desertTrace" } },

  /* ---------- Fetiches, polvos y otros objetos de un solo uso ---------- */
  ...Object.fromEntries([["hyena", "itm"], ["monkey", "acr"], ["owl", "inv"], ["panther", "ste"], ["rhino", "ath"], ["wolf", "prc"]].map(([k, sk]) => [`fimr-fetish-${k}`, {
    uses: 1, recharge: "none", destroy: true, acts: [{ k: "callSpirit", type: "utility", on: "bonus", cost: 1, fx: { adv: [`skill:${sk}`], secs: 60 } }]
  }])),
  "fimr-fetish-horse": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "callSpirit", type: "utility", on: "bonus", cost: 1, fx: { raw: [["system.attributes.movement.walk", "add", "30"]], secs: 60 } }] },
  "fimr-fetish-tiger": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "tigerPounce", type: "utility", on: "bonus", cost: 1 }] },
  "fimr-fetish-ankheg": { uses: 1, acts: [{ k: "ankhegSense", type: "utility", on: "action", cost: 1, fx: { raw: [["system.attributes.senses.tremorsense", "upgrade", "60"]], secs: 60 } }] },
  "fimr-fetish-blink-dog": { uses: 1, acts: [{ k: "blinkStrike", type: "utility", on: "action", cost: 1 }] },
  "fimr-fetish-bulette": { uses: 0, notes: { ath: "longLeap" } },
  "fimr-fetish-giant-spider": { uses: 1, cast: [["spiderClimb", 1, { self: true }]] },
  "fimr-fetish-mimic": { uses: 1, acts: [{ k: "mimicGrip", type: "utility", on: "reaction", cost: 1 }] },
  "fimr-fetish-winter-wolf": { uses: 0, passive: [["dr", "cold"], ["adv", "skill:itm"], ["dis", "skill:per"]], notes: { prc: "wolfSenses" } },
  "fimr-dust-ephemeral-allies": { uses: 3, recharge: "none", destroy: true, cast: [["conjureAnimals", 1]] },
  "fimr-dust-mirages": { uses: 5, recharge: "none", destroy: true, cast: [["mirageArcane", 1]] },
  "fimr-dust-shrinking-enlargement": { uses: 5, recharge: "none", destroy: true, cast: [["enlargeReduce", 1, { dc: 13 }]] },
  "fimr-dust-warding": { uses: 1, recharge: "none", destroy: true, cast: [["antipathySympathy", 1, { dc: 23, on: "hour" }]] },
  "fimr-war-paints-skohir": {
    uses: 1, recharge: "none", destroy: true,
    acts: [["warPaintRed", { adv: ["save:str", "save:dex"] }], ["warPaintBlue", { adv: ["save:int", "save:wis"] }], ["warPaintViolet", { raw: [["system.rolls.damage.mwak.bonus", "add", "+1d4"], ["system.rolls.damage.rwak.bonus", "add", "+1d4"]] }],
      ["warPaintBlack", { raw: [["system.skills.ste.bonuses.check", "add", "+10"]] }]]
      .map(([k, fx]) => ({ k, type: "utility", on: "hour", cost: 1, fx: { ...fx, raw: [["system.attributes.ac.calcs", "add", "mage"], ["system.attributes.ac.bonus", "add", "+1"], ...(fx.raw ?? [])], secs: 3600 } }))
  },
  "oil-slipperiness": { uses: 1, recharge: "none", destroy: true, cast: [["freedomOfMovement", 1], ["grease", 1]] },
  "oil-etherealness": { uses: 1, recharge: "none", destroy: true, cast: [["etherealness", 1]] },
  "toh-bottle-cold": {
    uses: 1, recharge: "none", destroy: true,
    acts: [{ k: "throwAtTarget", type: "attack", on: "action", cost: 1, range: 20, atk: { melee: false }, dmg: [1, 4, "cold"], fx: { raw: [["system.attributes.movement.walk", "multiply", "0.5"]], secs: 60, target: true } }, { k: "shakeOff", type: "save", on: "turnEnd", save: ["con", 10], range: 5 }]
  },
  "toh-sapper-tar": {
    uses: 1, recharge: "none", destroy: true,
    acts: [{ k: "softenStone", type: "utility", on: "action", cost: 1 }, { k: "throwAtTarget", type: "attack", on: "action", cost: 1, range: 20, atk: { melee: false }, fx: { raw: [["system.attributes.ac.bonus", "add", "-2"]], secs: 60, target: true } }, { k: "shakeOff", type: "save", on: "turnEnd", save: ["con", 12], range: 5 }]
  },
  "toh-slughide-cylinder": {
    uses: 1, recharge: "none",
    acts: [{ k: "slugSpray", type: "save", on: "action", cost: 1, area: ["line", 30, 5], save: ["dex", 13], dmg: [2, 6, "acid"], onSave: "half" }, { k: "acidBurn", type: "damage", on: "turnStart", range: 5, dmg: [1, 4, "acid"] }, { k: "shakeOff", type: "save", on: "turnEnd", save: ["con", 13], range: 5 }]
  },
  "toh-slughide-sphere": {
    uses: 1, recharge: "none", destroy: true,
    acts: [{ k: "throwAtTarget", type: "attack", on: "action", cost: 1, range: 20, atk: { melee: false }, dmg: [1, 6, "acid"] }, { k: "acidBurn", type: "damage", on: "turnStart", range: 5, dmg: [1, 4, "acid"] }, { k: "shakeOff", type: "save", on: "turnEnd", save: ["con", 13], range: 5 }]
  },
  "toh-trip-sphere": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "tripBlast", type: "save", on: "action", cost: 1, range: 30, area: ["radius", 5], save: ["dex", 10], fx: { statuses: ["prone"], target: true } }] },
  "ad-smokestick": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "smokeCloud", type: "utility", on: "action", cost: 1, range: 20, area: ["radius", 10] }] },
  ...Object.fromEntries(["ad-arrows-barbed", "ad-bolts-barbed"].map(id => [id, { uses: 0, acts: [{ k: "barbedTear", type: "damage", on: "special", range: 5, dmg: [null, null, "slashing", "1"] }] }])),
  ...Object.fromEntries(["ad-arrows-glass", "ad-bolts-glass", "ad-bullets-glass"].map(id => [id, { uses: 0, acts: [{ k: "glassShards", type: "damage", on: "turnStart", range: 5, dmg: [1, 4, "piercing"] }] }])),
  "ad-saaf-nreth": { uses: 0, acts: [{ k: "tearOut", type: "damage", on: "special", range: 60, dmg: [1, 4, "piercing"] }, { k: "reelIn", type: "check", on: "action", check: ["ath", 10, "str"] }] },
  /* ---------- La Tienda Patentada de Volo ---------- */
  ...VOLO_FX
});

/**
 * Objetos cuyo texto se queda para la mesa, y por qué: «table» (narración, exploración o fabricación), «class» (cambia un rasgo
 * de clase), «choice» (el DJ elige el tipo) y «incomplete» (al texto del libro que tenemos le falta el final).
 */
export const GEAR_TEXT_ONLY = Object.freeze({
  "fimr-collar-resistance": "choice", "fimr-artisans": "choice",
  "nyb-valor-bards-bracers": "class", "nyb-life-clerics-bracelet": "class", "nyb-torms-gauntlet": "class", "nyb-chieftains-headdress": "class",
  "toh-fletchers-retort-gloves": "class", "toh-soulbound-wraps": "class"
});
