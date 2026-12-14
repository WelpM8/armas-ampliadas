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
const { onPreDamage } = await importScript("engine/damage.mjs");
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
assert.deepEqual(r.parts, ["1d4", "@mod"]);
assert.ok(r.options.aaNotes?.includes("AA.Engine.Nimble"), "nota de Diestra");

// 2. Aunque quede guardado un ataque a una mano reciente con la misma arma, si dnd5e dice «mano torpe», manda dnd5e.
const dag = weapon(["aaNimble", "lgt"]);
lastAttackMode.set(dag.uuid, { mode: "oneHanded", rolled: true, ts: Date.now() });
assert.deepEqual(roll(dag, { attackMode: "offhand" }).parts, ["1d4", "@mod"], "el modo de dnd5e manda");
// …y sin modo en la tirada (algunos flujos de Midi), vale el guardado.
lastAttackMode.set(dag.uuid, { mode: "offhand", rolled: true, ts: Date.now() });
assert.deepEqual(roll(dag, {}).parts, ["1d4", "@mod"], "sin modo en la tirada, el del ataque");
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

console.log("nimble-execute: OK");
