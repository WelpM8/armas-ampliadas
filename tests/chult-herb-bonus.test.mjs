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
// 2.11.8: la rebaja del guía. Se pregunta una vez por turno; entra en el precio, y nadie paga más de lo que cobra.
const { guideBargain } = await import(pathToFileURL(path.join(SCRIPTS, "chult-bridge.mjs")).href), { merchantPrice, sellRate } = await import(pathToFileURL(path.join(SCRIPTS, "merchants.mjs")).href);
const turn = () => new Promise(f => setTimeout(f, 0));
let asked = 0; game.settings = { get: () => false };
mods.set("expedicion-chult", { active: true, api: { guideBargain: (s) => { asked++; return { pct: s === "blackMarket" ? 30 : 20, label: "Trece" }; } } }); await turn();
assert.equal(merchantPrice(100, { priceMult: 1, specialty: "smith" }), 80); assert.equal(merchantPrice(100, { priceMult: 1, specialty: "blackMarket" }), 70); assert.equal(merchantPrice(100, { priceMult: 1.5, specialty: "smith" }), 120); assert.equal(asked, 2, "una vez por especialidad");
assert.equal(guideBargain("smith").label, "Trece"); assert.equal(merchantPrice(100, null), 100, "sin tienda no hay rebaja"); assert.ok(sellRate({ priceMult: 0.6, sellMult: 1, specialty: "blackMarket" }) <= 0.42 + 1e-9);
mods.set("expedicion-chult", { active: true, api: { guideBargain: () => { throw new Error("x"); } } }); await turn(); assert.equal(merchantPrice(100, { priceMult: 1, specialty: "smith" }), 100, "si falla, sin rebaja");
mods.set("expedicion-chult", { active: true, api: {} }); await turn(); assert.equal(guideBargain("smith").pct, 0); mods.clear(); await turn(); assert.equal(guideBargain("smith").pct, 0);
console.log("chult-herb-bonus OK");
