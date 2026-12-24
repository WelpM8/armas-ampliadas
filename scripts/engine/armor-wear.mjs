/**
 * Armaduras que se estropean y se reparan.
 *
 * - Destrozadora: cada impacto baja 1 la CA de la armadura puesta; al llegar a su límite (3, 5 u 8) queda destrozada.
 * - Con rebordes: baja 1 la CA de una armadura intermedia o pesada, una sola vez hasta que se repare.
 * - Irrompible (armadura): las runas la libran de las dos cosas.
 * - Reparar: la pieza dañada gana la acción «Reparar armadura» (1 hora, herramientas de herrero o, si es ligera, de peletero,
 *   CD 10 + los puntos perdidos). Al DJ le basta con usarla: así repara la de un PNJ o cobra el trabajo de un herrero.
 *
 * El daño se guarda en la propia pieza: `shred` (golpes de Destrozadora), `flanged` y `acLost` (puntos de CA que hay que devolver).
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { hasProp } from "../registry.mjs";
import { asGM, isAuthority, register } from "../socket.mjs";
import { turnKey, unsetPath } from "./util.mjs";

export const MEND = "aaMendArmor00000";
const SHRED_LIMIT = { light: 3, medium: 5, heavy: 8 };

const flags = (doc) => doc?.flags?.[MODULE_ID] ?? {};
const kindOf = (armor) => armor?.system?.type?.value;
const wornArmor = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])]).find(i => i.type === "equipment" && i.system?.equipped && SHRED_LIMIT[kindOf(i)]) ?? null;
const suffix = () => ` (${loc("Artillery.Shredded")})`;
const say = (actor, icon, text) => ChatMessage.create?.({ speaker: { alias: actor?.name }, content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="${icon}"></i> ${esc(text)}</div>` });

/** Puntos de CA que ha perdido una pieza. Las de antes de la 2.7.55 solo guardaban los golpes, y el que la rompía no bajaba la CA. */
export function acLost(armor) {
  const f = flags(armor);
  if (Number.isFinite(f.acLost)) return f.acLost;
  const hits = Number(f.shred) || 0;
  return hits >= SHRED_LIMIT[kindOf(armor)] ? hits - 1 : hits;
}
export const isShredded = (armor) => (Number(flags(armor).shred) || 0) >= (SHRED_LIMIT[kindOf(armor)] ?? Infinity);

/** La acción de reparar, para la pieza dañada. */
function mendActivity() {
  return {
    _id: MEND, type: "utility", name: loc("ArmorWear.Mend"), sort: 0,
    activation: { type: "hour", value: 1, condition: "", override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc("ArmorWear.MendHint") }, duration: { units: "inst", concentration: false, override: false }, effects: [],
    range: { units: "self", override: false }, target: { prompt: false, override: false, affects: { type: "self" } },
    roll: { formula: "", name: "", prompt: false, visible: false }, uses: { spent: 0, recovery: [] }
  };
}

/** Un PNJ con la CA fija no la calcula con su armadura: el punto se le quita a esa CA. */
const flatAc = (actor) => { const ac = actor?.system?.attributes?.ac; return ac?.calc === "flat" && Number.isFinite(Number(ac.flat)) && ac.flat !== null ? Number(ac.flat) : null; };

async function lowerAc(actor, armor, extra) {
  const lost = acLost(armor) + 1;
  const act = armor.system?.activities?.get?.(MEND) ?? armor.system?.activities?.[MEND];
  await armor.update({
    "system.armor.value": Math.max(0, (Number(armor.system?.armor?.value) || 0) - 1), [`flags.${MODULE_ID}.acLost`]: lost,
    ...(act ? {} : { [`system.activities.${MEND}`]: mendActivity() }), ...extra
  });
  const flat = flatAc(actor);
  if (flat !== null) {
    await actor.update?.({ "system.attributes.ac.flat": flat - 1 });
    await armor.update({ [`flags.${MODULE_ID}.flatLost`]: (Number(flags(armor).flatLost) || 0) + 1 });
  }
}

const runesTold = new Map();
/** ¿La protegen las runas? Lo cuenta una vez por turno. */
function protectedByRunes(actor, armor) {
  if (!hasProp(armor, "aaUnbreakableArmor")) return false;
  const key = turnKey() ?? `t${Math.floor(Date.now() / 6000)}`, id = armor.uuid ?? armor.id;
  if (runesTold.get(id) !== key) {
    runesTold.set(id, key);
    say(actor, "fa-solid fa-gem", loc("ArmorWear.Runes", { name: actor.name, armor: armor.name }));
  }
  return true;
}

/** Destrozadora: baja 1 la CA de la armadura equipada del objetivo y la destroza al llegar a su límite. */
export async function shredArmor(target) {
  const armor = wornArmor(target);
  if (!armor) return null;
  if (protectedByRunes(target, armor)) return "runes";
  const limit = SHRED_LIMIT[kindOf(armor)], n = (Number(flags(armor).shred) || 0) + 1;
  if (n >= limit) {
    const act = armor.system?.activities?.get?.(MEND) ?? armor.system?.activities?.[MEND];
    const name = armor.name;
    await armor.update({ "system.equipped": false, name: `${name}${suffix()}`, [`flags.${MODULE_ID}.acLost`]: acLost(armor), [`flags.${MODULE_ID}.shred`]: n, ...(act ? {} : { [`system.activities.${MEND}`]: mendActivity() }) });
    say(target, "fa-solid fa-shield-virus", loc("Artillery.ShredBroken", { name: target.name, armor: name }));
    return "broken";
  }
  await lowerAc(target, armor, { [`flags.${MODULE_ID}.shred`]: n });
  say(target, "fa-solid fa-shield-virus", loc("Artillery.Shred", { name: target.name, armor: armor.name, n, limit }));
  return n;
}

/** Con rebordes: −1 a la CA de una armadura intermedia o pesada, sin acumularse. */
export async function dentArmor(target) {
  const armor = wornArmor(target);
  if (!armor || kindOf(armor) === "light" || flags(armor).flanged) return null;
  if (protectedByRunes(target, armor)) return "runes";
  await lowerAc(target, armor, { [`flags.${MODULE_ID}.flanged`]: true });
  say(target, "fa-solid fa-hammer", loc("ArmorWear.Dent", { name: target.name, armor: armor.name }));
  return true;
}

/** Devuelve la pieza a como estaba. */
export async function restoreArmor(armor) {
  const lost = acLost(armor), flat = Number(flags(armor).flatLost) || 0, actor = armor.actor ?? null;
  const update = { "system.armor.value": (Number(armor.system?.armor?.value) || 0) + lost };
  if (armor.name?.endsWith(suffix())) update.name = armor.name.slice(0, -suffix().length);
  for (const k of ["shred", "flanged", "acLost", "flatLost"]) if (k in flags(armor)) unsetPath(update, `flags.${MODULE_ID}.${k}`);
  unsetPath(update, `system.activities.${MEND}`);
  await armor.update(update);
  if (flat && flatAc(actor) !== null) await actor.update?.({ "system.attributes.ac.flat": flatAc(actor) + flat });
  return armor;
}

/** «Reparar armadura»: prueba de herramientas (el DJ, sin tirada). */
export async function mendArmor(actor, armor) {
  if (!armor?.isOwner) throw new Error(loc("Errors.notOwner"));
  const dc = 10 + acLost(armor) + (isShredded(armor) ? 1 : 0);
  if (!game.user?.isGM) {
    const rolls = await actor?.rollToolCheck?.({ tool: kindOf(armor) === "light" ? "leatherworker" : "smith", target: dc }, {}, { data: { flavor: loc("ArmorWear.MendFlavor", { armor: armor.name, dc }) } });
    const total = Number(rolls?.[0]?.total);
    if (!Number.isFinite(total)) return null;
    if (total < dc) { say(actor, "fa-solid fa-hammer", loc("ArmorWear.NotMended", { name: actor.name, armor: armor.name })); return false; }
  }
  await restoreArmor(armor);
  say(actor, "fa-solid fa-hammer", loc("ArmorWear.Mended", { armor: armor.name }));
  return true;
}

/** Al impactar (en el cliente de quien ataca): lo hace el DJ, que es dueño de la armadura. */
export async function wearOnHit(target, kind) {
  if (isAuthority()) return kind === "shred" ? shredArmor(target) : dentArmor(target);
  return asGM(kind === "shred" ? "aaShred" : "aaDent", { target: target.uuid }).catch(() => null);
}

export function registerArmorWear() {
  const resolve = async (uuid) => { const doc = typeof fromUuid === "function" ? await fromUuid(uuid) : null; return doc?.actor ?? doc; };
  register("aaShred", async ({ target }) => shredArmor(await resolve(target)));
  register("aaDent", async ({ target }) => dentArmor(await resolve(target)));
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    if (activity?.id !== MEND) return;
    mendArmor(activity.actor ?? activity.item?.actor, activity.item).catch(err => ui.notifications?.warn?.(err.message));
  });
}
