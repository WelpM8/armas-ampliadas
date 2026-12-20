// Recubrimientos de hierba (2.7.6): las hierbas que se untan en un arma o munición no se ingieren; se aplican al arma
// y el motor de la Armería suma su daño, pide su salvación al impactar y las caduca, como los aceites.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const MODULE_ID = "armas-ampliadas";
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


const { herbItemData } = await import("../scripts/herbolario/data/hamund-herbs.mjs");
const { HERB_COATINGS, isHerbCoating } = await import("../scripts/herbolario/data/herb-coatings.mjs");
const { applyHerbCoating, coatingCandidates, expireHerbCoatings, coatingOf } = await import("../scripts/engine/herb-coatings.mjs");
const { handleSheetHerbUse, useHamundHerb } = await import("../scripts/herbolario/hamund.mjs");
const { onPreDamage, onBuildDamage, onDamageRolled } = await import("../scripts/engine/damage.mjs");
const { onBuildAttack } = await import("../scripts/engine/attack.mjs");
const { onCardAction } = await import("../scripts/engine/cards.mjs");
const { touched } = await import("../scripts/engine/util.mjs");

function makeItem(doc, actor = null) {
  const item = globalThis.foundry.utils.deepClone(doc);
  item.id = item._id ?? Math.random().toString(36).slice(2, 18);
  item.uuid = `Item.${item.id}`;
  item.actor = actor;
  item.flags ??= {};
  item.system.properties = new Set(item.system.properties ?? []);
  item.update = async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k === "system.properties") item.system.properties = new Set(v);
      else if (k.includes(".-=")) { const [parent, del] = k.split(".-="); const o = globalThis.foundry.utils.getProperty(item, parent); if (o) delete o[del]; }
      else globalThis.foundry.utils.setProperty(item, k, v);
    }
    return item;
  };
  return item;
}
const flags = {};
const actor = { id: "a1", name: "Kaelen", uuid: "Actor.a1", flags, items: [], getFlag: (ns, k) => flags[ns]?.[k], setFlag: async (ns, k, v) => { (flags[ns] ??= {})[k] = v; }, unsetFlag: async (ns, k) => { if (flags[ns]) delete flags[ns][k]; }, system: { abilities: { str: { mod: 3 }, dex: { mod: 2 } }, attributes: { prof: 2 } } };
const sword = makeItem({ name: "Espada larga", type: "weapon", flags: {}, system: { type: { value: "martialM" }, properties: [], damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } } }, actor);
const mace = makeItem({ name: "Maza", type: "weapon", flags: {}, system: { type: { value: "simpleM" }, properties: [], damage: { base: { number: 1, denomination: 6, types: ["bludgeoning"] } } } }, actor);
const bow = makeItem({ name: "Arco largo", type: "weapon", flags: {}, system: { type: { value: "martialR" }, properties: [], damage: { base: { number: 1, denomination: 8, types: ["piercing"] } } } }, actor);
const arrows = makeItem({ name: "Flechas", type: "consumable", flags: {}, system: { type: { value: "ammo" }, quantity: 20, properties: [], damage: { base: { types: ["piercing"] } } } }, actor);
actor.items = [sword, mace, bow, arrows];
const herb = (id) => makeItem({ ...herbItemData(id, 1) }, actor);

// 1. No se ingieren: ni hierba activa ni toxicidad; la ventana lanza la actividad del objeto.
assert.ok(isHerbCoating("mudBane") && isHerbCoating("icicleMoss") && !isHerbCoating("healingHerb"));
const sheet = await handleSheetHerbUse(actor, herb("mudBane"));
assert.equal(sheet.coating, true);
assert.equal(flags[MODULE_ID]?.hamundActive, undefined, "recubrir no cuenta como hierba ingerida");
assert.equal((await useHamundHerb(actor, herb("mudBane"))).reason, "coating");

// 2. Candidatos: armas cuerpo a cuerpo y munición; respeta los tipos de daño y «solo munición».
assert.deepEqual(coatingCandidates(actor, "icicleMoss").map(i => i.name).sort(), ["Espada larga", "Flechas", "Maza"]);
assert.deepEqual(coatingCandidates(actor, "peacekeepersLily").map(i => i.name).sort(), ["Espada larga", "Flechas"], "solo cortante o perforante");
assert.deepEqual(coatingCandidates(actor, "merrowTrap").map(i => i.name), ["Flechas"], "solo munición");

// 3. Aplicar: marca el arma, la hace mágica y el motor la ve.
await applyHerbCoating(actor, herb("icicleMoss"), sword);
const c = coatingOf(sword);
assert.equal(c.herb, "icicleMoss");
assert.equal(c.seconds, 3600);
assert.ok(sword.system.properties.has("mgc") && c && sword.flags[MODULE_ID].mgcBase === false, "mágica, y consta que no lo era antes");
assert.ok(touched(sword), "el motor procesa el arma recubierta");

// 4. Daño extra al primer impacto de cada turno.
const target = { actor: { name: "Goblin", uuid: "Actor.gob", system: { details: { type: { value: "humanoid" } }, traits: { dr: { value: new Set() }, di: { value: new Set() } } } } };
const dmgCfg = () => ({ workflow: { targets: new Set([{ document: target }]) }, rolls: [{ parts: ["1d8", "@mod"], options: { type: "slashing", types: ["slashing"], properties: [] } }], subject: { item: sword, actor, type: "attack" } });
let cfg = dmgCfg();
onPreDamage(cfg);
const extraRoll = cfg.rolls.find(r => r.parts?.[0] === "1d8" && r.options?.type === "cold");
assert.ok(extraRoll, "suma 1d8 de frío");
globalThis.game.user = { isGM: true, targets: new Set() };
globalThis.game.combat = { started: true, id: "c1", round: 1, turn: 0 };
cfg = dmgCfg(); onPreDamage(cfg);
assert.ok(cfg.rolls.some(r => r.options?.type === "cold"), "primer impacto del turno: sí");
onDamageRolled([{ total: 9 }], { workflow: { targets: new Set([{ document: target }]) }, subject: { item: sword, actor, type: "attack" } });
cfg = dmgCfg(); onPreDamage(cfg);
assert.ok(!cfg.rolls.some(r => r.options?.type === "cold"), "segundo impacto del mismo turno: no");
globalThis.game.combat.turn = 1;
cfg = dmgCfg(); onPreDamage(cfg);
assert.ok(cfg.rolls.some(r => r.options?.type === "cold"), "turno siguiente: otra vez");
// Con Midi-QOL va en la tirada base y onBuildDamage lo repone sin duplicar si la configuración se reconstruye.
globalThis.game.modules = { get: (id) => (id === "midi-qol" ? { active: true } : null) };
const built = { parts: ["1d8", "@mod"], options: { type: "slashing", types: ["slashing"] } };
onBuildDamage({ subject: { item: sword, actor, type: "attack" }, workflow: { targets: new Set([{ document: target }]) } }, built, 0);
onBuildDamage({ subject: { item: sword, actor, type: "attack" }, workflow: { targets: new Set([{ document: target }]) } }, built, 0);
assert.equal(built.parts.filter(p => p === "1d8[cold]").length, 1, "una sola vez");
// Mismo tipo que el arma (ácido con ácido): con Midi-QOL tampoco se duplica entre onPreDamage y onBuildDamage.
{
  const acidBlade = makeItem({ name: "Hoja ácida", type: "weapon", flags: {}, system: { type: { value: "martialM" }, properties: [], damage: { base: { number: 1, denomination: 8, types: ["acid"] } } } }, actor);
  actor.items.push(acidBlade);
  await applyHerbCoating(actor, herb("jellyfishVine"), acidBlade);
  globalThis.game.combat.turn = 7;
  const pre = { workflow: { targets: new Set([{ document: target }]) }, rolls: [{ parts: ["1d8", "@mod"], options: { type: "acid", types: ["acid"], properties: [] } }], subject: { item: acidBlade, actor, type: "attack" } };
  onPreDamage(pre);
  const parts = pre.rolls[0].parts;
  onBuildDamage({ subject: { item: acidBlade, actor, type: "attack" }, workflow: { targets: new Set([{ document: target }]) } }, { parts, options: { type: "acid", types: ["acid"] } }, 0);
  assert.equal(parts.filter(p => /^1d8(\[acid\])?$/.test(p)).length, 2, "el dado del arma y un solo 1d8 de la hierba");
}
globalThis.game.modules = { get: () => null };
delete globalThis.game.combat;

// 5. Nota en la tirada de ataque.
const atk = { parts: [], options: {}, subject: { item: sword, actor, type: "attack" } };
onBuildAttack({ subject: { item: sword, actor, type: "attack" } }, atk);
assert.ok((atk.options.aaNotes ?? []).some(n => n.includes(HERB_COATINGS.icicleMoss.note.es)), "recordatorio en el ataque");

// 6. Salvación al impactar con su botón; si falla, el estado.
const dagger = makeItem({ name: "Daga", type: "weapon", flags: {}, system: { type: { value: "simpleM" }, properties: [], damage: { base: { number: 1, denomination: 4, types: ["piercing"] } } } }, actor);
actor.items.push(dagger);
await applyHerbCoating(actor, herb("mudBane"), dagger);
const cards = [];
globalThis.ChatMessage = { create: async (d) => { cards.push(d); return d; }, getSpeaker: () => ({}) };
onDamageRolled([{ total: 3 }], { workflow: { targets: new Set([{ document: target }]) }, subject: { item: dagger, actor, type: "attack" } });
const saveCard = cards.find(d => d.flags?.[MODULE_ID]?.kind === "herbCoatSave");
assert.ok(saveCard, "tarjeta de salvación");
assert.match(saveCard.content, /data-aa-action="aa-herb-coat-save"/);
assert.match(saveCard.content, /CD 18/);
let toggled = null;
const victim = { name: "Goblin", isOwner: true, rollSavingThrow: async () => [{ total: 5 }], toggleStatusEffect: async (s) => { toggled = s; } };
globalThis.fromUuid = async () => victim;
await onCardAction({ content: saveCard.content, update: async () => {} }, "aa-herb-coat-save", { target: "Actor.gob", ability: "con", dc: 18, status: "poisoned", herb: "mudBane" });
assert.equal(toggled, "poisoned");

// 7. Golden Pine solo contra dragones; Icestone Trunk no pide salvación a quien resiste el frío.
const pine = makeItem({ name: "Lanza", type: "weapon", flags: {}, system: { type: { value: "simpleM" }, properties: [], damage: { base: { types: ["piercing"] } } } }, actor);
await applyHerbCoating(actor, herb("goldenPine"), pine);
cards.length = 0;
onDamageRolled([{ total: 3 }], { workflow: { targets: new Set([{ document: target }]) }, subject: { item: pine, actor, type: "attack" } });
assert.equal(cards.filter(d => d.flags?.[MODULE_ID]?.kind === "herbCoatSave").length, 0, "no contra un goblin");
const dragon = { actor: { name: "Dragón", uuid: "Actor.dr", system: { details: { type: { value: "dragon" } }, traits: { dr: { value: new Set() }, di: { value: new Set() } } } } };
onDamageRolled([{ total: 3 }], { workflow: { targets: new Set([{ document: dragon }]) }, subject: { item: pine, actor, type: "attack" } });
assert.equal(cards.filter(d => d.flags?.[MODULE_ID]?.kind === "herbCoatSave").length, 1, "sí contra un dragón");
const ice = makeItem({ name: "Hacha", type: "weapon", flags: {}, system: { type: { value: "martialM" }, properties: [], damage: { base: { types: ["slashing"] } } } }, actor);
await applyHerbCoating(actor, herb("icestoneTrunk"), ice);
cards.length = 0;
const yeti = { actor: { name: "Yeti", uuid: "Actor.y", system: { details: { type: { value: "monstrosity" } }, traits: { dr: { value: new Set() }, di: { value: new Set(["cold"]) } } } } };
onDamageRolled([{ total: 3 }], { workflow: { targets: new Set([{ document: yeti }]) }, subject: { item: ice, actor, type: "attack" } });
assert.equal(cards.filter(d => d.flags?.[MODULE_ID]?.kind === "herbCoatSave").length, 0, "la supera automáticamente");

// 8. Plateada; reemplazar un recubrimiento devuelve las propiedades del anterior.
const club = makeItem({ name: "Garrote", type: "weapon", flags: {}, system: { type: { value: "simpleM" }, properties: [], damage: { base: { types: ["bludgeoning"] } } } }, actor);
await applyHerbCoating(actor, herb("silverRoot"), club);
assert.ok(club.system.properties.has("sil") && club.system.properties.has("mgc"));
await applyHerbCoating(actor, herb("mudBane"), club);
assert.ok(!club.system.properties.has("sil") && !club.system.properties.has("mgc"), "Mud Bane no es mágica ni plateada");

// 9. Caducan con el tiempo (y las «hasta descansar» con el descanso largo); las permanentes no.
const t0 = globalThis.game.time.worldTime;
globalThis.game.time.worldTime = t0 + 601;
await expireHerbCoatings(actor, { notify: false });
assert.equal(coatingOf(dagger), null, "Mud Bane (10 min) caducó");
assert.ok(coatingOf(sword), "Icicle Moss (1 h) sigue");
assert.ok(sword.system.properties.has("mgc"));
globalThis.game.time.worldTime = t0 + 3601;
await expireHerbCoatings(actor, { notify: false });
assert.equal(coatingOf(sword), null);
assert.ok(!sword.system.properties.has("mgc"), "quita la magia que había puesto");
await applyHerbCoating(actor, herb("merrowTrap"), arrows);
await applyHerbCoating(actor, herb("specterflower"), bow);
globalThis.game.time.worldTime = t0 + 999999;
await expireHerbCoatings(actor, { notify: false });
assert.ok(coatingOf(arrows) && coatingOf(bow), "permanente y «hasta descansar» siguen");
await expireHerbCoatings(actor, { notify: false, longRest: true });
assert.ok(coatingOf(arrows), "la permanente sigue tras descansar");
assert.equal(coatingOf(bow), null, "Specterflower termina con el descanso largo");
// 10. El HUD muestra el recubrimiento (etiqueta de estado y fila de mejoras) con su tiempo restante.
{
  const { coatingHudInfo } = await import("../scripts/engine/herb-coatings.mjs");
  const { statesOf, upgradesOf } = await import("../scripts/apps/hud.mjs");
  const blade = makeItem({ name: "Cimitarra", type: "weapon", flags: {}, system: { type: { value: "martialM" }, properties: [], damage: { base: { types: ["slashing"] } } } }, actor);
  actor.items.push(blade);
  globalThis.game.time.worldTime = 50000;
  await applyHerbCoating(actor, herb("fireFlower"), blade);
  globalThis.game.time.worldTime = 50000 + 1200;
  const info = coatingHudInfo(blade);
  assert.equal(info.remMin, 40);
  assert.equal(info.note, HERB_COATINGS.fireFlower.note.es);
  const st = statesOf(actor, blade).find(x => x.key === "herbCoat");
  assert.ok(st && st.label === blade.flags[MODULE_ID].herbCoating.name && /40/.test(st.tip), "etiqueta en el HUD");
  const up = upgradesOf(actor, blade).find(x => x.kind === "herbCoat");
  assert.ok(up && up.desc.includes(HERB_COATINGS.fireFlower.note.es), "fila en las mejoras del arma");
  // Munición recubierta: el arco la enseña.
  const quiver = makeItem({ name: "Flechas ígneas", type: "consumable", flags: {}, system: { type: { value: "ammo", subtype: "arrow" }, quantity: 10, properties: [] } }, actor);
  actor.items.push(quiver);
  await applyHerbCoating(actor, herb("icicleMoss"), quiver);
  const longbow = makeItem({ name: "Arco largo", type: "weapon", flags: {}, system: { type: { value: "martialR" }, properties: ["amm"], ammunition: { type: "arrow" }, damage: { base: { types: ["piercing"] } } } }, actor);
  actor.items.push(longbow);
  assert.ok(statesOf(actor, longbow).some(x => x.key === "herbCoat" && x.tip.includes("Flechas ígneas")), "el arco avisa de su munición recubierta");
}
// 11. Barra de BG3: la casilla del arma recubierta brilla y lleva el icono de lo que tiene.
{
  const { weaponCells } = await import("../scripts/apps/hud.mjs");
  const w = (states) => ({ id: "w1", img: "x.webp", name: "Cimitarra", rarity: "common", modes: [{ activity: "a1", mode: "oneHanded", label: "Una mano", icon: "" }], states, upgrades: [], actions: [], tools: [], compatAmmo: [], attackSummary: {}, props: [], damage: "1d6" });
  const herbCell = weaponCells(w([{ key: "herbCoat", css: "good", label: "Flor de fuego", tip: "" }])).join("");
  assert.match(herbCell, /aa-bg3-slot[^"]*is-coated/, "brilla con un recubrimiento");
  assert.match(herbCell, /fa-seedling/, "icono de hierba");
  const oilCell = weaponCells(w([{ key: "oil", css: "good", label: "Aceite", tip: "" }])).join("");
  assert.match(oilCell, /is-coated/);
  assert.match(oilCell, /fa-flask/, "icono de aceite");
  const brandCell = weaponCells(w([{ key: "brands", css: "good", label: "Marca", tip: "" }])).join("");
  assert.doesNotMatch(brandCell, /is-coated/, "una marca permanente no brilla");
  assert.doesNotMatch(brandCell, /fa-flask/, "ni lleva matraz");
}
console.log("herb-coatings OK");
