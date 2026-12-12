/**
 * Compendios del módulo: se llenan desde el catálogo al cargar (el DJ responsable), y sólo cuando cambia su contenido
 * o la versión (marca en cada documento).
 */
import { MODULE_ID } from "./constants.mjs";
import { buildAll, buildFolders, buildTables } from "./build.mjs";
import { manualDoc } from "./manual.mjs";
import { isAuthority } from "./socket.mjs";

const HASH_PATH = `flags.${MODULE_ID}.hash`;

function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

const folderClass = () => CONFIG.Folder?.documentClass ?? globalThis.Folder;
const foldersOf = (pack) => Array.from(pack.folders?.values?.() ?? pack.folders ?? []);
const idOf = (f) => f?._id ?? f?.id ?? null;
/** El id de la carpeta madre, tal como está guardado. */
const parentOf = (f) => f?._source?.folder ?? (typeof f?.folder === "string" ? f.folder : idOf(f?.folder));

/** ¿El compendio tiene exactamente estas carpetas, con su nombre y su sitio? */
function foldersMatch(pack, folders) {
  const have = foldersOf(pack);
  if (have.length !== folders.length) return false;
  const byId = new Map(have.map(f => [idOf(f), f]));
  return folders.every(f => { const h = byId.get(f._id); return h && h.name === f.name && (parentOf(h) ?? null) === f.folder; });
}

async function syncPack(name, docs, { force = false, folders = [] } = {}) {
  const pack = game.packs?.get?.(`${MODULE_ID}.${name}`);
  if (!pack) return "missing";
  const version = game.modules?.get?.(MODULE_ID)?.version ?? "0";
  const hash = `${version}:${hashString(JSON.stringify({ docs, folders })).toString(36)}`;
  const index = await pack.getIndex({ fields: [HASH_PATH] });
  const entries = Array.from(index.values?.() ?? index);
  const current = entries.length === docs.length && entries.every(e => foundry.utils.getProperty(e, HASH_PATH) === hash) && foldersMatch(pack, folders);
  if (current && !force) return "current";
  const wasLocked = !!pack.locked;
  if (wasLocked) await pack.configure({ locked: false });
  try {
    const cls = pack.documentClass;
    const ids = entries.map(e => e._id);
    if (ids.length) await cls.deleteDocuments(ids, { pack: pack.collection });
    // Las carpetas: fuera las que haya y dentro las del módulo, primero las de arriba (las hijas apuntan a ellas).
    // Se borran las de arriba con todo lo que cuelga de ellas (así no se pide borrar una hija que ya no está).
    const existing = foldersOf(pack), present = new Set(existing.map(idOf));
    const tops = existing.filter(f => !present.has(parentOf(f))).map(idOf);
    if (tops.length) await folderClass().deleteDocuments(tops, { pack: pack.collection, deleteSubfolders: true, deleteContents: true });
    const roots = folders.filter(f => !f.folder), children = folders.filter(f => f.folder);
    if (roots.length) await folderClass().createDocuments(roots, { pack: pack.collection, keepId: true });
    if (children.length) await folderClass().createDocuments(children, { pack: pack.collection, keepId: true });
    const stamped = docs.map(d => { const c = foundry.utils.deepClone(d); foundry.utils.setProperty(c, HASH_PATH, hash); return c; });
    const topDocs = stamped.filter(d => !d.system?.container);
    const childDocs = stamped.filter(d => d.system?.container);
    if (topDocs.length) await cls.createDocuments(topDocs, { pack: pack.collection, keepId: true, keepEmbeddedIds: true });
    if (childDocs.length) await cls.createDocuments(childDocs, { pack: pack.collection, keepId: true, keepEmbeddedIds: true });
  } finally {
    if (wasLocked) await pack.configure({ locked: true });
  }
  return "updated";
}

let running = null;
/** Pone al día los compendios. @returns {Promise<Record<string, "missing"|"current"|"updated"|"error">>} */
export async function syncPacks({ force = false } = {}) {
  if (running) return running;
  running = (async () => {
    const out = {};
    const folders = buildFolders();
    for (const [name, docs] of Object.entries({ ...buildAll(), manual: [manualDoc()], tablas: buildTables() })) {
      try {
        out[name] = await syncPack(name, docs, { force, folders: folders[name] ?? [] });
      } catch (err) {
        out[name] = "error";
        console.error(`${MODULE_ID} | syncPack(${name})`, err);
      }
    }
    return out;
  })();
  try { return await running; } finally { running = null; }
}

/**
 * Foundry sólo lee las carpetas de compendios del manifiesto la primera vez que un mundo carga el módulo: los
 * compendios nuevos de una actualización (Equipo) quedarían sueltos. Se meten en la carpeta donde está «Armas».
 * @returns {Promise<number>} cuántos movió.
 */
export async function placePacks() {
  const home = game.packs?.get?.(`${MODULE_ID}.armas`)?.folder;
  const homeId = home?.id ?? home ?? null;
  if (!homeId) return 0;
  let n = 0;
  // Sólo los que llegan en actualizaciones (si el DJ sacó otro de la carpeta, se respeta).
  for (const name of ["equipo", "materiales", "tablas", "paquetes", "manual"]) {
    const pack = game.packs?.get?.(`${MODULE_ID}.${name}`);
    if (pack && !pack.folder) { await pack.configure({ folder: homeId }); n++; }
  }
  if (n > 0) globalThis.ui?.compendium?.render?.();
  return n;
}

export function registerPacks() {
  Hooks.once("ready", () => {
    if (!game.user.isGM || !isAuthority()) return;
    setTimeout(async () => {
      try {
        const res = await syncPacks();
        await placePacks();
        const updated = Object.entries(res).filter(([, s]) => s === "updated").map(([k]) => k);
        const failed = Object.entries(res).filter(([, s]) => s === "error").map(([k]) => k);
        if (updated.length) console.info(`${MODULE_ID} | compendios actualizados: ${updated.join(", ")}`);
        if (failed.length) ui.notifications?.error?.(`${MODULE_ID} | Error al sincronizar compendios: ${failed.join(", ")}`);
      } catch (err) {
        console.error(`${MODULE_ID} | compendios`, err);
      }
    }, 1500);
  });
}
