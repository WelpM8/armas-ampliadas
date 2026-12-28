/**
 * Nombre de los objetos según el idioma de Foundry: en español si el cliente (el DJ que llena los compendios) está en
 * español; si no, en inglés. El inglés de las tablas («Crossbow, light») se escribe como nombre («Light Crossbow»).
 */
const SMALL = new Set(["and", "of", "the", "a", "an", "with", "de", "y", "o'"]);

/** «Crossbow, repeating hand» → «Repeating Hand Crossbow»; «reaper's scythe» → «Reaper's Scythe». */
export function englishName(en) {
  const plain = String(en ?? "").replace(/\s*\(\d+\)\s*$/, "").trim();
  // La coma que se da la vuelta es la del nombre; la de dentro de un paréntesis («(mouth darts, 10)») se queda como está.
  const [, name, tail] = /^(.*?)\s*(\([^()]*\))?$/.exec(plain) ?? [null, plain, ""];
  const reordered = name.includes(",") ? name.split(",").map(s => s.trim()).reverse().join(" ") : name;
  return `${reordered}${tail ? ` ${tail}` : ""}`.split(/\s+/).map((w, i, all) => (i > 0 && !all[i - 1].endsWith(":") && SMALL.has(w.toLowerCase())) ? w.toLowerCase() : w.replace(/^([^\p{L}\d]*)(\p{L})/u, (_, pre, c) => pre + c.toUpperCase())).join(" ");
}

/** ¿Está Foundry en español? */
export const isSpanish = () => String(globalThis.game?.i18n?.lang ?? "es").toLowerCase().startsWith("es");

/** El nombre de un objeto del catálogo (o de un conjuro) en el idioma de Foundry, sin el «(20)» de los lotes. */
export const itemName = (entry) => isSpanish() ? String(entry.es ?? "").replace(/\s*\(\d+\)\s*$/, "") : englishName(entry.en);
