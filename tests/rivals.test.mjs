// 2.8.0: rivales bien armados (equipar, devolver lo suyo, tarjeta al caer y saqueo) y buscador de armas por estilo.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const lang = (l) => JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8"));
const es = lang("es"), en = lang("en"), at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const hooks = new Map(), chat = [], uuids = new Map(), infos = [], M = "armas-ampliadas";
let L = es, guns = false, ids = 0;
const plain = (x) => x && typeof x === "object" && !Array.isArray(x), merge = (a, b) => Object.entries(b ?? {}).reduce((o, [k, v]) => ({ ...o, [k]: plain(v) && plain(o[k]) ? merge(o[k], v) : v }), { ...a });
Object.assign(globalThis, {
  Hooks: { on: (n, f) => { hooks.set(n, [...(hooks.get(n) ?? []), f]); }, once() {}, callAll() {} },
  CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" }, weaponProficienciesMap: { simpleM: "sim", simpleR: "sim", martialM: "mar", martialR: "mar" } } },
  ChatMessage: { create: async (d) => { const m = { id: `m${chat.length}`, ...d, update: async () => m }; chat.push(m); return m; }, getSpeaker: () => ({}) },
  ui: { notifications: { warn: (t) => infos.push(t), info: (t) => infos.push(t), error: (t) => infos.push(t) } },
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), randomID: () => `r${++ids}`, mergeObject: merge },
    applications: { api: { ApplicationV2: class { constructor(o = {}) { this.options = o; } render() { this.drawn = (this.drawn ?? 0) + 1; return this; } async close() {} }, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } } },
  fromUuidSync: (u) => uuids.get(u) ?? null
});
const gm = { id: "gm", isGM: true, isActiveGM: true, targets: new Set() }, store = new Map();
globalThis.game = { release: { generation: 14 }, user: gm, users: Object.assign([gm], { activeGM: gm }), socket: { on() {}, emit() {} }, combats: [], actors: [], items: [], modules: { get: () => null }, messages: { get: (id) => chat.find(m => m.id === id) },
  settings: { get: (m, k) => k === "chultFirearms" ? guns : k === "merchants" ? [] : store.get(k), set: async (m, k, v) => { store.set(k, v); } },
  i18n: { get lang() { return L === es ? "es" : "en"; }, localize: (k) => at(L, k) ?? k, has: (k) => at(L, k) !== undefined, format: (k, d = {}) => String(at(L, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } };

const { CATALOG } = await imp("data/catalog.mjs"), { GEAR } = await imp("data/gear.mjs"), { buildItem } = await imp("build.mjs");
const { RIVAL_KITS, RIVAL_AMMO } = await imp("data/rival-kits.mjs");
const R = await imp("engine/rivals.mjs"), { isFirearm, WANTS, WANT_BY_ID, STYLE_GROUPS, allWeapons, rankWeapons, pickStyles, wantsFromText } = await imp("data/weapon-styles.mjs");
const { applyTacticalRebalance } = await imp("data/rebalance.mjs");
const entry = (id) => applyTacticalRebalance(CATALOG.find(e => e.id === id));
const put = (doc, u) => { for (const [k, v] of Object.entries(u)) { const ks = k.split("."); let o = doc; for (const x of ks.slice(0, -1)) o = o[x] ??= {}; o[ks.at(-1)] = v; } };
const toItem = (d, a, keep) => {
  const { _id, ...data } = structuredClone({ ...d, system: { ...d.system, properties: [...(d.system?.properties ?? [])] } }), i = { ...data, id: keep && _id ? _id : `i${++ids}`, actor: a, parent: a };
  i.system.properties = new Set(i.system.properties); i.uuid = `${a.uuid}.Item.${i.id}`;
  i.toObject = () => { const { id, actor: _a, parent: _p, uuid: _u, toObject: _t, ...o } = i; return structuredClone({ ...o, _id: id, system: { ...o.system, properties: [...o.system.properties] } }); };
  return i;
};
const npc = (name, { str = 14, dex = 12, type = "npc", size = "med", hp = 11, items = [], ac = { override: 15, calcs: ["flat"] } } = {}) => {
  const a = { documentName: "Actor", uuid: `Actor.n${++ids}`, name, type, img: "", isOwner: true, flags: {}, items: [], system: { traits: { size, weaponProf: { value: new Set(["sim"]) } }, currency: { pp: 0, gp: 3, ep: 2, sp: 0, cp: 4 }, attributes: { hp: { value: hp }, ac: { ...ac } }, details: {}, abilities: { str: { value: str, mod: Math.floor((str - 10) / 2) }, dex: { value: dex, mod: Math.floor((dex - 10) / 2) } } } };
  Object.defineProperty(a, "_source", { get: () => ({ system: a.system }) });
  a.items.get = (id) => a.items.find(i => i.id === id); Object.defineProperty(a.items, "contents", { get: () => [...a.items] });
  a.createEmbeddedDocuments = async (_t, docs, o = {}) => { const made = docs.map(d => toItem(d, a, o.keepId)); a.items.push(...made); return made; };
  a.deleteEmbeddedDocuments = async (_t, list) => { for (const id of list) a.items.splice(a.items.findIndex(i => i.id === id), 1); return list; };
  a.update = async (u) => { put(a, u); return a; }; a.unsetFlag = async (m, k) => { delete a.flags[m]?.[k]; };
  a.items.push(...items.map(d => toItem(d, a))); uuids.set(a.uuid, a); return a;
};
const shown = (a) => a.items.map(i => i.name).sort(), gear = (a) => a.items.filter(i => i.flags?.[M]?.rivalGear), settle = () => new Promise(r => setTimeout(r, 20));
let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- datos de los papeles ---------- */
for (const [role, kit] of Object.entries(RIVAL_KITS)) {
  for (const id of [...kit.main, ...(kit.side ?? []), ...kit.ranged, ...(kit.guns ?? []), ...kit.armor, ...(kit.shield ?? [])]) { const e = CATALOG.find(x => x.id === id); assert(e, `${role}: ${id}`); assert(!e.rarity || e.rarity === "common", `${id} es corriente`); }
  for (const id of kit.extras) assert(GEAR.some(g => g.id === id), `${role}: ${id}`);
  for (const l of [es, en]) assert(l.AA.Rival.Role[role] && l.AA.Rival.RoleHint[role], `textos de ${role}`);
}
for (const id of Object.values(RIVAL_AMMO)) assert(CATALOG.some(e => e.id === id), id);

/* ---------- qué le toca ---------- */
for (const role of Object.keys(RIVAL_KITS)) for (let i = 0; i < 40; i++) {
  const plan = await R.planRival(role, { traits: { str: 2, dex: 1, strScore: 13, small: role === "batiri" }, rng }), of = (s) => plan.filter(p => p.slot === s).map(p => p.data);
  const [main] = of("main"), [second] = of("second"), [armor] = of("armor"), [shield] = of("shield");
  assert(main, `${role} lleva arma`); assert(!(shield && main.system.properties.includes("two")), `${role}: escudo con un arma a dos manos`);
  if (role === "batiri") assert(!main.system.properties.includes("hvy"));
  if (armor && RIVAL_KITS[role].armor.some(id => !(Number(buildItem(entry(id)).system.strength) > 13))) assert(!(Number(armor.system.strength) > 13), `${role}: ${armor.name} pide más Fuerza`);
  if (second?.system.properties.includes("amm") && of("ammo").length) assert(of("ammo")[0].system.quantity >= 10);
  assert(!plan.some(p => isFirearm(CATALOG.find(e => e.id === p.data.flags[M].id) ?? { props: new Set(), id: "" })), "sin pólvora si la mesa no la usa");
}
guns = true;
{ let shot = 0; for (let i = 0; i < 60; i++) shot += (await R.planRival("pirate", { rng })).some(p => p.slot === "second" && RIVAL_KITS.pirate.guns.includes(p.data.flags[M].id)); assert(shot > 0, "con pólvora, algún pirata lleva pistola"); }
guns = false;
{ // Elige según la ficha: el ágil, armas de Destreza; el fuerte, no.
  const mean = async (t) => { let n = 0; for (let i = 0; i < 80; i++) n += (await R.planRival("assassin", { traits: t, rng })).find(p => p.slot === "main").data.system.properties.some(p => ["fin", "aaAgile"].includes(p)); return n; };
  assert(await mean({ str: -1, dex: 4 }) >= await mean({ str: 4, dex: -1 }));
}
{ const plain = await R.planRival("knight", { rng }), vet = await R.planRival("knight", { quality: "veteran", rng }), boss = await R.planRival("knight", { quality: "chief", rng }), f = (p) => p.find(x => x.slot === "main").data.flags[M];
  assert(!f(plain).material && !f(plain).brands?.length); assert(f(vet).material || f(vet).masterwork, "veterano: material especial u obra maestra"); assert(f(boss).brands?.length && f(boss).lore, "jefe: Marca y leyenda"); }

/* ---------- equipar y devolver ---------- */
const bite = { name: "Mordisco", type: "weapon", system: { type: { value: "natural" }, quantity: 1 } }, relic = { name: "Reliquia", type: "weapon", system: { type: { value: "martialM" }, rarity: "rare", properties: ["mgc"], quantity: 1 } };
const spear = { name: "Spear", type: "weapon", system: { type: { value: "simpleM" }, quantity: 1 } }, mail = { name: "Chain Shirt", type: "equipment", system: { type: { value: "medium" }, equipped: true, quantity: 1 } }, trait = { name: "Multiattack", type: "feat", system: {} };
{
  const a = npc("Guard", { items: [bite, relic, spear, mail, trait] }), own = shown(a), spearId = a.items.find(i => i.name === "Spear").id;
  await R.armRival(a, "guard", { rng });
  assert(!shown(a).includes("Spear"), "su lanza se guarda"); for (const n of ["Mordisco", "Reliquia", "Chain Shirt", "Multiattack"]) assert(shown(a).includes(n), `${n} se queda`);
  const main = gear(a).find(i => i.type === "weapon"); assert(main.system.equipped && main.system.proficient === 1);
  assert.equal(a.system.attributes.ac.override, 15, "conserva la CA del perfil"); assert(gear(a).filter(i => i.type === "equipment").every(i => !i.system.equipped), "la armadura va como botín");
  assert(a.system.currency.gp > 3);
  await R.armRival(a, "pirate", { rng }); assert.equal(a.flags[M].rival.role, "pirate"); assert.equal(a.flags[M].rival.stowed.length, 1, "volver a equipar no guarda lo repartido");
  assert.equal(await R.disarmRival(a), true); assert.deepEqual(shown(a), own); assert(a.items.get(spearId), "con su mismo id"); assert.equal(a.system.currency.gp, 3); assert.equal(a.flags[M].rival, undefined);
  assert.equal(await R.disarmRival(a), false);
  await R.armRival(a, "guard", { useArmor: true, coins: false, rng });
  assert.equal(a.system.attributes.ac.override, null); assert.deepEqual(a.system.attributes.ac.calcs, ["unarmored", "armored"]); assert(!shown(a).includes("Chain Shirt")); assert(gear(a).some(i => i.type === "equipment" && i.system.equipped)); assert.equal(a.system.currency.gp, 3);
  await R.disarmRival(a); assert.equal(a.system.attributes.ac.override, 15); assert.deepEqual(a.system.attributes.ac.calcs, ["flat"]); assert.deepEqual(shown(a), own);
  assert.equal(await R.armRival(npc("Kaelen", { type: "character" }), "guard"), null, "nunca a un personaje");
}

/* ---------- al caer ---------- */
R.registerRivals();
const fire = (h, ...x) => (hooks.get(h) ?? []).forEach(f => f(...x));
const { onCardAction } = await imp("engine/cards.mjs"), { LootCreatorApp } = await imp("apps/loot-app.mjs");
{
  const a = npc("Pirata", { hp: 0, items: [bite, relic] }), b = npc("Goblin", { hp: 0 }), c = npc("Vivo"), d = npc("Oso", { hp: 0, items: [bite] });
  for (const x of [a, b, c]) await R.armRival(x, x === b ? "batiri" : "pirate", { rng });
  fire("dnd5e.damageActor", c, { hp: -3 }); fire("dnd5e.damageActor", d, { hp: -9 }); fire("dnd5e.damageActor", a, { hp: 0, temp: -4 }); await settle(); assert.equal(chat.length, 0, "ni el vivo, ni quien no se equipó, ni un golpe a los PG temporales");
  const fight = { started: true, combatants: [a, a, b, c, d].map(actor => ({ actor })) }; game.combats = [fight];
  fire("dnd5e.damageActor", a, { hp: -9 }); await settle(); assert.equal(chat.length, 0, "en combate espera al final");
  gm.isActiveGM = false; game.users.activeGM = { id: "otro" }; fire("deleteCombat", fight); await settle(); assert.equal(chat.length, 0, "solo la saca el DJ activo"); gm.isActiveGM = true; game.users.activeGM = gm;
  fire("deleteCombat", fight); await settle(); assert.equal(chat.length, 1); const [card] = chat; assert.deepEqual(card.whisper, ["gm"]); assert.match(card.content, /2 rivales/); assert.match(card.content, /Pirata/); assert.match(card.content, /Goblin/); assert.doesNotMatch(card.content, /Vivo|Oso/);
  const data = { actors: card.content.match(/data-actors="([^"]+)"/)?.[1] }, worth = a.system.currency.gp + b.system.currency.gp, carried = gear(a).length + gear(b).length;
  await onCardAction(card, "aa-rival-loot", data);
  assert.deepEqual(shown(a), ["Mordisco"], "se queda lo natural"); assert.equal(a.system.currency.gp, 0);
  const app = LootCreatorApp._active; assert(app, "abre el Generador"); assert.equal(app.loot.items.length, carried + 1, "también la reliquia"); assert.equal(app.loot.coins.gp, worth); assert.equal(app.loot.coins.sp, 20, "el electro, en plata");
  assert(app.loot.items.every(i => !i.itemData.flags?.[M]?.rivalGear && !i.itemData.system.equipped && i.itemData.system.proficient !== 1), "sin marcas de su dueño"); assert(app.loot.items.every(i => i.name && i.quantity >= 1 && Number.isFinite(i.priceGp)));
  assert.equal(JSON.stringify([...store.values()]).includes("Pirata"), true, "queda en el historial");
  await onCardAction(card, "aa-rival-loot", data); assert.match(infos.at(-1), /Ya se ha recogido/); assert.equal(await R.onRivalHurt(a), null, "ya saqueado: sin otra tarjeta");
  game.combats = []; const e = npc("Solo", { hp: 0 }); await R.armRival(e, "bandit", { rng }); fire("dnd5e.damageActor", e, { hp: -5 }); await settle(); assert.equal(chat.length, 2, "fuera de combate, en el momento"); assert.match(chat[1].content, /1 rival</);
  gm.isGM = false; await assert.rejects(async () => R.rivalLootAction(card, data)); gm.isGM = true;
}

/* ---------- ventana de rivales ---------- */
const { RivalsApp, suggestRole } = await imp("apps/rivals-app.mjs");
for (const [n, r] of [["Batiri Warrior", "batiri"], ["Yuan-ti Pureblood", "yuanti"], ["Bandit Captain", "bandit"], ["Capitán pirata", "pirate"], ["Guard Captain", "guard"], ["Homunculus", "guard"], ["Half-Ogre", "brute"], ["Archmage", "mage"], ["Archimago", "mage"], ["Cult Fanatic", "cultist"], ["Guard", "guard"], ["Gladiator", "gladiator"], ["Scout", "hunter"], ["Orc", "brute"], ["Mage", "mage"], ["Matón", "bandit"], ["Damage Sponge", "guard"], ["Tribal Warrior", "chultan"], ["", "guard"]]) assert.equal(suggestRole(n), r, n);
{
  const a = npc("Batiri", { size: "sm" }), b = npc("Knight <b>"), app = new RivalsApp({ actors: [a, b] });
  assert.equal(await app.arm(), 2); assert.equal(a.flags[M].rival.role, "batiri"); assert.equal(b.flags[M].rival.role, "knight");
  const html = await app._renderHTML(); assert.doesNotMatch(html, /<b>|AA\.|undefined/); assert.equal((html.match(/data-action="undoRival"/g) ?? []).length, 2); assert.equal((html.match(/data-action="pickRole"/g) ?? []).length, 15);
  await app.undo(a.uuid); assert.equal(a.flags[M].rival, undefined); L = en; assert.doesNotMatch(await app._renderHTML(), /AA\.|undefined/); L = es;
  gm.isGM = false; assert.match(await app._renderHTML(), /DJ/); assert.equal(await app.arm(), 0); gm.isGM = true;
}

/* ---------- buscador: entender la frase ---------- */
for (const [t, want] of [["quiero algo a una mano, con alcance y que derribe", ["oneHand", "reach", "trip"]], ["Something one-handed, with reach, that trips", ["oneHand", "reach", "trip"]], ["un arco", ["bow"]], ["una ballesta", ["crossbow"]], ["a dos manos y contundente", ["twoHands", "bludgeoning"]], ["", []], ["buenos días", []]]) assert.deepEqual([...wantsFromText(t)].sort(), [...want].sort(), t);
for (const w of WANTS) { for (const l of [es, en]) assert(l.AA.Style.Want[w.id], w.id); assert(allWeapons().some(x => !x.rarity && w.test(x)), `hay armas corrientes para «${w.id}»`); for (const no of w.not ?? []) assert(WANT_BY_ID[no], `${w.id} excluye ${no}`); }
for (const g of STYLE_GROUPS) for (const l of [es, en]) assert(l.AA.Style.Group[g.id], g.id);
for (const l of [es, en]) { L = l; const ids = wantsFromText(l.AA.Style.Placeholder); assert.deepEqual([...ids].sort(), ["oneHand", "reach", "trip"], "el ejemplo de la ventana funciona"); } L = es;

/* ---------- buscador: ordenar ---------- */
{
  const all = rankWeapons({ wants: ["oneHand", "trip"] }), top = pickStyles(all);
  assert.equal(top.length, 3); assert(top.every(r => !r.lacks.length)); assert(all.every((r, i) => !i || r.has.length <= all[i - 1].has.length), "primero, quien más cumple");
  assert(all.every(r => !r.weapon.rarity || r.weapon.rarity === "common"), "sin mágicas"); assert(rankWeapons({ wants: ["sword"], magic: true }).length > rankWeapons({ wants: ["sword"] }).length);
  assert(rankWeapons({ wants: ["ranged"], firearms: false }).every(r => !isFirearm(r.weapon))); assert(rankWeapons({ wants: ["firearm"], firearms: false }).length, "si se piden, salen");
  assert(rankWeapons({ wants: ["sword"], budget: 15 }).every(r => r.price <= 15)); assert(rankWeapons({ wants: ["melee"], mods: { small: true } }).every(r => !r.weapon.props.has("hvy")));
  const next = pickStyles(all, 3, top.map(r => r.weapon.id)); assert(!next.some(r => top.some(t => t.weapon.id === r.weapon.id)));
  const agile = pickStyles(rankWeapons({ wants: ["sword", "melee"], mods: { str: -1, dex: 4 } })); assert(agile.every(r => r.mod === 4), "a quien es ágil, armas sutiles");
}

/* ---------- ventana del buscador ---------- */
const S = await imp("apps/style-app.mjs"), Shop = await imp("merchants.mjs");
{
  const a = npc("Kaelen", { type: "character", str: 16 }); a.system.currency = { gp: 20 };
  const app = new S.StyleFinderApp({ actor: a }); assert.match(await app._renderHTML(), /Escribe lo que quieres/);
  app.setText("blablabla"); assert.match(await app._renderHTML(), /No he reconocido/);
  app.setText("algo a una mano, con alcance y que derribe"); let html = await app._renderHTML(); assert.equal((html.match(/class="aa-style-card/g) ?? []).length, 3); assert.doesNotMatch(html, /AA\.|undefined|NaN/);
  assert(app.results().list.every(r => S.canWield(a, r.weapon)), "por defecto, solo lo que sabe usar"); assert(app.results().list.every(r => r.weapon.category.startsWith("simple")));
  app.toggle("twoHands"); assert(!app.wants.includes("oneHand"), "lo contrario se desmarca"); app.toggle("twoHands"); assert(!app.wants.includes("twoHands"));
  app.opts.afford = true; assert(app.results().list.every(r => r.price <= 20)); app.opts.skilled = false; app.opts.afford = false;
  const first = app.results().list.map(r => r.weapon.id); app.page = 1; assert(!app.results().list.some(r => first.includes(r.weapon.id)), "otras tres"); app.page = 0;
  app.open = first[0]; assert.match(await app._renderHTML(), /aa-style-desc/); gm.isGM = false; html = await app._renderHTML(); assert.doesNotMatch(html, /styleGive|name="magic"|data-drag/, "eso es del DJ"); assert.equal(await app.give(first[0]), null); gm.isGM = true;
  const n = a.items.length; await app.give(first[0]); assert.equal(a.items.length, n + 1); await app.toChat(first[0]); assert.match(chat.at(-1).content, /Kaelen/);
  L = en; assert.doesNotMatch(await app._renderHTML(), /AA\.|undefined/); L = es;
  // En una tienda: solo lo del día, a su precio, y al carrito sin pasar de lo que queda.
  const shop = { ...Shop.normalizeMerchant({ id: "m1", name: "Bruenor", settlement: "city", specialty: "weaponsDealer", priceMult: 2 }), dailyStock: [{ id: "handaxe", qty: 1 }, { id: "longsword", qty: 3 }, { id: "battleaxe", qty: 0 }] };
  const s = new S.StyleFinderApp({ actor: a, merchant: shop }); s.opts.skilled = false; s.toggle("axe");
  assert.deepEqual(s.results().list.map(r => r.weapon.id), ["handaxe"]); assert.equal(s.results().list[0].price, Shop.merchantPrice(5, shop)); assert.match(await s._renderHTML(), /styleCart/);
  const { ForgeApp } = await imp("apps/forge-app.mjs"); ForgeApp._active = { merchant: shop, cart: new Map(), render() {} };
  assert.equal(await s.toCart("handaxe"), 1); assert.equal(await s.toCart("handaxe"), null, "solo queda una"); assert.equal(ForgeApp._active.cart.get("handaxe").qty, 1); assert.equal(await s.toCart("maul"), null);
  s.opts.shop = false; assert(s.results().list.length === 3 && !s.results().rows);
  ForgeApp._active = null;
}
{ const controls = []; S.registerStyleFinder(); (await imp("apps/rivals-app.mjs")).registerRivalsApp(); fire("getHeaderControlsActorSheetV2", { document: npc("X") }, controls); assert.deepEqual(controls.map(c => c.action), ["aaRivals"]); controls.length = 0; fire("getHeaderControlsActorSheetV2", { document: npc("Y", { type: "character" }) }, controls); assert.deepEqual(controls.map(c => c.action), ["aaStyle"]);
  const tools = { tokens: { tools: {} } }; fire("getSceneControlButtons", tools); assert(tools.tokens.tools.aaRivals); }

console.log("rivals OK");
