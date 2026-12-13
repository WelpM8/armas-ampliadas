// Aviso de novedades al entrar tras actualizar (scripts/migrate.mjs): cada versión del CHANGELOG desde la 1.57.0
// tiene su nota, y el aviso enseña todas las versiones desde la última que vio el DJ, no solo la última.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
globalThis.foundry ??= { utils: { escapeHTML: (s) => String(s ?? ""), deepClone: (x) => structuredClone(x), getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), setProperty() {}, mergeObject: (a, b) => ({ ...a, ...b }), randomID: () => "x" }, applications: { api: { ApplicationV2: class {}, DialogV2: {} } } };
globalThis.game ??= { i18n: { lang: "es", localize: (k) => k, format: (k) => k, has: () => false }, settings: { get: () => undefined, set: async () => {} }, user: { isGM: true, id: "gm" }, release: { generation: 14 }, modules: { get: () => null } };
globalThis.CONFIG ??= { DND5E: { itemProperties: {}, weaponTypeMap: {} } };
globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
globalThis.ui ??= { notifications: { info() {}, warn() {}, error() {} } };
const { UPDATE_NOTES, notesSince } = await import(pathToFileURL(path.join(ROOT, "scripts/migrate.mjs")).href);
const { VERSION } = await import(pathToFileURL(path.join(ROOT, "scripts/constants.mjs")).href);

const cmp = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const logged = [...readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8").matchAll(/^## (\d+\.\d+\.\d+)/gm)].map(m => m[1]);
for (const v of logged.filter(v => cmp(v, "1.57.0") >= 0)) assert.ok(UPDATE_NOTES[v]?.length, `falta la nota de novedades de la ${v}`);
assert.ok(UPDATE_NOTES[VERSION]?.length, "la versión actual tiene nota");

// De la 1.59.1 a la 1.63.3: todas las intermedias, de la más nueva a la más vieja.
assert.deepEqual(notesSince("1.59.1", "1.63.3").map(n => n.version), ["1.63.3", "1.63.2", "1.63.1", "1.63.0", "1.62.0", "1.61.0", "1.60.0"]);
assert.deepEqual(notesSince("1.63.2", "1.63.3").map(n => n.version), ["1.63.3"], "una versión: solo esa");
assert.deepEqual(notesSince("1.63.3", "1.63.3"), [], "ya visto: nada");
assert.deepEqual(notesSince(undefined, "1.63.3").map(n => n.version), ["1.63.3"], "instalación nueva: solo la actual");
assert.deepEqual(notesSince("", "1.63.3").map(n => n.version), ["1.63.3"]);
assert.ok(notesSince("1.4.0", "1.63.3").length <= 8, "como mucho 8 versiones en el aviso");

console.log("update-notes: all assertions passed");
