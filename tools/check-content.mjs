/**
 * Comprobador de contenido: ¿siguen las reglas del módulo las armas, hierbas, drogas y venenos?
 *
 *   npm run check:content                    todo el catálogo; solo lo que falla
 *   npm run check:content -- rio-  baya      los que empiecen o contengan eso, con lo que hará cada uno en mesa
 *
 * ERROR: algo no funcionará o se verá roto. AVISO: funciona, pero probablemente falta decir algo.
 * Las reglas y cómo cumplirlas: docs/anadir-contenido.md. Lo usa también tests/content-rules.test.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const LANG = Object.fromEntries(["es", "en"].map(l => [l, JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8"))]));
const at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);

/** Lo justo de Foundry para construir las fichas. Si ya hay un mundo (las pruebas), no se toca. */
function pretendFoundry() {
  globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
  globalThis.CONFIG ??= { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: {} } };
  globalThis.foundry ??= { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id", mergeObject: (a, b) => ({ ...a, ...b }) },
    applications: { api: { ApplicationV2: class {}, DialogV2: class {}, HandlebarsApplicationMixin: (B) => B } } };
  globalThis.fromUuidSync ??= () => null;
  globalThis.game ??= { release: { generation: 14 }, user: { isGM: true, targets: new Set() }, users: [], actors: [], items: [], modules: { get: () => null }, settings: { get: () => undefined },
    i18n: { lang: "es", localize: (k) => at(LANG[game.i18n.lang], k) ?? k, has: (k) => at(LANG[game.i18n.lang], k) !== undefined,
      format: (k, d = {}) => String(at(LANG[game.i18n.lang], k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } };
}
const ABILITY = { str: "Fuerza", dex: "Destreza", con: "Constitución", int: "Inteligencia", wis: "Sabiduría", cha: "Carisma" };
const plain = (h) => String(h ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
/** Lo que no debe verse en una ficha: restos del programa o un trato que en esta mesa no se usa. */
const BROKEN = /undefined|\[object|NaN\b|\b(AA|EXP)\.[A-Z]|\{\w+\}/;
const TALK = /\bFoundry\b|\bdel módulo\b|\bel módulo\b|\bthe module\b|\bthis module\b|\b(podéis|tenéis|vuestr[oa]s?)\b/i;
/** Se llaman como un arma de fuego o llevan pólvora, pero no disparan balas: son así a propósito. */
const NOT_GUNS = new Set(["dart-gun", "blackpowder-grenade", "gh-flame-bellows"]);
/** Pegas: tenerlas no cuenta como algo que distinga al arma. */
const FLAWS = new Set(["aaUnwieldy", "aaBulky", "aaCumbersome", "aaLongLoad", "aaMisfire", "aaGoblinFit", "aaLLBulky", "aaStrength", "aaKnockback"]);
const NO_NEED = new Set(["improvised-weapon", "sticky-bomb"]);
const LOOKS_GUN = /pistol|rifle|musket|shotgun|revolver|\bgun\b|blunderbuss|carbine|handcannon|arquebus/i;

/** Revisa todo. Devuelve `[{ id, name, kind, does: string[], errors: string[], warnings: string[] }]`. */
export async function checkContent() {
  pretendFoundry();
  const out = [], { CATALOG } = await imp("data/catalog.mjs"), { applyTacticalRebalance } = await imp("data/rebalance.mjs"), { PROP } = await imp("data/properties.mjs");
  const { buildItem, SOURCE_KEYS } = await imp("build.mjs"), { isFirearm } = await imp("data/weapon-styles.mjs"), { isMagicItem } = await imp("magic-items.mjs");
  const { NEVER_MISFIRES } = await imp("data/misfires.mjs"), { makerOf } = await imp("data/firearm-makers.mjs");
  const H = await imp("herbolario/data/hamund-herbs.mjs"), F = await imp("herbolario/data/amethyst-dragon-flora.mjs"), { AMETHYST_FLORA_EN } = await imp("herbolario/data/amethyst-dragon-flora.en.mjs");
  const { HAMUND_DESCRIPTIONS } = await imp("herbolario/data/hamund-descriptions.mjs"), { HAMUND_DESCRIPTIONS_EN } = await imp("herbolario/data/hamund-descriptions.en.mjs");
  const { HAMUND_COMPENDIUM_ORDER } = await imp("herbolario/data/hamund-compendium-order.mjs"), { HERB_EFFECT_SPECS, isVictimEffect } = await imp("herbolario/data/hamund-effects.mjs");
  const { isHerbCoating } = await imp("herbolario/data/herb-coatings.mjs"), { RANDOM_TABLE_HERBS } = await imp("herbolario/hamund.mjs");
  const { AD_HERB_ITEMS } = await imp("herbolario/data/amethyst-dragon-herbalism.mjs"), { AD_ALCOHOL, AD_GEAR, ADDICTION_RISKS } = await imp("data/alcohol-drugs.mjs"), { GEAR } = await imp("data/gear.mjs");
  const { resolveIntoxEntry } = await imp("engine/intoxication.mjs");
  const SYSTEM = new Set(["amm", "fin", "hvy", "lgt", "lod", "rch", "ret", "spc", "thr", "two", "ver", "mgc", "sil", "ada", "foc", "fir", "rel"]);
  const both = (fn) => { const was = game.i18n.lang, r = {}; for (const l of ["es", "en"]) { game.i18n.lang = l; try { r[l] = fn(); } catch (err) { r[l] = null; r.error ??= err.message; } } game.i18n.lang = was; return r; };
  const readable = (r, built) => {
    if (built.error) r.errors.push(`no se puede construir su ficha: ${built.error}`);
    for (const l of ["es", "en"]) {
      const t = plain(built[l]?.system?.description?.value);
      if (BROKEN.test(t)) r.errors.push(`ficha (${l}) con un texto sin resolver: «${t.match(BROKEN)[0]}»`);
      if (TALK.test(t)) r.errors.push(`ficha (${l}): habla del programa o de «vosotros» («${t.match(TALK)[0]}»)`);
    }
    return { es: plain(built.es?.system?.description?.value), en: plain(built.en?.system?.description?.value) };
  };

  /* ---------- armas ---------- */
  for (const raw of CATALOG.filter(e => e.kind === "weapon")) {
    const e = applyTacticalRebalance(raw), r = { id: e.id, name: e.es, kind: "arma", does: [], errors: [], warnings: [] }, magic = isMagicItem(e);
    if (!e.es || !e.en) r.errors.push("falta el nombre en español o en inglés");
    if (e.book && !SOURCE_KEYS[e.book]) r.errors.push(`libro «${e.book}» sin registrar: el pie de la ficha diría otro libro (SOURCE_KEYS en build.mjs y su texto AA.Build.Source…)`);
    for (const p of e.props) if (!PROP[p] && !SYSTEM.has(p)) r.errors.push(`propiedad desconocida: ${p}`);
    if (isFirearm(e) && !NOT_GUNS.has(e.id)) {
      const n = Number(e.values?.aaMisfire);
      if (!NEVER_MISFIRES.has(e.id) && !(n >= 1)) r.errors.push("arma de fuego sin número de fallo (ponle munición de fuego o pólvora: ammo: \"firearmBullet\" y «blackpowder»)");
      if (!magic && !makerOf(e)) r.errors.push("arma de fuego sin fabricante (BY_BOOK u OWN en data/firearm-makers.mjs)");
      if (!magic && e.props.has("lod")) r.errors.push("«Carga» en un arma de fuego: usa Capacidad 1 y Recargar (ONE_SHOT en data/firearms.mjs)");
      r.does.push(NEVER_MISFIRES.has(e.id) ? "arma de fuego que nunca falla" : `arma de fuego: falla con ${n === 1 ? "1" : `1–${n}`} en el d20 y tira averías`);
      const maker = makerOf(e); if (maker) r.does.push(`fabricante: ${maker}`);
    } else if (LOOKS_GUN.test(e.en) && !NOT_GUNS.has(e.id) && /R$/.test(e.category ?? "") && e.props.has("amm")) r.warnings.push("por el nombre parece un arma de fuego, pero no se trata como tal (ni fallo, ni averías, ni fabricante)");
    readable(r, both(() => buildItem(raw)));
    const own = [...e.props].filter(p => PROP[p]);
    if (e.damage?.die) r.does.push(`${e.damage.number}d${e.damage.die} ${(e.damage.types ?? []).join("/")}, ${e.cost?.value} ${e.cost?.denomination ?? "gp"}`);
    if (!magic && !NO_NEED.has(e.id) && !own.some(p => !FLAWS.has(p))) r.errors.push("ninguna propiedad que la distinga: dale una del módulo (su columna de propiedades, o REBALANCE_PATCHES)");
    r.does.push(own.length ? `propiedades del módulo: ${own.join(", ")}` : "sin propiedades del módulo");
    out.push(r);
  }

  /* ---------- hierbas ---------- */
  const inTables = new Set(Object.values(H.HAMUND_TABLES).flatMap(t => [...t.common, ...t.rare]));
  const RARITY = ["common", "uncommon", "rare", "veryRare", "legendary"];
  const intox = (r, x, text) => {
    if (x.addiction && !ADDICTION_RISKS[x.addiction]) r.errors.push(`riesgo de adicción desconocido: «${x.addiction}» (${Object.keys(ADDICTION_RISKS).join(", ")})`);
    if (x.intoxLevel || x.addiction) r.does.push(`${x.intoxLevel ? `intoxicación +${x.intoxLevel}` : "no intoxica"}, salvación de ${ABILITY[x.saveAbility ?? "con"] ?? x.saveAbility} CD ${x.dc}${x.addiction ? `, adicción ${x.addiction}` : ""}`);
    if (text && x.dc && (x.intoxLevel || x.addiction) && ![text.es, text.en].every(t => new RegExp(`\\b(CD|DC) ?\\W*${x.dc}\\b`).test(t))) r.warnings.push(`su ficha no dice la CD ${x.dc} que usa (en los dos idiomas)`);
  };
  const alcohol = (r, dc, level) => {
    if (!(dc >= 8 && dc <= 18)) r.errors.push(`alcohol con CD ${dc}: la escala de la mesa va de 8 a 18 (Baja 8–11, Media 12–14, Alta 15–16, Extrema 17–18)`);
    if (dc >= 17 && level < 2) r.errors.push(`alcohol de grado Extremo (CD ${dc}) con intoxLevel ${level}: lleva 2`);
    if (!level) r.errors.push("alcohol sin intoxLevel: se bebería sin emborrachar");
  };
  for (const h of [...H.HAMUND_HERBS, ...F.AMETHYST_FLORA_HERBS]) {
    const hamund = !!H.HERBS_BY_ID[h.id], r = { id: h.id, name: h.name, kind: "hierba", does: [], errors: [], warnings: [] };
    if (!h.name || !h.en) r.errors.push("falta el nombre en español o en inglés");
    if (!H.HERB_BIOMES.includes(h.env)) r.errors.push(`bioma desconocido: «${h.env}» (${H.HERB_BIOMES.join(", ")})`);
    if (!RARITY.includes(h.rarity)) r.errors.push(`rareza desconocida: «${h.rarity}»`);
    if (!(h.price > 0)) r.errors.push("sin precio");
    if (hamund) {
      if (!HAMUND_COMPENDIUM_ORDER.includes(h.id)) r.errors.push("sin id de compendio: añádela al FINAL de HAMUND_COMPENDIUM_ORDER");
      if (!HAMUND_DESCRIPTIONS[h.id]?.effect) r.errors.push("sin descripción en español (hamund-descriptions.mjs)");
      if (!HAMUND_DESCRIPTIONS_EN[h.id]?.effect) r.errors.push("sin descripción en inglés (hamund-descriptions.en.mjs)");
    } else if (!AMETHYST_FLORA_EN[h.id]) r.errors.push("sin texto en inglés (amethyst-dragon-flora.en.mjs)");
    const forage = hamund ? inTables.has(h.id) : ["common", "rare"].includes(h.rarity);
    if (!forage) r.warnings.push(hamund ? `no sale al forrajear ni en alijos: ponla en HAMUND_TABLES.${h.env}` : `rareza «${h.rarity}»: no sale al forrajear (solo common y rare)`);
    const built = both(() => (hamund ? H.herbItemData(h.id) : F.adFloraItemData(h.id))), text = readable(r, built);
    const type = Object.values(built.es?.system?.activities ?? {})[0]?.type;
    const victim = hamund && isVictimEffect(h.id), aimed = H.isAimedHerb(h.id) && !HERB_EFFECT_SPECS[h.id], coat = isHerbCoating(h.id);
    if (victim) r.does.push("veneno o peligro: la salvación la hace la víctima y no cuenta para la toxicidad");
    else if (aimed) r.does.push("se usa contra otros o sobre el terreno: no cuenta para la toxicidad");
    else if (coat) r.does.push("se unta en un arma o munición: no se ingiere ni cuenta para la toxicidad");
    else {
      r.does.push("se ingiere: ocupa el hueco de hierba activa; si ya hay otra, salvación de toxicidad (CON CD 10 + 5 × hierbas de hoy)");
      const auto = [HERB_EFFECT_SPECS[h.id] && "efecto en la ficha", RANDOM_TABLE_HERBS[h.id] && "tabla aleatoria", type === "heal" && "cura"].filter(Boolean);
      if (auto.length) r.does.push(`hace sola: ${auto.join(", ")}`);
      else if (hamund) r.does.push("solo texto: el efecto lo lleva la mesa (para automatizarlo, HERB_EFFECT_SPECS)");
    }
    if ([victim, coat].filter(Boolean).length > 1) r.errors.push("es a la vez veneno de víctima y recubrimiento: elige uno");
    // La etiqueta sola no basta: también la llevan los antídotos.
    if (h.tags?.includes("poison") && hamund && !victim && !aimed && !coat && /salvaci[oó]n[^.]*\bCD \d/i.test(text.es)) r.errors.push("veneno con salvación en su ficha, pero se trataría como hierba que se ingiere: ponla en HERB_EFFECT_SPECS con victim: true, o en SAVE_HERBS");
    if (h.alcoholDC) alcohol(r, h.alcoholDC, h.intoxLevel ?? 0);
    if (h.tags?.includes("drug") && !h.intoxLevel && !h.addictionRisk) r.errors.push("etiquetada como droga sin intoxLevel ni addictionRisk: no abriría la tarjeta de consumo");
    const x = resolveIntoxEntry({ flags: { "armas-ampliadas": { hamundHerb: h.id } } }); if (x) intox(r, x, hamund ? text : null);
    if (forage) r.does.push(`sale al forrajear en: ${h.env} (${h.rarity}); llega sin identificar`);
    out.push(r);
  }

  /* ---------- bebidas, drogas y venenos que no son hierbas ---------- */
  for (const g of AD_HERB_ITEMS.filter(g => g.alcoholDC || g.addictionRisk)) {
    const r = { id: g.id, name: g.name, kind: "bebida o droga", does: [], errors: [], warnings: [] };
    if (g.alcoholDC && !g.nonPotable) alcohol(r, g.alcoholDC, g.intoxLevel ?? 1);
    const x = resolveIntoxEntry({ flags: { "armas-ampliadas": { adId: g.id } } }); if (x) intox(r, x);
    out.push(r);
  }
  for (const g of AD_GEAR) {
    const r = { id: g.id, name: g.es, kind: "bebida o droga", does: [], errors: [], warnings: [] };
    if (!g.es || !g.en) r.errors.push("falta el nombre en español o en inglés");
    if (AD_ALCOHOL.includes(g) && g.alcoholStyle && !g.magical && g.dc) alcohol(r, g.dc, g.intoxLevel ?? 0);
    if (g.intoxLevel || g.addiction) intox(r, g); else r.does.push("no intoxica ni engancha");
    out.push(r);
  }
  for (const g of GEAR.filter(g => g.book !== "alcoholDrugs" && g.subtype === "poison")) {
    const r = { id: g.id, name: g.es, kind: "veneno", does: [], errors: [], warnings: [] };
    if (!g.delivery?.length) r.warnings.push("sin `delivery` (injury, contact, ingested, inhaled): solo los de herida se pueden untar en un arma");
    else r.does.push(g.delivery.includes("injury") ? "se puede untar en un arma; la salvación se pide al impactar" : `por ${g.delivery.join("/")}: no se unta en armas`);
    out.push(r);
  }
  const seen = new Map();
  for (const r of out) { if (seen.has(r.id) && seen.get(r.id) !== r.kind) r.warnings.push(`el id «${r.id}» ya lo usa otro (${seen.get(r.id)})`); seen.set(r.id, r.kind); }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const wanted = process.argv.slice(2).filter(a => !a.startsWith("-")).map(s => s.toLowerCase());
  const all = await checkContent(), match = (r) => wanted.some(w => r.id.toLowerCase().includes(w) || String(r.name).toLowerCase().includes(w));
  const shown = wanted.length ? all.filter(match) : all.filter(r => r.errors.length || r.warnings.length);
  for (const r of shown) {
    console.log(`\n${r.errors.length ? "✗" : r.warnings.length ? "!" : "✓"} ${r.name} (${r.id}) · ${r.kind}`);
    if (wanted.length) for (const t of r.does) console.log(`    ${t}`);
    for (const t of r.errors) console.log(`    ERROR  ${t}`);
    for (const t of r.warnings) console.log(`    AVISO  ${t}`);
  }
  if (wanted.length && !shown.length) console.log(`No hay nada que se llame así: ${wanted.join(", ")}`);
  const n = (k) => shown.reduce((t, r) => t + r[k].length, 0);
  console.log(`\n${wanted.length ? shown.length : all.length} revisados · ${n("errors")} errores · ${n("warnings")} avisos`);
  process.exitCode = n("errors") ? 1 : 0;
}
