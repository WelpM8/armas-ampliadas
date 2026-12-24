// Armaduras y escudos no mágicos: cada uno da un motivo para comprarlo además de la CA, sus propiedades de serie funcionan
// y la tienda enseña lo que se gana y lo que se pierde.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const hooks = new Map();
Object.assign(globalThis, {
  Hooks: { on: (n, f) => { hooks.set(n, [...(hooks.get(n) ?? []), f]); }, once() {}, callAll() {} },
  CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } },
  ChatMessage: { create: async (d) => d, getSpeaker: () => ({}) }, ui: { notifications: { warn() {}, info() {}, error() {} } }, canvas: {},
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id",
    mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  fromUuidSync: () => null,
  game: { release: { generation: 14 }, time: { worldTime: 0 }, users: { activeGM: { id: "u", isSelf: true } }, user: { id: "u", isGM: true, isActiveGM: true, targets: new Set() }, settings: { get: () => false }, modules: { get: () => null }, combat: null,
    i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } }
});
const { CATALOG } = await imp("data/catalog.mjs");
const { applyTacticalRebalance } = await imp("data/rebalance.mjs");
const { PROP } = await imp("data/properties.mjs");
const { buildItem } = await imp("build.mjs");
const { isMagicItem } = await imp("magic-items.mjs");
const { armorTraits, compareArmorTraits } = await imp("merchants.mjs");

/* ---------- el catálogo ---------- */
const plain = CATALOG.filter(e => ["armor", "shield"].includes(e.kind) && !isMagicItem(e)).map(applyTacticalRebalance);
assert(plain.length >= 85);
const gp = (e) => typeof e.cost === "number" ? e.cost : e.cost.value * ({ cp: 0.01, sp: 0.1, gp: 1, pp: 10 }[e.cost.denomination] ?? 1);
const own = (e) => [...e.props].filter(p => PROP[p]);
const flaws = new Set(["aaNoisy", "aaCumbersomeArmor", "aaCumbersome", "aaBulky"]);
for (const e of plain) assert(own(e).some(p => !flaws.has(p)), `${e.id} no tiene ninguna propiedad que la distinga`);
const dex = (e) => e.dexMax ?? 99;
for (const a of plain) for (const b of plain) {
  if (a === b || a.category !== b.category) continue;
  const worse = (b.ac ?? 0) >= (a.ac ?? 0) && dex(b) >= dex(a) && (b.str || 0) <= (a.str || 0) && (!b.stealth || a.stealth) && gp(b) <= gp(a)
    && own(a).filter(p => !flaws.has(p) && p !== "aaBolstered").every(p => b.props.has(p));
  assert(!worse, `${a.id} (${gp(a)} po) sobra: ${b.id} (${gp(b)} po) es igual o mejor en todo`);
}
// Nada trae de serie dos propiedades que la forja no deja juntar.
for (const e of plain) {
  assert(!(e.props.has("aaBreathable") && (e.props.has("aaInsulated") || e.props.has("aaColdWeather"))), `${e.id}: transpirable y abrigada a la vez`);
  assert(!(e.props.has("aaBolstered") && e.props.has("aaLightened")), `${e.id}: acorazada y aligerada a la vez`);
}

/* ---------- lo de serie funciona ---------- */
const make = (id, over = {}) => { const it = buildItem(CATALOG.find(e => e.id === id)); it.system.equipped = true; it.uuid = `Item.${id}`; it.system.properties = new Set(it.system.properties); Object.assign(it.system, over); return it; };
const changes = (id) => make(id).effects.filter(e => e.transfer).flatMap(e => e.changes).map(c => `${c.key}=${c.value}`);
assert(changes("leather").includes("system.attributes.init.bonus=1"), "Cuero: +1 a la iniciativa");
assert(changes("wicker-armor").includes("system.attributes.movement.swim=30"), "Mimbre: nada");
assert(changes("splint").includes("system.attributes.movement.walk=-5"), "Bandas: lastre");
assert(make("breastplate").system.activities.aaQuickRel000000, "Coraza: botón para quitársela");
assert(make("bone-armor").system.activities.aaSkewering00000, "Hueso: pincha a quien te agarra");
assert.equal(make("bronze-plate-mail").system.activities.aaBurnished00000.save.dc.formula, "10 + @prof");
assert(make("chain-mail").system.properties.has("foc"), "Decorada: canalizador");

/* ---------- Endurecida ---------- */
const { onBuildDamage, onDamageRolled, registerDamage } = await imp("engine/damage.mjs");
registerDamage();
{
  const mail = make("plate");
  mail.update = async (u) => { for (const [k, v] of Object.entries(u)) { const p = k.split("."); const last = p.pop(); p.reduce((o, x) => o[x], mail)[last] = v; } };
  globalThis.fromUuid = async (u) => (u === mail.uuid ? mail : null);
  const victim = { items: [mail], statuses: new Set(), effects: [], system: { attributes: { ac: { equippedArmor: mail } } } };
  const claw = { type: "weapon", name: "Garra", system: { type: { value: "natural" }, properties: new Set(), damage: { base: { types: ["slashing"] } } }, flags: {} };
  claw.actor = { items: [claw], effects: [], system: {}, flags: {}, getFlag: () => undefined };
  const hit = () => { game.user.targets = new Set([{ actor: victim }]); const c = { parts: ["1d8"], data: {}, options: { isCritical: true } }; onBuildDamage({ subject: { item: claw, actor: claw.actor }, isCritical: true }, c, 0); return c; };
  hit();
  assert.equal(mail.system.activities.aaHardened000000.uses.spent, 0, "abrir la ventana no gasta el uso");
  const c = hit();
  assert.equal(c.options.isCritical, false, "el primer crítico pasa a normal");
  onDamageRolled([{ options: c.options }], { subject: { item: claw, actor: claw.actor } });
  await new Promise(r => setTimeout(r, 5));
  assert.equal(mail.system.activities.aaHardened000000.uses.spent, 1);
  assert.equal(hit().options.isCritical, true, "el segundo entra");
}

/* ---------- Acolchada ---------- */
const { comfortableRest } = await imp("engine/attack.mjs");
{
  const cls = (spent, d) => { const c = { type: "class", system: { hd: { spent, denomination: d } } }; c.update = async (u) => { c.system.hd.spent = u["system.hd.spent"]; }; return c; };
  const a = cls(1, "d6"), b = cls(2, "d10"), who = { name: "Ana", items: [make("padded"), a, b] };
  assert.equal(await comfortableRest(who, { longRest: false }), false, "un descanso corto no cuenta");
  assert.equal(await comfortableRest(who, { longRest: true }), true);
  assert.deepEqual([a.system.hd.spent, b.system.hd.spent], [1, 1], "devuelve el dado más grande");
  b.system.hd.spent = a.system.hd.spent = 0;
  assert.equal(await comfortableRest(who, { longRest: true }), false, "nada que devolver");
}

/* ---------- la tienda ---------- */
const labels = (id, tone) => armorTraits(make(id)).filter(t => t.tone === tone).map(t => t.label);
assert.deepEqual(labels("breastplate", "bad"), []);
assert.deepEqual(labels("breastplate", "good").sort(), ["Liberación rápida", "Transpirable"]);
assert.deepEqual(labels("chain-mail", "bad"), ["Desventaja en Sigilo", "Fuerza 13"]);
assert(!labels("lamellan-plate", "bad").includes("Desventaja en Sigilo"));
assert.deepEqual(armorTraits({ type: "weapon", system: {} }), []);
const cmp = compareArmorTraits({ items: [make("chain-mail")] }, { id: "breastplate", source: "catalog", entry: CATALOG.find(e => e.id === "breastplate") });
assert(cmp.gain.includes("Transpirable") && cmp.gain.includes("sin desventaja en Sigilo") && cmp.gain.includes("no pide Fuerza") && cmp.lose.includes("Decorada"), JSON.stringify(cmp));
assert.equal(compareArmorTraits({ items: [] }, { id: "breastplate", source: "catalog", entry: CATALOG.find(e => e.id === "breastplate") }), null);

/* ---------- las que ya estaban en el mundo ---------- */
const { migrateArmorProps } = await imp("migrate.mjs");
{
  const old = (id, props, flags = {}) => {
    const it = { type: "equipment", system: { properties: new Set(props), activities: {} }, effects: [], flags: { "armas-ampliadas": { id, ...flags } }, log: [] };
    it.update = async (u) => { it.log.push(u); if (u["system.properties"]) it.system.properties = new Set(u["system.properties"]); for (const [k, v] of Object.entries(u)) if (k.startsWith("system.activities.")) it.system.activities[k.slice(18)] = v; };
    it.createEmbeddedDocuments = async (_t, d) => { it.effects.push(...d); };
    return it;
  };
  const pav = old("pavise", ["aaRooted"]), forged = old("pavise", ["aaRooted"], { upgradeHistory: { aaRooted: {} } });
  const lea = old("leather", ["aaNimbleArmor"]); lea.effects.push({ id: "x", flags: { "armas-ampliadas": { upgradeKey: "aaNimbleArmor" } } });
  const warm = old("breastplate", ["aaInsulated"]);
  game.items = [pav, forged, lea, warm]; game.actors = [];
  await migrateArmorProps();
  assert(!pav.system.properties.has("aaRooted") && pav.system.properties.has("aaArrowCatcher"));
  assert(forged.system.properties.has("aaRooted"), "lo que se hizo en la forja se respeta");
  assert.equal(lea.effects.length, 1, "la mejora de la forja no se duplica");
  assert(warm.system.properties.has("aaQuickRelease") && !warm.system.properties.has("aaBreathable"));
  assert([pav, forged, lea, warm].every(i => i.log.every(u => !("system.price" in u) && !("system.armor.value" in u))), "ni precio ni CA");
  assert.equal(await migrateArmorProps(), 0, "la segunda vez no hace nada");
}
console.log("armor-choice: OK");
