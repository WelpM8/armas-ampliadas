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

// 8. Automática (L&L, N): tras el daño, tarjeta para repetir hasta N dados (los más bajos), 1 bala por dado; la nueva
// tirada manda aunque salga peor.
{
  const { onFireModeDamage, onFireModeAttack, onFireModeAction } = await importScript("engine/firemodes.mjs");
  let next = [6, 2, 4];
  globalThis.Roll = class { constructor(f) { this.formula = f; } async evaluate() { this.total = next.shift(); return this; } };
  const target = mkActor("Blanco");
  const gunner = mkActor("Pistolera");
  const smg = mkWeapon(gunner, ["aaLLAuto", "aaLLReload"], { values: { aaLLAuto: "2", aaLLReload: "6" } });
  globalThis.fromUuidSync = (u) => (u === smg.uuid ? smg : null);
  smg.flags[MODULE_ID].llReload = 3;
  smg.setFlag = async (ns, k, v) => { smg.flags[ns][k] = v; };
  const dmgRoll = { total: 9, dice: [{ faces: 6, results: [{ result: 1, active: true }, { result: 5, active: true }] }, { faces: 4, results: [{ result: 2, active: true }] }] };
  chat.length = 0;
  onFireModeDamage([dmgRoll], atk(smg, gunner, target));
  const card = chat.find(c => String(c.content).includes(L("Prop.aaLLAuto")));
  assert.ok(card, "tarjeta de Automática");
  assert.equal((String(card.content).match(/data-aa-action="aa-ll-auto"/g) ?? []).length, 2, "repetir 1 o 2 (N = 2)");
  // Repetir 2: los dos más bajos (el 1 del d6 y el 2 del d4) → 6 y 2; total 9 − 3 + 8 = 14; gasta 2 balas.
  const msg = { id: "m1", flags: card.flags, content: card.content, update: async (u) => { msg.content = u.content ?? msg.content; msg.updated = u; } };
  next = [6, 2];
  await onFireModeAction(msg, "aa-ll-auto", { k: "2" });
  assert.equal(smg.flags[MODULE_ID].llReload, 1, "gasta 2 balas");
  assert.match(msg.content, /\b14\b/, "daño nuevo 14");
  assert.match(msg.content, /\b9\b/, "en vez de 9");
  // Sin balas suficientes en el cargador, sólo deja repetir las que haya.
  smg.flags[MODULE_ID].llReload = 1;
  chat.length = 0;
  onFireModeDamage([dmgRoll], atk(smg, gunner, target));
  assert.equal((String(chat.at(-1).content).match(/data-aa-action="aa-ll-auto"/g) ?? []).length, 1, "con 1 bala, sólo repetir 1");
  smg.flags[MODULE_ID].llReload = 0;
  chat.length = 0;
  onFireModeDamage([dmgRoll], atk(smg, gunner, target));
  assert.ok(!chat.some(c => String(c.content).includes("aa-ll-auto")), "sin balas, nada");

  // 9. Ráfaga (L&L): contra varios objetivos, 1 bala más por cada uno extra; una tirada contra la CA de cada uno y el
  // daño total a partes iguales entre los alcanzados.
  const { onGunPreAttack, onGunRolled } = await importScript("engine/guns.mjs");
  const a1 = mkActor("Uno"), a2 = mkActor("Dos"), a3 = mkActor("Tres");
  a1.system.attributes.ac.value = 12; a2.system.attributes.ac.value = 14; a3.system.attributes.ac.value = 20;
  const rifle = mkWeapon(gunner, ["aaLLBurst", "aaLLReload"], { values: { aaLLBurst: "10 ft cube", aaLLReload: "8" } });
  rifle.setFlag = async (ns, k, v) => { rifle.flags[ns][k] = v; };
  const three = { subject: { item: rifle, actor: gunner }, workflow: { targets: new Set([{ actor: a1 }, { actor: a2 }, { actor: a3 }]) } };
  rifle.flags[MODULE_ID].llReload = 2;
  assert.equal(onGunPreAttack(three), false, "3 objetivos con 2 balas: no dispara");
  rifle.flags[MODULE_ID].llReload = 5;
  assert.notEqual(onGunPreAttack(three), false);
  await onGunRolled([roll(15)], three);
  assert.equal(rifle.flags[MODULE_ID].llReload, 2, "gasta 3 (1 + 2 objetivos más)");
  chat.length = 0;
  await onFireModeAttack([roll(15)], three);
  onFireModeDamage([{ total: 11, dice: [] }], three);
  const burst = chat.find(c => String(c.content).includes(L("Prop.aaLLBurst")));
  assert.ok(burst, "tarjeta de ráfaga");
  assert.match(String(burst.content), /Uno/); assert.match(String(burst.content), /Dos/);
  assert.match(String(burst.content), /\b5\b/, "11 entre 2 alcanzados: 5 a cada uno");
  assert.match(String(burst.content), /Tres/, "y dice a quién falla");
  // Con un solo objetivo, ráfaga no hace nada especial (gasta 1).
  rifle.flags[MODULE_ID].llReload = 5;
  await onGunRolled([roll(15)], { subject: { item: rifle, actor: gunner }, workflow: { targets: new Set([{ actor: a1 }]) } });
  assert.equal(rifle.flags[MODULE_ID].llReload, 4);
}

// 10. Carga lenta (N): cada uso de «Recargar» mete una bala; el arma tarda N acciones en llenarse.
{
  const { llReloadWeapon, llReloadOf, llMaxReload } = await importScript("engine/guns.mjs");
  const owner = mkActor("Tiradora");
  const nock = mkWeapon(owner, ["aaLongLoad", "amm", "aaBlackpowder"], { values: { aaLongLoad: "4" } });
  nock.update = async (u) => { for (const [k, v] of Object.entries(u)) if (k === `flags.${MODULE_ID}.llReload`) nock.flags[MODULE_ID].llReload = v; };
  nock.flags[MODULE_ID].llReload = 0;
  assert.equal(llMaxReload(nock), 4);
  const infos = [];
  ui.notifications.info = (m) => infos.push(m);
  await llReloadWeapon(nock);
  assert.equal(llReloadOf(nock), 1, "una bala por recarga");
  assert.ok(infos.at(-1).includes("1") && infos.at(-1).includes("4"), "dice 1/4");
  await llReloadWeapon(nock); await llReloadWeapon(nock); await llReloadWeapon(nock);
  assert.equal(llReloadOf(nock), 4, "cuatro recargas, llena");
  await llReloadWeapon(nock);
  assert.equal(llReloadOf(nock), 4, "no pasa del máximo");
  ui.notifications.info = () => {};
  // Un arma sin carga lenta se llena de una vez, como siempre.
  const pistol = mkWeapon(owner, ["aaLLReload"], { values: { aaLLReload: "6" } });
  pistol.update = async (u) => { pistol.flags[MODULE_ID].llReload = u[`flags.${MODULE_ID}.llReload`]; };
  pistol.flags[MODULE_ID].llReload = 0;
  await llReloadWeapon(pistol);
  assert.equal(llReloadOf(pistol), 6);
}

// 11. Propiedades de arco y de mods con regla clara (1.70).
{
  const { onBuildAttack } = await importScript("engine/attack.mjs");
  const archer = mkActor("Arquera");
  const bow = mkWeapon(archer, ["aaCurvedLimbs", "amm"]);
  const behind = mkActor("Tras el muro");
  const build = (tgt) => { const config = { parts: [], options: {} }; onBuildAttack({ subject: { item: bow, actor: archer }, workflow: { targets: new Set([{ actor: tgt }]) } }, config); return config; };
  // Palas curvas: cobertura media (+2) a la mitad → +1 al ataque; tres cuartos (+5) a la mitad redondeando arriba (+3) → +2.
  behind.statuses = new Set(["coverHalf"]);
  assert.deepEqual(build(behind).parts, ["1"], "media cobertura: +1");
  behind.statuses = new Set(["coverThreeQuarters"]);
  assert.deepEqual(build(behind).parts, ["2"], "tres cuartos: +2");
  behind.statuses = new Set();
  assert.deepEqual(build(behind).parts, [], "sin cobertura, nada");

  // Cuerda silenciosa y Supresor (más allá de 30 pies): fallar estando oculto no te delata, como Sigilosa.
  const { onAttackRolled } = await importScript("engine/attack.mjs");
  const sniper = mkActor("Francotiradora"); sniper.statuses = new Set(["hidden"]);
  const quiet = mkWeapon(sniper, ["aaWhisperString", "amm"]);
  chat.length = 0;
  await onAttackRolled([roll(5)], atk(quiet, sniper, mkActor("Guardia")));
  assert.ok(chat.some(c => String(c.content).includes("fa-eye-slash")), "cuerda silenciosa: no se delata");

  // Cañón aturdidor: si el disparo deja a 0 PG a un objetivo, cae inconsciente y estable (lo aplica el DJ).
  const { onFireModeDamage, onKnockOutUpdate, registerFireModes } = await importScript("engine/firemodes.mjs");
  registerFireModes();
  game.users = { activeGM: null };
  const ko = mkWeapon(sniper, ["aaModKnockOutBarrel", "amm"]);
  const victim = mkActor("Bandido"); victim.uuid = "Actor.bandido";
  victim.system.attributes.hp = { value: 0 };
  const upd = [];
  victim.update = async (u) => { upd.push(u); };
  onFireModeDamage([{ total: 9, dice: [] }], atk(ko, sniper, victim));
  chat.length = 0;
  await onKnockOutUpdate(victim, { system: { attributes: { hp: { value: 0 } } } });
  assert.deepEqual(victim.toggled.at(-1), ["unconscious", true], "inconsciente");
  assert.equal(upd.at(-1)?.["system.attributes.death.success"], 3, "y estable");
  assert.ok(chat.some(c => String(c.content).includes(L("Prop.aaModKnockOutBarrel"))));
  // Una vez: otro golpe a 0 no lo repite; y sin disparo previo, nada.
  const before = upd.length;
  await onKnockOutUpdate(victim, { system: { attributes: { hp: { value: 0 } } } });
  assert.equal(upd.length, before, "sólo una vez");
  const other = mkActor("Otro"); other.uuid = "Actor.otro"; other.update = async (u) => upd.push(u);
  await onKnockOutUpdate(other, { system: { attributes: { hp: { value: 0 } } } });
  assert.equal(upd.length, before, "sin disparo previo, nada");
}

console.log("props-auto: ok");
