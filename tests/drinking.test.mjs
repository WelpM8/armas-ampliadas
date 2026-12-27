// Beber (2.15.0): la salvación con sus consecuencias, la resaca, la costumbre y la adicción; y quitar una adicción la quita de verdad.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), url = (p) => pathToFileURL(path.join(ROOT, p)).href;
const EN = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8")), get = (k) => k.split(".").reduce((o, p) => o?.[p], EN) ?? k;
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Set);
const merge = (a, b) => { const o = a ?? {}; for (const [k, v] of Object.entries(b ?? {})) o[k] = isObj(v) && isObj(o[k]) ? merge(o[k], v) : v; return o; };
const hooks = {}, messages = [], toasts = [];
globalThis.Hooks = { on: (k, f) => { (hooks[k] ??= []).push(f); }, once() {}, callAll() {} };
globalThis.foundry = { utils: { mergeObject: merge, duplicate: structuredClone, escapeHTML: (s) => String(s) } };
globalThis.game = { i18n: { lang: "en", localize: get, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), get(k)), has: () => true }, release: { generation: 14 }, settings: { get: () => false }, modules: { get: () => null }, time: { worldTime: 1000 }, user: { isGM: true }, users: { activeGM: { isSelf: true } }, actors: [] };
globalThis.ChatMessage = { create: async (d) => { messages.push(d); return d; }, getSpeaker: () => ({}) };
globalThis.ui = { notifications: { info: (t) => toasts.push(t), warn: (t) => toasts.push(t), error: (t) => { throw new Error(t); } } };
const I = await import(url("scripts/engine/intoxication.mjs")), D = await import(url("scripts/engine/drinking.mjs")), { DRINKING, ALCOHOL } = await import(url("scripts/data/alcohol-drugs.mjs")), { MODULE_ID } = await import(url("scripts/constants.mjs"));

// Un personaje que guarda como Foundry: `setFlag` mezcla, no sustituye.
let n = 0;
function drinker(traits = {}) {
  const a = { name: "Bru", uuid: `Actor.${++n}`, isOwner: true, flags: {}, effects: [], system: { details: { level: 5 }, attributes: { exhaustion: 0 }, traits: { dr: { value: new Set(traits.dr ?? []) }, di: { value: new Set(traits.di ?? []) } } }, roll: 10 };
  a.getFlag = (s, k) => a.flags[s]?.[k]; a.setFlag = async (s, k, v) => { merge(a.flags, { [s]: { [k]: structuredClone(v) } }); };
  a.unsetFlag = async (s, k) => { const p = k.split("."), o = p.slice(0, -1).reduce((x, y) => x?.[y], a.flags[s]); if (o) delete o[p.at(-1)]; };
  a.update = async (u) => { for (const [k, v] of Object.entries(u)) { const p = k.split("."); p.slice(0, -1).reduce((x, y) => (x[y] ??= {}), a)[p.at(-1)] = v; } };
  a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const e = { id: `e${++n}`, ...d }; e.update = async (x) => { merge(e, x); }; e.delete = async () => { a.effects.splice(a.effects.indexOf(e), 1); }; a.effects.push(e); return e; });
  a.deleteEmbeddedDocuments = async (_t, ids) => { for (const id of ids) a.effects.splice(a.effects.findIndex(e => e.id === id), 1); };
  a.rollSavingThrow = async (cfg) => { a.asked = cfg; return [{ total: a.roll }]; };
  return a;
}
D.registerDrinking(); I.registerIntoxication();
const sleep = async (a) => { for (const f of hooks["dnd5e.restCompleted"]) f(a, { longRest: true }); await new Promise(r => setTimeout(r, 15)); };
const S = (a) => D.drinkingStatus(a);

// 1. Superar la salvación no emborracha; fallarla suma los niveles de esa bebida; al inmune al veneno, nada.
const bru = drinker();
assert.deepEqual(await D.drink(bru, { dc: 12, level: 1, total: 12 }), { immune: false, saved: true, gained: 0, level: 0, cured: false, calmed: false });
assert.equal((await D.drink(bru, { dc: 22, level: 3, total: 21 })).level, 3); assert.equal(S(bru).level, 3);
assert.equal((await D.drink(drinker({ di: ["poison"] }), { dc: 22, level: 3, total: 1 })).gained, 0);

// 2. Se acuesta con 3: por la mañana, sobrio y con resaca; y empieza a contar al amanecer.
await sleep(bru); assert.deepEqual([S(bru).level, S(bru).hangover, S(bru).habit], [0, true, 1]);
bru.effects.length = 0; const woke = await D.wakeUp([bru]); assert.equal(woke[0].degree, 1); assert.ok(S(bru).hangover, "el salto de la noche no se la come"); assert.equal((await D.wakeUp([bru])).length, 0, "una vez");
assert.equal(bru.effects[0].duration.seconds, DRINKING.hangoverHours * 3600); assert.ok(bru.effects[0].changes.some(c => c.key === "system.attributes.init.roll.mode")); assert.ok(!bru.effects[0].changes.some(c => /ability\.check/.test(c.key)));
assert.equal(await D.cureHangover(bru), true); assert.equal(await D.cureHangover(bru), false);
await I.setIntoxicationLevel(bru, 6); await sleep(bru); assert.equal(bru.effects.find(e => e.flags[MODULE_ID].hangover).flags[MODULE_ID].hangover, 2); assert.ok(bru.effects.find(e => e.flags[MODULE_ID].hangover).changes.some(c => /ability\.check/.test(c.key)), "la mala alcanza a todas las pruebas");
// Se le bajó antes de dormir: cuenta para la costumbre, pero no da resaca.
const listo = drinker(); await I.setIntoxicationLevel(listo, 4); await I.setIntoxicationLevel(listo, 0); await sleep(listo); assert.deepEqual([S(listo).hangover, S(listo).habit], [false, 1]);

// 3. La costumbre: tres días pasándose y una salvación; un día sin beber la baja; un día de una copa, ni sube ni baja.
messages.length = 0; assert.equal(S(bru).habit, 2); await sleep(bru); assert.equal(S(bru).habit, 1); await D.drink(bru, { dc: 5, total: 20 }); await sleep(bru); assert.equal(S(bru).habit, 1);
for (let i = 0; i < 2; i++) { await I.setIntoxicationLevel(bru, 3); await sleep(bru); }
assert.equal(S(bru).habit, 3); assert.equal(messages.filter(m => /aa-drink-habit/.test(m.content)).length, 1);
bru.roll = 15; assert.equal(await D.rollHabit(bru), true); assert.deepEqual([S(bru).habit, S(bru).addicted], [2, false]); assert.equal(await D.rollHabit(bru), undefined, "no se tira dos veces");
await I.setIntoxicationLevel(bru, 3); await sleep(bru); bru.roll = 2; assert.equal(await D.rollHabit(bru), false); assert.ok(S(bru).addicted);

// 4. La adicción usa lo de siempre: su nombre, su abstinencia, y cualquier copa la calma.
assert.equal(I.drugName("alcohol"), "Alcohol"); assert.equal(I.substanceOf("alcohol"), ALCOHOL);
assert.equal(I.expiredAddictions(bru, 1000 + 5 * 86400).length, 1); await I.applyWithdrawalEffect(bru, "alcohol"); assert.ok(S(bru).withdrawal);
game.time.worldTime = 900000; assert.ok((await D.drink(bru, { dc: 5, total: 20 })).calmed); assert.ok(!S(bru).withdrawal); assert.equal(I.getIntoxicationState(bru).addictions.alcohol.updatedAt, 900000);
await I.clearAddictionState(bru, "alcohol"); assert.equal(S(bru).addicted, false, "superarla la quita aunque setFlag mezcle"); assert.equal(I.getIntoxicationState(bru).addictions.alcohol, undefined);

// 5. El tónico antirresaca y la tarjeta de una bebida del módulo.
const tom = drinker({ dr: ["poison"] }); await D.applyHangover(tom, 1); assert.ok((await D.drink(tom, { dc: 11, level: 3, total: 1, curesHangover: true })).cured); await sleep(tom); assert.equal(S(tom).hangover, false, "no deja resaca");
tom.roll = 3; await D.rollDrink(tom, { dc: 11, level: 1 }); assert.equal(tom.asked.advantage, true, "resistente al veneno: con ventaja"); assert.equal(S(tom).level, 1); assert.match(toasts.at(-1), /1\/10/);
const card = I.buildConsumptionCard(tom, { name: "Ale" }, { id: "x", dc: 9, intoxLevel: 2 }); assert.match(card, /data-aa-drink[^>]*data-dc="9" data-level="2"/); assert.doesNotMatch(I.buildConsumptionCard(tom, { name: "Y" }, { id: "y", dc: 9, intoxLevel: 1, addiction: "low" }), /data-aa-drink/);
for (const m of [...messages.map(x => x.content), ...toasts]) assert.doesNotMatch(m, /undefined|NaN|AA\.Engine/);
console.log("DRINKING_OK");
