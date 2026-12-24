/**
 * Textos de la ventana del Herbolario según el idioma de Foundry: nombres, resúmenes y descripciones de hierbas
 * (Hamund y flora de Amethyst Dragon) y de Herbal Medicine, y rótulos cortos. En español devuelve los textos de
 * siempre; en inglés, los gemelos `*.en.mjs` (y, si falta uno, el español).
 */
import { HAMUND_DESCRIPTIONS } from "./data/hamund-descriptions.mjs";
import { HAMUND_DESCRIPTIONS_EN } from "./data/hamund-descriptions.en.mjs";
import { AMETHYST_FLORA_EN } from "./data/amethyst-dragon-flora.en.mjs";
import { HERBAL_MEDICINE_EN } from "./data/herbal-medicine.en.mjs";
import { L, herbLang } from "./i18n.mjs";

const isEn = () => herbLang() === "en";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);

/** Primera frase de un texto, recortada a `max` caracteres sin partir palabras. */
export function firstSentence(text, max = 190) {
  const t = String(text ?? "").replace(/<[^>]+>/g, "").trim();
  const m = /^(.+?[.!?])(?:\s|$)/.exec(t);
  let s = m ? m[1] : t;
  if (s.length > max) s = `${s.slice(0, max).replace(/\s+\S*$/, "")}…`;
  return s;
}

/** Descripción completa ({ lore, effect, note }) de una hierba de Hamund. */
export const herbFull = (id) => (isEn() ? HAMUND_DESCRIPTIONS_EN[id] : null) ?? HAMUND_DESCRIPTIONS[id] ?? null;

/** Resumen de una línea de una hierba (Hamund o flora AD). */
export function herbSummary(h) {
  if (!h) return "";
  if (!isEn()) return h.summary ?? "";
  const ad = AMETHYST_FLORA_EN[h.id]?.summary;
  if (ad) return firstSentence(ad);
  const full = HAMUND_DESCRIPTIONS_EN[h.id];
  return full?.effect ? firstSentence(full.effect) : (h.summary ?? "");
}

/** Nombre de la hierba en HTML: «Nombre (English)» en español, solo el inglés en inglés. */
export const herbNameHtml = (h) => (isEn() ? `<strong>${esc(h.en ?? h.name)}</strong>` : `<strong>${esc(h.name)}</strong> <em>(${esc(h.en)})</em>`);

/** Nombre de la hierba en texto plano. */
export const herbNameText = (h) => (isEn() ? (h.en ?? h.name) : `${h.name} (${h.en})`);

/** Textos de un preparado de Herbal Medicine en el idioma activo (name, summary, lore, effect, ingredient). */
export function hmText(x) {
  if (!x) return {};
  if (!isEn()) return { ...x };
  return { ...x, ...(HERBAL_MEDICINE_EN[x.id] ?? {}), name: x.enName ?? x.name };
}

/** Precio con su moneda: «12 po» / «12 gp». */
/** Un número como se escribe en el idioma de Foundry («155,73»). */
export const num = (n) => (Number.isFinite(Number(n)) ? Number(n).toLocaleString(globalThis.game?.i18n?.lang, { maximumFractionDigits: 2 }) : String(n));
export const gp = (n) => `${num(n)} ${L({ es: "po", en: "gp" })}`;

/** «10 usos» / «10 uses». */
export const usesLabel = (n) => (Number(n) === 1 ? L({ es: "1 uso", en: "1 use" }) : L({ es: `${n} usos`, en: `${n} uses` }));
