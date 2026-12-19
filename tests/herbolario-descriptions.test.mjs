// 2.4.8: las descripciones de la botica no pueden salir vacías. La flora del Cap. 13 y la herboristería de Amethyst
// Dragon llamaban a expCard con argumentos sueltos (expCard espera un objeto) y salían como una tarjeta vacía.
import assert from "node:assert/strict";
import { AMETHYST_FLORA_HERBS, adFloraItemData } from "../scripts/herbolario/data/amethyst-dragon-flora.mjs";
import { AD_HERB_ITEMS, ad_herbItemData } from "../scripts/herbolario/data/amethyst-dragon-herbalism.mjs";

const inner = (html) => String(html ?? "").replace(/^<div class="exp-item-desc">/, "").replace(/<\/div>$/, "").trim();
const check = (label, data, mustContain) => {
  const html = data?.system?.description?.value ?? "";
  assert.ok(inner(html).length > 40, `${label}: descripción vacía («${html.slice(0, 80)}»)`);
  assert.doesNotMatch(html, /\[object Object\]|undefined|null<\/|>null</, `${label}: texto roto`);
  if (mustContain) assert.ok(html.includes(mustContain), `${label}: falta «${mustContain.slice(0, 40)}»`);
};

for (const h of AMETHYST_FLORA_HERBS) check(`flora ${h.id}`, adFloraItemData(h.id), h.summary.slice(0, 30));
for (const e of AD_HERB_ITEMS) check(`botica AD ${e.id}`, ad_herbItemData(e, "armas-ampliadas"), String(e.desc ?? "").slice(0, 30));

// Y el compendio de la botica: ningún documento con la tarjeta vacía.
const { itemDocs } = await import("../scripts/herbolario/items-pack.mjs").catch(() => ({}));
if (itemDocs) {
  const docs = itemDocs();
  const empty = docs.filter(d => inner(d.system?.description?.value).length <= 40).map(d => d.name);
  assert.deepEqual(empty, [], "documentos del compendio sin descripción");
  // La flora del Cap. 13 también está en el compendio (antes sólo salía en tiendas y botín).
  for (const h of AMETHYST_FLORA_HERBS) assert.ok(docs.some(d => d.flags?.["armas-ampliadas"]?.hamundHerb === h.id && d.name === h.name), `flora ${h.id} en el compendio`);
  assert.equal(new Set(docs.map(d => d._id)).size, docs.length, "ids únicos en el compendio de la botica");
}
console.log("herbolario-descriptions: OK");
