// Midi-QOL, AC5E y la ventana de daño rehacen la configuración de la tirada desde una copia. Todo lo que suman propiedades,
// mejoras, runas, encantamientos, marcas, aceites, venenos, materiales y munición tiene que salir igual, una sola vez.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (r) => import(pathToFileURL(path.join(root, "scripts", r)).href);
const active = new Set(["midi-qol"]);
Object.assign(globalThis, {
  Hooks: { on() {}, once() {}, callAll() {}, call: () => true },
  CONFIG: { DND5E: { weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" }, itemProperties: {}, damageTypes: {} } },
  ChatMessage: { create: async (d) => d, getSpeaker: () => ({}) },
  ui: { notifications: { warn() {}, info() {}, error() {} } },
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id" }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  game: { release: { generation: 14 }, user: { isGM: true, targets: new Set() }, settings: { get: () => false }, modules: { get: (id) => ({ active: active.has(id) }) }, time: { worldTime: 0 }, i18n: { lang: "es", localize: (k) => k, format: (k) => k } }
});
Math.random = () => 0.5;
const { onPreDamage, onBuildDamage } = await imp("engine/damage.mjs");
const { MODULE_ID } = await imp("constants.mjs");
const src = fs.readFileSync(path.join(root, "scripts/engine/damage.mjs"), "utf8");
const grab = (re) => [...new Set([...src.matchAll(re)].map(m => m[1]))];

const PROPS = grab(/hasProp\(\w+, "([\w:]+)"\)/g);
const NYBOR = [...grab(/ne\.key === "(\w+)"/g), "flaming", "freezing", "shocking", "corrosive", "booming", "vicious"];
const RUNES = grab(/runeKey === "([\w:]+)"/g);
const BRANDS = grab(/b\.key === "(\w+)"/g);
const AMMO = [...grab(/[aA]mmoId === "([\w-]+)"/g), "ice-arrows", "lightning-arrows"];
const ITEM_IDS = grab(/(?:nybId|itemId|gcItemId) === "([\w-]+)"/g);
assert.ok(PROPS.length > 60 && NYBOR.length > 15 && RUNES.length > 6 && BRANDS.length > 10 && AMMO.length > 12, "el muestreo sale del propio motor");

let n = 0;
function make({ props = [], flags = {}, ammo = null, equipped = [], type = "martialM", system = {} }) {
  const actor = { name: "J", id: "a", uuid: "Actor.a", type: "character", system: { abilities: { dex: { mod: 3, value: 16 }, str: { mod: 2, value: 14 }, cha: { mod: 1 } }, details: { level: 20 }, attributes: { prof: 4 } }, items: equipped, statuses: new Set(["rage"]), effects: [] };
  const id = `w${++n}`;
  const item = { uuid: `Actor.a.Item.${id}`, id, name: "Arma", type: "weapon", actor, parent: actor, flags: { [MODULE_ID]: flags }, getFlag: () => null,
    system: { properties: new Set(props), damage: { base: { number: 1, denomination: 8, types: new Set(["slashing"]) }, versatile: { number: 1, denomination: 10 } }, type: { value: type }, ...system } };
  return { item, actor, ammo };
}
const foe = (type, extra = {}) => [{ actor: { name: extra.name ?? "Foe", statuses: new Set(["restrained", "prone", "frightened"]), system: { details: { type: { value: type }, alignment: "Good" }, attributes: { hp: { value: 3, max: 40 }, ac: {} }, traits: { size: "lg" } }, items: [], effects: [{ name: "Hunter's Mark" }], ...extra } }];
const TARGETS = { nadie: [], muerto: foe("undead", { name: "Ghost" }), infernal: foe("fiend"), dragon: foe("dragon"), hada: foe("fey"), objeto: foe("object", { type: "vehicle" }) };

const atoms = (parts) => parts.join(" + ").split("+").map(x => x.trim()).filter(Boolean).sort().join(" + ");
const shape = (r) => ({ parts: atoms(r.parts), type: r.options.type, crit: r.options.critical?.bonusDamage ?? "", props: [...(r.options.properties ?? [])].sort().join(), mod: r.data.mod, notes: [...new Set(r.options.aaNotes ?? [])].sort().join("|") });
const twoBuilds = (c, roll, crit) => { roll.options.isCritical = crit; onBuildDamage(c, roll, 0); return shape(roll); };

/** Tira el daño sin que nadie toque nada y con cada forma de rehacer la tirada; tienen que salir iguales. */
function check(label, opts, tn, mode, crit) {
  const { item, actor, ammo } = make(opts);
  game.user.targets = new Set(TARGETS[tn]);
  const subject = { id: "act", uuid: `${item.uuid}.Activity.act`, item, actor, damage: { includeBase: true }, ability: "str" };
  const c = { subject, attackMode: mode, ammunition: ammo, isCritical: crit, critical: {}, rolls: [{ base: true, parts: [mode === "twoHanded" && item.system.properties.has("ver") ? "1d10" : "1d8", ...(mode === "offhand" ? [] : ["@mod"])], data: { mod: 2 }, options: { type: "slashing", types: ["slashing"], properties: [] } }] };
  const fresh = structuredClone(c.rolls[0]);
  onPreDamage(c);
  const ours = c.rolls[0];
  const want = twoBuilds(c, structuredClone(ours), crit);
  const where = `${label} / ${tn} / ${mode} / ${crit ? "crítico" : "normal"}`;
  const eq = (roll, how, w = want) => assert.deepEqual(twoBuilds(c, roll, crit), w, `${how}: ${where}`);
  eq(structuredClone(fresh), "rehecha desde cero");
  const split = structuredClone(ours);
  split.parts = split.parts.join(" + ").split("+").map(x => x.trim());
  eq(split, "partida por «+» (AC5E)");
  const tagged = structuredClone(fresh);
  tagged.parts = tagged.parts.map(p => p.replace("@mod", "@mod[STR]"));
  const got = twoBuilds(c, tagged, crit);
  assert.equal(got.parts.replaceAll("@mod[STR]", "@mod"), want.parts, `con etiquetas de Nik's Tweaks: ${where}`);
  const other = structuredClone(fresh);
  other.parts.push("1d12[Bendición]");
  assert.equal(twoBuilds(c, other, crit).parts, atoms([...want.parts.split(" + "), "1d12[Bendición]"].filter(Boolean)), `con un bono de otro módulo: ${where}`);
}

let cases = 0;
const run = (label, opts, modes = ["oneHanded", "twoHanded"]) => {
  for (const tn of Object.keys(TARGETS)) for (const mode of modes) for (const crit of [false, true]) { check(label, opts, tn, mode, crit); cases++; }
};
for (const p of PROPS) for (const extra of [[], ["ver"], ["aaBrutal", "aaExecute"]]) run([p, ...extra].join("+"), { props: [p, ...extra] }, ["oneHanded", "twoHanded", "offhand"]);
for (const key of NYBOR) for (const tier of ["uncommon", "rare"]) run(`nybor:${key}:${tier}`, { flags: { nybor: [{ key, tier, choice: "undead" }] } });
for (const key of RUNES) run(`runa:${key}`, { flags: { runestone: { key, choice: "undead" } } });
for (const key of BRANDS) run(`marca:${key}`, { flags: { brands: [{ key, level: 1, choice: "cold" }] } });
for (const id of ITEM_IDS) run(`objeto:${id}`, { flags: { id, book: "nybor" } });
for (const id of AMMO) run(`munición:${id}`, { ammo: { id: "am", system: { properties: new Set() }, flags: { [MODULE_ID]: { id, book: "enchantedAmmo", extraDamage: { formula: "1d4", type: "fire" } } } } });
run("munición que sustituye el daño", { ammo: { id: "am", system: { properties: new Set() }, flags: { [MODULE_ID]: { id: "x", book: "enchantedAmmo", replaceDamage: true, extraDamage: { formula: "2d4", type: "acid" } } } } });
for (const arc of [{ key: "magicalPower", choice: "fire" }, { key: "creatureSlaying", choice: "undead" }, { key: "brutalCritical" }]) run(`arcano:${arc.key}`, { flags: { arcane: [arc] } });
for (const lo of [{ baseKey: "elemental", dmg: "1d6", dmgType: "cold" }, { baseKey: "hallowed", dmg: "1d6" }, { baseKey: "blessed", bonus: 2 }, { baseKey: "vicious", critDmg: 7 }]) run(`aceite:${lo.baseKey}`, { flags: { llOils: [{ name: lo.baseKey, ...lo }] } });
// Lo que da otro objeto equipado, con un arma sin nada nuestro.
const ring = { name: "Anillo", type: "equipment", system: { equipped: true, properties: new Set() }, flags: { [MODULE_ID]: { nybor: [{ key: "barbarian" }, { key: "ranger" }] } } };
run("encantamiento de otro objeto equipado", { equipped: [ring] });
const feat = { name: "Extra Attack", type: "feat", system: { identifier: "extra-attack", equipped: true, properties: new Set() }, flags: {} };
for (const extra of [[], ["aaMomentum"], ["aaBrutal"]]) run(`Difícil de manejar con Ataque adicional ${extra}`, { props: ["aaUnwieldy", ...extra], equipped: [feat] }, ["oneHanded", "twoHanded", "aaMomentum"]);
assert.ok(cases > 7000, `casos: ${cases}`);

const one = (opts, { crit = false, tn = "nadie", parts = ["1d8", "@mod"], critical = {} } = {}) => {
  const { item, actor } = make(opts);
  game.user.targets = new Set(TARGETS[tn]);
  const c = { subject: { id: "act", item, actor, damage: { includeBase: true }, ability: "str" }, attackMode: "oneHanded", isCritical: crit, critical, rolls: [{ base: true, parts, data: { mod: 2 }, options: { type: "slashing", types: ["slashing"], isCritical: crit } }] };
  onPreDamage(c); onBuildDamage(c, c.rolls[0], 0);
  return { roll: c.rolls[0], c, item };
};

// El daño extra del crítico va donde lo lee dnd5e 6 (`critical.bonusDamage`), sin borrar el de la actividad.
assert.equal(one({ props: ["aaMartialImp"] }, { crit: true }).roll.options.critical.bonusDamage, "1");
assert.equal(one({ props: ["aaMartialImp"] }, { crit: true, critical: { bonusDamage: "2d6" } }).roll.options.critical.bonusDamage, "2d6 + 1");
assert.equal(one({ props: ["aaMartialImp", "aaPathBrutal"] }, { crit: true }).roll.options.critical.bonusDamage, "1 + 1d4");
assert.doesNotMatch(src, /options\.criticalBonusDamage/, "dnd5e 6 no lee options.criticalBonusDamage");

// Cruel (Nybor) también con un arma que ya tira 1d6.
{
  const flags = { nybor: [{ key: "vicious", tier: "uncommon" }] };
  assert.deepEqual(one({ flags }, { crit: true, parts: ["1d6", "@mod"] }).roll.parts, ["1d6", "@mod", "1d6"]);
  assert.deepEqual(one({ flags }, { crit: false, parts: ["1d6", "@mod"] }).roll.parts, ["1d6", "@mod"]);
}

// Aceite de brillo argénteo: el arma cuenta como plateada, también si la tirada se rehace.
{
  const { item, actor } = make({});
  actor.effects.push({ name: "Aceite de brillo argénteo", flags: { [MODULE_ID]: { buff: "silver-sheen-oil" } } });
  const mk = () => ({ base: true, parts: ["1d8", "@mod"], data: { mod: 2 }, options: { type: "slashing", properties: [] } });
  const c = { subject: { id: "act", item, actor, damage: { includeBase: true } }, rolls: [mk()] };
  onPreDamage(c);
  const again = mk(); onBuildDamage(c, again, 0);
  assert.deepEqual([c.rolls[0].options.properties, again.options.properties], [["sil"], ["sil"]]);
}

// La foto no se pega a la siguiente tirada: gastado el aceite, el daño vuelve a ser el del arma.
{
  const { c, item } = one({ flags: { llOils: [{ name: "Fuego", baseKey: "elemental", dmg: "1d6", dmgType: "fire" }] } });
  delete item.flags[MODULE_ID].llOils;
  const next = { ...c, rolls: [{ base: true, parts: ["1d8", "@mod"], data: { mod: 2 }, options: { type: "slashing" } }] };
  onPreDamage(next); onBuildDamage(next, next.rolls[0], 0);
  assert.deepEqual(next.rolls[0].parts, ["1d8", "@mod"], "aceite gastado");
}

// Un dado que otro módulo ha subido se respeta, y lo nuestro sigue estando una vez.
{
  const { c } = one({ flags: { nybor: [{ key: "flaming", tier: "uncommon" }] } });
  const roll = { parts: ["1d10", "@mod"], data: { mod: 2 }, options: { type: "slashing", types: ["slashing"] } };
  onBuildDamage(c, roll, 0);
  assert.deepEqual(roll.parts, ["1d10", "@mod", "1d4[fire]"]);
}

// Con solo AC5E el extra también va en la tirada base; sin ninguno, en su propia tirada.
{
  const flags = { nybor: [{ key: "flaming", tier: "uncommon" }] };
  active.clear(); active.add("automated-conditions-5e");
  assert.equal(one({ flags }).c.rolls.length, 1);
  active.clear();
  assert.equal(one({ flags }).c.rolls.length, 2);
  active.add("midi-qol");
}
console.log(`DAMAGE_REBUILD_OK (${cases} casos)`);
