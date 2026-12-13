/**
 * Arma improvisada: lo que se coge del entorno (una pata de mesa, una botella, un ancla).
 *
 * Antes de atacar, el jugador dice qué objeto es, su dado (1d4–1d12), el tipo de daño, si se arroja, si es competente y
 * las propiedades que el DJ le haya concedido. Esa configuración se convierte en una entrada de catálogo y pasa por el
 * mismo constructor que todas las armas del compendio (buildItem), así que funcionan todas las propiedades: también las
 * que crean su actividad (Desarmar, Gancho…), las que añaden un modo de ataque (Momentum…) y las que llevan valor.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { PROPERTIES } from "./data/properties.mjs";
import { buildItem } from "./build.mjs";

export const IMPROVISED_ID = "improvised-weapon";
export const IMPROVISED_DICE = [4, 6, 8, 10, 12];
/** Propiedades de D&D que tiene sentido conceder a un objeto (arrojadiza va aparte, con su casilla). */
export const IMPROVISED_SYSTEM_PROPS = ["lgt", "fin", "hvy", "rch", "two", "ver"];
const WEAPON_PROPS = PROPERTIES.filter(p => p.kind === "weapon");
const PARAM_OF = new Map(WEAPON_PROPS.filter(p => p.param).map(p => [p.key, p.param]));
const KNOWN = new Set([...IMPROVISED_SYSTEM_PROPS, ...WEAPON_PROPS.map(p => p.key)]);
const BRAWLER = /tavern brawler|camorrista|pendenciero/i;

/** Valor por defecto de una propiedad con valor, según su tipo. */
export const PARAM_DEFAULTS = Object.freeze({
  dice: "1d4", number: "1", tier: "1", text: "", damageType: "fire", scatter: { shape: "cone", size: 15 }
});

export const isImprovised = (item) => item?.flags?.[MODULE_ID]?.id === IMPROVISED_ID;

/** Tipo de valor de una propiedad («ver» es el dado versátil de D&D). */
export const paramOf = (key) => (key === "ver" ? "dice" : PARAM_OF.get(key) ?? null);

const nextDie = (die) => IMPROVISED_DICE[Math.min(IMPROVISED_DICE.length - 1, IMPROVISED_DICE.indexOf(die) + 1)] ?? 6;

function normValue(key, raw, die) {
  const param = paramOf(key);
  if (param === "scatter") {
    if (raw && typeof raw === "object" && raw.shape) return { shape: String(raw.shape), size: Number(raw.size) || 15 };
    const m = String(raw ?? "").match(/(line|cone|square)\s*(\d+)/i);
    return m ? { shape: m[1].toLowerCase(), size: Number(m[2]) } : { ...PARAM_DEFAULTS.scatter };
  }
  const v = String(raw ?? "").trim();
  if (v) return v;
  if (key === "ver") return `1d${nextDie(die)}`;
  return PARAM_DEFAULTS[param] ?? "";
}

/** Configuración limpia: dado válido, tipo conocido, propiedades conocidas sin repetir y valores solo de las elegidas. */
export function normalizeImprovised(cfg = {}) {
  const die = IMPROVISED_DICE.includes(Number(cfg.die)) ? Number(cfg.die) : 4;
  const types = CONFIG?.DND5E?.damageTypes;
  const type = typeof cfg.type === "string" && cfg.type && (!types || cfg.type in types) ? cfg.type : "bludgeoning";
  const props = [...new Set((cfg.props ?? []).map(String))].filter(k => KNOWN.has(k));
  const values = {};
  for (const k of props) if (paramOf(k)) values[k] = normValue(k, cfg.values?.[k], die);
  return {
    label: String(cfg.label ?? "").trim().slice(0, 60),
    die, type,
    thrown: Boolean(cfg.thrown),
    proficient: Boolean(cfg.proficient),
    props, values,
    keep: Boolean(cfg.keep)
  };
}

const actorItems = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];

/** Lo guardado en el objeto o, la primera vez, 1d4 contundente cuerpo a cuerpo (competente con Camorrista de taberna). */
export function defaultImprovised(actor, item) {
  const saved = item?.flags?.[MODULE_ID]?.improvised;
  if (saved) return normalizeImprovised(saved);
  const brawler = actorItems(actor ?? item?.actor).some(i => i?.type === "feat" && BRAWLER.test(i.name ?? ""));
  return normalizeImprovised({ die: 4, type: "bludgeoning", proficient: brawler });
}

/** La configuración como entrada de catálogo, sobre la del arma improvisada. */
export function improvisedEntry(cfg) {
  const c = normalizeImprovised(cfg);
  const base = CATALOG.find(e => e.id === IMPROVISED_ID) ?? { id: IMPROVISED_ID, en: "Improvised Weapon", es: "Arma improvisada", kind: "weapon", category: "simpleM", cost: { value: 0, denomination: "gp" }, weight: 1, base: null };
  return {
    ...base,
    damage: { number: 1, die: c.die, types: [c.type] },
    props: new Set([...c.props, ...(c.thrown ? ["thr"] : [])]),
    values: { ...c.values },
    range: c.thrown ? { value: 20, long: 60 } : null
  };
}

/** Actualización del objeto para que sea el arma configurada (con lo que sobre, borrado). */
export function improvisedUpdate(item, cfg) {
  const c = normalizeImprovised(cfg);
  const built = buildItem(improvisedEntry(c));
  const sys = built.system ?? {};
  const up = {
    name: c.label ? loc("Improvised.NameFmt", { label: c.label }) : built.name,
    "system.damage.base": sys.damage?.base,
    "system.damage.versatile": sys.damage?.versatile,
    "system.properties": [...(sys.properties ?? [])],
    "system.range.value": c.thrown ? 20 : null,
    "system.range.long": c.thrown ? 60 : null,
    "system.proficient": c.proficient ? 1 : 0,
    "system.description.value": sys.description?.value ?? "",
    [`flags.${MODULE_ID}.improvised`]: c
  };
  const acts = sys.activities ?? {};
  for (const [id, a] of Object.entries(acts)) up[`system.activities.${id}`] = a;
  const had = item?.system?.activities;
  const hadIds = had instanceof Map ? [...had.keys()] : had?.keys ? [...had.keys()] : Object.keys(had ?? {});
  for (const id of hadIds) if (!(id in acts)) up[`system.activities.-=${id}`] = null;
  const vals = built.flags?.[MODULE_ID]?.props ?? {};
  for (const [k, v] of Object.entries(vals)) up[`flags.${MODULE_ID}.props.${k}`] = v;
  for (const k of Object.keys(item?.flags?.[MODULE_ID]?.props ?? {})) if (!(k in vals)) up[`flags.${MODULE_ID}.props.-=${k}`] = null;
  return up;
}

/** Convierte el objeto en el arma configurada. */
export async function applyImprovised(item, cfg) {
  if (!item?.update) return item;
  const c = normalizeImprovised(cfg);
  await item.update(improvisedUpdate(item, c));
  return item;
}
