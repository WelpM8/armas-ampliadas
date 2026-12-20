// Descripciones inglesas de las 247 hierbas de Hamund (2.6.2): completas y con los mismos números que el español.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { HAMUND_DESCRIPTIONS: ES } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/data/hamund-descriptions.mjs")).href);
const { HAMUND_DESCRIPTIONS_EN: EN } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/data/hamund-descriptions.en.mjs")).href);
export const numbers = (t) => (String(t ?? "").replace(/\bonce\b/gi, "1").replace(/\btwice\b/gi, "2").replace(/<[^>]+>/g, " ").match(/\d+(?:d\d+)?(?:[.,]\d+)?/g) ?? []).map(n => n.replace(",", ".")).sort();
const missing = Object.keys(ES).filter(id => !EN[id]?.effect && ES[id]?.effect);
assert.deepEqual(missing, [], `faltan en inglés (${missing.length}): ${missing.slice(0, 12).join(", ")}…`);
const extra = Object.keys(EN).filter(id => !ES[id]);
assert.deepEqual(extra, [], "ids ingleses que no existen en español");
for (const [id, es] of Object.entries(ES)) {
  for (const f of ["effect", "note"]) {
    if (!es[f]) continue;
    assert.deepEqual(numbers(EN[id][f]), numbers(es[f]), `${id}.${f}: los números deben coincidir`);
  }
  if (es.lore) assert.ok(EN[id].lore, `${id}: falta lore`);
  for (const f of ["lore", "effect", "note"]) if (EN[id]?.[f]) assert.doesNotMatch(EN[id][f], /[áéíóúñ¿¡]/, `${id}.${f}: queda español`);
}
console.log(`hamund-en OK (${Object.keys(EN).length})`);
