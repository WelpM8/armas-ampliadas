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
  utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), debounce: (fn) => fn },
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
const { hudModel, hudHTML, bg3BarHTML, toggleEquipItem, handsOf, handCost, setActorHands, stowPlan, hudAction, warnHandsOverflow, weaponDetailsHTML } = await importScript("apps/hud.mjs");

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

// 9. Las armas naturales (garras, mordiscos) y las de asedio no ocupan manos; la especie thri-kreen tiene cuatro brazos.
{
  const claws = W("claws"); claws.system.type.value = "natural";
  const ram = W("ram"); ram.system.type.value = "siege";
  assert.equal(handCost(claws), 0, "garras: 0 manos");
  assert.equal(handCost(ram), 0, "ariete: 0 manos");
  claws.system.equipped = true;
  const beast = mkActor("bestia", [claws]);
  assert.equal(handsOf(beast).used, 0);
  assert.equal(hudModel(beast).handConflict, false, "un monstruo con garras no tiene conflicto");
  assert.equal(handsOf(mkActor("tk", [{ id: "sp", name: "Thri-kreen", type: "race", system: {}, flags: {} }])).total, 4);
}

// 10. Plan de equipar (sin tocar nada): qué haría falta guardar para que quepa.
{
  const sword = W("sword"), shield = S("shield"), great = W("great", ["two"]), dagger = W("dagger"), worn = W("gauntlet", ["aaWorn"]);
  sword.system.equipped = true; shield.system.equipped = true;
  const a = mkActor("pj", [sword, shield, great, dagger, worn]);
  const ids = (plan) => plan.stow.map(i => i.id);
  assert.deepEqual({ need: stowPlan(a, great).need, fits: stowPlan(a, great).fits, stow: ids(stowPlan(a, great)) }, { need: 2, fits: true, stow: ["sword", "shield"] });
  const oneArm = mkActor("manco", [W("g1", ["two"])], { hands: 1 });
  assert.equal(stowPlan(oneArm, oneArm.items[0]).fits, false, "con una mano, un arma a dos manos no cabe nunca");
  assert.deepEqual(ids(stowPlan(a, dagger)), ["sword"], "un arma por otra arma");
  assert.deepEqual({ fits: stowPlan(a, worn).fits, stow: ids(stowPlan(a, worn)) }, { fits: true, stow: [] }, "lo ajustado al cuerpo siempre cabe");
  assert.equal(stowPlan(a, sword), null, "lo ya equipado no tiene plan");
  assert.equal(sword.system.equipped && shield.system.equipped, true, "el plan no cambia nada");
  const k = mkActor("kreen", [F("Brazos secundarios"), sword, shield, great, dagger]);
  assert.deepEqual({ fits: stowPlan(k, great).fits, stow: ids(stowPlan(k, great)) }, { fits: true, stow: [] });

  // El arsenal lo enseña antes de hacer clic: en la bandeja de BG3 y en el panel.
  const m = hudModel(a);
  const g = m.unequipped.find(u => u.id === "great");
  assert.deepEqual({ hands: g.hands, stow: g.stow }, { hands: 2, stow: ["sword", "shield"] });
  assert.deepEqual(m.unequipped.find(u => u.id === "gauntlet").stow, []);
  await hudAction(a, "toggleArsenal");
  const bar = bg3BarHTML(hudModel(a));
  const cell = bar.match(/<button[^>]*data-aa-hud="toggleEquip"[^>]*data-item="great"[^>]*>|<button[^>]*data-item="great"[^>]*data-aa-hud="toggleEquip"[^>]*>/)?.[0] ?? "";
  assert.ok(cell.includes("AA.Hud.EquipWillStow") && cell.includes("sword") && cell.includes("shield"), "la bandeja dice qué se guardará");
  assert.ok(cell.includes("is-swap"), "y la casilla lo marca");
  const panel = hudHTML(hudModel(a));
  const row = panel.split('class="aa-hud-arsenal-row"').find(r => r.includes('data-item="great"')) ?? "";
  assert.ok(row.includes("AA.Hud.EquipWillStow") && row.includes("AA.Hud.SwapBtn"), "el panel también: «Cambiar» y qué guarda");
  const rowD = panel.split('class="aa-hud-arsenal-row"').find(r => r.includes('data-item="gauntlet"')) ?? "";
  assert.ok(rowD.includes("AA.Hud.EquipBtn") && !rowD.includes("AA.Hud.EquipWillStow"), "si cabe, «Equipar» a secas");
  await hudAction(a, "toggleArsenal");
}

// 11. El contador explica qué ocupa cada mano.
{
  const sword = W("sword"), great = W("great", ["two"]);
  sword.system.equipped = true; great.system.equipped = true;
  const html = bg3BarHTML(hudModel(mkActor("pj", [sword, great])));
  const pill = html.match(/<button[^>]*data-aa-hud="hands"[^>]*>/)?.[0] ?? "";
  assert.ok(pill.includes("sword") && pill.includes("great"), "el tooltip lista lo que llevas");
  assert.ok(/aa-hands-pip/.test(html), "y unas marcas, una por mano");
  assert.equal((html.match(/aa-hands-pip is-used/g) ?? []).length, 2, "2 manos llenas de 2 (lo que sobra se marca aparte)");
  assert.equal((html.match(/aa-hands-pip is-over/g) ?? []).length, 1, "y 1 de más");
}

// 12. Equipar desde la ficha (fuera del HUD) por encima de las manos: aviso, no se bloquea.
{
  const warned = [];
  globalThis.ui.notifications.warn = (msg) => warned.push(msg);
  const sword = W("sword"), great = W("great", ["two"]);
  sword.system.equipped = true; great.system.equipped = true;
  const a = mkActor("pj", [sword, great]);
  great.parent = a; great.actor = a;
  warnHandsOverflow(great, { system: { equipped: true } }, game.user.id = "u1");
  assert.equal(warned.length, 1);
  assert.ok(warned[0].includes("AA.Hud.HandsOverSheet"));
  warnHandsOverflow(great, { system: { equipped: true } }, "otro");
  assert.equal(warned.length, 1, "solo avisa a quien lo equipó");
  warnHandsOverflow(great, { name: "x" }, "u1");
  assert.equal(warned.length, 1, "solo al equipar");
  sword.system.equipped = false;
  warnHandsOverflow(great, { system: { equipped: true } }, "u1");
  assert.equal(warned.length, 1, "si cabe, nada");
  globalThis.ui.notifications.warn = () => {};
}

// 13. Ajuste «Control de manos»: por defecto solo personajes (los monstruos equipan todo en su ficha); «todos»; «desactivado».
{
  const mkNpc = (flags = {}) => {
    const sword = W("sword"), bow = W("bow"), shield = S("shield");
    for (const i of [sword, bow, shield]) i.system.equipped = true;
    const a = mkActor("hobgoblin", [sword, bow, shield], flags);
    a.type = "npc";
    return a;
  };
  const npc = mkNpc();
  let m = hudModel(npc);
  assert.equal(m.hands, null, "un monstruo no muestra contador de manos");
  assert.equal(m.handConflict, false, "ni conflicto");
  assert.match(bg3BarHTML(m), /data-aa-hud="hands"[^>]*class="[^"]*is-off|class="[^"]*is-off[^"]*"[^>]*data-aa-hud="hands"/, "el DJ ve un contador apagado para fijarle las manos");
  game.user.isGM = false;
  assert.ok(!bg3BarHTML(hudModel(npc)).includes('data-aa-hud="hands"'), "los jugadores no");
  game.user.isGM = true;
  assert.deepEqual(stowPlan(npc, W("great", ["two"])).stow, [], "y equipar no le guarda nada");
  assert.ok(hudModel(mkNpc({ hands: 4 })).hands, "salvo que el DJ le fije las manos");
  const prev = game.settings.get;
  try {
    game.settings.get = (mod, k) => (k === "handsRule" ? "all" : false);
    assert.equal(hudModel(mkNpc()).handConflict, true, "con «todos», el monstruo también cuenta");
    game.settings.get = (mod, k) => (k === "handsRule" ? "off" : false);
    const sword = W("sword"), great = W("great", ["two"]);
    sword.system.equipped = true; great.system.equipped = true;
    const pj = mkActor("pj", [sword, great]);
    assert.equal(hudModel(pj).hands, null, "desactivado: sin contador");
    assert.equal(hudModel(pj).handConflict, false);
    const warned = [];
    globalThis.ui.notifications.warn = (msg) => warned.push(msg);
    great.parent = pj;
    warnHandsOverflow(great, { system: { equipped: true } }, game.user.id);
    assert.equal(warned.length, 0, "desactivado: sin avisos");
    globalThis.ui.notifications.warn = () => {};
  } finally { game.settings.get = prev; }
}

// 14. Como hasta la 1.59.1: al cambiar un arma por otra se queda la principal (la primera) y se cambia la secundaria.
{
  const sword = W("sword"), dagger = W("dagger", ["lgt"]), ls = W("longsword", ["ver"]), shield = S("shield");
  sword.system.equipped = true; dagger.system.equipped = true;
  const a = mkActor("pj", [sword, dagger, ls, shield]);
  assert.deepEqual(stowPlan(a, ls).stow.map(i => i.id), ["dagger"], "espada + daga, equipar espada larga: se guarda la daga");
  assert.deepEqual(stowPlan(a, shield).stow.map(i => i.id), ["dagger"], "espada + daga, equipar escudo: espada y escudo");
}

// 15. Diálogo de detalles (clic derecho): cabecera con rareza y datos, propiedades con su nombre escrito, secciones.
{
  const ls = W("longsword", ["ver", "fin"]);
  ls.system.rarity = "rare";
  ls.system.damage.versatile = { number: 1, denomination: 10 };
  ls.system.equipped = true;
  const a = mkActor("pj", [ls]);
  const html = weaponDetailsHTML(a, ls);
  assert.match(html, /<div class="aa-wd-head">/, "cabecera nueva");
  assert.match(html, /aa-wd-title aa-rar-rare/, "nombre del color de su rareza");
  assert.match(html, /<div class="aa-wd-facts">[\s\S]*aa-wd-fact/, "datos destacados (daño…)");
  assert.match(html, /<section class="aa-wd-sec aa-wd-props">[\s\S]*class="aa-hud-prop"/, "propiedades con su nombre escrito (como en el panel)");
  assert.doesNotMatch(html, /class="aa-chip"/, "sin propiedades solo con icono");
  assert.match(html, /<section class="aa-wd-sec aa-wd-upg">/, "sección de Mejoras y Marcas");
}

// 16. Arma a distancia de reserva (1.69): espada y arco equipados a la vez es lo normal (el arco, a la espalda). Si sólo
// sobra lo que es a distancia, no hay conflicto: queda «de reserva», sin aviso rojo; si aun así no cabe, sí.
{
  const R = (id, props = [], extra = {}) => { const it = W(id, props, extra); it.system.type.value = "martialR"; return it; };
  const sword = W("sword"), shield = S("shield"), bow = R("bow", ["two", "amm"]), pistol = R("pistol", ["amm"]), great = W("great", ["two"]);
  for (const i of [sword, bow]) i.system.equipped = true;
  const a = mkActor("pj", [sword, bow]);
  const m = hudModel(a);
  assert.equal(m.handConflict, false, "espada + arco: sin conflicto");
  assert.deepEqual(m.hands.reserve.map(i => i.id), ["bow"], "el arco, de reserva");
  assert.equal(m.hands.used, 1, "en la mano sólo la espada");
  assert.doesNotMatch(hudHTML(m), /aa-fw-rule-callout bad[^>]*>[\s\S]{0,80}fa-hands/, "sin aviso rojo en el panel");
  assert.match(hudHTML(m), /aa-hud-reserve/, "una nota neutra en el panel");
  const bar = bg3BarHTML(m);
  assert.doesNotMatch(bar, /aa-bg3-rail-hands is-bad/, "contador sin rojo");
  const bowCell = bar.match(/<button[^>]*data-aa-hud="(?:attack|weaponDetails)"[^>]*data-item="bow"[^>]*>/)[0];
  assert.match(bowCell, /is-reserve/, "la casilla del arco se marca de reserva");
  assert.match(bowCell, /AA\.Hud\.ReserveNote/, "y su ficha explica cómo usarla");
  // Espada + escudo + arco: el arco de reserva, la espada y el escudo en la mano.
  shield.system.equipped = true;
  const b = mkActor("pj2", [sword, shield, bow]);
  assert.equal(hudModel(b).handConflict, false);
  assert.equal(hudModel(b).hands.used, 2);
  // Espada + arco + pistola: basta con dejar el arco de reserva (el que más ocupa); la pistola cabe en la otra mano.
  pistol.system.equipped = true; shield.system.equipped = false;
  const c = mkActor("pj3", [sword, bow, pistol]);
  assert.deepEqual(hudModel(c).hands.reserve.map(i => i.id), ["bow"]);
  assert.equal(hudModel(c).hands.used, 2);
  // Mandoble + escudo (cuerpo a cuerpo): sigue siendo conflicto aunque haya un arco.
  great.system.equipped = true; shield.system.equipped = true;
  const d = mkActor("pj4", [great, shield, bow]);
  assert.equal(hudModel(d).handConflict, true, "lo de cuerpo a cuerpo no cabe: conflicto");
  // Arrojadizas (jabalina, daga) no son de reserva: se sostienen.
  const jav = W("javelin", ["thr"]); jav.system.type.value = "simpleM"; jav.system.equipped = true;
  const e = mkActor("pj5", [great, jav]);
  shield.system.equipped = false;
  assert.equal(hudModel(e).handConflict, true, "mandoble + jabalina: no cabe");
  // Desde la ficha: equipar el arco con la espada en la mano no avisa; con mandoble + escudo, sí.
  const warned = [];
  globalThis.ui.notifications.warn = (msg) => warned.push(msg);
  bow.parent = a; bow.actor = a;
  warnHandsOverflow(bow, { system: { equipped: true } }, game.user.id = "u1");
  assert.equal(warned.length, 0, "espada + arco desde la ficha: sin aviso");
  globalThis.ui.notifications.warn = () => {};
  sword.system.equipped = false; bow.system.equipped = false; pistol.system.equipped = false; great.system.equipped = false; shield.system.equipped = false;
}

// 17. Ataques que no ocupan mano (1.69.2): golpe desarmado (puñetazo, patada, cabezazo) y ataques naturales de
// criaturas aunque vengan importados como arma normal (Mordisco, Garras, Coletazo… — Plutonium, compendios viejos).
{
  const named = (name, extra = {}) => W(name.toLowerCase().replace(/\W+/g, "-"), [], { name, ...extra });
  for (const n of ["Unarmed Strike", "Golpe desarmado", "Ataque desarmado", "Bite", "Claws", "Claw", "Tail", "Slam", "Gore", "Horns", "Tentacle", "Sting", "Talons", "Hooves", "Tusk", "Beak", "Wing Attack",
    "Mordisco", "Garras", "Coletazo", "Cola", "Cornada", "Cuernos", "Tentáculos", "Aguijón", "Picotazo", "Pezuñas", "Colmillos", "Embestida", "Bite (Wolf Form)", "Claw (Hybrid Form Only)", "Multiattack Bite"])
    assert.equal(handCost(named(n)), 0, `${n}: no ocupa mano`);
  // Golpe desarmado por su identificador o arma base de dnd5e, se llame como se llame.
  assert.equal(handCost(W("x1", [], { name: "Puñetazo de Kael", system: { equipped: false, type: { value: "simpleM" }, identifier: "unarmed-strike", properties: [] } })), 0);
  assert.equal(handCost(W("x2", [], { name: "Golpe", system: { equipped: false, type: { value: "simpleM", baseItem: "unarmed" }, properties: [] } })), 0);
  // El del catálogo del módulo también.
  assert.equal(handCost(W("x3", [], { name: "Unarmed Strike", flags: { "armas-ampliadas": { id: "unarmed-strike" } } })), 0);
  // Lo que se empuña sigue contando, aunque el nombre se parezca: guanteletes de garra, nudilleras, garra de hierro, una
  // daga «Colmillo de víbora» (arma del módulo o con nombre propio), «Tail Whip» sí es natural, «Whip» no.
  for (const [n, flag] of [["Clawed Gauntlet", "clawed-gauntlet"], ["Iron Claw", "iron-claw"], ["Brass Knuckles", "brass-knuckles"], ["Fighting Claws", "fighting-claws"], ["Whip", null], ["Scimitar", null], ["Colmillo de víbora", null], ["Hornbow", null], ["Longsword of Biting", null]]) {
    const it = named(n, flag ? { flags: { "armas-ampliadas": { id: flag } } } : {});
    assert.ok(handCost(it) >= 1, `${n}: se empuña`);
  }
  // Un PNJ con Mordisco y Garras equipados y una cimitarra: 1 de 2, sin conflicto.
  const bite = named("Bite"), claws = named("Claws"), sc = named("Scimitar");
  for (const i of [bite, claws, sc]) i.system.equipped = true;
  const a = mkActor("lobo", [bite, claws, sc]);
  assert.equal(handsOf(a).used, 1);
  assert.equal(hudModel(a).handConflict, false);
  for (const i of [bite, claws, sc]) i.system.equipped = false;
}

// 18. Propiedad «No ocupa mano» (1.69.3): para marcar a mano lo que el módulo no puede adivinar (la cola de un tiefling,
// un arma montada al hombro). Fuerza 0 manos; sin ella, todo sigue igual.
{
  const { PROP } = await importScript("data/properties.mjs");
  assert.equal(PROP.aaHandless?.kind, "weapon");
  assert.equal(PROP.aaHandless?.how, "auto");
  assert.equal(handCost(W("tail", ["aaHandless"], { name: "Cola de Zariel" })), 0, "con la propiedad, 0");
  assert.equal(handCost(W("gs2", ["two", "aaHandless"])), 0, "aunque sea a dos manos");
  assert.equal(handCost(W("tail2", [], { name: "Cola de Zariel" })), 1, "sin ella, lo de siempre");
  assert.equal(handCost(W("gs3", ["two"])), 2);
}

// 19. Conjuntos de armas, como en BG3 (1.70): dos conjuntos por personaje; cambiar guarda lo que llevas en el actual y
// equipa lo del otro. Armadura, ataques naturales y lo que no ocupa mano no se tocan.
{
  const { weaponSetsOf, swapWeaponSet } = await importScript("apps/hud.mjs");
  const R = (id, props = []) => { const it = W(id, props); it.system.type.value = "martialR"; return it; };
  const sword = W("sword"), shield = S("shield"), bow = R("bow", ["two", "amm"]), dagger = W("dagger", ["lgt", "thr"]);
  const bite = W("bite", [], { name: "Bite" }), tail = W("tail", ["aaHandless"]);
  const armor = { id: "plate", name: "plate", type: "equipment", system: { equipped: true, type: { value: "heavy" }, armor: { value: 18 } }, flags: {} };
  for (const i of [sword, shield, bite, tail]) i.system.equipped = true;
  const a = mkActor("guerrera", [sword, shield, bow, dagger, bite, tail, armor]);
  const infos = [];
  globalThis.ui.notifications.info = (msg) => infos.push(msg);
  assert.deepEqual(weaponSetsOf(a), { active: "a", a: [], b: [] }, "sin guardar: conjunto I activo, vacíos");
  // Primer cambio: guarda espada y escudo en I y pasa a II (vacío): manos libres.
  await swapWeaponSet(a);
  assert.deepEqual(weaponSetsOf(a).a.sort(), ["shield", "sword"]);
  assert.equal(weaponSetsOf(a).active, "b");
  assert.equal(sword.system.equipped, false); assert.equal(shield.system.equipped, false);
  assert.equal(bite.system.equipped, true, "el mordisco no se toca");
  assert.equal(tail.system.equipped, true, "lo que no ocupa mano tampoco");
  assert.equal(armor.system.equipped, true, "la armadura tampoco");
  assert.ok(infos.at(-1).includes("Hud.SetEmpty"), "avisa de que el II está vacío");
  // Equipas el arco en II; al volver a I se guarda el arco en II y vuelven espada y escudo.
  bow.system.equipped = true;
  await swapWeaponSet(a);
  assert.equal(weaponSetsOf(a).active, "a");
  assert.deepEqual([...weaponSetsOf(a).a].sort(), ["shield", "sword"]);
  assert.deepEqual(weaponSetsOf(a).b, ["bow"]);
  assert.equal(bow.system.equipped, false);
  assert.equal(sword.system.equipped, true); assert.equal(shield.system.equipped, true);
  assert.ok(infos.at(-1).includes("Hud.SetSwapped"));
  // Y otra vez a II: el arco.
  await swapWeaponSet(a);
  assert.equal(bow.system.equipped, true); assert.equal(sword.system.equipped, false);
  // Un arma que ya no existe se ignora.
  a.items.splice(a.items.indexOf(sword), 1);
  await swapWeaponSet(a);
  assert.equal(shield.system.equipped, true);
  assert.deepEqual(weaponSetsOf(a).a, ["shield"], "se olvida lo que ya no está");
  // HUD: botón de conjunto en la barra de BG3 y en el panel, con el activo y lo que hay en el otro.
  const m = hudModel(a);
  assert.equal(m.sets.active, "a");
  assert.deepEqual(m.sets.other, ["bow"]);
  const bar = bg3BarHTML(m);
  const btn = bar.match(/<button[^>]*data-aa-hud="swapSet"[^>]*>/)?.[0] ?? "";
  assert.ok(btn, "botón de conjunto en la barra");
  assert.match(btn, /Hud\.SetSwapTip/);
  assert.match(bar, /aa-bg3-set-badge">I</, "marca el conjunto activo");
  assert.match(hudHTML(m), /data-aa-hud="swapSet"/, "y en el panel");
  // hudAction lo enruta.
  await hudAction(a, "swapSet");
  assert.equal(weaponSetsOf(a).active, "b");
  globalThis.ui.notifications.info = () => {};
}

console.log("hands: all assertions passed");
