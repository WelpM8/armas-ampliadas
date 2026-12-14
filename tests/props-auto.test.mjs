import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 1.69: propiedades que eran sólo texto y ahora hacen su efecto: Repetición (L&L), Culatazo, Retroceso, Dispersión (L&L),
// Empuñadura vertical y Correa táctica (contra Desarmar).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importScript = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const getPath = (obj, k) => k.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), obj);

const chat = [];
globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => { chat.push(d); return d; }, getSpeaker: () => ({}) };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] }, grid: null };
globalThis.foundry = {
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id123456", getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    mergeObject: (t, s) => { const o = structuredClone(t); for (const [k, v] of Object.entries(s || {})) o[k] = (v && typeof v === "object" && !Array.isArray(v) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) ? globalThis.foundry.utils.mergeObject(o[k], v) : structuredClone(v); return o; } },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
globalThis.game = {
  release: { generation: 14 }, user: { id: "u1", isGM: true, targets: new Set() }, settings: { get: () => false }, combat: null,
  i18n: { lang: "es", localize: (k) => getPath(es, k) ?? k, has: (k) => getPath(es, k) !== undefined, format: (k, d = {}) => String(getPath(es, k) ?? k).replace(/\{(\w+)\}/g, (_, a) => d[a] ?? "") }
};

const { MODULE_ID } = await importScript("constants.mjs");
const { PROP } = await importScript("data/properties.mjs");
const { byId } = await importScript("data/catalog.mjs");
const { buildItem } = await importScript("build.mjs");
const { onAttackRolled } = await importScript("engine/attack.mjs");
const { onDamageRolled } = await importScript("engine/damage.mjs");
const { contestCard } = await importScript("engine/cards.mjs");
const L = (k) => getPath(es, `AA.${k}`);

const mkActor = (name, extra = {}) => {
  const a = { id: name, uuid: `Actor.${name}`, name, isOwner: true, statuses: new Set(), items: [],
    system: { abilities: { str: { value: 16, mod: 3 }, dex: { value: 14, mod: 2 } }, attributes: { prof: 2, ac: { value: 15 } }, traits: { size: "med" } }, ...extra };
  a.toggled = [];
  a.toggleStatusEffect = async (id, o) => { a.toggled.push([id, o?.active]); };
  a.getFlag = (ns, k) => a.flags?.[ns]?.[k];
  a.setFlag = async (ns, k, v) => { ((a.flags ??= {})[ns] ??= {})[k] = v; };
  a.unsetFlag = async () => {};
  return a;
};
const mkWeapon = (actor, props, { type = "martialR", values = {}, range = { value: 30, long: 120 } } = {}) => ({
  id: "w1", uuid: `Item.w${Math.random()}`, name: "Arma", type: "weapon", actor, parent: actor, isOwner: true,
  system: { type: { value: type }, properties: new Set(props), range, damage: { base: { number: 1, denomination: 8, types: ["piercing"] } } },
  flags: { [MODULE_ID]: { props: values } },
  getFlag(ns, k) { return this.flags?.[ns]?.[k]; }
});
const roll = (total, { nat = 10 } = {}) => ({ total, isFumble: nat === 1, isCritical: nat === 20, options: {}, d20: { total: nat }, dice: [{ total: nat }] });
const atk = (item, actor, target) => ({ subject: { item, actor, type: "attack", id: "aaAttack00000000", attack: { type: { value: "ranged" } } }, workflow: { targets: new Set([{ actor: target }]) } });

// 0. Ya no son «sólo texto».
for (const k of ["aaLLRepeating", "aaPunting", "aaKnockback", "aaLLScatter", "aaVerticalGrip", "aaModSling"]) assert.notEqual(PROP[k]?.how, "note", `${k} automatizada`);

// 1. Repetición (L&L): ataque adicional con la acción adicional, como Repetidora.
{
  const doc = buildItem(byId("ll-repeating-carbine"));
  const act = doc.system.activities.aaRepeater000000;
  assert.ok(act, "actividad de ataque adicional");
  assert.equal(act.activation.type, "bonus");
  assert.equal(act.type, "attack");
}

// 2. Culatazo: fallar por 5 o más (o Fuerza < 15) te empuja 5 pies; con un 1 en el d20, además derribado (se aplica).
{
  const target = mkActor("Orco");
  const shooter = mkActor("Tiradora");
  const gun = mkWeapon(shooter, ["aaPunting"]);
  chat.length = 0;
  await onAttackRolled([roll(16)], atk(gun, shooter, target));
  assert.ok(!chat.some(c => String(c.content).includes(L("Prop.aaPunting"))), "acierta con Fuerza 16: nada");
  await onAttackRolled([roll(9)], atk(gun, shooter, target));
  const c1 = chat.find(c => String(c.content).includes(L("Prop.aaPunting")));
  assert.ok(c1, "falla por 6: retrocede");
  assert.match(String(c1.content), /5/);
  assert.deepEqual(shooter.toggled, [], "sin el 1, no cae");
  chat.length = 0;
  await onAttackRolled([roll(3, { nat: 1 })], atk(gun, shooter, target));
  assert.deepEqual(shooter.toggled, [["prone", true]], "con un 1: derribada");
  assert.ok(chat.some(c => String(c.content).includes(L("Engine.PuntingProne").split("{")[0].trim().slice(0, 12))), "y lo dice");
  const weak = mkActor("Flaca"); weak.system.abilities.str.value = 12;
  chat.length = 0;
  await onAttackRolled([roll(18)], atk(mkWeapon(weak, ["aaPunting"]), weak, target));
  assert.ok(chat.some(c => String(c.content).includes(L("Prop.aaPunting"))), "Fuerza < 15: retrocede aunque acierte");
}

// 3. Retroceso (N): tras atacar, retrocedes N × 5 pies, una vez por turno.
{
  const target = mkActor("Ogro");
  const gunner = mkActor("Artillera");
  const cannon = mkWeapon(gunner, ["aaKnockback"], { values: { aaKnockback: "2" } });
  game.combat = { id: "c1", round: 1, turn: 0 };
  chat.length = 0;
  await onAttackRolled([roll(20)], atk(cannon, gunner, target));
  await onAttackRolled([roll(20)], atk(cannon, gunner, target));
  const kb = chat.filter(c => String(c.content).includes(L("Prop.aaKnockback")));
  assert.equal(kb.length, 1, "una vez por turno");
  assert.match(String(kb[0].content), /10/, "2 × 5 = 10 pies");
  game.combat = { id: "c1", round: 2, turn: 0 };
  await onAttackRolled([roll(20)], atk(cannon, gunner, target));
  assert.equal(chat.filter(c => String(c.content).includes(L("Prop.aaKnockback"))).length, 2, "otro turno, otra vez");
  game.combat = null;
}

// 4. Dispersión (L&L): al impactar dentro del alcance normal, la mitad del daño (redondeando abajo) a otra criatura a 5 pies.
{
  const target = mkActor("Bandido");
  const shooter = mkActor("Escopetera");
  const gun = mkWeapon(shooter, ["aaLLScatter"]);
  chat.length = 0;
  await onAttackRolled([roll(18)], atk(gun, shooter, target));
  onDamageRolled([{ total: 11 }], atk(gun, shooter, target));
  const sc = chat.find(c => String(c.content).includes(L("Prop.aaLLScatter")));
  assert.ok(sc, "tarjeta de dispersión");
  assert.match(String(sc.content), /\b5\b/, "mitad de 11 = 5");
  chat.length = 0;
  await onAttackRolled([roll(5)], atk(gun, shooter, target));
  onDamageRolled([{ total: 11 }], atk(gun, shooter, target));
  assert.ok(!chat.some(c => String(c.content).includes(L("Prop.aaLLScatter"))), "si falla, nada");
}

// 5. Desarmar contra Empuñadura vertical (ventaja para resistir) y Correa táctica (no se le puede obligar a soltarla).
{
  const attacker = mkActor("Duelista");
  const grip = mkActor("Soldado"); grip.items = [{ type: "weapon", name: "Rifle", system: { equipped: true, properties: new Set(["aaVerticalGrip"]) }, flags: {} }];
  const m1 = await contestCard("disarm", attacker, grip, 15);
  assert.equal(m1.flags[MODULE_ID].mode, "adv", "empuñadura vertical: ventaja para resistir");
  assert.ok(String(m1.content).includes("Rifle"));
  const sling = mkActor("Tirador"); sling.items = [{ type: "weapon", name: "Carabina", system: { equipped: true, properties: new Set(["aaModSling"]) }, flags: {} }];
  const m2 = await contestCard("disarm", attacker, sling, 15);
  assert.deepEqual(m2.flags[MODULE_ID].sling, ["Carabina"], "correa táctica, apuntada");
  assert.ok(String(m2.content).includes("Carabina"));
}

// 6. Acciones de Expanded Armoury que no se creaban (fallo heredado de 1.57): doble extremo, bayoneta y parada.
{
  const sw = buildItem(byId("swordstaff")).system.activities;
  assert.equal(sw.aaDoubleEnded000?.activation?.type, "bonus", "espada-bastón: ataque con el otro extremo");
  assert.equal(buildItem(byId("bayonetted-light-crossbow")).system.activities.aaBayonet0000000?.type, "attack", "bayoneta");
  assert.equal(buildItem(byId("partisan")).system.activities.aaParrying000000?.activation?.type, "reaction", "parada");
}

// 7. Las armas que ya estaban en fichas reciben las acciones que les faltan al actualizar (una vez): Repetición (L&L)
// y las de Expanded Armoury. No se toca lo que ya las tiene ni lo que no es del módulo.
{
  const { migrateMissingActivities } = await importScript("migrate.mjs");
  const updates = [];
  const mkOwned = (props, acts = {}, flagId = null) => ({ type: "weapon", name: "Arma", system: { properties: new Set(props), activities: new Map(Object.entries(acts)) },
    flags: flagId ? { [MODULE_ID]: { id: flagId } } : {}, update: async (u) => { updates.push(u); } });
  const a = mkOwned(["aaLLRepeating"]), b = mkOwned(["aaLLRepeating"], { aaRepeater000000: {} }), c = mkOwned(["amm"]);
  const d = mkOwned(["aaDoubleEnded", "two"], { aaAttack00000000: {} }, "swordstaff");
  const e = mkOwned(["aaParrying"], { aaAttack00000000: {}, aaParrying000000: {} }, "partisan");
  game.items = [d];
  game.actors = [{ items: [a, b, c, e], effects: [] }];
  const n = await migrateMissingActivities();
  assert.equal(n, 2, "la de repetición sin su ataque y la espada-bastón");
  assert.equal(updates[0]["system.activities.aaDoubleEnded000"]?.activation?.type, "bonus");
  assert.equal(updates[1]["system.activities.aaRepeater000000"]?.activation?.type, "bonus");
  assert.equal(updates[1]["system.activities.aaRepeater000000"]?.attack?.type?.value, "ranged");
  assert.equal(Object.keys(updates[0]).length, 1, "sólo lo que falta");
}

console.log("props-auto: ok");
