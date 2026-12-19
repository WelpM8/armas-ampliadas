import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 1.73.1: con Expedición por Chult, el aviso de lluvia fuerte para mojar la pólvora sale cada día de lluvia (el día de
// Expedición vive en el ajuste «day» de Tomb of Annihilation, no en su estado: antes salía una sola vez por campaña).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
globalThis.foundry = { applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: { escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => JSON.parse(JSON.stringify(x)), debounce: (f) => f, getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), setProperty() {}, randomID: () => "x" } };
globalThis.game = { i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  settings: { get: () => undefined }, release: { generation: 14 }, user: { isGM: true }, modules: { get: () => null } };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponIds: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.ui = { notifications: { info() {}, warn() {}, error() {} } };
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const { onExpeditionState } = await imp("engine/cards.mjs");

const store = new Map();
let toaDay = 3;
game.settings = {
  get: (mod, key) => {
    if (mod === "dnd-tomb-annihilation" && key === "day") return toaDay;
    if (mod === "armas-ampliadas") return store.get(key) ?? (key === "rainDay" ? "" : undefined);
    throw new Error(`sin ajuste ${mod}.${key}`);
  },
  set: async (mod, key, value) => { store.set(key, value); return value; }
};
game.user = { isGM: true, id: "gm" };
const gun = { type: "weapon", name: "Mosquete", id: "g1", uuid: "Actor.a1.Item.g1", system: { properties: new Set(["aaBlackpowder"]) } };
const pc = { id: "a1", type: "character", name: "Pistolera", hasPlayerOwner: true, items: [gun] };
pc.items.filter = Array.prototype.filter.bind(pc.items);
game.actors = [pc];
game.users = [{ id: "gm", isGM: true }];
game.users.activeGM = game.users[0];
game.user = game.users[0];
game.users.get = (id) => game.users.find(u => u.id === id);
const cards = [];
globalThis.ChatMessage = { create: async (d) => { cards.push(d); return d; } };

const state = (sky) => ({ weather: { sky } });   // como lo guarda Expedición: sin día
await onExpeditionState(state("heavy"));
assert.equal(cards.length, 1, "día 3, lluvia fuerte: aviso");
await onExpeditionState(state("storm"));
assert.equal(cards.length, 1, "el mismo día no se repite");
toaDay = 4;
await onExpeditionState(state("heavy"));
assert.equal(cards.length, 2, "día 4, lluvia fuerte otra vez: nuevo aviso");
await onExpeditionState(state("clear"));
assert.equal(cards.length, 2, "sin lluvia, nada");
// Sin Tomb of Annihilation: el día del calendario de Foundry.
game.settings.get = ((orig) => (mod, key) => { if (mod === "dnd-tomb-annihilation") throw new Error("no"); return orig(mod, key); })(game.settings.get);
game.time = { worldTime: 10 * 86400 };
await onExpeditionState(state("heavy"));
assert.equal(cards.length, 3, "con el día del calendario");
// 2.4.8: Expedición por Chult ya moja la pólvora sola al amanecer con lluvia fuerte (antes de guardar el estado). Si todas
// las armas están mojadas, la tarjeta de «mojar» sobraría: no sale.
gun.getFlag = (mod, key) => (mod === "armas-ampliadas" && key === "wet") ? true : undefined;
game.time = { worldTime: 11 * 86400 };
await onExpeditionState(state("storm"));
assert.equal(cards.length, 3, "todo mojado ya: sin tarjeta");
console.log("expedition-rain: OK");
