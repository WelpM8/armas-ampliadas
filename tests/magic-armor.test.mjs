// Armaduras y escudos: las defensas valen contra cualquier arma, las propiedades de los escudos funcionan y las piezas
// mágicas de Nybor y Forged in Magic traen sus efectos, cargas y conjuros.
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
  game: { release: { generation: 14 }, time: { worldTime: 0 }, user: { id: "u", isGM: true, targets: new Set() }, settings: { get: () => false }, modules: { get: () => null }, combat: null,
    i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } }
});
const run = (name, ...args) => { for (const f of hooks.get(name) ?? []) f(...args); };

const { registerAttack } = await imp("engine/attack.mjs");
const { onBuildDamage } = await imp("engine/damage.mjs");
registerAttack();

const eq = (id, type, props = [], extra = {}) => ({ id, name: id, type: "equipment", effects: [],
  system: { equipped: true, attunement: "", attuned: false, type: { value: type }, properties: new Set(props), armor: { value: type === "shield" ? 2 : 14 }, ...extra.system },
  flags: { "armas-ampliadas": { id, ...extra.flags } } });
const wear = (...items) => {
  const actor = { id: "v", uuid: "Actor.v", name: "Víctima", isOwner: true, statuses: new Set(), items, flags: {},
    system: { details: { type: { value: "humanoid" } }, abilities: { str: { value: 10, mod: 0 }, dex: { value: 10, mod: 0 } },
      attributes: { prof: 3, hp: { value: 30, max: 30 }, ac: { value: 14, equippedArmor: items.find(i => i.system.type.value !== "shield") ?? null } } } };
  const created = [];
  const list = [];
  list.find = Array.prototype.find;
  actor.effects = list;
  actor.createEmbeddedDocuments = async (_t, docs) => { for (const d of docs) { const e = { ...d, id: `e${created.length}`, update: async (u) => Object.assign(e, u) }; created.push(e); list.push(e); } return docs; };
  actor.deleteEmbeddedDocuments = async (_t, ids) => { for (const id of ids) list.splice(list.findIndex(e => e.id === id), 1); };
  return actor;
};
// Un arma corriente, sin nada del módulo (un monstruo con su arco o su garra).
const plain = (type, attackType) => ({ id: "p", uuid: "Item.p", name: "Arma corriente", type: "weapon", system: { type: { value: type }, attackType, properties: new Set(), damage: { base: { types: ["piercing"] } } }, flags: {} });
const attackAgainst = (item, victim, attacker = {}) => {
  game.user.targets = new Set([{ actor: victim }]);
  const actor = { id: "m", uuid: "Actor.m", name: "Monstruo", statuses: new Set(), effects: [], items: [item], flags: {}, getFlag: () => undefined, system: { details: { type: { value: attacker.type ?? "beast" } }, abilities: { str: { mod: 2 }, dex: { mod: 2 } } } };
  item.actor = actor; item.parent = actor;
  const config = { parts: [], data: { mod: 2 }, options: {} };
  run("dnd5e.postBuildAttackRollConfig", { subject: { item, actor } }, config, 0);
  return config;
};

/* ---------- las defensas valen contra cualquier arma ---------- */
{
  const bow = () => plain("martialR", "ranged"), claw = () => plain("natural", "melee");
  assert(attackAgainst(bow(), wear(eq("x", "shield", ["aaArrowCatcher"]))).parts.includes("-2"), "Atrapa-flechas contra un arco corriente");
  assert(!attackAgainst(claw(), wear(eq("x", "shield", ["aaArrowCatcher"]))).parts.length, "Atrapa-flechas no cuenta cuerpo a cuerpo");
  assert.equal(attackAgainst(claw(), wear(eq("x", "medium", ["aaProtected"])), { type: "undead" }).options.disadvantage, true, "Protegida contra la garra de un muerto viviente");
  assert.equal(attackAgainst(claw(), wear(eq("x", "medium", [], { flags: { nybor: [{ key: "displacer", tier: "rare" }] } }))).options.disadvantage, true, "De desplazador contra una garra corriente");
  const crit = { parts: ["1d8"], data: {}, options: { isCritical: true } };
  const it = claw(); const victim = wear(eq("nyb-constructs-armor", "medium"));
  game.user.targets = new Set([{ actor: victim }]);
  it.actor = { items: [it], effects: [], system: {}, flags: {}, getFlag: () => undefined };
  onBuildDamage({ subject: { item: it, actor: it.actor }, isCritical: true }, crit, 0);
  assert.equal(crit.options.isCritical, false, "Adamantina: el crítico de una garra corriente es un golpe normal");
}

/* ---------- las propiedades de los escudos también cuentan ---------- */
const { syncGuard } = await imp("engine/ac.mjs");
const flagged = (actor, key) => actor.effects.find(e => e.flags?.["armas-ampliadas"]?.[key]);
{
  const a = wear(eq("pavise", "shield", ["aaRooted"]), eq("sp", "shield", ["aaSpikedArmor"]), eq("ad-buckler", "shield", ["aaLightened"]));
  // El broquel aligerado, solo, da su iniciativa.
  const b = wear(eq("ad-buckler", "shield", ["aaLightened"]));
  await syncGuard(a); await syncGuard(b);
  assert(flagged(a, "armorRooted"), "Arraigada en un pavés");
  assert(flagged(a, "armorSpiked"), "Pinchos en un escudo");
  assert.equal(flagged(b, "armorLightened")?.changes[0].value, "+3", "Aligerada en un broquel");
  b.items[0].system.equipped = false;
  await syncGuard(b);
  assert(!flagged(b, "armorLightened"), "al soltar el broquel se quita");
}

/* ---------- piezas mágicas: lo que construyen ---------- */
const { buildItem } = await imp("build.mjs");
const { CATALOG } = await imp("data/catalog.mjs");
const { MAGIC_ARMOR_FX, SRD_SPELLS } = await imp("data/magic-armor-fx.mjs");
const built = new Map();
for (const id of Object.keys(MAGIC_ARMOR_FX)) {
  const entry = CATALOG.find(e => e.id === id);
  assert(entry && ["armor", "shield"].includes(entry.kind), `${id} está en el catálogo`);
  const item = buildItem(entry);
  built.set(id, item);
  const pool = Number(item.system.uses.max) || 0;
  for (const [key, act] of Object.entries(item.system.activities)) {
    assert.match(key, /^[a-zA-Z0-9]{16}$/, `${id}: id de actividad`);
    assert.equal(act._id, key);
    assert(!String(act.name).includes("MagicArmor."), `${id}: la acción tiene texto (${act.name})`);
    for (const t of act.consumption.targets) {
      if (t.type === "itemUses") assert(pool >= Number(t.value), `${id}: ${act.name || act.spell?.uuid} gasta ${t.value} de ${pool}`);
      if (t.type === "activityUses") assert(Number(act.uses.max) >= 1, `${id}: ${act.name} lleva su cuenta`);
    }
    for (const e of act.effects ?? []) assert(item.effects.some(x => x._id === e._id && !x.transfer), `${id}: efecto de ${act.name}`);
  }
  // Una carga que nada gasta confunde: si el objeto tiene usos, alguna acción los usa.
  if (pool) assert(Object.values(item.system.activities).some(a => a.consumption.targets.some(t => t.type === "itemUses")), `${id}: tiene cargas y nada las gasta`);
  assert.equal(new Set(item.effects.map(e => e._id)).size, item.effects.length, `${id}: efectos sin id repetido`);
}
const passive = (id) => built.get(id).effects.filter(e => e.transfer).flatMap(e => e.changes).map(c => `${c.key}=${c.value}`);
const act = (id, name) => Object.values(built.get(id).system.activities).find(a => a.name === at(es, `AA.MagicArmor.Act.${name}`));
const cast = (id, spell) => Object.values(built.get(id).system.activities).find(a => a.spell?.uuid.endsWith(SRD_SPELLS[spell][0]));
assert(passive("nyb-djinnis-plate").includes("system.traits.dr.value=thunder"), "Djinn: resistencia a trueno");
assert.equal(cast("nyb-djinnis-plate", "shatter").consumption.targets[0].value, "2", "Djinn: despedazar gasta 2 cargas");
assert.equal(cast("nyb-djinnis-plate", "shatter").spell.challenge.save, "13");
assert(passive("fimr-viperfang-shield").includes("system.traits.di.value=poison") && passive("fimr-viperfang-shield").includes("system.traits.ci.value=poisoned"), "Víbora: inmune al veneno");
assert(passive("nyb-feyguard").some(x => x.startsWith("system.attributes.init.roll.mode=1")), "Feyguard: ventaja en iniciativa");
assert.equal(built.get("nyb-quicksilver-cuirass").system.proficient, 1);
assert.deepEqual(act("nyb-scale-mail-gorgon", "gorgon").profiles.map(p => p.uuid), ["Compendium.dnd5e.monsters.Actor.nZthq6WHLhcdu3te"]);
assert.equal(built.get("fimr-cradok-morket").system.uses.recovery[0].formula, "1d3", "Cradok recupera 1d3 al amanecer");
assert.equal(built.get("nyb-mirror-shield").system.uses.max, "", "Escudo espejo: imagen múltiple y reflejo llevan cuentas separadas");
assert.equal(Object.values(built.get("nyb-mirror-shield").system.activities).filter(a => a.uses.max === "1").length, 2);
// Toda armadura mágica con cargas las gasta en algo, esté o no en la tabla.
for (const e of CATALOG.filter(e => ["armor", "shield"].includes(e.kind) && e.uses)) {
  const it = built.get(e.id) ?? buildItem(e);
  if (it.system.uses.max) assert(Object.values(it.system.activities).some(a => a.consumption.targets.some(t => t.type === "itemUses")), `${e.id}: cargas sin uso`);
}

/* ---------- piezas mágicas: en juego ---------- */
const mage = { system: { attunement: "required", attuned: true } };
{
  // Sin sintonizar no hacen nada; sintonizadas, sí.
  const crit = (attuned) => {
    const it = plain("natural", "melee");
    game.user.targets = new Set([{ actor: wear(eq("nyb-constructs-armor", "medium", [], { system: { attunement: "required", attuned } })) }]);
    it.actor = { items: [it], effects: [], system: {}, flags: {}, getFlag: () => undefined };
    const c = { parts: ["1d8"], data: {}, options: { isCritical: true } };
    onBuildDamage({ subject: { item: it, actor: it.actor }, isCritical: true }, c, 0);
    return c.options.isCritical;
  };
  assert.equal(crit(true), false); assert.equal(crit(false), true, "sin sintonizar, el crítico entra");

  // Legión: −1 por aliado a 5 pies (máx. 2); los enemigos y los caídos no cuentan.
  const holder = wear(eq("nyb-legion-steady-shield", "shield"));
  const tk = (actor, x, disposition, down = false) => ({ actor: actor ?? { statuses: new Set(down ? ["incapacitated"] : []), items: [] }, x, y: 0, document: { disposition } });
  const me = tk(holder, 0, 1);
  const legion = (...others) => {
    canvas.tokens = { placeables: [me, ...others] };
    game.user.targets = new Set([me]);
    const it = plain("natural", "melee");
    it.actor = { id: "m", items: [it], statuses: new Set(), effects: [], flags: {}, getFlag: () => undefined, system: { details: { type: { value: "beast" } }, abilities: {} } };
    const c = { parts: [], data: {}, options: {} };
    run("dnd5e.postBuildAttackRollConfig", { subject: { item: it, actor: it.actor } }, c, 0);
    return c.parts;
  };
  assert.deepEqual(legion(tk(null, 5, 1), tk(null, 5, 1), tk(null, 5, 1)), ["-2"]);
  assert.deepEqual(legion(tk(null, 5, 1), tk(null, 5, -1), tk(null, 5, 1, true), tk(null, 20, 1)), ["-1"]);
  assert.deepEqual(legion(tk(null, 20, 1)), []);
  canvas.tokens = undefined;

  // A media vida.
  const s = wear(eq("nyb-plate-savior", "heavy", [], mage), eq("nyb-rearguards-chain", "heavy", [], mage));
  await syncGuard(s); assert(!flagged(s, "bloodiedSavior"));
  s.system.attributes.hp.value = 15; await syncGuard(s);
  assert(flagged(s, "bloodiedSavior").changes.some(c => c.value === "slashing"));
  assert(flagged(s, "bloodiedRearguard").changes.some(c => c.key === "system.abilities.str.attack.roll.mode"));
  s.system.attributes.hp.value = 16; await syncGuard(s);
  assert(!flagged(s, "bloodiedSavior") && !flagged(s, "bloodiedRearguard"), "al curarse se quita");

  // Conjurador de guerra y Túnica rúnica.
  const { magicArmorOnUse } = await imp("engine/attack.mjs");
  const w = wear(eq("nyb-battlemages-armor", "light", [], mage), eq("fimr-khitani-rune-robe", "light", [], mage));
  await magicArmorOnUse({ actor: w, item: { type: "spell", system: { level: 0 } } });
  assert(!flagged(w, "warCaster"), "un truco no cuenta");
  await magicArmorOnUse({ actor: w, item: { type: "spell", system: { level: 1 } } });
  await magicArmorOnUse({ actor: w, item: { type: "spell", system: { level: 3 } } });
  assert.equal(w.effects.filter(e => e.flags["armas-ampliadas"].warCaster).length, 1, "un solo efecto a la vez");
  await magicArmorOnUse({ actor: w, item: w.items[1], type: "utility" }, { scaling: 2 });
  assert.equal(flagged(w, "runeRobe").changes[0].value, "+3", "espacio de nivel 3: +3");

  // Trol: al empezar su turno (la tarjeta la publica el motor si lo lleva puesto).
  const { enchantsOf } = await imp("engine/util.mjs");
  assert.deepEqual(enchantsOf(eq("nyb-trolls-hide", "medium", [], mage)).map(e => e.key), ["troll"]);
  assert.deepEqual(enchantsOf(eq("nyb-trolls-hide", "medium", [], { system: { attunement: "required", attuned: false } })), []);
  // Un 1 al concentrarse se repite.
  const conc = { options: {} };
  run("dnd5e.postBuildConcentrationRollConfig", { subject: wear(eq("nyb-spellplate", "heavy", [], mage)) }, conc);
  assert.equal(conc.options.halflingLucky, true);
}

/* ---------- las que ya estaban en el mundo ---------- */
{
  const { migrateMagicArmor } = await imp("migrate.mjs");
  const old = eq("fimr-cradok-morket", "shield");
  old.system.activities = {}; old.system.uses = { max: "3", spent: 2 };
  const updates = [], made = [];
  old.update = async (u) => { updates.push(u); for (const [k, v] of Object.entries(u)) if (k.startsWith("system.activities.")) old.system.activities[k.slice(18)] = v; };
  old.createEmbeddedDocuments = async (_t, d, o) => { assert.equal(o.keepId, true); made.push(...d); old.effects.push(...d); };
  game.items = [old]; game.actors = [];
  assert.equal(await migrateMagicArmor(), 1);
  assert(Object.keys(updates[0]).some(k => k.startsWith("system.activities.")) && made.length === 1);
  assert(!("system.uses.spent" in updates[0]), "no toca las cargas gastadas");
  assert.equal(await migrateMagicArmor(), 0, "la segunda vez no hace nada");
}
console.log("magic-armor: OK");
