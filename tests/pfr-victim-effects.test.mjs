// Venenos y peligros de Plants and Fungi of the Realms (2.7.5): su estado (paralizado, inconsciente…) es para la VÍCTIMA
// que falla la salvación, no para quien usa el objeto. Va como efecto de la ficha enlazado a la salvación (botón
// «aplicar» de dnd5e en la tarjeta); usarlo desde la hoja no se lo aplica al usuario ni cuenta como hierba ingerida.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
globalThis.game = { i18n: { lang: "es", localize: (k) => k, format: (k) => k }, settings: { get: () => true }, modules: { get: () => null }, time: { worldTime: 0 }, user: { isGM: true }, users: { activeGM: { isSelf: true } }, release: { generation: 14 } };
globalThis.Hooks = { on: () => {}, once: () => {}, callAll: () => {} };
globalThis.foundry = { utils: { mergeObject: (a, b) => ({ ...a, ...b }), duplicate: (x) => structuredClone(x) } };
const { herbItemData } = await import(url("scripts/herbolario/data/hamund-herbs.mjs"));
const { HERB_EFFECT_SPECS, isVictimEffect } = await import(url("scripts/herbolario/data/hamund-effects.mjs"));
const { handleSheetHerbUse, useHamundHerb } = await import(url("scripts/herbolario/hamund.mjs"));

const VICTIM = ["pfr_bloodspinePoison", "pfr_calacazaPoison", "pfr_chokingCinderFungus", "pfr_devilsCrownOil", "pfr_dragonsBreathPoison", "pfr_firethornPoison", "pfr_greenSleepingDust", "pfr_maragaPoison", "pfr_scarletHeartMushroom", "pfr_serpentSweatPoison", "pfr_tormentToadstool", "pfr_violetSlime"];
const mkActor = () => {
  const flags = {}; const created = [];
  return { created, name: "Tester", uuid: "Actor.t", flags, effects: [], getFlag: (ns, k) => flags[ns]?.[k], setFlag: async (ns, k, v) => { (flags[ns] ??= {})[k] = v; }, unsetFlag: async (ns, k) => { if (flags[ns]) delete flags[ns][k]; }, toggleStatusEffect: async () => {}, createEmbeddedDocuments: async (t, docs) => { created.push(...docs); return docs; }, deleteEmbeddedDocuments: async () => [] };
};
for (const id of VICTIM) {
  assert.ok(isVictimEffect(id), `${id}: su efecto es para la víctima`);
  const doc = herbItemData(id, 1);
  const act = Object.values(doc.system.activities)[0];
  assert.equal(act.type, "save", `${id}: actividad de salvación`);
  const ef = doc.effects?.[0];
  assert.ok(ef, `${id}: la ficha lleva el efecto`);
  assert.equal(ef.transfer, false, `${id}: el efecto no pasa al portador`);
  assert.deepEqual(act.effects, [{ _id: ef._id, onSave: false }], `${id}: el efecto va enlazado a la salvación fallida`);
  assert.equal(ef._id.length, 16);
  if (HERB_EFFECT_SPECS[id].statuses) assert.deepEqual(ef.statuses, HERB_EFFECT_SPECS[id].statuses);
  const actor = mkActor();
  const res = await handleSheetHerbUse(actor, { ...doc, actor, update: async () => {}, delete: async () => {} });
  assert.equal(res.ok, true);
  assert.equal(actor.created.length, 0, `${id}: a quien lo usa no se le aplica nada`);
  assert.equal(actor.flags["armas-ampliadas"]?.hamundActive, undefined, `${id}: no cuenta como hierba ingerida`);
}
// Desde la pestaña «Usar» de la ventana tampoco: se avisa para lanzar la salvación del propio objeto.
{
  const actor = mkActor();
  const doc = herbItemData("pfr_greenSleepingDust", 1);
  let updated = false;
  const res = await useHamundHerb(actor, { ...doc, actor, update: async () => { updated = true; }, delete: async () => {} });
  assert.equal(res.reason, "victim");
  assert.equal(updated, false, "no gasta un uso");
  assert.equal(actor.created.length, 0);
}
assert.equal(Object.values(herbItemData("pfr_bloodspinePoison").system.activities)[0].save.dc.formula, "5");
assert.match(herbItemData("pfr_violetSlime").effects[0].changes[0].value, /damageRoll=2d6,damageType=acid/);
// Butterspice Weed sí es para quien lo fuma: se le aplica como siempre.
assert.equal(isVictimEffect("pfr_butterspiceWeed"), false);
const smoker = mkActor();
const weed = herbItemData("pfr_butterspiceWeed", 1);
await handleSheetHerbUse(smoker, { ...weed, actor: smoker, update: async () => {}, delete: async () => {} });
assert.equal(smoker.created.length, 1, "Butterspice se aplica a quien lo usa");
console.log("pfr-victim-effects OK");
