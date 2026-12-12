/**
 * 1.57.1 — ids y nombres únicos en los compendios, nombres de los modos de ataque en la tarjeta de dnd5e,
 * sin el aviso antiguo `renderChatMessage` y el Iluminador devolviendo la luz que tenía el token.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importScript = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);

const flatOf = (lang) => {
  const out = {};
  const walk = (obj, prefix = "") => {
    for (const [k, v] of Object.entries(obj)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === "object") walk(v, key);
      else out[key] = v;
    }
  };
  walk(JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${lang}.json`), "utf8")));
  return out;
};
const FLAT = { es: flatOf("es"), en: flatOf("en") };

// getProperty como el de Foundry: primero la clave entera, luego por partes.
const getProperty = (obj, key) => {
  if (!obj || !key) return undefined;
  if (key in obj) return obj[key];
  let t = obj;
  for (const p of key.split(".")) { if (!t || typeof t !== "object" || !(p in t)) return undefined; t = t[p]; }
  return t;
};

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => d, getSpeaker: () => ({}) };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] }, grid: null };
globalThis.foundry = {
  utils: {
    getProperty,
    deepClone: (o) => JSON.parse(JSON.stringify(o, (_k, v) => (v instanceof Set ? [...v] : v))),
    escapeHTML: (s) => String(s ?? ""),
    debounce: (fn) => fn,
    randomID: () => `id${Math.random().toString(36).slice(2, 10)}`,
    mergeObject: (a, b) => {
      const out = { ...a };
      for (const [k, v] of Object.entries(b || {})) {
        out[k] = (v && typeof v === "object" && !Array.isArray(v) && out[k] && typeof out[k] === "object")
          ? globalThis.foundry.utils.mergeObject(out[k], v) : v;
      }
      return out;
    }
  },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
const setLang = (lang) => {
  game.i18n.lang = lang;
  game.i18n.localize = (k) => FLAT[lang][k] ?? k;
  game.i18n.format = (k, d = {}) => String(FLAT[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, a) => d[a] ?? "");
};
globalThis.game = {
  release: { generation: 14 },
  user: { isGM: true, id: "gm1", targets: new Set() },
  users: { contents: [{ id: "gm1", isGM: true }] },
  actors: { contents: [] },
  settings: { get: () => false, set: async () => {} },
  socket: { emit() {}, on() {} },
  i18n: {}
};
setLang("es");

const fail = [];
const check = (ok, msg) => { if (!ok) fail.push(msg); };

/* -------------------------------------------- */
/*  1. Ids únicos: GEAR y cada compendio         */
/* -------------------------------------------- */
const { GEAR } = await importScript("data/gear.mjs");
const gearIds = GEAR.map(g => g.id);
const repeatedGear = [...new Set(gearIds.filter((id, i) => gearIds.indexOf(id) !== i))];
check(repeatedGear.length === 0, `GEAR repite ids: ${repeatedGear.join(", ")}`);

const { buildAll } = await importScript("build.mjs");
for (const lang of ["es", "en"]) {
  setLang(lang);
  const packs = buildAll();
  for (const [pack, docs] of Object.entries(packs)) {
    const ids = docs.map(d => d._id);
    const repIds = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
    check(repIds.length === 0, `${lang} · ${pack}: ${repIds.length} ids repetidos`);
    // Nombres: los objetos sueltos del compendio (lo que va dentro de un paquete puede repetirse).
    const names = new Map();
    for (const d of docs.filter(x => !x.system?.container)) {
      const k = d.name.toLowerCase();
      names.set(k, [...(names.get(k) ?? []), d.flags?.["armas-ampliadas"]?.id ?? d._id]);
    }
    const rep = [...names].filter(([, v]) => v.length > 1);
    check(rep.length === 0, `${lang} · ${pack}: nombres repetidos — ${rep.map(([n, v]) => `${n} (${v.join(", ")})`).join("; ")}`);
  }
}
setLang("es");

/* -------------------------------------------- */
/*  2. Modos de ataque con nombre en la tarjeta  */
/* -------------------------------------------- */
const { ATTACK_MODES } = await importScript("data/properties.mjs");
const { labelAttackModes } = await importScript("registry.mjs");
const capKey = (k) => `DND5E.ATTACK.Mode.${k.charAt(0).toUpperCase()}${k.slice(1)}`;
check(typeof labelAttackModes === "function", "falta labelAttackModes en registry.mjs");
if (typeof labelAttackModes === "function") for (const shape of ["plano", "anidado"]) {
  for (const lang of ["es", "en"]) {
    setLang(lang);
    // dnd5e trae sus textos con claves con puntos («DND5E.ATTACK»): Foundry los deja planos o anidados.
    const translations = shape === "plano"
      ? { "DND5E.ATTACK.Mode.OneHanded": "One-Handed", "DND5E.ATTACK.Mode.TwoHanded": "Two-Handed", "DND5E.ActionMWAK": "Melee Weapon Attack" }
      : { DND5E: { ATTACK: { Mode: { OneHanded: "One-Handed", TwoHanded: "Two-Handed" } }, ActionMWAK: "Melee Weapon Attack" } };
    game.i18n.translations = translations;
    game.i18n.has = (k) => getProperty(translations, k) !== undefined;
    const localize = (k) => getProperty(translations, k) ?? k;
    labelAttackModes();
    for (const k of Object.keys(ATTACK_MODES)) {
      check(localize(capKey(k)) === FLAT[lang][`AA.Mode.${k}`], `${shape}/${lang}: ${capKey(k)} → ${localize(capKey(k))}`);
    }
    check(localize("DND5E.ATTACK.Mode.OneHanded") === "One-Handed", `${shape}/${lang}: se rompe un texto de dnd5e`);
    check(localize("DND5E.ActionMWAK") === "Melee Weapon Attack", `${shape}/${lang}: se rompe otro texto de dnd5e`);
    // Si dnd5e o una traducción ya lo trae, no se pisa.
    translations[capKey("aaMomentum")] = "Propio";
    if (shape === "anidado") translations.DND5E.ATTACK.Mode.AaMomentum = "Propio";
    labelAttackModes();
    check(localize(capKey("aaMomentum")) === "Propio", `${shape}/${lang}: pisa una traducción que ya existía`);
  }
}
setLang("es");

/* -------------------------------------------- */
/*  3. Sin el aviso antiguo renderChatMessage    */
/* -------------------------------------------- */
const legacy = [];
const walk = (dir) => {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full);
    else if (ent.name.endsWith(".mjs") && /Hooks\.(on|once)\(\s*["']renderChatMessage["']/.test(fs.readFileSync(full, "utf8"))) legacy.push(path.relative(ROOT, full));
  }
};
walk(path.join(ROOT, "scripts"));
check(legacy.length === 0, `renderChatMessage (obsoleto desde v13) en: ${legacy.join(", ")}`);

/* -------------------------------------------- */
/*  4. El Iluminador devuelve la luz del token   */
/* -------------------------------------------- */
const { toggleIlluminator } = await importScript("apps/hud.mjs");
const makeDoc = (data) => {
  const doc = structuredClone(data);
  doc.flags ??= {};
  doc.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "light") doc.light = structuredClone(v);
      else if (k.startsWith("flags.armas-ampliadas.-=")) delete doc.flags["armas-ampliadas"]?.[k.split("-=")[1]];
      else if (k.startsWith("flags.armas-ampliadas.")) { doc.flags["armas-ampliadas"] ??= {}; doc.flags["armas-ampliadas"][k.split(".").pop()] = structuredClone(v); }
      else if (k === "flags") doc.flags = structuredClone(v);
    }
    return doc;
  };
  doc.setFlag = async (scope, key, v) => { doc.flags[scope] ??= {}; doc.flags[scope][key] = structuredClone(v); return doc; };
  doc.unsetFlag = async (scope, key) => { delete doc.flags[scope]?.[key]; return doc; };
  doc.toObject = () => structuredClone({ light: doc.light, flags: doc.flags });
  doc._source = doc;
  return doc;
};
check(typeof toggleIlluminator === "function", "falta exportar toggleIlluminator en apps/hud.mjs");
const torch = { bright: 20, dim: 40, angle: 360, color: "#ff9900", alpha: 0.5, animation: { type: "torch", speed: 5, intensity: 5 } };
const tokenDoc = makeDoc({ light: structuredClone(torch) });
const actorFake = { id: "a1", getActiveTokens: () => [{ document: tokenDoc }] };
const lamp = makeDoc({ id: "w1", name: "Rifle", flags: {} });
if (typeof toggleIlluminator === "function") {
await toggleIlluminator(actorFake, lamp);
check(lamp.flags["armas-ampliadas"]?.illuminatorOn === true, "el Iluminador no queda encendido");
check(tokenDoc.light.bright === 60 && tokenDoc.light.dim === 120 && tokenDoc.light.angle === 60, `encendido: luz ${JSON.stringify(tokenDoc.light)}`);
await toggleIlluminator(actorFake, lamp);
check(lamp.flags["armas-ampliadas"]?.illuminatorOn === false, "el Iluminador no se apaga");
check(JSON.stringify(tokenDoc.light) === JSON.stringify(torch), `apagado: la antorcha no vuelve (${JSON.stringify(tokenDoc.light)})`);
check(!tokenDoc.flags["armas-ampliadas"]?.illuminatorLight, "queda guardada la luz vieja en el token");
// Encendido de antes de la 1.57.1 (sin luz guardada): al apagar, a oscuras como antes.
const oldDoc = makeDoc({ light: { bright: 60, dim: 120, angle: 60 } });
const oldLamp = makeDoc({ id: "w2", name: "Rifle", flags: { "armas-ampliadas": { illuminatorOn: true } } });
await toggleIlluminator({ id: "a2", getActiveTokens: () => [{ document: oldDoc }] }, oldLamp);
check(oldDoc.light.bright === 0 && oldDoc.light.dim === 0, `apagado sin luz guardada: ${JSON.stringify(oldDoc.light)}`);
}

if (fail.length) {
  console.error(`fixes-1-57-1.test.mjs: ${fail.length} fallo(s)\n - ${fail.join("\n - ")}`);
  process.exit(1);
}
console.log("fixes-1-57-1.test.mjs: all assertions passed");
