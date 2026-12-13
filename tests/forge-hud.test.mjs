import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const importScript = (rel) => import(pathToFileURL(path.join(SCRIPTS, rel)).href);

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => d };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.foundry = {
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), debounce: (fn) => fn },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
globalThis.game = {
  release: { generation: 14 },
  user: { isGM: true, targets: new Set() },
  settings: { get: () => false },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k}:${JSON.stringify(d)}` }
};

const { applyUpgrade, removeUpgrade, appliedUpgrades } = await importScript("upgrades.mjs");
const { applyMaterial, removeMaterial } = await importScript("materials.mjs");
const { hudModel, hudHTML, bg3BarHTML, attackWith, toggleEquipItem } = await importScript("apps/hud.mjs");

function makeItem(init) {
  const doc = structuredClone(init);
  doc.system.properties = new Set(init.system.properties ?? []);
  const actMap = new Map(Object.entries(init.system.activities ?? {}));
  doc.system.activities = actMap;
  doc.effects = [];
  doc.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "name") doc.name = v;
      else if (k === "system.properties") doc.system.properties = new Set(v);
      else if (k === "system.price.value") doc.system.price.value = v;
      else if (k === "system.armor.value") doc.system.armor.value = v;
      else if (k === "system.strength") doc.system.strength = v;
      else if (k === "system.weight.value") doc.system.weight.value = v;
      else if (k === "system.equipped") doc.system.equipped = v;
      else if (k.startsWith("system.activities.-=")) actMap.delete(k.slice("system.activities.-=".length));
      else if (k.startsWith("system.activities.")) actMap.set(k.slice("system.activities.".length), v);
      else if (k.startsWith("flags.armas-ampliadas.")) {
        const sub = k.slice("flags.armas-ampliadas.".length);
        doc.flags["armas-ampliadas"] ??= {};
        if (sub.startsWith("-=")) delete doc.flags["armas-ampliadas"][sub.slice(2)];
        else if (sub.includes(".-=")) {
          const [p1, p2] = sub.split(".-=");
          if (doc.flags["armas-ampliadas"][p1]) delete doc.flags["armas-ampliadas"][p1][p2];
        } else if (sub.includes(".")) {
          const [p1, p2] = sub.split(".");
          doc.flags["armas-ampliadas"][p1] ??= {};
          doc.flags["armas-ampliadas"][p1][p2] = v;
        } else {
          doc.flags["armas-ampliadas"][sub] = v;
        }
      }
    }
    return doc;
  };
  doc.createEmbeddedDocuments = async (_t, list) => {
    for (const e of list) doc.effects.push({ ...e, id: `eff_${doc.effects.length}` });
  };
  doc.deleteEmbeddedDocuments = async (_t, ids) => {
    doc.effects = doc.effects.filter(e => !ids.includes(e.id));
  };
  return doc;
}

const actor = { name: "TestHero", system: { currency: { gp: 1000 } }, items: [] };

const armor = makeItem({
  id: "arm1", name: "Chain Mail", type: "equipment",
  system: { equipped: true, type: { value: "heavy" }, armor: { value: 16 }, price: { value: 75, denomination: "gp" }, weight: { value: 55 }, properties: ["stealthDisadvantage"] },
  flags: {}
});
await applyUpgrade(actor, armor, "aaQuickRelease", null, { pay: false });
assert(appliedUpgrades(armor).includes("aaQuickRelease"));
assert(armor.system.activities.has("aaQuickRel000000"));
await removeUpgrade(actor, armor, "aaQuickRelease");
assert(!appliedUpgrades(armor).includes("aaQuickRelease"));
assert(!armor.system.activities.has("aaQuickRel000000"));
assert.equal(armor.system.price.value, 75);
assert.equal(armor.name, "Chain Mail");

await applyMaterial(armor, "mithral");
assert.equal(armor.flags["armas-ampliadas"].material, "mithral");
assert(!armor.system.properties.has("stealthDisadvantage"));
await removeMaterial(armor);
assert.equal(armor.flags["armas-ampliadas"].material, undefined);
assert(armor.system.properties.has("stealthDisadvantage"));
assert.equal(armor.system.price.value, 75);
assert.equal(armor.name, "Chain Mail");

const nybArmor = makeItem({
  id: "arm2", name: "Shield of Luck", type: "equipment",
  system: {
    equipped: true, type: { value: "shield" }, properties: ["mgc"],
    activities: {
      aaNybLuck0000000: { id: "aaNybLuck0000000", name: "Lucky", activation: { type: "special" }, uses: { max: "2", spent: 1 } }
    }
  },
  flags: { "armas-ampliadas": { nybor: [{ key: "ofLuck", tier: "rare" }] } }
});
const bow = makeItem({
  id: "bow1", name: "Longbow", type: "weapon",
  system: { equipped: true, type: { value: "martialR" }, ammunition: { type: "arrow" }, properties: ["amm"], damage: { base: { number: 1, denomination: 8, types: ["piercing"] } } },
  flags: {}
});
const oiledArrows = makeItem({
  id: "arr1", name: "Arrows", type: "consumable",
  system: { type: { value: "ammo", subtype: "arrow" }, quantity: 10 },
  flags: { "armas-ampliadas": { coatedOil: { name: "Oil of Sharpness", expiresAt: Date.now() + 600000 } } }
});
actor.items = [nybArmor, bow, oiledArrows];
const m = hudModel(actor);
assert.equal(m.weapons.length, 2, "HUD should include both Nybor shield and bow");
const hudShield = m.weapons.find(w => w.id === "arm2");
assert.equal(hudShield.actions[0].usesText, "1/2", "HUD action should display remaining uses 1/2");
const hudBow = m.weapons.find(w => w.id === "bow1");
assert(hudBow.states.some(s => s.key === "oil" && s.label === "Oil of Sharpness"), "Bow should show active oil from compatible ammo");

const bg3Html = bg3BarHTML(m);
assert(!bg3Html.includes("AA.Prop."), "BG3 bar tooltip must never leak raw AA.Prop.* keys");
assert(bg3Html.includes("aa-bg3-slot-empty"), "BG3 bar should render empty BG3 grid cells");
assert(bg3Html.includes("aa-bg3-slot") && bg3Html.includes('data-aa-hud="manual"') && bg3Html.includes('data-aa-hud="pickAmmo"'), "BG3 bar should render BG3 slots, manual button and ammo selector");
// 1.60: misma altura que la barra de BG3 (sin franja encima), sin «Volver» repetido (ya está en la columna de BG3),
// sin nombres dentro de las casillas, un bloque por arma y las acciones con su icono, no con la imagen del arma.
assert(!bg3Html.includes('data-aa-hud="bg3Back"'), "el botón Volver está en la columna de BG3, no en la barra");
assert(!bg3Html.includes("aa-bg3-status-strip") && !bg3Html.includes("aa-bg3-slot-label"), "sin franja encima ni nombres en las casillas");
assert.equal((bg3Html.match(/class="aa-bg3-group"/g) ?? []).length, m.weapons.length, "un bloque de casillas por arma");
const shieldUse = bg3Html.match(/<button[^>]*data-aa-hud="use"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? "";
assert(shieldUse.includes("aa-bg3-slot-icon") && !shieldUse.includes("<img"), "las acciones llevan su icono, no la imagen del arma");
// (sin casillas de ataque en este personaje: el arco de prueba no trae actividades)
let usedCfg = null;
const bowItem = (actor.items.contents ?? [...actor.items]).find(i => i.id === "bow1");
bowItem.actor = actor;
bowItem.system.activities = { aaAttack00000000: { id: "aaAttack00000000", type: "attack", use: (cfg) => { usedCfg = cfg; return cfg; } } };
bowItem.flags.dnd5e = { last: { aaAttack00000000: { ammunition: "arr1" } } };
bowItem.setFlag = async () => {};
bowItem.getFlag = (s, k) => s === "dnd5e" && k === "last.aaAttack00000000.ammunition" ? bowItem.flags.dnd5e.last.aaAttack00000000.ammunition : undefined;
await attackWith(bowItem, "aaAttack00000000", "ranged", null);
assert.equal(usedCfg?.ammunition, "arr1", "attackWith should forward selected ammunition");

// Arsenal & 2H smart equip tests
const greatSword = makeItem({
  id: "gs1", name: "Greatsword", type: "weapon",
  system: { equipped: false, type: { value: "martialM" }, properties: ["two", "hvy"], damage: { base: { number: 2, denomination: 6, types: ["slashing"] } } },
  flags: {}
});
const heaterShield = makeItem({
  id: "sh1", name: "Heater Shield", type: "equipment",
  system: { equipped: true, type: { value: "shield" }, armor: { value: 2 } },
  flags: {}
});
actor.items = [greatSword, heaterShield, bow];
const m2 = hudModel(actor);
assert.equal(m2.unequipped.length, 1, "HUD model should list unequipped Greatsword in arsenal");
assert.equal(m2.unequipped[0].twoHanded, true, "Unequipped Greatsword should be flagged twoHanded");
const bg3WithArsenal = bg3BarHTML(m2);
assert(bg3WithArsenal.includes('data-aa-hud="toggleArsenal"'), "BG3 rail should render Arsenal toggle when unequipped weapons exist");
await toggleEquipItem(actor, greatSword);
assert.equal(greatSword.system.equipped, true, "Equipping 2H weapon should mark it equipped");
assert.equal(heaterShield.system.equipped, false, "Equipping 2H weapon should auto-stow equipped shield");
assert.equal(bow.system.equipped, false, "Equipping 2H weapon should auto-stow other equipped weapons");
await toggleEquipItem(actor, heaterShield);
assert.equal(heaterShield.system.equipped, true, "Equipping shield should mark it equipped");
assert.equal(greatSword.system.equipped, false, "Equipping shield should auto-stow 2H weapon");


// Validar que todas las páginas del manual se renderizan sin claves rotas ni undefined/NaN
{
  const fs = await import("node:fs");
  const esJson = JSON.parse(fs.readFileSync(new URL("../lang/es.json", import.meta.url), "utf8"));
  const getNest = (o, k) => k.split(".").reduce((a, c) => (a && typeof a === "object" ? a[c] : undefined), o);
  const prevLoc = game.i18n.localize;
  const prevFmt = game.i18n.format;
  game.i18n.localize = (k) => getNest(esJson, k) ?? k;
  game.i18n.format = (k, d = {}) => {
    let str = getNest(esJson, k) ?? k;
    for (const [pk, pv] of Object.entries(d)) str = str.replaceAll(`{${pk}}`, String(pv));
    return str;
  };
  try {
    CONFIG.DND5E.itemProperties ??= {};
    const { manualPages } = await import("../scripts/manual.mjs");
    const pages = manualPages();
    assert.ok(pages.length >= 29, "El manual debe generar al menos 29 páginas");
    for (const pg of pages) {
      const html = pg.text?.content ?? "";
      const rawKeys = [...html.matchAll(/\bAA\.[A-Za-z0-9_.-]+/g)];
      assert.equal(rawKeys.length, 0, `Manual página ${pg._id} tiene claves sin traducir: ${rawKeys.slice(0, 3).map(m => m[0]).join(", ")}`);
      assert.ok(!/\bundefined\b|\bNaN\b/.test(html), `Manual página ${pg._id} contiene undefined o NaN`);
    }
  } finally {
    game.i18n.localize = prevLoc;
    game.i18n.format = prevFmt;
  }
}

console.log("FORGE & HUD TESTS PASSED");
