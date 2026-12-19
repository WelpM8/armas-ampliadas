/**
 * Modos de fuego de Locked & Loaded (1.70):
 * - Automática (N): tras tirar daño, una tarjeta deja repetir hasta N dados (los más bajos), gastando 1 bala del
 *   cargador por dado. La nueva tirada manda aunque salga peor.
 * - Ráfaga (área): contra varios objetivos a la vez, 1 bala más por cada objetivo extra (lo gasta `onGunRolled`);
 *   una tirada contra la CA de cada uno y el daño total a partes iguales entre los alcanzados.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { chatCard, closeCard } from "../chat-card.mjs";
import { hasProp, propValue } from "../registry.mjs";
import { targetsOf } from "./util.mjs";
import { damageTargets } from "./damage.mjs";
import { itemFromUuid, llMaxReload, llReloadOf } from "./guns.mjs";
import { asGM, isAuthority, register } from "../socket.mjs";

const itemOf = (data) => { const i = data?.subject?.item ?? data?.item ?? null; return i?.type === "weapon" ? i : null; };
const actorOf = (data, item) => data?.subject?.actor ?? item?.actor ?? item?.parent ?? null;
/** Ráfagas a la espera de su daño: uuid del arma → { hit: [nombres], miss: [nombres], ts }. */
const burstHits = new Map();

/** Los dados de una tirada de daño: [{ faces, value }] (sólo los activos). */
export function damageDice(rolls) {
  const out = [];
  for (const r of rolls ?? []) {
    for (const d of r?.dice ?? []) {
      const faces = Number(d?.faces) || 0;
      if (faces < 2) continue;
      for (const res of d.results ?? []) if (res?.active !== false && !res?.discarded) out.push({ faces, value: Number(res.result) || 0 });
    }
  }
  return out;
}

/** Tras tirar daño: tarjeta de Automática (si quedan balas) y reparto de la Ráfaga. */
export function onFireModeDamage(rolls, data = {}) {
  const item = itemOf(data);
  if (!item) return;
  const actor = actorOf(data, item);
  if (hasProp(item, "aaModKnockOutBarrel")) {
    const targets = damageTargets(data).map(t => t.actor?.uuid).filter(Boolean);
    if (targets.length) asGM("aaKnockOutArm", { targets }).catch(() => {});
  }
  const total = (rolls ?? []).reduce((s, r) => s + (Number(r?.total) || 0), 0);
  if (hasProp(item, "aaLLAuto") && llMaxReload(item)) {
    const dice = damageDice(rolls);
    const n = Math.max(1, Number(propValue(item, "aaLLAuto")) || 2);
    const maxK = Math.min(n, llReloadOf(item), dice.length);
    if (maxK >= 1) {
      const buttons = Array.from({ length: maxK }, (_, i) => ({ action: "aa-ll-auto", icon: "fa-solid fa-rotate", label: loc("Engine.LLAutoBtn", { k: i + 1 }), data: { k: i + 1 } }));
      ChatMessage.create?.({
        speaker: { alias: actor?.name ?? item.name },
        content: chatCard({ icon: "fa-solid fa-gun", title: loc("Prop.aaLLAuto"), subtitle: item.name,
          body: `<p>${esc(loc("Engine.LLAutoCard", { n, total, mag: llReloadOf(item) }))}</p>`, buttons }),
        flags: { [MODULE_ID]: { kind: "llAuto", item: item.uuid, dice, total } }
      });
    }
  }
  const b = burstHits.get(item.uuid);
  if (b && Date.now() - b.ts < 120000) {
    burstHits.delete(item.uuid);
    const each = b.hit.length ? Math.floor(total / b.hit.length) : 0;
    const body = (b.hit.length ? `<p>${esc(loc("Engine.LLBurstSplit", { total, n: b.hit.length, each, names: b.hit.join(", ") }))}</p>` : `<p>${esc(loc("Engine.LLBurstNone"))}</p>`)
      + (b.miss.length ? `<p class="aa-muted">${esc(loc("Engine.LLBurstMiss", { names: b.miss.join(", ") }))}</p>` : "");
    ChatMessage.create?.({ speaker: { alias: actor?.name ?? item.name }, content: chatCard({ icon: "fa-solid fa-burst", title: loc("Prop.aaLLBurst"), subtitle: item.name, body }) });
  }
}

/* ---------- Cañón aturdidor (Mod): a 0 PG por un disparo, inconsciente y estable ---------- */

/** En el DJ: objetivos de un disparo con cañón aturdidor a la espera de quedarse a 0 PG (uuid → caduca). */
const koPending = new Map();
const KO_WINDOW = 60000;

/** El DJ apunta los objetivos (lo pide el cliente que tira el daño). */
export function armKnockOut({ targets = [] } = {}) {
  const until = Date.now() + KO_WINDOW;
  for (const u of targets) if (u) koPending.set(u, until);
  return true;
}

/** En el DJ, al cambiar un actor: si estaba a la espera y queda a 0 PG, inconsciente y estable (una vez). */
export async function onKnockOutUpdate(actor, change) {
  const hp = change?.system?.attributes?.hp?.value;
  if (hp === undefined || Number(hp) > 0) return;
  const until = koPending.get(actor?.uuid);
  if (!until) return;
  koPending.delete(actor.uuid);
  if (Date.now() > until) return;
  await actor.toggleStatusEffect?.("unconscious", { active: true });
  await actor.update?.({ "system.attributes.death.success": 3, "system.attributes.death.failure": 0 });
  ChatMessage.create?.({ speaker: { alias: actor.name }, content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-bed"></i> ${esc(loc("Engine.KnockOutBarrel", { prop: loc("Prop.aaModKnockOutBarrel"), name: actor.name }))}</div>` });
}

/** Tras tirar el ataque: con Ráfaga y varios objetivos, a quién alcanza la tirada (su CA, crítico y pifia). */
export async function onFireModeAttack(rolls, data = {}) {
  const item = itemOf(data);
  if (!item || !hasProp(item, "aaLLBurst")) return;
  const targets = targetsOf(data);
  const roll = rolls?.[0];
  if (targets.length < 2 || !roll) return;
  const hit = [], miss = [];
  for (const t of targets) {
    const ac = Number(t.actor?.system?.attributes?.ac?.value) || 10;
    const ok = !roll.isFumble && (roll.isCritical || Number(roll.total) >= ac);
    (ok ? hit : miss).push(t.actor?.name ?? t.name ?? "—");
  }
  burstHits.set(item.uuid, { hit, miss, ts: Date.now() });
}

/** Botón «Repetir k» de la tarjeta de Automática: repite los k dados más bajos y gasta k balas. */
export async function onFireModeAction(message, action, data = {}) {
  if (action !== "aa-ll-auto") return undefined;
  const f = message?.flags?.[MODULE_ID] ?? {};
  const item = itemFromUuid(f.item);
  if (!item) return null;
  if (!item.isOwner && !game.user?.isGM) throw new Error(loc("Guns.NotYours"));
  const k = Math.max(1, Number(data.k) || 1);
  const have = llReloadOf(item);
  if (have < k) throw new Error(loc("Engine.LLAutoNoAmmo", { k, n: have }));
  const dice = (f.dice ?? []).map((d, i) => ({ ...d, i })).sort((a, b) => a.value - b.value).slice(0, k);
  const changes = [];
  let delta = 0;
  for (const d of dice) {
    const r = await new Roll(`1d${d.faces}`).evaluate();
    const nv = Number(r.total) || 0;
    delta += nv - d.value;
    changes.push(`d${d.faces}: ${d.value} → ${nv}`);
  }
  await item.setFlag(MODULE_ID, "llReload", Math.max(0, have - k));
  const total = Number(f.total) || 0, next = Math.max(0, total + delta);
  await message.update({ content: closeCard(message.content, loc("Engine.LLAutoDone", { k, changes: changes.join(", "), next, total })), [`flags.${MODULE_ID}.done`]: true });
  return next;
}

export function registerFireModes() {
  register("aaKnockOutArm", (payload) => armKnockOut(payload));
  Hooks.on("updateActor", (actor, change) => { if (isAuthority()) onKnockOutUpdate(actor, change).catch(err => console.warn(`${MODULE_ID} | cañón aturdidor`, err)); });
  Hooks.on("dnd5e.rollAttackV2", (rolls, data) => { onFireModeAttack(rolls, data).catch(err => console.warn(`${MODULE_ID} | modos de fuego`, err)); });
  Hooks.on("dnd5e.rollDamageV2", (rolls, data) => { try { onFireModeDamage(rolls, data); } catch (err) { console.warn(`${MODULE_ID} | modos de fuego`, err); } });
}
