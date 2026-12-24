import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 1.71: reglas de Arcane Artillery (Grit N' Glory / Definitive Edition): Apuntar y sus accesorios, Ráfaga, Automática,
// Multidisparo, Desgarradora, Rompecoberturas, Culatazo, cerrojo/palanca/corredera (y Cerrojo recto) y el riel.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importScript = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const getPath = (obj, k) => k.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), obj);

const chat = [], warns = [];
globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => { chat.push(d); return d; }, getSpeaker: () => ({}) };
globalThis.ui = { notifications: { warn: (m) => warns.push(m), info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] }, grid: null };
let d6 = 4;
globalThis.Roll = class { constructor(f) { this.formula = f; } evaluateSync() { this.total = d6; return this; } async evaluate() { this.total = d6; return this; } };
globalThis.foundry = {
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id123456", getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    mergeObject: (t, s) => ({ ...t, ...s }) },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
globalThis.game = {
  release: { generation: 14 }, user: { id: "u1", isGM: true, targets: new Set() }, users: { activeGM: null }, settings: { get: () => false }, combat: { id: "c", round: 1, turn: 0 },
  i18n: { lang: "es", localize: (k) => getPath(es, k) ?? k, has: (k) => getPath(es, k) !== undefined, format: (k, d = {}) => String(getPath(es, k) ?? k).replace(/\{(\w+)\}/g, (_, a) => d[a] ?? "") }
};

const { MODULE_ID } = await importScript("constants.mjs");
const { PROP } = await importScript("data/properties.mjs");
const { byId } = await importScript("data/catalog.mjs");
const { buildItem } = await importScript("build.mjs");
const art = await importScript("engine/artillery.mjs");
const L = (k) => getPath(es, `AA.${k}`);

const mkActor = (name) => {
  const a = { id: name, uuid: `Actor.${name}`, name, isOwner: true, statuses: new Set(), items: [], flags: {},
    system: { abilities: { str: { value: 12, mod: 1 }, dex: { value: 16, mod: 3 }, con: { value: 12, mod: 1 } }, attributes: { prof: 2, ac: { value: 15 } } } };
  a.toggled = [];
  a.toggleStatusEffect = async (id, o) => { a.toggled.push([id, o?.active]); };
  a.getFlag = (ns, k) => a.flags?.[ns]?.[k];
  a.setFlag = async (ns, k, v) => { ((a.flags ??= {})[ns] ??= {})[k] = v; };
  a.unsetFlag = async (ns, k) => { delete a.flags?.[ns]?.[k]; };
  return a;
};
let nId = 0;
const gun = (actor, props, { id = null, values = {}, range = { value: 90, long: 300 } } = {}) => {
  const it = { id: `g${++nId}`, uuid: `Item.g${nId}`, name: id ?? "Rifle", type: "weapon", actor, parent: actor, isOwner: true,
    system: { equipped: true, type: { value: "martialR" }, properties: new Set(["amm", "aaBlackpowder", ...props]), range, damage: { base: { number: 1, denomination: 8, types: ["piercing"] } } },
    flags: { [MODULE_ID]: { props: values, ...(id ? { id } : {}) } } };
  it.getFlag = (ns, k) => it.flags?.[ns]?.[k];
  it.setFlag = async (ns, k, v) => { it.flags[ns][k] = v; };
  it.unsetFlag = async (ns, k) => { delete it.flags[ns][k]; };
  actor.items.push(it);
  return it;
};
const proc = (item, actor, targets = [], mode = null) => ({ subject: { item, actor, attackMode: mode }, attackMode: mode, workflow: { targets: new Set(targets.map(t => ({ actor: t }))) } });
const cfg = (mode = null) => ({ parts: [], options: { attackMode: mode } });
const roll = (total, nat = 10) => ({ total, isFumble: nat === 1, isCritical: nat === 20, d20: { total: nat }, dice: [{ total: nat }], options: {} });
const use = (activity) => art.onArtilleryUsed(activity);

// 0. Ya no son «sólo aviso».
for (const k of ["aaBurstFire", "aaAutomatic", "aaMultiShot", "aaShredding", "aaCoverBreaking", "aaBipod", "aaStock", "aaPistolGrip", "aaStraightPull"])
  assert.equal(PROP[k]?.how, "auto", `${k} automatizada`);
assert.equal(PROP.aaRifling.how, "info", "ánima rayada: ya va en el alcance del arma");
assert.equal(PROP.aaRail.how, "info", "riel: requisito de accesorios");

// 1. Apuntar: acción adicional en las armas de fuego; +1, y otra vez +2 (no más); se gasta en el siguiente ataque.
{
  const acts = buildItem(byId("aa-musket")).system.activities;
  assert.equal(acts.aaAim00000000000?.type, "utility");
  assert.ok(!buildItem(byId("longsword")).system.activities.aaAim00000000000, "sólo armas de fuego");
  const a = mkActor("Tiradora"), t = mkActor("Blanco");
  const rifle = gun(a, []);
  const aim = { id: "aaAim00000000000", item: rifle, actor: a };
  await use(aim);
  let c = cfg(); art.onArtilleryBuildAttack(proc(rifle, a, [t]), c);
  assert.deepEqual(c.parts, ["1"], "apuntar: +1");
  await use(aim); await use(aim);
  c = cfg(); art.onArtilleryBuildAttack(proc(rifle, a, [t]), c);
  assert.deepEqual(c.parts, ["2"], "dos veces: +2, y no pasa de ahí");
  await art.onArtilleryAttackRolled([roll(18)], proc(rifle, a, [t]));
  c = cfg(); art.onArtilleryBuildAttack(proc(rifle, a, [t]), c);
  assert.deepEqual(c.parts, [], "se gasta al disparar (también para el Ataque extra)");
  // Moverse o usar otra acción lo quita.
  await use(aim);
  await art.onArtilleryTokenMove({ actor: a }, { x: 100 }, {}, "u1");
  c = cfg(); art.onArtilleryBuildAttack(proc(rifle, a, [t]), c);
  assert.deepEqual(c.parts, [], "moverse quita el apuntado");
  await use(aim);
  await use({ id: "dnd5eDash00000000", item: { id: "x", type: "feat" }, actor: a });
  c = cfg(); art.onArtilleryBuildAttack(proc(rifle, a, [t]), c);
  assert.deepEqual(c.parts, [], "otra acción también");
  // Usar la actividad de ataque de la misma arma (cualquier id, como las de armas que no son del catálogo) no lo quita:
  // en dnd5e la tirada llega después de usarla. Atacar con otra arma, sí.
  await use(aim);
  await use({ id: "dnd5eattack12345", type: "attack", item: rifle, actor: a });
  c = cfg(); art.onArtilleryBuildAttack(proc(rifle, a, [t]), c);
  assert.deepEqual(c.parts, ["1"], "su propio ataque no lo gasta antes de tirar");
  await use({ id: "dnd5eattack12345", type: "attack", item: { id: "otra", type: "weapon" }, actor: a });
  c = cfg(); art.onArtilleryBuildAttack(proc(rifle, a, [t]), c);
  assert.deepEqual(c.parts, [], "atacar con otra arma lo quita");
  // Sólo quien mueve el token borra el apuntado (no los demás dueños a la vez).
  await use(aim);
  await art.onArtilleryTokenMove({ actor: a }, { x: 5 }, {}, "otro-usuario");
  c = cfg(); art.onArtilleryBuildAttack(proc(rifle, a, [t]), c);
  assert.deepEqual(c.parts, ["1"], "lo movió otro usuario: este cliente no toca nada");
  await art.onArtilleryAttackRolled([roll(18)], proc(rifle, a, [t]));
  // No se puede apuntar con dos armas ligeras.
  const p1 = gun(a, ["lgt"]), p2 = gun(a, ["lgt"]);
  rifle.system.equipped = false;
  assert.equal(art.onArtilleryPreUse({ id: "aaAim00000000000", item: p1, actor: a }), false, "dos ligeras: no apunta");
  p2.system.equipped = false; rifle.system.equipped = true;
}

// 2. Accesorios: culata y empuñadura de pistola +1 al apuntar; mira telescópica +1 y obliga a apuntar; mira de largo
// alcance +2; freno de boca −1; punto luminoso +1 y ventaja en alcance normal; empuñadura delantera +1 sin apuntar;
// cañón pesado: desventaja sin apuntar.
{
  const a = mkActor("Francotiradora"), t = mkActor("Blanco");
  const aimed = async (props) => { const g = gun(a, props); await use({ id: "aaAim00000000000", item: g, actor: a }); const c = cfg(); art.onArtilleryBuildAttack(proc(g, a, [t]), c); await art.onArtilleryAttackRolled([roll(15)], proc(g, a, [t])); return c; };
  const plain = (props) => { const g = gun(a, props); const c = cfg(); art.onArtilleryBuildAttack(proc(g, a, [t]), c); return c; };
  assert.deepEqual((await aimed(["aaStock"])).parts, ["2"], "culata: +1 más");
  assert.deepEqual((await aimed(["aaPistolGrip"])).parts, ["2"]);
  assert.deepEqual((await aimed(["aaLongshotSight"])).parts, ["3"], "largo alcance: +2 más");
  assert.deepEqual((await aimed(["aaMuzzleBrake", "aaStock"])).parts, ["1"], "freno de boca: −1");
  const gd = await aimed(["aaGlowingDot"]);
  assert.deepEqual(gd.parts, ["2"]); assert.equal(gd.options.advantage, true, "punto luminoso: ventaja apuntando");
  assert.deepEqual(plain(["aaGlowingDot"]).parts, [], "sin apuntar, nada");
  assert.deepEqual(plain(["aaForegrip"]).parts, ["1"], "empuñadura delantera: +1 sin apuntar");
  assert.deepEqual((await aimed(["aaForegrip"])).parts, ["1"], "y no se suma al apuntar");
  assert.equal(plain(["aaHeavyBarrel"]).options.disadvantage, true, "cañón pesado: desventaja sin apuntar");
  const scope = gun(a, ["aaTelescopicSight"]);
  warns.length = 0;
  assert.equal(art.onArtilleryPreAttack(proc(scope, a, [t])), false, "mira telescópica: hay que apuntar");
  assert.ok(warns.length);
  await use({ id: "aaAim00000000000", item: scope, actor: a });
  assert.notEqual(art.onArtilleryPreAttack(proc(scope, a, [t])), false);
  await art.onArtilleryAttackRolled([roll(15)], proc(scope, a, [t]));
  assert.notEqual(art.onArtilleryPreAttack(proc(scope, a, [t])), false, "tras apuntar, puede seguir disparando ese turno");
}

// 3. Ráfaga: en línea (hasta 3 objetivos) la primera tirada normal y las siguientes con desventaja; a un objetivo, con
// desventaja y ⌈1d6/2⌉ tiradas de daño; dos ataques por ronda. El compensador quita la desventaja.
{
  game.combat = { id: "c", round: 2, turn: 0 };
  const a = mkActor("Soldada"), t = mkActor("Blanco");
  const br = gun(a, ["aaBurstFire"], { id: "aa-burst-rifle" });
  const modes = Object.keys((await importScript("data/properties.mjs")).ATTACK_MODES);
  assert.ok(modes.includes("aaBurstSpray") && modes.includes("aaBurstFocus") && modes.includes("aaAutoSpray") && modes.includes("aaAutoFocus"), "modos de ráfaga y automática");
  let c = cfg("aaBurstSpray"); art.onArtilleryBuildAttack(proc(br, a, [t], "aaBurstSpray"), c);
  assert.notEqual(c.options.disadvantage, true, "primera de la ráfaga, normal");
  await art.onArtilleryAttackRolled([roll(15)], proc(br, a, [t], "aaBurstSpray"));
  for (let i = 0; i < 2; i++) {
    assert.notEqual(art.onArtilleryPreAttack(proc(br, a, [t], "aaBurstSpray")), false, "las de la misma ráfaga no cuentan como ataque nuevo");
    c = cfg("aaBurstSpray"); art.onArtilleryBuildAttack(proc(br, a, [t], "aaBurstSpray"), c);
    assert.equal(c.options.disadvantage, true, "siguientes, con desventaja");
    await art.onArtilleryAttackRolled([roll(15)], proc(br, a, [t], "aaBurstSpray"));
  }
  // Segundo ataque de la ronda (otra ráfaga) sí; el tercero, no.
  assert.notEqual(art.onArtilleryPreAttack(proc(br, a, [t], "aaBurstFocus")), false, "segundo ataque");
  c = cfg("aaBurstFocus"); art.onArtilleryBuildAttack(proc(br, a, [t], "aaBurstFocus"), c);
  assert.equal(c.options.disadvantage, true, "a un objetivo: desventaja");
  await art.onArtilleryAttackRolled([roll(15)], proc(br, a, [t], "aaBurstFocus"));
  warns.length = 0;
  assert.equal(art.onArtilleryPreAttack(proc(br, a, [t], "aaBurstFocus")), false, "tercero: no");
  // Daño a un objetivo: ⌈1d6/2⌉ tiradas (d6 = 5 → 3): 1d8 → 3d8, el modificador una vez.
  d6 = 5;
  const dmg = { rolls: [{ parts: ["1d8", "@mod"], options: {} }] };
  art.onArtilleryPreDamage(dmg, br, "aaBurstFocus");
  assert.deepEqual(dmg.rolls[0].parts, ["3d8", "@mod"]);
  // Compensador: sin desventaja.
  game.combat = { id: "c", round: 3, turn: 0 };
  br.system.properties.add("aaRecoilComp");
  c = cfg("aaBurstFocus"); art.onArtilleryBuildAttack(proc(br, a, [t], "aaBurstFocus"), c);
  assert.notEqual(c.options.disadvantage, true, "compensador: sin desventaja");
}

// 4. Automática: hasta 6 en la salva; a un objetivo 1d6 tiradas de daño y el modificador dos veces; un ataque por ronda.
{
  game.combat = { id: "c", round: 4, turn: 0 };
  const a = mkActor("Ametralladora"), t = mkActor("Blanco");
  const ar = gun(a, ["aaAutomatic"], { id: "aa-automatic-rifle" });
  await art.onArtilleryAttackRolled([roll(15)], proc(ar, a, [t], "aaAutoSpray"));
  for (let i = 0; i < 5; i++) {
    assert.notEqual(art.onArtilleryPreAttack(proc(ar, a, [t], "aaAutoSpray")), false, `salva ${i + 2}/6`);
    await art.onArtilleryAttackRolled([roll(15)], proc(ar, a, [t], "aaAutoSpray"));
  }
  assert.equal(art.onArtilleryPreAttack(proc(ar, a, [t], "aaAutoSpray")), false, "séptima: se acabó la salva y el ataque de la ronda");
  d6 = 4;
  const dmg = { rolls: [{ parts: ["1d8", "@mod"], options: {} }] };
  art.onArtilleryPreDamage(dmg, ar, "aaAutoFocus");
  assert.deepEqual(dmg.rolls[0].parts, ["4d8", "@mod", "@mod"], "1d6 = 4 tiradas, modificador dos veces");
}

// 5. Multidisparo: varias tiradas al mismo objetivo en el turno, −1 acumulado por cada una tras la primera (hasta los
// cañones del arma).
{
  game.combat = { id: "c", round: 5, turn: 0 };
  const a = mkActor("Escopetera"), t = mkActor("Blanco");
  const nock = gun(a, ["aaMultiShot", "aaLongLoad"], { id: "aa-nock-gun", values: { aaLongLoad: "7" } });
  const seq = [];
  for (let i = 0; i < 3; i++) {
    const c = cfg(); art.onArtilleryBuildAttack(proc(nock, a, [t]), c); seq.push(c.parts.join(""));
    await art.onArtilleryAttackRolled([roll(15)], proc(nock, a, [t]));
  }
  assert.deepEqual(seq, ["", "-1", "-2"]);
}

// 6. Desgarradora: al impactar a quien lleva armadura, su CA baja 1; se rompe al llegar a −3 (ligera), −5 (media), −8
// (pesada). Rompecoberturas: aviso de asedio. Culatazo (libro): salvación de CON o derribado, con desventaja si lleva pesada.
{
  const a = mkActor("Escopetera"), t = mkActor("Caballero");
  const updates = [];
  const plate = { id: "plate", name: "Coraza", type: "equipment", system: { equipped: true, type: { value: "light" }, armor: { value: 12 } }, flags: {},
    update: async (u) => { updates.push(u); if (u["system.armor.value"] !== undefined) plate.system.armor.value = u["system.armor.value"]; if (u["system.equipped"] !== undefined) plate.system.equipped = u["system.equipped"]; if (u[`flags.${MODULE_ID}.shred`] !== undefined) plate.flags[MODULE_ID] = { shred: u[`flags.${MODULE_ID}.shred`] }; if (u.name) plate.name = u.name; } };
  t.items = [plate];
  const sg = gun(a, ["aaShredding", "aaCoverBreaking"]);
  chat.length = 0;
  for (let i = 0; i < 3; i++) await art.onArtilleryAttackRolled([roll(20)], proc(sg, a, [t]));
  assert.equal(plate.system.armor.value, 10, "−1 dos veces");
  assert.equal(plate.system.equipped, false, "a la tercera, destrozada (ligera: −3)");
  assert.match(plate.name, /\(/, "lo dice en el nombre");
  assert.ok(chat.some(c => String(c.content).includes(L("Prop.aaCoverBreaking"))), "rompecoberturas: aviso");
  await art.onArtilleryAttackRolled([roll(3)], proc(sg, a, [t]));
  assert.equal(updates.length, 3, "fallar no desgarra");
  // Culatazo: tarjeta con salvación de Constitución (CD 8 + 2 + 3 = 13), con desventaja si lleva armadura pesada.
  const pg = gun(a, ["aaPunting"]);
  chat.length = 0;
  t.items = [{ type: "equipment", system: { equipped: true, type: { value: "heavy" }, armor: { value: 18 } } }];
  await art.onArtilleryAttackRolled([roll(20)], proc(pg, a, [t]));
  const card = chat.find(c => String(c.content).includes(L("Prop.aaPunting")));
  assert.ok(card, "tarjeta de culatazo");
  assert.match(String(card.content), /data-aa-action="aa-save-status"/);
  assert.match(String(card.content), /data-dc="13"/);
  assert.match(String(card.content), /data-status="prone"/);
  assert.match(String(card.content), /data-mode="dis"/, "pesada: con desventaja");
}

// 7. Cerrojo, palanca y corredera: tras cada disparo hay que accionar el mecanismo (cerrojo: acción; palanca y
// corredera: acción adicional; con Cerrojo recto, acción adicional). Riel: los accesorios lo piden.
{
  const bolt = buildItem(byId("aa-bolt-action-rifle")).system.activities.aaCycleAction000;
  assert.equal(bolt?.activation?.type, "bonus", "cerrojo: acción adicional");
  assert.ok(!buildItem(byId("aa-lever-action-rifle")).system.activities.aaCycleAction000, "la palanca se acciona sola");
  assert.ok(!buildItem(byId("aa-pump-action-shotgun")).system.activities.aaCycleAction000, "la corredera también");
  assert.ok(!buildItem(byId("aa-musket")).system.activities.aaCycleAction000, "el mosquete no tiene cerrojo");
  const a = mkActor("Cazadora"), t = mkActor("Blanco");
  const r = gun(a, [], { id: "aa-bolt-action-rifle" });
  r.system.activities = new Map([["aaCycleAction000", { id: "aaCycleAction000" }]]);
  assert.notEqual(art.onArtilleryPreAttack(proc(r, a, [t])), false, "listo para el primer disparo");
  await art.onArtilleryAttackRolled([roll(15)], proc(r, a, [t]));
  warns.length = 0;
  assert.equal(art.onArtilleryPreAttack(proc(r, a, [t])), false, "hay que accionar el cerrojo");
  assert.ok(warns.length);
  await use({ id: "aaCycleAction000", item: r, actor: a });
  assert.notEqual(art.onArtilleryPreAttack(proc(r, a, [t])), false, "accionado");
  // Un rifle «de cerrojo» que no trae la acción de accionar (de otro compendio, hecho a mano) no se queda bloqueado.
  const foreign = gun(a, [], { id: null });
  foreign.name = "Bolt-Action Rifle (homebrew)";
  await art.onArtilleryAttackRolled([roll(15)], proc(foreign, a, [t]));
  assert.notEqual(art.onArtilleryPreAttack(proc(foreign, a, [t])), false, "sin la acción, no se bloquea");
  // Cerrojo recto: no hay que accionarlo.
  r.system.properties.add("aaStraightPull"); await r.setFlag("armas-ampliadas", "unchambered", false);
  await art.onArtilleryAttackRolled([roll(15)], proc(r, a, [t])); assert.notEqual(art.onArtilleryPreAttack(proc(r, a, [t])), false, "cerrojo recto: dispara sin accionarlo");
  const { applyUpgrade } = await importScript("upgrades.mjs");
  assert.equal(typeof applyUpgrade, "function");
  const { upgradePlan } = await importScript("upgrades.mjs");
  const bare = { id: "x", name: "Rifle de repetición", type: "weapon", actor: a, system: { type: { value: "martialR", baseItem: "" }, properties: new Set(["amm", "aaBlackpowder", "aaMisfire"]), price: { value: 100 } }, flags: {} };
  const plan = upgradePlan(a, bare, "aaTelescopicSight");
  assert.ok(plan.error, "mira sin riel: no se puede");
  bare.system.properties.add("aaRail");
  assert.ok(!upgradePlan(a, bare, "aaTelescopicSight").error?.includes?.(L("Upgrade.Err.needsRail")), "con riel, sí");
}

console.log("artillery: ok");
