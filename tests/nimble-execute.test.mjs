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
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4", "1d4[piercing]"]);
// …aturdido y petrificado son incapacitados (aunque el estado «incapacitado» no venga aparte)…
game.user.targets = new Set([target("stunned")]);
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4", "1d4[piercing]"], "aturdido");
game.user.targets = new Set([target("petrified")]);
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4", "1d4[piercing]"], "petrificado");
// …derribado o agarrado no.
game.user.targets = new Set([target("prone", "grappled")]);
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4"]);

// 4. Con Midi-QOL, si quien tira el daño no tiene objetivos marcados (el DJ, o ya se desmarcaron), los del flujo de Midi.
game.user.targets = new Set();
const hit = target("unconscious");
globalThis.MidiQOL = { Workflow: { getWorkflow: (id) => (id === "wf1" || id?.endsWith?.("dnd5eactivity000") ? { hitTargets: new Set([hit]), targets: new Set([hit]) } : null) } };
assert.deepEqual(roll(exe, { attackMode: "oneHanded", midiOptions: { workflowId: "wf1" } }).parts, ["1d4", "1d4[piercing]"], "por workflowId");
assert.deepEqual(roll(exe, { attackMode: "oneHanded" }).parts, ["1d4", "1d4[piercing]"], "por la actividad");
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
  // Con «@mod» ya puesto (dnd5e lo deja si el modificador es negativo), no se añade otro.
  const withMod = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: {} };
  onBuildDamage(process, withMod, 0);
  assert.deepEqual(withMod.parts, ["1d4", "@mod"]);
  // Ejecutora: la tirada rehecha recupera su dado, una sola vez aunque se reconstruya varias.
  game.user.targets = new Set([target("restrained")]);
  const dagger = weapon(["aaExecute", "fin", "lgt", "thr"]);
  const p2 = { subject: { id: "dnd5eactivity000", item: dagger, actor }, attackMode: "oneHanded" };
  const r2 = { parts: ["1d4", "@mod"], data: { mod: 3 }, options: { type: "piercing" } };
  onBuildDamage(p2, r2, 0);
  onBuildDamage(p2, r2, 0);
  assert.deepEqual(r2.parts, ["1d4", "@mod", "1d4[piercing]"], "un dado más, una vez");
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

// 6. Con Nik's DnD5e Tweaks, la ventana etiqueta los términos antes de que el módulo los revise («@abilities.dex.mod[DEX]»,
//    «@mod[Dexterity]»): siguen contando, no se añade otro modificador. Un bono de daño de un efecto con el mismo dado
//    que el arma («1d4») no se confunde con el dado de Ejecutora (que va marcado con su tipo de daño).
{
  const garra = weapon(["aaNimble", "lgt", "fin"]);
  const process = { subject: { id: "dnd5eactivity000", item: garra, actor }, attackMode: "offhand" };
  for (const tagged of ["@abilities.dex.mod[DEX]", "@mod[Dexterity]", "+ @abilities.dex.mod"]) {
    const r = { parts: ["1d4", tagged], data: { mod: 3 }, options: {} };
    onBuildDamage(process, r, 0);
    assert.deepEqual(r.parts, ["1d4", tagged], `sin duplicar con «${tagged}»`);
  }
  game.user.targets = new Set([target("restrained")]);
  const dagger = weapon(["aaExecute"]);
  const p2 = { subject: { id: "dnd5eactivity000", item: dagger, actor }, attackMode: "oneHanded" };
  const withBonus = { parts: ["1d4", "@mod", "1d4"], data: { mod: 3 }, options: { type: "piercing" } };
  onBuildDamage(p2, withBonus, 0);
  assert.deepEqual(withBonus.parts, ["1d4", "@mod", "1d4", "1d4[piercing]"], "el bono del efecto no cuenta como Ejecutora");
  // Sin tipo en la tirada: el del arma (que en dnd5e es un Set).
  const noType = { parts: ["1d4"], data: {}, options: {} };
  onBuildDamage(p2, noType, 0);
  assert.deepEqual(noType.parts, ["1d4", "1d4[piercing]"]);
  game.user.targets = new Set();
}

console.log("nimble-execute: OK");
