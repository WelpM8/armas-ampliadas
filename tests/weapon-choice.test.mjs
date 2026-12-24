// Armas no mágicas: ninguna sin propiedad ni superada en todo por otra más barata; lo que se les da funciona de serie, y la
// tienda enseña lo que se gana y lo que se pierde.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const hooks = new Map();
const cards = [];
Object.assign(globalThis, {
  Hooks: { on: (n, f) => { hooks.set(n, [...(hooks.get(n) ?? []), f]); }, once() {}, callAll() {} },
  CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } },
  ChatMessage: { create: async (d) => { cards.push(d); return d; }, getSpeaker: () => ({}) }, ui: { notifications: { warn() {}, info() {}, error() {} } }, canvas: {},
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id",
    mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  fromUuidSync: () => null,
  game: { release: { generation: 14 }, time: { worldTime: 0 }, user: { id: "u", isGM: true, targets: new Set() }, settings: { get: () => false }, modules: { get: () => null }, combat: null,
    i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } }
});
const { CATALOG } = await imp("data/catalog.mjs");
const { REBALANCE_PATCHES, applyTacticalRebalance } = await imp("data/rebalance.mjs");
const { PROP } = await imp("data/properties.mjs");
const { buildItem } = await imp("build.mjs");
const { isMagicItem } = await imp("magic-items.mjs");

/* ---------- el catálogo ---------- */
for (const [id, patch] of Object.entries(REBALANCE_PATCHES)) {
  assert(CATALOG.some(e => e.id === id && e.kind === "weapon"), `${id}: el parche apunta a un arma que existe`);
  for (const p of patch.addProps ?? []) {
    assert(PROP[p], `${id}: ${p} existe`);
    if (PROP[p].param === "dice" || p === "aaVolley") assert(patch.values?.[p] ?? CATALOG.find(e => e.id === id).values?.[p], `${id}: ${p} necesita su valor`);
  }
}
const plain = CATALOG.filter(e => e.kind === "weapon" && !isMagicItem(e)).map(applyTacticalRebalance);
const FLAW = new Set(["aaUnwieldy", "aaBulky", "aaCumbersome", "aaLongLoad", "aaMisfire", "aaGoblinFit", "aaLLBulky", "aaStrength", "aaKnockback"]);
const COST = new Set([...FLAW, "hvy", "two", "lod", "spc", "amm"]);
// La bomba pegajosa no ataca: pide una salvación (DES CD 12) y apresa.
for (const e of plain) if (!["improvised-weapon", "sticky-bomb"].includes(e.id)) assert([...e.props].some(p => PROP[p] && !FLAW.has(p)), `${e.id} no tiene ninguna propiedad que la distinga`);

const gp = (e) => typeof e.cost === "number" ? e.cost : (e.cost?.value ?? 0) * ({ cp: 0.01, sp: 0.1, gp: 1, pp: 10 }[e.cost?.denomination] ?? 1);
const avg = (e) => e.damage ? (e.damage.number ?? 1) * ((e.damage.die ?? 1) + 1) / 2 : 0;
const num = (e, k) => parseInt(String(e.values?.[k] ?? 0)) || 0;
const same = (a, b, k) => a.values?.[k] === undefined || ["aaReload", "aaCapacity"].includes(k) || JSON.stringify(a.values[k]) === JSON.stringify(b.values?.[k]);
for (const a of plain) for (const b of plain) {
  if (a === b || a.category !== b.category || String(a.damage?.types) !== String(b.damage?.types)) continue;
  // Las de mecha no disparan con lluvia fuerte y las de chispa sí: valen lo que cuestan.
  if (a.fbMeta?.mech !== b.fbMeta?.mech) continue;
  const better = avg(b) >= avg(a) && gp(b) <= gp(a) && (b.range?.value ?? 0) >= (a.range?.value ?? 0) && (b.range?.long ?? 0) >= (a.range?.long ?? 0)
    && num(b, "aaMisfire") <= num(a, "aaMisfire") && num(b, "aaReload") >= num(a, "aaReload") && num(b, "aaCapacity") >= num(a, "aaCapacity")
    && [...a.props].filter(p => !COST.has(p)).every(p => b.props.has(p) && same(a, b, p)) && [...b.props].filter(p => COST.has(p) && p !== "amm").every(p => a.props.has(p));
  assert(!better, `${a.id} (${gp(a)} po) sobra: ${b.id} (${gp(b)} po) es igual o mejor en todo`);
}

/* ---------- lo de serie funciona ---------- */
const make = (id) => { const it = buildItem(CATALOG.find(e => e.id === id)); it.system.equipped = true; it.system.properties = new Set(it.system.properties); it.id = it.uuid = id; return it; };
const act = (id, key) => make(id).system.activities[key];
for (const [id, key] of [["scythe", "aaTripping000000"], ["hoe", "aaTripping000000"], ["frying-pan", "aaDeflect0000000"], ["hook-chain", "aaEntangling0000"], ["nine-ring-broadsword", "aaDisarming00000"], ["tonfa", "aaDefending00000"], ["gc-bayonet", "aaSet00000000000"]]) assert(act(id, key), `${id}: ${key}`);
for (const id of ["longaxe", "sun-moon-spear-swords", "goblins-grasp"]) assert(act(id, "aaHook0000000000"), `${id}: Gancho`);
const trip = act("scythe", "aaTripping000000");
assert.equal(trip.save.dc.calculation, "", "Zancadilla no usa la característica de conjuros");
assert.match(trip.save.dc.formula, /8 \+ @prof \+ max\(@abilities\.str\.mod, @abilities\.dex\.mod\)/);
const prone = make("scythe").effects.find(e => e._id === trip.effects[0]._id);
assert.deepEqual([prone.statuses, prone.transfer], [["prone"], false], "Zancadilla derriba");
assert.deepEqual(make("net-blade").effects.find(e => e.flags["armas-ampliadas"].restraining).statuses, ["restrained"], "Apresadora apresa");

const { registerAttack } = await imp("engine/attack.mjs");
registerAttack();
const roll = (id, { ac = 14, armor = null, mode, str = 14 } = {}) => {
  const it = make(id); it.system.attackType = /R$/.test(it.system.type.value) ? "ranged" : "melee"; it.getFlag = () => undefined;
  const actor = { items: [it], statuses: new Set(), effects: [], flags: {}, getFlag: () => undefined, system: { abilities: { str: { value: str, mod: 2 }, dex: { value: 14, mod: 2 } }, attributes: { prof: 2 } } };
  it.actor = it.parent = actor;
  game.user.targets = new Set([{ actor: { items: [], statuses: new Set(), effects: [], system: { details: { type: { value: "beast" } }, attributes: { ac: { value: ac, equippedArmor: armor } } } } }]);
  const c = { parts: [], data: { mod: 2 }, options: { attackMode: mode } };
  for (const f of hooks.get("dnd5e.postBuildAttackRollConfig") ?? []) f({ subject: { item: it, actor } }, c, 0);
  return c.options;
};
assert.equal(roll("heavy-crossbow", { ac: 20 }).advantage, true, "Ballesta pesada contra CA 20: ventaja");
assert(!roll("heavy-crossbow", { ac: 15 }).advantage);
assert.equal(roll("gladius", { mode: "aaOpportunity" }).advantage, true, "Gladius: ventaja en ataque de oportunidad");
for (const id of ["longbow", "javelin", "shortbow", "hand-crossbow"]) assert(!roll(id).disadvantage, `${id}: sin desventajas nuevas`);
const { attackSides } = await imp("engine/attack.mjs");
assert(attackSides, "el motor de ventajas existe");

/* ---------- Difícil de manejar: el golpe lleva la fuerza de los que no se dan ---------- */
const { extraAttacks, onPreDamage } = await imp("engine/damage.mjs");
const fighter = (levels, str = 18) => {
  const items = [{ type: "class", system: { identifier: "fighter", levels } }];
  if (levels >= 5) items.push({ type: "feat", name: "Extra Attack", system: {} });
  return { id: "f", uuid: "Actor.f", items, statuses: new Set(), effects: [], flags: {}, getFlag: () => undefined, system: { abilities: { str: { value: str, mod: 4 }, dex: { value: 10, mod: 0 } } } };
};
assert.deepEqual([1, 5, 10, 11, 20].map(l => extraAttacks(fighter(l))), [0, 1, 1, 2, 3]);
assert.equal(extraAttacks({ items: [{ type: "feat", name: "Ataque adicional", system: {} }] }), 1);
assert.equal(extraAttacks({ items: [{ type: "feat", name: "Multiattack", system: {} }] }), 0);
const swing = (actor, { mode = "twoHanded", activation = "action" } = {}) => {
  const it = make("ultragreatsword"); it.actor = it.parent = actor;
  game.user.targets = new Set();
  const c = { subject: { id: "a", item: it, actor, activation: { type: activation }, damage: { includeBase: true }, ability: "str" }, attackMode: mode, rolls: [{ base: true, parts: ["3d8", "@mod"], data: { mod: 4 }, options: { properties: [] } }] };
  onPreDamage(c); return c.rolls[0].parts;
};
assert.deepEqual(swing(fighter(4)), ["3d8", "@mod"], "sin Ataque adicional, igual que siempre");
assert.deepEqual(swing(fighter(5)), ["3d8", "@mod", "1d8", "1 * @mod"]);
assert.deepEqual(swing(fighter(11)), ["3d8", "@mod", "1d8", "1d8", "2 * @mod"]);
assert.deepEqual(swing(fighter(5), { mode: "aaMomentum" }), ["4d8", "@mod", "1d8", "1 * @mod"], "con Impulso también");
assert.deepEqual(swing(fighter(5), { mode: "aaOpportunity" }), ["3d8", "@mod"], "un ataque de oportunidad no renuncia a nada");
assert.deepEqual(swing(fighter(5), { activation: "bonus" }), ["3d8", "@mod"]);
assert.deepEqual(swing(fighter(5, 24)), ["3d8", "@mod"], "con Fuerza 24 ya ataca todas las veces");
game.combat = { started: true, combatant: { actor: { uuid: "Actor.otro" } } };
assert.deepEqual(swing(fighter(5)), ["3d8", "@mod"], "fuera de su turno, no");
game.combat = null;
// Ningún arma Difícil de manejar se queda por detrás de un mandoble (2d6) cuando llegan los ataques adicionales.
for (const e of plain.filter(e => e.props.has("aaUnwieldy") && e.props.has("two"))) for (const [mod, extra] of [[4, 1], [5, 2]]) {
  const mine = avg(e) + mod + extra * ((e.damage.die + 1) / 2 + mod);
  assert(mine >= (1 + extra) * (7 + mod) - 4, `${e.id}: ${mine} contra ${(1 + extra) * (7 + mod)} del mandoble`);
}
// Un arma marcial a dos manos hace al menos 1d6, salvo el garrote (que va escondido).
for (const e of plain.filter(e => /^(martial|advanced)M$/.test(e.category) && e.props.has("two") && e.damage && !e.props.has("aaDouble") && e.id !== "garrote")) assert(avg(e) >= 3.5, `${e.id}: ${avg(e)}`);

/* ---------- desarmar ---------- */
const { contestCard } = await imp("engine/cards.mjs");
const glove = { name: "Guante con cuchillas", type: "weapon", system: { equipped: true, properties: new Set(["aaGlove"]) } };
const doc = (name, items = []) => ({ name, uuid: name, items, system: { traits: { size: "med" } } });
await contestCard("disarm", doc("Ana"), doc("Bruno", [glove]), 15);
assert(cards.at(-1).content.includes("Guante con cuchillas"), "un arma de Guantelete no se puede quitar");

/* ---------- la tienda ---------- */
const { compareTraits, itemTraits } = await imp("merchants.mjs");
const shop = (id) => ({ id, source: "catalog", entry: CATALOG.find(e => e.id === id) });
const tones = Object.fromEntries(itemTraits(make("greatsword")).map(t => [t.key, t.tone]));
assert.deepEqual([tones.aaMomentum, tones.hvy, tones.two], ["good", "plain", "plain"]);
assert(itemTraits(make("javelin")).some(t => t.label === "Versátil (1d8)"));
assert.equal(itemTraits(make("light-crossbow")).at(-1).key, "lod", "las pegas, al final");
const cmp = compareTraits({ items: [make("greatsword")] }, shop("glaive"));
assert(cmp.gain.includes("Gran alcance") && cmp.lose.includes("Impulso (3d6)") && !cmp.gain.includes("Pesada"), JSON.stringify(cmp));
const lighter = compareTraits({ items: [make("greatsword")] }, shop("dagger"));
assert(lighter.gain.includes("deja de ser A dos manos"), "dejar de llevar un arma a dos manos es ganar");
assert.equal(compareTraits({ items: [make("greatsword")] }, shop("longbow")), null, "un arco no se compara con un mandoble");

const { propValueText } = await imp("badges.mjs");
for (const e of plain.concat(CATALOG.filter(isMagicItem))) for (const [k, v] of Object.entries(e.values ?? {})) assert(!propValueText(k, v).includes("AA."), `${e.id}: ${k} sin texto (${propValueText(k, v)})`);

/* ---------- las que ya estaban en el mundo ---------- */
const { migrateWeaponProps } = await imp("migrate.mjs");
{
  const old = (id, props, activities = {}, flags = {}) => {
    const it = { type: "weapon", system: { properties: new Set(props), activities }, effects: [], flags: { "armas-ampliadas": { id, ...flags } }, log: [] };
    it.update = async (u) => { it.log.push(u); if (u["system.properties"]) it.system.properties = new Set(u["system.properties"]);
      for (const [k, v] of Object.entries(u)) { const m = k.match(/^system\.activities\.(\w+)(?:\.(.+))?$/); if (!m) continue; if (!m[2]) it.system.activities[m[1]] = v; else if (m[2] === "save.dc") it.system.activities[m[1]].save.dc = v; else it.system.activities[m[1]][m[2]] = v; } };
    it.createEmbeddedDocuments = async (_t, d) => { it.effects.push(...d); };
    return it;
  };
  const bow = old("longbow", ["amm", "two"]), dart = old("dart", ["thr"]);
  const whip = old("greatscythe", ["aaTripping", "aaLacerate"], { aaTripping000000: { save: { dc: { calculation: "spellcasting", formula: "" } }, effects: [] } });
  const taken = old("scythe", ["two"], {}, { upgradeHistory: { aaX: { deletedProps: ["aaTripping"] } } });
  game.items = [bow, dart, whip, taken]; game.actors = [];
  assert.equal(await migrateWeaponProps(), 3);
  assert(bow.system.properties.has("aaTrueFlight") && !bow.system.properties.has("hvy"), "solo añade lo del reparto, no lo que el jugador quitó");
  assert.equal(dart.log[0]["flags.armas-ampliadas.props.aaVolley"], "2");
  assert.equal(whip.system.activities.aaTripping000000.save.dc.calculation, "");
  assert.equal(whip.system.activities.aaTripping000000.effects[0]._id, whip.effects.find(e => e.statuses.includes("prone"))._id);
  assert(!taken.system.properties.has("aaTripping"));
  assert.equal(await migrateWeaponProps(), 0, "la segunda vez no hace nada");
  const { migrateWeaponDice } = await imp("migrate.mjs");
  const big = old("full-blade", ["hvy", "two", "aaStrength"]), forged = old("full-blade", ["two"]), ultra = old("ultragreatsword", ["aaBrutal"]);
  big.system.damage = { base: { number: 2, denomination: 8 } }; forged.system.damage = { base: { number: 2, denomination: 12 } }; ultra.system.damage = { base: { number: 3, denomination: 8 } };
  game.items = [big, forged, ultra];
  await migrateWeaponDice();
  assert(big.log.some(u => u["system.damage.base.denomination"] === 10));
  assert(!forged.log.some(u => "system.damage.base.denomination" in u), "un dado mejorado en la forja no se toca");
  assert(ultra.system.properties.has("aaDemolish") && ultra.system.properties.has("aaTripping"));
  assert([bow, dart, whip].every(i => i.log.every(u => !("system.price" in u))));
}
console.log("weapon-choice: OK");
