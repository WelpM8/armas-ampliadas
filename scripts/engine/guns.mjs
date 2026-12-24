/**
 * Armas de fuego (y ballestas de repetición) de *Galore*: capacidad, fallo, recarga y reparación.
 *
 * - Capacidad (n): disparos cargados en `flags.armas-ampliadas.loaded` (sin valor = llena). Cada ataque gasta uno;
 *   vacía no dispara hasta «Recargar».
 * - Fallo (n): la tirada de ataque se hace con `criticalFailure = n`, así dnd5e (y Midi-QOL) la cuentan como pifia y
 *   fallo; tras tirarla, el arma queda rota (`broken`) y sale una tarjeta con «Reparar». Rota no dispara.
 * - Reparar: prueba con herramientas de hojalatero, CD 10 + fallo. Las de *Asinine*, una acción con herramientas de
 *   hojalatero o de herrero, sin prueba (así lo dice su libro).
 * - El cañón dracónico no ataca (salvaciones): al usarlo se tira el d20 del fallo y se gasta una bombona de fuelle.
 *
 * Todo funciona desde la ficha (actividades «Recargar» y «Reparar» del arma), desde el panel y desde el chat.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { chatCard } from "../chat-card.mjs";
import { hasProp, propValue } from "../registry.mjs";
import { addSide, distance, note, sideSources, targetsOf, unsetPath } from "./util.mjs";

const DRAKE = ["aaDrakeCone00000", "aaDrakeLine00000"];
const RELOAD = "aaReload00000000", REPAIR = "aaRepair00000000";
const MAINTAIN = "aaMaintain000000";

export const llBrandOf = (item) => item?.flags?.[MODULE_ID]?.llBrand ?? null;
export const llQualityOf = (item) => item?.flags?.[MODULE_ID]?.llQuality ?? "average";
export const isLLMalfunctioned = (item) => !!item?.flags?.[MODULE_ID]?.llMalfunction;
export const llLoudDistance = (item) => {
  if (!item) return 0;
  const oils = Array.isArray(item.flags?.[MODULE_ID]?.llOils) ? item.flags[MODULE_ID].llOils : [];
  if (oils.some(o => o.baseKey === "silence")) return 0;
  if (hasProp(item, "aaWhisperString")) return 5;
  if (hasProp(item, "aaModSuppressor")) return 30;
  const b = item.system?.damage?.base;
  const maxDmg = (Number(b?.number) || 1) * (Number(b?.denomination) || 4);
  return maxDmg * 100;
};
const FIREARM_AMMO = new Set(["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "cannonball"]);
export function firearmRulesMode() {
  try { return globalThis.game?.settings?.get?.(MODULE_ID, "firearmRules") || "unified"; }
  catch { return "unified"; }
}
export const isNativeLLFirearm = (item) => item?.type === "weapon" && (hasProp(item, "aaLLReload") || hasProp(item, "aaLLReliability") || item?.flags?.[MODULE_ID]?.book === "lockedLoaded");
export const isFirearmWeapon = (item) => item?.type === "weapon" && !hasProp(item, "thr") && (
  isNativeLLFirearm(item)
  || hasProp(item, "aaBlackpowder")
  || FIREARM_AMMO.has(item?.system?.ammunition?.type)
  || (hasProp(item, "aaMisfire") && hasProp(item, "amm"))
);
export const usesLLRules = (item) => {
  if (!isFirearmWeapon(item)) return false;
  const mode = firearmRulesMode();
  if (mode === "classic") return false;
  if (mode === "lockedLoadedOnly") return isNativeLLFirearm(item);
  return true;
};
export const isLLFirearm = usesLLRules;
export const llMaxReload = (item) => {
  if (!usesLLRules(item)) return 0;
  let base = 0;
  if (hasProp(item, "aaLLReload")) base = Number(propValue(item, "aaLLReload")) || 0;
  else if (hasProp(item, "aaCapacity")) base = Number(propValue(item, "aaCapacity")) || 1;
  else if (hasProp(item, "aaReload")) base = Number(propValue(item, "aaReload")) || 1;
  else if (hasProp(item, "aaLongLoad")) base = Number(propValue(item, "aaLongLoad")) || 1;
  else if (hasProp(item, "aaMagazine")) base = Number(propValue(item, "aaMagazine")) || 1;
  else if (hasProp(item, "aaRepeater")) base = 6;
  else base = 1;
  if (!base) return 0;
  return Math.max(0, base + (hasProp(item, "aaModExpandedMag") ? 2 : 0) + (llBrandOf(item) === "bunkerBreaker" ? 1 : 0));
};
export const llReloadOf = (item) => {
  const max = llMaxReload(item);
  if (!max) return 0;
  const n = item?.flags?.[MODULE_ID]?.llReload;
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : max;
};
export const llMaxRel = (item) => {
  if (!usesLLRules(item) || llBrandOf(item) === "progressCo" || item?.flags?.[MODULE_ID]?.fbBody === "mechanusCopper" || item?.flags?.[MODULE_ID]?.fbAttachments?.includes?.("fbSlipperiness")) return 0;
  const b = llBrandOf(item);
  if (b === "shootersStock") return 8;
  if (b === "youngJunker") return 4;
  if (hasProp(item, "aaLLReliability")) return Number(propValue(item, "aaLLReliability")) || 6;
  const mf = Number(propValue(item, "aaMisfire")) || 0;
  const id = item?.flags?.[MODULE_ID]?.id ?? "";
  if (mf >= 5 || /matchlock|goblin-firestick|cannon|nock-gun/.test(id)) return 4;
  if (hasProp(item, "aaAutomatic") || hasProp(item, "aaBurstFire") || hasProp(item, "aaRifling") || /revolver|lever-action|pump-action|bolt-action|repeater|crank-rifle|turret-rifle/.test(id)) return 8;
  return 6;
};
export const llRelOf = (item) => {
  const max = llMaxRel(item);
  if (!max) return 0;
  const n = item?.flags?.[MODULE_ID]?.llRel;
  return Number.isFinite(n) ? Math.min(max, Math.max(1, n)) : max;
};

/** ¿Tiene una mano libre para recargar (Gunpowder Codex p. 4)? Escudo u otra arma equipada ocupan la otra mano. */
export function hasFreeHandForReload(actor, item) {
  if (!actor?.items) return true;
  const items = actor.items.contents ?? [...actor.items];
  let otherHands = 0;
  for (const it of items) {
    if (!it?.system?.equipped || it === item || (item?.id && it.id === item.id)) continue;
    if (it.type === "equipment" && it.system?.type?.value === "shield") otherHands += 1;
    else if (it.type === "weapon") otherHands += hasProp(it, "two") ? 2 : 1;
  }
  return otherHands === 0;
}

/** Balas recargadas por cada punto de fiabilidad. */
export const RELIABLE_ROUNDS = 6;
export async function llReloadWeapon(item) {
  if (item?.actor && !hasFreeHandForReload(item.actor, item)) { ui.notifications?.warn?.(loc("Guns.ReloadNoFreeHand", { name: item.name })); return 0; }
  const max = llMaxReload(item);
  if (!max) return 0;
  const maxRel = llMaxRel(item);
  const curRel = llRelOf(item);
  if (maxRel && curRel <= 1 && llBrandOf(item) !== "youngJunker") {
    ui.notifications?.warn?.(loc("Guns.LLRelBlocked", { name: item.name }));
    return 0;
  }
  // La fiabilidad se gasta con las balas, no con las veces: si no, un mosquete quedaba inservible a los cinco tiros. Con seis o
  // más por cargador, una por recarga (como en su libro); con menos, una cada seis balas (`llRounds` lleva la cuenta).
  // Carga lenta: una bala por uso de «Recargar» (N acciones para llenarla); la fiabilidad se gasta al completarla.
  const slow = hasProp(item, "aaLongLoad");
  const cur = llReloadOf(item);
  const next = slow ? Math.min(max, cur + 1) : max;
  const upd = { [`flags.${MODULE_ID}.llReload`]: next };
  if (slow) ui.notifications?.info?.(loc("Guns.LLSlowLoad", { name: item.name, n: next, max }));
  const rounds = (Number(item?.flags?.[MODULE_ID]?.llRounds) || 0) + Math.max(0, next - cur);
  const worn = max >= RELIABLE_ROUNDS ? !slow || (next >= max && cur < max) : rounds >= RELIABLE_ROUNDS;
  if (maxRel && max < RELIABLE_ROUNDS) upd[`flags.${MODULE_ID}.llRounds`] = rounds % RELIABLE_ROUNDS;
  if (maxRel && !hasProp(item, "aaModMasterworkBuild") && worn) {
    const nextRel = Math.max(1, curRel - 1);
    upd[`flags.${MODULE_ID}.llRel`] = nextRel;
    if (nextRel <= 1 && item.flags?.[MODULE_ID]?.llOils?.length) {
      unsetPath(upd, `flags.${MODULE_ID}.llOils`);
      ui.notifications?.warn?.(loc("Guns.LLOilFaded", { name: item.name }));
    }
  }
  await item.update(upd);
  return next;
}
/** El kit de armero de fuego del actor (el del módulo, o una herramienta llamada así en inglés o castellano), o null. */
export function gunsmithKitOf(actor) {
  return actor?.items?.find?.(i => i.type === "tool" && (i.flags?.[MODULE_ID]?.id === "ll-gunsmiths-kit"
    || /gunsmith|kit de armero/i.test(`${i.system?.identifier ?? ""} ${i.name ?? ""}`))) ?? null;
}
export const hasGunsmithKit = (actor) => Boolean(gunsmithKitOf(actor));

/** Mantenimiento (Locked & Loaded): 1 hora con kit de armero y 1 aceite de arma; la fiabilidad vuelve al máximo. */
export async function llMaintainWeapon(actor, item) {
  const maxRel = llMaxRel(item);
  if (!hasGunsmithKit(actor)) {
    ui.notifications?.warn?.(loc("Guns.NoGunsmithKit", { name: item.name }));
    return false;
  }
  const oil = actor?.items?.find?.(i => i.flags?.[MODULE_ID]?.id === "ll-gun-oil" && Number(i.system?.quantity) > 0);
  if (!oil) {
    ui.notifications?.warn?.(loc("Guns.NoGunOil", { name: item.name }));
    return false;
  }
  const qty = Number(oil.system?.quantity) || 1;
  if (qty > 1) await oil.update({ "system.quantity": qty - 1 });
  else await oil.delete();
  const upd = {};
  unsetPath(upd, `flags.${MODULE_ID}.hexBreakerUsed`);
  unsetPath(upd, `flags.${MODULE_ID}.hummingbirdUsed`);
  if (maxRel) upd[`flags.${MODULE_ID}.llRel`] = maxRel;
  if (item.flags?.[MODULE_ID]?.llMalfunction) unsetPath(upd, `flags.${MODULE_ID}.llMalfunction`);
  if (item.flags?.[MODULE_ID]?.llSabotaged) unsetPath(upd, `flags.${MODULE_ID}.llSabotaged`);
  await item.update(upd);
  ui.notifications?.info?.(loc("Guns.Maintained", { name: item.name }));
  return true;
}

export async function llHummingbirdReload(item) {
  if (llBrandOf(item) !== "hummingbird" || item?.flags?.[MODULE_ID]?.hummingbirdUsed) return 0;
  const max = llMaxReload(item);
  if (!max) return 0;
  const maxRel = llMaxRel(item);
  const curRel = llRelOf(item);
  if (maxRel && curRel <= 1) {
    ui.notifications?.warn?.(loc("Guns.LLRelBlocked", { name: item.name }));
    return 0;
  }
  const upd = { [`flags.${MODULE_ID}.llReload`]: max, [`flags.${MODULE_ID}.hummingbirdUsed`]: true };
  if (maxRel && !hasProp(item, "aaModMasterworkBuild")) {
    const nextRel = Math.max(1, curRel - 1);
    upd[`flags.${MODULE_ID}.llRel`] = nextRel;
    if (nextRel <= 1 && item.flags?.[MODULE_ID]?.llOils?.length) {
      unsetPath(upd, `flags.${MODULE_ID}.llOils`);
      ui.notifications?.warn?.(loc("Guns.LLOilFaded", { name: item.name }));
    }
  }
  await item.update(upd);
  ui.notifications?.info?.(loc("Guns.HummingbirdReloaded", { name: item.name }));
  return max;
}

export async function llFixMalfunction(item) {
  if (!item) return false;
  await item.update(unsetPath({}, `flags.${MODULE_ID}.llMalfunction`));
  ui.notifications?.info?.(loc("Guns.MalfunctionFixed", { name: item.name }));
  return true;
}

export async function llUseHexBreaker(item) {
  if (!item || !hasProp(item, "aaModHexBreakerRifling") || item.flags?.[MODULE_ID]?.hexBreakerUsed) return false;
  await item.setFlag(MODULE_ID, "hexBreakerUsed", true);
  ui.notifications?.info?.(loc("Guns.HexBreakerUsed", { name: item.name }));
  return true;
}

export async function llTriggerSpellSink(activity) {
  if (activity?.item?.type !== "spell") return 0;
  const lvl = Number(activity?.spell?.level ?? activity?.item?.system?.level) || 0;
  if (lvl < 1) return 0;
  const caster = activity.actor ?? activity.item?.actor;
  const placeables = globalThis.canvas?.tokens?.placeables ?? [];
  const casterTok = placeables.find(t => t.actor?.id === caster?.id) ?? null;
  const actors = placeables.length ? [...new Set(placeables.map(t => t.actor).filter(Boolean))] : (caster ? [caster] : []);
  let refilled = 0;
  for (const act of actors) {
    if (casterTok && placeables.length) {
      const tok = placeables.find(t => t.actor?.id === act.id);
      if (tok && distance(casterTok, tok) > 60) continue;
    }
    for (const it of (act.items?.contents ?? [...(act.items ?? [])])) {
      if (it.type !== "weapon" || !it.system?.equipped || !hasProp(it, "aaModSpellSink")) continue;
      if (it.system?.attunement === "required" && !it.system?.attuned) continue;
      const max = llMaxReload(it);
      const cur = llReloadOf(it);
      if (max && cur < max) {
        const next = Math.min(max, cur + lvl);
        await it.setFlag(MODULE_ID, "llReload", next);
        ui.notifications?.info?.(loc("Guns.SpellSinkRefill", { name: it.name, add: next - cur, cur: next, max }));
        refilled++;
      }
    }
  }
  return refilled;
}


/** Disparos que caben (0 = el arma no lleva la cuenta). */
export const capacityOf = (item) => usesLLRules(item) ? 0 : (hasProp(item, "aaCapacity") ? (Number(propValue(item, "aaCapacity")) || 1) : 0);
/** Número de fallo (0 = no falla). */
const hasOutlawFeat = (actor) => !!actor?.items?.some?.(i => i.type === "feat" && (i.flags?.[MODULE_ID]?.id === "fb-feat-outlaw" || /outlaw|forajido/i.test(`${i.name ?? ""} ${i.system?.identifier ?? ""}`)));
const hasFineFlask = (actor) => !!actor?.items?.some?.(i => i.flags?.[MODULE_ID]?.id === "fine-powder-flask" && Number(i.system?.quantity) > 0);
export const misfireOf = (item, actor = item?.actor, ammo = null) => {
  if (usesLLRules(item) || !hasProp(item, "aaMisfire")) return 0;
  if (item?.flags?.[MODULE_ID]?.fbBody === "mechanusCopper" || item?.flags?.[MODULE_ID]?.fbAttachments?.includes?.("fbSlipperiness")) return 0;
  const base = Number(propValue(item, "aaMisfire")) || 1;
  const ammoMf = Number(ammo?.flags?.[MODULE_ID]?.gcAmmo?.misfire) || 0;
  const mgMf = isMeatgrinder("guns") ? 1 : 0;
  return (hasFineFlask(actor) ? Math.max(0, base - 1) : base) + ammoMf + mgMf;
};
/** Disparos cargados ahora. */
export const loadedOf = (item) => { const n = item?.flags?.[MODULE_ID]?.loaded; return Number.isFinite(n) ? n : capacityOf(item); };
/** ¿Está rota (encasquillada)? */
export const isBroken = (item) => !!item?.flags?.[MODULE_ID]?.broken;

const setLoaded = (item, n) => item.setFlag(MODULE_ID, "loaded", Math.max(0, n));
/** Llena el arma hasta su capacidad. */
export async function reload(item) { if (item?.actor && !hasFreeHandForReload(item.actor, item)) { ui.notifications?.warn?.(loc("Guns.ReloadNoFreeHand", { name: item.name })); return 0; } const cap = capacityOf(item); if (cap) await setLoaded(item, cap); return cap; }

const repairsWithoutCheck = (item) => item?.flags?.[MODULE_ID]?.book === "asinine";

/** Prueba de herramientas de hojalatero (CD 10 + fallo); con éxito, el arma vuelve a funcionar. Las de Asinine, sin prueba. */
export async function repair(actor, item) {
  if (repairsWithoutCheck(item)) {
    await item.setFlag(MODULE_ID, "broken", false);
    ui.notifications?.info?.(loc("Guns.Repaired", { name: item.name }));
    return true;
  }
  const oil = actor?.items?.find?.(i => i.flags?.[MODULE_ID]?.id === "gunsmith-oil" && Number(i.system?.quantity) > 0);
  if (oil) {
    const qty = Number(oil.system?.quantity) || 1;
    if (qty > 1) await oil.update({ "system.quantity": qty - 1 });
    else await oil.delete();
    await item.setFlag(MODULE_ID, "broken", false);
    ui.notifications?.info?.(loc("Guns.RepairedOil", { name: item.name }));
    return true;
  }
  const dc = 10 + misfireOf(item, actor) + (isMeatgrinder("guns") ? 2 : 0);
  const rolls = await actor.rollToolCheck({ tool: "tinker", target: dc }, {}, { flavor: loc("Guns.RepairFlavor", { name: item.name, dc }) });
  const total = Number(rolls?.[0]?.total);
  if (!Number.isFinite(total)) return false;
  if (total >= dc) { await item.setFlag(MODULE_ID, "broken", false); ui.notifications?.info?.(loc("Guns.Repaired", { name: item.name })); return true; }
  ui.notifications?.warn?.(loc("Guns.NotRepaired", { name: item.name }));
  return false;
}

async function misfireCard(actor, item, natural) {
  const body = `<p>${esc(loc(repairsWithoutCheck(item) ? "Guns.MisfireBodyTools" : "Guns.MisfireBody", { name: item.name, n: natural, dc: 10 + misfireOf(item, actor) + (isMeatgrinder("guns") ? 2 : 0) }))}</p>`;
  return ChatMessage.create({ content: chatCard({ img: item.img, title: loc("Guns.MisfireTitle"), subtitle: item.name, body,
    buttons: [{ action: "aa-repair", icon: "fa-solid fa-screwdriver-wrench", label: loc("Guns.RepairButton"), data: { item: item.uuid } }] }),
  speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name }, flags: { [MODULE_ID]: { kind: "misfire", item: item.uuid } } });
}

async function breakGun(actor, item, natural) {
  // Irrompible: las runas de la forja evitan la rotura; el disparo falla igual.
  if (hasProp(item, "aaUnbreakableWpn")) return ChatMessage.create({ content: chatCard({ img: item.img, title: loc("Prop.aaUnbreakableWpn"), subtitle: item.name, body: `<p>${esc(loc("Guns.Unbreakable", { name: item.name }))}</p>` }), speaker: { alias: actor?.name ?? item.name } });
  await item.setFlag(MODULE_ID, "broken", true);
  await misfireCard(actor, item, natural);
}

/** El objeto de un uuid «Actor.x.Item.y» (o el que resuelva Foundry). */
export function itemFromUuid(uuid) {
  const sync = globalThis.fromUuidSync?.(uuid);
  if (sync) return sync;
  const m = String(uuid ?? "").match(/^(.*)\.Item\.([^.]+)$/);
  const actor = m ? game.actors?.find?.(a => a.uuid === m[1]) : null;
  return actor?.items?.get?.(m[2]) ?? null;
}

/* ---------------- enganches de la tirada ---------------- */

const weaponOf = (process) => { const i = process?.subject?.item ?? process?.config?.subject?.item; return i?.type === "weapon" ? i : null; };

/** Antes de tirar: rota o vacía, no dispara. */
export function onGunPreAttack(process) {
  const item = weaponOf(process);
  if (!item) return;
  if (isBroken(item)) { ui.notifications?.warn?.(loc("Guns.Broken", { name: item.name })); return false; }
  if (item.flags?.[MODULE_ID]?.llRuined) { ui.notifications?.warn?.(loc("Gunsmith.Ruined", { name: item.name })); return false; }
  if ((item.flags?.[MODULE_ID]?.id === "gc-smoking-gun" || item.flags?.[MODULE_ID]?.gcAct === "smoking") && Number(item.system?.uses?.spent) >= 1) {
    ui.notifications?.warn?.(loc("Guns.GcSmokingSpent", { name: item.name }));
    return false;
  }
  // Saboteada con un kit de armero: no hace ataques a distancia hasta que se mantenga o se repare.
  if (item.flags?.[MODULE_ID]?.llSabotaged && (process?.subject?.attack?.type?.value ?? "ranged") === "ranged") {
    ui.notifications?.warn?.(loc("Gunsmith.SabotagedAttack", { name: item.name }));
    return false;
  }
  if (isLLFirearm(item) && llQualityOf(item) === "broken") { ui.notifications?.warn?.(loc("Guns.LLBroken", { name: item.name })); return false; }
  if (isLLMalfunctioned(item)) { ui.notifications?.warn?.(loc("Guns.LLMalfunctioned", { name: item.name })); return false; }
  if (capacityOf(item) && loadedOf(item) <= 0) { ui.notifications?.warn?.(loc("Guns.Empty", { name: item.name })); return false; }
  if (llMaxReload(item) && llReloadOf(item) <= 0) { ui.notifications?.warn?.(loc("Guns.Empty", { name: item.name })); return false; }
  // Ráfaga (L&L): una bala por objetivo.
  const shots = burstShots(item, process);
  if (shots > 1 && llMaxReload(item) && llReloadOf(item) < shots) { ui.notifications?.warn?.(loc("Guns.LLBurstShort", { name: item.name, n: shots, have: llReloadOf(item) })); return false; }
}

/** Balas que gasta un disparo: 1, o una por objetivo con Ráfaga (L&L). */
const burstShots = (item, ctx) => hasProp(item, "aaLLBurst") ? Math.max(1, targetsOf(ctx).length) : 1;

/** Al montar la tirada: el fallo como umbral de pifia, y cuántos disparos quedan. */
export function onGunBuildAttack(process, config) {
  const item = weaponOf(process);
  if (!item || !config?.options) return;
  const ammo = process?.ammunition ?? config?.ammunition ?? null;
  const mf = misfireOf(item, process?.subject?.actor ?? process?.config?.subject?.actor ?? item.actor, ammo);
  if (mf) { config.options.criticalFailure = mf; note(config, "aaReasons", loc("Guns.MisfireRange", { n: mf })); }
  if (item.flags?.[MODULE_ID]?.gcCowboyAdv) { addSide(config, "adv", loc("Guns.GcCowboyAdv")); note(config, "aaReasons", loc("Guns.GcCowboyAdv")); }
  if (item.flags?.[MODULE_ID]?.gcSongfireBonus) { if (Array.isArray(config.parts)) config.parts.push("@abilities.cha.mod"); note(config, "aaReasons", loc("Guns.GcSongfireNote")); }
  const cap = capacityOf(item);
  if (cap) note(config, "aaNotes", loc("Guns.Loaded", { n: Math.max(0, loadedOf(item) - 1), max: cap }));
  const llMax = llMaxReload(item);
  if (llMax) note(config, "aaNotes", loc("Guns.LLLoaded", { n: Math.max(0, llReloadOf(item) - 1), max: llMax }));
  const relMax = llMaxRel(item);
  if (relMax) note(config, "aaNotes", loc("Guns.LLRelNote", { n: llRelOf(item), max: relMax }));
  if (isLLFirearm(item)) {
    const q = llQualityOf(item);
    if (q === "premium") note(config, "aaNotes", loc("Guns.LLQualityPremium"));
    else if (q === "poor") note(config, "aaNotes", loc("Guns.LLQualityPoor"));
    if (llBrandOf(item) === "hummingbird" && !item.flags?.[MODULE_ID]?.hummingbirdUsed) note(config, "aaNotes", loc("Engine.LLBrandHummingbirdReady"));
    if (llBrandOf(item) === "progressCo") note(config, "aaNotes", loc("Engine.LLBrandProgress"));
  }
}
sideSources.push(onGunBuildAttack);

/** Tras tirar: gasta un disparo y, con pifia dentro del fallo, rompe el arma. */
export async function onGunRolled(rolls, data = {}) {
  const subject = data?.subject ?? data?.config?.subject ?? null;
  const item = subject?.item ?? data?.item ?? null;
  if (item?.type !== "weapon") return;
  const rolledMode = rolls?.[0]?.options?.attackMode ?? subject?.attackMode ?? data?.attackMode;
  const doubleShot = rolledMode === "aaDoubleDecked" ? 2 : 1;
  if (item.flags?.[MODULE_ID]?.gcCowboyAdv && typeof item.setFlag === "function") {
    await item.setFlag(MODULE_ID, "gcCowboyAdv", false);
  }
  if (llMaxReload(item)) {
    await item.setFlag(MODULE_ID, "llReload", Math.max(0, llReloadOf(item) - Math.max(doubleShot, burstShots(item, data))));
  }
  if (isLLFirearm(item) && llQualityOf(item) === "poor") {
    const r0 = rolls?.[0];
    const nat = Number(r0?.d20?.total ?? r0?.dice?.[0]?.total);
    if (nat === 1) {
      await item.setFlag(MODULE_ID, "llMalfunction", true);
      ui.notifications?.warn?.(loc("Guns.LLMalfunctionTrigger", { name: item.name }));
    }
  }
  if (!capacityOf(item) && !misfireOf(item)) return;
  const mode = rolls?.[0]?.options?.attackMode ?? subject?.attackMode ?? data?.attackMode;
  const spend = Number(item.flags?.[MODULE_ID]?.fbMeta?.shotsPerAttack) || (mode === "aaDoubleDecked" ? 2 : 1);
  if (capacityOf(item)) await setLoaded(item, loadedOf(item) - spend);
  const roll = rolls?.[0], mf = misfireOf(item, subject?.actor ?? item.actor, data?.ammunition ?? subject?.ammunition ?? null);
  const natural = Number(roll?.d20?.total ?? roll?.dice?.[0]?.total);
  if (mf && (roll?.isFumble || (Number.isFinite(natural) && natural <= mf))) await breakGun(subject?.actor ?? item.actor, item, Number.isFinite(natural) ? natural : mf);
  const atkActor = subject?.actor ?? item.actor;
  if (roll?.isCritical && hasOutlawFeat(atkActor)) {
    const cap = capacityOf(item);
    if (cap > 0) {
      const next = Math.min(cap, loadedOf(item) + 2);
      if (next > loadedOf(item)) {
        await setLoaded(item, next);
        ui.notifications?.info?.(loc("Guns.OutlawCritReload", { name: item.name, n: next - loadedOf(item) }));
      }
    } else if (llMaxReload(item) > 0) {
      const cur = llReloadOf(item);
      const next = Math.min(llMaxReload(item), cur + 2);
      if (next > cur) {
        await item.setFlag(MODULE_ID, "llReload", next);
        ui.notifications?.info?.(loc("Guns.OutlawCritReload", { name: item.name, n: next - cur }));
      }
    }
  }
}

/** Antes de usar una actividad: el cañón dracónico tira su fallo y gasta bombona. Devuelve `false` para pararla. */
export function onGunPreUse(activity) {
  if (!DRAKE.includes(activity?.id)) return;
  const item = activity.item, actor = activity.actor ?? item?.actor;
  if (!item || !actor) return;
  if (isBroken(item)) { ui.notifications?.warn?.(loc("Guns.Broken", { name: item.name })); return false; }
  if (capacityOf(item) && loadedOf(item) <= 0) { ui.notifications?.warn?.(loc("Guns.Empty", { name: item.name })); return false; }
  if (llMaxReload(item) && llReloadOf(item) <= 0) { ui.notifications?.warn?.(loc("Guns.Empty", { name: item.name })); return false; }
  const can = actor.items?.find?.(i => i.type === "consumable" && i.system?.type?.subtype === "bellowsCanister" && Number(i.system?.quantity) > 0);
  if (!can) { ui.notifications?.warn?.(loc("Guns.NoCanister", { name: item.name })); return false; }
  const roll = new Roll("1d20").evaluateSync({ strict: false });
  const natural = Number(roll.total);
  if (natural <= misfireOf(item, actor)) { breakGun(actor, item, natural).catch(err => console.warn(`${MODULE_ID} | fallo`, err)); return false; }
  setLoaded(item, loadedOf(item) - 1).catch(() => {});
  can.update({ "system.quantity": Number(can.system.quantity) - 1 }).catch(() => {});
}

/** Tras usar «Recargar» o «Reparar». */
export async function onGunUsed(activity) {
  const item = activity?.item;
  if (!item) return;
  if (item.type === "spell") return llTriggerSpellSink(activity);
  if (activity.id === "aaGcCowboy000000") { await item.setFlag(MODULE_ID, "gcCowboyAdv", true); ui.notifications?.info?.(loc("Guns.GcCowboyReady", { name: item.name })); return true; }
  if (activity.id === "aaGcSongfire0000") { await item.setFlag(MODULE_ID, "gcSongfireBonus", true); ui.notifications?.info?.(loc("Guns.GcSongfireReady", { name: item.name })); return true; }
  if (activity.id === RELOAD) return llMaxReload(item) ? llReloadWeapon(item) : reload(item);
  if (activity.id === MAINTAIN) return llMaintainWeapon(activity.actor ?? item.actor, item);
  if (activity.id === REPAIR) return repair(activity.actor ?? item.actor, item);
}

export function registerGuns() {
  Hooks.on("dnd5e.preRollAttack", (process) => onGunPreAttack(process));
  Hooks.on("dnd5e.postBuildAttackRollConfig", (process, config) => { try { onGunBuildAttack(process, config); } catch (err) { console.warn(`${MODULE_ID} | armas de fuego`, err); } });
  Hooks.on("dnd5e.rollAttack", (rolls, data) => { onGunRolled(rolls, data).catch(err => console.warn(`${MODULE_ID} | armas de fuego`, err)); });
  Hooks.on("dnd5e.preUseActivity", (activity) => onGunPreUse(activity));
  Hooks.on("dnd5e.postUseActivity", (activity) => { onGunUsed(activity).catch(err => ui.notifications?.warn?.(err.message)); });
}
