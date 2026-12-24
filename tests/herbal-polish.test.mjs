// 2.11.0: hierbas, drogas y remedios de punta a punta. Lo que se forrajea llega tapado, se identifica, se usa, hace lo que dice
// y se acaba; y nada de eso depende de que esté conectado el DJ ni se aplica una vez por cliente.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const LANG = { es: flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8"))), en: flat(JSON.parse(readFileSync(path.join(ROOT, "lang/en.json"), "utf8"))) };
let lang = "es";
const setPath = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const hooks = {}, warns = [], chat = [];
globalThis.foundry = {
  applications: { api: { ApplicationV2: class { constructor(o = {}) { this.options = o; } render() { return this; } }, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: { escapeHTML: (s) => String(s ?? ""), mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => structuredClone(x), debounce: (f) => f, getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), randomID: () => "x" }
};
globalThis.game = {
  i18n: { get lang() { return lang; }, has: (k) => k in LANG[lang], localize: (k) => LANG[lang][k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), LANG[lang][k] ?? k) },
  settings: { get: (m, k) => (k === "requireHerbIdentification" ? true : undefined), set: async () => {}, register() {}, registerMenu() {} },
  // El caso que fallaba: quien descansa y usa es un jugador, con el DJ conectado en otro ordenador.
  user: { isGM: false, id: "player", targets: new Set() }, modules: { get: (id) => (id === "armas-ampliadas" ? { active: true } : null) }, packs: { get: () => null }, release: { generation: 14 }, time: { worldTime: 0 },
  users: { filter: () => [], activeGM: { id: "gm", isSelf: false } }, actors: []
};
globalThis.ui = { notifications: { info() {}, warn: (t) => warns.push(t) } };
globalThis.Hooks = { on: (k, f) => { (hooks[k] ??= []).push(f); }, once() {}, callAll() {} };
globalThis.CONFIG = { DND5E: { weaponTypeMap: {}, itemProperties: {} } };
globalThis.ChatMessage = { create: async (d) => { chat.push(d); return d; }, getSpeaker: () => ({}) };
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const H = await imp("scripts/herbolario/hamund.mjs"), { registerHerbolarioReady } = await imp("scripts/herbolario/register.mjs"), { HamundApp } = await imp("scripts/herbolario/apps/hamund-app.mjs");
const I = await imp("scripts/engine/intoxication.mjs"), { registerPoisons } = await imp("scripts/engine/poisons.mjs");
const { AD_HERB_ITEMS, ad_herbItemData } = await imp("scripts/herbolario/data/amethyst-dragon-herbalism.mjs"), { AD_NO_USE, adUseOf } = await imp("scripts/herbolario/data/amethyst-dragon-uses.mjs");
const { AD_HERB_EN } = await imp("scripts/herbolario/data/amethyst-dragon-herbalism.en.mjs");
const { AMETHYST_FLORA_HERBS, adFloraItemData } = await imp("scripts/herbolario/data/amethyst-dragon-flora.mjs"), { HAMUND_HERBS, herbItemData } = await imp("scripts/herbolario/data/hamund-herbs.mjs");
const { HERB_EFFECT_SPECS } = await imp("scripts/herbolario/data/hamund-effects.mjs"), { herbalRefreshPatch } = await imp("scripts/herbolario/refresh.mjs");
const { buildGear } = await imp("scripts/build.mjs"), { GEAR } = await imp("scripts/data/gear.mjs"), { migrateHerbal } = await imp("scripts/migrate.mjs");
registerHerbolarioReady(); I.registerIntoxication(); registerPoisons();
const fire = async (k, ...a) => { let ok = true; for (const f of hooks[k] ?? []) if ((await f(...a)) === false) ok = false; await new Promise(r => setTimeout(r, 0)); return ok; };

let nextId = 1;
function mkActor(extra = {}) {
  const a = { id: "a1", uuid: "Actor.a1", documentName: "Actor", name: "Ana", type: "character", isOwner: true, hasPlayerOwner: true, flags: {}, items: [], effects: [], statuses: new Set(),
    system: { skills: { sur: { total: 3 }, nat: { total: 1 } }, attributes: { prof: 2, exhaustion: 0, hp: { value: 20, max: 20 } }, abilities: { wis: { mod: 1 }, int: { mod: 0 } }, currency: { gp: 0, sp: 0, pp: 0 } }, ...extra };
  a.items.get = (id) => a.items.find(i => i.id === id);
  a.getFlag = (m, k) => a.flags[m]?.[k]; a.setFlag = async (m, k, v) => { (a.flags[m] ??= {})[k] = v; }; a.unsetFlag = async (m, k) => { delete a.flags[m]?.[k]; };
  a.update = async (u) => { for (const [k, v] of Object.entries(u)) setPath(a, k, v); };
  a.toggleStatusEffect = async (s) => { a.statuses.add(s); };
  a.deleteEmbeddedDocuments = async (_t, ids, opts = {}) => { for (const id of ids) { const e = a.effects.find(x => x.id === id); a.effects.splice(a.effects.indexOf(e), 1); for (const u of ["player", "gm"]) { const me = game.user.id; game.user.id = u; await fire("deleteActiveEffect", e, opts, "player"); game.user.id = me; } } };
  a.createEmbeddedDocuments = async (t, docs) => docs.map(d => {
    const i = { ...structuredClone(d), id: `i${nextId++}`, actor: a, parent: a };
    if (t === "ActiveEffect") { i.statuses = new Set(d.statuses ?? []); i.update = async (u) => { for (const [k, v] of Object.entries(u)) setPath(i, k, v); }; i.delete = async () => { a.effects.splice(a.effects.indexOf(i), 1); }; a.effects.push(i); return i; }
    i.getFlag = (m, k) => i.flags?.[m]?.[k];
    i.update = async (u) => { for (const [k, v] of Object.entries(u)) setPath(i, k, v); return i; };
    i.delete = async () => { a.items.splice(a.items.indexOf(i), 1); };
    // Como dnd5e: avisa antes, gasta la dosis y avisa después.
    i.use = async (n = 0) => { const act = { ...Object.values(i.system.activities)[n], item: i, actor: a }; if (!(await fire("dnd5e.preUseActivity", act))) return null; await fire("dnd5e.postUseActivity", act); return act; };
    a.items.push(i); return i;
  });
  return a;
}
const rest = (a, long = true) => fire("dnd5e.restCompleted", a, { longRest: long, type: long ? "long" : "short" }, { type: long ? "long" : "short" });
const last = (a) => a.items.at(-1);

// 1. Lo que llega sin identificar no dice qué es en ninguna parte que vea el jugador, y al reconocerlo vuelve todo.
for (const [id, word] of [["pfr_calacazaPoison", /calacaza/i], ["ad_hellPepper", /infierno|hell pepper/i]]) {
  const a = mkActor(); await H.giveHamundHerb(a, id, 1); const it = last(a);
  assert.equal(it.system.unidentified.name, it.name, "la cabecera de la ficha de dnd5e enseña unidentified.name");
  assert.match(it.name, /sin identificar/);
  assert.doesNotMatch(JSON.stringify([it.name, it.system.description, it.system.unidentified, Object.values(it.system.activities).map(x => x.name)]), word);
  assert.equal(await it.use(), null, "sin identificar no se usa");
  await H.identifyHamundHerb(a, it, { force: true });
  assert.match(it.name, word); assert.ok(Object.values(it.system.activities).every(x => x.name), "los botones recuperan su nombre");
  assert.equal(it.system.unidentified.name, ""); assert.ok(await it.use(), "y ya se puede usar");
}

// 2. Todo lo que se come, se bebe o se unta se gasta: hierbas, flora y el libro entero de Amethyst Dragon.
const spends = (d) => d.system.uses?.max && d.system.uses.autoDestroy && Object.values(d.system.activities ?? {}).some(x => x.consumption.targets.some(t => t.type === "itemUses"));
for (const h of AMETHYST_FLORA_HERBS) assert.ok(spends(adFloraItemData(h.id)), `${h.id}: se usaba sin gastarse`);
for (const h of HAMUND_HERBS) assert.equal(herbItemData(h.id).system.uses.autoDestroy, true, `${h.id}: el envase vacío se queda`);
for (const e of AD_HERB_ITEMS.filter(x => x.kind === "consumable")) {
  const d = ad_herbItemData(e, "armas-ampliadas");
  if (AD_NO_USE.includes(e.id)) { assert.equal(d.system.activities, undefined); continue; }
  assert.ok(spends(d), `${e.id}: no se podía usar`);
  // Los números del botón están en el texto, en los dos idiomas.
  const acts = Object.values(d.system.activities), texts = [e.desc, AD_HERB_EN[e.id].desc].map(t => t.replace(/\s/g, ""));
  for (const act of acts) {
    assert.match(act._id, /^[A-Za-z0-9]{16}$/); assert.ok(act.name && !act.name.includes("undefined"));
    const dice = [act.healing?.custom.formula, ...(act.damage?.parts ?? []).map(p => p.custom.formula), act.save?.dc.formula, act.target.template.size].filter(Boolean);
    for (const n of dice) for (const t of texts) assert.ok(t.includes(String(n).replace(/\s/g, "")), `${e.id}: ${n} no está en «${t}»`);
    for (const ef of act.effects) assert.ok(d.effects.some(x => x._id === ef._id), `${e.id}: efecto suelto`);
  }
  assert.ok((d.effects ?? []).every(x => /^[0-9a-f]{16}$/.test(x._id) && x.transfer === false && x.duration.seconds > 0));
}
assert.equal(adUseOf(AD_HERB_ITEMS.find(e => e.id === "ad-lab-rare")), null, "un laboratorio no se bebe");

// 3. Usar una hierba: efecto, hierba activa, y al acabar se apaga una sola vez aunque la vean dos ordenadores.
{
  const a = mkActor();
  const { hmItemData } = await imp("scripts/herbolario/data/herbal-medicine.mjs");
  await a.createEmbeddedDocuments("Item", [hmItemData("hmAllnight", 1)]); await last(a).use();
  assert.equal(a.effects.length, 1); assert.ok(H.activeHerb(a));
  await a.deleteEmbeddedDocuments("ActiveEffect", [a.effects[0].id]);
  assert.equal(a.system.attributes.exhaustion, 1, "un nivel de cansancio, no uno por dueño conectado");
  assert.equal(H.activeHerb(a), null);
}
{ // Si el efecto caduca apagándose (y no borrándose), también.
  const a = mkActor(); const { hmItemData } = await imp("scripts/herbolario/data/herbal-medicine.mjs");
  await a.createEmbeddedDocuments("Item", [hmItemData("hmAllnight", 1)]); await last(a).use();
  const ef = a.effects[0]; ef.disabled = true; await fire("updateActiveEffect", ef, { disabled: true }, {}, "player"); await fire("deleteActiveEffect", ef, {}, "player");
  assert.equal(a.system.attributes.exhaustion, 1); assert.equal(H.activeHerb(a), null);
}
{ // Sin efecto en la ficha dura una hora; el descanso largo la borra: no cuenta para la toxicidad del día siguiente.
  const a = mkActor(), plain = HAMUND_HERBS.find(h => !HERB_EFFECT_SPECS[h.id] && !Object.values(herbItemData(h.id).system.activities).some(x => ["save", "check", "damage"].includes(x.type)));
  await H.giveHamundHerb(a, plain.id, 1, { identified: true }); await last(a).use();
  assert.equal(H.activeHerb(a)?.id, plain.id); game.time.worldTime = 3600; assert.equal(H.activeHerb(a), null); game.time.worldTime = 0;
  assert.ok(H.herbStatus(a).active); await rest(a); assert.equal(H.herbStatus(a).active, null); assert.equal(a.getFlag("armas-ampliadas", "hamundHerbsUsed"), undefined);
}
{ // Lo que se arroja o se da a otro no es haberse tomado una hierba.
  const a = mkActor();
  for (const id of ["boomMaize", "wareratWeed", "pfr_itchingPowder", "pfr_calacazaPoison"]) { await H.giveHamundHerb(a, id, 1, { identified: true }); await last(a).use(); }
  assert.equal(H.herbStatus(a).active, null); assert.equal(H.herbStatus(a).used, 0);
}
const dmg = (id) => Object.values(herbItemData(id).system.activities).flatMap(x => x.damage?.parts ?? []).map(p => p.custom.formula).join();
for (const [id, d] of Object.entries({ pfr_calacazaPoison: "8d6", pfr_dragonsBreathPoison: "3d6", pfr_maragaPoison: "3d6", wareratWeed: "2d4", coarseSplintervine: "1d4", dragonSand: "1d4" })) assert.equal(dmg(id), d, `${id}: el daño del texto, en el botón`);

// 4. El cansancio que alivia una dosis vuelve al acabarse, una sola vez.
{
  const a = mkActor(), brew = AD_HERB_ITEMS.find(e => e.id === "ad-herb-wakefulness"); a.system.attributes.exhaustion = 2;
  await a.createEmbeddedDocuments("Item", [ad_herbItemData(brew, "armas-ampliadas")]); await last(a).use();
  assert.equal(a.system.attributes.exhaustion, 1); await a.deleteEmbeddedDocuments("ActiveEffect", a.effects.map(e => e.id)); assert.equal(a.system.attributes.exhaustion, 2);
  a.system.attributes.exhaustion = 0; await last(a).use(); assert.equal(a.effects.length, 0, "sin cansancio no hay nada que aliviar");
}

// 5. Beber y drogarse: la bebida de Amethyst Dragon saca su tarjeta, y cualquier sustancia puede enganchar.
{
  const a = mkActor(); chat.length = 0;
  await a.createEmbeddedDocuments("Item", [ad_herbItemData(AD_HERB_ITEMS.find(e => e.id === "ad-alc-ale"), "armas-ampliadas")]); await last(a).use();
  assert.equal(chat.length, 1); assert.match(chat[0].content, /data-aa-intox-act="add"/);
  for (const id of ["coca-leaf", "ad-blue-life-elixir", "ad_darkOpalTea"]) { assert.ok(I.substanceOf(id)?.addiction, id); assert.notEqual(I.drugName(id), id); }
  assert.equal(I.substanceOf("no-existe"), null); lang = "en"; assert.equal(I.drugName("ad-blue-life-elixir"), "Blue Life Elixir"); lang = "es";
  // Descansa el jugador en su ordenador: la borrachera baja sin esperar al del DJ.
  await I.setIntoxicationLevel(a, 5); await rest(a, false); assert.equal(I.getIntoxicationState(a).level < 5, true); await rest(a); assert.equal(I.getIntoxicationState(a).level, 0);
  assert.equal(I.isFeyOrElf(mkActor({ system: { details: { race: "Semielfa" } } }), false), true);
  assert.equal(I.isFeyOrElf(mkActor({ system: { details: { type: { value: "feérico" } } } }), false), true);
}
// Lo que hace una droga lo hace se supere o no la salvación contra intoxicarse; el aturdimiento, solo cuando su texto lo dice.
const drug = (id) => { const d = buildGear(GEAR.find(g => g.id === id)); return { d, acts: Object.values(d.system.activities), st: d.effects.filter(e => e.statuses.includes("stunned")).map(e => e._id) }; };
for (const id of ["coca-leaf", "still-storm", "luhix", "black-eye"]) assert.ok(drug(id).acts[0].effects.some(e => e.onSave === true), id);
assert.deepEqual(drug("mandrake-root").st, []);
{ const { acts, st } = drug("luhix"); assert.equal(acts.length, 2); assert.equal(acts[1].save.dc.formula, "15"); assert.deepEqual(acts[1].effects.map(e => e._id), st); assert.ok(!acts[0].effects.some(e => st.includes(e._id))); }

// 6. La ventana: usar es usar (tira y gasta), vale con quien no es del grupo, y todo lo del catálogo se da y se vende.
{
  const a = mkActor({ system: { ...mkActor().system, currency: { gp: 0, sp: 0, pp: 100 } } }), npc = mkActor({ id: "npc", name: "Eku", hasPlayerOwner: false, type: "npc" });
  game.actors = Object.assign([a, npc], { get: (id) => [a, npc].find(x => x.id === id) });
  const app = new HamundApp(); app.actorId = "npc"; assert.equal(app._selectedActor(), a, "sin pedirlo, el grupo"); app.actorId = app.guestId = "npc"; assert.equal(app._selectedActor(), npc, "desde el HUD, quien la abrió");
  app.actorId = "a1"; app.guestId = null;
  let used = 0; await H.giveHamundHerb(a, "fleshwort", 1, { identified: true }); last(a).use = async () => { used++; }; await app._doUse(last(a).id); assert.equal(used, 1);
  assert.equal(a.items.length, 1, "la dosis la gasta dnd5e, no la ventana por su cuenta");
  assert.ok(H.harryPrice("ad_hellPepper") > 0); assert.equal((await H.buyFromHarry(a, "ad_hellPepper")).ok, true, "con platino también se paga");
  app.pickHerbId = "ad_hellPepper"; app._rollSkillDialog = async () => 40; const n = a.items.length; await app._doPick();
  assert.equal(a.items.length === n || H.isHerbIdentified(last(a)), true); assert.equal(H.unidentifiedHerbs(a).length, 0, "la que buscabas sabes cuál es");
  for (const l of ["es", "en"]) { lang = l; for (const tab of ["forage", "use", "apothecary", "medica", "catalog"]) { app.tab = tab; const html = await app._renderHTML(); assert.doesNotMatch(html, /undefined|\[object|NaN|AA\.|EXP\./, `${l} ${tab}`); } } lang = "es";
}
assert.equal(H.hasRipePickings({ items: [{ type: "tool", name: "Útiles de herbolario" }] }), false); assert.equal(H.hasRipePickings({ items: [{ type: "feat", name: "Recolección madura" }] }), true);
{ // Toxicidad con otra aún activa: una tarjeta que lo dice, también desde la ficha.
  const a = mkActor(); a.rollSavingThrow = async () => [{ total: 1 }]; chat.length = 0; for (const id of ["fleshwort", "nofallLeaves"]) { await H.giveHamundHerb(a, id, 1, { identified: true }); await last(a).use(); } assert.equal(chat.length, 1);
  // El veneno dura la hora que dice, no hasta que alguien se acuerde; y lo quita un solo DJ, con lo que venga después.
  const sick = () => a.effects.filter(e => e.statuses.has("poisoned")).length;
  const clock = async (t) => { Object.assign(game.user, { isGM: true, id: "gm" }); game.time.worldTime = t; game.actors = [a]; await fire("updateWorldTime", t); await new Promise(r => setTimeout(r, 300)); Object.assign(game.user, { isGM: false, id: "player" }); };
  assert.equal(sick(), 1); assert.equal(a.effects[0].duration.seconds, 3600); assert.ok(a.getFlag("armas-ampliadas", "hamundPoisonBaseDC"));
  await clock(3599); assert.equal(sick(), 1); await clock(3600); assert.equal(sick(), 0); assert.equal(a.getFlag("armas-ampliadas", "hamundPoisonBaseDC"), undefined);
  await H.poisonFor(a, { baseDC: 10 }); await H.poisonFor(a, { baseDC: 15 }); assert.equal(sick(), 1, "uno, renovado"); assert.equal(a.getFlag("armas-ampliadas", "hamundPoisonBaseDC"), 15); await rest(a, false); assert.equal(sick(), 0, "un descanso corto dura una hora");
  // Lo que lleva su duración de Foundry, igual: el Allnight se acaba y llega el cansancio. Un veneno de otra cosa, ni tocarlo.
  const { hmItemData } = await imp("scripts/herbolario/data/herbal-medicine.mjs");
  await a.createEmbeddedDocuments("Item", [hmItemData("hmAllnight", 1)]); a.rollSavingThrow = async () => [{ total: 30 }]; await last(a).use();
  a.effects.at(-1).duration.remaining = 0; await a.createEmbeddedDocuments("ActiveEffect", [{ name: "Araña", statuses: ["poisoned"], duration: { remaining: 0 }, flags: {} }]);
  await clock(40000); assert.deepEqual(a.effects.map(e => e.name), ["Araña"]); assert.equal(a.system.attributes.exhaustion, 1); game.time.worldTime = 0;
  // Gato de la suerte: con 3 o menos en 1d6, envenenado al acabar (no lo miraba nadie).
  const real = Math.random; Math.random = () => 0; a.effects.length = 0; await a.createEmbeddedDocuments("ActiveEffect", [{ name: "Gato de la suerte", flags: { "armas-ampliadas": { hmLuckyCatOnEnd: true } } }]);
  await a.deleteEmbeddedDocuments("ActiveEffect", [a.effects[0].id]); await new Promise(r => setTimeout(r, 5)); Math.random = real; assert.equal(sick(), 1);
  // Cerrar la ventana de la salvación no es fallarla: se tira sola.
  const asked = []; a.rollSavingThrow = async (c, d) => { asked.push(d.configure); assert.ok(c.target); return d.configure ? null : [{ total: 99 }]; };
  await H.giveHamundHerb(a, "fleshwort", 1, { identified: true }); await last(a).use(); await H.giveHamundHerb(a, "fanana", 1, { identified: true }); chat.length = 0; await last(a).use(); assert.deepEqual(asked.slice(-2), [true, false]); assert.equal(chat.length, 0);
}
{ // Generosidad de la naturaleza: con un 20, otra igual, y se dice.
  const a = mkActor(); a.items.push({ type: "feat", name: "Generosidad de la naturaleza", flags: {} }); chat.length = 0;
  await H.giveHamundHerb(a, "nofallLeaves", 1, { rand: () => 0.5 }); assert.equal(last(a).system.quantity, 1); assert.equal(chat.length, 0);
  await H.giveHamundHerb(a, "nofallLeaves", 1, { rand: () => 0.99 }); assert.equal(last(a).system.quantity, 3); assert.equal(chat.length, 1); assert.doesNotMatch(chat[0].content, /antihundimiento/i, "sin decir cuál es");
}

// 7. Lo que ya estaba en el mundo se pone al día sin tocar nombre ni texto, y a la segunda no hace nada.
{
  const old = ad_herbItemData(AD_HERB_ITEMS.find(e => e.id === "ad-alc-ale"), "armas-ampliadas"); delete old.system.activities; delete old.system.uses; old.name = "Birra de Volo"; old.system.description.value = "Mía";
  const flora = adFloraItemData("ad_hellPepper"); delete flora.system.uses; for (const x of Object.values(flora.system.activities)) delete x.consumption;
  const root = buildGear(GEAR.find(g => g.id === "mandrake-root"));
  const a = mkActor(); await a.createEmbeddedDocuments("Item", [old, flora, root]);
  for (const i of a.items) { i.effects = Object.assign([...(i.effects ?? [])], {}); i.createEmbeddedDocuments = async (_t, d) => { i.effects.push(...d); }; i.updateEmbeddedDocuments = async () => {}; i.deleteEmbeddedDocuments = async (_t, ids) => { i.effects = i.effects.filter(e => !ids.includes(e._id)); }; }
  const { stableId } = await imp("scripts/build.mjs"); a.items[2].effects.push({ _id: stableId("mandrake-root-stun"), statuses: ["stunned"] });
  game.actors = [a]; game.items = []; await migrateHerbal();
  assert.equal(a.items[0].name, "Birra de Volo"); assert.equal(a.items[0].system.description.value, "Mía"); assert.ok(a.items[0].system.activities && a.items[0].system["uses"].max === "1");
  assert.deepEqual(Object.keys(herbalRefreshPatch(a.items[1])), []); assert.ok(!a.items[2].effects.some(e => e.statuses?.includes("stunned")));
}
console.log("herbal-polish OK");
