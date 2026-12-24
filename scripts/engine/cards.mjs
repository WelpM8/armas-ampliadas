/**
 * Tarjetas y botones: motivos y avisos en la tirada, tirada enfrentada de Desarmar y Arrastrar, Luminosa y el aviso
 * de lluvia fuerte de Expedición por Chult para las armas de pólvora.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { getSetting, setSetting } from "../settings.mjs";
import { asGM, isAuthority, register } from "../socket.mjs";
import { hasProp } from "../registry.mjs";
import { tokenOf } from "./util.mjs";
import { actorFromUuid } from "./onhit.mjs";
import { chatCard, closeCard } from "../chat-card.mjs";
import { coatingEffectText } from "./herb-coatings.mjs";
import { onFireModeAction } from "./firemodes.mjs";
import { itemFromUuid, repair } from "./guns.mjs";
import { faultAction } from "./misfire.mjs";
import { forgetAttack, setWet } from "./attack.mjs";
import { luckyReroll } from "./forge-live.mjs";
import { openForge } from "../apps/forge-app.mjs";
import { brewAfter } from "./brews.mjs";
import { rivalLootAction } from "./rivals.mjs";
import { afterLiveContest, liveAction } from "./live-ammo.mjs";
import { magicCardAction } from "./magic-items.mjs";
import { claimLootFromMessage, claimLootImpl } from "../loot.mjs";
import { cancelCommission, deliverCommission } from "../commissions.mjs";
import { chultFindToGenerator, discardChultFind, giveChultFind } from "../chult-caches.mjs";

const SIZES = ["tiny", "sm", "med", "lg", "huge", "grg"];
const CONTEST_ICON = { disarm: "fa-solid fa-hand", drag: "fa-solid fa-link", corral: "fa-solid fa-hands-bound", load: "fa-solid fa-person-falling-burst", escape: "fa-solid fa-person-running" };
/** Sujeta, Guantelete y Vestida: van en la mano o el brazo y nadie se las puede quitar. */
const grippedOf = (actor) => actor?.items?.filter?.(i => i.type === "weapon" && i.system?.equipped && ["aaGripped", "aaGlove", "aaWorn"].some(k => hasProp(i, k))) ?? [];
const basketHiltOf = (actor) => actor?.items?.filter?.(i => i.type === "weapon" && i.system?.equipped && hasProp(i, "aaBasketHilt")) ?? [];
/** Empuñadura vertical: ventaja para resistir que le desarmen. Correa táctica: no se le puede obligar a soltar el arma. */
const verticalGripOf = (actor) => actor?.items?.filter?.(i => i.type === "weapon" && i.system?.equipped && hasProp(i, "aaVerticalGrip")) ?? [];
const slingOf = (actor) => actor?.items?.filter?.(i => i.type === "weapon" && i.system?.equipped && hasProp(i, "aaModSling")) ?? [];

/* ---------------- motivos y avisos ---------------- */

/** Motivos de ventaja/desventaja y avisos guardados en las tiradas del mensaje. */
export function notesHTML(message) {
  const lines = [];
  for (const r of message?.rolls ?? []) for (const k of ["aaReasons", "aaNotes"]) for (const t of r?.options?.[k] ?? []) if (!lines.includes(t)) lines.push(t);
  return lines.length ? `<div class="aa-notes">${lines.map(t => `<p class="supplement"><i class="fa-solid fa-circle-info" inert></i> ${esc(t)}</p>`).join("")}</div>` : "";
}

/* ---------------- tirada enfrentada ---------------- */

const contestFace = (f, attacker, target) => ({ img: f.img || undefined, icon: CONTEST_ICON[f.type], title: loc(`Contest.Title.${f.type}`),
  subtitle: `${attacker?.name ?? "—"} → ${target?.name ?? "—"}` });

/** Tiradas enfrentadas en las que el tamaño no da ventaja: Acorralar y Munición viva. */
const SIZELESS = new Set(["corral", "load", "escape"]);

/** Tarjeta de Desarmar, Arrastrar, Acorralar o Munición viva (con la imagen del arma, si se sabe). */
export async function contestCard(type, attacker, target, total, item = null) {
  const ds = SIZES.indexOf(target.system?.traits?.size ?? "med") - SIZES.indexOf(attacker.system?.traits?.size ?? "med");
  const mode = SIZELESS.has(type) ? null : ds > 0 ? "adv" : ds < 0 ? "dis" : null;
  const gripped = type === "disarm" ? grippedOf(target) : [];
  const basket = type === "disarm" ? basketHiltOf(target) : [];
  const vgrip = type === "disarm" ? verticalGripOf(target) : [];
  const sling = type === "disarm" ? slingOf(target).map(i => i.name) : [];
  // La ventaja para resistir (empuñadura de cesta, empuñadura vertical) anula la desventaja por tamaño y no se suma a otra ventaja.
  const effMode = (basket.length || vgrip.length) ? (mode === "dis" ? null : "adv") : mode;
  const body = `<p>${esc(loc(`Contest.${type}`, { attacker: attacker.name, target: target.name, total }))}</p>`
    + (effMode ? `<p class="aa-muted">${esc(loc(effMode === "adv" ? "Contest.Bigger" : "Contest.Smaller"))}</p>` : "")
    + (type === "disarm" ? `<p class="aa-muted">${esc(loc("Contest.TwoHands"))}</p>` : "")
    + (gripped.length ? `<p class="aa-muted">${esc(loc("Contest.Gripped", { target: target.name, names: gripped.map(i => i.name).join(", ") }))}</p>` : "")
    + (basket.length ? `<p class="aa-muted">${esc(loc("Contest.BasketHilt", { target: target.name, names: basket.map(i => i.name).join(", ") }))}</p>` : "")
    + (vgrip.length ? `<p class="aa-muted">${esc(loc("Contest.VerticalGrip", { target: target.name, names: vgrip.map(i => i.name).join(", ") }))}</p>` : "")
    + (sling.length ? `<p class="aa-muted">${esc(loc("Contest.Sling", { target: target.name, names: sling.join(", ") }))}</p>` : "");
  const buttons = [{ action: "aa-contest", icon: "fa-solid fa-dumbbell", label: loc("Contest.Ath"), data: { skill: "ath" } },
    { action: "aa-contest", icon: "fa-solid fa-person-falling", label: loc("Contest.Acr"), data: { skill: "acr" } }];
  const img = item?.img ?? null;
  return ChatMessage.create({ content: chatCard({ ...contestFace({ type, img }, attacker, target), body, buttons }),
    speaker: ChatMessage.getSpeaker?.({ actor: attacker }) ?? { alias: attacker.name },
    flags: { [MODULE_ID]: { kind: "contest", type, total, attacker: attacker.uuid, target: target.uuid, item: item?.uuid ?? null, mode: effMode, img, sling } } });
}

/** El objetivo tira su prueba (Atletismo o Acrobacias) y se resuelve la tarjeta. */
export async function resolveContest(messageId, skill) {
  const msg = game.messages.get(messageId), f = msg?.flags?.[MODULE_ID];
  if (!f || f.kind !== "contest" || f.result) return null;
  const target = actorFromUuid(f.target);
  if (!target?.isOwner && !game.user.isGM) throw new Error(loc("Errors.notOwner"));
  const rolls = await target.rollSkill?.({ skill, advantage: f.mode === "adv", disadvantage: f.mode === "dis" }, { configure: false });
  const roll = rolls?.[0];
  if (!roll) return null;
  return asGM("contestResult", { messageId, total: roll.total ?? 0, skill });
}

async function contestResultImpl({ messageId, total, skill }) {
  const msg = game.messages.get(messageId), f = msg?.flags?.[MODULE_ID];
  if (!f || f.result) return null;
  const attacker = actorFromUuid(f.attacker), target = actorFromUuid(f.target);
  const win = f.total > total;
  // Con correa táctica, ganar la tirada no le quita el arma (la correa la sujeta).
  const held = win && f.type === "disarm" && (f.sling?.length ?? 0) > 0;
  const text = held ? loc("Contest.SlingHeld", { target: target?.name ?? "—", names: f.sling.join(", ") }) : loc(win ? `Contest.Win.${f.type}` : f.type === "escape" ? "Contest.LoseEscape" : "Contest.Lose", { attacker: attacker?.name ?? "—", target: target?.name ?? "—", total, skill: loc(`Contest.${skill === "ath" ? "Ath" : "Acr"}`) });
  const body = `<p>${esc(loc(`Contest.${f.type}`, { attacker: attacker?.name ?? "—", target: target?.name ?? "—", total: f.total }))}</p><p class="aa-result ${win && !held ? "aa-good" : "aa-bad"}"><strong>${esc(text)}</strong></p>`;
  await msg.update({ content: chatCard({ ...contestFace(f, attacker, target), body }), [`flags.${MODULE_ID}.result`]: { total, win: win && !held, held } });
  if (f.type === "load" || f.type === "escape") await afterLiveContest(f, win);
  return win && !held;
}

/* ---------------- Luminosa ---------------- */

/** Enciende o apaga la luz del arma en el token de quien la lleva (guarda la que tenía). */
export async function toggleGlow(item) {
  const token = tokenOf(item?.actor);
  const doc = token?.documentName === "Token" ? token : (token?.document ?? token);
  if (!doc) throw new Error(loc("Errors.noToken"));
  const saved = item.getFlag(MODULE_ID, "glow");
  if (saved) {
    await doc.update({ light: { bright: saved.bright ?? 0, dim: saved.dim ?? 0 } });
    await item.setFlag(MODULE_ID, "glow", null);
    return false;
  }
  await item.setFlag(MODULE_ID, "glow", { bright: doc.light?.bright ?? 0, dim: doc.light?.dim ?? 0 });
  await doc.update({ light: { bright: 30, dim: 60 } });
  return true;
}

/* ---------------- lluvia y pólvora ---------------- */

const playerOwned = (a) => a.hasPlayerOwner ?? Object.entries(a.ownership ?? {}).some(([id, lvl]) => lvl >= 3 && game.users.get(id) && !game.users.get(id).isGM);

/**
 * Día de la expedición: Expedición por Chult lo guarda en el ajuste «day» de Tomb of Annihilation (no en su estado);
 * sin ese módulo, el día del calendario de Foundry.
 */
function expeditionDay(state) {
  if (Number.isFinite(Number(state?.day)) && state?.day !== null && state?.day !== undefined) return Number(state.day);
  try {
    const d = Number(game.settings.get("dnd-tomb-annihilation", "day"));
    if (Number.isFinite(d) && d > 0) return d;
  } catch { /* sin Tomb of Annihilation */ }
  return Math.floor((Number(game.time?.worldTime) || 0) / 86400);
}

/**
 * Expedición por Chult cambió su estado: con lluvia fuerte o tormenta, aviso al DJ (una vez por día) con las armas de
 * pólvora que siguen secas. Expedición ya las moja sola al amanecer si su regla está activa: entonces no queda ninguna y
 * no sale tarjeta.
 */
export async function onExpeditionState(state) {
  if (!isAuthority() || !state) return null;
  const sky = state.weather?.sky;
  if (!["heavy", "storm"].includes(sky)) return null;
  const day = expeditionDay(state);
  if (getSetting("rainDay") === `${day}:${sky}` || (getSetting("rainDay") ?? "").startsWith(`${day}:`)) return null;
  const guns = game.actors.filter(a => a.type === "character" && playerOwned(a))
    .flatMap(a => a.items.filter(i => i.type === "weapon" && hasProp(i, "aaBlackpowder") && !i.getFlag?.(MODULE_ID, "wet")).map(i => ({ uuid: i.uuid, actor: a.id, id: i.id, label: `${i.name} (${a.name})` })));
  await setSetting("rainDay", `${day}:${sky}`);
  if (!guns.length) return null;
  const body = `<p>${esc(loc("Rain.Body"))}</p><ul>${guns.map(g => `<li>${esc(g.label)}</li>`).join("")}</ul>`;
  const buttons = [{ action: "aa-rain-wet", icon: "fa-solid fa-droplet", label: loc("Rain.Wet") }];
  return ChatMessage.create({ content: chatCard({ icon: "fa-solid fa-cloud-showers-heavy", title: loc("Rain.Title"), subtitle: loc(`Rain.Sky.${sky}`), body, buttons }),
    whisper: game.users.filter(u => u.isGM).map(u => u.id), flags: { [MODULE_ID]: { kind: "rain", guns } } });
}

/** Moja todas las armas de pólvora de la tarjeta de lluvia. */
export async function wetAll(messageId) {
  const msg = game.messages.get(messageId), f = msg?.flags?.[MODULE_ID];
  if (!f?.guns || !game.user.isGM) return 0;
  let n = 0;
  for (const g of f.guns) { const it = game.actors.get(g.actor)?.items?.get(g.id); if (it) { await setWet(it, true); n++; } }
  await msg.update({ content: closeCard(msg.content, loc("Rain.Done", { n })) });
  return n;
}

/* ---------------- enganches ---------------- */

function onRender(message, html) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root?.querySelector) return;
  const extra = notesHTML(message);
  if (extra && !root.querySelector(".aa-notes")) (root.querySelector(".message-content") ?? root).insertAdjacentHTML("beforeend", extra);
  if (!game.user?.isGM) for (const el of root.querySelectorAll(".aa-gm-only")) el.remove();
  for (const b of root.querySelectorAll("[data-aa-action]")) {
    b.addEventListener("click", async (ev) => {
      ev.preventDefault();
      try { await onCardAction(message, b.dataset.aaAction, { ...b.dataset }); } catch (err) { ui.notifications.error(err.message); }
    });
  }
}

/** Lo que hace cada botón de las tarjetas del módulo. */
export async function onCardAction(message, action, data = {}) {
  if (action === "aa-commission-deliver" || action === "aa-commission-cancel") {
    if (!game.user?.isGM) throw new Error(loc("Commission.GmOnly"));
    const actor = actorFromUuid(data.actor);
    if (!actor) return null;
    const done = action === "aa-commission-deliver" ? await deliverCommission(actor, data.id, { early: true }) : await cancelCommission(actor, data.id);
    if (!done) ui.notifications?.warn?.(loc("Commission.Gone"));
    return done;
  }
  if (action === "aa-chult-give" || action === "aa-chult-generator" || action === "aa-chult-discard") {
    if (!game.user?.isGM) throw new Error(loc("Merchant.GmOnly"));
    const done = action === "aa-chult-give" ? await giveChultFind(message)
      : action === "aa-chult-generator" ? await chultFindToGenerator(message) : await discardChultFind(message);
    if (!done) ui.notifications?.warn?.(loc("Chult.Gone"));
    return done;
  }
  if (action === "aa-lucky") return luckyReroll(message, data, forgetAttack);
  if (action === "aa-rival-loot") return rivalLootAction(message, data);
  if (action === "aa-brew-after") return brewAfter(message, data);
  if (action === "aa-live-out" || action === "aa-live-land") return liveAction(message, action, data);
  if (action === "aa-magic-act" || action === "aa-magic-save") return magicCardAction(message, action, data);
  if (action === "aa-open-merchant") return openForge(null, data.merchantId);
  if (action === "aa-claim-loot") return claimLootFromMessage(message.id, globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? null);
  if (action === "aa-contest") return resolveContest(message.id, data.skill);
  if (action === "aa-ll-auto") return onFireModeAction(message, action, data);
  if (action === "aa-save-status") {
    const doc = (typeof fromUuid === "function" ? await fromUuid(data.target) : null) ?? actorFromUuid(data.target);
    const tgt = doc?.actor ?? doc;
    if (!tgt) return null;
    if (!tgt.isOwner && !game.user?.isGM) throw new Error(loc("Errors.notOwner"));
    const dc = Number(data.dc) || 10;
    const ability = data.ability || "con";
    const rolls = await tgt.rollSavingThrow?.({ ability, target: dc, ...(data.mode === "dis" ? { disadvantage: true } : {}) }, {}, {});
    const total = Number(rolls?.[0]?.total);
    const passed = Number.isFinite(total) && total >= dc;
    if (!passed && data.status) await tgt.toggleStatusEffect?.(data.status, { active: true });
    const text = loc(passed ? "Artillery.SavePass" : "Artillery.SaveFail", { name: tgt.name, total: Number.isFinite(total) ? total : "—", dc, status: data.status ? loc(`Artillery.Status.${data.status}`) : "" });
    await asGM("closeNyborCard", { messageId: message.id, text }).catch(() => null);
    return passed;
  }
  if (action === "aa-rain-wet") return wetAll(message.id);
  if (action === "aa-fault-save" || action === "aa-fault-hit") return faultAction(message, action, data);
  if (action === "aa-repair") {
    const item = itemFromUuid(data.item);
    if (!item?.isOwner) throw new Error(loc("Guns.NotYours"));
    return repair(item.actor, item);
  }
  if (action === "aa-berserk-save") {
    const actor = actorFromUuid(data.actor);
    if (!actor?.isOwner && !game.user.isGM) throw new Error(loc("Errors.notOwner"));
    const rolls = await actor.rollSavingThrow?.({ ability: "wis", target: 15 }, { configure: false });
    const roll = rolls?.[0];
    if (!roll) return null;
    const total = roll.total ?? 0;
    const pass = total >= 15;
    await asGM("closeNyborCard", { messageId: message.id, text: loc(pass ? "Engine.NyborBerserkPass" : "Engine.NyborBerserkFail", { name: actor.name, total }) });
    return pass;
  }
  // Salvación de la víctima de un recubrimiento (aceite, hierba o veneno): tira, aplica el estado si falla y cierra la tarjeta.
  // Sin objetivo fijo (se impactó sin seleccionar a nadie), tira para los tokens seleccionados o, si no hay, los marcados.
  const coatSave = async (failText, passText) => {
    let targets;
    if (data.target) {
      const doc = (typeof fromUuid === "function" ? await fromUuid(data.target) : null) ?? actorFromUuid(data.target);
      targets = [doc?.actor ?? doc].filter(Boolean);
    } else {
      const picked = globalThis.canvas?.tokens?.controlled?.length ? globalThis.canvas.tokens.controlled : [...(game.user?.targets ?? [])];
      targets = [...new Set(picked.map(t => t?.actor).filter(Boolean))];
      if (!targets.length) { ui.notifications?.warn?.(loc("Coat.PickToken")); return null; }
    }
    if (!targets.length) return null;
    if (targets.some(t => !t.isOwner && !game.user?.isGM)) throw new Error(loc("Errors.notOwner"));
    const dc = Number(data.dc) || 10;
    const ability = data.ability || "con";
    const lines = [];
    let passed = false;
    for (const tgt of targets) {
      const rolls = await tgt.rollSavingThrow?.({ ability, targetValue: dc, target: dc }, {}, {});
      const total = Number(rolls?.[0]?.total);
      passed = Number.isFinite(total) ? total >= dc : false;
      if (!passed && data.status) await tgt.toggleStatusEffect?.(data.status, { active: true });
      const args = { target: tgt.name, total: Number.isFinite(total) ? total : "—", dc };
      lines.push(passed ? passText(args) : failText(args));
    }
    const text = lines.join(" ");
    if (message?.id && game?.messages?.get?.(message.id)) {
      await asGM("closeNyborCard", { messageId: message.id, text });
    } else if (message?.update) {
      await message.update({ content: closeCard(message.content, text) });
    }
    ui.notifications?.info?.(text);
    return passed;
  };
  if (action === "aa-mh-oil-save") {
    const effect = loc(`Engine.MHOilEffect.${data.baseKey}.t${Number(data.tier) || 1}`);
    return coatSave(a => loc("Engine.MHOilSaveFail", { ...a, effect }), a => loc("Engine.MHOilSavePass", a));
  }
  if (action === "aa-herb-coat-save") {
    const effect = coatingEffectText(data.herb);
    return coatSave(a => loc("Coat.SaveFail", { ...a, effect }), a => loc("Coat.SavePass", a));
  }
  if (action === "aa-poison-save") {
    return coatSave(a => loc("Coat.SaveFail", { ...a, effect: data.effect || "" }), a => loc("Coat.SavePass", a));
  }
  if (action === "aa-ll-save") {
    const doc = (typeof fromUuid === "function" ? await fromUuid(data.target) : null) ?? actorFromUuid(data.target);
    const tgt = doc?.actor ?? doc;
    if (!tgt) return null;
    if (!tgt.isOwner && !game.user?.isGM) throw new Error(loc("Errors.notOwner"));
    const dc = Number(data.dc) || 10;
    const ability = data.ability || "con";
    const rolls = await tgt.rollSavingThrow?.({ ability, targetValue: dc, target: dc }, {}, {});
    const total = Number(rolls?.[0]?.total);
    const passed = Number.isFinite(total) ? total >= dc : false;
    if (data.kind === "walloping") {
      if (!passed) await tgt.toggleStatusEffect?.("prone", { active: true });
      ui.notifications?.info?.(loc(passed ? "Engine.LLSavePass" : "Engine.LLSaveFailWalloping", { target: tgt.name, total: Number.isFinite(total) ? total : "—", dc }));
    } else if (data.kind === "slaying") {
      const r = await new Roll("2d8").evaluate();
      const dmg = passed ? Math.floor(r.total / 2) : r.total;
      await tgt.applyDamage?.([{ value: dmg, type: data.dmgType || "piercing" }]);
      ui.notifications?.info?.(loc("Engine.LLSaveSlayingResult", { target: tgt.name, dmg, total: Number.isFinite(total) ? total : "—", dc }));
    }
    return;
  }
  if (action === "aa-explosive") {
    const tgt = (typeof fromUuid === "function" ? await fromUuid(data.target) : null) ?? actorFromUuid(data.target);
    if (!tgt) return null;
    if (!tgt.isOwner && !game.user?.isGM) throw new Error(loc("Errors.notOwner"));
    const dc = Number(data.dc) || 10;
    const rolls = await tgt.rollSavingThrow?.({ ability: "dex", targetValue: dc, target: dc }, {}, {});
    const total = Number(rolls?.[0]?.total);
    const passed = Number.isFinite(total) ? total >= dc : false;
    let text = loc("Engine.ExplosivePass", { target: tgt.name, total: Number.isFinite(total) ? total : "—", dc });
    if (!passed) {
      const r = await new Roll("1d8").evaluate();
      const dmg = Number(r.total) || 0;
      await tgt.applyDamage?.([{ value: dmg, type: "fire" }]);
      text = loc("Engine.ExplosiveFail", { target: tgt.name, total: Number.isFinite(total) ? total : "—", dc, dmg });
    }
    if (message?.id && game?.messages?.get?.(message.id)) await asGM("closeNyborCard", { messageId: message.id, text });
    else if (message?.update) await message.update({ content: closeCard(message.content, text) });
    ui.notifications?.info?.(text);
    return passed;
  }
  if (action === "aa-rune-death") {
    const tgt = (typeof fromUuid === "function" ? await fromUuid(data.target) : null) ?? actorFromUuid(data.target);
    if (tgt && (tgt.isOwner || game.user?.isGM)) {
      await tgt.update?.({ "system.attributes.hp.value": 1 });
    }
    const text = loc("Engine.RuneDeathRaised", { target: tgt?.name ?? "—", name: data.attacker || "—" });
    if (message?.id && game?.messages?.get?.(message.id)) await asGM("closeNyborCard", { messageId: message.id, text });
    else if (message?.update) await message.update({ content: closeCard(message.content, text) });
    return true;
  }
  if (action === "aa-rune-serpent") {
    const tgt = (typeof fromUuid === "function" ? await fromUuid(data.target) : null) ?? actorFromUuid(data.target);
    if (!tgt) return null;
    if (!tgt.isOwner && !game.user?.isGM) throw new Error(loc("Errors.notOwner"));
    const item = data.item && typeof fromUuid === "function" ? await fromUuid(data.item) : null;
    const act = item?.system?.activities?.get?.("aaRuneAct0000000") ?? item?.system?.activities?.aaRuneAct0000000;
    if (act && item?.update) {
      await item.update({ "system.activities.aaRuneAct0000000.uses.spent": (Number(act.uses?.spent) || 0) + 1 }).catch(() => {});
    }
    const rolls = await tgt.rollSavingThrow?.({ ability: "con", targetValue: 15, target: 15 }, {}, {});
    const total = Number(rolls?.[0]?.total);
    const passed = Number.isFinite(total) ? total >= 15 : false;
    if (!passed) await tgt.toggleStatusEffect?.("poisoned", { active: true });
    const text = loc(passed ? "Engine.RuneSerpentPass" : "Engine.RuneSerpentFail", { target: tgt.name, total: Number.isFinite(total) ? total : "—" });
    if (message?.id && game?.messages?.get?.(message.id)) await asGM("closeNyborCard", { messageId: message.id, text });
    else if (message?.update) await message.update({ content: closeCard(message.content, text) });
    ui.notifications?.info?.(text);
    return passed;
  }
  if (action === "aa-rune-magebane") {
    const item = data.item && typeof fromUuid === "function" ? await fromUuid(data.item) : null;
    const act = item?.system?.activities?.get?.("aaRuneAct0000000") ?? item?.system?.activities?.aaRuneAct0000000;
    if (act && item?.update) {
      const nextSpent = Math.min(Number(act.uses?.max) || 3, (Number(act.uses?.spent) || 0) + 1);
      await item.update({ "system.activities.aaRuneAct0000000.uses.spent": nextSpent }).catch(() => {});
    }
    const r = await new Roll("1d20").evaluate();
    const tgt = (typeof fromUuid === "function" ? await fromUuid(data.target) : null) ?? actorFromUuid(data.target);
    const text = loc("Engine.RuneMagebaneDone", { name: data.attacker || "—", target: tgt?.name ?? "—", roll: r.total });
    if (message?.id && game?.messages?.get?.(message.id)) await asGM("closeNyborCard", { messageId: message.id, text });
    else if (message?.update) await message.update({ content: closeCard(message.content, text) });
    return true;
  }
  if (action === "aa-troll-regen") {
    const actor = actorFromUuid(data.actor);
    if (!actor?.isOwner && !game.user.isGM) throw new Error(loc("Errors.notOwner"));
    const cur = Number(actor.system?.attributes?.hp?.temp) || 0;
    const next = Math.max(cur, 5);
    await actor.update({ "system.attributes.hp.temp": next });
    await asGM("closeNyborCard", { messageId: message.id, text: loc("Engine.NyborTrollDone", { name: actor.name, temp: next }) });
    return next;
  }
}

export function registerCards() {
  register("contestResult", contestResultImpl);
  register("claimLoot", claimLootImpl);
  register("closeNyborCard", async ({ messageId, text }) => {
    const msg = game.messages.get(messageId);
    if (msg) await msg.update({ content: closeCard(msg.content, text) });
  });
  Hooks.on("renderChatMessageHTML", onRender);
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    if (activity?.id === "aaGlow0000000000") toggleGlow(activity.item).catch(err => ui.notifications.warn(err.message));
  });
  Hooks.on("expedicion-chult.state", () => {
    try { onExpeditionState(game.settings.get("expedicion-chult", "state")); } catch { /* sin Expedición */ }
  });
}
