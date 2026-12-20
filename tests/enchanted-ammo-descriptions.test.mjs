// 2.4.10: las fichas de Enchanted Ammunition (101 y The Legendary Locker) son descripciones completas, no resúmenes de
// una línea: abren con el aspecto de la munición y luego las reglas. Y lo que dicen cuadra con la automatización
// (CD, bonificador mágico, dados de daño), en los dos idiomas.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ENCHANTED_AMMO } from "../scripts/data/enchanted-ammo.mjs";

const lang = (l) => JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url), "utf8")).AA.Special;
const CURSE = /(?:^|\n|\s)(Maldición|Maldita|Maldito|Curse)\s*:/i;

for (const [l, dcWord] of [["es", "CD "], ["en", "DC "]]) {
  const S = lang(l);
  for (const e of ENCHANTED_AMMO) {
    const t = S[e.id];
    const tag = `${l} ${e.id}`;
    assert.equal(typeof t, "string", `${tag}: sin texto`);
    const paras = t.split(/\n\s*\n/);
    assert.ok(paras.length >= 2, `${tag}: debe tener aspecto + reglas (párrafos separados)`);
    assert.ok(!paras[0].includes(":"), `${tag}: el primer párrafo es el aspecto (sin «:»), para que salga como entradilla`);
    assert.ok(t.length >= 190, `${tag}: descripción demasiado corta (${t.length})`);
    if (e.act?.dc) assert.ok(t.includes(dcWord + e.act.dc), `${tag}: no menciona ${dcWord}${e.act.dc}`);
    if (e.magicalBonus || e.attackOnlyBonus) assert.ok(t.includes(`+${e.magicalBonus ?? e.attackOnlyBonus}`), `${tag}: no menciona +${e.magicalBonus ?? e.attackOnlyBonus}`);
    if (e.extraDamage?.formula) assert.ok(t.includes(e.extraDamage.formula), `${tag}: no menciona ${e.extraDamage.formula}`);
    for (const d of e.act?.damage ?? []) assert.ok(t.includes(`${d[0]}d${d[1]}`), `${tag}: no menciona ${d[0]}d${d[1]}`);
    assert.equal(CURSE.test(t), !!e.cursed, `${tag}: la maldición sólo en las municiones malditas`);
  }
}

// Y así salen en el compendio: entradilla, tabla bien formada en las que tienen variantes.
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(new URL("../lang/es.json", import.meta.url), "utf8")));
globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
globalThis.CONFIG ??= { DND5E: { itemProperties: { mgc: { label: "Mágica" } }, weaponTypeMap: {}, damageTypes: {} } };
globalThis.foundry ??= { utils: { deepClone: x => structuredClone(x), mergeObject: (a, b) => ({ ...a, ...b }), escapeHTML: s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), setProperty() {} } };
globalThis.game ??= { i18n: { lang: "es", has: k => k in ES, localize: k => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) }, settings: { get: () => false }, modules: { get: () => null } };
const { buildAll } = await import("../scripts/build.mjs");
const docs = buildAll().municion;
const byId = new Map(docs.map(d => [d.flags?.["armas-ampliadas"]?.id, d]));
for (const id of ["acid-bulb", "aid-ammo-greater", "backbiting-ammo", "mabaran-nightbolt", "acid-bulb-bolt"]) {
  const html = byId.get(id)?.system?.description?.value ?? "";
  assert.match(html, /<p class="aa-item-lead">/, `${id}: sin entradilla`);
}
assert.match(byId.get("aid-ammo-greater").system.description.value, /<table class="aa-item-table">[\s\S]*<strong>4d4 \+ 4<\/strong>/, "auxilio mayor: tabla con su fila resaltada");
assert.match(byId.get("backbiting-ammo").system.description.value, /aa-item-curse/, "traición: recuadro de maldición");
console.log("enchanted-ammo-descriptions: OK");
