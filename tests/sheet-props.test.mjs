import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 1.71.3: la lista de propiedades de la ficha del objeto, agrupada por origen, y cada propiedad registrada sólo en los
// tipos de objeto donde puede ir (y en todos donde la Forja o el catálogo la ponen, para que dnd5e no la borre al guardar).
const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

globalThis.Hooks = { on() {}, once() {} };
const set = (...a) => new Set(a);
globalThis.CONFIG = { DND5E: {
  itemProperties: {}, weaponTypes: {}, weaponProficiencies: {}, weaponProficienciesMap: {}, weaponIds: {},
  weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" },
  validProperties: {
    consumable: set("mgc"), equipment: set("ada", "foc", "mgc", "stealthDisadvantage"),
    weapon: set("ada", "amm", "fin", "fir", "foc", "hvy", "lgt", "lod", "mgc", "rch", "rel", "ret", "sil", "spc", "thr", "two", "ver")
  }
} };
globalThis.CONFIG.DND5E.validProperties.consumable.ammo = set("ret");
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "") }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } };
globalThis.game = { release: { generation: 14 }, user: { isGM: true }, settings: { get: () => false }, i18n: { lang: "es", localize: (k) => k, format: (k) => k } };

const { propItemTypes, propGroup } = await importScript("prop-origin.mjs");

// Dónde puede ir cada propiedad.
assert(propItemTypes("aaCovert").has("equipment"), "Covert: hay armaduras del catálogo que la traen");
assert(propItemTypes("aaGripped").has("equipment"));
assert(propItemTypes("aaReturn").has("equipment"));
assert(propItemTypes("aaShotproof").has("equipment"), "Antibalas se forja en armaduras ligeras");
assert(propItemTypes("aaSecretCompartment").has("equipment"), "Compartimento secreto se forja en escudos");
for (const k of ["sil", "ada", "aaColdIron", "aaCrysteel"]) assert(propItemTypes(k).has("ammo"), `${k}: material que la Forja pone en munición`);
assert(propItemTypes("aaLightened").has("weapon") && propItemTypes("aaLightened").has("equipment"), "Aligerada vale en armas y armaduras");
assert(!propItemTypes("aaBolstered").has("weapon"), "Acorazada es sólo de armaduras");
assert(propItemTypes("aaBrutal").has("weapon") && !propItemTypes("aaBrutal").has("ammo"));

// Grupo de la ficha.
assert.equal(propGroup("fin"), "property");
assert.equal(propGroup("mgc"), "property");
assert.equal(propGroup("sil"), "material");
assert.equal(propGroup("aaCrysteel"), "material");
assert.equal(propGroup("aaHeated"), "upgrade");
assert.equal(propGroup("aaModSuppressor"), "mod");
assert.equal(propGroup("aaBlessed"), "enchant");

// El registro usa esos tipos.
const { registerProperties } = await importScript("registry.mjs");
try { registerProperties(); } catch { /* el resto del registro necesita más de dnd5e; las propiedades van primero */ }
const V = CONFIG.DND5E.validProperties;
assert(!V.weapon.has("aaBolstered"), "la ficha de un arma ya no ofrece propiedades sólo de armadura");
assert(V.weapon.has("aaBrutal") && V.weapon.has("aaLightened") && V.weapon.has("aaCrysteel") && V.weapon.has("aaModSuppressor"));
assert(V.equipment.has("aaCovert") && V.equipment.has("aaShotproof") && V.equipment.has("aaSecretCompartment"));
assert(V.consumable.ammo.has("aaColdIron") && V.consumable.ammo.has("sil"), "la munición acepta los materiales de la Forja");
assert(V.consumable.ammo.has("aaBlessed"));
console.log("sheet-props: OK");

// Cada propiedad con su propio nombre (antes Lacerate, Crippling y Shredding eran las tres «Desgarradora»).
import fs from "node:fs";
for (const lang of ["es", "en"]) {
  const L = JSON.parse(fs.readFileSync(path.join(SCRIPTS, `../lang/${lang}.json`), "utf8")).AA;
  const seen = new Map();
  for (const [k, v] of [...Object.entries(L.Prop), ...Object.entries(L.SysProp).map(([k, v]) => [`sys:${k}`, v])]) {
    assert(!seen.has(v), `${lang}: «${v}» lo usan ${seen.get(v)} y ${k}`);
    seen.set(v, k);
  }
}
console.log("prop-names: OK");
