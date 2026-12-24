/**
 * Un objeto que todavía no existe en Foundry (botín, equipo de un rival) con lo justo para pasar por la Forja: así un material
 * o una mejora se aplican con las mismas funciones que usa la mesa, y no con una copia de sus reglas.
 *
 *   const draft = draftItem(buildItem(entry));
 *   await applyMaterial(draft, "mithral");
 *   const data = draftData(draft);   // datos limpios para createEmbeddedDocuments
 */
const plain = (x) => x !== null && typeof x === "object" && !Array.isArray(x) && !(x instanceof Set);
const clone = (x) => (x instanceof Set ? [...x] : Array.isArray(x) ? x.map(clone) : plain(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clone(v)])) : x);
const newId = () => foundry?.utils?.randomID?.(16) ?? Math.random().toString(36).slice(2, 10).padEnd(16, "0");
/** Los dos modos de borrar un campo: el operador de Foundry 14 y el prefijo «-=» de siempre. */
const isDeletion = (v) => v?.constructor?.name === "ForcedDeletion";

function setPath(root, path, value) {
  const keys = path.split("."), last = keys.pop(), name = last.replace(/^-=/, "");
  let at = root;
  for (const k of keys) at = plain(at[k]) ? at[k] : (at[k] = {});
  if (last !== name || isDeletion(value)) delete at[name];
  else if (path === "system.properties") at[name] = new Set(value);
  else at[name] = plain(at[name]) && plain(value) ? { ...at[name], ...clone(value) } : clone(value);
}

/** Las actividades se leen como en dnd5e: `activities.get(id)`, `.has(id)`, `.contents` y recorrido por valores. */
function asCollection(acts) {
  const own = (k, value) => Object.defineProperty(acts, k, { value, enumerable: false });
  own("get", (id) => (Object.hasOwn(acts, id) ? acts[id] : undefined));
  own("has", (id) => Object.hasOwn(acts, id));
  own("values", () => Object.values(acts)[Symbol.iterator]());
  own(Symbol.iterator, () => Object.values(acts)[Symbol.iterator]());
  Object.defineProperty(acts, "contents", { get: () => Object.values(acts), enumerable: false });
  return acts;
}

export function draftItem(data) {
  const doc = clone(data);
  delete doc._id;
  doc.id = newId();
  doc.flags ??= {};
  doc.system ??= {};
  doc.system.properties = new Set(doc.system.properties ?? []);
  doc.system.activities = asCollection(doc.system.activities ?? {});
  const embed = (e) => {
    const fx = { ...clone(e), id: e._id ?? newId() };
    Object.defineProperty(fx, "delete", { value: async () => { doc.effects = doc.effects.filter(x => x !== fx); }, enumerable: false });
    Object.defineProperty(fx, "update", { value: async (patch) => { for (const [k, v] of Object.entries(patch)) setPath(fx, k, v); return fx; }, enumerable: false });
    return fx;
  };
  doc.effects = (doc.effects ?? []).map(embed);
  const methods = {
    update: async (patch) => { for (const [k, v] of Object.entries(patch ?? {})) setPath(doc, k, v); return doc; },
    createEmbeddedDocuments: async (_type, list) => { const made = list.map(embed); doc.effects.push(...made); return made; },
    deleteEmbeddedDocuments: async (_type, ids) => { doc.effects = doc.effects.filter(e => !ids.includes(e.id)); return ids; },
    updateEmbeddedDocuments: async (_type, list) => { for (const u of list) { const e = doc.effects.find(x => x.id === u._id); if (e) Object.assign(e, clone(u)); } return list; },
    getFlag: (scope, key) => doc.flags?.[scope]?.[key],
    setFlag: async (scope, key, value) => { (doc.flags[scope] ??= {})[key] = clone(value); return doc; },
    unsetFlag: async (scope, key) => { delete doc.flags?.[scope]?.[key]; return doc; }
  };
  for (const [k, fn] of Object.entries(methods)) Object.defineProperty(doc, k, { value: fn, enumerable: false });
  return doc;
}

export function draftData(doc) {
  const { id: _id, ...data } = clone(doc);
  data.effects = (data.effects ?? []).map(({ id, ...e }) => ({ ...e, _id: e._id ?? id }));
  return data;
}
