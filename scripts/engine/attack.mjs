/**
 * Motor de ataque: ventajas, desventajas y bonificadores de las propiedades, según el modo de ataque elegido, el
 * objetivo marcado y el atacante. Se engancha a la tirada de dnd5e, así que vale igual con o sin Midi-QOL.
 *
 * - `onPreAttack` (dnd5e.preRollAttack): impide el ataque (Difícil de manejar, Pólvora mojada).
 * - `onBuildAttack` (dnd5e.postBuildAttackRollConfig): ventaja/desventaja, bonificadores y avisos.
 * - `onAttackRolled` (dnd5e.rollAttack): apunta lo que pasó (Veloz, ataques del turno).
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { getSetting } from "../settings.mjs";
import { hasProp, propValue } from "../registry.mjs";
import { addSide, aeChange, armorOf, distance, enchantsOf, isMagicArmor, matchesCreatureType, note, shieldBonus, sideSources, targetsOf, tokenOf, touched, turnKey, wornMagic } from "./util.mjs";
import { MAGIC_ARMOR_FX } from "../data/magic-armor-fx.mjs";
import { applyOnHit, onHitProps } from "./onhit.mjs";
import { applyAimingPenalty } from "./ac.mjs";
import { contestCard } from "./cards.mjs";
import { isOilActive, llOilsOf } from "./oils.mjs";
import { coatingNote } from "./herb-coatings.mjs";
import { llBrandOf, llLoudDistance, llRelOf } from "./guns.mjs";
import { activeBrands, brandsOf } from "../brands.mjs";
import { REPEAT_SHOT } from "../forge-fx.mjs";
import { chatCard } from "../chat-card.mjs";
import { offerLucky } from "./forge-live.mjs";
import { wearOnHit } from "./armor-wear.mjs";
import { isMagicAct, magicNotes, magicAdvantage, magicAttackBonus, magicTriggers, wearsMetal } from "./magic-items.mjs";

export const isGoblin = (actor) => {
  if (!actor) return false;
  const d = actor.system?.details ?? {};
  const txt = [
    typeof d.race === "string" ? d.race : d.race?.name,
    d.type?.subtype, d.type?.custom, actor.name
  ].filter(Boolean).join(" ");
  if (/goblin/i.test(txt)) return true;
  return !!actor.items?.some?.(i => i.type === "race" && /goblin/i.test(i.name ?? ""));
};
const SMALL = ["tiny", "sm"];
const isMelee = (i) => i?.type === "weapon" && CONFIG.DND5E.weaponTypeMap?.[i.system?.type?.value] === "melee";
const usedThisTurn = new Map();
const hydraulicCount = new Map(); // uuid del arma → turno en que atacó
export const lastAttackMode = new Map(); // uuid del arma → último attackMode elegido
const knockbackTurn = new Map(); // uuid del arma → turno en que ya se avisó el retroceso
/** Impactos de armas con Dispersión (L&L) a la espera de su tirada de daño: uuid del arma → { target, ts }. */
export const scatterHits = new Map();
/** Una línea en el chat con su icono (avisos del motor). */
const postLine = (icon, text, actor, item) => ChatMessage.create?.({
  speaker: { alias: actor?.name ?? item?.name ?? "" },
  content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="${icon}"></i> ${text}</div>`
});

const subjectOf = (process) => process?.subject ?? process?.config?.subject ?? null;
const itemOf = (process) => subjectOf(process)?.item ?? null;
const actorOf = (process) => subjectOf(process)?.actor ?? itemOf(process)?.actor ?? null;
const ammoOf = (actor, config, process) => {
  const raw = config.ammunition ?? config.options?.ammunition ?? process?.ammunition ?? process?.config?.ammunition ?? null;
  if (!raw) return null;
  return typeof raw === "object" ? raw : actor?.items?.get?.(raw) ?? null;
};
const either = (item, ammo, key) => hasProp(item, key) || hasProp(ammo, key);

/** Ventaja y desventaja que da el arma en esta tirada, con sus motivos, y las desventajas por distancia que ignora. */
export function attackSides(process, options = {}) {
  const roll = process?.rolls?.[0] ?? {};
  const scratch = { parts: [], data: { ...(roll.data ?? {}) }, options: { ...(roll.options ?? {}), ...options, aaReasons: [], aaNotes: [], _aaSides: { adv: [], dis: [], ignores: [] } } };
  for (const build of sideSources) build(process, scratch, 0, { dry: true });
  return scratch.options._aaSides;
}

/** Quita del recuento de Midi-QOL una desventaja que el arma ignora («nearbyFoe», «range»). */
function dropMidiDisadvantage(tracker, source) {
  const list = tracker?.attribution?.DIS;
  if (!list?.[source] || typeof tracker.disadvantage?.restore !== "function") return false;
  delete list[source];
  tracker.legacyAttribution?.delete?.(`DIS:${source}`);
  const { count, suppressed, override } = tracker.disadvantage.get;
  tracker.disadvantage.restore({ count: Math.max(0, count - 1), suppressed, override });
  return true;
}

/**
 * dnd5e decide ventaja o desventaja antes de construir la tirada: ponerlas en `postBuild` solo dejaba el motivo escrito.
 * Aquí, en `preRollAttack`, las cuentan dnd5e, Midi-QOL (con su motivo) y AC5E, y salen marcadas en la ventana.
 */
function applyAttackSides(process) {
  const roll = process.rolls?.[0];
  if (!roll) return;
  roll.options ??= {};
  const sides = attackSides(process);
  const tracker = process.workflow?.attackRollModifierTracker ?? null;
  const dropped = sides.ignores.map(src => dropMidiDisadvantage(tracker, src)).some(Boolean);
  if (dropped && !tracker.disadvantage.isActive) { process.disadvantage = false; roll.options.disadvantage = false; }
  process._aaBase = { adv: !!(process.advantage || roll.options.advantage), dis: !!(process.disadvantage || roll.options.disadvantage) };
  process._aaSides = { adv: !!sides.adv.length, dis: !!sides.dis.length };
  if (sides.adv.length) { process.advantage = true; tracker?.advantage?.add?.(`${MODULE_ID}.adv`, sides.adv.join(", ")); }
  if (sides.dis.length) { process.disadvantage = true; tracker?.disadvantage?.add?.(`${MODULE_ID}.dis`, sides.dis.join(", ")); }
}

/** En la ventana se puede cambiar de modo o de munición: si eso cambia la ventaja del arma, se marca el botón que toca. */
function syncAttackButton(process, config, app) {
  const base = process?._aaBase, first = process?._aaSides;
  if (!app?.options || !base || !first) return;
  const sides = attackSides(process, config.options);
  const adv = !!sides.adv.length, dis = !!sides.dis.length;
  if (adv === first.adv && dis === first.dis && !process._aaButton) return;
  process._aaButton = true;
  const a = base.adv || adv, d = base.dis || dis;
  app.options.defaultButton = a === d ? "normal" : a ? "advantage" : "disadvantage";
}

/** Antes del diálogo: lo que impide atacar. Devuelve `false` para pararlo. */
export function onPreAttack(process) {
  const item = itemOf(process), actor = actorOf(process);
  if (!item || item.type !== "weapon") return;
  if (hasProp(item, "aaBlackpowder") && item.getFlag?.(MODULE_ID, "wet")) {
    ui.notifications?.warn?.(loc("Engine.Wet", { name: item.name }));
    return false;
  }
  const fbMech = item.flags?.[MODULE_ID]?.fbMeta?.mech;
  const isUnderwater = actor?.statuses?.has?.("underwater") || actor?.flags?.[MODULE_ID]?.underwater;
  const isHeavyRain = actor?.flags?.[MODULE_ID]?.heavyRain;
  if (fbMech === "matchlock" && (isUnderwater || isHeavyRain)) {
    ui.notifications?.warn?.(loc("Engine.FazMatchlockWet", { name: item.name }));
    return false;
  }
  if (fbMech === "flintlock" && isUnderwater) {
    ui.notifications?.warn?.(loc("Engine.FazFlintlockUnderwater", { name: item.name }));
    return false;
  }
  if (hasProp(item, "aaUnwieldy") && (Number(actor?.system?.abilities?.str?.value) || 0) < 24) {
    const key = turnKey();
    if (key && usedThisTurn.get(item.uuid) === key) {
      ui.notifications?.warn?.(loc("Engine.Unwieldy", { name: item.name }));
      return false;
    }
  }
  try { applyAttackSides(process); } catch (err) { console.warn(`${MODULE_ID} | ventaja del arma`, err); }
}

/**
 * Lo que defiende al objetivo: propiedades y encantamientos de su armadura y su escudo. Vale contra cualquier arma, también
 * la garra de un monstruo, así que va antes de mirar si el arma del atacante tiene algo del módulo.
 */
function targetDefences(process, config, { item, actor, tgt, tActor, ranged }) {
  if (!tActor?.items) return;
  const dis = (why) => { addSide(config, "dis", why); note(config, "aaReasons", loc("Engine.Dis", { why })); };
  const less = (n, why) => { config.parts.push(String(-n)); note(config, "aaReasons", why); };
  const worn = [...tActor.items].filter(i => i.system?.equipped);
  if (ranged && !hasProp(item, "mgc") && worn.some(i => hasProp(i, "aaArrowCatcher"))) less(2, loc("Engine.ArrowCatcher"));
  for (const ne of worn.flatMap(enchantsOf)) {
    if (ranged && ne.key === "arrowCatching") { const n = ne.tier === "rare" ? 3 : 2; less(n, loc("Engine.NyborArrowCatching", { n })); }
    if (ne.key === "foeGuard" && ne.choice) {
      const dt = actor?.system?.details?.type, ch = String(ne.choice).toLowerCase();
      if (String(dt?.value ?? "").toLowerCase() === ch || String(dt?.subtype ?? "").toLowerCase().includes(ch)) { const n = ne.tier === "rare" ? 2 : 1; less(n, loc("Engine.NyborFoeGuard", { n })); }
    }
    if (ne.key === "skirmisher") note(config, "aaNotes", loc("Engine.NyborSkirmisher"));
    if (ne.key === "displacer") dis(loc("Engine.NyborDisplacer"));
  }
  const tokens = globalThis.canvas?.tokens?.placeables ?? [];
  if (tgt && worn.some(i => isMagicArmor(i, "nyb-legion-steady-shield"))) {
    const foe = tokenOf(actor);
    const side = (tk) => (tk.document ?? tk).disposition;
    const n = Math.min(2, tokens.filter(tk => tk !== tgt && tk !== foe && tk.actor && tk.actor !== tActor && side(tk) === side(tgt)
      && !tk.actor.statuses?.has?.("incapacitated") && distance(tgt, tk) <= 5).length);
    if (n) less(n, loc("Engine.LegionShield", { n }));
  }
  const fiend = matchesCreatureType(actor, "fiend");
  if (fiend && worn.some(i => isMagicArmor(i, "fimr-scutum-burnished-steel"))) less(1, loc("Engine.BurnishedScutum"));
  if (ranged && tgt) {
    const mag = tokens.find(tk => tk !== tgt && tk.actor && tk.actor !== actor
      && [...(tk.actor.items ?? [])].some(i => i.system?.equipped && enchantsOf(i).some(e => e.key === "cursedMagnet")) && distance(tgt, tk) <= 10);
    if (mag) note(config, "aaNotes", loc("Engine.NyborCursedMagnet", { name: mag.name }));
  }
  if (["aberration", "celestial", "elemental", "fey", "fiend", "undead"].includes(String(actor?.system?.details?.type?.value ?? "").toLowerCase())
    && worn.some(i => hasProp(i, "aaProtected"))) dis(loc("Engine.Protected"));
}

/** Tras elegir el modo de ataque (diálogo o tirada rápida): ventajas, desventajas, bonificadores y avisos. */
export function onBuildAttack(process, config, _index = 0, { dry = false } = {}) {
  const item = itemOf(process), actor = actorOf(process);
  if (!item || item.type !== "weapon" || !config?.options) return;
  const subject = subjectOf(process);
  const mode = config.options.attackMode ?? process.attackMode ?? process.config?.attackMode ?? process.formData?.attackMode ?? subject?.attackMode;
  if (item?.uuid && mode && !dry) {
    const prev = lastAttackMode.get(item.uuid);
    const isDefault = mode === "oneHanded" || mode === "twoHanded" || mode === "normal";
    if (!prev?.rolled || (Date.now() - prev.ts > 30000) || !isDefault) {
      lastAttackMode.set(item.uuid, { mode, rolled: prev?.rolled ?? false, ts: Date.now() });
    }
  }
  const ammo = ammoOf(actor, config, process);
  const hasBalancedArmor = isMelee(item) && [...(actor?.items ?? [])].some(eq => eq.system?.equipped && hasProp(eq, "aaBalanced"));
  const retFlag = actor?.getFlag?.(MODULE_ID, "retribution");
  const tgt = targetsOf(process)[0] ?? null;
  const tActor = tgt?.actor ?? null;
  const ranged = ["ranged", "thrown", "thrown-offhand"].includes(mode) || item.system?.attackType === "ranged";
  if (ranged && hasProp(item, "aaWatertravel")) note(config, "aaNotes", loc("Engine.Watertravel"));
  targetDefences(process, config, { item, actor, tgt, tActor, ranged });
  // Objetos mágicos con nombre propio: bonificador contra ciertas criaturas, cobertura que ignoran, juegos de proyectiles.
  for (const b of magicAttackBonus({ item, ammo, actor, target: tActor, mode })) { config.parts.push(String(b.n)); note(config, "aaReasons", b.why); }
  const mark = magicAdvantage({ item, ammo, target: tActor });
  if (mark) { addSide(config, "adv", mark); note(config, "aaReasons", loc("Engine.Adv", { why: mark })); }
  if (!touched(item) && !touched(ammo) && !hasBalancedArmor && !retFlag) return;
  const adv = (why) => { addSide(config, "adv", why); note(config, "aaReasons", loc("Engine.Adv", { why })); };
  const dis = (why) => { addSide(config, "dis", why); note(config, "aaReasons", loc("Engine.Dis", { why })); };

  // Ventajas
  if (either(item, ammo, "aaArmorPiercing") && (Number(tActor?.system?.attributes?.ac?.value) || 0) >= 20) adv(loc("Prop.aaArmorPiercing"));
  if (hasProp(item, "aaPenetrating") && tActor && armorOf(tActor) === "armor" && tgt && distance(tokenOf(actor), tgt) <= 15) {
    adv(loc("Prop.aaPenetrating"));
  }
  if (hasProp(item, "aaAdaptable") && mode === "aaOpportunity") adv(loc("Prop.aaAdaptable"));
  if (hasProp(item, "aaSwift") && tActor) {
    const s = actor?.getFlag?.(MODULE_ID, "swift");
    if (s?.item === item.id && s?.target === tActor.uuid) adv(loc("Prop.aaSwift"));
  }
  // Piedra rúnica de represalia: ventaja en el siguiente ataque contra el tipo de criatura que te dañó.
  if (retFlag?.type && tActor && (!game?.combat || (game.combat.round ?? 0) <= (retFlag.expiresRound ?? 0))) {
    const tType = String(tActor.system?.details?.type?.value ?? "").toLowerCase() || (tActor.type === "character" ? "humanoid" : "");
    if (tType === retFlag.type) {
      adv(loc("Rune.Name.retribution"));
      config.options._aaConsumeRetribution = true;
    }
  }
  // Pincho de la empuñadura (Trampa): con ventaja.
  if (process?.subject?.id === "aaTrapSpike00000") adv(loc("Build.Act.trapSpike"));
  // Desventajas
  if (hasProp(item, "aaStrength")) {
    const need = Number(propValue(item, "aaStrength")) || 0;
    if ((Number(actor?.system?.abilities?.str?.value) || 0) < need) dis(`${loc("Prop.aaStrength")} (${loc("Engine.StrShort")} ${need})`);
  }
  if (hasProp(item, "aaStrongDraw") && (Number(actor?.system?.abilities?.str?.value) || 0) < 13) {
    dis(loc("Engine.GhStrongDrawDis"));
  }
  if (hasProp(item, "aaBulky") && tgt && distance(tokenOf(actor), tgt) <= 10) dis(loc("Prop.aaBulky"));
  if (hasProp(item, "aaGoblinFit") && !isGoblin(actor)) dis(loc("Engine.GoblinFitDis"));
  if (hasProp(item, "hvy") && getSetting("smallHeavy") && SMALL.includes(actor?.system?.traits?.size) && !item.getFlag?.(MODULE_ID, "small"))
    dis(loc("Engine.SmallHeavy"));
  else if ((item.flags?.[MODULE_ID]?.id ?? item.system?.identifier) === "enforcers-crossbow" && SMALL.includes(actor?.system?.traits?.size))
    dis(loc("Engine.SmallHeavy"));
  // Sortea escudos: ignorar el escudo es lo mismo que sumar su bonificador al ataque.
  if (hasProp(item, "aaBypass") && tActor) {
    const b = shieldBonus(tActor);
    if (b > 0) { config.parts.push(String(b)); note(config, "aaReasons", loc("Engine.Bypass", { n: b })); }
  }
  // Ágil: Fuerza o Destreza sólo a dos manos; a una mano, Fuerza.
  if (hasProp(item, "aaAgile") && mode !== "twoHanded" && config.options.ability === "dex") {
    config.options.ability = "str";
    if (config.data) config.data.mod = Number(actor?.system?.abilities?.str?.mod) || 0;
    note(config, "aaReasons", loc("Engine.AgileStr"));
  }
  // Sutil a una mano: a dos manos, Fuerza.
  if (hasProp(item, "aaOneHandFinesse") && mode === "twoHanded" && config.options.ability === "dex") {
    config.options.ability = "str";
    if (config.data) config.data.mod = Number(actor?.system?.abilities?.str?.mod) || 0;
    note(config, "aaReasons", loc("Engine.OneHandFinesseStr"));
  }
  // Pavés: media cobertura contra ataques a distancia (si no se movió más de la mitad).
  if (ranged && tActor?.items?.some?.(i => i.system?.equipped && i.flags?.[MODULE_ID]?.id === "pavise")) note(config, "aaNotes", loc("Engine.Pavise"));
  if (mode === "aaOpportunity" && actor?.items?.some?.(i => i.system?.equipped && (i.flags?.[MODULE_ID]?.id === "tower-shield" || i.system?.properties?.has?.("aaTowerShield")))) {
    note(config, "aaNotes", loc("Engine.TowerShield"));
  }
  if (item.flags?.[MODULE_ID]?.runestone?.key === "mariner") note(config, "aaNotes", loc("Engine.RuneMariner"));
  if (item.flags?.[MODULE_ID]?.runestone?.key === "warrior") note(config, "aaNotes", loc("Engine.RuneWarrior"));
  if (item.flags?.[MODULE_ID]?.runestone?.key === "fimr:precision") { config.parts.push("1"); note(config, "aaNotes", `${loc("Rune.Name.fimr:precision")} (+1)`); }
  if (hasProp(item, "aaAmbush")) {
    const round1 = game?.combat?.round === 1;
    const notActed = tActor && game?.combat?.turns?.some?.(c => c.actor?.id === tActor.id && game.combat.turns.indexOf(c) > (game.combat.turn ?? -1));
    if (round1 || notActed) adv(loc("Engine.FimrAmbush"));
  }
  if (hasProp(item, "aaMeleeUse") && ranged) {
    note(config, "aaNotes", loc("Engine.FimrMeleeUse"));
  }
  if (tActor?.effects?.some?.(e => e.flags?.[MODULE_ID]?.aspisCover)) note(config, "aaNotes", loc("Engine.AspisCover"));
  if (actor?.effects?.some?.(e => e.flags?.[MODULE_ID]?.aspisCover)) note(config, "aaNotes", loc("Engine.AspisSelf"));
  // Expanded Armoury: Mira (+1 ataque, -1 CA) y Doble carga (-2 ataque, 2 disparos)
  if (hasProp(item, "aaAiming")) {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.Aiming"));
  }
  if (hasProp(item, "aaKeenBalance")) {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.KeenBalance"));
  }
  if (hasProp(item, "aaMartialImp") && Number(propValue(item, "aaMartialImp")) >= 3) {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.MartialImpAtk"));
  }
  if (hasProp(item, "aaPathSwift") && ranged) {
    note(config, "aaNotes", loc("Engine.PathSwiftRanged"));
  }
  // Faz Bindlestick: requisito de FUE, culatas, miras, FMJ y armazón de arco/ballesta.
  const fbFlags = item.flags?.[MODULE_ID] ?? {};
  const strReq = Number(fbFlags.fbStrReq) || 0;
  const hasCrankStand = fbFlags.fbMeta?.cls === "crankGun" && actor?.items?.some?.(i => i.flags?.[MODULE_ID]?.id === "fb-crank-stand" && i.system?.equipped);
  if (strReq > 0 && !hasCrankStand && (Number(actor?.system?.abilities?.str?.value) || 0) < strReq) {
    dis(loc("Engine.FazStrReq", { n: strReq }));
  }
  const distTarget = (tgt && tokenOf(actor)) ? distance(tokenOf(actor), tgt) : null;
  const rNorm = Number(item.system?.range?.value) || 0;
  const atLong = distTarget != null && rNorm > 0 && distTarget > rNorm;
  const atClose = distTarget != null && distTarget <= 5;
  if (fbFlags.fbStock === "noStock" && atClose) {
    addSide(config, "ignores", "nearbyFoe");
    note(config, "aaNotes", loc("Engine.FazNoStockClose"));
  }
  if (fbFlags.fbStock === "noStock" && atLong) {
    config.parts.push("-3");
    note(config, "aaReasons", loc("Engine.FazStockNoLong"));
  } else if (fbFlags.fbStock === "shortStock") {
    if (atLong) { config.parts.push("-2"); note(config, "aaReasons", loc("Engine.FazStockShortLong")); }
    else if (ranged) { config.parts.push("1"); note(config, "aaReasons", loc("Engine.FazStockShortNorm")); }
  } else if (fbFlags.fbStock === "wideStock") {
    if (atClose) { config.parts.push("-2"); note(config, "aaReasons", loc("Engine.FazStockWideClose")); }
    else if (atLong) { config.parts.push("1"); note(config, "aaReasons", loc("Engine.FazStockWideLong")); }
  } else if (fbFlags.fbStock === "hydraulicStock") {
    const tk = turnKey();
    if (tk) {
      const k = `${tk}:${item.uuid}`;
      const n = hydraulicCount.get(k) ?? 0;
      if (n > 0) { config.parts.push(String(n)); note(config, "aaReasons", loc("Engine.FazStockHydraulic", { n })); }
    }
  }
  const fbAtts = Array.isArray(fbFlags.fbAttachments) ? fbFlags.fbAttachments : [];
  if (atLong && fbAtts.includes("fbScope")) { config.parts.push("2"); note(config, "aaReasons", loc("Engine.FazScope")); }
  else if (atLong && fbAtts.includes("fbTubeSight")) { config.parts.push("1"); note(config, "aaReasons", loc("Engine.FazTubeSight")); }
  if (fbAtts.includes("fbFlashHider")) note(config, "aaNotes", loc("Engine.FazFlashHider"));
  if (fbAtts.includes("fbSuppressor")) note(config, "aaNotes", loc("Engine.FazSuppressor", { n: llLoudDistance(item) }));
  if (fbAtts.includes("fbEtherealSight")) note(config, "aaNotes", loc("Engine.FazEtherealSight"));
  if (fbAtts.includes("fbEtherealEntangler") && fbFlags.fbEthereal) note(config, "aaNotes", loc("Engine.FazEtherealOn"));
  if (atLong && fbAtts.includes("fbGunLegs") && actor?.statuses?.has?.("prone")) note(config, "aaNotes", loc("Engine.FazGunLegs"));
  const csPart = item.getFlag?.(MODULE_ID, "fbCalledShot");
  if (csPart && ranged && actor?.items?.some?.(i => i.type === "feat" && (i.flags?.[MODULE_ID]?.id === "fb-feat-called-shots" || /called\s*shots|disparos\s*precisos/i.test(`${i.name ?? ""} ${i.system?.identifier ?? ""}`)))) {
    config.parts.push("-5");
    if (csPart === "torso") config.options.criticalSuccess = Math.max(1, (Number(config.options.criticalSuccess) || 20) - 1);
    note(config, "aaReasons", loc("Engine.FazCalledShot", { part: csPart }));
  }
  if (atClose && ranged && actor?.items?.some?.(i => i.type === "feat" && (i.flags?.[MODULE_ID]?.id === "fb-feat-frontliner" || /frontliner|primera\s*l[ií]nea/i.test(`${i.name ?? ""} ${i.system?.identifier ?? ""}`)))) {
    addSide(config, "ignores", "nearbyFoe");
    note(config, "aaNotes", loc("Engine.FazFrontliner"));
  }
  if (ranged && actor?.statuses?.has?.("prone") && actor?.items?.some?.(i => i.type === "feat" && (i.flags?.[MODULE_ID]?.id === "fb-feat-mud-lover" || /mud\s*lover|ground\s*hitter|cuerpo\s*a\s*tierra/i.test(`${i.name ?? ""} ${i.system?.identifier ?? ""}`)))) {
    note(config, "aaNotes", loc("Engine.FazMudLover"));
  }
  if (ammo?.flags?.[MODULE_ID]?.fbAmmo?.kind === "fmj" && tActor && armorOf(tActor) === "armor") {
    const eqArmor = [...(tActor.items ?? [])].find(i => i.type === "equipment" && i.system?.equipped && i.system?.type?.value === "heavy");
    if (eqArmor) { config.parts.push("2"); note(config, "aaReasons", loc("Engine.FazFmj")); }
  }
  if ((fbFlags.fbBody === "mithral" || fbFlags.fbBody === "mechanusCopper") && fbFlags.book !== "fazBindlestick" && !hasProp(item, "aaBlackpowder")) {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.FazBowAtk"));
  }
  const herbNote = coatingNote(item, ammo);
  if (herbNote) note(config, "aaNotes", herbNote);
  const coatedOil = item.flags?.[MODULE_ID]?.coatedOil ?? ammo?.flags?.[MODULE_ID]?.coatedOil;
  if (coatedOil && isOilActive(coatedOil)) {
    note(config, "aaNotes", loc("Engine.CoatedOil", { name: coatedOil.name }));
    const tType = String(tActor?.system?.details?.type?.value ?? "").toLowerCase();
    const tAll = `${tType} ${tActor?.system?.details?.type?.subtype ?? ""} ${tActor?.system?.details?.type?.custom ?? ""}`.toLowerCase();
    if (coatedOil.baseKey === "slaying" && coatedOil.slayBonus) {
      const matches = !tActor || !coatedOil.creature || tAll.includes(String(coatedOil.creature).toLowerCase());
      if (matches) {
        config.parts.push(String(coatedOil.slayBonus));
        note(config, "aaReasons", `${coatedOil.name} (+${coatedOil.slayBonus})`);
      }
    }
    if (coatedOil.baseKey === "executioner" && coatedOil.critBonus && tActor) {
      if (tType === "humanoid") {
        const cur = Number(config.options.criticalSuccess) || 20;
        config.options.criticalSuccess = Math.max(1, cur - coatedOil.critBonus);
        note(config, "aaReasons", `${coatedOil.name} (${config.options.criticalSuccess}–20)`);
      }
    }
  }
  // «Por estar a 5 pies de una criatura hostil»: da igual a qué distancia esté el objetivo.
  if (hasProp(item, "aaPointBlank") && ranged) addSide(config, "ignores", "nearbyFoe");
  if (hasProp(item, "aaPointBlank") && ranged && tgt && distance(tokenOf(actor), tgt) <= 5) {
    note(config, "aaReasons", loc("Engine.PointBlank"));
  }
  if (hasProp(item, "aaCloseQuarters") && ranged && tgt && distance(tokenOf(actor), tgt) <= 5) {
    addSide(config, "ignores", "nearbyFoe");
    note(config, "aaReasons", loc("Engine.CloseQuarters"));
  }
  const _aaAmmoId = ammo?.flags?.[MODULE_ID]?.id ?? ammo?.system?.identifier;
  const _aaBaseAmmo = _aaAmmoId?.endsWith?.("-bolts") ? _aaAmmoId.replace(/-bolts$/, "-arrows") : _aaAmmoId;
  if (_aaBaseAmmo === "armor-piercing-arrows") {
    config.parts.push("2");
    note(config, "aaReasons", loc("Engine.ArmorPiercingArrows"));
  }
  if (_aaBaseAmmo === "seeker-arrows") {
    config.parts.push("10");
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.min(cur, 18);
    note(config, "aaReasons", loc("Engine.SeekerArrows"));
  }
  if (_aaAmmoId === "arbalest-punch-bolts") {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.ArbalestPunchBolts"));
  }
  if (_aaAmmoId === "arbalest-whistler-bolts") {
    note(config, "aaReasons", loc("Engine.ArbalestWhistlerBolts"));
  }
  if ((item.flags?.[MODULE_ID]?.id ?? item.system?.identifier) === "quickshot-crossbow" && process?.subject?.id === "aaRepeater000000") {
    dis(loc("Engine.QuickshotDis"));
  }
  if (process?.subject?.id === "aaClockworkChg00") {
    config.parts.push("-7");
    note(config, "aaReasons", loc("Engine.ClockworkCharged"));
  }
  if (hasProp(item, "aaTrueFlight")) {
    if (ranged && tgt && item.system?.range?.value && distance(tokenOf(actor), tgt) > item.system.range.value) {
      addSide(config, "ignores", "range");
    }
    note(config, "aaNotes", loc("Engine.TrueFlight"));
  }
  if ((item.flags?.[MODULE_ID]?.id ?? item.system?.identifier) === "heavy-draw-bow") {
    const strMod = Number(actor?.system?.abilities?.str?.mod) || 0;
    if (strMod !== 0) config.parts.push("@abilities.str.mod");
    note(config, "aaReasons", loc("Engine.HeavyDrawBow", { n: strMod >= 0 ? `+${strMod}` : String(strMod) }));
  }
  if (hasProp(item, "aaLethal")) {
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.max(1, Math.min(cur - 1, 19));
    note(config, "aaReasons", loc("Engine.Lethal", { n: config.options.criticalSuccess }));
  }
  if (hasProp(item, "aaTamahagane")) {
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.min(cur, 19);
    note(config, "aaReasons", loc("Engine.Tamahagane", { n: config.options.criticalSuccess }));
  }
  if (hasProp(item, "aaSeeker") || hasProp(ammo, "aaSeeker")) {
    config.parts.push("1");
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.min(cur, 19);
    note(config, "aaReasons", loc("Engine.SeekerRune", { n: config.options.criticalSuccess }));
  }
  if (hasProp(item, "aaCurvedLimbs")) {
    note(config, "aaNotes", loc("Engine.CurvedLimbs"));
  }
  if (hasProp(item, "aaWhisperString")) {
    note(config, "aaNotes", loc("Engine.WhisperString"));
  }
  if (hasProp(item, "aaGlassSteel")) note(config, "aaNotes", loc("Engine.GlassSteel"));
  if (hasProp(item, "aaAmbush")) note(config, "aaNotes", loc("Engine.Ambush"));
  if (hasProp(item, "aaSarishanSteel") && matchesCreatureType(tActor, "fiend")) {
    note(config, "aaNotes", loc("Engine.SarishanWeapon"));
  }
  if (hasProp(item, "aaTemperedSarishan") && matchesCreatureType(tActor, "fiend")) {
    note(config, "aaNotes", loc("Engine.TemperedSarishan"));
  }
  // Materials of the Realms
  const MOTR_PLUS1 = [
    "aaAbyssalBloodiron", "aaArandur", "aaBaatorianSteel", "aaBloodGlass", "aaBloodMetal",
    "aaCalomel", "aaCrysteel", "aaDlarun", "aaFeverIron", "aaFlametouched", "aaGreenStarmetal",
    "aaKheferu", "aaOrichalcum", "aaPandemicSilver", "aaRimefireIce", "aaSerren",
    "aaSolarianTruesteel", "aaStygianIce", "aaZardazik", "aaBluewood", "aaDuskwood"
  ];
  const motrP1 = MOTR_PLUS1.find(k => either(item, ammo, k));
  if (motrP1) {
    config.parts.push("1");
    note(config, "aaReasons", `${loc(`Prop.${motrP1}`)} (+1)`);
  }
  const motrP3 = ["aaGithsilver", "aaThinaun"].find(k => hasProp(item, k));
  if (motrP3) {
    config.parts.push("3");
    note(config, "aaReasons", `${loc(`Prop.${motrP3}`)} (+3)`);
  }
  if (hasProp(item, "aaGehennanMorghuth")) {
    config.parts.push("-1");
    note(config, "aaReasons", `${loc("Prop.aaGehennanMorghuth")} (-1)`);
  }
  if (either(item, ammo, "aaAbyssalBloodiron") || hasProp(item, "aaGreenStarmetal") || (hasProp(item, "aaKheferu") && matchesCreatureType(tActor, "elemental"))) {
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.min(cur, 19);
    note(config, "aaReasons", loc("Engine.MotrCrit19", { n: config.options.criticalSuccess }));
  }
  if (either(item, ammo, "aaSerren") && tActor && (matchesCreatureType(tActor, "undead") || /ghost|specter|wraith|banshee|shadow|ethereal|incorporeal|espectro|fantasma/i.test(`${tActor.name ?? ""} ${tActor.system?.details?.type?.subtype ?? ""}`))) {
    adv(loc("Prop.aaSerren"));
  }
  if (hasProp(item, "aaPearlsteel")) note(config, "aaNotes", loc("Engine.Pearlsteel"));
  if (hasProp(item, "aaDensewood")) note(config, "aaNotes", loc("Engine.Densewood"));
  if (tActor?.items?.some?.(i => i.system?.equipped && hasProp(i, "aaBronzewood"))) note(config, "aaNotes", loc("Engine.BronzewoodTarget"));
  if (either(item, ammo, "aaBloodGlass") || either(item, ammo, "aaCrysteel")) note(config, "aaNotes", loc("Engine.FragileThunder"));
  if (hasProp(item, "aaAzurite")) {
    const hasMagicBarrier = tActor?.effects?.some?.(e => !e.disabled && /mage armor|armadura de mago|shield|escudo arcano/i.test(e.name ?? ""));
    note(config, hasMagicBarrier ? "aaReasons" : "aaNotes", loc(hasMagicBarrier ? "Engine.AzuritePenetrate" : "Engine.AzuriteWeapon"));
  }
  if (hasProp(item, "aaCompositeDraw") && (Number(actor?.system?.abilities?.str?.value) || 0) < 13) {
    dis(loc("Engine.CompositeDraw"));
  }
  if (hasProp(item, "aaPrecise")) {
    const t = Math.min(3, Math.max(1, Number(propValue(item, "aaPrecise")) || 1));
    config.parts.push(String(t));
    note(config, "aaReasons", loc("Engine.Precise", { n: t }));
  }
  const nybor = Array.isArray(item.flags?.[MODULE_ID]?.nybor) ? item.flags[MODULE_ID].nybor : [];
  const nybKeen = nybor.find(e => e.key === "keen");
  const itemNybId = item.flags?.[MODULE_ID]?.id ?? item.system?.identifier;
  if (nybKeen || itemNybId === "nyb-keen-flail-luck") {
    const thr = nybKeen?.tier === "rare" ? 18 : 19;
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.min(cur, thr);
    note(config, "aaReasons", loc("Engine.NyborKeen", { n: config.options.criticalSuccess }));
  }
  if (nybor.some(e => e.key === "ambushing") || itemNybId === "nyb-whisper") note(config, "aaNotes", loc("Engine.NyborAmbushing"));
  if (nybor.some(e => e.key === "answering") || itemNybId === "nyb-grudgebearer") note(config, "aaNotes", loc("Engine.NyborAnswering"));
  if (itemNybId === "nyb-nybor") note(config, "aaNotes", loc("Engine.NyborArcaneIgnore"));
  if (nybor.some(e => e.key === "loyal")) note(config, "aaNotes", loc("Engine.NyborLoyal"));
  const arcane = Array.isArray(item.flags?.[MODULE_ID]?.arcane) ? item.flags[MODULE_ID].arcane : [];
  if (arcane.some(e => e.key === "improvedCritical")) {
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.min(cur, 19);
    note(config, "aaReasons", loc("Engine.ImprovedCritical", { n: config.options.criticalSuccess }));
  }
  if (arcane.some(e => e.key === "weaponFocus")) {
    const sc = actor?.system?.attributes?.spellcasting;
    const scMod = sc ? (Number(actor?.system?.abilities?.[sc]?.mod) || 0) : null;
    const curAb = config.options.ability || (item.system?.properties?.has?.("fin") ? "dex" : "str");
    const curMod = Number(actor?.system?.abilities?.[curAb]?.mod) || 0;
    if (sc && scMod > curMod) {
      config.options.ability = sc;
      if (config.data) config.data.mod = scMod;
      note(config, "aaReasons", loc("Engine.WeaponFocus", { ab: sc.toUpperCase() }));
    }
  }
  if (hasProp(item, "aaDoubleDecked") && mode === "aaDoubleDecked") {
    config.parts.push("-2");
    note(config, "aaReasons", loc("Engine.DoubleDecked"));
  }
  if (hasProp(item, "aaHeated")) note(config, "aaNotes", loc("Engine.Heated"));
  if (hasProp(item, "aaFrozen")) note(config, "aaNotes", loc("Engine.Frozen"));
  // Palas curvas: la cobertura media (+2) y la de tres cuartos (+5) cuentan la mitad, redondeando arriba (+1, +3).
  if (hasProp(item, "aaCurvedLimbs") && tActor) {
    const st = tActor.statuses ?? new Set();
    const back = st.has("coverThreeQuarters") ? 2 : st.has("coverHalf") ? 1 : 0;
    if (back) { config.parts.push(String(back)); note(config, "aaReasons", loc("Engine.CurvedLimbs", { n: back })); }
  }
  // Avisos
  if (hasProp(item, "aaBrawler")) note(config, "aaNotes", loc("Engine.Brawler"));
  if (hasProp(item, "aaCovert")) note(config, "aaNotes", loc("Engine.Covert"));
  if (hasProp(item, "aaPointBlank")) note(config, "aaNotes", loc("Engine.PointBlank"));
  const ammoId = ammo?.flags?.[MODULE_ID]?.baseId ?? ammo?.flags?.[MODULE_ID]?.id ?? ammo?.system?.identifier;
  if (ammoId === "piercing-bolt" && armorOf(tActor) === "armor") {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.PiercingBolt"));
  }
  if (ammoId === "precision-bolt") {
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.max(1, cur - 1);
    note(config, "aaReasons", loc("Engine.PrecisionBolt", { n: config.options.criticalSuccess }));
  }
  if (ammoId === "bodkin-arrows" && armorOf(tActor) === "armor") {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.BodkinArrows"));
  }
  if (ammoId === "shadow-ammo") note(config, "aaNotes", loc("Engine.ShadowAmmo"));
  if (ammoId === "berserk-dart") note(config, "aaNotes", loc("Engine.BerserkDart"));
  if (ammoId === "sleep-dart") note(config, "aaNotes", loc("Engine.SleepDart"));
  if (hasProp(ammo, "aaUnwieldyAmmo")) {
    config.parts.push("-2");
    note(config, "aaReasons", loc("Engine.UnwieldyAmmo"));
  }
  if (hasProp(ammo, "aaHeavyAmmo") && item.system?.range?.value) {
    const rShort = Math.floor(Number(item.system.range.value) * 0.8);
    const rLong = item.system.range.long ? Math.floor(Number(item.system.range.long) * 0.8) : null;
    if (ranged && tgt && distance(tokenOf(actor), tgt) > rShort) dis(loc("Engine.HeavyAmmoRange"));
    note(config, "aaNotes", loc("Engine.HeavyAmmo", { short: rShort, long: rLong ?? rShort }));
  }
  if (hasProp(ammo, "aaImpact")) note(config, "aaNotes", loc("Engine.ImpactAmmo"));
  if ((ammoId === "gh-arrow-ranging" || ammoId === "gh-bullet-ranging") && item.system?.range?.value) {
    const rShort = Math.floor(Number(item.system.range.value) * 1.5);
    const rLong = item.system.range.long ? Math.floor(Number(item.system.range.long) * 1.5) : null;
    note(config, "aaNotes", loc("Engine.GhRangingAmmo", { short: rShort, long: rLong ?? rShort }));
  }
  if (ammoId === "backbiting-ammo") note(config, "aaNotes", loc("Engine.BackbitingAmmo"));
  if (ammoId === "hemmorhaging-ammo") {
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.min(cur, 19);
    note(config, "aaReasons", loc("Engine.HemmorhagingAmmo"));
  }
  if (ammoId === "shock-ammo" && tActor && wearsMetal(tActor)) adv(loc("Engine.ShockAmmo"));
  if (ammoId === "dragontooth-ammo" && matchesCreatureType(tActor, "dragon")) {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.DragontoothDragon"));
  }
  if (ammoId === "rusting-ammo" && matchesCreatureType(tActor, "construct")) {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.RustingConstruct"));
  }
  if (ammoId === "splashshot" && matchesCreatureType(tActor, "elemental")) {
    config.parts.push("1");
    note(config, "aaReasons", loc("Engine.SplashshotElemental"));
  }
  if (ammoId === "hasted-ammo") note(config, "aaNotes", loc("Engine.HastedAmmo"));
  const atkOnly = Number(ammo?.flags?.[MODULE_ID]?.attackOnlyBonus) || 0;
  if (atkOnly) {
    config.parts.push(String(atkOnly));
    note(config, "aaReasons", loc("Engine.AttackOnlyAmmo", { name: ammo.name, n: atkOnly }));
  }
  if (ammoId === "curving-ammo") note(config, "aaNotes", loc("Engine.CurvingAmmo"));
  if (ammoId === "twinshot") note(config, "aaNotes", loc("Engine.Twinshot"));
  if (hasProp(item, "aaBlackpowder")) note(config, "aaNotes", loc("Engine.Blackpowder"));
  if (hasProp(item, "aaVerticalGrip")) note(config, "aaNotes", loc("Engine.VerticalGrip"));
  if (hasProp(item, "aaBipod")) note(config, "aaNotes", loc("Engine.Bipod"));
  if (hasProp(item, "aaLightFrame")) note(config, "aaNotes", loc("Engine.LightFrame"));
  const brands = activeBrands(item, actor);
  const allBrands = brandsOf(item);
  if (allBrands.length > brands.length) {
    note(config, "aaNotes", loc("Brand.DormantNote"));
  }
  if (brands.some(b => b.key === "magicalPlus1")) {
    config.parts.push("1");
    note(config, "aaReasons", loc("Brand.Name.magicalPlus1"));
  }
  if (brands.some(b => b.key === "consistentStrike") && tActor) {
    const cs = actor?.getFlag?.(MODULE_ID, "consistentBrand");
    if (cs?.item === item.id && cs?.target === tActor.uuid && Number(cs.hits) > 0) {
      const bonus = Math.min(3, Number(cs.hits));
      config.parts.push(String(bonus));
      note(config, "aaReasons", `${loc("Brand.Name.consistentStrike")} (+${bonus})`);
    }
  }
  if (brands.some(b => b.key === "keen")) {
    const cur = Number(config.options.criticalSuccess) || 20;
    config.options.criticalSuccess = Math.min(cur, 18);
    note(config, "aaReasons", `${loc("Brand.Name.keen")} (18–20)`);
  }
  if (brands.some(b => b.key === "frugal")) note(config, "aaNotes", loc("Engine.BrandFrugal"));
  if (brands.some(b => b.key === "returning")) note(config, "aaNotes", loc("Engine.BrandReturning"));
  if (brands.some(b => b.key === "penetrating")) note(config, "aaNotes", loc("Engine.BrandPenetrating"));
  if (brands.some(b => b.key === "splitProjectile")) note(config, "aaNotes", loc("Engine.BrandSplit"));
  if (brands.some(b => b.key === "tethering")) note(config, "aaNotes", loc("Engine.BrandTethering"));
  if (hasProp(item, "aaPunting")) note(config, "aaNotes", loc("Engine.Punting"));
  if (hasProp(item, "aaRifling")) note(config, "aaNotes", loc("Engine.Rifling"));
  if (hasProp(item, "aaBurstFire")) note(config, "aaNotes", loc("Engine.BurstFire"));
  if (hasProp(item, "aaAutomatic")) note(config, "aaNotes", loc("Engine.Automatic"));
  if (hasProp(item, "aaMultiShot")) note(config, "aaNotes", loc("Engine.MultiShot"));
  if (hasProp(item, "aaLongLoad")) note(config, "aaNotes", loc("Engine.LongLoad", { n: propValue(item, "aaLongLoad") || 1 }));

  // Locked & Loaded: Fiabilidad, Marcas de fabricante, Mods y Aceites de arma de fuego
  const llRel = llRelOf(item);
  const llBr = llBrandOf(item);
  if (llRel > 0 && llRel <= 2 && llBr !== "shootersStock" && !hasProp(item, "aaModMasterworkBuild")) {
    dis(loc("Guns.LLLowRelDisadv"));
    const normR = Number(item.system?.range?.value);
    if (ranged && tgt && normR > 0 && distance(tokenOf(actor), tgt) > normR) {
      note(config, "aaReasons", loc("Guns.LLLowRelMiss"));
    }
  }
  const llNotProf = item.system?.proficient === 0 || (item.system?.proficient == null && item.system?.prof && Number(item.system.prof.multiplier) === 0);
  if (llBr === "harrionArms" && llNotProf) {
    config.parts.push("2");
    note(config, "aaReasons", "Harrion Arms (+2)");
  }
  if (llBr === "bigBrain") note(config, "aaNotes", loc("Engine.LLBrandBigBrain"));
  if (llBr === "whisper") note(config, "aaNotes", loc("Engine.LLBrandWhisper"));
  if (llBr === "hunterKiller") note(config, "aaNotes", loc("Engine.LLBrandHunterKiller"));
  if (llBr === "progressCo") note(config, "aaNotes", loc("Engine.LLBrandProgress"));
  const arBonus = hasProp(item, "aaModArcaneReceiver3") ? 3 : hasProp(item, "aaModArcaneReceiver2") ? 2 : hasProp(item, "aaModArcaneReceiver1") ? 1 : 0;
  if (arBonus) {
    config.parts.push(String(arBonus));
    note(config, "aaReasons", `${loc(`Prop.aaModArcaneReceiver${arBonus}`)} (+${arBonus})`);
  }
  if (hasProp(item, "aaModTechScope")) {
    if (ranged && atLong) addSide(config, "ignores", "range");
    note(config, "aaNotes", loc("Engine.LLModTechScope"));
  }
  if (hasProp(item, "aaModSeekerScope")) {
    // La cobertura sube la CA del objetivo: ignorarla es sumar lo mismo a la tirada.
    const cover = !ranged ? 0 : tActor?.statuses?.has?.("coverThreeQuarters") ? 5 : tActor?.statuses?.has?.("coverHalf") ? 2 : 0;
    if (cover) { config.parts.push(String(cover)); note(config, "aaReasons", `${loc("Prop.aaModSeekerScope")} (+${cover})`); }
    else note(config, "aaNotes", loc("Engine.LLModSeeker"));
  }
  if (hasProp(item, "aaModDevilScope")) note(config, "aaNotes", loc("Engine.LLModDevil"));
  if (hasProp(item, "aaModBipodLL")) {
    if (ranged && actor?.statuses?.has?.("prone")) {
      config.parts.push("2");
      note(config, "aaReasons", `${loc("Prop.aaModBipodLL")} (+2)`);
    } else {
      note(config, "aaNotes", loc("Engine.LLModBipod"));
    }
  }
  if (hasProp(item, "aaModSuppressor")) note(config, "aaNotes", loc("Engine.LLModSuppressor"));
  for (const lo of llOilsOf(item)) {
    note(config, "aaNotes", loc("Engine.CoatedOil", { name: lo.name }));
    if (lo.bonus) {
      config.parts.push(String(lo.bonus));
      note(config, "aaReasons", `${lo.name} (+${lo.bonus})`);
    }
    if (lo.baseKey === "ricochet") note(config, "aaNotes", loc("Engine.LLOilRicochet"));
    if (lo.baseKey === "silence") note(config, "aaNotes", loc("Engine.LLOilSilence"));
  }
  if (actor?.items?.some?.(i => i.flags?.[MODULE_ID]?.id === "ll-duergar-gunner-hat" && i.system?.equipped && i.system?.attuned)) {
    note(config, "aaNotes", loc("Engine.LLDuergarHat"));
  }

  if (either(item, ammo, "aaSwitching")) note(config, "aaNotes", loc("Engine.Switching"));
  if (hasProp(item, "aaKnockback")) note(config, "aaNotes", loc("Engine.Knockback", { ft: 5 * (Number(propValue(item, "aaKnockback")) || 1) }));
  if ((hasBalancedArmor || (hasProp(item, "aaBalanced") && isMelee(item))) && actor) {
    const strV = Number(actor.system?.abilities?.str?.value) || 10;
    const dexV = Number(actor.system?.abilities?.dex?.value) || 10;
    const strM = Number(actor.system?.abilities?.str?.mod) || 0;
    const dexM = Number(actor.system?.abilities?.dex?.mod) || 0;
    if (Math.abs(strV - dexV) <= 4 && dexM > strM && (config.options.ability ?? "str") !== "dex") {
      config.options.ability = "dex";
      if (config.data) config.data.mod = dexM;
      note(config, "aaReasons", loc("Engine.Balanced"));
    }
  }
  if ((mode === "aaSplit" || subject?.id === "aaSplitOffhand00") && hasProp(item, "aaSplit")) note(config, "aaNotes", loc("Engine.SplitNoReach"));
}
sideSources.unshift(onBuildAttack);

/** Tras tirar: Veloz (fallo contra ese objetivo) y los ataques de este turno. */
export async function onAttackRolled(rolls, data = {}) {
  const subject = data?.subject ?? data?.config?.subject ?? null;
  const item = subject?.item ?? data?.item ?? null, actor = subject?.actor ?? item?.actor ?? null;
  if (!item || item.type !== "weapon") return;
  if (hasProp(item, "aaUnwieldy")) { const key = turnKey(); if (key) usedThisTurn.set(item.uuid, key); }
  if (item.flags?.[MODULE_ID]?.fbStock === "hydraulicStock") {
    const tk = turnKey();
    if (tk) { const k = `${tk}:${item.uuid}`; hydraulicCount.set(k, (hydraulicCount.get(k) ?? 0) + 1); }
  }
  const roll = rolls?.[0];
  const actId = subject?.id;
  const flagMode = actId ? item?.getFlag?.("dnd5e", `last.${actId}.attackMode`) : null;
  const rolledMode = roll?.options?.attackMode ?? subject?.attackMode ?? data?.attackMode ?? flagMode ?? null;
  if (item?.uuid && rolledMode) lastAttackMode.set(item.uuid, { mode: rolledMode, rolled: true, ts: Date.now() });
  if (roll?.options?._aaConsumeRetribution && actor?.isOwner) actor.unsetFlag?.(MODULE_ID, "retribution")?.catch?.(() => {});
  if (activeBrands(item, actor).some(b => b.key === "frugal") && actor?.isOwner && globalThis.Roll) {
    try {
      const fRoll = await new Roll("1d20").evaluate();
      const saved = (fRoll?.total ?? 0) >= 11;
      ChatMessage.create?.({
        speaker: { alias: actor?.name ?? item.name },
        content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-recycle"></i> ${loc(saved ? "Engine.BrandFrugalSave" : "Engine.BrandFrugalSpend", { roll: fRoll.total, name: item.name })}</div>`
      });
    } catch { /* sin Roll */ }
  }
  if (hasProp(item, "aaAiming") && actor?.isOwner) {
    applyAimingPenalty(actor, item).catch(err => console.warn(`${MODULE_ID} | mira-ca`, err));
  }
  if (roll?.isFumble && (hasProp(item, "aaHeated") || hasProp(item, "aaFrozen"))) {
    const key = hasProp(item, "aaHeated") ? "Engine.HeatedFumble" : "Engine.FrozenFumble";
    ChatMessage.create?.({
      speaker: { alias: actor?.name ?? item.name },
      content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-triangle-exclamation"></i> ${loc(key, { name: item.name })}</div>`
    });
  }
  // Retroceso (N): tras atacar, el arma te empuja N × 5 pies hacia atrás (una vez por turno: es por la acción de Ataque).
  if (roll && hasProp(item, "aaKnockback")) {
    const key = turnKey() ?? `t${Date.now()}`;
    if (knockbackTurn.get(item.uuid) !== key) {
      knockbackTurn.set(item.uuid, key);
      const ft = 5 * Math.max(1, Number(propValue(item, "aaKnockback")) || 1);
      postLine("fa-solid fa-person-walking-arrow-loop-left", loc("Engine.Knockback", { prop: loc("Prop.aaKnockback"), weapon: item.name, name: actor?.name ?? "—", ft }), actor, item);
    }
  }
  const tgtRef = targetsOf(data)[0] ?? null;
  const tActor = tgtRef?.actor;
  if (!roll || !tActor) return;
  // Desarmar y Arrastrar: tarjeta con la tirada enfrentada.
  if (subject?.id === "aaDisarm00000000" || subject?.id === "aaDrag0000000000")
    return contestCard(subject.id === "aaDisarm00000000" ? "disarm" : "drag", actor, tActor, roll.total, subject.item);
  const ac = Number(tActor?.system?.attributes?.ac?.value);
  if (!Number.isFinite(ac)) return;
  const hit = !roll.isFumble && (roll.isCritical || roll.total >= ac);
  // Dispersión (L&L): al impactar dentro del alcance normal, el daño que se tire salpica (ver onDamageRolled).
  if (hasProp(item, "aaLLScatter")) {
    const d = distance(tokenOf(actor), tgtRef?.object ?? tgtRef);
    const normal = Number(item.system?.range?.value) || 0;
    if (hit && (!Number.isFinite(d) || !normal || d <= normal)) scatterHits.set(item.uuid, { target: tActor.name, ts: Date.now() });
    else scatterHits.delete(item.uuid);
  }
  const isMeleeAtk = subject?.type === "attack" && subject?.attack?.type?.value !== "ranged" && item.system?.type?.value !== "simpleR" && item.system?.type?.value !== "martialR" && !["ranged", "thrown", "thrown-offhand"].includes(rolledMode);
  if (!hit && isMeleeAtk && (ac - roll.total) >= 5) {
    const jArmor = (tActor.items?.contents ?? [...(tActor.items ?? [])]).find(i => i.system?.equipped && hasProp(i, "aaJarring"));
    if (jArmor) {
      const dc = 10 + (Number(tActor.system?.attributes?.prof) || 0);
      const stun = (ac - roll.total) >= 10;
      ChatMessage.create?.({
        speaker: { alias: tActor.name ?? jArmor.name },
        content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-burst"></i> ${loc(stun ? "Engine.JarringStun" : "Engine.JarringSave", { armor: jArmor.name, attacker: actor?.name ?? "Atacante", dc })}</div>`
      });
    }
  }
  const arcane = Array.isArray(item.flags?.[MODULE_ID]?.arcane) ? item.flags[MODULE_ID].arcane : [];
  if (!roll.isFumble && !roll.isCritical && roll.total >= ac + 10 && arcane.some(e => e.key === "improvedCritical")) {
    ChatMessage.create?.({
      speaker: { alias: actor?.name ?? item.name },
      content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-burst"></i> ${loc("Engine.ImprovedCriticalAc10", { name: item.name })}</div>`
    });
  }
  const actB = activeBrands(item, actor);
  if (!hit && (actB.some(b => b.key === "redirectGreater") || actB.some(b => b.key === "redirectLesser"))) {
    const rKey = actB.some(b => b.key === "redirectGreater") ? "Engine.BrandRedirectGreater" : "Engine.BrandRedirectLesser";
    ChatMessage.create?.({
      speaker: { alias: actor?.name ?? item.name },
      content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-arrows-turn-to-dots"></i> ${loc(rKey, { name: item.name })}</div>`
    });
  }
  if (activeBrands(item, actor).some(b => b.key === "consistentStrike") && actor?.isOwner) {
    const cs = actor.getFlag(MODULE_ID, "consistentBrand");
    if (hit) {
      const nextHits = cs?.item === item.id && cs?.target === tActor.uuid ? Math.min(3, (Number(cs.hits) || 0) + 1) : 1;
      await actor.setFlag(MODULE_ID, "consistentBrand", { item: item.id, target: tActor.uuid, hits: nextHits });
    } else if (cs) {
      await actor.setFlag(MODULE_ID, "consistentBrand", null);
    }
  }
  // Fallar estando oculto no te delata: Sigilosa, Cuerda silenciosa y, más allá de 30 pies, el Supresor.
  const quietMiss = hasProp(item, "aaCovert") || hasProp(item, "aaWhisperString")
    || (hasProp(item, "aaModSuppressor") && (() => { const d = distance(tokenOf(actor), tgtRef?.object ?? tgtRef); return Number.isFinite(d) && d > 30; })());
  if (!hit && actor?.isOwner && quietMiss && (actor?.statuses?.has?.("hidden") || actor?.statuses?.has?.("invisible") || actor?.statuses?.has?.("stealth"))) {
    ChatMessage.create?.({
      speaker: { alias: actor?.name ?? item.name },
      content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-eye-slash"></i> ${loc("Engine.CovertMiss", { name: actor?.name ?? item.name })}</div>`
    });
  }
  // Grim Hollow: Retornante (par en el d20 natural → regresa; impar → no regresa).
  if (hasProp(item, "aaReturning") && actor?.isOwner) {
    const d20 = roll?.dice?.[0]?.total;
    if (Number.isFinite(d20)) {
      const returns = d20 % 2 === 0;
      const msgKey = returns ? "Engine.GhReturningEven" : "Engine.GhReturningOdd";
      ChatMessage.create?.({
        speaker: { alias: actor?.name ?? item.name },
        content: `<div class="aa-chat-card" style="padding:6px 10px;"><i class="fa-solid fa-rotate-left"></i> ${loc(msgKey, { item: item.name, d20 })}</div>`
      });
    }
  }
  if (hasProp(item, "aaSwift") && actor?.isOwner) {
    if (!hit) await actor.setFlag(MODULE_ID, "swift", { item: item.id, target: tActor.uuid });
    else if (actor.getFlag(MODULE_ID, "swift")) await actor.setFlag(MODULE_ID, "swift", null);
  }
  // Encantamientos que hacen algo al impactar.
  const ammoIdRolled = roll.options?.ammunition ?? data?.ammunition ?? data?.subject?.ammunition;
  const ammo = typeof ammoIdRolled === "object" ? ammoIdRolled : (ammoIdRolled ? actor?.items?.get?.(ammoIdRolled) : null);
  const props = onHitProps(item, ammo);
  if (hit && props.length) await applyOnHit(tActor, props, actor);
  if (hit && hasProp(item, "aaFlanged") && !isMagicAct(item, subject)) await wearOnHit(tActor, "dent");
  if (!hit && subject?.type === "attack") await offerLucky({ item, actor, target: tActor, act: subject, roll });
  if (hit && subject?.type === "attack" && !isMagicAct(item, subject)) {
    const natural = Number(roll.dice?.[0]?.total ?? roll.d20?.total);
    const ctx = { item, ammo, actor, target: tActor, mode: rolledMode };
    if (natural === 20) await magicTriggers("20", ctx);
    if (roll.isCritical) await magicTriggers("crit", ctx);
  }
  // Repetidora: tras un crítico sale otro virote. El segundo disparo no encadena más.
  if (hit && roll.isCritical && hasProp(item, "aaRepeatingMod") && subject?.id !== REPEAT_SHOT && actor?.isOwner) ChatMessage.create?.({
    speaker: { alias: actor.name },
    content: chatCard({ img: item.img, title: loc("Prop.aaRepeatingMod"), subtitle: item.name, body: `<p>${loc("Engine.RepeatShot", { target: tActor.name })}</p>`,
      buttons: [{ action: "aa-magic-act", icon: "fa-solid fa-crosshairs", label: loc("Build.Act.aaRepeatingMod"), data: { item: item.uuid, act: REPEAT_SHOT, target: tActor.uuid } }] })
  });
}

/** Marca (o seca) un arma de pólvora mojada. */
export function setWet(item, wet = true, { force = false } = {}) {
  if (wet && !force) {
    if (llBrandOf(item) === "hunterKiller" || llOilsOf(item).some(o => ["waterproofing", "supremeProofing"].includes(o.baseKey))) return false;
    const hasCase = (item?.actor?.items ?? []).some(i => i.flags?.[MODULE_ID]?.id === "waterproof-case" && Number(i.system?.quantity ?? 1) > 0);
    if (hasCase) return false;
  }
  return item.setFlag(MODULE_ID, "wet", !!wet);
}

/** El ataque fallido se va a repetir: no cuenta como el del turno. */
export const forgetAttack = (item) => usedThisTurn.delete(item?.uuid);
/** ¿Ya atacó con esta arma difícil de manejar en el turno actual del combate? */
export const unwieldyUsed = (item) => { const key = turnKey(); return !!key && usedThisTurn.get(item?.uuid) === key; };

/** Acolchada: se duerme bien con ella puesta, así que un descanso largo devuelve un Dado de Golpe más. */
export async function comfortableRest(actor, result) {
  if (!result?.longRest || ![...(actor?.items ?? [])].some(i => i.system?.equipped && hasProp(i, "aaComfortable"))) return false;
  const spent = [...actor.items].filter(i => i.type === "class" && Number(i.system?.hd?.spent) > 0)
    .sort((a, b) => (parseInt(String(b.system.hd.denomination).slice(1)) || 0) - (parseInt(String(a.system.hd.denomination).slice(1)) || 0))[0];
  if (!spent) return false;
  await spent.update({ "system.hd.spent": Number(spent.system.hd.spent) - 1 });
  ui.notifications?.info?.(loc("Engine.ComfortableRest", { name: actor.name, die: spent.system.hd.denomination }));
  return true;
}

/** En un descanso en seco, las armas de pólvora del que descansa se secan. */
async function dryOnRest(actor) {
  for (const it of actor?.items ?? []) if (it.getFlag?.(MODULE_ID, "wet")) await setWet(it, false);
}

const equippedNyborKeys = (actor) => {
  const keys = new Set();
  for (const it of actor?.items ?? []) {
    if (it.system?.equipped) for (const e of enchantsOf(it)) keys.add(e.key);
  }
  return keys;
};

/** Un documento por su uuid, o null. Los de un compendio cerrado (un conjuro de un objeto) hacen saltar a Foundry: aquí no. */
const lookup = (uuid) => { try { return globalThis.fromUuidSync?.(uuid, { strict: false }) ?? null; } catch { return null; } };
const originNameOf = (obj) => {
  const o = obj?.origin;
  if (!o) return obj?.item?.name ?? "";
  if (typeof o === "string") return lookup(o)?.name ?? o;
  return o.name ?? "";
};

const HOLY_FT = 15;
const holyWeapon = (a) => a?.statuses?.has?.("unconscious") ? null : [...(a?.items ?? [])].find(i => i.type === "weapon" && i.system?.equipped && hasProp(i, "aaHolyAura")) ?? null;
/** El arma sagrada que protege a esta criatura: la suya o la de un aliado a 15 pies. Devuelve su nombre. */
export function holyAura(actor) {
  const own = holyWeapon(actor);
  if (own) return own.name;
  const me = tokenOf(actor);
  if (!me) return null;
  const side = (t) => (t.document ?? t).disposition;
  const ally = (globalThis.canvas?.tokens?.placeables ?? []).find(t => t !== me && t.actor && side(t) === side(me) && holyWeapon(t.actor) && distance(me, t) <= HOLY_FT);
  return ally ? holyWeapon(ally.actor).name : null;
}
/** ¿La salvación es contra un conjuro o un efecto mágico? Lo dice el origen: un conjuro o un objeto con la propiedad mágica. */
function isMagicalSave(process, config) {
  const o = process?.origin ?? process?.item ?? config?.origin ?? process?.workflow?.item ?? null;
  const src = typeof o === "string" ? lookup(o) : o;
  const item = src?.item ?? src;
  return item?.type === "spell" || !!item?.system?.properties?.has?.("mgc");
}

function onPreSave(config) {
  const actor = config?.subject ?? config?.actor ?? null;
  if (!actor) return;
  const keys = equippedNyborKeys(actor);
  const ab = config?.ability ?? config?.abilityId ?? "";
  if (isMagicalSave(config) && holyAura(actor)) config.advantage = true;
  if (keys.has("cursedSluggish") && ab === "dex") config.disadvantage = true;
  if (keys.has("dragonscale")) {
    const srcText = `${originNameOf(config)} ${config?.item?.name ?? ""} ${config?.flavor ?? ""}`.toLowerCase();
    if (/dragon|breath|aliento|frightful|pavoros/i.test(srcText)) config.advantage = true;
  }
}

function onBuildSave(process, config, index = 0) {
  if (index !== 0 || !config) return;
  const actor = process?.subject ?? process?.actor ?? config?.subject ?? null;
  if (!actor) return;
  const keys = equippedNyborKeys(actor);
  const ab = process?.ability ?? process?.abilityId ?? config?.ability ?? "";
  if (keys.has("cursedSluggish") && ab === "dex") {
    config.options ??= {};
    config.options.disadvantage = true;
    note(config, "aaNotes", loc("Engine.NyborCursedSluggish"));
  }
  if (keys.has("darksteel") && ["str", "con", "dex"].includes(ab)) {
    note(config, "aaNotes", loc("Engine.NyborDarksteel"));
  }
  if (keys.has("dragonscale")) {
    const srcText = `${originNameOf(process)} ${process?.item?.name ?? ""} ${process?.flavor ?? ""}`.toLowerCase();
    if (/dragon|breath|aliento|frightful|pavoros/i.test(srcText)) {
      config.options ??= {};
      config.options.advantage = true;
    }
    note(config, "aaNotes", loc("Engine.NyborDragonscale"));
  }
  // Arma sagrada desenvainada: quien la empuña y sus aliados a 15 pies salvan con ventaja contra conjuros y efectos mágicos.
  const holy = holyAura(actor);
  if (holy) {
    if (isMagicalSave(process, config)) { (config.options ??= {}).advantage = true; note(config, "aaReasons", loc("Engine.Adv", { why: holy })); }
    else note(config, "aaNotes", loc("Engine.HolyAura", { name: holy }));
  }
  if (ab === "con") {
    const eq = actor.items?.filter?.(i => i.system?.equipped) ?? [];
    if (eq.some(i => hasProp(i, "aaBreathable"))) note(config, "aaNotes", loc("Engine.Breathable"));
    if (eq.some(i => hasProp(i, "aaInsulated"))) note(config, "aaNotes", loc("Engine.Insulated"));
    if (eq.some(i => (i.flags?.[MODULE_ID]?.id ?? i.system?.identifier) === "fimr-ice-shard-armor")) note(config, "aaNotes", loc("Engine.IceShardCold"));
  }
}

const isRageFeature = (i) => i.type === "feat" && (i.system?.identifier === "rage" || /^(rage|furia)$/i.test(String(i.name ?? "").trim()));
/** Lo que los objetos mágicos dan solo en ciertas pruebas: en combate, si tienes Furia… El resto se avisa en la tirada. */
function magicArmorSkill(actor, sk, config, eq) {
  for (const text of magicNotes(eq, sk)) note(config, "aaNotes", text);
  for (const it of eq) {
    const key = wornMagic(it) ? MAGIC_ARMOR_FX[it.flags?.[MODULE_ID]?.id]?.notes?.[sk] : null;
    if (!key) continue;
    if (key === "rage" && ![...(actor.items ?? [])].some(isRageFeature)) continue;
    if (key === "captain" && (!game.combat?.started || !actor.system?.traits?.weaponProf?.value?.has?.("mar"))) continue;
    if (key === "rage" || key === "captain") (config.options ??= {}).advantage = true;
    note(config, "aaNotes", `${it.name}: ${loc(`MagicArmor.Note.${key}`)}`);
  }
}

function onBuildSkill(process, config, index = 0) {
  if (index !== 0 || !config) return;
  const actor = process?.subject ?? process?.actor ?? config?.subject ?? null;
  if (!actor) return;
  const sk = process?.skill ?? process?.skillId ?? config?.skill ?? "";
  const eq = actor.items?.filter?.(i => i.system?.equipped) ?? [];
  const keys = equippedNyborKeys(actor);
  if (sk === "sur" && keys.has("ranger")) {
    config.options ??= {};
    config.options.advantage = true;
    note(config, "aaNotes", loc("Engine.NyborRangerSkill"));
  }
  if (sk === "ath" && eq.some(i => hasProp(i, "aaVaulting"))) note(config, "aaNotes", loc("Engine.Vaulting"));
  if ((sk === "dec" || sk === "prf") && eq.some(i => hasProp(i, "aaCostumed"))) note(config, "aaNotes", loc("Engine.Costumed"));
  if (sk === "ste" && keys.has("shadowtop")) note(config, "aaNotes", loc("Engine.NyborShadowtop"));
  if (sk === "ath" && eq.some(i => hasProp(i, "aaClimbingHarness"))) note(config, "aaNotes", loc("Engine.ClimbingHarness"));
  if (sk === "ath" && eq.some(i => hasProp(i, "aaClimbingSpikes"))) note(config, "aaNotes", loc("Engine.ClimbingSpikes"));
  if ((sk === "acr" || sk === "ath") && eq.some(i => hasProp(i, "aaSlick"))) note(config, "aaNotes", loc("Engine.Slick"));
  const hidden = [...(actor.items ?? [])].filter(i => i.type === "weapon" && hasProp(i, "aaHidden")).map(i => i.name);
  if (sk === "slt" && hidden.length) note(config, "aaNotes", loc("Engine.Hidden", { names: hidden.join(", ") }));
  if (sk === "slt" && eq.some(i => hasProp(i, "aaConcealed"))) note(config, "aaNotes", loc("Engine.Concealed"));
  if (sk === "ath" && eq.some(i => hasProp(i, "aaCumbersomeArmor"))) note(config, "aaNotes", loc("Engine.CumbersomeArmor"));
  if ((sk === "ath" || sk === "acr") && eq.some(i => hasProp(i, "aaHeavyArmorMod"))) note(config, "aaNotes", loc("Engine.HeavyArmorMod"));
  if (sk === "slt" && eq.some(i => hasProp(i, "aaPocketed"))) note(config, "aaNotes", loc("Engine.Pocketed"));
  if ((sk === "ste" || sk === "prc") && eq.some(i => (i.flags?.[MODULE_ID]?.id ?? i.system?.identifier) === "fimr-garb-foresters")) note(config, "aaNotes", loc("Engine.GarbForesters"));
  magicArmorSkill(actor, sk, config, eq);
  if (sk === "ath" && eq.some(i => (i.flags?.[MODULE_ID]?.id ?? i.system?.identifier) === "fimr-tail-bracer")) note(config, "aaNotes", loc("Engine.TailBracerShove"));
}

/** Al lanzar un conjuro: la Armadura del mago de batalla protege un turno. Al cargar la Túnica rúnica: CA según el espacio gastado. */
export async function magicArmorOnUse(activity, usage = {}) {
  const item = activity?.item, actor = activity?.actor ?? item?.actor;
  if (!actor?.isOwner) return null;
  const put = async (from, key, changes, extra) => {
    const old = [...(actor.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.[key]).map(e => e.id);
    if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old);
    const { flags = {}, ...rest } = extra;
    return actor.createEmbeddedDocuments("ActiveEffect", [{ name: from.name, img: from.img, description: loc(`MagicArmor.Note.${key}`), disabled: false, transfer: false, origin: from.uuid, changes, ...rest, flags: { [MODULE_ID]: { [key]: true }, ...flags } }]);
  };
  if (item?.type === "spell" && Number(item.system?.level) >= 1) {
    const mail = [...(actor.items ?? [])].find(i => isMagicArmor(i, "nyb-battlemages-armor"));
    if (!mail) return null;
    return put(mail, "warCaster", [aeChange("system.attributes.ac.bonus", "add", "+1"), aeChange("system.bonuses.abilities.save", "add", "+1")],
      { duration: { rounds: 2 }, flags: { dae: { specialDuration: ["turnEnd"] } } });
  }
  if (isMagicArmor(item, "fimr-khitani-rune-robe") && activity.type === "utility") {
    const level = Math.max(1, Math.min(9, 1 + (Number(usage?.scaling) || 0)));
    return put(item, "runeRobe", [aeChange("system.attributes.ac.bonus", "add", `+${level}`)], { duration: { seconds: 86400 } });
  }
  return null;
}

export function registerAttack() {
  Hooks.on("dnd5e.preRollAttack", (config) => onPreAttack(config));
  Hooks.on("dnd5e.postBuildAttackRollConfig", (process, config, index, opts) => { try { onBuildAttack(process, config, index); syncAttackButton(process, config, opts?.app); } catch (err) { console.warn(`${MODULE_ID} | ataque`, err); } });
  Hooks.on("dnd5e.rollAttack", (rolls, data) => { onAttackRolled(rolls, data).catch(err => console.warn(`${MODULE_ID} | ataque`, err)); });
  for (const h of ["dnd5e.preRollSavingThrowV2", "dnd5e.preRollSavingThrow"]) {
    Hooks.on(h, (config) => { try { onPreSave(config); } catch (err) { console.warn(`${MODULE_ID} | salvación`, err); } });
  }
  Hooks.on("dnd5e.postBuildSavingThrowRollConfig", (process, config, index) => { try { onBuildSave(process, config, index); } catch (err) { console.warn(`${MODULE_ID} | salvación`, err); } });
  // Placas hechizadas: un 1 al mantener la concentración se repite.
  Hooks.on("dnd5e.postBuildConcentrationRollConfig", (process, config) => {
    const actor = process?.subject ?? process?.actor;
    const it = [...(actor?.items ?? [])].find(i => isMagicArmor(i, "nyb-spellplate"));
    if (it && config) { (config.options ??= {}).halflingLucky = true; note(config, "aaNotes", `${it.name}: ${loc("MagicArmor.Note.steadyMind")}`); }
  });
  Hooks.on("dnd5e.postUseActivity", (activity, usage) => { magicArmorOnUse(activity, usage).catch(err => console.warn(`${MODULE_ID} | armadura mágica`, err)); });
  Hooks.on("dnd5e.postBuildSkillRollConfig", (process, config, index) => { try { onBuildSkill(process, config, index); } catch (err) { console.warn(`${MODULE_ID} | habilidad`, err); } });
  Hooks.on("dnd5e.restCompleted", (actor, result) => { if (actor?.isOwner) comfortableRest(actor, result).catch(err => console.warn(`${MODULE_ID} | acolchada`, err)); });
  Hooks.on("dnd5e.restCompleted", (actor) => { if (actor?.isOwner) dryOnRest(actor).catch(err => console.warn(`${MODULE_ID} | pólvora`, err)); });
}
