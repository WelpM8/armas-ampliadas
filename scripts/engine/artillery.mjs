/**
 * Reglas de Arcane Artillery: Grit N' Glory (Definitive Edition), 1.71.
 *
 * - Apuntar (Aim Bonus): acción adicional con un arma de fuego; +1 al siguiente ataque, +2 si se repite (no más). Se
 *   pierde al moverse, al usar otra acción o al disparar (también para el Ataque extra). No se puede con dos armas
 *   ligeras a distancia. Accesorios: culata, empuñadura de pistola, mira telescópica +1; mira de largo alcance +2; freno
 *   de boca −1 (al apuntar); punto luminoso +1 y ventaja en alcance normal al apuntar; empuñadura delantera +1 sin
 *   apuntar; cañón pesado: desventaja sin apuntar. Las miras telescópica y de largo alcance obligan a apuntar antes del
 *   primer disparo del turno.
 * - Ráfaga y Automática: modos «en línea» (salva de hasta 3 o 6 tiradas, la primera normal y las demás con desventaja)
 *   y «a un objetivo» (con desventaja; ⌈1d6/2⌉ o 1d6 tiradas de daño). Ráfaga, dos ataques por ronda; Automática,
 *   uno; Armazón ligero, dos. El compensador de retroceso quita la desventaja.
 * - Multidisparo: varias tiradas al mismo objetivo en el turno, −1 acumulado tras la primera, hasta los cañones.
 * - Destrozadora (Shredding): CA −1 a la armadura del objetivo al impactar; se destroza en −3 / −5 / −8. Rompecoberturas: aviso.
 * - Culatazo: salvación de CON (CD 8 + comp. + DES), con desventaja con armadura pesada, o derribado.
 * - Cerrojo, palanca y corredera: accionar el mecanismo tras cada disparo.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { chatCard } from "../chat-card.mjs";
import { hasProp, propValue } from "../registry.mjs";
import { addSide, distance, note, sideSources, targetsOf, tokenOf, turnKey } from "./util.mjs";
import { asGM, isAuthority, register } from "../socket.mjs";
import { isFirearmWeapon } from "./guns.mjs";

export const AIM = "aaAim00000000000";
export const CYCLE = "aaCycleAction000";
const ATTACK_IDS = new Set(["aaAttack00000000"]);

const itemOf = (p) => { const i = p?.subject?.item ?? p?.item ?? null; return i?.type === "weapon" ? i : null; };
const actorOf = (p, item) => p?.subject?.actor ?? p?.actor ?? item?.actor ?? item?.parent ?? null;
const modeOf = (p, config = null) => config?.options?.attackMode ?? p?.attackMode ?? p?.subject?.attackMode ?? null;
/** Momento de juego: el turno del combate o, fuera de él, un minuto de reloj (para que algo caduque). */
const nowKey = () => turnKey() ?? `t${Math.floor(Date.now() / 60000)}`;
/** Ronda (para los límites de ataques por ronda). */
const roundKey = () => game.combat ? `${game.combat.id}.${game.combat.round}` : `t${Math.floor(Date.now() / 60000)}`;
const isRanged = (i) => CONFIG.DND5E?.weaponTypeMap?.[i?.system?.type?.value] === "ranged" || String(i?.system?.type?.value ?? "").endsWith("R");
/** ¿Arma de fuego para estas reglas? (o un arma a distancia con accesorios de Arcane Artillery). */
export const isArtilleryGun = (i) => i?.type === "weapon" && !hasProp(i, "thr")
  && (isFirearmWeapon(i) || (isRanged(i) && (hasProp(i, "aaMisfire") || i.flags?.[MODULE_ID]?.book === "arcaneArtillery"))
    || ["aaStock", "aaPistolGrip", "aaTelescopicSight", "aaLongshotSight", "aaGlowingDot", "aaForegrip", "aaHeavyBarrel", "aaMuzzleBrake"].some(k => hasProp(i, k)));

/* ---------------- estado (banderas del actor) ---------------- */

const flagOf = (actor, k) => actor?.getFlag?.(MODULE_ID, k) ?? actor?.flags?.[MODULE_ID]?.[k] ?? null;
const setFlag = (actor, k, v) => actor?.isOwner ? (v === null ? actor.unsetFlag?.(MODULE_ID, k) : actor.setFlag?.(MODULE_ID, k, v)) : null;

/** Apuntado vigente para esta arma: { level, spent } o null. */
function aimOf(actor, item) {
  const a = flagOf(actor, "aim");
  if (!a || a.item !== item?.id) return null;
  if (a.spent && a.spentAt !== nowKey()) return null;
  return a;
}

/** Bonificador de apuntar de los accesorios (se suma al apuntar). */
export function accessoryAim(item) {
  let n = 0;
  for (const k of ["aaStock", "aaPistolGrip", "aaTelescopicSight", "aaGlowingDot"]) if (hasProp(item, k)) n += 1;
  if (hasProp(item, "aaLongshotSight")) n += 2;
  if (hasProp(item, "aaMuzzleBrake")) n -= 1;
  return n;
}

/** Ataques de la ronda con esta arma (sin contar las tiradas de una misma salva) y la salva abierta. */
const shotsOf = (actor, item) => { const s = flagOf(actor, "shots"); return s?.item === item.id && s.round === roundKey() ? s : { item: item.id, round: roundKey(), attacks: 0, turnShots: 0, turn: nowKey(), salvo: 0 }; };
const perRound = (item) => hasProp(item, "aaAutomatic") ? 1 : (hasProp(item, "aaBurstFire") || hasProp(item, "aaLightFrame")) ? 2 : 0;
const salvoSize = (mode) => mode === "aaBurstSpray" ? 3 : mode === "aaAutoSpray" ? 6 : 0;
const barrels = (item) => Math.max(2, Number(propValue(item, "aaLongLoad")) || Number(propValue(item, "aaReload")) || 2);

/** Cerrojo (acción), palanca y corredera (acción adicional): por el id del catálogo o el nombre. */
export function cycleKind(item) {
  const s = `${item?.flags?.[MODULE_ID]?.id ?? ""} ${item?.name ?? ""}`;
  if (/bolt-action|anti-material|cerrojo|antimaterial/i.test(s)) return "action";
  if (/lever-action|pump-action|palanca|corredera/i.test(s)) return "bonus";
  return null;
}

/* ---------------- antes de usar una actividad ---------------- */

/** Apuntar con dos armas ligeras a distancia en las manos: no se puede. */
export function onArtilleryPreUse(activity) {
  if (activity?.id !== AIM) return undefined;
  const actor = activity.actor ?? activity.item?.actor;
  const lights = (actor?.items?.contents ?? [...(actor?.items ?? [])]).filter(i => i.type === "weapon" && i.system?.equipped && isRanged(i) && hasProp(i, "lgt"));
  if (lights.length >= 2) { ui.notifications?.warn?.(loc("Artillery.AimTwoLight")); return false; }
  return undefined;
}

/** Tras usar una actividad: Apuntar sube el bonificador; accionar el cerrojo arma el siguiente disparo; cualquier otra
 * (que no sea atacar con la misma arma) quita el apuntado. */
export async function onArtilleryUsed(activity) {
  const item = activity?.item, actor = activity?.actor ?? item?.actor;
  if (!actor) return;
  if (activity.id === AIM && item) {
    const prev = flagOf(actor, "aim");
    const same = prev && prev.item === item.id && !prev.spent;
    const level = Math.min(2, (same ? Number(prev.level) || 0 : 0) + 1);
    await setFlag(actor, "aim", { item: item.id, level, at: nowKey(), spent: false });
    const total = level + accessoryAim(item);
    const longshot = hasProp(item, "aaLongshotSight") ? ` ${esc(loc("Artillery.AimedLongshot"))}` : "";
    ChatMessage.create?.({ speaker: { alias: actor.name }, content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-crosshairs"></i> ${esc(loc("Artillery.Aimed", { name: actor.name, weapon: item.name, n: total >= 0 ? `+${total}` : String(total) }))}${longshot}</div>` });
    return;
  }
  if (activity.id === CYCLE && item) { await item.setFlag?.(MODULE_ID, "unchambered", false); return; }
  const a = flagOf(actor, "aim");
  // El ataque de la misma arma no lo quita (la tirada llega después); el de otra arma, sí.
  if (ATTACK_IDS.has(activity.id) && (!a || a.item === item?.id)) return;
  if (activity.type === "attack" && a && a.item === item?.id) return;
  if (a && !a.spent) await setFlag(actor, "aim", null);
}

/** Moverse quita el apuntado. */
export async function onArtilleryTokenMove(tokenDoc, change, _options = {}, userId = null) {
  if (change?.x === undefined && change?.y === undefined) return;
  if (userId && userId !== game.user?.id) return;
  const actor = tokenDoc?.actor;
  const a = flagOf(actor, "aim");
  if (a && !a.spent) await setFlag(actor, "aim", null);
}

/* ---------------- ataque ---------------- */

/** Antes de tirar: miras que exigen apuntar, límites por ronda y cerrojo sin accionar. */
export function onArtilleryPreAttack(process) {
  const item = itemOf(process);
  if (!item || !isArtilleryGun(item)) return undefined;
  const actor = actorOf(process, item);
  if (item.flags?.[MODULE_ID]?.unchambered) { ui.notifications?.warn?.(loc("Artillery.NeedCycle", { name: item.name })); return false; }
  if ((hasProp(item, "aaTelescopicSight") || hasProp(item, "aaLongshotSight")) && !aimOf(actor, item)) {
    ui.notifications?.warn?.(loc("Artillery.NeedAim", { name: item.name })); return false;
  }
  const max = perRound(item);
  if (max) {
    const s = shotsOf(actor, item);
    const inSalvo = s.salvo > 0 && s.salvoMode === modeOf(process);
    if (!inSalvo && s.attacks >= max) { ui.notifications?.warn?.(loc("Artillery.PerRound", { name: item.name, n: max })); return false; }
  }
  return undefined;
}

/** Al montar la tirada: bonificadores de apuntar y accesorios, desventaja de ráfaga, penalización de multidisparo. */
export function onArtilleryBuildAttack(process, config) {
  const item = itemOf(process);
  if (!item || !config?.options || !isArtilleryGun(item)) return;
  const actor = actorOf(process, item);
  const tgt = targetsOf(process)[0] ?? null;
  const aim = aimOf(actor, item);
  const adv = () => addSide(config, "adv", item.name);
  const dis = () => addSide(config, "dis", item.name);
  if (aim && !aim.spent) {
    const n = (Number(aim.level) || 1) + accessoryAim(item);
    if (n) { config.parts.push(String(n)); note(config, "aaReasons", loc("Artillery.AimBonus", { n: n > 0 ? `+${n}` : String(n) })); }
    if (hasProp(item, "aaGlowingDot")) {
      const d = distance(tokenOf(actor), tgt?.object ?? tgt);
      const normal = Number(item.system?.range?.value) || 0;
      if (!Number.isFinite(d) || !normal || d <= normal) { adv(); note(config, "aaReasons", loc("Artillery.GlowingDotAdv")); }
    }
  } else {
    if (hasProp(item, "aaForegrip")) { config.parts.push("1"); note(config, "aaReasons", loc("Artillery.Foregrip")); }
    if (hasProp(item, "aaHeavyBarrel")) { dis(); note(config, "aaReasons", loc("Artillery.HeavyBarrel")); }
  }
  // Cañón ligero: ventaja dentro del alcance normal.
  if (hasProp(item, "aaLightBarrel")) {
    const d = distance(tokenOf(actor), tgt?.object ?? tgt);
    const normal = Number(item.system?.range?.value) || 0;
    if (!Number.isFinite(d) || !normal || d <= normal) { adv(); note(config, "aaReasons", loc("Artillery.LightBarrel")); }
  }
  // Ráfaga / Automática.
  const mode = modeOf(process, config);
  const comp = hasProp(item, "aaRecoilComp");
  const s = shotsOf(actor, item);
  if ((mode === "aaBurstFocus" || mode === "aaAutoFocus") && !comp) { dis(); note(config, "aaReasons", loc("Artillery.Focus")); }
  if ((mode === "aaBurstSpray" || mode === "aaAutoSpray") && s.salvo > 0 && s.salvoMode === mode && !comp) { dis(); note(config, "aaReasons", loc("Artillery.SalvoNext", { n: salvoSize(mode) - s.salvo + 1, max: salvoSize(mode) })); }
  // Multidisparo: −1 acumulado por tirada tras la primera en el turno, hasta los cañones.
  if (hasProp(item, "aaMultiShot") && !hasProp(item, "aaScatter")) {
    const k = s.turn === nowKey() ? Number(s.turnShots) || 0 : 0;
    if (k > 0 && k < barrels(item)) { config.parts.push(String(-k)); note(config, "aaReasons", loc("Artillery.MultiShot", { n: k })); }
  }
}

sideSources.push(onArtilleryBuildAttack);

/** Tras tirar: gasta el apuntado, cuenta ataques y salvas, cerrojo, desgarradora, rompecoberturas y culatazo. */
export async function onArtilleryAttackRolled(rolls, data = {}) {
  const item = itemOf(data);
  if (!item || !isArtilleryGun(item)) return;
  const actor = actorOf(data, item);
  const roll = rolls?.[0];
  const mode = modeOf(data);
  // Apuntado: se gasta (las miras siguen dejando disparar este turno).
  const a = flagOf(actor, "aim");
  if (a && a.item === item.id && !a.spent) await setFlag(actor, "aim", { ...a, spent: true, spentAt: nowKey() });
  // Ataques de la ronda y salvas (sólo se apuntan en las armas a las que les importa).
  const size = salvoSize(mode);
  if (perRound(item) || size || hasProp(item, "aaMultiShot")) {
    const s = shotsOf(actor, item);
    if (size && s.salvo > 0 && s.salvoMode === mode) s.salvo -= 1;
    else { s.attacks += 1; s.salvo = size ? size - 1 : 0; s.salvoMode = size ? mode : null; }
    s.turnShots = s.turn === nowKey() ? (Number(s.turnShots) || 0) + 1 : 1;
    s.turn = nowKey();
    await setFlag(actor, "shots", s);
  }
  // Cerrojo, palanca, corredera: hay que accionarlo otra vez.
  // (sólo si el arma trae la acción de accionarlo; si no, no habría forma de volver a disparar).
  const hasCycle = item.system?.activities?.has?.(CYCLE) ?? Boolean(item.system?.activities?.[CYCLE]);
  if (cycleKind(item) && hasCycle) await item.setFlag?.(MODULE_ID, "unchambered", true);
  // Contra el objetivo.
  const tActor = targetsOf(data)[0]?.actor;
  if (!roll || !tActor) return;
  const ac = Number(tActor.system?.attributes?.ac?.value) || 10;
  const hit = !roll.isFumble && (roll.isCritical || Number(roll.total) >= ac);
  if (!hit) return;
  if (hasProp(item, "aaShredding") || hasProp(data?.ammunition, "aaShredding")) {
    if (isAuthority()) await shredArmor(tActor);
    else await asGM("aaShred", { target: tActor.uuid }).catch(() => null);
  }
  if (hasProp(item, "aaCoverBreaking")) {
    ChatMessage.create?.({ speaker: { alias: actor?.name ?? item.name }, content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-house-crack"></i> ${esc(loc("Artillery.CoverBreaking", { prop: loc("Prop.aaCoverBreaking") }))}</div>` });
  }
  if (hasProp(item, "aaPunting")) {
    const dc = 8 + (Number(actor?.system?.attributes?.prof) || 0) + (Number(actor?.system?.abilities?.dex?.mod) || 0);
    const heavy = (tActor.items?.contents ?? [...(tActor.items ?? [])]).some(i => i.type === "equipment" && i.system?.equipped && i.system?.type?.value === "heavy");
    ChatMessage.create?.({
      speaker: { alias: actor?.name ?? item.name },
      content: chatCard({ icon: "fa-solid fa-person-falling-burst", title: loc("Prop.aaPunting"), subtitle: item.name,
        body: `<p>${esc(loc("Artillery.Punting", { name: tActor.name, dc }))}</p>${heavy ? `<p class="aa-muted">${esc(loc("Artillery.PuntingHeavy"))}</p>` : ""}`,
        buttons: [{ action: "aa-save-status", icon: "fa-solid fa-shield-heart", label: loc("Artillery.PuntingSave", { dc }), data: { target: tActor.uuid, dc, ability: "con", status: "prone", mode: heavy ? "dis" : "" } }] })
    });
  }
}

/* ---------------- desgarradora (en el DJ) ---------------- */

const SHRED_LIMIT = { light: 3, medium: 5, heavy: 8 };

/** Baja 1 la CA de la armadura equipada del objetivo y la destroza al llegar a su límite. */
export async function shredArmor(target) {
  const items = target?.items?.contents ?? [...(target?.items ?? [])];
  const armor = items.find(i => i.type === "equipment" && i.system?.equipped && SHRED_LIMIT[i.system?.type?.value]);
  if (!armor) return null;
  const limit = SHRED_LIMIT[armor.system.type.value];
  const n = (Number(armor.flags?.[MODULE_ID]?.shred) || 0) + 1;
  if (n >= limit) {
    await armor.update({ "system.equipped": false, name: `${armor.name} (${loc("Artillery.Shredded")})`, [`flags.${MODULE_ID}.shred`]: n });
    ChatMessage.create?.({ speaker: { alias: target.name }, content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-shield-virus"></i> ${esc(loc("Artillery.ShredBroken", { name: target.name, armor: armor.name }))}</div>` });
    return "broken";
  }
  await armor.update({ "system.armor.value": Math.max(0, (Number(armor.system?.armor?.value) || 0) - 1), [`flags.${MODULE_ID}.shred`]: n });
  ChatMessage.create?.({ speaker: { alias: target.name }, content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-shield-virus"></i> ${esc(loc("Artillery.Shred", { name: target.name, armor: armor.name, n, limit }))}</div>` });
  return n;
}

/* ---------------- daño ---------------- */

/** A un objetivo: Ráfaga ⌈1d6/2⌉ tiradas de daño (modificador una vez); Automática 1d6 tiradas (modificador dos veces). */
export function onArtilleryPreDamage(config, item, mode) {
  if (mode !== "aaBurstFocus" && mode !== "aaAutoFocus") return;
  const base = config?.rolls?.[0];
  if (!base || !Array.isArray(base.parts)) return;
  const d6 = Number(new Roll("1d6").evaluateSync({ strict: false }).total) || 1;
  const n = mode === "aaBurstFocus" ? Math.ceil(d6 / 2) : d6;
  const i = base.parts.findIndex(p => /^\d*d\d+/.test(String(p)));
  if (i >= 0) base.parts[i] = String(base.parts[i]).replace(/^(\d*)d(\d+)/, (_, c, f) => `${(Number(c) || 1) * n}d${f}`);
  if (mode === "aaAutoFocus") base.parts.push("@mod");
  (base.options ??= {}).aaNotes = [...(base.options.aaNotes ?? []), loc(mode === "aaBurstFocus" ? "Artillery.BurstRolls" : "Artillery.AutoRolls", { d6, n })];
}

export function registerArtillery() {
  register("aaShred", async ({ target }) => {
    const doc = typeof fromUuid === "function" ? await fromUuid(target) : null;
    return shredArmor(doc?.actor ?? doc);
  });
  Hooks.on("dnd5e.preUseActivity", (activity) => onArtilleryPreUse(activity));
  Hooks.on("dnd5e.postUseActivity", (activity) => { onArtilleryUsed(activity).catch(err => console.warn(`${MODULE_ID} | artillería`, err)); });
  Hooks.on("updateToken", (doc, change, options, userId) => { if (doc?.actor?.isOwner) onArtilleryTokenMove(doc, change, options, userId).catch(() => {}); });
  Hooks.on("dnd5e.preRollAttack", (process) => onArtilleryPreAttack(process));
  Hooks.on("dnd5e.postBuildAttackRollConfig", (process, config) => { try { onArtilleryBuildAttack(process, config); } catch (err) { console.warn(`${MODULE_ID} | artillería`, err); } });
  Hooks.on("dnd5e.rollAttack", (rolls, data) => { onArtilleryAttackRolled(rolls, data).catch(err => console.warn(`${MODULE_ID} | artillería`, err)); });
}
