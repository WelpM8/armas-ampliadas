/**
 * Dote «Improvised Fighting» (Lucha improvisada).
 *
 * Requisito Fuerza 11. Da competencia con las armas improvisadas y, una vez por turno, al impactar con una improvisada
 * que es un objeto no mágico, se puede destrozar el objeto (ya no sirve para atacar) para hacer el daño máximo en vez de
 * tirarlo. En la mesa:
 * - Con Automated Conditions 5e (AC5E): un efecto en la improvisada con una casilla opcional en la ventana del daño, que
 *   sale tras impactar, como dice la dote (`min` del dado del arma, sólo el dado base, una vez por turno, sólo esa arma).
 * - Sin AC5E: el modo de ataque «Destrozar» (se elige al atacar; como el daño sólo se tira al impactar, sólo cuenta si
 *   el golpe entra).
 * En los dos casos, si el daño sale con el dado del arma al máximo, el objeto se rompe.
 */
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { turnKey, unsetPath } from "./engine/util.mjs";

export const SHATTER_MODE = "aaShatter";
export const SHATTER_FLAG = "shatter";
const AC5E_ID = "automated-conditions-5e";
const AC5E_KEY = "flags.automated-conditions-5e.damage.modifier";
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

/** ¿Está activo Automated Conditions 5e? */
export const ac5eActive = () => Boolean(globalThis.game?.modules?.get?.(AC5E_ID)?.active);

/** El modo de ataque «Destrozar» sólo sin AC5E (con AC5E es la casilla del daño). */
export const shatterModeAvailable = (item) => canShatter(item) && !ac5eActive();

/** Dado del arma improvisada (el que eligió el jugador). */
const dieOf = (item) => Number(item?.flags?.[MODULE_ID]?.improvised?.die) || Number(item?.system?.damage?.base?.denomination) || 4;

/** Tipo de cambio de efecto que registra AC5E en Foundry 14 (o «custom» si no aparece). */
function ac5eChangeType() {
  const types = globalThis.CONFIG?.ActiveEffect?.changeTypes ?? {};
  const key = Object.keys(types).find(k => /^ac5e$/i.test(k)) ?? Object.entries(types).find(([, v]) => /ac5e/i.test(String(v?.label ?? "")))?.[0];
  return key ?? "custom";
}

/** El efecto de AC5E para esta improvisada (el dado al máximo, como opción en la ventana del daño). */
export function shatterEffectData(item) {
  const die = dieOf(item);
  const clean = (t) => String(t ?? "").replace(/[;=]/g, ",");
  const value = [`modifier=min${die}`, "addTo=base", "optin", "oncePerTurn", "itemLimited",
    `name=${clean(loc("Mode.aaShatter"))}`, `description=${clean(loc("Engine.ShatterOptin"))}`].join("; ");
  const change = { key: AC5E_KEY, type: ac5eChangeType(), value, priority: 20 };
  if ((Number(globalThis.game?.release?.generation) || 14) < 14) { change.mode = 0; delete change.type; }
  return {
    name: loc("Mode.aaShatter"),
    img: item?.img ?? "icons/svg/item-bag.svg",
    transfer: true,
    disabled: false,
    description: loc("Engine.ShatterOptin"),
    flags: { [MODULE_ID]: { [SHATTER_FLAG]: true } },
    changes: [change]
  };
}

const effectsOf = (item) => item?.effects?.contents ?? [...(item?.effects ?? [])];

/** Pone, actualiza o quita el efecto de AC5E según la dote, el objeto y si AC5E está activo. */
export async function syncShatterEffect(item) {
  if (!item?.createEmbeddedDocuments) return;
  const mine = effectsOf(item).filter(e => e?.flags?.[MODULE_ID]?.[SHATTER_FLAG]);
  const want = ac5eActive() && canShatter(item);
  if (!want) {
    if (mine.length) await item.deleteEmbeddedDocuments("ActiveEffect", mine.map(e => e.id));
    return;
  }
  const data = shatterEffectData(item);
  if (!mine.length) { await item.createEmbeddedDocuments("ActiveEffect", [data]); return; }
  const [keep, ...extra] = mine;
  if (extra.length) await item.deleteEmbeddedDocuments("ActiveEffect", extra.map(e => e.id));
  const same = JSON.stringify(keep.changes?.map?.(c => [c.key, c.value, c.type ?? c.mode]) ?? []) === JSON.stringify(data.changes.map(c => [c.key, c.value, c.type ?? c.mode]));
  if (!same) await item.updateEmbeddedDocuments("ActiveEffect", [{ _id: keep.id, changes: data.changes, name: data.name, description: data.description }]);
}

/** ¿Salió el daño con el dado del arma al máximo («1d8min8»)? Lo pone AC5E o el modo Destrozar. */
export function rolledShatter(item, rolls) {
  if (!isImprovised(item)) return false;
  const die = dieOf(item);
  const re = new RegExp(`\\d*d${die}min${die}(?!\\d)`);
  return (rolls ?? []).some(r => r?.options?.aaShatter === item.uuid || re.test(String(r?.formula ?? "")));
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
  await syncShatterEffect(item);
  const actor = item.actor ?? item.parent ?? null;
  if (typeof ChatMessage !== "undefined") {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name },
      content: `<div class="aa-chat-card aa-improvised-card"><header><i class="fa-solid fa-burst" inert></i> <strong>${esc(loc("Mode.aaShatter"))}</strong></header>`
        + `<p>${esc(loc("Engine.Shattered", { actor: actor?.name ?? "", object: label }))}</p></div>`
    });
  }
}
