// 1.74.0: dote «Improvised Fighting» (Lucha improvisada): competencia con las improvisadas y, una vez por turno, el modo
// «Destrozar»: daño máximo con un objeto no mágico, que se rompe (la improvisada vuelve a estar sin objeto).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
const settings = new Map();
globalThis.foundry = {
  applications: { api: { ApplicationV2: class { constructor(o = {}) { this.options = o; } render() { return this; } }, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => JSON.parse(JSON.stringify(x)), debounce: (f) => f,
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => { const ks = p.split("."), l = ks.pop(); let c = o; for (const k of ks) c = (c[k] ??= {}); c[l] = v; },
    randomID: () => Math.random().toString(36).slice(2, 18)
  }
};
globalThis.game = {
  i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  time: { worldTime: 1000 }, release: { generation: 14 },
  settings: { get: (m, k) => settings.get(k), set: async (m, k, v) => settings.set(k, v), register() {}, registerMenu() {} },
  user: { isGM: true, id: "gm" }, users: [], modules: { get: () => null }, packs: { get: () => null, contents: [] }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" },
  damageTypes: { bludgeoning: { label: "Contundente" }, piercing: { label: "Perforante" }, slashing: { label: "Cortante" }, fire: { label: "Fuego" }, cold: { label: "Frío" } } } };
globalThis.ChatMessage = { create: async () => ({}) };
const { hasImprovisedFighting, canShatter, maximizeParts, shatterUsed, markShatter, SHATTER_MODE } = await imp("improvised-fighting.mjs");
const { improvisedUpdate, defaultImprovised } = await imp("improvised.mjs");
const { onPreDamage } = await imp("engine/damage.mjs");

const feat = { type: "feat", name: "Improvised Fighting", system: { identifier: "improvised-fighting" } };
const mkActor = (items = []) => ({ uuid: "Actor.jack", name: "Jack", items, system: { abilities: { str: { mod: 2, value: 14 }, dex: { mod: 1, value: 12 } } } });
const mkImp = (actor, props = [], extra = {}) => ({ uuid: "Actor.jack.Item.imp", name: "Pata de mesa", type: "weapon", actor, parent: actor,
  flags: { "armas-ampliadas": { id: "improvised-weapon", improvised: { label: "Pata de mesa", die: 6, type: "bludgeoning", props: [], keep: true, ...extra } } },
  getFlag: () => null, system: { properties: new Set(props), damage: { base: { number: 1, denomination: 6, types: new Set(["bludgeoning"]) } }, type: { value: "simpleM" }, activities: new Map() } });

// 1. La dote se reconoce por nombre (inglés o español) o identificador; sin ella, nada.
assert.equal(hasImprovisedFighting(mkActor([feat])), true);
assert.equal(hasImprovisedFighting(mkActor([{ type: "feat", name: "Lucha improvisada" }])), true);
assert.equal(hasImprovisedFighting(mkActor([{ type: "feat", name: "Alert" }])), false);
assert.equal(hasImprovisedFighting(mkActor([{ type: "weapon", name: "Improvised Fighting" }])), false, "sólo rasgos/dotes");

// 2. Competencia: con la dote, la improvisada es competente aunque la configuración diga lo contrario.
{
  const actor = mkActor([feat]);
  const item = mkImp(actor);
  assert.equal(defaultImprovised(actor, { flags: {} }).proficient, true, "por defecto, competente");
  assert.equal(improvisedUpdate(item, { die: 6, proficient: false })["system.proficient"], 1, "la dote da competencia");
  assert.equal(improvisedUpdate(mkImp(mkActor([])), { die: 6, proficient: false })["system.proficient"], 0, "sin la dote, lo que diga");
}

// 3. «Destrozar»: sólo improvisada, objeto no mágico y con la dote.
{
  assert.equal(SHATTER_MODE, "aaShatter");
  assert.equal(canShatter(mkImp(mkActor([feat]))), true);
  assert.equal(canShatter(mkImp(mkActor([feat]), ["mgc"])), false, "objeto mágico, no");
  assert.equal(canShatter(mkImp(mkActor([]))), false, "sin la dote, no");
  assert.equal(canShatter({ ...mkImp(mkActor([feat])), flags: {} }), false, "un arma normal, no");
}

// 4. Daño máximo: cada dado sale al máximo (y en un crítico, los dados de más también).
assert.deepEqual(maximizeParts(["1d6", "@mod", "2d4r1", "3"]), ["1d6min6", "@mod", "2d4min4r1", "3"]);
assert.deepEqual(maximizeParts(["1d6min6"]), ["1d6min6"], "no lo repite");

// 5. Una vez por turno (en combate); fuera de combate no hay turnos que contar.
{
  const actor = mkActor([feat]);
  game.combat = { id: "c1", round: 1, turn: 0 };
  assert.equal(shatterUsed(actor), false);
  markShatter(actor);
  assert.equal(shatterUsed(actor), true);
  game.combat = { id: "c1", round: 1, turn: 1 };
  assert.equal(shatterUsed(actor), false, "turno nuevo");
  delete game.combat;
  markShatter(actor);
  assert.equal(shatterUsed(actor), false, "fuera de combate no se limita");
}

// 6. En el daño: modo Destrozar → dados al máximo, nota, y la tirada queda marcada para romper el objeto.
{
  const actor = mkActor([feat]);
  const item = mkImp(actor);
  game.combat = { id: "c2", round: 1, turn: 0 };
  const cfg = () => ({ subject: { id: "aaAttack00000000", item, actor }, attackMode: "aaShatter",
    rolls: [{ base: true, parts: ["1d6", "@mod"], data: { mod: 2 }, options: { type: "bludgeoning", types: ["bludgeoning"] } }] });
  const c = cfg();
  onPreDamage(c);
  assert.deepEqual(c.rolls[0].parts, ["1d6min6", "@mod"]);
  assert.equal(c.rolls[0].options.aaShatter, item.uuid, "marcada para romper el objeto");
  assert.ok(c.rolls[0].options.aaNotes.some(n => n.includes("Pata de mesa")), "nota con el objeto");
  // Segunda vez en el mismo turno: se tira normal y se avisa.
  const c2 = cfg();
  onPreDamage(c2);
  assert.deepEqual(c2.rolls[0].parts, ["1d6", "@mod"]);
  assert.equal(c2.rolls[0].options.aaShatter, undefined);
  assert.ok(c2.rolls[0].options.aaNotes.some(n => n === ES["AA.Engine.ShatterUsed"]), "ya usada este turno");
  delete game.combat;
}

// 7. Romper el objeto: la improvisada vuelve a estar sin objeto (sin nombre, pregunta otra vez) y el modo deja de estar elegido.
{
  const { breakImprovised } = await imp("improvised-fighting.mjs");
  const actor = mkActor([feat]);
  const item = mkImp(actor);
  let patch = null;
  item.update = async (p) => { patch = p; return item; };
  const posted = [];
  globalThis.ChatMessage = { create: async (d) => { posted.push(d); return d; }, getSpeaker: () => ({}) };
  await breakImprovised(item);
  assert.equal(patch["flags.armas-ampliadas.improvised"].keep, false, "vuelve a preguntar");
  assert.equal(patch["flags.armas-ampliadas.improvised"].label, "");
  assert.ok(Object.keys(patch).some(k => k.startsWith("flags.dnd5e") && k.includes("last")), "olvida el último modo (no se queda en Destrozar)");
  assert.equal(posted.length, 1);
  assert.match(posted[0].content, /Pata de mesa/);
}

// 8. El modo existe con su nombre en los dos idiomas.
{
  const en = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/en.json"), "utf8")));
  for (const k of ["AA.Mode.aaShatter", "AA.Engine.Shatter", "AA.Engine.ShatterUsed", "AA.Engine.Shattered"]) {
    assert.ok(ES[k], `es: ${k}`); assert.ok(en[k], `en: ${k}`);
  }
}

// 9. La ventana de la improvisada: con la dote, competencia marcada y bloqueada, y el aviso del modo Destrozar.
{
  const { improvisedDialogHTML } = await imp("apps/improvised-dialog.mjs");
  const withFeat = improvisedDialogHTML(mkActor([feat]), mkImp(mkActor([feat])), { die: 6 });
  assert.match(withFeat, /name="proficient" checked disabled/);
  assert.ok(withFeat.includes(ES["AA.Improvised.FightingHint"]));
  const without = improvisedDialogHTML(mkActor([]), mkImp(mkActor([])), { die: 6 });
  assert.doesNotMatch(without, /name="proficient"[^>]*disabled/);
  assert.ok(!without.includes("aa-imp-feat"));
}

// 10. Con Automated Conditions 5e: el «Destrozar» es una casilla en la ventana del daño (tras impactar), con un efecto
//     en la improvisada; el modo de ataque desaparece para no tener dos maneras de hacerlo.
{
  const { syncShatterEffect, shatterModeAvailable, SHATTER_FLAG } = await imp("improvised-fighting.mjs");
  const ac5e = { active: true };
  game.modules = { get: (id) => (id === "automated-conditions-5e" ? ac5e : null) };
  CONFIG.ActiveEffect = { changeTypes: { add: {}, override: {}, custom: {}, ac5e: { label: "AC5E" } } };
  const mkEffItem = (actor, props = [], die = 8) => {
    const it = mkImp(actor, props, { die });
    it.img = "icons/weapons/clubs/club-simple-brown.webp";
    it.effects = [];
    it.createEmbeddedDocuments = async (_t, list) => { for (const e of list) it.effects.push({ ...structuredClone(e), id: `e${it.effects.length}` }); return list; };
    it.updateEmbeddedDocuments = async (_t, list) => { for (const u of list) Object.assign(it.effects.find(e => e.id === u._id), structuredClone(u)); return list; };
    it.deleteEmbeddedDocuments = async (_t, ids) => { it.effects = it.effects.filter(e => !ids.includes(e.id)); return ids; };
    return it;
  };
  const actor = mkActor([feat]);
  const item = mkEffItem(actor, [], 8);
  assert.equal(shatterModeAvailable(item), false, "con AC5E, sin modo de ataque");
  await syncShatterEffect(item);
  assert.equal(item.effects.length, 1);
  const eff = item.effects[0];
  assert.equal(eff.flags["armas-ampliadas"][SHATTER_FLAG], true);
  assert.equal(eff.transfer, true);
  const ch = eff.changes[0];
  assert.equal(ch.key, "flags.automated-conditions-5e.damage.modifier");
  assert.equal(ch.type, "ac5e", "el tipo de cambio de AC5E");
  for (const part of ["modifier=min8", "addTo=base", "optin", "oncePerTurn", "itemLimited"]) assert.ok(ch.value.split(";").map(x => x.trim()).some(x => x === part || x.startsWith(`${part}`)), `${part} en «${ch.value}»`);
  assert.match(ch.value, /name=[^;]+/);
  // Cambia el dado → el efecto se pone al día (sin duplicarse).
  item.flags["armas-ampliadas"].improvised.die = 12;
  await syncShatterEffect(item);
  assert.equal(item.effects.length, 1);
  assert.match(item.effects[0].changes[0].value, /modifier=min12/);
  // Se vuelve mágico, o se quita AC5E → fuera el efecto (y sin AC5E vuelve el modo).
  item.system.properties.add("mgc");
  await syncShatterEffect(item);
  assert.equal(item.effects.length, 0, "objeto mágico: sin efecto");
  item.system.properties.delete("mgc");
  await syncShatterEffect(item);
  assert.equal(item.effects.length, 1);
  ac5e.active = false;
  await syncShatterEffect(item);
  assert.equal(item.effects.length, 0, "sin AC5E: sin efecto");
  assert.equal(shatterModeAvailable(item), true, "sin AC5E: vuelve el modo");
  // Sin tipo propio de AC5E registrado: cambio «custom».
  ac5e.active = true;
  CONFIG.ActiveEffect = { changeTypes: { add: {}, custom: {} } };
  await syncShatterEffect(item);
  assert.equal(item.effects[0].changes[0].type, "custom");

  // 11. El daño sale con el dado al máximo («1d8min8», lo puso AC5E): el objeto se rompe; si no, nada.
  const { onDamageRolled } = await imp("engine/damage.mjs");
  const it2 = mkEffItem(actor, [], 8);
  it2.isOwner = true;
  let broke = 0;
  it2.update = async () => { broke++; return it2; };
  globalThis.ChatMessage = { create: async (d) => d, getSpeaker: () => ({}) };
  onDamageRolled([{ formula: "1d8 + 2", options: {} }], { subject: { item: it2 } });
  await new Promise(r => setTimeout(r, 10));
  assert.equal(broke, 0, "tirada normal: no se rompe");
  onDamageRolled([{ formula: "2d8min8 + 2", options: {} }], { subject: { item: it2 } });
  await new Promise(r => setTimeout(r, 10));
  assert.equal(broke, 1, "con el dado al máximo: se rompe");
  // 12. Con AC5E, la ventana explica la casilla del daño (no el modo de ataque).
  const { improvisedDialogHTML } = await imp("apps/improvised-dialog.mjs");
  assert.ok(improvisedDialogHTML(actor, mkImp(actor), { die: 6 }).includes(ES["AA.Improvised.FightingHintAC5E"]));
  game.modules = { get: () => null };
  assert.ok(improvisedDialogHTML(actor, mkImp(actor), { die: 6 }).includes(ES["AA.Improvised.FightingHint"]));
}

console.log("improvised-fighting: OK");
