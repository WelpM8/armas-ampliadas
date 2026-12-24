/** Utilidades del motor: objetivos, distancias, armaduras del objetivo y avisos en la tirada. */
import { MODULE_ID } from "../constants.mjs";
import { MAGIC_ARMOR_FX } from "../data/magic-armor-fx.mjs";

/** Objetivos marcados por el usuario que tira (o resueltos por el workflow de Midi-QOL / dnd5e). */
export const targetsOf = (ctx = null) => {
  const raw = ctx?.workflow?.targets ?? ctx?.midiOptions?.targets ?? ctx?.options?.targets ?? game.user?.targets ?? [];
  return [...raw].map(t => (t?.actor ? t : (t?.document?.actor ? t.document : (t?.system?.details ? { actor: t } : null)))).filter(Boolean);
};

/** Tipos y subtipos normalizados de una criatura (sin acentos, en minúsculas). */
export const creatureTypesOf = (actor) => {
  const dt = actor?.system?.details?.type ?? {};
  const race = actor?.system?.details?.race;
  const raceStr = typeof race === "string" ? race : (race?.name ?? "");
  return `${dt.value ?? ""} ${dt.subtype ?? ""} ${dt.custom ?? ""} ${raceStr}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
};

const CREATURE_ALIASES = {
  aberration: /\b(aberrations?|aberracion(?:es)?)\b/i,
  beast: /\b(beasts?|bestias?)\b/i,
  celestial: /\b(celestials?|celestial(?:es)?)\b/i,
  construct: /\b(constructs?|constructos?)\b/i,
  dragon: /\b(dragons?|dragones?)\b/i,
  elemental: /\b(elementals?|elementales?)\b/i,
  fey: /\b(fey|feeric[oa]?s?|hadas?)\b/i,
  fiend: /\b(fiends?|infernales?|infernal|demoni[oa]?s?|diabl[oa]?s?)\b/i,
  giant: /\b(giants?|gigantes?)\b/i,
  humanoid: /\b(humanoids?|humanoides?)\b/i,
  monstrosity: /\b(monstrosit(?:y|ies)|monstruosidad(?:es)?)\b/i,
  ooze: /\b(oozes?|cienos?|limos?)\b/i,
  plant: /\b(plants?|plantas?)\b/i,
  undead: /\b(undead|no[- ]?muertos?|muertos? vivientes?)\b/i,
  shapechanger: /\b(shapechangers?|cambiaformas?|lycanthropes?|licantropos?)\b/i
};

/** Comprueba si una criatura coincide con alguno de los tipos indicados (en value, subtype, custom o race, ES/EN). */
export function matchesCreatureType(actor, targetTypes) {
  if (!actor || !targetTypes) return false;
  const list = Array.isArray(targetTypes) ? targetTypes : [targetTypes];
  const val = String(actor.system?.details?.type?.value ?? "").toLowerCase();
  const all = creatureTypesOf(actor);
  return list.some(t => {
    const k = String(t ?? "").trim().toLowerCase();
    if (!k) return false;
    if (val === k) return true;
    const rx = CREATURE_ALIASES[k];
    return rx ? rx.test(all) : all.includes(k);
  });
}

/** Si el objeto tiene esa actividad (en dnd5e es una Collection: `activities[id]` no existe; en datos sueltos, un objeto). */
export const hasActivity = (item, id) => Boolean(item?.system?.activities?.get?.(id) ?? (item?.system?.activities instanceof Map ? null : item?.system?.activities?.[id]));

/** Valor para un bonificador mágico de dnd5e (FormulaField, texto): null no vale, Foundry lo quita de la actualización
 *  y el bonificador se queda como estaba. Sin bonificador es "". */
export const bonusValue = (v) => (v === null || v === undefined ? "" : String(v));

/** Borra una clave en un parche de actualización usando ForcedDeletion en Foundry v14+ o '-=' en v13/tests. */
export function unsetPath(patch, path) {
  const FD = globalThis.foundry?.data?.operators?.ForcedDeletion;
  if (FD) {
    patch[path] = new FD();
  } else {
    const idx = path.lastIndexOf(".");
    patch[idx >= 0 ? `${path.slice(0, idx + 1)}-=${path.slice(idx + 1)}` : `-=${path}`] = null;
  }
  return patch;
}

/** El token del atacante en la escena (el controlado o el primero activo). */
export function tokenOf(actor) {
  const controlled = globalThis.canvas?.tokens?.controlled?.find?.(t => t.actor === actor);
  return controlled ?? actor?.getActiveTokens?.()?.[0] ?? null;
}

/** Distancia en pies entre dos tokens (por la rejilla si hay escena; si no, por sus coordenadas). */
export function distance(a, b) {
  if (!a || !b) return Infinity;
  const grid = globalThis.canvas?.grid;
  if (grid?.measurePath && a.center && b.center) return grid.measurePath([a.center, b.center]).distance;
  const ax = a.x ?? a.document?.x, ay = a.y ?? a.document?.y, bx = b.x ?? b.document?.x, by = b.y ?? b.document?.y;
  return Math.hypot(ax - bx, ay - by);
}

/** Qué protege al objetivo: «natural», «armor» (lleva armadura) o «none». */
export function armorOf(actor) {
  const ac = actor?.system?.attributes?.ac ?? {};
  if (ac.equippedArmor || actor?.itemTypes?.equipment?.some?.(i => i.system?.equipped && ["light", "medium", "heavy"].includes(i.system?.type?.value))) return "armor";
  if (ac.calc === "natural") return "natural";
  return "none";
}

/** Bonificador de CA del escudo que lleva el objetivo (0 si no lleva). */
export function shieldBonus(actor) {
  const ac = actor?.system?.attributes?.ac ?? {};
  if (Number(ac.shield) > 0) return Number(ac.shield);
  const sh = ac.equippedShield ?? actor?.itemTypes?.equipment?.find?.(i => i.system?.equipped && i.system?.type?.value === "shield");
  return sh ? (Number(sh.system?.armor?.value) || 0) + (Number(sh.system?.armor?.magicalBonus) || 0) : 0;
}

/** ¿Es un ser incorpóreo o etéreo (fantasma, espectro, sombra…)? */
export const isIncorporeal = (actor) => !!actor && /ghost|specter|wraith|banshee|shadow|allip|will-o|ethereal|incorporeal|fantasma|espectro|aparici|sombra|et[eé]re|incorp[oó]re/.test(
  `${actor.name ?? ""} ${actor.system?.details?.type?.subtype ?? ""} ${actor.system?.details?.type?.custom ?? ""}`.toLowerCase());

/** Turno actual del combate (para «una vez por turno»). */
export const turnKey = () => game.combat ? `${game.combat.id}.${game.combat.round}.${game.combat.turn}` : null;

/** Apunta un motivo o un aviso en las opciones de la tirada (se ven en la tarjeta del chat). */
export const note = (config, kind, text) => { const arr = (config.options[kind] ??= []); if (!arr.includes(text)) arr.push(text); };

/** Lo que monta la tirada de ataque y puede dar ventaja o desventaja: `attackSides` lo prueba antes de tirar. */
export const sideSources = [];
/** Ventaja («adv»), desventaja («dis») o desventaja que el arma ignora («ignores») en esta tirada, con su motivo. */
export function addSide(config, side, why) {
  if (side === "adv") config.options.advantage = true;
  if (side === "dis") config.options.disadvantage = true;
  (config.options._aaSides ??= { adv: [], dis: [], ignores: [] })[side].push(why);
}

/** ¿Tiene el objeto alguna propiedad del módulo o una que el módulo cambia? */
export const touched = (item) => [...(item?.system?.properties ?? [])].some(p => p.startsWith?.("aa") || p === "hvy") || ["machete", "heavy-draw-bow", "assassins-crossbow", "piercing-bolt", "precision-bolt", "bodkin-arrows", "broadhead-arrows", "shadow-ammo", "berserk-dart", "sleep-dart", "fimr-beltines-kiss", "fimr-blade-of-natus"].includes(item?.flags?.[MODULE_ID]?.id ?? item?.system?.identifier) || Boolean(item?.flags?.[MODULE_ID]?.arcane?.length) || Boolean(item?.flags?.[MODULE_ID]?.runestone) || Boolean(item?.flags?.[MODULE_ID]?.coatedOil) || Boolean(item?.flags?.[MODULE_ID]?.herbCoating) || Boolean(item?.flags?.[MODULE_ID]?.coatedPoison) || Boolean(item?.flags?.[MODULE_ID]?.llOils?.length) || Boolean(item?.flags?.[MODULE_ID]?.llBrand) || Boolean(item?.flags?.[MODULE_ID]?.brands?.length) || Boolean(item?.flags?.[MODULE_ID]?.nybor?.length) || item?.flags?.[MODULE_ID]?.book === "nybor" || ["enchantedAmmo", "legendaryLocker", "archersArmory", "fimr", "lockedLoaded", "gunpowderCodex", "fazBindlestick", "grimHollow", "tomeOfHeroes", "amethystDragon"].includes(item?.flags?.[MODULE_ID]?.book) || Boolean(item?.flags?.[MODULE_ID]?.fbBody || item?.flags?.[MODULE_ID]?.fbStock || item?.flags?.[MODULE_ID]?.fbMeta || item?.flags?.[MODULE_ID]?.fbAmmo);

export const flagOf = (doc, key) => doc?.getFlag?.(MODULE_ID, key);
const AE_MODES = { custom: 0, multiply: 1, add: 2, downgrade: 3, upgrade: 4, override: 5 };
const AE_TYPES = ["custom", "multiply", "add", "downgrade", "upgrade", "override"];
export const aeTypeOf = (c) => c?.type ?? AE_TYPES[Number(c?.mode)] ?? "add";
const AE_BY_NUM = ["custom", "multiply", "add", "downgrade", "upgrade", "override"];
export const aeChange = (key, type, value, priority = null) => {
  const strType = typeof type === "number" ? (AE_BY_NUM[type] ?? "add") : (String(type || "add").length >= 3 ? String(type) : "add");
  return (Number(globalThis.game?.release?.generation) || 14) >= 14
    ? { key, type: strType, value, priority }
    : { key, mode: AE_MODES[strType] ?? 2, value, priority };
};

/**
 * Sincroniza partes de daño nativas en las actividades de ataque de un arma (dnd5e 6.x / Midi-QOL).
 * Guarda en `flags.armas-ampliadas.bakedParts[sourceKey]` = { number, denomination, type }
 * para actualizarlas o retirarlas sin duplicarlas en `damage.mjs`.
 */
export function buildActivityPartPatch(item, sourceKey, nextPart) {
  const prev = item?.flags?.[MODULE_ID]?.bakedParts?.[sourceKey] ?? null;
  const patch = {};
  const rawActs = item?.system?.activities;
  const acts = rawActs ? (typeof rawActs[Symbol.iterator] === "function" ? [...rawActs] : Object.values(rawActs)) : [];
  for (const act of acts) {
    const aid = act?.id ?? act?._id;
    if (act?.type !== "attack" || !aid) continue;
    const rawParts = act.toObject ? (act.toObject().damage?.parts ?? []) : [...(act.damage?.parts ?? [])];
    const parts = rawParts.map(pt => ({ ...pt }));
    if (prev) {
      const idx = parts.findIndex(pt =>
        Number(pt.number) === Number(prev.number)
        && Number(pt.denomination) === Number(prev.denomination)
        && (pt.types?.includes?.(prev.type) || pt.types?.has?.(prev.type))
      );
      if (idx >= 0) parts.splice(idx, 1);
    }
    if (nextPart) {
      parts.push({
        number: Number(nextPart.number),
        denomination: Number(nextPart.denomination),
        bonus: "",
        types: [nextPart.type],
        custom: { enabled: false, formula: "" },
        scaling: { mode: "", number: null, formula: "" }
      });
    }
    patch[`system.activities.${aid}.damage.parts`] = parts;
  }
  if (nextPart) patch[`flags.${MODULE_ID}.bakedParts.${sourceKey}`] = nextPart;
  else if (prev) unsetPath(patch, `flags.${MODULE_ID}.bakedParts.${sourceKey}`);
  return patch;
}

export const dnd61 = () => {
  const [maj, min] = String(globalThis.game?.system?.version ?? "").split(".").map(Number);
  return maj > 6 || (maj === 6 && (min || 0) >= 1);
};
export const moveKey = (kind = "walk") => dnd61() ? `system.attributes.movement.speeds.${kind}` : `system.attributes.movement.${kind}`;

/** ¿Está puesta y sintonizada (si lo pide)? */
export const wornMagic = (item) => !!item?.system?.equipped && !(item.system.attunement === "required" && !item.system.attuned);
/** ¿Es esta armadura o escudo mágico con nombre propio, y está dando su magia? */
export const isMagicArmor = (item, id) => (item?.flags?.[MODULE_ID]?.id ?? item?.system?.identifier) === id && wornMagic(item);
/** Encantamientos de Nybor de un objeto: los puestos en la forja y los que trae de fábrica una pieza con nombre propio. */
export function enchantsOf(item) {
  const own = item?.flags?.[MODULE_ID]?.nybor;
  const list = Array.isArray(own) ? own : [];
  const born = MAGIC_ARMOR_FX[item?.flags?.[MODULE_ID]?.id]?.enchants;
  return born && wornMagic(item) ? [...list, ...born] : list;
}
