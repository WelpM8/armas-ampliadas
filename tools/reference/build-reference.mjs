#!/usr/bin/env node
/**
 * Libro de referencia en PDF (para consultar sin Foundry): genera el HTML del libro a partir de los mismos datos que el
 * módulo (catálogo, propiedades, manual), en castellano.
 *
 *   node tools/reference/build-reference.mjs <salida.html> [paginas.json]
 *
 * `paginas.json` (opcional) trae el número de página de cada ancla, sacado de una primera pasada del PDF
 * (render-reference.py); con él, el índice y el índice alfabético llevan sus números de página.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = process.argv[2] ?? "/tmp/aa-reference.html";
const PAGES = process.argv[3] && existsSync(process.argv[3]) ? JSON.parse(readFileSync(process.argv[3], "utf8")) : {};
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
const EN = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/en.json"), "utf8")));
const MODULE = JSON.parse(readFileSync(path.join(ROOT, "module.json"), "utf8"));

globalThis.foundry ??= {
  applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => JSON.parse(JSON.stringify(x)), debounce: (f) => f,
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), setProperty() {}, randomID: () => "x"
  }
};
globalThis.game ??= {
  i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  settings: { get: () => undefined }, release: { generation: 14 }, user: { isGM: true }, modules: { get: () => null }
};
globalThis.CONFIG ??= { DND5E: { itemProperties: { mgc: { label: "Mágica" }, foc: { label: "Canalizador" }, stealthDisadvantage: { label: "Desventaja en Sigilo" } }, weaponIds: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
globalThis.ui ??= { notifications: { info() {}, warn() {}, error() {} } };
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);

const { manualPages } = await imp("manual.mjs");
const { applyTacticalRebalance } = await imp("data/rebalance.mjs");
const CATALOG = (await imp("data/catalog.mjs")).CATALOG.map(applyTacticalRebalance);
const { PROPERTIES } = await imp("data/properties.mjs");
const { propText } = await imp("build.mjs");
const { GEAR } = await imp("data/gear.mjs");
const { propOrigin } = await imp("prop-origin.mjs");
const { MAGIC_RARITIES, isMagicItem, magicItemText, magicRarity } = await imp("magic-items.mjs");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const loc = (k) => ES[`AA.${k}`] ?? k;
const pageOf = (id) => PAGES[id] ?? "";

/* ---------------- nombres en inglés (como salen en Foundry): propiedades, encantamientos y materiales ---------------- */
const SYS_EN = { mgc: "Magical", foc: "Focus", stealthDisadvantage: "Stealth Disadvantage" };
const enProp = (key) => EN[`AA.Prop.${key}`] ?? EN[`AA.SysProp.${key}`] ?? SYS_EN[key] ?? key;
const esProp = (key) => ES[`AA.Prop.${key}`] ?? ES[`AA.SysProp.${key}`] ?? key;
/** Lista de propiedades de un arma del catálogo con sus nombres en inglés (los valores, igual que en el módulo). */
function propTextEn(e) {
  return [...(e.props ?? [])].map(k => {
    const v = e.values?.[k];
    if ((k === "thr" || k === "amm") && e.range?.value) return `${enProp(k)} (range ${e.range.value}${e.range.long ? `/${e.range.long}` : ""})`;
    if (!v) return enProp(k);
    if (k === "aaScatter") return `${enProp(k)} (${EN[`AA.Scatter.${v.shape}`] ?? v.shape} ${v.size})`;
    return `${enProp(k)} (${v})`;
  }).sort((a, b) => a.localeCompare(b, "en")).join(", ");
}
/** Diccionarios español → inglés por espacio de nombres (para pasar a inglés los nombres de tablas que vienen del manual). */
const dictOf = (...prefixes) => {
  const d = new Map();
  for (const pre of prefixes) for (const [k, v] of Object.entries(ES)) {
    if (!k.startsWith(pre) || k.slice(pre.length).includes(".") || typeof v !== "string") continue;
    if (EN[k] && !d.has(v)) d.set(v, EN[k]);
  }
  return d;
};
const DICT = {
  prop: dictOf("AA.Prop.", "AA.SysProp."),
  material: dictOf("AA.Material.", "AA.Prop."),
  nybor: dictOf("AA.Nybor.Name."),
  arcane: dictOf("AA.Arcane.Name."),
  rune: dictOf("AA.Rune.Name.", "AA.Prop.")
};
// Tablas cuyo nombre va en inglés, por la primera cabecera: materiales y minerales, encantamientos y runas.
const EN_TABLES = { "Material": DICT.material, "Materia prima": DICT.material, "Gema": DICT.material, "Encantamiento": DICT.nybor,
  "Encantamiento arcano": DICT.arcane, "Runa de Arcanis": DICT.rune, "Piedra rúnica": DICT.rune };
const plain = (h) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
const looksName = (t) => t && t.length <= 60 && !/[.:;]\s|\.$/.test(t);
/** «<strong>Español</strong><br><small>English</small>» → «<strong>English</strong><small>Español</small>». */
function englishFirstCell(cell, dict) {
  const m = cell.match(/^<strong>([^<]+)<\/strong>((?:<br>)?\s*<small>\(?([^<]*?)\)?<\/small>)?([\s\S]*)$/);
  if (!m) return cell;
  const es = plain(m[1]);
  const small = m[3] ? plain(m[3]) : "";
  const en = dict.get(es) ?? (looksName(small) ? small : null);
  if (!en || en === es) return cell;
  const keepSmall = m[2] && plain(small) !== en ? m[2] : "";
  return `<strong>${esc(en)}</strong><small>${m[1]}</small>${keepSmall}${m[4]}`;
}
function englishNames(html) {
  return html.replace(/<table([^>]*)><thead><tr>([\s\S]*?)<\/tr><\/thead><tbody>([\s\S]*?)<\/tbody><\/table>/g, (all, attrs, head, body) => {
    const ths = [...head.matchAll(/<th>([\s\S]*?)<\/th>/g)].map(x => plain(x[1]));
    if (/class="data/.test(attrs)) return all;
    const dict = EN_TABLES[ths[0]];
    const propCol = ths.findIndex(t => t === "Propiedades");
    if (!dict && propCol < 0) return all;
    const rows = body.replace(/<tr([^>]*)>([\s\S]*?)<\/tr>/g, (r, ta, inner) => {
      let i = -1;
      return `<tr${ta}>` + inner.replace(/<td([^>]*)>([\s\S]*?)<\/td>/g, (c, a, content) => {
        i++;
        if (i === 0 && dict) return `<td${a}>${englishFirstCell(content, dict)}</td>`;
        if (i === propCol) return `<td${a}>${translatePropList(content)}</td>`;
        return c;
      }) + "</tr>";
    });
    return `<table${attrs}><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  });
}
/** «Ligera, Arrojadiza (alcance 20/60), Brutal (1d6)» → «Light, Thrown (range 20/60), Brutal (1d6)». */
function translatePropList(text) {
  if (/<(?!\/?(em|i|small)\b)/.test(text)) return text;
  return text.split(/,\s*/).map(tok => {
    const m = tok.match(/^(\s*)([^()]+?)(\s*\([^)]*\))?(\s*)$/);
    if (!m) return tok;
    const en = DICT.prop.get(m[2].trim().replace(/^./, c => c.toUpperCase())) ?? DICT.prop.get(m[2].trim());
    return en ? `${m[1]}${en}${(m[3] ?? "").replace(/alcance/g, "range")}${m[4]}` : tok;
  }).join(", ");
}

/* ---------------- enrichers de Foundry → texto ---------------- */

const DMG = { acid: "ácido", bludgeoning: "contundente", cold: "frío", fire: "fuego", force: "fuerza", lightning: "relámpago", necrotic: "necrótico",
  piercing: "perforante", poison: "veneno", psychic: "psíquico", radiant: "radiante", slashing: "cortante", thunder: "trueno", healing: "curación", temphp: "PG temporales" };
const ABIL = { str: "FUE", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR" };
const SKILL = { ath: "Atletismo", acr: "Acrobacias", arc: "Arcanos", slt: "Juego de manos", ste: "Sigilo", stealth: "Sigilo", sur: "Supervivencia", survival: "Supervivencia",
  prc: "Percepción", inv: "Investigación", med: "Medicina", nat: "Naturaleza", his: "Historia", ins: "Perspicacia", itm: "Intimidación", prf: "Interpretación", per: "Persuasión", dec: "Engaño", rel: "Religión", ani: "Trato con animales" };
const TOOL = { smith: "herramientas de herrero", tinker: "herramientas de hojalatero", poisoner: "útiles de envenenador", herbalism: "útiles de herborista",
  alchemist: "suministros de alquimista", thief: "herramientas de ladrón", jeweler: "herramientas de joyero", leatherworker: "herramientas de peletero", woodcarver: "herramientas de tallista" };
const REF = { ...DMG, grappled: "agarrado", invisible: "invisible", exhaustion: "cansancio", poisoned: "envenenado", prone: "derribado", stunned: "aturdido",
  frightened: "asustado", blinded: "cegado", restrained: "apresado", unconscious: "inconsciente", paralyzed: "paralizado", charmed: "hechizado",
  "half cover": "cobertura media", "three-quarters cover": "cobertura de tres cuartos", stealth: "Sigilo", survival: "Supervivencia", slt: "Juego de manos" };

function dmgText(body) {
  const toks = body.trim().split(/\s+/);
  const types = [], f = [];
  for (const t of toks) {
    if (DMG[t.toLowerCase()]) types.push(DMG[t.toLowerCase()]);
    else if (!/^(average|extended|type=|format=)/i.test(t)) f.push(t);
  }
  return `<span class="roll">${esc(f.join(" "))}${types.length ? ` ${types.join("/")}` : ""}</span>`;
}

export function enrich(html) {
  return String(html)
    .replace(/@UUID\[\.(aaMan[A-Za-z0-9]+)\]\{([^}]*)\}/g, (_, id, label) => `<a class="xref" href="#${id === "aaManmagic000000" ? "cap-magicos" : id}">${label}</a>`)
    .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, "$1")
    .replace(/\[\[\/damage\]\]/g, "la tirada de daño")
    .replace(/\[\[\/damage\s+([^\]]*)\]\]/g, (_, b) => dmgText(b))
    .replace(/\[\[\/heal\s+([^\]]*)\]\]/g, (_, b) => `<span class="roll">${esc(b.trim())} PG</span>`)
    .replace(/\[\[\/r\s+([^\]]*)\]\]/g, (_, b) => `<span class="roll">${esc(b.trim())}</span>`)
    .replace(/\[\[\/save(?:\s+([a-z]+))?(?:\s+(?:dc=)?(\d+))?[^\]]*\]\]/g, (_, ab, dc) => `<span class="roll">salvación${ab ? ` de ${ABIL[ab] ?? ab.toUpperCase()}` : ""}${dc ? ` CD ${dc}` : ""}</span>`)
    .replace(/\[\[\/(?:check|skill)\s+([^\]\s]+)[^\]]*\]\]/g, (_, s) => `<span class="roll">prueba de ${s.split("/").map(k => SKILL[k] ?? k).join(" o ")}</span>`)
    .replace(/\[\[\/tool\s+([^\]\s]+)[^\]]*\]\]/g, (_, s) => `<span class="roll">${TOOL[s] ?? s}</span>`)
    .replace(/&amp;Reference\[([^\]]*)\]|&Reference\[([^\]]*)\]/g, (_, a, b) => { const k = (a ?? b).trim(); return REF[k.toLowerCase()] ?? k; })
    .replace(/<code>\s*(<span class="roll">[^<]*<\/span>)\s*<\/code>/g, "$1")
    .replace(/<code>\s*la tirada de daño\s*<\/code>/g, "la tirada de daño")
    .replace(/<table><thead><tr><th>Mejora<\/th><th>Oficio<\/th>/g, '<table class="forge-up"><thead><tr><th>Mejora</th><th>Oficio</th>')
    .replace(/<table><thead><tr><th>Armadura<\/th>/g, '<table class="armor"><thead><tr><th>Armadura</th>')
    .replace(/<nav class="aa-manual-nav">[\s\S]*?<\/nav>/g, "")
    .replace(/&amp;amp;/g, "&amp;")
    .replace(/(^|[^\d.,])(\d{4,})(\s?p[opc]\b)/g, (_, a, n, u) => `${a}${Number(n).toLocaleString("es-ES", { useGrouping: "always" })}${u}`);
}

/* ---------------- piezas de maquetación ---------------- */

const chapters = [];
let chapterNo = 0, partNo = 0;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
function part(title, blurb) {
  partNo++;
  chapters.push({ kind: "part", id: `part-${partNo}`, no: ROMAN[partNo], title, blurb });
}
function chapter(id, title, html, { kicker = "" } = {}) {
  chapterNo++;
  chapters.push({ kind: "chapter", id, no: chapterNo, title, html, kicker });
}
const H2 = (t, id = "") => `<h2${id ? ` id="${id}"` : ""}>${esc(t)}</h2>`;
const P = (t) => `<p>${t}</p>`;
const B = (t) => `<strong>${esc(t)}</strong>`;
const UL = (items) => `<ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
const NOTE = (title, body, cls = "") => `<aside class="note ${cls}"><h4>${esc(title)}</h4>${body}</aside>`;

const money = (c) => {
  if (!c?.value) return "—";
  const d = { gp: "po", sp: "pp", cp: "pc", pp: "ppt", ep: "pe" }[c.denomination] ?? c.denomination;
  return `${Number(c.value).toLocaleString("es-ES", { useGrouping: "always" })} ${d}`;
};
const lb = (w) => w ? `${String(w).replace(".", ",")} lb` : "—";
const dmgOf = (d) => {
  if (!d) return "—";
  const types = (d.types ?? []).map(t => DMG[t] ?? t).join("/");
  if (d.number == null && d.bonus != null) return `${d.bonus} ${types}`;
  if (d.die === 1) return `${d.number} ${types}`;
  return `${d.number}d${d.die}${d.bonus ? ` + ${d.bonus}` : ""} ${types}`;
};
const BOOK = {
  expanded: "Expanded Weapons & Armor", galore: "Galore", asinine: "Asinine Armory", armoury: "Expanded Armoury", armoryGear: "Armory & Gear",
  clockwork: "Clockwork Dragon", exotic: "Heath Harris", fightersManual: "Fighter's Manual", tounzen: "Z. Tounzen", merchant: "Travelling Merchant",
  monsterHunter: "Monster Hunter's Armory", wristsFists: "Wrists to Fists", oriental: "Oriental Campaigns", armorer: "Armorer's Handbook",
  archersArmory: "Archer's Armory", nybor: "Nybor's Tome", fimr: "Forged in Magic", enchantedAmmo: "Enchanted Ammunition 101",
  legendaryLocker: "Legendary Locker", goblinArsenal: "Goblin Arsenal", arcaneArtillery: "Arcane Artillery", lockedLoaded: "Locked & Loaded", ghesh: "Ghesh's Guide",
  martialUpgrades: "Martial Weapon Upgrades", materialsRealms: "Materials of the Realms", wtdt: "What They Don't Tell You"
};
const bookOf = (e) => BOOK[e.book ?? "expanded"] ?? e.book ?? "";
const rangeOf = (e) => e.range?.value ? `${e.range.value}/${e.range.long ?? e.range.value} pies` : "";

/** Tabla de armas con una fila por arma y su ancla (para el índice alfabético). */
function weaponTable(category) {
  const rows = CATALOG.filter(e => e.kind === "weapon" && e.category === category && !isMagicItem(e)).sort((a, b) => a.es.localeCompare(b.es, "es"));
  return `<table class="data weapons"><thead><tr><th>Arma</th><th>Coste</th><th>Daño</th><th>Peso</th><th>Propiedades</th></tr></thead><tbody>`
    + rows.map(e => `<tr id="w-${e.id}"><td class="name"><strong>${esc(e.es)}</strong><small>${esc(e.en)} · ${esc(bookOf(e))}</small></td>`
      + `<td class="num">${money(e.cost)}</td><td class="dmg">${esc(dmgOf(e.damage))}</td><td class="num">${lb(e.weight)}</td>`
      + `<td class="props">${esc(propTextEn(e)) || "—"}${rangeOf(e) && !/range \d/i.test(propTextEn(e)) ? ` <span class="rng">(${rangeOf(e)})</span>` : ""}</td></tr>`).join("")
    + `</tbody></table>`;
}
const count = (c) => CATALOG.filter(e => e.kind === "weapon" && e.category === c && !isMagicItem(e)).length;
const MAGIC = CATALOG.filter(isMagicItem);
const magicOf = (kinds) => MAGIC.filter(e => kinds.includes(e.kind));
/** Aviso de las listas de equipo: los objetos mágicos con nombre propio van aparte. */
const magicNoteBook = (what, n) => NOTE("Objetos mágicos aparte", P(`${B(`${n} ${what}`)} con nombre propio (Forged in Magic, Nybor, The Archer's Armory, munición encantada…) no salen aquí: son tesoro para dar como recompensa, no equipo de tienda. Están en <a class="xref" href="#cap-magicos">Objetos mágicos</a>.`));

/* ---------------- contenido ---------------- */

const unwrap = (h) => h.replace(/^\s*<div class="aa-manual">/, "").replace(/<\/div>\s*$/, "");
const pages = Object.fromEntries(manualPages().map(p => [p.name, { id: p._id, html: unwrap(enrich(p.text.content)) }]));
/** Corta una página del manual por sus <h2>: desde el que empieza por `from` hasta el que empieza por `to` (sin incluirlo). */
const h2At = (html, title) => { const i = html.search(new RegExp(`<h2>(?:<i[^>]*></i>)?\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)); if (i < 0) throw new Error(`Sin sección: ${title}`); return i; };
const cut = (html, from, to) => html.slice(from ? h2At(html, from) : 0, to ? h2At(html, to) : html.length);

/* Catálogo de equipo generado desde los datos (GEAR), por carpeta y en orden alfabético. */
const gearMoney = (gp) => !gp ? "—" : gp >= 1 ? `${Number(gp).toLocaleString("es-ES", { useGrouping: "always" })} po` : gp >= 0.1 ? `${Math.round(gp * 10)} pp` : `${Math.round(gp * 100)} pc`;
const RARITY = { common: "común", uncommon: "poco común", rare: "rara", veryRare: "muy rara", "very rare": "muy rara", legendary: "legendaria", artifact: "artefacto" };
const gearDesc = (g) => {
  if (g.esDesc || g.enDesc) return g.esDesc || g.enDesc;
  for (const ns of ["ItemDesc", "Gear", "Special"]) { const v = ES[`AA.${ns}.${g.id}`]; if (v) return v; }
  return "";
};
const GBOOK = { packs: "Paquetes de equipo", monsterHunterOils: "Monster Hunter's Weapon Oils", mrhexx: "What They Don't Tell You", alcoholDrugs: "Alcohol & Drugs" };
function gearTable(list, { english = false } = {}) {
  return `<table class="data gear"><thead><tr><th>Objeto</th><th>Precio</th><th>Peso</th><th>Qué hace</th></tr></thead><tbody>`
    + [...list].sort((a, b) => english ? a.en.localeCompare(b.en, "en") : a.es.localeCompare(b.es, "es")).map(g => {
      const meta = [english ? g.es : g.en, BOOK[g.book] ?? GBOOK[g.book] ?? g.book, RARITY[g.rarity]].filter(Boolean).map(esc).join(" · ");
      const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const d = gearDesc(g).replace(new RegExp(`^${reEsc(g.es)}\\s*\\([^)]*\\)\\.\\s*`), "");
      return `<tr id="g-${g.id}"><td class="name"><strong>${esc(english ? g.en : g.es)}</strong><small>${meta}</small></td><td class="num">${gearMoney(g.cost)}</td><td class="num">${lb(g.weight)}</td><td class="desc">${d ? enrich(/[<]/.test(d) ? d : esc(d)) : "—"}</td></tr>`;
    }).join("") + `</tbody></table>`;
}
const gearOf = (kind, folder) => GEAR.filter(g => (!kind || g.kind === kind) && g.folder === folder);
const pg = (name) => { const p = pages[name]; if (!p) throw new Error(`Falta la página del manual: ${name}`); return p; };

// Parte I · Reglas
part("Reglas y mecánicas", "Cómo funciona el arsenal ampliado en la mesa: manos, conjuntos, modos de ataque, propiedades y el flujo de un combate.");

chapter("cap-uso", "Cómo usar esta guía", `
${P(`Este libro recoge, en un solo sitio, todo lo que trae ${B("Armas y Armaduras Ampliadas")}: cada arma, armadura, munición y objeto, las propiedades y lo que hacen, los metales y materiales, la Forja y sus precios, y las reglas que el módulo aplica solo en Foundry. Está pensado para consultarlo durante la partida sin tener Foundry abierto.`)}
${NOTE("Buscar algo rápido", UL([
  `${B("Índice")} y ${B("marcadores")}: el índice del principio y los marcadores del lector de PDF llevan a cada capítulo y sección con un clic.`,
  `${B("Buscar")} (Ctrl+F): todo el texto es buscable, también los nombres en inglés (debajo de cada nombre en las tablas).`,
  `${B("Índice alfabético de armas")}: al final, todas las armas ordenadas por nombre con su página.`
]))}
${H2("Abreviaturas y convenciones")}
${UL([
  `${B("po, pp, pc")}: piezas de oro, plata y cobre. ${B("lb")}: libras. Las distancias van en ${B("pies")}.`,
  `${B("FUE, DES, CON, INT, SAB, CAR")}: características. ${B("CD")}: clase de dificultad. ${B("CA")}: clase de armadura.`,
  `${B("c/c")}: cuerpo a cuerpo. En las tablas, debajo de cada nombre va el nombre original en inglés y el libro del que sale.`,
  `${B("Propiedades con valor")}: «Brutal (1d6)», «Alcance (20/60)», «Recarga (6)»… el número o dado entre paréntesis es el de esa arma.`
])}
${H2("Qué hace el módulo solo")}
${P("En la tabla de propiedades verás cómo se aplica cada una en Foundry. Al jugar sin Foundry, todo eso lo resuelve la mesa a mano con la misma regla:")}
${UL([
  `${B("Sola, al tirar")}: ventaja, desventaja, dados o efectos que el módulo añade a la tirada.`,
  `${B("Modo de ataque")}: se elige al atacar (por ejemplo, «a dos manos», «montado» o «ráfaga a un objetivo»).`,
  `${B("Actividad en el objeto")}: un botón propio del arma (Recargar, Apuntar, Desviar…).`,
  `${B("Efecto en la ficha")}: un efecto activo (Guardia, CA…).`,
  `${B("Descripción")}: la regla está escrita, pero se aplica a criterio del DJ.`
])}`);

{
  const hero = pg("Bienvenida").html.match(/<div class="aa-manual-stats">[\s\S]*?<\/div>/)?.[0] ?? "";
  const books = new Map();
  const bump = (book, col) => { const k = book ?? "expanded"; const r = books.get(k) ?? books.set(k, { w: 0, a: 0, m: 0, p: 0, g: 0 }).get(k); r[col]++; };
  for (const e of CATALOG) bump(e.book, e.kind === "weapon" ? "w" : e.kind === "ammo" ? "m" : "a");
  for (const p of PROPERTIES) bump(p.book, "p");
  for (const g of GEAR) if (g.book) bump(g.book, "g");
  const name = (k) => BOOK[k] ?? GBOOK[k] ?? k;
  const rows = [...books].sort((x, y) => (y[1].w + y[1].a + y[1].m + y[1].p + y[1].g) - (x[1].w + x[1].a + x[1].m + x[1].p + x[1].g));
  const n = (v) => v || "—";
  chapter(pg("Bienvenida").id, "Qué trae el módulo",
    P(`${B("Armas y Armaduras Ampliadas")} reúne en un solo arsenal, traducido y ajustado a D&D 5e (reglas de 2014), el contenido de varios suplementos. Este libro recoge todo lo que trae el módulo:`)
    + hero
    + H2("Libros de origen", "libros")
    + P("Cada objeto y propiedad lleva en las tablas el libro del que sale. Esta tabla resume qué aporta cada uno (el equipo sin libro indicado viene de Galore o del propio módulo).")
    + `<table class="data books"><thead><tr><th>Libro</th><th>Armas</th><th>Armaduras y escudos</th><th>Munición</th><th>Propiedades</th><th>Equipo y materiales</th></tr></thead><tbody>`
    + rows.map(([k, r]) => `<tr><td class="name"><strong>${esc(name(k))}</strong></td><td class="num">${n(r.w)}</td><td class="num">${n(r.a)}</td><td class="num">${n(r.m)}</td><td class="num">${n(r.p)}</td><td class="num">${n(r.g)}</td></tr>`).join("")
    + `</tbody></table>`);
}

chapter("cap-combate", "Reglas de combate del módulo", `
${P("Además de las reglas de cada arma, el módulo usa unas pocas reglas generales que conviene conocer en la mesa.")}
${H2("Manos")}
${UL([
  `Cada arma o escudo equipado ocupa sus manos: ${B("a dos manos 2")}, ${B("una mano o escudo 1")}, ${B("ajustada al cuerpo (Vestida) 0")}.`,
  `Un personaje tiene ${B("2 manos")}, o ${B("4")} si tiene un rasgo de brazos de más (Brazos secundarios, thri-kreen…). El DJ puede fijar otra cantidad.`,
  `${B("No ocupan mano")}: el golpe desarmado (puñetazo, patada, cabezazo), los ataques naturales de las criaturas (Mordisco, Garras, Coletazo, Cornada, Tentáculos…), las armas de asedio y lo marcado con la propiedad ${B("No ocupa mano")}.`,
  `Al equipar algo que no cabe, se guarda sólo lo justo para que quepa (primero lo que ocupa dos manos).`
])}
${H2("Armas de reserva")}
${P(`Llevar espada y arco a la vez es lo normal. Si lo que no cabe en las manos es un ${B("arma a distancia que no se arroja")} (arco, ballesta, pistola…), queda ${B("de reserva")} —a la espalda o al cinto— en lugar de contar como conflicto. Para usarla hay que guardar o soltar lo que se lleva en la mano: una ${B("interacción con objeto")}. Mandoble y escudo, en cambio, no caben y es un conflicto real.`)}
${H2("Conjuntos de armas I y II")}
${P(`Como en Baldur's Gate 3, cada personaje tiene dos conjuntos. Al cambiar, lo que lleva en la mano se guarda en el conjunto actual y se equipa el otro (por ejemplo, ${B("I: espada y escudo")} ↔ ${B("II: arco largo")}). La armadura, los ataques naturales y lo que no ocupa mano no cambian.`)}
${H2("Arma improvisada")}
${P(`Un objeto que no es un arma hace ${B("1d4")} (hasta 1d12 si el DJ lo permite) del tipo que corresponda; si se arroja, alcance ${B("20/60 pies")}. Si se parece a un arma, se usa como ella (una pata de mesa es una clava, una botella rota una daga). El DJ puede concederle propiedades del módulo, y funcionan. Con la dote ${B("Camorrista de taberna")} eres competente.`)}
${NOTE("Objetos típicos", UL(["Pata de mesa: 1d4 contundente, ligera.", "Botella rota: 1d4 perforante, ligera y sutil.", "Silla: 1d4 contundente.", "Sartén: 1d4 contundente, ligera.", "Piedra o jarra: 1d4 contundente, se arroja (20/60).", "Viga: 1d8 contundente, pesada y a dos manos."]))}
`);

chapter(pg("Modos de ataque").id, "Modos de ataque", pg("Modos de ataque").html);
const HOWB = { auto: ["Sola, al tirar", "is-auto"], mode: ["Modo de ataque", "is-mode"], activity: ["Actividad del objeto", "is-act"], effect: ["Efecto en la ficha", "is-fx"], info: ["Descripción", "is-info"], note: ["Descripción", "is-info"] };
const badgeHow = (h) => `<span class="aa-manual-badge ${HOWB[h]?.[1] ?? ""}">${HOWB[h]?.[0] ?? h}</span>`;
/** Tabla de propiedades con el nombre en inglés (como en Foundry) y, debajo, el español y el libro. */
function propTable(list, { headName = "Propiedad" } = {}) {
  return `<table class="data props"><thead><tr><th>${headName}</th><th>Qué hace</th><th>En Foundry</th></tr></thead><tbody>`
    + [...list].sort((a, b) => enProp(a.key).localeCompare(enProp(b.key), "en")).map(p => {
      const o = propOrigin(p.key);
      const sub = [esProp(p.key), p.book ? BOOK[p.book] ?? p.book : "", o.alsoUpgrade ? "también se forja como mejora" : ""].filter(Boolean).map(esc).join(" · ");
      return `<tr id="p-${p.key}"><td class="name"><strong>${esc(enProp(p.key))}</strong><small>${sub}</small></td>`
        + `<td>${enrich(esc(loc(`PropDesc.${p.key}`)))}</td><td class="how">${badgeHow(p.how)}</td></tr>`;
    }).join("") + `</tbody></table>`;
}
const byOrigin = (origin, kind) => PROPERTIES.filter(p => propOrigin(p.key).origin === origin && (!kind || (p.kind ?? "weapon") === kind));
{
  const src = pg("Propiedades").html;
  const intro = src.slice(0, src.indexOf('<div class="aa-manual-callout is-tip"><i class="fa-solid fa-circle-info">'));
  const outro = src.slice(src.lastIndexOf('<div class="aa-manual-callout'));
  const weapon = byOrigin("property").filter(p => p.kind !== "armor");
  const armor = byOrigin("property", "armor");
  const ench = byOrigin("enchant");
  const n = (o) => byOrigin(o).length;
  chapter(pg("Propiedades").id, "Propiedades",
    intro
    + NOTE("Propiedad, material, mejora o encantamiento", UL([
      `En la ficha de Foundry todo sale como «propiedad», pero ${B("no todo es del arma")}. Aquí están solo las que un arma, armadura o escudo ${B("trae de serie")} (o las que el DJ le da a un arma improvisada) y los encantamientos de munición.`,
      `${B(`Materiales (${n("material")})`)}: los da el metal o la madera del que está hecho el objeto, por ejemplo Crysteel (acero cristalino) o Cold Iron. Están en <a class="xref" href="#mat-props">Qué hace cada material</a>.`,
      `${B(`Mejoras de la Forja (${n("upgrade")})`)}: se forjan después, con oro y días de trabajo. Están en <a class="xref" href="#${pg("La Forja: reglas, rangos y precios").id}">Cómo funciona el crafteo</a>.`,
      `${B(`Mods de armas de fuego (${n("mod")})`)}: piezas que se montan en una ranura. Están en <a class="xref" href="#${pg("Locked & Loaded: Armas de Fuego").id}">Locked &amp; Loaded</a>.`,
      `Los nombres de propiedades, encantamientos y materiales van ${B("en inglés, como salen en Foundry")}; debajo, el nombre en español y el libro de origen. Algunas propiedades de serie también se pueden forjar como mejora en otra arma (lo indica debajo del nombre).`
    ]))
    + H2(`Propiedades de armas (${weapon.length})`, "props-weapon") + propTable(weapon)
    + H2(`Propiedades de armaduras y escudos (${armor.length})`, "props-armor") + propTable(armor)
    + H2(`Encantamientos de munición (E) (${ench.length})`, "props-enchant") + P("Encantamientos de flechas, virotes y balas; la munición encantada del catálogo ya los trae.") + propTable(ench, { headName: "Encantamiento" })
    + outro);
}

// Parte II · Arsenal
part("El arsenal", "Todas las armas del módulo, separadas por categoría y alcance, con las armaduras, escudos y munición.");
const wIntro = (text, cats) => P(text) + `<div class="stats">${cats.map(([c, l]) => `<span><strong>${count(c)}</strong> ${l}</span>`).join("")}</div>`
  + magicNoteBook("armas mágicas", magicOf(["weapon"]).length);
chapter(pg("Armas: Simples").id, "Armas simples",
  wIntro("Armas de uso general que cualquier aventurero sabe manejar.", [["simpleM", "cuerpo a cuerpo"], ["simpleR", "a distancia"]])
  + H2("Armas simples cuerpo a cuerpo", "simpleM") + weaponTable("simpleM")
  + H2("Armas simples a distancia", "simpleR") + weaponTable("simpleR"));
chapter(pg("Armas: Marciales").id, "Armas marciales",
  wIntro("El armamento de los combatientes entrenados, con más variedad de alcances, dados y propiedades.", [["martialM", "cuerpo a cuerpo"], ["martialR", "a distancia"]])
  + H2("Armas marciales cuerpo a cuerpo", "martialM") + weaponTable("martialM")
  + H2("Armas marciales a distancia", "martialR") + weaponTable("martialR"));
chapter(pg("Armas: Avanzadas").id, "Armas avanzadas",
  wIntro(`Armamento complejo y armas de fuego. ${B("Competencia")}: si eres competente con todas las armas marciales, lo eres también con las avanzadas; la dote ${B("Artillero")} (Gunner) da competencia con las avanzadas a distancia.`, [["advancedM", "cuerpo a cuerpo"], ["advancedR", "a distancia"]])
  + H2("Armas avanzadas cuerpo a cuerpo", "advancedM") + weaponTable("advancedM")
  + H2("Armas avanzadas a distancia", "advancedR") + weaponTable("advancedR"));
chapter(pg("Armas: Exóticas y Especiales").id, "Armas exóticas",
  wIntro(`Variantes únicas con nombre propio de ${B("Galore")} y ${B("Asinine")}. Piden la competencia ${B("Armas exóticas")} (o la marcial, si el DJ activa ese ajuste).`, [["exoticM", "cuerpo a cuerpo"], ["exoticR", "a distancia"]])
  + H2("Armas exóticas cuerpo a cuerpo", "exoticM") + weaponTable("exoticM")
  + H2("Armas exóticas a distancia", "exoticR") + weaponTable("exoticR")
  + (pg("Armas: Exóticas y Especiales").html.match(/<div class="aa-manual-grid">[\s\S]*$/)?.[0] ?? ""));
chapter(pg("Armaduras y escudos").id, "Armaduras y escudos", pg("Armaduras y escudos").html);
{
  const src = pg("Munición y armas de fuego").html;
  const rules = src.slice(src.indexOf('<div class="aa-manual-card">'));
  const AMMO = CATALOG.filter(e => e.kind === "ammo" && !isMagicItem(e));
  const byId = new Map(AMMO.map(e => [e.id, e]));
  const descA = (e) => { for (const ns of ["Special", "ItemDesc", "Desc"]) { const v = ES[`AA.${ns}.${e.id}`]; if (v) return v; } return ""; };
  const GROUPS = [
    ["Flechas", ["arrow"], "a-flechas"], ["Virotes de ballesta", ["crossbowBolt"], "a-virotes"],
    ["Balas, cartuchos y granadas", ["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "grenadeRound", "bellowsCanister"], "a-fuego"],
    ["Honda y cerbatana", ["slingBullet", "blowgunNeedle"], "a-honda"], ["Asedio", ["cannonball", "ballistaBolt", "harpoonRound"], "a-asedio"]
  ];
  const row = (e) => {
    const meta = [e.en, BOOK[e.book] ?? e.book, RARITY[e.rarity]].filter(Boolean).map(esc).join(" · ");
    let d = descA(e);
    const base = !d && e.baseId ? byId.get(e.baseId) : null;
    d = d ? enrich(esc(d)) : base ? `Como <a class="xref" href="#m-${base.id}">${esc(base.es)}</a>.` : "—";
    return `<tr id="m-${e.id}"><td class="name"><strong>${esc(e.es)}</strong><small>${meta}</small></td><td class="num">${money(e.cost)}</td><td class="num">${lb(e.weight)}</td><td class="desc">${d}</td></tr>`;
  };
  chapter(pg("Munición y armas de fuego").id, "Munición y pólvora",
    P(`Las ${AMMO.length} municiones de equipo del módulo, por tipo y en orden alfabético. Las de virote que funcionan igual que una flecha remiten a ella.`)
    + magicNoteBook("municiones mágicas", magicOf(["ammo"]).length)
    + `<div class="stats">${GROUPS.map(([t, types, id]) => `<a href="#${id}"><span><strong>${AMMO.filter(e => types.includes(e.ammoType)).length}</strong> ${t.toLowerCase()}</span></a>`).join("")}</div>`
    + rules
    + GROUPS.map(([t, types, id]) => H2(t, id) + `<table class="data gear"><thead><tr><th>Munición</th><th>Coste</th><th>Peso</th><th>Qué hace</th></tr></thead><tbody>`
      + AMMO.filter(e => types.includes(e.ammoType)).sort((a, b) => a.es.localeCompare(b.es, "es")).map(row).join("") + `</tbody></table>`).join(""));
}

// Parte III · Materiales
part("Metales y materiales", "Los materiales especiales de los que se forjan armas y armaduras, lingotes, maderas, gemas y componentes: qué hacen, cuánto cuestan y dónde encontrarlos.");
const forja = pg("La Forja: reglas, rangos y precios").html;
chapter("cap-metales", "Metales y materiales especiales",
  P(`Todo arma, armadura, escudo o munición puede estar hecha de ${B("un material especial")}. El material cambia una regla del objeto (supera resistencias, reduce el peso, amplía el crítico…) y tiene un precio fijo que se suma al del objeto. Las armas pueden además ser de ${B("Obra maestra")}.`)
  + cut(forja, "1. Materiales especiales", "2. Mejoras de Forja").replace(/(<h2>(?:<i[^>]*><\/i>)?\s*)1\. /, "$1")
  + H2(`Qué hace cada material (${byOrigin("material").length})`, "mat-props")
  + P("En Foundry el material sale como una propiedad más del arma o la armadura. Esta es la regla de cada uno, por su nombre en inglés.")
  + propTable(byOrigin("material"), { headName: "Material" }));
chapter(pg("Materials of the Realms").id, "Materiales de los Reinos", pg("Materials of the Realms").html);
{
  const mats = [...gearOf("loot", "materials"), ...gearOf("consumable", "materials")];
  chapter("cap-lingotes", "Catálogo de materiales y componentes",
    P(`Los ${mats.length} materiales que se pueden comprar, saquear o llevar al herrero: lingotes y núcleos, maderas, pieles, gemas, polvos y componentes, por su nombre en inglés (como en Foundry). Si el personaje lleva el material que pide una mejora, su valor se descuenta del precio.`)
    + gearTable(mats, { english: true }));
}

// Parte IV · Crafteo
part("Crafteo: la Forja", "Cómo se mejoran, encantan y fabrican las armas y armaduras: capas, límites, precios, tiempos y materiales.");
chapter(pg("La Forja: reglas, rangos y precios").id, "Cómo funciona el crafteo: la Forja",
  P(`Mejorar un objeto es ${B("apilar capas")} sobre él. Cada capa tiene un límite (cuántas admite el objeto), unas reglas de compatibilidad y un coste en oro, días de trabajo o materiales. La tabla siguiente resume todas las capas en el orden en que se suelen aplicar; las secciones de después dan los detalles y precios.`)
  + NOTE("Quién hace el trabajo y cuánto tarda", UL([
    `${B("Un personaje")} con las herramientas que pida la capa (de herrero para casi todo; de herrero rúnico, de hojalatero o de alquimista donde se indica) y, para la magia, un lanzador de conjuros.`,
    `${B("Un herrero PNJ")}: cobra al encargar y se queda el objeto hasta terminar. Las mejoras de Forja tardan lo que dice su regla (por ejemplo, 1 día por rango de Templado marcial); Nybor y los arcanos, los días de su tabla; el resto, ${B("1 día por cada 100 po")} (de 1 a 30 días).`,
    `${B("Materiales propios")}: si el personaje aporta el lingote, kit de forja, runa, piedra rúnica o polvo de gemas, su valor se descuenta del precio (o la capa sale gratis si el material la cubre entera).`,
    `${B("Deshacer")}: las capas físicas, materiales, obra maestra, piedras rúnicas y encantamientos de Nybor se pueden retirar; desencantar un arcano cuesta 3.000 po.`
  ]))
  + cut(forja, "Compatibilidad y flujo", "1. Materiales especiales") + cut(forja, "2. Mejoras de Forja", null));
chapter(pg("Marcas de Arma y Lore").id, "Marcas de arma", pg("Marcas de Arma y Lore").html);
chapter(pg("Encantamientos y Objetos de Nybor").id, "Encantamientos de Nybor", pg("Encantamientos y Objetos de Nybor").html);
chapter(pg("The Complete Armorer's Handbook y Piedras rúnicas").id, "Runas y piedras rúnicas", pg("The Complete Armorer's Handbook y Piedras rúnicas").html);
chapter(pg("Aceites de arma (Monster Hunter)").id, "Aceites de arma", pg("Aceites de arma (Monster Hunter)").html);
chapter(pg("Ghesh's Guide to Making Things: azurita, forja y bombas").id, "Azurita, forja y bombas de Ghesh", pg("Ghesh's Guide to Making Things: azurita, forja y bombas").html);

// Parte V · Suplementos
part("Suplementos y armas de fuego", "Las reglas propias de cada libro incluido: Galore, Asinine, Armoury, armas orientales, arquería, munición encantada, Forged in Magic, Arcane Artillery y Locked & Loaded.");
const galore = pg("Galore: exóticas, monje, asta y equipo");
const gearSplit = galore.html.search(/<h2>(?:<i[^>]*><\/i>)?\s*Equipo, bombas, pociones y materiales/);
chapter(galore.id, "Galore: exóticas, monje y asta", gearSplit > 0 ? galore.html.slice(0, gearSplit) : galore.html);
for (const [name, title] of [
  ["Asinine: armas de fuego, palabras clave y munición especial", "Asinine Armory"],
  ["Expanded Armoury: armas, armaduras y propiedades", "Expanded Armoury"],
  ["Oriental Campaigns: armas orientales, tamahagane y equipo", "Armas orientales"],
  ["The Archer's Armory: arcos, munición especial y runas", "The Archer's Armory"],
  ["Munición encantada 101 y Casillero legendario", "Munición encantada y Casillero legendario"],
  ["Forged in Magic: REFORGED (Arcanis 5E)", "Forged in Magic (Arcanis)"],
  ["Arsenal Goblin y Arcane Artillery", "Arsenal Goblin y Arcane Artillery"],
  ["Locked & Loaded: Armas de Fuego", "Locked & Loaded"]
]) chapter(pg(name).id, title, pg(name).html);

// Parte VI · Equipo
part("Equipo y consumibles", "Equipo de aventura, bombas, trampas, pociones, venenos, aceites, bebidas y drogas, paquetes y conjuros.");
{
  const groups = [
    ["Equipo de aventura y herramientas", [...gearOf("equipment", "gear"), ...gearOf("tool", "gear")], "g-equipo"],
    ["Bombas y granadas", gearOf("consumable", "bombs"), "g-bombas"],
    ["Trampas", gearOf("consumable", "traps"), "g-trampas"],
    ["Consumibles", gearOf("consumable", "gear"), "g-consumibles"],
    ["Pociones", gearOf("consumable", "potions"), "g-pociones"],
    ["Venenos", gearOf("consumable", "poisons"), "g-venenos"],
    ["Aceites de arma", gearOf("consumable", "weaponOils"), "g-aceites"]
  ];
  const n = groups.reduce((a, [, l]) => a + l.length, 0);
  chapter("cap-equipo", "Catálogo de equipo y consumibles",
    P(`Los ${n} objetos de equipo y consumibles del módulo, separados por tipo y en orden alfabético. Las piedras rúnicas están en ${`<a class="xref" href="#${pg("The Complete Armorer's Handbook y Piedras rúnicas").id}">Runas y piedras rúnicas</a>`} y los materiales en el ${`<a class="xref" href="#cap-lingotes">Catálogo de materiales</a>`}.`)
    + `<div class="stats">${groups.map(([t, l, id]) => `<a href="#${id}"><span><strong>${l.length}</strong> ${t.toLowerCase()}</span></a>`).join("")}</div>`
    + groups.map(([t, l, id]) => H2(t, id) + gearTable(l)).join(""));
}
chapter(pg("Alcohol & Drugs").id, "Alcohol y drogas", pg("Alcohol & Drugs").html);
chapter(pg("Paquetes de equipo y Tablas aleatorias").id, "Paquetes de equipo y tablas", pg("Paquetes de equipo y Tablas aleatorias").html);
chapter(pg("Conjuros revisados").id, "Conjuros revisados", pg("Conjuros revisados").html);

// Parte · Objetos mágicos (tesoro y recompensas, no equipo de tienda).
part("Objetos mágicos", "Armas, armaduras, escudos y municiones mágicas con nombre propio: tesoro para dar como recompensa, ordenado por rareza.");
{
  const RAR = { common: "Comunes", uncommon: "Poco comunes", rare: "Raros", veryRare: "Muy raros", legendary: "Legendarios", artifact: "Artefactos" };
  const base = (e) => e.kind === "weapon" ? ({ simpleM: "Simple c/c", simpleR: "Simple a dist.", martialM: "Marcial c/c", martialR: "Marcial a dist.", advancedM: "Avanzada c/c", advancedR: "Avanzada a dist.", exoticM: "Exótica c/c", exoticR: "Exótica a dist." }[e.category] ?? "Arma")
    : e.kind === "shield" ? "Escudo" : e.kind === "armor" ? ({ clothing: "Ropa", light: "Ligera", medium: "Media", heavy: "Pesada" }[e.category] ?? "Armadura") : "Munición";
  const stat = (e) => e.kind === "weapon" ? dmgOf(e.damage) : e.kind === "shield" ? `CA +${e.ac}` : e.kind === "armor" ? (e.ac != null ? `CA ${e.ac}` : "—") : "—";
  const rowId = (e) => e.kind === "weapon" ? `w-${e.id}` : `x-${e.id}`;
  const table = (list) => `<table class="data gear magic"><thead><tr><th>Objeto</th><th>Tipo</th><th>Daño / CA</th><th>Valor</th><th>Efecto</th></tr></thead><tbody>`
    + [...list].sort((a, b) => a.es.localeCompare(b.es, "es")).map(e => {
      const meta = [e.en, BOOK[e.book] ?? e.book, e.attunement ? "requiere sintonía" : ""].filter(Boolean).map(esc).join(" · ");
      const txt = magicItemText(e);
      return `<tr id="${rowId(e)}"><td class="name"><strong>${esc(e.es)}</strong><small>${meta}</small></td><td class="num">${base(e)}</td><td class="dmg">${esc(stat(e))}</td><td class="num">${money(e.cost)}</td><td class="desc">${txt ? enrich(esc(txt)) : "—"}</td></tr>`;
    }).join("") + `</tbody></table>`;
  const section = (title, id, list) => H2(`${title} (${list.length})`, id) + MAGIC_RARITIES.map(r => {
    const rows = list.filter(e => magicRarity(e) === r);
    return rows.length ? `<h3>${RAR[r]} (${rows.length})</h3>` + table(rows) : "";
  }).join("");
  chapter("cap-magicos", "Objetos mágicos con nombre propio",
    P(`Estas ${B(`${MAGIC.length} armas, armaduras, escudos y municiones`)} son ${B("objetos mágicos")}, como los de la Guía del Dungeon Master: se encuentran en tesoros o se dan como ${B("recompensa")}, no se compran en cualquier tienda. Por eso no salen en las listas de armas, armaduras y munición del arsenal.`)
    + NOTE("El valor", P(`Es el de su libro (o el de su rareza): sirve al DJ para repartir tesoro o fijar una recompensa. Un mercader de nivel alto o un arcanista puede tener alguno a la venta si el DJ quiere. En Foundry están en la carpeta ${B("Objetos mágicos")} de los compendios de armas, armaduras y munición, por rareza.`))
    + `<div class="stats"><a href="#mg-armas"><span><strong>${magicOf(["weapon"]).length}</strong> armas</span></a><a href="#mg-armaduras"><span><strong>${magicOf(["armor", "shield"]).length}</strong> armaduras y escudos</span></a><a href="#mg-municion"><span><strong>${magicOf(["ammo"]).length}</strong> municiones</span></a></div>`
    + section("Armas mágicas", "mg-armas", magicOf(["weapon"]))
    + section("Armaduras y escudos mágicos", "mg-armaduras", magicOf(["armor", "shield"]))
    + section("Munición mágica", "mg-municion", magicOf(["ammo"])));
}

// Apéndice: índice alfabético de armas.
const CATNAME = { simpleM: "Simple c/c", simpleR: "Simple a dist.", martialM: "Marcial c/c", martialR: "Marcial a dist.", advancedM: "Avanzada c/c", advancedR: "Avanzada a dist.", exoticM: "Exótica c/c", exoticR: "Exótica a dist." };
const allW = CATALOG.filter(e => e.kind === "weapon" && CATNAME[e.category]).sort((a, b) => a.es.localeCompare(b.es, "es"));
const RAR1 = { common: "común", uncommon: "poco común", rare: "rara", veryRare: "muy rara", legendary: "legendaria", artifact: "artefacto" };
const catLabel = (e) => isMagicItem(e) ? `Mágica, ${RAR1[magicRarity(e)]}` : CATNAME[e.category];
const letters = new Map();
for (const e of allW) { const L = e.es[0].toLocaleUpperCase("es").normalize("NFD").replace(/[̀-ͯ]/g, ""); (letters.get(L) ?? letters.set(L, []).get(L)).push(e); }
chapter("cap-indice-armas", "Índice alfabético de armas",
  P(`Las ${allW.length} armas del módulo por su nombre en español, con su categoría y la página de su tabla (las mágicas, en Objetos mágicos). El nombre lleva a la fila.`)
  + `<div class="aindex">${[...letters].map(([L, list]) => `<section><h3>${L}</h3>${list.map(e => `<a class="arow" href="#w-${e.id}"><span class="an">${esc(e.es)}</span><span class="ac">${catLabel(e)}</span><span class="ap">${pageOf(`w-${e.id}`)}</span></a>`).join("")}</section>`).join("")}</div>`,
  { kicker: "Apéndice" });

/* ---------------- libro ---------------- */

const toc = chapters.map(c => c.kind === "part"
  ? `<a class="toc-part" href="#${c.id}"><span>Parte ${c.no} · ${esc(c.title)}</span><span class="pn">${pageOf(c.id)}</span></a>`
  : `<a class="toc-ch" href="#${c.id}"><span class="tn">${c.kicker ? c.kicker : c.no}</span><span class="tt">${esc(c.title)}</span><span class="dots"></span><span class="pn">${pageOf(c.id)}</span></a>`).join("");

const body = chapters.map(c => c.kind === "part"
  ? `<section class="part" id="${c.id}"><div class="part-no">Parte ${c.no}</div><h1 class="part-title">${esc(c.title)}</h1><div class="orn">◆ ◇ ◆</div><p class="part-blurb">${esc(c.blurb)}</p></section>`
  : `<section class="chapter" id="${c.id}"><header class="ch-head"><div class="ch-kicker">${c.kicker || `Capítulo ${c.no}`}</div><h1>${esc(c.title)}</h1></header><div class="ch-body">${c.html}</div></section>`).join("\n");

// Enlaces a páginas del manual que no están en el libro (panel, herramientas de Foundry) → texto.
const ids = new Set([...`${toc}${body}`.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
const fixLinks = (h) => h.replace(/<a class="xref" href="#([^"]+)">([\s\S]*?)<\/a>/g, (m, id, label) => ids.has(id) ? m : label);
const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "reference.css"), "utf8");
const fa = "/opt/npm-tools/node_modules/@fortawesome/fontawesome-free/css/all.min.css";
const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Armas y Armaduras Ampliadas — Libro de referencia</title>
<link rel="stylesheet" href="file://${fa}"><style>${css}</style></head><body>
<section class="cover-slot"></section>
<section class="toc" id="indice"><h1 class="toc-title">Índice</h1><div class="toc-list">${toc}</div></section>
${fixLinks(englishNames(body))}
</body></html>`;
writeFileSync(OUT, html);
writeFileSync(OUT.replace(/\.html$/, ".meta.json"), JSON.stringify({ version: MODULE.version, chapters: chapters.map(c => ({ id: c.id, title: c.title, kind: c.kind, no: c.no })), weapons: allW.length }));
console.log(`libro: ${chapters.filter(c => c.kind === "chapter").length} capítulos, ${allW.length} armas → ${OUT}`);
