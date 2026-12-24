/**
 * Faz Bindlestick's Guide to Firearms:
 * - 5 clases de arma, 6 mecanismos de disparo, 12 materiales de armazón (madera y metal), 5 cañones, 5 culatas
 * - Modificadores, miras, bocachas y bajo-cañones
 * - 20 armas de fuego de muestra (11 simples y 9 marciales), munición base, 8 variantes de munición y equipo
 * - 9 dotes (Feats) y constructor modular `buildFazFirearm()`
 * - Materiales exclusivos compatibles también con arcos y ballestas
 */

const FB_SIMPLE = { book: "fazBindlestick", group: "firearm", fbTier: "simple" };
const FB_MARTIAL = { book: "fazBindlestick", group: "firearm", fbTier: "martial" };

/** 5 clases de arma de fuego. */
export const FB_CLASSES = Object.freeze({
  pistol:      { id: "pistol",      en: "Pistol",      es: "Pistola",          dmg: "2d6",  weightMod: 0.5, rangeMod: 1,    ammo: "pistolCartridge",  props: [] },
  rifle:       { id: "rifle",       en: "Rifle",       es: "Rifle",            dmg: "2d8",  weightMod: 1,   rangeMod: 1,    ammo: "rifleCartridge",   props: ["two"] },
  blunderbuss: { id: "blunderbuss", en: "Blunderbuss", es: "Trabuco",          dmg: "2d10", weightMod: 3,   rangeMod: 0.75, ammo: "shotgunShell",     props: ["two"] },
  handCannon:  { id: "handCannon",  en: "Hand-Cannon", es: "Cañón de mano",    dmg: "3d10", weightMod: 6,   rangeMod: 1,    ammo: "handCannonball",   props: ["hvy", "two"], onlyMech: "matchlock", noLongRange: true },
  crankGun:    { id: "crankGun",    en: "Crank Gun",   es: "Ametralladora de manivela", dmg: "2d6",  weightMod: 10, rangeMod: 1, ammo: "ammoBelt",      props: ["hvy", "two", "spc"], onlyMech: "cylinderAction", shotsPerAttack: 6 }
});

/** Munición de cada clase. Las de mecha y de chispa largas se cargan por la boca, con balas de mosquete. */
const FB_AMMO_OF = Object.freeze({ pistol: "firearmBullet", rifle: "rifleRound", blunderbuss: "shotgunShell", handCannon: "cannonball", crankGun: "firearmBullet" });
export const fazAmmoOf = (meta) => (meta?.cls === "rifle" && ["matchlock", "flintlock"].includes(meta.mech) ? "firearmBullet" : FB_AMMO_OF[meta?.cls] ?? "firearmBullet");

/** 6 mecanismos de disparo. `costMod` es mayor que en el libro desde el de dos cañones: disparan varias veces y costaban casi como los de un tiro. */
export const FB_MECHANISMS = Object.freeze({
  matchlock:      { id: "matchlock",      en: "Matchlock",       es: "Llave de mecha",   costMod: 1,   mag: 1,  reload: "1 action",        reliability: 6, misfire: 2, props: [] },
  flintlock:      { id: "flintlock",      en: "Flintlock",       es: "Llave de chispa",  costMod: 1.5, mag: 1,  reload: "1 action",        reliability: 6, misfire: 2, props: [] },
  breakAction:    { id: "breakAction",    en: "Break-Action",    es: "Basculante",       costMod: 4,  mag: 2,  reload: "1 action / 2 BA", reliability: 8, misfire: 1, props: [] },
  boltAction:     { id: "boltAction",     en: "Bolt-Action",     es: "Cerrojo",          costMod: 6,  mag: 5,  reload: "PB",              reliability: 8, misfire: 1, props: ["two"] },
  leverAction:    { id: "leverAction",    en: "Lever-Action",    es: "Palanca",          costMod: 10,  mag: 6,  reload: "PB + 1",          reliability: 8, misfire: 1, props: ["two"] },
  cylinderAction: { id: "cylinderAction", en: "Cylinder-Action", es: "Tambor",           costMod: 10,  mag: 6,  reload: "PB - 1",          reliability: 8, misfire: 1, props: [] }
});

/** 12 materiales de armazón (7 maderas + 5 metales/especiales) — también aplicables a arcos y ballestas. */
export const FB_BODY_MATERIALS = Object.freeze({
  cedar:          { key: "cedar",          kind: "wood",  en: "Cedar",                  es: "Cedro",                  weightClass: 1,  weight: 3,  cost: 50,    bow: { weightDelta: -1, rangeDelta: 0,  atk: 0, dmg: 0 } },
  pine:           { key: "pine",           kind: "wood",  en: "Pine",                   es: "Pino",                   weightClass: 2,  weight: 3,  cost: 70,    bow: { weightDelta: -1, rangeDelta: 0,  atk: 0, dmg: 0 } },
  cherry:         { key: "cherry",         kind: "wood",  en: "Cherry",                 es: "Cerezo",                 weightClass: 3,  weight: 4,  cost: 85,    bow: { weightDelta: 0,  rangeDelta: 10, atk: 0, dmg: 0 } },
  mahogany:       { key: "mahogany",       kind: "wood",  en: "Mahogany",               es: "Caoba",                  weightClass: 4,  weight: 5,  cost: 100,   bow: { weightDelta: 0,  rangeDelta: 10, atk: 0, dmg: 0 } },
  walnut:         { key: "walnut",         kind: "wood",  en: "Walnut",                 es: "Nogal",                  weightClass: 5,  weight: 6,  cost: 125,   bow: { weightDelta: 0,  rangeDelta: 15, atk: 0, dmg: 0 } },
  oak:            { key: "oak",            kind: "wood",  en: "Oak",                    es: "Roble",                  weightClass: 6,  weight: 8,  cost: 140,   bow: { weightDelta: 1,  rangeDelta: 0,  atk: 0, dmg: 1 } },
  hickory:        { key: "hickory",        kind: "wood",  en: "Hickory",                es: "Nogal americano",        weightClass: 7,  weight: 6,  cost: 210,   bow: { weightDelta: 0,  rangeDelta: 10, atk: 0, dmg: 1 } },
  iron:           { key: "iron",           kind: "metal", en: "Iron",                   es: "Hierro",                 weightClass: 10, weight: 9,  cost: 180,   bow: null },
  steel:          { key: "steel",          kind: "metal", en: "Steel",                  es: "Acero",                  weightClass: 12, weight: 8,  cost: 250,   bow: null },
  mithral:        { key: "mithral",        kind: "metal", en: "Mithral",                es: "Mithral",                weightClass: 13, weight: 5,  cost: 5000,  bow: { weightMult: 0.5, rangeDelta: 15, atk: 1, dmg: 0 } },
  adamantine:     { key: "adamantine",     kind: "metal", en: "Adamantine",             es: "Adamantina",             weightClass: 20, weight: 18, cost: 2000,  bow: { weightDelta: 2,  rangeDelta: 0,  atk: 0, dmg: 1, siege: true } },
  mechanusCopper: { key: "mechanusCopper", kind: "metal", en: "Mechanus-Forged Copper", es: "Cobre forjado de Mechanus", weightClass: Infinity, weight: 8, cost: 10000, bow: { weightDelta: 0, rangeDelta: 20, atk: 1, dmg: 0, noJam: true } }
});

/** 5 cañones. */
export const FB_BARRELS = Object.freeze({
  snub:   { id: "snub",   en: "Snub Barrel",   es: "Cañón recortado", range: [15, 40],   weight: 1, cost: 15 },
  short:  { id: "short",  en: "Short Barrel",  es: "Cañón corto",     range: [30, 60],   weight: 2, cost: 20 },
  normal: { id: "normal", en: "Normal Barrel", es: "Cañón normal",    range: [60, 120],  weight: 4, cost: 40 },
  long:   { id: "long",   en: "Long Barrel",   es: "Cañón largo",     range: [70, 200],  weight: 6, cost: 80 },
  pole:   { id: "pole",   en: "Pole Barrel",   es: "Cañón pica",      range: [100, 240], weight: 8, cost: 150, bayonetReach: true }
});

/** 5 culatas. */
export const FB_STOCKS = Object.freeze({
  noStock:        { id: "noStock",        en: "No Stock",        es: "Sin culata",         weight: 0, cost: 0,   longAtk: -3, noCloseDis: true },
  shortStock:     { id: "shortStock",     en: "Short Stock",     es: "Culata corta",       weight: 2, cost: 10,  normalAtk: 1, longAtk: -2 },
  standardStock:  { id: "standardStock",  en: "Standard Stock",  es: "Culata estándar",    weight: 3, cost: 15 },
  wideStock:      { id: "wideStock",      en: "Wide Stock",      es: "Culata ancha",       weight: 4, cost: 25,  longAtk: 1, closeAtk: -2 },
  hydraulicStock: { id: "hydraulicStock", en: "Hydraulic Stock", es: "Culata hidráulica",  weight: 8, cost: 350, consecutiveAtk: true }
});

/** Accesorios de Faz Bindlestick (modificadores, miras, bocachas y bajo-cañones). */
export const FB_ATTACHMENTS = Object.freeze({
  // Modificadores
  fbRifling:           { slot: "modifier",   en: "Rifling",                     es: "Ánima estriada",             weight: 0, costMultBarrel: 3, rangeMult: 2 },
  fbSlipperiness:      { slot: "modifier",   en: "Barrel of Slipperiness",      es: "Cañón resbaladizo",          weight: 0, cost: 820, noJam: true },
  fbStraightbolt:      { slot: "modifier",   en: "Straightbolt",                es: "Cerrojo recto",              weight: 0, cost: 225, requiresMech: "boltAction" },
  fbSwingOut:          { slot: "modifier",   en: "Swing-out Cylinder",          es: "Tambor basculante",          weight: 0, cost: 425, requiresMech: "cylinderAction" },
  fbElementalReceiver: { slot: "modifier",   en: "Elemental Receiver",          es: "Recámara elemental",         weight: 0, cost: 2250 },
  // Miras
  fbPipSight:          { slot: "optic",      en: "Pip Sight",                   es: "Mira de punto",              weight: 0, cost: 10,   normalDelta: 10 },
  fbRingSight:         { slot: "optic",      en: "Ring Sight",                  es: "Mira de anillo",             weight: 0, cost: 25,   normalDelta: 25, longDelta: 10 },
  fbGlassSight:        { slot: "optic",      en: "Glass Sight",                 es: "Mira óptica",                weight: 1, cost: 120,  normalDelta: 30, longDelta: 30 },
  fbTubeSight:         { slot: "optic",      en: "Tube Sight",                  es: "Mira tubular",               weight: 2, cost: 450,  normalDelta: 30, longDelta: 30, longAtk: 1 },
  fbScope:             { slot: "optic",      en: "Scope",                       es: "Mira telescópica",           weight: 3, cost: 1000, normalDelta: 100, longDelta: 100, longAtk: 2 },
  fbEtherealSight:     { slot: "optic",      en: "Ethereal Sight",              es: "Mira etérea",                weight: 8, cost: 3200 },
  // Bocachas
  fbBarrelExtender:    { slot: "barrelEnd",  en: "Barrel Extender",             es: "Extensor de cañón",          weight: 2, cost: 120 },
  fbFlashHider:        { slot: "barrelEnd",  en: "Flash Hider",                 es: "Apagallamas",                weight: 2, cost: 300,  normalDelta: -10, longDelta: -10 },
  fbSuppressor:        { slot: "barrelEnd",  en: "Suppressor",                  es: "Silenciador",                weight: 6, cost: 1500, normalDelta: -20, longDelta: -20 },
  fbElementalEnhancer: { slot: "barrelEnd",  en: "Elemental Enhancer",          es: "Potenciador elemental",      weight: 3, cost: 2000, extraDice: "1d6" },
  fbAdjElemEnhancer:   { slot: "barrelEnd",  en: "Adjustable Elemental Enhancer", es: "Potenciador elemental ajustable", weight: 3, cost: 6250, extraDice: "1d6" },
  fbEtherealEntangler: { slot: "barrelEnd",  en: "Ethereal Entangler",          es: "Enlazador etéreo",           weight: 6, cost: 3250 },
  // Bajo-cañones
  fbGunLegs:           { slot: "underbarrel", en: "Gun-Legs",                   es: "Bípode de apoyo",            weight: 4, cost: 100, longProneDelta: 50 },
  fbSling:             { slot: "underbarrel", en: "Sling",                      es: "Correa táctica",             weight: 2, cost: 20 },
  fbBayonet1h:         { slot: "underbarrel", en: "Bayonet (1H)",               es: "Bayoneta (1 mano)",          weight: 1, cost: 15, meleeDie: "1d4" },
  fbBayonet2h:         { slot: "underbarrel", en: "Bayonet (2H)",               es: "Bayoneta (2 manos)",         weight: 2, cost: 35, meleeDie: "1d8" }
});

/** Calcula peso, coste, alcance, requisito de FUE y propiedades de un arma modular de Faz Bindlestick. */
export function buildFazFirearm({ cls = "pistol", mech = "flintlock", body = "cedar", barrel = "normal", stock = "standardStock", attachments = [], name = null } = {}) {
  const C = FB_CLASSES[cls];
  const M = FB_MECHANISMS[mech];
  const B = FB_BODY_MATERIALS[body];
  const Ba = FB_BARRELS[barrel];
  const S = FB_STOCKS[stock];
  if (!C || !M || !B || !Ba || !S) throw new Error("Invalid Faz Bindlestick part");
  if (C.onlyMech && C.onlyMech !== mech) throw new Error(`${C.en} requires ${C.onlyMech}`);

  const baseWeight = Math.floor(B.weight * C.weightMod);
  const baseCost = Math.round(B.cost * M.costMod);

  let weight = baseWeight + Ba.weight + S.weight;
  let cost = baseCost + Ba.cost + S.cost;
  let [rNorm, rLong] = Ba.range;

  for (const attKey of attachments) {
    const att = FB_ATTACHMENTS[attKey];
    if (!att) continue;
    weight += att.weight || 0;
    cost += att.costMultBarrel ? Ba.cost * att.costMultBarrel : (att.cost || 0);
    if (att.rangeMult) { rNorm *= att.rangeMult; rLong *= att.rangeMult; }
    if (attKey === "fbBarrelExtender") {
      rNorm += Math.round(Ba.range[0] * 0.1);
      rLong += Math.round(Ba.range[1] * 0.1);
    }
    if (att.normalDelta) rNorm += att.normalDelta;
    if (att.longDelta) rLong += att.longDelta;
  }

  rNorm = Math.max(5, Math.round((rNorm * C.rangeMod) / 5) * 5);
  rLong = C.noLongRange ? 0 : Math.max(rNorm, Math.round((rLong * C.rangeMod) / 5) * 5);

  const maxWeight = B.weightClass === Infinity ? Infinity : B.weightClass * 10;
  if (weight > maxWeight) {
    throw new Error(`${B.en} supports max ${maxWeight} lb (built ${weight} lb)`);
  }

  const light = weight <= 5;
  const heavy = weight >= 30;
  const strReq = heavy ? 13 + Math.floor((weight - 30) / 10) : 0;
  const noJam = body === "mechanusCopper" || attachments.includes("fbSlipperiness");
  const capacity = cls === "crankGun" ? 60 : M.mag;
  const baseRel = B.kind === "metal" ? Math.max(8, M.reliability) : M.reliability;
  const reliability = noJam ? 10 : (cls === "crankGun" ? 6 : baseRel);
  const misfire = noJam ? 0 : ((cls === "handCannon" || cls === "crankGun") ? 3 : M.misfire);

  const props = new Set(["amm", "aaBlackpowder", "aaLLReload", "aaLLReliability", ...(misfire > 0 ? ["aaMisfire"] : []), ...C.props, ...M.props]);
  if (light) props.add("lgt");
  if (heavy) props.add("hvy");
  if (Ba.bayonetReach && attachments.some(a => a === "fbBayonet1h" || a === "fbBayonet2h")) props.add("rch");

  return {
    name: name || `${M.en} ${C.en}`,
    damage: `${C.dmg} piercing`,
    weight,
    cost,
    range: [rNorm, rLong],
    magazine: capacity,
    capacity,
    reload: M.reload,
    reliability,
    misfire,
    noJam,
    ability: heavy ? "str" : "dex",
    strReq,
    light,
    heavy,
    props: [...props],
    values: {
      aaCapacity: String(capacity),
      aaLLReload: String(capacity),
      aaLLReliability: String(reliability),
      ...(misfire > 0 ? { aaMisfire: String(misfire) } : {})
    },
    meta: { cls, mech, body, barrel, stock, attachments: [...attachments], strReq }
  };
}

/** 11 armas simples de muestra (p. 10). */
export const FB_SIMPLE_R = [
  ["fb-matchlock-pistol", "Matchlock Pistol", "Pistola de mecha", "70 gp", "1d10 piercing", "3 lb.",
    "ammunition (range 30/60), blackpowder, capacity (1), light, ll-reliability (6), ll-reload (1), misfire (1)", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "pistol", mech: "matchlock", body: "cedar", barrel: "short", stock: "noStock" } }],
  ["fb-matchlock-rifle", "Matchlock Rifle", "Rifle de mecha", "105 gp", "2d6 piercing", "10 lb.",
    "ammunition (range 60/120), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), misfire (1), two-handed", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "rifle", mech: "matchlock", body: "cedar", barrel: "normal", stock: "standardStock" } }],
  ["fb-matchlock-blunderbuss", "Matchlock Blunderbuss", "Trabuco de mecha", "125 gp", "2d8 piercing", "16 lb.",
    "ammunition (range 45/90), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), ll-scatter, misfire (1), two-handed", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "blunderbuss", mech: "matchlock", body: "pine", barrel: "normal", stock: "standardStock" } }],
  ["fb-flintlock-pistol", "Flintlock Pistol (FB)", "Pistola de chispa (FB)", "95 gp", "1d10 piercing", "4 lb.",
    "ammunition (range 30/60), blackpowder, capacity (1), light, ll-reliability (6), ll-reload (1), misfire (1)", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "pistol", mech: "flintlock", body: "cedar", barrel: "short", stock: "noStock" } }],
  ["fb-flintlock-rifle", "Flintlock Rifle (FB)", "Rifle de chispa (FB)", "130 gp", "2d6 piercing", "10 lb.",
    "ammunition (range 60/120), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), misfire (1), two-handed", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "rifle", mech: "flintlock", body: "cedar", barrel: "normal", stock: "standardStock" } }],
  ["fb-flintlock-spear-rifle", "Flintlock Spear Rifle", "Rifle-lanza de chispa", "270 gp", "2d6 piercing", "16 lb.",
    "ammunition (range 100/240), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), misfire (1), reach, two-handed", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "rifle", mech: "flintlock", body: "cedar", barrel: "pole", stock: "standardStock", attachments: ["fbBayonet2h"] } }],
  ["fb-flintlock-blunderbuss", "Flintlock Blunderbuss", "Trabuco de chispa", "160 gp", "2d8 piercing", "16 lb.",
    "ammunition (range 45/90), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), ll-scatter, misfire (1), two-handed", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "blunderbuss", mech: "flintlock", body: "pine", barrel: "normal", stock: "standardStock" } }],
  ["fb-flintlock-fire-rifle", "Flintlock Fire Rifle", "Rifle ígneo de chispa", "2380 gp", "2d6 fire", "10 lb.",
    "ammunition (range 60/120), blackpowder, capacity (1), ll-reliability (6), ll-reload (1), misfire (1), two-handed", null,
    { ...FB_SIMPLE, rarity: "rare", values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "rifle", mech: "flintlock", body: "cedar", barrel: "normal", stock: "standardStock", attachments: ["fbElementalReceiver"] } }],
  ["fb-dwarven-blunderbuss", "Dwarven Blunderbuss", "Trabuco enano", "465 gp", "2d8 piercing", "33 lb.",
    "ammunition (range 45/90), blackpowder, capacity (1), heavy, ll-reliability (8), ll-reload (1), ll-scatter, misfire (1), two-handed", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "8", aaMisfire: "1" }, fbMeta: { cls: "blunderbuss", mech: "flintlock", body: "steel", barrel: "normal", stock: "standardStock", strReq: 13 } }],
  ["fb-handcannon", "Handcannon (FB)", "Cañón de mano (FB)", "155 gp", "2d12 piercing", "37 lb.",
    "ammunition (range 60/60), blackpowder, capacity (1), heavy, ll-reliability (6), ll-reload (1), misfire (2), two-handed", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "2" }, fbMeta: { cls: "handCannon", mech: "matchlock", body: "mahogany", barrel: "normal", stock: "standardStock", attachments: ["fbBayonet2h"], strReq: 13 } }],
  ["fb-ship-cannon", "Repurposed Ship Cannon", "Cañón naval portátil", "420 gp", "2d12 piercing", "60 lb.",
    "ammunition (range 140/140), blackpowder, capacity (1), heavy, ll-reliability (6), ll-reload (1), misfire (2), two-handed", null,
    { ...FB_SIMPLE, values: { aaCapacity: "1", aaLLReload: "1", aaLLReliability: "6", aaMisfire: "2" }, fbMeta: { cls: "handCannon", mech: "matchlock", body: "iron", barrel: "long", stock: "noStock", attachments: ["fbRifling"], strReq: 16 } }]
];

/** 9 armas marciales de muestra (p. 10). */
export const FB_MARTIAL_R = [
  ["fb-revolver", "Revolver (FB)", "Revólver (FB)", "320 gp", "1d10 piercing", "3 lb.",
    "ammunition (range 30/60), blackpowder, capacity (6), light, ll-reliability (8), ll-reload (6), misfire (1)", null,
    { ...FB_MARTIAL, values: { aaCapacity: "6", aaLLReload: "6", aaLLReliability: "8", aaMisfire: "1" }, fbMeta: { cls: "pistol", mech: "cylinderAction", body: "cedar", barrel: "short", stock: "noStock" } }],
  ["fb-derringer", "Derringer (FB)", "Derringer (FB)", "130 gp", "1d10 piercing", "3 lb.",
    "ammunition (range 15/40), blackpowder, capacity (2), light, ll-reliability (8), ll-reload (2), misfire (1)", null,
    { ...FB_MARTIAL, values: { aaCapacity: "2", aaLLReload: "2", aaLLReliability: "8", aaMisfire: "1" }, fbMeta: { cls: "pistol", mech: "breakAction", body: "cedar", barrel: "snub", stock: "noStock" } }],
  ["fb-double-shotgun", "Double-Barreled Shotgun (FB)", "Escopeta de dos cañones (FB)", "235 gp", "2d8 piercing", "20 lb.",
    "ammunition (range 45/90), blackpowder, capacity (2), ll-reliability (8), ll-reload (2), ll-scatter, misfire (1), two-handed", null,
    { ...FB_MARTIAL, values: { aaCapacity: "2", aaLLReload: "2", aaLLReliability: "8", aaMisfire: "1" }, fbMeta: { cls: "blunderbuss", mech: "breakAction", body: "pine", barrel: "short", stock: "shortStock" } }],
  ["fb-sawed-off-shotgun", "Double-Barreled Sawed-off Shotgun", "Escopeta recortada de dos cañones", "180 gp", "2d8 piercing", "11 lb.",
    "ammunition (range 25/45), blackpowder, capacity (2), ll-reliability (6), ll-reload (2), ll-scatter, misfire (1), two-handed", null,
    { ...FB_MARTIAL, values: { aaCapacity: "2", aaLLReload: "2", aaLLReliability: "6", aaMisfire: "1" }, fbMeta: { cls: "blunderbuss", mech: "breakAction", body: "pine", barrel: "snub", stock: "noStock" } }],
  ["fb-bolt-rifle", "Bolt-Action Rifle (FB)", "Rifle de cerrojo (FB)", "155 gp", "2d6 piercing", "10 lb.",
    "ammunition (range 60/120), blackpowder, capacity (5), ll-reliability (8), ll-reload (5), loading, misfire (1), two-handed", null,
    { ...FB_MARTIAL, values: { aaCapacity: "5", aaLLReload: "5", aaLLReliability: "8", aaMisfire: "1" }, fbMeta: { cls: "rifle", mech: "boltAction", body: "cedar", barrel: "normal", stock: "standardStock" } }],
  ["fb-bolt-sniper", "Bolt-Action Sniper", "Rifle de francotirador de cerrojo", "1475 gp", "2d6 piercing", "16 lb.",
    "ammunition (range 240/500), blackpowder, capacity (5), ll-reliability (8), ll-reload (5), loading, misfire (1), two-handed", null,
    { ...FB_MARTIAL, rarity: "uncommon", values: { aaCapacity: "5", aaLLReload: "5", aaLLReliability: "8", aaMisfire: "1" }, fbMeta: { cls: "rifle", mech: "boltAction", body: "pine", barrel: "long", stock: "wideStock", attachments: ["fbRifling", "fbScope"] } }],
  ["fb-lever-rifle", "Lever-action Rifle (FB)", "Rifle de palanca (FB)", "255 gp", "2d6 piercing", "10 lb.",
    "ammunition (range 60/120), blackpowder, capacity (6), ll-reliability (8), ll-reload (6), misfire (1), two-handed", null,
    { ...FB_MARTIAL, values: { aaCapacity: "6", aaLLReload: "6", aaLLReliability: "8", aaMisfire: "1" }, fbMeta: { cls: "rifle", mech: "leverAction", body: "cedar", barrel: "normal", stock: "standardStock" } }],
  ["fb-lever-shotgun", "Lever-action Shotgun (FB)", "Escopeta de palanca (FB)", "335 gp", "2d8 piercing", "16 lb.",
    "ammunition (range 45/90), blackpowder, capacity (6), ll-reliability (8), ll-reload (6), ll-scatter, misfire (1), two-handed", null,
    { ...FB_MARTIAL, values: { aaCapacity: "6", aaLLReload: "6", aaLLReliability: "8", aaMisfire: "1" }, fbMeta: { cls: "blunderbuss", mech: "leverAction", body: "pine", barrel: "normal", stock: "standardStock" } }],
  ["fb-crank-gun", "Crank Gun", "Ametralladora de manivela", "1315 gp", "1d10 piercing", "67 lb.",
    "ammunition (range 60/120), blackpowder, capacity (60), heavy, ll-reliability (6), ll-reload (60), misfire (2), special, two-handed", null,
    { ...FB_MARTIAL, rarity: "rare", values: { aaCapacity: "60", aaLLReload: "60", aaLLReliability: "6", aaMisfire: "2" }, fbMeta: { cls: "crankGun", mech: "cylinderAction", body: "hickory", barrel: "normal", stock: "standardStock", strReq: 18, shotsPerAttack: 6 } }]
];

/** Munición base y 8 variantes especiales (p. 8). */
export const FB_AMMO = [
  ["fb-musketball",       "Musketball (FB) (20)",   "Bala de mosquete (FB) (20)",      "2 gp",  "0.625 lb.", "firearmBullet", 20, null, { book: "fazBindlestick" }],
  ["fb-blunderbuss-shot", "Blunderbuss Shot (20)",  "Postas de trabuco (20)",     "5 gp",  "1.25 lb.",  "shotgunShell",  20, null, { book: "fazBindlestick" }],
  ["fb-pistol-cartridge", "Pistol Cartridge (12)",  "Cartucho de pistola (12)",   "4 gp",  "0.375 lb.", "firearmBullet", 12, null, { book: "fazBindlestick" }],
  ["fb-rifle-cartridge",  "Rifle Cartridge (12)",   "Cartucho de rifle (12)",     "6 gp",  "0.375 lb.", "rifleRound",    12, null, { book: "fazBindlestick" }],
  ["fb-shotgun-shell",    "Shotgun Shell (12)",     "Cartucho de escopeta (12)",  "8 gp",  "0.75 lb.",  "shotgunShell",  12, null, { book: "fazBindlestick" }],
  ["fb-hand-cannonball",  "Hand-Cannonball",        "Bala de cañón de mano",      "5 sp",  "4 lb.",     "cannonball",    1,  null, { book: "fazBindlestick" }],
  // 8 variantes
  ["fb-inscribed-round",  "Inscribed Round",        "Proyectil inscrito",         "25 gp", "0.05 lb.",  "firearmBullet", 1,  null, { book: "fazBindlestick", rarity: "uncommon", fbAmmo: { kind: "inscribed" } }],
  ["fb-aether-rounds",    "Aether Round",           "Proyectil de éter",          "100 gp","0.05 lb.",  "firearmBullet", 1,  null, { book: "fazBindlestick", rarity: "rare",     fbAmmo: { kind: "aether", dmg: "1d8", type: "force" } }],
  ["fb-ceramic-rounds",   "Ceramic Round",          "Proyectil cerámico",         "1 gp",  "0.05 lb.",  "firearmBullet", 1,  null, { book: "fazBindlestick", rarity: "common",   fbAmmo: { kind: "ceramic", cone: 15, dc: 12 }, act: { type: "save", ability: "dex", dc: 12, onSave: "half", area: ["cone", 15], damage: [[1, 6, "slashing"]] } }],
  ["fb-slug",             "Shotgun Slug",           "Bala maciza (Slug)",         "15 sp", "0.1 lb.",   "shotgunShell",  1,  null, { book: "fazBindlestick", rarity: "common",   fbAmmo: { kind: "slug" } }],
  ["fb-birdshot",         "Birdshot Shell (FB)",    "Cartucho de perdigones (FB)",     "2 gp",  "0.1 lb.",   "shotgunShell",  1,  null, { book: "fazBindlestick", rarity: "common",   fbAmmo: { kind: "birdshot", baseDice: "4d4" } }],
  ["fb-fmj",              "Full Metal Jacket",      "Bala blindada (FMJ)",        "15 sp", "0.05 lb.",  "rifleRound",    1,  null, { book: "fazBindlestick", rarity: "uncommon", fbAmmo: { kind: "fmj", vsHeavyBonus: 2 } }],
  ["fb-hollow-point",     "Hollow-Point Round",     "Bala de punta hueca",        "15 sp", "0.05 lb.",  "firearmBullet", 1,  null, { book: "fazBindlestick", rarity: "uncommon", fbAmmo: { kind: "hollowPoint" } }],
  ["fb-dragons-breath",   "Dragon's Breath Shell",  "Cartucho Aliento de dragón", "50 gp", "0.1 lb.",   "shotgunShell",  1,  null, { book: "fazBindlestick", rarity: "rare",     fbAmmo: { kind: "dragonsBreath", dmg: "2d6", type: "fire", cone: 15, dc: 14 }, act: { type: "save", ability: "dex", dc: 14, onSave: "half", area: ["cone", 15], damage: [[2, 6, "fire"]] } }]
];

/** Equipo adicional de Faz Bindlestick (p. 9). */
export const FB_GEAR = [
  { id: "fb-crank-stand",  en: "Crank Gun Stand",  es: "Trípode de manivela",  cost: 15, weight: 30, kind: "equipment", folder: "gear", book: "fazBindlestick" },
  { id: "fb-ammo-belt",    en: "Ammunition Belt (60)", es: "Cinta de munición (60)", cost: 10, weight: 20, kind: "equipment", folder: "gear", book: "fazBindlestick" },
  { id: "fb-stripper-clip",en: "Stripper-clip",    es: "Peine cargador",       cost: 10, weight: 0.1, kind: "equipment", folder: "gear", book: "fazBindlestick" },
  { id: "fb-speedloader",  en: "Speedloader",      es: "Cargador rápido",      cost: 6,  weight: 0.1, kind: "equipment", folder: "gear", book: "fazBindlestick" },
  { id: "fb-bayonet-1h",   en: "Firearm Bayonet (1H)", es: "Bayoneta de arma (1 mano)", cost: 15, weight: 1, kind: "equipment", folder: "gear", book: "fazBindlestick" },
  { id: "fb-bayonet-2h",   en: "Firearm Bayonet (2H)", es: "Bayoneta de arma (2 manos)", cost: 35, weight: 2, kind: "equipment", folder: "gear", book: "fazBindlestick" }
];

/** 9 dotes de Faz Bindlestick (pp. 12–13). */
export const FB_FEATS = Object.freeze([
  { id: "fb-feat-called-shots", en: "Called Shots (FB)", es: "Disparos precisos (FB)" },
  { id: "fb-feat-cannonmaster", en: "Cannonmaster (FB)", es: "Maestro artillero (FB)" },
  { id: "fb-feat-cover-fighter", en: "Cover Fighter (FB)", es: "Tirador de cobertura (FB)" },
  { id: "fb-feat-frontliner",   en: "Frontliner (FB)",   es: "Tirador de primera línea (FB)" },
  { id: "fb-feat-gunslinger",   en: "Gunslinger (FB)",   es: "Pistolero veloz (FB)" },
  { id: "fb-feat-jury-rigger",  en: "Jury Rigger (FB)",  es: "Manitas de pólvora (FB)" },
  { id: "fb-feat-mud-lover",    en: "Mud Lover; Ground Hitter (FB)", es: "Cuerpo a tierra (FB)" },
  { id: "fb-feat-outlaw",       en: "Outlaw (FB)",       es: "Forajido (FB)" },
  { id: "fb-feat-pistolero",    en: "Pistolero (FB)",    es: "Doble empuñadura (FB)" }
]);

export const FB_SPECIAL = Object.freeze(["fb-crank-gun", "fb-handcannon", "fb-ship-cannon", "fb-bolt-sniper"]);

const W = (p) => `icons/weapons/${p}.webp`;
const M = (p) => `icons/magic/${p}.webp`;

export const FB_ICONS = Object.freeze({
  "fb-matchlock-pistol": W("guns/gun-purple"),
  "fb-matchlock-rifle": W("guns/gun-blunderbuss-gold"),
  "fb-matchlock-blunderbuss": W("guns/gun-blunderbuss-gold"),
  "fb-flintlock-pistol": W("guns/gun-purple"),
  "fb-flintlock-rifle": W("guns/gun-blunderbuss-gold"),
  "fb-flintlock-spear-rifle": W("guns/gun-blunderbuss-gold"),
  "fb-flintlock-blunderbuss": W("guns/gun-blunderbuss-gold"),
  "fb-flintlock-fire-rifle": M("fire/flame-burning-embers-orange"),
  "fb-dwarven-blunderbuss": W("guns/gun-blunderbuss-gold"),
  "fb-handcannon": W("guns/gun-blunderbuss-gold"),
  "fb-ship-cannon": "icons/commodities/metal/barstock-broken-steel.webp",
  "fb-revolver": W("guns/gun-purple"),
  "fb-derringer": W("guns/gun-purple"),
  "fb-double-shotgun": W("guns/gun-blunderbuss-gold"),
  "fb-sawed-off-shotgun": W("guns/gun-blunderbuss-gold"),
  "fb-bolt-rifle": W("guns/gun-blunderbuss-gold"),
  "fb-bolt-sniper": W("guns/gun-blunderbuss-gold"),
  "fb-lever-rifle": W("guns/gun-blunderbuss-gold"),
  "fb-lever-shotgun": W("guns/gun-blunderbuss-gold"),
  "fb-crank-gun": "icons/commodities/tech/plating-metal-armor-piston-tech-red.webp",
  "fb-musketball": W("ammunition/shot-round-silver"),
  "fb-blunderbuss-shot": W("ammunition/bullets-cartridge-shell-gray"),
  "fb-pistol-cartridge": W("ammunition/bullets-cartridge-shell-gray"),
  "fb-rifle-cartridge": W("ammunition/shot-round-blue"),
  "fb-shotgun-shell": W("ammunition/bullet-ice-blue"),
  "fb-hand-cannonball": "icons/commodities/stone/ore-chunk-black.webp",
  "fb-inscribed-round": M("symbols/runes-star-pentagon-magenta"),
  "fb-aether-rounds": M("light/explosion-star-glow-blue-purple"),
  "fb-ceramic-rounds": W("ammunition/shot-round-brown"),
  "fb-slug": W("ammunition/shot-round-lead"),
  "fb-birdshot": W("ammunition/bullets-cartridge-shell-gray"),
  "fb-fmj": W("ammunition/shot-round-blue"),
  "fb-hollow-point": W("ammunition/arrow-broadhead"),
  "fb-dragons-breath": M("fire/explosion-fireball-medium-orange"),
  "fb-crank-stand": "icons/commodities/tech/frame-copper.webp",
  "fb-ammo-belt": "icons/sundries/survival/leather-strap-brown.webp",
  "fb-stripper-clip": "icons/commodities/metal/clasp-steel-braid.webp",
  "fb-speedloader": "icons/commodities/tech/cog-steel.webp",
  "fb-bayonet-1h": W("daggers/dagger-straight-blue"),
  "fb-bayonet-2h": W("daggers/dagger-straight-blue"),
  "fb-feat-called-shots": "icons/skills/targeting/crosshair-pointed-orange.webp",
  "fb-feat-cannonmaster": M("fire/explosion-fireball-medium-orange"),
  "fb-feat-cover-fighter": "icons/equipment/shield/heater-steel-worn.webp",
  "fb-feat-frontliner": W("guns/gun-purple"),
  "fb-feat-gunslinger": W("guns/gun-purple"),
  "fb-feat-jury-rigger": "icons/tools/smithing/wrench-iron.webp",
  "fb-feat-mud-lover": "icons/skills/movement/figure-running-gray.webp",
  "fb-feat-outlaw": W("guns/gun-blunderbuss-gold"),
  "fb-feat-pistolero": W("guns/gun-purple")
});
