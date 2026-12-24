/**
 * Lo que una poción hace fuera de su efecto (los datos están en `data/brews.mjs`):
 *
 * - Al usarla, quita las condiciones que cura.
 * - Al acabar su efecto, saca una tarjeta con lo que viene después (el cansancio del elixir de furia). Es un botón y no algo
 *   automático porque el DJ puede quitar el efecto a mano antes de tiempo.
 * - Las de maná tiran solas al beberlas y preguntan qué espacios de conjuro vuelven, una vez por descanso largo.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { chatCard } from "../chat-card.mjs";
import { BREWS } from "../data/brews.mjs";
import { manaSlots, manaUpdate } from "../data/mana.mjs";
import { openManaDialog } from "../apps/mana-dialog.mjs";
import { asGM, isAuthority, register } from "../socket.mjs";
import { actorFromUuid } from "./onhit.mjs";

const flags = (doc) => doc?.flags?.[MODULE_ID] ?? {};
const brewOf = (item) => BREWS[flags(item).id ?? item?.system?.identifier] ?? null;
const exhaustionOf = (actor) => Number(actor?.system?.attributes?.exhaustion) || 0;

/** Quita de un actor las condiciones de `spec`. Devuelve los nombres de lo que se fue. */
export async function cleanse(actor, spec) {
  const gone = [];
  const effects = [...(actor?.effects?.contents ?? actor?.effects ?? [])];
  for (const id of spec.statuses ?? []) {
    const ids = effects.filter(e => !e.disabled && (e.statuses?.has?.(id) || [...(e.statuses ?? [])].includes(id)) && actor.effects?.get?.(e.id)).map(e => e.id);
    if (!ids.length) continue;
    await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
    gone.push(globalThis.CONFIG?.DND5E?.conditionTypes?.[id]?.name ?? loc(`Gear.Cure.${id}`));
  }
  if (spec.exhaustion && exhaustionOf(actor) > 0) {
    await actor.update({ "system.attributes.exhaustion": 0 });
    gone.push(loc("Gear.Cure.exhaustion"));
  }
  return gone;
}

const cleanseImpl = async ({ uuid, id }) => {
  const actor = actorFromUuid(uuid), spec = BREWS[id]?.cleanse;
  return actor && spec ? cleanse(actor, spec) : [];
};

/** Usar una poción que cura: a quien se marcó si se da a otro, o a quien la bebe. */
export async function onDrink(activity) {
  const item = activity?.item, spec = brewOf(item)?.cleanse;
  if (!spec) return null;
  const marked = [...(game.user?.targets ?? [])].map(t => t.actor).filter(Boolean);
  const who = activity.range?.units !== "self" && marked.length ? marked[0] : activity.actor ?? item.actor;
  if (!who) return null;
  const id = flags(item).id ?? item.system.identifier;
  const gone = who.isOwner ? await cleanse(who, spec) : await asGM("cleanseActor", { uuid: who.uuid, id });
  await ChatMessage.create?.({
    speaker: { alias: who.name },
    content: chatCard({ img: item.img, title: item.name, subtitle: who.name,
      body: `<p>${esc(gone?.length ? loc("Gear.Cured", { name: who.name, what: gone.join(", ") }) : loc("Gear.NothingToCure", { name: who.name }))}</p>` })
  });
  return gone;
}

/* Maná: `flags.mana` = { total, done } desde que se bebe hasta el siguiente descanso largo. */

/** Antes de beberla: si no serviría de nada, no se gasta. */
export function onManaPreUse(activity) {
  if (!brewOf(activity?.item)?.mana) return undefined;
  const actor = activity.actor ?? activity.item.actor, name = actor?.name ?? "—";
  const why = flags(actor).mana ? "Mana.Already" : !manaSlots(actor).length ? "Mana.NoSlots" : null;
  if (!why) return undefined;
  ui.notifications?.warn?.(loc(why, { name }));
  return false;
}

const sharing = new Set();
/** La tirada de la poción: lo que sale se guarda, y la ventana reparte los espacios. Volver a tirar no cambia el resultado. */
export async function onManaRolled(rolls, activity) {
  const item = activity?.item, actor = activity?.actor ?? item?.actor;
  if (!brewOf(item)?.mana || !actor?.isOwner) return null;
  const mana = flags(actor).mana ?? { total: Number(rolls?.[0]?.total), done: false };
  if (mana.done) { ui.notifications?.warn?.(loc("Mana.Already", { name: actor.name })); return null; }
  if (!Number.isFinite(mana.total)) return null;
  if (!flags(actor).mana) await actor.setFlag(MODULE_ID, "mana", mana);
  if (sharing.has(actor.uuid)) return null;
  sharing.add(actor.uuid);
  const slots = manaSlots(actor), picked = await openManaDialog(actor, item, mana.total).finally(() => sharing.delete(actor.uuid)), update = picked && manaUpdate(actor, picked, mana.total);
  if (!update) { ui.notifications?.info?.(loc("Mana.Pending", { n: mana.total })); return null; }
  await actor.update({ ...update, [`flags.${MODULE_ID}.mana`]: { total: mana.total, done: true } });
  const what = slots.filter(s => picked[s.key]).map(s => loc(s.key === "pact" ? "Mana.GotPact" : "Mana.Got", { x: picked[s.key], n: s.level })).join(", ");
  await ChatMessage.create?.({ speaker: { alias: actor.name },
    content: chatCard({ img: item.img, title: item.name, subtitle: actor.name, body: `<p>${esc(loc("Mana.Done", { name: actor.name, what }))}</p>` }) });
  return update;
}

/** Se acabó una poción con resaca: la tarjeta para apuntarla. */
export async function onBrewEnd(effect) {
  const actor = effect?.parent, id = flags(effect).buff, after = BREWS[id]?.after;
  if (!after || actor?.documentName !== "Actor" || !isAuthority()) return null;
  const what = after.exhaustion ? loc("Gear.AfterExhaustion", { n: after.exhaustion }) : loc(`Gear.After.${after.status}`);
  return ChatMessage.create?.({
    speaker: { alias: actor.name },
    content: chatCard({ img: effect.img, title: effect.name, subtitle: actor.name, body: `<p>${esc(loc("Gear.AfterOffer", { name: actor.name, brew: effect.name, what }))}</p>`,
      buttons: [{ action: "aa-brew-after", icon: "fa-solid fa-wine-glass-empty", label: loc("Gear.AfterBtn"), data: { actor: actor.uuid, brew: id } }] }),
    flags: { [MODULE_ID]: { kind: "brewAfter" } }
  });
}

export async function brewAfter(message, data) {
  const actor = actorFromUuid(data.actor), after = BREWS[data.brew]?.after;
  if (!actor || !after) return null;
  if (!actor.isOwner) throw new Error(loc("Errors.notOwner"));
  if (after.exhaustion) await actor.update({ "system.attributes.exhaustion": Math.min(6, exhaustionOf(actor) + after.exhaustion) });
  else await actor.toggleStatusEffect?.(after.status, { active: true });
  if (message?.id) await asGM("closeNyborCard", { messageId: message.id, text: loc("Gear.AfterDone", { name: actor.name }) }).catch(() => null);
  return true;
}

export function registerBrews() {
  register("cleanseActor", cleanseImpl);
  const quiet = (p) => p.catch(err => console.warn(`${MODULE_ID} | poción`, err));
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    quiet(onDrink(activity));
    if (brewOf(activity?.item)?.mana) quiet(Promise.resolve(activity.rollFormula?.()));
  });
  Hooks.on("dnd5e.preUseActivity", (activity) => onManaPreUse(activity));
  Hooks.on("dnd5e.rollFormula", (rolls, { subject } = {}) => { quiet(onManaRolled(rolls, subject)); });
  Hooks.on("dnd5e.restCompleted", (actor, result) => { if (result?.longRest && actor?.isOwner && flags(actor).mana) quiet(actor.unsetFlag(MODULE_ID, "mana")); });
  Hooks.on("deleteActiveEffect", (effect) => { if (!effect.disabled) quiet(onBrewEnd(effect)); });
  // Los efectos que caducan pueden apagarse en vez de borrarse.
  Hooks.on("updateActiveEffect", (effect, changed) => { if (changed?.disabled === true) quiet(onBrewEnd(effect)); });
}
