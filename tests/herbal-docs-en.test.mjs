// Fichas del compendio del Herbolario en inglés (2.6.3): dotes, conjuros y trasfondo de Hamund, útiles de herborista y
// suministros de alquimista, pociones de expedición y remedios.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setLang } from "./herbal-i18n.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
globalThis.Hooks ??= { on() {}, once() {} };
const { hamundExtraDocs } = await imp("scripts/herbolario/data/hamund-extras.mjs");
const { herbalToolsDocs } = await imp("scripts/herbolario/items-pack.mjs");
const { EXPEDITION_POTIONS, potionItemData } = await imp("scripts/herbolario/data/potions.mjs");
const { REMEDIES, remedyItemData } = await imp("scripts/herbolario/data/remedies.mjs");
const ACC = /[áéíóúñ¿¡]/;
const text = (h) => String(h ?? "").replace(/<[^>]+>/g, " ");
const check = (d) => {
  assert.doesNotMatch(d.name, ACC, `${d.name}: nombre en español`);
  assert.doesNotMatch(text(d.system.description.value) + (d.system.materials?.value ?? ""), ACC, `${d.name}: la ficha inglesa conserva español`);
};
setLang("en");
hamundExtraDocs().forEach(check);
herbalToolsDocs().forEach(check);
Object.keys(EXPEDITION_POTIONS).forEach(k => check(potionItemData(k)));
Object.keys(REMEDIES).forEach(k => check(remedyItemData(k)));
assert.deepEqual(hamundExtraDocs().map(d => d.name), ["Tincture Master", "Nature's Bounty", "Cornucopia", "Hamund's Herbal Hypodermic", "Herbal Infusion", "Herbalist (Hamund)"]);
assert.deepEqual(herbalToolsDocs().map(d => d.name), ["Herbalism Kit", "Alchemist's Supplies"]);
// Las detecciones por nombre reconocen el nombre inglés.
const H = await imp("scripts/herbolario/hamund.mjs");
const actorWith = (name) => ({ items: [{ name, type: "feat", flags: {} }] });
assert.ok(H.hasTinctureMaster(actorWith("Tincture Master")));
assert.ok(H.hasNaturesBounty(actorWith("Nature's Bounty")));
assert.ok(H.hasRipePickings(actorWith("Herbalist (Hamund)")));
setLang("es");
assert.equal(hamundExtraDocs()[0].name, "Maestría en tinturas", "en español, como siempre");
assert.equal(herbalToolsDocs()[0].name, "Útiles de herborista");
assert.match(potionItemData("explorer_1").system.description.value, /Poción de expedición/);
console.log("herbal-docs-en OK");
