/**
 * Las reacciones del módulo: cuándo las ofrece Midi-QOL y lo que hacen las que antes solo sacaban un mensaje.
 *
 * La condición (data/reactions.mjs) se escribe al crear el objeto o al ganar la actividad en la forja, y al entrar el DJ en lo
 * que ya había en las fichas. Nunca sobre una que haya puesto alguien a mano. Sin Midi-QOL el campo no existe y no se escribe.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { stableId } from "../build.mjs";
import { BY_ACT, BY_ID, BY_ITEM, BY_RUNE, BY_SPELL, ELEMENTS } from "../data/reactions.mjs";
import { MAGIC_ARMOR_FX } from "../data/magic-armor-fx.mjs";
import { MAGIC_GEAR_FX } from "../data/magic-gear-fx.mjs";
import { MAGIC_WEAPON_FX } from "../data/magic-weapon-fx.mjs";
import { rollMode } from "../roll-modes.mjs";
import { aeChange } from "./util.mjs";

const midiOn = () => !!game.modules?.get?.("midi-qol")?.active;
const list = (c) => c?.contents ?? (typeof c?.values === "function" ? [...c.values()] : Object.values(c ?? {}));
const RUNE = "aaRuneAct0000000";

/** Actividades cuyo dado lo tira `reactNow`. */
const OWN_ROLL = new Set(["aaDefending00000", "aaDeflect0000000"]);

let named = null;
/** Id de cada reacción de los objetos mágicos con nombre propio → su condición. */
function namedReactions() {
  if (named) return named;
  named = new Map();
  for (const [id, def] of [MAGIC_ARMOR_FX, MAGIC_GEAR_FX, MAGIC_WEAPON_FX].flatMap(t => Object.entries(t))) {
    for (const a of def.acts ?? []) if (a.on === "reaction") named.set(stableId(`${id}:act:${a.k}`), BY_ACT[a.k]);
    for (const [spell, , opt] of def.cast ?? []) if (opt?.on === "reaction") named.set(stableId(`${id}:cast:${spell}`), BY_SPELL[spell]);
  }
  return named;
}

/** La condición que le toca a una actividad de un objeto, o null si no es una reacción del módulo. */
export function reactionWhen(activity, flags = {}) {
  if (activity?.activation?.type !== "reaction") return null;
  const id = activity._id ?? activity.id, own = flags[MODULE_ID] ?? {};
  if (id === RUNE) { const w = BY_RUNE[own.runestone?.key]; return (typeof w === "function" ? w(own.runestone.choice) : w) ?? null; }
  return BY_ITEM[own.id] ?? BY_ID[id] ?? namedReactions().get(id) ?? null;
}

/** Lo que hay que escribir en un objeto para que sus reacciones sepan cuándo ofrecerse: `{ ruta: condición }`. */
export function reactionPatch(item) {
  const out = {};
  for (const a of list(item?.system?.activities)) {
    const when = reactionWhen(a, item.flags);
    if (when && !a.useConditionText) out[`system.activities.${a._id ?? a.id}.useConditionText`] = when;
    // Estas dos tiraban un dado que había que sumar a mano: ahora lo tira y lo aplica `reactNow`.
    if (OWN_ROLL.has(a._id ?? a.id) && a.roll?.formula) out[`system.activities.${a._id ?? a.id}.roll.formula`] = "";
  }
  return out;
}

/** El DJ, al entrar: pone al día lo que ya había en las fichas y en la barra de objetos. Devuelve cuántos objetos tocó. */
export async function stampReactions() {
  if (!game.user?.isGM || !midiOn()) return 0;
  let n = 0;
  for (const item of list(game.items)) { const p = reactionPatch(item); if (Object.keys(p).length) { await item.update(p, { render: false }); n++; } }
  for (const actor of list(game.actors)) {
    const ups = list(actor.items).map(i => ({ _id: i.id, ...reactionPatch(i) })).filter(u => Object.keys(u).length > 1);
    if (ups.length) { await actor.updateEmbeddedDocuments("Item", ups, { render: false }); n += ups.length; }
  }
  return n;
}

/* -------------------------------------------- */
/*  Lo que hacen                                */
/* -------------------------------------------- */

const lastHurt = new Map();
/** Lo que tarda en olvidarse un golpe: la reacción se usa en el momento. */
const FRESH = 90_000;
/** El tipo de daño que acaba de recibir (se apunta cuando Midi-QOL ofrece la reacción), si es de los que pide. */
const hurtBy = (actor, types) => { const hit = lastHurt.get(actor.uuid); return hit && Date.now() - hit.at < FRESH ? types.filter(t => hit.types.has(t)) : []; };
const once = { rounds: 1, until: ["isDamaged", "turnStart"] };

/** Id de actividad → `(actor, objeto) => { changes, rounds, until, thisTurn, roll }`. `roll`: el dado que decide el número. */
const DOES = Object.freeze({
  aaArcReact000000: () => ({ changes: [aeChange("system.attributes.ac.bonus", "add", 4)], thisTurn: true }),
  aaArcDefAtk00000: () => ({ changes: [aeChange("system.traits.dr.value", "add", "ALL")], ...once }),
  aaArcDefElm00000: (actor) => element(actor, ELEMENTS, "dr", { rounds: 2, until: ["turnEnd"] }),
  aaBracing0000000: (actor, item) => element(actor, ["acid", "cold", "fire", "lightning"], Number(item?.flags?.[MODULE_ID]?.props?.aaBracing) >= 2 ? "di" : "dr", { thisTurn: true }),
  aaDlarunRes00000: () => ({ changes: [aeChange("system.traits.dr.value", "add", "fire")], rounds: 1, until: ["turnStart"] }),
  aaFeverRes000000: () => ({ changes: [aeChange("system.traits.dr.value", "add", "cold")], rounds: 1, until: ["turnStart"] }),
  aaSoulboundRes00: () => ({ changes: ["int", "wis", "cha"].flatMap(a => rollMode(`save:${a}`, "adv")), rounds: 1, until: ["isSave"] }),
  aaDefending00000: () => ({ roll: "1d4", from: (n) => [aeChange("system.attributes.ac.bonus", "add", n)], rounds: 1, until: ["isAttacked", "turnStart"] }),
  aaDeflect0000000: (actor) => ({ roll: `1d4 + ${Number(actor.system?.attributes?.prof) || 0}`, from: (n) => [aeChange("system.traits.dm.amount.ALL", "add", -n)], ...once }),
  arrowCatcher: () => ({ changes: [aeChange("flags.automated-conditions-5e.grants.attack.disadvantage", "override", "actionType.rwak")], rounds: 1, until: ["isAttacked", "turnStart"] }),
  elementalShield: (actor, item) => ({ changes: [aeChange(`system.traits.dm.amount.${item?.flags?.[MODULE_ID]?.runestone?.choice ?? "fire"}`, "add", -Math.max(0, 2 * (Number(actor.system?.details?.level) || 1) + (Number(actor.system?.abilities?.con?.mod) || 0)))], tired: 1, ...once })
});
/** Resistencia (o inmunidad) al elemento que lo golpea; si no se sabe cuál, pregunta. */
async function element(actor, types, trait, o) {
  let [type] = hurtBy(actor, types);
  type ??= await foundry.applications.api.DialogV2.wait({ window: { title: loc("React.Title") }, content: `<p>${loc("React.Which")}</p>`, rejectClose: false, buttons: types.map(t => ({ action: t, label: loc(`Damage.${t}`) })) });
  return types.includes(type) ? { changes: [aeChange(`system.traits.${trait}.value`, "add", type)], ...o } : null;
}

/** Usa la reacción: tira lo que haga falta y deja el efecto en quien la usa (el anterior de la misma se va). */
export async function reactNow(actor, item, key) {
  const does = await DOES[key]?.(actor, item);
  if (!does) return null;
  let { changes } = does;
  if (does.roll) {
    const roll = await new Roll(does.roll).evaluate();
    changes = does.from(roll.total);
    roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor }), flavor: item.name }).catch?.(() => {});
  }
  const old = [...(actor.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.reaction === key).map(e => e.id);
  if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old);
  const act = item.system?.activities?.get?.(BY_RUNE[key] ? RUNE : key) ?? null;
  const [effect] = await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: act?.name || item.name, img: item.img, disabled: false, transfer: false, origin: item.uuid, changes, description: act?.description?.chatFlavor ?? "",
    duration: { rounds: does.rounds ?? 1 }, flags: { [MODULE_ID]: { reaction: key, ...(does.thisTurn ? { thisTurn: true } : {}) }, ...(does.until ? { dae: { specialDuration: does.until } } : {}) }
  }]);
  if (does.tired) await actor.update({ "system.attributes.exhaustion": Math.min(6, (Number(actor.system?.attributes?.exhaustion) || 0) + does.tired) });
  return effect ?? null;
}

/** Al pasar el turno (de quien sea) se acaba lo que valía «ese turno». */
async function endOfTurn(combat) {
  if (game.users?.activeGM && !game.users.activeGM.isSelf) return;
  if (!game.user?.isGM) return;
  for (const c of combat?.combatants ?? []) {
    const ids = [...(c.actor?.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.thisTurn).map(e => e.id);
    if (ids.length) await c.actor.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

export function registerReactions() {
  const quiet = (p) => p.catch(err => console.warn(`${MODULE_ID} | reacción`, err));
  Hooks.on("preCreateItem", (item) => { if (!midiOn()) return; const p = reactionPatch(item); if (Object.keys(p).length) item.updateSource(p); });
  // La forja, una runa o un material dan la actividad con una actualización del objeto: la condición va en la misma.
  Hooks.on("preUpdateItem", (item, changes) => {
    if (!midiOn()) return;
    const flags = foundry.utils.mergeObject({ ...(item.flags ?? {}) }, changes.flags ?? {}, { inplace: false });
    for (const [id, a] of Object.entries(changes.system?.activities ?? {})) {
      const when = a?.type && !a.useConditionText ? reactionWhen({ ...a, _id: a._id ?? id }, flags) : null;
      if (when) a.useConditionText = when;
    }
  });
  Hooks.on("midi-qol.ReactionFilter", (reactions, options, triggerType) => {
    const actor = reactions?.[0]?.actor, dealt = options?.workflowOptions?.damageDetail;
    if (triggerType === "reactiondamage" && actor && dealt) lastHurt.set(actor.uuid, { at: Date.now(), types: new Set(dealt.filter(d => (d.value ?? d.damage) > 0).map(d => d.type)) });
    return true;
  });
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    const item = activity?.item, actor = activity?.actor ?? item?.actor, key = activity?.id === RUNE ? item?.flags?.[MODULE_ID]?.runestone?.key : activity?.id;
    if (actor && DOES[key]) quiet(reactNow(actor, item, key));
  });
  Hooks.on("combatTurnChange", (combat) => { quiet(endOfTurn(combat)); });
  Hooks.on("deleteCombat", (combat) => { quiet(endOfTurn(combat)); });
}
export const REACTIONS_DONE = Object.freeze(Object.keys(DOES));
