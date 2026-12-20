import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importScript = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);

const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const flat = {};
function flatten(obj, prefix = "") {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") flatten(v, key);
    else flat[key] = v;
  }
}
flatten(es);

globalThis.foundry = {
  utils: {
    escapeHTML: (s) => String(s ?? ""),
    mergeObject: (a, b) => {
      const out = { ...a };
      for (const [k, v] of Object.entries(b || {})) {
        out[k] = (v && typeof v === "object" && !Array.isArray(v) && out[k] && typeof out[k] === "object")
          ? globalThis.foundry.utils.mergeObject(out[k], v)
          : v;
      }
      return out;
    },
    randomID: () => `id${Math.random().toString(36).slice(2, 10)}`,
    deepClone: (o) => JSON.parse(JSON.stringify(o, (_k, v) => (v instanceof Set ? [...v] : v)))
  },
  applications: {
    api: { ApplicationV2: class {} }
  }
};

globalThis.game = {
  i18n: {
    lang: "es",
    localize: (k) => flat[k] ?? k,
    format: (k, d = {}) => {
      let s = flat[k] ?? k;
      for (const [dk, dv] of Object.entries(d)) s = s.replaceAll(`{${dk}}`, String(dv));
      return s;
    }
  },
  user: { isGM: true, id: "gm1" },
  users: { contents: [{ id: "gm1", isGM: true }] },
  actors: { contents: [] },
  settings: { get: () => ({}), set: async () => {} },
  socket: { emit: () => {}, on: () => {} }
};

globalThis.CONFIG ??= { DND5E: { itemProperties: {}, weaponMasteries: {}, consumableTypes: {} } };
const { buildItem } = await importScript("build.mjs");
const { compareWithEquipped, merchantShopItems, shopSummary } = await importScript("merchants.mjs");

// ---------- Task 3: tienda clara ----------
const ALL = merchantShopItems({ settlement: "metropolis", specialty: "all", priceMult: 1 }, "all");
const shopItem = (id) => { const x = ALL.find(i => i.id === id); assert.ok(x, `falta ${id} en el catálogo`); return x; };
const mkActor = (name) => ({ name, items: [] });
function itemOn(actor, id, { equipped = false } = {}) {
  const data = buildItem(shopItem(id).entry);
  data.system = { ...data.system, equipped };
  actor.items.push(data);
  return data;
}
const equip = (actor, id) => itemOn(actor, id, { equipped: true });

const ana = mkActor("Ana"), emptyActor = mkActor("Nadie");
const longsword = shopItem("longsword"), plate = shopItem("plate");
itemOn(ana, "chain-mail", { equipped: true });
itemOn(ana, "plate", { equipped: false }); // en la mochila: no cuenta

assert.match(shopSummary(longsword), /^1d8 cortante/, "resumen: dado y tipo primero");
assert.equal(shopSummary(longsword), shopSummary(longsword), "resumen estable (caché)");
assert.equal(shopSummary(null), "");
assert.deepEqual(compareWithEquipped(ana, plate), { label: "+2 CA", better: true }, "placas contra cota de mallas equipada");
assert.equal(compareWithEquipped(ana, shopItem("chain-mail")), null, "igual: sin pastilla");
equip(ana, "greatsword");
assert.equal(compareWithEquipped(ana, longsword).better, false);
assert.match(compareWithEquipped(ana, longsword).label, /^Daño medio −2,5/, "4,5 contra 7 del mandoble");
assert.equal(compareWithEquipped(ana, shopItem("longbow")), null, "a distancia no se compara con un arma cuerpo a cuerpo");
assert.equal(compareWithEquipped(emptyActor, longsword), null);
assert.equal(compareWithEquipped(emptyActor, plate), null);
assert.equal(compareWithEquipped(null, plate), null);
// Destreza: una armadura media suma DES hasta 2; la pesada no suma nada.
const dexy = { name: "Ágil", system: { abilities: { dex: { mod: 3 } } }, items: [] };
itemOn(dexy, "chain-mail", { equipped: true });                  // 16
const hide = ALL.find(i => i.entry?.kind === "armor" && i.entry?.category === "medium" && i.entry?.ac === 12 && i.entry?.dexMax === 2 && !i.entry?.magicalBonus);
assert.ok(hide, "falta una armadura media de CA 12");
assert.deepEqual(compareWithEquipped(dexy, hide), { label: "\u22122 CA", better: false }, "12 + 2 (tope) = 14 contra 16");
const leather = ALL.find(i => i.entry?.kind === "armor" && i.entry?.category === "light" && i.entry?.ac === 11 && (i.entry?.dexMax ?? null) === null && !i.entry?.magicalBonus);
assert.ok(leather, "falta una armadura ligera de CA 11");
assert.deepEqual(compareWithEquipped(dexy, leather), { label: "\u22122 CA", better: false }, "ligera: 11 + 3 = 14 contra 16");
dexy.items.length = 0; itemOn(dexy, "plate", { equipped: true }); // 18, la pesada no suma DES
assert.deepEqual(compareWithEquipped(dexy, shopItem("chain-mail")), { label: "\u22122 CA", better: false });

const css = fs.readFileSync(path.join(ROOT, "styles/armas.css"), "utf8");
assert.match(css, /\.armas-ampliadas fieldset\s*\{[^}]*min-inline-size:\s*0/);
assert.match(css, /\.aa-shop-cartbar\s*\{[^}]*position:\s*sticky/);
assert.match(css, /\.aa-shop-row\s*\{[^}]*flex-wrap:\s*wrap/);
const forgeSrc = fs.readFileSync(path.join(ROOT, "scripts/apps/forge-app.mjs"), "utf8");
assert.match(forgeSrc, /class="aa-wb-foot aa-wb-cart\$\{/, "el carrito vive en la barra inferior del marco");
assert.match(forgeSrc, /shopSummary\(x\)/);
assert.match(forgeSrc, /compareWithEquipped\(a, x\)/);
assert.doesNotMatch(forgeSrc, /\|\| loc\(`Rarity\.\$\{x\.rarity\}`\);/, "la línea de la fila ya no repite la rareza");

// ---------- Task 4: Forja con memoria ----------
{
  const store = new Map();
  game.settings = {
    get: (mod, key) => { if (!store.has(`${mod}.${key}`)) throw new Error(`not registered ${key}`); return structuredClone(store.get(`${mod}.${key}`)); },
    set: async (mod, key, v) => { store.set(`${mod}.${key}`, structuredClone(v)); return v; }
  };
  globalThis.Hooks ??= { on: () => {}, once: () => {}, callAll: () => {} };
  const { forgeMemory, rememberForge } = await importScript("apps/forge-app.mjs");
  assert.deepEqual(forgeMemory(), {}, "sin ajuste registrado: memoria vacía, sin errores");
  store.set("armas-ampliadas.forgeMemory", {});
  await rememberForge({ tab: "materials", items: { materials: "x1" } });
  assert.deepEqual(forgeMemory(), { tab: "materials", items: { materials: "x1" } });
  await rememberForge({ items: { upgrades: "y" } });
  assert.deepEqual(forgeMemory(), { tab: "materials", items: { materials: "x1", upgrades: "y" } }, "conserva lo anterior");
  await rememberForge({ tab: "rounds" });
  assert.deepEqual(forgeMemory(), { tab: "rounds", items: { materials: "x1", upgrades: "y" } });
  const settingsSrc = fs.readFileSync(path.join(ROOT, "scripts/settings.mjs"), "utf8");
  assert.match(settingsSrc, /"forgeMemory"[^)]*scope:\s*"client"[^)]*config:\s*false|"forgeMemory"[^)]*config:\s*false[^)]*scope:\s*"client"/, "forgeMemory: ajuste de cliente oculto");
  const wbSrc = fs.readFileSync(path.join(ROOT, "scripts/apps/workbench.mjs"), "utf8");
  assert.match(forgeSrc, /wbIndex\(/, "la Forja usa el índice del marco de taller");
  assert.match(wbSrc, /"is-empty"/, "las pestañas sin nada llevan is-empty");
  assert.match(fs.readFileSync(path.join(ROOT, "styles/workbench.css"), "utf8"), /\.aa-wb-tab\.is-empty/);
}

// ---------- Task 5: Botín rápido y reparto ----------
{
  const { distributeLoot, partyMembers } = await importScript("loot.mjs");
  const mkChar = (id, name, owned = true) => {
    const got = [];
    return { id, name, type: "character", hasPlayerOwner: owned, got, createEmbeddedDocuments: async (_t, docs) => { got.push(...docs); return docs; } };
  };
  const anaC = mkChar("ana", "Ana"), betoC = mkChar("beto", "Beto"), npc = mkChar("npc", "Tabernero", false);
  const actors = [anaC, betoC, npc, { id: "lobo", name: "Lobo", type: "npc" }];
  game.actors = { contents: actors, get: (id) => actors.find(a => a.id === id) };
  assert.deepEqual(partyMembers().map(a => a.id), ["ana", "beto"], "sólo personajes con jugador");
  game.actors = { contents: [npc], get: (id) => (id === "npc" ? npc : undefined) };
  assert.deepEqual(partyMembers().map(a => a.id), ["npc"], "sin jugadores: todos los personajes");
  game.actors = { contents: actors, get: (id) => actors.find(a => a.id === id) };

  const chats = [];
  globalThis.ChatMessage = { create: async (d) => { chats.push(d); return d; } };
  const mk = (uid, name) => ({ uid, name, quantity: 1, rarity: "common", itemData: { name, type: "loot", system: { quantity: 1 } } });
  const loot = { coins: { gp: 30 }, items: [mk("u1", "Daga"), mk("u2", "Escudo"), mk("u3", "Gema"), mk("u4", "Cuerda")] };
  const res = await distributeLoot(loot, { u1: "ana", u2: "beto", u3: "", u4: "nadie" });
  assert.equal(res.count, 2);
  assert.equal(anaC.got.length, 1); assert.equal(anaC.got[0].name, "Daga");
  assert.equal(betoC.got.length, 1); assert.equal(betoC.got[0].name, "Escudo");
  assert.deepEqual(loot.items.map(x => x.uid), ["u3", "u4"], "lo repartido sale del botín; lo no asignado se queda");
  assert.deepEqual(loot.coins, { gp: 30 }, "las monedas no se tocan");
  assert.equal(chats.length, 1); assert.match(chats[0].content, /Ana[\s\S]*Daga/); assert.match(chats[0].content, /Beto[\s\S]*Escudo/);
  const none = await distributeLoot(loot, {});
  assert.equal(none.count, 0); assert.equal(chats.length, 1, "nada asignado: sin tarjeta");

  const lootSrc = fs.readFileSync(path.join(ROOT, "scripts/apps/loot-app.mjs"), "utf8");
  assert.match(lootSrc, /<details class="aa-loot-more"/);
  assert.match(lootSrc, /data-assign="/);
  assert.match(lootSrc, /data-action="distributeLoot"/);
  assert.match(css, /\.theme-dark[^{]*\.aa-forge-pill\.is-brand/);
  const settingsSrc = fs.readFileSync(path.join(ROOT, "scripts/settings.mjs"), "utf8");
  assert.match(settingsSrc, /"lootConfig"[^)]*scope:\s*"client"/);
}

// ---------- Task 6: hallazgos de la revisión visual ----------
{
  const { SETTLEMENT_TIERS, filterMaterials } = await importScript("merchants.mjs");
  assert.deepEqual(filterMaterials(["silver", "coldIron"], { settlement: "village", specialty: "smith" }), ["silver", "coldIron"], "la herrería de aldea platea armas");
  for (const [tier, t] of Object.entries(SETTLEMENT_TIERS)) {
    for (const k of t.materials ?? []) assert.ok(flat[`AA.Material.${k}`], `${tier}: material desconocido «${k}»`);
  }
  assert.doesNotMatch(forgeSrc, /"silvered"/, "el filtro de la Forja usa la clave real «silver»");
  const merchSrc = fs.readFileSync(path.join(ROOT, "scripts/apps/merchant-app.mjs"), "utf8");
  assert.match(merchSrc, /loc\("Merchant\.DailyStockEdit", \{ count: /, "el título del stock rellena {count}");
}

// ---------- Task 7: paquetes de munición, descuentos de mercader y marcas L&L ----------
{
  const { buyShopItem, buyCartItems } = await importScript("merchants.mjs");
  const { ForgeApp } = await importScript("apps/forge-app.mjs");
  const arrows = shopItem("arrows");
  const created = [];
  const buyer = {
    name: "Arquero",
    system: { currency: { pp: 0, gp: 50, ep: 0, sp: 0, cp: 0 } },
    items: [],
    update: async (upd) => {
      if (upd["system.currency"]) buyer.system.currency = upd["system.currency"];
    },
    createEmbeddedDocuments: async (_t, docs) => {
      created.push(...docs);
      return docs;
    }
  };
  const bought = await buyShopItem(buyer, null, arrows, 2, true, false);
  assert.equal(bought.system.quantity, 40, "comprar 2 paquetes de 20 flechas entrega 40 flechas");
  assert.equal(buyer.system.currency.gp, 48, "descuenta 2 po por los 2 paquetes");

  const cartDocs = await buyCartItems(buyer, null, [{ ...arrows, qty: 1 }], true, false);
  assert.equal(cartDocs[0].system.quantity, 20, "el carrito también conserva la cantidad del paquete");
  assert.equal(buyer.system.currency.gp, 47);

  // _adjPlan con descuento (priceMult < 1) y recargo (priceMult > 1)
  const fakeApp = Object.create(ForgeApp.prototype);
  fakeApp.actor = { system: { currency: { pp: 0, gp: 60, ep: 0, sp: 0, cp: 0 } } };
  fakeApp.merchant = { priceMult: 0.5 };
  const disc = fakeApp._adjPlan({ cost: 100, error: flat["AA.Enchant.Err.gold"].replace("{cost}", "100") }, true);
  assert.equal(disc.cost, 50);
  assert.equal(disc.error, null, "descuento del mercader limpia el error de oro si alcanza con el precio rebajado");
  assert.equal(fakeApp._adjPlan(disc, true).cost, 50, "_adjPlan es idempotente");

  fakeApp.merchant = { priceMult: 1.5 };
  const markup = fakeApp._adjPlan({ cost: 50, error: null }, true);
  assert.equal(markup.cost, 75);
  assert.equal(markup.error, flat["AA.Enchant.Err.gold"].replace("{cost}", "75"), "recargo del mercader valida el oro frente al coste final");

  assert.doesNotMatch(forgeSrc, /\bspendGold\b/, "submitLLBrand usa payGold en lugar del inexistente spendGold");
}

console.log("shop-forge-loot.test.mjs: all assertions passed");
