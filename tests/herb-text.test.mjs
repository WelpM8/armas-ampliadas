// Textos de la ventana del Herbolario según el idioma (2.6.3): nombres, resúmenes y descripciones de las 293 hierbas,
// Herbal Medicine y los rótulos cortos (po/gp, usos).
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setLang } from "./herbal-i18n.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const T = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/herb-text.mjs")).href);
const { HAMUND_HERBS } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/data/hamund-herbs.mjs")).href);
const { AMETHYST_FLORA_HERBS } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/data/amethyst-dragon-flora.mjs")).href);
const { HERBAL_MEDICINE_ITEMS, HM_BY_ID } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/data/herbal-medicine.mjs")).href);
const ACC = /[áéíóúñ¿¡]/;
const ALL = [...HAMUND_HERBS, ...AMETHYST_FLORA_HERBS];
assert.ok(ALL.length >= 293, "no se pierde ninguna");
setLang("en");
for (const h of ALL) {
  const s = T.herbSummary(h);
  assert.ok(s && s.length <= 200, `${h.id}: resumen inglés vacío o largo (${s?.length})`);
  assert.doesNotMatch(s, ACC, `${h.id}: resumen en español`);
  assert.equal(T.herbNameHtml(h), `<strong>${T.esc(h.en)}</strong>`);
}
assert.match(T.herbFull("fanana").effect, /^It has 1d6 charges/);
for (const x of HERBAL_MEDICINE_ITEMS) {
  const t = T.hmText(x);
  for (const f of ["summary", "lore", "effect"]) assert.doesNotMatch(t[f], ACC, `${x.id}.${f}`);
  assert.equal(t.name, x.enName);
}
assert.equal(T.gp(12), "12 gp");
assert.equal(T.usesLabel(10), "10 uses");
setLang("es");
const fanana = HAMUND_HERBS.find(h => h.id === "fanana");
assert.equal(T.herbSummary(fanana), fanana.summary, "en español, el resumen de siempre");
assert.equal(T.herbNameHtml(fanana), `<strong>${T.esc(fanana.name)}</strong> <em>(${T.esc(fanana.en)})</em>`);
assert.equal(T.hmText(HM_BY_ID.hmAllnight).name, "Allnight (oblea)");
assert.equal(T.gp(12), "12 po");
console.log("herb-text OK");
