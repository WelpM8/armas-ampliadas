import { AA_SPELLS } from "./arcane-artillery.mjs";
import { FIMR_SPELLS } from "./fimr-spells.mjs";
/**
 * Conjuros revisados y nuevos (opcionales) de *Expanded Weapons & Armor*. Todos comparten efecto: la CA base de una
 * criatura voluntaria sin armadura pasa a 10 + su Destreza + el modificador de lanzamiento del lanzador, si no la
 * tiene ya más alta. Se acaba si se pone armadura o si el lanzador lo termina con una acción.
 */
export const SPELLS = Object.freeze([
  { id: "barkskin-revised", en: "Barkskin", es: "Piel de corteza (revisado)", classes: ["druid", "ranger"], level: 2, school: "trs",
    range: { units: "self" }, target: "self", material: "un puñado de corteza de roble", materialEn: "a handful of oak bark", revised: "barkskin" },
  { id: "inspiring-visage", en: "Inspiring Visage", es: "Semblante inspirador", classes: ["bard", "paladin"], level: 3, school: "enc",
    range: { units: "self" }, target: { type: "radius", size: 10 }, material: "una pluma de grifo", materialEn: "a feather of a griffon" },
  { id: "mage-armor-revised", en: "Mage Armor", es: "Armadura de mago (revisado)", classes: ["sorcerer", "wizard"], level: 1, school: "abj",
    range: { units: "touch" }, target: "creature", material: "un trozo de cuero curado", materialEn: "a piece of cured leather", revised: "mage-armor" },
  { id: "otherworldly-favor", en: "Otherworldly Favor", es: "Favor de otro mundo", classes: ["cleric", "warlock"], level: 2, school: "div",
    range: { value: 30, units: "ft" }, target: "creature", material: "un fragmento de vidriera", materialEn: "a shard of stained glass" },
  ...AA_SPELLS,
  ...FIMR_SPELLS
]);
