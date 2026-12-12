/**
 * Encargos a PNJ (1.58.0): lo que ven la Forja del PNJ y el Creador de mercaderes.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importScript = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const flat = {};
(function walk(obj, prefix = "") {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") walk(v, key); else flat[key] = v;
  }
})(JSON.parse(read("lang/es.json")));

const getPath = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const setPath = (o, k, v) => { const ps = k.split("."); let t = o; for (const p of ps.slice(0, -1)) t = (t[p] ??= {}); t[ps.at(-1)] = v; };
let seq = 0;
const randomID = () => `id${(++seq).toString().padStart(14, "0")}`;

const chats = [];
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => { chats.push(d); return d; }, getSpeaker: ({ actor } = {}) => ({ alias: actor?.name ?? "" }) };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] } };
globalThis.foundry = {
  utils: {
    getProperty: getPath, setProperty: setPath, randomID,
    deepClone: (o) => structuredClone(o),
    escapeHTML: (s) => String(s ?? ""),
    debounce: (fn) => fn,
    mergeObject: (a, b) => ({ ...a, ...b })
  },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
const actors = [];
globalThis.game = {
  release: { generation: 14 },
  time: { worldTime: 1000 },
  user: { isGM: false, id: "player1", isActiveGM: false },
  users: { activeGM: null },
  actors: { contents: actors, get: (id) => actors.find(a => a.id === id) },
  settings: { get: () => undefined, set: async () => { throw new Error("un jugador no puede escribir ajustes del mundo"); } },
  socket: { emit() {}, on() {} },
  i18n: {
    lang: "es",
    localize: (k) => flat[k] ?? k,
    has: (k) => k in flat,
    format: (k, d = {}) => String(flat[k] ?? k).replace(/\{(\w+)\}/g, (_, a) => d[a] ?? "")
  }
};
const asGMUser = (gm) => {
  game.user.isGM = gm; game.user.isActiveGM = gm; game.users.activeGM = gm ? game.user : { id: "gm1", isSelf: false };
};
asGMUser(false);

function makeItem(data, actor) {
  const item = structuredClone(data);
  item.id = item._id; item.actor = actor; item.parent = actor;
  item.flags ??= {}; item.system ??= {};
  item.toObject = () => { const { actor: _a, parent: _p, id: _i, toObject: _t, update: _u, ...rest } = item; return structuredClone(rest); };
  item.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setPath(item, k, v); return item; };
  return item;
}
function makeActor(id, name) {
  const actor = { id, name, uuid: `Actor.${id}`, type: "character", img: "", isOwner: true, hasPlayerOwner: true, system: { currency: { pp: 0, gp: 500, ep: 0, sp: 0, cp: 0 } }, flags: {} };
  const items = new Map();
  actor.items = { get: (i) => items.get(i), get contents() { return [...items.values()]; }, [Symbol.iterator]: () => items.values(), find: (f) => [...items.values()].find(f) };
  actor.getFlag = (s, k) => getPath(actor.flags?.[s] ?? {}, k);
  actor.setFlag = async (s, k, v) => { actor.flags[s] ??= {}; setPath(actor.flags[s], k, structuredClone(v)); return actor; };
  actor.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "system.currency") actor.system.currency = { ...actor.system.currency, ...v };
      else setPath(actor, k, structuredClone(v));
    }
    return actor;
  };
  actor.createEmbeddedDocuments = async (_t, list, opts = {}) => list.map(d => {
    const _id = opts.keepId && d._id ? d._id : randomID();
    const it = makeItem({ ...structuredClone(d), _id }, actor); items.set(_id, it); return it;
  });
  actor.deleteEmbeddedDocuments = async (_t, ids) => { for (const i of ids) items.delete(i); return ids; };
  actors.push(actor);
  return actor;
}
const lastChat = () => String(chats.at(-1)?.content ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

const { placeCommission, commissionPreviewNote, commissionsPanelHTML } = await importScript("commissions.mjs");
const ana = makeActor("ana", "Ana");
/* ---------- lo que ven la Forja y el Creador de mercaderes ---------- */
assert.equal(commissionPreviewNote("upgrade", { def: { time: "10d" } }, { workMode: "timed" }), "Encargo: lista en 10 días");
assert.equal(commissionPreviewNote("upgrade", { def: { time: "1hUnit" } }, { workMode: "timed" }, { system: { quantity: 5 } }), "Encargo: lista en 5 h");
assert.equal(commissionPreviewNote("upgrade", { def: { time: "10d" } }, { workMode: "instant" }), "");
assert.equal(commissionPreviewNote("upgrade", { def: { time: "10d" } }, null), "");
asGMUser(false);
const [club] = await ana.createEmbeddedDocuments("Item", [{ _id: "club000000000000", name: "Espada larga", type: "weapon", system: {} }], { keepId: true });
const c4 = await placeCommission(ana, { before: club.toObject(), item: club, merchant: { id: "m1", name: "Herrería" }, kind: "upgrade", service: "Sangrante", days: 10, paidGp: 11, materials: [] });
const gmHtml = commissionsPanelHTML([{ actor: ana, c: c4 }], { gm: true, now: c4.placedAt });
assert.match(gmHtml, /Espada larga[\s\S]*Herrería[\s\S]*10 días/);
assert.match(gmHtml, /data-action="commissionDeliver"/);
assert.match(gmHtml, /data-action="commissionCancel"/);
assert.doesNotMatch(commissionsPanelHTML([{ actor: ana, c: c4 }], { gm: false, now: c4.placedAt }), /commissionDeliver|commissionCancel/);
assert.equal(commissionsPanelHTML([], { gm: true, now: 0 }), "");

const forgeSrc = read("scripts/apps/forge-app.mjs");
for (const fn of ["submitUpgrade", "submitEnchant", "submitArcane", "submitNybor", "submitRunestone", "submitMaterial"]) {
  const at = forgeSrc.indexOf(`async ${fn}()`);
  assert.ok(at > 0, fn);
  assert.match(forgeSrc.slice(at, forgeSrc.indexOf("\n  }\n", at)), /_finishService\(/, `${fn} pasa por _finishService`);
}
assert.match(read("scripts/apps/merchant-app.mjs"), /name="workMode"/);
assert.match(read("scripts/apps/merchant-app.mjs"), /commissionsPanelHTML\(/);
assert.match(forgeSrc, /commissionsPanelHTML\(/);

console.log("commissions-ui.test.mjs: all assertions passed");
