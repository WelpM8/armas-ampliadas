// Pruebas del módulo (2.7.9): la ventana de diagnóstico se ejecuta de punta a punta con un mundo simulado, sin errores,
// borra su personaje temporal, no deja tarjetas en el chat, y detecta un fallo cuando lo hay.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import process from "node:process";

const esRaw = JSON.parse(readFileSync(new URL("../lang/es.json", import.meta.url), "utf8"));
const flat = (obj, pfx = "") => Object.entries(obj).reduce((a, [k, v]) => {
  const key = pfx ? `${pfx}.${k}` : k;
  return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a);
}, {});
const ES = flat(esRaw);

globalThis.foundry = {
  applications: { api: { ApplicationV2: class {}, DialogV2: {} } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => JSON.parse(JSON.stringify(x)),
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => {
      const ks = p.split("."), last = ks.pop();
      let cur = o;
      for (const k of ks) cur = (cur[k] ??= {});
      cur[last] = v;
    }
  }
};
globalThis.game = {
  i18n: {
    lang: "es",
    localize: (k) => ES[k] ?? k,
    format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k)
  },
  time: { worldTime: 1000 },
  settings: { get: () => true }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async () => ({}) };
globalThis.ui = { notifications: { info: () => {}, warn: () => {}, error: () => {} } };


globalThis.game.user = { isGM: true, targets: new Set() };
globalThis.game.modules = { get: () => null };
globalThis.game.user = { isGM: true, targets: new Set() };
globalThis.game.version = "14.371";
globalThis.game.system = { version: "6.1.2" };
globalThis.game.i18n.has = (k) => ES[k] !== undefined;
globalThis.game.modules = new Map([["armas-ampliadas", { id: "armas-ampliadas", active: true }], ["midi-qol", { id: "midi-qol", title: "Midi QOL", version: "13.0", active: true }]]);
globalThis.foundry.utils.isNewerVersion = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }) > 0;

const { VERSION } = await import("../scripts/constants.mjs");
globalThis.game.modules.get("armas-ampliadas").version = VERSION;
const { PROPERTIES } = await import("../scripts/data/properties.mjs");
globalThis.CONFIG.DND5E.itemProperties = Object.fromEntries(PROPERTIES.map(p => [p.key, { label: p.key }]));
const { HAMUND_HERBS } = await import("../scripts/herbolario/data/hamund-herbs.mjs");
const { herbalCompendiumId } = await import("../scripts/herbolario/items-pack.mjs");
const packIds = ["armas", "armaduras", "municion", "conjuros", "equipo", "materiales", "paquetes", "tablas", "manual", "herbolario"];
globalThis.game.packs = new Map(packIds.map(p => [`armas-ampliadas.${p}`, { getIndex: async () => (p === "herbolario" ? HAMUND_HERBS.map(h => ({ _id: herbalCompendiumId("herb", h.id) })) : []) }]));
globalThis.ArmasAmpliadas = { recoverIntoxication: () => {}, setWet: () => {} };
globalThis.HerbolarioAlquimia = { openHerbalism: () => {}, hamund: { rollBiomeHerb: () => {} } };

let idn = 0;
function makeItem(doc, actor) {
  const item = globalThis.foundry.utils.deepClone(doc);
  item.id = `i${++idn}`;
  item.uuid = `Actor.${actor.id}.Item.${item.id}`;
  item.actor = actor; item.parent = actor;
  item.flags ??= {};
  item.system ??= {};
  item.system.properties = new Set(item.system.properties ?? []);
  if (item.system.damage?.base?.types) item.system.damage.base.types = new Set(item.system.damage.base.types);
  item.getFlag = (ns, k) => item.flags?.[ns]?.[k];
  item.setFlag = async (ns, k, v) => { (item.flags[ns] ??= {})[k] = v; return item; };
  item.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "system.properties") item.system.properties = new Set(v);
      else if (k.includes(".-=")) { const [parent, del] = k.split(".-="); const o = globalThis.foundry.utils.getProperty(item, parent); if (o) delete o[del]; }
      else globalThis.foundry.utils.setProperty(item, k, v);
    }
    return item;
  };
  return item;
}
const created = [];
const createActor = async (data) => {
  const actor = { id: `a${created.length + 1}`, name: data.name, type: data.type, flags: data.flags ?? {}, effects: [], system: { abilities: { str: { mod: 2, value: 14 }, dex: { mod: 2, value: 14 }, con: { mod: 1 } }, attributes: { prof: 2, ac: {} }, traits: {} }, deleted: false };
  actor.uuid = `Actor.${actor.id}`;
  const items = [];
  items.get = (id) => items.find(i => i.id === id);
  Object.defineProperty(items, "contents", { get: () => [...items] });
  actor.items = items;
  actor.getFlag = (ns, k) => actor.flags?.[ns]?.[k];
  actor.setFlag = async (ns, k, v) => { (actor.flags[ns] ??= {})[k] = v; return actor; };
  actor.unsetFlag = async (ns, k) => { delete actor.flags?.[ns]?.[k]; };
  actor.createEmbeddedDocuments = async (_t, docs) => { const out = docs.map(d => makeItem(d, actor)); items.push(...out); return out; };
  actor.createEmbeddedDocuments.bind(actor);
  actor.deleteEmbeddedDocuments = async () => [];
  actor.update = async () => actor;
  actor.delete = async () => { actor.deleted = true; };
  created.push(actor);
  return actor;
};
globalThis.game.actors = [];

const chat = [];
globalThis.ChatMessage = { create: async (d) => { chat.push(d); return d; }, getSpeaker: () => ({}) };
const realCreate = globalThis.ChatMessage.create;

const { runDiagnostics, diagnosticsReport } = await import("../scripts/diagnostics.mjs");
const results = await runDiagnostics({ createActor });
const failed = results.filter(r => r.status === "fail");
if (failed.length) console.log(failed);
assert.equal(failed.length, 0, "sin fallos en un mundo sano");
for (const key of ["versions", "api", "poisons", "packs", "lang", "compendium", "registered", "engine", "oil", "herb", "magic", "poison", "cycle"]) {
  assert.ok(results.some(r => r.key === key && r.status === "pass"), `prueba «${key}» hecha`);
}
assert.match(results.find(r => r.key === "engine").detail, /\d+/, "dice cuántas armas probó");
assert.equal(created.length, 1);
assert.ok(created[0].deleted, "borra el personaje temporal");
assert.equal(chat.length, 0, "ninguna tarjeta llega al chat");
assert.equal(globalThis.ChatMessage.create, realCreate, "deja ChatMessage.create como estaba");
const report = diagnosticsReport(results);
assert.match(report, /✔/);
assert.match(report, new RegExp(ES["AA.Diag.Group.coat"]));

// Detecta fallos de verdad: una propiedad sin registrar y el Herbolario antiguo activo.
delete globalThis.CONFIG.DND5E.itemProperties.aaAgile;
globalThis.game.modules.set("herbolario-y-alquimia", { id: "herbolario-y-alquimia", active: true });
const bad = await runDiagnostics({ createActor });
assert.equal(bad.find(r => r.key === "registered").status, "fail");
assert.match(bad.find(r => r.key === "registered").detail, /aaAgile/);
assert.equal(bad.find(r => r.key === "conflict").status, "fail");
// Si algo revienta a mitad, el personaje temporal se borra igual.
const boom = async (data) => { const a = await createActor(data); a.createEmbeddedDocuments = async () => { throw new Error("boom"); }; return a; };
const broken = await runDiagnostics({ createActor: boom });
assert.ok(broken.some(r => r.status === "fail" && /boom/.test(r.detail)), "el error aparece en el informe");
assert.ok(created.at(-1).deleted, "y el personaje temporal se borra");

if (process.env.DIAG_SHOW) console.log(diagnosticsReport(results));
console.log("diagnostics OK");
