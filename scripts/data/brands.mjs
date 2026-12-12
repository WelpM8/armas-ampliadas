/**
 * Marcas de Arma (*Weapon Brands*, Owl Preservation Society):
 * Sistema independiente de mejoras y encantamientos. Cada arma emblemática despierta
 * sus marcas en los hitos de nivel 1, 5, 11 y 17 del portador.
 */

export const BRAND_MILESTONES = Object.freeze([1, 5, 11, 17]);
export const BRAND_ELEMENTS = Object.freeze(["acid", "cold", "fire", "lightning", "thunder"]);

export const BRANDS = Object.freeze([
  { key: "magicalPlus1", en: "Magical +1", es: "Mágica +1", levels: [1], mode: "both" },
  { key: "bloodReader", en: "Blood Reader", es: "Lectora de sangre", levels: [5, 11, 17], mode: "melee" },
  { key: "consistentStrike", en: "Consistent Strike", es: "Golpe constante", levels: [11, 17], mode: "melee" },
  { key: "cripple", en: "Cripple", es: "Lisiadora", levels: [17], mode: "ranged" },
  { key: "damagePotencyLesser", en: "Damage Potency (Lesser)", es: "Potencia de daño (Menor)", levels: [5, 11, 17], mode: "both", stackable: true, dice: [4, 6, 8] },
  { key: "damagePotencyGreater", en: "Damage Potency (Greater)", es: "Potencia de daño (Mayor)", levels: [11, 17], mode: "both", stackable: true, dice: [10, 12] },
  { key: "dreadful", en: "Dreadful", es: "Pavorosa", levels: [5, 11, 17], mode: "both" },
  { key: "elementalStrike", en: "Elemental Strike", es: "Golpe elemental", levels: [5, 11, 17], mode: "both", stackable: true, choice: "element" },
  { key: "etherealStrike", en: "Ethereal Strike", es: "Golpe etéreo", levels: [11, 17], mode: "both" },
  { key: "forceDart", en: "Force Dart", es: "Dardo de fuerza", levels: [5, 11, 17], mode: "ranged" },
  { key: "forceReach", en: "Force Reach", es: "Alcance de fuerza", levels: [5, 11, 17], mode: "melee", noPolearm: true },
  { key: "frugal", en: "Frugal", es: "Frugal", levels: [5, 11, 17], mode: "ranged", crossbowOrFirearm: true },
  { key: "holy", en: "Holy", es: "Sagrada", levels: [17], mode: "both" },
  { key: "instantSwitch", en: "Instant Switch", es: "Cambio instantáneo", levels: [5, 11, 17], mode: "both", meleeMin: 11 },
  { key: "keen", en: "Keen", es: "Afilada", levels: [17], mode: "both" },
  { key: "loyal", en: "Loyal", es: "Leal", levels: [5, 11, 17], mode: "both" },
  { key: "mentalWound", en: "Mental Wound", es: "Herida mental", levels: [11, 17], mode: "both" },
  { key: "penetrating", en: "Penetrating", es: "Penetrante", levels: [11, 17], mode: "ranged" },
  { key: "redirectLesser", en: "Redirect (Lesser)", es: "Redirigir (Menor)", levels: [11, 17], mode: "both" },
  { key: "redirectGreater", en: "Redirect (Greater)", es: "Redirigir (Mayor)", levels: [17], mode: "both" },
  { key: "returning", en: "Returning", es: "Retornante", levels: [11, 17], mode: "melee", requires: "thrown" },
  { key: "sappingStrike", en: "Sapping Strike", es: "Golpe drenante", levels: [17], mode: "melee" },
  { key: "shrapnel", en: "Shrapnel", es: "Metralla", levels: [5, 11, 17], mode: "ranged" },
  { key: "siegeWeapon", en: "Siege Weapon", es: "Arma de asedio", levels: [5, 11, 17], mode: "melee" },
  { key: "splitProjectile", en: "Split Projectile", es: "Proyectil dividido", levels: [5, 11, 17], mode: "ranged" },
  { key: "tethering", en: "Tethering", es: "Atadura", levels: [5, 11, 17], mode: "ranged" },
  { key: "thrown", en: "Thrown", es: "Arrojadiza", levels: [5, 11, 17], mode: "melee" },
  { key: "unholy", en: "Unholy", es: "Impía", levels: [17], mode: "both" }
]);

export const BRAND_BY_KEY = Object.freeze(Object.fromEntries(BRANDS.map(b => [b.key, b])));

/** Tablas aleatorias del PDF (Página 4): melee (1d8 / 2d8 / 1d20) y ranged (1d10 / 2d8 / 1d20). */
export const BRAND_TABLES = Object.freeze({
  melee: {
    5: {
      die: "1d8",
      entries: {
        1: "bloodReader", 2: "damagePotencyLesser", 3: "dreadful", 4: "elementalStrike",
        5: "forceReach", 6: "loyal", 7: "siegeWeapon", 8: "thrown"
      }
    },
    11: {
      die: "2d8",
      entries: {
        2: "bloodReader", 3: "consistentStrike", 4: "damagePotencyLesser", 5: "damagePotencyGreater",
        6: "dreadful", 7: "elementalStrike", 8: "etherealStrike", 9: "forceReach",
        10: "instantSwitch", 11: "loyal", 12: "mentalWound", 13: "redirectLesser",
        14: "returning", 15: "siegeWeapon", 16: "thrown"
      }
    },
    17: {
      die: "1d20",
      entries: {
        1: "bloodReader", 2: "consistentStrike", 3: "damagePotencyLesser", 4: "damagePotencyGreater",
        5: "dreadful", 6: "elementalStrike", 7: "etherealStrike", 8: "forceReach",
        9: "holy", 10: "instantSwitch", 11: "keen", 12: "loyal",
        13: "mentalWound", 14: "redirectLesser", 15: "redirectGreater", 16: "returning",
        17: "sappingStrike", 18: "siegeWeapon", 19: "thrown", 20: "unholy"
      }
    }
  },
  ranged: {
    5: {
      die: "1d10",
      entries: {
        1: "damagePotencyLesser", 2: "dreadful", 3: "elementalStrike", 4: "forceDart",
        5: "frugal", 6: "instantSwitch", 7: "loyal", 8: "shrapnel",
        9: "splitProjectile", 10: "tethering"
      }
    },
    11: {
      die: "2d8",
      entries: {
        2: "damagePotencyLesser", 3: "damagePotencyGreater", 4: "dreadful", 5: "elementalStrike",
        6: "etherealStrike", 7: "forceDart", 8: "frugal", 9: "instantSwitch",
        10: "loyal", 11: "mentalWound", 12: "penetrating", 13: "redirectLesser",
        14: "shrapnel", 15: "splitProjectile", 16: "tethering"
      }
    },
    17: {
      die: "1d20",
      entries: {
        1: "cripple", 2: "damagePotencyLesser", 3: "damagePotencyGreater", 4: "dreadful",
        5: "elementalStrike", 6: "etherealStrike", 7: "forceDart", 8: "frugal",
        9: "holy", 10: "instantSwitch", 11: "keen", 12: "loyal",
        13: "mentalWound", 14: "penetrating", 15: "redirectLesser", 16: "redirectGreater",
        17: "shrapnel", 18: "splitProjectile", 19: "tethering", 20: "unholy"
      }
    }
  }
});
