// Pruebas del módulo (2.7.9): la ventana de diagnóstico se ejecuta de punta a punta con un mundo simulado, sin errores,
// borra su personaje temporal, no deja tarjetas en el chat, y detecta un fallo cuando lo hay.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import process from "node:process";

const esRaw = JSON.parse(readFileSync(new URL("../lang/es.json", import.meta.url), "utf8"));
const flat = (obj, pfx = "") => Object.entries(obj).reduce((a, [k, v]) => {
  const key = pfx ? `${pfx}.${k}` : k;
  return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a);
}, {});
const ES = flat(esRaw);

globalThis.foundry = {
  applications: { api: { ApplicationV2: class {}, DialogV2: {} } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => JSON.parse(JSON.stringify(x)),
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => {
      const ks = p.split("."), last = ks.pop();
      let cur = o;
      for (const k of ks) cur = (cur[k] ??= {});
      cur[last] = v;
    }
  }
};
globalThis.game = {
  i18n: {
    lang: "es",
    localize: (k) => ES[k] ?? k,
    format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k)
  },
  time: { worldTime: 1000 },
  settings: { get: () => true }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async () => ({}) };
globalThis.ui = { notifications: { info: () => {}, warn: () => {}, error: () => {} } };


globalThis.game.user = { isGM: true, targets: new Set() };
globalThis.game.modules = { get: () => null };
globalThis.game.user = { isGM: true, targets: new Set() };
globalThis.game.users = { activeGM: globalThis.game.user };
globalThis.game.version = "14.371";
globalThis.game.system = { version: "6.1.2" };
globalThis.game.i18n.has = (k) => ES[k] !== undefined;
globalThis.game.modules = new Map([["armas-ampliadas", { id: "armas-ampliadas", active: true }], ["midi-qol", { id: "midi-qol", title: "Midi QOL", version: "13.0", active: true }]]);
globalThis.foundry.utils.isNewerVersion = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }) > 0;

const { VERSION } = await import("../scripts/constants.mjs");
globalThis.game.modules.get("armas-ampliadas").version = VERSION;
const { PROPERTIES } = await import("../scripts/data/properties.mjs");
globalThis.CONFIG.DND5E.itemProperties = Object.fromEntries(PROPERTIES.map(p => [p.key, { label: p.key }]));
const { HAMUND_HERBS } = await import("../scripts/herbolario/data/hamund-herbs.mjs");
const { herbalCompendiumId } = await import("../scripts/herbolario/items-pack.mjs");
const packIds = ["armas", "armaduras", "municion", "conjuros", "equipo", "materiales", "paquetes", "tablas", "manual", "herbolario"];
globalThis.game.packs = new Map(packIds.map(p => [`armas-ampliadas.${p}`, { getIndex: async () => (p === "herbolario" ? HAMUND_HERBS.map(h => ({ _id: herbalCompendiumId("herb", h.id) })) : []) }]));
const { SRD_FORMS, SRD_SPELLS } = await import("../scripts/data/srd-refs.mjs");
const srdPack = (ids) => ({ getIndex: async () => ids.map(_id => ({ _id })) });
const srdSpells = (pack) => Object.values(SRD_SPELLS).filter(([, , p = "spells"]) => p === pack).map(([id]) => id);
for (const pack of ["spells", "spells24"]) globalThis.game.packs.set(`dnd5e.${pack}`, srdPack(srdSpells(pack)));
globalThis.game.packs.set("dnd5e.monsters", srdPack(Object.values(SRD_FORMS)));
globalThis.ArmasAmpliadas = { recoverIntoxication: () => {}, setWet: () => {} };
globalThis.HerbolarioAlquimia = { openHerbalism: () => {}, hamund: { rollBiomeHerb: () => {} } };

// Lo que hace Foundry v14 / dnd5e 6 y el mundo simulado tiene que imitar (2.7.11): ForcedDeletion, actividades en una
// Collection con ids de 16, campos de texto que no aceptan null y estados con `name` (no `label`).
class ForcedDeletion {}
globalThis.foundry.data = { operators: { ForcedDeletion } };
class ActivityCollection extends Map {
  *[Symbol.iterator]() { yield* this.values(); }
  get contents() { return [...this.values()]; }
}
const checkId = (id) => { if (!/^[a-zA-Z0-9]{16}$/.test(id)) throw new Error(`[Item.Activity.${id}] validation errors: SchemaField#_validateRecursive (_id)`); return id; };
const STRING_FIELDS = new Set(["system.magicalBonus", "system.armor.magicalBonus"]);
const deepMerge = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b ?? {})) out[k] = v && typeof v === "object" && !Array.isArray(v) && out[k] && typeof out[k] === "object" && !Array.isArray(out[k]) ? deepMerge(out[k], v) : v;
  return out;
};
globalThis.CONFIG.DND5E.conditionTypes = { poisoned: { name: "DND5E.ConPoisoned", img: "" }, paralyzed: { name: "DND5E.ConParalyzed", img: "" }, unconscious: { name: "DND5E.ConUnconscious", img: "" }, blinded: { name: "DND5E.ConBlinded", img: "" }, incapacitated: { name: "DND5E.ConIncapacitated", img: "" }, restrained: { name: "DND5E.ConRestrained", img: "" } };
// Como Foundry: localize recorre la clave con split, así que una clave que no es texto revienta.
{
  const real = globalThis.game.i18n.localize, realFormat = globalThis.game.i18n.format;
  globalThis.game.i18n.localize = (k) => { for (const _ of k.split(".")) { /* igual que getProperty */ } return real(k); };
  globalThis.game.i18n.format = (k, d) => { for (const _ of k.split(".")) { /* igual */ } return realFormat(k, d); };
}

let idn = 0;
const BREAK = {};
globalThis.fromUuidSync = (u) => created.find(a => a.uuid === u) ?? null;
function makeItem(doc, actor) {
  const item = globalThis.foundry.utils.deepClone(doc);
  item.id = `i${++idn}`;
  item.uuid = `Actor.${actor.id}.Item.${item.id}`;
  item.actor = actor; item.parent = actor;
  item.flags ??= {};
  item.system ??= {};
  item.system.properties = new Set(item.system.properties ?? []);
  if (item.system.damage?.base?.types) item.system.damage.base.types = new Set(item.system.damage.base.types);
  // Como en dnd5e: las actividades son una Collection (Map; se recorre por valores, `[id]` no existe) y su id tiene
  // 16 letras o números (si no, Foundry rechaza el objeto con «validation errors»).
  const acts = new ActivityCollection();
  for (const [id, a] of Object.entries(doc.system?.activities ?? {})) acts.set(checkId(id), { ...a, _id: id, id });
  item.system.activities = acts;
  for (const a of acts.values()) { a.item = item; a.actor = actor; }
  item.toObject = () => JSON.parse(JSON.stringify({ ...item, actor: undefined, parent: undefined, system: { ...item.system, properties: [...item.system.properties], damage: item.system.damage ? { ...item.system.damage, base: item.system.damage.base ? { ...item.system.damage.base, types: [...(item.system.damage.base.types ?? [])] } : undefined } : undefined } }));
  item.delete = async () => { const i = actor.items.indexOf(item); if (i >= 0) actor.items.splice(i, 1); return item; };
  const mkEffect = (e) => { if (e._id) checkId(e._id); const eff = { ...e, id: e._id ?? `e${++idn}` }; eff.delete = async () => { item.effects = item.effects.filter(x => x !== eff); }; return eff; };
  item.createEmbeddedDocuments = async (_t, docs) => { const out = docs.map(mkEffect); item.effects.push(...out); return out; };
  item.effects = [];
  for (const e of doc.effects ?? []) item.effects.push(mkEffect(e));
  item.deleteEmbeddedDocuments = async (_t, ids) => { item.effects = item.effects.filter(e => !ids.includes(e.id)); return ids; };
  item.updateEmbeddedDocuments = async () => [];
  item.getFlag = (ns, k) => item.flags?.[ns]?.[k];
  item.setFlag = async (ns, k, v) => { (item.flags[ns] ??= {})[k] = v; return item; };
  item.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      const del = v instanceof ForcedDeletion || k.includes(".-=");
      const path = k.replace(".-=", ".");
      const act = path.match(/^system\.activities\.([^.]+)(?:\.(.+))?$/);
      if (act) {
        const [, id, rest] = act;
        if (del && !rest) { item.system.activities.delete(id); continue; }
        if (!rest) { const cur = item.system.activities.get(checkId(id)); item.system.activities.set(id, deepMerge(cur ?? { _id: id, id, item, actor }, v)); continue; }
        const cur = item.system.activities.get(id);
        if (cur) globalThis.foundry.utils.setProperty(cur, rest, v);
        continue;
      }
      // Campos de texto de dnd5e (FormulaField): null no vale y Foundry lo quita de la actualización.
      if (v === null && STRING_FIELDS.has(path)) continue;
      if (path === "system.properties") item.system.properties = new Set(v);
      else if (path === "system.damage.base.types") item.system.damage.base.types = new Set(v);
      else if (del) { const i = path.lastIndexOf("."); const o = globalThis.foundry.utils.getProperty(item, path.slice(0, i)); if (o) delete o[path.slice(i + 1)]; }
      else globalThis.foundry.utils.setProperty(item, path, v);
    }
    return item;
  };
  return item;
}
const created = [];
const createActor = async (data) => {
  const actor = { id: `a${created.length + 1}`, name: data.name, type: data.type, flags: data.flags ?? {}, effects: [], system: { abilities: { str: { mod: 2, value: 14 }, dex: { mod: 2, value: 14 }, con: { mod: 1 } }, attributes: { prof: 2, ac: {} }, traits: { dr: { value: [] } }, spells: { spell1: {}, spell5: {}, pact: {} } }, deleted: false, isOwner: true };
  actor.uuid = `Actor.${actor.id}`;
  const items = [];
  items.get = (id) => items.find(i => i.id === id);
  Object.defineProperty(items, "contents", { get: () => [...items] });
  actor.items = items;
  actor.getFlag = (ns, k) => actor.flags?.[ns]?.[k];
  actor.setFlag = async (ns, k, v) => { (actor.flags[ns] ??= {})[k] = v; return actor; };
  // Como Foundry: la clave puede ser una ruta.
  actor.unsetFlag = async (ns, k) => { const p = k.split("."), o = p.slice(0, -1).reduce((x, y) => x?.[y], actor.flags?.[ns]); if (o) delete o[p.at(-1)]; };
  // Un efecto en el personaje cambia sus datos mientras dura, como al preparar la ficha.
  const resist = () => { actor.system.traits.dr.value = BREAK.dr ? [] : actor.effects.flatMap(e => (e.changes ?? []).filter(c => c.key === "system.traits.dr.value").map(c => c.value)); };
  actor.effects.get = (id) => actor.effects.find(e => e.id === id);
  actor.createEmbeddedDocuments = async (t, docs) => {
    if (t === "ActiveEffect") { const out = docs.map(d => ({ ...d, id: `ae${++idn}`, parent: actor })); for (const e of out) { e.delete = async () => actor.deleteEmbeddedDocuments("ActiveEffect", [e.id]); e.update = async (x) => Object.assign(e, x); } actor.effects.push(...out); resist(); return out; }
    const out = docs.map(d => makeItem(d, actor)); for (const i of out) for (const [k, v] of Object.entries(reactionPatch(i))) { const [, , id, field] = k.split("."); (i.system.activities.get?.(id) ?? i.system.activities[id])[field] = v; } items.push(...out); return out; };
  actor.createEmbeddedDocuments.bind(actor);
  actor.documentName = "Actor";
  actor.deleteEmbeddedDocuments = async (t, ids) => { if (t === "Item") { for (const id of ids) items.splice(items.findIndex(i => i.id === id), 1); return ids; } for (const id of ids) actor.effects.splice(actor.effects.findIndex(e => e.id === id), 1); resist(); return ids; };
  actor.update = async (patch) => { if (!BREAK.update) for (const [k, v] of Object.entries(patch)) if (k.startsWith("system.attributes.exhaustion") || data.type === "npc") globalThis.foundry.utils.setProperty(actor, k, v); return actor; };
  actor.delete = async () => { actor.deleted = true; };
  created.push(actor);
  return actor;
};
globalThis.game.actors = [];

const chat = [];
globalThis.Roll ??= class { constructor(f) { this.formula = f; } async evaluate() { this.total = 3; return this; } async toMessage(d) { return ChatMessage.create(d); } };
globalThis.ChatMessage = { create: async (d) => { chat.push(d); return d; }, getSpeaker: () => ({}) };
const realCreate = globalThis.ChatMessage.create;

const { runDiagnostics, diagnosticsReport } = await import("../scripts/diagnostics.mjs");
// En Foundry lo hace `preCreateItem`; aquí, al crear el objeto.
const { reactionPatch } = await import("../scripts/engine/reactions.mjs");
const results = await runDiagnostics({ createActor });
const failed = results.filter(r => r.status === "fail");
if (failed.length) console.log(failed);
assert.equal(failed.length, 0, "sin fallos en un mundo sano");
for (const key of ["versions", "api", "poisons", "packs", "lang", "compendium", "srd", "registered", "engine", "reactions", "oil", "herb", "magic", "poison", "cycle", "armorWear", "brewData", "brewCycle", "mana", "styles", "rivals"]) {
  assert.ok(results.some(r => r.key === key && r.status === "pass"), `prueba «${key}» hecha`);
}
assert.match(results.find(r => r.key === "engine").detail, /\d+/, "dice cuántas armas probó");
assert.equal(created.length, 2);
assert.ok(created.every(a => a.deleted), "borra los personajes temporales");
assert.equal(chat.length, 0, "ninguna tarjeta llega al chat");
assert.equal(globalThis.ChatMessage.create, realCreate, "deja ChatMessage.create como estaba");
const report = diagnosticsReport(results);
assert.match(report, /✔/);
assert.match(report, new RegExp(ES["AA.Diag.Group.coat"]));

// Detecta fallos de verdad: una propiedad sin registrar y el Herbolario antiguo activo.
delete globalThis.CONFIG.DND5E.itemProperties.aaAgile;
globalThis.game.modules.set("herbolario-y-alquimia", { id: "herbolario-y-alquimia", active: true });
globalThis.game.packs.set("dnd5e.spells", srdPack(srdSpells("spells").slice(1)));
const bad = await runDiagnostics({ createActor });
assert.equal(bad.find(r => r.key === "registered").status, "fail");
assert.match(bad.find(r => r.key === "registered").detail, /aaAgile/);
assert.equal(bad.find(r => r.key === "conflict").status, "fail");
assert.equal(bad.find(r => r.key === "srd").status, "fail", "avisa del conjuro que ya no está en dnd5e");
// Y las pociones que no hacen nada.
BREAK.dr = true;
assert.equal((await runDiagnostics({ createActor })).find(r => r.key === "brewCycle").detail, ES["AA.Diag.BrewNoEffect"]);
BREAK.dr = false; BREAK.update = true;
assert.equal((await runDiagnostics({ createActor })).find(r => r.key === "brewCycle").detail, ES["AA.Diag.BrewNoAfter"]);
BREAK.update = false;
// Si algo revienta a mitad, el personaje temporal se borra igual.
const boom = async (data) => { const a = await createActor(data); a.createEmbeddedDocuments = async () => { throw new Error("boom"); }; return a; };
const broken = await runDiagnostics({ createActor: boom });
assert.ok(broken.some(r => r.status === "fail" && /boom/.test(r.detail)), "el error aparece en el informe");
assert.ok(created.at(-1).deleted, "y el personaje temporal se borra");

if (process.env.DIAG_SHOW) console.log(diagnosticsReport(results));
// Propiedad mágica cuando se mezclan sistemas (2.7.10): sigue mágica mientras quede algo que la dé, y al quitar lo
// último vuelve a como estaba; un arma mágica de por sí no la pierde, y un objeto antiguo sin dato la conserva.
{
  const { applyRunestone, removeRunestone } = await import("../scripts/runestones.mjs");
  const { applyUpgrade, removeUpgrade } = await import("../scripts/upgrades.mjs");
  const { coatWeaponWithOil, expireOilsForActor } = await import("../scripts/engine/oils.mjs");
  const { applyBrand, removeBrand } = await import("../scripts/brands.mjs");
  const a = await createActor({ name: "Mezcla", type: "character" });
  const mk = async (props = []) => (await a.createEmbeddedDocuments("Item", [{ name: "Espada", type: "weapon", system: { type: { value: "martialM" }, properties: props, damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } } }]))[0];
  const mgc = (i) => (a.items.get(i.id) ?? i).system.properties.has("mgc");
  const cur = (i) => a.items.get(i.id) ?? i;
  globalThis.game.time.worldTime = 1000;

  const s1 = await mk();
  await applyRunestone(a, s1, "fimr:air", null, { mode: "buy", pay: false });
  await coatWeaponWithOil(a, { name: "Aceite", img: "", flags: { "armas-ampliadas": { id: "oil-hunter-base" } } }, cur(s1));
  await removeRunestone(a, cur(s1));
  assert.ok(mgc(s1), "quitar la runa con un aceite activo: sigue mágica");
  globalThis.game.time.worldTime += 4000;
  await expireOilsForActor(a, { notify: false });
  assert.ok(!mgc(s1), "y al caducar el aceite deja de serlo");

  const s2 = await mk(["mgc"]);
  await applyRunestone(a, s2, "fimr:air", null, { mode: "buy", pay: false });
  await removeRunestone(a, cur(s2));
  assert.ok(mgc(s2), "un arma mágica de por sí no pierde la propiedad");

  const s3 = await mk(["mgc"]);
  await s3.update({ "flags.armas-ampliadas.runestone": { key: "fimr:air" }, "flags.armas-ampliadas.runestoneBaseName": "Espada" });
  await removeRunestone(a, cur(s3));
  assert.ok(mgc(s3), "objeto de una versión anterior (sin el dato): se conserva");

  const s4 = await mk();
  await applyBrand(a, s4, 1, "magicalPlus1");
  await applyUpgrade(a, cur(s4), "aaPathArcane", null, { pay: false }).catch(() => null);
  const hadPath = cur(s4).system.properties.has("aaPathArcane");
  await removeBrand(cur(s4), 1);
  assert.ok(hadPath, "la senda arcana se aplicó");
  if (hadPath) {
    assert.ok(mgc(s4), "quitar la marca con la senda arcana puesta: sigue mágica");
    await removeUpgrade(a, cur(s4), "aaPathArcane");
  }
  assert.ok(!mgc(s4), "sin marca ni senda: no mágica");
}

console.log("diagnostics OK");

// 2.7.11: los errores dicen dónde saltaron.
{
  const { errWhere } = await import("../scripts/diagnostics.mjs");
  const e = new Error("x");
  e.stack = "Error: x\n    at foundry.mjs:1:2\n    at statusLabel (http://localhost:30000/modules/armas-ampliadas/scripts/engine/poisons.mjs:114:80)";
  assert.equal(errWhere(e), "engine/poisons.mjs:114");
  e.stack = "Error: x\n    at Localization.localize (http://localhost:30000/scripts/foundry.mjs:5501:12)";
  assert.equal(errWhere(e), "scripts/foundry.mjs:5501");
  assert.equal(errWhere({}), "");
  console.log("diagnostics errWhere OK");
}
