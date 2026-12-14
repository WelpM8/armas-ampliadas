/**
 * Compendios del módulo: se llenan desde el catálogo al cargar (el DJ responsable), y sólo cuando cambia su contenido
 * o la versión (marca en cada documento).
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { buildAll, buildFolders, buildTables } from "./build.mjs";
import { manualDoc } from "./manual.mjs";
import { isAuthority } from "./socket.mjs";
import { configureQueued, withUnlocked } from "./pack-lock.mjs";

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

const indexOf = async (pack) => { const index = await pack.getIndex({ fields: [HASH_PATH] }); return Array.from(index.values?.() ?? index); };

/**
 * Pone al día un compendio (por nombre o el propio compendio). Si cambió, lo vacía y lo vuelve a llenar con el
 * compendio abierto el tiempo justo; si otro módulo lo vuelve a bloquear a mitad, se reintenta (ver pack-lock.mjs).
 */
export async function syncPack(nameOrPack, docs, { force = false, folders = [] } = {}) {
  const pack = typeof nameOrPack === "string" ? game.packs?.get?.(`${MODULE_ID}.${nameOrPack}`) : nameOrPack;
  if (!pack) return "missing";
  const version = game.modules?.get?.(MODULE_ID)?.version ?? "0";
  const hash = `${version}:${hashString(JSON.stringify({ docs, folders })).toString(36)}`;
  const entries = await indexOf(pack);
  const current = entries.length === docs.length && entries.every(e => foundry.utils.getProperty(e, HASH_PATH) === hash) && foldersMatch(pack, folders);
  if (current && !force) return "current";
  noticeUpdating();
  await withUnlocked(pack, () => rewrite(pack, docs, folders, hash));
  return "updated";
}

/** Documentos por llamada al servidor: de 100 en 100, con un respiro entre tandas, Foundry no se queda congelado. */
const BATCH = 100;
const breathe = () => new Promise(r => setTimeout(r, 0));
async function inBatches(list, fn) {
  for (let i = 0; i < list.length; i += BATCH) {
    if (i) await breathe();
    await fn(list.slice(i, i + BATCH));
  }
}

/** Aviso al DJ (una vez por sesión) de que los compendios se están poniendo al día: tras actualizar el módulo tarda un poco. */
let noticed = false;
function noticeUpdating() {
  const info = globalThis.ui?.notifications?.info;
  if (noticed || typeof info !== "function") return;
  noticed = true;
  info.call(globalThis.ui.notifications, loc("Packs.Updating"));
}

/** Vacía y vuelve a llenar el compendio. Se puede repetir: relee lo que hay cada vez. */
async function rewrite(pack, docs, folders, hash) {
  const cls = pack.documentClass;
  const ids = (await indexOf(pack)).map(e => e._id);
  await inBatches(ids, (part) => cls.deleteDocuments(part, { pack: pack.collection }));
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
  const opts = { pack: pack.collection, keepId: true, keepEmbeddedIds: true };
  await inBatches(topDocs, (part) => cls.createDocuments(part, opts));
  await inBatches(childDocs, (part) => cls.createDocuments(part, opts));
}

/**
 * Quita de las armas base de dnd5e (`CONFIG.DND5E.weaponIds`) las del módulo que no están en su compendio: dnd5e lo
 * lleva bien, pero otros módulos (Midi-QOL) piden cada una y fallan si no existe. @returns {Promise<number>} cuántas quitó
 */
export async function pruneBaseWeapons() {
  const pack = game.packs?.get?.(`${MODULE_ID}.armas`);
  const ids = CONFIG.DND5E?.weaponIds;
  if (!pack || !ids) return 0;
  const have = new Set((await indexOf(pack)).map(e => e._id));
  const prefix = `Compendium.${MODULE_ID}.armas.Item.`;
  let n = 0;
  for (const [key, uuid] of Object.entries(ids)) {
    if (typeof uuid === "string" && uuid.startsWith(prefix) && !have.has(uuid.slice(prefix.length))) { delete ids[key]; n++; }
  }
  return n;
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
    if (pack && !pack.folder) { await configureQueued(pack, { folder: homeId }); n++; }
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
        const pruned = await pruneBaseWeapons().catch(() => 0);
        if (pruned) console.warn(`${MODULE_ID} | ${pruned} armas base no están en el compendio «Armas» y se quitan de la lista de dnd5e hasta que se ponga al día`);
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
