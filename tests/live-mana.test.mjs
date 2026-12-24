// 2.7.57: ventana de las pociones de maná, Munición viva del cañón, munición de asedio y silbatos de Arcanis según el libro,
// objetos que ganan su botón y fichas en inglés con sus listas.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const lang = (l) => JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8"));
const es = lang("es"), en = lang("en");
const at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const hooks = new Map(), chat = [], asked = [], uuids = new Map(), warned = [];
let L = es, answer = null;
const plain = (x) => x && typeof x === "object" && !Array.isArray(x), merge = (a, b) => Object.entries(b ?? {}).reduce((o, [k, v]) => ({ ...o, [k]: plain(v) && plain(o[k]) ? merge(o[k], v) : v }), { ...a });
Object.assign(globalThis, {
  Hooks: { on: (n, f) => { hooks.set(n, [...(hooks.get(n) ?? []), f]); }, once() {}, callAll() {} },
  CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, creatureTypes: {}, weaponTypeMap: {}, conditionTypes: {} } },
  ChatMessage: { create: async (d) => { const m = { id: `m${chat.length}`, ...d, update: async (u) => { for (const [k, v] of Object.entries(u)) { const ks = k.split("."); let o = m; for (const x of ks.slice(0, -1)) o = o[x] ??= {}; o[ks.at(-1)] = v; } } }; chat.push(m); return m; } },
  ui: { notifications: { warn: (t) => warned.push(t), info() {}, error() {} } },
  Roll: class { constructor(f) { this.formula = f; } async evaluate() { this.total = 9; return this; } },
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id", mergeObject: merge },
    applications: { api: { ApplicationV2: class {}, DialogV2: { wait: async (o) => { asked.push(o.window.title); return answer; } }, HandlebarsApplicationMixin: (B) => B } } },
  fromUuidSync: (u) => uuids.get(u) ?? null, fromUuid: async (u) => uuids.get(u) ?? null
});
const gm = { id: "gm", isGM: true, isActiveGM: true, targets: new Set() };
globalThis.game = { release: { generation: 14 }, user: gm, users: { activeGM: gm }, socket: { on() {}, emit() {} }, settings: { get: () => false }, combat: null, actors: [], items: [], messages: { get: (id) => chat.find(m => m.id === id) },
  i18n: { get lang() { return L === es ? "es" : "en"; }, localize: (k) => at(L, k) ?? k, has: (k) => at(L, k) !== undefined, format: (k, d = {}) => String(at(L, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } };

const { GEAR } = await imp("data/gear.mjs"), { CATALOG } = await imp("data/catalog.mjs");
const { buildGear, buildItem, formatRichBody, stableId, LIVE_AMMO } = await imp("build.mjs");
const { registerCards, onCardAction, resolveContest } = await imp("engine/cards.mjs");
const brews = await imp("engine/brews.mjs"), live = await imp("engine/live-ammo.mjs");
registerCards(); brews.registerBrews(); live.registerLiveAmmo();
const entry = (id) => { const e = GEAR.find(x => x.id === id) ?? CATALOG.find(x => x.id === id); assert(e, id); return e; };
const make = (id) => (GEAR.some(x => x.id === id) ? buildGear : buildItem)(entry(id));
const set = (doc) => async (u) => { for (const [k, v] of Object.entries(u)) { const ks = k.split("."); let o = doc; for (const x of ks.slice(0, -1)) o = o[x] ??= {}; o[ks.at(-1)] = v; } return doc; };
let n = 0;
const person = (name, extra = {}) => {
  const a = { documentName: "Actor", id: `a${++n}`, uuid: `Actor.a${n}`, name, isOwner: true, flags: {}, items: [], status: {}, hurt: [], skill: 12, system: { traits: { size: "med" }, attributes: {}, spells: {} }, ...extra };
  a.update = set(a); a.setFlag = async (m, k, v) => { (a.flags[m] ??= {})[k] = v; }; a.unsetFlag = async (m, k) => { delete a.flags[m][k]; };
  a.toggleStatusEffect = async (s, { active }) => { a.status[s] = active; }; a.applyDamage = async (d) => a.hurt.push(...d);
  a.rollSkill = async () => [{ total: a.skill }];
  uuids.set(a.uuid, a); return a;
};
const give = (a, id) => {
  const d = make(id), i = { ...d, id: `i${++n}`, uuid: `${a.uuid}.Item.i${n}`, actor: a, parent: a, isOwner: true };
  i.system.properties = new Set(i.system.properties); i.update = set(i); i.getFlag = (m, k) => i.flags?.[m]?.[k]; i.setFlag = async (m, k, v) => { (i.flags[m] ??= {})[k] = v; };
  a.items.push(i); uuids.set(i.uuid, i); return i;
};
const M = "armas-ampliadas", fire = (h, ...a) => (hooks.get(h) ?? []).map(f => f(...a)), settle = () => new Promise(r => setTimeout(r, 20));

/* ---------- maná: las cuentas ---------- */
const { manaPick, manaSlots, manaUpdate } = await imp("data/mana.mjs");
const spells = () => ({ spell1: { value: 1, max: 4 }, spell2: { value: 3, max: 3 }, spell3: { value: 1, max: 3 }, spell6: { value: 0, max: 1 }, spell0: { value: 0, max: 0 }, pact: { value: 0, max: 2, level: 2 } });
const mage = person("Lidda"); mage.system.spells = spells();
const slots = manaSlots(mage);
assert.deepEqual(slots.map(s => [s.key, s.level, s.spent]), [["spell1", 1, 3], ["pact", 2, 2], ["spell3", 3, 2]], "solo los gastados, hasta nivel 5, con la magia de pacto");
assert.deepEqual(manaPick(slots, 5), { spell3: 1, pact: 1 }); assert.deepEqual(manaPick(slots, 2), { pact: 1 });
assert.deepEqual(manaUpdate(mage, { spell3: 1, spell1: 2 }, 5), { "system.spells.spell1.value": 3, "system.spells.spell3.value": 2 });
assert.equal(manaUpdate(mage, { spell3: 2 }, 5), null, "no se puede pasar de lo que salió"); assert.equal(manaUpdate(mage, {}, 5), null);
assert.deepEqual(manaUpdate(mage, { spell1: 9, spell6: 1 }, 9), { "system.spells.spell1.value": 4 }, "ni más de los gastados ni por encima de nivel 5");

/* ---------- maná: la ventana ---------- */
const { manaDialogHTML, wireManaDialog } = await imp("apps/mana-dialog.mjs");
{
  const html = manaDialogHTML(slots, 5);
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 7); assert.equal((html.match(/ checked/g) ?? []).length, 2, "propone los más altos");
  const boxes = [[1, false], [2, true], [3, true], [3, false]].map(([level, checked]) => ({ checked, disabled: false, dataset: { level: String(level) }, addEventListener(_e, f) { this.go = f; } })), out = {};
  wireManaDialog({ querySelectorAll: () => boxes, querySelector: () => out }, 5);
  assert.deepEqual(boxes.map(b => b.disabled), [true, false, false, true], "repartido todo, lo demás se apaga"); assert.equal(out.textContent, es.AA.Mana.NoneLeft);
  boxes[2].checked = false; boxes[2].go();
  assert.deepEqual(boxes.map(b => b.disabled), [false, false, false, false]); assert.match(out.textContent, /3 niveles/);
}

/* ---------- maná: beberla ---------- */
const potion = give(mage, "mana-potion"), use = { id: "aaGearUse0000000", item: potion, actor: mage, rollFormula: async () => { fire("dnd5e.rollFormula", [{ total: 5 }], { subject: use }); } };
const canDrink = () => !fire("dnd5e.preUseActivity", use).includes(false);
assert(canDrink());
answer = null; fire("dnd5e.postUseActivity", use); await settle();
assert.deepEqual(mage.flags[M].mana, { total: 5, done: false }, "tira sola al beberla y guarda lo que salió"); assert.equal(mage.system.spells.spell3.value, 1, "cerrar la ventana no reparte nada");
answer = { spell3: 1, spell1: 2 }; fire("dnd5e.rollFormula", [{ total: 1 }], { subject: use }); await settle();
assert.deepEqual([mage.system.spells.spell3.value, mage.system.spells.spell1.value], [2, 3], "volver a tirar sigue con el primer resultado");
assert.match(chat.at(-1).content, /2 de nivel 1, 1 de nivel 3/); assert.equal(mage.flags[M].mana.done, true);
assert(!canDrink(), "una por descanso largo"); assert.match(warned.at(-1), /descanso largo/);
const before = JSON.stringify(mage.system.spells); fire("dnd5e.rollFormula", [{ total: 20 }], { subject: use }); await settle(); assert.equal(JSON.stringify(mage.system.spells), before);
fire("dnd5e.restCompleted", mage, { longRest: false }); await settle(); assert(!canDrink());
fire("dnd5e.restCompleted", mage, { longRest: true }); await settle(); assert(canDrink());
mage.system.spells = { spell1: { value: 4, max: 4 } }; assert(!canDrink(), "sin espacios gastados no se malgasta");
assert(!fire("dnd5e.preUseActivity", { item: give(mage, "elixir-health"), actor: mage }).includes(false), "las demás pociones no se tocan");

/* ---------- munición viva ---------- */
const gunner = person("Tordek", { skill: 15 }), goblin = person("Trasgo", { system: { traits: { size: "sm" } } }), ogre = person("Ogro", { system: { traits: { size: "lg" } } });
const cannon = give(gunner, "cannon"), load = { id: LIVE_AMMO, item: cannon, actor: gunner };
assert(LIVE_AMMO.length === 16 && cannon.system.activities[LIVE_AMMO]?.activation.type === "action", "el cañón tiene su botón");
assert(!make("longsword").system.activities[LIVE_AMMO]);
const aim = (a) => { gm.targets = new Set(a ? [{ actor: a }] : []); }, press = async (how) => { answer = how; fire("dnd5e.postUseActivity", load); await settle(); }, inside = () => cannon.flags[M].live;
aim(null); await press("willing"); assert(!inside()); aim(ogre); await press("willing"); assert(!inside(), "un ogro no cabe"); assert.match(warned.at(-1), /demasiado grande/);
aim(gunner); await press("willing"); assert(!inside(), "nadie se carga a sí mismo");
{
  const near = (x, width) => { gunner.getActiveTokens = () => [{ x: 0, y: 0, document: { width } }]; gm.targets = new Set([{ actor: goblin, x, y: 0 }]); };
  near(30, 1); await press("willing"); assert(!inside(), "a 30 pies no"); assert.match(warned.at(-1), /5 pies/);
  near(10, 1); await press("willing"); assert(!inside()); near(10, 2); asked.length = 0; await press(null); assert.equal(asked.length, 1, "un artillero Grande llega"); delete gunner.getActiveTokens;
}
const { llReloadOf } = await imp("engine/guns.mjs");
cannon.flags[M].llReload = 0; aim(goblin); await press("willing");
assert.deepEqual(inside(), { uuid: goblin.uuid, name: "Trasgo", willing: true }); assert.equal(llReloadOf(cannon), 1, "la criatura es la bala");
await press("willing"); assert.match(warned.at(-1), /ya está dentro/);
const shoot = async () => {
  const process = { subject: { item: cannon, actor: gunner }, ammunition: "bala" }, box = { options: { ammunitionOptions: [1, 2] } };
  live.onLivePreAttack(process, box); assert.deepEqual([process.ammunition, box.options.ammunitionOptions], ["", []], "no gasta bala");
  await live.onLiveFired([{ total: 14 }], { subject: { item: cannon, actor: gunner } }); return chat.at(-1);
};
const data = (html, i = 0) => Object.fromEntries([...html.match(/<button[^>]*data-aa-action="aa-live-land"[^>]*>/g)[i].matchAll(/data-(\w+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
let card = await shoot();
assert.equal(inside(), null); assert.match(card.content, /2d6 de daño perforante/); assert.equal(data(card.content, 1).skill, "acr");
await onCardAction(card, "aa-live-land", data(card.content));
assert.deepEqual(goblin.hurt, [{ value: 9, type: "piercing" }]); assert(!goblin.status.prone, "12 contra CD 10: cae de pie");
// A la fuerza: agarre, intento de salir en su turno y daño completo.
await press("forced"); assert.equal(chat.at(-1).flags[M].type, "load"); assert(!inside());
await resolveContest(chat.at(-1).id, "ath"); assert.equal(inside()?.willing, false); assert.equal(goblin.status.grappled, true);
game.combat = { combatant: { actor: goblin }, combatants: [{ actor: goblin }, { actor: gunner }] };
fire("updateCombat", game.combat, { flags: {} }); await settle(); assert.notEqual(chat.at(-1).flags[M].type, "escape", "solo al cambiar de turno");
fire("updateCombat", game.combat, { turn: 1 }); await settle(); assert.equal(chat.at(-1).flags[M].type, "escape");
await resolveContest(chat.at(-1).id, "acr"); assert(inside(), "15 contra 12: sigue dentro"); assert.match(chat.at(-1).content, /no consigue salir/);
fire("updateCombat", game.combat, { round: 2 }); await settle(); goblin.skill = 18; await resolveContest(chat.at(-1).id, "acr");
assert.equal(inside(), null); assert.deepEqual([goblin.status.grappled, goblin.status.prone, llReloadOf(cannon)], [false, true, 0], "se suelta y cae derribado"); assert.match(chat.at(-1).content, /se suelta/);
goblin.skill = 3; goblin.status = {}; await press("forced"); await resolveContest(chat.at(-1).id, "ath"); card = await shoot();
assert.match(card.content, /2d12 de daño/, "a la fuerza sufre el daño del arma"); await onCardAction(card, "aa-live-land", data(card.content));
assert.deepEqual([goblin.status.grappled, goblin.status.prone], [false, true]);
await press("willing"); card = chat.at(-1); await onCardAction(card, "aa-live-out", { item: cannon.uuid }); assert.equal(inside(), null);
assert.equal(await live.onLiveFired([{ total: 9 }], { subject: { item: cannon, actor: gunner } }), null, "vacío, un disparo normal");

/* ---------- Arcanis: munición de asedio y silbatos ---------- */
const { SRD_FORMS, SRD_SPELLS } = await imp("data/srd-refs.mjs"), { MAGIC_GEAR_FX } = await imp("data/magic-gear-fx.mjs");
const strip = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
for (const dict of [es, en]) {
  L = dict;
  for (const e of CATALOG.filter(x => x.id.startsWith("fimr-siege-"))) {
    const d = buildItem(e), text = strip(d.system.description.value);
    for (const a of Object.values(d.system.activities)) {
      if (a.save) assert.match(text, new RegExp(`(CD|DC) ${a.save.dc.formula}`), `${e.id}: la CD del texto`);
      for (const p of a.damage?.parts ?? []) assert(text.includes(`${p.number}d${p.denomination}`), `${e.id}: el daño del texto`);
    }
  }
}
L = es;
for (const [id, dice, type, size] of [["crimson", "11d6", "fire", "20"], ["yellow", "5d10", "piercing", "20"], ["black-crimson", "11d6", "fire", "20"], ["pale-red", "8d6", "fire", "20"]]) {
  const [a] = Object.values(make(`fimr-siege-${id}`).system.activities), p = a.damage.parts[0];
  assert.deepEqual([`${p.number}d${p.denomination}`, p.types[0], a.target.template.type, a.target.template.size], [dice, type, "radius", size], id);
}
for (const [k, rarity, form, count] of [["azure-lizard", "uncommon", "giantLizard", 8], ["bird-omens", "uncommon", "swarmOfRavens", 8], ["glistening-crawlers", "uncommon", "swarmOfInsects", 4], ["silken-spinner", "uncommon", "giantSpider", 2],
  ["blood-wing", "rare", "stirge", 8], ["grim-hounds", "rare", "mastiff", 8], ["iron-eater", "rare", "rustMonster", 4], ["marrow-men", "rare", "zombie", 8]]) {
  const id = `fimr-whistle-${k}`, d = make(id), a = d.system.activities[stableId(`${id}:act:blowWhistle`)];
  assert.deepEqual([d.system.rarity, a?.type, a?.profiles[0].count, a?.profiles[0].uuid.split(".").at(-1)], [rarity, "summon", String(count), SRD_FORMS[form]], id);
  for (const dict of [es, en]) assert(new RegExp(`\\b${count}\\b|${count === 2 ? "dos|two" : count === 4 ? "cuatro|four" : "ocho|eight"}`, "i").test(dict.AA.Gear[id]), `${id}: el texto dice cuántas`);
}

/* ---------- objetos que ganan su botón ---------- */
for (const id of ["ring-communication", "ring-subtlety", "imperial-rod-judgment", "bones-divination", "horn-war", "kroneus-hourglass", "larissas-coin", "stone-bridge", "lord-khidaths-guard", "tiara-white-prophetess", "figurine-brass-monkey", "headdress-osalian"]) {
  const acts = Object.values(make(`fimr-${id}`).system.activities); assert(acts.length, `${id}: con acción`);
  for (const a of acts) if (a.type === "cast") assert(a.spell.uuid, `${id}: conjuro enlazado`);
}
assert.equal(make("fimr-ring-subtlety").system.activities[Object.keys(make("fimr-ring-subtlety").system.activities)[0]].spell.challenge.save, "20");
assert(make("fimr-lord-khidaths-guard").effects.some(e => e.changes.some(c => c.key === "system.attributes.ac.formula" && /15 \+ min/.test(c.value))));
for (const [id, fx] of Object.entries(MAGIC_GEAR_FX)) for (const [spell] of fx.cast ?? []) assert(SRD_SPELLS[spell] || String(spell).startsWith("fimr-"), `${id}: ${spell}`);

/* ---------- textos ---------- */
for (const [l, dict] of Object.entries({ es, en })) for (const t of ["Gear", "ItemDesc", "Special"]) for (const [k, v] of Object.entries(dict.AA[t])) {
  if (typeof v !== "string") continue;
  assert(!/cap[íi]tulo nueve|chapter nine|p[áa]?g\. ?103|sidebar|\s103\)/i.test(v), `${l} ${k}: manda al libro`);
  if (l === "es") assert(!/\d ?ft\b/.test(v), `${k}: «ft» en un texto en español`);
  if (l === "es" && k.startsWith("fimr-") && /\n- /.test(v)) assert(/\n- |\n\| /.test(en.AA[t][k] ?? ""), `${k}: la lista falta en inglés`);
}
for (const dict of [es, en]) for (const e of CATALOG.filter(x => x.kind === "ammo" && !x.baseId)) {
  const t = dict.AA.Special[e.id] ?? dict.AA.ItemDesc[e.id];
  if (typeof t === "string") assert(t.length >= 90, `${e.id}: «${t}» se queda corta`);
}
assert.equal(formatRichBody("Uno:\n\n- **A:** x\n  - uno\n  - dos\n- B").replace(/ class="[^"]*"/g, ""), "<p>Uno:</p><ul><li><strong>A:</strong> x<ul><li>uno</li><li>dos</li></ul></li><li>B</li></ul>");

/* ---------- lo que ya estaba en el mundo ---------- */
{
  const { migrateArcanisActs, migrateMissingActivities } = await imp("migrate.mjs");
  const world = (id, change = () => {}) => {
    const item = { ...structuredClone(make(id)), id, isOwner: true }; change(item);
    item.update = set(item); item.createEmbeddedDocuments = async (_t, l) => { item.effects.push(...l); }; return item;
  };
  const oldAct = (parts) => (d) => { const [k] = Object.keys(d.system.activities); d.system.activities[k].damage.parts = parts; };
  const whistle = world("fimr-whistle-blood-wing", d => { d.system.rarity = "veryRare"; d.system.price.value = 8000; d.system.activities = {}; d.system.uses = { max: "", spent: 0, recovery: [] }; });
  const mine = world("fimr-whistle-blood-wing", d => { d.system.rarity = "legendary"; d.system.price.value = 3; });
  const crimson = world("fimr-siege-crimson", d => { d.name = "Munición de asedio: Carmesí (Muro de fuego)"; oldAct([{ number: 5, denomination: 8, types: ["fire"] }])(d); d.system.description.value = "<p>Vieja.</p>"; });
  const tuned = world("fimr-siege-crimson", d => { d.name = "Bolas de Pepe"; oldAct([{ number: 1, denomination: 4, types: ["fire"] }])(d); });
  const oldCannon = world("cannon", d => { delete d.system.activities[LIVE_AMMO]; });
  const loved = world("arrows", d => { d.system.description.value = "<p>Las talló su abuela.</p>"; });
  game.items = [whistle, mine, crimson, tuned, oldCannon, loved];
  await migrateMissingActivities(); await migrateArcanisActs();
  assert.deepEqual([whistle.system.rarity, whistle.system.price.value, Object.values(whistle.system.activities)[0]?.type], ["rare", 2500, "summon"]);
  assert.deepEqual([mine.system.rarity, mine.system.price.value], ["legendary", 3], "lo del DJ se queda");
  const dice = (i) => { const p = Object.values(i.system.activities)[0].damage.parts[0]; return `${p.number}d${p.denomination}`; };
  assert.deepEqual([crimson.name, dice(crimson)], [make("fimr-siege-crimson").name, "11d6"]); assert.match(crimson.system.description.value, /Panari/);
  assert.deepEqual([tuned.name, dice(tuned)], ["Bolas de Pepe", "1d4"]);
  assert(oldCannon.system.activities[LIVE_AMMO], "los cañones que ya había ganan el botón"); assert.match(loved.system.description.value, /abuela/);
  assert.equal(await migrateArcanisActs(), 0, "la segunda vez no cambia nada");
}
console.log("live-mana: OK");
