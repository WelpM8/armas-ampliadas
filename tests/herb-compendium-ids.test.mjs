// Ids del compendio de hierbas estables (2.7.5): no dependen de la posición en HAMUND_HERBS. Una hierba nueva puede
// ir en cualquier sitio de la lista visible, pero su id se añade al final de HAMUND_COMPENDIUM_ORDER. Si no, los ids de
// todas las hierbas de detrás cambian y los enlaces del compendio (y los objetos copiados de él) apuntan a otra hierba.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import "./herbal-i18n.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
globalThis.Hooks ??= { on() {}, once() {} };
const { herbalCompendiumId, hamundHerbDocs } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/items-pack.mjs")).href);
const { HAMUND_HERBS } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/data/hamund-herbs.mjs")).href);
const FIXED = JSON.parse(readFileSync(path.join(ROOT, "tests/fixtures/herb-compendium-ids-2.6.4.json"), "utf8"));

// 1. Las 247 hierbas de la 2.6.4 conservan su id.
for (const [id, docId] of Object.entries(FIXED)) assert.equal(herbalCompendiumId("herb", id), docId, `${id}: su id del compendio cambió`);
// 2. Todas las hierbas tienen id, sin repetir, y el compendio usa esos ids.
const ids = HAMUND_HERBS.map(h => herbalCompendiumId("herb", h.id));
assert.ok(ids.every(Boolean), "hay hierbas sin id de compendio (falta añadirlas al final de HAMUND_COMPENDIUM_ORDER)");
assert.equal(new Set(ids).size, ids.length, "ids repetidos");
assert.deepEqual(hamundHerbDocs().map(d => d._id), ids);
// 3. Las nuevas van detrás de las antiguas.
assert.equal(herbalCompendiumId("herb", "polypad"), "expHamHrb0000248");
assert.ok(ids.filter(id => !Object.values(FIXED).includes(id)).every(id => Number(id.slice(9)) > 247));
console.log(`herb-compendium-ids OK (${ids.length})`);
