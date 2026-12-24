import { esc } from "./constants.mjs";

/**
 * Tarjeta de chat con la misma estructura que las de dnd5e (`.chat-card` > `.card-header` con imagen dorada, título y
 * subtítulo; `.card-description`; `.card-buttons`), para que el sistema le dé su estilo.
 *
 * @param {object} o
 * @param {string} [o.img]       Imagen de la cabecera (la del objeto). Si no hay, `icon`.
 * @param {string} [o.icon]      Clases de Font Awesome para la cabecera cuando no hay imagen.
 * @param {string} o.title
 * @param {string} [o.subtitle]
 * @param {string} [o.body]      HTML ya escapado.
 * @param {{action: string, label: string, icon?: string, data?: object}[]} [o.buttons]
 */
export function chatCard({ img, icon, title, subtitle = "", body = "", buttons = [] }) {
  const face = img
    ? `<div class="item-icon"><img class="gold-icon" src="${esc(img)}" alt="${esc(title)}"></div>`
    : `<div class="item-icon aa-fa-icon"><i class="${esc(icon ?? "fa-solid fa-khanda")}" inert></i></div>`;
  const header = `<section class="card-header no-description">${face}<div class="name-stacked"><span class="title">${esc(title)}</span>`
    + `${subtitle ? `<span class="subtitle">${esc(subtitle)}</span>` : ""}</div></section>`;
  const content = body ? `<section class="card-description aa-card-body"><div class="wrapper">${body}</div></section>` : "";
  const btns = buttons.length ? `<div class="card-buttons aa-card-buttons">${buttons.map(cardButton).join("")}</div>` : "";
  return `<div class="chat-card aa-chat-card">${header}${content}${btns}</div>`;
}

/** Botón de tarjeta: `data-aa-action` lo engancha `renderChatMessageHTML`. */
export function cardButton({ action, label, icon = "", data = {} }) {
  const ds = Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
  return `<button type="button" data-aa-action="${esc(action)}"${ds}>${icon ? `<i class="${esc(icon)}" inert></i>` : ""}<span>${esc(label)}</span></button>`;
}

/** Quita los botones de una tarjeta ya hecha y pone en su lugar una línea de cierre. */
export const closeCard = (html, text) => html.replace(/<div class="card-buttons aa-card-buttons">[\s\S]*?<\/div>/, `<p class="supplement aa-done">${esc(text)}</p>`);

/** Quita un solo botón de la tarjeta y escribe el resultado antes de los que queden. */
export function closeButton(html, action, text) {
  const out = html.replace(new RegExp(`<button type="button" data-aa-action="${action}"[^>]*>[\\s\\S]*?</button>`), "");
  return out.replace(/<div class="card-buttons aa-card-buttons">([\s\S]*?)<\/div>/, (_, rest) => `<p class="supplement aa-done">${esc(text)}</p>${rest ? `<div class="card-buttons aa-card-buttons">${rest}</div>` : ""}`);
}
