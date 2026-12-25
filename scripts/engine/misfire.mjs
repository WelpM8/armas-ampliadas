/**
 * Fallo y averías de las armas de fuego, igual para las de todos los libros y también para las mágicas.
 *
 * - Número de fallo: el del arma, +1 si es de calidad pobre, −1 si es superior o con el frasco de precisión, más lo que haya subido
 *   (`foul`). Nunca baja de 1 ni pasa de 5. La munición volátil y la Picadora de carne se suman aparte.
 * - Con ese número o menos en el d20 el disparo falla, se tira 1d12 + `foul` en la tabla de averías (`FAULTS`) y el número sube 1.
 * - Reparar: una acción y una prueba (CD 10 + fallo; +5 si reventó). Con kit de armero, ventaja y además se limpia; sin
 *   herramientas, desventaja. El aceite de armero baja la CD en 5 y deja el arma como nueva.
 * - Los descansos la limpian: el corto baja 1 (todo, con kit de armero o de limpieza); el largo la deja a punto.
 *
 * En el arma: `broken` (no dispara), `faults` (averías encima) y `foul` (lo que ha subido el número).
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { chatCard, closeButton } from "../chat-card.mjs";
import { hasProp, propValue } from "../registry.mjs";
import { FAULT, FAULTS, MISFIRE_CAP, NEVER_MISFIRES, ROUGH } from "../data/misfires.mjs";
import { distance, targetsOf, tokenOf, unsetPath } from "./util.mjs";
import { actorFromUuid } from "./onhit.mjs";
import { capacityOf, gunsmithKitOf, isFirearmWeapon, llMaxRel, llMaxReload, llQualityOf, llRelOf, llReloadOf, loadedOf } from "./guns.mjs";
import { asGM, register } from "../socket.mjs";

const F = (item) => item?.flags?.[MODULE_ID] ?? {};
const path = (k) => `flags.${MODULE_ID}.${k}`;
const itemsOf = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];
const qty = (i) => Number(i?.system?.quantity ?? 1);
const carries = (actor, id) => itemsOf(actor).find(i => F(i).id === id && qty(i) > 0) ?? null;

/** Ajuste del mundo: «wild» (tabla de averías), «simple» (solo se encasquilla) u «off». */
export function misfireMode() {
  try { return globalThis.game?.settings?.get?.(MODULE_ID, "misfireRules") || "wild"; }
  catch { return "wild"; }
}

/** Cuánto ha subido el número de fallo desde la última limpieza. */
export const foulOf = (item) => Math.max(0, Math.min(MISFIRE_CAP - 1, Number(F(item).foul) || 0));
/** Averías que lleva encima. */
export const faultsOf = (item) => (Array.isArray(F(item).faults) ? F(item).faults : []).filter(k => FAULT[k]);
export const hasFault = (item, key) => faultsOf(item).includes(key);
/** ¿Está inutilizada hasta repararla? */
export const isBroken = (item) => !!F(item).broken;

/** Cobre de Mechanus, cañón resbaladizo, El Viejo Confiable o un 0 puesto a mano: no falla nunca. */
const neverJams = (item) => F(item).fbBody === "mechanusCopper" || F(item).fbAttachments?.includes?.("fbSlipperiness")
  || NEVER_MISFIRES.has(F(item).id) || String(propValue(item, "aaMisfire") ?? "") === "0";

/** Número de fallo del arma sin contar la munición: { base, foul, total }. Total 0 = no falla. */
export function misfireInfo(item, actor = item?.actor) {
  if (item?.type !== "weapon" || misfireMode() === "off" || neverJams(item) || !(hasProp(item, "aaMisfire") || isFirearmWeapon(item))) return { base: 0, foul: 0, total: 0 };
  const quality = llQualityOf(item);
  const own = (Number(propValue(item, "aaMisfire")) || 1) + (quality === "poor" ? 1 : 0) - (quality === "premium" ? 1 : 0) - (carries(actor, "fine-powder-flask") ? 1 : 0);
  const base = Math.max(1, own), foul = foulOf(item);
  return { base, foul, total: Math.max(base, Math.min(MISFIRE_CAP, base + foul)) };
}
/** Con cuánto o menos en el d20 falla (0 = no falla). La munición volátil y la Picadora de carne pasan del máximo. */
export function misfireOf(item, actor = item?.actor, ammo = null) {
  const { total } = misfireInfo(item, actor);
  return total ? total + (Number(ammo?.flags?.[MODULE_ID]?.gcAmmo?.misfire) || 0) + (isMeatgrinder("guns") ? 1 : 0) : 0;
}

/** Lo que enseñan el panel y el banco: el número con el que falla ahora mismo, el de fábrica en estas condiciones y lo sucia que está. */
export function misfireShown(item, actor = item?.actor, ammo = null) {
  const { base, foul, total } = misfireInfo(item, actor), n = misfireOf(item, actor, ammo);
  return { n, base: base + n - total, foul: total > base ? foul : 0 };
}

/** ¿Es un disparo? El golpe con la bayoneta o la culata no gasta bala, no falla y se puede dar con el arma encasquillada. */
export const isShot = (activity) => activity?.attack?.type?.value !== "melee";

/** CD para repararla. */
export const repairDCOf = (item, actor = item?.actor) => 10 + misfireInfo(item, actor).total + (hasFault(item, "burst") ? 5 : 0) + (isMeatgrinder("guns") ? 2 : 0);
/** ¿Hay algo que arreglar o limpiar? */
export const needsCare = (item) => isBroken(item) || faultsOf(item).length > 0 || foulOf(item) > 0;

/** Con qué se repara: «kit» (de armero), «tools» (hojalatero, herrero o kit de reparación) o «none» (a golpes). */
export function repairTools(actor) {
  if (gunsmithKitOf(actor)) return "kit";
  return itemsOf(actor).some(i => F(i).id === "firearm-repair-kit" || (i.type === "tool" && (["tinker", "smith"].includes(i.system?.type?.baseItem) || /tinker|smith|hojalatero|herrero|manitas/i.test(i.name ?? "")))) ? "tools" : "none";
}

/** Cómo se repara ahora mismo: { tools, stuck, oil, dc }. `stuck`: tiene averías (si no, solo está sucia); `oil`: el aceite que gastará. */
export function repairPlan(actor, item) {
  const stuck = isBroken(item) || faultsOf(item).length > 0, oil = stuck ? carries(actor, "gunsmith-oil") : null;
  return { tools: repairTools(actor), stuck, oil, dc: repairDCOf(item, actor) - (oil ? 5 : 0) };
}
/** Lo mismo, en una frase. */
export function repairText(actor, item) {
  const { tools, stuck, oil, dc } = repairPlan(actor, item);
  return `${loc(`Misfire.${stuck ? "Repair" : "Clean"}.${tools}`, { dc })}${oil ? ` ${loc("Misfire.OilWill")}` : ""}`;
}
/** Qué le hace una avería al arma: no dispara, −2 al ataque o −2 al daño. */
export const faultEffect = (key) => loc(`Misfire.Effect.${FAULT[key]?.jams ? "jams" : key}`);

/** Pone el arma al día en un objeto de cambios: sin averías y, si se pide, con el número de fallo de fábrica. */
export function mend(item, update = {}, { foul = 0 } = {}) {
  if (isBroken(item)) update[path("broken")] = false;
  if (F(item).faults) unsetPath(update, path("faults"));
  if (F(item).llMalfunction) unsetPath(update, path("llMalfunction"));
  if (foul !== foulOf(item)) { if (foul > 0) update[path("foul")] = foul; else unsetPath(update, path("foul")); }
  return update;
}

/* ---------------- el fallo ---------------- */

const weaponDice = (item) => { const b = item.system?.damage?.base; return b?.denomination ? `${b.number || 1}d${b.denomination}` : "1d6"; };
const damageType = (item) => [...(item.system?.damage?.base?.types ?? [])][0] ?? "piercing";
const secured = (item) => ["aaModSling", "aaGripped", "aaGlove", "aaWorn"].some(k => hasProp(item, k)) || F(item).fbAttachments?.includes?.("fbSling") || F(item).id === "gond-gauntlet-gun";

/** La criatura más cercana al objetivo (10 pies), que no sea él ni quien dispara: la que se lleva la bala perdida. */
function bystander(actor, target) {
  const at = target?.object ?? target, me = tokenOf(actor);
  if (!at) return null;
  return (globalThis.canvas?.tokens?.placeables ?? [])
    .filter(t => t.actor && t !== at && t !== me && t.actor !== actor && t.id !== at.id && !t.document?.hidden && Number(t.actor.system?.attributes?.hp?.value ?? 1) > 0)
    .map(t => ({ t, d: distance(at, t) })).filter(x => Number.isFinite(x.d) && x.d <= 10).sort((a, b) => a.d - b.d)[0]?.t ?? null;
}

/** Tira la avería: { fault, roll }. En «simple» siempre se encasquilla. */
async function rollFault(item) {
  if (misfireMode() === "simple") return { fault: FAULT.jam, roll: null };
  const plus = foulOf(item) + (ROUGH[F(item).id] ?? 0) - (llQualityOf(item) === "premium" ? 2 : 0);
  const roll = await new Roll(plus ? `1d${FAULTS.length} ${plus > 0 ? "+" : "-"} ${Math.abs(plus)}` : `1d${FAULTS.length}`).evaluate();
  const n = Math.max(1, Math.min(FAULTS.length, Number(roll.total) || 1));
  return { fault: FAULTS[n - 1], roll };
}

/** El arma falla: tira la avería, la aplica y saca la tarjeta. Devuelve la clave de la avería (o null si las runas la salvan). */
export async function misfire(actor, item, natural, { target = targetsOf()[0] ?? null } = {}) {
  const speaker = ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name ?? item.name };
  // Irrompible: las runas de la forja evitan la avería; el disparo falla igual.
  if (hasProp(item, "aaUnbreakableWpn")) {
    await ChatMessage.create({ content: chatCard({ img: item.img, title: loc("Prop.aaUnbreakableWpn"), subtitle: item.name, body: `<p>${esc(loc("Guns.Unbreakable", { name: item.name }))}</p>` }), speaker });
    return null;
  }
  const { fault, roll } = await rollFault(item), before = misfireInfo(item, actor), args = { name: item.name, actor: actor?.name ?? "" };
  const update = {}, lines = [], buttons = [], rolls = roll ? [roll] : [];
  if (before.total < MISFIRE_CAP) update[path("foul")] = foulOf(item) + 1;
  if (fault.jams) update[path("broken")] = true;
  if (fault.jams || fault.stays) update[path("faults")] = [...new Set([...faultsOf(item), fault.key])];
  let text = loc(`Misfire.Fault.${fault.key}.Text`, args);

  if (fault.key === "feed") {
    const max = llMaxReload(item) || capacityOf(item), cur = llMaxReload(item) ? llReloadOf(item) : loadedOf(item), lost = Math.ceil(Math.max(0, cur) / 2);
    if (max) update[path(llMaxReload(item) ? "llReload" : "loaded")] = Math.max(0, cur - lost);
    lines.push(lost ? loc("Misfire.LostRounds", { n: lost }) : loc("Misfire.NoRounds"));
  }
  if (fault.key === "slip") {
    if (secured(item)) text = loc("Misfire.Fault.slip.Held", args);
    else update["system.equipped"] = false;
  }
  if (fault.key === "burst" && llMaxRel(item)) { update[path("llRel")] = Math.max(1, llRelOf(item) - 1); lines.push(loc("Misfire.LostRel")); }
  if (fault.damage) {
    const hurt = await new Roll(fault.damage).evaluate();
    rolls.push(hurt);
    await actor?.applyDamage?.([{ value: hurt.total, type: "fire" }]);
    lines.push(loc("Misfire.Burned", { actor: actor?.name ?? "", n: hurt.total }));
  }
  if (fault.key === "stray") {
    const hit = bystander(actor, target);
    if (hit) {
      const hurt = await new Roll(weaponDice(item)).evaluate(), dmg = Math.max(1, Math.floor(hurt.total / 2)), type = damageType(item);
      rolls.push(hurt);
      lines.push(loc("Misfire.StrayHit", { target: hit.name, n: dmg, type: loc(`DamageType.${type}`) }));
      buttons.push({ action: "aa-fault-hit", icon: "fa-solid fa-burst", label: loc("Misfire.ApplyBtn", { n: dmg, target: hit.name }), data: { target: hit.actor.uuid, dmg, type } });
    } else lines.push(loc("Misfire.StrayLost"));
  }
  await item.update(update);
  const now = misfireInfo(item, actor);
  if (fault.save) {
    const saveDC = 10 + before.total;
    buttons.push({ action: "aa-fault-save", icon: "fa-solid fa-shield-heart", label: loc("Misfire.SaveBtn", { ability: loc(`Ability.${fault.save.ability}`), dc: saveDC }), data: { item: item.uuid, actor: actor?.uuid ?? "", fault: fault.key, dc: saveDC } });
  }
  if (fault.jams || fault.stays) {
    lines.push(repairText(actor, item));
    buttons.push({ action: "aa-repair", icon: "fa-solid fa-screwdriver-wrench", label: loc("Guns.RepairButton"), data: { item: item.uuid } });
  }
  const rose = now.total > before.total ? loc("Misfire.Rose", { from: before.total, to: now.total }) : loc("Misfire.AtCap", { n: now.total });
  const head = `<p class="aa-fault-head"><i class="${fault.icon}" inert></i> <strong>${esc(loc(`Misfire.Fault.${fault.key}.Name`))}</strong>${roll ? ` <small>${esc(loc("Misfire.Rolled", { formula: roll.formula, n: roll.total }))}</small>` : ""}</p>`;
  await ChatMessage.create({
    content: chatCard({ img: item.img, title: loc("Guns.MisfireTitle"), subtitle: loc("Misfire.Subtitle", { name: item.name, n: natural }),
      body: `${head}<p>${esc(text)}</p>${lines.map(l => `<p>${esc(l)}</p>`).join("")}<p class="supplement">${esc(rose)}</p>`, buttons }),
    speaker, ...(rolls.length ? { rolls } : {}), flags: { [MODULE_ID]: { kind: "misfire", item: item.uuid, fault: fault.key } }
  });
  return fault.key;
}

/* ---------------- reparar y limpiar ---------------- */

/** Gasta una unidad de un consumible. */
async function spend(item) { if (qty(item) > 1) await item.update({ "system.quantity": qty(item) - 1 }); else await item.delete(); }

/** Una acción y una prueba. Arregla todas las averías; si solo estaba sucia, baja el número de fallo. */
export async function repair(actor, item) {
  if (!needsCare(item)) { ui.notifications?.info?.(loc("Misfire.NothingToFix", { name: item.name })); return false; }
  const { tools, stuck, oil, dc } = repairPlan(actor, item);
  // La mejor de las dos competencias; el kit de armero da ventaja con cualquiera.
  const trained = (t) => Number(actor?.system?.tools?.[t]?.effectValue ?? actor?.system?.tools?.[t]?.value) || 0;
  const tool = tools === "kit" && trained("gunsmith") >= trained("tinker") ? "gunsmith" : "tinker";
  const config = { tool, target: dc, ...(tool === "gunsmith" ? { ability: "dex" } : {}), ...(tools === "kit" ? { advantage: true } : tools === "none" ? { disadvantage: true } : {}) };
  const flavor = `${loc("Guns.RepairFlavor", { name: item.name, dc })}${oil ? ` · ${loc("Misfire.OilUsed")}` : ""}${tools === "none" ? ` · ${loc("Misfire.BareHands")}` : ""}`;
  const roll = (await actor.rollToolCheck(config, {}, { data: { flavor } }))?.[0], total = Number(roll?.total);
  if (!Number.isFinite(total)) return false;
  if (oil) await spend(oil);
  const natural = Number(roll?.d20?.total ?? roll?.dice?.[0]?.total), foul = foulOf(item), margin = total - dc;
  if (margin >= 0 || natural === 20) {
    // Limpia de paso: del todo con aceite o un 20 natural; un punto si solo estaba sucia o si se bordó con el kit.
    const less = oil || natural === 20 ? foul : (stuck ? 0 : tools === "kit" ? 2 : 1) + (stuck && tools === "kit" && margin >= 5 ? 1 : 0);
    await item.update(mend(item, {}, { foul: Math.max(0, foul - less) }));
    ui.notifications?.info?.(`${loc(stuck ? "Guns.Repaired" : "Misfire.Cleaned", { name: item.name })} ${loc("Misfire.NowAt", { n: misfireInfo(item, actor).total })}`);
    return true;
  }
  // Fallarla por 5 o más la deja peor.
  if (margin <= -5 && misfireInfo(item, actor).total && misfireInfo(item, actor).total < MISFIRE_CAP) {
    await item.update({ [path("foul")]: foul + 1 });
    ui.notifications?.warn?.(`${loc("Misfire.RepairWorse", { name: item.name })} ${loc("Misfire.NowAt", { n: misfireInfo(item, actor).total })}`);
  } else ui.notifications?.warn?.(loc(stuck ? "Guns.NotRepaired" : "Misfire.StillDirty", { name: item.name }));
  return false;
}

/** Los descansos limpian: el largo, todo; el corto, un punto (todo con un kit de limpieza, y además las averías con el de armero). */
export async function cleanOnRest(actor, result = {}) {
  const long = !!(result.longRest ?? result.type === "long"), kit = !!gunsmithKitOf(actor), cleaner = kit || !!carries(actor, "gun-cleaning-kit");
  const done = [];
  for (const item of itemsOf(actor)) {
    // «Rota» sin avería apuntada (hallada así en la selva) no se arregla durmiendo: pide su reparación.
    if (item.type !== "weapon" || !(faultsOf(item).length || foulOf(item))) continue;
    const update = long || kit ? mend(item) : {};
    if (!(long || kit)) { const foul = cleaner ? 0 : Math.max(0, foulOf(item) - 1); if (foul === foulOf(item)) continue; if (foul) update[path("foul")] = foul; else unsetPath(update, path("foul")); }
    await item.update(update);
    done.push(item.name);
  }
  if (done.length) ui.notifications?.info?.(loc(long || kit ? "Misfire.RestAll" : cleaner ? "Misfire.RestClean" : "Misfire.RestSome", { actor: actor.name, guns: done.join(", ") }));
  return done.length;
}

/** Se le mete arenilla o barro: +1 al número de fallo de las armas de fuego que lleva en la mano o al cinto. La que lleva aceite impermeabilizante se libra. Devuelve sus nombres. */
export async function foulFirearms(actor) {
  const done = [];
  for (const item of itemsOf(actor)) {
    const { total } = misfireInfo(item, actor);
    if (!total || total >= MISFIRE_CAP || !item.system?.equipped || F(item).llOils?.some?.(o => o?.baseKey === "waterproofing")) continue;
    await item.update({ [path("foul")]: foulOf(item) + 1 });
    done.push(item.name);
  }
  return done;
}

/** Todas las armas de fuego de uno, a punto y sin tirada: secas, limpias, reparadas (menos las inservibles o saboteadas) y con la fiabilidad al máximo. Lo usa Expedición por Chult (Beatrix Flint). Devuelve los nombres de las que lo necesitaban. */
export async function tendFirearms(actor) {
  const done = [];
  for (const item of itemsOf(actor)) {
    if (item.type !== "weapon" || F(item).llRuined || F(item).llSabotaged) continue;
    const update = needsCare(item) || F(item).llMalfunction ? mend(item) : {}, max = isFirearmWeapon(item) ? llMaxRel(item) : 0;
    if (F(item).wet) update[path("wet")] = false;
    if (max && llRelOf(item) < max) update[path("llRel")] = max;
    if (!Object.keys(update).length) continue;
    await item.update(update);
    done.push(item.name);
  }
  return done;
}

/* ---------------- botones de la tarjeta ---------------- */

const resolve = async (uuid) => { const doc = (typeof fromUuid === "function" ? await fromUuid(uuid) : null) ?? actorFromUuid(uuid); return doc?.actor ?? doc; };
const own = (a) => { if (!a?.isOwner && !game.user?.isGM) throw new Error(loc("Errors.notOwner")); };

/** Pone el estado de una avería con su duración (derribado, sin ella: uno se levanta cuando quiere). */
async function putStatus(actor, status, rounds) {
  if (!rounds || !actor.createEmbeddedDocuments) return actor.toggleStatusEffect?.(status, { active: true });
  const c = game.combat;
  return actor.createEmbeddedDocuments("ActiveEffect", [{ name: loc(`Misfire.Status.${status}`), img: status === "blinded" ? "icons/svg/blind.svg" : "icons/svg/deaf.svg", statuses: [status], changes: [], disabled: false, transfer: false,
    duration: { rounds, turns: 0, startRound: c?.round ?? null, startTurn: c?.turn ?? null, combat: c?.id ?? null }, flags: { [MODULE_ID]: { fault: status }, dae: { specialDuration: rounds === 1 ? ["turnEnd"] : [] } } }]);
}

/** «Tirar salvación» y «Aplicar daño» de la tarjeta de avería. */
export async function faultAction(message, action, data = {}) {
  let text = "", done;
  if (action === "aa-fault-hit") {
    const tgt = await resolve(data.target);
    if (!tgt) return null;
    own(tgt);
    done = Number(data.dmg) || 0;
    await tgt.applyDamage?.([{ value: done, type: data.type || "piercing" }]);
    text = loc("Misfire.HitDone", { target: tgt.name, n: done });
  } else {
    const actor = await resolve(data.actor), save = FAULT[data.fault]?.save, dc = Number(data.dc) || 10;
    if (!actor || !save) return null;
    own(actor);
    const total = Number((await actor.rollSavingThrow?.({ ability: save.ability, target: dc }, {}, {}))?.[0]?.total);
    if (!Number.isFinite(total)) return null;
    done = total >= dc;
    if (data.fault === "burst") {
      const doc = typeof fromUuid === "function" ? await fromUuid(data.item) : null, hurt = await new Roll(doc ? weaponDice(doc) : "2d6").evaluate();
      const n = done ? Math.floor(hurt.total / 2) : hurt.total;
      await hurt.toMessage?.({ speaker: { alias: actor.name }, flavor: loc("Misfire.Fault.burst.Name") });
      await actor.applyDamage?.([{ value: n, type: "fire" }]);
      text = loc(done ? "Misfire.BurstHalf" : "Misfire.BurstFull", { actor: actor.name, total, dc, n });
    } else {
      if (!done) await putStatus(actor, save.status, save.rounds);
      text = loc(done ? "Misfire.SaveOk" : "Misfire.SaveBad", { actor: actor.name, total, dc, status: loc(`Misfire.Status.${save.status}`) });
    }
  }
  if (message?.id) await asGM("closeFaultButton", { messageId: message.id, action, text }).catch(() => null);
  return done;
}

export function registerMisfire() {
  register("closeFaultButton", async ({ messageId, action, text }) => {
    const msg = game.messages.get(messageId);
    if (msg) await msg.update({ content: closeButton(msg.content, action, text) });
  });
  Hooks.on("dnd5e.restCompleted", (actor, result) => { if (actor?.isOwner) cleanOnRest(actor, result).catch(err => console.warn(`${MODULE_ID} | limpiar armas`, err)); });
}
