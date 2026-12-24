// 2.7.55: Con rebordes baja la CA de verdad (una vez), Irrompible protege la armadura y lo dañado se repara; Afortunada ofrece
// repetir un ataque fallado y deshace lo que gastó; Ensangrentada cura cuando la víctima cae de verdad; bomba pegajosa y redes.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8")), en = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8"));
const at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const hooks = new Map(), chat = [], warns = [], uuids = new Map();
let toolTotal = 0, toolAsked = null;
class FakeRoll { constructor(f) { this.formula = f; } async evaluate() { this.total = 7; return this; } evaluateSync() { this.total = 7; return this; } async toMessage(d) { chat.push({ content: d.flavor }); } }
Object.assign(globalThis, {
  Roll: FakeRoll, Hooks: { on: (n, f) => { hooks.set(n, [...(hooks.get(n) ?? []), f]); }, once() {}, callAll() {} },
  CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, creatureTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } },
  ChatMessage: { create: async (d) => { chat.push(d); return d; }, getSpeaker: () => ({}) }, ui: { notifications: { warn: (m) => warns.push(m), info() {}, error() {} } },
  canvas: { tokens: { placeables: [], controlled: [] }, grid: null },
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id", mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } } },
  fromUuidSync: (u) => uuids.get(u) ?? null, fromUuid: async (u) => uuids.get(u) ?? null,
  game: { release: { generation: 14 }, time: { worldTime: 0 }, user: { id: "u", isGM: true, targets: new Set() }, users: { activeGM: null }, socket: { on() {}, emit() {} }, settings: { get: () => false }, combat: { id: "c", round: 1, turn: 0 },
    actors: { find: () => null }, items: [],
    i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } }
});
const run = async (name, ...args) => { let out; for (const f of hooks.get(name) ?? []) if (f(...args) === false) out = false; await new Promise(r => setTimeout(r, 5)); return out; };
const M = "armas-ampliadas";
const { registerAttack } = await imp("engine/attack.mjs");
const { registerDamage } = await imp("engine/damage.mjs");
const { registerCards } = await imp("engine/cards.mjs");
const { registerArtillery } = await imp("engine/artillery.mjs");
const { registerGuns } = await imp("engine/guns.mjs");
const { registerAsinine } = await imp("engine/asinine.mjs");
const wear = await imp("engine/armor-wear.mjs");
const live = await imp("engine/forge-live.mjs");
const { buildItem, STICKY } = await imp("build.mjs");
const { CATALOG } = await imp("data/catalog.mjs");
registerAttack(); registerGuns(); registerDamage(); registerCards(); registerArtillery(); registerAsinine(); wear.registerArmorWear(); live.registerForgeLive();

/* ---------- maniquíes: update con rutas y borrados como Foundry ---------- */
let seq = 0;
const patch = (doc, u) => {
  for (const [k, v] of Object.entries(u)) {
    const ks = k.split("."); let o = doc;
    for (const x of ks.slice(0, -1)) { if (o instanceof Map) { if (!o.has(x)) o.set(x, {}); o = o.get(x); } else o = (o[x] ??= {}); }
    const last = ks.at(-1);
    if (last.startsWith("-=")) { if (o instanceof Map) o.delete(last.slice(2)); else delete o[last.slice(2)]; }
    else if (o instanceof Map) o.set(last, v); else o[last] = v;
  }
};
const wire = (d) => {
  d.uuid = d.id; d.isOwner = true; d.flags ??= {}; uuids.set(d.uuid, d);
  d.update = async (u) => { patch(d, u); return d; };
  d.getFlag = (ns, k) => d.flags?.[ns]?.[k]; d.setFlag = async (ns, k, v) => { (d.flags[ns] ??= {})[k] = v; }; d.unsetFlag = async (ns, k) => { delete d.flags?.[ns]?.[k]; };
  return d;
};
const mkActor = (name, { hp = 20, max = 20, calc = "default", flat = null } = {}) => {
  const a = wire({ id: `Actor.${++seq}`, name, type: "npc", statuses: new Set(), effects: [], items: [],
    system: { details: {}, traits: {}, abilities: { str: { mod: 3, value: 16 }, dex: { mod: 2, value: 14 }, cha: { mod: 0 } }, attributes: { prof: 2, hp: { value: hp, max }, ac: { value: 15, calc, flat } } } });
  a.items.get = (i) => a.items.find(x => x.id === i);
  a.applyDamage = async (p) => { for (const d of p) a.system.attributes.hp.value = Math.min(max, a.system.attributes.hp.value + (d.type === "healing" ? d.value : -d.value)); };
  a.rollToolCheck = async (o) => { toolAsked = o; return [{ total: toolTotal }]; };
  return a;
};
const give = (actor, d) => { const i = wire({ id: `Item.${++seq}`, effects: [], ...d }); i.actor = i.parent = actor; i.isEmbedded = true; actor.items.push(i); return i; };
const armor = (actor, kind, value, props = []) => give(actor, { name: "Cota", type: "equipment", system: { equipped: true, type: { value: kind }, armor: { value }, properties: new Set(props), activities: new Map() } });
const weapon = (actor, props, extra = {}) => give(actor, { name: "Maza", type: "weapon", img: "i.webp", flags: { [M]: extra.flags ?? {} },
  system: { equipped: true, type: { value: extra.type ?? "martialM" }, properties: new Set(props), damage: { base: { number: 1, denomination: 6, types: ["bludgeoning"] } },
    activities: new Map([["aaAttack00000000", { id: "aaAttack00000000", type: "attack" }], ...(props.includes("aaLucky") ? [[live.LUCKY, { id: live.LUCKY, type: "utility", uses: { max: "1", spent: 0 } }]] : [])]) } });
const swing = async (item, target, total, opts = {}) => {
  game.user.targets = new Set([{ actor: target }]);
  const subject = { ...item.system.activities.get("aaAttack00000000"), item, actor: item.actor };
  await run("dnd5e.rollAttack", [{ total, isFumble: false, isCritical: false, dice: [{ total: 10 }], options: opts }], { subject });
};
const said = (re) => chat.some(c => re.test(String(c.content)));

/* ---------- Con rebordes ---------- */
{
  const a = mkActor("Brega"), t = mkActor("Caballero"), plate = armor(t, "heavy", 18), mace = weapon(a, ["aaFlanged"]);
  await swing(mace, t, 5);
  assert.equal(plate.system.armor.value, 18, "un fallo no abolla");
  await swing(mace, t, 20); await swing(mace, t, 20);
  assert.equal(plate.system.armor.value, 17, "−1 y no se acumula");
  assert(said(/abollada, CA −1/));
  assert(plate.system.activities.get(wear.MEND), "gana la acción de reparar");
  // Reparar: el DJ no tira; un jugador, sí.
  game.user.isGM = false; toolTotal = 10;
  assert.equal(await wear.mendArmor(t, plate), false, "CD 11");
  assert.deepEqual([toolAsked.tool, toolAsked.target], ["smith", 11]);
  toolTotal = 11; assert.equal(await wear.mendArmor(t, plate), true); game.user.isGM = true;
  assert.equal(plate.system.armor.value, 18); assert.equal(plate.flags[M].flanged, undefined);
  assert(!plate.system.activities.get(wear.MEND), "reparada, la acción se va");
  await swing(mace, t, 20); assert.equal(plate.system.armor.value, 17, "se puede volver a abollar");
  // Ligera, sin armadura: nada.
  const l = mkActor("Pícaro"), hide = armor(l, "light", 12); await swing(mace, l, 20); assert.equal(hide.system.armor.value, 12);
}
/* ---------- Destrozadora: dos golpes, rota al tercero y como nueva al repararla ---------- */
{
  const t = mkActor("Explorador"), hide = armor(t, "light", 12);
  for (let i = 0; i < 3; i++) await wear.shredArmor(t);
  assert.deepEqual([hide.system.armor.value, hide.system.equipped, hide.name], [10, false, "Cota (destrozada)"]);
  await run("dnd5e.postUseActivity", { id: wear.MEND, item: hide, actor: t });
  assert.deepEqual([hide.system.armor.value, hide.name, wear.acLost(hide)], [12, "Cota", 0]);
  // Las estropeadas antes de la 2.7.55 solo llevan la cuenta de golpes.
  const old = armor(mkActor("Viejo"), "medium", 13); old.flags = { [M]: { shred: 2 } };
  await wear.restoreArmor(old); assert.equal(old.system.armor.value, 15);
}
/* ---------- Irrompible ---------- */
{
  const a = mkActor("Brega"), t = mkActor("Guardia"), plate = armor(t, "heavy", 18, ["aaUnbreakableArmor"]), mace = weapon(a, ["aaFlanged"]);
  chat.length = 0;
  await swing(mace, t, 20); await wear.shredArmor(t);
  assert.equal(plate.system.armor.value, 18, "las runas la protegen de las dos");
  assert.equal(chat.filter(c => /runas/.test(c.content)).length, 1, "y se avisa una vez por turno");
}
/* ---------- PNJ con la CA fija ---------- */
{
  const t = mkActor("Orco", { calc: "flat", flat: 16 }), mail = armor(t, "medium", 14);
  await wear.dentArmor(t); assert.equal(t.system.attributes.ac.flat, 15);
  await wear.restoreArmor(mail); assert.equal(t.system.attributes.ac.flat, 16);
}
/* ---------- Afortunada ---------- */
{
  const a = mkActor("Nilo"), t = mkActor("Ogro"), bow = weapon(a, ["aaLucky", "aaSwift", "aaCapacity"], { type: "martialR", flags: { props: { aaCapacity: "6" }, loaded: 3 } });
  const arrow = give(a, { name: "Flecha", type: "consumable", system: { quantity: 9 } });
  chat.length = 0; await swing(bow, t, 25); assert(!said(/aa-lucky/), "si impacta, no se ofrece");
  bow.flags[M].loaded = 3; chat.length = 0; await swing(bow, t, 5, { ammunition: arrow.id });
  const card = chat.find(c => /aa-lucky/.test(c.content)); assert(card, "tarjeta al fallar");
  assert.equal(bow.flags[M].loaded, 2, "el tiro fallido gastó una");
  const data = Object.fromEntries([...card.content.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
  assert.deepEqual([data.item, data.act, data.target, data.ammo], [bow.uuid, "aaAttack00000000", t.uuid, arrow.id]);
  let used = null; bow.system.activities.get("aaAttack00000000").use = async (o) => { used = o; return {}; };
  await live.luckyReroll({ id: "m" }, data);
  assert.deepEqual([bow.flags[M].loaded, arrow.system.quantity, used?.consume], [3, 10, false], "vuelven la bala y la flecha, y se repite el ataque");
  assert.equal(a.flags[M].swift, null, "Veloz no da ventaja para repetir el mismo ataque");
  assert.equal(bow.system.activities.get(live.LUCKY).uses.spent, 1);
  chat.length = 0; await swing(bow, t, 5); assert(!said(/aa-lucky/), "una vez por descanso");
  used = null; assert.equal(await live.luckyReroll(null, data), null); assert.equal(used, null, "una tarjeta vieja no da otra tirada");
}
/* ---------- Ensangrentada ---------- */
{
  const a = mkActor("Vera", { hp: 5 }), axe = weapon(a, ["aaBloodied"]);
  const hurt = async (t, dmg) => { await run("dnd5e.rollDamage", [{ total: dmg, dice: [], options: {} }], { subject: { ...axe.system.activities.get("aaAttack00000000"), item: axe, actor: a } }); };
  const fall = async (t, left, lost) => { t.system.attributes.hp.value = left; await run("dnd5e.damageActor", t, { hp: -lost, temp: 0, total: -lost }); };
  const t = mkActor("Trasgo", { hp: 8 }); game.user.targets = new Set([{ actor: t }]);
  await hurt(t, 9); assert.equal(a.system.attributes.hp.value, 5, "tirar el daño no basta");
  await fall(t, 4, 4); assert.equal(a.system.attributes.hp.value, 5, "resistente: sigue en pie");
  await fall(t, 0, 4); assert.equal(a.system.attributes.hp.value, 5, "lo remató otro");
  await hurt(t, 9); t.system.attributes.hp.value = 4; await fall(t, 0, 4);
  assert.equal(a.system.attributes.hp.value, 12, "+2d6 al caer");
  await fall(t, 0, 4); assert.equal(a.system.attributes.hp.value, 12, "una vez");
}
/* ---------- bomba pegajosa y redes ---------- */
{
  const b = buildItem(CATALOG.find(e => e.id === "sticky-bomb")), acts = b.system.activities;
  assert.deepEqual(Object.keys(acts), [STICKY], "no ataca: pide una salvación");
  assert.deepEqual([acts[STICKY].type, acts[STICKY].save.ability[0], acts[STICKY].save.dc.formula, acts[STICKY].damage.parts.length], ["save", "dex", "12", 0]);
  const fx = b.effects.find(e => e._id === acts[STICKY].effects[0]._id);
  assert.deepEqual(fx.statuses, ["restrained"]); assert.match(fx.description, /\[\[\/check skill=ath dc=12\]\]/);
  assert(![...b.system.properties].includes("aaDemolish"));
  const bag = give(mkActor("Trasga"), { name: "Bomba", type: "weapon", system: { quantity: 1, properties: new Set(), activities: new Map() } });
  assert.notEqual(await run("dnd5e.preUseActivity", { id: STICKY, item: bag, actor: bag.actor }), false);
  await run("dnd5e.postUseActivity", { id: STICKY, item: bag, actor: bag.actor }); assert.equal(bag.system.quantity, 0, "se gasta");
  assert.equal(await run("dnd5e.preUseActivity", { id: STICKY, item: bag, actor: bag.actor }), false, "sin bombas, no hay lanzamiento");
  for (const [id, dc] of [["net", "ath dc=15"], ["netcaster-crossbow", "str dc=10"], ["ratcatchers-net", "str dc=10"], ["net-launcher", "str dc=10"]]) {
    const n = buildItem(CATALOG.find(e => e.id === id)), e = n.effects.find(x => x._id === n.system.activities.aaAttack00000000.effects[0]?._id);
    assert.deepEqual(e?.statuses, ["restrained"], `${id} apresa`); assert(e.description.includes(dc), `${id}: ${dc}`);
  }
}
/* ---------- nada de reglas de 2024 ni notas internas en los textos ---------- */
for (const [l, T] of [["es", es], ["en", en]]) for (const s of ["ItemDesc", "Special"]) for (const [k, v] of Object.entries(T.AA[s])) if (typeof v === "string")
  assert(!/\*\*(Maestr[ií]a|Mastery)\b|rebalance|\(automatizado\)|\(automated\)|(\b[A-Za-z] ){5,}/i.test(v), `${l} ${s}.${k}`);
console.log("forge-live: ok");
