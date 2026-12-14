/**
 * Compendios (1.59.1): varios módulos abren y cierran sus compendios a la vez al cargar. `pack.configure` lee y
 * reescribe entero el ajuste del mundo `core.compendiumConfiguration`, así que una escritura puede pisar otra y volver a
 * bloquear «Armas» mientras se reescribe («You may not delete documents in the locked compendium»).
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importScript = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const getProperty = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);

globalThis.foundry = { utils: { deepClone: (o) => structuredClone(o), setProperty, getProperty, escapeHTML: (s) => String(s ?? ""), mergeObject: (a, b) => ({ ...a, ...b }), randomID: () => "r" },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponIds: {} } };

/* El ajuste compartido, con lectura-modificación-escritura asíncrona como en Foundry. */
let world = {};
const LOCKED_MSG = (c) => `You may not delete documents in the locked compendium "${c}".`;
function makePack(collection, docs = []) {
  const store = new Map(docs.map(d => [d._id, structuredClone(d)]));
  const pack = {
    collection,
    get locked() { return world[collection]?.locked ?? true; },
    folders: [],
    async configure(settings) {           // como CompendiumCollection#configure: lee todo, cambia uno, escribe todo
      const cfg = structuredClone(world);
      await sleep(5);
      cfg[collection] = { ...(cfg[collection] ?? {}), ...settings };
      world = cfg;
    },
    async getIndex() { return [...store.values()].map(d => ({ _id: d._id, flags: d.flags })); },
    calls: { delete: 0, create: 0 },
    failNextDeletes: 0,
    documentClass: {
      async deleteDocuments(ids) {
        pack.calls.delete++;
        if (pack.failNextDeletes > 0) { pack.failNextDeletes--; world[collection] = { ...(world[collection] ?? {}), locked: true }; throw new Error(LOCKED_MSG(collection)); }
        if (pack.locked) throw new Error(LOCKED_MSG(collection));
        for (const id of ids) store.delete(id);
      },
      async createDocuments(list) {
        pack.calls.create++;
        if (pack.locked) throw new Error(LOCKED_MSG(collection));
        for (const d of list) store.set(d._id, structuredClone(d));
      }
    },
    store
  };
  return pack;
}
globalThis.game = { modules: { get: () => ({ version: "9.9.9" }) }, user: { isGM: true }, i18n: { lang: "es", localize: (k) => k, format: (k) => k, has: () => false } };

const { configureQueued, withUnlocked, isLockError } = await importScript("pack-lock.mjs");
const { syncPack, pruneBaseWeapons } = await importScript("packs.mjs");

/* 1. Dos módulos cambian a la vez su compendio: sin cola uno pisa al otro; con la cola, los dos quedan bien. */
{
  world = {};
  const a = makePack("armas-ampliadas.armas"), b = makePack("heridas-graves.reglas");
  await Promise.all([a.configure({ locked: false }), b.configure({ locked: false })]);
  assert.equal(a.locked !== b.locked, true, "sin cola, una escritura pisa la otra (el fallo del registro)");
  world = {};
  await Promise.all([configureQueued(a, { locked: false }), configureQueued(b, { locked: false })]);
  assert.equal(a.locked, false); assert.equal(b.locked, false);
}

/* 2. Otro módulo vuelve a bloquear el compendio en mitad del trabajo: se desbloquea otra vez y se reintenta. */
{
  world = {};
  const pack = makePack("armas-ampliadas.armas", [{ _id: "old1", flags: {} }]);
  pack.failNextDeletes = 1;
  const docs = [{ _id: "aa1", name: "Espada" }, { _id: "aa2", name: "Hacha" }];
  const res = await syncPack(pack, docs, {});
  assert.equal(res, "updated");
  assert.deepEqual([...pack.store.keys()].sort(), ["aa1", "aa2"]);
  assert.equal(pack.locked, true, "vuelve a quedar bloqueado");
  assert.equal(pack.calls.delete, 2, "un reintento");
}

/* 3. Si siguen bloqueándolo, se rinde con error y no lo deja abierto. */
{
  world = {};
  const pack = makePack("armas-ampliadas.armas", [{ _id: "old1", flags: {} }]);
  pack.failNextDeletes = 99;
  await assert.rejects(() => syncPack(pack, [{ _id: "aa1" }], {}), (e) => isLockError(e));
  assert.equal(pack.locked, true);
}

/* 4. Un error que no es de bloqueo no se reintenta. */
{
  world = {};
  let n = 0;
  await assert.rejects(() => withUnlocked(makePack("x.y"), async () => { n++; throw new Error("otra cosa"); }), /otra cosa/);
  assert.equal(n, 1);
}

/* 5. Armas base de dnd5e: fuera las que no están en el compendio (Midi-QOL las pide y se rompe con un objeto vacío). */
{
  const pack = makePack("armas-ampliadas.armas", [{ _id: "aaHay000000000000", flags: {} }]);
  CONFIG.DND5E.weaponIds = { longsword: "Compendium.dnd5e.items.Item.x", hay: "Compendium.armas-ampliadas.armas.Item.aaHay000000000000", falta: "Compendium.armas-ampliadas.armas.Item.aaFalta0000000000" };
  game.packs = { get: (k) => (k === "armas-ampliadas.armas" ? pack : null) };
  assert.equal(await pruneBaseWeapons(), 1);
  assert.deepEqual(Object.keys(CONFIG.DND5E.weaponIds).sort(), ["hay", "longsword"]);
}

/* 6. (1.73.3) Reescribir un compendio grande va por tandas (no congela Foundry con 700 documentos de golpe) y avisa una
   sola vez al DJ de que se están poniendo al día. */
{
  world = {};
  const notes = [];
  globalThis.ui = { notifications: { info: (m) => notes.push(m), warn() {}, error() {} } };
  const old = Array.from({ length: 230 }, (_, i) => ({ _id: `old${i}`, flags: {} }));
  const pack = makePack("armas-ampliadas.armas", old);
  const docs = Array.from({ length: 250 }, (_, i) => ({ _id: `aa${i}`, name: `Arma ${i}` }));
  const sizes = { create: [], delete: [] };
  const cls = pack.documentClass, del = cls.deleteDocuments, cre = cls.createDocuments;
  cls.deleteDocuments = (ids, o) => { sizes.delete.push(ids.length); return del(ids, o); };
  cls.createDocuments = (list, o) => { sizes.create.push(list.length); return cre(list, o); };
  assert.equal(await syncPack(pack, docs, {}), "updated");
  assert.equal(pack.store.size, 250);
  assert.ok(sizes.create.every(n => n <= 100) && sizes.create.length === 3, `tandas de creación: ${sizes.create}`);
  assert.ok(sizes.delete.every(n => n <= 100) && sizes.delete.length === 3, `tandas de borrado: ${sizes.delete}`);
  const pack2 = makePack("armas-ampliadas.equipo", [{ _id: "x", flags: {} }]);
  await syncPack(pack2, [{ _id: "e1" }], {});
  assert.equal(notes.length, 1, "un solo aviso aunque se pongan al día varios compendios");
  assert.equal(notes[0], "AA.Packs.Updating");
  // Si ya está al día, ni se toca ni se avisa.
  assert.equal(await syncPack(pack, docs, {}), "current");
  assert.equal(notes.length, 1);
}

/* 7. (1.73.3) Sin enrichers de dnd5e mal escritos (avisos «No ability, skill…» en la consola al cargar). */
{
  const { readFileSync } = await import("node:fs");
  const src = ["scripts/manual.mjs", "scripts/migrate.mjs"].map(f => readFileSync(path.join(ROOT, f), "utf8")).join("\n");
  assert.doesNotMatch(src, /\[\[\/(check|save|tool|damage|heal)[^\]]*\.\.\.\]\]/, "ejemplos «[[/x ...]]» en las novedades");
  assert.doesNotMatch(src, /&(amp;)?Reference\[\.\.\.\]/, "ejemplo «&Reference[...]»");
  assert.doesNotMatch(src, /\[\[\/check [a-z]{3}\/[a-z]{3}\]\]/, "«[[/check acr/ath]]» no es válido en dnd5e");
}

console.log("packs-sync.test.mjs: all assertions passed");
