import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => d };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.foundry = {
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), debounce: (fn) => fn },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
globalThis.game = {
  release: { generation: 14 },
  user: { isGM: true, targets: new Set() },
  settings: { get: () => false },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k}:${JSON.stringify(d)}` }
};

const { applyUpgrade, removeUpgrade, appliedUpgrades } = await importScript("upgrades.mjs");
const { hudModel } = await importScript("apps/hud.mjs");

function makeItem(init) {
  const doc = structuredClone(init);
  doc.system.properties = new Set(init.system.properties ?? []);
  const actMap = new Map(Object.entries(init.system.activities ?? {}));
  doc.system.activities = actMap;
  doc.effects = [];
  doc.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "name") doc.name = v;
      else if (k === "system.properties") doc.system.properties = new Set(v);
      else if (k === "system.price.value") doc.system.price.value = v;
      else if (k === "system.armor.value") doc.system.armor.value = v;
      else if (k === "system.strength") doc.system.strength = v;
      else if (k === "system.weight.value") doc.system.weight.value = v;
      else if (k === "system.equipped") doc.system.equipped = v;
      else if (k.startsWith("system.activities.-=")) actMap.delete(k.slice("system.activities.-=".length));
      else if (k.startsWith("system.activities.")) actMap.set(k.slice("system.activities.".length), v);
      else if (k.startsWith("flags.armas-ampliadas.")) {
        const sub = k.slice("flags.armas-ampliadas.".length);
        doc.flags["armas-ampliadas"] ??= {};
        if (sub.startsWith("-=")) delete doc.flags["armas-ampliadas"][sub.slice(2)];
        else if (sub.includes(".-=")) {
          const [p1, p2] = sub.split(".-=");
          if (doc.flags["armas-ampliadas"][p1]) delete doc.flags["armas-ampliadas"][p1][p2];
        } else if (sub.includes(".")) {
          const [p1, p2] = sub.split(".");
          doc.flags["armas-ampliadas"][p1] ??= {};
          doc.flags["armas-ampliadas"][p1][p2] = v;
        } else {
          doc.flags["armas-ampliadas"][sub] = v;
        }
      }
    }
    return doc;
  };
  doc.createEmbeddedDocuments = async (_t, list) => {
    for (const e of list) doc.effects.push({ ...e, id: `eff_${doc.effects.length}` });
  };
  doc.deleteEmbeddedDocuments = async (_t, ids) => {
    doc.effects = doc.effects.filter(e => !ids.includes(e.id));
  };
  return doc;
}

// 1.71.2: una propiedad que el arma trae de serie (o que se le da a una arma improvisada) no es una mejora de la Forja,
// aunque exista una mejora con el mismo nombre (Brutal, Desviar, Defensiva…). Sólo cuenta como mejora lo aplicado en la Forja.
const actor = { name: "TestHero", system: { currency: { gp: 1000 } }, items: [] };
const weapon = (id, name, props, flags = {}) => makeItem({
  id, name, type: "weapon",
  system: { equipped: true, type: { value: "martialM" }, properties: props, price: { value: 50, denomination: "gp" }, weight: { value: 3 },
    damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } },
  flags
});
const upgradesShown = (item) => hudModel({ ...actor, items: [item] }).weapons.find(w => w.id === item.id).upgrades.map(u => u.label);

// Arma del catálogo con Brutal de serie (Zweihänder).
const zwei = weapon("zw1", "Zweihänder", ["two", "hvy", "aaBrutal"], { "armas-ampliadas": { id: "zweihander", values: { aaBrutal: "1d6" } } });
assert.deepEqual(appliedUpgrades(zwei), [], "Brutal de serie no es una mejora de la Forja");
assert.deepEqual(upgradesShown(zwei), [], "el panel no lista una propiedad de serie como mejora");

// Arma improvisada a la que el DJ le dio Brutal y Desviar.
const imp = weapon("imp1", "Pata de mesa", ["aaBrutal", "aaDeflect"], { "armas-ampliadas": { id: "improvised-weapon", improvised: { die: 4, props: ["aaBrutal", "aaDeflect"] } } });
assert.deepEqual(appliedUpgrades(imp), [], "las propiedades de una arma improvisada no son mejoras");
assert.deepEqual(upgradesShown(imp), []);

// Mejora de verdad: Brutal forjado en una espada larga, junto a Desviar de serie.
const sword = weapon("sw1", "Espada larga", ["ver", "aaDeflect"], { "armas-ampliadas": { id: "longsword" } });
await applyUpgrade(actor, sword, "aaBrutal", null, { pay: false });
assert.deepEqual(appliedUpgrades(sword), ["aaBrutal"], "sólo lo forjado es mejora; Desviar de serie no");
assert.equal(upgradesShown(sword).length, 1);
await removeUpgrade(actor, sword, "aaBrutal");
assert.deepEqual(appliedUpgrades(sword), []);
assert(sword.system.properties.has("aaDeflect"), "retirar mejoras nunca toca las propiedades de serie");

console.log("upgrade-provenance: OK");

// 1.71.2: origen de cada propiedad (para el manual y el libro de referencia): de serie, material, mejora, mod o encantamiento.
const { propOrigin } = await importScript("prop-origin.mjs");
assert.equal(propOrigin("aaCrysteel").origin, "material", "Acero cristalino lo da el material, no es propiedad del arma");
assert.equal(propOrigin("aaColdIron").origin, "material");
assert.equal(propOrigin("aaSarishanSteel").origin, "material", "Acero de Sarish es material aunque algún arma lo traiga puesto");
assert.equal(propOrigin("aaBrutal").origin, "property");
assert.equal(propOrigin("aaBrutal").alsoUpgrade, true, "Brutal también se puede forjar");
assert.equal(propOrigin("aaAgile").alsoUpgrade, false);
assert.equal(propOrigin("aaHandless").origin, "property");
assert.equal(propOrigin("aaHeated").origin, "upgrade");
assert.equal(propOrigin("aaMasterwork").origin, "upgrade");
assert.equal(propOrigin("aaTelescopicSight").origin, "upgrade");
assert.equal(propOrigin("aaModSuppressor").origin, "mod");
assert.equal(propOrigin("aaBlessed").origin, "enchant");
assert.equal(propOrigin("aaSlaying").origin, "enchant");

const { manualPages } = await importScript("manual.mjs");
const propsPage = manualPages().find(p => p.name === "Propiedades").text.content;
const weaponSection = propsPage.slice(propsPage.indexOf('id="aa-props-property"'), propsPage.indexOf('id="aa-props-material"'));
assert(weaponSection.length > 0 && !weaponSection.includes("Prop.aaCrysteel") && !weaponSection.includes("Crysteel"), "el manual no pone Acero cristalino entre las propiedades de armas");
assert(propsPage.indexOf("Crysteel") > propsPage.indexOf('id="aa-props-material"'), "Acero cristalino aparece en la sección de materiales");
console.log("prop-origin: OK");

// 1.71.2: la tabla «Runas de Arcanis» del manual salía vacía (filtraba por «fimr-» y las runas son «fimr:…»).
const fimrPage = manualPages().find(p => p.name.startsWith("Forged in Magic")).text.content;
const runeTable = fimrPage.slice(fimrPage.indexOf("<th>Runa de Arcanis</th>"), fimrPage.indexOf("</table>", fimrPage.indexOf("<th>Runa de Arcanis</th>")));
assert.equal((runeTable.match(/<tr>/g) ?? []).length, 25, "las 25 runas de Arcanis salen en el manual");
console.log("fimr-runes: OK");
// …y la tabla de piedras rúnicas daba para las de Arcanis un texto genérico en vez de su efecto.
const runesPage = manualPages().find(p => p.name.startsWith("The Complete Armorer")).text.content;
assert(runesPage.includes("Rune.Desc.fimr:air"), "la piedra rúnica de Arcanis muestra su efecto");
console.log("runestones-desc: OK");
