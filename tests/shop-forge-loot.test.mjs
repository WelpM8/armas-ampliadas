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
assert.match(forgeSrc, /class="aa-shop-cartbar\$\{/);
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
  assert.match(forgeSrc, /class="aa-forge-tab[^\n]*" is-empty"/, "las pestañas sin nada llevan is-empty");
  assert.match(css, /\.aa-forge-tab\.is-empty/);
}

console.log("shop-forge-loot.test.mjs: all assertions passed");
