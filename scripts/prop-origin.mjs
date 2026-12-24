import { CATALOG } from "./data/catalog.mjs";
import { applyTacticalRebalance } from "./data/rebalance.mjs";
import { LL_PROPERTIES } from "./data/locked-loaded.mjs";
import { PROPERTIES } from "./data/properties.mjs";
import { MATERIAL_PROPS, materialOptions } from "./materials.mjs";
import { UPGRADE_DEFS } from "./upgrades.mjs";

/*
 * De dónde sale cada propiedad del módulo. En dnd5e todo es una «propiedad» del objeto, pero en la mesa no es lo mismo:
 * - property: propiedad del arma, armadura o escudo (la trae de serie, o el DJ se la da a una arma improvisada).
 * - material: la da el material del que está hecho (Acero cristalino, Hierro frío, plata, adamantina…).
 * - upgrade: mejora de la Forja (incluye Obra maestra y los accesorios de Arcane Artillery).
 * - mod: mod de arma de fuego con ranura (Locked & Loaded).
 * - enchant: encantamiento (E) de munición o de arma.
 * `alsoUpgrade`: propiedad de serie que además se puede forjar como mejora (Brutal, Desviar…).
 *
 * Todo se calcula la primera vez que se pide (no al cargar el archivo): este módulo forma un ciclo de imports con
 * registry.mjs → upgrades.mjs, y así nunca se usa una constante de otro módulo antes de que exista.
 */
const ALWAYS_PROPERTY = new Set(["aaHandless"]);
const ALWAYS_UPGRADE = new Set(["aaMasterwork"]);
let SETS = null;
const sets = () => SETS ??= {
  native: new Set(CATALOG.flatMap(e => [...(applyTacticalRebalance(e).props ?? [])])),
  upgrades: new Set(UPGRADE_DEFS.map(d => d.key)),
  materials: new Set(Object.values(MATERIAL_PROPS)),
  mods: new Set(LL_PROPERTIES.filter(p => p.modSlot).map(p => p.key)),
  defs: new Map(PROPERTIES.map(p => [p.key, p]))
};

const cache = new Map();
export function propOrigin(key) {
  if (cache.has(key)) return cache.get(key);
  const S = sets();
  const def = S.defs.get(key);
  let origin;
  if (S.mods.has(key)) origin = "mod";
  else if (S.materials.has(key)) origin = "material";
  else if (ALWAYS_UPGRADE.has(key)) origin = "upgrade";
  else if (def?.kind === "enchant" && !S.upgrades.has(key)) origin = "enchant";
  else if (S.native.has(key) || ALWAYS_PROPERTY.has(key)) origin = "property";
  else if (S.upgrades.has(key) || def?.forge || def?.kind === "enchant") origin = "upgrade";
  else origin = "property";
  const out = { origin, alsoUpgrade: origin === "property" && S.upgrades.has(key) };
  cache.set(key, out);
  return out;
}

/** Grupo en el que sale la casilla en la ficha del objeto (las de dnd5e también: plata y adamantina son material). */
export const propGroup = (key) => propOrigin(key).origin;

export const PROP_ORIGINS = ["property", "enchant", "material", "upgrade", "mod"];

/* Objetos de muestra para preguntar a la Forja qué mejoras y materiales admite cada tipo de objeto. */
const weapon = (type, props, extra = {}) => ({ type: "weapon", name: "x", flags: {}, system: {
  type: { value: type }, properties: new Set(props), damage: { base: { number: 1, denomination: 8, types: ["slashing"] } },
  price: { value: 10, denomination: "gp" }, weight: { value: 3 }, range: {}, ...extra } });
const equipment = (type) => ({ type: "equipment", name: "x", flags: {}, system: {
  type: { value: type }, properties: new Set(), armor: { value: 14 }, price: { value: 10, denomination: "gp" }, weight: { value: 10 } } });
const SAMPLES = () => ({
  weapon: [
    weapon("simpleM", ["fin", "lgt", "thr"]), weapon("martialM", ["ver"]), weapon("martialM", ["two", "hvy", "rch"]),
    weapon("martialR", ["amm", "two"], { ammunition: { type: "arrow" } }), weapon("martialR", ["amm", "lod"], { ammunition: { type: "crossbowBolt" } }),
    weapon("martialR", ["amm", "aaBlackpowder", "aaReload"], { ammunition: { type: "firearmBullet" } }),
    weapon("advancedR", ["amm", "aaBlackpowder", "aaReload"], { ammunition: { type: "firearmBullet" } })
  ],
  equipment: ["light", "medium", "heavy", "shield", "clothing"].map(equipment),
  ammo: [{ type: "consumable", name: "x", flags: {}, system: { type: { value: "ammo", subtype: "arrow" }, quantity: 20, properties: new Set(), price: { value: 1, denomination: "gp" } } }]
});
const safe = (fn) => { try { return fn(); } catch { return false; } };

let TYPES = null;
/** Tipos de objeto en los que puede ir cada propiedad del módulo: "weapon", "equipment" (armaduras, escudos, ropa) y "ammo". */
function buildTypes() {
  const S = sets();
  const map = new Map();
  const add = (key, t) => (map.get(key) ?? map.set(key, new Set()).get(key)).add(t);
  for (const p of PROPERTIES) {
    if (p.kind !== "armor") add(p.key, "weapon");
    if (p.kind === "armor" || p.kind === "equipment" || p.on?.includes("equipment")) add(p.key, "equipment");
    if (p.on?.includes("ammo")) add(p.key, "ammo");
  }
  const byKind = { weapon: "weapon", armor: "equipment", shield: "equipment", ammo: "ammo" };
  for (const e of CATALOG) for (const k of e.props ?? []) if (byKind[e.kind]) add(k, byKind[e.kind]);
  const samples = SAMPLES();
  for (const [t, list] of Object.entries(samples)) for (const item of list) {
    for (const d of UPGRADE_DEFS) if (safe(() => d.test(item))) add(d.key, t);
    for (const m of safe(() => materialOptions(item)) || []) if (MATERIAL_PROPS[m]) add(MATERIAL_PROPS[m], t);
  }
  for (const k of S.defs.keys()) if (!map.has(k)) add(k, "weapon");
  return map;
}
export function propItemTypes(key) {
  TYPES ??= buildTypes();
  return TYPES.get(key) ?? new Set();
}
/** Todas las claves con tipos calculados (las del módulo y las de dnd5e que pone la Forja, como plata o adamantina). */
export function propTypeEntries() {
  TYPES ??= buildTypes();
  return [...TYPES.entries()];
}
