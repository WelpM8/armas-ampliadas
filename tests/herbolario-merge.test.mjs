import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HERB_BIOMES, HAMUND_HERBS } from "../scripts/herbolario/data/hamund-herbs.mjs";
import { AMETHYST_FLORA_HERBS, AMETHYST_FLORA_BY_ID } from "../scripts/herbolario/data/amethyst-dragon-flora.mjs";
import { AD_HERB_ITEMS } from "../scripts/herbolario/data/amethyst-dragon-herbalism.mjs";
import { AD_GEAR } from "../scripts/data/alcohol-drugs.mjs";
import { buildCatalogItem, catalogEntries } from "../scripts/herbolario/aa-bridge.mjs";
import { giveHamundHerb } from "../scripts/herbolario/hamund.mjs";
import { biomeForChultZone } from "../scripts/herbolario/zones.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mod = JSON.parse(readFileSync(path.join(ROOT, "module.json"), "utf8"));

// 1. Identidad segura (id técnico preservado, nombre visible actualizado)
assert.equal(mod.id, "armas-ampliadas", "El id técnico debe seguir siendo armas-ampliadas");
assert.equal(mod.title, "Armería y Botica Ampliadas", "El título visible debe estar unificado");
const { VERSION } = await import("../scripts/constants.mjs");
assert.equal(mod.version, VERSION, "module.json y constants.mjs con la misma versión");
assert.ok(mod.styles.includes("styles/herbolario.css"), "Debe incluir styles/herbolario.css");
assert.ok(mod.relationships?.conflicts?.some(c => c.id === "herbolario-y-alquimia"), "Debe marcar conflicto con herbolario-y-alquimia independiente");

// 2. Idiomas fusionados sin colisiones
for (const lang of ["es", "en"]) {
  const dict = JSON.parse(readFileSync(path.join(ROOT, `lang/${lang}.json`), "utf8"));
  assert.ok(dict.AA && typeof dict.AA === "object", `${lang}: bloque AA presente`);
  assert.ok(dict.EXP && typeof dict.EXP === "object", `${lang}: bloque EXP (herbolario) presente`);
}

// 3. Hamund intacto + flora de Capítulo 13 adaptada al esquema de Hamund
assert.ok(HAMUND_HERBS.length >= 247, `Hamund intacto (${HAMUND_HERBS.length} hierbas)`);
assert.equal(AMETHYST_FLORA_HERBS.length, 24, "24 plantas/hongos de Capítulo 13 adaptados");
const biomeSet = new Set(HERB_BIOMES);
const seen = new Set();
for (const h of AMETHYST_FLORA_HERBS) {
  assert.ok(biomeSet.has(h.env), `Bioma válido para ${h.id}: ${h.env}`);
  assert.ok(["common", "rare"].includes(h.rarity), `Rareza válida para ${h.id}: ${h.rarity}`);
  assert.ok(h.price > 0, `Precio positivo para ${h.id}`);
  assert.ok(typeof h.prep === "boolean", `Campo prep booleano para ${h.id}`);
  assert.ok(!seen.has(h.id), `Sin IDs duplicados: ${h.id}`);
  seen.add(h.id);
}
assert.ok(AMETHYST_FLORA_BY_ID.ad_blueYew?.alcoholLink === "ad-alc-sapphiriate", "Blue Yew enlazado a Sapphiriate");
assert.ok(AMETHYST_FLORA_BY_ID.ad_iceLandPoppy?.tags.includes("drug"), "Ice Land Poppy etiquetada como drug");
assert.ok(AMETHYST_FLORA_BY_ID.ad_darkOpalTea?.tags.includes("addiction"), "Dark Opal Tea etiquetada como addiction");

// 4. Alcohol y toxicidad preservados + Alcohol & Drugs de armas-ampliadas intacto
assert.equal(AD_HERB_ITEMS.length, 81, "81 ítems de Amethyst Dragon herbolario intactos");
const orcish = AD_HERB_ITEMS.find(i => i.id === "ad-alc-orcish-rotgut");
assert.ok(orcish, "Orcish Rotgut presente");
assert.equal(orcish.alcoholDC, 18, "Orcish Rotgut usa el grado Extremo: 18 (16 orcos/semiorcos)");
assert.equal(orcish.toxicity, "alta", "Orcish Rotgut mantiene toxicity: alta");
const withTox = AD_HERB_ITEMS.filter(i => i.alcoholDC != null);
for (const b of withTox) {
  assert.ok(["baja", "media", "alta"].includes(b.toxicity), `Toxicidad válida en ${b.id}: ${b.toxicity}`);
}
assert.ok(AD_GEAR.length >= 80, `Alcohol & Drugs original intacto (${AD_GEAR.length} ítems)`);

const cat = catalogEntries();
const adFloraCat = cat.filter(e => e.book === "amethystDragon" && e.cat === "herbs");
assert.equal(adFloraCat.length, 24, "Las 24 plantas del Cap. 13 deben exponerse en catalogEntries()");

const builtBlueYew = buildCatalogItem("hya_adflora_ad_blueYew", 2);
assert.ok(builtBlueYew, "buildCatalogItem crea Tejo azul");
assert.equal(builtBlueYew.system.quantity, 2);
assert.equal(builtBlueYew.flags["armas-ampliadas"].alcoholLink, "ad-alc-sapphiriate");
assert.equal(builtBlueYew.flags["herbolario-y-alquimia"].hamundHerb, "ad_blueYew");

const builtFaerie = buildCatalogItem("hya_adflora_ad_greenFaerieMushroom", 1);
assert.equal(builtFaerie.flags["armas-ampliadas"].toxicity, "alta", "Toxicity alta en Hongo hada verde");
assert.equal(builtFaerie.flags["armas-ampliadas"].toxDC, 12, "toxDC 12 en Hongo hada verde");
assert.ok(builtFaerie.system.activities?.adFloraSave00001, "Actividad save dnd5e 6.1+ generada");
assert.ok(builtFaerie.flags["midi-qol"], "Flags midi-qol presentes");
assert.deepEqual(builtFaerie.flags["ac5e"]?.riderStatuses, ["poisoned"], "Flags ac5e presentes");
assert.deepEqual(builtFaerie.flags["automated-conditions-5e"]?.riderStatuses, ["poisoned"], "Flags automated-conditions-5e presentes");

const builtUmbra = buildCatalogItem("hya_adflora_ad_umbraleaf", 1);
assert.ok(builtUmbra.system.activities?.adFloraHeal00001, "Actividad heal dnd5e 6.1+ en Umbraleaf");

const created = [];
const mockActor = { items: [], createEmbeddedDocuments: async (_t, docs) => { created.push(...docs); return docs; } };
await giveHamundHerb(mockActor, "ad_blueYew", 1, { rand: () => 0.1 });
assert.equal(created.length, 1, "giveHamundHerb entrega Tejo azul");
assert.equal(created[0].flags["armas-ampliadas"].hamundHerb, "ad_blueYew");
assert.ok(created[0].system.activities, "giveHamundHerb incluye actividades dnd5e 6.1+");

assert.equal(biomeForChultZone("deepJungle"), "swamp", "deepJungle → swamp");
assert.equal(biomeForChultZone("coastalJungle"), "forest", "coastalJungle → forest");
assert.equal(biomeForChultZone("ruins"), "cave", "ruins → cave");
assert.equal(biomeForChultZone("wasteland"), "desert", "wasteland → desert");

console.log(`herbolario-merge: all assertions passed (${HAMUND_HERBS.length} Hamund + ${AMETHYST_FLORA_HERBS.length} AD Cap. 13 + ${AD_HERB_ITEMS.length} AD botica + ${AD_GEAR.length} Alcohol & Drugs)`);
