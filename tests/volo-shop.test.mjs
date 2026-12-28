/** 2.16.0: la Tienda Patentada de Volo, los nombres en inglés y las carpetas de los compendios. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const L = Object.fromEntries(["es", "en"].map(l => [l, JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8"))]));
const at = (o, k) => k.split(".").reduce((x, p) => x?.[p], o), mods = new Map(), store = {};
const fmt = (k, d = {}) => String(at(L[game.i18n.lang], k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m);
Object.assign(globalThis, {
  Hooks: { on() {}, once() {}, callAll() {} }, CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, creatureTypes: {} } },
  foundry: { utils: { deepClone: structuredClone, escapeHTML: (s) => String(s ?? ""), randomID: () => `r${Math.random()}`, mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  ui: { notifications: { warn() {}, info() {}, error() {} } },
  game: { release: { generation: 14 }, user: { isGM: true, id: "gm" }, users: { contents: [], activeGM: null }, actors: { contents: [] }, socket: { on() {}, emit() {} }, settings: { get: (_m, k) => store[k], set: async (_m, k, v) => { store[k] = v; } }, modules: { get: (id) => mods.get(id) ?? null }, i18n: { lang: "en", localize: fmt, format: fmt, has: (k) => at(L.en, k) !== undefined } }
});
const M = await imp("merchants.mjs"), V = await imp("data/volo-goods.mjs"), { GEAR } = await imp("data/gear.mjs"), B = await imp("build.mjs"), { englishName } = await imp("names.mjs"), Loot = await imp("loot.mjs"), { ITEM_ICONS } = await imp("data/icons.mjs"), { MAGIC_GEAR_FX } = await imp("data/magic-gear-fx.mjs");

// 1. Doce curiosidades suyas, con ficha en los dos idiomas, icono y algo que hacer; y lo del escaparate existe.
assert.equal(V.VOLO_GOODS.length, 12);
const nums = (t) => (t.match(/\d+(?:d\d+)?/g) ?? []).join(" ");
for (const g of V.VOLO_GOODS) {
  const [es, en] = ["es", "en"].map(l => L[l].AA.Gear[g.id]); assert.ok(es && en, g.id); assert.ok(ITEM_ICONS[g.id], g.id);
  assert.equal(nums(es), nums(en), `${g.id}: las mismas cifras`); assert.match(es, /Volo\./); assert.doesNotMatch(es + en, /m[oó]dulo|module|ventana|Foundry|vosotros|Maldici[oó]n:|Curse:/i, g.id);
  const def = MAGIC_GEAR_FX[g.id], item = B.buildGear(g); assert.ok(def, g.id);
  for (const a of def.acts ?? []) { for (const l of ["es", "en"]) assert.ok(L[l].AA.MagicItem.Act[a.k], a.k); for (const v of [a.save?.[1], a.check?.[1]]) if (v) assert.ok(es.includes(`CD ${v}`) && en.includes(`DC ${v}`), `${g.id}: CD ${v}`); if (a.heal) assert.match(es, /2d4 \+ 2/); if (a.roll) assert.ok(es.includes(a.roll), `${g.id}: ${a.roll}`); }
  assert.equal(item.type, g.kind); assert.ok(!/AA\.|undefined/.test(JSON.stringify(item)), g.id);
  if (g.kind === "consumable") assert.equal(item.system.uses.max, "1", g.id);
}
const own = new Set(V.VOLO_GOODS.map(g => g.id)); for (const id of V.VOLO_SHELF) assert.ok(GEAR.some(g => g.id === id) && !own.has(id), id); assert.equal(new Set(V.VOLO_SHELF).size, V.VOLO_SHELF.length);

// 2. Solo las vende él, y no salen en un botín al azar.
const shop = (specialty, more = {}) => M.normalizeMerchant({ id: "v", name: "x", settlement: "metropolis", specialty, allowBuy: true, ...more });
for (const sp of Object.keys(M.MERCHANT_SPECIALTIES).filter(k => k !== "volo")) assert.ok(!M.merchantShopItems(shop(sp)).some(x => own.has(x.id) || x.source === "volo"), sp);
for (const scope of ["all", "wondrous"]) assert.ok(!Loot.equipmentPool("legendary", scope).some(x => own.has(x.entry.id)));

// 3. Sin Heridas Graves ni Expedición vende lo suyo; con ellos, también libros, instrumental y mapas, aunque esté en una aldea.
const volo = shop("volo", { settlement: "hamlet", priceMult: 1.2 }); assert.deepEqual(M.merchantTabs(volo), ["shop"]);
assert.deepEqual([...new Set(M.merchantShopItems(volo).map(x => x.cat))].sort(), ["curios", "wondrous"]);
const fake = (id, list) => mods.set(id, { active: true, api: { voloCatalog: () => list, buildVoloItem: (k) => { const e = list.find(x => x.id === k); return e ? { name: e.en, type: "equipment", img: e.img, system: { quantity: 1, price: { value: e.cost, denomination: "gp" }, description: { value: "x" } } } : null; } } });
const w = (id, cat, cost, rarity) => ({ id, cat, cost, rarity, en: id, es: id, img: "i.webp" });
fake("heridas-graves", [w("hg_book", "books", 250, "uncommon"), w("hg_inator", "wondrous", 15000, "legendary"), w("hg_free", "books", 0)]);
fake("expedicion-chult", Array.from({ length: 10 }, (_, i) => w(`ec_map_${i}`, "maps", 600 + i * 100, "rare")));
const all = M.merchantShopItems(volo), one = (id) => all.find(x => x.id === id); assert.ok(one("hg_book") && one("hg_inator") && one("ec_map_9")); assert.ok(!one("hg_free"), "sin precio no se vende"); assert.equal(one("hg_book").cost, 300);
assert.deepEqual(M.merchantShopItems(volo, "maps").length, 10); assert.equal(M.inspectShopEntry(one("ec_map_3")).name, "ec_map_3");

// 4. Lo de hoy: sus libros siempre; los mapas, de cuatro en cuatro y uno de cada.
for (let i = 0; i < 20; i++) { const { dailyStock: s } = M.rollDailyStock(volo), n = (re) => s.filter(x => re.test(x.id)); assert.equal(n(/^ec_map/).length, 4); assert.ok(n(/^(ec|hg)_/).every(x => x.qty === 1)); assert.equal(n(/^hg_/).length, 2); assert.equal(s.filter(x => own.has(x.id)).length, 9); assert.equal(new Set(s.map(x => x.id)).size, s.length); }

// 5. Comprar: paga, recibe el objeto del otro módulo y se acaba. Si el módulo ya no está, no cobra.
const buyer = { id: "a", items: [], system: { currency: { pp: 0, gp: 5000, ep: 0, sp: 0, cp: 0 } }, update: async (u) => { for (const [k, v] of Object.entries(u)) { const p = k.split("."); let o = buyer; for (const q of p.slice(0, -1)) o = o[q]; if (v && typeof v === "object") Object.assign(o[p.at(-1)], v); else o[p.at(-1)] = v; } }, createEmbeddedDocuments: async (_t, d) => { buyer.items.push(...d); return d; } };
await M.buyShopItem(buyer, volo, one("hg_book")); assert.equal(buyer.items[0].name, "hg_book"); assert.equal(buyer.system.currency.gp, 4700);
const gone = one("ec_map_1"); mods.clear(); await assert.rejects(M.buyShopItem(buyer, volo, gone)); assert.equal(buyer.system.currency.gp, 4700); assert.equal(buyer.items.length, 1);
mods.set("heridas-graves", { active: true, api: { voloCatalog: () => { throw new Error("roto"); } } }); const warn = console.warn; console.warn = () => {}; assert.ok(M.merchantShopItems(volo).length > 20, "un módulo roto no cierra la tienda"); console.warn = warn; mods.clear();

// 6. La plantilla y sus textos.
const app = fs.readFileSync(path.join(ROOT, "scripts/apps/merchant-app.mjs"), "utf8"), presets = Object.keys(M.MERCHANT_PRESETS); assert.ok(presets.includes("voloShop"));
for (const l of ["es", "en"]) { const T = L[l].AA.Merchant; for (const p of presets) assert.ok(T.Preset[p] && T.PresetName[p], `${l} ${p}`); for (const c of ["curios", "books", "maps"]) assert.ok(T.ShopCat[c]); assert.ok(T.Specialty.volo); }

// 7. Nombres en inglés: la coma de dentro de un paréntesis no da la vuelta al nombre.
for (const [a, b] of [["Crossbow, light", "Light Crossbow"], ["Paper Cartridges (ToH, 10)", "Paper Cartridges (ToH, 10)"], ["Potion Belt (8, AD)", "Potion Belt (8, AD)"], ["Arrows, barbed (20)", "Barbed Arrows"], ["kama ikada (collapsible raft)", "Kama Ikada (Collapsible Raft)"], ["Ring of Lucidity, Lesser", "Lesser Ring of Lucidity"]]) assert.equal(englishName(a), b);
const docs = B.buildAll(), trees = B.buildFolders();
for (const list of Object.values(docs)) for (const d of list) { assert.equal((d.name.match(/\(/g) ?? []).length, (d.name.match(/\)/g) ?? []).length, d.name); assert.doesNotMatch(d.name, /^\S*\)/, d.name); }

// 8. Carpetas: ningún objeto suelto, ninguna vacía, todas con nombre, y ninguna vuelve a juntar quinientas cosas (salvo lo que llevan dentro los paquetes).
for (const [pack, list] of Object.entries(docs)) {
  const tree = trees[pack]; assert.ok(tree?.length, `${pack} tiene carpetas`); const ids = new Map(tree.map(f => [f._id, f]));
  for (const d of list) assert.ok(ids.has(d.folder), `${pack}: ${d.name} suelto`);
  for (const f of tree) { assert.doesNotMatch(f.name, /AA\./, `${pack}: ${f.name}`); const n = list.filter(d => d.folder === f._id).length; assert.ok(n || tree.some(c => c.folder === f._id), `${pack}: ${f.name} vacía`); if (pack !== "paquetes") assert.ok(n <= 250, `${pack}: ${f.name} (${n})`); }
}

// 9. Las tiendas, para otros módulos (2.17.0): la lista, las plantillas y crear una (solo el DJ). Todo con nombre.
for (const p of M.merchantPresets()) assert.doesNotMatch(`${p.name}`, /AA\.|undefined/, p.key);
const before = M.merchantList().length, nid = await M.addMerchant("voloShop"), made = M.merchantList().find(m => m.id === nid);
assert.equal(M.merchantList().length, before + 1); assert.equal(made.specialty, "volo"); assert.doesNotMatch(made.name + made.label, /AA\./); assert.deepEqual(Object.keys(made), ["id", "name", "specialty", "label"], "sin su género");
assert.ok(M.getMerchantById(nid).dailyStock.length); assert.equal(await M.addMerchant("noexiste"), null); game.user.isGM = false; assert.equal(await M.addMerchant("voloShop"), null); game.user.isGM = true;
console.log("VOLO_SHOP_OK");
