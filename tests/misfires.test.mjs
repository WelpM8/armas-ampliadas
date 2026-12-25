// 2.10.0: fallo y averías de las armas de fuego, reparación, limpieza, fabricantes, piezas y migración.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const [es, en] = ["es", "en"].map(l => JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8"))), at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
class ForcedDeletion {}
const cards = [], toasts = [], rules = {}, dice = [], hooks = {};
class Roll { constructor(f) { this.formula = f; } async evaluate() { return this.evaluateSync(); } evaluateSync() { this.total = dice.length ? dice.shift() : 4; return this; } async toMessage() {} }
Object.assign(globalThis, {
  Roll, Hooks: { on: (n, f) => (hooks[n] ??= []).push(f), once() {}, callAll() {} }, CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } },
  ChatMessage: { create: async (m) => { cards.push(m); return m; }, getSpeaker: ({ actor }) => ({ alias: actor?.name }) },
  ui: { notifications: { warn: (t) => toasts.push(t), info: (t) => toasts.push(t), error: (t) => toasts.push(t) } },
  foundry: { data: { operators: { ForcedDeletion } }, utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), randomID: () => "id", mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } } }
});
globalThis.game = { release: { generation: 14 }, user: { isGM: true, targets: new Set() }, users: [], actors: [], items: [], modules: { get: () => null }, settings: { get: (_m, k) => rules[k], set: async () => {} },
  i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } };

const M = "armas-ampliadas", { CATALOG, byId } = await imp("data/catalog.mjs"), { buildItem, buildGear } = await imp("build.mjs"), { GEAR } = await imp("data/gear.mjs"), { isFirearm } = await imp("data/weapon-styles.mjs"), { isMagicItem } = await imp("magic-items.mjs");
const { FAULTS, MISFIRE_CAP } = await imp("data/misfires.mjs"), { MAKERS, OLD_NAMES } = await imp("data/firearm-makers.mjs"), G = await imp("engine/guns.mjs"), F = await imp("engine/misfire.mjs");
let uid = 0;
const live = (d, actor = null) => {
  d = structuredClone(d); d.id = `i${++uid}`; d.uuid = `Item.${d.id}`; d.flags ??= {}; d.flags[M] ??= {}; if (d.type === "weapon") { d.system.properties = new Set(d.system.properties); d.system.attackType = /R$/.test(d.system.type?.value ?? "") ? "ranged" : "melee"; } d.actor = actor; d.isOwner = true;
  d.getFlag = (m, k) => d.flags?.[m]?.[k]; d.setFlag = async (m, k, v) => { d.flags[m][k] = v; };
  d.update = async (u) => { for (const [k, v] of Object.entries(u)) { const ks = k.split("."), last = ks.pop(), o = ks.reduce((x, p) => (x[p] ??= {}), d); if (v instanceof ForcedDeletion || last.startsWith("-=")) delete o[last.replace(/^-=/, "")]; else o[last] = last === "properties" ? new Set(v) : v; } };
  d.delete = async () => { actor.items = actor.items.filter(i => i !== d); };
  return d;
};
const hero = (...ids) => {
  const a = { name: "Kiko", uuid: "Actor.kiko", isOwner: true, hurt: 0, statuses: new Set(), asked: [], next: 15, system: { tools: {}, abilities: {}, attributes: {} } };
  a.items = []; a.applyDamage = async ([d]) => { a.hurt += d.value; }; a.toggleStatusEffect = async (s) => a.statuses.add(s); a.createEmbeddedDocuments = async (_t, l) => l.forEach(e => e.statuses.forEach(s => a.statuses.add(s)));
  a.rollToolCheck = async (c) => { a.asked.push(c); return a.next === null ? null : [{ total: a.next, d20: { total: a.natural ?? 10 } }]; }; a.rollSavingThrow = async (c) => { a.asked.push(c); return [{ total: a.next }]; };
  for (const id of ids) a.items.push(live(byId(id) ? buildItem(byId(id)) : buildGear(GEAR.find(g => g.id === id)), a));
  return a;
};
const f = (i) => i.flags[M];
/** Falla con la avería n (la tirada ya incluye lo que sume). */
const fail = async (a, gun, n, ...more) => { dice.length = 0; dice.push(n, ...more); return F.misfire(a, gun, 1); };

/* ---------- los números ---------- */
const guns = CATALOG.filter(e => e.kind === "weapon" && isFirearm(e) && !e.props.has("thr"));
for (const e of guns) {
  if (["gond-old-reliable", "gh-flame-bellows"].includes(e.id)) { assert(!e.props.has("aaMisfire"), e.id); continue; }
  const d = buildItem(e); assert(["1", "2", "3"].includes(d.flags[M].props.aaMisfire), `${e.id}: número de fallo`); assert(d.system.activities.aaRepair00000000, `${e.id}: reparar`);
}
for (const e of guns.filter(isMagicItem)) if (!["gond-old-reliable", "fb-crank-gun", "fb-flintlock-fire-rifle"].includes(e.id)) assert.equal(e.values.aaMisfire, "1", `${e.id}: las mágicas, lo mínimo`);
for (const rule of ["unified", "classic", "lockedLoadedOnly"]) { rules.firearmRules = rule; assert.equal(F.misfireOf(live(buildItem(byId("flintlock-pistol")))), 2, `${rule}: también falla`); }
rules.firearmRules = "unified"; rules.misfireRules = "off"; assert.equal(F.misfireOf(live(buildItem(byId("flintlock-pistol")))), 0); rules.misfireRules = undefined;
{
  const a = hero("flintlock-pistol"), [gun] = a.items, n = () => F.misfireOf(gun, a); f(gun).llQuality = "poor"; assert.equal(n(), 3); f(gun).llQuality = "premium"; assert.equal(n(), 1);
  a.items.push(live(buildGear(GEAR.find(g => g.id === "fine-powder-flask")), a)); assert.equal(n(), 1, "nunca baja de 1"); delete f(gun).llQuality; assert.equal(n(), 1);
  f(gun).foul = 9; assert.equal(n(), MISFIRE_CAP, "ni pasa de 5"); f(gun).props.aaMisfire = "4"; assert.equal(n(), MISFIRE_CAP, "tampoco si ya fallaba mucho"); f(gun).props.aaMisfire = "2"; assert.equal(F.misfireOf(gun, a, { flags: { [M]: { gcAmmo: { misfire: 2 } } } }), 7, "la munición volátil se suma aparte"); f(gun).props.aaMisfire = "0"; assert.equal(n(), 0, "un 0 a mano la libra");
}

/* ---------- la tabla ---------- */
assert.equal(FAULTS.length, 12); for (const l of [es, en]) for (const x of FAULTS) { assert(l.AA.Misfire.Fault[x.key].Text.length > 30, x.key); if (x.jams || x.stays) assert(l.AA.Misfire.Fault[x.key].Short, `${x.key}: nombre corto`); }
{
  const a = hero("fb-revolver"), [gun] = a.items;
  assert.equal(await fail(a, gun, 1), "spark"); assert(!F.isBroken(gun)); assert.equal(f(gun).foul, 1, "cada fallo sube el número"); assert.equal(cards.at(-1).rolls.length, 1); assert.match(cards.at(-1).content, /de 1 a 2/);
  assert.equal(await fail(a, gun, 2), "jam"); assert(F.isBroken(gun)); assert.equal(G.onGunPreAttack({ subject: { item: gun, actor: a } }), false, "encasquillada no dispara"); assert.match(cards.at(-1).content, /data-aa-action="aa-repair"/);
  await gun.update(F.mend(gun)); assert(!F.needsCare(gun)); assert(!("faults" in f(gun)) && !("foul" in f(gun)));
  f(gun).llReload = 5; await fail(a, gun, 3); assert.equal(f(gun).llReload, 2, "pierde la mitad, hacia arriba"); await gun.update(F.mend(gun));
  await fail(a, gun, 4); await fail(a, gun, 5); assert.deepEqual(F.faultsOf(gun), ["sights", "barrel"]); assert(!F.isBroken(gun), "sigue disparando");
  const cfg = { parts: [], options: {} }; G.onGunBuildAttack({ subject: { item: gun, actor: a } }, cfg); assert(cfg.parts.includes("-2")); assert.equal(cfg.options.criticalFailure, 3); await gun.update(F.mend(gun));
  await fail(a, gun, 6); assert.equal(gun.system.equipped, false, "al suelo"); gun.system.equipped = true; gun.system.properties.add("aaModSling"); await fail(a, gun, 6); assert.equal(gun.system.equipped, true, "la correa la sujeta"); gun.system.properties.delete("aaModSling"); await gun.update(F.mend(gun));
  await fail(a, gun, 10, 5); assert.equal(a.hurt, 5, "quemadura"); assert(F.isBroken(gun)); await gun.update(F.mend(gun)); a.hurt = 0;
  const rel = G.llRelOf(gun); assert.equal(await fail(a, gun, 15), "burst", "12 o más revienta"); assert.equal(G.llRelOf(gun), rel - 1); assert.equal(F.repairDCOf(gun, a), 10 + 2 + 5);
  globalThis.fromUuid = async (u) => u === a.uuid ? a : gun; a.next = 3; dice.push(9); await F.faultAction(null, "aa-fault-save", { item: gun.uuid, actor: a.uuid, fault: "burst", dc: 11 }); assert.equal(a.hurt, 9); a.next = 20; dice.push(9); await F.faultAction(null, "aa-fault-save", { item: gun.uuid, actor: a.uuid, fault: "burst", dc: 11 }); assert.equal(a.hurt, 13, "la mitad si la supera");
  for (const [k, ab, st] of [["kick", "str", "prone"], ["bang", "con", "deafened"], ["flash", "con", "blinded"]]) { a.statuses.clear(); a.next = 2; await F.faultAction(null, "aa-fault-save", { item: gun.uuid, actor: a.uuid, fault: k, dc: 11 }); assert.equal(a.asked.at(-1).ability, ab); assert(a.statuses.has(st), k); }
  for (let i = 0; i < 8; i++) await fail(a, gun, 1); assert.equal(F.misfireOf(gun, a), MISFIRE_CAP, "tope");
  assert.equal(await fail(a, gun, 13), "burst"); assert.match(cards.at(-1).content, /ya está en 5/);
}
{ // la suciedad y la chapuza empeoran la avería; la calidad superior la suaviza
  const a = hero("goblin-firestick"), [gun] = a.items; f(gun).foul = 2; await fail(a, gun, 1); assert.equal(cards.at(-1).rolls[0].formula, "1d12 + 5"); f(gun).foul = 0; f(gun).id = "aa-revolver"; f(gun).llQuality = "premium"; await fail(a, gun, 1); assert.equal(cards.at(-1).rolls[0].formula, "1d12 - 2");
}
{ // bala perdida: al más cercano al objetivo
  const a = hero("aa-revolver"), [gun] = a.items, tok = (name, x, hp = 10, hidden = false) => { const t = { id: name, name, x, y: 0, w: 100, h: 100, center: { x: x + 50, y: 50 }, document: { hidden, x, y: 0, width: 1, height: 1 }, actor: { name, uuid: `Actor.${name}`, system: { attributes: { hp: { value: hp } } } } }; return t; };
  const foe = tok("Trasgo", 1000), pal = tok("Guía", 1100), far = tok("Lejos", 3000), dead = tok("Muerto", 1000, 0), ghost = tok("Oculto", 1000, 5, true), me = { ...tok("Kiko", 0), actor: a };
  globalThis.canvas = { grid: { measurePath: ([p, q]) => ({ distance: Math.abs(p.x - q.x) / 20 }) }, dimensions: { distance: 5, size: 100 }, tokens: { placeables: [foe, pal, far, dead, ghost, me], controlled: [] } }; a.getActiveTokens = () => [me];
  dice.length = 0; dice.push(11, 9); await F.misfire(a, gun, 1, { target: foe }); assert.match(cards.at(-1).content, /Le da a Guía: 4/); assert.match(cards.at(-1).content, /aa-fault-hit/);
  globalThis.canvas.tokens.placeables = [foe, far, me]; dice.length = 0; dice.push(11); await F.misfire(a, gun, 1, { target: foe }); assert.match(cards.at(-1).content, /se pierde/); delete globalThis.canvas;
}
{ // solo encasquillarse, e irrompible
  const a = hero("aa-revolver"), [gun] = a.items; rules.misfireRules = "simple"; assert.equal(await fail(a, gun, 12), "jam"); assert(!cards.at(-1).rolls); rules.misfireRules = undefined; await gun.update(F.mend(gun));
  gun.system.properties.add("aaUnbreakableWpn"); assert.equal(await fail(a, gun, 12), null); assert(!F.needsCare(gun));
}
{ // desde la tirada de ataque
  const a = hero("aa-revolver"), [gun] = a.items; dice.length = 0; dice.push(2); await G.onGunRolled([{ d20: { total: 2 }, isFumble: true }], { subject: { item: gun, actor: a } }); assert(F.isBroken(gun)); await gun.update(F.mend(gun));
  await G.onGunRolled([{ d20: { total: 3 } }], { subject: { item: gun, actor: a } }); assert(!F.needsCare(gun), "por encima del número no pasa nada");
}

/* ---------- reparar ---------- */
{
  const a = hero("aa-revolver", "ll-gunsmiths-kit"), [gun, kit] = a.items, jam = async (foul = 1) => gun.update({ [`flags.${M}.broken`]: true, [`flags.${M}.faults`]: ["jam"], [`flags.${M}.foul`]: foul });
  await jam(); a.next = 13; assert(await F.repair(a, gun)); let c = a.asked.at(-1); assert.deepEqual([c.tool, c.target, c.advantage, c.disadvantage], ["gunsmith", 13, true, undefined]); assert(!F.isBroken(gun)); assert.equal(F.foulOf(gun), 1, "reparar justo no la limpia");
  await jam(2); a.next = 19; await F.repair(a, gun); assert.equal(F.foulOf(gun), 1, "bordarlo con el kit la limpia un punto");
  a.items = [gun]; await jam(); a.next = 12; assert.equal(await F.repair(a, gun), false); c = a.asked.at(-1); assert.deepEqual([c.tool, c.advantage, c.disadvantage], ["tinker", undefined, true], "a golpes, desventaja"); assert(F.isBroken(gun)); assert.equal(F.foulOf(gun), 1);
  a.next = 8; await F.repair(a, gun); assert.equal(F.foulOf(gun), 2, "fallar por 5 la empeora"); a.next = null; assert.equal(await F.repair(a, gun), false); assert.equal(F.foulOf(gun), 2, "cancelar no cuesta nada");
  a.items = [gun, live({ type: "tool", name: "Herramientas de hojalatero", system: { type: { baseItem: "tinker" } } }, a)]; a.next = 14; assert(await F.repair(a, gun)); c = a.asked.at(-1); assert.deepEqual([c.advantage, c.disadvantage], [undefined, undefined]);
  const oil = live(buildGear(GEAR.find(g => g.id === "gunsmith-oil")), a); oil.system.quantity = 1; a.items.push(oil); await jam(3); a.next = 10; assert(await F.repair(a, gun)); assert.equal(a.asked.at(-1).target, 10, "el aceite baja la CD 5"); assert(!F.needsCare(gun), "y la deja limpia"); assert(!a.items.includes(oil), "se gasta");
  await jam(3); a.natural = 20; a.next = 1; assert(await F.repair(a, gun)); assert(!F.needsCare(gun), "un 20 natural"); a.natural = 10;
  f(gun).foul = 3; a.next = 30; await F.repair(a, gun); assert.equal(F.foulOf(gun), 2, "solo sucia: baja uno"); a.items.push(kit); await F.repair(a, gun); assert.equal(F.foulOf(gun), 0, "con kit, dos"); assert.equal(await F.repair(a, gun), false, "nada que arreglar");
  assert(F.repairDCOf(gun, a) === 12);
  const { repairFirearm, needsRepair } = await imp("engine/gunsmith.mjs"); await jam(); a.next = 20; assert(needsRepair(gun)); assert.equal((await repairFirearm(a, gun)).success, true, "en el banco, la misma reparación"); assert(!F.isBroken(gun));
}

{ // la bayoneta y la culata no son un disparo
  const a = hero("aa-pistolblade", "aa-revolver"), [blade, gun] = a.items, stab = { item: blade, actor: a, type: "attack", attack: { type: { value: "melee" } } }, fire = { ...stab, attack: { type: { value: "ranged" } } };
  const left = () => JSON.stringify([f(blade).loaded, f(blade).llReload, F.needsCare(blade)]), was = left(), cfg = { parts: [], options: {} };
  G.onGunBuildAttack({ subject: stab }, cfg); assert.equal(cfg.options.criticalFailure, undefined, "no falla"); await G.onGunRolled([{ d20: { total: 1 }, isFumble: true }], { subject: stab }); assert.equal(left(), was, "ni gasta bala ni se avería");
  f(blade).broken = true; f(blade).faults = ["jam"]; assert.notEqual(G.onGunPreAttack({ subject: stab }), false, "encasquillada, aún pincha"); assert.equal(G.onGunPreAttack({ subject: fire }), false, "pero no dispara");
  // lo que enseñan el panel y el banco es lo que se tira
  rules.meatgrinder = "on"; f(gun).foul = 1; const seen = F.misfireShown(gun, a); assert.equal(seen.n, F.misfireOf(gun, a)); assert.deepEqual(seen, { n: 4, base: 3, foul: 1 }, "la Picadora de carne también se ve");
  a.items.push(live(buildGear(GEAR.find(g => g.id === "gunsmith-oil")), a)); f(gun).broken = true; f(gun).faults = ["jam"]; const plan = F.repairPlan(a, gun); a.next = 1; await F.repair(a, gun); assert.equal(a.asked.at(-1).target, plan.dc); delete rules.meatgrinder;
}

{ // el panel y el banco: en rojo si no dispara, la CD de verdad y «Limpiar» si solo está sucia
  const { hudModel, weaponCells, hudHTML } = await imp("apps/hud.mjs"), { gunsmithHTML } = await imp("apps/gunsmith-app.mjs"), { sabotageFirearm } = await imp("engine/gunsmith.mjs");
  const a = hero("aa-revolver", "ll-gunsmiths-kit"), [gun] = a.items; a.id = "a"; a.img = "x"; a.flags = {}; a.getFlag = () => undefined; gun.system.equipped = true; gun.parent = a; gun.system.activities = new Map(Object.entries(gun.system.activities)); a.system.abilities = { str: { mod: 1 }, dex: { mod: 3 } }; a.system.attributes = { prof: 2, ac: { value: 14 } };
  const cells = () => weaponCells(hudModel(a).weapons.find(w => w.id === gun.id)), attack = () => cells().find(c => /data-aa-hud="attack"/.test(c)), care = () => cells().find(c => /aaRepair00000000/.test(c)), bench = () => gunsmithHTML(a, { selected: new Set(), maintaining: false, changes: 0 });
  assert.doesNotMatch(attack(), /is-bad|No dispara/); assert.equal(care(), undefined, "a punto, no pide nada");
  f(gun).foul = 1; assert.match(care(), /Limpiar/); assert.match(care(), /CD 13/); assert.match(bench(), /Limpiar \(CD 13\)/); assert.equal(hudModel(a).gunsmith.attention, 1);
  f(gun).broken = true; f(gun).faults = ["burst"]; assert.match(attack(), /No dispara hasta que la repares/); assert.match(care(), /Reparar/); assert.match(care(), /CD 18/); assert.match(bench(), /Reparar \(CD 18\)/, "la misma que se tira"); assert.match(hudHTML(hudModel(a)), /is-blocked/);
  a.next = 1; await F.repair(a, gun); assert.equal(a.asked.at(-1).target, 18); await gun.update(F.mend(gun));
  await sabotageFirearm(a, gun); assert.match(bench(), /Reparar \(CD 15\)/, "saboteada: la larga"); assert.equal(hudModel(a).gunsmith.attention, 0, "el sabotaje no se nota desde el panel"); delete f(gun).llSabotaged;
  assert.deepEqual(await F.foulFirearms(a), [gun.name], "la arenilla del viaje"); assert.equal(F.foulOf(gun), 1); await gun.update(F.mend(gun)); f(gun).llOils = [{ baseKey: "waterproofing" }]; assert.deepEqual(await F.foulFirearms(a), [], "con aceite impermeabilizante, no"); delete f(gun).llOils;
  Object.assign(f(gun), { foul: 1, broken: true, faults: ["burst"], wet: true }); assert.deepEqual(await F.tendFirearms(a), [gun.name], "a punto sin tirar"); assert.equal(F.needsCare(gun), false); assert.equal(f(gun).wet, false); assert.deepEqual(await F.tendFirearms(a), [], "si no hacía falta, nada"); f(gun).llSabotaged = true; f(gun).foul = 1; assert.deepEqual(await F.tendFirearms(a), [], "la saboteada pide su banco"); delete f(gun).llSabotaged; delete f(gun).foul; delete f(gun).wet;
  const bonus = () => Number(hudModel(a).weapons.find(w => w.id === gun.id).attackSummary.bonusText.replace("−", "-")), before = bonus(); a.effects = [{ flags: { "expedicion-chult": { weatherWear: { level: 2, itemType: "weapon", itemId: gun.id } } } }]; assert.equal(bonus(), before - 2, "desgaste del clima"); assert.match(attack(), /Desgastada 2\/5/); a.effects = [];
  a.effects = [{ flags: { "expedicion-chult": { weatherWear: { level: 4, itemType: "weapon", itemId: gun.id } } } }]; f(gun).wet = true; assert.match(bench(), /Desgastada 4\/5/); assert.match(bench(), /fa-droplet/); a.effects = []; delete f(gun).wet;
  f(gun).llRuined = true; assert.match(attack(), /No dispara|Inservible/); delete f(gun).llRuined;
}

/* ---------- limpiar ---------- */
{
  const dirty = async (g) => g.update({ [`flags.${M}.broken`]: true, [`flags.${M}.faults`]: ["jam"], [`flags.${M}.foul`]: 3 }), a = hero("aa-revolver", "aa-musket"), [gun, found] = a.items;
  f(found).broken = true; await dirty(gun); await F.cleanOnRest(a, { type: "short" }); assert.equal(F.foulOf(gun), 2); assert(F.isBroken(gun));
  a.items.push(live(buildGear(GEAR.find(g => g.id === "gun-cleaning-kit")), a)); await F.cleanOnRest(a, { longRest: false }); assert.equal(F.foulOf(gun), 0); assert(F.isBroken(gun), "el kit de limpieza no repara");
  await dirty(gun); await F.cleanOnRest(a, { longRest: true }); assert(!F.needsCare(gun)); assert(F.isBroken(found), "la hallada rota en la selva pide su reparación");
  a.items.push(live(buildGear(GEAR.find(g => g.id === "ll-gunsmiths-kit")), a)); await dirty(gun); await F.cleanOnRest(a, { type: "short" }); assert(!F.needsCare(gun), "kit de armero en el corto");
  await dirty(gun); a.items.push(live(buildGear(GEAR.find(g => g.id === "ll-gun-oil")), a)); await G.llMaintainWeapon(a, gun); assert(!F.needsCare(gun), "mantenimiento");
}

/* ---------- fabricantes ---------- */
{
  const plain = CATALOG.filter(e => e.kind === "weapon" && e.props.has("aaMisfire") && !isMagicItem(e));
  for (const e of plain) { assert(MAKERS.includes(e.maker), `${e.id}: fabricante`); assert.doesNotMatch(`${e.es} ${e.en}`, /\((AA|GC|GH|FB|L&L|ToH)\)/, e.id); const d = buildItem(e).system.description.value; assert(d.includes("aa-maker"), e.id); assert.doesNotMatch(d, /undefined|NaN|AA\.[A-Z]|Herramientas de manitas CD/); }
  for (const l of ["es", "en"]) { const names = plain.map(e => e[l].toLowerCase()); assert.equal(new Set(names).size, names.length, `${l}: ninguno repetido`); }
  for (const m of MAKERS) { assert(plain.some(e => e.maker === m), m); for (const l of [es, en]) assert(l.AA.Maker[m].Name && l.AA.Maker[m].Story.length > 40, m); }
  for (const e of CATALOG.filter(x => x.kind === "weapon" && isMagicItem(x))) assert(!e.maker, `${e.id}: las mágicas no llevan casa`);
  assert(!Object.keys(byId("aa-revolver")).some(k => k === "llBrand") && !buildItem(byId("aa-revolver")).flags[M].llBrand, "un fabricante no es una marca");
}

/* ---------- mods y piezas ---------- */
const { attackSides, onBuildAttack } = await imp("engine/attack.mjs"), { onPreDamage } = await imp("engine/damage.mjs"), { cycleKind } = await imp("engine/artillery.mjs"), { installFazAttachment } = await imp("engine/gunsmith.mjs");
const shot = (a, gun, target = null) => { game.user.targets = new Set(target ? [target] : []); const cfg = { parts: [], options: {} }; onBuildAttack({ subject: { item: gun, actor: a, type: "attack" }, attackMode: "oneHanded" }, cfg); return cfg; };
const hurt = (a, gun, target = null) => { game.user.targets = new Set(target ? [target] : []); const cfg = { subject: { item: gun, actor: a, type: "attack" }, rolls: [{ parts: ["2d8"], options: { type: "piercing", types: ["piercing"], properties: [...gun.system.properties] }, data: {} }] }; onPreDamage(cfg); return cfg.rolls; };
{
  const a = hero("fb-bolt-rifle", "fb-revolver"), [bolt, rev] = a.items, foe = (st = [], name = "Trasgo") => ({ id: "t", actor: { name, uuid: "Actor.t", items: [], statuses: new Set(st), system: { details: { type: {} }, attributes: { hp: { value: 9 } } } } });
  bolt.system.properties.add("aaModSeekerScope"); assert(shot(a, bolt, foe(["coverThreeQuarters"])).parts.includes("5")); assert(shot(a, bolt, foe(["coverHalf"])).parts.includes("2")); assert(!shot(a, bolt, foe()).parts.includes("5"));
  bolt.flags[M].faults = ["barrel"]; assert(hurt(a, bolt)[0].parts.includes("-2")); delete bolt.flags[M].faults;
  assert.equal(cycleKind(bolt), "bonus"); assert.equal((await installFazAttachment(a, bolt, "fbStraightbolt", { pay: false })).ok, true); assert.equal(cycleKind(bolt), null, "cerrojo recto");
  assert.equal((await installFazAttachment(a, bolt, "fbElementalReceiver", { pay: false })).ok, false, "un modificador por pieza"); await installFazAttachment(a, bolt, "fbScope", { pay: false }); assert.equal((await installFazAttachment(a, bolt, "fbPipSight", { pay: false })).ok, false, "una sola mira");
  await installFazAttachment(a, bolt, "fbSuppressor", { pay: false }); assert.equal(G.llLoudDistance(bolt), bolt.system.range.value);
  await installFazAttachment(a, rev, "fbElementalReceiver", { pay: false, element: "cold" }); assert.equal(hurt(a, rev)[0].options.type, "cold"); await installFazAttachment(a, rev, "fbEtherealEntangler", { pay: false });
  assert.match(hurt(a, rev, foe([], "Espectro"))[0].parts.join(), /\* 2/); assert.doesNotMatch(hurt(a, rev, foe())[0].parts.join(), /\* 2/);
  // sin tambor basculante no admite cargador rápido
  const loader = live(buildGear(GEAR.find(g => g.id === "fb-speedloader")), a); loader.system.quantity = 1; a.items.push(loader); f(rev).llReload = 0; assert.equal(G.readyLoader(a, rev), null); f(rev).fbAttachments = ["fbSwingOut"]; bolt.system.equipped = rev.system.equipped = false;
  assert.equal(await G.quickLoad(a, rev), 6); f(rev).llReload = 0; assert.equal(G.readyLoader(a, rev), null, "vacío hasta descansar"); await G.refillLoaders(a); assert(G.readyLoader(a, rev));
  // alcance largo y a quemarropa
  const tok = (x, actor) => ({ id: `k${x}`, center: { x, y: 0 }, x, y: 0, w: 0, h: 0, document: { x, y: 0, width: 1, height: 1 }, actor }), me = tok(0, a); a.getActiveTokens = () => [me]; globalThis.canvas = { grid: { measurePath: ([p, q]) => ({ distance: Math.abs(p.x - q.x) }) }, dimensions: { distance: 5, size: 5 }, tokens: { placeables: [], controlled: [] } };
  const ignores = (gun, x) => { const t = tok(x, foe().actor); game.user.targets = new Set([t]); return attackSides({ subject: { item: gun, actor: a, type: "attack" }, rolls: [{ options: {} }] }).ignores; };
  bolt.system.properties.delete("aaTrueFlight"); assert(!ignores(bolt, 390).includes("range")); bolt.system.properties.add("aaModTechScope"); assert(ignores(bolt, 390).includes("range"), "mira táctica avanzada"); assert(!ignores(bolt, 40).includes("range"));
  f(rev).fbStock = "noStock"; assert(ignores(rev, 5).includes("nearbyFoe"), "sin culata"); delete globalThis.canvas; game.user.targets = new Set();
  for (const l of [es, en]) for (const k of Object.keys((await imp("data/faz-bindlestick.mjs")).FB_ATTACHMENTS)) assert(l.AA.Gunsmith.Att[k]?.Desc.length > 10, k);
}

/* ---------- migración ---------- */
{
  const { migrateMisfires, renamedGun } = await imp("migrate.mjs"), { MISFIRE_WERE } = await imp("data/firearms-were.mjs");
  const old = (id, name, mf) => { const d = live(buildItem(byId(id))); d.name = name; if (mf === null) { delete d.flags[M].props.aaMisfire; d.system.properties.delete("aaMisfire"); delete d.system.activities.aaRepair00000000; } else d.flags[M].props.aaMisfire = mf; return d; };
  const plain = old("aa-flintlock-pistol", "Pistola de chispa (AA)", "2"), eng = old("gc-revolver", "Revolver (GC)", "1"), up = old("aa-revolver", "Revólver (adamantina)", "2"), mine = old("aa-musket", "La Abuela", "4"), core = old("blackpowder-pistol", "Pistola de pólvora", null), poor = old("aa-shotgun", "Escopeta", "3"), garl = old("gond-old-reliable", "El Viejo Confiable de Garl", null), sword = live(buildItem(byId("longsword")));
  mine.flags[M].props.aaMisfire = "9"; poor.flags[M].llMalfunction = true; const oil = live(buildGear(GEAR.find(g => g.id === "gunsmith-oil"))); oil.system.description.value = '<div class="aa-item-desc"><p>sin tirada</p></div>';
  game.items = [plain, eng, up, mine, core, poor, garl, sword, oil]; assert(await migrateMisfires() >= 6);
  assert.equal(plain.name, "Pistola de chispa de Cormyr"); assert.equal(eng.name, "Vellamo Revolver"); assert.equal(up.name, "Revólver Barbaférrea (adamantina)"); assert.equal(mine.name, "La Abuela"); assert.equal(f(mine).props.aaMisfire, "9", "lo que puso el DJ se queda");
  assert(core.system.properties.has("aaMisfire") && core.system.activities.aaRepair00000000); assert.equal(f(core).props.aaMisfire, "2"); assert(!f(poor).llMalfunction && F.isBroken(poor)); assert(!garl.system.properties.has("aaMisfire")); assert.doesNotMatch(oil.system.description.value, /sin tirada/);
  const seen = JSON.stringify([plain.name, f(plain), core.name]); await migrateMisfires(); assert.equal(JSON.stringify([plain.name, f(plain), core.name]), seen, "dos veces da lo mismo");
  assert.equal(renamedGun("aa-shotgun", "Escopeta de la abuela"), null, "un nombre propio no se toca"); assert(Object.keys(OLD_NAMES).length >= 55 && MISFIRE_WERE["aa-revolver"].includes("5"));
}
console.log("misfires OK");
