/**
 * Dote «Improvised Fighting» (Lucha improvisada).
 *
 * Requisito Fuerza 11. Da competencia con las armas improvisadas y, una vez por turno, al impactar con una improvisada
 * que es un objeto no mágico, se puede destrozar el objeto (ya no sirve para atacar) para hacer el daño máximo en vez de
 * tirarlo. En la mesa: el modo de ataque «Destrozar» de la improvisada (sale sólo con la dote y un objeto no mágico).
 * Como el daño sólo se tira al impactar, el objeto sólo se rompe si el golpe entra.
 */
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { turnKey, unsetPath } from "./engine/util.mjs";

export const SHATTER_MODE = "aaShatter";
const IMPROVISED_ID = "improvised-weapon";
const FEAT_RE = /improvised fighting|lucha improvisada|combate improvisado|pelea improvisada/i;
const FEAT_IDS = new Set(["improvised-fighting", "lucha-improvisada"]);

const itemsOf = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];
const isImprovised = (item) => item?.flags?.[MODULE_ID]?.id === IMPROVISED_ID;
const hasMgc = (item) => item?.system?.properties?.has?.("mgc") ?? false;

/** ¿Tiene el personaje la dote (por nombre en inglés o español, o por identificador)? */
export function hasImprovisedFighting(actor) {
  return itemsOf(actor).some(i => i?.type === "feat" && (FEAT_IDS.has(i.system?.identifier) || FEAT_RE.test(i.name ?? "")));
}

/** ¿Puede destrozar este objeto? Improvisada, no mágica y con la dote. */
export function canShatter(item) {
  return isImprovised(item) && !hasMgc(item) && hasImprovisedFighting(item?.actor ?? item?.parent);
}

/** Cada dado de la tirada, al máximo («1d6» → «1d6min6»); en un crítico los dados de más también salen al máximo. */
export function maximizeParts(parts) {
  return (parts ?? []).map(p => typeof p !== "string" || /min\d/.test(p) ? p : p.replace(/(\d+)d(\d+)(?!\d)/g, "$1d$2min$2"));
}

/* Una vez por turno: el turno del combate en que se usó, por personaje. Fuera de combate no hay turnos que contar. */
const used = new Map();
export function shatterUsed(actor) {
  const key = turnKey();
  return Boolean(key) && used.get(actor?.uuid) === key;
}
export function markShatter(actor) {
  const key = turnKey();
  if (key && actor?.uuid) used.set(actor.uuid, key);
}

/** Nombre del objeto que se rompe (el que dijo el jugador o el del arma). */
export const shatterLabel = (item) => item?.flags?.[MODULE_ID]?.improvised?.label || item?.name || "";

/**
 * El objeto se ha roto: la improvisada vuelve a estar «sin objeto» (sin nombre y preguntando otra vez antes de atacar),
 * se olvida el modo elegido (que no quede en Destrozar para el siguiente golpe) y se cuenta en el chat.
 */
export async function breakImprovised(item) {
  if (!item?.update) return;
  const label = shatterLabel(item);
  const { improvisedUpdate, normalizeImprovised } = await import("./improvised.mjs");
  const prev = normalizeImprovised(item.flags?.[MODULE_ID]?.improvised ?? {});
  const up = improvisedUpdate(item, { ...prev, label: "", keep: false, props: [], values: {}, thrown: false });
  unsetPath(up, "flags.dnd5e.last");
  await item.update(up);
  const actor = item.actor ?? item.parent ?? null;
  if (typeof ChatMessage !== "undefined") {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name },
      content: `<div class="aa-chat-card aa-improvised-card"><header><i class="fa-solid fa-burst" inert></i> <strong>${esc(loc("Mode.aaShatter"))}</strong></header>`
        + `<p>${esc(loc("Engine.Shattered", { actor: actor?.name ?? "", object: label }))}</p></div>`
    });
  }
}
