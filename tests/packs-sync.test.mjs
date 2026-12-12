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

console.log("packs-sync.test.mjs: all assertions passed");
