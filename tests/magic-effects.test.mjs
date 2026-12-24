// Armas, munición y objetos mágicos con nombre propio: todo está automatizado o apuntado como texto de mesa, lo que se
// construye es coherente (cargas, efectos, textos) y el motor suma, avisa y pone los efectos cuando toca.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8")), en = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8"));
const at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const hooks = new Map(), chat = [];
const uuids = new Map();
class FakeRoll { constructor(f) { this.formula = f; } async evaluate() { const m = /(\d+)d(\d+)/.exec(this.formula); this.total = m ? Number(m[1]) * Number(m[2]) : Number(this.formula); return this; } }
Object.assign(globalThis, {
  Roll: FakeRoll, Hooks: { on: (n, f) => { hooks.set(n, [...(hooks.get(n) ?? []), f]); }, once() {}, callAll() {} },
  CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, creatureTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } }, Dice: { randomUniform: () => 0.5 } },
  ChatMessage: { create: async (d) => { chat.push(d); return d; }, getSpeaker: () => ({}) }, ui: { notifications: { warn() {}, info() {}, error() {} } }, canvas: { tokens: { placeables: [], controlled: [] } },
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id", mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  fromUuidSync: (u) => uuids.get(u) ?? null, fromUuid: async (u) => uuids.get(u) ?? null,
  game: { release: { generation: 14 }, time: { worldTime: 0 }, user: { id: "u", isGM: true, targets: new Set() }, users: { activeGM: null }, socket: { on() {}, emit() {} }, settings: { get: () => false }, modules: { get: () => null }, combat: null, messages: { get: () => null },
    i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } }
});
const run = (name, ...args) => { for (const f of hooks.get(name) ?? []) f(...args); };

const { buildItem, buildGear, stableId } = await imp("build.mjs");
const { CATALOG } = await imp("data/catalog.mjs");
const { GEAR } = await imp("data/gear.mjs");
const { MAGIC_WEAPON_FX, WEAPON_TEXT_ONLY } = await imp("data/magic-weapon-fx.mjs");
const { MAGIC_GEAR_FX, GEAR_TEXT_ONLY } = await imp("data/magic-gear-fx.mjs");
const { MAGIC_AMMO_FX } = await imp("data/magic-ammo-fx.mjs");
const { SRD_FORMS, SRD_SPELLS } = await imp("data/srd-refs.mjs");
const { FIMR_SPELLS } = await imp("data/fimr-spells.mjs");

/* ---------- lo que se construye ---------- */
const TYPES = new Set(["attack", "cast", "check", "damage", "heal", "save", "summon", "transform", "utility"]);
const built = new Map();
const own = (item, def) => { const ids = new Set([...(def.cast ?? []).map(c => `cast:${c[0]}`), ...(def.acts ?? []).map(a => `act:${a.k}`)].map(k => stableId(`${item.flags["armas-ampliadas"].id}:${k}`))); return Object.values(item.system.activities).filter(a => ids.has(a._id)); };
function sound(id, def, item) {
  built.set(id, item);
  const pool = Number(item.system.uses?.max) || 0, list = own(item, def);
  assert.equal(list.length, (def.cast?.length ?? 0) + (def.acts?.length ?? 0), `${id}: todas sus acciones`);
  for (const a of list) {
    assert.match(a._id, /^[a-zA-Z0-9]{16}$/); assert(TYPES.has(a.type), `${id}: ${a.type}`);
    assert(!String(a.name).includes("MagicItem."), `${id}: texto de ${a.name}`);
    for (const t of a.consumption.targets) {
      if (t.type === "itemUses") assert(pool >= Number(t.value), `${id}: ${a.name || a.spell?.uuid} gasta ${t.value} de ${pool}`);
      if (t.type === "activityUses") assert(Number(a.uses.max) >= 1, `${id}: ${a.name} lleva su cuenta`);
    }
    for (const e of a.effects ?? []) assert(item.effects.some(x => x._id === e._id && !x.transfer), `${id}: efecto de ${a.name}`);
    if (a.type === "save") assert(a.save.dc.formula || a.save.dc.calculation, `${id}: CD de ${a.name}`);
    // Una acción que se usa en combate y nada la gasta tiene que poder repetirse: solo se avisa de lo contrario en la tabla.
    if (a.type === "summon") for (const p of a.profiles) assert(p.uuid.split(".").at(-1).length === 16, `${id}: criatura`);
  }
  if (pool) assert(Object.values(item.system.activities).some(a => a.consumption?.targets?.some(t => t.type === "itemUses")), `${id}: tiene cargas y nada las gasta`);
  assert.equal(new Set(item.effects.map(e => e._id)).size, item.effects.length, `${id}: efectos sin id repetido`);
  for (const e of item.effects) for (const c of e.changes ?? []) assert(c.key && c.value !== undefined && !/undefined|NaN/.test(`${c.key}${c.value}`), `${id}: cambio ${JSON.stringify(c)}`);
}
for (const [id, def] of Object.entries(MAGIC_WEAPON_FX)) {
  const entry = CATALOG.find(e => e.id === id); assert(entry?.kind === "weapon", `${id} es un arma del catálogo`);
  sound(id, def, buildItem(entry));
}
for (const [id, def] of Object.entries(MAGIC_GEAR_FX)) {
  const entry = GEAR.find(e => e.id === id); assert(entry, `${id} está en el equipo`);
  sound(id, def, buildGear(entry));
}
for (const [id, def] of Object.entries(MAGIC_AMMO_FX)) {
  const all = CATALOG.filter(e => e.id === id || e.baseId === id); assert(all.length && all.every(e => e.kind === "ammo"), `${id} es munición`);
  for (const e of all) sound(e.id, def, buildItem(e));
}
// Los conjuros y las criaturas que se citan existen.
for (const def of [...Object.values(MAGIC_WEAPON_FX), ...Object.values(MAGIC_GEAR_FX)]) {
  for (const [s] of def.cast ?? []) assert(SRD_SPELLS[s] || FIMR_SPELLS.some(x => x.id === s), `conjuro ${s}`);
  for (const a of def.acts ?? []) for (const f of [...(a.forms ?? []), ...(a.creatures ?? []).map(c => c[0])]) assert(SRD_FORMS[f], `criatura ${f}`);
  const keys = new Set([...(def.acts ?? []).map(a => a.k), ...(def.cast ?? []).map(c => `cast:${c[0]}`)]);
  for (const o of def.offer ?? []) assert(keys.has(o.act), `la tarjeta ofrece una acción que existe: ${o.act}`);
}
// Ninguna arma ni objeto con reglas se queda en texto sin decirlo.
const RULES = /resisten|inmun|ventaja|cargas|lanzar \*|CD \d|velocidad|daño/i;
const magical = (d) => [...(d.system.properties ?? [])].includes("mgc") || ["uncommon", "rare", "veryRare", "legendary", "artifact"].includes(d.system.rarity);
const HANDLED = fs.readFileSync(path.join(ROOT, "scripts/engine/damage.mjs"), "utf8") + fs.readFileSync(path.join(ROOT, "scripts/engine/attack.mjs"), "utf8");
for (const e of [...CATALOG.filter(e => e.kind === "weapon"), ...GEAR.filter(e => e.kind !== "loot")].filter(e => ["fimr", "nybor", "tomeOfHeroes"].includes(e.book))) {
  if (MAGIC_WEAPON_FX[e.id] || MAGIC_GEAR_FX[e.id] || WEAPON_TEXT_ONLY[e.id] || GEAR_TEXT_ONLY[e.id]) continue;
  const d = e.kind === "weapon" ? buildItem(e) : buildGear(e);
  const acts = Object.values(d.system.activities).filter(a => e.kind !== "weapon" || a.type !== "attack");
  const plain = magical(d) && !d.effects.length && !acts.length && !HANDLED.includes(`"${e.id}"`) && RULES.test(d.system.description.value.replace(/<[^>]+>/g, " "));
  assert(!plain, `${e.id} tiene reglas y solo es texto`);
}
for (const id of [...Object.keys(WEAPON_TEXT_ONLY), ...Object.keys(GEAR_TEXT_ONLY)]) assert(!MAGIC_WEAPON_FX[id] && !MAGIC_GEAR_FX[id], `${id}: o tabla o texto`);
// Textos en los dos idiomas.
for (const sec of ["Act", "Note", "Kind"]) assert.deepEqual(Object.keys(es.AA.MagicItem[sec]), Object.keys(en.AA.MagicItem[sec]), sec);

/* ---------- casos concretos ---------- */
const parts = (id) => built.get(id).system.activities.aaAttack00000000.damage.parts.map(p => `${p.number}d${p.denomination} ${p.types}`);
assert.deepEqual(parts("fimr-wrath"), ["2d8 fire"], "Ira: 2d8, como dice su texto");
assert.deepEqual(parts("fimr-stalwart"), ["2d8 lightning", "2d8 thunder"]);
assert.deepEqual(parts("fimr-shadow-mother"), ["1d10 necrotic"]);
assert.deepEqual(parts("fimr-screaming-sword"), []);
assert.deepEqual(built.get("fimr-nightfire").system.damage.base.types, ["radiant"]);
assert.equal(built.get("fimr-fetish-ettercap").system.uses.max, "3");
assert.equal(built.get("fimr-fetish-ettercap").system.uses.autoDestroy, true);
assert.equal(built.get("fimr-fetish-venomous-scale").system.uses.autoDestroy, false, "se recarga: no se destruye al usarlo");
assert.equal(built.get("nyb-damnation").system.uses.spent, 5, "empieza sin cargas");
assert.equal(built.get("toh-stormheart-bow").system.attunement, "required", "la sintonización de Tome of Heroes es la de dnd5e");
assert(built.get("fimr-tabard-stealth").system.activities[stableId("fimr-tabard-stealth:cast:fimr-silent-steps")].spell.uuid.startsWith("Compendium.armas-ampliadas.conjuros.Item."));

/* ---------- en juego ---------- */
const { registerAttack } = await imp("engine/attack.mjs");
const { onPreDamage, onBuildDamage, onDamageRolled, registerDamage } = await imp("engine/damage.mjs");
const { registerMagicItems, magicOnSpell, bareItems, magicCardAction, isMagicAct } = await imp("engine/magic-items.mjs");
const { registerCards } = await imp("engine/cards.mjs");
registerAttack(); registerDamage(); registerMagicItems(); registerCards();

let seq = 0;
const mkActor = (type, { name = "Criatura", hp = 100, items = [], subtype = "", statuses = [] } = {}) => {
  const id = `a${++seq}`;
  const actor = { id, uuid: `Actor.${id}`, name, isOwner: true, statuses: new Set(statuses), flags: {}, getFlag: () => undefined, setFlag: async () => {}, items: [], effects: [],
    system: { details: { type: { value: type, subtype } }, traits: { dv: { value: new Set() } }, abilities: { str: { mod: 3, value: 16 }, dex: { mod: 2, value: 14 } }, attributes: { prof: 3, hp: { value: hp, max: hp }, ac: { value: 12 } } } };
  actor.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const e = { ...structuredClone(d), id: `e${++seq}` }; actor.effects.push(e); return e; });
  actor.deleteEmbeddedDocuments = async (_t, ids) => { actor.effects = actor.effects.filter(e => !ids.includes(e.id)); };
  actor.items.get = (i) => actor.items.find(x => x.id === i);
  for (const it of items) { it.actor = actor; it.parent = actor; actor.items.push(it); }
  uuids.set(actor.uuid, actor); game.actors = { find: (f) => [...uuids.values()].find(f) };
  return actor;
};
const live = (id, { attuned = true, equipped = true } = {}) => {
  const d = structuredClone(built.get(id) ?? buildItem(CATALOG.find(e => e.id === id)));
  const uuid = `Item.${id}.${++seq}`;
  const map = new Map(Object.entries(d.system.activities).map(([k, a]) => [k, { ...a, id: k }]));
  const item = { ...d, id: uuid, uuid, isOwner: true, system: { ...d.system, attuned, equipped, properties: new Set(d.system.properties), activities: map, attackType: /R$/.test(d.system.type?.value) ? "ranged" : "melee" }, getFlag: () => undefined, setFlag: async () => {} };
  map[Symbol.iterator] = () => map.values();
  item.update = async (u) => { for (const [k, v] of Object.entries(u)) { const ks = k.split("."); let o = item; for (const x of ks.slice(0, -1)) o = o instanceof Map ? o.get(x) : o[x]; o[ks.at(-1)] = v; } };
  uuids.set(uuid, item);
  return item;
};
const swing = (item, target, { mode = "oneHanded", ammo = null, crit = false } = {}) => {
  game.user.targets = new Set(target ? [{ actor: target }] : []);
  const subject = { ...item.system.activities.get("aaAttack00000000"), type: "attack", item, actor: item.actor };
  const atk = { parts: [], data: { mod: 3 }, options: { attackMode: mode, ammunition: ammo } };
  run("dnd5e.postBuildAttackRollConfig", { subject, ammunition: ammo }, atk, 0);
  const roll = { base: true, parts: ["1d8", "@mod"], data: { mod: 3 }, options: { type: "slashing", types: ["slashing"], properties: [] } };
  const cfg = { subject, attackMode: mode, ammunition: ammo, rolls: [roll], isCritical: crit };
  onPreDamage(cfg);
  if (crit) { roll.options.isCritical = true; onBuildDamage({ subject, isCritical: true, attackMode: mode, ammunition: ammo }, roll, 0); }
  return { atk: atk.parts, adv: !!atk.options.advantage, base: roll.parts, dice: cfg.rolls.slice(1).map(r => `${r.parts[0]} ${r.options.type}`), notes: cfg.rolls.flatMap(r => r.options.aaNotes ?? []), subject };
};
const hit = async (item, target, { total = 10, ammo = null, mode } = {}) => {
  const { subject } = swing(item, target, { ammo, mode });
  chat.length = 0;
  onDamageRolled([{ total, dice: [], options: {} }], { subject, ammunition: ammo, attackMode: mode });
  await new Promise(r => setTimeout(r, 5));
  return chat.map(c => c.content);
};
const act = (a, k) => a.effects.find(e => e.flags?.["armas-ampliadas"]?.act === k);

const undead = () => mkActor("undead", { name: "Esqueleto" }), man = (o) => mkActor("humanoid", o);
{
  const w = live("fimr-gravebinder"); man({ items: [w] });
  const vs = swing(w, undead());
  assert.deepEqual(vs.atk, ["1"], "Atatumbas: +1 más al ataque contra muertos vivientes");
  assert(vs.base.includes("1") && vs.dice.includes("1d4 radiant"), "y al daño, con 1d4 radiante");
  const no = swing(w, man());
  assert(!no.atk.length && !no.dice.length, "contra un humano, nada");
  assert(swing(w, null).notes.some(n => /muertos vivientes/.test(n)), "sin objetivo, lo avisa");
}
{
  // Sin sintonizar, un arma que lo pide no da su magia.
  const w = live("fimr-hearts-fang", { attuned: false }); man({ items: [w] });
  assert.deepEqual(swing(w, mkActor("celestial")).dice, []);
  w.system.attuned = true;
  assert.deepEqual(swing(w, mkActor("celestial")).dice, ["3d6 slashing"]);
}
{
  const w = live("fimr-lantas-dalo"); man({ items: [w] });
  assert.deepEqual(swing(w, mkActor("giant", { name: "Ice Troll" })).dice, ["2d6 fire"], "reconoce al trol por el nombre");
  assert.deepEqual(swing(w, mkActor("giant", { name: "Ogro" })).dice, []);
  const c = live("fimr-clubs-of-deuce"); man({ items: [c] });
  assert.deepEqual(swing(c, man()).dice, [], "de cerca, sin fuego");
  assert.deepEqual(swing(c, man(), { mode: "thrown" }).dice, ["1d8 fire"]);
  assert.deepEqual(swing(c, man(), { mode: "thrown-offhand" }).dice, ["1d8 cold"]);
  const k = live("fimr-dagger-thousand-cuts"); man({ items: [k] });
  assert.match(swing(k, man(), { mode: "thrown" }).dice[0] ?? swing(k, man(), { mode: "thrown" }).base.join(), /[2-5]d4/);
}
{
  // La hoja en llamas suma mientras dura su efecto.
  const w = live("fimr-firecrux-flamberge"); const a = man({ items: [w] });
  assert.deepEqual(swing(w, man()).dice, []);
  a.effects.push({ id: "f", flags: { "armas-ampliadas": { act: "igniteBlade" } } });
  assert.deepEqual(swing(w, man()).dice, ["2d6 fire"]);
}
{
  // El crítico que no se dobla: 2d8 al final de las partes.
  const w = live("fimr-cradok-durass"); man({ items: [w] });
  assert(swing(w, man(), { crit: true }).base.includes("2d8[bludgeoning]"));
}
{
  // Efectos que se ponen solos y se acumulan o se renuevan.
  const w = live("fimr-torment"); man({ items: [w] });
  const v = man(); await hit(w, v); await hit(w, v);
  assert.equal(v.effects.filter(e => e.flags["armas-ampliadas"].act === "torment").length, 2, "Tormento se acumula");
  assert.equal(act(v, "torment").changes[0].value, "-4", "el 1d4 se tira al ponerlo");
  const u = undead(); await hit(w, u); assert.equal(u.effects.length, 0, "solo criaturas vivas");
  const s = live("nyb-snowstorm"); man({ items: [s] });
  const f = man(); await hit(s, f); await hit(s, f);
  assert.equal(f.effects.length, 1, "Congelado se renueva, no se duplica");
}
{
  // Tarjeta con la acción del arma, y su botón.
  const w = live("nyb-imp-sting"); man({ items: [w] });
  const cards = await hit(w, man());
  assert(cards.some(c => c.includes("Veneno del diablillo") && c.includes("aa-magic-act")), "ofrece su veneno");
  const a = w.system.activities.get(stableId("nyb-imp-sting:act:impVenom")); let used = 0; a.use = async () => { used++; return {}; };
  await magicCardAction(null, "aa-magic-act", { item: w.uuid, act: a.id, target: "" });
  assert.equal(used, 1);
  // La acción propia del arma no arrastra el daño ni las propiedades del arma.
  assert(isMagicAct(w, a) && !isMagicAct(w, w.system.activities.get("aaAttack00000000")));
  const roll = { base: true, parts: ["1d6"], data: {}, options: { types: ["poison"] } };
  const cfg = { subject: { ...a, item: w, actor: w.actor }, rolls: [roll] };
  onPreDamage(cfg); assert.deepEqual([cfg.rolls.length, roll.parts], [1, ["1d6"]]);
  // Sin usos, no se ofrece.
  const k = live("toh-javelin-of-teleportation"); man({ items: [k] });
  assert((await hit(k, man())).some(c => c.includes("Teletransportar")));
  k.system.activities.get(stableId("toh-javelin-of-teleportation:act:banishStep")).uses.spent = 1;
  assert(!(await hit(k, man())).some(c => c.includes("Teletransportar")));
}
{
  // Al dejar a 0.
  const w = live("fimr-canceri-champion-blade"); man({ items: [w] });
  assert(!(await hit(w, man({ hp: 30 }))).some(c => c.includes("Premio de sangre")));
  assert((await hit(w, man({ hp: 8 }))).some(c => c.includes("Premio de sangre")));
}
{
  // Carne devorada: salvación en la tarjeta y, si falla, menos PG máximos según el daño.
  const w = live("fimr-fleshripper"); man({ items: [w] });
  const v = man();
  assert((await hit(w, v, { total: 9 })).some(c => c.includes("aa-magic-save")));
  v.rollSavingThrow = async () => [{ total: 5 }];
  assert.equal(await magicCardAction({ content: "", update: async () => {} }, "aa-magic-save", { item: w.uuid, k: "devouredFlesh", target: v.uuid, dmg: "9" }), false);
  assert.equal(act(v, "devouredFlesh").changes[0].value, "-9");
}
{
  // Gana una carga al golpear.
  const w = live("nyb-damnation"); man({ items: [w] });
  await hit(w, man()); assert.equal(w.system.uses.spent, 4);
}
{
  // Mago de guerra: el conjuro carga la hoja y el golpe la gasta.
  const w = live("nyb-war-mages-blade"); const a = man({ items: [w] });
  await magicOnSpell({ item: { type: "spell", system: { level: 0 } }, actor: a });
  assert(act(a, "arcaneCharge"));
  assert.deepEqual(swing(w, man()).dice, ["1d6 force"]);
  await hit(w, man()); assert(!act(a, "arcaneCharge"), "se gasta");
}
{
  // Munición.
  const bow = live("nyb-generals-bow"), chaser = live("chasers-ammo"), guide = live("guiding-ammo"), shatter = live("toh-shattershot-arrow"), phase = live("toh-phase-arrow");
  man({ items: [bow, chaser, guide, shatter, phase] });
  const v = man();
  assert.equal(swing(bow, v, { ammo: chaser, mode: "ranged" }).adv, false);
  await hit(bow, v, { ammo: chaser, mode: "ranged" });
  assert.equal(swing(bow, v, { ammo: chaser, mode: "ranged" }).adv, true, "la segunda perseguidora tiene ventaja");
  await hit(bow, v, { ammo: guide, mode: "ranged" });
  assert(act(v, "guidingLight"));
  assert.deepEqual(swing(bow, man(), { ammo: shatter, mode: "ranged" }).dice, ["3d6 thunder"]);
  assert.deepEqual(swing(bow, man({ statuses: ["coverThreeQuarters"] }), { ammo: phase, mode: "ranged" }).atk, ["5"]);
  const bolt = live("chilling-bolts"); bow.actor.items.push(bolt); bolt.actor = bow.actor;
  const z = undead(); await hit(bow, z, { ammo: bolt, mode: "ranged" });
  assert(act(z, "graveChill") && act(z, "graveDread"), "el virote usa la entrada de su flecha");
}
{
  // Golpes sin armas con guantes.
  const gloves = live("nyb-gloves-yellow-rose");
  const fist = { id: "fist", uuid: "Item.fist", name: "Unarmed Strike", type: "weapon", isOwner: true, flags: {}, getFlag: () => undefined, system: { type: { value: "natural", baseItem: "unarmed" }, attackType: "melee", properties: new Set(), damage: { base: { types: ["bludgeoning"] } }, activities: new Map([["aaAttack00000000", { id: "x" }]]) } };
  man({ items: [gloves, fist] });
  const r = swing(fist, man());
  assert.deepEqual(r.atk, ["1"]); assert(r.base.includes("1"));
  // Un arma de verdad no cuenta como puño.
  const axe = live("fimr-gauilfur"); gloves.actor.items.push(axe); axe.actor = gloves.actor;
  assert.deepEqual(swing(axe, man()).atk, []);
}
{
  // Brazales que solo protegen sin armadura ni escudo.
  const b = live("nyb-ascetics-bracers"); const a = man({ items: [b] });
  assert.equal(bareItems(a).length, 1);
  a.items.push({ type: "equipment", system: { equipped: true, type: { value: "shield" } }, flags: {} });
  assert.equal(bareItems(a).length, 0);
}

/* ---------- mejoras de la forja ---------- */
{
  const { forgeEffect, FORGE_FX_ACTS, DEFIANT } = await imp("forge-fx.mjs");
  for (const p of Object.keys(FORGE_FX_ACTS)) assert(forgeEffect({ id: "x", img: "" }, p).name && !forgeEffect({ id: "x", img: "" }, p).name.includes("Build."), p);
  assert.deepEqual(forgeEffect({ id: "x" }, "aaUppercut").statuses, ["stunned"]);
  // Escudo desafiante: para un crítico y se gasta; el segundo entra.
  const shield = { id: "s", uuid: "Item.s", name: "Escudo", type: "equipment", flags: {}, system: { equipped: true, type: { value: "shield" }, properties: new Set(["aaDefiant"]), activities: new Map([[DEFIANT, { id: DEFIANT, uses: { max: "1", spent: 0 } }]]) } };
  shield.update = async () => { shield.system.activities.get(DEFIANT).uses.spent = 1; }; uuids.set("Item.s", shield);
  const victim = man({ items: [shield] });
  const w = live("fimr-gauilfur"); man({ items: [w] });
  const crit = () => { game.user.targets = new Set([{ actor: victim }]); const c = { parts: ["1d8"], data: {}, options: { isCritical: true } }; onBuildDamage({ subject: { item: w, actor: w.actor }, isCritical: true }, c, 0); return c.options; };
  const o = crit(); assert.equal(o.isCritical, false);
  onDamageRolled([{ total: 1, dice: [], options: o }], { subject: { item: w, actor: w.actor, type: "attack" } });
  await new Promise(r => setTimeout(r, 5));
  assert.equal(crit().isCritical, true, "el segundo crítico entra");
  victim.statuses.add("stunned"); shield.system.activities.get(DEFIANT).uses.spent = 0;
  assert.equal(crit().isCritical, true, "aturdido no tiene reacción");
}
{
  // Arma sagrada: ventaja solo contra magia, para quien la empuña y sus aliados a 15 pies.
  const holy = { id: "h", uuid: "Item.h", name: "Hoja sagrada", type: "weapon", flags: {}, system: { equipped: true, properties: new Set(["aaHolyAura"]) } };
  const knight = man({ items: [holy] }), friend = man(), foe = man();
  const tk = (actor, x, disposition) => { const t = { actor, x, y: 0, document: { disposition } }; actor.getActiveTokens = () => [t]; return t; };
  canvas.tokens.placeables = [tk(knight, 0, 1), tk(friend, 10, 1), tk(foe, 5, -1)];
  const save = (actor, origin) => { const c = { parts: [], options: {} }; run("dnd5e.postBuildSavingThrowRollConfig", { subject: actor, ability: "wis", origin }, c, 0); return !!c.options.advantage; };
  const spell = { type: "spell", system: { properties: new Set() } }, sword = { type: "weapon", system: { properties: new Set() } };
  assert(save(knight, spell) && save(friend, spell), "empuñador y aliado cercano");
  assert(!save(foe, spell) && !save(knight, sword), "ni el enemigo ni contra algo mundano");
  // El conjuro de un objeto vive en un compendio: Foundry se niega a darlo al momento, y la salvación tiene que seguir.
  const sync = globalThis.fromUuidSync; globalThis.fromUuidSync = () => { throw new Error("cannot be retrieved synchronously"); };
  const c = { parts: [], options: {} }; run("dnd5e.postBuildSavingThrowRollConfig", { subject: knight, ability: "wis", origin: "Compendium.x.Item.y.Activity.z" }, c, 0);
  assert(!c.options.advantage && c.options.aaNotes?.some(n => n.includes("Hoja sagrada")), "sin poder mirarlo, avisa y sigue");
  globalThis.fromUuidSync = sync;
  canvas.tokens.placeables[1].x = 40; assert(!save(friend, spell), "a 40 pies no llega");
}

{
  // Beso de Beltine: el último beso cuenta el golpe.
  const w = live("fimr-beltines-kiss"); man({ items: [w] });
  assert((await hit(w, mkActor("undead", { hp: 34 }), { total: 10 })).some(c => c.includes("Descanso final")));
  assert(!(await hit(w, mkActor("undead", { hp: 60 }), { total: 10 })).some(c => c.includes("Descanso final")));
}

{
  // Una tarjeta cuyo objeto ya no está lo dice; la munición con acción propia no desaparece con la última.
  const warned = []; const warn = ui.notifications.warn; ui.notifications.warn = (t) => warned.push(t);
  await magicCardAction(null, "aa-magic-act", { item: "Item.nada" }); ui.notifications.warn = warn;
  assert.deepEqual(warned, [es.AA.MagicItem.Gone]);
  const ammo = (id) => buildItem(CATALOG.find(e => e.id === id)).system.uses.autoDestroy;
  assert.equal(ammo("green-flame-ammo"), false); assert.equal(ammo("guiding-ammo"), true);
}
{
  // Panel: icono según lo que hace la acción, y apagada cuando no quedan cargas.
  const { hudModel } = await imp("apps/hud.mjs");
  const staff = live("nyb-scourge-phlegethos"); const wearer = man({ items: [staff] });
  const acts = () => hudModel(wearer).weapons.find(w => w.id === staff.id).actions;
  const paid = [...staff.system.activities.values()].filter(a => a.consumption?.targets?.some(t => t.type === "itemUses")).map(a => a.id);
  assert(paid.length && acts().every(a => !a.spent)); assert(!acts().some(a => a.icon === "fa-solid fa-circle-play" && staff.system.activities.get(a.activity).type !== "utility"));
  staff.system.uses.spent = Number(staff.system.uses.max);
  assert(acts().filter(a => paid.includes(a.activity)).every(a => a.spent), "sin cargas, apagadas");
}

/* ---------- lo que ya estaba en el mundo ---------- */
{
  const { migrateMagicItems } = await imp("migrate.mjs");
  const old = (id, change) => {
    const d = structuredClone(built.get(id) ?? buildGear(GEAR.find(e => e.id === id))); change(d);
    const item = { ...d, id, isOwner: true, updates: [] };
    item.update = async (u) => { item.updates.push(u); for (const [k, v] of Object.entries(u)) { const ks = k.split("."), del = ks.at(-1).startsWith("-="); let o = item; for (const x of ks.slice(0, -1)) o = (o[x] ??= {}); if (del) delete o[ks.at(-1).slice(2)]; else o[ks.at(-1)] = v; } };
    item.createEmbeddedDocuments = async (_t, l) => item.effects.push(...l);
    return item;
  };
  const wrath = old("fimr-wrath", d => { d.effects = []; const a = d.system.activities.aaAttack00000000; a.damage.parts = [{ number: 2, denomination: 6, types: ["fire"] }]; d.system.activities = { aaAttack00000000: a }; });
  const mine = old("fimr-shadow-mother", d => { d.system.activities.aaAttack00000000.damage.parts = [{ number: 3, denomination: 12, types: ["fire"] }]; });
  const troll = old("fimr-lantas-dalo", d => { d.system.activities.aaBane0000000001 = { _id: "aaBane0000000001", type: "attack" }; });
  const bow = old("toh-stormheart-bow", d => { d.system.attunement = true; d.system.uses = { max: "", spent: 0, recovery: [] }; d.system.activities = { aaAttack00000000: d.system.activities.aaAttack00000000 }; });
  const fetish = old("fimr-fetish-ettercap", d => { d.system.activities = {}; d.system.uses = { max: "1", spent: 0, recovery: [], autoDestroy: true }; });
  const staff = old("nyb-scourge-phlegethos", d => { d.system.uses.spent = 2; d.system.activities = { aaAttack00000000: d.system.activities.aaAttack00000000 }; });
  const byHand = old("toh-stormheart-bow", d => { d.system.uses.recovery = [{ period: "sr", type: "recoverAll" }, { period: "dawn", type: "formula", formula: "1" }]; });
  const steady = buildItem(CATALOG.find(e => e.id === "toh-clockwork-crossbow")); assert.equal(steady.flags["armas-ampliadas"].props.aaSteady, "1d10");
  const net = old("ad-net", d => { d.effects = []; d.system.activities.aaGearUse0000000.effects = []; });
  const shield = { id: "sh", img: "", flags: {}, effects: [], system: { properties: new Set(["aaDefiant"]), activities: {} }, type: "equipment", update: async (u) => { shield.u = u; } };
  game.items = [wrath, mine, troll, bow, fetish, staff, net, shield, byHand]; game.actors = [];
  assert.equal(await migrateMagicItems(), 7, "la que nadie tocó salvo su daño a mano no cambia");
  assert.deepEqual(wrath.system.activities.aaAttack00000000.damage.parts.map(p => p.denomination), [8]);
  assert(wrath.effects.length && Object.keys(wrath.system.activities).length > 1);
  assert.equal(mine.updates.length, 0, "el daño cambiado a mano se respeta");
  assert(!troll.system.activities.aaBane0000000001, "sobra el ataque aparte");
  assert.equal(bow.system.attunement, "required"); assert.equal(bow.system.uses.max, "5");
  assert.equal(fetish.system.uses.max, "3");
  assert.equal(staff.system.uses.spent, 2, "las cargas gastadas se quedan");
  assert.equal(byHand.updates.length, 0, "la recarga puesta a mano se respeta");
  assert(net.effects.length === 1 && net.system.activities.aaGearUse0000000.effects.length === 1);
  assert(shield.u["system.activities.aaDefiant0000000"], "la mejora ya puesta gana su acción");
  assert.equal(await migrateMagicItems(), 1, "la segunda vez solo queda el escudo de prueba, que no guarda nada");
}

/* ---------- 2.7.55: lo recuperado de Forged in Magic ---------- */
{
  const uses = (id) => [built.get(id).system.uses.max, built.get(id).system.uses.recovery[0]?.formula];
  const has = (id, k) => built.get(id).system.activities[stableId(`${id}:act:${k}`)];
  assert.deepEqual(uses("fimr-earthbreaker"), ["3", "1d3"]);
  assert.deepEqual([has("fimr-earthbreaker", "quakeSlam").save.dc.formula, has("fimr-earthbreaker", "quakeSlam").consumption.targets[0].value, has("fimr-earthbreaker", "earthAlly").consumption.targets[0].value], ["16", "1", "2"]);
  assert.deepEqual(uses("fimr-staff-of-clouds"), ["10", "1d6 + 4"]); assert.deepEqual(uses("fimr-stormhorn"), ["10", "2d4 + 2"]);
  assert.equal(built.get("fimr-sanctified-oil").system.uses.autoDestroy, true); assert(!built.get("fimr-sanctified-oil").system.activities.aaGearUse0000000);
  const c = live("fimr-culdari"); man({ items: [c] });
  assert.deepEqual(swing(c, mkActor("dragon")).dice.map(d => d.split(" ")[0]), ["3d6"], "Culdari: 3d6 contra dragones");
  assert.deepEqual(swing(c, man()).dice, []);
  // Daga de Yig: crece con el nivel del anfitrión (también los golpes sin armas).
  const yig = built.get("fimr-dagger-of-yig"), hitParts = has("fimr-dagger-of-yig", "yigDagger").damage.parts, at20 = (f, level) => Number(Function("floor", "return " + f.replaceAll("@details.level", level).replace("@mod + ", ""))(Math.floor));
  assert.equal(yig.system.attunement, "", "no pide sintonización");
  assert.deepEqual([1, 5, 6, 11, 16, 20].map(l => at20(hitParts[0].bonus, l)), [0, 0, 1, 2, 3, 3]);
  assert.deepEqual([1, 6, 16].map(l => at20(hitParts[1].custom.formula.replace("d6", ""), l)), [2, 3, 5]);
  const fists = { type: "weapon", name: "Golpe sin armas", uuid: "Item.fists", id: "fists", isOwner: true, flags: {}, effects: [], system: { properties: new Set(), type: { value: "natural", baseItem: "unarmed" }, damage: { base: {} }, activities: new Map([["aaAttack00000000", { id: "aaAttack00000000" }]]) } };
  const host = man({ items: [fists, live("fimr-dagger-of-yig")] }); host.system.details.level = 7;
  const u = swing(fists, man()); assert(u.dice.includes("3d6 poison") && u.atk.includes("1"), `nivel 7: +1 y 3d6 (${u.dice}, ${u.atk})`);

  // Lo que ya estaba en el mundo.
  const { migrateRecovered } = await imp("migrate.mjs");
  const old = (id, change) => {
    const e = CATALOG.find(x => x.id === id) ?? GEAR.find(x => x.id === id), d = structuredClone(CATALOG.includes(e) ? buildItem(e) : buildGear(e)); change(d);
    const item = { ...d, id, isOwner: true };
    item.update = async (x) => { for (const [k, v] of Object.entries(x)) { const ks = k.split("."), del = ks.at(-1).startsWith("-="); let o = item; for (const y of ks.slice(0, -1)) o = (o[y] ??= {}); if (del) delete o[ks.at(-1).slice(2)]; else o[ks.at(-1)] = v; } };
    item.createEmbeddedDocuments = async (_t, l) => item.effects.push(...l); item.deleteEmbeddedDocuments = async (_t, ids) => { item.effects = item.effects.filter(x => !ids.includes(x._id)); };
    return item;
  };
  const bomb = old("sticky-bomb", d => { d.effects = []; d.system.properties.push("aaDemolish"); d.system.activities = { aaAttack00000000: { _id: "aaAttack00000000", type: "attack" } }; d.system.description.value = "estalla"; });
  const cul = old("fimr-culdari", d => { d.effects = []; d.system.activities.aaAttack00000000.damage.parts = [{ number: 2, denomination: 6, types: ["necrotic"] }]; });
  const hammer = old("fimr-earthbreaker", d => { d.effects = []; d.system.attunement = ""; d.system.uses = { max: "", spent: 0, recovery: [] }; d.system.activities = { aaAttack00000000: d.system.activities.aaAttack00000000 }; });
  const plate = old("fimr-tourney-armor", d => { d.system.activities = {}; d.effects = [{ _id: stableId("fimr-tourney-armor:passive") }]; });
  const hatchet = old("hatchet", d => { d.system.properties = d.system.properties.filter(p => p !== "aaNimble"); d.system.description.value = "<li><strong>Maestría — Muesca</strong></li><blockquote class=\"aa-lore\">Del abuelo</blockquote>"; });
  const net = old("net-launcher", d => { d.effects = []; d.system.activities.aaAttack00000000.effects = []; d.system.properties = d.system.properties.filter(p => p !== "aaEntangling"); delete d.system.activities.aaEntangling0000; });
  const sword = old("longsword", () => {});
  game.items = [bomb, cul, hammer, plate, hatchet, net, sword]; game.actors = [];
  await migrateRecovered();
  assert.deepEqual(Object.keys(bomb.system.activities), ["aaStickyBomb0000"]); assert(!bomb.system.properties.includes("aaDemolish") && bomb.effects.length === 1 && /apresado/.test(bomb.system.description.value));
  assert.deepEqual(cul.system.activities.aaAttack00000000.damage.parts, []); assert.match(cul.system.description.value, /Matadragones/);
  assert.equal(hammer.system.attunement, "required"); assert.equal(hammer.system.uses.max, "3");
  assert(plate.effects.every(e => e._id !== stableId("fimr-tourney-armor:passive")) && Object.keys(plate.system.activities).length === 1);
  assert(hatchet.system.properties.includes("aaNimble") && !/Maestría/.test(hatchet.system.description.value) && /Del abuelo/.test(hatchet.system.description.value), "el texto se renueva y el trasfondo se queda");
  assert(net.system.activities.aaAttack00000000.effects.length === 1 && net.effects.length === 1 && net.system.activities.aaEntangling0000);
  const before = JSON.stringify(game.items.map(i => [i.system, i.effects])); await migrateRecovered();
  assert.equal(JSON.stringify(game.items.map(i => [i.system, i.effects])), before, "la segunda vez no cambia nada");
}

/* ---------- salvaciones que ponen su estado ---------- */
for (const [id, status] of [["eggshell-flash", "blinded"], ["eggshell-dust", "blinded"], ["ad-net", "restrained"], ["antimagic-bomb", "unconscious"]]) {
  const d = buildGear(GEAR.find(e => e.id === id)); const a = d.system.activities.aaGearUse0000000;
  assert(d.effects.some(e => e._id === a.effects[0]?._id && e.statuses.includes(status)), `${id}: ${status}`);
}
for (const id of ["charm-arrows", "charm-bolts"]) { const d = buildItem(CATALOG.find(e => e.id === id)); assert.equal(d.system.activities.aaCharm000000000.effects[0]._id, d.effects[0]._id); assert(d.effects[0].statuses.includes("charmed")); }
/* ---------- el manual enseña lo que sale en la tienda ---------- */
{
  const { manualPages } = await imp("manual.mjs"), { applyTacticalRebalance } = await imp("data/rebalance.mjs");
  const html = manualPages().map(p => p.text.content).join("");
  const row = (id) => { const e = CATALOG.find(x => x.id === id); return html.split("<tr>").find(r => r.includes(`<strong>${e.es}</strong>`) && r.includes("lb")) ?? ""; };
  for (const id of ["gh-composite-longbow", "blunderbuss", "gythka"]) assert(row(id).includes(`${applyTacticalRebalance(CATALOG.find(e => e.id === id)).cost.value} po`), `${id}: el precio de la tienda`);
}
console.log("magic-effects: OK");
