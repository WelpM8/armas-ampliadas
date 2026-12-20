// Flora de Amethyst Dragon en inglés (2.6.3): resumen y ambientación de las 24 plantas, mismos números, actividades en inglés.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setLang } from "./herbal-i18n.test.mjs";
import { numbers } from "./hamund-en.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const D = path.join(ROOT, "scripts/herbolario/data");
const { AMETHYST_FLORA_HERBS, adFloraItemData } = await import(pathToFileURL(path.join(D, "amethyst-dragon-flora.mjs")).href);
const { AMETHYST_FLORA_EN: EN } = await import(pathToFileURL(path.join(D, "amethyst-dragon-flora.en.mjs")).href);
const SPANISH = /[áéíóúñ¿¡]|\b(Usar|Aplicar|Salv\.|CD)\b/;
for (const h of AMETHYST_FLORA_HERBS) {
  const en = EN[h.id];
  assert.ok(en?.summary, `${h.id}: falta summary`);
  if (h.flavor) assert.ok(en.flavor, `${h.id}: falta flavor`);
  assert.deepEqual(numbers(en.summary), numbers(h.summary), `${h.id}.summary: los números deben coincidir`);
  for (const f of ["summary", "flavor"]) if (en[f]) assert.doesNotMatch(en[f], /[áéíóúñ¿¡]/, `${h.id}.${f}: queda español`);
}
assert.deepEqual(Object.keys(EN).filter(id => !AMETHYST_FLORA_HERBS.some(h => h.id === id)), [], "ids sobrantes");
setLang("en");
for (const h of AMETHYST_FLORA_HERBS) {
  const doc = adFloraItemData(h.id);
  for (const a of Object.values(doc.system.activities)) assert.doesNotMatch(a.name, SPANISH, `${h.id}: actividad en español: ${a.name}`);
  assert.doesNotMatch(doc.system.description.value.replace(/<[^>]+>/g, " "), /[áéíóúñ¿¡]/, `${h.id}: la ficha inglesa conserva español`);
}
assert.equal(adFloraItemData("ad_hellPepper").system.activities.adFloraSave00001.name, "Use Hell Pepper (Con save DC 18)");
assert.equal(adFloraItemData("ad_umbraleaf").system.activities.adFloraHeal00001.name, "Apply Umbraleaf (4d4 + 4)");
setLang("es");
assert.equal(adFloraItemData("ad_hellPepper").system.activities.adFloraSave00001.name, "Usar Chile del infierno (Salv. CON CD 18)", "en español, como siempre");
console.log(`ad-flora-en OK (${AMETHYST_FLORA_HERBS.length})`);
