// Las posadas de Expedición por Chult con el motor de bebida de verdad (2.15.0): de la copa a la resaca, y de ahí a la adicción.
// Busca Expedición en `AA_EXPEDICION_PATH` o al lado; si no está, se salta.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bridge = process.env.AA_EXPEDICION_PATH ?? path.join(ROOT, "..", "expedici-n-chult", "scripts", "aa-bridge.mjs"), EC = path.resolve(path.dirname(bridge), "..");
if (!fs.existsSync(path.join(EC, "scripts/inn-items.mjs")) || !fs.existsSync(path.join(EC, "tests/helpers/live.mjs"))) { console.log("INN_DRINKING_SKIP"); process.exit(0); }
const ec = (f) => import(pathToFileURL(path.join(EC, f)).href), aa = (f) => import(pathToFileURL(path.join(ROOT, f)).href);
const W = await ec("tests/helpers/world.mjs"), L = await ec("tests/helpers/live.mjs"), { members, setState, user } = W, { hooks, messages, partyActor, dice, setDay } = L;
const lang = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8")), get = (k) => k.split(".").reduce((o, p) => o?.[p], lang), old = game.i18n.localize, oldF = game.i18n.format;
game.i18n.localize = (k) => (k.startsWith("AA.") ? get(k) ?? k : old(k)); game.i18n.format = (k, d) => (k.startsWith("AA.") ? Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), get(k) ?? k) : oldF(k, d));
game.time = { worldTime: 0, advance: async () => {} }; game.release = { generation: 14 }; game.socket = { emit() {}, on() {} }; game.users[Symbol.iterator] = () => [user][Symbol.iterator](); game.actors[Symbol.iterator] = () => members[Symbol.iterator](); game.journal = []; ui.notifications.error = (m) => { throw new Error(m); };
const book = { getFlag: () => true, createEmbeddedDocuments: async (_t, d) => d }; game.journal.find = () => book;
const D = await aa("scripts/engine/drinking.mjs"), I = await aa("scripts/engine/intoxication.mjs"), S = await ec("scripts/stay.mjs"), J = await ec("scripts/inn-journal.mjs"), Saves = await ec("scripts/saves.mjs");
for (const a of members) {
  L.liven(a); a.testUserPermission = () => true; a.statuses = new Set(); a.system.attributes.hp = { value: 9, max: 20 }; a.system.currency = { gp: 0 }; a.system.traits = { dr: { value: new Set() }, di: { value: new Set() } };
  // Como Foundry: guardar una bandera mezcla lo nuevo con lo que había.
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; const cur = a.flags[m][k]; a.flags[m][k] = cur && v && typeof v === "object" && typeof cur === "object" ? foundry.utils.mergeObject(cur, v) : structuredClone(v); };
  a.longRest = async () => { a.system.attributes.hp.value = 20; for (const f of hooks["dnd5e.restCompleted"] ?? []) f(a, { longRest: true, type: "long" }); };
}
game.messages = Object.assign([], { get: () => null, contents: [] });
globalThis.ArmasAmpliadas = { ...D, adjustIntoxication: I.adjustIntoxication, recoverIntoxication: I.recoverIntoxication };
D.registerDrinking(); I.registerIntoxication(); Saves.initSaves?.(); S.initStay();
setDay(50); setState({ plan: {} }); partyActor.system.currency = { gp: 900, sp: 0, cp: 0 }; await S.openStay();
const [ana, bru] = members, id = (k) => J.innBook("lizard").menu.find(l => l.fare?.key === k).id, st = (a) => D.drinkingStatus(a);
async function round(a, key, total) {
  a.rollSavingThrow = async () => [{ total }];
  await S.order(a.id, id(key));
  const src = messages.at(-1), m = { id: "m", content: src.content, flags: structuredClone(src.flags), update: async (u) => { for (const [k, v] of Object.entries(u)) foundry.utils.setProperty(m, k, v); } };
  game.messages.get = () => m; for (const f of hooks["expedicion-chult.cardAction"]) await f("exp-inn-drink", m, { dataset: {} }); game.messages.get = () => null;
  return m;
}
// Tej: CD 12 en el Lagarto. Con 11 se le sube; con 12, no.
assert.match((await round(bru, "tej", 11)).content, /1\/10/); assert.equal(st(bru).level, 1); await round(ana, "tej", 12); assert.equal(st(ana).level, 0);
for (let i = 0; i < 2; i++) await round(bru, "akpeteshie", 5); assert.equal(st(bru).level, 5, "el fuerte del Lagarto suma de dos en dos");
let r = await S.passNights(1); assert.deepEqual([st(bru).level, st(bru).hangover, st(bru).habit], [0, true, 1]); assert.match(r.rested.find(x => x.actor === bru).text, /\+11 HP.*hungover/); assert.equal(st(ana).hangover, false);
await S.order(bru.id, id("hangover")); assert.equal(st(bru).hangover, false, "el caldo sirve a la mañana siguiente");
// Tres noches pasándose: la salvación de la costumbre. Falla, y es adicción; una copa cualquiera la calma.
for (let i = 0; i < 2; i++) { for (let k = 0; k < 3; k++) await round(bru, "tej", 1); await S.passNights(1); }
assert.ok(messages.some(m => /aa-drink-habit/.test(m.content))); bru.rollSavingThrow = async () => [{ total: 2 }]; await D.rollHabit(bru); assert.ok(st(bru).addicted);
await I.applyWithdrawalEffect(bru, "alcohol"); assert.match((await round(bru, "tej", 20)).content, /craving/); assert.equal(st(bru).withdrawal, false);
await I.clearAddictionState(bru, "alcohol"); assert.equal(st(bru).addicted, false);
console.log("INN_DRINKING_OK");
