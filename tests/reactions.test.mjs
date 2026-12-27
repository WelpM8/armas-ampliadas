// 2.13.0: cada reacción del módulo sabe cuándo ofrecerse en Midi-QOL, los objetos que ya estaban la reciben, y las que solo sacaban
// un mensaje ponen su efecto. Las condiciones se evalúan aquí como las evalúa Midi-QOL: con `with` y sin globales.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const texts = (l) => JSON.parse(readFileSync(new URL(`../lang/${l}.json`, import.meta.url), "utf8")).AA, en = { AA: texts("en") }, hooks = {}, asked = [];
const at = (k) => k.split(".").reduce((o, p) => o?.[p], en), getP = (o, p) => p.split(".").reduce((v, k) => v?.[k], o);
const setP = (o, p, v) => { const ks = p.split("."), l = ks.pop(); let t = o; for (const k of ks) t = t[k] ??= {}; t[l] = v; };
class FakeRoll { constructor(f) { this.formula = f; } async evaluate() { this.total = 3 + (Number(/\+ (\d+)/.exec(this.formula)?.[1]) || 0); return this; } async toMessage() {} }
let midi = true;
Object.assign(globalThis, {
  Roll: FakeRoll, Hooks: { on: (n, f) => (hooks[n] ??= []).push(f), once() {}, callAll() {} }, ui: { notifications: { info() {}, warn() {}, error() {} } }, ChatMessage: { create: async (d) => d, getSpeaker: () => ({}) },
  CONFIG: { DND5E: { itemProperties: {}, weaponIds: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } },
  foundry: { utils: { escapeHTML: (s) => String(s ?? ""), deepClone: (x) => structuredClone(x), mergeObject: (a, b) => { const o = structuredClone(a); for (const [k, v] of Object.entries(b)) o[k] = { ...(o[k] ?? {}), ...v }; return o; }, getProperty: getP, setProperty: setP, randomID: () => "x", debounce: (f) => f }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async (o) => { asked.push(o); return "thunder"; } } } } },
  game: { release: { generation: 14 }, user: { id: "gm", isGM: true, isSelf: true }, users: { activeGM: null }, settings: { get: () => undefined }, modules: { get: (id) => (id === "midi-qol" ? { active: midi } : null) }, items: [], actors: [], i18n: { lang: "en", has: (k) => at(k) !== undefined, localize: (k) => at(k) ?? k, format: (k, d) => String(at(k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } }
});
const imp = (f) => import(`../scripts/${f}.mjs`), R = await imp("engine/reactions"), D = await imp("data/reactions"), B = await imp("build"), { CATALOG } = await imp("data/catalog"), { GEAR } = await imp("data/gear"), { RUNESTONES } = await imp("data/runestones");
const M = "armas-ampliadas", fire = async (n, ...a) => { for (const f of hooks[n] ?? []) f(...a); await new Promise(r => setTimeout(r, 5)); };
R.registerReactions();
const ask = (when, data) => !!new Function("sandbox", `with (sandbox) { return ${when} }`)(new Proxy(data, { has: () => true, get: (t, k) => (k === Symbol.unscopables ? undefined : t[k] ?? Math[k]) }));

// 1. Todas las del catálogo tienen condición, y se puede evaluar en cualquier momento sin dar error.
const reactions = [];
for (const item of [...CATALOG.map(e => B.buildItem(e)), ...GEAR.map(e => B.buildGear(e))]) for (const a of Object.values(item?.system?.activities ?? {})) if (a.activation?.type === "reaction") { const when = R.reactionWhen(a, item.flags); assert.ok(when, `${item.name}: ${a.name || a.spell?.uuid}`); reactions.push([`${item.flags[M].id}.${a._id}`, when, a]); }
assert.ok(reactions.length > 60, String(reactions.length)); for (const r of RUNESTONES) { const src = readFileSync(new URL("../scripts/runestones.mjs", import.meta.url), "utf8"); if (new RegExp(`"${r.key}"[^\\n]*"reaction"`).test(src)) assert.ok(D.BY_RUNE[r.key], r.key); }
// Las de la forja, los materiales y los encantamientos (van por id).
for (const id of ["aaParrying000000", "aaBracing0000000", "aaPathBrutal0000", "aaPathSwift00000", "aaDeflect0000000", "aaHalting0000000", "aaDefiant0000000", "aaVenomous000000", "aaDlarunRes00000", "aaFeverRes000000", "aaSoulboundRes00", "aaArcAnswer00000", "aaArcReact000000", "aaArcDefAtk00000", "aaArcDefElm00000", "aaArcRedir000000", "aaNybProtect0000", "aaNybVeng0000000"]) assert.ok(D.BY_ID[id], id);
const { forgeActivity } = await imp("upgrades"), { migrateForgeActs } = await imp("migrate"); for (const p of ["aaBurstMech", "aaDeflect", "aaDoubleEnded", "aaLucky", "aaBloodied"]) assert.doesNotMatch(forgeActivity(p, { system: {} }).name, /^AA\./, p); assert.equal(forgeActivity("aaBloodied").healing.number, 2);
for (const s of [...Object.values(D.BY_ID), ...Object.values(D.BY_ACT), ...Object.values(D.BY_SPELL), ...Object.values(D.BY_ITEM), ...Object.values(D.BY_RUNE).map(w => (typeof w === "function" ? w("cold") : w))]) for (const reaction of ["isHit", "isMissed", "isDamaged", "isSave", "isSaveFail", "isAttacked", "preAttack"]) { ask(s, { reaction }); ask(s, { reaction, workflow: {} }); }

// 2. Cuándo salen. `blow`: un golpe corriente.
const save = (...a) => ({ has: (x) => a.includes(x) }), blow = (reaction, type = "mwak", o = {}) => ({ reaction, damageTypes: { slashing: true }, workflow: { isCritical: false, targets: new Set([1]), activity: { actionType: type, ...(/ak$/.test(type) ? { attack: { type: { classification: "weapon" } } } : {}), ...o.act }, item: { type: "weapon", system: { type: { value: "martialM" }, school: null }, ...o.item }, actor: { system: { details: { type: { value: "undead" } } } }, ...o.flow }, ...o.top });
const when = (id) => D.BY_ID[id] ?? D.BY_ACT[id] ?? D.BY_SPELL[id], says = (id, ...a) => ask(typeof when(id) === "function" ? when(id)() : when(id), blow(...a));
for (const [id, yes, no] of [
  ["aaBlock000000000", [["isHit"], ["isHit", "msak"]], [["isHit", "rwak"], ["isMissed"], ["isDamaged"]]], ["aaDefending00000", [["isHit"]], [["isHit", "msak"]]], ["aaDeflect0000000", [["isDamaged"]], [["isHit"], ["isDamaged", "save"]]],
  ["aaDisarming00000", [["isMissed"]], [["isHit"], ["isMissed", "rwak"]]], ["aaGuard000000000", [], [["isHit"], ["isDamaged"], ["isMissed"]]], ["aaDlarunRes00000", [["isDamaged", "save", { top: { damageTypes: { fire: true } } }]], [["isDamaged"]]],
  ["aaSoulboundRes00", [["isSave", "save", { act: { save: { ability: save("wis") } } }]], [["isSave", "save", { act: { save: { ability: save("dex") } } }]]], ["aaPavise00000000", [["isSave", "save", { act: { save: { ability: save("dex") } } }]], [["isHit"]]],
  ["scorn", [["isMissed"], ["isMissed", "rsak"]], [["isHit"]]], ["shrugCrit", [["isHit", "mwak", { flow: { isCritical: true } }]], [["isHit"]]], ["deflectSpell", [["isDamaged", "rsak"]], [["isDamaged"]]], ["mimicGrip", [["isHit", "mwak", { item: { system: { type: { value: "natural" } } } }]], [["isHit"]]],
  ["clearMind", [["isSave", "save", { item: { type: "spell", system: { school: "enc" } } }]], [["isSave", "save", { item: { type: "spell", system: { school: "evo" } } }]]], ["stormRetort", [["isHit"]], [["isHit", "mwak", { flow: { actor: { system: { details: { type: { value: "humanoid" } } } } } }]]],
  ["hellishRebuke", [["isDamaged"]], [["isHit"]]], ["shield", [["isHit"]], [["isMissed"]]], ["swap", [], [["isHit"]]]
]) { for (const a of yes) assert.equal(says(id, ...a), true, `${id} sí: ${JSON.stringify(a)}`); for (const a of no) assert.equal(says(id, ...a), false, `${id} no: ${JSON.stringify(a)}`); }
// Lo que se pedía: con un golpe corriente a quien llevara todo, salen las que vienen a cuento y no la lista entera.
const offered = reactions.filter(([, w]) => ask(w, blow("isHit"))).length; assert.ok(offered < reactions.length / 2, `${offered} de ${reactions.length}`);

// 3. Objetos nuevos, mejoras y lo que ya estaba. Nunca sobre lo que puso alguien, ni sin Midi-QOL.
const acts = (o) => Object.values(o.system.activities);
const live = (data, id = "i1") => { const it = { ...structuredClone(data), id, updates: 0 }; it.updateSource = (p) => { for (const [k, v] of Object.entries(p)) setP(it, k, v); }; it.update = async (p) => { it.updates++; it.updateSource(p); }; return it; };
const shield = B.buildItem(CATALOG.find(e => e.id === "nyb-protective-shield")), sword = B.buildItem(CATALOG.find(e => [...(e.props ?? [])].includes("aaDefending")));
{
  const it = live(shield); await fire("preCreateItem", it); assert.ok(acts(it).filter(a => a.activation.type === "reaction").every(a => a.useConditionText === "false"));
  const changes = { system: { activities: { aaBlock000000000: { _id: "aaBlock000000000", type: "utility", activation: { type: "reaction" } }, aaRuneAct0000000: { _id: "aaRuneAct0000000", type: "utility", activation: { type: "reaction" } } } }, flags: { [M]: { runestone: { key: "elementalShield", choice: "cold" } } } };
  await fire("preUpdateItem", live(shield), changes); assert.match(changes.system.activities.aaBlock000000000.useConditionText, /isHit/); assert.match(changes.system.activities.aaRuneAct0000000.useConditionText, /damageTypes\?\.cold\)/);
  const uses = { system: { activities: { aaBlock000000000: { uses: { spent: 1 } } } } }; await fire("preUpdateItem", live(shield), uses); assert.deepEqual(uses.system.activities.aaBlock000000000, { uses: { spent: 1 } }, "gastar un uso no toca nada más");
  const old = live(sword, "s"), mine = live(shield, "m"); acts(old).find(a => a._id === "aaDefending00000").roll = { formula: "1d4" }; for (const a of acts(mine)) if (a.activation.type === "reaction") a.useConditionText = "true";
  const actor = { items: [old, mine], async updateEmbeddedDocuments(_t, ups) { for (const u of ups) await this.items.find(i => i.id === u._id).update(Object.fromEntries(Object.entries(u).filter(([k]) => k !== "_id"))); } };
  game.actors = [actor]; assert.equal(await R.stampReactions(), 1); const d = acts(old).find(a => a._id === "aaDefending00000"); assert.match(d.useConditionText, /isHit/); assert.equal(d.roll.formula, ""); assert.equal(mine.updates, 0, "lo que puso el DJ se queda"); assert.equal(await R.stampReactions(), 0, "una vez");
  midi = false; const off = live(shield); await fire("preCreateItem", off); assert.ok(acts(off).every(a => !a.useConditionText)); game.actors = [{ items: [live(sword)], updateEmbeddedDocuments: () => assert.fail() }]; assert.equal(await R.stampReactions(), 0); midi = true; game.actors = [];
}
{
  const it = live({ name: "Hacha", flags: {}, system: { activities: { aaBloodied000000: { _id: "aaBloodied000000", type: "heal", name: "AA.Build.Act.aaBloodied" }, aaDeflect0000000: { _id: "aaDeflect0000000", type: "utility", name: "Mi parada" } } } }); game.items = [it];
  assert.equal(await migrateForgeActs(), 1); assert.deepEqual([it.system.activities.aaBloodied000000.healing.number, it.system.activities.aaDeflect0000000.name], [2, "Mi parada"]); assert.doesNotMatch(it.system.activities.aaBloodied000000.name, /^AA\./); assert.equal(await migrateForgeActs(), 0); game.items = [];
}
// 4. Lo que hacen al usarlas.
{
  const fx = []; let n = 0; const actor = { uuid: "Actor.a", system: { attributes: { prof: 4, exhaustion: 0 }, details: { level: 7 }, abilities: { con: { mod: 2 } } }, effects: fx, createEmbeddedDocuments: async (_t, list) => list.map(d => { const e = { ...d, id: `e${++n}` }; fx.push(e); return e; }), deleteEmbeddedDocuments: async (_t, ids) => { for (const id of ids) fx.splice(fx.findIndex(e => e.id === id), 1); }, update: async (p) => { for (const [k, v] of Object.entries(p)) setP(actor, k, v); } };
  const use = async (id, flags = {}) => { fx.length = 0; await fire("dnd5e.postUseActivity", { id, item: { name: "Pieza", img: "x", uuid: "Item.x", flags: { [M]: flags }, system: { activities: new Map([[id, { name: "Usar" }]]) }, actor } }); return fx[0]; }, did = async (...a) => (await use(...a)).changes.map(c => `${c.key}=${c.value}`);
  assert.deepEqual(await did("aaArcDefAtk00000"), ["system.traits.dr.value=ALL"]); assert.deepEqual(fx[0].flags.dae.specialDuration, ["isDamaged", "turnStart"]); assert.deepEqual(await did("aaDefending00000"), ["system.attributes.ac.bonus=3"]); assert.deepEqual(await did("aaDeflect0000000"), ["system.traits.dm.amount.ALL=-7"], "1d4 + 4");
  assert.deepEqual(await did("aaDlarunRes00000"), ["system.traits.dr.value=fire"]); assert.equal((await did("aaSoulboundRes00")).length, 3);
  // El elemento es el del golpe; si nadie lo ha apuntado, pregunta.
  assert.deepEqual(await did("aaArcDefElm00000"), ["system.traits.dr.value=thunder"]); assert.equal(asked.length, 1);
  await fire("midi-qol.ReactionFilter", [{ actor }], { workflowOptions: { damageDetail: [{ type: "slashing", value: 8 }, { type: "cold", value: 5 }, { type: "fire", value: 0 }] } }, "reactiondamage"); assert.deepEqual(await did("aaArcDefElm00000"), ["system.traits.dr.value=cold"]); assert.deepEqual(await did("aaBracing0000000", { props: { aaBracing: 2 } }), ["system.traits.di.value=cold"]); assert.equal(asked.length, 1);
  // La runa del escudo elemental: 2 × nivel + CON, y cansa. Lo de «ese turno» acaba al pasar el turno.
  assert.deepEqual(await did("aaRuneAct0000000", { runestone: { key: "elementalShield", choice: "acid" } }), ["system.traits.dm.amount.acid=-16"]); assert.equal(actor.system.attributes.exhaustion, 1); assert.match((await did("aaRuneAct0000000", { runestone: { key: "arrowCatcher" } }))[0], /grants\.attack\.disadvantage=actionType\.rwak/);
  await use("aaArcReact000000"); await use("aaArcReact000000"); assert.equal(fx.length, 1); fx.push({ id: "otro", flags: {} }); await fire("combatTurnChange", { combatants: [{ actor }] }); assert.deepEqual(fx.map(e => e.id), ["otro"]);
  fx.length = 0; await fire("dnd5e.postUseActivity", { id: "aaGuard000000000", item: { flags: {}, actor } }); assert.equal(fx.length, 0);
}
console.log("REACTIONS_OK");
