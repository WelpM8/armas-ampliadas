// Pulido de Forja, Tienda, Generador de botín y Creador de tiendas (1.63): estructura de las ventanas.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
const EN = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/en.json"), "utf8")));
const settings = new Map();
globalThis.foundry = {
  applications: { api: { ApplicationV2: class { constructor(o = {}) { this.options = o; } render() { return this; } }, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => JSON.parse(JSON.stringify(x)), debounce: (f) => f,
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => { const ks = p.split("."), l = ks.pop(); let c = o; for (const k of ks) c = (c[k] ??= {}); c[l] = v; },
    randomID: () => Math.random().toString(36).slice(2, 18)
  }
};
globalThis.game = {
  i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  time: { worldTime: 1000 }, release: { generation: 14 },
  settings: { get: (m, k) => settings.has(k) ? settings.get(k) : (k === "lootConfig" ? {} : k === "firearmRules" ? "unified" : true), set: async (m, k, v) => settings.set(k, v), register() {}, registerMenu() {} },
  user: { isGM: true, id: "gm", targets: new Set() }, modules: { get: () => null }, packs: { get: () => null, contents: [] }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.ChatMessage = { create: async () => ({}) };
globalThis.ui = { notifications: { info() {}, warn() {}, error() {} } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };

const { CATALOG } = await imp("data/catalog.mjs");
const { buildItem } = await imp("build.mjs");
let n = 0;
const actor = { id: "a1", name: "Kaelen", type: "character", img: "", isOwner: true, flags: {}, system: { currency: { gp: 347 }, attributes: { ac: { value: 17 } }, details: { level: 5 } } };
actor.items = CATALOG.filter(e => ["weapon", "armor"].includes(e.kind)).slice(0, 6).map(e => {
  const it = JSON.parse(JSON.stringify(buildItem(e)));
  Object.assign(it, { id: `it${++n}`, actor, parent: actor, effects: [], update: async () => it, setFlag: async () => it });
  it.flags ??= {}; it.system.properties = new Set(it.system.properties ?? []); it.system.activities = new Map(Object.entries(it.system.activities ?? {}));
  return it;
});
actor.items.get = (id) => actor.items.find(i => i.id === id);
actor.items.contents = actor.items;
actor.getFlag = () => undefined;
game.actors = { contents: [actor], get: (id) => id === actor.id ? actor : null, [Symbol.iterator]: () => [actor][Symbol.iterator]() };
game.user.character = actor;

const { normalizeMerchant, rerollMerchantStock } = await imp("merchants.mjs");
let merchant = normalizeMerchant({ id: "m1", name: "Bruenor", settlement: "city", specialty: "smith", allowBuy: true, allowCraft: true });
settings.set("merchants", [merchant]);
merchant = await rerollMerchantStock(merchant);
settings.set("merchants", [merchant]);

const { ForgeApp } = await imp("apps/forge-app.mjs");
const { LootCreatorApp } = await imp("apps/loot-app.mjs");
const { MerchantCreatorApp } = await imp("apps/merchant-app.mjs");
const { rarityPill } = await imp("apps/ui.mjs");

// 0. Base común: hoja de estilos propia de las ventanas y rarezas con color.
const mod = JSON.parse(readFileSync(path.join(ROOT, "module.json"), "utf8"));
assert.ok(mod.styles.includes("styles/apps.css"), "module.json carga styles/apps.css");
const appsCss = readFileSync(path.join(ROOT, "styles/apps.css"), "utf8");
assert.match(appsCss, /\.armas-ampliadas \[hidden\]\s*\{[^}]*display:\s*none/, "los campos ocultos se ocultan siempre");
for (const r of ["common", "uncommon", "rare", "veryRare", "legendary"]) {
  assert.match(rarityPill(r), new RegExp(`class="aa-rarity aa-rarity-${r}"`));
  assert.match(appsCss, new RegExp(`\\.aa-rarity-${r}\\b`), `color para ${r}`);
}
assert.ok(rarityPill("rare").includes(ES["AA.Rarity.rare"]));

// 1. Forja (2.5.0): marco de taller con placa, índice lateral y barra inferior con la acción principal.
{
  const app = new ForgeApp({ actor });
  const html = await app._renderHTML();
  assert.match(html, /^<div class="aa-wb"><header class="aa-wb-plaque"/);
  assert.match(html, /<nav class="aa-wb-index"[^>]*>(<button[^>]*class="aa-wb-tab[^"]*" data-action="switchTab"[\s\S]*?<\/button>){8}/, "8 pestañas en el índice lateral");
  assert.match(html, /<footer class="aa-wb-foot">[\s\S]*data-action="upgrade"/, "mejorar, en la barra inferior");
}

// 2. Tienda: barra de filtros, filas sin botón de ojo, rareza con color.
{
  const app = new ForgeApp({ actor, merchant });
  app.sel.tab = "shop";
  const html = await app._renderHTML();
  assert.match(html, /<div class="aa-shop-toolbar">/, "barra de filtros");
  for (const nm of ["shopSearch", "shopCat", "shopRarity", "shopSort"]) assert.ok(new RegExp(`class="aa-shop-toolbar">[\\s\\S]*name="${nm}"`).test(html), `${nm} en la barra`);
  assert.doesNotMatch(html, /<label>Categoría<\/label>/, "sin filas de formulario para los filtros");
  const list = html.slice(html.indexOf('aa-shop-list"'));
  assert.doesNotMatch(list, /<button[^>]*>\s*<i class="[^"]*fa-eye/, "el nombre abre los detalles; sin botón de ojo");
  assert.match(list, /class="aa-rarity aa-rarity-/);
  assert.match(list, /aria-expanded="false"/, "el nombre dice si los detalles están abiertos");
  app.sel.shopMode = "sell";
  const sell = await app._renderHTML();
  assert.match(sell, /<div class="aa-shop-toolbar">[\s\S]*name="sellSearch"[\s\S]*name="sellCat"/);
}

// 3. Botín: generar al final de la configuración, filtros solo con más de 4 objetos, tarjetas y pie ordenados.
{
  for (const k of ["AddEquip", "AddMat", "AddCons", "AddBranded", "AddAmmo"]) {
    assert.doesNotMatch(ES[`AA.Loot.${k}`], /^\+/, `es ${k} sin «+» repetido`);
    assert.doesNotMatch(EN[`AA.Loot.${k}`], /^\+/, `en ${k} sin «+» repetido`);
  }
  const app = new LootCreatorApp();
  const empty = await app._renderHTML();
  assert.match(empty, /<div class="aa-loot-roll-bar">[\s\S]*data-action="rollLoot"/, "Generar, al final de la configuración");
  assert.ok(empty.indexOf('data-action="rollLoot"') > empty.indexOf('class="aa-loot-more"'), "después de «Más opciones»");
  app.cfg = { ...app.cfg, equipmentCount: 1, materialsCount: 1, consumablesCount: 1 };
  await app.doGenerate(false);
  app.loot.items = app.loot.items.slice(0, 3);
  let html = await app._renderHTML();
  assert.doesNotMatch(html, /data-action="filterCat"/, "con 3 objetos no hacen falta filtros");
  assert.match(html, /<div class="aa-qty">[\s\S]*data-action="decQty"[\s\S]*data-action="incQty"/, "cantidad con − y + juntos");
  assert.match(html, /<footer class="aa-wb-foot aa-loot-footer">[\s\S]*data-action="sendChat"[\s\S]*data-action="awardActor"/);
  assert.match(html, /class="aa-rarity aa-rarity-/);
  while (app.loot.items.length < 6) app.loot.items.push({ ...app.loot.items[0], uid: `x${app.loot.items.length}` });
  html = await app._renderHTML();
  assert.match(html, /<div class="aa-loot-toolbar">[\s\S]*data-action="filterCat"[\s\S]*name="lootRarity"[\s\S]*name="lootBook"/, "con 6, una barra de filtros");
}

// 4. Creador de tiendas: materiales plegados, acciones principales y secundarias, eliminar aparte.
{
  const app = new MerchantCreatorApp({ merchant });
  const html = await app._renderHTML();
  assert.match(html, /<details class="aa-cap-mats">/, "la lista de materiales va plegada");
  assert.match(html, /<footer class="aa-wb-foot aa-merchant-actions">[\s\S]*class="aa-wb-acts aa-merchant-actions-more"[\s\S]*class="aa-wb-acts aa-merchant-actions-main"[\s\S]*data-action="saveMerchant"/, "acciones en la barra inferior; guardar, la principal, a la derecha");
  assert.match(html, /data-action="deleteMerchant"[^>]*class="[^"]*is-danger|class="[^"]*is-danger[^"]*"[^>]*data-action="deleteMerchant"/);
  assert.match(html, /data-action="rerollStock"[^>]*aria-label=|aria-label="[^"]*"[^>]*data-action="rerollStock"/, "los secundarios son iconos con nombre accesible");
}

// 5. Barra de BG3: tamaño con − y + (Como BG3 → Grande → Muy grande → Enorme). Por defecto Grande: 2 filas en la misma
//    altura que las 3 de BG3. «Como BG3», 3 filas.
{
  const { hudModel, bg3BarHTML, hudAction } = await imp("apps/hud.mjs");
  for (const i of actor.items) i.system.equipped = false;
  actor.items[0].system.equipped = true;
  const css = readFileSync(path.join(ROOT, "styles/hud.css"), "utf8");
  settings.delete("bg3BarSize");
  let html = bg3BarHTML(hudModel(actor));
  assert.match(html, /<div class="aa-bg3-grid" data-rows="2" data-size="big">/, "por defecto, Grande (2 filas)");
  const group = html.match(/<div class="aa-bg3-group"[^>]*style="--aa-cols:(\d+)"[^>]*>([\s\S]*?)<\/div>/);
  const cellsIn = (group?.[2].match(/class="aa-bg3-slot[ "]|class="aa-bg3-slot-empty"/g) ?? []).length;
  assert.equal(cellsIn % 2, 0, "el bloque se completa por columnas de 2");
  assert.equal(Number(group?.[1]), cellsIn / 2, "tantas columnas como casillas / 2");
  assert.match(css, /\[data-size="big"\][^{]*\{[^}]*--aa-cell:\s*calc\(\(var\(--bg3-hotbar-cell-size, 50px\) \* 3 \+ var\(--aa-gap\)\) \/ 2\)/, "Grande: misma altura que 3 filas de BG3");
  assert.match(css, /grid-template-rows:\s*repeat\(var\(--aa-rows, 3\), var\(--aa-cell\)\)/);
  // Botones − y +
  assert.match(html, /data-aa-hud="barSmaller"/);
  assert.match(html, /data-aa-hud="barBigger"/);
  await hudAction(actor, "barSmaller");
  assert.equal(settings.get("bg3BarSize"), "bg3");
  html = bg3BarHTML(hudModel(actor));
  assert.match(html, /<div class="aa-bg3-grid" data-rows="3" data-size="bg3">/, "«Como BG3»: 3 filas");
  assert.match(html, /<button[^>]*data-aa-hud="barSmaller"[^>]*disabled/, "en el más pequeño, − apagado");
  await hudAction(actor, "barSmaller");
  assert.equal(settings.get("bg3BarSize"), "bg3", "no baja de «Como BG3»");
  for (const step of ["big", "bigger", "huge", "huge"]) { await hudAction(actor, "barBigger"); assert.equal(settings.get("bg3BarSize"), step); }
  assert.match(bg3BarHTML(hudModel(actor)), /<button[^>]*data-aa-hud="barBigger"[^>]*disabled/, "en el más grande, + apagado");
  settings.delete("bg3BarSize");
  await hudAction(actor, "toggleArsenal");
  assert.match(bg3BarHTML(hudModel(actor)), /<div class="aa-bg3-pop" data-rows="2" data-size="big"/, "la bandeja del arsenal, del mismo tamaño");
  await hudAction(actor, "toggleArsenal");
}

// 6. El riel (CA, manos, Forja, Arsenal, Manual…) crece con el mismo − y +.
{
  const { hudModel, bg3BarHTML } = await imp("apps/hud.mjs");
  const css = readFileSync(path.join(ROOT, "styles/hud.css"), "utf8");
  settings.delete("bg3BarSize");
  assert.match(bg3BarHTML(hudModel(actor)), /<div class="aa-bg3-rail" data-size="big">/, "el riel sabe el tamaño");
  for (const sz of ["big", "bigger", "huge"]) assert.match(css, new RegExp(`\\.aa-bg3-rail\\[data-size="${sz}"\\][^{]*\\{[^}]*--aa-rail:`), `riel más grande en ${sz}`);
  assert.match(css, /\.aa-bg3-mini-btn\s*\{[^}]*width:\s*calc\(26px \* var\(--aa-rail, 1\)\)/, "los botones del riel usan la escala");
  assert.match(css, /\.aa-bg3-rail-ac\s*\{[^}]*height:\s*calc\(24px \* var\(--aa-rail, 1\)\)/, "la CA también");
  settings.set("bg3BarSize", "bg3");
  assert.doesNotMatch(bg3BarHTML(hudModel(actor)), /repeat\(3, 26px\)/, "sin tamaños fijos en el HTML");
  settings.delete("bg3BarSize");
}

// 7. Mejoras y Marcas a la vista: una casilla por arma con su número, dorada si hay Marca, y la lista al pasar el ratón.
{
  const { hudModel, bg3BarHTML } = await imp("apps/hud.mjs");
  const m = hudModel(actor);
  const w = m.weapons[0];
  w.upgrades = [{ kind: "upgrade", label: "Reforzada +1" }, { kind: "brand", label: "Marca del Cazador" }];
  const html = bg3BarHTML(m);
  const cell = html.match(/<button[^>]*data-aa-hud="weaponDetails"[^>]*class="[^"]*aa-bg3-upg[^"]*"[^>]*>[\s\S]*?<\/button>|<button[^>]*class="[^"]*aa-bg3-upg[^"]*"[^>]*data-aa-hud="weaponDetails"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? "";
  assert.ok(cell, "casilla de Mejoras y Marcas");
  assert.match(cell, /is-brand/, "dorada si hay Marca");
  assert.match(cell, /aa-bg3-slot-tr">2</, "con el número de mejoras");
  assert.ok(cell.includes("Reforzada +1") && cell.includes("Marca del Cazador"), "la lista, al pasar el ratón");
  w.upgrades = [];
  assert.doesNotMatch(bg3BarHTML(m), /aa-bg3-upg/, "sin mejoras, sin casilla");
}

// 8. Ficha al pasar el ratón (como la de objeto de BG3): cabecera con rareza, ataque y daño, propiedades como etiquetas,
//    Mejoras y Marcas, y el pie con los clics. Va en el data-tooltip (BG3 lo pinta como HTML) y el nombre accesible es texto.
{
  const { hudModel, bg3BarHTML } = await imp("apps/hud.mjs");
  const unesc = (t) => t.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const m = hudModel(actor);
  const w = m.weapons[0];
  w.rarity = "rare";
  w.upgrades = [{ kind: "upgrade", label: "Reforzada +1" }, { kind: "brand", label: "Marca del Cazador" }];
  w.props = [{ key: "fin", value: null }, { key: "ver", value: "1d10" }];
  const html = bg3BarHTML(m);
  const btn = html.match(/<button[^>]*data-aa-hud="attack"[^>]*>/)?.[0] ?? html.match(/<button[^>]*data-aa-hud="weaponDetails"[^>]*>/)?.[0] ?? "";
  const tip = unesc(btn.match(/data-tooltip="([^"]*)"/)?.[1] ?? "");
  assert.match(tip, /<section class="[^"]*bg3-tt-card[^"]*aa-tt/, "ficha con las clases de BG3");
  assert.match(tip, /class="bg3-tt-portrait"/, "con la imagen");
  assert.match(tip, /bg3-tt-title aa-rar-rare/, "nombre del color de su rareza");
  assert.ok(tip.includes(w.name), "y el nombre");
  assert.match(tip, /<ul class="bg3-tt-pills aa-tt-props">[\s\S]*<li class="bg3-tt-pill">/, "propiedades como etiquetas");
  assert.ok(tip.includes("1d10"), "con su valor (Versátil 1d10)");
  assert.match(tip, /class="aa-tt-upg is-brand"[^>]*>[\s\S]*Marca del Cazador/, "Marcas en dorado");
  assert.ok(tip.includes("Reforzada +1"), "y las mejoras");
  assert.match(tip, /class="bg3-tt-hint"/, "pie con los clics");
  const aria = btn.match(/aria-label="([^"]*)"/)?.[1] ?? "";
  assert.doesNotMatch(aria, /&lt;|</, "el nombre accesible es texto, no HTML");
  assert.ok(aria.includes(w.name));
}

// 9. Ficha de acción (Parada, Recargar, Mantener…): icono del color de su coste, coste, usos, descripción y «Clic: usar».
{
  const { hudModel, bg3BarHTML } = await imp("apps/hud.mjs");
  const unesc = (t) => t.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const m = hudModel(actor);
  m.weapons[0].actions = [{ activity: "aaParry000000000", label: "Parada", icon: "fa-solid fa-shield", cost: "Reacción", costType: "reaction", usesText: "1/2", remU: 1, maxU: 2, spent: false, tip: "Suma +2 a la CA contra un ataque." }];
  const btn = bg3BarHTML(m).match(/<button[^>]*data-aa-hud="use"[^>]*>/)?.[0] ?? "";
  const tip = unesc(btn.match(/data-tooltip="([^"]*)"/)?.[1] ?? "");
  assert.match(tip, /<section class="[^"]*bg3-tt-card[^"]*aa-tt-act/, "ficha de acción con las clases de BG3");
  assert.match(tip, /class="aa-tt-icon cost-reaction"/, "icono del color de la reacción");
  assert.ok(tip.includes("Parada") && tip.includes("Reacción") && tip.includes("1/2"), "nombre, coste y usos");
  assert.ok(tip.includes("Suma +2 a la CA"), "descripción");
  assert.match(tip, /class="bg3-tt-hint"/);
  assert.doesNotMatch(btn.match(/aria-label="([^"]*)"/)?.[1] ?? "", /&lt;/, "nombre accesible en texto");
}

// 10. Recargar y Mantener cuentan carga y fiabilidad, no «usos».
{
  const { hudModel, bg3BarHTML } = await imp("apps/hud.mjs");
  const unesc = (t) => t.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const m = hudModel(actor);
  const w = m.weapons[0];
  w.firearm = { reload: { n: 1, max: 6, css: "good" }, rel: { n: 2, max: 6, css: "warn" }, relRule: { text: "Fiabilidad baja", css: "warn" }, oils: [] };
  w.actions = [{ activity: "aaMaintain000000", label: "Mantener arma", icon: "fa-solid fa-oil-can", cost: "Acción", costType: "action", usesText: "", spent: false, tip: "" },
    { activity: "aaReload00000000", label: "Recargar", icon: "fa-solid fa-rotate", cost: "Acción", costType: "action", usesText: "", spent: false, tip: "" }];
  const tips = [...bg3BarHTML(m).matchAll(/<button[^>]*data-aa-hud="use"[^>]*data-tooltip="([^"]*)"/g)].map(x => unesc(x[1]));
  assert.ok(tips[0].includes(`${ES["AA.Hud.CardRel"]}:`) && tips[0].includes("2/6") && !tips[0].includes(`${ES["AA.Hud.CardUses"]}:`), "Mantener: Fiabilidad 2/6");
  assert.ok(tips[1].includes(`${ES["AA.Hud.CardLoad"]}:`) && tips[1].includes("1/6"), "Recargar: Carga 1/6");
}

// 1.69.1: botón de la Forja en los controles de la escena y «Actualizar armas» en la cabecera de la ficha (DJ).
{
  const hooks = {};
  const prevHooks = globalThis.Hooks;
  globalThis.Hooks = { on: (n, f) => { (hooks[n] ??= []).push(f); }, once() {}, callAll() {} };
  const { registerForge } = await imp("apps/forge-app.mjs");
  registerForge();
  // Controles de la escena (v13+: objeto por nombre): un botón «Forja» entre las herramientas de los tokens.
  const controls = { tokens: { name: "tokens", tools: { select: { name: "select", order: 0 }, target: { name: "target", order: 1 } } } };
  for (const f of hooks.getSceneControlButtons ?? []) f(controls);
  const t = controls.tokens.tools.aaForge;
  assert.ok(t, "botón de la Forja en los controles");
  assert.equal(t.button, true, "es un botón (no se queda activo)");
  assert.equal(t.icon, "fa-solid fa-hammer");
  assert.equal(t.order, 2, "al final");
  assert.equal(typeof t.onChange, "function");
  for (const f of hooks.getSceneControlButtons ?? []) f({});
  // Cabecera de la ficha: «Actualizar armas» para el DJ; los jugadores no lo ven.
  const updates = [];
  const scim = { id: "s1", name: "Scimitar", type: "weapon", flags: {}, system: { type: { value: "martialM", baseItem: "scimitar" }, identifier: "scimitar", properties: new Set(["fin", "lgt"]), activities: new Map(), price: { value: 25, denomination: "gp" }, weight: { value: 3 }, description: { value: "" } },
    update: async (u) => { updates.push(u); }, createEmbeddedDocuments: async () => [] };
  const npc = { id: "n1", name: "Bandido", type: "npc", isOwner: true, items: [scim], flags: {}, getFlag: () => undefined };
  npc.items.contents = npc.items;
  const head = (actor) => { const c = []; for (const f of hooks.getHeaderControlsActorSheetV2 ?? []) f({ document: actor }, c); return c; };
  const btn = head(npc).find(c => c.action === "aaUpdateWeapons");
  assert.ok(btn, "botón en la ficha del PNJ");
  assert.equal(btn.label, "AA.Update.SheetBtn");
  game.user.isGM = false;
  assert.ok(!head(npc).some(c => c.action === "aaUpdateWeapons"), "sólo el DJ");
  game.user.isGM = true;
  const infos = [];
  ui.notifications.info = (m) => infos.push(m);
  await btn.onClick();
  assert.equal(updates.length, 1, "la cimitarra pasa a su versión ampliada");
  assert.ok(infos.some(m => m.includes("1")), "y lo dice");
  scim.flags["armas-ampliadas"] = { id: "scimitar" };
  infos.length = 0;
  await btn.onClick();
  assert.equal(updates.length, 1, "ya actualizada: nada");
  assert.ok(infos.some(m => m === ES["AA.Update.SheetNothing"]), "y avisa de que no hay nada");
  globalThis.Hooks = prevHooks;
}

console.log("apps-polish: all assertions passed");
