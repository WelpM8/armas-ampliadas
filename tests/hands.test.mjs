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
const { hudModel, hudHTML, bg3BarHTML, toggleEquipItem, handsOf, handCost, setActorHands } = await importScript("apps/hud.mjs");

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


// Manos (1.61): cada personaje tiene manos disponibles (2 por defecto, 4 con «Brazos secundarios», o las que fije el
// DJ) y equipar sólo guarda lo justo para que quepa.
globalThis.ui.notifications = { warn() {}, info() {}, error() {} };
function mkActor(name, items = [], flags = {}) {
  const a = { id: name, name, items, flags: { "armas-ampliadas": { ...flags } }, system: { attributes: { ac: { value: 15 } } } };
  a.getFlag = (ns, k) => a.flags[ns]?.[k];
  a.setFlag = async (ns, k, v) => { (a.flags[ns] ??= {})[k] = v; return a; };
  a.unsetFlag = async (ns, k) => { delete a.flags[ns]?.[k]; return a; };
  a.updateEmbeddedDocuments = async (_t, ups) => { for (const u of ups) { const it = a.items.find(i => i.id === u._id); if (it) it.system.equipped = u["system.equipped"]; } };
  return a;
}
const W = (id, props = [], extra = {}) => makeItem({ id, name: id, type: "weapon", system: { equipped: false, type: { value: "martialM" }, properties: props, damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } }, flags: {}, ...extra });
const S = (id) => makeItem({ id, name: id, type: "equipment", system: { equipped: false, type: { value: "shield" }, armor: { value: 2 } }, flags: {} });
const F = (name) => ({ id: name, name, type: "feat", system: {}, flags: {} });

// 1. Coste en manos: dos manos 2, una mano o escudo 1, ajustada al cuerpo 0.
assert.equal(handCost(W("gs", ["two", "hvy"])), 2);
assert.equal(handCost(W("ls", ["ver"])), 1);
assert.equal(handCost(S("sh")), 1);
assert.equal(handCost(W("claw", ["aaWorn"])), 0);

// 2. Manos disponibles: 2 por defecto; 4 con un rasgo de brazos secundarios; lo fijado a mano manda.
assert.deepEqual(handsOf(mkActor("humano")), { total: 2, used: 0, auto: 2, source: null, manual: false });
const kreen = mkActor("kreen", [F("Brazos secundarios")]);
assert.equal(handsOf(kreen).total, 4);
assert.equal(handsOf(kreen).source, "Brazos secundarios");
assert.equal(handsOf(mkActor("k2", [F("Secondary Arms")])).total, 4);
assert.equal(handsOf(mkActor("k3", [F("Four Arms")])).total, 4);
const marilith = mkActor("marilith", [], { hands: 6 });
assert.equal(handsOf(marilith).total, 6);
assert.equal(handsOf(marilith).manual, true);

// 3. Con dos manos, como siempre: la de dos manos guarda lo demás; un escudo sustituye a otro; un arma a otra.
{
  const sword = W("sword"), shield = S("shield"), great = W("great", ["two"]), sh2 = S("shield2"), axe = W("axe");
  const a = mkActor("pj", [sword, shield, great, sh2, axe]);
  await toggleEquipItem(a, sword); await toggleEquipItem(a, shield);
  assert.deepEqual(a.items.filter(i => i.system.equipped).map(i => i.id), ["sword", "shield"]);
  await toggleEquipItem(a, sh2);
  assert.deepEqual(a.items.filter(i => i.system.equipped).map(i => i.id).sort(), ["shield2", "sword"], "escudo por escudo");
  await toggleEquipItem(a, axe);
  assert.deepEqual(a.items.filter(i => i.system.equipped).map(i => i.id).sort(), ["axe", "shield2"], "arma por arma, el escudo se queda");
  await toggleEquipItem(a, great);
  assert.deepEqual(a.items.filter(i => i.system.equipped).map(i => i.id), ["great"], "la de dos manos guarda todo");
}

// 4. Con cuatro manos caben espada, escudo y mandoble a la vez; si no cabe, sólo se guarda lo justo.
{
  const sword = W("sword"), shield = S("shield"), great = W("great", ["two"]), bow = W("bow", ["two"]), dagger = W("dagger", ["lgt"]);
  const a = mkActor("kreen", [F("Brazos secundarios"), sword, shield, great, bow, dagger]);
  await toggleEquipItem(a, sword); await toggleEquipItem(a, shield); await toggleEquipItem(a, great);
  assert.deepEqual(a.items.filter(i => i.system?.equipped).map(i => i.id), ["sword", "shield", "great"], "4 manos: 1 + 1 + 2");
  assert.equal(handsOf(a).used, 4);
  assert.equal(hudModel(a).handConflict, false);
  await toggleEquipItem(a, dagger);
  assert.deepEqual(a.items.filter(i => i.system?.equipped).map(i => i.id).sort(), ["dagger", "shield", "sword"], "para la daga sale el mandoble (libera 2)");
  await toggleEquipItem(a, bow);
  assert.equal(handsOf(a).used <= 4, true);
  assert.ok(a.items.find(i => i.id === "bow").system.equipped);
}

// 5. Lo marcado como favorito sale lo último.
{
  const sword = W("sword"), axe = W("axe", [], { flags: { "armas-ampliadas": { hudPinned: true } } }), mace = W("mace");
  const a = mkActor("pj", [axe, sword, mace]);
  axe.system.equipped = true; sword.system.equipped = true;
  await toggleEquipItem(a, mace);
  assert.deepEqual(a.items.filter(i => i.system.equipped).map(i => i.id).sort(), ["axe", "mace"], "se guarda la no favorita");
}

// 6. Aviso sólo si de verdad no cabe (equipado desde la ficha, por ejemplo) y el HUD enseña las manos.
{
  const great = W("great", ["two"]), shield = S("shield");
  great.system.equipped = true; shield.system.equipped = true;
  const human = mkActor("pj", [great, shield]);
  const m = hudModel(human);
  assert.equal(m.handConflict, true);
  assert.deepEqual({ used: m.hands.used, total: m.hands.total }, { used: 3, total: 2 });
  const kreen2 = mkActor("kreen", [F("Secondary Arms"), great, shield]);
  assert.equal(hudModel(kreen2).handConflict, false);
  const bar = bg3BarHTML(hudModel(kreen2));
  assert.ok(bar.includes('data-aa-hud="hands"'), "la barra de BG3 enseña las manos");
  assert.ok(hudHTML(hudModel(kreen2)).includes('data-aa-hud="hands"'), "el panel enseña las manos");
}

// 7. Fijar las manos a mano (o volver a automático).
{
  const a = mkActor("pj");
  await setActorHands(a, 3);
  assert.equal(handsOf(a).total, 3);
  await setActorHands(a, null);
  assert.equal(handsOf(a).total, 2);
  assert.equal(handsOf(a).manual, false);
}

// 8. Versátil a dos manos: necesita una mano libre; si no la hay, la casilla sale apagada (pero se puede usar).
{
  const ls = W("longsword", ["ver"]);
  ls.system.attackModes = [{ value: "oneHanded", label: "Una mano" }, { value: "twoHanded", label: "Dos manos" }];
  ls.system.activities.set("aaAttack00000000", { id: "aaAttack00000000", type: "attack" });
  ls.system.equipped = true;
  const shield = S("shield");
  const free = mkActor("pj", [ls]);
  const cell = (html) => html.match(/<button[^>]*data-mode="twoHanded"[^>]*>/)?.[0] ?? "";
  assert.ok(cell(bg3BarHTML(hudModel(free))), "sale el modo a dos manos");
  assert.ok(!cell(bg3BarHTML(hudModel(free))).includes("is-spent"), "con una mano libre, disponible");
  shield.system.equipped = true;
  const full = mkActor("pj", [ls, shield]);
  assert.ok(cell(bg3BarHTML(hudModel(full))).includes("is-spent"), "sin mano libre, apagada");
  assert.ok(cell(bg3BarHTML(hudModel(full))).includes("AA.Hud.NeedFreeHand"), "y dice por qué");
  assert.ok(/data-mode="twoHanded"[^>]*class="[^"]*is-blocked|class="[^"]*is-blocked[^"]*"[^>]*data-mode="twoHanded"/.test(hudHTML(hudModel(full))), "también en el panel");
  const kreen = mkActor("kreen", [F("Brazos secundarios"), ls, shield]);
  assert.ok(!cell(bg3BarHTML(hudModel(kreen))).includes("is-spent"), "con cuatro brazos sí hay mano libre");
}

console.log("hands: all assertions passed");
