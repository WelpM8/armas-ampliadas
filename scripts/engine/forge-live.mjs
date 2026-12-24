/**
 * Mejoras de la forja que responden solas a lo que pasa en la mesa:
 *
 * - Afortunada: al fallar un ataque sale una tarjeta para repetirlo (una vez por descanso). Se deshace lo que gastó el tiro
 *   fallido (la flecha, la bala, el turno de Difícil de manejar) y se usa otra vez la misma acción, con todo lo que lleva el arma.
 * - Ensangrentada: cuando el daño tirado con el arma deja a alguien a 0, quien la empuña recupera 2d6. Se mira el daño que recibe
 *   de verdad, no el que se tiró: con resistencia puede seguir en pie.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { chatCard } from "../chat-card.mjs";
import { hasProp } from "../registry.mjs";
import { asGM } from "../socket.mjs";
import { capacityOf, llMaxReload, llReloadOf, loadedOf } from "./guns.mjs";
import { canUse } from "./magic-items.mjs";

export const LUCKY = "aaLucky000000000";
const activity = (item, id) => item?.system?.activities?.get?.(id) ?? item?.system?.activities?.[id] ?? null;

/* ---------- Afortunada ---------- */

export function offerLucky({ item, actor, target, act, roll }) {
  const luck = activity(item, LUCKY);
  if (!hasProp(item, "aaLucky") || !luck || !act?.id || !canUse(item, luck) || !actor?.isOwner) return null;
  const o = roll?.options ?? {}, ammo = o.ammunition?.id ?? o.ammunition ?? "";
  return ChatMessage.create?.({
    speaker: { alias: actor.name },
    content: chatCard({ img: item.img, title: loc("Prop.aaLucky"), subtitle: item.name, body: `<p>${esc(loc("ForgeLive.LuckyOffer", { target: target.name }))}</p>`,
      buttons: [{ action: "aa-lucky", icon: "fa-solid fa-clover", label: loc("ForgeLive.LuckyBtn"), data: { item: item.uuid, act: act.id, target: target.uuid, ammo } }] }),
    flags: { [MODULE_ID]: { kind: "lucky" } }
  });
}

/** Lo que gastó el ataque fallido vuelve: la flecha (si queda alguna de esas en la ficha), la bala del cargador y el cerrojo. */
async function undoShot(item, ammoId) {
  const actor = item.actor, f = item.flags?.[MODULE_ID] ?? {};
  const ammo = ammoId ? actor?.items?.get?.(ammoId) : null;
  if (ammo) await ammo.update({ "system.quantity": (Number(ammo.system?.quantity) || 0) + 1 });
  const update = {};
  if (capacityOf(item)) update[`flags.${MODULE_ID}.loaded`] = Math.min(capacityOf(item), loadedOf(item) + (Number(f.fbMeta?.shotsPerAttack) || 1));
  if (llMaxReload(item)) update[`flags.${MODULE_ID}.llReload`] = Math.min(llMaxReload(item), llReloadOf(item) + 1);
  if (f.unchambered) update[`flags.${MODULE_ID}.unchambered`] = false;
  if (Object.keys(update).length) await item.update(update);
  // Veloz da ventaja al siguiente ataque, no a repetir este.
  if (actor?.getFlag?.(MODULE_ID, "swift")?.item === item.id) await actor.setFlag(MODULE_ID, "swift", null);
}

export async function luckyReroll(message, data, forget = () => {}) {
  const item = typeof fromUuid === "function" ? await fromUuid(data.item) : null;
  if (!item) { ui.notifications?.warn?.(loc("MagicItem.Gone")); return null; }
  if (!item.isOwner) throw new Error(loc("Guns.NotYours"));
  const luck = activity(item, LUCKY), act = activity(item, data.act);
  if (!luck || !act || !canUse(item, luck)) { ui.notifications?.warn?.(loc("ForgeLive.LuckySpent", { item: item.name })); return null; }
  await item.update({ [`system.activities.${LUCKY}.uses.spent`]: (Number(luck.uses?.spent) || 0) + 1 });
  if (message?.id) await asGM("closeNyborCard", { messageId: message.id, text: loc("ForgeLive.LuckyUsed") }).catch(() => null);
  await undoShot(item, data.ammo);
  forget(item);
  const token = data.target ? globalThis.canvas?.tokens?.placeables?.find?.(t => t.actor?.uuid === data.target) : null;
  if (token && !game.user?.targets?.has?.(token)) token.setTarget?.(true, { user: game.user, releaseOthers: true });
  // La acción guardada puede haber cambiado al actualizar el arma: se busca otra vez. Sus cargas ya se pagaron.
  return activity(item, data.act).use({ consume: false });
}

/* ---------- Ensangrentada ---------- */

const WAIT = 5 * 60 * 1000;
const lastHit = new Map(); // uuid de la víctima → quién la hirió con un arma ensangrentada

/** Apunta el golpe al tirar el daño; el siguiente daño que reciba esa criatura es el suyo. */
export function rememberHit({ item, actor, target }) {
  if (!target?.uuid) return;
  if (hasProp(item, "aaBloodied") && actor?.isOwner) lastHit.set(target.uuid, { item, actor, at: Date.now() });
  else lastHit.delete(target.uuid);
}

export async function onHurt(target, changes) {
  const hit = lastHit.get(target?.uuid);
  if (!hit || !(Number(changes?.hp) < 0)) return null;
  lastHit.delete(target.uuid);
  if (Date.now() - hit.at > WAIT || Number(target.system?.attributes?.hp?.value) > 0 || target.type === "vehicle" || target === hit.actor) return null;
  const hp = hit.actor.system?.attributes?.hp;
  if (!hp || Number(hp.value) >= Number(hp.effectiveMax ?? hp.max)) return null;
  const roll = await new Roll("2d6").evaluate();
  await roll.toMessage?.({ speaker: ChatMessage.getSpeaker?.({ actor: hit.actor }) ?? { alias: hit.actor.name }, flavor: loc("ForgeLive.Blood", { item: hit.item.name, name: hit.actor.name, target: target.name }) });
  await hit.actor.applyDamage?.([{ value: roll.total, type: "healing" }]);
  return roll.total;
}

export function registerForgeLive() {
  Hooks.on("dnd5e.damageActor", (actor, changes) => { onHurt(actor, changes).catch(err => console.warn(`${MODULE_ID} | ensangrentada`, err)); });
}
