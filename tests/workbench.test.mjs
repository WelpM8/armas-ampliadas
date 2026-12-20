// Marco común de las ventanas de taller (2.5.0): placa, monedero, índice lateral y pie.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;") } };
globalThis.game = { i18n: { lang: "es", has: () => true, localize: (k) => k, format: (k) => k } };
const { wbPlaque, wbPurse, wbIndex, wbHeading, wbFoot, wbReplace } = await import(pathToFileURL(path.join(ROOT, "scripts/apps/workbench.mjs")).href);

// Placa: retrato, título escapado, subtítulo y emblema como variable CSS.
{
  const html = wbPlaque({ img: "a.webp", title: "La <Forja>", sub: "<em>x</em>", purse: "<b>P</b>", emblem: "\\f6e3" });
  assert.match(html, /^<header class="aa-wb-plaque" style="--wb-emblem: '\\f6e3'">/);
  assert.match(html, /<img class="aa-wb-portrait" src="a.webp" alt="">/);
  assert.match(html, /<h2>La &lt;Forja&gt;<\/h2>/, "el título se escapa");
  assert.match(html, /<div class="aa-wb-sub"><em>x<\/em><\/div>/, "el subtítulo es HTML ya preparado");
  assert.match(html, /<b>P<\/b><\/header>$/);
  assert.doesNotMatch(wbPlaque({ title: "T" }), /<img/, "sin retrato no hay img vacía");
}

// Monedero: solo monedas con saldo, oro siempre y destacado, en orden pp-gp-ep-sp-cp.
{
  const html = wbPurse({ system: { currency: { cp: 12, sp: 0, gp: 12400, pp: 4, ep: 0 } } });
  assert.deepEqual([...html.matchAll(/data-coin="(\w+)"/g)].map(m => m[1]), ["pp", "gp", "cp"]);
  assert.match(html, /class="aa-wb-coin is-main" data-coin="gp"/);
  assert.match(html, /icons\/currency\/gold\.webp/);
  assert.match(html, /12\.400/, "cifras con separador del idioma");
  assert.match(wbPurse({ system: { currency: {} } }), /data-coin="gp"[^>]*>[\s\S]*>0</, "sin dinero: 0 po");
}

// Índice: activa, vacía (salvo la activa), contador, separador y clases heredadas para las pruebas antiguas.
{
  const tabs = [{ id: "a", icon: "fa-solid fa-x", label: "Uno", count: 3 }, { id: "b", icon: "fa-solid fa-y", label: "Dos", count: 0 }, { sep: true }, { id: "c", icon: "fa-solid fa-z", label: "Tres", count: 0 }];
  const html = wbIndex(tabs, "c", { navClass: "aa-forge-tabs", tabClass: "aa-forge-tab", action: "switchTab" });
  assert.match(html, /^<nav class="aa-wb-index aa-forge-tabs" aria-label=/);
  assert.match(html, /class="aa-wb-tab aa-forge-tab" data-action="switchTab" data-tab="a"[^>]*><i class="fa-solid fa-x" inert><\/i><span>Uno<\/span><b>3<\/b>/);
  assert.match(html, /class="aa-wb-tab aa-forge-tab is-empty" data-action="switchTab" data-tab="b"/);
  assert.match(html, /class="aa-wb-tab aa-forge-tab is-active" data-action="switchTab" data-tab="c" aria-current="page"/, "la activa nunca sale apagada");
  assert.match(html, /<hr>/);
  assert.doesNotMatch(wbIndex([{ id: "a", icon: "i", label: "L" }], "a"), /<b>/, "sin contador no hay globo");
}

// Cabecera de sección y pie.
{
  assert.equal(wbHeading("fa-solid fa-x", "Forjar <ya>", "Pista"), `<div class="aa-wb-heading"><h3><i class="fa-solid fa-x" inert></i> Forjar &lt;ya&gt;</h3><p>Pista</p></div>`);
  assert.doesNotMatch(wbHeading("i", "T"), /<p>/);
  assert.equal(wbFoot("<a>", "<b>"), `<footer class="aa-wb-foot"><a><span class="aa-wb-spacer"></span><b></footer>`);
}

// La hoja de estilos se carga y define los temas.
{
  const mod = JSON.parse(readFileSync(path.join(ROOT, "module.json"), "utf8"));
  assert.ok(mod.styles.includes("styles/workbench.css"), "module.json carga workbench.css");
  const css = readFileSync(path.join(ROOT, "styles/workbench.css"), "utf8");
  for (const sel of [".aa-wb {", ".theme-light .aa-wb", ".aa-wb.is-herbal", ".aa-wb-plaque", ".aa-wb-index", ".aa-wb-foot", "prefers-reduced-motion"]) assert.ok(css.includes(sel), `workbench.css define ${sel}`);
  assert.doesNotMatch(css, /:root/, "sin variables globales");
  assert.doesNotMatch(css, /text-transform:\s*uppercase/, "sin etiquetas en mayúsculas");
}
// wbReplace (2.5.2): conserva el desplazamiento del panel y de la columna si sigues en la misma sección.
{
  const fakeContent = (tab) => {
    const c = { _tab: tab, main: { scrollTop: 0 }, aside: { scrollTop: 0 } };
    c.querySelectorAll = (sel) => sel.includes("is-active") ? [{ dataset: { tab: c._tab } }] : [c.main, c.aside];
    Object.defineProperty(c, "innerHTML", { set(v) { c._tab = v; c.main = { scrollTop: 0 }; c.aside = { scrollTop: 0 }; } });
    return c;
  };
  const c = fakeContent("shop");
  c.main.scrollTop = 420; c.aside.scrollTop = 30;
  wbReplace(c, "shop");
  assert.equal(c.main.scrollTop, 420, "misma sección: la lista se queda donde estaba");
  assert.equal(c.aside.scrollTop, 30);
  c.main.scrollTop = 300;
  wbReplace(c, "upgrades");
  assert.equal(c.main.scrollTop, 0, "otra sección: empieza arriba");
}

// HUD de armas (2.5.1): piel propia del panel y acentos en la barra de BG3.
{
  const mod = JSON.parse(readFileSync(path.join(ROOT, "module.json"), "utf8"));
  assert.ok(mod.styles.includes("styles/hud-skin.css"), "module.json carga hud-skin.css");
  const skin = readFileSync(path.join(ROOT, "styles/hud-skin.css"), "utf8");
  for (const sel of ["#aa-weapon-hud:not(.aa-bg3-deck) .aa-hud-head", ".aa-hud-gauge", ".aa-hud-ac::before", "#aa-weapon-hud.aa-bg3-deck .aa-bg3-slot.has-img::after"]) assert.ok(skin.includes(sel), `hud-skin.css define ${sel}`);
  assert.doesNotMatch(skin, /:root/);
  const hud = readFileSync(path.join(ROOT, "scripts/apps/hud.mjs"), "utf8");
  assert.match(hud, /class="aa-hud-weapon r-\$\{esc\(w\.rarity \|\| "common"\)\}/, "la fila del arma lleva su rareza");
  assert.match(hud, /cls: `r-\$\{w\.rarity \|\| "common"\}/, "y la casilla de ataque de la barra de BG3 también");
  assert.match(hud, /class="aa-hud-gauge is-/, "carga y fiabilidad como medidores");
}
console.log("workbench OK");
