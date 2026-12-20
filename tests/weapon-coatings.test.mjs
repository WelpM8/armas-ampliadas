// Recubrimientos de arma (2.7.7): aceites, hierbas y venenos comparten la misma base. Propiedad mágica bien
// llevada entre recubrimientos, venenos al impactar (no al atacar), armas válidas y limpieza desde el HUD.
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


globalThis.game.user = { isGM: true, targets: new Set() };
globalThis.game.modules = { get: () => null };

const { herbItemData } = await import("../scripts/herbolario/data/hamund-herbs.mjs");
const { applyHerbCoating, expireHerbCoatings } = await import("../scripts/engine/herb-coatings.mjs");
const { coatWeaponWithOil, expireOilsForActor, oilCandidates } = await import("../scripts/engine/oils.mjs");
const { coatWeaponWithPoison, poisonCandidates, poisonSpecOf } = await import("../scripts/engine/poisons.mjs");
const { onDamageRolled } = await import("../scripts/engine/damage.mjs");
const { onCardAction } = await import("../scripts/engine/cards.mjs");
const { hudAction, statesOf } = await import("../scripts/apps/hud.mjs");
const { coatTargets } = await import("../scripts/engine/coatings.mjs");

function makeItem(doc, actor = null) {
  const item = globalThis.foundry.utils.deepClone(doc);
  item.id = item._id ?? Math.random().toString(36).slice(2, 18);
  item.uuid = `Item.${item.id}`;
  item.actor = actor;
  item.parent = actor;
  item.flags ??= {};
  item.system.properties = new Set(item.system.properties ?? []);
  item.getFlag = (ns, k) => item.flags?.[ns]?.[k];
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
const actor = { id: "a1", name: "Kaelen", uuid: "Actor.a1", flags: {}, items: [], system: { abilities: { str: { mod: 3 }, dex: { mod: 2 } }, attributes: { prof: 2 } } };
actor.items.get = (id) => actor.items.find(i => i.id === id);
const blade = (name, types = ["slashing"], type = "martialM") => makeItem({ name, type: "weapon", flags: {}, system: { type: { value: type }, properties: [], damage: { base: { number: 1, denomination: 8, types } } } }, actor);
const sword = blade("Espada larga");
const mace = blade("Maza", ["bludgeoning"], "simpleM");
const arrows = makeItem({ name: "Flechas", type: "consumable", flags: {}, system: { type: { value: "ammo" }, quantity: 20, properties: [] } }, actor);
actor.items.push(sword, mace, arrows);
const herb = (id) => makeItem({ ...herbItemData(id, 1) }, actor);
const oil = (id) => makeItem({ name: id, type: "consumable", flags: { [MODULE_ID]: { id } }, system: { type: { value: "trinket" } } }, actor);
const mgc = (i) => i.system.properties.has("mgc");
const later = (s) => { globalThis.game.time.worldTime += s; };

// 1. Una base común: las mismas armas válidas para aceites, venenos e hierbas que lo piden.
assert.deepEqual(coatTargets(actor, { damageTypes: ["slashing", "piercing"] }).map(i => i.name).sort(), ["Espada larga", "Flechas"]);
assert.deepEqual(oilCandidates(actor).map(i => i.name).sort(), ["Espada larga", "Flechas"]);
assert.deepEqual(poisonCandidates(actor).map(i => i.name).sort(), ["Espada larga", "Flechas"], "el veneno va en armas cortantes o perforantes (o munición), no en una maza");

// 2. Reponer el aceite no deja el arma mágica para siempre.
await coatWeaponWithOil(actor, oil("oil-hunter-base"), sword);
assert.ok(mgc(sword));
await coatWeaponWithOil(actor, oil("oil-hunter-improved"), sword);
later(3601);
await expireOilsForActor(actor, { notify: false });
assert.ok(!sword.flags[MODULE_ID].coatedOil && !mgc(sword), "al caducar el segundo aceite, deja de ser mágica");

// 3. Aceite + hierba mágica: el arma sigue mágica mientras quede uno de los dos, y deja de serlo al acabar ambos.
await coatWeaponWithOil(actor, oil("oil-hunter-base"), sword);          // 1 h
await applyHerbCoating(actor, herb("icestoneTrunk"), sword);            // 4 h, mágica
later(3601);
await expireOilsForActor(actor, { notify: false });
assert.ok(mgc(sword), "caduca el aceite pero la hierba mágica sigue");
later(4 * 3600);
await expireHerbCoatings(actor, { notify: false });
assert.ok(!mgc(sword), "caduca también la hierba: ya no es mágica");
// Al revés: primero la hierba, luego el aceite; caduca la hierba (10 min) y el aceite la mantiene mágica.
await applyHerbCoating(actor, herb("mudBane"), sword);                  // 10 min, no mágica
await coatWeaponWithOil(actor, oil("oil-hunter-base"), sword);
await applyHerbCoating(actor, herb("icicleMoss"), sword);               // mágica, sustituye a Mud Bane
later(1800);
await expireHerbCoatings(actor, { notify: false });
assert.ok(mgc(sword), "el aceite sigue: mágica");
later(3600);
await expireOilsForActor(actor, { notify: false });
await expireHerbCoatings(actor, { notify: false });
assert.ok(!mgc(sword), "sin recubrimientos: no mágica");
// Un arma mágica de por sí no pierde la propiedad.
const magicSword = blade("Espada +1");
magicSword.system.properties.add("mgc");
actor.items.push(magicSword);
await coatWeaponWithOil(actor, oil("oil-hunter-base"), magicSword);
await applyHerbCoating(actor, herb("icicleMoss"), magicSword);
later(5 * 3600);
await expireOilsForActor(actor, { notify: false });
await expireHerbCoatings(actor, { notify: false });
assert.ok(mgc(magicSword), "mágica de por sí");

// 4. Venenos: solo los que dan un estado lo aplican; los de daño no envenenan por defecto.
const poisonItem = (id) => makeItem({ name: id, type: "consumable", flags: { [MODULE_ID]: { id } }, system: { type: { value: "poison" } } }, actor);
assert.equal(poisonSpecOf(poisonItem("serpent-venom")).status, null, "veneno de serpiente: solo daño");
assert.equal(poisonSpecOf(poisonItem("drow-poison")).status, "poisoned");
assert.equal(poisonSpecOf(poisonItem("crawler-mucus")).status, "paralyzed");

// 5. Venenos al impactar: tarjeta con botón y gasto del uso; atacar sin impactar no lo gasta.
const cards = [];
globalThis.ChatMessage = { create: async (d) => { cards.push(d); return d; }, getSpeaker: () => ({}) };
const target = { actor: { name: "Goblin", uuid: "Actor.gob", isOwner: true, system: { details: { type: { value: "humanoid" } }, traits: { dr: { value: new Set() }, di: { value: new Set() } } },
  rollSavingThrow: async () => [{ total: 5 }], statuses: new Set(), toggleStatusEffect: async function (s) { this.statuses.add(s); } } };
globalThis.fromUuid = async () => target.actor;
const dagger = blade("Daga", ["piercing"], "simpleM");
actor.items.push(dagger);
await coatWeaponWithPoison(actor, poisonItem("drow-poison"), dagger);
const { registerPoisons } = await import("../scripts/engine/poisons.mjs");
const hooks = {};
globalThis.Hooks = { on: (n, f) => (hooks[n] ??= []).push(f) };
registerPoisons();
cards.length = 0;
for (const f of hooks["dnd5e.postUseActivity"] ?? []) await f({ type: "attack", item: dagger, actor }, {});
assert.ok(dagger.flags[MODULE_ID].coatedPoison, "atacar (sin impactar todavía) no gasta el veneno");
assert.equal(cards.length, 0, "ni saca la tarjeta antes de saber si impacta");
onDamageRolled([{ total: 4 }], { workflow: { targets: new Set([{ document: target }]) }, subject: { item: dagger, actor, type: "attack" } });
await new Promise(r => setTimeout(r, 10));
const pCard = cards.find(c => c.flags?.[MODULE_ID]?.kind === "poisonSave");
assert.ok(pCard, "tarjeta de veneno al impactar");
assert.match(pCard.content, /data-aa-action="aa-poison-save"/);
assert.ok(!dagger.flags[MODULE_ID].coatedPoison, "el impacto gasta el veneno de la daga");
const data = Object.fromEntries([...pCard.content.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
await onCardAction({ content: pCard.content, update: async () => {} }, "aa-poison-save", data);
assert.ok(target.actor.statuses.has("poisoned"), "falla la salvación: envenenado");

// 6. HUD: el arma con hierba ofrece limpiarla, y limpiarla quita también lo que añadió.
const mossBlade = blade("Hoja con musgo");
actor.items.push(mossBlade);
globalThis.game.time.worldTime = 50000;
await applyHerbCoating(actor, herb("icicleMoss"), mossBlade);
const { toolsOf } = await import("../scripts/apps/hud.mjs");
assert.ok(toolsOf(mossBlade).some(t => t.action === "cleanHerb"), "herramienta para limpiar la hierba");
await hudAction(actor, "cleanHerb", { item: mossBlade.id });
assert.ok(!mossBlade.flags[MODULE_ID].herbCoating && !mgc(mossBlade), "limpia la hierba y su propiedad mágica");
assert.ok(!statesOf(actor, mossBlade).some(s => s.key === "herbCoat"));

// 7. En la barra de BG3, cada recubrimiento tiene su casilla para limpiarlo (antes no salían: buscaba otras claves).
{
  const { weaponCells } = await import("../scripts/apps/hud.mjs");
  const poisoned = blade("Estoque");
  actor.items.push(poisoned);
  await coatWeaponWithPoison(actor, poisonItem("drow-poison"), poisoned);
  await coatWeaponWithOil(actor, oil("oil-hunter-base"), poisoned);
  await applyHerbCoating(actor, herb("fireFlower"), poisoned);
  const w = { id: poisoned.id, img: "x.webp", name: poisoned.name, rarity: "common", modes: [{ activity: "a1", mode: "oneHanded", label: "Una mano", icon: "" }], states: statesOf(actor, poisoned), upgrades: [], actions: [], tools: toolsOf(poisoned), compatAmmo: [], attackSummary: {}, props: [], damage: "1d8" };
  const html = weaponCells(w).join("");
  for (const a of ["cleanPoison", "cleanOil", "cleanHerb"]) assert.match(html, new RegExp(`data-aa-hud="${a}"`), `casilla ${a}`);
}

// 8. Solo los venenos de herida van en un arma; cada veneno dice su tipo, y coincide con lo que pone su ficha.
{
  const { isCoatablePoison, POISON_BY_ID } = await import("../scripts/engine/poisons.mjs");
  const EN = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url), "utf8")).AA;
  const WORD = { injury: /\binjury\b/i, contact: /\bcontact\b/i, ingested: /\bingested\b/i, inhaled: /\binhaled\b/i };
  for (const def of Object.values(POISON_BY_ID)) {
    assert.ok(Array.isArray(def.delivery) && def.delivery.length, `${def.id}: tipo de veneno`);
    const text = def.enDesc ?? EN.Gear?.[def.id] ?? "";
    for (const d of def.delivery) assert.match(text, WORD[d], `${def.id}: su ficha dice «${d}»`);
  }
  assert.equal(isCoatablePoison(poisonItem("drow-poison")), true, "herida: al arma");
  assert.equal(isCoatablePoison(poisonItem("assassins-blood")), false, "ingerido: no");
  assert.equal(isCoatablePoison(poisonItem("crawler-mucus")), false, "contacto: no");
  assert.equal(isCoatablePoison(poisonItem("toh-poison-maddening-blindness")), true, "contacto o herida: sí");
  assert.equal(isCoatablePoison(poisonItem("spider-venom")), true, "Materials of the Realms, herida");
  assert.equal(isCoatablePoison(poisonItem("tongue-of-madness")), false, "Materials of the Realms, ingerido");
  const basic = makeItem({ name: "Basic Poison", type: "consumable", flags: {}, system: { type: { value: "poison" } } }, actor);
  assert.equal(isCoatablePoison(basic), true, "un veneno sin datos del módulo (Basic Poison del SRD) se sigue pudiendo untar");
  const { inventoryCoatingsOf } = await import("../scripts/apps/hud.mjs");
  const bag = { items: [Object.assign(poisonItem("truth-serum"), { system: { type: { value: "poison" }, quantity: 1 } }), Object.assign(poisonItem("wyvern-poison"), { system: { type: { value: "poison" }, quantity: 1 } })] };
  assert.deepEqual(inventoryCoatingsOf(bag).map(i => i.name), ["wyvern-poison"], "Recubrir arma no ofrece el suero de la verdad");
}

// 9. Sin objetivo seleccionado, la tarjeta sale igual y el botón tira para el token seleccionado al pulsarlo.
{
  const noTarget = { workflow: { targets: new Set() } };
  const ogre = { name: "Ogro", uuid: "Actor.ogre", isOwner: true, statuses: new Set(), system: { details: { type: { value: "giant" } } }, rollSavingThrow: async () => [{ total: 2 }], toggleStatusEffect: async function (s) { this.statuses.add(s); } };
  globalThis.canvas = { tokens: { controlled: [{ actor: ogre }] } };
  globalThis.game.user.targets = new Set();
  const stiletto = blade("Estilete", ["piercing"], "simpleM");
  actor.items.push(stiletto);
  await coatWeaponWithPoison(actor, poisonItem("drow-poison"), stiletto);
  cards.length = 0;
  onDamageRolled([{ total: 3 }], { ...noTarget, subject: { item: stiletto, actor, type: "attack" } });
  await new Promise(r => setTimeout(r, 10));
  const pc = cards.find(c => c.flags?.[MODULE_ID]?.kind === "poisonSave");
  assert.ok(pc, "tarjeta de veneno sin objetivo");
  assert.ok(!stiletto.flags[MODULE_ID].coatedPoison, "se gasta igual: el golpe entró");
  const pd = Object.fromEntries([...pc.content.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
  assert.equal(pd.target ?? "", "", "sin objetivo fijo");
  await onCardAction({ content: pc.content, update: async () => {} }, "aa-poison-save", pd);
  assert.ok(ogre.statuses.has("poisoned"), "tira para el token seleccionado");

  const mudBlade = blade("Hoja embarrada");
  actor.items.push(mudBlade);
  await applyHerbCoating(actor, herb("mudBane"), mudBlade);
  cards.length = 0;
  onDamageRolled([{ total: 3 }], { ...noTarget, subject: { item: mudBlade, actor, type: "attack" } });
  assert.ok(cards.some(c => c.flags?.[MODULE_ID]?.kind === "herbCoatSave"), "tarjeta de hierba sin objetivo");

  const gutBlade = blade("Hoja aceitada");
  actor.items.push(gutBlade);
  await coatWeaponWithOil(actor, oil("oil-gut-base"), gutBlade);
  cards.length = 0;
  onDamageRolled([{ total: 3 }], { ...noTarget, subject: { item: gutBlade, actor, type: "attack" } });
  assert.ok(cards.some(c => c.flags?.[MODULE_ID]?.kind === "mhOilSave"), "tarjeta de aceite sin objetivo");

  // La condición de la hierba (solo dragones) va en el texto, porque sin objetivo no se puede comprobar.
  const pineBlade = blade("Hoja de pino");
  actor.items.push(pineBlade);
  await applyHerbCoating(actor, herb("goldenPine"), pineBlade);
  cards.length = 0;
  onDamageRolled([{ total: 3 }], { ...noTarget, subject: { item: pineBlade, actor, type: "attack" } });
  const pine = cards.find(c => c.flags?.[MODULE_ID]?.kind === "herbCoatSave");
  assert.ok(pine && pine.content.includes(ES["AA.Coat.OnlyVs"].replace("{type}", ES["AA.Creature.dragon"])), "dice «solo contra dragones»");

  // Sin objetivo y sin nada seleccionado al pulsar: aviso y la tarjeta sigue abierta.
  globalThis.canvas = { tokens: { controlled: [] } };
  let warned = false;
  globalThis.ui.notifications.warn = () => { warned = true; };
  let closed = false;
  const r = await onCardAction({ content: pc.content, update: async () => { closed = true; } }, "aa-poison-save", pd);
  assert.ok(warned && !closed && r == null, "pide seleccionar un token");
}

console.log("weapon-coatings OK");
