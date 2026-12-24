/**
 * Qué hace en la ficha usar cada bebida, droga o remedio de *Amethyst Dragon*. El texto sigue en `amethyst-dragon-herbalism.mjs`.
 *
 * - `verb`: cómo se llama el botón (VERBS). `on`: "self" (por omisión), "touch" o el alcance en pies. `cost`: activación (acción).
 * - `uses`: dosis del envase (1). `spend`: cuántas gasta el botón (1); 0 no gasta.
 * - `save`: [característica, CD]. `dmg`: [fórmula, tipo, daño si supera ("none" | "half" | "full")]. `heal` / `temp`: fórmula.
 * - `area`: [forma, pies]. `fx`: { secs, status?, list? } el efecto que aplica (sin `list`, solo recuerda lo que dura).
 * - `relief`: niveles de cansancio que quita mientras dura `secs`; luego vuelven (lo lleva `hamund.mjs`).
 * - `more`: otros botones del mismo objeto, con las mismas claves.
 */
import { MODULE_ID } from "../constants.mjs";
import { aeChange } from "../compat.mjs";
import { L } from "../i18n.mjs";
import { WHEN, rollMode, rollWhen } from "../../roll-modes.mjs";

const M = 60, H = 3600;
const VERBS = Object.freeze({
  drink: { es: "Beber", en: "Drink" }, eat: { es: "Comer", en: "Eat" }, use: { es: "Usar", en: "Use" }, apply: { es: "Aplicar", en: "Apply" },
  light: { es: "Encender", en: "Light" }, throw: { es: "Arrojar", en: "Throw" }, open: { es: "Abrir", en: "Open" }, pour: { es: "Verter una gota", en: "Pour a drop" },
  vial: { es: "Verter todo el vial", en: "Pour the whole vial" }, later: { es: "Al cabo de 1 hora", en: "After 1 hour" }, smell: { es: "Olor a ajo (muertos vivientes)", en: "Garlic smell (undead)" },
  drinkLight: { es: "Beber (sin armadura pesada)", en: "Drink (no heavy armor)" }, drinkHeavy: { es: "Beber (con armadura pesada)", en: "Drink (in heavy armor)" }
});
const adv = (...t) => t.flatMap(x => rollMode(x, "adv")), dis = (...t) => t.flatMap(x => rollMode(x, "dis"));
const resist = (t) => aeChange("system.traits.dr.value", "add", t);
const MELEE = () => aeChange("system.rolls.damage.mwak.bonus", "add", "+2");
const EXPOSED = () => aeChange("flags.automated-conditions-5e.grants.attack.advantage", "override", "true");
const ALCOHOL = Object.freeze({ verb: "drink" });

const USES = Object.freeze({
  "ad-berserker-juice": { verb: "drinkLight", fx: { secs: M, list: () => [EXPOSED(), ...adv("check:str", "save:str", "attack:mwak"), MELEE(), resist("bludgeoning"), resist("piercing"), resist("slashing")] },
    more: [{ verb: "drinkHeavy", fx: { secs: M, list: () => [EXPOSED()] } }] },
  "ad-blue-life-elixir": { verb: "drink", relief: 1, secs: 4 * H },
  "ad-buttery-lure": { verb: "light", on: "touch", save: ["wis", 8], area: ["radius", 10] },
  "ad-cooked-rust-saliva": { verb: "apply", fx: { secs: H, list: () => dis("skill:ste") } },
  "ad-jolt-juice": { verb: "drink", fx: { secs: 24, list: () => [aeChange("system.attributes.movement.speeds.walk", "multiply", "2"), aeChange("system.attributes.ac.bonus", "add", "2"), ...adv("save:dex")] } },
  "ad-water-bead": { verb: "use" },
  "ad-herb-antitoxin": { verb: "drink", fx: { secs: H, list: () => [rollWhen("save:all", "adv", WHEN.poison)] } },
  "ad-herb-awakening-bundle": { verb: "light", on: 5, heal: "1" },
  "ad-herb-bloodlust-mist": { verb: "throw", on: 30, save: ["con", 10], area: ["radius", 20], fx: { secs: M, list: () => [...adv("check:str", "save:str"), MELEE()] } },
  "ad-herb-burn-salve": { verb: "apply", on: "touch", uses: 6, heal: "1d6", more: [{ verb: "later", on: "touch", heal: "1d6", spend: 0 }] },
  "ad-herb-castar-remedy": { verb: "drink", on: "touch" },
  "ad-herb-cheese-burn": { verb: "eat", uses: 3, fx: { secs: 10 * M, list: () => dis("check:int", "check:wis", "check:cha", "attack:rwak", "attack:rsak", "concentration") } },
  "ad-herb-coughstop": { verb: "drink", fx: { secs: 8 * H } },
  "ad-herb-courage-extract": { verb: "drink", fx: { secs: 10 * M, list: () => [rollWhen("save:all", "adv", WHEN.frightened)] } },
  "ad-herb-enlightenment-drops": { verb: "apply", on: 5, uses: 5 },
  "ad-herb-expulsion-drops": { verb: "pour", on: "touch", uses: 20, save: ["con", 10], more: [{ verb: "vial", on: "touch", save: ["con", 20], spend: 20 }] },
  "ad-herb-eyebright": { verb: "apply", on: "touch" },
  "ad-herb-fortifying-powder": { verb: "drink", temp: "2d4" },
  "ad-herb-garlic-oil": { verb: "apply", uses: 5, fx: { secs: 10 * M }, more: [{ verb: "smell", spend: 0, save: ["con", 13], area: ["radius", 5], fx: { secs: 6, list: () => dis("attack:all") } }] },
  "ad-herb-glow-dust": { verb: "use" },
  "ad-herb-hungers-bane": { verb: "eat", cost: "minute", fx: { secs: 24 * H } },
  "ad-herb-iron-lung": { verb: "light", fx: { secs: H } },
  "ad-herb-jade-pillow-tea": { verb: "drink", fx: { secs: H, list: () => adv("check:wis", "check:cha") } },
  "ad-herb-loaf-in-mug": { verb: "drink" },
  "ad-herb-love-potion": { verb: "drink", on: "touch", save: ["con", 13], fx: { secs: H, status: "charmed" } },
  "ad-herb-luminous-paste": { verb: "apply", on: "touch", fx: { secs: 8 * H } },
  "ad-herb-meat-juice": { verb: "use", uses: 20 },
  "ad-herb-mindcleansing": { verb: "drink", fx: { secs: 10 * M, list: () => [rollWhen("save:all", "adv", "riderStatuses?.charmed")] } },
  "ad-herb-moonlight-cheese": { verb: "eat", fx: { secs: H } },
  "ad-herb-poison-smoke": { verb: "throw", on: 20, save: ["con", 12], dmg: ["1d4", "poison", "full"], fx: { secs: M, status: "poisoned" } },
  "ad-herb-puzzler-powder": { verb: "use", fx: { secs: H, list: () => adv("check:int") } },
  "ad-herb-sea-leg-rum": { verb: "drink", uses: 24, fx: { secs: H } },
  "ad-herb-snakeroot": { verb: "apply", on: 5, uses: 12, heal: "1" },
  "ad-herb-softscale-lotion": { verb: "apply", on: "touch", uses: 7 },
  "ad-herb-soothing-balm": { verb: "apply", on: 5, uses: 6, heal: "1d4 + 1" },
  "ad-herb-soothing-mist": { verb: "open", on: "touch", area: ["radius", 10], heal: "1" },
  "ad-herb-soothing-tea": { verb: "drink", cost: "minute" },
  "ad-herb-thrice-mulled-cider": { verb: "drink", uses: 6, fx: { secs: 4 * H, list: () => [resist("cold")] } },
  "ad-herb-pure-stomach": { verb: "drink" },
  "ad-herb-wakefulness": { verb: "drink", relief: 1, secs: 4 * H },
  "ad-herb-unburning-smoke": { verb: "light", save: ["con", 15], area: ["cone", 10], dmg: ["1d6", "psychic", "none"], fx: { secs: 6, list: () => dis("attack:all", "check:all") } }
});
/** Materiales que se gastan al fabricar o escribir: no llevan botón. */
export const AD_NO_USE = Object.freeze(["ad-alchemist-supplies-pack", "ad-superior-ink", "ad-luminous-ink"]);

/** Lo que hace usar una entrada del libro, o null (herramientas, instalaciones y materiales). */
export function adUseOf(entry) {
  if (entry?.kind !== "consumable" || AD_NO_USE.includes(entry.id)) return null;
  return USES[entry.id] ?? (entry.nonPotable ? { verb: "use" } : entry.alcoholDC ? ALCOHOL : null);
}

const actId = (i) => `aaAdUse${i}00000000`;
const AREA = Object.freeze({ radius: "sphere", cone: "cone" });

function activity(s, i, fxId) {
  const reach = s.on ?? "self", others = reach !== "self" || s.save || s.area, spend = s.spend ?? 1;
  const act = {
    _id: actId(i), type: s.save ? "save" : s.heal || s.temp ? "heal" : "utility", name: L(VERBS[s.verb]), sort: i,
    activation: { type: s.cost ?? "action", value: 1, condition: "", override: false },
    consumption: { targets: spend ? [{ type: "itemUses", target: "", value: String(spend), scaling: { mode: "", formula: "" } }] : [], scaling: { allowed: false, max: "" }, spellSlot: true },
    duration: { units: "inst", concentration: false, override: false },
    range: typeof reach === "number" ? { units: "ft", value: reach, override: false } : { units: reach, override: false },
    target: { template: s.area ? { contiguous: false, units: "ft", type: AREA[s.area[0]], size: String(s.area[1]) } : { contiguous: false, units: "ft" },
      affects: { choice: false, type: others ? "creature" : "self", ...(others && !s.area ? { count: "1" } : {}) }, override: false, prompt: !!s.area },
    effects: fxId ? [{ _id: fxId, ...(s.save ? { onSave: false } : {}) }] : []
  };
  if (s.save) {
    act.save = { ability: [s.save[0]], dc: { calculation: "", formula: String(s.save[1]) } };
    act.damage = { onSave: s.dmg?.[2] ?? "none", parts: s.dmg ? [{ custom: { enabled: true, formula: s.dmg[0] }, types: [s.dmg[1]] }] : [] };
  } else if (s.heal || s.temp) {
    act.healing = { custom: { enabled: true, formula: s.heal ?? s.temp }, types: [s.heal ? "healing" : "temphp"], scaling: { mode: "", formula: "" } };
  } else act.roll = { formula: "", name: "", prompt: false, visible: false };
  return act;
}

/** { uses, activities, effects } de la ficha, o null si no se usa. `makeId`: el de las fichas del libro. */
export function adUseData(entry, { name, makeId }) {
  const spec = adUseOf(entry);
  if (!spec) return null;
  const isV14 = (Number(globalThis.game?.release?.generation) || 14) >= 14;
  const activities = {}, effects = [];
  [spec, ...(spec.more ?? [])].forEach((s, i) => {
    let fxId = null;
    if (s.fx) {
      fxId = makeId(`${MODULE_ID}:${entry.id}:fx${i}`);
      effects.push({
        _id: fxId, name, ...(isV14 ? { type: "base" } : {}), img: entry.img, transfer: false, disabled: false, duration: { seconds: s.fx.secs },
        ...(s.fx.status ? { statuses: [s.fx.status] } : {}), changes: s.fx.list?.() ?? [], flags: { [MODULE_ID]: { adEffect: entry.id } }
      });
    }
    activities[actId(i)] = activity(s, i, fxId);
  });
  return { uses: { max: String(spec.uses ?? 1), spent: 0, autoDestroy: true, recovery: [] }, activities, effects };
}

/** Efecto del cansancio aliviado, para el actor que lo toma, o null si no lleva. */
export function adReliefEffect(actor, entry, name) {
  const spec = adUseOf(entry);
  if (!spec?.relief) return null;
  const isV14 = (Number(globalThis.game?.release?.generation) || 14) >= 14;
  return { name, ...(isV14 ? { type: "base" } : {}), img: entry.img, origin: actor?.uuid ?? null, disabled: false, duration: { seconds: spec.secs }, changes: [],
    flags: { [MODULE_ID]: { adEffect: entry.id, hmExhaustOnEnd: spec.relief } } };
}
