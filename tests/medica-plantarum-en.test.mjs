// Medica Plantarum en inglés (2.6.3): 99 ingredientes, 41 fórmulas, rótulos y fichas.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setLang } from "./herbal-i18n.test.mjs";
import { numbers } from "./hamund-en.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const D = path.join(ROOT, "scripts/herbolario/data");
const M = await import(pathToFileURL(path.join(D, "medica-plantarum.mjs")).href);
const { MP_ING_EN, MP_REC_EN, MP_LABEL_EN } = await import(pathToFileURL(path.join(D, "medica-plantarum.en.mjs")).href);
const ACC = /[áéíóúñ¿¡]/;
const text = (h) => String(h).replace(/<[^>]+>/g, " ");
for (const i of M.MP_INGREDIENTS) {
  assert.ok(MP_ING_EN[i.id], `${i.id}: falta summary`);
  assert.doesNotMatch(MP_ING_EN[i.id], ACC, `${i.id}: queda español`);
  assert.deepEqual(numbers(MP_ING_EN[i.id]), numbers(i.summary), `${i.id}: los números deben coincidir`);
}
for (const r of M.MP_RECIPES) {
  assert.ok(MP_REC_EN[r.id], `${r.id}: falta effect`);
  assert.doesNotMatch(MP_REC_EN[r.id], ACC, `${r.id}: queda español`);
  assert.deepEqual(numbers(MP_REC_EN[r.id]), numbers(r.effect), `${r.id}: los números deben coincidir`);
  for (const q of r.ingredients) if (q.label) assert.ok(MP_LABEL_EN[q.label], `rótulo sin inglés: ${q.label}`);
}
setLang("en");
for (const i of M.MP_INGREDIENTS) {
  const d = M.mpIngredientItemData(i.id);
  assert.equal(d.name, i.en);
  assert.doesNotMatch(text(d.system.description.value), ACC, `${i.id}: la ficha inglesa conserva español`);
}
for (const r of M.MP_RECIPES) {
  const d = M.mpPotionItemData(r.id, 1, { dcMod: 2 });
  assert.equal(d.name, r.en);
  assert.doesNotMatch(text(d.system.description.value), ACC, `${r.id}: la ficha inglesa conserva español`);
  for (const a of Object.values(d.system.activities)) assert.doesNotMatch(a.name, /Beber|Usar|Aplicar|Exhalar/, `${r.id}: actividad en español`);
  for (const e of d.effects) assert.equal(e.name, r.en);
}
assert.match(text(M.mpPotionItemData("mpAnimalFriendship", 1, { dcMod: 2 }).system.description.value), /animal friendship \(DC 15\)/, "la CD ajustada se ve en inglés");
assert.equal(M.mpIngName("kudzu"), "Kudzu");
assert.equal(M.mpLabel("Algas o Quelpo"), "Algae or Kelp");
setLang("es");
assert.equal(M.mpPotionItemData("mpHealingBasic").name, "Poción de curación básica (Healing Potion, Basic)", "en español, como siempre");
assert.match(M.mpPotionItemData("mpAnimalFriendship", 1, { dcMod: 2 }).system.description.value, /CD 15/);
assert.equal(M.mpLabel("Algas o Quelpo"), "Algas o Quelpo");
console.log(`medica-plantarum-en OK (${M.MP_INGREDIENTS.length} + ${M.MP_RECIPES.length})`);
