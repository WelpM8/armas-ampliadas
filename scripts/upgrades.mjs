import { ARMOR_PROP_ACTIVITY_IDS, armorPropParts } from "./armor-props.mjs";
import { buildTools } from "./build.mjs";
import { LL_BRAND_BY_KEY, LL_PROPERTIES } from "./data/locked-loaded.mjs";
/**
 * Forjadora de mejoras (Expanded Armoury): permite a un herrero, armero, arquero/flechero,
 * peletero, maestro armero o arcanista añadir propiedades permanentes a armas, munición y armaduras.
 */
import { chatCard } from "./chat-card.mjs";
import { propBadge } from "./badges.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { PROP } from "./data/properties.mjs";
import { hasProp, propValue } from "./registry.mjs";
import { payGold, purseCp } from "./money.mjs";
import { aeChange, buildActivityPartPatch, unsetPath } from "./engine/util.mjs";
import { syncWeaponBane } from "./bane-bridge.mjs";
import { MAGIC_UPGRADES, magicUpdate } from "./magic-sources.mjs";
import { DEFIANT, REPEAT_SHOT, forgeEffect, pocketData, removePocket } from "./forge-fx.mjs";

export const VENGEFUL_CREATURES = Object.freeze(["beast", "dragon", "fey", "giant", "monstrosity", "plant", "undead"]);
export const DETECT_CREATURES = Object.freeze(["aberration", "celestial", "dragon", "elemental", "fey", "fiend", "giant", "undead"]);
export const ATTRACT_CREATURES = Object.freeze(["beast", "dragon", "fey", "monstrosity", "plant", "undead"]);
export const GHESH_RESIST_DAMAGE = Object.freeze(["acid", "cold", "fire", "force", "lightning", "necrotic", "poison", "radiant"]);
export const GHESH_ELEM_DAMAGE = Object.freeze(["cold", "fire", "lightning", "acid"]);
export const GHESH_SKILLS = Object.freeze(["acr", "ani", "arc", "ath", "dec", "his", "ins", "itm", "inv", "med", "nat", "prc", "prf", "per", "rel", "slt", "ste", "sur"]);
export const TERRAINS = Object.freeze([
  "arctic", "coast", "desert", "forest", "grassland", "mountain", "swamp", "urban"
]);

const ARMOR_TYPES = new Set(["light", "medium", "heavy"]);
const CP = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };

const isAmmo = (i) => i?.type === "consumable" && i.system?.type?.value === "ammo";
const isWeapon = (i) => i?.type === "weapon";
const isMelee = (i) => isWeapon(i) && CONFIG.DND5E.weaponTypeMap?.[i.system?.type?.value] === "melee";
const isRanged = (i) => isWeapon(i) && CONFIG.DND5E.weaponTypeMap?.[i.system?.type?.value] === "ranged";
const isCrossbow = (i) => isRanged(i) && (/crossbow|ballesta/i.test(i.name ?? "") || /crossbow/i.test(i.system?.type?.baseItem ?? ""));
const isFirearm = (i) => isRanged(i) && (hasProp(i, "aaLLReload") || hasProp(i, "aaLLReliability") || i.flags?.[MODULE_ID]?.book === "lockedLoaded" || hasProp(i, "aaBlackpowder") || hasProp(i, "fir") || ["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "cannonball"].includes(i.system?.ammunition?.type) || /pistol|rifle|musket|shotgun|carbine|revolver|blunderbuss|arquebus|cannon|dragoon|pepperbox|firestick|pistola|mosquete|escopeta|carabina|revólver|trabuco|arcabuz|cañón|fusil/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`));
const isBayonetHost = (i) => isCrossbow(i) || isFirearm(i);
const isShotgun = (i) => isFirearm(i) && (/shotgun|escopeta|blunderbuss|trabuco|dragoon|dragón/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`) || hasProp(i, "aaScatter"));
const isPistol = (i) => isFirearm(i) && /pistol|pistola|revolver|revólver|pepperbox|pimentero|hand cannon|cañón de mano/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`);
/** Accesorios de Arcane Artillery que se montan en el riel. */
const RAIL_ATTACHMENTS = new Set(["aaTelescopicSight", "aaLongshotSight", "aaGlowingDot", "aaForegrip", "aaVerticalGrip", "aaBipod", "aaMuzzleBrake", "aaUnderslungFlamer", "aaUnderslungShotgun"]);
const isBoltAction = (i) => isFirearm(i) && /bolt-action|cerrojo|anti-material|antimaterial/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`);
const armorCat = (i) => (i?.type === "equipment" && ARMOR_TYPES.has(i.system?.type?.value)) ? i.system.type.value : null;
const isShield = (i) => i?.type === "equipment" && i.system?.type?.value === "shield";
const isBow = (i) => isRanged(i) && (/bow|arco/i.test(i.name ?? "") && !/crossbow|ballesta/i.test(i.name ?? ""));
const isSword = (i) => isMelee(i) && /sword|espada|blade|hoja|rapier|estoque|scimitar|cimitarra|katana|wakizashi|saber|sable|cutlass|falchion|estoc/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`);
const isMetalArmorOrShield = (i) => (!!armorCat(i) || isShield(i)) && !/padded|leather|hide|cuero|acolchada|piel|wooden|madera/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`);
const isClothing = (i) => i?.type === "equipment" && i.system?.type?.value === "clothing";
const isArmorOrCloth = (i) => !!armorCat(i) || isClothing(i);
const hasDmgType = (i, ...types) => types.some(t => i.system?.damage?.base?.types?.includes?.(t) || i.system?.damage?.base?.types?.has?.(t));
const isVaultingHost = (i) => isMelee(i) && /quarterstaff|bastón|baston|spear|lanza|glaive|guja|halberd|alabarda/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`);
const isWideStrikeHost = (i) => isMelee(i) && /greatsword|espadón|espadon|greataxe|gran hacha/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`);

/**
 * Definición de cada mejora de forja:
 * - craft: oficio (weaponsmith | bowyer | arcanist | armourer | leatherworker | masterArmourer)
 * - cost: coste en po (para munición aaBleeding es por pieza)
 * - time: clave de tiempo en AA.Upgrade.Time.*
 * - test: (item) => boolean
 * - maxLevel: opcional (3 para aaBolstered / aaLightened en armadura)
 * - conflicts: propiedades incompatibles
 * - optionKind: "terrain" para aaCamouflaged
 */
/** Módulos de arma de fuego que piden sintonización. */
const ATTUNE_MODS = new Set(["aaModArcaneReceiver1", "aaModArcaneReceiver2", "aaModArcaneReceiver3", "aaModHexBreakerRifling", "aaModOilTank", "aaModSeekerScope", "aaModSpellSink", "aaModDevilScope", "aaModPrismaticFocuser", "aaModVolcanicRifling"]);

export const UPGRADE_DEFS = Object.freeze([
  // --- Armas (Weaponsmith / Fletcher & Bowyer / Arcanist) ---
  { key: "aaBleeding", craft: "weaponsmith", cost: 10, time: "10d", test: (i) => isMelee(i) },
  { key: "aaBleeding", craft: "bowyer", cost: 0.5, perUnit: true, time: "1hUnit", test: (i) => isAmmo(i) },
  { key: "aaDefensive", craft: "weaponsmith", cost: 6, time: "4d", test: (i) => isMelee(i) },
  { key: "aaDefensive", craft: "bowyer", cost: 8, time: "5d", test: (i) => isRanged(i) },
  { key: "aaStrengthened", craft: "weaponsmith", cost: 15, time: "10d", conflicts: ["aaLightened", "aaFinesseConv"], test: (i) => isMelee(i) },
  { key: "aaStrengthened", craft: "bowyer", cost: 15, time: "10d", conflicts: ["aaLightened"], test: (i) => isRanged(i) },
  { key: "aaLightened", craft: "weaponsmith", cost: 4, time: "2d", conflicts: ["aaStrengthened"], test: (i) => isMelee(i) },
  { key: "aaLightened", craft: "bowyer", cost: 4, time: "2d", conflicts: ["aaStrengthened"], test: (i) => isRanged(i) },
  { key: "aaParrying", craft: "weaponsmith", cost: 12, time: "5d", test: (i) => isMelee(i) },
  { key: "aaAiming", craft: "bowyer", cost: 12, time: "5d", test: (i) => isRanged(i) },
  { key: "aaBayonetted", craft: "bowyer", cost: 6, time: "3d", test: (i) => isBayonetHost(i) },
  { key: "aaDoubleDecked", craft: "bowyer", cost: 18, time: "12d", test: (i) => isCrossbow(i) },
  { key: "aaCovert", craft: "bowyer", cost: 35, time: "3d", test: (i) => isRanged(i) || hasProp(i, "fir") || hasProp(i, "aaBlackpowder") },
  { key: "aaReturn", craft: "weaponsmith", cost: 25, time: "2d", test: (i) => isWeapon(i) && hasProp(i, "thr") },
  { key: "aaBrutal", craft: "weaponsmith", cost: 50, time: "5d", test: (i) => isMelee(i) },
  { key: "aaHeated", craft: "arcanist", cost: 40, time: "1d", test: (i) => isWeapon(i) },
  { key: "aaFrozen", craft: "arcanist", cost: 30, time: "1d", test: (i) => isWeapon(i) },
  // Mejoras de maestro armero (Travelling Merchant)
  { key: "aaKeenBalance", craft: "weaponsmith", cost: 50, time: "5d", test: (i) => isWeapon(i) },
  { key: "aaHeavyStriking", craft: "weaponsmith", cost: 50, time: "5d", test: (i) => isWeapon(i) },
  { key: "aaArmorSetEdge", craft: "weaponsmith", cost: 65, time: "5d", test: (i) => isMelee(i) },
  { key: "aaTrueFlight", craft: "bowyer", cost: 40, time: "3d", test: (i) => isRanged(i) || (isWeapon(i) && hasProp(i, "thr")) },
  { key: "aaFinesseConv", craft: "weaponsmith", cost: 35, time: "3d", conflicts: ["aaStrengthened"], test: (i) => isMelee(i) && hasProp(i, "lgt") && !hasProp(i, "fin") },
  // Mejoras de The Complete Armorer's Handbook (Armas)
  { key: "aaFlanged", craft: "weaponsmith", cost: 1000, time: "10d", test: (i) => isMelee(i) && i.system?.damage?.base?.types?.includes?.("bludgeoning") },
  { key: "aaSawToothed", craft: "weaponsmith", cost: 1000, time: "10d", test: (i) => isMelee(i) && hasProp(i, "lgt") && i.system?.damage?.base?.types?.includes?.("slashing") },
  { key: "aaSuperiorDie", craft: "weaponsmith", cost: 1000, time: "10d", test: (i) => isWeapon(i) && Number(i.system?.damage?.base?.number) === 1 && [4, 6, 8, 10].includes(Number(i.system?.damage?.base?.denomination)) },
  // Modificaciones de armas orientales (Oriental Campaigns)
  { key: "aaPopOutKnife", craft: "weaponsmith", cost: 40, time: "3d", conflicts: ["aaDouble", "aaPopOutSpear"], test: (i) => isMelee(i) },
  { key: "aaPopOutSpear", craft: "weaponsmith", cost: 60, time: "5d", conflicts: ["aaDouble", "aaPopOutKnife"], test: (i) => isMelee(i) },
  { key: "aaSecretCompartment", craft: "weaponsmith", cost: 20, time: "2d", test: (i) => isMelee(i) || isShield(i) },
  // Mejoras de arquería (The Archer's Armory)
  { key: "aaWhisperString", craft: "bowyer", cost: 60, time: "3d", test: (i) => isRanged(i) },
  { key: "aaCurvedLimbs", craft: "bowyer", cost: 150, time: "5d", test: (i) => isRanged(i) && !isCrossbow(i) },

  // --- Armaduras (Armourer / Leatherworker / Master Armourer) ---
  { key: "aaBolstered", craft: "armourer", cost: 50, time: "10d", maxLevel: 3, conflicts: ["aaLightened"], test: (i) => !!armorCat(i) },
  { key: "aaLightened", craft: "armourer", cost: 30, time: "10d", maxLevel: 3, conflicts: ["aaBolstered"], test: (i) => !!armorCat(i) },
  { key: "aaPlated", craft: "armourer", cost: 30, time: "3d", test: (i) => ["medium", "heavy"].includes(armorCat(i)) },
  { key: "aaChainLinked", craft: "armourer", cost: 30, time: "3d", test: (i) => ["medium", "heavy"].includes(armorCat(i)) },
  { key: "aaLeathered", craft: "leatherworker", cost: 30, time: "3d", test: (i) => ["medium", "heavy"].includes(armorCat(i)) },
  { key: "aaCamouflaged", craft: "leatherworker", cost: 45, time: "10d", optionKind: "terrain", test: (i) => armorCat(i) === "light" },
  { key: "aaPocketed", craft: "leatherworker", cost: 20, time: "3d", test: (i) => armorCat(i) === "light" },
  { key: "aaBalanced", craft: "armourer", cost: 45, time: "5d", test: (i) => armorCat(i) === "medium" },
  { key: "aaSpikedArmor", craft: "armourer", cost: 50, time: "10d", test: (i) => armorCat(i) === "medium" },
  { key: "aaLockable", craft: "masterArmourer", cost: 75, time: "12d", test: (i) => armorCat(i) === "heavy" },
  { key: "aaRooted", craft: "masterArmourer", cost: 75, time: "12d", test: (i) => armorCat(i) === "heavy" },
  // Mejoras de The Complete Armorer's Handbook (Armaduras y escudos)
  { key: "aaProofed", craft: "masterArmourer", cost: 1000, tierCosts: [1000, 2000, 3000], time: "12d", maxLevel: 3, test: (i) => !!armorCat(i) },
  { key: "aaBreathable", craft: "leatherworker", cost: 100, time: "3d", conflicts: ["aaInsulated"], test: (i) => ["light", "medium"].includes(armorCat(i)) },
  { key: "aaInsulated", craft: "leatherworker", cost: 100, time: "3d", conflicts: ["aaBreathable"], test: (i) => !!armorCat(i) },
  { key: "aaClimbingHarness", craft: "leatherworker", cost: 100, time: "3d", test: (i) => !!armorCat(i) },
  { key: "aaDecorated", craft: "armourer", cost: 5, time: "1d", test: (i) => ["medium", "heavy"].includes(armorCat(i)) || isShield(i) },
  { key: "aaMuffled", craft: "leatherworker", cost: 50, time: "3d", test: (i) => ["medium", "heavy"].includes(armorCat(i)) && hasProp(i, "stealthDisadvantage") },
  { key: "aaQuickRelease", craft: "armourer", cost: 200, time: "5d", test: (i) => !!armorCat(i) },
  { key: "aaReinforcedArmor", craft: "masterArmourer", cost: 300, time: "5d", test: (i) => armorCat(i) === "heavy" },
  { key: "aaRunic", craft: "arcanist", cost: 400, time: "5d", test: (i) => isWeapon(i) || !!armorCat(i) || isShield(i) },
  // --- Ghesh's Guide to Making Things (Armaduras y escudos) ---
  { key: "aaCostumed", craft: "armourer", cost: 30, time: "1d", test: (i) => !!armorCat(i) },
  { key: "aaSkillChecker", craft: "arcanist", cost: 100, time: "1d", optionKind: "skill", test: (i) => !!armorCat(i) },
  { key: "aaUnbreakableArmor", craft: "arcanist", cost: 100, time: "1d", test: (i) => !!armorCat(i) || isShield(i) },
  { key: "aaAttracting", craft: "arcanist", cost: 150, time: "3d", optionKind: "attractCreature", test: (i) => !!armorCat(i) || isShield(i) },
  { key: "aaBracing", craft: "arcanist", cost: 300, tierCosts: [300, 2000], time: "4d", maxLevel: 2, test: (i) => isShield(i) },
  { key: "aaDisguised", craft: "arcanist", cost: 150, time: "3d", test: (i) => !!armorCat(i) },
  { key: "aaMithralWeaved", craft: "arcanist", cost: 1500, tierCosts: [1500, 15000, 30000], time: "16d", maxLevel: 3, test: (i) => isArmorOrCloth(i) && (i.flags?.[MODULE_ID]?.material === "mithral" || /mithral/i.test(i.name ?? "")) },
  { key: "aaPocketHolding", craft: "arcanist", cost: 600, time: "7d", test: (i) => isArmorOrCloth(i) },
  { key: "aaResistant", craft: "arcanist", cost: 1200, time: "13d", optionKind: "resistDamage", test: (i) => isArmorOrCloth(i) },
  { key: "aaScalding", craft: "arcanist", cost: 700, time: "8d", test: (i) => isArmorOrCloth(i) },
  { key: "aaElementalAffinity", craft: "arcanist", cost: 2000, tierCosts: [2000, 15000], time: "25d", maxLevel: 2, optionKind: "elemDamage", test: (i) => isArmorOrCloth(i) || isShield(i) },
  { key: "aaGlamoured", craft: "arcanist", cost: 3000, time: "35d", test: (i) => !!armorCat(i) },
  { key: "aaTransfusion", craft: "arcanist", cost: 2500, time: "30d", test: (i) => isArmorOrCloth(i) },
  { key: "aaDuplicit", craft: "arcanist", cost: 10000, time: "75d", test: (i) => isArmorOrCloth(i) },
  { key: "aaEtherealness", craft: "arcanist", cost: 35000, time: "100d", test: (i) => !!armorCat(i) },
  { key: "aaInvulnerable", craft: "arcanist", cost: 50000, time: "150d", test: (i) => !!armorCat(i) },
  { key: "aaProtected", craft: "arcanist", cost: 15000, time: "100d", test: (i) => !!armorCat(i) },
  { key: "aaBashing", craft: "armourer", cost: 100, time: "1d", test: (i) => isShield(i) },
  { key: "aaBurnished", craft: "armourer", cost: 30, time: "1d", test: (i) => isMetalArmorOrShield(i) },
  { key: "aaClimbingSpikes", craft: "armourer", cost: 10, time: "1d", test: (i) => !!armorCat(i) },
  { key: "aaComfortable", craft: "leatherworker", cost: 20, time: "1d", test: (i) => !!armorCat(i) },
  { key: "aaFingerblades", craft: "armourer", cost: 50, time: "1d", test: (i) => !!armorCat(i) },
  { key: "aaFinned", craft: "leatherworker", cost: 50, time: "1d", test: (i) => ["light", "medium"].includes(armorCat(i)) },
  { key: "aaFrightening", craft: "armourer", cost: 100, time: "1d", test: (i) => !!armorCat(i) },
  { key: "aaNimbleArmor", craft: "leatherworker", cost: 50, tierCosts: [50, 300, 800], time: "4d", maxLevel: 3, test: (i) => !!armorCat(i) },
  { key: "aaSkewering", craft: "armourer", cost: 50, time: "1d", test: (i) => !!armorCat(i) },
  { key: "aaArrowCatcher", craft: "arcanist", cost: 300, time: "4d", test: (i) => isShield(i) },
  { key: "aaDefiant", craft: "arcanist", cost: 150, time: "3d", test: (i) => isShield(i) },
  { key: "aaHardened", craft: "armourer", cost: 200, time: "3d", test: (i) => !!armorCat(i) || isShield(i) },
  { key: "aaHealthy", craft: "arcanist", cost: 150, time: "3d", test: (i) => !!armorCat(i) },
  { key: "aaHeavyArmorMod", craft: "armourer", cost: 200, time: "3d", test: (i) => !!armorCat(i) },
  { key: "aaJarring", craft: "armourer", cost: 200, time: "3d", test: (i) => !!armorCat(i) },
  { key: "aaShielded", craft: "arcanist", cost: 1500, tierCosts: [1500, 15000, 30000], time: "16d", maxLevel: 3, test: (i) => !!armorCat(i) || isShield(i) },
  { key: "aaSlick", craft: "arcanist", cost: 600, time: "7d", test: (i) => !!armorCat(i) },
  { key: "aaSparkBracers", craft: "arcanist", cost: 600, time: "7d", test: (i) => !!armorCat(i) },
  { key: "aaWoundClosing", craft: "arcanist", cost: 400, time: "5d", test: (i) => !!armorCat(i) },
  { key: "aaShadowWreathed", craft: "arcanist", cost: 1000, time: "15d", test: (i) => !!armorCat(i) },
  { key: "aaSpeedy", craft: "arcanist", cost: 1500, time: "20d", test: (i) => !!armorCat(i) },
  // --- Ghesh's Guide to Making Things (Armas) ---
  { key: "aaIlluminating", craft: "arcanist", cost: 100, time: "1d", test: (i) => isWeapon(i) },
  { key: "aaUnbreakableWpn", craft: "arcanist", cost: 150, time: "2d", test: (i) => isWeapon(i) },
  { key: "aaVaulting", craft: "weaponsmith", cost: 20, time: "1d", test: (i) => isVaultingHost(i) },
  { key: "aaBeastSinger", craft: "arcanist", cost: 600, time: "7d", test: (i) => isWeapon(i) },
  { key: "aaDetecting", craft: "arcanist", cost: 200, tierCosts: [200, 1000], time: "3d", maxLevel: 2, optionKind: "detectCreature", test: (i) => isWeapon(i) },
  { key: "aaEnhancedMod", craft: "arcanist", cost: 500, tierCosts: [500, 1000], time: "10d", maxLevel: 2, test: (i) => isWeapon(i) && Number(i.system?.damage?.base?.number) === 1 && [4, 6, 8, 10].includes(Number(i.system?.damage?.base?.denomination)) },
  { key: "aaStaggering", craft: "arcanist", cost: 300, time: "4d", test: (i) => isRanged(i) },
  { key: "aaTranquilizer", craft: "arcanist", cost: 500, time: "6d", test: (i) => isBow(i) || isCrossbow(i) },
  { key: "aaTwinNock", craft: "bowyer", cost: 300, time: "4d", test: (i) => isBow(i) || isCrossbow(i) },
  { key: "aaUppercut", craft: "weaponsmith", cost: 300, time: "4d", test: (i) => isWeapon(i) && hasDmgType(i, "bludgeoning") },
  { key: "aaWideStrike", craft: "weaponsmith", cost: 200, time: "3d", test: (i) => isWideStrikeHost(i) },
  { key: "aaElementalEdge", craft: "arcanist", cost: 1000, tierCosts: [1000, 3000], time: "15d", maxLevel: 2, optionKind: "elemDamage", test: (i) => isWeapon(i) },
  { key: "aaGrappling", craft: "arcanist", cost: 2000, time: "25d", test: (i) => isBow(i) || isCrossbow(i) },
  { key: "aaWondrous", craft: "arcanist", cost: 3000, time: "35d", optionKind: "creature", test: (i) => isMelee(i) },
  { key: "aaDancing", craft: "arcanist", cost: 3000, time: "40d", test: (i) => isMelee(i) },
  { key: "aaSwitching", craft: "arcanist", cost: 9000, time: "60d", test: (i) => isBow(i) || isCrossbow(i) },
  { key: "aaBalancedThrow", craft: "weaponsmith", cost: 30, time: "1d", test: (i) => isWeapon(i) && hasProp(i, "thr") },
  { key: "aaCompositeDraw", craft: "bowyer", cost: 70, time: "1d", test: (i) => isBow(i) },
  { key: "aaHalting", craft: "weaponsmith", cost: 10, time: "1d", test: (i) => isSword(i) },
  { key: "aaTripper", craft: "weaponsmith", cost: 70, time: "1d", test: (i) => isMelee(i) && hasProp(i, "rch") },
  { key: "aaVengeful", craft: "arcanist", cost: 200, tierCosts: [200, 400, 1000, 3500], time: "5d", maxLevel: 4, optionKind: "creature", test: (i) => isWeapon(i) },
  { key: "aaVenomous", craft: "weaponsmith", cost: 50, time: "1d", test: (i) => isMelee(i) && (i.system?.damage?.base?.types?.includes?.("piercing") || i.system?.damage?.base?.types?.includes?.("slashing") || i.system?.damage?.base?.types?.has?.("piercing") || i.system?.damage?.base?.types?.has?.("slashing")) },
  { key: "aaBlazing", craft: "arcanist", cost: 300, time: "4d", test: (i) => isBow(i) || isCrossbow(i) },
  { key: "aaPrecise", craft: "arcanist", cost: 1300, tierCosts: [1300, 10000, 25000], time: "14d", maxLevel: 3, test: (i) => isWeapon(i) },
  { key: "aaRepeatingMod", craft: "bowyer", cost: 200, time: "3d", test: (i) => isCrossbow(i) },
  { key: "aaScoped", craft: "bowyer", cost: 200, time: "3d", test: (i) => isCrossbow(i) },
  { key: "aaThundering", craft: "arcanist", cost: 150, time: "2d", test: (i) => isMelee(i) },
  { key: "aaBlessedMod", craft: "arcanist", cost: 2500, time: "30d", test: (i) => isWeapon(i) },
  { key: "aaBloodied", craft: "arcanist", cost: 2500, time: "30d", test: (i) => isWeapon(i) },
  { key: "aaLucky", craft: "arcanist", cost: 1000, time: "15d", test: (i) => isWeapon(i) },
  { key: "aaHolyAura", craft: "arcanist", cost: 5000, time: "55d", test: (i) => isWeapon(i) },
  // --- Mejoras Marciales (Martial Weapon Upgrades) ---
  { key: "aaMartialImp", craft: "weaponsmith", cost: 250, tierCosts: [250, 500, 1000], time: "1d", maxLevel: 3, test: (i) => isWeapon(i) },
  { key: "aaPathArcane", craft: "arcanist", cost: 250, time: "1d", conflicts: ["aaPathBrutal", "aaPathSwift"], test: (i) => isWeapon(i) },
  { key: "aaPathBrutal", craft: "weaponsmith", cost: 250, time: "1d", conflicts: ["aaPathArcane", "aaPathSwift"], test: (i) => isWeapon(i) },
  { key: "aaPathSwift", craft: "weaponsmith", cost: 250, time: "1d", conflicts: ["aaPathArcane", "aaPathBrutal"], test: (i) => isWeapon(i) },
  // --- Accesorios y piezas de armas de fuego (Arcane Artillery) ---
  { key: "aaRail", craft: "weaponsmith", cost: 100, time: "1d", test: (i) => isFirearm(i) && !/shoulder-cannon|nock-gun|cañón de hombro|nock/i.test(`${i.flags?.[MODULE_ID]?.id ?? ""} ${i.name ?? ""}`) },
  { key: "aaTelescopicSight", craft: "weaponsmith", cost: 500, time: "3d", test: (i) => isFirearm(i) },
  { key: "aaLongshotSight", craft: "weaponsmith", cost: 700, time: "5d", test: (i) => isFirearm(i) },
  { key: "aaGlowingDot", craft: "arcanist", cost: 450, time: "2d", test: (i) => isFirearm(i) },
  { key: "aaForegrip", craft: "weaponsmith", cost: 300, time: "2d", test: (i) => isFirearm(i) },
  { key: "aaVerticalGrip", craft: "weaponsmith", cost: 300, time: "2d", test: (i) => isFirearm(i) },
  { key: "aaBipod", craft: "weaponsmith", cost: 200, time: "2d", test: (i) => isFirearm(i) },
  { key: "aaMuzzleBrake", craft: "weaponsmith", cost: 500, time: "3d", test: (i) => isFirearm(i) },
  { key: "aaUnderslungFlamer", craft: "arcanist", cost: 900, time: "5d", test: (i) => isFirearm(i) && hasProp(i, "two") },
  { key: "aaUnderslungShotgun", craft: "weaponsmith", cost: 800, time: "5d", test: (i) => isFirearm(i) && hasProp(i, "two") },
  { key: "aaStock", craft: "weaponsmith", cost: 250, time: "2d", test: (i) => isFirearm(i) },
  { key: "aaPistolGrip", craft: "weaponsmith", cost: 250, time: "2d", test: (i) => isPistol(i) },
  { key: "aaHeavyBarrel", craft: "weaponsmith", cost: 800, time: "4d", conflicts: ["aaLightBarrel"], test: (i) => isFirearm(i) && !isShotgun(i) },
  { key: "aaLightBarrel", craft: "weaponsmith", cost: 800, time: "4d", conflicts: ["aaHeavyBarrel"], test: (i) => isFirearm(i) && !isShotgun(i) },
  { key: "aaTightChoke", craft: "weaponsmith", cost: 1000, time: "4d", conflicts: ["aaWideChoke"], test: (i) => isShotgun(i) },
  { key: "aaWideChoke", craft: "weaponsmith", cost: 1000, time: "4d", conflicts: ["aaTightChoke"], test: (i) => isShotgun(i) },
  { key: "aaMagCapacity", craft: "weaponsmith", cost: 1000, time: "5d", maxLevel: 3, test: (i) => isFirearm(i) },
  { key: "aaRifledBarrel", craft: "weaponsmith", cost: 500, time: "4d", conflicts: ["aaRifling"], test: (i) => isFirearm(i) },
  { key: "aaRecoilComp", craft: "weaponsmith", cost: 2000, time: "5d", test: (i) => isFirearm(i) },
  { key: "aaLightFrame", craft: "weaponsmith", cost: 10000, time: "15d", test: (i) => isFirearm(i) },
  { key: "aaStraightPull", craft: "weaponsmith", cost: 1200, time: "5d", test: (i) => isBoltAction(i) },
  { key: "aaBurstMech", craft: "weaponsmith", cost: 5000, time: "10d", test: (i) => isFirearm(i) && !hasProp(i, "aaBurstFire") },
  { key: "aaAutoMech", craft: "weaponsmith", cost: 5000, time: "10d", test: (i) => isFirearm(i) && !hasProp(i, "aaAutomatic") },
  // --- Mods de armas de fuego (Locked & Loaded) ---
  // Ranura: Barrel
  { key: "aaModKnockOutBarrel", craft: "weaponsmith", cost: 50, time: "1d", conflicts: ["aaModDoubleBarrel", "aaModHammerheadChoke", "aaModSuppressor", "aaModHexBreakerRifling", "aaModVolcanicRifling"], test: (i) => isFirearm(i) },
  { key: "aaModDoubleBarrel", craft: "weaponsmith", cost: 200, time: "2d", conflicts: ["aaModKnockOutBarrel", "aaModHammerheadChoke", "aaModSuppressor", "aaModHexBreakerRifling", "aaModVolcanicRifling"], test: (i) => isFirearm(i) },
  { key: "aaModHammerheadChoke", craft: "weaponsmith", cost: 250, time: "2d", conflicts: ["aaModKnockOutBarrel", "aaModDoubleBarrel", "aaModSuppressor", "aaModHexBreakerRifling", "aaModVolcanicRifling"], test: (i) => isFirearm(i) && (hasProp(i, "aaLLScatter") || hasProp(i, "aaScatter")) },
  { key: "aaModSuppressor", craft: "weaponsmith", cost: 200, time: "2d", conflicts: ["aaModKnockOutBarrel", "aaModDoubleBarrel", "aaModHammerheadChoke", "aaModHexBreakerRifling", "aaModVolcanicRifling"], test: (i) => isFirearm(i) },
  { key: "aaModHexBreakerRifling", craft: "arcanist", cost: 2000, time: "10d", conflicts: ["aaModKnockOutBarrel", "aaModDoubleBarrel", "aaModHammerheadChoke", "aaModSuppressor", "aaModVolcanicRifling"], test: (i) => isFirearm(i) },
  { key: "aaModVolcanicRifling", craft: "arcanist", cost: 10000, time: "25d", conflicts: ["aaModKnockOutBarrel", "aaModDoubleBarrel", "aaModHammerheadChoke", "aaModSuppressor", "aaModHexBreakerRifling"], test: (i) => isFirearm(i) },
  // Ranura: Frame
  { key: "aaModLightBuild", craft: "weaponsmith", cost: 150, time: "2d", conflicts: ["aaModExpandedMag", "aaModProofedCasing", "aaModSpellSink", "aaModMasterworkBuild", "aaModEnhancedRail", "aaModClarifierScope", "aaModTechScope", "aaModSeekerScope", "aaModDevilScope"], test: (i) => isFirearm(i) },
  { key: "aaModExpandedMag", craft: "weaponsmith", cost: 600, time: "4d", conflicts: ["aaModLightBuild", "aaModProofedCasing", "aaModSpellSink", "aaModMasterworkBuild"], test: (i) => isFirearm(i) },
  { key: "aaModProofedCasing", craft: "weaponsmith", cost: 400, time: "3d", conflicts: ["aaModLightBuild", "aaModExpandedMag", "aaModSpellSink", "aaModMasterworkBuild"], test: (i) => isFirearm(i) },
  { key: "aaModSpellSink", craft: "arcanist", cost: 1500, time: "8d", conflicts: ["aaModLightBuild", "aaModExpandedMag", "aaModProofedCasing", "aaModMasterworkBuild"], test: (i) => isFirearm(i) },
  { key: "aaModMasterworkBuild", craft: "weaponsmith", cost: 7500, time: "20d", conflicts: ["aaModLightBuild", "aaModExpandedMag", "aaModProofedCasing", "aaModSpellSink"], test: (i) => isFirearm(i) },
  // Ranura: Gear
  { key: "aaModBayonet", craft: "weaponsmith", cost: 4, time: "1d", conflicts: ["aaModIlluminator", "aaModSling", "aaModBipodLL", "aaModOilTank", "aaModPrismaticFocuser"], test: (i) => isFirearm(i) },
  { key: "aaModIlluminator", craft: "weaponsmith", cost: 40, time: "1d", conflicts: ["aaModBayonet", "aaModSling", "aaModBipodLL", "aaModOilTank", "aaModPrismaticFocuser"], test: (i) => isFirearm(i) },
  { key: "aaModSling", craft: "weaponsmith", cost: 2, time: "1d", conflicts: ["aaModBayonet", "aaModIlluminator", "aaModBipodLL", "aaModOilTank", "aaModPrismaticFocuser"], test: (i) => isFirearm(i) },
  { key: "aaModBipodLL", craft: "weaponsmith", cost: 300, time: "2d", conflicts: ["aaModBayonet", "aaModIlluminator", "aaModSling", "aaModOilTank", "aaModPrismaticFocuser"], test: (i) => isFirearm(i) },
  { key: "aaModOilTank", craft: "arcanist", cost: 1000, time: "6d", conflicts: ["aaModBayonet", "aaModIlluminator", "aaModSling", "aaModBipodLL", "aaModPrismaticFocuser"], test: (i) => isFirearm(i) },
  { key: "aaModPrismaticFocuser", craft: "arcanist", cost: 6000, time: "15d", conflicts: ["aaModBayonet", "aaModIlluminator", "aaModSling", "aaModBipodLL", "aaModOilTank"], test: (i) => isFirearm(i) },
  // Ranura: Receiver
  { key: "aaModArcaneReceiver0", craft: "arcanist", cost: 400, time: "3d", conflicts: ["aaModArcaneReceiver1", "aaModArcaneReceiver2", "aaModArcaneReceiver3"], test: (i) => isFirearm(i) },
  { key: "aaModArcaneReceiver1", craft: "arcanist", cost: 800, time: "5d", conflicts: ["aaModArcaneReceiver0", "aaModArcaneReceiver2", "aaModArcaneReceiver3"], test: (i) => isFirearm(i) },
  { key: "aaModArcaneReceiver2", craft: "arcanist", cost: 1600, time: "10d", conflicts: ["aaModArcaneReceiver0", "aaModArcaneReceiver1", "aaModArcaneReceiver3"], test: (i) => isFirearm(i) },
  { key: "aaModArcaneReceiver3", craft: "arcanist", cost: 3200, time: "15d", conflicts: ["aaModArcaneReceiver0", "aaModArcaneReceiver1", "aaModArcaneReceiver2"], test: (i) => isFirearm(i) },
  // Ranura: Sight
  { key: "aaModEnhancedRail", craft: "weaponsmith", cost: 20, time: "1d", conflicts: ["aaModClarifierScope", "aaModTechScope", "aaModSeekerScope", "aaModDevilScope", "aaModLightBuild"], test: (i) => isFirearm(i) },
  { key: "aaModClarifierScope", craft: "weaponsmith", cost: 250, time: "2d", conflicts: ["aaModEnhancedRail", "aaModTechScope", "aaModSeekerScope", "aaModDevilScope", "aaModLightBuild"], test: (i) => isFirearm(i) },
  { key: "aaModTechScope", craft: "weaponsmith", cost: 750, time: "4d", conflicts: ["aaModEnhancedRail", "aaModClarifierScope", "aaModSeekerScope", "aaModDevilScope", "aaModLightBuild"], test: (i) => isFirearm(i) },
  { key: "aaModSeekerScope", craft: "arcanist", cost: 2500, time: "12d", conflicts: ["aaModEnhancedRail", "aaModClarifierScope", "aaModTechScope", "aaModDevilScope", "aaModLightBuild"], test: (i) => isFirearm(i) },
  { key: "aaModDevilScope", craft: "arcanist", cost: 8000, time: "20d", conflicts: ["aaModEnhancedRail", "aaModClarifierScope", "aaModTechScope", "aaModSeekerScope", "aaModLightBuild"], test: (i) => isFirearm(i) },
  { key: "aaLLRepeatingCrossbow", craft: "weaponsmith", cost: (i) => Math.max(10, Math.round((Number(i.system?.price?.value) || 25) * 0.5)), time: "2d", test: (i) => isWeapon(i) && /crossbow|ballesta/i.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`) && !hasProp(i, "aaLLReload") },
  { key: "aaShotproof", craft: "armourer", cost: 100, time: "1d", test: (i) => armorCat(i) === "light" },
  // --- Propiedades de Forged in Magic: REFORGED (FIMR) ---
  { key: "aaAmbush", craft: "weaponsmith", cost: 150, time: "10d", test: (i) => isWeapon(i) },
  { key: "aaBasketHilt", craft: "weaponsmith", cost: 50, time: "5d", test: (i) => isMelee(i) },
  { key: "aaMeleeUse", craft: "weaponsmith", cost: 75, time: "5d", test: (i) => isRanged(i) },
  { key: "aaPenetrating", craft: "weaponsmith", cost: 200, time: "10d", test: (i) => isWeapon(i) },
  { key: "aaWorn", craft: "armourer", cost: 25, time: "1d", test: (i) => isWeapon(i) },
  { key: "aaDeflect", craft: "weaponsmith", cost: 150, time: "5d", test: (i) => isMelee(i) },
  { key: "aaDoubleEnded", craft: "weaponsmith", cost: 100, time: "4d", test: (i) => isMelee(i) && hasProp(i, "two") }
]);

/** Nivel actual de una propiedad acumulable en armadura (0 si no la tiene, 1..3 si la tiene). */
export function armorTier(item, key) {
  if (!hasProp(item, key)) return 0;
  const raw = Number(propValue(item, key));
  return Number.isFinite(raw) && raw >= 1 ? Math.min(4, Math.floor(raw)) : 1;
}

/** Regla aplicable para un objeto y clave de propiedad. */
export function upgradeDefFor(item, prop) {
  if (!item || !prop) return null;
  return UPGRADE_DEFS.find(d => d.key === prop && d.test(item)) ?? null;
}

/** Opciones de mejora aplicables a este objeto. */
export function maxArmorTier(def, item) {
  if (!def?.maxLevel) return 0;
  if (def.key === "aaProofed") {
    const cat = armorCat(item);
    return cat === "heavy" ? 3 : cat === "medium" ? 2 : 1;
  }
  return def.maxLevel;
}

export function nextUpgradeCost(def, item) {
  if (!def) return 0;
  if (def.tierCosts) {
    const cur = armorTier(item, def.key);
    return def.tierCosts[Math.min(cur, def.tierCosts.length - 1)] ?? def.cost;
  }
  return typeof def.cost === "function" ? def.cost(item) : def.cost;
}

export function upgradeOptions(item) {
  if (!item) return [];
  const out = [];
  for (const d of UPGRADE_DEFS) {
    if (!d.test(item)) continue;
    if (d.conflicts?.some(c => hasProp(item, c))) continue;
    if (d.maxLevel) {
      if (armorTier(item, d.key) >= maxArmorTier(d, item)) continue;
    } else if (hasProp(item, d.key)) {
      continue;
    }
    out.push(d);
  }
  return out;
}

/** Objetos de un actor que admiten al menos una mejora de forja. */
export const upgradeable = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .filter(i => upgradeOptions(i).length > 0);

export function findUpgradeKit(actor, prop) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .find(i => i.flags?.[MODULE_ID]?.forUpgrade === prop && Number(i.system?.quantity) > 0) ?? null;
}

export async function consumeOne(item) {
  if (!item) return;
  const q = Number(item.system?.quantity) || 1;
  if (q > 1) await item.update({ "system.quantity": q - 1 });
  else await item.delete();
}

const baseName = (name) => String(name ?? "").trim();

/**
 * Calcula coste, tiempo, nombre resultante y posibles errores sin modificar nada.
 */
export function upgradePlan(actor, item, prop, option = null, pay = true) {
  const def = upgradeDefFor(item, prop);
  if (!item || !def || !PROP[prop]) {
    return { cost: 0, name: "", craft: "", time: "", nextLevel: null, error: loc("Upgrade.Err.unavailable") };
  }
  if (def.conflicts?.some(c => hasProp(item, c))) {
    return { cost: 0, name: item.name, craft: loc(`Upgrade.Craft.${def.craft}`), time: loc(`Upgrade.Time.${def.time}`), nextLevel: null, error: loc("Upgrade.Err.conflict") };
  }
  // Arcane Artillery: los accesorios (miras, empuñaduras, bípode, freno de boca, acoples) van montados en el riel.
  if (RAIL_ATTACHMENTS.has(prop) && !hasProp(item, "aaRail")) {
    return { cost: 0, name: item.name, craft: loc(`Upgrade.Craft.${def.craft}`), time: loc(`Upgrade.Time.${def.time}`), nextLevel: null, error: loc("Upgrade.Err.needsRail") };
  }
  let nextLevel = null;
  if (def.maxLevel) {
    const cur = armorTier(item, prop);
    if (cur >= maxArmorTier(def, item)) {
      return { cost: 0, name: item.name, craft: loc(`Upgrade.Craft.${def.craft}`), time: loc(`Upgrade.Time.${def.time}`), nextLevel: null, error: loc("Upgrade.Err.maxLevel") };
    }
    nextLevel = cur + 1;
  } else if (hasProp(item, prop)) {
    return { cost: 0, name: item.name, craft: loc(`Upgrade.Craft.${def.craft}`), time: loc(`Upgrade.Time.${def.time}`), nextLevel: null, error: loc("Upgrade.Err.already") };
  }

  if (def.optionKind === "terrain" && !TERRAINS.includes(option)) {
    return { cost: 0, name: item.name, craft: loc(`Upgrade.Craft.${def.craft}`), time: loc(`Upgrade.Time.${def.time}`), nextLevel, error: loc("Upgrade.Err.terrain") };
  }

  const qty = isAmmo(item) ? Math.max(1, Math.floor(Number(item.system?.quantity) || 1)) : 1;
  const unitCost = nextUpgradeCost(def, item);
  const rawCost = Math.round((def.perUnit ? unitCost * qty : unitCost) * 100) / 100;
  const kitItem = !def.perUnit ? findUpgradeKit(actor, prop) : null;
  const cost = kitItem ? 0 : rawCost;
  const optCreature = def.optionKind === "creature" ? (VENGEFUL_CREATURES.includes(option) ? option : VENGEFUL_CREATURES[0])
    : def.optionKind === "attractCreature" ? (ATTRACT_CREATURES.includes(option) ? option : ATTRACT_CREATURES[0])
    : def.optionKind === "detectCreature" ? (DETECT_CREATURES.includes(option) ? option : DETECT_CREATURES[0]) : null;
  const optDamage = def.optionKind === "resistDamage" ? (GHESH_RESIST_DAMAGE.includes(option) ? option : GHESH_RESIST_DAMAGE[2])
    : def.optionKind === "elemDamage" ? (GHESH_ELEM_DAMAGE.includes(option) ? option : GHESH_ELEM_DAMAGE[1]) : null;
  const optSkill = def.optionKind === "skill" ? (GHESH_SKILLS.includes(option) ? option : GHESH_SKILLS[0]) : null;
  const optLabel = optCreature ? loc(`Creature.${optCreature}`)
    : optDamage ? loc(`Damage.${optDamage}`)
    : optSkill ? loc(`Skill.${optSkill}`)
    : def.optionKind === "terrain" ? loc(`Terrain.${option}`) : null;
  const tag = nextLevel && optLabel ? `${loc(`Prop.${prop}`)} +${nextLevel} · ${optLabel}`
    : nextLevel ? `${loc(`Prop.${prop}`)} +${nextLevel}`
    : optLabel ? `${loc(`Prop.${prop}`)}: ${optLabel}`
    : loc(`Prop.${prop}`);
  const name = `${baseName(item.name).replace(/\s*\[.*\]\s*$/, "")} [${tag}]`;

  if (pay && !kitItem && purseCp(actor) < Math.round(cost * 100)) {
    return { cost, rawCost, kitItem: null, kitName: null, name, craft: loc(`Upgrade.Craft.${def.craft}`), time: loc(`Upgrade.Time.${def.time}`), nextLevel, error: loc("Enchant.Err.gold", { cost }) };
  }
  return { cost, rawCost, kitItem, kitName: kitItem?.name ?? null, name, craft: loc(`Upgrade.Craft.${def.craft}`), time: loc(`Upgrade.Time.${def.time}`), nextLevel, def, error: null };
}

const STEP_DOWN = { 12: 10, 10: 8, 8: 6, 6: 4, 4: 4 };
const STEP_UP = { 4: 6, 6: 8, 8: 10, 10: 12, 12: 12 };

function parryingActivity() {
  return {
    _id: "aaParrying000000", type: "utility", name: loc("Build.Act.parrying"), sort: 20,
    activation: { type: "reaction", value: 1, condition: loc("Build.Act.parryingWhen"), override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc("PropDesc.aaParrying") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: false, units: "self" },
    target: { prompt: false, override: false, affects: { type: "self" } },
    roll: { formula: "", name: "", prompt: false, visible: false },
    uses: { spent: 0, recovery: [] }
  };
}

function bayonetActivity(item) {
  const dmg = item.system?.damage?.base;
  const num = Number(dmg?.number) || 1;
  const den = Number(dmg?.denomination) || 6;
  return {
    _id: "aaBayonet0000000", type: "attack", name: loc("Build.Act.bayonet"), sort: 20,
    activation: { type: "action", value: 1, condition: "", override: false },
    attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: num, denomination: den, bonus: "@mod", types: ["piercing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    description: { chatFlavor: "" }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: true, value: "5", units: "ft" },
    target: { prompt: true, override: false, affects: { type: "" } },
    uses: { spent: 0, recovery: [] }
  };
}

function returnActivity(item) {
  const dmg = item.system?.damage?.base;
  const num = Number(dmg?.number) || 1;
  const den = Number(dmg?.denomination) || 4;
  const types = dmg?.types?.length ? [...dmg.types] : ["piercing"];
  const props = new Set(item.system?.properties ?? []);
  const bonus = props.has("fin") ? "max(@abilities.str.mod, @abilities.dex.mod)"
    : isRanged(item) ? "@abilities.dex.mod" : "@abilities.str.mod";
  return {
    _id: "aaReturn00000000", type: "damage", name: loc("Build.Act.return"), sort: 20,
    activation: { type: "special", value: 1, condition: loc("Build.Act.returnWhen"), override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    damage: { critical: { allow: false, bonus: "" }, parts: [{ number: num, denomination: den, bonus, types, custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    description: { chatFlavor: "" }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: false, units: "" },
    target: { prompt: true, override: false, affects: { type: "" } },
    uses: { spent: 0, recovery: [] }
  };
}

function lockableActivity() {
  return {
    _id: "aaLockable000000", type: "utility", name: loc("Build.Act.lockable"), sort: 20,
    activation: { type: "action", value: 1, condition: loc("Build.Act.lockableWhen"), override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc("PropDesc.aaLockable") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: false, units: "self" },
    target: { prompt: false, override: false, affects: { type: "self" } },
    roll: { formula: "", name: "", prompt: false, visible: false },
    uses: { spent: 0, recovery: [] }
  };
}

function popOutKnifeActivity() {
  return {
    _id: "aaPopOutKnife000", type: "attack", name: loc("Build.Act.popOutKnife"), sort: 20,
    activation: { type: "action", value: 1, condition: "", override: false },
    attack: { ability: "dex", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: 1, denomination: 4, bonus: "@mod", types: ["piercing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    description: { chatFlavor: "" }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: true, value: "5", units: "ft" },
    target: { prompt: true, override: false, affects: { type: "" } },
    uses: { spent: 0, recovery: [] }
  };
}

function popOutSpearActivity() {
  return {
    _id: "aaPopOutSpear000", type: "attack", name: loc("Build.Act.popOutSpear"), sort: 20,
    activation: { type: "action", value: 1, condition: "", override: false },
    attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: 1, denomination: 6, bonus: "@mod", types: ["piercing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    description: { chatFlavor: "" }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: true, value: "10", units: "ft" },
    target: { prompt: true, override: false, affects: { type: "" } },
    uses: { spent: 0, recovery: [] }
  };
}

function secretCompartmentActivity() {
  return {
    _id: "aaSecretComp0000", type: "utility", name: loc("Build.Act.secretCompartment"), sort: 20,
    activation: { type: "bonus", value: 1, condition: "", override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc("PropDesc.aaSecretCompartment") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: false, units: "self" },
    target: { prompt: false, override: false, affects: { type: "self" } },
    roll: { formula: "", name: "", prompt: false, visible: false },
    uses: { spent: 0, recovery: [] }
  };
}

function spikedArmorActivity() {
  return {
    _id: "aaSpiked00000000", type: "damage", name: loc("Build.Act.spiked"), sort: 20,
    activation: { type: "special", value: 1, condition: loc("Build.Act.spikedWhen"), override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    damage: { critical: { allow: false, bonus: "" }, parts: [{ number: 1, denomination: 4, bonus: "@abilities.str.mod", types: ["piercing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    description: { chatFlavor: loc("PropDesc.aaSpikedArmor") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: true, value: "5", units: "ft" },
    target: { prompt: true, override: false, affects: { type: "creature", count: "1" } },
    uses: { spent: 0, recovery: [] }
  };
}


function gheshAct(id, type, prop, { activation = "action", range = { override: false, units: "self" }, target = { prompt: false, override: false, affects: { type: "self" } }, save = null, damage = null, uses = null, bonus = null, condition = "", name = null, attack = null, healing = null } = {}) {
  const act = {
    _id: id, type, name: name ?? loc(`Build.Act.${prop}`), sort: 20,
    activation: { type: activation, value: 1, condition, override: false },
    consumption: { targets: uses ? [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }] : [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc(`PropDesc.${prop}`) },
    duration: { units: "inst", concentration: false, override: false },
    effects: [], range, target,
    uses: uses ?? { spent: 0, recovery: [] }
  };
  if (type === "utility") act.roll = { formula: "", name: "", prompt: false, visible: false };
  if (save) act.save = save;
  if (damage) act.damage = damage;
  if (healing) act.healing = healing;
  if (type === "attack") {
    act.attack = attack ?? { ability: "", bonus: bonus ?? "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } };
  }
  return act;
}

/** Acción que añade cada mejora. */
const FORGE_ACTS = {
  aaAttracting: () => gheshAct("aaAttracting0000", "save", "aaAttracting", { activation: "special", range: { override: true, value: "30", units: "ft" }, target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, save: { ability: ["wis"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "none", parts: [] } }),
  aaBracing: () => gheshAct("aaBracing0000000", "utility", "aaBracing", { activation: "reaction" }),
  aaDisguised: () => gheshAct("aaDisguised00000", "utility", "aaDisguised", { uses: { max: "3", spent: 0, recovery: [{ period: "day", type: "recoverAll" }] } }),
  aaScalding: () => gheshAct("aaScalding000000", "damage", "aaScalding", { activation: "special", range: { override: true, value: "5", units: "ft" }, target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, damage: { critical: { allow: false, bonus: "" }, parts: [{ number: 1, denomination: 4, bonus: "", types: ["fire"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] } }),
  aaGlamoured: () => gheshAct("aaGlamoured00000", "utility", "aaGlamoured"),
  aaDuplicit: () => gheshAct("aaDuplicit000000", "utility", "aaDuplicit", { range: { override: true, value: "30", units: "ft" } }),
  aaEtherealness: () => gheshAct("aaEthereal000000", "utility", "aaEtherealness", { uses: { max: "1", spent: 0, recovery: [{ period: "day", type: "recoverAll" }] } }),
  aaInvulnerable: () => gheshAct("aaInvulnAct00000", "utility", "aaInvulnerable", { uses: { max: "1", spent: 0, recovery: [{ period: "day", type: "recoverAll" }] } }),
  aaIlluminating: () => gheshAct("aaIlluminat00000", "utility", "aaIlluminating"),
  aaBeastSinger: () => gheshAct("aaBeastSing00000", "save", "aaBeastSinger", { activation: "special", range: { override: true, value: "15", units: "ft" }, target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, save: { ability: ["wis"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "none", parts: [] } }),
  aaStaggering: () => gheshAct("aaStaggering0000", "save", "aaStaggering", { activation: "action", range: { override: false, units: "" }, target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, save: { ability: ["con"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "none", parts: [] }, uses: { max: "3", spent: 0, recovery: [{ period: "day", type: "recoverAll" }] } }),
  aaTranquilizer: () => gheshAct("aaTranquil000000", "save", "aaTranquilizer", { activation: "action", range: { override: false, units: "" }, target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, save: { ability: ["con"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "none", parts: [] }, uses: { max: "3", spent: 0, recovery: [{ period: "day", type: "recoverAll" }] } }),
  aaUppercut: () => gheshAct("aaUppercut000000", "save", "aaUppercut", { activation: "action", range: { override: true, value: "5", units: "ft" }, target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, save: { ability: ["con"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "none", parts: [] } }),
  aaWideStrike: () => gheshAct("aaWideStrike0000", "attack", "aaWideStrike", { activation: "action", range: { override: true, value: "5", units: "ft" }, target: { prompt: true, override: false, affects: { type: "creature", count: "2" } }, damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: 1, denomination: 6, bonus: "@mod", types: ["slashing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] } }),
  aaGrappling: () => gheshAct("aaGrappling00000", "save", "aaGrappling", { activation: "special", range: { override: false, units: "" }, target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, save: { ability: ["str"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "none", parts: [] }, uses: { max: "5", spent: 0, recovery: [{ period: "day", type: "recoverAll" }] } }),
  aaWondrous: () => gheshAct("aaWondrous000000", "utility", "aaWondrous", { range: { override: true, value: "30", units: "ft" }, uses: { max: "1", spent: 0, recovery: [] } }),
  aaDancing: () => gheshAct("aaDancing0000000", "utility", "aaDancing", { activation: "bonus", range: { override: true, value: "30", units: "ft" } }),
  aaSwitching: () => gheshAct("aaSwitching00000", "save", "aaSwitching", { activation: "special", range: { override: false, units: "" }, target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, save: { ability: ["wis"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "none", parts: [] } }),
  aaPathArcane: () => gheshAct("aaPathArcane0000", "utility", "aaPathArcane", { activation: "bonus" }),
  aaPathBrutal: () => gheshAct("aaPathBrutal0000", "utility", "aaPathBrutal", { activation: "reaction" }),
  aaPathSwift: () => gheshAct("aaPathSwift00000", "utility", "aaPathSwift", { activation: "reaction" }),
  aaUnderslungFlamer: () => gheshAct("aaUnderFlamer000", "save", "aaUnderslungFlamer", { activation: "action", range: { override: true, units: "self" }, target: { prompt: true, override: false, template: { count: "1", contiguous: false, type: "cone", size: "15", width: "", height: "", units: "ft" }, affects: { type: "creature", count: "" } }, save: { ability: ["dex"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "half", parts: [{ number: 6, denomination: 6, bonus: "", types: ["fire"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] }, uses: { max: "1", spent: 0, recovery: [{ period: "lr", type: "recoverAll" }] } }),
  aaUnderslungShotgun: () => gheshAct("aaUnderShotgun00", "save", "aaUnderslungShotgun", { activation: "action", range: { override: true, units: "self" }, target: { prompt: true, override: false, template: { count: "1", contiguous: false, type: "line", size: "15", width: "5", height: "", units: "ft" }, affects: { type: "creature", count: "" } }, save: { ability: ["dex"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "half", parts: [{ number: 1, denomination: 8, bonus: "", types: ["bludgeoning"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] } }),
  aaBurstMech: (item) => gheshAct("aaBurstFire00000", "save", "aaBurstFire", { activation: "action", name: loc("Build.Act.burstFire"), range: { override: false, units: "" }, target: { prompt: true, override: false, template: { count: "1", contiguous: false, type: "cube", size: "10", width: "", height: "", units: "ft" }, affects: { type: "creature", count: "" } }, save: { ability: ["dex"], dc: { calculation: "", formula: "8 + @prof + @abilities.dex.mod" } }, damage: { onSave: "none", parts: [{ number: Number(item.system?.damage?.base?.number) || 1, denomination: Number(item.system?.damage?.base?.denomination) || 8, bonus: "", types: ([...(item.system?.damage?.base?.types ?? [])].length ? [...item.system.damage.base.types] : ["piercing"]), custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] } }),
  aaDeflect: () => gheshAct("aaDeflect0000000", "utility", "aaDeflect", { activation: "reaction", name: loc("Build.Act.deflect") }),
  aaDoubleEnded: () => gheshAct("aaDoubleEnded000", "attack", "aaDoubleEnded", { activation: "bonus", name: loc("Build.Act.doubleEnded"), range: { override: true, value: "5", units: "ft" }, attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } }, damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: 1, denomination: 4, bonus: "@mod", types: ["bludgeoning"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] } }),
  aaLucky: () => gheshAct("aaLucky000000000", "utility", "aaLucky", { activation: "special", name: loc("Build.Act.lucky"), uses: { max: "1", spent: 0, recovery: [{ period: "sr", type: "recoverAll" }] } }),
  aaHalting: () => gheshAct("aaHalting0000000", "utility", "aaHalting", { activation: "reaction" }),
  aaDefiant: () => gheshAct(DEFIANT, "utility", "aaDefiant", { activation: "reaction", uses: { max: "1", spent: 0, recovery: [{ period: "sr", type: "recoverAll" }] } }),
  aaRepeatingMod: () => ({ ...gheshAct(REPEAT_SHOT, "attack", "aaRepeatingMod", { activation: "special", target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }, damage: { critical: { bonus: "" }, includeBase: true, parts: [] } }),
    attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value: "ranged", classification: "weapon" } } }),
  aaBloodied: () => gheshAct("aaBloodied000000", "heal", "aaBloodied", { activation: "special", name: loc("Build.Act.bloodied"), target: { prompt: false, override: true, affects: { type: "self", count: "1" } }, healing: { number: 2, denomination: 6, bonus: "", types: ["healing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } } })
};
/** Sus nombres, para las que se guardaron con la clave del texto en vez del nombre (hasta la 2.12). */
export const forgeActNames = () => ({ aaBurstFire00000: loc("Build.Act.burstFire"), aaDeflect0000000: loc("Build.Act.deflect"), aaDoubleEnded000: loc("Build.Act.doubleEnded"), aaLucky000000000: loc("Build.Act.lucky"),
  aaBloodied000000: loc("Build.Act.bloodied"), aaReload00000000: loc("Build.Act.reload"), aaQuickRel000000: loc("Upgrade.QuickReleaseAct") });
/** La acción de una mejora, recién hecha; null si no añade ninguna. */
export const forgeActivity = (prop, item) => FORGE_ACTS[prop]?.(item) ?? null;

function bashingActivity() {
  return {
    _id: "aaBashing0000000", type: "attack", name: loc("Build.Act.bashing"), sort: 20,
    activation: { type: "action", value: 1, condition: "", override: false },
    attack: { ability: "str", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: 1, denomination: 6, bonus: "@mod", types: ["bludgeoning"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    description: { chatFlavor: loc("PropDesc.aaBashing") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: true, value: "5", units: "ft" },
    target: { prompt: true, override: false, affects: { type: "" } }, uses: { spent: 0, recovery: [] }
  };
}

function tripperActivity() {
  return {
    _id: "aaTripper0000000", type: "save", name: loc("Build.Act.tripper"), sort: 20,
    activation: { type: "action", value: 1, condition: "", override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc("PropDesc.aaTripper") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: true, value: "10", units: "ft" },
    target: { prompt: true, override: false, affects: { type: "creature", count: "1" } },
    save: { ability: ["str"], dc: { calculation: "", formula: "10 + @prof" } },
    damage: { onSave: "none", parts: [] }, uses: { spent: 0, recovery: [] }
  };
}

function venomousActivity() {
  return {
    _id: "aaVenomous000000", type: "save", name: loc("Build.Act.venomous"), sort: 20,
    activation: { type: "reaction", value: 1, condition: loc("Build.Act.venomousWhen"), override: false },
    consumption: { targets: [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc("PropDesc.aaVenomous") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: true, value: "5", units: "ft" },
    target: { prompt: true, override: false, affects: { type: "creature", count: "1" } },
    save: { ability: ["con"], dc: { calculation: "", formula: "10 + @prof" } },
    damage: { onSave: "half", parts: [{ number: 2, denomination: 6, bonus: "", types: ["poison"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    uses: { max: "1", spent: 0, recovery: [{ period: "sr", type: "recoverAll" }] }
  };
}

function blazingActivity() {
  return {
    _id: "aaBlazing0000000", type: "damage", name: loc("Build.Act.blazing"), sort: 20,
    activation: { type: "special", value: 1, condition: "", override: false },
    consumption: { targets: [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc("PropDesc.aaBlazing") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: false, units: "" },
    target: { prompt: true, override: false, affects: { type: "creature", count: "1" } },
    damage: { critical: { allow: false, bonus: "" }, parts: [{ number: 1, denomination: 6, bonus: "", types: ["fire"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    uses: { max: "3", spent: 0, recovery: [{ period: "day", type: "recoverAll" }] }
  };
}

/** Aplica la mejora de forja al objeto (y cobra el oro si `pay` es true). */
const FORGED_LIKE_SERIAL = new Set(["aaHardened", "aaSkewering", "aaBurnished"]);
export async function applyUpgrade(actor, item, prop, option = null, { pay = true } = {}) {
  const plan = upgradePlan(actor, item, prop, option, pay);
  if (plan.error) throw new Error(plan.error);
  if (pay) {
    if (plan.kitItem) await consumeOne(plan.kitItem);
    else if (!(await payGold(actor, plan.cost))) throw new Error(loc("Enchant.Err.gold", { cost: plan.cost }));
  }

  const prevProps = new Set(item.system?.properties ?? []);
  const props = new Set(prevProps);
  props.add(prop);
  if (prop === "aaLongshotSight" && isWeapon(item)) props.add("hvy");
  if (prop === "aaLightFrame" && isWeapon(item)) props.delete("hvy");
  if (prop === "aaBurstMech") props.add("aaBurstFire");
  if (prop === "aaAutoMech") props.add("aaAutomatic");
  const isWeap = isWeapon(item);
  if (prop === "aaStrengthened" && isWeap) {
    props.add("hvy");
    props.delete("fin");
    props.delete("lgt");
  }
  if (prop === "aaLightened" && isWeap) {
    props.add("lgt");
    props.add("fin");
  }
  if (prop === "aaFinesseConv" && isWeap) {
    props.add("fin");
  }
  if (prop === "aaMuffled") {
    props.delete("stealthDisadvantage");
  }
  if (prop === "aaDecorated") {
    props.add("foc");
  }
  const price = item.system?.price ?? { value: 0, denomination: "gp" };
  const addPerItem = plan.def.perUnit ? nextUpgradeCost(plan.def, item) : plan.rawCost;
  const denomCp = CP[price.denomination] ?? 100;
  const newPrice = Math.round((Number(price.value || 0) + (addPerItem * 100) / denomCp) * 100) / 100;

  const update = {
    "system.properties": [...props],
    "system.price.value": newPrice
  };

  if (plan.nextLevel) {
    update[`flags.${MODULE_ID}.props.${prop}`] = plan.nextLevel;
    if (prop === "aaBolstered" || prop === "aaLightened") {
      const baseAc = Number(item.system?.armor?.value);
      if (Number.isFinite(baseAc)) {
        update["system.armor.value"] = baseAc + (prop === "aaBolstered" ? 1 : -1);
      }
    }
  }
  if (prop === "aaVengeful") {
    update[`flags.${MODULE_ID}.vengefulCreature`] = VENGEFUL_CREATURES.includes(option) ? option : VENGEFUL_CREATURES[0];
  }
  if (prop === "aaElementalEdge") {
    update[`flags.${MODULE_ID}.elementalEdgeType`] = GHESH_ELEM_DAMAGE.includes(option) ? option : GHESH_ELEM_DAMAGE[1];
  }
  if (prop === "aaResistant") {
    update[`flags.${MODULE_ID}.resistantType`] = GHESH_RESIST_DAMAGE.includes(option) ? option : GHESH_RESIST_DAMAGE[2];
  }
  if (prop === "aaElementalAffinity") {
    update[`flags.${MODULE_ID}.elementalAffinityType`] = GHESH_ELEM_DAMAGE.includes(option) ? option : GHESH_ELEM_DAMAGE[1];
  }
  if (prop === "aaSkillChecker") {
    update[`flags.${MODULE_ID}.skillChecker`] = GHESH_SKILLS.includes(option) ? option : GHESH_SKILLS[0];
  }
  if (prop === "aaAttracting") {
    update[`flags.${MODULE_ID}.attractingCreature`] = ATTRACT_CREATURES.includes(option) ? option : ATTRACT_CREATURES[0];
  }
  if (prop === "aaDetecting") {
    update[`flags.${MODULE_ID}.detectingCreature`] = DETECT_CREATURES.includes(option) ? option : DETECT_CREATURES[0];
  }
  if (prop === "aaWondrous") {
    update[`flags.${MODULE_ID}.wondrousCreature`] = VENGEFUL_CREATURES.includes(option) ? option : VENGEFUL_CREATURES[0];
  }
  if ((prop === "aaBalancedThrow" || prop === "aaScoped" || prop === "aaRifledBarrel" || prop === "aaHeavyBarrel" || prop === "aaLightBarrel") && isWeap) {
    const incV = prop === "aaBalancedThrow" ? 15 : prop === "aaHeavyBarrel" ? 10 : prop === "aaLightBarrel" ? -10 : 30;
    const incL = prop === "aaBalancedThrow" ? 15 : prop === "aaRifledBarrel" ? 10 : prop === "aaHeavyBarrel" ? 20 : prop === "aaLightBarrel" ? -20 : 30;
    const v = Number(item.system?.range?.value);
    const l = Number(item.system?.range?.long);
    if (Number.isFinite(v) && v > 0) update["system.range.value"] = Math.max(5, v + incV);
    if (Number.isFinite(l) && l > 0) update["system.range.long"] = Math.max(5, l + incL);
  }
  const wtDelta = { aaTelescopicSight: 0.25, aaLongshotSight: 2, aaUnderslungFlamer: 2, aaUnderslungShotgun: 3, aaStock: 0.5, aaHeavyBarrel: 1, aaLightBarrel: -1, aaLightFrame: -2 }[prop];
  if (wtDelta) {
    const curW = Number(item.system?.weight?.value) || 0;
    update["system.weight.value"] = Math.max(prop === "aaLightFrame" ? 1 : 0.25, Math.round((curW + wtDelta) * 100) / 100);
  }
  if (prop === "aaMagCapacity" && isWeap) {
    const step = hasProp(item, "two") ? 6 : 8;
    const rKey = hasProp(item, "aaLongLoad") ? "aaLongLoad" : "aaReload";
    const curCap = Number(propValue(item, rKey)) || 1;
    update[`flags.${MODULE_ID}.props.${rKey}`] = String(curCap + step);
  }
  if ((prop === "aaTightChoke" || prop === "aaWideChoke") && isWeap) {
    const isLine = prop === "aaTightChoke";
    update[`flags.${MODULE_ID}.props.aaScatter`] = { shape: isLine ? "line" : "cone", size: isLine ? 15 : 20 };
    const scAct = item.system?.activities?.get?.("aaScatter0000000");
    if (scAct) {
      update["system.activities.aaScatter0000000.target.template.type"] = isLine ? "line" : "cone";
      update["system.activities.aaScatter0000000.target.template.size"] = isLine ? "15" : "20";
      update["system.activities.aaScatter0000000.target.template.width"] = isLine ? "15" : "";
    }
  }
  if (prop === "aaBashing" && !item.system?.activities?.get?.("aaBashing0000000")) {
    update["system.activities.aaBashing0000000"] = bashingActivity();
  }
  if (prop === "aaTripper" && !item.system?.activities?.get?.("aaTripper0000000")) {
    update["system.activities.aaTripper0000000"] = tripperActivity();
  }
  if (prop === "aaVenomous" && !item.system?.activities?.get?.("aaVenomous000000")) {
    update["system.activities.aaVenomous000000"] = venomousActivity();
  }
  if (prop === "aaBlazing" && !item.system?.activities?.get?.("aaBlazing0000000")) {
    update["system.activities.aaBlazing0000000"] = blazingActivity();
  }
  const built = forgeActivity(prop, item);
  if (built) {
    const fx = forgeEffect(item, prop);
    if (fx) built.effects = [{ _id: fx._id }];
    if (!item.system?.activities?.get?.(built._id)) update[`system.activities.${built._id}`] = built;
  }
  if (prop === "aaTwinNock" && isWeap) {
    const curModes = Array.isArray(item.system?.attackModes) ? [...item.system.attackModes] : [];
    if (!curModes.some(m => m?.value === "twinNock")) {
      curModes.push({ value: "twinNock", label: loc("Mode.twinNock") });
      update["system.attackModes"] = curModes;
    }
  }
  if (prop === "aaCamouflaged" && option) {
    update[`flags.${MODULE_ID}.props.aaCamouflaged`] = option;
  }
  if (prop === "aaModEnhancedRail" && isWeap) {
    const v = Number(item.system?.range?.value);
    if (Number.isFinite(v) && v > 0) update["system.range.value"] = v + 10;
  }
  if (prop === "aaLLRepeatingCrossbow" && isWeap) {
    const idn = `${item.name ?? ""} ${item.system?.type?.baseItem ?? ""}`.toLowerCase();
    const shots = /hand|mano/.test(idn) ? 8 : /heavy|pesada/.test(idn) ? 4 : 6;
    props.delete("lod");
    props.add("aaLLReload");
    props.add("aaLLRepeating");
    update[`flags.${MODULE_ID}.props.aaLLReload`] = String(shots);
    if (item.system?.type?.value === "simpleR") update["system.type.value"] = "martialR";
    if (!item.system?.activities?.get?.("aaReload00000000")) {
      update["system.activities.aaReload00000000"] = gheshAct("aaReload00000000", "utility", "aaLLReload", { activation: "action", name: loc("Build.Act.reload") });
    }
  }
  if (prop === "aaModLightBuild" && isWeap) {
    if (props.has("hvy")) props.delete("hvy");
    else props.add("lgt");
  }
  if (["aaModArcaneReceiver1", "aaModArcaneReceiver2", "aaModArcaneReceiver3", "aaModHexBreakerRifling", "aaModOilTank", "aaModSeekerScope", "aaModSpellSink", "aaModDevilScope", "aaModPrismaticFocuser", "aaModVolcanicRifling"].includes(prop) && !item.system?.attunement) {
    update["system.attunement"] = "required";
  }
  if (prop === "aaModBayonet" && !item.system?.activities?.get?.("aaModBayonet0000")) {
    update["system.activities.aaModBayonet0000"] = gheshAct("aaModBayonet0000", "attack", "aaModBayonet", {
      activation: "action",
      attack: { ability: "dex", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } },
      damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: 1, denomination: 4, bonus: "@mod", types: ["piercing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" } }] }
    });
  }
  if (prop === "aaBayonetted" && !item.system?.activities?.get?.("aaBayonet0000000")) {
    update["system.activities.aaBayonet0000000"] = bayonetActivity(item);
  }
  if (prop === "aaLockable" && !item.system?.activities?.get?.("aaLockable000000")) {
    update["system.activities.aaLockable000000"] = lockableActivity();
  }
  if (prop === "aaQuickRelease" && !item.system?.activities?.get?.("aaQuickRel000000")) {
    update["system.activities.aaQuickRel000000"] = gheshAct("aaQuickRel000000", "utility", "aaQuickRelease", {
      activation: "action",
      name: loc("Upgrade.QuickReleaseAct")
    });
  }
  // Endurecida, Empaladora, Bruñida y Aparatosa: lo mismo que trae una pieza de serie.
  const serial = FORGED_LIKE_SERIAL.has(prop) ? armorPropParts(prop, { seed: item.id, img: item.img }, buildTools) : null;
  for (const [id, act] of Object.entries(serial?.activities ?? {})) if (!item.system?.activities?.get?.(id)) update[`system.activities.${id}`] = act;
  if (prop === "aaSpikedArmor" && !item.system?.activities?.get?.("aaSpiked00000000")) {
    update["system.activities.aaSpiked00000000"] = spikedArmorActivity();
  }
  if (prop === "aaParrying" && !item.system?.activities?.get?.("aaParrying000000")) {
    update["system.activities.aaParrying000000"] = parryingActivity();
  }
  if (prop === "aaReturn" && !item.system?.activities?.get?.("aaReturn00000000")) {
    update["system.activities.aaReturn00000000"] = returnActivity(item);
  }
  if (prop === "aaPopOutKnife" && !item.system?.activities?.get?.("aaPopOutKnife000")) {
    update["system.activities.aaPopOutKnife000"] = popOutKnifeActivity();
  }
  if (prop === "aaPopOutSpear" && !item.system?.activities?.get?.("aaPopOutSpear000")) {
    update["system.activities.aaPopOutSpear000"] = popOutSpearActivity();
  }
  if (prop === "aaSecretCompartment" && !item.system?.activities?.get?.("aaSecretComp0000")) {
    update["system.activities.aaSecretComp0000"] = secretCompartmentActivity();
  }
  if ((prop === "aaLightened" || prop === "aaParrying") && isWeap) {
    const den = Number(item.system?.damage?.base?.denomination);
    if (STEP_DOWN[den] && STEP_DOWN[den] !== den) {
      update["system.damage.base.denomination"] = STEP_DOWN[den];
    }
  }
  if ((prop === "aaSuperiorDie" || prop === "aaEnhancedMod") && isWeap) {
    const den = Number(item.system?.damage?.base?.denomination);
    if (STEP_UP[den] && STEP_UP[den] !== den) {
      update["system.damage.base.denomination"] = STEP_UP[den];
    }
    const vden = Number(item.system?.damage?.versatile?.denomination);
    if (STEP_UP[vden] && STEP_UP[vden] !== vden) {
      update["system.damage.versatile.denomination"] = STEP_UP[vden];
    }
  }

  if (prop === "aaHeated" && isWeap) {
    const den = Number(update["system.damage.base.denomination"] ?? item.system?.damage?.base?.denomination);
    if (den) Object.assign(update, buildActivityPartPatch(item, "aaHeated", { number: 1, denomination: den, type: "fire" }));
  }
  if (prop === "aaElementalEdge" && isWeap) {
    const lvl = plan.nextLevel ?? 1;
    const elemType = update[`flags.${MODULE_ID}.elementalEdgeType`] ?? "fire";
    Object.assign(update, buildActivityPartPatch(item, "aaElementalEdge", { number: 1, denomination: lvl >= 2 ? 6 : 4, type: elemType }));
  }

  update["system.properties"] = [...props];
  if (MAGIC_UPGRADES.has(prop)) {
    magicUpdate(item, update, { add: true });
    for (const p of update["system.properties"]) props.add(p);
  }
  const addedProps = [...props].filter(p => !prevProps.has(p) && p !== "mgc");
  const deletedProps = [...prevProps].filter(p => !props.has(p));
  const prevHist = item.flags?.[MODULE_ID]?.upgradeHistory?.[prop] ?? {};
  const magKey = prop === "aaMagCapacity" ? (hasProp(item, "aaLongLoad") ? "aaLongLoad" : "aaReload") : null;
  update[`flags.${MODULE_ID}.upgradeHistory.${prop}`] = {
    priceDelta: (Number(prevHist.priceDelta) || 0) + (newPrice - (Number(price.value) || 0)),
    acDelta: (Number(prevHist.acDelta) || 0) + (Number.isFinite(update["system.armor.value"]) ? update["system.armor.value"] - (Number(item.system?.armor?.value) || 0) : 0),
    rangeDeltaV: (Number(prevHist.rangeDeltaV) || 0) + (Number.isFinite(update["system.range.value"]) ? update["system.range.value"] - (Number(item.system?.range?.value) || 0) : 0),
    rangeDeltaL: (Number(prevHist.rangeDeltaL) || 0) + (Number.isFinite(update["system.range.long"]) ? update["system.range.long"] - (Number(item.system?.range?.long) || 0) : 0),
    weightDelta: (Number(prevHist.weightDelta) || 0) + (Number.isFinite(update["system.weight.value"]) ? update["system.weight.value"] - (Number(item.system?.weight?.value) || 0) : 0),
    denBefore: prevHist.denBefore ?? (Number(item.system?.damage?.base?.denomination) || null),
    vdenBefore: prevHist.vdenBefore ?? (Number(item.system?.damage?.versatile?.denomination) || null),
    prevMagProp: magKey ? (prevHist.prevMagProp ?? { key: magKey, val: propValue(item, magKey) ?? null }) : prevHist.prevMagProp ?? null,
    prevScatter: (prop === "aaTightChoke" || prop === "aaWideChoke") ? (prevHist.prevScatter ?? propValue(item, "aaScatter") ?? null) : prevHist.prevScatter ?? null,
    // El grado con que venía de fábrica, para volver a él al quitar la mejora.
    ...(plan.nextLevel ? { baseTier: prevHist.baseTier ?? (prevHist.priceDelta === undefined ? plan.nextLevel - 1 : 0), baseValue: prevHist.baseValue ?? (prevHist.priceDelta === undefined ? propValue(item, prop) : null) } : {}),
    ...(prop === "aaLLRepeatingCrossbow" ? { hadReload: Boolean(item.system?.activities?.get?.("aaReload00000000")), typeBefore: item.system?.type?.value ?? null, reloadBefore: propValue(item, "aaLLReload") ?? null } : {}),
    addedProps: [...new Set([...(prevHist.addedProps ?? []), ...addedProps])],
    deletedProps: [...new Set([...(prevHist.deletedProps ?? []), ...deletedProps])],
    addedAttune: Boolean(prevHist.addedAttune || (update["system.attunement"] === "required" && !item.system?.attunement))
  };
  await item.update(update);

  const linked = forgeEffect(item, prop);
  if (linked && item.createEmbeddedDocuments && !item.effects?.some?.(e => (e.id ?? e._id) === linked._id)) await item.createEmbeddedDocuments("ActiveEffect", [linked], { keepId: true });
  if (prop === "aaPocketHolding" && item.actor?.createEmbeddedDocuments) await item.actor.createEmbeddedDocuments("Item", [pocketData(item)]);
  if (serial?.effects.length && item.createEmbeddedDocuments) await item.createEmbeddedDocuments("ActiveEffect", serial.effects, { keepId: true });
  // Active Effects automáticos para mejoras pasivas de armadura (Ghesh)
  const aeKey = {
    aaFinned: "finned", aaNimbleArmor: "nimbleArmor", aaHealthy: "healthy", aaHeavyArmorMod: "heavyArmorMod",
    aaShielded: "shielded", aaSpeedy: "speedy", aaMithralWeaved: "mithralWeaved", aaResistant: "resistant",
    aaElementalAffinity: "elementalAffinity", aaSkillChecker: "skillChecker", aaInvulnerable: "invulnerable", aaProtected: "protected"
  }[prop];
  if (aeKey && item.createEmbeddedDocuments) {
    const oldEff = item.effects?.find?.(e => e.flags?.[MODULE_ID]?.upgradeKey === prop);
    if (oldEff?.delete) await oldEff.delete();
    const lvl = plan.nextLevel ?? 1;
    const resDmg = GHESH_RESIST_DAMAGE.includes(option) ? option : GHESH_RESIST_DAMAGE[2];
    const elemDmg = GHESH_ELEM_DAMAGE.includes(option) ? option : GHESH_ELEM_DAMAGE[1];
    const sk = GHESH_SKILLS.includes(option) ? option : GHESH_SKILLS[0];
    const changes = prop === "aaFinned" ? [aeChange("system.attributes.movement.swim", "upgrade", "30")]
      : prop === "aaNimbleArmor" ? [aeChange("system.attributes.init.bonus", "add", String(lvl))]
      : prop === "aaHealthy" ? [aeChange("system.traits.ci.value", "add", "diseased")]
      : prop === "aaHeavyArmorMod" ? [aeChange("system.attributes.movement.walk", "add", "-5")]
      : prop === "aaShielded" || prop === "aaMithralWeaved" ? [aeChange("system.attributes.ac.bonus", "add", String(lvl))]
      : prop === "aaSpeedy" ? [aeChange("system.attributes.movement.walk", "add", "10")]
      : prop === "aaResistant" ? [aeChange("system.traits.dr.value", "add", resDmg)]
      : prop === "aaElementalAffinity" ? [aeChange(lvl >= 2 ? "system.traits.di.value" : "system.traits.dr.value", "add", elemDmg)]
      : prop === "aaSkillChecker" ? [aeChange(`system.skills.${sk}.bonuses.check`, "add", "+1d4")]
      : prop === "aaInvulnerable" ? ["bludgeoning", "piercing", "slashing"].map(t => aeChange("system.traits.dr.value", "add", t))
      : prop === "aaProtected" ? [aeChange("flags.armas-ampliadas.protected", "override", "true")]
      : [];
    if (changes.length) {
      await item.createEmbeddedDocuments("ActiveEffect", [{
        name: `${loc(`Prop.${prop}`)}${plan.nextLevel ? ` +${plan.nextLevel}` : ""}`,
        img: item.img, transfer: true, disabled: false, changes,
        flags: { [MODULE_ID]: { upgradeKey: prop } }
      }]);
    }
  }

  // Active Effect automático para Senda veloz + Templado marcial R2+ en arma cuerpo a cuerpo sutil (+1d4 iniciativa)
  const finalImp = prop === "aaMartialImp" ? (plan.nextLevel ?? 1) : armorTier(item, "aaMartialImp");
  if ((prop === "aaPathSwift" || prop === "aaMartialImp") && isMelee(item) && props.has("fin") && props.has("aaPathSwift") && finalImp >= 2 && item.createEmbeddedDocuments) {
    const oldSwift = item.effects?.find?.(e => e.flags?.[MODULE_ID]?.upgradeKey === "aaPathSwiftInit");
    if (!oldSwift) {
      await item.createEmbeddedDocuments("ActiveEffect", [{
        name: `${loc("Prop.aaPathSwift")} (+1d4 Init)`,
        img: item.img, transfer: true, disabled: false,
        changes: [aeChange("system.attributes.init.bonus", "add", "1d4")],
        flags: { [MODULE_ID]: { upgradeKey: "aaPathSwiftInit" } }
      }]);
    }
  }

  const extraLabel = plan.nextLevel ? `+${plan.nextLevel}` : prop === "aaCamouflaged" ? loc(`Terrain.${option}`) : undefined;
  const text = loc("Upgrade.Card", { name: actor.name, item: item.name, craft: plan.craft, time: plan.time, cost: plan.cost });
  const body = `<p>${esc(text)}</p><p>${propBadge(prop, extraLabel)}</p><p class="aa-muted">${esc(loc(`PropDesc.${prop}`))}</p>`;
  await ChatMessage.create({
    content: chatCard({ img: item.img, title: loc("Upgrade.Title"), subtitle: item.name, body }),
    speaker: { alias: actor.name },
    flags: { [MODULE_ID]: { kind: "upgrade" } }
  });
  await syncWeaponBane(item).catch(() => {});
  return item;
}

const UPGRADE_KEYS = new Set(UPGRADE_DEFS.map(d => d.key));
const UPGRADE_ACTIVITY_IDS = {
  aaHalting: "aaHalting0000000", aaDefiant: DEFIANT, aaRepeatingMod: REPEAT_SHOT,
  ...ARMOR_PROP_ACTIVITY_IDS,
  aaBashing: "aaBashing0000000", aaTripper: "aaTripper0000000", aaVenomous: "aaVenomous000000", aaBlazing: "aaBlazing0000000",
  aaAttracting: "aaAttracting0000", aaBracing: "aaBracing0000000", aaDisguised: "aaDisguised00000", aaScalding: "aaScalding000000",
  aaGlamoured: "aaGlamoured00000", aaDuplicit: "aaDuplicit000000", aaEtherealness: "aaEthereal000000", aaInvulnerable: "aaInvulnAct00000",
  aaIlluminating: "aaIlluminat00000", aaBeastSinger: "aaBeastSing00000", aaStaggering: "aaStaggering0000", aaTranquilizer: "aaTranquil000000",
  aaUppercut: "aaUppercut000000", aaWideStrike: "aaWideStrike0000", aaGrappling: "aaGrappling00000", aaWondrous: "aaWondrous000000",
  aaDancing: "aaDancing0000000", aaSwitching: "aaSwitching00000", aaPathArcane: "aaPathArcane0000", aaPathBrutal: "aaPathBrutal0000",
  aaPathSwift: "aaPathSwift00000", aaUnderslungFlamer: "aaUnderFlamer000", aaUnderslungShotgun: "aaUnderShotgun00",
  aaBayonetted: "aaBayonet0000000", aaLockable: "aaLockable000000", aaQuickRelease: "aaQuickRel000000",
  aaSpikedArmor: "aaSpiked00000000", aaParrying: "aaParrying000000", aaReturn: "aaReturn00000000",
  aaPopOutKnife: "aaPopOutKnife000", aaPopOutSpear: "aaPopOutSpear000", aaSecretCompartment: "aaSecretComp0000", aaModBayonet: "aaModBayonet0000",
  aaBurstMech: "aaBurstFire00000", aaDeflect: "aaDeflect0000000", aaDoubleEnded: "aaDoubleEnded000", aaLucky: "aaLucky000000000", aaBloodied: "aaBloodied000000"
};

/**
 * Mejoras de la Forja aplicadas al objeto. Muchas mejoras comparten clave con una propiedad que el arma puede traer de serie
 * (Brutal, Desviar, Defensiva…), así que sólo cuenta lo que pasó por la Forja: applyUpgrade deja su rastro en upgradeHistory.
 * Lo que el arma trae de serie, lo que el DJ le da a una arma improvisada o lo añadido a mano en la ficha es propiedad del arma.
 * Los mods de arma de fuego (con ranura) son siempre piezas montadas: ninguna arma los trae de serie.
 */
const MOD_KEYS = new Set(LL_PROPERTIES.filter(p => p.modSlot).map(p => p.key));
export function appliedUpgrades(item) {
  if (!item) return [];
  const hist = item.flags?.[MODULE_ID]?.upgradeHistory ?? {};
  return [...(item.system?.properties ?? [])].filter(p => UPGRADE_KEYS.has(p) && (hist[p] || MOD_KEYS.has(p)));
}

/** Retira una mejora de forja concreta del objeto, limpiando sus flags, actividades y efectos. */
export async function removeUpgrade(actor, item, prop) {
  if (!item || !prop) return item;
  if (prop === "aaPocketHolding" && !await removePocket(item.actor, item)) return item;
  const props = new Set(item.system?.properties ?? []);
  const hist = item.flags?.[MODULE_ID]?.upgradeHistory?.[prop] ?? null;
  const baseTier = Number(hist?.baseTier) || 0;
  if (!baseTier) props.delete(prop);
  for (const ap of hist?.addedProps ?? []) {
    if (ap === "mgc") continue; // la lleva magicUpdate
    if (ap === "foc" && item.flags?.[MODULE_ID]?.material === "deepCrystal") continue;
    props.delete(ap);
  }
  for (const dp of hist?.deletedProps ?? []) props.add(dp);
  if (prop === "aaDecorated" && item.flags?.[MODULE_ID]?.material !== "deepCrystal") props.delete("foc");
  if (prop === "aaMuffled") props.add("stealthDisadvantage");
  if (prop === "aaLLRepeatingCrossbow" && !hist?.hadReload) {
    props.delete("aaLLReload");
    props.delete("aaLLRepeating");
  }

  const update = { "system.properties": [...props] };
  if (baseTier && hist.baseValue !== null && hist.baseValue !== undefined) update[`flags.${MODULE_ID}.props.${prop}`] = hist.baseValue;
  else unsetPath(update, `flags.${MODULE_ID}.props.${prop}`);
  unsetPath(update, `flags.${MODULE_ID}.upgradeHistory.${prop}`);
  magicUpdate(item, update, { legacyNotMagic: Boolean(hist?.addedProps?.includes("mgc")) });
  // La sintonización que pidió esta mejora se quita si nada más la pide.
  const f0 = item.flags?.[MODULE_ID] ?? {};
  const stillAttune = f0.arcane?.length || f0.nybor?.length || f0.runestone || [...props].some(p => ATTUNE_MODS.has(p));
  if (hist?.addedAttune && !stillAttune) update["system.attunement"] = "";
  if (prop === "aaLLRepeatingCrossbow") {
    if (hist?.typeBefore ? hist.typeBefore === "simpleR" : item.system?.type?.value === "martialR" && /light|ligera/.test(`${item.name ?? ""} ${item.system?.type?.baseItem ?? ""}`.toLowerCase())) {
      update["system.type.value"] = "simpleR";
    }
    if (!hist?.hadReload && item.system?.activities?.get?.("aaReload00000000")) unsetPath(update, "system.activities.aaReload00000000");
  }
  const flagMap = {
    aaVengeful: "vengefulCreature", aaElementalEdge: "elementalEdgeType", aaResistant: "resistantType",
    aaElementalAffinity: "elementalAffinityType", aaSkillChecker: "skillChecker", aaAttracting: "attractingCreature",
    aaDetecting: "detectingCreature", aaWondrous: "wondrousCreature", aaModPrismaticFocuser: "prismaticType", aaLLRepeatingCrossbow: "props.aaLLReload"
  };
  if (flagMap[prop]) unsetPath(update, `flags.${MODULE_ID}.${flagMap[prop]}`);
  if (prop === "aaLLRepeatingCrossbow" && hist?.reloadBefore) {
    for (const k of Object.keys(update)) if (/props\.(-=)?aaLLReload$/.test(k)) delete update[k];
    update[`flags.${MODULE_ID}.props.aaLLReload`] = hist.reloadBefore;
  }

  if (hist) {
    if (hist.priceDelta) update["system.price.value"] = Math.max(0, Math.round(((Number(item.system?.price?.value) || 0) - hist.priceDelta) * 100) / 100);
    if (hist.acDelta && Number.isFinite(item.system?.armor?.value)) update["system.armor.value"] = Math.max(0, item.system.armor.value - hist.acDelta);
    if (hist.rangeDeltaV && Number.isFinite(item.system?.range?.value)) update["system.range.value"] = Math.max(5, item.system.range.value - hist.rangeDeltaV);
    if (hist.rangeDeltaL && Number.isFinite(item.system?.range?.long)) update["system.range.long"] = Math.max(5, item.system.range.long - hist.rangeDeltaL);
    if (hist.weightDelta && Number.isFinite(item.system?.weight?.value)) update["system.weight.value"] = Math.max(0.25, Math.round((item.system.weight.value - hist.weightDelta) * 100) / 100);
  }
  if ((prop === "aaLightened" || prop === "aaParrying") && isWeapon(item)) {
    if (hist?.denBefore) update["system.damage.base.denomination"] = hist.denBefore;
    else {
      const den = Number(item.system?.damage?.base?.denomination);
      if (STEP_UP[den] && STEP_UP[den] !== den) update["system.damage.base.denomination"] = STEP_UP[den];
    }
  }
  if ((prop === "aaSuperiorDie" || prop === "aaEnhancedMod") && isWeapon(item)) {
    if (hist?.denBefore) update["system.damage.base.denomination"] = hist.denBefore;
    else {
      const den = Number(item.system?.damage?.base?.denomination);
      if (STEP_DOWN[den] && STEP_DOWN[den] !== den) update["system.damage.base.denomination"] = STEP_DOWN[den];
    }
    if (hist?.vdenBefore) update["system.damage.versatile.denomination"] = hist.vdenBefore;
    else {
      const vden = Number(item.system?.damage?.versatile?.denomination);
      if (STEP_DOWN[vden] && STEP_DOWN[vden] !== vden) update["system.damage.versatile.denomination"] = STEP_DOWN[vden];
    }
  }
  if (prop === "aaMagCapacity" && hist?.prevMagProp) {
    const { key: mk, val: mv } = hist.prevMagProp;
    if (mv === null || mv === undefined) unsetPath(update, `flags.${MODULE_ID}.props.${mk}`);
    else update[`flags.${MODULE_ID}.props.${mk}`] = mv;
  }
  if ((prop === "aaTightChoke" || prop === "aaWideChoke") && hist && "prevScatter" in hist) {
    if (hist.prevScatter === null) unsetPath(update, `flags.${MODULE_ID}.props.aaScatter`);
    else {
      update[`flags.${MODULE_ID}.props.aaScatter`] = hist.prevScatter;
      const scAct = item.system?.activities?.get?.("aaScatter0000000");
      if (scAct && typeof hist.prevScatter === "object") {
        update["system.activities.aaScatter0000000.target.template.type"] = hist.prevScatter.shape ?? "cone";
        update["system.activities.aaScatter0000000.target.template.size"] = String(hist.prevScatter.size ?? 15);
        update["system.activities.aaScatter0000000.target.template.width"] = hist.prevScatter.shape === "line" ? String(hist.prevScatter.size ?? 15) : "";
      }
    }
  }
  if (prop === "aaHeated" || prop === "aaElementalEdge") {
    Object.assign(update, buildActivityPartPatch(item, prop, null));
  }
  const actId = UPGRADE_ACTIVITY_IDS[prop];
  if (actId && item.system?.activities?.get?.(actId)) {
    unsetPath(update, `system.activities.${actId}`);
  }
  const cleanBase = baseName(item.name).replace(/\s*\[[^\]]*\]\s*$/, "").trim();
  if (cleanBase && cleanBase !== item.name) update.name = cleanBase;
  await item.update(update);

  const effIds = [...(item.effects ?? [])].filter(e =>
    e.flags?.[MODULE_ID]?.upgradeKey === prop
    || ((prop === "aaPathSwift" || prop === "aaMartialImp") && e.flags?.[MODULE_ID]?.upgradeKey === "aaPathSwiftInit")
  ).map(e => e.id);
  if (effIds.length && item.deleteEmbeddedDocuments) await item.deleteEmbeddedDocuments("ActiveEffect", effIds);
  // Una propiedad de fábrica que se había subido de grado recupera su efecto.
  if (baseTier && item.createEmbeddedDocuments) {
    const own = armorPropParts(prop, { seed: f0.id ?? item.id, img: item.img, tier: baseTier }, buildTools).effects.filter(e => !item.effects?.some?.(x => (x.id ?? x._id) === e._id));
    if (own.length) await item.createEmbeddedDocuments("ActiveEffect", own, { keepId: true });
  }
  await syncWeaponBane(item).catch(() => {});
  return item;
}

/** Aplica una marca de fabricante de Locked & Loaded a un arma de fuego. */
export async function applyFirearmBrand(item, brandKey) {
  if (!isFirearm(item)) throw new Error(loc("Forge.OnlyFirearms"));
  const def = LL_BRAND_BY_KEY[brandKey];
  if (!def) throw new Error("Unknown firearm brand");
  // Si ya tenía otra marca, la limpiamos primero
  if (item.flags?.[MODULE_ID]?.llBrand) await removeFirearmBrand(item);

  const props = new Set(item.system?.properties ?? []);
  const upd = { [`flags.${MODULE_ID}.llBrand`]: brandKey };
  const hist = {};

  if (brandKey === "aweSons") {
    const prevExp = item.flags?.[MODULE_ID]?.props?.aaLLExplosive ?? null;
    hist.prevExplosive = prevExp;
    hist.hadExplosive = props.has("aaLLExplosive");
    props.add("aaLLExplosive");
    if (prevExp) {
      const m = String(prevExp).match(/^(\d+)d(\d+)\s*(.*)$/i);
      upd[`flags.${MODULE_ID}.props.aaLLExplosive`] = m ? `${Number(m[1]) + 1}d${m[2]} ${m[3]}`.trim() : `${prevExp} + 1d4`;
    } else {
      const llType = item.flags?.[MODULE_ID]?.llType ?? (hasProp(item, "lgt") ? "small" : hasProp(item, "hvy") ? "heavy" : "long");
      upd[`flags.${MODULE_ID}.props.aaLLExplosive`] = llType === "heavy" ? "2d4 fire" : llType === "small" ? "1d4 fire" : "1d6 fire";
    }
  } else if (brandKey === "bigBrain") {
    hist.hadFoc = props.has("foc");
    props.add("foc");
  } else if (brandKey === "hummingbird") {
    hist.hadRepeating = props.has("aaLLRepeating");
    props.add("aaLLRepeating");
  } else if (brandKey === "vortex") {
    const prevAuto = item.flags?.[MODULE_ID]?.props?.aaLLAuto ?? null;
    hist.prevAuto = prevAuto;
    hist.hadAuto = props.has("aaLLAuto");
    props.add("aaLLAuto");
    upd[`flags.${MODULE_ID}.props.aaLLAuto`] = String((Number(prevAuto) || 0) + 2);
  } else if (brandKey === "progressCo") {
    hist.hadRel = props.has("aaLLReliability");
    props.delete("aaLLReliability");
  } else if (brandKey === "shootersStock") {
    upd[`flags.${MODULE_ID}.llRel`] = 8;
  } else if (brandKey === "youngJunker") {
    upd[`flags.${MODULE_ID}.llRel`] = 4;
  }

  upd["system.properties"] = [...props];
  upd[`flags.${MODULE_ID}.llBrandHist`] = hist;
  if (brandKey === "progressCo") magicUpdate(item, upd, { add: true });
  await item.update(upd);
  return item;
}

/** Retira la marca de fabricante de Locked & Loaded de un arma de fuego. */
export async function removeFirearmBrand(item) {
  const brandKey = item?.flags?.[MODULE_ID]?.llBrand;
  if (!brandKey) return item;
  const props = new Set(item.system?.properties ?? []);
  const hist = item.flags?.[MODULE_ID]?.llBrandHist ?? {};
  const upd = {};
  unsetPath(upd, `flags.${MODULE_ID}.llBrand`);
  unsetPath(upd, `flags.${MODULE_ID}.llBrandHist`);
  if (brandKey === "aweSons") {
    if (!hist.hadExplosive) { props.delete("aaLLExplosive"); unsetPath(upd, `flags.${MODULE_ID}.props.aaLLExplosive`); }
    else if (hist.prevExplosive) upd[`flags.${MODULE_ID}.props.aaLLExplosive`] = hist.prevExplosive;
  } else if (brandKey === "bigBrain" && !hist.hadFoc) {
    props.delete("foc");
  } else if (brandKey === "hummingbird" && !hist.hadRepeating) {
    props.delete("aaLLRepeating");
  } else if (brandKey === "vortex") {
    if (!hist.hadAuto) { props.delete("aaLLAuto"); unsetPath(upd, `flags.${MODULE_ID}.props.aaLLAuto`); }
    else if (hist.prevAuto) upd[`flags.${MODULE_ID}.props.aaLLAuto`] = hist.prevAuto;
  } else if (brandKey === "progressCo") {
    if (hist.hadRel) props.add("aaLLReliability");
  }
  upd["system.properties"] = [...props];
  if (brandKey === "progressCo") magicUpdate(item, upd, { remove: ["llBrand"], legacyNotMagic: Boolean(hist.addedMgc) });
  await item.update(upd);
  return item;
}

/** Ajusta la calidad de un arma de fuego (broken, poor, average, premium). */
export async function applyFirearmQuality(item, quality) {
  if (!isFirearm(item)) throw new Error(loc("Forge.OnlyFirearms"));
  if (!["broken", "poor", "average", "premium"].includes(quality)) throw new Error("Unknown firearm quality");
  const upd = { [`flags.${MODULE_ID}.llQuality`]: quality };
  if (quality !== "poor") unsetPath(upd, `flags.${MODULE_ID}.llMalfunction`);
  await item.update(upd);
  return item;
}
