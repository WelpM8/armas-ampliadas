/**
 * Motor de daño. Dos momentos de la tirada de dnd5e (los mismos con Midi-QOL):
 * - `onPreDamage` (dnd5e.preRollDamage): lo que no depende del crítico — Impulso, Montado, Ejecutora, Diestra,
 *   Demoledora, regla de armas de fuego, mayal cuádruple y el daño extra de Elemental, Exótica y Matadora.
 * - `onBuildDamage` (dnd5e.postBuildDamageRollConfig): con el crítico ya decidido — dados extra de Brutal,
 *   Aplastante, Desgarradora, Penetrante y Liquidadora, y la armadura de adamantina del objetivo.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { chatCard } from "../chat-card.mjs";
import { getSetting } from "../settings.mjs";
import { hasProp, isMonk, propValue } from "../registry.mjs";
import { rememberHit } from "./forge-live.mjs";
import { applyWaveWashedCrit } from "./onhit.mjs";
import { roundOf } from "../data/rounds.mjs";
import { ARCANE_BY_KEY } from "../data/arcane.mjs";
import { isIncorporeal, armorOf, creatureTypesOf, enchantsOf, matchesCreatureType, targetsOf, touched, turnKey } from "./util.mjs";
import { asGM, register } from "../socket.mjs";
import { lastAttackMode, scatterHits } from "./attack.mjs";
import { onArtilleryPreDamage } from "./artillery.mjs";
import { isOilActive, llOilsOf, mhOilSaveSpec } from "./oils.mjs";
import { coatingDamage, coatingSaveCard, markCoatingHit } from "./herb-coatings.mjs";
import { consumePoisonHit, poisonSaveCard } from "./poisons.mjs";
import { llBrandOf } from "./guns.mjs";
import { hasFault, isShot } from "./misfire.mjs";
import { activeBrands, actorLevel } from "../brands.mjs";
import { isBaneHandled } from "../bane-bridge.mjs";
import { DEFIANT } from "../forge-fx.mjs";
import { isMagicAct, magicCrit, magicDamage, magicTriggers, wearsMetal } from "./magic-items.mjs";
import { SHATTER_MODE, breakImprovised, canShatter, markShatter, maximizeParts, rolledShatter, shatterLabel, shatterUsed } from "../improvised-fighting.mjs";

const TWF_FEAT = /two-weapon fighting|lucha con dos armas/i;
const hasTWF = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .some(i => i.type === "feat" && (TWF_FEAT.test(i.name ?? "") || i.system?.identifier === "two-weapon-fighting"));

// Aturdido y petrificado incluyen incapacitado (no todos los módulos de estados lo añaden aparte).
const EXECUTE = ["incapacitated", "paralyzed", "petrified", "restrained", "stunned", "surprised", "unconscious"];
const isMelee = (i) => i?.type === "weapon" && CONFIG.DND5E.weaponTypeMap?.[i.system?.type?.value] === "melee";
const DICE = /^(\d+)d(\d+)$/;
const DICE_LEAD = /^(\d+)d(\d+)\b/;

const subjectOf = (c) => c?.subject ?? c?.config?.subject ?? null;
const itemOf = (c) => subjectOf(c)?.item ?? null;
const actorOf = (c) => subjectOf(c)?.actor ?? itemOf(c)?.actor ?? itemOf(c)?.parent ?? null;

function resolveAttackMode(item, subject, rawMode) {
  const isCustom = (m) => typeof m === "string" && m.startsWith("aa");
  if (isCustom(rawMode)) return rawMode;
  // Mano torpe: lo que dice dnd5e en esta tirada manda (por eso ya quitó el modificador), aunque quede guardado otro modo.
  if (typeof rawMode === "string" && rawMode.endsWith("offhand")) return rawMode;
  const saved = item?.uuid ? lastAttackMode.get(item.uuid) : null;
  const freshRolled = saved?.rolled && (Date.now() - saved.ts < 60000) ? saved.mode : null;
  if (freshRolled) return freshRolled;
  const actId = subject?.id;
  const flagMode = actId ? item?.getFlag?.("dnd5e", `last.${actId}.attackMode`) : null;
  if (isCustom(saved?.mode)) return saved.mode;
  if (isCustom(flagMode)) return flagMode;
  return rawMode ?? saved?.mode ?? flagMode ?? null;
}

function applyModeDice(item, rollConfig, mode) {
  if (!item || !rollConfig || !Array.isArray(rollConfig.parts)) return;
  const b = item.system?.damage?.base;
  const baseDieStr = b?.denomination ? `${Number(b.number) || 1}d${b.denomination}` : null;

  // Si un arma a dos manos (two) tiene marcada por error 'ver', dnd5e sube 1d12→1d20: restaurar el dado base.
  if (hasProp(item, "two") && hasProp(item, "ver") && baseDieStr) {
    const i = rollConfig.parts.findIndex(p => DICE_LEAD.test(String(p).trim()));
    const curLead = i >= 0 ? String(rollConfig.parts[i]).trim().match(DICE_LEAD)?.[0] : null;
    if (i >= 0 && curLead && curLead !== baseDieStr) {
      rollConfig.parts[i] = String(rollConfig.parts[i]).trim().replace(DICE_LEAD, baseDieStr);
    }
  }
  // Versátil (twoHanded): respaldo por si el diálogo o Midi-QOL mantuvo el dado de una mano.
  if (mode === "twoHanded" && hasProp(item, "ver") && !hasProp(item, "two")) {
    const v = item.system?.damage?.versatile;
    if (v?.denomination) {
      const vDice = `${Number(v.number) || 1}d${v.denomination}`;
      const i = rollConfig.parts.findIndex(p => DICE_LEAD.test(String(p).trim()));
      const curLead = i >= 0 ? String(rollConfig.parts[i]).trim().match(DICE_LEAD)?.[0] : null;
      if (i >= 0 && curLead !== vDice && (!baseDieStr || curLead === baseDieStr)) {
        rollConfig.parts[i] = String(rollConfig.parts[i]).trim().replace(DICE_LEAD, vDice);
        if (v.bonus && !rollConfig.parts.includes(String(v.bonus))) rollConfig.parts.push(String(v.bonus));
      }
    }
  }

  const swapLeadDice = (targetDice, bonus = null) => {
    if (!targetDice) return;
    const i = rollConfig.parts.findIndex(p => DICE_LEAD.test(String(p).trim()));
    const curLead = i >= 0 ? String(rollConfig.parts[i]).trim().match(DICE_LEAD)?.[0] : null;
    if (i >= 0 && curLead !== targetDice && (!baseDieStr || curLead === baseDieStr)) {
      rollConfig.parts[i] = String(rollConfig.parts[i]).trim().replace(DICE_LEAD, targetDice);
    }
    if (bonus && !rollConfig.parts.includes(bonus)) rollConfig.parts.push(bonus);
  };

  // Impulso (Momentum): como Versátil — usa los dados configurados o +1 dado al daño base si está vacío.
  if (mode === "aaMomentum" && (hasProp(item, "aaMomentum") || propValue(item, "aaMomentum"))) {
    const fallbackMom = b?.denomination ? `${(Number(b.number) || 1) + 1}d${b.denomination}` : null;
    const mom = String(propValue(item, "aaMomentum") ?? "").trim() || fallbackMom;
    if (mom) {
      const m = mom.match(/^(\d+d\d+)(?:\s*([+-]\s*.+))?$/i);
      swapLeadDice(m ? m[1] : mom, m?.[2] ? m[2].replace(/^\+\s*/, "").trim() : null);
    }
  }

  // Modos de Galore y Asinine: Ráfaga, Afianzado, Separada, Chatarra y Con ki.
  if (mode === "aaVolley" && propValue(item, "aaVolley") && b?.denomination) {
    swapLeadDice(`${(Number(b.number) || 1) + Math.max(0, Number(propValue(item, "aaVolley")) - 1)}d${b.denomination}`);
  }
  if (mode === "aaSteady" && propValue(item, "aaSteady")) swapLeadDice(String(propValue(item, "aaSteady")).trim());
  if (mode === "aaSplit" && propValue(item, "aaSplit")) swapLeadDice(String(propValue(item, "aaSplit")).trim());
  if (mode === "aaJunk" && propValue(item, "aaJunk")) swapLeadDice(String(propValue(item, "aaJunk")).trim());
  if (mode === "aaKi") {
    const v = item.system?.damage?.versatile;
    const kiDice = v?.denomination ? `${(Number(v.number) || 1) + 1}d${v.denomination}` : (b?.denomination ? `${(Number(b.number) || 1) + 1}d${b.denomination}` : null);
    swapLeadDice(kiDice);
  }
  if (mode === "aaVersatileDamage") {
    const vType = propValue(item, "aaVersatileDamage");
    if (vType) {
      rollConfig.options ??= {};
      rollConfig.options.type = vType;
      rollConfig.options.types = [vType];
      notes(rollConfig, loc("Engine.VersatileDamage", { type: loc(`DamageType.${vType}`) }));
    }
  }
}
const notes = (roll, text) => { roll.options ??= {}; (roll.options.aaNotes ??= []).push(text); };
/** Añade una propiedad del daño («mgc», «sil»…) a la tirada. */
const addDamageProp = (roll, prop) => {
  const props = ((roll.options ??= {}).properties ??= []);
  if (props instanceof Set) props.add(prop); else if (!props.includes(prop)) props.push(prop);
};
/** Cambia el dado de los golpes sin armas por otro mejor; si quien golpea ya tiene uno mayor (un monje), no toca nada. */
export function betterFist(parts, die) {
  const dieOf = (p) => /^\s*(\d+)(?:d(\d+))?\s*$/.exec(String(p));
  const avg = (p) => { const m = dieOf(p); return m ? m[2] ? m[1] * (Number(m[2]) + 1) / 2 : Number(m[1]) : 0; };
  const i = parts.findIndex(p => dieOf(p));
  if (i < 0) return parts.some(p => /d\d|@scale/.test(String(p))) ? parts : [die, ...parts];
  return avg(parts[i]) >= avg(die) ? parts : parts.map((p, n) => n === i ? die : p);
}
const baseRoll = (c) => c.rolls?.find(r => r.base) ?? c.rolls?.[0] ?? null;
const weaponDie = (item) => {
  const b = item?.system?.damage?.base;
  return b?.denomination ? `1d${b.denomination}` : null;
};
/**
 * El modificador de característica como término explícito («@abilities.dex.mod»): Midi-QOL rehace la tirada de la mano
 * torpe y quita «@mod»; la característica concreta se mantiene. La que da el mismo valor que dnd5e puso en `@mod`.
 */
function modTerm(actor, roll, subject, item = null) {
  const abs = actor?.system?.abilities ?? {};
  const explicit = [roll?.options?.ability, subject?.ability].find(k => k && abs[k]);
  const rawWant = roll?.data?.mod;
  const want = rawWant === undefined || rawWant === null || rawWant === "" ? NaN : Number(rawWant);
  // Si dnd5e/Midi-QOL ya puso data.mod en 0 por ser mano torpe, manda la característica del arma/tirada (o la mayor en Sutil).
  if (Number.isFinite(want) && want !== 0) {
    const prefer = [explicit, "dex", "str", ...Object.keys(abs)].filter(Boolean);
    const matched = prefer.find(k => abs[k] && Number(abs[k].mod) === want);
    if (matched) return `@abilities.${matched}.mod`;
  }
  if (explicit) return `@abilities.${explicit}.mod`;
  if (item && hasProp(item, "fin") && abs.dex && abs.str) {
    return (Number(abs.dex.mod) || 0) >= (Number(abs.str.mod) || 0) ? "@abilities.dex.mod" : "@abilities.str.mod";
  }
  if (item && !hasProp(item, "fin") && isMelee(item) && abs.str) return "@abilities.str.mod";
  const fallback = ["dex", "str", ...Object.keys(abs)].find(k => abs[k]);
  return fallback ? `@abilities.${fallback}.mod` : "@mod";
}
const hasModTerm = (parts) => (parts ?? []).some(p => p === "@mod" || /^@abilities\.[a-z]{3}\.mod$/.test(String(p)));
/** Diestra en la mano torpe (o el ataque secundario de Desmontable con Diestra o Lucha con dos armas). */
const addsOffhandMod = (item, mode, subject, actor) => {
  const split = subject?.id === "aaSplitOffhand00";
  return (hasProp(item, "aaNimble") && (String(mode).endsWith("offhand") || split)) || (split && hasTWF(actor));
};
const EXTRA_ATTACK = /^(extra attack|(ataque|atacar)s? (adicional|extra)|thirsting blade|hoja sedienta)/i;
/** Ataques que da Ataque adicional por encima del primero: 1 con el rasgo, 2 y 3 para un guerrero de nivel 11 y 20. */
export function extraAttacks(actor) {
  const items = [...(actor?.items ?? [])];
  const fighter = Number(items.find(i => i.type === "class" && i.system?.identifier === "fighter")?.system?.levels) || 0;
  if (fighter >= 11) return fighter >= 20 ? 3 : 2;
  return items.some(i => i.type === "feat" && (/^extra-attack/.test(i.system?.identifier ?? "") || EXTRA_ATTACK.test(String(i.name ?? "").trim()))) ? 1 : 0;
}
/**
 * Difícil de manejar: solo deja un ataque por turno, así que ese golpe lleva la fuerza de los que no se hacen: un dado del
 * arma y el modificador más por cada uno. Solo en la acción de Atacar del propio turno y con Fuerza menor que 24 (con 24
 * o más ya se puede atacar todas las veces).
 */
const CROSSBOW_EXPERT = /crossbow[- ]expert|experto en ballestas/i;
export const crossbowExpert = (actor) => [...(actor?.items ?? [])].some(i => i.type === "feat" && (CROSSBOW_EXPERT.test(i.system?.identifier ?? "") || CROSSBOW_EXPERT.test(String(i.name ?? ""))));
/**
 * Un tiro por acción: las ballestas y cerbatanas con Recarga (la «loading» de dnd5e) y el arco de tiro pesado, por su texto. Las de
 * pólvora no usan Recarga, los fuelles van con su dispersión y Doble carga ya dispara dos. Con Experto en ballestas se tiran todos.
 */
const oneShot = (item, mode, actor) => {
  if ((item?.flags?.[MODULE_ID]?.id ?? item?.system?.identifier) === "heavy-draw-bow") return true;
  return hasProp(item, "lod") && hasProp(item, "amm") && !["aaBlackpowder", "aaMisfire", "aaScatter"].some(p => hasProp(item, p)) && mode !== "aaDoubleDecked" && !crossbowExpert(actor);
};
const holdsBack = (item, mode, actor) => (hasProp(item, "aaUnwieldy") && (Number(actor.system?.abilities?.str?.value) || 0) < 24) || oneShot(item, mode, actor);
const isAttackAction = (mode, subject) => (subject?.activation?.type ?? "action") === "action" && mode !== "aaOpportunity" && !/offhand/i.test(String(mode ?? ""));
const whoIs = (a) => a?.uuid ?? a?.id;
const outOfTurn = (actor) => { const turn = game?.combat?.started ? game.combat.combatant?.actor : null; return !!turn && whoIs(turn) !== whoIs(actor); };
export function heldBackAttacks(item, mode, subject, actor) {
  if (!actor || !holdsBack(item, mode, actor) || !isAttackAction(mode, subject) || outOfTurn(actor)) return 0;
  const t = turnShots.get(whoIs(actor));
  return t && t.key === turnKey() && t.now && t.single === whoIs(item) ? 0 : extraAttacks(actor);
}
/**
 * La acción que da Acelerar solo permite un ataque: ahí no se renuncia a nada y no se suma nada. No hay forma de saber con qué acción
 * se tira, así que con Acelerar es la primera de estas armas que se usa habiendo atacado ya en el turno. Una tercera (Oleada de acción) sí suma.
 */
const HASTE = /\bhaste(d|ned)?\b|\bacelera(r|do|da|ción)\b/i;
const isHasted = (actor) => [...(actor?.effects ?? [])].some(e => !e.disabled && !e.isSuppressed && HASTE.test(String(e.name ?? "")));
const turnShots = new Map();
export function trackTurnShots(rolls, data = {}) {
  const subject = data?.subject ?? null, item = subject?.item, actor = subject?.actor ?? item?.actor, key = game?.combat?.started ? turnKey() : null;
  if (!key || !actor || item?.type !== "weapon" || outOfTurn(actor)) return;
  const mode = rolls?.[0]?.options?.attackMode ?? null;
  if (!isAttackAction(mode, subject)) return;
  let t = turnShots.get(whoIs(actor));
  if (t?.key !== key) turnShots.set(whoIs(actor), t = { key, before: false, single: null, now: false });
  t.now = t.before && !t.single && isHasted(actor) && holdsBack(item, mode, actor);
  if (t.now) t.single = whoIs(item);
  t.before = true;
}

/** Cuántos dados del arma de más le tocan a la tirada base (Montado, Rompecargas, Ejecutora, machete, ballesta). */
function extraWeaponDice(item, mode, subject, tActor) {
  let n = 0;
  if (hasProp(item, "aaMount") && mode === "aaMounted") n++;
  if (hasProp(item, "aaChargeBreaker") && (mode === "aaBrace" || mode === "aaSet" || subject?.activation?.type === "reaction")) n++;
  if (hasProp(item, "aaExecute") && EXECUTE.some(st => statusesOf(tActor).has(st))) n++;
  const id = item.flags?.[MODULE_ID]?.id ?? item.system?.identifier;
  if (id === "machete" && matchesCreatureType(tActor, "plant")) n++;
  if (id === "assassins-crossbow" && statusesOf(tActor).has("surprised")) n++;
  return n + heldBackAttacks(item, mode, subject, subject?.actor ?? item.actor);
}

/** El flujo de Midi-QOL de esta tirada, si lo hay. */
function midiWorkflowOf(config) {
  if (config?.workflow && (config.workflow.hitTargets || config.workflow.targets)) return config.workflow;
  const W = globalThis.MidiQOL?.Workflow;
  if (!W) return null;
  const act = subjectOf(config);
  if (act && typeof W.workflowFor === "function") {
    try { const wf = W.workflowFor(act); if (wf) return wf; } catch { /* sigue */ }
  }
  if (typeof W.getWorkflow !== "function") return null;
  const cardIds = [config?.midiOptions?.itemCardUuid, config?.midiOptions?.workflowId, config?.workflow?.id, config?.messageId];
  const ids = (typeof W.workflowFor === "function" ? cardIds : [...cardIds, act?.uuid, itemOf(config)?.uuid]).filter(Boolean);
  for (const id of ids) { try { const wf = W.getWorkflow(id); if (wf) return wf; } catch { /* sigue */ } }
  return null;
}
/** Objetivos del daño: los de la tirada o del usuario; si no hay, los que impactó el flujo de Midi-QOL. */
export function damageTargets(config) {
  const own = targetsOf(config);
  if (own.length) return own;
  const wf = midiWorkflowOf(config);
  const raw = wf?.hitTargets?.size ? wf.hitTargets : wf?.targets;
  return raw ? targetsOf({ options: { targets: raw } }) : [];
}
const typeOf = (item, roll) => roll?.options?.type ?? item?.system?.damage?.base?.types?.[0] ?? "bludgeoning";
const statusesOf = (actor) => actor?.statuses ?? new Set();
const isObject = (actor) => ["vehicle"].includes(actor?.type) || actor?.system?.details?.type?.value === "object";

/**
 * Lo que `onPreDamage` dejó en la tirada base, por arma. AC5E, Midi-QOL y la ventana de daño pueden rehacer la
 * configuración desde una copia y borrar lo añadido (dados, bonos, tipo, propiedades, notas): `restorePreDamage` lo repone.
 */
const lastPreDamage = new Map();
/** Con la ventana abierta un jugador puede tardar: vale hasta la siguiente tirada de esa arma, con este tope. */
const SNAPSHOT_MS = 10 * 60 * 1000;

/**
 * Una lista de partes, en sumandos sueltos: AC5E parte la fórmula por cada «+» («(1d8 + @mod) * 2» → «(1d8», «@mod) * 2»)
 * y Nik's Tweaks etiqueta los modificadores («@mod[STR]»). Así se compara lo mismo con lo mismo.
 */
const atomsOf = (parts) => (parts ?? []).join(" + ").split("+").map(x => x.trim().replace(/(@[\w.-]+)\[[^\]]*\]/g, "$1")).filter(Boolean);
/** Los elementos de `arr` que quedan al quitar, uno a uno, los de `taken`. */
const atomsLeft = (arr, taken) => {
  const m = new Map();
  for (const x of taken) m.set(x, (m.get(x) || 0) + 1);
  return arr.filter(x => { const n = m.get(x) || 0; if (n) m.set(x, n - 1); return !n; });
};
const hasAtoms = (arr, wanted) => atomsLeft(wanted, arr).length === 0;
const LOOSE = /^[^()]*$/;

const propList = (base) => { const p = base.options?.properties; return p instanceof Set ? [...p] : Array.isArray(p) ? [...p] : []; };
const critOf = (roll) => String(roll?.options?.critical?.bonusDamage ?? "").trim();
/** Suma al daño extra del crítico de dnd5e (`critical.bonusDamage`, que no se duplica) sin perder el de la actividad. */
const addCrit = (roll, process, formula) => {
  const cur = critOf(roll) || String(process?.critical?.bonusDamage ?? "").trim();
  roll.options ??= {};
  roll.options.critical = { ...(roll.options.critical ?? {}), bonusDamage: cur ? `${cur} + ${formula}` : formula };
};

/** Una parte más solo en crítico, una vez por tirada: por marca y no por texto, que el arma puede tirar ese mismo dado. */
const addOnCrit = (config, key, part) => {
  const done = (config.options._aaOnCrit ??= []);
  if (!Array.isArray(config.parts) || done.includes(key)) return;
  done.push(key);
  config.parts.push(part);
};

const baseState = (base) => ({
  parts: (base.parts ?? []).map(String), mod: base.data?.mod, type: base.options?.type,
  types: Array.isArray(base.options?.types) ? [...base.options.types] : null, crit: critOf(base), props: propList(base)
});

function recordPreDamageSnapshot(item, before, base, activityId = null) {
  if (!item?.uuid || !before || !Array.isArray(base?.parts)) return;
  const after = baseState(base);
  const notesNow = Array.isArray(base.options?.aaNotes) ? [...base.options.aaNotes] : [];
  if (JSON.stringify(before) === JSON.stringify(after) && !notesNow.length) return;
  const flags = {};
  for (const k of ["_aaFlatUpgrades", "_aaBrandsApplied", "_aaBrandTokens"]) if (base.options?.[k] !== undefined) flags[k] = Array.isArray(base.options[k]) ? [...base.options[k]] : base.options[k];
  lastPreDamage.set(item.uuid, { before, after, notes: notesNow, flags, activityId, ts: Date.now() });
}

/**
 * Si la tirada se rehízo, vuelve a dejarla como la dejó `onPreDamage` (y conserva lo que otros le hayan sumado).
 * Devuelve true si había foto de esta tirada: entonces no hay que volver a sumar nada.
 */
function restorePreDamage(item, subject, config) {
  const snap = item?.uuid ? lastPreDamage.get(item.uuid) : null;
  if (!snap || !Array.isArray(config.parts) || Date.now() - snap.ts > SNAPSHOT_MS) return false;
  // Solo en la misma actividad que la guardó: si no, el daño de un ataque se pegaba a otra actividad del arma.
  if (snap.activityId && subject?.id && snap.activityId !== subject.id) return false;
  const { before, after } = snap;
  config.options ??= {};
  const now = atomsOf(config.parts), was = atomsOf(before.parts), want = atomsOf(after.parts);
  const added = atomsLeft(want, was), removed = atomsLeft(was, want);
  // Está como la dejamos si tiene todo lo nuestro y no han vuelto las partes que quitamos (munición que sustituye el daño).
  const intact = hasAtoms(now, want) && !(removed.length && hasAtoms(atomsLeft(now, want), removed));
  if (!intact) {
    if (hasAtoms(now, was)) config.parts = [...after.parts, ...atomsLeft(atomsLeft(now, was), added)];
    else {
      // Otro módulo cambió el dado: se repone solo lo que sumamos, no lo que sustituía a una parte (dado del modo de ataque).
      let swaps = removed.filter(x => /\dd\d/.test(x)).length;
      const pure = added.filter(x => LOOSE.test(x) && !(swaps > 0 && /\dd\d/.test(x) && swaps--));
      config.parts.push(...atomsLeft(pure, atomsLeft(now, atomsLeft(was, pure))));
    }
  }
  if (config.data && after.mod !== before.mod && config.data.mod === before.mod) config.data.mod = after.mod;
  // El tipo, solo si lo cambió el arma y nadie eligió otro en la ventana.
  if (after.type !== before.type && config.options.type === before.type) config.options.type = after.type;
  if (after.types && String(after.types) !== String(before.types) && String(config.options.types) === String(before.types)) config.options.types = [...after.types];
  if (after.crit !== before.crit && critOf(config) === before.crit) config.options.critical = { ...(config.options.critical ?? {}), bonusDamage: after.crit };
  const props = config.options.properties;
  for (const k of after.props.filter(x => !before.props.includes(x))) {
    if (props instanceof Set) props.add(k);
    else if (Array.isArray(props) && !props.includes(k)) props.push(k);
  }
  for (const [k, v] of Object.entries(snap.flags)) if (config.options[k] === undefined) config.options[k] = Array.isArray(v) ? [...v] : v;
  for (const nt of snap.notes) if (!config.options.aaNotes?.includes(nt)) notes(config, nt);
  return true;
}

/** Con Midi-QOL o AC5E, el daño extra va en la tirada base con su tipo: las tiradas añadidas se recortan. */
const foldsExtra = () => ["midi-qol", "automated-conditions-5e"].some(id => globalThis.game?.modules?.get?.(id)?.active);
/** «1d4+1» de frío → «1d4[cold] + 1[cold]»: el tipo se pone a cada sumando. */
const tagType = (formula, type) => String(formula).split("+").map(x => `${x.trim()}[${type}]`).join(" + ");

/** Antes del diálogo de daño. */
export function onPreDamage(config) {
  const item = itemOf(config);
  if (!item || !Array.isArray(config.rolls)) return;
  // La foto de la tirada anterior ya no vale (el aceite pudo gastarse, el objetivo cambiar).
  if (item.uuid) lastPreDamage.delete(item.uuid);
  if ((item.flags?.[MODULE_ID]?.id ?? item.system?.identifier) === "drunkards-healing-potion") {
    const drinker = targetsOf(config)[0]?.actor ?? actorOf(config);
    const base = baseRoll(config);
    if (base && drinker?.statuses?.has?.("poisoned")) {
      const i = base.parts.findIndex(p => DICE.test(String(p)));
      if (i >= 0) base.parts[i] = "6d4";
      const bi = base.parts.indexOf("6");
      if (bi >= 0) base.parts[bi] = "10";
      notes(base, loc("Engine.DrunkardsBonus"));
    }
    return;
  }
  if (item.type === "spell") {
    const hTarget = targetsOf(config)[0]?.actor ?? actorOf(config);
    if (hTarget?.items?.some?.(i => i.system?.equipped && hasProp(i, "aaFrystalline"))) {
      for (const r of config.rolls) {
        const isHeal = r?.options?.type === "healing" || (Array.isArray(r?.options?.types) && r.options.types.includes("healing")) || (r?.options?.types instanceof Set && r.options.types.has("healing"));
        if (isHeal && Array.isArray(r.parts)) {
          r.parts = r.parts.map(pt => DICE.test(String(pt)) && !String(pt).endsWith("r1") ? `${pt}r1` : pt);
          notes(r, loc("Engine.FrystallineHeal"));
        }
      }
    }
    return;
  }
  if (item.type !== "weapon") return;
  const ammo = config.ammunition && typeof config.ammunition === "object" ? config.ammunition : null;
  const subject = subjectOf(config);
  // La acción propia de un arma mágica (su onda, su veneno) no es un golpe: no lleva nada del arma.
  if (isMagicAct(item, subject)) return;
  const rawMode = config.attackMode ?? config.options?.attackMode ?? subject?.attackMode ?? null;
  const mode = resolveAttackMode(item, subject, rawMode);
  const atkActor = actorOf(config);
  onArtilleryPreDamage(config, item, mode);
  const eqItems = atkActor?.items ? [...atkActor.items].filter(eq => eq.system?.equipped) : [];
  const hasEqNyb = eqItems.some(eq => Array.isArray(eq.flags?.[MODULE_ID]?.nybor) && eq.flags[MODULE_ID].nybor.length);
  const hasEqBalanced = isMelee(item) && eqItems.some(eq => hasProp(eq, "aaBalanced"));
  // Aceite de brillo argénteo: el arma cuenta como plateada mientras dure.
  const hasSilverSheen = [...(atkActor?.effects ?? [])].find(e => !e.disabled && e.flags?.[MODULE_ID]?.buff === "silver-sheen-oil");
  const hasEqUnarmedMod = eqItems.some(eq => hasProp(eq, "aaFingerblades") || hasProp(eq, "aaSparkBracers"));
  const tActor = damageTargets(config)[0]?.actor ?? null;
  const magic = magicDamage({ item, ammo, actor: atkActor, target: tActor, mode });
  const hasMagic = magic.flat.length || magic.dice.length || magic.notes.length || magic.fistType || magic.magic;
  if (!touched(item) && !touched(ammo) && mode !== "twoHanded" && mode !== SHATTER_MODE && !hasEqNyb && !hasEqBalanced && !hasEqUnarmedMod && !hasSilverSheen && !hasMagic) return;
  const base = config.subject?.damage?.includeBase !== false ? baseRoll(config) : null;
  const _aaBefore = base && Array.isArray(base.parts) ? baseState(base) : null;
  try {

  if (base) {
    if (hasSilverSheen) {
      const props = ((base.options ??= {}).properties ??= []);
      if (props instanceof Set) props.add("sil");
      else if (!props.includes("sil")) props.push("sil");
      notes(base, hasSilverSheen.name);
    }
    const die = weaponDie(item);
    applyModeDice(item, base, mode);
    // Mayal cuádruple: 1d4 cabezas; dado y modificador tantas veces.
    if (item.flags?.[MODULE_ID]?.id === "quadflail" || item.system?.identifier === "quadflail") {
      const heads = 1 + Math.floor((CONFIG.Dice?.randomUniform ?? Math.random)() * 4);
      const i = base.parts.findIndex(p => DICE.test(String(p)));
      if (i >= 0) base.parts[i] = `${heads}d${String(base.parts[i]).match(DICE)[2]}`;
      const m = base.parts.indexOf("@mod");
      if (m >= 0) base.parts[m] = `${heads} * @mod`;
      notes(base, loc("Engine.Quadflail", { n: heads }));
    }
    // Regla opcional: armas de fuego comunes → un dado más en vez del modificador.
    if (getSetting("firearmsCommon") && hasProp(item, "aaBlackpowder")) {
      const i = base.parts.findIndex(p => DICE.test(String(p)));
      if (i >= 0) { const [, n, d] = String(base.parts[i]).match(DICE); base.parts[i] = `${Number(n) + 1}d${d}`; }
      base.parts = base.parts.filter(p => p !== "@mod");
    }
    // Arma de monje: el dado de Artes marciales si es mayor.
    const at = base.parts.findIndex(p => DICE.test(String(p)));
    if (at >= 0) {
      const faces = Number(actorOf(config)?.system?.scale?.monk?.die?.faces ?? actorOf(config)?.system?.scale?.monk?.["martial-arts"]?.faces) || 0;
      const cur = String(base.parts[at]).match(DICE);
      if (hasProp(item, "aaMonk") && isMonk(actorOf(config)) && cur && cur[1] === "1" && faces > Number(cur[2])) {
        base.parts[at] = `1d${faces}`; notes(base, loc("Engine.MartialArts", { die: `1d${faces}` }));
      }
    }
    // Ágil (a una mano) y Sutil a una mano (a dos manos): el daño, con Fuerza.
    const needStr = (hasProp(item, "aaAgile") && mode !== "twoHanded") || (hasProp(item, "aaOneHandFinesse") && mode === "twoHanded");
    if (needStr && (base.options?.ability ?? config.subject?.ability) === "dex" && base.data) base.data.mod = Number(actorOf(config)?.system?.abilities?.str?.mod) || 0;
    if ((hasEqBalanced || (hasProp(item, "aaBalanced") && isMelee(item))) && atkActor) {
      const strV = Number(atkActor.system?.abilities?.str?.value) || 10;
      const dexV = Number(atkActor.system?.abilities?.dex?.value) || 10;
      const strM = Number(atkActor.system?.abilities?.str?.mod) || 0;
      const dexM = Number(atkActor.system?.abilities?.dex?.mod) || 0;
      if (Math.abs(strV - dexV) <= 4 && dexM > strM && (base.options?.ability ?? config.subject?.ability) !== "dex" && base.data) {
        base.data.mod = dexM;
        notes(base, loc("Engine.Balanced"));
      }
    }
    // Diestra o Lucha con dos armas: en mano torpe o ataque secundario de Desmontable, suma @mod.
    const offhandSplit = subject?.id === "aaSplitOffhand00";
    const nimble = hasProp(item, "aaNimble") && (String(mode).endsWith("offhand") || offhandSplit);
    if (addsOffhandMod(item, mode, subject, actorOf(config))) {
      if (!hasModTerm(base.parts)) base.parts.push(modTerm(actorOf(config), base, subject, item));
      if (nimble) notes(base, loc("Engine.Nimble"));
    }
    const held = die ? heldBackAttacks(item, mode, subject, atkActor) : 0;
    if (held) {
      for (let k = 0; k < held; k++) base.parts.push(die);
      if (hasModTerm(base.parts)) base.parts.push(`${held} * @mod`);
      notes(base, loc(hasProp(item, "aaUnwieldy") ? "Engine.HeldBack" : "Engine.HeldShot", { n: held }));
    }
    // Montado y Ejecutora: un dado más.
    if (die && hasProp(item, "aaMount") && mode === "aaMounted") base.parts.push(die);
    if (die && hasProp(item, "aaChargeBreaker") && (mode === "aaBrace" || mode === "aaSet" || subject?.activation?.type === "reaction")) { base.parts.push(die); notes(base, loc("Engine.ChargeBreaker")); }
    if (die && hasProp(item, "aaExecute") && EXECUTE.some(s => statusesOf(tActor).has(s))) { base.parts.push(die); notes(base, loc("Engine.Execute")); }
    if (die && (item.flags?.[MODULE_ID]?.id === "machete" || item.system?.identifier === "machete") && matchesCreatureType(tActor, "plant")) { base.parts.push(die); notes(base, loc("Engine.Machete")); }
    if (die && (item.flags?.[MODULE_ID]?.id === "assassins-crossbow" || item.system?.identifier === "assassins-crossbow") && statusesOf(tActor).has("surprised")) { base.parts.push(die); notes(base, loc("Engine.AssassinsCrossbow")); }
    if ((item.flags?.[MODULE_ID]?.id ?? item.system?.identifier) === "heavy-draw-bow" && !base.parts.includes("@abilities.str.mod")) {
      const strMod = Number(actorOf(config)?.system?.abilities?.str?.mod) || 0;
      if (strMod !== 0) base.parts.push("@abilities.str.mod");
      notes(base, loc("Engine.HeavyDrawBow", { n: strMod >= 0 ? `+${strMod}` : String(strMod) }));
    }
    if (hasProp(item, "aaCrippling")) {
      const used = base.options?.ability ?? config.subject?.ability ?? item.abilityMod ?? "str";
      const extraAb = used === "dex" ? "str" : "dex";
      const token = `@abilities.${extraAb}.mod`;
      if (!base.parts.includes(token)) {
        const mod = Number(actorOf(config)?.system?.abilities?.[extraAb]?.mod) || 0;
        if (mod !== 0) base.parts.push(token);
        notes(base, loc("Engine.Crippling", { ab: extraAb.toUpperCase(), n: mod >= 0 ? `+${mod}` : String(mod) }));
      }
    }
    // Demoledora: doble contra objetos y estructuras.
    // Lucha improvisada, «Destrozar»: una vez por turno, daño máximo; el objeto se rompe al tirar (onDamageRolled).
    if (mode === SHATTER_MODE && canShatter(item)) {
      if (shatterUsed(atkActor)) notes(base, loc("Engine.ShatterUsed"));
      else {
        base.parts = maximizeParts(base.parts);
        base.options ??= {};
        base.options.aaShatter = item.uuid;
        markShatter(atkActor);
        notes(base, loc("Engine.Shatter", { object: shatterLabel(item) }));
      }
    }
    // Obra maestra: los dados del arma repiten los 1 una vez.
    if (hasProp(item, "aaMasterwork")) base.parts = base.parts.map(p => DICE.test(String(p)) ? `${p}r1` : p);

    if (hasProp(item, "aaDemolish") && isObject(tActor)) { base.parts = [`(${base.parts.join(" + ")}) * 2`]; notes(base, loc("Engine.Demolish")); }
    // Munición especial (Asinine): el tipo de daño lo pone la munición cargada; el lanzallamas sólo admite algunas.
    const round = hasProp(item, "aaRounds") ? roundOf(ammo?.flags?.[MODULE_ID]?.round) : null;
    if (round) {
      const flame = item.flags?.[MODULE_ID]?.id === "flame-thrower" || item.system?.ammunition?.type === "bellowsCanister";
      if (flame && !round.flame) notes(base, loc("Engine.RoundNoFlame", { round: loc(`Round.${round.key}`) }));
      else {
        base.options ??= {}; base.options.type = round.type; base.options.types = [round.type];
        notes(base, loc("Engine.Round", { round: loc(`Round.${round.key}`), type: loc(`DamageType.${round.type}`) }));
      }
    }
  }

  const splitRoll = subject?.id === "aaSplitOffhand00" ? (base ?? config.rolls[0]) : null;
  if (splitRoll && (hasProp(item, "aaNimble") || hasTWF(actorOf(config))) && Array.isArray(splitRoll.parts) && !hasModTerm(splitRoll.parts)) {
    splitRoll.parts.push(modTerm(actorOf(config), splitRoll, subject));
  }
  if (base) {
    base.options ??= {};
    const appliedFlat = (base.options._aaFlatUpgrades ??= []);
    if (hasProp(item, "aaStrengthened") && !appliedFlat.includes("aaStrengthened")) {
      base.parts.push("1");
      appliedFlat.push("aaStrengthened");
      notes(base, loc("Engine.Strengthened"));
    }
    if (hasProp(item, "aaHeavyStriking") && !appliedFlat.includes("aaHeavyStriking")) {
      base.parts.push("1");
      appliedFlat.push("aaHeavyStriking");
      notes(base, loc("Engine.HeavyStriking"));
    }
    if (hasProp(item, "aaMuzzleBrake") && !appliedFlat.includes("aaMuzzleBrake")) {
      base.parts.push("2");
      appliedFlat.push("aaMuzzleBrake");
      notes(base, loc("Engine.MuzzleBrake"));
    }
    if (hasProp(item, "aaMartialImp") && !appliedFlat.includes("aaMartialImp")) {
      const mRank = Number(propValue(item, "aaMartialImp")) || 1;
      addCrit(base, config, "1");
      if (mRank >= 2) {
        base.parts.push("1");
        notes(base, loc("Engine.MartialImpDmg"));
      }
      appliedFlat.push("aaMartialImp");
    }
  }
  if (base && hasProp(item, "aaPathBrutal")) {
    base.parts.push("1");
    notes(base, loc("Engine.PathBrutal"));
    const isMeleeNonFin = CONFIG.DND5E.weaponTypeMap?.[item.system?.type?.value] === "melee" && !hasProp(item, "fin");
    if (isMeleeNonFin && hasProp(item, "aaMartialImp")) {
      addCrit(base, config, "1d4");
    }
  }
  if (base && hasProp(item, "aaPathSwift") && mode === "oa") {
    const isMeleeNonFin = CONFIG.DND5E.weaponTypeMap?.[item.system?.type?.value] === "melee" && !hasProp(item, "fin");
    if (isMeleeNonFin && hasProp(item, "aaMartialImp")) {
      base.parts.push("1d4");
      notes(base, loc("Engine.PathSwiftOA"));
    }
  }
  if (base && hasProp(item, "aaArmorSetEdge") && tActor && armorOf(tActor) === "armor") {
    base.parts.push("2");
    notes(base, loc("Engine.ArmorSetEdge"));
  }
  if (base && mode === "aaDoubleDecked" && hasProp(item, "aaDoubleDecked")) {
    notes(base, loc("Engine.DoubleDeckedDmg"));
  }
  // Encantamientos arcanos de MrRhexx en el arma
  const arcane = Array.isArray(item.flags?.[MODULE_ID]?.arcane) ? item.flags[MODULE_ID].arcane : [];
  if (base && arcane.some(e => e.key === "wounding")) notes(base, loc("Engine.Wounding"));
  if (base && arcane.some(e => e.key === "weaponFocus")) {
    const sc = actorOf(config)?.system?.attributes?.spellcasting;
    const scMod = sc ? (Number(actorOf(config)?.system?.abilities?.[sc]?.mod) || 0) : null;
    const curAb = base.options?.ability ?? config.subject?.ability ?? "str";
    const curMod = Number(actorOf(config)?.system?.abilities?.[curAb]?.mod) || 0;
    if (sc && scMod > curMod && base.data) base.data.mod = scMod;
  }
  // Daño extra de los encantamientos (arma o munición), en tiradas aparte con su tipo.
  const ref = base ?? config.rolls[0];
  const extra = (formula, type) => {
    if (base && Array.isArray(base.parts) && foldsExtra()) {
      const t = type || typeOf(item, ref);
      base.parts.push(t === typeOf(item, ref) ? String(formula) : tagType(formula, t));
      return;
    }
    config.rolls.push({
    parts: [formula],
    data: foundry.utils?.deepClone ? foundry.utils.deepClone(ref?.data ?? {}) : { ...(ref?.data ?? {}) },
    options: { type, types: [type], properties: [...(ref?.options?.properties ?? [])] }
  });
  };
  const baked = item.flags?.[MODULE_ID]?.bakedParts ?? {};
  const isBaked = (k) => subject?.type === "attack" && !!baked[k];
  const coatedOil = item.flags?.[MODULE_ID]?.coatedOil ?? ammo?.flags?.[MODULE_ID]?.coatedOil;
  if (coatedOil && isOilActive(coatedOil)) {
    if (base && coatedOil.prep === "swarm") notes(base, loc("Engine.OilSwarm"));
    if (base && coatedOil.prep === "whipping") notes(base, loc("Engine.OilWhipping"));
    const allT = creatureTypesOf(tActor);
    if (coatedOil.baseKey === "slaying" && coatedOil.slayBonus && base) {
      const matches = !tActor || !coatedOil.creature || allT.includes(String(coatedOil.creature).toLowerCase());
      if (matches) {
        base.parts.push(String(coatedOil.slayBonus));
        notes(base, `${coatedOil.name} (+${coatedOil.slayBonus})`);
      }
    } else if (coatedOil.baseKey === "moon" && coatedOil.dmg && hasProp(item, "sil")) {
      if (base) {
        base.parts.push(String(coatedOil.dmg));
        notes(base, `${coatedOil.name} (+${coatedOil.dmg})`);
      } else {
        extra(coatedOil.dmg, typeOf(item, ref));
      }
    } else if (coatedOil.dmg && coatedOil.creature && tActor && !isBaneHandled(item, `oil:${coatedOil.id ?? coatedOil.baseKey}`)) {
      if (allT.includes(String(coatedOil.creature).toLowerCase())) {
        if (base) {
          base.parts.push(String(coatedOil.dmg));
          notes(base, `${coatedOil.name} (+${coatedOil.dmg})`);
        } else {
          extra(coatedOil.dmg, typeOf(item, ref));
        }
      }
    }
  }

  // Recubrimiento de hierba (Hamund): daño extra (p. ej. +1d8 de frío al primer impacto de cada turno).
  const herbDmg = coatingDamage(item, ammo);
  if (herbDmg) {
    // Con Midi-QOL, siempre etiquetado ("1d8[cold]"): así onBuildDamage lo reconoce y no lo duplica aunque el arma
    // haga daño del mismo tipo.
    const tagged = tagType(herbDmg.formula, herbDmg.type);
    if (base && Array.isArray(base.parts) && foldsExtra()) {
      if (!base.parts.includes(tagged)) base.parts.push(tagged);
    } else {
      extra(herbDmg.formula, herbDmg.type);
    }
    if (base) notes(base, `${herbDmg.name} (+${herbDmg.formula})`);
  }

  // Locked & Loaded: propiedades, marcas de fabricante, mods y aceites de arma de fuego
  const llArBonus = hasProp(item, "aaModArcaneReceiver3") ? 3 : hasProp(item, "aaModArcaneReceiver2") ? 2 : hasProp(item, "aaModArcaneReceiver1") ? 1 : 0;
  if (base && hasFault(item, "barrel") && isShot(config.subject)) { base.parts.push("-2"); notes(base, loc("Misfire.BarrelReason")); }
  if (llArBonus && base) {
    base.parts.push(String(llArBonus));
    notes(base, `${loc(`Prop.aaModArcaneReceiver${llArBonus}`)} (+${llArBonus})`);
  }
  if (hasProp(item, "aaLLExplosive")) {
    const ev = String(propValue(item, "aaLLExplosive") || "1d4 fire");
    const em = ev.match(/^(\d+)d(\d+)\s*([a-z]+)?/i);
    if (em) {
      const diceN = Number(em[1]) + (hasProp(item, "aaModVolcanicRifling") ? 2 : 0);
      extra(`${diceN}d${em[2]}`, (em[3] || "fire").toLowerCase());
    }
    if (base) notes(base, loc("Engine.LLExplosive"));
  } else if (hasProp(item, "aaModVolcanicRifling")) {
    extra("2d6", "fire");
    if (base) notes(base, loc("Engine.LLExplosive"));
  }
  if (hasProp(item, "aaLLScatter") && base) notes(base, loc(hasProp(item, "aaModHammerheadChoke") ? "Engine.LLScatterChoke" : "Engine.LLScatter"));
  if (hasProp(item, "aaModHexBreakerRifling") && base) notes(base, loc("Engine.LLModHexBreaker"));
  if (hasProp(item, "aaModKnockOutBarrel") && base) notes(base, loc("Engine.LLNonlethal"));
  if (llBrandOf(item) === "bunkerBreaker" && base) {
    const bbProf = item.system?.proficient !== 0 && (!item.system?.prof || Number(item.system.prof.multiplier) > 0);
    if (tActor && isObject(tActor) && bbProf) {
      const prof = Number(actorOf(config)?.system?.attributes?.prof) || 0;
      if (prof > 0) base.parts.push(String(prof));
    }
    notes(base, loc("Engine.LLBrandBunker"));
  }
  if (hasProp(item, "aaLLSiege") && base) {
    if (tActor && isObject(tActor)) base.parts = [`(${base.parts.join(" + ")}) * 2`];
    notes(base, loc("Engine.LLSiege"));
  }
  if (llBrandOf(item) === "progressCo" && base?.options) {
    if (Array.isArray(base.options.properties) && !base.options.properties.includes("mgc")) base.options.properties.push("mgc");
    else if (base.options.properties instanceof Set) base.options.properties.add("mgc");
  }
  const prismaticType = hasProp(item, "aaModPrismaticFocuser") ? item.flags?.[MODULE_ID]?.prismaticType : null;
  if (prismaticType && base?.options && ["acid", "cold", "fire", "lightning", "necrotic", "poison", "radiant"].includes(prismaticType)) {
    base.options.type = prismaticType;
    base.options.types = [prismaticType];
    notes(base, `${loc("Prop.aaModPrismaticFocuser")}: ${loc(`Damage.${prismaticType}`)}`);
  }
  for (const lo of llOilsOf(item)) {
    if (base && (lo.baseKey === "arcane" || lo.baseKey === "silversteam")) {
      addDamageProp(base, lo.baseKey === "arcane" ? "mgc" : "sil");
      notes(base, lo.name);
    }
    if (lo.bonus && base) {
      base.parts.push(String(lo.bonus));
      notes(base, `${lo.name} (+${lo.bonus})`);
    }
    const t = tActor?.system?.details?.type ?? {};
    const allT = `${t.value ?? ""} ${t.subtype ?? ""} ${t.custom ?? ""}`.toLowerCase();
    if (lo.baseKey === "elemental" && lo.dmg) extra(lo.dmg, lo.dmgType || "fire");
    else if (lo.baseKey === "desecrated" && (!tActor || allT.includes("celestial"))) extra(lo.dmg || "1d6", "necrotic");
    else if (lo.baseKey === "hallowed" && (!tActor || allT.includes("fiend") || allT.includes("undead"))) extra(lo.dmg || "1d6", "radiant");
    else if (lo.baseKey === "slaying" && base && (!tActor || !lo.creature || allT.includes(String(lo.creature).toLowerCase()))) notes(base, loc("Engine.LLOilSlaying", { name: lo.name }));
    else if (lo.baseKey === "blessed" && base) notes(base, loc("Engine.LLOilBlessed"));
    else if (lo.baseKey === "cursed" && base) notes(base, loc("Engine.LLOilCursed"));
    else if (lo.baseKey === "tracer" && base) notes(base, loc("Engine.LLOilTracer"));
    else if (lo.baseKey === "walloping" && base) notes(base, loc("Engine.LLOilWalloping"));
    else if (lo.baseKey === "peacemaker" && base) notes(base, loc("Engine.LLNonlethal"));
  }

  // Nybor's Tome of Enchantments: daño de encantamientos y armas únicas
  const nybor = Array.isArray(item.flags?.[MODULE_ID]?.nybor) ? item.flags[MODULE_ID].nybor : [];
  const nybId = item.flags?.[MODULE_ID]?.id ?? item.system?.identifier;
  const NYB_ELEM = { flaming: "fire", freezing: "cold", shocking: "lightning", corrosive: "acid", booming: "thunder" };
  for (const ne of nybor) {
    const isRare = ne.tier === "rare";
    if (NYB_ELEM[ne.key]) {
      extra(isRare ? "1d6" : "1d4", NYB_ELEM[ne.key]);
      if (base && ne.key === "freezing") notes(base, loc("Engine.NyborFreezing"));
      if (base && ne.key === "booming" && isRare) notes(base, loc("Engine.NyborBooming"));
    }
    if (ne.key === "sacred" && tActor && !isBaneHandled(item, "nybor:sacred")) {
      if (matchesCreatureType(tActor, ["fiend", "undead"])) extra(isRare ? "2d6" : "1d6", "radiant");
    }
    if (ne.key === "vampiric") {
      extra(isRare ? "1d8" : "1d4", "necrotic");
      if (base) notes(base, loc("Engine.NyborVampiric"));
    }
    if (ne.key === "profane") {
      if (isRare) extra("1d6", "necrotic");
      if (base) notes(base, loc("Engine.NyborProfane"));
    }
    if (ne.key === "foeSlayer" && ne.choice && tActor && !isBaneHandled(item, "nybor:foeSlayer")) {
      if (matchesCreatureType(tActor, ne.choice)) extra(isRare ? "2d6" : "1d6", typeOf(item, ref));
    }
    if (ne.key === "executioner") {
      const hp = tActor?.system?.attributes?.hp;
      if (hp && Number(hp.max) > 0 && Number(hp.value) < Number(hp.max) / 2) {
        extra(isRare ? "2d6" : "1d6", typeOf(item, ref));
      } else if (base && !tActor) {
        notes(base, loc("Engine.NyborExecutioner"));
      }
    }
    if (ne.key === "berserker" && isMelee(item)) {
      extra(isRare ? "4" : "2", typeOf(item, ref));
    }
    if (ne.key === "momentous" && base) notes(base, loc("Engine.NyborMomentous"));
    if (ne.key === "avenger" && base) notes(base, loc("Engine.NyborAvenger"));
    if (ne.key === "warMage" && base) notes(base, loc("Engine.NyborWarMage"));
    if (ne.key === "disruptive" && base) notes(base, loc("Engine.NyborDisruptive"));
    if (ne.key === "mageSlayer" && base) notes(base, loc("Engine.NyborMageSlayer", { dc: isRare ? 15 : 13 }));
    if (ne.key === "blinding" && base) notes(base, loc("Engine.NyborBlinding", { dc: isRare ? 15 : 13 }));
    if (ne.key === "petrifying" && base) notes(base, loc("Engine.NyborPetrifying", { dc: isRare ? 15 : 13 }));
  }
  // Encantamientos de clase de Nybor en cualquier objeto equipado del atacante
  const eqNyb = new Set();
  for (const eq of atkActor?.items ?? []) {
    if (!eq.system?.equipped || !Array.isArray(eq.flags?.[MODULE_ID]?.nybor)) continue;
    for (const ne of eq.flags[MODULE_ID].nybor) eqNyb.add(ne.key);
  }
  if (eqNyb.has("barbarian") && isMelee(item)) {
    const raging = atkActor?.statuses?.has?.("rage") || (atkActor?.effects ?? []).some(e => !e.disabled && /\b(rage|furia)\b/i.test(e.name ?? ""));
    if (raging) {
      extra("2", typeOf(item, ref));
      if (base) notes(base, loc("Engine.NyborBarbarian"));
    }
  }
  if (eqNyb.has("ranger") && tActor) {
    const marked = (tActor.effects ?? []).some(e => !e.disabled && /(hunter'?s mark|marca del cazador|favored foe|enemigo predilecto)/i.test(e.name ?? ""));
    if (marked) {
      extra("1d4", typeOf(item, ref));
      if (base) notes(base, loc("Engine.NyborRanger"));
    }
  }
  if (eqNyb.has("monk") && (/unarmed|desarmad|sin armas/i.test(item.name ?? "") || item.system?.type?.value === "natural")) {
    if (base) {
      base.options ??= {};
      base.options.type = "force";
      base.options.types = ["force"];
      if (Array.isArray(base.parts)) base.parts = base.parts.map(pt => typeof pt === "string" ? pt.replace(/\[bludgeoning\]/gi, "[force]") : pt);
      if (Array.isArray(base.options.properties)) {
        if (!base.options.properties.includes("mgc")) base.options.properties.push("mgc");
      } else if (base.options.properties instanceof Set) {
        base.options.properties.add("mgc");
      }
      notes(base, loc("Engine.NyborMonk"));
    }
  }
  if (eqNyb.has("rogue") && /sneak|furtivo/i.test(`${config?.activity?.name ?? ""} ${item.name ?? ""}`)) {
    const rogueLvl = Number(atkActor?.classes?.rogue?.system?.levels) || 1;
    if (base) notes(base, loc("Engine.NyborRogue", { hp: Math.max(1, Math.floor(rogueLvl / 2)) }));
  }
  if (nybId === "nyb-scourge-phlegethos") extra("1d4", "fire");
  if (nybId === "nyb-imp-sting") { extra("1d6", "poison"); if (base) notes(base, loc("Engine.NyborImpSting")); }
  if (nybId === "nyb-false-shot") { extra("1d6", "psychic"); if (base) notes(base, loc("Engine.NyborFalseShot")); }
  if (nybId === "nyb-nybor") { extra("1d6", "force"); if (base) notes(base, loc("Engine.NyborArcaneIgnore")); }
  if (nybId === "nyb-thunderous-maul") { extra("1d6", "thunder"); if (base) notes(base, loc("Engine.NyborBooming")); }
  if (nybId === "nyb-executioners-axe") {
    const hp = tActor?.system?.attributes?.hp;
    if (hp && Number(hp.max) > 0 && Number(hp.value) < Number(hp.max) / 2) extra("1d6", "slashing");
  }
  if ((nybId === "nyb-godsend" || nybId === "nyb-sacred-mace") && tActor && !isBaneHandled(item, `item:${nybId}`)) {
    if (matchesCreatureType(tActor, nybId === "nyb-godsend" ? "fiend" : ["fiend", "undead"])) extra("1d6", nybId === "nyb-godsend" ? "piercing" : "radiant");
  }
  for (const arc of arcane) {
    if (arc.key === "magicalPower" && !isBaked("magicalPower")) {
      const formula = ARCANE_BY_KEY.magicalPower?.tiers?.[arc.tier ?? 0]?.value ?? "1d4";
      extra(formula, arc.choice ?? "fire");
    }
    if (arc.key === "creatureSlaying" && tActor && !isBaneHandled(item, "arcane:creatureSlaying")) {
      if (matchesCreatureType(tActor, arc.choice)) extra("3d8", typeOf(item, ref));
    }
  }
  for (const src of [item, ammo].filter(Boolean)) {
    if (hasProp(src, "aaHeated") && (src !== item || !isBaked("aaHeated"))) {
      const b = item.system?.damage?.base;
      if (b?.denomination) extra(`1d${b.denomination}`, "fire");
    }
    if (hasProp(src, "aaElemental") && propValue(src, "aaElemental") && (src !== item || !isBaked("aaElemental"))) extra("2d4", propValue(src, "aaElemental"));
    if (hasProp(src, "aaExotic") && propValue(src, "aaExotic") && (src !== item || !isBaked("aaExotic"))) extra("1d8", propValue(src, "aaExotic"));
    if (hasProp(src, "aaSlaying") && tActor && !(src === item && isBaneHandled(item, "prop:aaSlaying"))) {
      const kinds = [propValue(src, "aaSlaying")].flat().filter(Boolean);
      if (matchesCreatureType(tActor, kinds)) {
        const isDragonbane = (src.flags?.[MODULE_ID]?.id ?? src.system?.identifier) === "dragonbane-crossbow" && matchesCreatureType(tActor, "dragon");
        extra(isDragonbane ? "2d10" : "2d6", isDragonbane ? "piercing" : typeOf(item, ref));
      }
    }
  }
  const ciFromWeapon = hasProp(item, "aaColdIron") && !isBaneHandled(item, "material:aaColdIron");
  const ciFromAmmo = hasProp(ammo, "aaColdIron");
  if ((ciFromWeapon || ciFromAmmo) && tActor) {
    const isFey = matchesCreatureType(tActor, "fey");
    const isFiend = matchesCreatureType(tActor, "fiend");
    if (isFey) extra("1d4", typeOf(item, ref));
    if (isFey || isFiend) notes(ref, loc("Engine.ColdIron"));
  }
  if (hasProp(item, "aaSawToothed")) {
    if (!matchesCreatureType(tActor, ["construct", "undead"])) {
      extra("1d4", "slashing");
      notes(ref, loc("Engine.SawToothed"));
    }
  }
  const ammoId = ammo?.flags?.[MODULE_ID]?.baseId ?? ammo?.flags?.[MODULE_ID]?.id ?? ammo?.system?.identifier;
  if (ammo?.flags?.[MODULE_ID]?.replaceDamage && base) {
    base.parts = [];
    notes(base, loc("Engine.ReplaceDamage"));
  } else if (ammoId === "druidthorn-ammo" && base) {
    const STEP = { 4: 6, 6: 8, 8: 10, 10: 12 };
    base.parts = base.parts.map(p => {
      const m = String(p).match(/^(\d+)d(\d+)$/);
      return m && STEP[Number(m[2])] ? `${m[1]}d${STEP[Number(m[2])]}` : p;
    });
    notes(base, loc("Engine.DruidthornAmmo"));
  } else if (ammoId === "backbiting-ammo" && base) {
    const bDie = weaponDie(item);
    if (bDie) base.parts.push(bDie);
    notes(base, loc("Engine.BackbitingDmg"));
  }
  if (ammoId === "aa-mini-bullet" && base && base.parts.length) {
    base.parts = [`floor((${base.parts.join(" + ")}) / 2)`];
    notes(base, loc("Engine.MiniBullet"));
  }
  if (ammoId === "aa-slug" && base && hasProp(item, "aaScatter")) {
    const idx = base.parts.findIndex(p => DICE.test(String(p)));
    if (idx >= 0) base.parts[idx] = "1d12";
    base.options ??= {};
    base.options.type = "piercing";
    base.options.types = ["piercing"];
    notes(base, loc("Engine.Slug"));
  }
  const baseAmmoId = ammoId?.endsWith?.("-bolts") ? ammoId.replace(/-bolts$/, "-arrows") : ammoId;
  if (baseAmmoId === "armor-piercing-arrows") {
    ref.parts.push("-4");
    notes(ref, loc("Engine.ArmorPiercingArrowsDmg"));
  }
  const elemMap = { "ice-arrows": "cold", "lightning-arrows": "lightning", "poison-arrows": "poison", "acid-arrows": "acid", "thunder-arrows": "thunder" };
  if (elemMap[baseAmmoId] && ref?.options) {
    ref.options.type = elemMap[baseAmmoId];
    if (Array.isArray(ref.options.types)) ref.options.types = [elemMap[baseAmmoId]];
    notes(ref, loc("Engine.ElementalArrow", { type: loc(`DamageType.${elemMap[baseAmmoId]}`) }));
  }
  if (baseAmmoId === "holy-arrows") extra("1d6", "radiant");
  if (baseAmmoId === "corruption-arrows") extra("1d6", "necrotic");
  if (baseAmmoId === "life-leeching-arrows") extra("2d6", "necrotic");
  if (baseAmmoId === "explosive-arrows") extra("2d6", "force");
  if (ammoId === "arbalest-punch-bolts") extra("1d4", "piercing");
  if (ammoId === "arbalest-siege-bolts") {
    extra("1d6", "piercing");
    notes(ref, loc("Engine.ArbalestSiegeBolts"));
  }
  if (ammoId === "arbalest-impact-bolts") {
    extra("1d6", "force");
    notes(ref, loc("Engine.ArbalestImpactBolts"));
  }
  if (ammoId === "arbalest-whistler-bolts") extra("1d4", "thunder");
  if (ammo?.flags?.[MODULE_ID]?.gcAmmo) {
    const gca = ammo.flags[MODULE_ID].gcAmmo;
    if (gca.dmg && gca.type) extra(gca.dmg, gca.type);
  }
  const fbAmmo = ammo?.flags?.[MODULE_ID]?.fbAmmo;
  if (fbAmmo?.kind === "aether") extra(fbAmmo.dmg || "1d8", fbAmmo.type || "force");
  if (fbAmmo?.kind === "hollowPoint" && base && damageTargets(config).some(t => !t.actor?.items?.some?.(i => i.type === "equipment" && i.system?.equipped && ["light", "medium", "heavy"].includes(i.system?.type?.value)))) {
    const den = base.parts?.[0]?.match?.(/d(\d+)/)?.[1] ?? "8";
    extra(`1d${den}`, base.options?.type || "piercing");
  }
  const fbFlagsD = item.flags?.[MODULE_ID] ?? {};
  const fbAttsD = Array.isArray(fbFlagsD.fbAttachments) ? fbFlagsD.fbAttachments : [];
  if (fbAttsD.includes("fbElementalEnhancer") || fbAttsD.includes("fbAdjElemEnhancer")) {
    extra("1d6", fbFlagsD.fbElemType || "fire");
  }
  if (fbAttsD.includes("fbElementalReceiver") && base?.options) {
    const elem = fbFlagsD.fbRecvType || "fire";
    base.options.type = elem;
    base.options.types = [elem];
    notes(base, `${loc("Gunsmith.Att.fbElementalReceiver.Name")}: ${loc(`Damage.${elem}`)}`);
  }
  // Enlazador etéreo: los incorpóreos son vulnerables a su daño (una vulnerabilidad dobla).
  if (fbAttsD.includes("fbEtherealEntangler") && base && isIncorporeal(tActor)) {
    base.parts = [`(${base.parts.join(" + ")}) * 2`];
    notes(base, loc("Engine.FazEntangler"));
  }
  // Grim Hollow: Tiro fuerte añade +1 + floor(mod FUE / 2) al daño (además de DES).
  if (hasProp(item, "aaStrongDraw") && base) {
    const sdActor = actorOf(config);
    const strMod = Number(sdActor?.system?.abilities?.str?.mod ?? Math.floor(((Number(sdActor?.system?.abilities?.str?.value) || 10) - 10) / 2));
    const bonus = 1 + Math.floor(strMod / 2);
    if (bonus !== 0) {
      base.parts.push(String(bonus));
      notes(base, loc("Engine.GhStrongDrawDmg", { n: bonus >= 0 ? `+${bonus}` : String(bonus) }));
    }
  }
  if (hasProp(item, "aaSet") && (mode === "aaSet" || subject?.activation?.type === "reaction") && base) {
    notes(base, loc("Engine.GhSetNote"));
  }
  if (["oak", "hickory", "adamantine"].includes(fbFlagsD.fbBody) && fbFlagsD.book !== "fazBindlestick" && !hasProp(item, "aaBlackpowder") && base) {
    base.parts.push("1");
    notes(base, loc("Engine.FazBowDmg"));
  }
  const gcItemId = item.flags?.[MODULE_ID]?.baseId ?? item.flags?.[MODULE_ID]?.id ?? item.system?.identifier;
  if (gcItemId === "gc-reapers-hand" && targetsOf(config).some(t => /good|bueno/i.test(String(t.actor?.system?.details?.alignment ?? "")) && !/evil|malvado/i.test(String(t.actor?.system?.details?.alignment ?? "")))) {
    extra("2d10", "psychic");
  }
  if (item.flags?.[MODULE_ID]?.gcSongfireBonus && base) {
    base.parts.push("@abilities.cha.mod");
    notes(base, loc("Guns.GcSongfireNote"));
    if (typeof item.setFlag === "function") Promise.resolve(item.setFlag(MODULE_ID, "gcSongfireBonus", false)).catch(() => {});
  }
  const eaExtra = ammo?.flags?.[MODULE_ID]?.extraDamage;
  if (eaExtra) {
    if (ammoId === "hemmorhaging-ammo") {
      extra(eaExtra.formula, typeOf(item, ref));
    } else if (ammoId === "blackshard" && matchesCreatureType(tActor, "undead")) {
      notes(ref, loc("Engine.BlackshardUndead"));
    } else if (eaExtra.dragonFormula) {
      if (matchesCreatureType(tActor, "dragon")) {
        extra(eaExtra.dragonFormula, eaExtra.type);
        ref?.parts?.push?.("1");
        notes(ref, loc("Engine.DragontoothDragon"));
      } else {
        extra(eaExtra.formula, eaExtra.type);
      }
    } else if (eaExtra.smiteVs) {
      extra(matchesCreatureType(tActor, eaExtra.smiteVs) ? "3d8" : eaExtra.formula, eaExtra.type);
    } else if (eaExtra.vs === "metal") {
      if (tActor && wearsMetal(tActor)) extra(eaExtra.formula, eaExtra.type);
    } else if (Array.isArray(eaExtra.vs)) {
      if (tActor && matchesCreatureType(tActor, eaExtra.vs)) {
        extra(eaExtra.formula, eaExtra.type);
        if (ammoId === "rusting-ammo" || ammoId === "splashshot") ref?.parts?.push?.("1");
      }
    } else {
      extra(eaExtra.formula, eaExtra.type);
      if (ammoId === "vampiric-ammo") notes(ref, loc("Engine.VampiricAmmo"));
    }
  }
  if ((hasProp(item, "aaVoltaic") && !isBaked("aaVoltaic")) || hasProp(ammo, "aaVoltaic")) extra("1d4", "lightning");
  if (ref && (hasProp(item, "aaShredding") || hasProp(ammo, "aaShredding"))) notes(ref, loc("Engine.Shredding"));
  if (ref && (hasProp(item, "aaCoverBreaking") || hasProp(ammo, "aaCoverBreaking"))) notes(ref, loc("Engine.CoverBreaking"));
  if (hasProp(item, "aaPrecise")) {
    const t = Math.min(3, Math.max(1, Number(propValue(item, "aaPrecise")) || 1));
    ref?.parts?.push?.(String(t));
    notes(ref, loc("Engine.Precise", { n: t }));
  }
  if (hasProp(item, "aaCompositeDraw")) {
    const strMod = Number(item.parent?.system?.abilities?.str?.mod) || 0;
    if (strMod > 0) ref?.parts?.push?.("@abilities.str.mod");
  }
  if (hasProp(item, "aaVengeful") && tActor && !isBaneHandled(item, "prop:aaVengeful")) {
    const vc = String(item.flags?.[MODULE_ID]?.vengefulCreature ?? "").toLowerCase();
    if (vc && matchesCreatureType(tActor, vc)) {
      const dice = { 1: "1d4", 2: "1d6", 3: "1d8", 4: "1d12" }[Number(propValue(item, "aaVengeful")) || 1] ?? "1d4";
      extra(dice, typeOf(item, ref));
    }
  }
  if (hasProp(item, "aaBlessedMod") && tActor && !isBaneHandled(item, "prop:aaBlessedMod")) {
    if (matchesCreatureType(tActor, ["fiend", "undead"])) extra("2d10", "radiant");
  }
  if (hasProp(item, "aaElementalEdge") && !isBaked("aaElementalEdge")) {
    const lvl = Math.min(2, Math.max(1, Number(propValue(item, "aaElementalEdge")) || 1));
    const dmgType = item.flags?.[MODULE_ID]?.elementalEdgeType || "fire";
    extra(lvl >= 2 ? "1d6" : "1d4", dmgType);
  }
  const actorArmor = item.parent?.items?.filter?.(i => i.type === "equipment" && i.system?.equipped) ?? [];
  const itemId = item.flags?.[MODULE_ID]?.id ?? item.system?.identifier;
  const isUnarmed = itemId === "unarmed-strike" || item.system?.type?.value === "natural" || /unarmed|desarmad/i.test(item.name ?? "");
  if (isUnarmed && actorArmor.some(a => hasProp(a, "aaFingerblades"))) {
    extra("1", "slashing");
  }
  if ((isUnarmed || hasProp(item, "thr")) && actorArmor.some(a => hasProp(a, "aaSparkBracers"))) {
    extra("1d4", "lightning");
  }
  if (ammoId === "broadhead-arrows" && tActor && armorOf(tActor) === "none") {
    extra("1d6", "piercing");
    notes(ref, loc("Engine.BroadheadArrows"));
  }
  const cPoison = item.flags?.[MODULE_ID]?.coatedPoison ?? ammo?.flags?.[MODULE_ID]?.coatedPoison ?? null;
  if (cPoison && ref) {
    notes(ref, `${cPoison.name}: ${String(cPoison.ability || "con").toUpperCase()} ${loc("Herbal.NextDc", { dc: cPoison.dc })}${cPoison.damage ? ` (${cPoison.damage})` : ""}`);
  }
  const aBrands = activeBrands(item, actorOf(config));
  if (aBrands.length) {
    const aLvl = actorLevel(actorOf(config));
    if (base) {
      base.options ??= {};
      base.options._aaBrandsApplied = true;
      base.options._aaBrandTokens = [];
    }
    if (base && aBrands.some(b => b.key === "magicalPlus1")) {
      base.parts.push("1");
      base.options._aaBrandTokens.push("1");
      notes(base, loc("Brand.Name.magicalPlus1"));
    }
    if (base && aBrands.some(b => b.key === "forceReach")) {
      base.options ??= {};
      base.options.type = "force";
      base.options.types = ["force"];
      notes(base, loc("Brand.Name.forceReach"));
    }
    const unbakedPotency = aBrands.filter(b => (b.key === "damagePotencyLesser" || b.key === "damagePotencyGreater") && !isBaked(`brand_${b.level}_${b.key}`)).length;
    const bDen = Number(item.system?.damage?.base?.denomination) || 0;
    if (base && unbakedPotency > 0 && bDen) {
      base.parts.push(`${unbakedPotency}d${bDen}`);
      notes(base, loc("Engine.BrandPotency", { n: unbakedPotency }));
    }
    for (const eb of aBrands.filter(b => b.key === "elementalStrike" && !isBaked(`brand_${b.level}_${b.key}`))) {
      extra("1d4", eb.choice || "fire");
    }
    for (const _fb of aBrands.filter(b => b.key === "forceDart" && !isBaked(`brand_${b.level}_${b.key}`))) {
      extra("1d4", "force");
    }
    for (const _mb of aBrands.filter(b => b.key === "mentalWound" && !isBaked(`brand_${b.level}_${b.key}`))) {
      extra("1d4", "psychic");
    }
    if (aBrands.some(b => b.key === "mentalWound")) notes(ref, loc("Engine.BrandMentalWound"));
    for (const _sb of aBrands.filter(b => b.key === "sappingStrike" && !isBaked(`brand_${b.level}_${b.key}`))) {
      extra("1d6", "necrotic");
    }
    if (aBrands.some(b => b.key === "sappingStrike")) notes(ref, loc("Engine.BrandSapping"));
    if (aBrands.some(b => b.key === "dreadful") && statusesOf(tActor).has("frightened") && base) {
      base.parts.push(String(aLvl));
      base.options._aaBrandTokens.push(`dread:${aLvl}`);
      notes(base, `${loc("Brand.Name.dreadful")} (+${aLvl})`);
    }
    if (aBrands.some(b => b.key === "etherealStrike") && tActor && base) {
      const tStr = `${tActor.name ?? ""} ${tActor.system?.details?.type?.subtype ?? ""} ${tActor.system?.details?.type?.custom ?? ""}`.toLowerCase();
      if (/ghost|specter|wraith|banshee|shadow|allip|will-o|ethereal|incorporeal|fantasma|espectro|aparici|sombra|et[eé]re|incorp[oó]re/.test(tStr)) {
        base.parts.push(String(aLvl));
        base.options._aaBrandTokens.push(`eth:${aLvl}`);
        notes(base, `${loc("Brand.Name.etherealStrike")} (+${aLvl})`);
      }
    }
    if (aBrands.some(b => b.key === "shrapnel") && ref) {
      const pb = Number(actorOf(config)?.system?.attributes?.prof) || 2;
      notes(ref, loc("Engine.BrandShrapnel", { pb }));
    }
    if (aBrands.some(b => b.key === "cripple") && ref) notes(ref, loc("Engine.BrandCripple"));
    if (aBrands.some(b => b.key === "bloodReader") && ref) notes(ref, loc("Engine.BrandBloodReader"));
  }
  // Objetos mágicos con nombre propio: lo que suman el arma, su munición y los guantes (data/magic-*-fx.mjs).
  if (base) for (const f of magic.flat) { base.parts.push(String(f.n)); notes(base, f.why); }
  for (const d of magic.dice) { extra(d.formula, d.type ?? typeOf(item, ref)); if (ref) notes(ref, d.why); }
  if (ref) for (const n of magic.notes) notes(ref, n);
  if (base && magic.fistDie) base.parts = betterFist(base.parts, magic.fistDie);
  if (base && magic.fistType) { base.options ??= {}; base.options.type = magic.fistType; base.options.types = [magic.fistType]; }
  if (base && magic.magic) {
    const props = ((base.options ??= {}).properties ??= []);
    if (props instanceof Set) props.add("mgc"); else if (!props.includes("mgc")) props.push("mgc");
  }
  // Forged in Magic: Reforged — armas únicas
  if (itemId === "fimr-beltines-kiss" && !isBaneHandled(item, "item:fimr-beltines-kiss")) {
    if (matchesCreatureType(tActor, "undead")) {
      extra("2d6", "radiant");
      notes(ref, loc("Engine.BeltinesKiss"));
    } else if (!tActor && ref) {
      notes(ref, loc("Engine.BeltinesKiss"));
    }
  }
  // Forged in Magic: Reforged — materiales especiales
  if (ref && hasProp(item, "aaFervidite")) {
    const props = ref.options?.properties;
    if (props instanceof Set) { props.add("ada"); props.add("sil"); }
    else if (Array.isArray(props)) {
      if (!props.includes("ada")) props.push("ada");
      if (!props.includes("sil")) props.push("sil");
    }
    notes(ref, loc("Engine.FerviditeWeapon"));
  }
  if (matchesCreatureType(tActor, "fiend")) {
    if (ref && hasProp(item, "aaSarishanSteel")) {
      const props = ref.options?.properties;
      if (props instanceof Set) props.add("mgc");
      else if (Array.isArray(props) && !props.includes("mgc")) props.push("mgc");
      notes(ref, loc("Engine.SarishanWeapon"));
    }
    if (hasProp(item, "aaTemperedSarishan")) {
      const isSmite = Boolean(
        /smite|castigo/i.test(subject?.name ?? "")
        || (atkActor?.effects ?? []).some(e => !e.disabled && /smite|castigo/i.test(e.name ?? ""))
      );
      extra(isSmite ? "1d10" : "1d6", "radiant");
      notes(ref, loc("Engine.TemperedSarishan"));
    }
  }
  // Materials of the Realms — bonificadores y daños adicionales
  const tTypeFimr = String(tActor?.system?.details?.type?.value ?? "").toLowerCase();
  const MOTR_DMG1 = [
    "aaAbyssalBloodiron", "aaArandur", "aaBaatorianSteel", "aaBloodGlass", "aaBloodMetal",
    "aaCalomel", "aaCrysteel", "aaDlarun", "aaFeverIron", "aaFlametouched", "aaGreenStarmetal",
    "aaKheferu", "aaOrichalcum", "aaPandemicSilver", "aaRimefireIce", "aaSerren",
    "aaSolarianTruesteel", "aaStygianIce", "aaZardazik", "aaBluewood", "aaDuskwood"
  ];
  const motrD1 = MOTR_DMG1.find(k => hasProp(item, k) || hasProp(ammo, k));
  if (motrD1 && ref) {
    ref.parts.push("1");
    notes(ref, `${loc(`Prop.${motrD1}`)} (+1)`);
  }
  const motrD3 = ["aaGithsilver", "aaThinaun"].find(k => hasProp(item, k));
  if (motrD3 && ref) {
    ref.parts.push("3");
    notes(ref, `${loc(`Prop.${motrD3}`)} (+3)`);
  }
  if (hasProp(item, "aaBaatorianSteel")) {
    const nDice = Math.max(1, Number(item.system?.damage?.base?.number) || 1);
    extra(String(nDice), "necrotic");
    notes(ref, loc("Engine.BaatorianSteel", { n: nDice }));
  }
  if (hasProp(item, "aaGithsilver")) {
    extra("3d10", "psychic");
    notes(ref, loc("Engine.Githsilver"));
  }
  if (hasProp(item, "aaGehennanMorghuth") && ref) {
    ref.parts.push("-1");
    ref.options ??= {};
    ref.options.type = "poison";
    ref.options.types = ["poison"];
    notes(ref, loc("Engine.GehennanMorghuth"));
  }
  if (hasProp(item, "aaByeshk") && ref && ["fiend", "celestial"].includes(tTypeFimr)) {
    const props = ref.options?.properties;
    if (props instanceof Set) props.add("mgc");
    else if (Array.isArray(props) && !props.includes("mgc")) props.push("mgc");
    notes(ref, loc("Engine.Byeshk"));
  }
  if (hasProp(item, "aaArandur") || hasProp(item, "aaSolarianTruesteel")) {
    notes(ref, loc("Engine.CritReroll1"));
  }
  if (hasProp(item, "aaGreenStarmetal") && ["fiend", "celestial", "fey", "elemental", "aberration"].includes(tTypeFimr)) {
    notes(ref, loc("Engine.GreenStarmetal"));
  }
  if (hasProp(item, "aaPandemicSilver") && ref) notes(ref, loc("Engine.PandemicSilver"));
  if (hasProp(item, "aaStygianIce") && ref) notes(ref, loc("Engine.StygianIce"));
  if (hasProp(item, "aaBloodMetal") && ref && /orc|orco/i.test(`${tActor?.name ?? ""} ${tActor?.system?.details?.type?.subtype ?? ""}`)) notes(ref, loc("Engine.BloodMetal"));
  if (hasProp(item, "aaThinaun") && ref) notes(ref, loc("Engine.Thinaun"));
  const runeKey = item.flags?.[MODULE_ID]?.runestone?.key;
  if (runeKey) {
    if (runeKey === "dragonbane" && matchesCreatureType(tActor, "dragon") && !isBaneHandled(item, "rune:dragonbane")) {
      extra("2d6", typeOf(item, ref));
      notes(ref, loc("Engine.RuneDragonbane"));
    }
    if (runeKey === "giantSlayer" && matchesCreatureType(tActor, "giant") && !isBaneHandled(item, "rune:giantSlayer")) {
      extra("2d6", typeOf(item, ref));
      notes(ref, loc("Engine.RuneGiantSlayer"));
    }
    if (runeKey === "wolfsbane" && matchesCreatureType(tActor, "shapechanger")) {
      extra("2d6", "radiant");
      notes(ref, loc("Engine.RuneWolfsbane"));
    }
    if (runeKey === "tempest" && !isBaked("tempest")) {
      extra("1d10", "lightning");
      notes(ref, loc("Engine.RuneTempest"));
    }
    const fimrElem = { "fimr:fire": "fire", "fimr:frost": "cold", "fimr:lightning": "lightning", "fimr:necrotic": "necrotic", "fimr:thunder": "thunder" }[runeKey];
    if (fimrElem) {
      extra("1d6", fimrElem);
      notes(ref, `${loc(`Rune.Name.${runeKey}`)} (+1d6)`);
    }
    if (runeKey === "fimr:might" && base) {
      base.parts.push("1");
      notes(base, `${loc("Rune.Name.fimr:might")} (+1)`);
    }
    if (runeKey === "fimr:sanctified" && tActor && matchesCreatureType(tActor, ["undead", "fiend"]) && !isBaneHandled(item, "rune:fimr:sanctified")) {
      extra("1d6", "radiant");
      notes(ref, `${loc("Rune.Name.fimr:sanctified")} (+1d6)`);
    }
    if (runeKey === "fimr:hatred" && base) {
      const hChoice = item.flags?.[MODULE_ID]?.runestone?.choice;
      if (hChoice && tActor && matchesCreatureType(tActor, hChoice) && !isBaneHandled(item, "rune:fimr:hatred")) {
        extra("1d6", typeOf(item, ref));
        notes(base, `${loc("Rune.Name.fimr:hatred")} (+1d6)`);
      } else {
        notes(base, loc("Rune.Desc.fimr:hatred"));
      }
    }
    if (runeKey === "fimr:vampiric" && base) {
      notes(base, loc("Rune.Desc.fimr:vampiric"));
    }
  }
  } finally {
    if (_aaBefore) recordPreDamageSnapshot(item, _aaBefore, base, subjectOf(config)?.id ?? null);
  }
}

const HARDENED = "aaHardened000000";
const actOf = (item, id) => item?.system?.activities?.get?.(id) ?? item?.system?.activities?.[id] ?? null;
/** ¿Le queda a esta pieza su uso para parar un crítico? */
const spareUse = (item, id) => { const u = actOf(item, id)?.uses; return !!u && (Number(u.spent) || 0) < (Number(u.max) || 0); };
/** Lo que puede parar un crítico una vez: el escudo desafiante (reacción; vuelve en un descanso corto) antes que lo endurecido. */
function critStopper(victim) {
  const worn = [...(victim?.items ?? [])].filter(i => i.system?.equipped);
  const free = !["incapacitated", "stunned", "paralyzed", "unconscious", "petrified"].some(s => victim?.statuses?.has?.(s)) && !globalThis.MidiQOL?.hasUsedReaction?.(victim);
  const shield = free ? worn.find(i => hasProp(i, "aaDefiant") && spareUse(i, DEFIANT)) : null;
  if (shield) return { item: shield, id: DEFIANT, note: "Engine.DefiantShield" };
  const plates = worn.find(i => hasProp(i, "aaHardened") && spareUse(i, HARDENED));
  return plates ? { item: plates, id: HARDENED, note: "Engine.HardenedPlates" } : null;
}
/** Gasta el uso de la pieza que acaba de parar un crítico (y la reacción, si es el escudo). Lo hace el cliente del DJ. */
async function spendHardened({ uuid, id = HARDENED }) {
  const item = await fromUuid(uuid);
  if (!spareUse(item, id)) return;
  await item.update({ [`system.activities.${id}.uses.spent`]: (Number(actOf(item, id).uses.spent) || 0) + 1 });
  if (id === DEFIANT && item.actor) await globalThis.MidiQOL?.setReactionUsed?.(item.actor);
}

/** La armadura de adamantina del objetivo (o la que lo imita) convierte el crítico en un golpe normal. Vale contra cualquier arma. */
function cancelCrit(process, config) {
  if (!(config.options.isCritical ?? process.isCritical ?? process.config?.isCritical)) return false;
  const victim = damageTargets(process)[0]?.actor;
  const armor = victim?.system?.attributes?.ac?.equippedArmor;
  const hardened = (Array.isArray(armor?.flags?.[MODULE_ID]?.arcane) ? armor.flags[MODULE_ID].arcane : []).some(e => e.key === "hardenedArmor");
  // Endurecida y Desafiante: un uso. Se gasta al tirar el daño, no al abrir la ventana.
  const spare = critStopper(victim);
  const why = armor?.system?.properties?.has?.("ada") || hardened ? (hardened ? "Engine.HardenedArmor" : "Engine.Adamantine")
    : armor && enchantsOf(armor).some(e => e.key === "adamantine") ? "Engine.NyborAdamantine" : null;
  if (!why && !spare) return false;
  config.options.isCritical = false;
  if (!why) { config.options.aaHardened = { uuid: spare.item.uuid, id: spare.id }; notes(config, loc(spare.note, { item: spare.item.name })); return true; }
  notes(config, loc(why));
  return true;
}

/** Con el crítico decidido (vale para el diálogo y para la tirada rápida). */
export function onBuildDamage(process, config, index = 0) {
  const item = itemOf(process);
  if (!item || !config?.options || index !== 0) return;
  if ((item.flags?.[MODULE_ID]?.id ?? item.system?.identifier) === "drunkards-healing-potion" && Array.isArray(config.parts)) {
    const drinker = targetsOf(process)[0]?.actor ?? actorOf(process);
    if (drinker?.statuses?.has?.("poisoned")) {
      const i = config.parts.findIndex(p => DICE.test(String(p)));
      if (i >= 0) config.parts[i] = "6d4";
      const bi = config.parts.indexOf("6");
      if (bi >= 0) config.parts[bi] = "10";
      notes(config, loc("Engine.DrunkardsBonus"));
    }
    return;
  }
  if (item.type === "spell" && Array.isArray(config.parts)) {
    const isHeal = config.options?.type === "healing" || (Array.isArray(config.options?.types) && config.options.types.includes("healing")) || (config.options?.types instanceof Set && config.options.types.has("healing"));
    const hTarget = targetsOf(process)[0]?.actor ?? actorOf(process);
    if (isHeal && hTarget?.items?.some?.(i => i.system?.equipped && hasProp(i, "aaFrystalline"))) {
      config.parts = config.parts.map(pt => DICE.test(String(pt)) && !String(pt).endsWith("r1") ? `${pt}r1` : pt);
      notes(config, loc("Engine.FrystallineHeal"));
    }
    return;
  }
  if (item.type !== "weapon") return;
  const gcWId = item.flags?.[MODULE_ID]?.baseId ?? item.flags?.[MODULE_ID]?.id ?? item.system?.identifier;
  const subject = subjectOf(process);
  if (isMagicAct(item, subject)) return;
  const rawMode = config.attackMode ?? config.options.attackMode ?? process.attackMode ?? process.config?.attackMode ?? process.formData?.attackMode ?? subject?.attackMode ?? null;
  const mode = resolveAttackMode(item, subject, rawMode);
  const atkActorEarly = actorOf(process);
  const rawAmmoEarly = process.ammunition ?? process.config?.ammunition ?? config.ammunition ?? config.options?.ammunition ?? null;
  const ammoEarly = rawAmmoEarly && typeof rawAmmoEarly === "object" ? rawAmmoEarly : (typeof rawAmmoEarly === "string" ? atkActorEarly?.items?.get?.(rawAmmoEarly) : null);
  const hasEqBalancedEarly = isMelee(item) && atkActorEarly?.items && [...atkActorEarly.items].some(eq => eq.system?.equipped && hasProp(eq, "aaBalanced"));
  // Lo primero: si la tirada se rehízo, como estaba (también lo que da otro objeto equipado). Con foto no se suma nada más.
  const restored = restorePreDamage(item, subject, config);
  if (!touched(item) && !touched(ammoEarly) && mode !== "twoHanded" && mode !== SHATTER_MODE && !hasEqBalancedEarly && !restored) { cancelCrit(process, config); return; }
  // Recubrimiento de hierba con Midi-QOL: va en la tirada base; si la configuración se reconstruyó, se repone sin duplicar.
  const herbDmgB = foldsExtra() && Array.isArray(config.parts) ? coatingDamage(item, ammoEarly) : null;
  if (herbDmgB) {
    const part = tagType(herbDmgB.formula, herbDmgB.type);
    if (!hasAtoms(atomsOf(config.parts), atomsOf([part]))) config.parts.push(part);
  }
  if (subject?.damage?.includeBase !== false) {
    applyModeDice(item, config, mode);
    const atkActor = actorOf(process);
    const needStr = (hasProp(item, "aaAgile") && mode !== "twoHanded") || (hasProp(item, "aaOneHandFinesse") && mode === "twoHanded");
    if (needStr && (config.options?.ability ?? subject?.ability) === "dex" && config.data) {
      config.data.mod = Number(atkActor?.system?.abilities?.str?.mod) || 0;
    }
    const eqBalanced = isMelee(item) && atkActor?.items && [...atkActor.items].some(eq => eq.system?.equipped && hasProp(eq, "aaBalanced"));
    if ((eqBalanced || (hasProp(item, "aaBalanced") && isMelee(item))) && atkActor) {
      const strV = Number(atkActor.system?.abilities?.str?.value) || 10;
      const dexV = Number(atkActor.system?.abilities?.dex?.value) || 10;
      const strM = Number(atkActor.system?.abilities?.str?.mod) || 0;
      const dexM = Number(atkActor.system?.abilities?.dex?.mod) || 0;
      if (Math.abs(strV - dexV) <= 4 && dexM > strM && (config.options?.ability ?? subject?.ability) !== "dex" && config.data) {
        config.data.mod = dexM;
        if (!config.options?.aaNotes?.includes(loc("Engine.Balanced"))) notes(config, loc("Engine.Balanced"));
      }
    }
    // Midi-QOL rehace la tirada al abrir la ventana y se pierde lo que se añadió antes: se asegura aquí, sin duplicar.
    if (Array.isArray(config.parts) && !restored) {
      const note = (text) => { if (!config.options?.aaNotes?.includes(text)) notes(config, text); };
      if (addsOffhandMod(item, mode, subject, actorOf(process)) && !hasModTerm(config.parts)) {
        config.parts.push(modTerm(actorOf(process), config, subject, item));
        if (hasProp(item, "aaNimble")) note(loc("Engine.Nimble"));
      }
      if (getSetting("firearmsCommon") && hasProp(item, "aaBlackpowder")) {
        const b = item.system?.damage?.base;
        const baseDieStr = b?.denomination ? `${Number(b.number) || 1}d${b.denomination}` : null;
        const i = config.parts.findIndex(p => DICE.test(String(p)));
        if (i >= 0 && baseDieStr && String(config.parts[i]) === baseDieStr) {
          config.parts[i] = `${(Number(b.number) || 1) + 1}d${b.denomination}`;
        }
        config.parts = config.parts.filter(p => p !== "@mod");
      }
      const at = config.parts.findIndex(p => DICE.test(String(p)));
      if (at >= 0) {
        const faces = Number(atkActor?.system?.scale?.monk?.die?.faces ?? atkActor?.system?.scale?.monk?.["martial-arts"]?.faces) || 0;
        const cur = String(config.parts[at]).match(DICE);
        if (hasProp(item, "aaMonk") && isMonk(atkActor) && cur && cur[1] === "1" && faces > Number(cur[2])) {
          config.parts[at] = `1d${faces}`;
          note(loc("Engine.MartialArts", { die: `1d${faces}` }));
        }
      }
      const die = weaponDie(item);
      const tActor = damageTargets(process)[0]?.actor ?? null;
      const want = die ? extraWeaponDice(item, mode, subject, tActor) : 0;
      const have = config.parts.slice(1).filter(p => p === die).length;
      for (let k = have; k < want; k++) config.parts.push(die);
      const held = die ? heldBackAttacks(item, mode, subject, atkActor) : 0;
      if (held && hasModTerm(config.parts) && !hasAtoms(atomsOf(config.parts), [`${held} * @mod`])) { config.parts.push(`${held} * @mod`); note(loc(hasProp(item, "aaUnwieldy") ? "Engine.HeldBack" : "Engine.HeldShot", { n: held })); }
      if (have < want && hasProp(item, "aaExecute") && EXECUTE.some(st => statusesOf(tActor).has(st))) note(loc("Engine.Execute"));
      if (hasProp(item, "aaMasterwork")) {
        config.parts = config.parts.map(p => DICE.test(String(p)) ? `${p}r1` : p);
      }
      if (hasProp(item, "aaDemolish") && isObject(tActor)) {
        const joined = config.parts.join(" + ");
        if (!/^\(.*\)\s*\*\s*2$/.test(joined)) {
          config.parts = [`(${joined}) * 2`];
          note(loc("Engine.Demolish"));
        }
      }
      const rawAmmo = process.ammunition ?? process.config?.ammunition ?? config.ammunition ?? config.options?.ammunition ?? null;
      const ammo = rawAmmo && typeof rawAmmo === "object" ? rawAmmo : (typeof rawAmmo === "string" ? atkActor?.items?.get?.(rawAmmo) : null);
      const round = hasProp(item, "aaRounds") ? roundOf(ammo?.flags?.[MODULE_ID]?.round) : null;
      if (round) {
        const flame = item.flags?.[MODULE_ID]?.id === "flame-thrower" || item.system?.ammunition?.type === "bellowsCanister";
        if (flame && !round.flame) note(loc("Engine.RoundNoFlame", { round: loc(`Round.${round.key}`) }));
        else {
          config.options ??= {};
          config.options.type = round.type;
          config.options.types = [round.type];
          note(loc("Engine.Round", { round: loc(`Round.${round.key}`), type: loc(`DamageType.${round.type}`) }));
        }
      }
    }
  }
  if (mode === "twinNock" && Array.isArray(config.parts)) {
    const idx = config.parts.findIndex(p => /\b(\d*)d(6|8|10|12)\b/i.test(String(p)));
    if (idx >= 0) {
      const stepDown = { "12": "10", "10": "8", "8": "6", "6": "4" };
      config.parts[idx] = String(config.parts[idx]).replace(/\b(\d*)d(6|8|10|12)\b/i, (_m, n, d) => `${n || ""}d${stepDown[d] || "4"}`);
    }
    notes(config, loc("Mode.twinNock"));
  }
  if (!restored && subject?.id === "aaSplitOffhand00" && (hasProp(item, "aaNimble") || hasTWF(actorOf(process))) && Array.isArray(config.parts) && !hasModTerm(config.parts)) config.parts.push(modTerm(actorOf(process), config, subject, item));
  if ((item.flags?.[MODULE_ID]?.id ?? item.system?.identifier) === "heavy-draw-bow" && !restored && Array.isArray(config.parts) && !config.parts.includes("@abilities.str.mod")) {
    const strMod = Number(actorOf(process)?.system?.abilities?.str?.mod) || 0;
    if (strMod !== 0) config.parts.push("@abilities.str.mod");
  }
  if (!restored && hasProp(item, "aaCrippling") && Array.isArray(config.parts)) {
    const used = config.options?.ability ?? subject?.ability ?? item.abilityMod ?? "str";
    const extraAb = used === "dex" ? "str" : "dex";
    const token = `@abilities.${extraAb}.mod`;
    if (!config.parts.includes(token)) {
      const mod = Number(actorOf(process)?.system?.abilities?.[extraAb]?.mod) || 0;
      if (mod !== 0) config.parts.push(token);
    }
  }
  if (Array.isArray(config.parts) && !restored) {
    const flatApplied = Array.isArray(config.options?._aaFlatUpgrades) ? config.options._aaFlatUpgrades : null;
    const flatNeed = [];
    if (hasProp(item, "aaStrengthened")) flatNeed.push(["aaStrengthened", "1", "Engine.Strengthened"]);
    if (hasProp(item, "aaHeavyStriking")) flatNeed.push(["aaHeavyStriking", "1", "Engine.HeavyStriking"]);
    if (hasProp(item, "aaMuzzleBrake")) flatNeed.push(["aaMuzzleBrake", "2", "Engine.MuzzleBrake"]);
    if (hasProp(item, "aaMartialImp")) {
      const mRank = Number(propValue(item, "aaMartialImp")) || 1;
      if (!flatApplied?.includes("aaMartialImp")) {
        config.options ??= {};
        addCrit(config, process, "1");
        (config.options._aaFlatUpgrades ??= []).push("aaMartialImp");
      }
      if (mRank >= 2) flatNeed.push(["aaMartialImp", "1", "Engine.MartialImpDmg"]);
    }
    if (flatNeed.length) {
      config.options ??= {};
      const list = (config.options._aaFlatUpgrades ??= []);
      const countIn = (arr, tok) => arr.filter(p => String(p).trim() === tok).length;
      const needByTok = {};
      for (const [, tok] of flatNeed) needByTok[tok] = (needByTok[tok] || 0) + 1;
      const rebuilt = !flatApplied || Object.entries(needByTok).some(([tok, n]) => countIn(config.parts, tok) < n);
      if (rebuilt) {
        const addedByTok = {};
        for (const [key, tok, noteKey] of flatNeed) {
          if (!list.includes(key)) list.push(key);
          const have = countIn(config.parts, tok);
          const added = addedByTok[tok] || 0;
          if (have < needByTok[tok]) {
            config.parts.push(tok);
            addedByTok[tok] = added + 1;
            if (!config.options.aaNotes?.includes(loc(noteKey))) notes(config, loc(noteKey));
          }
        }
      }
    }
  }
  if (!touched(item)) { cancelCrit(process, config); return; }
  const tActorPre = damageTargets(process)[0]?.actor ?? null;
  const preTokens = config.options?._aaBrandTokens;
  const partsRebuilt = !config.options?._aaBrandsApplied || (Array.isArray(preTokens) && preTokens.includes("1") && !config.parts?.includes?.("1"));
  if (partsRebuilt && !restored && Array.isArray(config.parts)) {
    const bBrands = activeBrands(item, actorOf(process));
    if (bBrands.length) {
      const bLvl = actorLevel(actorOf(process));
      if (bBrands.some(b => b.key === "magicalPlus1")) {
        config.parts.push("1");
        notes(config, loc("Brand.Name.magicalPlus1"));
      }
      if (bBrands.some(b => b.key === "dreadful") && statusesOf(tActorPre).has("frightened")) {
        config.parts.push(String(bLvl));
        notes(config, `${loc("Brand.Name.dreadful")} (+${bLvl})`);
      }
      if (bBrands.some(b => b.key === "etherealStrike") && tActorPre) {
        const tStr = `${tActorPre.name ?? ""} ${tActorPre.system?.details?.type?.subtype ?? ""} ${tActorPre.system?.details?.type?.custom ?? ""}`.toLowerCase();
        if (/ghost|specter|wraith|banshee|shadow|allip|will-o|ethereal|incorporeal|fantasma|espectro|aparici|sombra|et[eé]re|incorp[oó]re/.test(tStr)) {
          config.parts.push(String(bLvl));
          notes(config, `${loc("Brand.Name.etherealStrike")} (+${bLvl})`);
        }
      }
    }
  }
  if (tActorPre && (isObject(tActorPre) || matchesCreatureType(tActorPre, "construct")) && activeBrands(item, actorOf(process)).some(b => b.key === "siegeWeapon")) {
    config.options.isCritical = true;
    notes(config, loc("Engine.BrandSiege"));
  }
  const critical = config.options.isCritical ?? process.isCritical ?? process.config?.isCritical;
  if (!critical) return;
  const tActor = damageTargets(process)[0]?.actor ?? null;
  const armor = tActor?.system?.attributes?.ac?.equippedArmor;
  if (cancelCrit(process, config)) return;
  // Aquí y no antes de la ventana: el crítico también se elige en ella, y la adamantina lo quita.
  magicCrit({ item, ammo: ammoEarly, actor: actorOf(process), target: tActor, mode }).forEach((part, i) => addOnCrit(config, `magic${i}`, part));
  if (gcWId === "gc-fiercebane-rifle") addOnCrit(config, "fiercebane", "1d10[radiant]");
  if (hasProp(item, "aaThundering")) addOnCrit(config, "thundering", "1d8[thunder]");
  const nybVicious = (Array.isArray(item.flags?.[MODULE_ID]?.nybor) ? item.flags[MODULE_ID].nybor : []).find(e => e.key === "vicious");
  if (nybVicious) {
    const vDice = nybVicious.tier === "rare" ? "2d6" : "1d6";
    addOnCrit(config, "nybor", vDice);
    if (!config.options?.aaNotes?.includes(loc("Engine.NyborVicious", { dice: vDice }))) notes(config, loc("Engine.NyborVicious", { dice: vDice }));
  }
  for (const lo of llOilsOf(item)) {
    if (lo.baseKey === "vicious") {
      const vBonus = String(lo.critDmg || 7);
      addOnCrit(config, "oil", vBonus);
      if (!config.options?.aaNotes?.includes(`${lo.name} (+${vBonus})`)) notes(config, `${lo.name} (+${vBonus})`);
    }
  }
  if (hasProp(armor, "aaReinforcedArmor")) {
    notes(config, loc("Engine.ReinforcedArmor"));
  }
  if (hasProp(armor, "aaProofed")) {
    const tier = Number(armor?.flags?.[MODULE_ID]?.props?.aaProofed) || 1;
    notes(config, loc("Engine.Proofed", { tier }));
  }
  const kind = armorOf(tActor);
  let n = 0;
  const ghCritAmmo = typeof process?.ammunition === "object" ? process.ammunition : (process?.ammunition ? actorOf(process)?.items?.get?.(process.ammunition) : null);
  if (hasProp(item, "aaBrutal") || ghCritAmmo?.flags?.[MODULE_ID]?.ghSpec === "brutal") n++;
  const arcBrutal = (Array.isArray(item.flags?.[MODULE_ID]?.arcane) ? item.flags[MODULE_ID].arcane : []).filter(e => e.key === "brutalCritical").length;
  n += arcBrutal;
  if (hasProp(item, "aaBludgeon") && kind === "armor") n++;
  if (hasProp(item, "aaLacerate") && tActor && kind === "none") n++;
  if (hasProp(item, "aaPenetrate") && kind === "natural") n++;
  if (hasProp(item, "aaLiquidate") && mode === "aaUnderwater") n++;
  if (!n || config.options._aaCritDiceApplied) return;
  config.options._aaCritDiceApplied = true;
  config.options.critical ??= {};
  config.options.critical.bonusDice = (Number(config.options.critical.bonusDice) || 0) + n;
  notes(config, loc("Engine.CritDice", { n }));
}

/** Reducción mecánica de daño para armadura Templada (aaProofed) y Reforzada contra críticos (aaReinforcedArmor). */
const trollBurned = new Map();

export function onCalculateDamage(actor, damages, options) {
  if (!actor || !Array.isArray(damages)) return;
  const eqNybDef = new Set();
  for (const eq of actor.items ?? []) {
    if (eq.system?.equipped) for (const ne of enchantsOf(eq)) eqNybDef.add(ne.key);
  }
  const totalDmg = damages.reduce((s, d) => s + (Number(d.value) > 0 ? Number(d.value) : 0), 0);
  if (eqNybDef.has("troll") && damages.some(d => (d.type === "acid" || d.type === "fire") && Number(d.value) > 0)) {
    trollBurned.set(actor.uuid, true);
  }
  if (eqNybDef.has("cursedBerserk") && totalDmg > 0 && game?.user?.isGM) {
    ChatMessage.create?.({
      speaker: { alias: actor.name },
      content: chatCard({
        icon: "fa-solid fa-skull",
        title: loc("Nybor.Name.cursedBerserk"),
        subtitle: actor.name,
        body: `<p>${loc("Engine.NyborCursedBerserk", { name: actor.name })}</p>`,
        buttons: [{ action: "aa-berserk-save", icon: "fa-solid fa-dice-d20", label: loc("Engine.NyborBerserkBtn"), data: { actor: actor.uuid } }]
      }),
      flags: { [MODULE_ID]: { kind: "nyborCurse", actor: actor.uuid } }
    });
  }
  const armor = actor.system?.attributes?.ac?.equippedArmor;
  if (!armor) return;
  const BPS = new Set(["slashing", "piercing", "bludgeoning"]);
  const nybArmor = Array.isArray(armor.flags?.[MODULE_ID]?.nybor) ? armor.flags[MODULE_ID].nybor : [];
  if (nybArmor.some(e => e.key === "adamantine" && e.tier === "rare")) {
    let rem = 2;
    for (const d of damages) {
      if (rem <= 0) break;
      if (BPS.has(d.type) && d.value > 0) {
        const take = Math.min(d.value, rem);
        d.value -= take;
        rem -= take;
      }
    }
  }
  if (hasProp(armor, "aaShotproof")) {
    const isProj = options?.origin?.parent?.system?.properties?.has?.("amm")
      || options?.item?.system?.properties?.has?.("amm")
      || damages.some(d => d.properties?.has?.("amm"));
    if (isProj) {
      for (const d of damages) {
        if ((d.type === "piercing" || d.type === "slashing") && d.value > 0 && d.value < 5) d.value = 0;
      }
    }
  }
  if (hasProp(armor, "aaProofed")) {
    const tier = Number(armor.flags?.[MODULE_ID]?.props?.aaProofed) || 1;
    const thr = tier === 1 ? 6 : tier === 2 ? 7 : 8;
    const types = tier === 1 ? new Set(["slashing"]) : tier === 2 ? new Set(["slashing", "piercing"]) : BPS;
    for (const d of damages) {
      if (types.has(d.type) && !d.properties?.has?.("mgc") && d.value > 0 && d.value <= thr) d.value = 0;
    }
  }
  if (hasProp(armor, "aaSarishanSteel")) {
    const attacker = options?.attacker ?? game?.combat?.combatant?.actor ?? null;
    if (matchesCreatureType(attacker, "fiend")) {
      for (const d of damages) {
        if (d.value > 0) { d.value = Math.max(0, d.value - 1); break; }
      }
    }
  }
  if (hasProp(armor, "aaReinforcedArmor") && (options?.isCritical || options?.critical)) {
    let rem = 3;
    for (const d of damages) {
      if (rem <= 0) break;
      if (BPS.has(d.type) && !d.properties?.has?.("mgc") && d.value > 0) {
        const cut = Math.min(rem, d.value);
        d.value -= cut;
        rem -= cut;
      }
    }
  }
}

export function registerDamage() {
  register("spendHardened", spendHardened);
  Hooks.on("dnd5e.calculateDamage", (actor, damages, options) => { try { onCalculateDamage(actor, damages, options); } catch (err) { console.warn(`${MODULE_ID} | calculateDamage`, err); } });
  Hooks.on("dnd5e.rollAttack", (rolls, data) => { try { trackTurnShots(rolls, data); } catch (err) { console.warn(`${MODULE_ID} | ataque`, err); } });
  Hooks.on("dnd5e.preRollDamage", (config) => { try { onPreDamage(config); } catch (err) { console.warn(`${MODULE_ID} | daño`, err); } });
  Hooks.on("dnd5e.postBuildDamageRollConfig", (process, config, index) => { try { onBuildDamage(process, config, index); } catch (err) { console.warn(`${MODULE_ID} | daño`, err); } });
  Hooks.on("dnd5e.rollDamage", (rolls, data) => { try { onDamageRolled(rolls, data); } catch (err) { console.warn(`${MODULE_ID} | daño`, err); } });
  Hooks.on("updateCombat", (combat, changed) => {
    try {
      if (!game?.user?.isGM || !("turn" in changed || "round" in changed)) return;
      const actor = combat?.combatant?.actor;
      if (!actor) return;
      const wcArmor = (actor.items?.contents ?? [...(actor.items ?? [])]).find(i => i.system?.equipped && hasProp(i, "aaWoundClosing"));
      const hpVal = Number(actor.system?.attributes?.hp?.value);
      const death = actor.system?.attributes?.death ?? {};
      if (wcArmor && Number.isFinite(hpVal) && hpVal <= 0 && (Number(death.failure) || 0) < 3 && (Number(death.success) || 0) < 3 && actor.update) {
        actor.update({ "system.attributes.death.success": 3 });
        ChatMessage.create?.({
          speaker: { alias: actor.name },
          content: chatCard({
            icon: "fa-solid fa-kit-medical",
            title: loc("Prop.aaWoundClosing"),
            subtitle: actor.name,
            body: `<p>${esc(loc("Engine.WoundClosingStabilize", { name: actor.name }))}</p>`
          }),
          flags: { [MODULE_ID]: { kind: "woundClosing", actor: actor.uuid } }
        });
      }
      const hasOvershield = (actor.items?.contents ?? [...(actor.items ?? [])]).some(i => i.system?.equipped && i.flags?.[MODULE_ID]?.runestone?.key === "overshield");
      if (hasOvershield) {
        const curTemp = Number(actor.system?.attributes?.hp?.temp) || 0;
        if (curTemp < 8 && actor.update) {
          actor.update({ "system.attributes.hp.temp": 8 });
          ChatMessage.create?.({
            speaker: { alias: actor.name },
            content: chatCard({
              icon: "fa-solid fa-shield-halved",
              title: loc("Rune.Name.overshield"),
              subtitle: actor.name,
              body: `<p>${esc(loc("Engine.RuneOvershield", { name: actor.name, hp: 8 }))}</p>`
            }),
            flags: { [MODULE_ID]: { kind: "runestone", actor: actor.uuid } }
          });
        }
      }
      const hasTroll = (actor.items ?? []).some(i => i.system?.equipped && enchantsOf(i).some(e => e.key === "troll"));
      if (!hasTroll) return;
      if (trollBurned.get(actor.uuid)) {
        trollBurned.delete(actor.uuid);
        return;
      }
      ChatMessage.create?.({
        speaker: { alias: actor.name },
        content: chatCard({
          icon: "fa-solid fa-heart-pulse",
          title: loc("Nybor.Name.troll"),
          subtitle: actor.name,
          body: `<p>${loc("Engine.NyborTrollRegen", { name: actor.name })}</p>`,
          buttons: [{ action: "aa-troll-regen", icon: "fa-solid fa-heart-circle-plus", label: loc("Engine.NyborTrollBtn"), data: { actor: actor.uuid } }]
        }),
        flags: { [MODULE_ID]: { kind: "nyborTroll", actor: actor.uuid } }
      });
    } catch (err) { console.warn(`${MODULE_ID} | troll`, err); }
  });
  Hooks.on("deleteCombat", () => { trollBurned.clear(); });
  Hooks.on("dnd5e.preRollHitDie", woundClosingHitDie);
}

/**
 * Cicatriza-heridas: duplica los PG recuperados con Dados de Golpe. dnd5e 6 llama
 * `dnd5e.preRollHitDie(config, dialog, message)` con `config.subject` (el actor) y la fórmula en `config.rolls[0].parts`.
 * Devuelve true si la ha duplicado.
 */
export function woundClosingHitDie(config) {
  try {
    const actor = config?.subject;
    const roll = config?.rolls?.[0];
    if (!actor || !Array.isArray(roll?.parts) || !roll.parts.length) return false;
    const hasWC = (actor.items?.contents ?? [...(actor.items ?? [])]).some(i => i.system?.equipped && hasProp(i, "aaWoundClosing"));
    if (!hasWC) return false;
    roll.parts = [`2 * (${roll.parts.join(" + ")})`];
    return true;
  } catch (err) { console.warn(`${MODULE_ID} | cicatriza-heridas`, err); return false; }
}

export function onDamageRolled(rolls, data = {}) {
  const saved = rolls?.find?.(r => r?.options?.aaHardened)?.options.aaHardened;
  if (saved) asGM("spendHardened", saved).catch(err => console.warn(`${MODULE_ID} | endurecida`, err));
  const cmItem = data?.subject?.item ?? data?.item;
  const cmActor = data?.subject?.actor ?? cmItem?.actor;
  const isStrRanged = cmItem?.type === "weapon" && (Number(cmItem?.flags?.[MODULE_ID]?.fbStrReq) > 0 || hasProp(cmItem, "aaCumbersome") || hasProp(cmItem, "aaLLBulky"));
  if (isStrRanged && cmActor?.items?.some?.(i => i.type === "feat" && (i.flags?.[MODULE_ID]?.id === "fb-feat-cannonmaster" || /cannonmaster|maestro\s*artillero/i.test(`${i.name ?? ""} ${i.system?.identifier ?? ""}`)))) {
    const r0 = rolls?.[0];
    const dTerm = r0?.dice?.[0];
    if (dTerm?.results?.some?.(r => r.active !== false && r.result === 1)) {
      const den = dTerm.faces || 12;
      if (typeof Roll === "function") {
        const extraRoll = new Roll(`1d${den}`).evaluateSync({ strict: false });
        extraRoll.toMessage?.({ speaker: ChatMessage?.getSpeaker?.({ actor: cmActor }), flavor: loc("Engine.FazCannonmaster", { name: cmItem.name, den }) });
      }
    }
  }
  const item = data?.subject?.item ?? data?.item ?? null;
  if (item?.type !== "weapon" || (!game?.user?.isGM && !item?.isOwner)) return;
  if (isMagicAct(item, data?.subject)) return;
  // Lucha improvisada: el objeto destrozado se rompe (sólo quien lo tiró, para no romperlo dos veces).
  if (item.uuid && rolledShatter(item, rolls)) {
    lastAttackMode.delete(item.uuid);
    breakImprovised(item).catch(err => console.warn(`${MODULE_ID} | lucha improvisada`, err));
  }
  const tActor = damageTargets(data)[0]?.actor ?? null;
  const ammo = (data?.ammunition?.flags ? data.ammunition : null) ?? item?.actor?.items?.get?.(item?.system?.ammunition?.consume?.target ?? data?.ammunition?.id) ?? null;
  markCoatingHit(item, ammo);
  // Recubrimientos (hierba, veneno, aceite): la tarjeta de salvación sale aunque no haya objetivo seleccionado; entonces
  // habla de «la criatura impactada» y su botón tira para el token seleccionado al pulsarlo.
  const herbSave = coatingSaveCard(item, ammo, tActor);
  if (herbSave) ChatMessage.create?.(herbSave);
  // Veneno: al impactar, salvación para la víctima y se gasta un uso del arma o de la munición.
  const poison = poisonSaveCard(item, ammo, tActor);
  if (poison) {
    ChatMessage.create?.(poison.data);
    consumePoisonHit(poison.holder).catch(err => console.warn(`${MODULE_ID} | veneno`, err));
  }
  const coatedOil = item.flags?.[MODULE_ID]?.coatedOil ?? ammo?.flags?.[MODULE_ID]?.coatedOil;
  const mhSpec = mhOilSaveSpec(coatedOil, tActor);
  if (mhSpec) {
    const abLabel = loc(`Ability.${mhSpec.ability}`);
    const who = tActor?.name ?? loc("Coat.HitCreature");
    ChatMessage.create?.({
      speaker: { alias: who },
      content: chatCard({
        icon: mhSpec.icon,
        title: coatedOil.name,
        subtitle: who,
        body: `<p>${esc(loc("Engine.MHOilSaveCard", { target: who, dc: mhSpec.dc, ab: abLabel, effect: loc(mhSpec.effectKey) }))}</p>`,
        buttons: [{
          action: "aa-mh-oil-save",
          icon: "fa-solid fa-dice-d20",
          label: loc("Engine.LLSaveBtn", { dc: mhSpec.dc, ab: abLabel }),
          data: { target: tActor?.uuid ?? "", ability: mhSpec.ability, dc: mhSpec.dc, baseKey: mhSpec.baseKey, tier: mhSpec.tier, status: mhSpec.status || "" }
        }]
      }),
      flags: { [MODULE_ID]: { kind: "mhOilSave", target: tActor?.uuid ?? null } }
    });
  }
  const atkActor = item.actor ?? item.parent;
  const totalDmg = (rolls ?? []).reduce((s, r) => s + (Number(r?.total) || 0), 0);
  if ((data?.subject?.type ?? "attack") === "attack") {
    const ctx = { item, ammo, actor: atkActor, target: tActor, mode: lastAttackMode.get(item.uuid)?.mode, dmg: totalDmg };
    rememberHit({ item, actor: atkActor, target: tActor });
    const hp = Number(tActor?.system?.attributes?.hp?.value), kills = hp > 0 && hp <= totalDmg;
    magicTriggers("hit", ctx).then(() => kills ? magicTriggers("kill", ctx) : null)
      .catch(err => console.warn(`${MODULE_ID} | objeto mágico`, err));
  }
  if (!tActor) return;
  // Dispersión (L&L): si el ataque impactó dentro del alcance normal, la mitad del daño a otra criatura a 5 pies.
  const sc = scatterHits.get(item.uuid);
  if (sc && Date.now() - sc.ts < 120000) {
    scatterHits.delete(item.uuid);
    const half = Math.floor(totalDmg / 2);
    if (half > 0) ChatMessage.create?.({
      speaker: { alias: atkActor?.name ?? item.name },
      content: chatCard({ icon: "fa-solid fa-burst", title: loc("Prop.aaLLScatter"), subtitle: item.name,
        body: `<p>${esc(loc("Engine.Scatter", { dmg: half, total: totalDmg, target: sc.target }))}</p>`
          + (hasProp(item, "aaModHammerheadChoke") ? `<p>${esc(loc("Engine.ScatterChoke", { dmg: half }))}</p>` : "") })
    });
  }
  const isCrit = !!(data?.isCritical ?? data?.options?.isCritical ?? rolls?.some?.(r => r?.isCritical || r?.options?.isCritical));
  const tType = String(tActor?.system?.details?.type?.value ?? "").toLowerCase();

  if (hasProp(item, "aaExplosive") || hasProp(ammo, "aaExplosive")) {
    const prof = Number(atkActor?.system?.attributes?.prof) || 2;
    const dexMod = Number(atkActor?.system?.abilities?.dex?.mod) || 0;
    const dc = 8 + prof + dexMod;
    const abLabel = loc("Ability.dex");
    ChatMessage.create?.({
      speaker: { alias: tActor.name },
      content: chatCard({
        icon: "fa-solid fa-bomb",
        title: loc("Prop.aaExplosive"),
        subtitle: tActor.name,
        body: `<p>${esc(loc("Engine.ExplosiveCard", { target: tActor.name, dc }))}</p>`,
        buttons: [{
          action: "aa-explosive",
          icon: "fa-solid fa-dice-d20",
          label: loc("Engine.LLSaveBtn", { dc, ab: abLabel }),
          data: { target: tActor.uuid, ability: "dex", dc }
        }]
      }),
      flags: { [MODULE_ID]: { kind: "explosiveSave", target: tActor.uuid } }
    });
  }

  const runeKey = item.flags?.[MODULE_ID]?.runestone?.key;
  if (runeKey === "fimr:vampiric") {
    if (atkActor && totalDmg > 0 && !["construct", "undead"].includes(tType)) {
      const siphon = Math.max(1, Math.floor(totalDmg / 4));
      const curTemp = Number(atkActor.system?.attributes?.hp?.temp) || 0;
      if (siphon > curTemp && atkActor.update) {
        atkActor.update({ "system.attributes.hp.temp": siphon });
      }
      ChatMessage.create?.({
        speaker: { alias: atkActor.name },
        content: chatCard({
          icon: "fa-solid fa-droplet",
          title: loc("Rune.Name.fimr:vampiric"),
          subtitle: atkActor.name,
          body: `<p>${esc(loc("Engine.RuneVampiricHeal", { name: atkActor.name, hp: siphon }))}</p>`
        }),
        flags: { [MODULE_ID]: { kind: "runestone" } }
      });
    }
  } else if (runeKey === "bloodWeapon" && isCrit && isMelee(item) && atkActor && totalDmg > 0 && !["construct", "undead"].includes(tType)) {
    const curHp = Number(atkActor.system?.attributes?.hp?.value) || 0;
    const maxHp = Number(atkActor.system?.attributes?.hp?.max) || curHp;
    const heal = Math.min(totalDmg, Math.max(0, maxHp - curHp));
    if (heal > 0 && atkActor.update) {
      atkActor.update({ "system.attributes.hp.value": curHp + heal });
    }
    ChatMessage.create?.({
      speaker: { alias: atkActor.name },
      content: chatCard({
        icon: "fa-solid fa-droplet",
        title: loc("Rune.Name.bloodWeapon"),
        subtitle: atkActor.name,
        body: `<p>${esc(loc("Engine.RuneBloodWeaponHeal", { name: atkActor.name, hp: heal || totalDmg }))}</p>`
      }),
      flags: { [MODULE_ID]: { kind: "runestone" } }
    });
  } else if (runeKey === "chaos" && isCrit && atkActor) {
    (async () => {
      const r = typeof Roll === "function" ? await new Roll("1d100").evaluate() : { total: Math.floor(Math.random() * 100) + 1 };
      ChatMessage.create?.({
        speaker: { alias: atkActor.name },
        content: chatCard({
          icon: "fa-solid fa-dice-d20",
          title: loc("Rune.Name.chaos"),
          subtitle: atkActor.name,
          body: `<p>${esc(loc("Engine.RuneChaosSurge", { name: atkActor.name, roll: r.total }))}</p>`
        }),
        flags: { [MODULE_ID]: { kind: "runestone" } }
      });
    })().catch(() => {});
  } else if (runeKey === "death" && atkActor) {
    const tSize = String(tActor?.system?.traits?.size ?? "").toLowerCase();
    const curHp = Number(tActor?.system?.attributes?.hp?.value);
    if ((tType === "humanoid" || tActor.type === "character") && ["sm", "med"].includes(tSize) && Number.isFinite(curHp) && curHp - totalDmg <= 0) {
      ChatMessage.create?.({
        speaker: { alias: atkActor.name },
        content: chatCard({
          icon: "fa-solid fa-skull",
          title: loc("Rune.Name.death"),
          subtitle: tActor.name,
          body: `<p>${esc(loc("Engine.RuneDeathCard", { target: tActor.name }))}</p>`,
          buttons: [{ action: "aa-rune-death", icon: "fa-solid fa-biohazard", label: loc("Engine.RuneDeathBtn"), data: { target: tActor.uuid, attacker: atkActor.name } }]
        }),
        flags: { [MODULE_ID]: { kind: "runestone", target: tActor.uuid } }
      });
    }
  } else if (runeKey === "serpent") {
    const act = item.system?.activities?.get?.("aaRuneAct0000000") ?? item.system?.activities?.aaRuneAct0000000;
    const rem = act ? Math.max(0, (Number(act.uses?.max) || 1) - (Number(act.uses?.spent) || 0)) : 1;
    if (rem > 0) {
      ChatMessage.create?.({
        speaker: { alias: tActor.name },
        content: chatCard({
          icon: "fa-solid fa-staff-snake",
          title: loc("Rune.Name.serpent"),
          subtitle: tActor.name,
          body: `<p>${esc(loc("Engine.RuneSerpentCard", { target: tActor.name }))}</p>`,
          buttons: [{ action: "aa-rune-serpent", icon: "fa-solid fa-dice-d20", label: loc("Engine.LLSaveBtn", { dc: 15, ab: loc("Ability.con") }), data: { target: tActor.uuid, item: item.uuid } }]
        }),
        flags: { [MODULE_ID]: { kind: "runestone", target: tActor.uuid } }
      });
    }
  } else if (runeKey === "magebane") {
    const act = item.system?.activities?.get?.("aaRuneAct0000000") ?? item.system?.activities?.aaRuneAct0000000;
    const max = Number(act?.uses?.max) || 3;
    const spent = Number(act?.uses?.spent) || 0;
    const rem = Math.max(0, max - spent);
    if (rem > 0) {
      ChatMessage.create?.({
        speaker: { alias: atkActor?.name ?? item.name },
        content: chatCard({
          icon: "fa-solid fa-wand-sparkles",
          title: loc("Rune.Name.magebane"),
          subtitle: tActor.name,
          body: `<p>${esc(loc("Engine.RuneMagebaneCard", { target: tActor.name }))}</p>`,
          buttons: [{ action: "aa-rune-magebane", icon: "fa-solid fa-bolt", label: loc("Engine.RuneMagebaneBtn", { rem, max }), data: { target: tActor.uuid, item: item.uuid, attacker: atkActor?.name ?? item.name } }]
        }),
        flags: { [MODULE_ID]: { kind: "runestone", target: tActor.uuid } }
      });
    }
  }

  const hasRetribution = (tActor?.items?.contents ?? [...(tActor?.items ?? [])]).some(i => i.system?.equipped && i.flags?.[MODULE_ID]?.runestone?.key === "retribution");
  if (hasRetribution && totalDmg > 0 && atkActor && (tActor.isOwner || game?.user?.isGM)) {
    const atkType = String(atkActor.system?.details?.type?.value ?? "").toLowerCase() || (atkActor.type === "character" ? "humanoid" : "");
    if (atkType) {
      tActor.setFlag?.(MODULE_ID, "retribution", { type: atkType, expiresRound: (game?.combat?.round ?? 0) + 1 })?.catch?.(() => {});
    }
  }
  const isCritHit = rolls?.some?.(r => r?.isCritical);
  if (isCritHit && (hasProp(item, "aaBronzewood") || tActor?.items?.some?.(i => i.system?.equipped && hasProp(i, "aaBronzewood")))) {
    ChatMessage.create?.({
      speaker: { alias: tActor?.name ?? atkActor?.name ?? item.name },
      content: chatCard({
        icon: "fa-solid fa-shield-halved",
        title: loc("Prop.aaBronzewood"),
        subtitle: tActor?.name ?? item.name,
        body: `<p>${esc(loc("Engine.BronzewoodCrit", { name: tActor?.name ?? item.name }))}</p>`
      }),
      flags: { [MODULE_ID]: { kind: "bronzewoodCrit" } }
    });
  }
  const oils = llOilsOf(item);
  if (!oils.length) return;
  const allT = creatureTypesOf(tActor);
  for (const lo of oils) {
    if (lo.baseKey === "walloping") {
      ChatMessage.create?.({
        speaker: { alias: tActor.name },
        content: chatCard({
          icon: "fa-solid fa-person-falling",
          title: lo.name,
          subtitle: tActor.name,
          body: `<p>${loc("Engine.LLOilWallopingCard", { target: tActor.name })}</p>`,
          buttons: [{ action: "aa-ll-save", icon: "fa-solid fa-dice-d20", label: loc("Engine.LLSaveBtn", { dc: 10, ab: loc("Ability.str") }), data: { target: tActor.uuid, ability: "str", dc: 10, kind: "walloping" } }]
        }),
        flags: { [MODULE_ID]: { kind: "llOilSave", target: tActor.uuid } }
      });
    } else if (lo.baseKey === "slaying" && (!lo.creature || allT.includes(String(lo.creature).toLowerCase()))) {
      const dType = typeOf(item, rolls?.[0]);
      ChatMessage.create?.({
        speaker: { alias: tActor.name },
        content: chatCard({
          icon: "fa-solid fa-skull",
          title: lo.name,
          subtitle: tActor.name,
          body: `<p>${loc("Engine.LLOilSlayingCard", { target: tActor.name, type: loc(`Damage.${dType}`) })}</p>`,
          buttons: [{ action: "aa-ll-save", icon: "fa-solid fa-dice-d20", label: loc("Engine.LLSaveBtn", { dc: 17, ab: loc("Ability.con") }), data: { target: tActor.uuid, ability: "con", dc: 17, kind: "slaying", dmgType: dType } }]
        }),
        flags: { [MODULE_ID]: { kind: "llOilSave", target: tActor.uuid } }
      });
    }
  }
}

/**
 * Tome of Heroes — Pólvora explosiva (`aaGunpowder`):
 * Por cada dado que saca su valor máximo, añade una tirada extra (encadenando) hasta `profBonus` repeticiones.
 */
export function explodeGunpowderRolls(rolls, profBonus = 2, randFn = () => Math.floor(Math.random() * 1e6)) {
  const maxRerolls = Math.max(1, Number(profBonus) || 2);
  const queue = [];
  for (const r of rolls ?? []) {
    for (const d of r?.dice ?? []) {
      const faces = Number(d?.faces) || 0;
      if (faces <= 1) continue;
      for (const res of d?.results ?? []) {
        if (res?.active !== false && Number(res?.result) === faces) queue.push(faces);
      }
    }
  }
  const extra = [];
  let i = 0;
  while (i < queue.length && extra.length < maxRerolls) {
    const faces = queue[i++];
    const val = (Math.abs(Math.floor(randFn())) % faces) + 1;
    extra.push({ faces, value: val });
    if (val === faces && extra.length < maxRerolls) queue.push(faces);
  }
  return { extra, totalBonus: extra.reduce((s, e) => s + e.value, 0), count: extra.length };
}

/** Tome of Heroes — Madera de melocotonero (`aaPeachwood`): mágica contra no muertos, 1d4 cont. contra vivos. */
export function peachwoodNote(item, targetActor) {
  if (!hasProp(item, "aaPeachwood") || !targetActor) return null;
  const types = creatureTypesOf(targetActor);
  return types.includes("undead") ? "undead" : "mortal";
}

/** Registra los efectos post-daño de Tome of Heroes (Pólvora explosiva, Madera de melocotonero y Acero lavado por las olas). */
export function registerTohDamage() {
  Hooks.on("dnd5e.rollDamage", (rolls, data = {}) => {
    const item = data?.subject?.item ?? data?.item;
    if (!item) return;
    const attacker = data?.subject?.actor ?? item?.actor ?? null;
    const prof = Number(attacker?.system?.attributes?.prof ?? 2) || 2;
    const targets = [...(game.user?.targets ?? [])].map(t => t?.actor).filter(Boolean);
    const isCrit = Boolean(data?.isCritical || data?.subject?.isCritical || rolls?.some?.(r => r?.isCritical || r?.options?.isCritical));

    if (hasProp(item, "aaGunpowder")) {
      const burst = explodeGunpowderRolls(rolls, prof);
      if (burst.count > 0) {
        const detail = burst.extra.map(e => `${e.value} (d${e.faces})`).join(" + ");
        ChatMessage.create?.({
          speaker: { alias: attacker?.name ?? item.name },
          content: chatCard({
            icon: "fa-solid fa-burst",
            title: loc("Prop.aaGunpowder"),
            subtitle: item.name,
            body: `<p>${loc("Engine.TohGunpowderBurst", { bonus: burst.totalBonus, detail, max: prof })}</p>`
          }),
          flags: { [MODULE_ID]: { kind: "tohGunpowder", bonus: burst.totalBonus } }
        });
      }
    }

    if (hasProp(item, "aaPeachwood") && targets.length) {
      for (const tActor of targets) {
        const mode = peachwoodNote(item, tActor);
        if (!mode) continue;
        ChatMessage.create?.({
          speaker: { alias: attacker?.name ?? item.name },
          content: chatCard({
            icon: "fa-solid fa-tree",
            title: loc("Prop.aaPeachwood"),
            subtitle: tActor.name,
            body: `<p>${loc(mode === "undead" ? "Engine.TohPeachwoodUndead" : "Engine.TohPeachwoodMortal", { target: tActor.name })}</p>`
          })
        });
      }
    }

    if (isCrit && hasProp(item, "aaWaveWashedSteel") && targets.length) {
      for (const tActor of targets) {
        applyWaveWashedCrit(tActor, attacker).then?.(stacks => {
          ChatMessage.create?.({
            speaker: { alias: tActor.name },
            content: chatCard({
              icon: "fa-solid fa-water",
              title: loc("Prop.aaWaveWashedSteel"),
              subtitle: tActor.name,
              body: `<p>${loc("Engine.TohWaveWashedCrit", { target: tActor.name, penalty: stacks || 1 })}</p>`
            })
          });
        }).catch?.(() => {});
      }
    }
  });
}
