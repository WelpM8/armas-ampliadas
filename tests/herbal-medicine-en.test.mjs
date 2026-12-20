// Herbal Medicine en inglés (2.6.3): 34 preparados, el Códice, la dote Boticario y las hierbas medicinales.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setLang } from "./herbal-i18n.test.mjs";
import { numbers } from "./hamund-en.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const D = path.join(ROOT, "scripts/herbolario/data");
const { HERBAL_MEDICINE_ITEMS, hmItemData, hmCoreExtraDocs } = await import(pathToFileURL(path.join(D, "herbal-medicine.mjs")).href);
const { HERBAL_MEDICINE_EN: EN } = await import(pathToFileURL(path.join(D, "herbal-medicine.en.mjs")).href);
const ACC = /[áéíóúñ¿¡]/;
const text = (h) => String(h).replace(/<[^>]+>/g, " ");
for (const e of HERBAL_MEDICINE_ITEMS) {
  for (const f of ["summary", "lore", "effect", "ingredient"]) {
    if (!e[f]) continue;
    assert.ok(EN[e.id]?.[f], `${e.id}: falta ${f}`);
    assert.doesNotMatch(EN[e.id][f], ACC, `${e.id}.${f}: queda español`);
    if (f !== "lore") assert.deepEqual(numbers(EN[e.id][f]), numbers(e[f]), `${e.id}.${f}: los números deben coincidir`);
  }
}
assert.deepEqual(Object.keys(EN).filter(id => !HERBAL_MEDICINE_ITEMS.some(e => e.id === id)), [], "ids sobrantes");
setLang("en");
for (const e of HERBAL_MEDICINE_ITEMS) {
  const doc = hmItemData(e.id, 1);
  assert.equal(doc.name, e.enName, `${e.id}: nombre inglés`);
  assert.doesNotMatch(text(doc.system.description.value), ACC, `${e.id}: la ficha inglesa conserva español`);
  for (const a of Object.values(doc.system.activities)) assert.doesNotMatch(a.name, /Usar|Aplicar|Salvaci/, `${e.id}: actividad en español`);
}
assert.match(text(hmItemData("hmAntidoteKit").system.description.value), /10 uses/);
for (const d of hmCoreExtraDocs()) {
  assert.doesNotMatch(d.name, ACC, `${d._id}: nombre en español`);
  assert.doesNotMatch(text(d.system.description.value) + (d.system.requirements ?? ""), ACC, `${d._id}: la ficha inglesa conserva español`);
}
assert.deepEqual(hmCoreExtraDocs().map(d => d.name), ["Codex of Herbal Medicine", "Apothecary", "Medicinal Herbs (1 lb)"]);
setLang("es");
assert.equal(hmItemData("hmAllnight").name, "Allnight (oblea)", "en español, como siempre");
assert.match(hmItemData("hmAllnight").system.description.value, /Preparado herbal/);
assert.equal(hmCoreExtraDocs()[1].name, "Boticario");
console.log(`herbal-medicine-en OK (${HERBAL_MEDICINE_ITEMS.length})`);
