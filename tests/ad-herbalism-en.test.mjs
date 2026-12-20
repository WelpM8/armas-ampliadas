// Herbolario de Amethyst Dragon en inglés (2.6.3): 81 objetos, mismos números (curva de alcoholes intacta) y nombres SRD.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setLang } from "./herbal-i18n.test.mjs";
import { numbers } from "./hamund-en.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const D = path.join(ROOT, "scripts/herbolario/data");
const { AD_HERB_ITEMS, ad_herbItemData } = await import(pathToFileURL(path.join(D, "amethyst-dragon-herbalism.mjs")).href);
const { AD_HERB_EN: EN } = await import(pathToFileURL(path.join(D, "amethyst-dragon-herbalism.en.mjs")).href);
for (const e of AD_HERB_ITEMS) {
  assert.ok(EN[e.id]?.desc, `${e.id}: falta desc`);
  assert.deepEqual(numbers(EN[e.id].desc), numbers(e.desc), `${e.id}: los números deben coincidir`);
  assert.doesNotMatch(EN[e.id].desc, /[áéíóúñ¿¡]/, `${e.id}: queda español`);
  if (e.alcoholDC) assert.match(EN[e.id].desc, new RegExp(`DC ${e.alcoholDC}\\b`), `${e.id}: la CD del alcohol (${e.alcoholDC}) debe verse en inglés`);
}
assert.deepEqual(Object.keys(EN).filter(id => !AD_HERB_ITEMS.some(e => e.id === id)), [], "ids sobrantes");
const byId = Object.fromEntries(AD_HERB_ITEMS.map(e => [e.id, e]));
assert.equal(byId["ad-alchemist-kit"].en, "Alchemist's Supplies (AD)", "nombre SRD: alchemist's supplies");
assert.equal(byId["ad-herbalist-kit"].en, "Herbalism Kit (AD)", "nombre SRD: herbalism kit");
setLang("en");
for (const e of AD_HERB_ITEMS) {
  const doc = ad_herbItemData(e, "armas-ampliadas");
  assert.doesNotMatch(doc.system.description.value.replace(/<[^>]+>/g, " "), /[áéíóúñ¿¡]/, `${e.id}: la ficha inglesa conserva español`);
}
setLang("es");
assert.match(ad_herbItemData(byId["ad-alc-ale"], "armas-ampliadas").system.description.value, /Cerveza cotidiana/, "en español, como siempre");
console.log(`ad-herbalism-en OK (${AD_HERB_ITEMS.length})`);
