// 2.4.12: las fichas de Armería sacadas de The Amethyst Dragon's Hoard of Everything (alquimia, munición, calzado,
// equipo, minerales, materiales y metales) son descripciones completas del libro y cuadran con la automatización.
// Antes eran resúmenes de una línea, varios inventados (el keth era una «herramienta multiuso»; es una pelota orca).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AMETHYST_GEAR } from "../scripts/data/amethyst-dragon-gear.mjs";

const Gear = (l) => JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url), "utf8")).AA.Gear;
for (const [l, dcWord] of [["es", "CD "], ["en", "DC "]]) {
  const S = Gear(l);
  for (const g of AMETHYST_GEAR) {
    const t = S[g.id];
    const tag = `${l} ${g.id}`;
    assert.equal(typeof t, "string", `${tag}: sin texto`);
    const paras = t.split(/\n\s*\n/);
    assert.ok(paras.length >= 2, `${tag}: debe tener entradilla + reglas`);
    assert.ok(!paras[0].includes(":"), `${tag}: la entradilla no lleva «:»`);
    if (g.use?.dc) assert.ok(t.includes(dcWord + (g.use.dc === "dex" ? { es: "de 8 +", en: "of 8 +" }[l] : g.use.dc)), `${tag}: no menciona ${dcWord}${g.use.dc}`);
    for (const d of g.use?.damage ?? []) assert.ok(t.includes(`${d[0]}d${d[1]}`), `${tag}: no menciona ${d[0]}d${d[1]}`);
  }
}
const G = Object.fromEntries(AMETHYST_GEAR.map(g => [g.id, g]));
assert.deepEqual([G["ad-dragons-egg"].use.dc, G["ad-dragons-egg"].use.area, G["ad-dragons-egg"].use.damage], [15, ["radius", 20], [[4, 6, "fire"], [4, 6, "thunder"]]], "huevo de dragón del libro");
assert.equal(G["ad-thunderstone"].use.damage, undefined, "la piedra de trueno solo ensordece");
assert.ok(G["ad-thunderstone"].use.deaf);
assert.equal(G["ad-witchs-frost"].use.type, "attack", "escarcha de bruja: ataque, sin salvación");
assert.equal(G["ad-vendars-purple-mistake"].use.damage, undefined, "el error de Vendar es una bebida, no una bomba");
assert.deepEqual(G["ad-arrow-acid"].use.damage, [[1, 4, "acid"]]);
console.log("amethyst-dragon-descriptions: OK");
