import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
globalThis.foundry = {
  applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
    mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => JSON.parse(JSON.stringify(x)),
    debounce: (f) => f,
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty() {},
    randomID: () => "x"
  }
};
globalThis.game = {
  i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  settings: { get: () => undefined }, release: { generation: 14 }, user: { isGM: true }, modules: { get: () => null }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponIds: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.ui = { notifications: { info() {}, warn() {}, error() {} } };

const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const { byId } = await imp("data/catalog.mjs");
const { buildItem } = await imp("build.mjs");
const { explodeGunpowderRolls, peachwoodNote } = await imp("engine/damage.mjs");
const { TOH_SIMPLE_M, TOH_SIMPLE_R, TOH_MARTIAL_M, TOH_MARTIAL_R, TOH_ARMOR, TOH_MAGIC_WEAPONS, TOH_GEAR } = await imp("data/tome-of-heroes.mjs");

// 1. Counts & integrity
assert.equal(TOH_SIMPLE_M.length + TOH_SIMPLE_R.length + TOH_MARTIAL_M.length + TOH_MARTIAL_R.length, 31, "31 armas ToH");
assert.equal(TOH_ARMOR.length, 4, "4 armaduras/escudos ToH");
assert.equal(TOH_MAGIC_WEAPONS.length, 8, "8 armas mágicas ToH");
assert.ok(TOH_GEAR.length >= 80, "80+ piezas de equipo ToH");

// 2. aaDoubleHeaded creates secondary bonus-action attack activity
const axespear = buildItem(byId("toh-axespear"));
assert.ok(axespear.system.activities.aaDoubleHeaded00, "toh-axespear tiene actividad Cabeza opuesta");
assert.equal(axespear.system.activities.aaDoubleHeaded00.activation.type, "bonus");
assert.equal(axespear.system.activities.aaDoubleHeaded00.damage.parts[0].types[0], "piercing");

const dblAxe = buildItem(byId("toh-double-axe"));
assert.ok(dblAxe.system.activities.aaDoubleHeaded00, "toh-double-axe tiene actividad Cabeza opuesta");
assert.equal(dblAxe.system.activities.aaDoubleHeaded00.damage.parts[0].denomination, 6);

// 3. aaGunpowder explodes max dice, chains, and respects prof cap
const mockRolls = [{ dice: [{ faces: 6, results: [{ active: true, result: 6 }, { active: true, result: 2 }] }] }];
const seq = [5, 5, 3]; // rolls: 6 (chain!), 6 (capped at prof=2!), skipped
let idx = 0;
const burst = explodeGunpowderRolls(mockRolls, 2, () => seq[idx++] ?? 1);
assert.equal(burst.count, 2, "tope de repeticiones igual a competencia");
assert.equal(burst.totalBonus, 12, "suma exacta de dados explosivos");

const noBurst = explodeGunpowderRolls([{ dice: [{ faces: 8, results: [{ active: true, result: 5 }] }] }], 3);
assert.equal(noBurst.count, 0, "sin máximo no hay estallido");

// 4. aaPeachwood detects undead vs living
const peachWeapon = { system: { properties: new Set(["aaPeachwood"]) } };
assert.equal(peachwoodNote(peachWeapon, { system: { details: { type: { value: "undead" } } } }), "undead");
assert.equal(peachwoodNote(peachWeapon, { system: { details: { type: { value: "humanoid" } } } }), "mortal");

// 5. No plain ToH weapons without aa* or spc
for (const row of [...TOH_SIMPLE_M, ...TOH_SIMPLE_R, ...TOH_MARTIAL_M, ...TOH_MARTIAL_R]) {
  const doc = buildItem(byId(row[0]));
  const props = [...(doc.system.properties ?? [])];
  assert.ok(props.some(p => p.startsWith("aa") || p === "spc"), `${row[0]} debe tener al menos una propiedad táctica`);
}

console.log("tome-of-heroes: all assertions passed");
