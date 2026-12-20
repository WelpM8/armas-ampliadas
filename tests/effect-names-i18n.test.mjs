// Nombres de efectos en el idioma de Foundry (2.7.6): «Hierba: …», las etiquetas de OverTime de Midi-QOL y el bajón
// de la hoja de coca se veían en español con Foundry en inglés.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setLang } from "./herbal-i18n.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const { buildHerbEffectData, victimItemEffect, HERB_EFFECT_SPECS } = await imp("scripts/herbolario/data/hamund-effects.mjs");
const { HERBS_BY_ID } = await imp("scripts/herbolario/data/hamund-herbs.mjs");
const { HM_BY_ID } = await imp("scripts/herbolario/data/herbal-medicine.mjs");
const actor = { uuid: "Actor.x" };
const label = (changes) => changes.map(c => c.value).join(" ").match(/label=([^,]+)/)?.[1];

setLang("en");
assert.equal(buildHerbEffectData(actor, HERBS_BY_ID.icicleMoss).name, "Herb: Icicle Moss");
assert.equal(buildHerbEffectData(actor, { ...HM_BY_ID.hmTrollStyptic }).name, `Herb: ${HM_BY_ID.hmTrollStyptic.enName}`);
assert.equal(label(buildHerbEffectData(actor, HERBS_BY_ID.numbingBush).changes), "Numbing Bush");
assert.equal(label(HERB_EFFECT_SPECS.hmTrollStyptic.changes(actor)), "Troll Styptic");
assert.equal(label(victimItemEffect(HERBS_BY_ID.pfr_violetSlime).changes), "Violet Slime");
assert.equal(victimItemEffect(HERBS_BY_ID.pfr_bloodspinePoison).name, "Bloodspine Poison");

setLang("es");
assert.equal(buildHerbEffectData(actor, HERBS_BY_ID.icicleMoss).name, `Hierba: ${HERBS_BY_ID.icicleMoss.name}`);
assert.equal(label(victimItemEffect(HERBS_BY_ID.pfr_violetSlime).changes), "Limo violeta");
assert.equal(label(buildHerbEffectData(actor, HERBS_BY_ID.numbingBush).changes), "Arbusto adormecedor");

// Bajón de la hoja de coca: texto de lang, no fijo.
const src = readFileSync(path.join(ROOT, "scripts/engine/intoxication.mjs"), "utf8");
assert.doesNotMatch(src, /name: "Bajón de hoja de coca/);
for (const lg of ["es", "en"]) assert.ok(JSON.parse(readFileSync(path.join(ROOT, `lang/${lg}.json`), "utf8")).AA.Engine.CocaCrashEffect, `lang/${lg}: AA.Engine.CocaCrashEffect`);
console.log("effect-names-i18n OK");
