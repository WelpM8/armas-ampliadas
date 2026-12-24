/**
 * Motor de los objetos mágicos con nombre propio: lo que un arma o su munición suma contra ciertas criaturas, los efectos que
 * pone sola al impactar y las tarjetas que ofrecen su acción (un 20, un impacto, dejar a 0). Los datos están en
 * `data/magic-weapon-fx.mjs`, `data/magic-ammo-fx.mjs` y `data/magic-gear-fx.mjs`.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { stableId } from "../build.mjs";
import { chatCard, closeCard } from "../chat-card.mjs";
import { BREWS } from "../data/brews.mjs";
import { MAGIC_AMMO_FX } from "../data/magic-ammo-fx.mjs";
import { MAGIC_ARMOR_FX } from "../data/magic-armor-fx.mjs";
import { MAGIC_GEAR_FX } from "../data/magic-gear-fx.mjs";
import { MAGIC_WEAPON_FX } from "../data/magic-weapon-fx.mjs";
import { fxEffect } from "../magic-parts.mjs";
import { hasProp } from "../registry.mjs";
import { asGM, register } from "../socket.mjs";
import { actorFromUuid } from "./onhit.mjs";
import { creatureTypesOf, matchesCreatureType, turnKey, wornMagic } from "./util.mjs";

const flags = (doc) => doc?.flags?.[MODULE_ID] ?? {};
const idOf = (item) => flags(item).id ?? item?.system?.identifier;
const list = (c) => [...(c?.contents ?? c ?? [])];
const acts = (item) => { const a = item?.system?.activities; return a ? (typeof a[Symbol.iterator] === "function" ? [...a].map(x => Array.isArray(x) ? x[1] : x) : Object.values(a)) : []; };

/** La entrada de la tabla de un arma, una munición o un objeto; null si no tiene. */
export const magicDefOf = (item) => {
  const id = idOf(item);
  return MAGIC_WEAPON_FX[id] ?? MAGIC_AMMO_FX[flags(item).baseId ?? id] ?? MAGIC_GEAR_FX[id] ?? MAGIC_ARMOR_FX[id] ?? null;
};
/** Un arma que pide sintonización no da su magia sin ella (equipada o no: los monstruos no equipan). */
const awake = (item) => !!item && !(item.system?.attunement === "required" && !item.system.attuned);
const sourcesOf = (item, ammo) => [item, ammo].filter(i => i && magicDefOf(i) && awake(i));

/* ---------- condiciones ---------- */

/** Criaturas que no son un tipo de dnd5e: se buscan también en el nombre. */
const NAMED = {
  troll: /\btrol(?:l|ls|es)?\b/i, goblinoid: /\b(goblinoids?|goblins?|hobgoblins?|bugbears?|trasgos?|osgos?)\b/i,
  ssethric: /\b(ssethric|sseth?ricos?|ss'?ressen|ssanu|nagas?)\b/i, tiefling: /\b(tieflings?|dark-?kin|semiinfernales?)\b/i
};
export function isKind(actor, kinds) {
  if (!actor) return false;
  const text = `${actor.name ?? ""} ${creatureTypesOf(actor)}`;
  return [kinds].flat().some(k => NAMED[k] ? NAMED[k].test(text) : matchesCreatureType(actor, k));
}
const isObject = (actor) => actor?.type === "vehicle" || actor?.system?.details?.type?.value === "object";
const isAlive = (actor) => !!actor && !isObject(actor) && !isKind(actor, ["undead", "construct"]);
const METAL = /plate|splint|scale|chain|ring|half|breast|placas|bandas|escamas|malla|anillas|coraza/i;
/** ¿Lleva armadura de metal o está hecho de metal? */
export const wearsMetal = (actor) => isKind(actor, "construct") || list(actor?.items).some(i => i.type === "equipment" && i.system?.equipped
  && ["medium", "heavy"].includes(i.system?.type?.value) && !hasProp(i, "aaWoodenArmor") && METAL.test(`${i.name ?? ""} ${i.system?.type?.baseItem ?? ""}`));
const marked = (actor, k) => list(actor?.effects).find(e => !e.disabled && flags(e).act === k) ?? null;
const thrown = (mode) => ["thrown", "thrown-offhand"].includes(mode);

/** ¿Se cumple una condición de la tabla? null: depende del objetivo y no hay ninguno marcado. */
export function applies(c, { target, actor, mode, dmg = 0 } = {}) {
  if (c.self && !isKind(actor, c.self)) return false;
  if (c.while && !marked(actor, c.while)) return false;
  if (c.thrown && !thrown(mode)) return false;
  if (!(c.vs || c.notVs || c.object || c.concentrating || c.alive || c.metal || c.hpMax || c.weakTo)) return true;
  if (!target) return null;
  if (c.vs && !isKind(target, c.vs)) return false;
  if (c.notVs && isKind(target, c.notVs)) return false;
  if (c.object && !isObject(target)) return false;
  if (c.alive && !isAlive(target)) return false;
  if (c.metal && !wearsMetal(target)) return false;
  if (c.concentrating && !(target.statuses?.has?.("concentrating") || target.concentration?.effects?.size)) return false;
  if (c.hpMax && Number(target.system?.attributes?.hp?.value) - (c.after ? dmg : 0) > c.hpMax) return false;
  if (c.weakTo && !target.system?.traits?.dv?.value?.has?.(c.weakTo)) return false;
  return true;
}
const kindNames = (c) => c.object ? loc("MagicItem.Kind.object") : [c.vs ?? c.notVs ?? []].flat().map(k => loc(`MagicItem.Kind.${k}`)).join(", ");

/* ---------- golpes sin armas ---------- */
export const isUnarmed = (item) => item?.system?.type?.baseItem === "unarmed" || /unarmed|sin armas|desarmad/i.test(`${item?.system?.identifier ?? ""} ${item?.name ?? ""}`);
/** Objetos puestos que mejoran los golpes sin armas (guantes, anillos). */
const fistsOf = (actor) => list(actor?.items).filter(i => wornMagic(i)).map(i => ({ item: i, fists: atLevel(MAGIC_GEAR_FX[idOf(i)]?.fists, actor) })).filter(x => x.fists);
/** Lo que crece con el nivel de quien lo lleva (la Daga de Yig): la última fila que ya alcanza. */
function atLevel(fists, actor) {
  if (!fists?.byLevel) return fists;
  const lvl = Number(actor?.system?.details?.level ?? actor?.system?.details?.cr) || 1;
  const [, bonus, poison] = fists.byLevel.filter(([min]) => lvl >= min).at(-1) ?? fists.byLevel[0];
  return { bonus, dice: [poison, "poison"] };
}

/* ---------- ataque y daño ---------- */

/** Bonificador al ataque. Devuelve [{ n, why }]. */
export function magicAttackBonus({ item, ammo, actor, target, mode }) {
  const out = [];
  for (const src of sourcesOf(item, ammo)) {
    const def = magicDefOf(src);
    for (const b of def.bonus ?? []) if (applies(b, { target, actor, mode })) out.push({ n: b.n, why: `${src.name} (+${b.n})` });
    if (target && (def.ignoreCover || (def.coverIf && marked(target, def.coverIf)))) {
      const n = target.statuses?.has?.("coverThreeQuarters") ? 5 : target.statuses?.has?.("coverHalf") ? 2 : 0;
      if (n) out.push({ n, why: loc("MagicItem.Note.ignoreCover", { item: src.name }) });
    }
  }
  if (isUnarmed(item)) for (const { item: glove, fists } of fistsOf(actor)) if (fists.bonus) out.push({ n: fists.bonus, why: `${glove.name} (+${fists.bonus})` });
  return out;
}
/** Ventaja contra un objetivo que ya marcó otra pieza del mismo juego (Perseguidoras). */
export const magicAdvantage = ({ item, ammo, target }) => sourcesOf(item, ammo).map(src => [src, magicDefOf(src).advIf]).find(([, k]) => k && marked(target, k))?.[0]?.name ?? null;

/**
 * Lo que suma al daño. Devuelve { flat: [{ n, why }], dice: [{ formula, type, why }], notes: [texto] }. Sin objetivo marcado,
 * lo que depende de él se avisa en vez de sumarse.
 */
export function magicDamage({ item, ammo, actor, target, mode, random = globalThis.CONFIG?.Dice?.randomUniform ?? Math.random }) {
  const out = { flat: [], dice: [], notes: [] };
  for (const src of sourcesOf(item, ammo)) {
    const def = magicDefOf(src);
    const die = Number(src.system?.damage?.base?.denomination) || 4;
    for (const b of def.bonus ?? []) {
      const ok = applies(b, { target, actor, mode });
      if (ok) out.flat.push({ n: b.n, why: `${src.name} (+${b.n})` });
      else if (ok === null) out.notes.push(loc("MagicItem.If", { what: `+${b.n}`, who: kindNames(b) }));
    }
    for (const h of def.hit ?? []) {
      const type = h.offhand && mode === "thrown-offhand" ? h.offhand : h.type ?? null;
      const ok = applies(h, { target, actor, mode });
      if (ok === null) { out.notes.push(loc("MagicItem.If", { what: `${h.dice} ${loc(`DamageType.${type}`)}`, who: h.concentrating ? loc("MagicItem.Kind.concentrating") : kindNames(h) })); continue; }
      if (!ok) continue;
      // Mil cortes: 1d4 + 1 dagas más, cada una con su dado.
      const formula = h.dice === "swarm" ? `${2 + Math.floor(random() * 4)}d${die}` : h.dice;
      out.dice.push({ formula, type, why: `${src.name} (+${formula})` });
    }
    if (def.say) out.notes.push(loc(`MagicItem.Note.${def.say}`));
  }
  if (isUnarmed(item)) for (const { item: glove, fists } of fistsOf(actor)) {
    if (fists.bonus) out.flat.push({ n: fists.bonus, why: `${glove.name} (+${fists.bonus})` });
    if (fists.dice && (!fists.while || marked(actor, fists.while))) out.dice.push({ formula: fists.dice[0], type: fists.dice[1], why: `${glove.name} (+${fists.dice[0]})` });
    if (fists.type) out.fistType = fists.type;
    if (fists.magic) out.magic = true;
  }
  // Las garras de una poción cambian el golpe entero: su dado y su tipo.
  const claws = isUnarmed(item) ? list(actor?.effects).filter(e => !e.disabled).map(e => [e, BREWS[flags(e).buff]?.claws]).find(([, c]) => c) : null;
  if (claws) { [out.fistDie, out.fistType] = claws[1]; out.notes.push(claws[0].name); }
  return out;
}
/** Dados de un crítico, sin doblarse. */
export const magicCrit = ({ item, ammo, actor, target, mode }) => sourcesOf(item, ammo).flatMap(src => (magicDefOf(src).crit ?? [])
  .filter(c => applies(c, { target, actor, mode })).map(c => c.type ? `${c.dice}[${c.type}]` : c.dice));

/* ---------- tarjetas y efectos al impactar ---------- */

const actId = (item, key) => stableId(`${flags(item).id}:${key.startsWith("cast:") ? key : `act:${key}`}`);
/** La acción de la tabla en ese objeto (los ids son estables: los mismos con los que se construyó). */
const actByKey = (item, key) => { const id = actId(item, key); return item.system?.activities?.get?.(id) ?? acts(item).find(a => (a.id ?? a._id) === id) ?? null; };
/** ¿Es una acción propia del arma (su onda, su veneno) y no un golpe con ella? */
export function isMagicAct(item, subject) {
  const id = subject?.id ?? subject?._id, def = id ? magicDefOf(item) : null;
  return !!def?.acts?.some(a => !a.weapon && actId(item, a.k) === id);
}
/** ¿Le quedan usos (propios o cargas del objeto) a esta acción? */
export function canUse(item, act) {
  if (Number(act?.uses?.max) > 0 && Number(act.uses.spent) >= Number(act.uses.max)) return false;
  const cost = act?.consumption?.targets?.find?.(t => t.type === "itemUses");
  const u = item?.system?.uses;
  return !cost || (Number(u?.max) || 0) - (Number(u?.spent) || 0) >= (Number(cost.value) || 1);
}

const onceTurn = new Map();
const firstThisTurn = (key) => { const t = turnKey(); if (!t) return true; if (onceTurn.get(key) === t) return false; onceTurn.set(key, t); return true; };

function offerCard(item, act, target, { keepTarget = true } = {}) {
  return ChatMessage.create?.({
    speaker: { alias: item.actor?.name ?? item.name },
    content: chatCard({ img: item.img, title: act.name || item.name, subtitle: item.name, body: `<p>${esc(loc(target && keepTarget ? "MagicItem.OfferOn" : "MagicItem.Offer", { act: act.name || loc("MagicItem.Spell"), target: target?.name ?? "" }))}</p>`,
      buttons: [{ action: "aa-magic-act", icon: "fa-solid fa-wand-sparkles", label: act.name || loc("MagicItem.Cast"), data: { item: item.uuid, act: act.id ?? act._id, target: keepTarget ? target?.uuid ?? "" : "" } }] }),
    flags: { [MODULE_ID]: { kind: "magicOffer" } }
  });
}

/** Tira lo que va entre llaves («-{2d10}») y cambia «{dmg}» por el daño del golpe. */
async function resolveValues(fx, dmg = 0) {
  const swap = async (v) => {
    const m = /\{([^}]+)\}/.exec(String(v));
    if (!m) return v;
    const n = m[1] === "dmg" ? dmg : (await new Roll(m[1]).evaluate()).total;
    return String(v).replace(m[0], String(n));
  };
  return { ...fx, ...(fx.raw ? { raw: await Promise.all(fx.raw.map(async ([k, t, v]) => [k, t, await swap(v)])) } : {}), ...(typeof fx.rounds === "string" ? { rounds: Number(await swap(fx.rounds)) || 1 } : {}) };
}

/** Lado del DJ: pone en el objetivo el efecto de un golpe. */
async function applyRiderImpl({ sourceId, k, targetUuid, attackerUuid, dmg = 0, img = "", itemName = "" }) {
  const def = MAGIC_WEAPON_FX[sourceId] ?? MAGIC_AMMO_FX[sourceId];
  const rider = def?.riders?.find(r => r.k === k);
  const target = actorFromUuid(targetUuid);
  if (!rider || !target?.createEmbeddedDocuments) return false;
  const fx = await resolveValues(rider.fx, dmg);
  // Los que se acumulan (menos PG máximos, menos Fuerza) se suman; los demás se renuevan.
  const stacks = (fx.raw ?? []).some(([key]) => /tempmax|abilities\.str\.value/.test(key));
  const old = stacks ? [] : list(target.effects).filter(e => flags(e).act === k).map(e => e.id);
  if (old.length) await target.deleteEmbeddedDocuments("ActiveEffect", old);
  const c = game.combat;
  const data = fxEffect(sourceId, k, fx, { name: loc(`MagicItem.Act.${k}`), img });
  if (data.duration?.rounds && c) Object.assign(data.duration, { startRound: c.round ?? null, startTurn: c.turn ?? null, combat: c.id ?? null });
  await target.createEmbeddedDocuments("ActiveEffect", [{ ...data, origin: attackerUuid ?? null, description: itemName }]);
  return true;
}
const applyRider = (src, rider, target, attacker, dmg) => asGM("applyMagicRider", {
  sourceId: MAGIC_AMMO_FX[flags(src).baseId] ? flags(src).baseId : idOf(src), k: rider.k, targetUuid: target.uuid, attackerUuid: attacker?.uuid ?? null, dmg, img: src.img, itemName: src.name
});

function riderSaveCard(src, rider, target, attacker, dmg) {
  const [ability, dc] = rider.save;
  return ChatMessage.create?.({
    speaker: { alias: target.name },
    content: chatCard({ img: src.img, title: loc(`MagicItem.Act.${rider.k}`), subtitle: src.name, body: `<p>${esc(loc("MagicItem.RiderSave", { target: target.name, dc, ab: loc(`Ability.${ability}`) }))}</p>`,
      buttons: [{ action: "aa-magic-save", icon: "fa-solid fa-dice-d20", label: loc("Engine.LLSaveBtn", { dc, ab: loc(`Ability.${ability}`) }), data: { item: src.uuid, k: rider.k, target: target.uuid, dmg: String(dmg) } }] }),
    flags: { [MODULE_ID]: { kind: "magicRider" } }
  });
}

/**
 * Lo que dispara un golpe: `on` es «hit» (al tirar el daño), «20» (un 20 natural en el ataque), «crit» o «kill» (el daño deja al
 * objetivo a 0). Solo lo hace el cliente que tiró.
 */
export async function magicTriggers(on, { item, ammo, actor, target, mode, dmg = 0 }) {
  for (const src of sourcesOf(item, ammo)) {
    const def = magicDefOf(src);
    for (const o of def.offer ?? []) {
      if (o.on !== on || applies(o, { target, actor, mode, dmg }) === false) continue;
      const act = actByKey(src, o.act);
      if (!act || !canUse(src, act) || (o.once && !firstThisTurn(`${src.uuid}:${o.act}`))) continue;
      offerCard(src, act, target, o);
    }
    for (const r of def.riders ?? []) {
      if (r.on !== on) continue;
      const who = r.onSelf ? actor : target;
      if (!who || !applies(r, { target, actor, mode })) continue;
      if (r.save) riderSaveCard(src, r, who, actor, dmg);
      else await applyRider(src, r, who, actor, dmg);
    }
    // Lo que se gasta en el golpe (la carga del mago de guerra).
    if (on === "hit") for (const h of def.hit ?? []) if (h.spend && marked(actor, h.while) && actor.isOwner) await actor.deleteEmbeddedDocuments("ActiveEffect", [marked(actor, h.while).id]);
    if (on === "hit" && def.gain && Number(src.system?.uses?.spent) > 0 && src.isOwner && firstThisTurn(`${src.uuid}:gain`))
      await src.update({ "system.uses.spent": Number(src.system.uses.spent) - 1 });
  }
}

/** Los botones de las tarjetas de arriba. */
export async function magicCardAction(message, action, data) {
  const item = typeof fromUuid === "function" ? await fromUuid(data.item) : null;
  if (!item) { ui.notifications?.warn?.(loc("MagicItem.Gone")); return null; }
  if (action === "aa-magic-act") {
    if (!item.isOwner) throw new Error(loc("Guns.NotYours"));
    const act = item.system?.activities?.get?.(data.act);
    if (!act) return null;
    const token = data.target ? globalThis.canvas?.tokens?.placeables?.find?.(t => t.actor?.uuid === data.target) : null;
    if (token && !game.user?.targets?.has?.(token)) token.setTarget?.(true, { user: game.user, releaseOthers: true });
    const used = await act.use();
    if (used && message?.id) await asGM("closeNyborCard", { messageId: message.id, text: loc("MagicItem.Used", { act: act.name || item.name }) });
    return used;
  }
  const target = actorFromUuid(data.target), def = magicDefOf(item), rider = def?.riders?.find(r => r.k === data.k);
  if (!target || !rider) return null;
  if (!target.isOwner && !game.user?.isGM) throw new Error(loc("Errors.notOwner"));
  const [ability, dc] = rider.save;
  const rolls = await target.rollSavingThrow?.({ ability, target: dc }, {}, {});
  const total = Number(rolls?.[0]?.total);
  if (!Number.isFinite(total)) return null;
  const passed = total >= dc;
  if (!passed) await applyRider(item, rider, target, item.actor, Number(data.dmg) || 0);
  const text = loc(passed ? "MagicItem.SavePass" : "MagicItem.SaveFail", { target: target.name, total, dc, act: loc(`MagicItem.Act.${rider.k}`) });
  if (message?.id) await asGM("closeNyborCard", { messageId: message.id, text });
  else if (message?.update) await message.update({ content: closeCard(message.content, text) });
  return passed;
}

/** Avisos de una habilidad de lo que se lleva puesto y sintonizado (armas y objetos; las armaduras van aparte). */
export const magicNotes = (worn, sk) => worn.filter(wornMagic).flatMap(i => {
  const key = (MAGIC_WEAPON_FX[idOf(i)] ?? MAGIC_GEAR_FX[idOf(i)])?.notes?.[sk];
  return key ? [`${i.name}: ${loc(`MagicItem.Note.${key}`)}`] : [];
});

/* ---------- lo que depende del estado de quien lo lleva ---------- */

/** Efectos que solo valen sin armadura ni escudo (`bare`), o sin armadura (`unarmored`). Devuelve [{ item, changes }]. */
export function bareItems(actor) {
  const ac = actor?.system?.attributes?.ac ?? {};
  const eq = list(actor?.items).filter(i => i.system?.equipped);
  const armor = ac.equippedArmor ?? eq.find(i => ["light", "medium", "heavy"].includes(i.system?.type?.value));
  const shield = ac.equippedShield ?? eq.find(i => i.system?.type?.value === "shield");
  return eq.filter(wornMagic).flatMap(item => {
    const def = MAGIC_GEAR_FX[idOf(item)];
    return [def?.bare && !armor && !shield ? def.bare : null, def?.unarmored && !armor ? def.unarmored : null].filter(Boolean).map(changes => ({ item, changes }));
  });
}

/** Al lanzar un conjuro de nivel 1 o más: el arma del mago de guerra se carga; la diadema del lanzador bélico protege un turno. */
export async function magicOnSpell(activity) {
  const item = activity?.item, actor = activity?.actor ?? item?.actor;
  if (item?.type !== "spell" || !actor?.isOwner) return 0;
  const level = Number(item.system?.level) || 0;
  let n = 0;
  for (const src of list(actor.items).filter(wornMagic)) {
    const spec = MAGIC_WEAPON_FX[idOf(src)]?.onSpell ? { k: MAGIC_WEAPON_FX[idOf(src)].onSpell, min: 0, fx: { mark: true, until: ["turnEnd"], rounds: 2 } } : MAGIC_GEAR_FX[idOf(src)]?.onSpell;
    if (!spec || level < (spec.min ?? 1)) continue;
    const old = list(actor.effects).filter(e => flags(e).act === spec.k).map(e => e.id);
    if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old);
    await actor.createEmbeddedDocuments("ActiveEffect", [{ ...fxEffect(idOf(src), spec.k, spec.fx, { name: loc(`MagicItem.Act.${spec.k}`), img: src.img }), origin: src.uuid }]);
    n++;
  }
  return n;
}

export function registerMagicItems() {
  register("applyMagicRider", applyRiderImpl);
  Hooks.on("dnd5e.postUseActivity", (activity) => { magicOnSpell(activity).catch(err => console.warn(`${MODULE_ID} | objeto mágico`, err)); });
}
