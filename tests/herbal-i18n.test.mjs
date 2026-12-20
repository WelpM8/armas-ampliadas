// Herbolario bilingüe (2.6.1): el idioma lo decide Foundry; en español todo queda como estaba.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => (v && typeof v === "object" ? Object.assign(a, flat(v, `${p}${k}.`)) : (a[`${p}${k}`] = v, a)), {});
const LANG = { es: flat(JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"))), en: flat(JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8"))) };
export const setLang = (lang) => { globalThis.game = { i18n: { lang, localize: (k) => LANG[lang]?.[k] ?? k, has: (k) => k in (LANG[lang] ?? {}), format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), LANG[lang]?.[k] ?? k) }, settings: { get: () => true } }; };
setLang("es");
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "") } };
const { L, herbLang, HT, rarityLabel } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/i18n.mjs")).href);

assert.equal(herbLang(), "es");
assert.equal(L({ es: "Hierba", en: "Herb" }), "Hierba");
assert.equal(rarityLabel("veryRare"), "Muy rara");
setLang("en");
assert.equal(herbLang(), "en");
assert.equal(L({ es: "Hierba", en: "Herb" }), "Herb");
assert.equal(L({ es: "Solo español" }), "Solo español", "si falta el inglés, se ve el español (nunca vacío)");
assert.equal(L("texto plano"), "texto plano");
assert.equal(rarityLabel("veryRare"), "Very rare");
setLang("fr");
assert.equal(herbLang(), "en", "otros idiomas: inglés");
setLang("en");
assert.equal(HT("WindowTitle"), "Herbalism & Apothecary");
// Piezas de la ventana y del motor (fase 2).
{
  globalThis.Hooks ??= { on() {}, once() {} };
  const H = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/hamund.mjs")).href);
  const { HERBS_BY_ID } = await import(pathToFileURL(path.join(ROOT, "scripts/herbolario/data/hamund-herbs.mjs")).href);
  setLang("en");
  assert.equal(H.herbName(HERBS_BY_ID.nofallLeaves), "Nofall Leaves");
  const r = await H.rollHerbRandomEffect("blightedPollen", { postChat: false, rollFn: () => 1 });
  assert.equal(r.text, "Blinded");
  assert.equal(HT("Identified", { herb: "Nofall Leaves", total: 14, dc: 10 }), "Identified! Nofall Leaves (14 vs DC 10)");
  assert.equal(HT("UnidentifiedName", { rarity: rarityLabel("rare") }), "Unidentified herb (Rare)");
  setLang("es");
  assert.equal(H.herbName(HERBS_BY_ID.nofallLeaves), "Hojas antihundimiento");
  assert.equal((await H.rollHerbRandomEffect("blightedPollen", { postChat: false, rollFn: () => 1 })).text, "Cegada", "en español, como siempre");
  assert.equal(HT("Identified", { herb: "Hojas antihundimiento", total: 14, dc: 10 }), "¡Identificada! Hojas antihundimiento (14 vs CD 10)");
}
console.log("herbal-i18n OK");
