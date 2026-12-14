import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const esRaw = JSON.parse(readFileSync(new URL("../lang/es.json", import.meta.url), "utf8"));
const flat = (obj, pfx = "") => Object.entries(obj).reduce((a, [k, v]) => {
  const key = pfx ? `${pfx}.${k}` : k;
  return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a);
}, {});
const ES = flat(esRaw);

globalThis.foundry = {
  applications: { api: { ApplicationV2: class {}, DialogV2: {} } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => JSON.parse(JSON.stringify(x)),
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => {
      const ks = p.split("."), last = ks.pop();
      let cur = o;
      for (const k of ks) cur = (cur[k] ??= {});
      cur[last] = v;
    }
  }
};
globalThis.game = {
  i18n: {
    lang: "es",
    localize: (k) => ES[k] ?? k,
    format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k)
  },
  time: { worldTime: 1000 },
  settings: { get: () => true }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async () => ({}) };
globalThis.ui = { notifications: { info: () => {}, warn: () => {}, error: () => {} } };
// Tirada controlable: el d20 sale lo que diga D20 y se suma el resto de la fórmula.
let D20 = 10;
globalThis.Roll = class {
  constructor(formula, data = {}) { this.formula = formula; this.data = data; }
  async evaluate() {
    const f = this.formula.replace(/@(\w+)/g, (_, k) => String(this.data[k] ?? 0)).replace("1d20", String(D20));
    this.total = Function(`return (${f})`)();
    return this;
  }
  async toMessage() { return {}; }
};

// 1.73.0: banco de armero (Locked & Loaded): mantener varias armas, sabotear, reparar, acoplar y quitar mods.
const { GEAR } = await import("../scripts/data/gear.mjs");
const { byId } = await import("../scripts/data/catalog.mjs");
const { buildItem, buildGear } = await import("../scripts/build.mjs");
const { llRelOf, llMaxRel, onGunPreAttack, llQualityOf } = await import("../scripts/engine/guns.mjs");
const { appliedUpgrades } = await import("../scripts/upgrades.mjs");
const G = await import("../scripts/engine/gunsmith.mjs");

function makeItem(doc, actor) {
  const item = globalThis.foundry.utils.deepClone(doc);
  item.id = item._id ?? Math.random().toString(36).slice(2, 18);
  item.uuid = `Actor.x.Item.${item.id}`;
  item.actor = actor; item.isOwner = true;
  item.flags ??= {};
  item.system.properties = new Set(item.system.properties ?? []);
  item.system.activities = new Map(Object.entries(item.system.activities ?? {}));
  item.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "system.properties") item.system.properties = new Set(v);
      else if (k.includes(".-=")) { const [parent, del] = k.split(".-="); const o = globalThis.foundry.utils.getProperty(item, parent); if (o) delete o[del]; }
      else globalThis.foundry.utils.setProperty(item, k, v);
    }
    return item;
  };
  item.setFlag = async (ns, k, v) => { (item.flags[ns] ??= {})[k] = v; return item; };
  item.unsetFlag = async (ns, k) => { delete item.flags?.[ns]?.[k]; return item; };
  item.delete = async () => { actor.items = actor.items.filter(x => x !== item); };
  return item;
}
const actor = { name: "Pistolera", isOwner: true, items: [], system: { abilities: { dex: { mod: 2 } }, attributes: { prof: 3 }, currency: { gp: 0 } } };
actor.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const it = makeItem(d, actor); actor.items.push(it); return it; });
const add = (doc, qty) => { const it = makeItem(doc, actor); if (qty) it.system.quantity = qty; actor.items.push(it); return it; };
const gun = (id) => add(buildItem(byId(id)));
const gear = (id, qty) => add(buildGear(GEAR.find(g => g.id === id)), qty);

// La competencia con el kit de armero existe en dnd5e: herramienta «gunsmith» (Destreza), como las de ladrón o herrero.
const { registerTools } = await import("../scripts/registry.mjs");
const { stableId } = await import("../scripts/build.mjs");
CONFIG.DND5E.tools = { thief: { ability: "dex", id: "x" } };
registerTools();
assert.deepEqual(CONFIG.DND5E.tools.gunsmith, { ability: "dex", id: `Compendium.armas-ampliadas.equipo.Item.${stableId("ll-gunsmiths-kit")}` });
const kitDoc = buildGear(GEAR.find(g => g.id === "ll-gunsmiths-kit"));
assert.equal(kitDoc.system.type.baseItem, "gunsmith", "el kit es la herramienta «gunsmith»");
assert.equal(kitDoc.system.type.value, "art", "herramientas de artesano");
assert.equal(kitDoc.system.ability, "dex");
assert.equal(kitDoc.system.proficient, null, "la competencia sale de la ficha del personaje");
assert.ok(kitDoc.system.activities.aaGearUse0000000, "usar el kit abre el banco de armero");

// Cuántas armas por mantenimiento y CD de reparación.
assert.equal(G.maintainLimit(actor), 2, "tantas armas como el modificador de Destreza");
assert.equal(G.maintainLimit({ system: { abilities: { dex: { mod: -1 } } } }), 1, "mínimo 1");
const dart = gun("ll-dart-rifle"), cyclone = gun("ll-cyclone"), thunder = gun("ll-thunder-cannon");
assert.equal(G.repairDC(dart), 10, "arma de fuego simple: CD 10");
assert.equal(G.repairDC(cyclone), 15, "marcial: CD 15");
assert.equal(G.repairDC(thunder), 20, "pieza de artillería (asedio): CD 20");
assert.deepEqual(G.gunsmithFirearms(actor).map(i => i.id), [dart.id, cyclone.id, thunder.id]);

// Sin kit no hay banco.
assert.equal(await G.maintainFirearms(actor, [dart]), 0, "sin kit de armero no se mantiene");
const kit = gear("ll-gunsmiths-kit");
assert.equal(G.gunsmithKitOf(actor), kit);

// Mantener varias armas a la vez: tantas como el modificador de Destreza, 1 aceite por arma.
const oil = gear("ll-gun-oil", 5);
for (const g of [dart, cyclone, thunder]) await g.setFlag("armas-ampliadas", "llRel", 1);
assert.equal(await G.maintainFirearms(actor, [dart, cyclone, thunder]), 2, "con DES +2 se mantienen 2");
assert.equal(llRelOf(dart), llMaxRel(dart)); assert.equal(llRelOf(cyclone), llMaxRel(cyclone)); assert.equal(llRelOf(thunder), 1);
assert.equal(oil.system.quantity, 3, "1 aceite por arma mantenida");

// Sabotear: no dispara hasta que se mantenga o se repare.
const ranged = (item) => ({ subject: { item, attack: { type: { value: "ranged" } } } });
await G.sabotageFirearm(actor, dart);
assert.equal(G.isSabotaged(dart), true);
assert.equal(onGunPreAttack(ranged(dart)), false, "un arma saboteada no hace ataques a distancia");
await G.maintainFirearms(actor, [dart]);
assert.equal(G.isSabotaged(dart), false, "el mantenimiento arregla el sabotaje");

// Reparar saboteada con la prueba del kit.
await G.sabotageFirearm(actor, cyclone);
D20 = 5;  // 5 + DES 2 + 0 = 7 < 15
assert.equal((await G.repairFirearm(actor, cyclone)).success, false);
assert.equal(G.isSabotaged(cyclone), true);
kit.system.proficient = 1; D20 = 10;  // 10 + 2 + 3 = 15
const ok = await G.repairFirearm(actor, cyclone);
assert.equal(ok.success, true); assert.equal(ok.dc, 15); assert.equal(ok.total, 15);
assert.equal(G.isSabotaged(cyclone), false);

// Con dnd5e, la prueba es la tirada de herramienta del actor (con su competencia, ventaja y bonificadores).
const calls = [];
actor.rollToolCheck = async (config, _dialog, message) => { calls.push({ config, message }); return [{ total: 18 }]; };
await G.sabotageFirearm(actor, cyclone);
const viaTool = await G.repairFirearm(actor, cyclone);
assert.equal(viaTool.total, 18);
assert.equal(calls[0].config.tool, "gunsmith"); assert.equal(calls[0].config.ability, "dex"); assert.equal(calls[0].config.target, 15);
actor.rollToolCheck = async () => null;
await G.sabotageFirearm(actor, cyclone);
assert.equal((await G.repairFirearm(actor, cyclone)).error, "cancelled", "si se cancela la tirada no cambia nada");
assert.equal(G.isSabotaged(cyclone), true);
delete actor.rollToolCheck;
await cyclone.unsetFlag("armas-ampliadas", "llSabotaged");

// Calidad rota: con éxito queda pobre; si falla, se rompe para siempre.
await dart.setFlag("armas-ampliadas", "llQuality", "broken");
D20 = 6;  // 6 + 2 + 3 = 11 ≥ 10
assert.equal((await G.repairFirearm(actor, dart)).success, true);
assert.equal(llQualityOf(dart), "poor", "reparada, queda de calidad pobre");
await thunder.setFlag("armas-ampliadas", "llQuality", "broken");
D20 = 2;  // 2 + 2 + 3 = 7 < 20
const fail = await G.repairFirearm(actor, thunder);
assert.equal(fail.success, false); assert.equal(G.isRuined(thunder), true, "si falla, se rompe para siempre");
assert.equal(onGunPreAttack(ranged(thunder)), false, "un arma inservible no dispara");
assert.equal((await G.repairFirearm(actor, thunder)).error, "ruined", "no se puede volver a reparar");

// Mods desde el inventario: una ranura por tipo; quitarlo lo devuelve al inventario.
const suppressor = gear("mod-suppressor");
const knockout = gear("mod-knockout-barrel");
const slots = G.modSlotsOf(cyclone);
assert.deepEqual(Object.keys(slots).sort(), ["barrel", "frame", "gear", "receiver", "sight"]);
assert.equal(slots.barrel, null);
assert.deepEqual(G.attachableMods(actor, cyclone, "barrel").map(i => i.id).sort(), [suppressor.id, knockout.id].sort());
const r1 = await G.attachMod(actor, cyclone, suppressor);
assert.equal(r1.ok, true, r1.error);
assert.equal(G.modSlotsOf(cyclone).barrel, "aaModSuppressor");
assert.ok(!actor.items.includes(suppressor), "el mod se gasta del inventario");
assert.deepEqual(appliedUpgrades(cyclone), ["aaModSuppressor"]);
assert.equal((await G.attachMod(actor, cyclone, knockout)).ok, false, "sólo un mod de cada tipo");
assert.equal(G.attachableMods(actor, cyclone, "barrel").length, 0, "con la ranura ocupada no se ofrece otro");
const r2 = await G.detachMod(actor, cyclone, "aaModSuppressor");
assert.equal(r2.ok, true);
assert.equal(G.modSlotsOf(cyclone).barrel, null);
assert.ok(actor.items.some(i => i.flags?.["armas-ampliadas"]?.forUpgrade === "aaModSuppressor"), "el mod vuelve al inventario");

// Fuera del mantenimiento: tantos cambios de mods como el modificador de Destreza (1 minuto).
assert.equal(G.modChangeLimit(actor, { maintaining: false }), 2);
assert.equal(G.modChangeLimit(actor, { maintaining: true }), Infinity);
// La ventana: estado de las armas, botón de mantener con el límite, ranuras de mods y sabotaje.
globalThis.foundry.applications.api.ApplicationV2 ??= class {};
globalThis.Hooks ??= { on() {}, off() {}, once() {} };
game.user = { targets: new Set(), isGM: false, id: "u1" };
const { gunsmithHTML } = await import("../scripts/apps/gunsmith-app.mjs");
await cyclone.setFlag("armas-ampliadas", "llSabotaged", true);
const html = gunsmithHTML(actor, { selected: new Set([dart.id]), maintaining: false, changes: 0, modItemId: cyclone.id });
assert.match(html, /Mantener \(1\/2\)/, "botón de mantener con las elegidas y el límite");
assert.match(html, /Reparar \(CD 15\)/, "la saboteada se puede reparar");
assert.match(html, /Inservible/, "el cañón roto para siempre lo dice");
for (const slot of ["Cañón", "Armazón", "Equipo", "Receptor", "Mira"]) assert(html.includes(slot), `ranura ${slot}`);
assert.match(html, /Cambios de mods: 2 de 2/);
assert.match(html, /Marca como objetivo/, "sin objetivos, explica cómo sabotear");
assert.match(gunsmithHTML({ ...actor, items: [] }, { selected: new Set(), maintaining: false, changes: 0 }), /kit de armero/, "sin kit, lo dice");
// 1.74.0: el icono del kit existe en Foundry (el de tenazas daba 404).
assert.equal(buildGear(GEAR.find(g => g.id === "ll-gunsmiths-kit")).img, "icons/tools/hand/wrench-steel.webp");
console.log("gunsmith: OK");
