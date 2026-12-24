/**
 * Lo que una poción hace fuera de su efecto (los datos están en `data/brews.mjs`):
 *
 * - Al usarla, quita las condiciones que cura.
 * - Al acabar su efecto, saca una tarjeta con lo que viene después (el cansancio del elixir de furia). Es un botón y no algo
 *   automático porque el DJ puede quitar el efecto a mano antes de tiempo.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { chatCard } from "../chat-card.mjs";
import { BREWS } from "../data/brews.mjs";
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
  Hooks.on("dnd5e.postUseActivity", (activity) => { quiet(onDrink(activity)); });
  Hooks.on("deleteActiveEffect", (effect) => { if (!effect.disabled) quiet(onBrewEnd(effect)); });
  // Los efectos que caducan pueden apagarse en vez de borrarse.
  Hooks.on("updateActiveEffect", (effect, changed) => { if (changed?.disabled === true) quiet(onBrewEnd(effect)); });
}
