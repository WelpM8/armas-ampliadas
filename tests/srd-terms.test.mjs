// Vocabulario oficial del SRD 5.1 (2.6.0): el módulo reconoce las herramientas por su nombre oficial en español e inglés.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
globalThis.game = { i18n: { lang: "es", localize: (k) => k, format: (k) => k, has: () => false }, settings: { get: () => true } };
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "") } };
const { hasHerbalismKit } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/hamund.mjs")).href);
const actorWith = (name, baseItem = "") => ({ items: [{ name, system: { type: { baseItem } } }] });
for (const n of ["Útiles de herborista", "útiles de herborista", "Herbalism Kit", "Útiles de herbolario", "Kit de herbolario"]) assert.equal(hasHerbalismKit(actorWith(n)), true, `reconoce «${n}»`);
assert.equal(hasHerbalismKit(actorWith("Mochila", "herbalism")), true, "o por la clave de dnd5e");
assert.equal(hasHerbalismKit(actorWith("Útiles de envenenador")), false);
// Glosario (docs/glosario-srd.md): ningún texto visible usa formas no oficiales.
{
  const { srdGuard } = await import(pathToFileURL(path.join(ROOT, "tests/srd-guard.mjs")).href);
  const hits = srdGuard(ROOT);
  assert.deepEqual(hits, [], `términos no oficiales:\n${hits.join("\n")}`);
}
console.log("srd-terms OK");
