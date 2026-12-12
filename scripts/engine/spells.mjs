/**
 * Conjuros revisados (Piel de corteza, Armadura de mago, Semblante inspirador, Favor de otro mundo): al lanzarlos, a
 * cada objetivo voluntario sin armadura le pone CA = 10 + su Destreza + el modificador de lanzamiento del lanzador
 * (8 horas), si no tiene ya la CA base más alta. Se quita al ponerse armadura.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { asGM, register } from "../socket.mjs";
import { aeChange, targetsOf } from "./util.mjs";
import { actorFromUuid } from "./onhit.mjs";

const ARMOR = ["light", "medium", "heavy"];
const wearsArmor = (actor) => !!actor?.system?.attributes?.ac?.equippedArmor
  || !!actor?.items?.some?.(i => i.type === "equipment" && i.system?.equipped && ARMOR.includes(i.system?.type?.value));
const baseAC = (actor) => {
  const ac = actor?.system?.attributes?.ac ?? {};
  if (Number.isFinite(Number(ac.base)) && ac.base !== null && ac.base !== undefined) return Number(ac.base);
  return (Number(ac.value) || 10) - (Number(ac.shield) || 0) - (Number(ac.bonus) || 0);
};

/** Modificador de lanzamiento del lanzador para este conjuro. */
function castingMod(caster, item) {
  const abl = item?.system?.ability || caster?.system?.attributes?.spellcasting || "int";
  return Number(caster?.system?.abilities?.[abl]?.mod) || 0;
}

async function applyImpl({ targetUuid, casterUuid, itemName, itemUuid, itemImg, mod }) {
  const target = actorFromUuid(targetUuid);
  if (!target) return "missing";
  if (wearsArmor(target)) return "armor";
  const dex = Number(target.system?.abilities?.dex?.mod) || 0;
  if (baseAC(target) >= 10 + dex + mod) return "higher";
  const old = (target.effects?.filter?.(e => e.flags?.[MODULE_ID]?.spellAC) ?? []).map(e => e.id);
  if (old.length) await target.deleteEmbeddedDocuments("ActiveEffect", old);
  await target.createEmbeddedDocuments("ActiveEffect", [{
    name: itemName, img: itemImg || "icons/magic/defensive/shield-barrier-blue.webp", origin: casterUuid, disabled: false, transfer: false,
    description: loc("Spell.Desc"), duration: { seconds: 8 * 60 * 60 },
    changes: [aeChange("system.attributes.ac.calc", "override", "custom"), aeChange("system.attributes.ac.formula", "override", `10 + @abilities.dex.mod + ${mod}`)],
    flags: { [MODULE_ID]: { spellAC: itemUuid ?? true } }
  }]);
  return "applied";
}

/** Tras lanzar el conjuro (gancho de dnd5e). */
export async function onUseActivity(activity) {
  const item = activity?.item, caster = activity?.actor ?? item?.actor;
  if (item?.type === "spell" && caster) {
    const hasTrans = (caster.items?.contents ?? [...(caster.items ?? [])]).some(i => i.system?.equipped && i.system?.properties?.has?.("aaTransfusion"));
    const tgts = targetsOf().map(t => t.actor).filter(a => a && a.id !== caster.id);
    if (hasTrans && tgts.length) {
      const gain = Math.max(1, castingMod(caster, item));
      const curTemp = Number(caster.system?.attributes?.hp?.temp) || 0;
      if (curTemp < gain && caster.isOwner) {
        await caster.update?.({ "system.attributes.hp.temp": gain });
        ui.notifications?.info?.(loc("Engine.Transfusion", { name: caster.name, hp: gain }));
      }
    }
  }
  if (!item?.flags?.[MODULE_ID]?.spellAC || !caster) return [];
  const self = item.system?.target?.affects?.type === "self";
  const targets = self ? [caster] : targetsOf().map(t => t.actor);
  if (!targets.length) { ui.notifications?.warn?.(loc("Spell.NoTarget")); return []; }
  const mod = castingMod(caster, item);
  const out = [];
  for (const t of targets) {
    const r = await asGM("spellAC", { targetUuid: t.uuid, casterUuid: caster.uuid, itemName: item.name, itemUuid: item.uuid, itemImg: item.img, mod });
    if (r === "armor" || r === "higher") ui.notifications?.info?.(loc(`Spell.Skip.${r}`, { name: t.name }));
    out.push(r);
  }
  return out;
}

/** Al ponerse armadura, el conjuro se acaba. */
async function onArmor(item) {
  const actor = item?.actor;
  if (!actor || item.type !== "equipment" || !item.system?.equipped || !ARMOR.includes(item.system?.type?.value)) return;
  const ids = (actor.effects?.filter?.(e => e.flags?.[MODULE_ID]?.spellAC) ?? []).map(e => e.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}

export function registerSpells() {
  register("spellAC", applyImpl);
  Hooks.on("dnd5e.postUseActivity", (activity) => { onUseActivity(activity).catch(err => console.warn(`${MODULE_ID} | conjuro`, err)); });
  const run = (item, userId) => { if (userId === game.user.id) onArmor(item).catch(err => console.warn(`${MODULE_ID} | conjuro`, err)); };
  Hooks.on("createItem", (item, _o, userId) => run(item, userId));
  Hooks.on("updateItem", (item, _c, _o, userId) => run(item, userId));
}
