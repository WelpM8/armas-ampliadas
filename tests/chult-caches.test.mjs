/**
 * Alijos de Chult (1.59.0): temática «chult», lore de Chult y hallazgos del arsenal al abrir un alijo de Expedición por Chult.
 */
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
const { LOOT_THEMES, lootThemeMatches } = await importScript("loot.mjs");
const { generateWeaponLore } = await importScript("data/fr-lore.mjs");
const { CATALOG } = await importScript("data/catalog.mjs");
const { GEAR } = await importScript("data/gear.mjs");
const cat = (id) => { const e = CATALOG.find(c => c.id === id); assert.ok(e, `falta ${id}`); return e; };
const gear = (id) => { const e = GEAR.find(g => g.id === id); assert.ok(e, `falta ${id}`); return e; };
const en = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8"));

// ---------- Task 2: temática «chult» y lore de Chult ----------
assert.ok(LOOT_THEMES.includes("chult"));
assert.equal(lootThemeMatches(cat("longbow"), "chult"), true, "arco largo: sí");
assert.equal(lootThemeMatches(cat("javelin"), "chult"), true);
assert.equal(lootThemeMatches(cat("plate"), "chult"), false, "placas: no, con este calor");
assert.equal(lootThemeMatches(cat("studded-leather"), "chult"), true, "armadura ligera: sí");
assert.equal(lootThemeMatches(CATALOG.find(c => c.kind === "shield"), "chult"), true, "escudo: sí");
assert.equal(lootThemeMatches(cat("ll-demolisher"), "chult"), false, "nada de pólvora");
for (const t of ["firearmBullet", "rifleRound", "shotgunShell", "grenadeRound", "bellowsCanister"]) {
  assert.equal(lootThemeMatches(CATALOG.find(c => c.kind === "ammo" && c.ammoType === t), "chult"), false, `ni su munición (${t})`);
}
assert.equal(lootThemeMatches(CATALOG.find(c => c.kind === "ammo" && c.ammoType === "blowgunNeedle"), "chult"), true, "agujas de cerbatana: sí");
assert.equal(lootThemeMatches(gear("darkwood-lumber"), "chult"), true, "madera oscura: sí");
assert.equal(lootThemeMatches(gear("dragonhide-scales"), "chult"), true, "escamas de dragón (de dinosaurio): sí");
assert.equal(lootThemeMatches(gear("adamantine-ingot"), "chult"), false, "lingote de adamantina: no");
assert.equal(lootThemeMatches(GEAR.find(g => g.folder === "poisons"), "chult"), true, "venenos: sí");
assert.equal(lootThemeMatches(GEAR.find(g => g.folder === "bombs"), "chult"), false, "bombas de pólvora: no");
const CHULT_RE = /Chult|Mezro|Omu|Nyanzaru|Kir Sabal|Orolunga|Beluarian|Venganza|Dedo de Fuego/;
for (let i = 0; i < 20; i++) {
  const r = (i + 0.5) / 20;
  const lore = generateWeaponLore({ name: "Lanza" }, [{ key: "holy" }], "es", () => r, { region: "chult" });
  assert.match(lore, CHULT_RE, `lore de Chult: ${lore}`);
  assert.doesNotMatch(lore, /Gauntlgrym|Aguasprofundas|Thay|Menzoberranzan|Luskan|Cormyr/, `sin lugares de fuera: ${lore}`);
}
assert.match(generateWeaponLore({ name: "Spear" }, [{ key: "holy" }], "en", () => 0.1, { region: "chult" }), /Chult|Mezro|Omu|Nyanzaru|Kir Sabal|Orolunga|Beluarian|Vengeance|Firefinger/);
assert.doesNotMatch(generateWeaponLore({ name: "Lanza" }, [], "es", () => 0.99), /undefined/, "sin región: como siempre");
assert.ok(flat["AA.Loot.Theme.chult"], "nombre de la temática (es)");
assert.ok(en.AA.Loot.Theme.chult, "nombre de la temática (en)");

// ---------- Task 3: hallazgos del arsenal al abrir un alijo ----------
const store = new Map([["armas-ampliadas.chultCaches", true], ["armas-ampliadas.chultCacheChance", 100]]);
game.settings = {
  get: (mod, key) => { const k = `${mod}.${key}`; if (!store.has(k)) throw new Error(`sin ajuste ${k}`); return store.get(k); },
  set: async (mod, key, v) => { store.set(`${mod}.${key}`, v); return v; }
};
const mkChar = (id, name, level) => {
  const got = [];
  return { id, name, uuid: `Actor.${id}`, type: "character", hasPlayerOwner: true, got, system: { details: { level } },
    createEmbeddedDocuments: async (_t, docs) => { got.push(...structuredClone(docs)); return docs; } };
};
const ana = mkChar("ana", "Ana", 3), beto = mkChar("beto", "Beto", 5);
const actors = [ana, beto];
game.actors = { contents: actors, get: (id) => actors.find(a => a.id === id) };
game.users = { contents: [{ id: "gm1", isGM: true }, { id: "p1", isGM: false }], filter(f) { return this.contents.filter(f); } };
const chats = [];
globalThis.ChatMessage = {
  create: async (d) => {
    const msg = { id: `m${chats.length + 1}`, ...structuredClone(d) };
    msg.update = async (patch) => { for (const [k, v] of Object.entries(patch)) { const ps = k.split("."); let t = msg; for (const x of ps.slice(0, -1)) t = (t[x] ??= {}); t[ps.at(-1)] = v; } return msg; };
    chats.push(msg); return msg;
  },
  getSpeaker: ({ actor } = {}) => ({ alias: actor?.name ?? "" })
};
globalThis.ui = { notifications: { info() {}, warn() {}, error() {} } };

const { tierForLevel, partyLevel, rollChultFind, onCacheOpened, giveChultFind, discardChultFind } = await importScript("chult-caches.mjs");
assert.deepEqual([4, 5, 10, 11, 16, 17, 20].map(tierForLevel), ["t1", "t2", "t2", "t3", "t3", "t4", "t4"]);
assert.equal(partyLevel(), 4, "(3 + 5) / 2");

const f1 = await rollChultFind({ total: 10, level: 3 });
assert.equal(f1.items.length, 1); assert.equal(f1.maxRarity, "uncommon"); assert.equal(f1.theme, "chult");
assert.deepEqual(f1.coins, { pp: 0, gp: 0, sp: 0, cp: 0 });
assert.equal((await rollChultFind({ total: 10, level: 3, meatgrinder: true })).items.length, 2, "con la picadora, dos");
assert.equal((await rollChultFind({ total: 18, level: 3 })).maxRarity, "rare", "18–20: un escalón más");
assert.equal((await rollChultFind({ total: 20, level: 20 })).maxRarity, "legendary", "tope legendaria");

const special = (e) => (e.brands?.length ?? 0) > 0 || !!e.itemData?.flags?.["armas-ampliadas"]?.material || !!e.itemData?.flags?.["armas-ampliadas"]?.masterwork;
for (const r of [0.1, 0.3]) {           // 0.1: arma con Marca (t1: 20 %); 0.3: arma de material
  for (let i = 0; i < 30; i++) {
    const [e] = (await rollChultFind({ total: 12, level: 3, rng: () => r })).items;
    assert.equal(e.itemData.type, "weapon", "rng < 0,45 → arma");
    assert.ok(special(e), `arma sin Marca ni material: ${e.name}`);
    if (r === 0.1 && e.brands.length) assert.match(e.lore, CHULT_RE, `lore de Chult: ${e.lore}`);
  }
}
const isGun = (e) => /lockedLoaded|arcaneArtillery/.test(e.book ?? "") || ["aaLLReload", "aaBlackpowder", "aaMisfire"].some(p => (e.itemData.system?.properties ?? []).includes(p));
for (let i = 0; i < 200; i++) {
  const [e] = (await rollChultFind({ total: 12, level: 12, day: 7, terrain: "jungle", terrainLabel: "Jungla" })).items;
  assert.ok(!isGun(e), `pólvora en Chult: ${e.name}`);
  if (e.itemData.type === "equipment" && ["medium", "heavy"].includes(e.itemData.system?.type?.value)) assert.fail(`armadura ${e.itemData.system.type.value}: ${e.name}`);
  assert.equal(e.itemData.flags?.["armas-ampliadas"]?.foundIn?.kind, "chultCache");
  assert.equal(e.itemData.flags["armas-ampliadas"].foundIn.day, 7);
  assert.match(e.itemData.system?.description?.value ?? "", /Hallado en un alijo abandonado \(Jungla\), día 7/);
}

// Aviso de Expedición → tarjeta para el DJ
const data = { name: "Bolsa de monedas", text: "", total: 19, rolls: [19], extra: null, meatgrinder: false, recipientId: "ana", finderId: "ana", zone: "jungle", terrain: "jungle", terrainLabel: "Jungla", day: 7, messageId: "x" };
game.user = { id: "p1", isGM: false };
assert.equal(await onCacheOpened(data), null, "un jugador no genera nada");
game.user = { id: "gm1", isGM: true };
store.set("armas-ampliadas.chultCaches", false);
assert.equal(await onCacheOpened(data), null, "apagado");
store.set("armas-ampliadas.chultCaches", true); store.set("armas-ampliadas.chultCacheChance", 0);
assert.equal(await onCacheOpened(data), null, "probabilidad 0");
store.set("armas-ampliadas.chultCacheChance", 100);
const card = await onCacheOpened(data);
assert.ok(card, "probabilidad 100: tarjeta");
assert.deepEqual(card.whisper, ["gm1"], "sólo para el DJ");
const fc = card.flags["armas-ampliadas"].chultCache;
assert.equal(fc.loot.items.length, 1); assert.equal(fc.recipientId, "ana");
assert.match(card.content, /Entregar a Ana/); assert.match(card.content, /aa-chult-generator/); assert.match(card.content, /aa-chult-discard/);
assert.match(card.content, /Bolsa de monedas[\s\S]*Jungla[\s\S]*Día 7/);
const noOne = await onCacheOpened({ ...data, recipientId: "borrado" });
assert.doesNotMatch(noOne.content, /aa-chult-give/, "sin destinatario no hay «Entregar»");
assert.match(noOne.content, /aa-chult-generator/);

// Entregar (una sola vez)
const name0 = fc.loot.items[0].name;
assert.equal(await giveChultFind(card), 1);
assert.equal(ana.got.length, 1); assert.equal(ana.got[0].name, name0);
const pub = chats.at(-1);
assert.equal(pub.whisper?.length ?? 0, 0, "la línea de la mesa es pública");
assert.match(pub.content, /Ana/); assert.ok(pub.content.includes(name0));
assert.match(card.content, /Entregado a Ana/, "la tarjeta del DJ queda cerrada");
assert.doesNotMatch(card.content, /data-aa-action/);
assert.equal(await giveChultFind(card), 0, "segundo clic: nada");
assert.equal(ana.got.length, 1, "sin duplicados");
// Si la entrega falla (p. ej. sin permisos), la tarjeta sigue abierta y se puede reintentar.
const card3 = await onCacheOpened(data);
const realCreate = ana.createEmbeddedDocuments;
ana.createEmbeddedDocuments = async () => { throw new Error("sin permisos"); };
await assert.rejects(() => giveChultFind(card3), /sin permisos/);
assert.equal(card3.flags["armas-ampliadas"].chultCache.done, null, "no queda marcada como entregada");
assert.match(card3.content, /aa-chult-give/, "los botones siguen ahí");
ana.createEmbeddedDocuments = realCreate;
assert.equal(await giveChultFind(card3), 1, "reintento: entregado");
const card2 = await onCacheOpened(data);
await discardChultFind(card2);
assert.match(card2.content, /Descartado/);
assert.equal(await giveChultFind(card2), 0, "descartado: ya no se entrega");

// 2.11.8: el frasco del mercado negro que saca el guía sale siempre, con hallazgos o sin ellos.
{
  store.set("armas-ampliadas.chultCaches", false);
  const only = await onCacheOpened({ ...data, stash: 1 }), got = only.flags["armas-ampliadas"].chultCache.loot.items;
  assert.equal(got.length, 1); assert.equal(got[0].itemData.type, "consumable"); assert.match(only.content, /doble fondo/);
  store.set("armas-ampliadas.chultCaches", true); store.set("armas-ampliadas.chultCacheChance", 100);
  const both = await onCacheOpened({ ...data, stash: 2 }), all = both.flags["armas-ampliadas"].chultCache.loot.items; assert.equal(all.length, 3); assert.match(both.content, /gracias al guía/);
  const { contraband } = await importScript("chult-caches.mjs"), { contrabandPool } = await importScript("loot.mjs"), pool = contrabandPool("uncommon");
  assert.ok(pool.length > 10); assert.ok(pool.every(x => ["common", "uncommon"].includes(x.entry.rarity ?? "common"))); assert.equal(new Set((await contraband(4)).map(x => x.name)).size, 4, "sin repetir");
}

assert.match(fs.readFileSync(path.join(ROOT, "scripts/engine/cards.mjs"), "utf8"), /aa-chult-give[\s\S]*aa-chult-generator[\s\S]*aa-chult-discard/);
assert.match(fs.readFileSync(path.join(ROOT, "scripts/main.mjs"), "utf8"), /registerChultCaches\(/);
const settingsSrc = fs.readFileSync(path.join(ROOT, "scripts/settings.mjs"), "utf8");
assert.match(settingsSrc, /"chultCaches"/); assert.match(settingsSrc, /"chultCacheChance"[^)]*range/);

console.log("chult-caches.test.mjs: all assertions passed");
