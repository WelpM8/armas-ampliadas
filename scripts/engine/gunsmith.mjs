/**
 * Banco de armero (Locked & Loaded, «Gunsmith's Kit» y «Maintenance»): lo que un personaje hace con su kit de armero.
 * - Mantener: 1 hora, tantas armas de fuego como su modificador de Destreza (mínimo 1), 1 aceite de arma por arma.
 * - Sabotear: 1 minuto; el arma no hace ataques a distancia hasta que se mantenga o se repare.
 * - Reparar un arma rota o saboteada: prueba de Destreza (kit de armero), CD 10 simple / 15 marcial / 20 artillería.
 *   Calidad rota: con éxito queda pobre; si falla, se rompe para siempre (no vale nada).
 * - Mods: se acoplan o se quitan en 1 minuto (tantos como su modificador de Destreza) o, sin límite, durante el
 *   mantenimiento. Sólo uno de cada tipo (ranura); el que se quita vuelve al inventario.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { hasProp } from "../registry.mjs";
import { GEAR } from "../data/gear.mjs";
import { LL_PROPERTIES } from "../data/locked-loaded.mjs";
import { applyUpgrade, removeUpgrade, upgradePlan } from "../upgrades.mjs";
import { buildGear } from "../build.mjs";
import { gunsmithKitOf, isBroken, isFirearmWeapon, llMaintainWeapon, llQualityOf } from "./guns.mjs";
import { asGM, register } from "../socket.mjs";
import { unsetPath } from "./util.mjs";

export { gunsmithKitOf };

export const MOD_SLOTS = ["barrel", "frame", "gear", "receiver", "sight"];
const MOD_SLOT_OF = Object.fromEntries(LL_PROPERTIES.filter(p => p.modSlot).map(p => [p.key, p.modSlot]));
export const modSlotOfKey = (key) => MOD_SLOT_OF[key] ?? null;

const dexMod = (actor) => Number(actor?.system?.abilities?.dex?.mod) || 0;
const itemsOf = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];
const F = (item) => item?.flags?.[MODULE_ID] ?? {};

/** Armas de fuego que se mantienen a la vez (y mods que se cambian en 1 minuto): el modificador de Destreza, mínimo 1. */
export const maintainLimit = (actor) => Math.max(1, dexMod(actor));
/** Cambios de mods permitidos: sin límite durante el mantenimiento; si no, los de 1 minuto. */
export const modChangeLimit = (actor, { maintaining = false } = {}) => maintaining ? Infinity : maintainLimit(actor);

export const isSabotaged = (item) => !!F(item).llSabotaged;
export const isRuined = (item) => !!F(item).llRuined;
const isOrdnance = (item) => hasProp(item, "aaLLSiege") || item?.system?.type?.value === "siege";
/** CD para reparar un arma rota o saboteada: 10 simple, 15 marcial, 20 pieza de artillería. */
export function repairDC(item) {
  if (isOrdnance(item)) return 20;
  return String(item?.system?.type?.value ?? "").startsWith("simple") ? 10 : 15;
}
export const repairClass = (item) => isOrdnance(item) ? "ordnance" : repairDC(item) === 10 ? "simple" : "martial";

export const gunsmithFirearms = (actor) => itemsOf(actor).filter(i => isFirearmWeapon(i));
export const needsRepair = (item) => !isRuined(item) && (isSabotaged(item) || llQualityOf(item) === "broken" || isBroken(item));

function warnNoKit() { ui.notifications?.warn?.(loc("Gunsmith.NoKit")); }

/** Mantiene hasta `maintainLimit` armas (en orden); para si se acaba el aceite. Devuelve cuántas mantuvo. */
export async function maintainFirearms(actor, items) {
  if (!gunsmithKitOf(actor)) { warnNoKit(); return 0; }
  let n = 0;
  for (const item of (items ?? []).slice(0, maintainLimit(actor))) {
    if (!(await llMaintainWeapon(actor, item))) break;
    n++;
  }
  return n;
}

/** Sabotea un arma (propia o de otro, en ese caso a través del DM). El aviso sólo lo ven el DM y quien sabotea. */
export async function sabotageFirearm(actor, item) {
  if (!gunsmithKitOf(actor)) { warnNoKit(); return false; }
  if (!item || isSabotaged(item)) return false;
  if (item.isOwner || game.user?.isGM) await item.setFlag(MODULE_ID, "llSabotaged", true);
  else if (!(await asGM("aaSabotage", { uuid: item.uuid }))) return false;
  const gms = (game.users?.contents ?? [...(game.users ?? [])]).filter(u => u.isGM).map(u => u.id);
  await ChatMessage.create?.({
    content: `<p><i class="fa-solid fa-screwdriver-wrench" inert></i> ${esc(loc("Gunsmith.Sabotaged", { actor: actor?.name ?? "", name: item.name }))}</p>`,
    whisper: [...new Set([...gms, game.user?.id].filter(Boolean))],
    speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name }
  });
  return true;
}

/**
 * Prueba de Destreza con el kit de armero: la tirada de herramienta de dnd5e («gunsmith», con la competencia de la
 * ficha, ventaja y bonificadores). Sin ella (fuera de dnd5e), d20 + DES + la competencia del kit. Devuelve el total, o
 * null si se cancela.
 */
export async function gunsmithCheck(actor, kit, dc, item) {
  const flavor = loc("Gunsmith.RepairFlavor", { name: item?.name ?? "", dc });
  if (typeof actor?.rollToolCheck === "function") {
    const rolls = await actor.rollToolCheck({ tool: "gunsmith", ability: "dex", target: dc }, {}, { data: { flavor } });
    const total = Number(rolls?.[0]?.total);
    return Number.isFinite(total) ? total : null;
  }
  const mult = Number(kit?.system?.proficiencyMultiplier ?? kit?.system?.proficient) || 0;
  const prof = Math.floor(mult * (Number(actor?.system?.attributes?.prof) || 0));
  const roll = new Roll("1d20 + @dex + @prof", { dex: dexMod(actor), prof });
  await roll.evaluate();
  await roll.toMessage?.({ speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name }, flavor });
  return Number(roll.total);
}

/** Repara un arma rota o saboteada. → { success, total, dc } o { error }. */
export async function repairFirearm(actor, item) {
  const kit = gunsmithKitOf(actor);
  if (!kit) { warnNoKit(); return { error: "noKit" }; }
  if (isRuined(item)) { ui.notifications?.warn?.(loc("Gunsmith.Ruined", { name: item.name })); return { error: "ruined" }; }
  if (!needsRepair(item)) return { error: "notNeeded" };
  const dc = repairDC(item);
  const total = await gunsmithCheck(actor, kit, dc, item);
  if (total === null) return { error: "cancelled" };
  const success = total >= dc;
  const update = {};
  const brokenQuality = llQualityOf(item) === "broken";
  if (success) {
    unsetPath(update, `flags.${MODULE_ID}.llSabotaged`);
    if (brokenQuality) update[`flags.${MODULE_ID}.llQuality`] = "poor";
    if (isBroken(item)) update[`flags.${MODULE_ID}.broken`] = false;
  } else if (brokenQuality) {
    update[`flags.${MODULE_ID}.llRuined`] = true;
  }
  if (Object.keys(update).length) await item.update(update);
  const key = success ? (brokenQuality ? "Gunsmith.RepairedPoor" : "Gunsmith.Repaired") : (brokenQuality ? "Gunsmith.RuinedNow" : "Gunsmith.RepairFailed");
  ui.notifications?.[success ? "info" : "warn"]?.(loc(key, { name: item.name, total, dc }));
  return { success, total, dc };
}

/** Mod montado en cada ranura (clave de la propiedad) o null. */
export function modSlotsOf(item) {
  const out = Object.fromEntries(MOD_SLOTS.map(s => [s, null]));
  for (const [key, slot] of Object.entries(MOD_SLOT_OF)) if (hasProp(item, key)) out[slot] = key;
  return out;
}

const modKeyOf = (modItem) => F(modItem).forUpgrade ?? null;

/** Mods del inventario que se pueden acoplar en esa ranura del arma (ranura libre y la Forja los admite). */
export function attachableMods(actor, item, slot) {
  if (modSlotsOf(item)[slot]) return [];
  return itemsOf(actor).filter(i => {
    const key = modKeyOf(i);
    return key && MOD_SLOT_OF[key] === slot && Number(i.system?.quantity ?? 1) > 0 && !upgradePlan(actor, item, key, null, true).error;
  });
}

/** Acopla un mod del inventario (lo gasta). → { ok, error } */
export async function attachMod(actor, item, modItem) {
  const key = modKeyOf(modItem);
  const slot = MOD_SLOT_OF[key];
  if (!slot) return { ok: false, error: loc("Gunsmith.NotAMod") };
  if (modSlotsOf(item)[slot]) return { ok: false, error: loc("Gunsmith.SlotTaken", { slot: loc(`ModSlot.${slot}`) }) };
  const plan = upgradePlan(actor, item, key, null, true);
  if (plan.error) return { ok: false, error: plan.error };
  if (!plan.kitItem) return { ok: false, error: loc("Gunsmith.NotInInventory") };
  try { await applyUpgrade(actor, item, key, null, { pay: true }); }
  catch (err) { return { ok: false, error: err.message }; }
  return { ok: true };
}

/** Quita un mod del arma y lo devuelve al inventario (un mod suelto pesa 1 lb). → { ok, error } */
export async function detachMod(actor, item, key) {
  if (!MOD_SLOT_OF[key] || !hasProp(item, key)) return { ok: false, error: loc("Gunsmith.NotMounted") };
  await removeUpgrade(actor, item, key);
  const stack = itemsOf(actor).find(i => modKeyOf(i) === key);
  if (stack) await stack.update({ "system.quantity": (Number(stack.system?.quantity) || 0) + 1 });
  else {
    const entry = GEAR.find(g => g.forUpgrade === key);
    if (entry) await actor.createEmbeddedDocuments?.("Item", [buildGear(entry)]);
  }
  return { ok: true };
}

export function registerGunsmith() {
  register("aaSabotage", async ({ uuid }) => {
    const item = typeof fromUuid === "function" ? await fromUuid(uuid) : null;
    if (!item) return false;
    await item.setFlag(MODULE_ID, "llSabotaged", true);
    return true;
  });
}
