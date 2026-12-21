import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 2.7.13: con Expedición por Chult activa, el forrajeo del Herbolario suma el bono del clima del día
// (`ExpedicionChult.herbForageBonus()`): la humedad lo facilita, el calor extremo lo dificulta.
const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const { chultHerbBonus } = await import(pathToFileURL(path.join(SCRIPTS, "chult-bridge.mjs")).href);

let api = { herbForageBonus: () => 4 };
const mods = new Map([["expedicion-chult", { active: true, get api() { return api; } }]]);
globalThis.game = { modules: { get: (id) => mods.get(id) } };
assert.equal(chultHerbBonus(), 4);
api = { herbForageBonus: () => -2 };
assert.equal(chultHerbBonus(), -2);
api = { herbForageBonus: () => { throw new Error("x"); } };
assert.equal(chultHerbBonus(), 0, "si falla, 0");
api = {};
assert.equal(chultHerbBonus(), 0, "versión sin la función");
mods.set("expedicion-chult", { active: false, api: { herbForageBonus: () => 9 } });
assert.equal(chultHerbBonus(), 0, "inactiva");
mods.clear();
assert.equal(chultHerbBonus(), 0, "sin Expedición");
console.log("chult-herb-bonus OK");
