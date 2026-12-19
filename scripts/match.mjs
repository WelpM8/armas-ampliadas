/**
 * Reconocer las armas, armaduras, escudos y munición que ya hay en las fichas (del sistema, de Plutonium, en inglés o
 * en español) y pasarlas a su versión ampliada sin perder lo mágico.
 */
import { itemName, englishName } from "./names.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { unsetPath } from "./engine/util.mjs";
import { CATALOG, byId } from "./data/catalog.mjs";
import { buildItem } from "./build.mjs";
import { PROP } from "./data/properties.mjs";
import { damageTypeLabel, propName } from "./badges.mjs";

const KEEP_PROPS = ["mgc", "ada", "sil", "foc"];
const ARMOR_TYPES = ["light", "medium", "heavy", "shield", "clothing"];

/** Nombre sin acentos, sin «+1», sin paréntesis ni «armor/armadura» del final. */
export function normalize(name) {
  return String(name ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/\(.*?\)/g, " ").replace(/[+-]\s*\d+/g, " ").replace(/\b(armor|armour|armadura)\b/g, " ")
    .replace(/[^a-z0-9, ]+/g, " ").replace(/\s+/g, " ").trim();
}
const reorder = (n) => n.includes(",") ? n.split(",").map(x => x.trim()).reverse().join(" ") : n;

/** Alias → entrada, por tipo de objeto. */
const ALIASES = (() => {
  const map = new Map();
  for (const e of CATALOG) {
    const names = new Set([normalize(e.en), reorder(normalize(e.en)), normalize(e.es), e.id.replace(/-/g, " ")]);
    for (const n of names) if (n && !map.has(`${e.kind}:${n}`)) map.set(`${e.kind}:${n}`, e);
  }
  return map;
})();

const kindsOf = (item) => {
  if (item.type === "weapon") return ["weapon"];
  if (item.type === "equipment" && ARMOR_TYPES.includes(item.system?.type?.value)) return item.system.type.value === "shield" ? ["shield"] : ["armor"];
  if (item.type === "consumable" && item.system?.type?.value === "ammo") return ["ammo"];
  return [];
};

/** La entrada del catálogo que corresponde a un objeto de la ficha, o null. */
export function matchEntry(item) {
  const kinds = kindsOf(item);
  if (!kinds.length) return null;
  const ok = (e) => e && kinds.includes(e.kind) ? e : null;
  const flagged = ok(byId(item.flags?.[MODULE_ID]?.id));
  if (flagged) return flagged;
  const ident = String(item.system?.identifier ?? "");
  const base = String(item.system?.type?.baseItem ?? "");
  const byField = (v) => v ? CATALOG.find(e => kinds.includes(e.kind) && (e.id === v || e.base === v)) : null;
  return byField(base) ?? byField(ident) ?? kinds.map(k => ALIASES.get(`${k}:${normalize(item.name)}`)).find(Boolean) ?? null;
}

/** Lo que se puede actualizar en la ficha (lo que ya es del módulo no sale). */
export function planUpdate(actor) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .filter(i => !i.flags?.[MODULE_ID]?.id)
    .map(item => ({ item, entry: matchEntry(item) }))
    .filter(p => p.entry);
}

/** Nombre nuevo: el español, con lo que llevara detrás («+1», «de la Llama»); los nombres propios no se tocan. */
export function newName(item, entry) {
  const original = String(item.name ?? "");
  // El nombre inglés o español, el inglés reordenado («Crossbow, light» → «Light crossbow») y el del manual («Shield», «Spear»).
  const names = [entry.en, entry.es, englishName(entry.en), ...(entry.en.includes(",") ? [entry.en.split(",").map(x => x.trim()).reverse().join(" ")] : []), ...(entry.base ? [entry.base] : [])];
  for (const n of names) {
    const re = new RegExp(`^\\s*${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s+(armor|armour|armadura))?`, "i");
    if (re.test(original)) return `${itemName(entry)}${original.replace(re, "")}`;
  }
  return normalize(original) === normalize(entry.en) || normalize(original) === normalize(entry.es) ? itemName(entry) : original;
}

const isMagic = (sys) => [...(sys.properties ?? [])].includes("mgc") || !!sys.magicalBonus || !!(sys.rarity && sys.rarity !== "common");

/* ---------------- diferencias ---------------- */

const SHOWN_SYS = ["amm", "fin", "hvy", "lgt", "lod", "rch", "spc", "thr", "two", "ver", "ret"];
const CP = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };
const dice = (d) => d?.number && d?.denomination ? `${d.number}d${d.denomination}` : null;
const coin = (p) => p?.value ? `${p.value} ${loc(`Coin.${p.denomination ?? "gp"}`)}` : "—";
const cpOf = (p) => (Number(p?.value) || 0) * (CP[p?.denomination ?? "gp"] ?? 100);
const weightOf = (w) => w === null || w === undefined ? null : typeof w === "object" ? (w.value ?? null) : Number(w);

/**
 * Lo que cambia en reglas al actualizar: el daño (siempre, como referencia, con la flecha si cambia), las propiedades
 * que se ganan (+), se pierden (−) o cambian de dados, y el peso, el precio (si no es mágico) y la CA.
 * @returns {{text: string, prop?: string}[]}
 */
export function diffParts(item, entry) {
  const fresh = buildItem(entry), sys = item.system ?? {}, out = [];
  if (fresh.type === "weapon") {
    const a = dice(sys.damage?.base), b = dice(fresh.system.damage?.base);
    const types = (fresh.system.damage?.base?.types ?? []).map(damageTypeLabel).join("/");
    if (b) out.push({ text: `${a && a !== b ? `${a} → ` : ""}${b}${types ? ` ${types}` : ""}` });
  }
  const shown = (k) => !!PROP[k] || SHOWN_SYS.includes(k);
  const oldProps = new Set([...(sys.properties ?? [])].filter(shown)), newProps = new Set([...fresh.system.properties].filter(shown));
  const oldVal = (k) => k === "ver" ? dice(sys.damage?.versatile) : null;
  const newVal = (k) => entry.values?.[k] && typeof entry.values[k] === "string" ? entry.values[k] : null;
  const sorted = (keys) => [...keys].sort((x, y) => propName(x).localeCompare(propName(y), "es"));
  for (const k of sorted([...newProps].filter(k => !oldProps.has(k)))) out.push({ text: `+${propName(k)}${newVal(k) ? ` (${newVal(k)})` : ""}`, prop: k });
  for (const k of sorted([...oldProps].filter(k => !newProps.has(k)))) out.push({ text: `−${propName(k)}`, prop: k });
  for (const k of sorted([...newProps].filter(k => oldProps.has(k)))) {
    const a = oldVal(k), b = newVal(k);
    if (a && b && a !== b) out.push({ text: `${propName(k)} ${a} → ${b}`, prop: k });
  }
  const wa = weightOf(sys.weight), wb = weightOf(fresh.system.weight);
  if (wa !== null && wb !== null && wa !== wb) out.push({ text: loc("Update.Weight", { from: wa, to: wb }) });
  if (!isMagic(sys) && sys.price?.value && cpOf(sys.price) !== cpOf(fresh.system.price)) out.push({ text: loc("Update.Price", { from: coin(sys.price), to: coin(fresh.system.price) }) });
  if (fresh.type === "equipment") {
    const a = sys.armor?.value, b = fresh.system.armor?.value;
    if (a !== undefined && a !== null && b !== undefined && a !== b) out.push({ text: loc("Update.AC", { from: a, to: b }) });
  }
  const rules = out.filter(p => p.prop || !/^\d/.test(p.text) || p.text.includes("→"));
  if (!rules.length) out.push({ text: loc("Update.NoChange") });
  return out;
}

/** Lo mismo, en texto («1d8 cortante», «+Flexible (1d4)», «Peso 2 → 4 lb»…). */
export const diffUpdate = (item, entry) => diffParts(item, entry).map(p => p.text);

/** Los cambios para un objeto. */
export function updateData(item, entry) {
  const fresh = buildItem(entry);
  const sys = item.system ?? {};
  const oldProps = [...(sys.properties ?? [])];
  const magic = isMagic(sys);
  const oldDesc = String(sys.description?.value ?? "").trim();
  const data = {
    name: newName(item, entry),
    "system.description.value": fresh.system.description.value + (oldDesc ? `<h3>${loc("Update.Original")}</h3>${oldDesc}` : ""),
    "system.properties": [...new Set([...fresh.system.properties, ...oldProps.filter(p => KEEP_PROPS.includes(p))])],
    "system.weight": fresh.system.weight,
    [`flags.${MODULE_ID}`]: fresh.flags[MODULE_ID]
  };
  if (!magic) data["system.price"] = fresh.system.price;
  if (fresh.type === "weapon") Object.assign(data, {
    "system.damage": fresh.system.damage, "system.range": fresh.system.range, "system.ammunition": fresh.system.ammunition,
    "system.type": { value: fresh.system.type.value, baseItem: sys.type?.baseItem || fresh.system.type.baseItem }
  });
  if (fresh.type === "equipment") Object.assign(data, {
    "system.armor.value": fresh.system.armor.value, "system.armor.dex": fresh.system.armor.dex, "system.strength": fresh.system.strength,
    "system.type": { value: fresh.system.type.value, baseItem: sys.type?.baseItem || fresh.system.type.baseItem }
  });
  // Actividades: las del módulo; fuera los ataques viejos; se quedan las demás (las de un objeto mágico).
  const old = sys.activities ?? {};
  const oldEntries = typeof old.entries === "function" && !Array.isArray(old) ? [...old.entries()] : Object.entries(old);
  for (const [id, act] of oldEntries) if (!fresh.system.activities[id] && act?.type === "attack") unsetPath(data, `system.activities.${id}`);
  for (const [id, act] of Object.entries(fresh.system.activities)) data[`system.activities.${id}`] = act;
  return data;
}

/** Aplica el plan (todo o lo elegido). @returns {Promise<number>} cuántos objetos cambió. */
export async function applyUpdate(actor, plan) {
  let n = 0;
  for (const { item, entry } of plan) {
    await item.update(updateData(item, entry));
    const effects = buildItem(entry).effects ?? [];
    if (effects.length && item.createEmbeddedDocuments) {
      const freshEffects = effects.filter(e => !e?._id || !item.effects?.has?.(e._id));
      if (freshEffects.length) await item.createEmbeddedDocuments("ActiveEffect", freshEffects, { keepId: true }).catch(() => null);
    }
    n++;
  }
  return n;
}
