/**
 * Flash Rolls 5e (Flash Token Bar): al pedir iniciativa deja en el personaje la marca `tempInitiativeConfig` y la quita
 * cuando se tira. Si la petición se queda a medias (el jugador recarga o se va, se borra el mensaje), la marca se queda, y
 * Flash toma cualquier tirada de ese personaje por la iniciativa: oculta y borra la tarjeta. Con Midi-QOL, el ataque
 * pierde su tarjeta y el daño no sale. Aquí se quita la marca en cuanto ya no sirve. Solo esa marca y solo la de iniciativa.
 */
import { MODULE_ID } from "./constants.mjs";
import { isAuthority } from "./socket.mjs";

const FLASH = "flash-rolls-5e", KEY = "tempInitiativeConfig";
const mark = (actor) => actor?.flags?.[FLASH]?.[KEY] ?? null;
const active = () => !!game.modules?.get?.(FLASH)?.active;
const working = new Set();

/** Quita la marca de un personaje y, si es la ficha suelta de una escena, también la de su original. */
export async function clearMark(actor) {
  let done = false;
  for (const a of new Set([game.actors?.get?.(actor?.id), actor])) {
    if (!mark(a) || !a.isOwner || working.has(a.uuid)) continue;
    working.add(a.uuid);
    try { await a.unsetFlag(FLASH, KEY); done = true; } catch (err) { console.warn(`${MODULE_ID} | marca de Flash Rolls`, err); }
    finally { working.delete(a.uuid); }
  }
  return done;
}

const clearAll = (test) => Promise.all([...(game.actors ?? [])].filter(a => mark(a) && test(a)).map(clearMark));

/** ¿Sigue en el chat el mensaje de grupo de esa petición? Si no, nadie espera la tirada. */
const waiting = (id) => !!id && [...(game.messages ?? [])].some(m => m.flags?.[FLASH]?.isGroupRoll && m.flags[FLASH].groupRollId === id);

export function registerFlashGuard() {
  if (!active()) return;
  // Va a usar algo o a tirar otra cosa: esa tirada no es la iniciativa. Si luego la tira, Flash la reconoce sin la marca.
  Hooks.on("dnd5e.preUseActivity", (activity) => { if (mark(activity?.actor)) clearMark(activity.actor); });
  Hooks.on("dnd5e.preRoll", (config) => {
    if (config?.hookNames?.includes("initiativeDialog")) return;
    const actor = config?.subject?.actor ?? config?.subject;
    if (mark(actor)) clearMark(actor);
  });
  Hooks.on("deleteChatMessage", (message) => {
    const f = message?.flags?.[FLASH];
    if (f?.isGroupRoll && f.groupRollId && isAuthority()) clearAll(a => mark(a).groupRollId === f.groupRollId);
  });
  Hooks.on("userConnected", (user, connected) => {
    if (!connected && !user?.isGM && isAuthority()) clearAll(a => a.testUserPermission?.(user, "OWNER"));
  });
  if (isAuthority()) clearAll(a => !waiting(mark(a).groupRollId));
}
