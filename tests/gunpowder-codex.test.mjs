import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const es = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const getPath = (o, k) => k.split(".").reduce((a, p) => (a && typeof a === "object" ? a[p] : undefined), o);

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged", advancedR: "ranged" } } };
globalThis.ChatMessage = { create: async (d) => d, getSpeaker: () => ({}) };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] } };
globalThis.foundry = {
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "gcid1234", getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), mergeObject: (t, src) => { const o = structuredClone(t); for (const [k, v] of Object.entries(src || {})) o[k] = (v && typeof v === "object" && !Array.isArray(v) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) ? globalThis.foundry.utils.mergeObject(o[k], v) : structuredClone(v); return o; } },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } }
};
let rulesMode = "unified";
globalThis.game = {
  release: { generation: 14 },
  user: { id: "u1", isGM: true, targets: new Set() },
  settings: { get: (_ns, k) => (k === "firearmRules" ? rulesMode : false) },
  i18n: { lang: "es", localize: (k) => getPath(es, k) ?? k, has: (k) => getPath(es, k) !== undefined, format: (k, d = {}) => String(getPath(es, k) ?? k).replace(/\{(\w+)\}/g, (_, a) => d[a] ?? "") }
};

const { byId } = await imp("data/catalog.mjs");
const { GEAR } = await imp("data/gear.mjs");
const { GC_CRAFT_FIREARMS, GC_ENCHANTED_WEAPONS } = await imp("data/gunpowder-codex.mjs");
const { buildItem, buildGear } = await imp("build.mjs");
const { hasFreeHandForReload, llReloadWeapon, misfireOf, onGunPreAttack, onGunBuildAttack, onGunRolled, onGunUsed } = await imp("engine/guns.mjs");
const { onPreDamage, onBuildDamage } = await imp("engine/damage.mjs");
const { craftCodexAmmo, craftCodexFirearm, gunpowderDosesOf } = await imp("engine/gunsmith.mjs");
const { gunsmithHTML } = await imp("apps/gunsmith-app.mjs");

// 1. Catálogo y construcción: 17 armas + bayoneta + 5 municiones + 3 equipo + 10 encantadas
assert.ok(byId("gc-bayonet"), "gc-bayonet en catálogo");
for (const f of GC_CRAFT_FIREARMS) {
  const e = byId(f.id);
  assert.ok(e, `${f.id} en catálogo`);
  const built = buildItem(e);
  assert.ok(built.system.properties.includes("aaLLReliability"), `${f.id} tiene aaLLReliability`);
  assert.ok(built.system.properties.includes("aaMisfire"), `${f.id} tiene aaMisfire`);
  assert.equal(built.system.activities.aaReload00000000?.activation?.type, "bonus", `${f.id} recarga por bonus action`);
}
for (const w of GC_ENCHANTED_WEAPONS) {
  const built = buildItem(byId(w.id));
  assert.ok(built, `${w.id} se construye`);
}
for (const gid of ["gc-gunpowder-horn", "gc-gunpowder-keg", "gc-bomb"]) {
  const g = GEAR.find(x => x.id === gid);
  assert.ok(g && buildGear(g), `${gid} en GEAR y se construye`);
}

// 2. Regla de mano libre al recargar
const mkActor = (items = [], rollVal = 15) => {
  const act = {
    name: "Pistolero", uuid: "Actor.gc1", type: "character", isOwner: true,
    items,
    system: { abilities: { dex: { mod: 3 }, int: { mod: 2 } }, attributes: { prof: 3 }, currency: { pp: 0, gp: 5000, ep: 0, sp: 0, cp: 0 } },
    flags: {},
    getFlag: (ns, k) => act.flags[ns]?.[k],
    setFlag: async (ns, k, v) => {
      const parts = k.split(".");
      let cur = (act.flags[ns] ??= {});
      while (parts.length > 1) cur = (cur[parts.shift()] ??= {});
      cur[parts[0]] = v;
    },
    update: async (patch) => {
      for (const [k, v] of Object.entries(patch)) {
        if (k === "system.currency") act.system.currency = v;
      }
    },
    rollToolCheck: async () => [{ total: rollVal }],
    createEmbeddedDocuments: async (_t, docs) => {
      for (const d of docs) {
        const created = { ...d, id: `new_${items.length + 1}`, actor: act, update: async (p) => { if (p["system.quantity"] !== undefined) created.system.quantity = p["system.quantity"]; } };
        items.push(created);
      }
    }
  };
  act.items.get = (id) => act.items.find(x => x.id === id);
  return act;
};

const revBuilt = buildItem(byId("gc-revolver"));
const pistol = { ...revBuilt, id: "rev1", system: { ...revBuilt.system, properties: new Set(revBuilt.system.properties), equipped: true }, flags: { "armas-ampliadas": { ...revBuilt.flags["armas-ampliadas"], llReload: 0 } }, update: async (p) => { pistol.flags["armas-ampliadas"].llReload = p["flags.armas-ampliadas.llReload"]; } };
const shield = { id: "sh1", name: "Escudo", type: "equipment", system: { equipped: true, type: { value: "shield" } } };
const actorWithShield = mkActor([pistol, shield]);
pistol.actor = actorWithShield;
assert.equal(hasFreeHandForReload(actorWithShield, pistol), false, "Con escudo equipado no hay mano libre");
assert.equal(await llReloadWeapon(pistol), 0, "Bloquea recarga sin mano libre");

shield.system.equipped = false;
assert.equal(hasFreeHandForReload(actorWithShield, pistol), true, "Al guardar escudo queda mano libre");
assert.equal(await llReloadWeapon(pistol), 6, "Recarga completa con mano libre");

// 3. Cartuchos alquímicos (+2 misfire, +2d6 trueno/fuego) y armas encantadas
rulesMode = "classic";
const concAmmo = buildItem(byId("gc-concussive-cartridge"));
assert.equal(misfireOf(pistol, actorWithShield, concAmmo), 3, "Cartucho concusivo suma +2 al fallo (1 -> 3)");
rulesMode = "unified";

const dmgCfg = { subject: { item: pistol, actor: actorWithShield }, ammunition: concAmmo, rolls: [{ parts: ["2d8"], options: {} }] };
onPreDamage(dmgCfg);
assert.ok(dmgCfg.rolls.some(r => r.parts.includes("2d6") && r.options?.type === "thunder"), "Cartucho concusivo añade 2d6 thunder");

const reaperBuilt = buildItem(byId("gc-reapers-hand"));
const reaper = { ...reaperBuilt, id: "reap1", system: { ...reaperBuilt.system, properties: new Set(reaperBuilt.system.properties) } };
const goodTarget = { actor: { system: { details: { alignment: "Lawful Good" } } } };
globalThis.game.user.targets = new Set([goodTarget]);
const reaperCfg = { subject: { item: reaper, actor: actorWithShield }, rolls: [{ parts: ["2d8"], options: {} }] };
onPreDamage(reaperCfg);
assert.ok(reaperCfg.rolls.some(r => r.parts.includes("2d10") && r.options?.type === "psychic"), "Reaper's Hand añade 2d10 psychic vs criatura buena");
globalThis.game.user.targets = new Set();

const fierceBuilt = buildItem(byId("gc-fiercebane-rifle"));
const fierce = { ...fierceBuilt, id: "fierce1", system: { ...fierceBuilt.system, properties: new Set(fierceBuilt.system.properties) } };
const fierceRollCfg = { parts: ["2d10"], isCritical: true, options: {} };
onBuildDamage({ subject: { item: fierce, actor: actorWithShield }, isCritical: true }, fierceRollCfg, 0);
assert.ok(fierceRollCfg.parts.includes("1d10[radiant]"), "Fiercebane Rifle añade 1d10[radiant] en crítico");

// 4. Fabricación en Banco de Armero
const kit = { id: "kit1", name: "Gunsmith's Kit", type: "tool", system: { identifier: "gunsmith", proficiencyMultiplier: 1 } };
const horn = { ...buildGear(GEAR.find(g => g.id === "gc-gunpowder-horn")), id: "horn1", update: async (p) => { if (p["system.uses.spent"] !== undefined) horn.system.uses.spent = p["system.uses.spent"]; } };
const smith = mkActor([kit, horn], 15);
assert.equal(gunpowderDosesOf(smith), 100, "Cuerno empieza con 100 dosis");

const resCart = await craftCodexAmmo(smith, "cartridge", { mode: "gritty", rest: "long" });
assert.equal(resCart.ok, true);
assert.equal(resCart.qty, 15, "Fabrica 15 cartuchos con tirada 15");
assert.equal(gunpowderDosesOf(smith), 85, "Consume 15 dosis de pólvora");

const resConc = await craftCodexAmmo(smith, "concussive", { mode: "gritty" });
assert.equal(resConc.ok, true);
assert.equal(resConc.qty, 3, "Fabrica floor(15/5) = 3 cartuchos concusivos");

const failSmith = mkActor([kit], 10);
const resFail = await craftCodexFirearm(failSmith, "gc-arquebus");
assert.equal(resFail.ok, false);
assert.equal(resFail.lostGp, 12.5, "Pierde 1/4 del coste al fallar fabricación de arma");
assert.equal(failSmith.flags["armas-ampliadas"].gcCraftFail["gc-arquebus"], true, "Marca ventaja para el siguiente intento");

const html = gunsmithHTML(smith, { selected: new Set(), maintaining: false, changes: 0, modItemId: null });
assert.ok(html.includes("craftFirearm") && html.includes("craftAmmo"), "gunsmithHTML renderiza sección de Fabricación");


// 5. Pulido de armas encantadas del Codex (extraParts, Cowboy's Sidearm, Songfire, Smoking Gun)
const smokingBuilt = buildItem(byId("gc-smoking-gun"));
assert.ok(smokingBuilt.system.activities.aaAttack00000000.damage.parts.some(p => p.number === 1 && p.denomination === 10 && p.types.includes("necrotic")), "Smoking Gun incluye +1d10 necrótico en ataque base");
const winterBuilt = buildItem(byId("gc-winters-breath"));
assert.ok(winterBuilt.system.activities.aaAttack00000000.damage.parts.some(p => p.number === 1 && p.denomination === 6 && p.types.includes("cold")), "Winter's Breath incluye +1d6 frío en ataque base");

const smokingItem = {
  ...smokingBuilt, id: "smk1", actor: actorWithShield,
  system: { ...smokingBuilt.system, properties: new Set(smokingBuilt.system.properties), uses: { max: "1", spent: 1 } }
};
assert.equal(onGunPreAttack({ subject: { item: smokingItem, actor: actorWithShield } }), false, "Smoking Gun bloquea ataques tras gastar la sobrecarga");

const cowboyBuilt = buildItem(byId("gc-cowboys-sidearm"));
const cowboyItem = {
  ...cowboyBuilt, id: "cwb1", actor: actorWithShield,
  flags: structuredClone(cowboyBuilt.flags),
  system: { ...cowboyBuilt.system, properties: new Set(cowboyBuilt.system.properties) },
  setFlag: async (ns, k, v) => { (cowboyItem.flags[ns] ??= {})[k] = v; }
};
await onGunUsed({ id: "aaGcCowboy000000", item: cowboyItem, actor: actorWithShield });
assert.equal(cowboyItem.flags["armas-ampliadas"].gcCowboyAdv, true, "Cowboy's Sidearm activa ventaja");
const cbCfg = { options: {} };
onGunBuildAttack({ subject: { item: cowboyItem, actor: actorWithShield } }, cbCfg);
assert.equal(cbCfg.options.advantage, true, "onGunBuildAttack aplica ventaja de Cowboy's Sidearm");
await onGunRolled([{ options: {} }], { subject: { item: cowboyItem, actor: actorWithShield } });
assert.equal(cowboyItem.flags["armas-ampliadas"].gcCowboyAdv, false, "Cowboy's Sidearm consume la ventaja tras tirar");

const songBuilt = buildItem(byId("gc-songfire"));
const songItem = {
  ...songBuilt, id: "sng1", actor: actorWithShield,
  flags: structuredClone(songBuilt.flags),
  system: { ...songBuilt.system, properties: new Set(songBuilt.system.properties) },
  setFlag: async (ns, k, v) => { (songItem.flags[ns] ??= {})[k] = v; }
};
await onGunUsed({ id: "aaGcSongfire0000", item: songItem, actor: actorWithShield });
const sngAtkCfg = { options: {}, parts: [] };
onGunBuildAttack({ subject: { item: songItem, actor: actorWithShield } }, sngAtkCfg);
assert.ok(sngAtkCfg.parts.includes("@abilities.cha.mod"), "Songfire añade +CAR al ataque");
const sngDmgCfg = { subject: { item: songItem, actor: actorWithShield }, rolls: [{ parts: ["1d10"], options: {} }] };
onPreDamage(sngDmgCfg);
assert.ok(sngDmgCfg.rolls[0].parts.includes("@abilities.cha.mod"), "Songfire añade +CAR al daño");

console.log("gunpowder-codex: all assertions passed");
