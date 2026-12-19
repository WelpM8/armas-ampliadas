#!/usr/bin/env node
/**
 * Genera los compendios del módulo (packs/*) con el contenido de esta versión, en castellano.
 *
 *   npm run build:packs
 *
 * En el juego, el DJ responsable los rehace igualmente al entrar (scripts/packs.mjs, syncPacks): esta copia solo hace
 * que el módulo llegue con los compendios llenos y al día, en lugar de vacíos o de una versión antigua, hasta entonces.
 * Por eso lleva una marca («<versión>:prebuilt-es»; el guion no sale nunca en la marca del juego, que va en base 36) que nunca coincide con la del juego: la primera puesta al día los
 * rehace con la API de Foundry, como siempre.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { writeDb } from "./leveldb.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
const MODULE = JSON.parse(readFileSync(path.join(ROOT, "module.json"), "utf8"));

// Lo mínimo de Foundry para que el catálogo se construya igual que en el juego (castellano).
globalThis.foundry ??= {
  applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => JSON.parse(JSON.stringify(x)), debounce: (f) => f,
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => { const ks = p.split("."), l = ks.pop(); let c = o; for (const k of ks) c = (c[k] ??= {}); c[l] = v; },
    randomID: () => Math.random().toString(36).slice(2, 18)
  }
};
globalThis.game ??= {
  i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  settings: { get: () => undefined }, release: { generation: 14 }, user: { isGM: true }, modules: { get: () => null }
};
// Las propiedades de dnd5e que no traduce el módulo, con su nombre en castellano (en el juego las pone dnd5e).
globalThis.CONFIG ??= { DND5E: { itemProperties: { mgc: { label: "Mágica" }, foc: { label: "Canalizador" }, stealthDisadvantage: { label: "Desventaja en Sigilo" } }, weaponIds: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
globalThis.ui ??= { notifications: { info() {}, warn() {}, error() {} } };

const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);

/** Versiones con las que se guardan (las de la mesa: Foundry 14, dnd5e 6.1). Foundry las migra si hace falta. */
const STATS = { coreVersion: "14.370", systemId: "dnd5e", systemVersion: "6.1.1", createdTime: 0, modifiedTime: 0, lastModifiedBy: null, compendiumSource: null, duplicateSource: null, exportSource: null };
const HASH_KEY = "hash";

/** Id de 16 caracteres estable para un documento incrustado que no traiga el suyo. */
function stableId(seed) {
  let h = 0x811c9dc5, s = "";
  for (let n = 0; s.length < 16; n++) {
    for (const ch of `${seed}:${n}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    s += h.toString(36);
  }
  return `aa${s.replace(/[^a-z0-9]/g, "").slice(0, 14)}`;
}

/**
 * Un documento → sus entradas de LevelDB, como las guarda Foundry: el documento con sus incrustados como lista de ids
 * («!items!id» con effects: [ids]) y cada incrustado aparte («!items.effects!id.idEfecto»).
 */
function entriesOf(collection, doc, embedded, stamp) {
  const out = [];
  const d = structuredClone(doc);
  d._stats = { ...STATS, ...(d._stats ?? {}) };
  if (stamp) { d.flags ??= {}; d.flags["armas-ampliadas"] = { ...(d.flags["armas-ampliadas"] ?? {}), [HASH_KEY]: stamp }; }
  for (const field of embedded) {
    const list = Array.isArray(d[field]) ? d[field] : [];
    d[field] = list.map((e, i) => {
      const c = structuredClone(e);
      c._id ??= stableId(`${d._id}.${field}.${i}`);
      c._stats = { ...STATS, ...(c._stats ?? {}) };
      out.push([`!${collection}.${field}!${d._id}.${c._id}`, JSON.stringify(c)]);
      return c._id;
    });
  }
  out.unshift([`!${collection}!${d._id}`, JSON.stringify(d)]);
  return out;
}

export async function buildPacks({ only = null, log = console.log, outDir = null } = {}) {
  const { buildAll, buildFolders, buildTables } = await imp("build.mjs");
  const { manualDoc } = await imp("manual.mjs");
  const stamp = `${MODULE.version}:prebuilt-es`;
  const docsByPack = { ...buildAll(), manual: [manualDoc()], tablas: buildTables() };
  const folders = buildFolders();
  const result = {};
  for (const pack of MODULE.packs) {
    if (only && !only.includes(pack.name)) continue;
    if (pack.name === "herbolario") continue; // sincronizado en vivo por scripts/herbolario/items-pack.mjs
    const docs = docsByPack[pack.name];
    if (!docs) throw new Error(`Sin contenido para el compendio ${pack.name}`);
    const [collection, embedded] = pack.type === "JournalEntry" ? ["journal", ["pages"]] : pack.type === "RollTable" ? ["tables", ["results"]] : ["items", ["effects"]];
    const missing = docs.filter(d => !d._id);
    if (missing.length) throw new Error(`${pack.name}: ${missing.length} documentos sin _id`);
    const entries = [];
    for (const f of folders[pack.name] ?? []) entries.push(...entriesOf("folders", { description: "", flags: {}, ...f }, [], null));
    for (const d of docs) entries.push(...entriesOf(collection, d, embedded, stamp));
    const keys = new Set(entries.map(e => e[0]));
    if (keys.size !== entries.length) throw new Error(`${pack.name}: ids repetidos`);
    writeDb(outDir ? path.join(outDir, pack.name) : path.join(ROOT, pack.path), entries);
    result[pack.name] = { docs: docs.length, folders: (folders[pack.name] ?? []).length, entries: entries.length };
    log(`${pack.name.padEnd(11)} ${String(docs.length).padStart(4)} documentos · ${String((folders[pack.name] ?? []).length).padStart(3)} carpetas`);
  }
  return result;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await buildPacks();
}
