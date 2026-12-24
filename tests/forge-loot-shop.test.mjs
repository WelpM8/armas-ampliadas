// 2.8.0: repaso de la Forja (quitar deja la pieza de fábrica), el Generador de botín (mismos materiales que la Forja) y la
// Tienda (equipo de aventura, céntimos, sin reventa con ganancia, estanterías con peso).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8")), at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
const plain = (x) => x && typeof x === "object" && !Array.isArray(x), merge = (a, b) => Object.entries(b ?? {}).reduce((o, [k, v]) => ({ ...o, [k]: plain(v) && plain(o[k]) ? merge(o[k], v) : v }), { ...a });
let ids = 0;
Object.assign(globalThis, {
  Hooks: { on() {}, once() {}, callAll() {} }, CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } },
  ChatMessage: { create: async () => ({}) }, ui: { notifications: { warn() {}, info() {}, error() {} } },
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => `r${++ids}`, mergeObject: merge }, applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } } }
});
globalThis.game = { release: { generation: 14 }, user: { isGM: true }, users: [], actors: [], items: [], modules: { get: () => null }, settings: { get: (m, k) => (k === "merchants" ? [] : undefined), set: async () => {} },
  i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } };

const M = "armas-ampliadas", { CATALOG } = await imp("data/catalog.mjs"), { buildItem, buildGear } = await imp("build.mjs");
const { draftItem, draftData } = await imp("draft-item.mjs"), U = await imp("upgrades.mjs"), Mat = await imp("materials.mjs"), Rune = await imp("runestones.mjs"), Arc = await imp("arcane.mjs");
const make = (id) => draftItem(buildItem(CATALOG.find(e => e.id === id)));
const smith = { id: "a", uuid: "Actor.a", name: "Kaelen", items: Object.assign([], { contents: [] }), flags: {}, system: { currency: { gp: 1e6 }, abilities: {}, skills: {}, tools: {} } };
const look = (d) => { const x = draftData(d), acts = Object.entries(x.system.activities).map(([k, a]) => `${k}:${a.attack?.critical?.threshold ?? ""}`).sort(); return JSON.stringify([x.name, [...x.system.properties].sort(), x.system.price?.value, x.system.damage?.base, x.system.armor, x.system.attunement ?? "", x.system.type?.value, acts, x.effects.map(e => e.name).sort(), Object.fromEntries(Object.entries(x.flags[M].props ?? {}).sort())]); };

/* ---------- Forja: quitar deja la pieza de fábrica ---------- */
{
  const bow = make("light-crossbow"), def = U.UPGRADE_DEFS.find(d => d.key === "aaLLRepeatingCrossbow"), cost = U.nextUpgradeCost(def, bow);
  assert(Number.isFinite(cost) && cost > 0, "la ballesta de repetición tiene precio"); const before = look(bow);
  await U.applyUpgrade(smith, bow, def.key, null, { pay: false }); assert.notEqual(look(bow), before); assert(Number.isFinite(Number(bow.system.price.value))); await U.removeUpgrade(smith, bow, def.key); assert.equal(look(bow), before, "y al quitarla vuelve a ser la de antes");
}
{ // Mejoras de grado sobre algo que ya lo traía.
  let tried = 0;
  for (const e of CATALOG.filter(x => ["weapon", "armor", "shield"].includes(x.kind) && !x.rarity)) for (const o of U.upgradeOptions(make(e.id)).filter(x => !x.optionKind)) {
    const it = make(e.id); if (!it.system.properties.has(o.key)) continue;
    const before = look(it); if (U.upgradePlan(smith, it, o.key, null, false)?.error) continue;
    await U.applyUpgrade(smith, it, o.key, null, { pay: false }); await U.removeUpgrade(smith, it, o.key); assert.equal(look(it), before, `${e.id}: ${o.key}`); tried++;
  }
  assert(tried > 5, `piezas con la propiedad de fábrica probadas: ${tried}`);
}
{ // Una piedra rúnica en una pieza que ya pedía sintonización.
  let tried = 0;
  for (const e of CATALOG.filter(x => x.kind === "weapon" && x.attunement && x.attunement !== "optional").slice(0, 40)) {
    const it = make(e.id), [r] = Rune.runestoneOptions(it).filter(x => !x.choice && x.book !== "fimr"); it.system.properties.add("aaRunic"); if (!r || it.system.attunement !== "required") continue;
    await Rune.applyRunestone(smith, it, r.key, null, { pay: false }); await Rune.removeRunestone(smith, it); assert.equal(it.system.attunement, "required", e.id); tried++;
  }
  assert(tried > 3, `runas: ${tried}`);
}
{ // Un encantamiento en un arma mágica con nombre: sigue siendo mágica después.
  const e = CATALOG.find(x => x.kind === "weapon" && x.rarity === "rare" && make(x.id).system.properties.has("mgc") && Arc.arcaneOptions(make(x.id)).some(o => !o.optionKind && !o.choices)), it = make(e.id);
  const o = Arc.arcaneOptions(it).find(x => !x.optionKind && !x.choices); await Arc.applyArcane(smith, it, o.key, 0, null, { pay: false }); await Arc.disenchant(smith, it, { pay: false }); assert(it.system.properties.has("mgc"), e.id);
}

/* ---------- Botín: los materiales son los de la Forja ---------- */
const L = await imp("loot.mjs"), realRandom = Math.random; let seed = 25; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const id of ["longsword", "breastplate", "longbow", "heater-shield"]) for (let i = 0; i < 25; i++) {
  const base = buildItem(CATALOG.find(e => e.id === id)), made = await L.imbueRandomMaterial(structuredClone(base), "legendary"), f = made.flags[M]; if (!f.material) continue;
  const same = draftItem(base); same.name = Mat.materialName(same, f.material); await Mat.applyMaterial(same, f.material, f.materialChoice ?? null); const got = draftItem(made);
  if (!f.materialChoice) assert.equal(look(got), look(same), `${id} de ${f.material}`);
  assert(["common", "uncommon", "rare", "veryRare", "legendary"].includes(L.materialRarity(f.material))); await Mat.removeMaterial(got); assert.equal(look(got), look(draftItem(base)), `${id}: se puede quitar ${f.material}`);
}
for (let i = 0; i < 30; i++) { const m = (await L.imbueRandomMaterial(buildItem(CATALOG.find(e => e.id === "longsword")), "uncommon")).flags[M].material; if (m) assert(["common", "uncommon"].includes(L.materialRarity(m)), `${m} pasa de poco común`); }
{ const seen = new Set(), loot = await L.generateLoot({ tier: "t2", equipmentCount: 6, materialsCount: 3, consumablesCount: 3 });
  for (let i = 0; i < 60; i++) seen.add(JSON.stringify(L.rollMilestone(5, "legendary"))); assert(seen.size > 1, "las Marcas no salen siempre al máximo");
  for (const x of [...loot.items]) { const i = loot.items.findIndex(y => y.uid === x.uid); await L.rerollLootEntry(loot, x.uid, {}); assert.equal(loot.items[i].category, x.category, "volver a tirar da otro del mismo tipo"); assert(Number.isFinite(loot.items[i].priceGp)); } }
Math.random = realRandom;

/* ---------- Tienda ---------- */
const Shop = await imp("merchants.mjs"), shop = (o) => Shop.normalizeMerchant({ id: "m", name: "x", settlement: "metropolis", specialty: "all", ...o });
const all = Shop.merchantShopItems(shop()), shelf = all.filter(x => x.cat === "gear");
assert(shelf.length > 100, `equipo de aventura: ${shelf.length}`); assert(shelf.every(x => x.cost > 0 && Number.isFinite(x.cost) && x.img)); assert.equal(new Set(all.map(x => x.id)).size, all.length, "cada cosa en una sola estantería"); assert(es.AA.Merchant.ShopCat.gear);
assert(all.some(x => x.cost < 1), "hay cosas de menos de 1 po"); assert(all.every(x => Math.abs(x.cost * 100 - Math.round(x.cost * 100)) < 1e-6), "ningún precio por debajo del cobre");
assert.equal(Shop.sellRate(shop({ priceMult: 0.4 })) <= 0.4, true, "nunca paga más de lo que cobra"); assert.equal(Shop.sellRate(null), 0.5);
for (const priceMult of [0.5, 1, 1.5]) for (const s of [shop({ priceMult, sellMult: 1 })]) for (const x of Shop.merchantShopItems(s)) {
  const built = x.source === "catalog" ? buildItem(x.entry) : x.source === "gear" ? buildGear(x.entry) : null; if (!built) continue;
  const [row] = Shop.sellableItems({ items: [{ ...built, id: "1" }] }, s); if (row) assert(row.unitGp * (built.system.quantity || 1) <= x.cost + 0.005, `${x.id}: se revende con ganancia (${x.cost} → ${row.unitGp})`);
}
for (const [settlement, min] of [["village", 4], ["city", 8], ["metropolis", 11]]) for (let i = 0; i < 5; i++) { const m = shop({ settlement, specialty: "smith" }), n = Shop.merchantDailyItems({ ...m, ...Shop.rollDailyStock(m) }, "weapons").length; assert(n >= min, `herrería de ${settlement}: ${n} armas`); }
const { isFirearm } = await imp("data/weapon-styles.mjs"); assert(isFirearm(CATALOG.find(e => e.id === "palm-pistol")) && !isFirearm(CATALOG.find(e => e.id === "light-crossbow")));

/* ---------- migración ---------- */
{ const { migrateTwoHandedChain } = await imp("migrate.mjs"), old = make("gh-fighting-chain-2h"); assert(old.system.properties.has("two")); old.system.properties = new Set([...old.system.properties].filter(p => p !== "two")); const other = make("longsword"); other.system.properties = [...other.system.properties];
  game.items = [old, other]; assert.equal(await migrateTwoHandedChain(), 1); assert([...old.system.properties].includes("two")); assert.equal(await migrateTwoHandedChain(), 0); }

console.log("forge-loot-shop OK");
