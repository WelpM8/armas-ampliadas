import { CATALOG } from "./data/catalog.mjs";
import { LL_PROPERTIES } from "./data/locked-loaded.mjs";
import { PROPERTIES } from "./data/properties.mjs";
import { MATERIAL_PROPS } from "./materials.mjs";
import { UPGRADE_DEFS } from "./upgrades.mjs";

/**
 * De dónde sale cada propiedad del módulo. En dnd5e todo es una «propiedad» del objeto, pero en la mesa no es lo mismo:
 * - property: propiedad del arma, armadura o escudo (la trae de serie, o el DJ se la da a una improvisada).
 * - material: la da el material del que está hecho (Acero cristalino, Hierro frío…).
 * - upgrade: mejora de la Forja (incluye Obra maestra y los accesorios de Arcane Artillery).
 * - mod: mod de arma de fuego con ranura (Locked & Loaded).
 * - enchant: encantamiento de munición (E).
 * `alsoUpgrade`: propiedad de serie que además se puede forjar como mejora (Brutal, Desviar…).
 */
const NATIVE = new Set(CATALOG.flatMap(e => [...(e.props ?? [])]));
const UPGRADES = new Set(UPGRADE_DEFS.map(d => d.key));
const MATERIALS = new Set(Object.values(MATERIAL_PROPS));
const MODS = new Set(LL_PROPERTIES.filter(p => p.modSlot).map(p => p.key));
const ALWAYS_PROPERTY = new Set(["aaHandless"]);
const ALWAYS_UPGRADE = new Set(["aaMasterwork"]);

const cache = new Map();
export function propOrigin(key) {
  if (cache.has(key)) return cache.get(key);
  const def = PROPERTIES.find(p => p.key === key);
  let origin;
  if (MODS.has(key)) origin = "mod";
  else if (MATERIALS.has(key)) origin = "material";
  else if (ALWAYS_UPGRADE.has(key)) origin = "upgrade";
  else if (def?.kind === "enchant" && !UPGRADES.has(key)) origin = "enchant";
  else if (NATIVE.has(key) || ALWAYS_PROPERTY.has(key)) origin = "property";
  else if (UPGRADES.has(key) || def?.forge || def?.kind === "enchant") origin = "upgrade";
  else origin = "property";
  const out = { origin, alsoUpgrade: origin === "property" && UPGRADES.has(key) };
  cache.set(key, out);
  return out;
}

export const PROP_ORIGINS = ["property", "enchant", "material", "upgrade", "mod"];
