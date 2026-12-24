/**
 * Munición viva (el cañón de *The Asinine Armory*): meter dentro a una criatura y dispararla.
 *
 * - «Cargar con una criatura» mira al objetivo marcado (Mediano o más pequeño, a 5 pies) y pregunta si quiere.
 * - Si no quiere, es un agarre: tu Atletismo contra su Atletismo o Acrobacias. Al empezar su turno puede intentar salir.
 * - El siguiente disparo no gasta bala: sale una tarjeta para que la criatura reciba su daño y haga la prueba CD 10.
 *
 * Quién está dentro se guarda en el arma: `flags.live = { uuid, name, willing }`.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { LIVE_AMMO } from "../build.mjs";
import { chatCard } from "../chat-card.mjs";
import { propValue } from "../registry.mjs";
import { asGM, isAuthority } from "../socket.mjs";
import { contestCard } from "./cards.mjs";
import { capacityOf, itemFromUuid, llMaxReload } from "./guns.mjs";
import { actorFromUuid } from "./onhit.mjs";
import { distance, note, sideSources, targetsOf, tokenOf } from "./util.mjs";

const SIZES = ["tiny", "sm", "med", "lg", "huge", "grg"];
const DC = 10;
export const liveOf = (item) => item?.flags?.[MODULE_ID]?.live ?? null;
const warn = (key, data) => { ui.notifications?.warn?.(loc(key, data)); return null; };
const speaker = (actor) => ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name };
const post = (item, actor, body, buttons = []) => ChatMessage.create({ speaker: speaker(actor), flags: { [MODULE_ID]: { kind: "live", item: item.uuid } },
  content: chatCard({ img: item.img, title: loc("Prop.aaLiveAmmo"), subtitle: item.name, body: `<p>${esc(body)}</p>`, buttons }) });

/** El disparo que ocupa la criatura, en la cuenta que lleve el arma (unificada o clásica). */
const shots = (item, full) => ({ ...(capacityOf(item) ? { [`flags.${MODULE_ID}.loaded`]: full ? capacityOf(item) : 0 } : {}), ...(llMaxReload(item) ? { [`flags.${MODULE_ID}.llReload`]: full ? llMaxReload(item) : 0 } : {}) });

/** Mete a la criatura en el arma: ocupa el sitio de la bala. */
async function putIn(item, creature, willing) {
  await item.update({ [`flags.${MODULE_ID}.live`]: { uuid: creature.uuid, name: creature.name, willing }, ...shots(item, true) });
  await post(item, item.actor, loc(willing ? "Live.In" : "Live.InForced", { name: creature.name, weapon: item.name }),
    [{ action: "aa-live-out", icon: "fa-solid fa-person-walking-arrow-right", label: loc("Live.OutBtn"), data: { item: item.uuid } }]);
  return true;
}

/** Vacía el arma sin disparar. `freed`: si se ha soltado sola, cae derribada. */
async function takeOut(item, { freed = false } = {}) {
  const live = liveOf(item), creature = actorFromUuid(live?.uuid);
  if (!live) return null;
  await item.update({ [`flags.${MODULE_ID}.live`]: null, ...shots(item, false) });
  if (!live.willing) await creature?.toggleStatusEffect?.("grappled", { active: false });
  if (freed) await creature?.toggleStatusEffect?.("prone", { active: true });
  return creature ?? true;
}

/** «Cargar con una criatura». */
export async function loadLive(actor, item) {
  const target = targetsOf()[0] ?? null, creature = target?.actor ?? null, inside = liveOf(item);
  if (inside) return warn("Live.Full", { name: inside.name, weapon: item.name });
  if (!creature || creature === actor) return warn("Live.NoTarget");
  if (SIZES.indexOf(creature.system?.traits?.size ?? "med") > SIZES.indexOf("med")) return warn("Live.TooBig", { name: creature.name });
  const from = tokenOf(actor), far = from ? distance(from, target.object ?? target) : 0;
  // Se mide de centro a centro: un artillero Grande tiene el suyo más lejos.
  if (Number.isFinite(far) && far > 5 * Math.max(1, Number(from?.document?.width) || 1)) return warn("Live.TooFar", { name: creature.name });
  const how = await foundry.applications.api.DialogV2.wait({
    window: { title: loc("Live.Title", { weapon: item.name }), icon: "fa-solid fa-person-falling-burst" },
    content: `<div class="aa-dialog-body"><p>${esc(loc("Live.Ask", { name: creature.name }))}</p></div>`,
    buttons: [{ action: "willing", icon: "fa-solid fa-handshake", label: loc("Live.Willing"), default: true },
      { action: "forced", icon: "fa-solid fa-hand-fist", label: loc("Live.Forced") }],
    rejectClose: false
  });
  if (how === "willing") return putIn(item, creature, true);
  if (how !== "forced") return null;
  const total = await athletics(actor);
  return total === null ? null : contestCard("load", actor, creature, total, item);
}

async function athletics(actor) {
  const [roll] = await actor.rollSkill({ skill: "ath" }, { configure: false }) ?? [];
  const total = Number(roll?.total);
  return Number.isFinite(total) ? total : null;
}

/** Resultado del agarre o del intento de salir (lo resuelve el DJ con la tarjeta enfrentada). */
export async function afterLiveContest(f, win) {
  const item = itemFromUuid(f.item), creature = actorFromUuid(f.target);
  if (!item || !creature) return null;
  if (f.type === "load" && win && !liveOf(item)) {
    await creature.toggleStatusEffect?.("grappled", { active: true });
    return putIn(item, creature, false);
  }
  return f.type === "escape" && !win && liveOf(item)?.uuid === creature.uuid ? takeOut(item, { freed: true }) : null;
}

/** El arma en la que está metida una criatura a la fuerza. */
export function cannonHolding(uuid, actors) {
  for (const actor of new Set(actors)) for (const item of actor?.items?.contents ?? actor?.items ?? []) {
    const live = liveOf(item);
    if (live && !live.willing && live.uuid === uuid) return item;
  }
  return null;
}

/** Empieza el turno de alguien metido a la fuerza: intenta salir antes del disparo. */
export async function onLiveTurn(combat, changed) {
  if (!("turn" in changed || "round" in changed) || !isAuthority()) return null;
  const creature = combat?.combatant?.actor;
  if (!creature) return null;
  const item = cannonHolding(creature.uuid, [...[...(combat.combatants ?? [])].map(c => c.actor), ...(game.actors ?? [])].filter(Boolean));
  if (!item) return null;
  const total = await athletics(item.actor);
  return total === null ? null : contestCard("escape", item.actor, creature, total, item);
}

/** Con alguien dentro no se gasta bala: la munición es la criatura. */
export function onLivePreAttack(process, dialog) {
  if (!liveOf(process?.subject?.item)) return;
  process.ammunition = "";
  if (dialog?.options?.ammunitionOptions) dialog.options.ammunitionOptions = [];
}

const fullDice = (item) => { const d = item.system?.damage?.base ?? {}; return d.formula || `${d.number}d${d.denomination}`; };

/** Tras el disparo: la criatura sale volando y la tarjeta espera a que caiga. */
export async function onLiveFired(rolls, data = {}) {
  const item = data?.subject?.item, live = liveOf(item);
  if (!live || !rolls?.length) return null;
  const formula = live.willing ? String(propValue(item, "aaJunk") || "2d6") : fullDice(item), type = [...(item.system?.damage?.base?.types ?? [])][0] ?? "bludgeoning";
  await item.update({ [`flags.${MODULE_ID}.live`]: null });
  const dmg = { target: live.uuid, formula, type, forced: live.willing ? "" : "1" };
  return post(item, data.subject.actor ?? item.actor, loc("Live.Fired", { name: live.name, weapon: item.name, formula, type: loc(`DamageType.${type}`), dc: DC }),
    ["ath", "acr"].map(skill => ({ action: "aa-live-land", icon: skill === "ath" ? "fa-solid fa-dumbbell" : "fa-solid fa-person-falling", label: loc("Live.LandBtn", { skill: loc(skill === "ath" ? "Contest.Ath" : "Contest.Acr") }), data: { ...dmg, skill } })));
}

/** Botones de sus tarjetas. */
export async function liveAction(message, action, data) {
  const close = (text) => message?.id ? asGM("closeNyborCard", { messageId: message.id, text }).catch(() => null) : null;
  if (action === "aa-live-out") {
    const item = itemFromUuid(data.item), live = liveOf(item);
    if (!live) { await close(loc("Live.Empty")); return null; }
    if (!item.isOwner) throw new Error(loc("Errors.notOwner"));
    await takeOut(item);
    await close(loc("Live.Out", { name: live.name }));
    return true;
  }
  const creature = actorFromUuid(data.target);
  if (!creature) return null;
  if (!creature.isOwner && !game.user?.isGM) throw new Error(loc("Errors.notOwner"));
  const [check] = await creature.rollSkill?.({ skill: data.skill, target: DC }, { configure: false }) ?? [];
  if (!check) return null;
  const hurt = await new Roll(data.formula).evaluate(), total = Number(check.total), stands = total >= DC;
  await creature.applyDamage?.([{ value: hurt.total, type: data.type }]);
  if (data.forced) await creature.toggleStatusEffect?.("grappled", { active: false });
  if (!stands) await creature.toggleStatusEffect?.("prone", { active: true });
  await close(loc(stands ? "Live.Stands" : "Live.Falls", { name: creature.name, dmg: hurt.total, type: loc(`DamageType.${data.type}`), total, dc: DC }));
  return stands;
}

sideSources.push((process, config) => {
  const live = liveOf(process?.subject?.item);
  if (live && config?.options) note(config, "aaNotes", loc("Live.Note", { name: live.name }));
});

export function registerLiveAmmo() {
  const quiet = (p) => Promise.resolve(p).catch(err => ui.notifications?.warn?.(err.message));
  Hooks.on("dnd5e.preRollAttack", (process, dialog) => onLivePreAttack(process, dialog));
  Hooks.on("dnd5e.rollAttack", (rolls, data) => { quiet(onLiveFired(rolls, data)); });
  Hooks.on("dnd5e.postUseActivity", (activity) => { if (activity?.id === LIVE_AMMO) quiet(loadLive(activity.actor ?? activity.item?.actor, activity.item)); });
  Hooks.on("updateCombat", (combat, changed) => { quiet(onLiveTurn(combat, changed)); });
}
