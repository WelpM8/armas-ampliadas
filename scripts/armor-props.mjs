/**
 * Lo que ponen en la ficha las propiedades de armadura que trae una pieza de serie: efectos y actividades iguales a los de
 * la forja. Las que calcula el motor al vuelo (Acorazada, Arraigada, Templada…) no pasan por aquí.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { aeChange } from "./engine/util.mjs";
import { WHEN, rollWhen } from "./roll-modes.mjs";

const CLIMB_SWIM = "/climb|swim|trep|nadar/i.test(activity?.name ?? '')";
const LONG_REST = [{ period: "lr", type: "recoverAll" }];

/** Cambios pasivos por propiedad (`n`: su grado). */
const PASSIVE = {
  aaFinned: () => [aeChange("system.attributes.movement.swim", "upgrade", "30")],
  aaNimbleArmor: (n) => [aeChange("system.attributes.init.bonus", "add", String(n))],
  aaHeavyArmorMod: () => [aeChange("system.attributes.movement.walk", "add", "-5")],
  aaBurnished: () => [rollWhen("skill:ste", "dis", WHEN.bright)],
  aaCumbersomeArmor: () => [
    aeChange("system.attributes.movement.climb", "multiply", "0.5"), aeChange("system.attributes.movement.swim", "multiply", "0.5"),
    rollWhen("skill:ath", "dis", CLIMB_SWIM)
  ]
};
export const ARMOR_PROP_ACTIVITY_IDS = Object.freeze({
  aaQuickRelease: "aaQuickRel000000", aaHardened: "aaHardened000000", aaSkewering: "aaSkewering00000", aaBurnished: "aaBurnished00000"
});

/**
 * Efectos y actividades de una propiedad de serie. `tools` trae las piezas de `build.mjs`.
 * @returns {{activities: object, effects: object[]}}
 */
export function armorPropParts(prop, { seed, img, tier = 1 }, { activity, damagePart, stableId }) {
  const activities = {}, effects = [], id = ARMOR_PROP_ACTIVITY_IDS[prop];
  const flags = { [MODULE_ID]: { upgradeKey: prop } };
  const changes = PASSIVE[prop]?.(tier);
  if (changes) effects.push({
    _id: stableId(`${seed}:${prop}`), name: `${loc(`Prop.${prop}`)}${prop === "aaNimbleArmor" ? ` +${tier}` : ""}`, img, transfer: true, disabled: false, statuses: [],
    changes, description: loc(`PropDesc.${prop}`), flags
  });
  if (prop === "aaQuickRelease") activities[id] = activity(id, "utility", { name: loc("Upgrade.QuickReleaseAct"), activation: "action" });
  if (prop === "aaSkewering") activities[id] = activity(id, "damage", { name: loc("Build.Act.skewering"), activation: "turnStart", range: { value: 5, units: "ft" },
    extra: { damage: { critical: { allow: false, bonus: "" }, parts: [damagePart({ number: 1, denomination: 4, types: ["piercing"] })] } } });
  if (prop === "aaHardened") activities[id] = activity(id, "utility", { name: loc("Build.Act.hardened"), activation: "special",
    extra: { uses: { spent: 0, max: "1", recovery: LONG_REST }, consumption: { targets: [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }] } } });
  if (prop === "aaBurnished") {
    const _id = stableId(`${seed}:${prop}:blind`);
    effects.push({ _id, name: loc("Build.Act.burnished"), img, transfer: false, disabled: false, statuses: ["blinded"], changes: [], duration: { rounds: 1 }, description: loc("PropDesc.aaBurnished"),
      flags: { ...flags, dae: { specialDuration: ["turnEnd"] } } });
    activities[id] = activity(id, "save", { name: loc("Build.Act.burnished"), activation: "special", range: { value: 5, units: "ft" },
      target: { affects: { count: "1", type: "creature", choice: false, special: "" } },
      extra: { save: { ability: ["wis"], dc: { calculation: "", formula: "10 + @prof" } }, damage: { onSave: "none", parts: [] } } });
    activities[id].effects = [{ _id }];
  }
  return { activities, effects };
}
