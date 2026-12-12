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

console.log("chult-caches.test.mjs: all assertions passed");
