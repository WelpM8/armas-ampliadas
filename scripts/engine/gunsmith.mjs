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
import { isMeatgrinder } from "../settings.mjs";
import { hasProp } from "../registry.mjs";
import { GEAR } from "../data/gear.mjs";
import { LL_PROPERTIES } from "../data/locked-loaded.mjs";
import { applyUpgrade, removeUpgrade, upgradePlan } from "../upgrades.mjs";
import { buildGear } from "../build.mjs";
import { byId } from "../data/catalog.mjs";
import { GC_CRAFT_FIREARMS } from "../data/gunpowder-codex.mjs";
import { FB_ATTACHMENTS, FB_BARRELS, FB_CLASSES, FB_MARTIAL_R, FB_MECHANISMS, FB_SIMPLE_R, buildFazFirearm } from "../data/faz-bindlestick.mjs";
import { buildItem } from "../build.mjs";
import { payGold, purseCp } from "../money.mjs";

export const FB_CRAFT_FIREARMS = Object.freeze([...FB_SIMPLE_R, ...FB_MARTIAL_R].map(row => {
  const id = row[0];
  const gp = Math.max(1, Math.round((parseFloat(String(row[3] ?? "50")) || 50) / 2));
  const isMartial = row[8]?.fbTier === "martial";
  return { id, costGp: gp, days: Math.max(1, Math.ceil(gp / 25)), checks: isMartial ? 2 : 1, dc: isMartial ? 15 : 12, adv: isMartial, book: "fazBindlestick" };
}));
export const ALL_CRAFT_FIREARMS = Object.freeze([...GC_CRAFT_FIREARMS, ...FB_CRAFT_FIREARMS]);

export { GC_CRAFT_FIREARMS };
import { gunsmithKitOf, isFirearmWeapon, llMaintainWeapon, llQualityOf } from "./guns.mjs";
import { mend, needsCare, repair } from "./misfire.mjs";
import { asGM, register } from "../socket.mjs";
import { unsetPath } from "./util.mjs";

export { gunsmithKitOf };

export const MOD_SLOTS = ["barrel", "frame", "gear", "receiver", "sight"];
const MOD_SLOT_OF = Object.fromEntries(LL_PROPERTIES.filter(p => p.modSlot).map(p => [p.key, p.modSlot]));
export const modSlotOfKey = (key) => MOD_SLOT_OF[key] ?? null;

const dexMod = (actor) => Number(actor?.system?.abilities?.dex?.mod) || 0;
/** Accesorios que preguntan de qué elemento son, y dónde se apunta. */
export const FB_ELEMENTS = Object.freeze(["fire", "cold", "lightning", "poison", "acid"]);
export const FB_ELEMENT_FLAG = Object.freeze({ fbElementalReceiver: "fbRecvType", fbElementalEnhancer: "fbElemType", fbAdjElemEnhancer: "fbElemType" });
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
  const base = isOrdnance(item) ? 20 : (String(item?.system?.type?.value ?? "").startsWith("simple") ? 10 : 15);
  return base + (isMeatgrinder("guns") ? 2 : 0);
}
export const repairClass = (item) => isOrdnance(item) ? "ordnance" : String(item?.system?.type?.value ?? "").startsWith("simple") ? "simple" : "martial";
/** ¿Es la reparación larga (saboteada o de calidad rota) o la de una acción (averiada o sucia)? */
export const isBenchRepair = (item) => isSabotaged(item) || llQualityOf(item) === "broken";

export const gunsmithFirearms = (actor) => itemsOf(actor).filter(i => isFirearmWeapon(i));
export const needsRepair = (item) => !isRuined(item) && (isSabotaged(item) || llQualityOf(item) === "broken" || needsCare(item));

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
  // Solo averiada o sucia: es la reparación de una acción, la misma que desde el arma.
  if (!isBenchRepair(item)) return { success: await repair(actor, item) };
  const dc = repairDC(item);
  const total = await gunsmithCheck(actor, kit, dc, item);
  if (total === null) return { error: "cancelled" };
  const success = total >= dc;
  const update = {};
  const brokenQuality = llQualityOf(item) === "broken";
  if (success) {
    unsetPath(update, `flags.${MODULE_ID}.llSabotaged`);
    if (brokenQuality) update[`flags.${MODULE_ID}.llQuality`] = "poor";
    mend(item, update);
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


/* -------------------------------------------- */
/*  Fabricación (The Gunpowder Codex pp. 9–12)  */
/* -------------------------------------------- */

const intMod = (actor) => Number(actor?.system?.abilities?.int?.mod) || 0;
const itemIdOf = (it) => it?.flags?.[MODULE_ID]?.baseId ?? it?.flags?.[MODULE_ID]?.id ?? it?.system?.identifier ?? "";

export function alchemistSuppliesOf(actor) {
  return itemsOf(actor).find(i => i.type === "tool" && /alchemist|alquimista/i.test(`${i.system?.identifier ?? ""} ${i.name ?? ""}`)) ?? null;
}

const doseRemaining = (it) => {
  const max = Number(it?.system?.uses?.max) || 0;
  const spent = Number(it?.system?.uses?.spent) || 0;
  return Math.max(0, max - spent) * Math.max(1, Number(it?.system?.quantity) || 1);
};

export function gunpowderDosesOf(actor) {
  return itemsOf(actor)
    .filter(i => ["gc-gunpowder-horn", "gc-gunpowder-keg"].includes(itemIdOf(i)))
    .reduce((sum, it) => sum + doseRemaining(it), 0);
}

export async function consumeGunpowderDoses(actor, needed) {
  if (needed <= 0) return true;
  if (gunpowderDosesOf(actor) < needed) return false;
  let rem = needed;
  const containers = itemsOf(actor).filter(i => ["gc-gunpowder-horn", "gc-gunpowder-keg"].includes(itemIdOf(i)));
  for (const it of containers) {
    if (rem <= 0) break;
    const max = Number(it.system?.uses?.max) || 100;
    const spent = Number(it.system?.uses?.spent) || 0;
    const avail = Math.max(0, max - spent);
    if (!avail) continue;
    const take = Math.min(avail, rem);
    await it.update({ "system.uses.spent": spent + take });
    rem -= take;
  }
  return rem === 0;
}

export function cartridgeCountOf(actor) {
  return itemsOf(actor)
    .filter(i => itemIdOf(i) === "gc-cartridge")
    .reduce((sum, it) => sum + (Number(it.system?.quantity) || 0), 0);
}

async function consumeCartridges(actor, needed) {
  if (needed <= 0) return true;
  if (cartridgeCountOf(actor) < needed) return false;
  let rem = needed;
  for (const it of itemsOf(actor).filter(i => itemIdOf(i) === "gc-cartridge")) {
    if (rem <= 0) break;
    const q = Number(it.system?.quantity) || 0;
    if (q <= rem) { await it.delete(); rem -= q; }
    else { await it.update({ "system.quantity": q - rem }); rem = 0; }
  }
  return rem === 0;
}

async function giveItemQty(actor, id, qty, isGear = false) {
  if (qty <= 0) return;
  const existing = itemsOf(actor).find(i => itemIdOf(i) === id);
  if (existing) {
    await existing.update({ "system.quantity": (Number(existing.system?.quantity) || 0) + qty });
    return;
  }
  const entry = isGear ? GEAR.find(g => g.id === id) : byId(id);
  if (!entry) return;
  const data = isGear ? buildGear(entry) : buildItem(entry);
  data.system.quantity = qty;
  await actor.createEmbeddedDocuments?.("Item", [data]);
}

async function codexToolRoll(actor, { tool = "tinker", ability = "dex", advantage = false, disadvantage = false, dc = null, flavor = "" } = {}) {
  const opts = { tool, ability, ...(dc ? { target: dc } : {}), ...(advantage ? { advantage: true } : {}), ...(disadvantage ? { disadvantage: true } : {}) };
  if (typeof actor?.rollToolCheck === "function") {
    const rolls = await actor.rollToolCheck(opts, {}, { data: { flavor } });
    const total = Number(rolls?.[0]?.total);
    return Number.isFinite(total) ? total : null;
  }
  const mod = ability === "int" ? intMod(actor) : dexMod(actor);
  const kit = tool === "alchemist" ? alchemistSuppliesOf(actor) : gunsmithKitOf(actor);
  const mult = Number(kit?.system?.proficiencyMultiplier ?? kit?.system?.proficient) || 0;
  const prof = Math.floor(mult * (Number(actor?.system?.attributes?.prof) || 0));
  const d20 = advantage ? "2d20kh1" : disadvantage ? "2d20kl1" : "1d20";
  const roll = new Roll(`${d20} + @mod + @prof`, { mod, prof });
  await roll.evaluate();
  await roll.toMessage?.({ speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name }, flavor });
  return Number(roll.total);
}

/**
 * Fabricación de munición, pólvora y especiales (The Gunpowder Codex pp. 10–12).
 * `kind`: "bullet" | "musketball" | "cartridge" | "buckshot" | "gunpowder" | "bomb" | "concussive" | "explosive"
 */
export async function craftCodexAmmo(actor, kind, { mode = "gritty", rest = "long", pay = true } = {}) {
  const kit = gunsmithKitOf(actor);
  const alch = alchemistSuppliesOf(actor);
  const needsAlch = kind === "gunpowder" || kind === "concussive" || kind === "explosive";
  if (!needsAlch && !kit) { warnNoKit(); return { error: "noKit" }; }
  if (needsAlch && !alch && !kit) { warnNoKit(); return { error: "noAlchemist" }; }

  const disad = (rest === "short" && ["bullet", "cartridge", "buckshot"].includes(kind))
    || (kind === "gunpowder" && !(Number(alch?.system?.proficiencyMultiplier ?? alch?.system?.proficient) > 0));

  if (kind === "bomb") {
    const costGp = 150;
    if (pay && purseCp(actor) < costGp * 100) return { error: "noGold" };
    if (mode === "gritty" && gunpowderDosesOf(actor) < 100) return { error: "noPowder" };
    const total = await codexToolRoll(actor, { tool: "tinker", ability: "dex", dc: 15, flavor: loc("Gunsmith.CraftFlavor.bomb") });
    if (total === null) return { error: "cancelled" };
    if (total <= 9) {
      if (pay) await payGold(actor, costGp);
      if (mode === "gritty") await consumeGunpowderDoses(actor, 100);
      const r = new Roll("2d6 + 2d6");
      await r.evaluate();
      await r.toMessage?.({ speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name }, flavor: loc("Gunsmith.CraftBombExploded", { name: actor?.name ?? "", total }) });
      return { ok: false, exploded: true, damage: Number(r.total) || 0, total };
    }
    if (total < 15) {
      if (pay) await payGold(actor, costGp / 2);
      if (mode === "gritty") await consumeGunpowderDoses(actor, 50);
      ui.notifications?.warn?.(loc("Gunsmith.CraftBombFailed", { total }));
      return { ok: false, total };
    }
    if (pay) await payGold(actor, costGp);
    if (mode === "gritty") await consumeGunpowderDoses(actor, 100);
    await giveItemQty(actor, "gc-bomb", 1, true);
    ui.notifications?.info?.(loc("Gunsmith.CraftedQty", { qty: 1, item: loc("Gunsmith.CraftItem.bomb") }));
    return { ok: true, qty: 1, total };
  }

  const total = await codexToolRoll(actor, {
    tool: needsAlch ? "alchemist" : "tinker",
    ability: needsAlch ? "int" : "dex",
    disadvantage: disad,
    flavor: loc(`Gunsmith.CraftFlavor.${kind}`)
  });
  if (total === null) return { error: "cancelled" };

  let qty = Math.max(1, total);
  if (kind === "musketball" && rest === "long") qty += 10;
  if (kind === "concussive" || kind === "explosive") qty = Math.floor(total / 5);
  if (qty <= 0) { ui.notifications?.warn?.(loc("Gunsmith.CraftNone", { total })); return { ok: false, qty: 0, total }; }

  if (kind === "bullet") {
    const costGp = (qty * 3) / 10;
    if (pay && purseCp(actor) < Math.round(costGp * 100)) return { error: "noGold" };
    if (pay) await payGold(actor, costGp);
    await giveItemQty(actor, "gc-cartridge", qty, false);
  } else if (kind === "musketball") {
    const costGp = qty / 100;
    if (pay && purseCp(actor) < qty) return { error: "noGold" };
    if (pay) await payGold(actor, costGp);
    await giveItemQty(actor, "gc-musketball", qty, false);
  } else if (kind === "cartridge" || kind === "buckshot") {
    if (mode === "gritty" && gunpowderDosesOf(actor) < qty) {
      qty = gunpowderDosesOf(actor);
      if (qty <= 0) return { error: "noPowder" };
    }
    const costGp = (qty * 2) / 100;
    if (pay && purseCp(actor) < qty * 2) return { error: "noGold" };
    if (pay) await payGold(actor, costGp);
    if (mode === "gritty") await consumeGunpowderDoses(actor, qty);
    await giveItemQty(actor, kind === "cartridge" ? "gc-cartridge" : "gc-buckshot", qty, false);
  } else if (kind === "gunpowder") {
    const costGp = qty / 10;
    if (pay && purseCp(actor) < qty * 10) return { error: "noGold" };
    if (pay) await payGold(actor, costGp);
    const horn = itemsOf(actor).find(i => ["gc-gunpowder-horn", "gc-gunpowder-keg"].includes(itemIdOf(i)) && (Number(i.system?.uses?.spent) || 0) > 0);
    if (horn) {
      const spent = Number(horn.system?.uses?.spent) || 0;
      const refill = Math.min(spent, qty);
      await horn.update({ "system.uses.spent": spent - refill });
      if (qty > refill) await giveItemQty(actor, "gc-gunpowder-horn", 1, true);
    } else {
      await giveItemQty(actor, "gc-gunpowder-horn", 1, true);
    }
  } else if (kind === "concussive" || kind === "explosive") {
    const haveCart = cartridgeCountOf(actor);
    if (haveCart < qty) qty = haveCart;
    if (qty <= 0) return { error: "noCartridges" };
    const costGp = qty * 25;
    if (pay && purseCp(actor) < costGp * 100) return { error: "noGold" };
    if (pay) await payGold(actor, costGp);
    await consumeCartridges(actor, qty);
    await giveItemQty(actor, kind === "concussive" ? "gc-concussive-cartridge" : "gc-explosive-cartridge", qty, false);
  }

  ui.notifications?.info?.(loc("Gunsmith.CraftedQty", { qty, item: loc(`Gunsmith.CraftItem.${kind}`) }));
  return { ok: true, qty, total };
}

/** Fabricación de armas de fuego desde cero (The Gunpowder Codex pp. 9–11). */
export async function craftCodexFirearm(actor, firearmId, { pay = true } = {}) {
  const kit = gunsmithKitOf(actor);
  if (!kit) { warnNoKit(); return { error: "noKit" }; }
  const spec = ALL_CRAFT_FIREARMS.find(f => f.id === firearmId);
  if (!spec) return { error: "unknown" };
  if (pay && purseCp(actor) < spec.costGp * 100) return { error: "noGold" };
  const entry = byId(firearmId);
  if (!entry) return { error: "unknown" };

  const failFlags = actor?.flags?.[MODULE_ID]?.gcCraftFail ?? {};
  const hasAdv = !!failFlags[firearmId];
  let sum = 0;
  for (let i = 0; i < spec.checks; i++) {
    const t = await codexToolRoll(actor, {
      tool: "tinker",
      ability: "int",
      advantage: hasAdv,
      dc: spec.dc,
      flavor: loc("Gunsmith.CraftFirearmFlavor", { name: entry.es ?? entry.en, i: i + 1, n: spec.checks, dc: spec.dc })
    });
    if (t === null) return { error: "cancelled" };
    sum += t;
  }
  const avg = sum / spec.checks;
  if (avg >= spec.dc) {
    if (pay) await payGold(actor, spec.costGp);
    if (hasAdv) await actor.update?.(unsetPath({}, `flags.${MODULE_ID}.gcCraftFail.${firearmId}`));
    await giveItemQty(actor, firearmId, 1, false);
    ui.notifications?.info?.(loc("Gunsmith.CraftFirearmOk", { name: entry.es ?? entry.en, avg: avg.toFixed(1), dc: spec.dc }));
    return { ok: true, avg, dc: spec.dc };
  }
  const lostGp = spec.costGp / 4;
  if (pay) await payGold(actor, lostGp);
  await actor.setFlag?.(MODULE_ID, `gcCraftFail.${firearmId}`, true);
  ui.notifications?.warn?.(loc("Gunsmith.CraftFirearmFail", { name: entry.es ?? entry.en, avg: avg.toFixed(1), dc: spec.dc, lost: lostGp }));
  return { ok: false, avg, dc: spec.dc, lostGp };
}


/** Fabrica un arma modular de Faz Bindlestick a partir de sus piezas. */
export async function craftFazModularFirearm(actor, spec = {}, { pay = true } = {}) {
  const kit = gunsmithKitOf(actor);
  if (!kit) { warnNoKit(); return { error: "noKit" }; }
  let built;
  try {
    built = buildFazFirearm(spec);
  } catch (err) {
    return { error: "invalid", message: err.message };
  }
  const craftCost = Math.max(1, Math.round(built.cost / 2));
  if (pay && purseCp(actor) < craftCost * 100) return { error: "noGold" };
  const isMartial = ["boltAction", "leverAction", "cylinderAction"].includes(spec.mech) || ["crankGun"].includes(spec.cls);
  const dc = isMartial ? 15 : 12;
  const t = await codexToolRoll(actor, {
    tool: "tinker", ability: "int", dc,
    flavor: loc("Gunsmith.CraftFirearmFlavor", { name: built.name, i: 1, n: 1, dc })
  });
  if (t === null) return { error: "cancelled" };
  if (t < dc) {
    const lost = Math.round((craftCost / 4) * 100) / 100;
    if (pay) await payGold(actor, lost);
    ui.notifications?.warn?.(loc("Gunsmith.CraftFirearmFail", { name: built.name, avg: String(t), dc, lost }));
    return { ok: false, dc, lost };
  }
  if (pay) await payGold(actor, craftCost);
  const clsKey = spec.cls ?? "pistol";
  const mechKey = spec.mech ?? "flintlock";
  const id = `fb-custom-${clsKey}-${mechKey}`;
  const isEs = (game?.i18n?.lang ?? "es").startsWith("es");
  const C = FB_CLASSES[clsKey], M = FB_MECHANISMS[mechKey];
  const customName = spec.name || `${isEs ? C.es : C.en} (${isEs ? M.es : M.en})`;
  const itemData = buildItem({
    id, en: customName, es: customName,
    kind: "weapon", category: isMartial ? "martialR" : "simpleR",
    cost: { value: built.cost, denomination: "gp" }, weight: built.weight,
    damage: { number: Number(built.damage.match(/^(\d+)d/)?.[1] || 1), die: Number(built.damage.match(/d(\d+)/)?.[1] || 10), types: ["piercing"] },
    range: { value: built.range[0], long: built.range[1], units: "ft" },
    props: new Set(built.props),
    values: built.values,
    book: "fazBindlestick", group: "firearm",
    fbMeta: built.meta
  });
  await actor.createEmbeddedDocuments?.("Item", [itemData]);
  ui.notifications?.info?.(loc("Gunsmith.CraftFirearmOk", { name: customName, avg: String(t), dc }));
  return { ok: true, name: customName, cost: craftCost, itemData };
}

/** Instala un accesorio de Faz Bindlestick en un arma de fuego. */
export async function installFazAttachment(actor, item, attKey, { pay = true, element = null } = {}) {
  const att = FB_ATTACHMENTS[attKey];
  if (!item || !att) return { ok: false, error: loc("Gunsmith.ErrInvalid") };
  const flags = item.flags?.[MODULE_ID] ?? {};
  if (att.requiresMech && flags.fbMeta?.mech && flags.fbMeta.mech !== att.requiresMech) {
    return { ok: false, error: loc("Gunsmith.ErrInvalid") };
  }
  const cur = Array.isArray(flags.fbAttachments) ? [...flags.fbAttachments] : [];
  if (cur.includes(attKey)) return { ok: false, error: loc("Gunsmith.FbAttAlready") };
  // Uno de cada clase: mira, bocacha, bajo-cañón… (de los modificadores, uno por pieza: ánima y mecanismo).
  const part = (k) => FB_ATTACHMENTS[k]?.slot === "modifier" ? (/Rifling|Slipperiness/.test(k) ? "barrelMod" : "mechMod") : FB_ATTACHMENTS[k]?.slot;
  const taken = cur.find(k => part(k) === part(attKey));
  if (taken) return { ok: false, error: loc("Gunsmith.FbAttSlot", { name: loc(`Gunsmith.Att.${taken}.Name`) }) };
  const barrelSpec = FB_BARRELS[flags.fbMeta?.barrel ?? "normal"] ?? FB_BARRELS.normal;
  const cost = att.costMultBarrel ? barrelSpec.cost * att.costMultBarrel : (att.cost || 0);
  if (pay && purseCp(actor) < cost * 100) return { ok: false, error: loc("Enchant.Err.gold", { cost }) };
  if (pay && cost > 0) await payGold(actor, cost);
  cur.push(attKey);
  const upd = { [`flags.${MODULE_ID}.fbAttachments`]: cur };
  if (att.weight) upd["system.weight.value"] = (Number(item.system?.weight?.value) || 0) + att.weight;
  if (att.normalDelta || att.longDelta || att.rangeMult || attKey === "fbBarrelExtender") {
    let rN = Number(item.system?.range?.value) || 30;
    let rL = Number(item.system?.range?.long) || rN * 2;
    if (att.rangeMult) { rN *= att.rangeMult; rL *= att.rangeMult; }
    if (attKey === "fbBarrelExtender") {
      rN += Math.round(barrelSpec.range[0] * 0.1);
      rL += Math.round(barrelSpec.range[1] * 0.1);
    }
    if (att.normalDelta) rN += att.normalDelta;
    if (att.longDelta) rL += att.longDelta;
    upd["system.range.value"] = Math.max(5, rN);
    upd["system.range.long"] = Math.max(rN, rL);
  }
  if (FB_ELEMENT_FLAG[attKey]) upd[`flags.${MODULE_ID}.${FB_ELEMENT_FLAG[attKey]}`] = FB_ELEMENTS.includes(element) ? element : "fire";
  if (att.noJam) {
    upd[`flags.${MODULE_ID}.props.aaLLReliability`] = "10";
    upd[`flags.${MODULE_ID}.props.aaMisfire`] = "0";
  }
  if (attKey === "fbBayonet1h" || attKey === "fbBayonet2h") {
    const den = attKey === "fbBayonet2h" ? 8 : 4;
    upd["system.activities.aaFbBayonet00000"] = {
      _id: "aaFbBayonet00000", type: "attack", name: loc("Build.Act.bayonet"),
      activation: { type: "action", value: 1, condition: "" },
      attack: { ability: item.system?.properties?.has?.("lgt") ? "" : "str", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } },
      damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: 1, denomination: den, bonus: "", types: ["piercing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" } }] }
    };
  }
  await item.update?.(upd);
  return { ok: true, cost };
}

export function registerGunsmith() {
  register("aaSabotage", async ({ uuid }) => {
    const item = typeof fromUuid === "function" ? await fromUuid(uuid) : null;
    if (!item) return false;
    await item.setFlag(MODULE_ID, "llSabotaged", true);
    return true;
  });
}
