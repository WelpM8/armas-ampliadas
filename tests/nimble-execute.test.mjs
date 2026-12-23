// 1.74.0: Diestra en la mano torpe y Ejecutora en la mesa (Midi-QOL): el modo que da dnd5e manda sobre uno guardado
// de un ataque anterior; los objetivos salen también del flujo de Midi; aturdido y petrificado cuentan como incapacitado.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => d };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.foundry = {
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id123456" },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
globalThis.game = {
  release: { generation: 14 },
  user: { isGM: true, targets: new Set() },
  settings: { get: () => false },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k}:${JSON.stringify(d)}` }
};
const { onPreDamage, onBuildDamage } = await importScript("engine/damage.mjs");
const { lastAttackMode } = await importScript("engine/attack.mjs");
const actor = { name: "Jack", system: { abilities: { dex: { mod: 3, value: 16 }, str: { mod: 0, value: 10 } } }, items: [] };
let n = 0;
const weapon = (props) => ({ uuid: `Actor.a.Item.w${++n}`, name: "Daga", type: "weapon", actor, flags: {}, getFlag: () => null,
  system: { properties: new Set(props), damage: { base: { number: 1, denomination: 4, types: new Set(["piercing"]) } }, type: { value: "simpleM" } } });
const roll = (item, { attackMode, midiOptions } = {}) => {
  const c = { subject: { id: "dnd5eactivity000", uuid: `${item.uuid}.Activity.dnd5eactivity000`, item, actor }, attackMode, midiOptions,
    rolls: [{ base: true, parts: ["1d4"], data: { mod: 3 }, options: { type: "piercing", types: ["piercing"] } }] };
  onPreDamage(c);
  return c.rolls[0];
};
const target = (...statuses) => ({ actor: { statuses: new Set(statuses), system: {} } });

// 1. Diestra con la mano torpe: suma el modificador y lo dice en la tarjeta.
let r = roll(weapon(["aaNimble", "lgt", "fin"]), { attackMode: "offhand" });
// El modificador va como la característica explícita: Midi-QOL quita «@mod» de la mano torpe al rehacer la tirada.
assert.deepEqual(r.parts, ["1d4", "@abilities.dex.mod"]);
assert.ok(r.options.aaNotes?.includes("AA.Engine.Nimble"), "nota de Diestra");

// 2. Aunque quede guardado un ataque a una mano reciente con la misma arma, si dnd5e dice «mano torpe», manda dnd5e.
const dag = weapon(["aaNimble", "lgt"]);
lastAttackMode.set(dag.uuid, { mode: "oneHanded", rolled: true, ts: Date.now() });
assert.deepEqual(roll(dag, { attackMode: "offhand" }).parts, ["1d4", "@abilities.dex.mod"], "el modo de dnd5e manda");
// …y sin modo en la tirada (algunos flujos de Midi), vale el guardado.
lastAttackMode.set(dag.uuid, { mode: "offhand", rolled: true, ts: Date.now() });
assert.deepEqual(roll(dag, {}).parts, ["1d4", "@abilities.dex.mod"], "sin modo en la tirada, el del ataque");
// Sin Diestra, la mano torpe sigue sin modificador.
assert.deepEqual(roll(weapon(["lgt"]), { attackMode: "offhand" }).parts, ["1d4"]);

// 3. Ejecutora: con los objetivos del usuario…
const exe = weapon(["aaExecute"]);
game.user.targets = new Set([target("restrained")]);
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4", "1d4"]);
// …aturdido y petrificado son incapacitados (aunque el estado «incapacitado» no venga aparte)…
game.user.targets = new Set([target("stunned")]);
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4", "1d4"], "aturdido");
game.user.targets = new Set([target("petrified")]);
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4", "1d4"], "petrificado");
// …derribado o agarrado no.
game.user.targets = new Set([target("prone", "grappled")]);
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4"]);

// 4. Con Midi-QOL, si quien tira el daño no tiene objetivos marcados (el DJ, o ya se desmarcaron), los del flujo de Midi.
game.user.targets = new Set();
const hit = target("unconscious");
globalThis.MidiQOL = { Workflow: { getWorkflow: (id) => (id === "wf1" || id?.endsWith?.("dnd5eactivity000") ? { hitTargets: new Set([hit]), targets: new Set([hit]) } : null) } };
assert.deepEqual(roll(exe, { attackMode: "oneHanded", midiOptions: { workflowId: "wf1" } }).parts, ["1d4", "1d4"], "por workflowId");
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4", "1d4"], "por la actividad");
delete globalThis.MidiQOL;

// 5. En la mesa (registro del 14-12): Midi-QOL rehace la tirada al abrir la ventana del daño y se pierde lo añadido
//    («1d6 + 1» en vez de «1d6 + 1 + 3»). Al terminar de construirla (postBuildDamageRollConfig) se vuelve a asegurar,
//    sin duplicar nada.
{
  const garra = weapon(["aaNimble", "lgt", "fin", "mgc"]);
  const process = { subject: { id: "dnd5eactivity000", item: garra, actor }, attackMode: "offhand" };
  const rebuilt = { parts: ["1d4", "@magicalBonus"], data: { mod: 3 }, options: { type: "piercing" } };
  onBuildDamage(process, rebuilt, 0);
  assert.deepEqual(rebuilt.parts, ["1d4", "@magicalBonus", "@abilities.dex.mod"], "Diestra vuelve");
  onBuildDamage(process, rebuilt, 0);
  assert.equal(rebuilt.parts.filter(p => p === "@abilities.dex.mod").length, 1, "sin duplicar");
  // Si dnd5e/Midi-QOL deja data.mod = 0 por mano torpe y STR=0, DEX=3, Sutil debe seguir eligiendo DES.
  const zeroMod = { parts: ["1d4"], data: { mod: 0 }, options: { type: "piercing" } };
  onBuildDamage(process, zeroMod, 0);
  assert.deepEqual(zeroMod.parts, ["1d4", "@abilities.dex.mod"], "Diestra con data.mod=0 usa DES");
  // Con «@mod» ya puesto (dnd5e lo deja si el modificador es negativo), no se añade otro.
  const withMod = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: {} };
  onBuildDamage(process, withMod, 0);
  assert.deepEqual(withMod.parts, ["1d4", "@mod"]);
  // Ejecutora: la tirada rehecha recupera su dado, una sola vez aunque se reconstruya varias.
  game.user.targets = new Set([target("restrained")]);
  const dagger = weapon(["aaExecute", "fin", "lgt", "thr"]);
  const p2 = { subject: { id: "dnd5eactivity000", item: dagger, actor }, attackMode: "oneHanded" };
  const r2 = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: {} };
  onBuildDamage(p2, r2, 0);
  onBuildDamage(p2, r2, 0);
  assert.deepEqual(r2.parts, ["1d4", "@mod", "1d4"], "un dado más, una vez");
  game.user.targets = new Set([target("prone")]);
  const r3 = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: {} };
  onBuildDamage(p2, r3, 0);
  assert.deepEqual(r3.parts, ["1d4", "@mod"], "sin condición, nada");
  // Sólo la tirada base (índice 0).
  game.user.targets = new Set([target("restrained")]);
  const r4 = { parts: ["1d6"], data: {}, options: {} };
  onBuildDamage(p2, r4, 1);
  assert.deepEqual(r4.parts, ["1d6"]);
  game.user.targets = new Set();
}


// 5b. 2.7.37: lo que se repone es de esa actividad; otra del mismo arma, justo después, tira solo su daño.
{
  game.user.targets = new Set([target("restrained")]);
  const w = weapon(["aaExecute"]);
  roll(w, { attackMode: "oneHanded" });
  const other = { subject: { id: "otraactividad000", item: w, actor, damage: { includeBase: false } }, attackMode: "oneHanded" };
  const r = { parts: ["2d6"], data: {}, options: { type: "fire" } };
  onBuildDamage(other, r, 0);
  assert.deepEqual(r.parts, ["2d6"], "sin el daño del ataque anterior");
  game.user.targets = new Set();
}

// 6. Re-aplicación idempotente en onBuildDamage para Obra maestra, Monje, Demoledora, Pólvora (regla común) y Munición especial.
{
  const mw = weapon(["aaMasterwork"]);
  const pmw = { subject: { id: "dnd5eactivity000", item: mw, actor }, attackMode: "oneHanded" };
  const rmw = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: {} };
  onBuildDamage(pmw, rmw, 0);
  onBuildDamage(pmw, rmw, 0);
  assert.deepEqual(rmw.parts, ["1d4r1", "@mod"], "Obra maestra idempotente");

  const monkActor = { ...actor, classes: { monk: {} }, system: { ...actor.system, scale: { monk: { die: { faces: 8 } } } } };
  const monkW = { ...weapon(["aaMonk"]), actor: monkActor };
  const pmk = { subject: { id: "dnd5eactivity000", item: monkW, actor: monkActor }, attackMode: "oneHanded" };
  const rmk = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: {} };
  onBuildDamage(pmk, rmk, 0);
  onBuildDamage(pmk, rmk, 0);
  assert.deepEqual(rmk.parts, ["1d8", "@mod"], "Monje sube dado de forma idempotente");

  const dem = weapon(["aaDemolish"]);
  game.user.targets = new Set([{ actor: { type: "vehicle", statuses: new Set(), system: {} } }]);
  const pdem = { subject: { id: "dnd5eactivity000", item: dem, actor }, attackMode: "oneHanded" };
  const rdem = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: {} };
  onBuildDamage(pdem, rdem, 0);
  onBuildDamage(pdem, rdem, 0);
  assert.deepEqual(rdem.parts, ["(1d4 + @mod) * 2"], "Demoledora duplica una sola vez");
  game.user.targets = new Set();

  const origGet = game.settings.get;
  game.settings.get = (_m, k) => k === "firearmsCommon";
  const bp = weapon(["aaBlackpowder"]);
  const pbp = { subject: { id: "dnd5eactivity000", item: bp, actor }, attackMode: "oneHanded" };
  const rbp = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: {} };
  onBuildDamage(pbp, rbp, 0);
  onBuildDamage(pbp, rbp, 0);
  assert.deepEqual(rbp.parts, ["2d4"], "Pólvora común +1 dado sin @mod, idempotente");
  game.settings.get = origGet;

  const rw = weapon(["aaRounds"]);
  const ammo = { flags: { "armas-ampliadas": { round: "silvered" } } };
  const prw = { subject: { id: "dnd5eactivity000", item: rw, actor }, attackMode: "oneHanded", ammunition: ammo };
  const rrw = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: { type: "piercing", types: ["piercing"] } };
  onBuildDamage(prw, rrw, 0);
  assert.equal(rrw.options.type, "piercing");
  const ammoFire = { flags: { "armas-ampliadas": { round: "explosive" } } };
  const prw2 = { subject: { id: "dnd5eactivity000", item: rw, actor }, attackMode: "oneHanded", ammunition: ammoFire };
  onBuildDamage(prw2, rrw, 0);
  assert.equal(rrw.options.type, "fire", "Munición incendiaria cambia tipo en onBuildDamage");

  // aaSplitOffhand00 con Diestra no debe duplicar @mod si ya tiene @abilities.dex.mod
  const splitW = weapon(["aaNimble", "fin"]);
  const psplit = { subject: { id: "aaSplitOffhand00", item: splitW, actor }, attackMode: "oneHanded" };
  const rsplit = { parts: ["1d4"], data: { mod: 0 }, options: { type: "piercing" } };
  onBuildDamage(psplit, rsplit, 0);
  assert.deepEqual(rsplit.parts, ["1d4", "@abilities.dex.mod"], "aaSplitOffhand00 sin duplicar @mod");
}

// 7. distance() lee x/y directo en TokenDocument sin tocar .document (Midi-QOL 14.6.9+)
{
  const { distance } = await importScript("engine/util.mjs");
  let touchedDoc = false;
  const mkTokDoc = (x, y) => ({
    x, y,
    get document() { touchedDoc = true; return this; }
  });
  assert.equal(distance(mkTokDoc(0, 0), mkTokDoc(3, 4)), 5);
  assert.equal(touchedDoc, false, "distance() no toca .document si x/y ya están en el TokenDocument");
}


// 8. Regresiones de auditoría profunda: aaLiquidate, nybVicious, eqBalanced, bonusDice idempotente y aaAmbush en onBuildAttack.
{
  const { onBuildAttack } = await importScript("engine/attack.mjs");
  const liq = weapon(["aaLiquidate"]);
  const pliq = { subject: { id: "dnd5eactivity000", item: liq, actor }, options: {} };
  const rliq = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: { isCritical: true, attackMode: "aaUnderwater" } };
  onBuildDamage(pliq, rliq, 0);
  onBuildDamage(pliq, rliq, 0);
  assert.equal(rliq.options.critical?.bonusDice, 1, "aaLiquidate suma 1 dado crítico sin duplicar");

  const nybW = { ...weapon([]), flags: { "armas-ampliadas": { id: "custom-nyb", nybor: [{ key: "vicious", tier: "rare" }] } } };
  const pnyb = { subject: { id: "dnd5eactivity000", item: nybW, actor } };
  const rnyb = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: { isCritical: true } };
  onBuildDamage(pnyb, rnyb, 0);
  onBuildDamage(pnyb, rnyb, 0);
  assert.deepEqual(rnyb.parts, ["1d4", "@mod", "2d6"], "nybVicious añade 2d6 en config.parts sin duplicar");

  const balArmor = { type: "equipment", system: { equipped: true, properties: new Set(["aaBalanced"]) } };
  const balActor = { name: "Bal", system: { abilities: { str: { value: 12, mod: 1 }, dex: { value: 16, mod: 3 } } }, items: [balArmor] };
  const plainSword = { uuid: "Actor.b.Item.s1", name: "Espada", type: "weapon", actor: balActor, flags: {}, getFlag: () => null,
    system: { properties: new Set(), damage: { base: { number: 1, denomination: 8, types: new Set(["slashing"]) } }, type: { value: "martialM" } } };
  const pbal = { subject: { id: "dnd5eactivity000", item: plainSword, actor: balActor, ability: "str" }, attackMode: "oneHanded" };
  const rbal = { parts: ["1d8", "@mod"], data: { mod: 1 }, options: { ability: "str" } };
  onBuildDamage(pbal, rbal, 0);
  assert.equal(rbal.data.mod, 3, "Armadura equilibrada aplica DES aunque el arma no tenga propiedades del módulo");

  globalThis.game.combat = { round: 1, turn: 0, turns: [] };
  const ambW = weapon(["aaAmbush"]);
  const atkCfg = { parts: ["1d20", "@mod"], options: {} };
  onBuildAttack({ subject: { id: "dnd5eactivity000", item: ambW, actor } }, atkCfg);
  assert.equal(atkCfg.options.advantage, true, "aaAmbush da ventaja en ronda 1");
  assert.ok(!atkCfg.options.aaReasons?.some(s => s.includes("[object Object]")), "aaAmbush no pasa config como motivo");
  delete globalThis.game.combat;
}

console.log("nimble-execute: OK");
