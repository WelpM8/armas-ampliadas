// Tarjeta de consumo de alcohol (2.7.5): la nota de orcos usa la CD reducida de la bebida (Orcish Rotgut: 18 → 16),
// no un 14 fijo.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
let lang = "es";
globalThis.game = { i18n: { get lang() { return lang; }, localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}` }, settings: { get: () => false }, modules: { get: () => null }, time: { worldTime: 0 }, user: { isGM: true }, release: { generation: 14 } };
globalThis.Hooks = { on: () => {}, once: () => {}, callAll: () => {} };
globalThis.foundry = { utils: { mergeObject: (a, b) => ({ ...a, ...b }), duplicate: (x) => structuredClone(x) } };
const { AD_HERB_ITEMS, ad_herbItemData } = await import(url("scripts/herbolario/data/amethyst-dragon-herbalism.mjs"));
const { resolveIntoxEntry, buildConsumptionCard } = await import(url("scripts/engine/intoxication.mjs"));
const { MODULE_ID } = await import(url("scripts/constants.mjs"));
const rotgut = ad_herbItemData(AD_HERB_ITEMS.find(e => e.id === "ad-alc-orcish-rotgut"), MODULE_ID);
const entry = resolveIntoxEntry(rotgut);
assert.equal(entry.dc, 18);
assert.equal(entry.orcDC, 16, "CD para orcos y semiorcos");
const actor = { name: "Grok", uuid: "Actor.x", system: { traits: { di: { value: new Set() }, dr: { value: new Set() } }, details: { race: "" } }, items: [] };
const html = buildConsumptionCard(actor, rotgut, entry);
assert.match(html, /CD 16 para orcos\/semiorcos/);
assert.doesNotMatch(html, /CD 14/);
lang = "en";
assert.match(buildConsumptionCard(actor, rotgut, entry), /DC 16 for orcs\/half-orcs/);
console.log("intox-card OK");
