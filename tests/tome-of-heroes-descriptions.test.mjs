// 2.4.11: las fichas de Tome of Heroes (equipo del Cap. 4, objetos y armas mágicas del Cap. 7, munición) son
// descripciones completas sacadas del libro, y lo que dicen cuadra con la automatización. Antes eran resúmenes de una
// línea, varios inventados (la jabalina de teletransporte movía al portador; los venenos tenían CD y daños ajenos al libro).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOH_GEAR, TOH_MAGIC_WEAPONS } from "../scripts/data/tome-of-heroes.mjs";

const AA = (l) => JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url), "utf8")).AA;
const KEYS = [
  ...TOH_GEAR.map(g => ["Gear", g.id]),
  ...TOH_MAGIC_WEAPONS.map(w => ["Special", w.id]),
  ["Special", "toh-phase-arrow"], ["Special", "toh-shattershot-arrow"],
  ["ItemDesc", "toh-alchemical-bolts"], ["ItemDesc", "toh-paper-cartridges"]
];

for (const [l, dcWord] of [["es", "CD "], ["en", "DC "]]) {
  const S = AA(l);
  for (const [sec, id] of KEYS) {
    const t = S[sec]?.[id];
    const tag = `${l} ${sec}.${id}`;
    assert.equal(typeof t, "string", `${tag}: sin texto`);
    const paras = t.split(/\n\s*\n/);
    assert.ok(paras.length >= 2, `${tag}: debe tener entradilla + reglas`);
    assert.ok(!paras[0].includes(":"), `${tag}: la entradilla no lleva «:»`);
  }
  for (const g of TOH_GEAR) {
    const t = S.Gear[g.id];
    if (g.use?.dc) assert.ok(t.includes(dcWord + g.use.dc), `${l} ${g.id}: no menciona ${dcWord}${g.use.dc}`);
    for (const d of g.use?.damage ?? []) assert.ok(t.includes(`${d[0]}d${d[1]}`), `${l} ${g.id}: no menciona ${d[0]}d${d[1]}`);
  }
  // La jabalina teletransporta al objetivo (Sabiduría CD 13), no al portador.
  assert.ok(S.Special["toh-javelin-of-teleportation"].includes(dcWord + "13"), `${l}: jabalina con su CD 13`);
}

// Datos corregidos con el libro.
const G = Object.fromEntries(TOH_GEAR.map(g => [g.id, g]));
const use = (id) => G[id].use;
assert.equal(use("toh-poison-bee-venom").dc, 15);
assert.ok(use("toh-poison-bee-venom").paralyze);
assert.deepEqual([use("toh-poison-gu").dc, use("toh-poison-gu").damage], [19, [[10, 10, "poison"]]]);
assert.deepEqual([use("toh-poison-karaskara").dc, use("toh-poison-karaskara").damage], [13, [[3, 6, "poison"]]]);
assert.deepEqual([use("toh-poison-monkshood").dc, use("toh-poison-monkshood").damage], [13, [[4, 6, "poison"]]]);
assert.equal(use("toh-poison-maddening-blindness").dc, 15);
assert.equal(use("toh-poison-shadowmaker").dc, 19);
assert.equal(use("toh-poison-shadowmaker").damage, undefined, "hacedor de sombras no hace daño directo");
assert.equal(use("toh-poison-sweet-vengeance").dc, 17);
assert.equal(use("toh-poison-upas-sap").damage, undefined, "savia de upas no hace daño directo");
assert.equal(use("toh-bomb-handheld").type, "utility", "la bomba de mano es un ataque, sin salvación");
assert.deepEqual([G["toh-mantlet-heavy-large"].weight, G["toh-mantlet-heavy-personal"].weight, G["toh-veh-sand-skimmer"].weight, G["toh-slughide-cylinder"].weight], [100, 50, 50, 1.5]);
console.log("tome-of-heroes-descriptions: OK");
