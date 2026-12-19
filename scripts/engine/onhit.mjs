/**
 * Efectos de los encantamientos al impactar: Bendita (sin reacciones), Cegadora (cegado), Entorpecedora (−10 pies) y
 * Distractora (desventaja en la siguiente salvación). Duran hasta el final del siguiente turno del objetivo. Los pone
 * el DJ (por el canal del módulo) aunque ataque un jugador.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { asGM, register } from "../socket.mjs";
import { hasProp } from "../registry.mjs";
import { aeChange } from "./util.mjs";

export const ON_HIT = ["aaBlessed", "aaBlinding", "aaDisabling", "aaDistracting", "aaFrozen", "aaBleeding"];
const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];
const IMG = { aaBlessed: "icons/magic/holy/prayer-hands-glowing-yellow.webp", aaBlinding: "icons/svg/blind.svg",
  aaDisabling: "icons/magic/control/debuff-chains-shackles-movement-blue.webp", aaDistracting: "icons/magic/control/hypnosis-mesmerism-swirl.webp",
  aaFrozen: "icons/magic/water/snowflake-ice-blue.webp", aaBleeding: "icons/skills/wounds/blood-drip-droplet-red.webp" };

export const actorFromUuid = (uuid) => game.actors?.find?.(a => a.uuid === uuid) ?? globalThis.fromUuidSync?.(uuid) ?? null;

/** Los efectos que tocan con esta arma (y su munición). */
export const onHitProps = (item, ammo) => ON_HIT.filter(k => hasProp(item, k) || hasProp(ammo, k));

function effectData(key, attacker) {
  const c = game.combat;
  const base = {
    name: loc(`OnHit.${key}`), img: IMG[key], disabled: false, transfer: false, statuses: [], changes: [],
    description: loc(`PropDesc.${key}`), origin: attacker?.uuid ?? null,
    duration: { rounds: 1, turns: 0, startRound: c?.round ?? null, startTurn: c?.turn ?? null, combat: c?.id ?? null },
    flags: { [MODULE_ID]: { onHit: key }, dae: { specialDuration: key === "aaDistracting" ? [] : key === "aaBleeding" ? ["turnStart"] : ["turnEnd"] } }
  };
  if (key === "aaBlinding") base.statuses = ["blinded"];
  if (key === "aaDisabling") base.changes = [aeChange("system.attributes.movement.bonus", "add", "-10")];
  if (key === "aaFrozen") base.changes = [aeChange("system.attributes.movement.bonus", "add", "-5")];
  if (key === "aaDistracting") base.changes = ABILITIES.map(a => (aeChange(`system.abilities.${a}.save.roll.mode`, "add", "-1")));
  return base;
}

/** Lado del DJ: pone los efectos al objetivo impactado. */
async function applyImpl({ targetUuid, props, attackerUuid }) {
  const target = actorFromUuid(targetUuid), attacker = actorFromUuid(attackerUuid);
  if (!target || !props?.length) return 0;
  const data = props.filter(k => ON_HIT.includes(k)).map(k => effectData(k, attacker));
  if (data.length) await target.createEmbeddedDocuments("ActiveEffect", data);
  return data.length;
}

export const applyOnHit = (target, props, attacker) => asGM("applyOnHit", { targetUuid: target.uuid, props, attackerUuid: attacker?.uuid ?? null });

async function applyWaveWashedImpl({ targetUuid, attackerUuid } = {}) {
  const target = actorFromUuid(targetUuid);
  if (!target?.createEmbeddedDocuments) return 0;
  const attacker = attackerUuid ? actorFromUuid(attackerUuid) : null;
  const existing = target.effects?.find?.(e => e.flags?.[MODULE_ID]?.tohWaveWashed);
  if (existing?.update) {
    const prev = Number(existing.flags?.[MODULE_ID]?.stacks ?? 1) || 1;
    const next = prev + 1;
    const changes = [{ key: "system.attributes.ac.bonus", mode: 2, value: String(-next) }];
    await existing.update({
      name: `${loc("Prop.aaWaveWashedSteel")} (-${next} CA)`,
      changes,
      "flags": { ...existing.flags, [MODULE_ID]: { ...(existing.flags?.[MODULE_ID] ?? {}), tohWaveWashed: true, stacks: next } }
    });
    return next;
  }
  await target.createEmbeddedDocuments("ActiveEffect", [{
    name: `${loc("Prop.aaWaveWashedSteel")} (-1 CA)`,
    icon: "icons/magic/water/wave-water-blue.webp",
    changes: [{ key: "system.attributes.ac.bonus", mode: 2, value: "-1" }],
    flags: { [MODULE_ID]: { tohWaveWashed: true, stacks: 1, origin: attacker?.name ?? null } }
  }]);
  return 1;
}

export const applyWaveWashedCrit = (target, attacker) => asGM("applyWaveWashed", { targetUuid: target.uuid, attackerUuid: attacker?.uuid ?? null });

/** Distractora: se gasta en la siguiente salvación. */
export async function onSaveRolled(_rolls, { subject } = {}) {
  const actor = subject?.actor ?? subject;
  const ids = (actor?.effects?.filter?.(e => e.flags?.[MODULE_ID]?.onHit === "aaDistracting") ?? []).map(e => e.id);
  if (ids.length && (actor.isOwner || game.user.isGM)) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}

export function registerOnHit() {
  register("applyOnHit", applyImpl);
  register("applyWaveWashed", applyWaveWashedImpl);
  for (const h of ["dnd5e.rollSavingThrow", "dnd5e.rollSavingThrowV2"]) Hooks.on(h, (rolls, data) => { onSaveRolled(rolls, data).catch(err => console.warn(`${MODULE_ID} | distractora`, err)); });
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    const item = activity?.item;
    if ((item?.flags?.[MODULE_ID]?.id ?? item?.system?.identifier) !== "drunkards-healing-potion") return;
    const actor = activity?.actor ?? item?.actor;
    if (!actor || (!actor.isOwner && !game.user?.isGM)) return;
    const poisonIds = (actor.effects?.filter?.(e => e.statuses?.has?.("poisoned")) ?? []).map(e => e.id);
    if (poisonIds.length) actor.deleteEmbeddedDocuments("ActiveEffect", poisonIds).catch(() => {});
  });
}
