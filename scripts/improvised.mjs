/**
 * Arma improvisada: lo que se coge del entorno (una pata de mesa, una botella, un ancla).
 *
 * Antes de atacar, el jugador dice qué objeto es, su dado (1d4–1d12), el tipo de daño, si se arroja, si es competente (con
 * Camorrista de taberna o Lucha improvisada lo es siempre) y
 * las propiedades que el DJ le haya concedido. Esa configuración se convierte en una entrada de catálogo y pasa por el
 * mismo constructor que todas las armas del compendio (buildItem), así que funcionan todas las propiedades: también las
 * que crean su actividad (Desarmar, Gancho…), las que añaden un modo de ataque (Momentum…) y las que llevan valor.
 */
import { isMagicItem } from "./magic-items.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { damageTypeLabel, propName } from "./badges.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { PROPERTIES } from "./data/properties.mjs";
import { buildItem } from "./build.mjs";
import { unsetPath } from "./engine/util.mjs";
import { hasImprovisedFighting, syncShatterEffect } from "./improvised-fighting.mjs";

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
  const who = actor ?? item?.actor;
  const brawler = actorItems(who).some(i => i?.type === "feat" && BRAWLER.test(i.name ?? ""));
  return normalizeImprovised({ die: 4, type: "bludgeoning", proficient: brawler || hasImprovisedFighting(who) });
}

/**
 * Objetos típicos para elegir rápido (la sugerencia; el DJ manda). Ninguno pide más que lo que diría la regla: 1d4 y,
 * si se parece a un arma, lo de esa arma (la botella rota es casi una daga; la pata de mesa, una clava).
 */
export const IMPROVISED_PRESETS = Object.freeze([
  { key: "tableLeg", die: 4, type: "bludgeoning", props: ["lgt"] },
  { key: "bottle", die: 4, type: "piercing", props: ["lgt", "fin"] },
  { key: "chair", die: 4, type: "bludgeoning", props: [] },
  { key: "pan", die: 4, type: "bludgeoning", props: ["lgt"] },
  { key: "rock", die: 4, type: "bludgeoning", props: [], thrown: true },
  { key: "tankard", die: 4, type: "bludgeoning", props: ["lgt"], thrown: true },
  { key: "beam", die: 8, type: "bludgeoning", props: ["hvy", "two"] }
]);

/** Configuración de un objeto típico (con su nombre), o null si no existe. */
export function presetConfig(key) {
  const p = IMPROVISED_PRESETS.find(x => x.key === key);
  if (!p) return null;
  return { label: loc(`Improvised.Preset.${p.key}`), die: p.die, type: p.type, thrown: Boolean(p.thrown), props: [...p.props], values: {} };
}

const RESEMBLE_OK = (e) => e?.kind === "weapon" && e.id !== IMPROVISED_ID && /M$/.test(e.category ?? "") && !isMagicItem(e)
  && Number(e.damage?.number) > 0 && Number(e.damage?.die) > 1 && (e.damage?.types?.length ?? 0) > 0;
/** Dado de la improvisada más parecido al del arma: 1d8 igual; 2d4 → 1d8, 2d6 → 1d12 (hasta 1d12). */
const closestDie = (n, d) => { const max = Math.min(12, n * d); return [...IMPROVISED_DICE].reverse().find(x => x <= max) ?? 4; };

/** Armas cuerpo a cuerpo del compendio a las que puede parecerse el objeto, por nombre. */
export function resembleOptions() {
  const es = (game.i18n?.lang ?? "es").startsWith("es");
  return CATALOG.filter(RESEMBLE_OK).map(e => ({ id: e.id, name: es ? e.es : e.en }))
    .sort((a, b) => a.name.localeCompare(b.name, game.i18n?.lang ?? "es"));
}

/**
 * «Se parece a…» (Manual del DJ: un objeto que se parece a un arma se usa como ella): su dado (el más cercano), su tipo
 * de daño, si se arroja y sus propiedades con sus valores, sólo las que valen para la improvisada.
 */
export function resembleConfig(id) {
  const e = CATALOG.find(x => x.id === id);
  if (!RESEMBLE_OK(e)) return null;
  const props = [...(e.props ?? [])].filter(k => KNOWN.has(k));
  const values = {};
  for (const k of props) if (e.values?.[k] !== undefined) values[k] = e.values[k];
  return { die: closestDie(Number(e.damage.number), Number(e.damage.die)), type: e.damage.types[0], thrown: [...(e.props ?? [])].includes("thr"), props, values };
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
    // Lucha improvisada da competencia con todas las improvisadas.
    "system.proficient": c.proficient || hasImprovisedFighting(item?.actor ?? item?.parent) ? 1 : 0,
    "system.description.value": sys.description?.value ?? "",
    [`flags.${MODULE_ID}.improvised`]: c
  };
  const acts = sys.activities ?? {};
  for (const [id, a] of Object.entries(acts)) up[`system.activities.${id}`] = a;
  const had = item?.system?.activities;
  const hadIds = had instanceof Map ? [...had.keys()] : had?.keys ? [...had.keys()] : Object.keys(had ?? {});
  // Lo que ya no toca se borra (ForcedDeletion en v14, «-=» antes), como en el resto del módulo.
  for (const id of hadIds) if (!(id in acts)) unsetPath(up, `system.activities.${id}`);
  const vals = built.flags?.[MODULE_ID]?.props ?? {};
  for (const [k, v] of Object.entries(vals)) up[`flags.${MODULE_ID}.props.${k}`] = v;
  for (const k of Object.keys(item?.flags?.[MODULE_ID]?.props ?? {})) if (!(k in vals)) unsetPath(up, `flags.${MODULE_ID}.props.${k}`);
  return up;
}

/** Nombre de una propiedad para mostrarla (las de D&D con su nombre del sistema). */
const nameOf = (k) => propName(k) || k;

/** Tarjeta privada al DJ: quién, qué objeto, dado y tipo, alcance, competencia y propiedades. */
export function improvisedNoticeHTML(actor, item, cfg) {
  const c = normalizeImprovised(cfg);
  const props = c.props.map(k => {
    const v = c.values[k];
    const val = v && typeof v === "object" ? `${v.shape} ${v.size}` : v;
    return `<li>${esc(nameOf(k))}${val ? ` <em>${esc(val)}</em>` : ""}</li>`;
  }).join("");
  const line = [`1d${c.die} ${damageTypeLabel(c.type)}`, c.thrown ? loc("Improvised.ThrownShort") : loc("Improvised.MeleeShort"), c.proficient ? loc("Improvised.ProficientShort") : loc("Improvised.NotProficientShort")].join(" · ");
  return `<div class="aa-chat-card aa-improvised-card">`
    + `<header><i class="fa-solid fa-chair" inert></i> <strong>${esc(loc("Improvised.NoticeTitle", { actor: actor?.name ?? "" }))}</strong></header>`
    + `<p class="aa-improvised-what"><strong>${esc(c.label || item?.name || loc("Improvised.Unnamed"))}</strong> — ${esc(line)}</p>`
    + (props ? `<ul class="aa-improvised-props">${props}</ul>` : `<p class="aa-muted">${esc(loc("Improvised.NoProps"))}</p>`)
    + `</div>`;
}

const sameCfg = (a, b) => JSON.stringify(normalizeImprovised(a ?? {})) === JSON.stringify(normalizeImprovised(b ?? {}));

/** Convierte el objeto en el arma configurada y, si la cambia un jugador, se lo cuenta en privado al DJ. */
export async function applyImprovised(item, cfg) {
  if (!item?.update) return item;
  const c = normalizeImprovised(cfg);
  const prev = item.flags?.[MODULE_ID]?.improvised;
  await item.update(improvisedUpdate(item, c));
  // Lucha improvisada con AC5E: el efecto del «Destrozar» con el dado nuevo (o fuera si ya no toca).
  await syncShatterEffect(item).catch(err => console.warn(`${MODULE_ID} | lucha improvisada`, err));
  if (!game.user?.isGM && (!prev || !sameCfg(prev, c)) && typeof ChatMessage !== "undefined") {
    const gms = [...(game.users ?? [])].filter(u => u?.isGM).map(u => u.id);
    if (gms.length) {
      const actor = item.actor ?? item.parent ?? null;
      await ChatMessage.create({ whisper: gms, speaker: { alias: actor?.name ?? loc("Improvised.Title") }, content: improvisedNoticeHTML(actor, item, c) });
    }
  }
  return item;
}

/* ---------------- Antes de atacar ---------------- */

export const IMPROVISE_ACTIVITY = "aaImprovise00000";
let dialogFn = null;
let lastRun = Promise.resolve();
/** Objetos con la ventana abierta: un segundo clic no abre otra ni ataca dos veces. */
const asking = new Set();

/** Para las pruebas: sustituye la ventana por otra función (actor, item, { attack }) → configuración o null. */
export function setImprovisedDialog(fn) { dialogFn = fn; }
/** La última reconfiguración en marcha (para esperarla en las pruebas). */
export const improvisedRun = () => lastRun;

async function askImprovised(actor, item, opts) {
  const key = item?.uuid ?? item?.id;
  asking.add(key);
  try {
    if (dialogFn) return await dialogFn(actor, item, opts);
    const { openImprovisedDialog } = await import("./apps/improvised-dialog.mjs");
    return await openImprovisedDialog(actor, item, opts);
  } finally {
    asking.delete(key);
  }
}
const isAsking = (item) => asking.has(item?.uuid ?? item?.id);

const itemOf = (activity) => activity?.item ?? activity?.parent?.parent ?? null;
const activityById = (item, id) => item?.system?.activities?.get?.(id) ?? item?.system?.activities?.[id] ?? null;
const attackActivity = (item) => {
  const acts = item?.system?.activities;
  const list = acts?.values ? [...acts.values()] : Object.values(acts ?? {});
  return activityById(item, "aaAttack00000000") ?? list.find(a => a?.type === "attack") ?? null;
};
const hasMode = (item, mode) => {
  const modes = item?.system?.attackModes;
  return !Array.isArray(modes) || modes.some(m => m?.value === mode);
};

/**
 * `dnd5e.preUseActivity`: con el arma improvisada, antes de atacar se pide la configuración (salvo «no volver a
 * preguntar» o si ya viene configurada), se reconstruye el arma y se relanza el mismo ataque con las mismas opciones.
 * «Cambiar objeto improvisado» solo pide y guarda. Devuelve false para cortar el uso original.
 */
export function onImprovisedPreUse(activity, usageConfig = {}, dialogConfig, messageConfig) {
  const item = itemOf(activity);
  if (!isImprovised(item)) return undefined;
  const actor = item.actor ?? null;
  if (!actor) return undefined;
  const id = activity.id;
  if (isAsking(item) && (id === IMPROVISE_ACTIVITY || activity.type === "attack") && !usageConfig?.aaImprovisedReady) return false;
  if (id === IMPROVISE_ACTIVITY) {
    lastRun = (async () => {
      const cfg = await askImprovised(actor, item, { attack: false });
      if (cfg) await applyImprovised(item, cfg);
    })();
    return false;
  }
  if (activity.type !== "attack") return undefined;
  if (usageConfig?.aaImprovisedReady) return undefined;
  if (item.flags?.[MODULE_ID]?.improvised?.keep) {
    // Sin ventana: al menos que el efecto del «Destrozar» esté al día (la dote o AC5E pueden haber cambiado).
    syncShatterEffect(item).catch(err => console.warn(`${MODULE_ID} | lucha improvisada`, err));
    return undefined;
  }
  lastRun = (async () => {
    const cfg = await askImprovised(actor, item, { attack: true });
    if (!cfg) return;
    await applyImprovised(item, cfg);
    const act = activityById(item, id) ?? attackActivity(item);
    if (!act?.use) return;
    const conf = { ...(usageConfig ?? {}), aaImprovisedReady: true };
    if (conf.attackMode && !hasMode(item, conf.attackMode)) delete conf.attackMode;
    await act.use(conf, dialogConfig, messageConfig);
  })().catch(err => { console.error("armas-ampliadas | arma improvisada", err); ui.notifications?.error?.(err.message); });
  return false;
}

export function registerImprovised() {
  Hooks.on("dnd5e.preUseActivity", (activity, usage, dialog, message) => onImprovisedPreUse(activity, usage, dialog, message));
}
