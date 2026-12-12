/**
 * Encargos a PNJ (1.58.0): plazo, encargo desde el cliente del jugador, entrega al cumplirse (o «Entregar ya»),
 * cancelación con devolución, y lo que ven la Forja y el Creador de mercaderes.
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

const { commissionDays, isTimedMerchant, placeCommission, commissionsOf, allCommissions, deliverCommission, cancelCommission, deliverDue, timeLeftLabel,
  COMMISSION_KINDS } = await importScript("commissions.mjs");
const { normalizeMerchant } = await importScript("merchants.mjs");

/* ---------- plazo ---------- */
assert.deepEqual([...COMMISSION_KINDS], ["upgrade", "enchant", "arcane", "nybor", "runestone", "material"]);
assert.equal(commissionDays("upgrade", { def: { time: "10d" } }), 10);
assert.equal(commissionDays("upgrade", { def: { time: "1hUnit" } }, { system: { quantity: 12 } }), 0.5);
assert.equal(commissionDays("nybor", { days: 25 }), 25);
assert.equal(commissionDays("arcane", { days: 3 }), 3);
assert.equal(commissionDays("enchant", { cost: 1000 }), 10);
assert.equal(commissionDays("enchant", { cost: 1100, rawCost: 1000 }), 10, "con el coste base, no el del PNJ");
assert.equal(commissionDays("material", { cost: 40 }), 1);
assert.equal(commissionDays("runestone", { cost: 10000 }), 30);

/* ---------- PNJ ---------- */
assert.equal(normalizeMerchant({ id: "m" }).workMode, "timed");
assert.equal(normalizeMerchant({ id: "m", workMode: "instant" }).workMode, "instant");
assert.equal(normalizeMerchant({ id: "m", workMode: "raro" }).workMode, "timed");
assert.equal(isTimedMerchant(null), false);
assert.equal(isTimedMerchant({ workMode: "instant" }), false);
assert.equal(isTimedMerchant({}), true);

/* ---------- encargar desde el cliente del jugador ---------- */
const ana = makeActor("ana", "Ana");
const [bag] = await ana.createEmbeddedDocuments("Item", [{ _id: "bag0000000000000", name: "Mochila", type: "container", system: {} }], { keepId: true });
const [sword] = await ana.createEmbeddedDocuments("Item", [{ _id: "sword00000000000", name: "Espada larga", type: "weapon", img: "s.webp", system: { equipped: true, container: "gone000000000000" } }], { keepId: true });
const before = sword.toObject();
sword.name = "Espada larga [Sangrante]";
const c = await placeCommission(ana, { before, item: sword, merchant: { id: "m1", name: "Herrería" }, kind: "upgrade", service: "Sangrante", days: 10, paidGp: 11, materials: [] });
assert.equal(ana.items.get("sword00000000000"), undefined, "el arma sale de la ficha");
assert.equal(commissionsOf(ana).length, 1);
assert.equal(c.readyAt, 1000 + 10 * 86400);
assert.equal(c.result.name, "Espada larga [Sangrante]");
assert.equal(c.original.name, "Espada larga");
assert.match(lastChat(), /Herrería[\s\S]*Sangrante/);
assert.equal(timeLeftLabel(c, 1000 + 6 * 86400 + 3600), "3 días 23 h");
assert.equal(timeLeftLabel(c, 1000 + 10 * 86400 - 5 * 3600), "5 h");
assert.equal(timeLeftLabel(c, 1000 + 11 * 86400), "Lista");
assert.deepEqual(allCommissions().map(x => [x.actor.name, x.c.id]), [["Ana", c.id]]);

/* ---------- entrega: sólo el DJ activo y sólo lo vencido ---------- */
assert.equal(await deliverDue(1000 + 30 * 86400), 0, "sin DJ no se entrega");
asGMUser(true);
assert.equal(await deliverDue(1000 + 9 * 86400), 0, "antes de plazo, no");
assert.equal(await deliverDue(1000 + 10 * 86400), 1);
const back = ana.items.get("sword00000000000");
assert.ok(back, "vuelve con su id de antes");
assert.equal(back.name, "Espada larga [Sangrante]");
assert.equal(back.system.equipped, false, "vuelve sin equipar");
assert.equal(back.system.container ?? null, null, "su contenedor ya no existe: vuelve suelta");
assert.equal(commissionsOf(ana).length, 0);
assert.match(lastChat(), /Espada larga \[Sangrante\][\s\S]*Ana/);

/* ---------- «Entregar ya», con el PNJ ya borrado y el contenedor aún en la ficha ---------- */
asGMUser(false);
const [axe] = await ana.createEmbeddedDocuments("Item", [{ _id: "axe0000000000000", name: "Hacha", type: "weapon", system: { container: bag.id } }], { keepId: true });
const c2 = await placeCommission(ana, { before: axe.toObject(), item: axe, merchant: { id: "gone", name: "Taller viejo" }, kind: "material", service: "Plata", days: 3, paidGp: 100, materials: [] });
asGMUser(true);
await deliverCommission(ana, c2.id, { early: true });
assert.equal(ana.items.get("axe0000000000000")?.system?.container, bag.id, "su contenedor sigue: vuelve dentro");
assert.match(lastChat(), /Taller viejo/);

/* ---------- cancelar: vuelve el original y el oro ---------- */
asGMUser(false);
const [spear] = await ana.createEmbeddedDocuments("Item", [{ _id: "spear00000000000", name: "Lanza", type: "weapon", system: {} }], { keepId: true });
const b3 = spear.toObject(); spear.name = "Lanza (E)";
const gp0 = ana.system.currency.gp;
const c3 = await placeCommission(ana, { before: b3, item: spear, merchant: { id: "m1", name: "Herrería" }, kind: "enchant", service: "E", days: 10, paidGp: 1000, materials: ["Kit de herrero"] });
asGMUser(true);
await cancelCommission(ana, c3.id);
assert.equal(ana.items.get("spear00000000000").name, "Lanza");
assert.equal(ana.system.currency.gp, gp0 + 1000);
assert.match(lastChat(), /Kit de herrero/);
assert.equal(commissionsOf(ana).length, 0);

/* ---------- munición encantada: el servicio separa un lote; al cancelar, el lote vuelve a su montón ---------- */
asGMUser(false);
const [arrows] = await ana.createEmbeddedDocuments("Item", [{ _id: "arrows0000000000", name: "Flechas", type: "consumable", system: { quantity: 50 } }], { keepId: true });
const bA = arrows.toObject();
await arrows.update({ "system.quantity": 30 });
const [batch] = await ana.createEmbeddedDocuments("Item", [{ ...structuredClone(bA), _id: undefined, name: "Flechas (E)", system: { quantity: 20 } }]);
const c4 = await placeCommission(ana, { before: bA, item: batch, merchant: { id: "m1", name: "Herrería" }, kind: "enchant", service: "E", days: 2, paidGp: 300, materials: [] });
assert.equal(c4.original.system.quantity, 20, "el original del encargo es el lote separado, no el montón entero");
assert.equal(ana.items.get("arrows0000000000").system.quantity, 30, "el resto del montón se queda en la ficha");
asGMUser(true);
await cancelCommission(ana, c4.id);
const arrowsNow = ana.items.contents.filter(i => /^Flechas/.test(i.name));
assert.equal(arrowsNow.length, 1, "no aparece un segundo montón");
assert.equal(arrowsNow[0].system.quantity, 50, "30 + 20: no se duplican flechas");
// montón gastado del todo: el lote vuelve como montón propio
asGMUser(false);
const [bolts] = await ana.createEmbeddedDocuments("Item", [{ _id: "bolts00000000000", name: "Virotes", type: "consumable", system: { quantity: 20 } }], { keepId: true });
const bB = bolts.toObject();
await ana.deleteEmbeddedDocuments("Item", [bolts.id]);
const [batchB] = await ana.createEmbeddedDocuments("Item", [{ ...structuredClone(bB), _id: undefined, name: "Virotes (E)", system: { quantity: 20 } }]);
const c5 = await placeCommission(ana, { before: bB, item: batchB, merchant: { id: "m1", name: "Herrería" }, kind: "enchant", service: "E", days: 2, paidGp: 300, materials: [] });
asGMUser(true);
await cancelCommission(ana, c5.id);
assert.equal(ana.items.contents.filter(i => /^Virotes/.test(i.name)).map(i => `${i.name}×${i.system.quantity}`).join(), "Virotes×20");

/* ---------- botones de la tarjeta y registro ---------- */
assert.match(read("scripts/engine/cards.mjs"), /aa-commission-deliver/);
assert.match(read("scripts/engine/cards.mjs"), /aa-commission-cancel/);
assert.match(read("scripts/main.mjs"), /registerCommissions\(/);

console.log("commissions.test.mjs: all assertions passed");
