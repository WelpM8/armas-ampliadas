// 2.7.56: pociones que por fin hacen lo que dicen (efecto, garras, lo que curan y la resaca), objetos de un solo uso con su
// botón, botellas que tiran ataque y daño, y la nota de la Forja en las piezas.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const lang = (l) => JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8"));
const es = lang("es"), en = lang("en");
const at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const hooks = new Map(), chat = [], uuids = new Map();
let L = es;
Object.assign(globalThis, {
  Hooks: { on: (n, f) => { hooks.set(n, [...(hooks.get(n) ?? []), f]); }, once() {}, callAll() {} },
  CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, creatureTypes: {}, weaponTypeMap: {}, conditionTypes: {} } },
  ChatMessage: { create: async (d) => { chat.push(d); return d; } }, ui: { notifications: { warn() {}, info() {}, error() {} } },
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id", mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } } },
  fromUuidSync: (u) => uuids.get(u) ?? null, fromUuid: async (u) => uuids.get(u) ?? null
});
const gm = { id: "gm", isGM: true, isActiveGM: true, targets: new Set() };
globalThis.game = { release: { generation: 14 }, user: gm, users: { activeGM: gm }, socket: { on() {}, emit() {} }, settings: { get: () => false }, combat: null, actors: { find: () => null }, items: [],
  i18n: { get lang() { return L === es ? "es" : "en"; }, localize: (k) => at(L, k) ?? k, has: (k) => at(L, k) !== undefined, format: (k, d = {}) => String(at(L, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } };

const { GEAR } = await imp("data/gear.mjs");
const { BREWS } = await imp("data/brews.mjs");
const { buildGear, stableId } = await imp("build.mjs");
const brews = await imp("engine/brews.mjs");
const { registerCards } = await imp("engine/cards.mjs");
registerCards(); brews.registerBrews();
const gear = (id) => { const e = GEAR.find(x => x.id === id); assert(e, `${id} existe`); return buildGear(e); };
const keys = (d) => d.effects.flatMap(e => e.changes.map(c => c.key));

/* ---------- cada entrada llega a su objeto ---------- */
for (const [id, b] of Object.entries(BREWS)) {
  const d = gear(id), use = d.system.activities.aaGearUse0000000;
  assert(use, `${id}: tiene botón de usar`);
  if (b.secs) {
    const e = d.effects.find(x => x._id === stableId(`${id}-buff`));
    assert.equal(e?.duration.seconds, b.secs, id); assert.equal(e.transfer, false, `${id}: el efecto es de quien la bebe`);
    assert(use.effects.some(x => x._id === e._id), `${id}: el botón pone el efecto`);
    assert.equal(e.flags["armas-ampliadas"].buff, id);
  }
  if (b.roll) assert.equal(use.roll.formula, b.roll, id);
  if (b.after?.status) for (const x of [es, en]) assert(x.AA.Gear.After[b.after.status], b.after.status);
  for (const s of b.cleanse?.statuses ?? []) for (const x of [es, en]) assert(x.AA.Gear.Cure[s], s);
}
assert(keys(gear("fimr-elixir-red-fury")).includes("system.rolls.damage.mwak.bonus"));
assert(keys(gear("fimr-fury-elixir")).filter(k => k === "system.traits.dr.value").length === 3);
assert.deepEqual(gear("ad-vendars-purple-mistake").effects[0].statuses, ["poisoned"]);
const oil = gear("fimr-oil-puissance").system.activities.aaGearUse0000000;
assert.deepEqual([oil.type, oil.healing.types, oil.healing.custom.formula], ["heal", ["temphp"], "10"], "pujanza: 10 PG temporales");
assert.equal(gear("fimr-oil-deflection").system.uses.max, "3", "tres aplicaciones");

/* ---------- objetos de un solo uso ---------- */
const act = (d, id, k) => d.system.activities[stableId(`${id}:act:${k}`)];
for (const [id, sk] of [["hyena", "itm"], ["monkey", "acr"], ["owl", "inv"], ["panther", "ste"], ["rhino", "ath"], ["wolf", "prc"]]) {
  const d = gear(`fimr-fetish-${id}`), a = act(d, `fimr-fetish-${id}`, "callSpirit");
  assert.equal(d.system.uses.autoDestroy, true, `${id}: se deshace al usarlo`); assert.equal(a.activation.type, "bonus");
  assert(d.effects.some(e => !e.transfer && e.changes.some(c => c.key.startsWith(`system.skills.${sk}.roll.mode`))), `${id}: ventaja`);
  assert(d.effects.some(e => e.transfer && e.changes.some(c => c.key === `system.skills.${sk}.bonuses.check`)), `${id}: conserva su +2 puesto`);
}
for (const [id, max] of [["fimr-dust-ephemeral-allies", "3"], ["fimr-dust-mirages", "5"], ["fimr-dust-shrinking-enlargement", "5"], ["fimr-dust-warding", "1"]]) {
  const d = gear(id), [cast] = Object.values(d.system.activities);
  assert.deepEqual([d.system.uses.max, d.system.uses.recovery.length, cast.type, cast.consumption.targets[0].type], [max, 0, "cast", "itemUses"], id);
}
for (const [id, dmg] of [["toh-bottle-acid", "2d6 acid"], ["toh-bottle-fire", "1d4 fire"], ["toh-bomb-handheld", "1d6 fire"], ["ad-jolt-crystal", "2d6 lightning"], ["ad-witchs-frost", "2d6 cold"]]) {
  const a = gear(id).system.activities.aaGearUse0000000, p = a.damage.parts[0];
  assert.deepEqual([a.type, a.attack.type.value, a.damage.includeBase, `${p.number}d${p.denomination} ${p.types[0]}`], ["attack", "ranged", false, dmg], id);
}
const paint = gear("fimr-war-paints-skohir");
assert.equal(Object.keys(paint.system.activities).length, 4, "cuatro pigmentos");
assert(paint.effects.every(e => e.changes.some(c => c.key === "system.attributes.ac.calcs") && e.changes.some(c => c.key === "system.attributes.ac.bonus")), "CA 14 + Destreza");
assert.equal(gear("ad-net").system.activities.aaGearUse0000000.save.dc.calculation, "dex", "la red usa la CD de quien la lanza");
for (const [id, spells] of [["fimr-pipes-madcap-minstrel", 3], ["fimr-orb-vision-greater", 3], ["fimr-orb-vision-lesser", 2], ["fimr-collar-key-submission", 3]])
  assert.equal(Object.values(gear(id).system.activities).filter(a => a.type === "cast").length, spells, id);

/* ---------- garras: cambian el golpe, no lo suman ---------- */
const { betterFist } = await imp("engine/damage.mjs");
assert.deepEqual(betterFist(["1d1", "@mod"], "1d6"), ["1d6", "@mod"]); assert.deepEqual(betterFist(["1", "@mod"], "1d6"), ["1d6", "@mod"]);
assert.deepEqual(betterFist(["1d8", "@mod"], "1d6"), ["1d8", "@mod"], "un monje con mejor dado se queda el suyo");
assert.deepEqual(betterFist(["@mod"], "1d6"), ["1d6", "@mod"]);
const { magicDamage } = await imp("engine/magic-items.mjs");
const fist = { name: "Golpe sin armas", flags: {}, system: { type: { baseItem: "unarmed" } } };
const tiger = { items: [], effects: [{ name: "Tigre", disabled: false, flags: { "armas-ampliadas": { buff: "fimr-holy-tiger-draught" } } }], system: {} };
assert.deepEqual((({ fistDie, fistType }) => [fistDie, fistType])(magicDamage({ item: fist, actor: tiger })), ["1d6", "slashing"]);
tiger.effects[0].disabled = true; assert.equal(magicDamage({ item: fist, actor: tiger }).fistDie, undefined);
assert.equal(magicDamage({ item: { ...fist, name: "Daga", system: { type: { baseItem: "dagger" } } }, actor: { ...tiger, effects: [{ ...tiger.effects[0], disabled: false }] } }).fistDie, undefined, "solo los golpes sin armas");

/* ---------- la honda que conoce un nombre, los aceites y las runas ---------- */
{
  const { magicAttackBonus } = await imp("engine/magic-items.mjs"), { onPreDamage } = await imp("engine/damage.mjs"), { setWet } = await imp("engine/attack.mjs"), { runestoneChanges } = await imp("runestones.mjs");
  const sling = { name: "Honda", flags: { "armas-ampliadas": { id: "fimr-seeking-sling" } }, system: { type: {} } };
  const hidden = (act) => ({ statuses: new Set(["coverHalf"]), effects: act ? [{ disabled: false, flags: { "armas-ampliadas": { act } } }] : [] });
  assert.equal(magicAttackBonus({ item: sling, target: hidden("whisperName") }).reduce((n, b) => n + b.n, 0), 2, "sin media cobertura para quien fue nombrado");
  assert.equal(magicAttackBonus({ item: sling, target: hidden() }).length, 0);
  const gun = (id, baseKey) => { const f = { llOils: [{ id, baseKey, name: "Aceite", appliedWorldTime: 0 }] }; const item = { type: "weapon", name: "Pistola", flags: { "armas-ampliadas": f }, wet: null, getFlag: (_n, k) => f[k], setFlag: async (_n, k, v) => { item.wet = v; }, actor: { items: [], effects: [] }, system: { type: { value: "martialR" }, properties: new Set(["aaMisfire"]), damage: { base: {} } } }; return item; };
  game.time = { worldTime: 10 };
  for (const [key, prop] of [["silversteam", "sil"], ["arcane", "mgc"]]) {
    const item = gun(`ll-oil-${key}`, key), roll = { base: true, parts: ["1d8"], options: { properties: [], types: ["piercing"], type: "piercing" } };
    onPreDamage({ subject: { item, actor: item.actor, damage: { includeBase: true } }, rolls: [roll] });
    assert([...roll.options.properties].includes(prop), `${key}: ${prop}`);
  }
  const dry = gun("ll-oil-supreme-proofing", "supremeProofing"); assert.equal(setWet(dry), false); assert.equal(dry.wet, null, "el sellado supremo protege del agua");
  const plain = gun("ll-oil-silence", "silence"); await setWet(plain); assert.equal(plain.wet, true);
  for (const [k, re] of [["fimr:endurance", /poison[\s\S]*exhaustion/], ["fimr:serenity", /charmed[\s\S]*frightened/]]) { const [c] = runestoneChanges(k); assert.match(c.key, /save\.advantage/); assert.match(String(c.value), re, k); }
}

/* ---------- lo que curan ---------- */
const mkActor = (over = {}) => {
  const a = { uuid: `Actor.${uuids.size}`, name: "Ana", documentName: "Actor", isOwner: true, effects: [], system: { attributes: { exhaustion: 0 } }, ...over };
  a.effects.get = (id) => a.effects.find(e => e.id === id);
  a.deleteEmbeddedDocuments = async (_t, ids) => { for (const id of ids) a.effects.splice(a.effects.findIndex(e => e.id === id), 1); };
  a.update = async (u) => { for (const [k, v] of Object.entries(u)) { const ks = k.split("."); ks.slice(0, -1).reduce((o, x) => o[x], a)[ks.at(-1)] = v; } };
  a.toggleStatusEffect = async (id) => { a.toggled = id; };
  uuids.set(a.uuid, a); return a;
};
const ill = (...st) => st.map((s, i) => ({ id: `e${i}`, disabled: false, statuses: new Set([s]) }));
const drink = (id, actor, range = "self") => brews.onDrink({ item: { name: id, img: "i", flags: { "armas-ampliadas": { id } }, system: { identifier: id }, actor }, actor, range: { units: range } });
{
  const a = mkActor(); a.effects.push(...ill("poisoned", "blinded", "charmed"));
  assert.deepEqual(await drink("elixir-health", a), ["cegado", "envenenado"]); assert.deepEqual(a.effects.map(e => [...e.statuses][0]), ["charmed"], "lo que no cura se queda");
  a.system.attributes.exhaustion = 3; assert.deepEqual(await drink("elixir-health", a), []); assert.equal(a.system.attributes.exhaustion, 3, "el elixir de salud no quita cansancio");
  assert.deepEqual(await drink("potion-vitality", a), ["cansancio"]); assert.equal(a.system.attributes.exhaustion, 0);
  const b = mkActor({ name: "Beto" }); b.effects.push(...ill("unconscious")); gm.targets = new Set([{ actor: b }]);
  assert.deepEqual(await drink("fimr-smelling-salts", a, "touch"), ["inconsciente"]); assert.equal(b.effects.length, 0, "las sales van a quien se marcó");
  b.effects.push(...ill("poisoned")); await drink("elixir-health", a); assert.equal(b.effects.length, 1, "lo que se bebe es para uno mismo"); gm.targets = new Set();
  assert.equal(await drink("fimr-mindfire", a), null);
}

/* ---------- la resaca ---------- */
{
  const a = mkActor(), end = (id, over = {}) => ({ parent: a, name: id, img: "i", disabled: false, flags: { "armas-ampliadas": { buff: id } }, ...over });
  const fire = async (name, ...args) => { for (const f of hooks.get(name) ?? []) f(...args); await new Promise(r => setTimeout(r, 5)); };
  chat.length = 0; await fire("deleteActiveEffect", end("fimr-potion-steely-nerves")); assert.equal(chat.length, 0, "sin resaca no hay tarjeta");
  await fire("deleteActiveEffect", end("fimr-fury-elixir")); assert.equal(chat.length, 1); assert.match(chat[0].content, /aa-brew-after/);
  await fire("updateActiveEffect", end("fimr-fury-elixir"), { disabled: true }); assert.equal(chat.length, 2, "si caduca apagándose, también");
  await fire("deleteActiveEffect", end("fimr-fury-elixir", { disabled: true })); assert.equal(chat.length, 2, "pero una sola vez");
  gm.isActiveGM = false; game.users.activeGM = { id: "otro" }; await fire("deleteActiveEffect", end("fimr-fury-elixir")); assert.equal(chat.length, 2, "solo la saca un cliente"); gm.isActiveGM = true; game.users.activeGM = gm;
  a.system.attributes.exhaustion = 5; await brews.brewAfter(null, { actor: a.uuid, brew: "fimr-fury-elixir" }); await brews.brewAfter(null, { actor: a.uuid, brew: "fimr-mindfire" }); assert.equal(a.system.attributes.exhaustion, 6);
  await brews.brewAfter(null, { actor: a.uuid, brew: "toh-potion-of-infinite-possibilities" }); assert.equal(a.toggled, "stunned");
}

/* ---------- la nota de la Forja, y nada interno en las fichas ---------- */
const { CATALOG } = await imp("data/catalog.mjs");
const { buildItem } = await imp("build.mjs");
const INNER = { es: /m[óo]dulo\b|\bPDF\b|(el|del) libro\b(?! permane|;| en su)|nuestra copia/i, en: /\bmodule\b|\bPDF\b|\b(the|our) (book|copy)\b(?! are|\.| to)/i };
const OK = new Set(["fimr-aros-unforgettable-mark", "fimr-cramors-catalogue"]);
for (const [l, dict] of [["es", es], ["en", en]]) {
  L = dict;
  for (const e of [...CATALOG, ...GEAR]) {
    const html = (CATALOG.includes(e) ? buildItem : buildGear)(e).system.description.value, text = html.replace(/<p class="aa-source">.*?<\/p>/gs, "").replace(/<[^>]+>/g, " ");
    if (!OK.has(e.id)) assert(!INNER[l].test(text), `${l} ${e.id}: ${text.match(new RegExp(`.{0,40}(?:${INNER[l].source}).{0,40}`, "i"))?.[0]}`);
    if (e.kind === "loot" && (e.forUpgrade ?? e.forEnchant) && !/<h4|<h3|aa-item-sub/.test(html)) assert(html.includes(dict.AA.Build.ForgeNote), `${l} ${e.id}: dice qué hace en la Forja`);
    assert(!/AA\.|undefined|\[object/.test(text), `${l} ${e.id}: texto sin traducir`);
  }
}
L = es;
/* Toda arma corriente se presenta con algo más que una frase. */
const { isMagicItem } = await imp("catalog-helpers.mjs").catch(() => ({}));
for (const dict of [es, en]) for (const e of CATALOG.filter(x => x.kind === "weapon" && (!isMagicItem || !isMagicItem(x)) && !x.baseId && !x.rarity)) {
  const t = dict.AA.Special[e.id] ?? dict.AA.ItemDesc[e.id];
  if (typeof t === "string") assert(t.length >= 100, `${e.id}: «${t}» se queda corta`);
}

/* ---------- lo que ya estaba en el mundo ---------- */
{
  const { migrateArcanis, ourText } = await imp("migrate.mjs"), { FIMR_WAS } = await imp("data/fimr-fixes.mjs");
  for (const [id, was] of Object.entries(FIMR_WAS)) { const e = CATALOG.find(x => x.id === id) ?? GEAR.find(x => x.id === id); assert(e, id); assert(was[0] !== (e.rarity ?? "") || was[1] !== (e.attunement === true ? "required" : e.attunement ?? "") || was[2] !== (e.cost?.value ?? e.cost), `${id}: algo cambió`); }
  const world = (id, change = () => {}) => {
    const e = CATALOG.find(x => x.id === id) ?? GEAR.find(x => x.id === id), d = structuredClone((CATALOG.includes(e) ? buildItem : buildGear)(e)); change(d);
    const item = { ...d, id, isOwner: true }, log = [];
    item.log = log;
    item.update = async (x) => { log.push(structuredClone(x)); for (const [k, v] of Object.entries(x)) { const ks = k.split("."), del = ks.at(-1).startsWith("-="); let o = item; for (const y of ks.slice(0, -1)) o = (o[y] ??= {}); if (del) delete o[ks.at(-1).slice(2)]; else if (v?.constructor?.name === "ForcedDeletion") delete o[ks.at(-1)]; else o[ks.at(-1)] = v; } };
    item.createEmbeddedDocuments = async (_t, l) => { item.effects.push(...l); }; item.deleteEmbeddedDocuments = async (_t, ids) => { item.effects = item.effects.filter(x => !ids.includes(x._id)); };
    return item;
  };
  const USE = "aaGearUse0000000", [r0, a0, c0] = FIMR_WAS["fimr-forestbane"];
  const bane = world("fimr-forestbane", d => { d.system.rarity = r0; d.system.attunement = a0; d.system.price.value = c0; });
  const mine = world("fimr-forestbane", d => { d.system.rarity = "artifact"; d.system.attunement = ""; d.system.price.value = 7; });
  const fury = world("fimr-elixir-red-fury", d => { d.effects = []; d.system.activities[USE].effects = []; });
  const acid = world("toh-bottle-acid", d => { d.system.activities[USE] = { _id: USE, type: "utility" }; });
  const cold = world("toh-bottle-cold", d => { d.effects = []; d.system.activities = { [USE]: { _id: USE, type: "utility" } }; d.system.uses = { max: "1", spent: 0, recovery: [], autoDestroy: true }; });
  const deflect = world("fimr-oil-deflection", d => { d.effects = []; d.system.uses = { max: "1", spent: 0, recovery: [], autoDestroy: true }; d.system.activities[USE].effects = []; });
  const wolf = world("fimr-fetish-winter-wolf", d => { d.effects = [{ _id: stableId("fimr-fetish-winter-wolf-passive"), changes: [] }]; });
  const lead = es.AA.ItemDesc.dagger.split(". ")[0];
  const dagger = world("dagger", d => { d.system.description.value = `<div class="aa-item-desc"><p>${lead}.</p><p><em>Ajuste del módulo: hace algo.</em></p></div>`; });
  const loved = world("dagger", d => { d.system.description.value = `<p>${lead}.</p><p>Se la regaló su abuela.</p>`; });
  const kit = world("kit-bleeding", d => { d.system.description.value = "<p>Piedra de afilado con estrías.</p>"; });
  const runed = world("chain-shirt"); const rune = { flags: { "armas-ampliadas": { runestoneKey: "fimr:endurance" } }, changes: [{ key: "system.abilities.con.bonuses.save", value: "2" }] }; rune.update = async (u) => Object.assign(rune, u); runed.effects.push(rune);
  game.items = [bane, mine, fury, acid, cold, deflect, wolf, dagger, loved, kit, runed]; game.actors = [];
  await migrateArcanis();
  const want = gear; const fresh = buildItem(CATALOG.find(x => x.id === "fimr-forestbane"));
  assert.deepEqual([bane.system.rarity, bane.system.attunement, bane.system.price.value], [fresh.system.rarity, fresh.system.attunement, fresh.system.price.value]);
  assert.deepEqual([mine.system.rarity, mine.system.price.value], ["artifact", 7], "lo que puso el DJ se queda");
  assert(fury.effects.length === 1 && fury.system.activities[USE].effects[0]._id === fury.effects[0]._id, "la poción gana su efecto");
  assert.equal(acid.system.activities[USE].type, "attack"); assert(acid.log.length >= 2 && !Object.values(acid.log[0]).some(v => v?.type === "attack"), "primero se borra la acción vieja");
  assert.deepEqual(Object.keys(cold.system.activities).sort(), Object.keys(want("toh-bottle-cold").system.activities).sort());
  assert(deflect.system.uses.max === "3" && deflect.effects.length === 1);
  assert(wolf.effects.length === 1 && wolf.effects[0]._id === stableId("fimr-fetish-winter-wolf:passive"));
  assert.match(dagger.system.description.value, /salir vivo de un callejón/); assert(!/Ajuste del módulo/.test(dagger.system.description.value));
  assert.match(loved.system.description.value, /abuela/); assert(!/callejón/.test(loved.system.description.value), "un texto retocado no se pisa");
  assert.match(kit.system.description.value, /En la Forja/);
  assert.match(rune.changes[0].key, /advantage/);
  assert(ourText("<p>Una.</p>", "<p>Una. Dos.</p>") && !ourText("<p>Una. Tres.</p>", "<p>Una. Dos.</p>"));
  const snap = () => JSON.stringify(game.items.map(i => [i.system, i.effects, i.log.length])), before = snap();
  assert.equal(await migrateArcanis(), 0, "la segunda vez no cambia nada"); assert.equal(snap(), before);
}
console.log("brews: OK");
