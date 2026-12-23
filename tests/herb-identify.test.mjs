// 2.7.41: lo que llega sin identificar (también lo que forrajea Expedición por Chult) se ve, se agrupa y se identifica
// desde el Herbolario y el HUD.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const LANG = { es: flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8"))), en: flat(JSON.parse(readFileSync(path.join(ROOT, "lang/en.json"), "utf8"))) };
let lang = "es", needId = true;
const setPath = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const hooks = {}, warns = [];
globalThis.foundry = {
  applications: { api: { ApplicationV2: class { constructor(o = {}) { this.options = o; } render() { return this; } }, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: { escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => structuredClone(x), debounce: (f) => f, getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), randomID: () => "x" }
};
globalThis.game = {
  i18n: { get lang() { return lang; }, has: (k) => k in LANG[lang], localize: (k) => LANG[lang][k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), LANG[lang][k] ?? k) },
  settings: { get: (m, k) => (k === "requireHerbIdentification" ? needId : undefined), set: async () => {}, register() {}, registerMenu() {} },
  user: { isGM: true, id: "gm", targets: new Set() }, modules: { get: (id) => (id === "armas-ampliadas" ? { active: true } : null) }, packs: { get: () => null }, release: { generation: 14 }, time: { worldTime: 0 }, users: { filter: () => [] }, actors: []
};
globalThis.ui = { notifications: { info() {}, warn: (t) => warns.push(t) } };
globalThis.Hooks = { on: (k, f) => { (hooks[k] ??= []).push(f); }, once() {}, callAll() {} };
globalThis.CONFIG = { DND5E: { weaponTypeMap: {} } };
globalThis.ChatMessage = { create: async (d) => d };

const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const H = await imp("scripts/herbolario/hamund.mjs"), MP = await imp("scripts/herbolario/medica-plantarum.mjs"), { HamundApp } = await imp("scripts/herbolario/apps/hamund-app.mjs"), { registerHerbolarioReady, herbolarioApi } = await imp("scripts/herbolario/register.mjs");

let nextId = 1;
function mkActor() {
  const a = { id: "a1", name: "Ana", type: "character", isOwner: true, flags: {}, items: [], effects: [], system: { skills: { sur: { total: 3 }, nat: { total: 1 } }, attributes: { prof: 2 }, abilities: { wis: { mod: 1 }, int: { mod: 0 } }, currency: { gp: 0 } } };
  a.items.get = (id) => a.items.find(i => i.id === id);
  a.getFlag = (m, k) => a.flags[m]?.[k]; a.setFlag = async (m, k, v) => { (a.flags[m] ??= {})[k] = v; };
  a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => {
    const i = { ...structuredClone(d), id: `i${nextId++}`, actor: a };
    i.getFlag = (m, k) => i.flags?.[m]?.[k];
    i.update = async (u) => { for (const [k, v] of Object.entries(u)) setPath(i, k, v); return i; };
    i.delete = async () => { a.items.splice(a.items.indexOf(i), 1); };
    a.items.push(i); return i;
  });
  return a;
}

// 1. Montones: lo mismo sin identificar va junto (un intento, no uno por hoja); nada dice qué es.
let a = mkActor();
await H.giveHamundHerb(a, "nofallLeaves", 1); await H.giveHamundHerb(a, "nofallLeaves", 2); await H.giveMedicinalHerbs(a, 2); await H.giveMedicinalHerbs(a, 3); await MP.giveMpIngredient(a, "kudzu", 1); await MP.giveMpIngredient(a, "kudzu", 1);
assert.deepEqual(H.unidentifiedHerbs(a).map(i => i.system.quantity), [3, 5, 2]);
assert.ok(a.items.every(i => i.name.startsWith("Hierba sin identificar") && i.system.identified === false));
assert.equal(H.medicinalHerbsQty(a), 0, "a granel, tampoco valen hasta saber qué son");

// 2. La ventana las enseña todas con su botón, y la pestaña de la botica no las delata.
const app = new HamundApp(); app._selectedActor = () => a; app.tab = "use";
let html = await app._renderHTML(); assert.equal((html.match(/data-action="identifyHerb"/g) ?? []).length, 3); assert.doesNotMatch(html, /Identificaciones:|kudzu/i);
await H.giveWildHerbalMed(a, "hmTrollOil", 1); app.tab = "apothecary"; html = await app._renderHTML(); assert.doesNotMatch(html, /data-action="useHm"/);
lang = "en"; app.tab = "use"; html = await app._renderHTML(); assert.doesNotMatch(html, /restantes|Identificaciones/); lang = "es";

// 3. Identificar gasta un intento; al acertar se junta con lo que ya conocía, y las de granel también se identifican.
await H.giveHamundHerb(a, "nofallLeaves", 4, { identified: true });
const leaf = H.unidentifiedHerbs(a)[0]; assert.equal((await H.identifyHamundHerb(a, leaf, { rollFn: () => 1 })).success, false); assert.equal(H.herbIdentifyBudget(a), 2);
let r = await H.identifyHamundHerb(a, leaf, { rollFn: () => 30 }); assert.equal(r.success, true); assert.equal(r.skill, "Supervivencia");
const leaves = a.items.filter(i => i.flags["armas-ampliadas"].hamundHerb === "nofallLeaves"); assert.equal(leaves.length, 1); assert.equal(leaves[0].system.quantity, 7); assert.doesNotMatch(leaves[0].name, /sin identificar/);
r = await H.identifyHamundHerb(a, H.unidentifiedHerbs(a).find(i => H.herbKind(i).id === "medicinalHerbs"), { rollFn: () => 30 }); assert.equal(r.success, true); assert.equal(H.medicinalHerbsQty(a), 5);
assert.deepEqual(await H.identifyHamundHerb(a, H.unidentifiedHerbs(a)[0], { rollFn: () => 30 }), { ok: false, reason: "noBudget", remaining: 0 });

// 4. Sin identificar no se usa desde la ficha, e identificarla desde la ficha de dnd5e también la revela.
registerHerbolarioReady();
const kudzu = H.unidentifiedHerbs(a).find(i => H.herbKind(i).id === "kudzu"), pre = (item) => hooks["dnd5e.preUseActivity"].map(f => f({ item })).includes(false);
assert.equal(pre(kudzu), true); assert.equal(warns.length, 1); assert.equal(pre(leaves[0]), false); assert.equal(pre({ flags: {} }), false);
kudzu.system.identified = true; for (const f of hooks.updateItem) f(kudzu, { system: { identified: true } }, {}, "gm"); await new Promise(res => setTimeout(res, 5));
assert.equal(kudzu.flags["armas-ampliadas"].identified, true); assert.match(kudzu.name, /kudzu/i);

// 5. Con el ajuste apagado, llegan con su nombre.
needId = false; const b = mkActor(); await H.giveMedicinalHerbs(b, 1); await H.giveHamundHerb(b, "nofallLeaves", 1); assert.equal(H.unidentifiedHerbs(b).length, 0); needId = true;

// 6. De punta a punta: lo que forrajea Expedición por Chult aparece aquí y se identifica.
const EC = path.resolve(ROOT, "../expedici-n-chult/scripts/hamund.mjs");
if (existsSync(EC)) {
  globalThis.HerbolarioAlquimia = herbolarioApi;
  const E = await import(pathToFileURL(EC).href), c = mkActor();
  await E.giveHamundHerb(c, "ghostLeaf", 2, { identified: false }); await E.giveMedicinalHerbs(c, 1, { identified: false });
  assert.equal(H.unidentifiedHerbs(c).length, 2); assert.ok(c.items.every(i => !i.flags["expedicion-chult"]));
  assert.equal((await H.identifyHamundHerb(c, c.items[0], { rollFn: () => 30 })).success, true);
}
// 7. El HUD lo enseña con cuántas son y los intentos que quedan; sin hierbas por identificar, no sale.
const { hudModel, bg3BarHTML, hudHTML } = await imp("scripts/apps/hud.mjs"), d = mkActor();
assert.doesNotMatch(bg3BarHTML(hudModel(d)), /identifyHerbs/);
await H.giveHamundHerb(d, "ghostLeaf", 2); await H.giveHamundHerb(d, "nofallLeaves", 1);
for (const bar of [bg3BarHTML(hudModel(d)), hudHTML(hudModel(d))]) { assert.match(bar, /data-aa-hud="identifyHerbs"/); assert.match(bar, /2 sin identificar\. Intentos hasta el próximo descanso: 3/); }
console.log("herb-identify: OK");
