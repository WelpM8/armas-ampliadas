import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 1.72.0: los objetos mágicos con nombre propio (Forged in Magic, Nybor, Archer's Armory, munición encantada) van aparte:
// carpeta propia en los compendios y página propia en el manual; fuera de las listas de armas, armaduras y munición.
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
const { CATALOG } = await imp("data/catalog.mjs");
const { isMagicItem, magicItemText } = await imp("magic-items.mjs");
const { folderKeyOf, buildFolders, buildAll } = await imp("build.mjs");
const { manualPages } = await imp("manual.mjs");
const entry = (id) => CATALOG.find(e => e.id === id);

assert.equal(isMagicItem(entry("fimr-blade-of-natus")), true, "La Hoja de Natüs es un objeto mágico");
assert.equal(isMagicItem(entry("nyb-deflecting-club")), true);
assert.equal(isMagicItem(entry("fimr-siege-white")), true, "munición de asedio mágica (común, pero mágica)");
assert.equal(isMagicItem(entry("longsword")), false);
assert.equal(isMagicItem(entry("acid-bulb")), false, "el bulbo ácido es alquímico, no mágico");
assert(magicItemText(entry("fimr-blade-of-natus")).length > 40, "cada objeto mágico trae su efecto");

// Compendios: carpeta «Objetos mágicos» por rareza en armas, armaduras y munición.
assert.equal(folderKeyOf(entry("fimr-blade-of-natus")), "magic-legendary");
assert.equal(folderKeyOf(entry("nyb-protective-shield")), "magic-uncommon");
assert.equal(folderKeyOf(entry("longsword")), "martialM");
const folders = buildFolders();
for (const pack of ["armas", "armaduras", "municion"]) assert(folders[pack].some(f => f.name === "Objetos mágicos"), `${pack}: carpeta Objetos mágicos`);
const armas = buildAll().armas;
const natus = armas.find(d => d.flags["armas-ampliadas"].id === "fimr-blade-of-natus");
const magicRoot = folders.armas.find(f => f.name === "Objetos mágicos")._id;
assert.equal(folders.armas.find(f => f._id === natus.folder)?.folder, magicRoot, "la Hoja de Natüs está dentro de Objetos mágicos");

// Manual: las listas de armas sin objetos mágicos; página propia con todos.
const pages = manualPages();
const mart = pages.find(p => p.name === "Armas: Marciales").text.content;
assert(!mart.includes("Natüs") && mart.includes("Espada larga"), "Armas marciales sin la Hoja de Natüs");
const armor = pages.find(p => p.name === "Armaduras y escudos").text.content;
assert(!armor.includes("Escudo protector"), "Armaduras y escudos sin escudos mágicos");
const magic = pages.find(p => p.name.startsWith("Objetos mágicos")).text.content;
// Sin las tablas que algunas descripciones llevan dentro (p. ej. las de tirada).
const outer = magic.replace(/<table class="aa-item-table">.*?<\/table>/gs, "");
const nMagic = CATALOG.filter(isMagicItem).length;
assert(magic.includes("Natüs") && magic.includes("Escudo protector") && magic.includes("Munición de asedio"), "la página de objetos mágicos los recoge");
assert.equal((outer.match(/<tr>/g) ?? []).length - (outer.match(/<thead>/g) ?? []).length, nMagic, `los ${nMagic} objetos mágicos están en la página`);
// «Se parece a…» del arma improvisada: sólo armas de equipo (un objeto no se parece a la Hoja de Natüs).
const { resembleOptions } = await imp("improvised.mjs");
assert.equal(resembleOptions().filter(o => isMagicItem(entry(o.id))).length, 0, "«Se parece a…» sin armas mágicas");
assert(resembleOptions().some(o => o.id === "longsword"));
console.log("magic-items: OK");
