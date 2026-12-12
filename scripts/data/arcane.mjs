/**
 * Catálogo de encantamientos permanentes de *What They Don't Tell You About Magic Items* (MrRhexx Games).
 * Regla de ranuras: cada objeto admite hasta 2 encantamientos menores, o 1 menor y 1 mayor.
 */
import { ELEMENTAL_TYPES, EXOTIC_TYPES } from "./properties.mjs";

export const ARCANE_DAMAGE_TYPES = Object.freeze([...ELEMENTAL_TYPES, ...EXOTIC_TYPES]);
export const ARCANE_CREATURE_TYPES = Object.freeze([
  "aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey",
  "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"
]);

export const DISENCHANT_COST = 3000;

export const ARCANE_ENCHANTS = Object.freeze([
  // --- Armas (Menores) ---
  { key: "weaponEnhancement", target: "weapon", slot: "minor", attunement: false,
    tiers: [{ label: "+1", value: 1, cost: 300 }, { label: "+2", value: 2, cost: 5000 }, { label: "+3", value: 3, cost: 30000 }] },
  { key: "lifeStealer", target: "weapon", slot: "minor", attunement: false,
    tiers: [{ label: "2d6", value: "2d6", cost: 300 }, { label: "4d8", value: "4d8", cost: 3000 }, { label: "6d10", value: "6d10", cost: 15000 }] },
  { key: "drawVitality", target: "weapon", slot: "minor", attunement: false, cost: 300 },
  { key: "weaponBond", target: "weapon", slot: "minor", attunement: true, cost: 300 },
  { key: "weaponFocus", target: "weapon", slot: "minor", attunement: true, cost: 500 },
  { key: "extend", target: "weapon", slot: "minor", attunement: false, cost: 600, meleeOnly: true },
  { key: "wounding", target: "weapon", slot: "minor", attunement: false, cost: 3000 },
  { key: "improvedCritical", target: "weapon", slot: "minor", attunement: false, cost: 5000 },
  { key: "brutalCritical", target: "weapon", slot: "minor", attunement: false, cost: 5000, stackable: true },
  { key: "answering", target: "weapon", slot: "minor", attunement: false, cost: 5000 },

  // --- Armas (Mayores) ---
  { key: "magicalPower", target: "weapon", slot: "major", attunement: false, choice: "damage",
    tiers: [{ label: "1d4", value: "1d4", cost: 500 }, { label: "2d6", value: "2d6", cost: 5000 }, { label: "3d8", value: "3d8", cost: 40000 }] },
  { key: "elementalSmite", target: "weapon", slot: "major", attunement: false, choice: "damage", cost: 500 },
  { key: "markProtector", target: "weapon", slot: "major", attunement: false, cost: 500, meleeOnly: true },
  { key: "creatureSlaying", target: "weapon", slot: "major", attunement: false, choice: "creature", cost: 5000 },
  { key: "speed", target: "weapon", slot: "major", attunement: false, cost: 6000 },

  // --- Armaduras (Menores y Mayores) ---
  { key: "armorBond", target: "armor", slot: "minor", attunement: true, cost: 500 },
  { key: "hardenedArmor", target: "armor", slot: "minor", attunement: true, cost: 1000 },
  { key: "reactiveArmor", target: "armor", slot: "major", attunement: true, cost: 5000 },
  { key: "damageReduction", target: "armor", slot: "major", attunement: true,
    tiers: [{ label: "3", value: 3, cost: 5000 }, { label: "4", value: 4, cost: 15000 }, { label: "5", value: 5, cost: 25000 }] },
  { key: "invulnerability", target: "armor", slot: "major", attunement: true, cost: 20000 },

  // --- Escudos (Menores y Mayores) ---
  { key: "shieldEnhancement", target: "shield", slot: "minor", attunement: false,
    tiers: [{ label: "+1", value: 1, cost: 1000 }, { label: "+2", value: 2, cost: 10000 }, { label: "+3", value: 3, cost: 30000 }] },
  { key: "deflectAttacks", target: "shield", slot: "minor", attunement: true, cost: 5000 },
  { key: "deflectElements", target: "shield", slot: "minor", attunement: true, cost: 5000 },
  { key: "redirectDamage", target: "shield", slot: "minor", attunement: true, cost: 5000 },
  { key: "spellguard", target: "shield", slot: "major", attunement: true, cost: 10000 },
  { key: "shieldAnimation", target: "shield", slot: "major", attunement: true, cost: 10000 },

  // --- Munición (Menor y Mayor) ---
  { key: "ammoEnhancement", target: "ammo", slot: "minor", attunement: false,
    tiers: [{ label: "+1", value: 1, cost: 25 }, { label: "+2", value: 2, cost: 100 }, { label: "+3", value: 3, cost: 400 }] },
  { key: "slayingAmmo", target: "ammo", slot: "major", attunement: false, choice: "creature", cost: 600 }
]);

export const ARCANE_BY_KEY = Object.freeze(Object.fromEntries(ARCANE_ENCHANTS.map(e => [e.key, e])));
