/**
 * Marco común de las ventanas de taller (2.5.0): placa de cabecera, monedero,
 * índice lateral, cabecera de sección y pie. Solo maquetación: cada ventana
 * conserva su lógica y sus data-action. Estilos en styles/workbench.css.
 */
import { esc, loc } from "../constants.mjs";

const COIN_ORDER = ["pp", "gp", "ep", "sp", "cp"];
const COIN_IMG = { pp: "platinum", gp: "gold", ep: "electrum", sp: "silver", cp: "copper" };

/**
 * Placa de latón de la cabecera.
 * @param {object} o
 * @param {string} [o.img]    retrato (se omite si no hay)
 * @param {string} o.title    título (texto; se escapa)
 * @param {string} [o.sub]    subtítulo (HTML ya preparado)
 * @param {string} [o.purse]  monedero u otro bloque derecho (HTML)
 * @param {string} [o.emblem] código del glifo de Font Awesome grabado al fondo, p. ej. "\\f6e3"
 */
export function wbPlaque({ img = "", title = "", sub = "", purse = "", emblem = "" } = {}) {
  const style = emblem ? ` style="--wb-emblem: '${esc(emblem)}'"` : "";
  const portrait = img ? `<img class="aa-wb-portrait" src="${esc(img)}" alt="">` : "";
  const subHTML = sub ? `<div class="aa-wb-sub">${sub}</div>` : "";
  return `<header class="aa-wb-plaque"${style}>${portrait}<div class="aa-wb-title"><h2>${esc(title)}</h2>${subHTML}</div>${purse}</header>`;
}

/** Monedero con las monedas de dnd5e: solo las que tienen saldo, y el oro siempre. */
export function wbPurse(actor) {
  const cur = actor?.system?.currency ?? {};
  const lang = globalThis.game?.i18n?.lang;
  const coins = COIN_ORDER.filter(k => k === "gp" || Number(cur[k]) > 0).map(k => {
    const n = Math.max(0, Math.floor(Number(cur[k]) || 0));
    const label = loc(`Coin.${k}`);
    return `<span class="aa-wb-coin${k === "gp" ? " is-main" : ""}" data-coin="${k}" data-tooltip="${esc(label)}" aria-label="${esc(`${n} ${label}`)}"><img src="systems/dnd5e/icons/currency/${COIN_IMG[k]}.webp" alt="">${esc(n.toLocaleString(lang))}</span>`;
  }).join("");
  return `<div class="aa-wb-purse">${coins}</div>`;
}

/**
 * Índice lateral. Cada pestaña: { id, icon, label (texto ya traducido), count?, tooltip? } o { sep: true }.
 * opts.navClass / opts.tabClass añaden clases heredadas; opts.action es el data-action (por defecto switchTab);
 * opts.attr es el atributo de datos que lleva el id (por defecto data-tab).
 */
export function wbIndex(tabs, active, { navClass = "", tabClass = "", action = "switchTab", attr = "data-tab", navStyle = "" } = {}) {
  const items = tabs.map(t => {
    if (t.sep) return "<hr>";
    const isActive = t.id === active;
    const empty = !isActive && t.count !== undefined && !Number(t.count);
    const cls = ["aa-wb-tab", tabClass, isActive ? "is-active" : "", empty ? "is-empty" : ""].filter(Boolean).join(" ");
    const tip = ` data-tooltip="${esc(t.tooltip ? `${t.label}: ${t.tooltip}` : t.label)}"`;
    const badge = t.count !== undefined ? `<b>${esc(t.count)}</b>` : "";
    return `<button type="button" class="${cls}" data-action="${esc(action)}" ${attr}="${esc(t.id)}"${isActive ? ` aria-current="page"` : ""}${tip}><i class="${esc(t.icon)}" inert></i><span>${esc(t.label)}</span>${badge}</button>`;
  }).join("");
  const style = navStyle ? ` style="${esc(navStyle)}"` : "";
  return `<nav class="aa-wb-index${navClass ? ` ${navClass}` : ""}" aria-label="${esc(loc("Workbench.Sections"))}"${style}>${items}</nav>`;
}

/** Cabecera de la sección activa: título con icono y una pista opcional. */
export function wbHeading(icon, title, hint = "") {
  return `<div class="aa-wb-heading"><h3><i class="${esc(icon)}" inert></i> ${esc(title)}</h3>${hint ? `<p>${esc(hint)}</p>` : ""}</div>`;
}

/** Pie fijo: información a la izquierda y acciones a la derecha (ambos HTML). */
export function wbFoot(info = "", actions = "") {
  return `<footer class="aa-wb-foot">${info}<span class="aa-wb-spacer"></span>${actions}</footer>`;
}

/**
 * Sustituye el contenido de la ventana conservando el desplazamiento del panel (.aa-wb-main) y de la columna
 * (.aa-wb-aside) cuando sigues en la misma sección; al cambiar de sección, empieza arriba.
 */
export function wbReplace(content, html) {
  const key = () => [...(content.querySelectorAll?.(".aa-wb-tab.is-active, .aa-wb-seg > .is-active") ?? [])].map(b => b.dataset?.tab ?? b.dataset?.mode ?? "").join("|");
  const panes = () => [...(content.querySelectorAll?.(".aa-wb-main, .aa-wb-aside") ?? [])];
  const before = key();
  const tops = panes().map(el => el.scrollTop);
  content.innerHTML = html;
  if (key() !== before) return;
  panes().forEach((el, i) => { if (tops[i]) el.scrollTop = tops[i]; });
}
