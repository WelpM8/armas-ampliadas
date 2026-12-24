#!/usr/bin/env node
/**
 * Catálogo de compra para los jugadores: armas normales por categoría y familia, propiedades y mejoras de taller, con los
 * nombres en español y en inglés. Sin nada del programa. Precio, daño y propiedades salen de los mismos datos que la tienda.
 *
 *   node tools/catalog/build-catalog.mjs <salida.html> [paginas.json]      (lo llama render-catalog.py)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FIREARMS, MELEE, RANGED, familyOf } from "./families.mjs";
import { PROP_GROUPS } from "./props.mjs";
import { PATHS, UPGRADE_GROUPS } from "./upgrades.mjs";
import { DAMAGE, DESC, RANGE, RULE, SKIP, tidy } from "./weapons.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../..");
const OUT = process.argv[2] ?? "/tmp/catalogo.html";
const PAGES = process.argv[3] && existsSync(process.argv[3]) ? JSON.parse(readFileSync(process.argv[3], "utf8")) : {};
const ES = JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")).AA, EN = JSON.parse(readFileSync(path.join(ROOT, "lang/en.json"), "utf8")).AA;
const at = (o, k) => k.replace(/^AA\./, "").split(".").reduce((x, p) => x?.[p], o);
globalThis.foundry ??= { applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } }, utils: { escapeHTML: String, deepClone: structuredClone, mergeObject: (a, b) => ({ ...a, ...b }), randomID: () => "x" } };
globalThis.game ??= { i18n: { lang: "es", localize: (k) => at(ES, k) ?? k, has: (k) => at(ES, k) !== undefined, format: (k) => at(ES, k) ?? k }, settings: { get: () => undefined }, modules: { get: () => null }, user: {} };
globalThis.CONFIG ??= { DND5E: { itemProperties: {}, weaponIds: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } };
globalThis.Hooks ??= { on() {}, once() {}, callAll() {} };
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const { CATALOG } = await imp("data/catalog.mjs"), { applyTacticalRebalance } = await imp("data/rebalance.mjs"), { isMagicItem } = await imp("magic-items.mjs");
const { FAULTS } = await imp("data/misfires.mjs"), { MAKERS } = await imp("data/firearm-makers.mjs");
const { UPGRADE_DEFS } = await imp("upgrades.mjs"), { ammoTypeOf } = await imp("build.mjs");

/* ---------------- textos ---------------- */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const num = (n) => Number(n).toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 3 });
const page = (id) => PAGES[id] ?? "";
const clean = (n) => n.replace(/ \(E\)$/, "");
const propEs = (k) => clean(ES.Prop?.[k] ?? ES.SysProp?.[k] ?? k), propEn = (k) => enName(clean(EN.Prop?.[k] ?? EN.SysProp?.[k] ?? k));
/** «Crossbow, light» → «Light crossbow»; «Goblin's Grin Dagger» → «Goblin's grin dagger», respetando nombres propios. */
const PROPER = /^(\(.*|Bindlestick|Emei|Nock|Gatling|Howdah|Derringer|Ulfberht|Altherian\)?|Arcanis\)?|Myrmex\)?|Sphairai\)?|Tralian|Bagua|Monk's|Japanese|Lang|Ya|Bang\)?)$/;
function enName(n) {
  const m = /^(Crossbow|Gauntlet|Repeater crossbow|Blunderbuss|Musket(?=, rifled)), ([\w -]+?)( \(\w+\))?$/.exec(n);
  const s = m ? `${cap(m[2])} ${m[1].toLowerCase()}${m[3] ?? ""}` : n;
  return s.split(" ").map((w, i) => i === 0 || PROPER.test(w) ? w : w.toLowerCase()).join(" ").replace(/-([A-Z])(?=[a-z])/g, (_, c) => `-${c.toLowerCase()}`).replace(/nock gun/, "Nock gun");
}
const COIN = { gp: "po", sp: "pp", cp: "pc", ep: "pe", pp: "ppt" }, CP = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };
const money = (c) => `${num(c.value)} ${COIN[c.denomination]}`, worth = (e) => e.cost.value * CP[e.cost.denomination];
const TYPE = { acid: "ácido", bludgeoning: "contundente", cold: "frío", fire: "fuego", force: "fuerza", lightning: "relámpago", piercing: "perforante", slashing: "cortante", thunder: "trueno" };
const TYPE_ES = (t) => TYPE[t] ?? t;
function damage(e) {
  if (DAMAGE[e.id]) return DAMAGE[e.id];
  const d = e.damage;
  if (!d) return "—";
  const types = (e.damageTypes ?? d.types).map(TYPE_ES);
  const dice = !d.die ? `${d.bonus}` : `${d.number}${d.die > 1 ? `d${d.die}` : ""}${d.bonus ? ` + ${d.bonus}` : ""}`;
  const extra = e.bonusDamage ? ` + ${e.bonusDamage.replace(/ (\w+)$/, (_, t) => ` ${TYPE_ES(t)}`)}` : "";
  return `${dice} ${types.length > 2 ? "a elegir" : types.join(" o ")}${extra}`;
}
const AMMO = { arrow: "flechas", crossbowBolt: "virotes", slingBullet: "balas de honda", blowgunNeedle: "agujas o dardos", firearmBullet: "balas", metalShot: "balas de metal", rifleRound: "cartuchos de fusil",
  shotgunShell: "cartuchos de escopeta", grenadeRound: "granadas", cannonball: "balas de cañón", ballistaBolt: "virotes de balista", harpoonRound: "arpones", bellowsCanister: "bombonas" };
const AMMO_OWN = { "atlatl": "dardos largos", "spring-loaded-javelin-thrower": "jabalinas", "pellet-bow": "bodoques", "toh-hand-trebuchet": "frascos", "cannon": "balas de cañón", "fb-ship-cannon": "balas de cañón", "fb-handcannon": "balas de cañón", "gh-flame-bellows": "bombonas" };
const range = (e) => RANGE[e.id] ?? (e.range?.value ? `${num(e.range.value)}${e.range.long && e.range.long !== e.range.value ? `/${num(e.range.long)}` : ""}` : "");
const SHAPE = { cone: "cono de", line: "línea de", square: "cuadrado de", cube: "cubo de" };
function propValue(e, k) {
  if (k === "thr") return e.category.endsWith("M") ? range(e) : "";
  if (k === "amm") return AMMO_OWN[e.id] ?? AMMO[ammoTypeOf(e.id)] ?? (FIREARMS.has(familyOf(e)) ? "balas" : "");
  const v = e.values?.[k];
  if (!v) return "";
  if (k === "aaScatter") return `${SHAPE[v.shape]} ${v.size} pies`;
  if (k === "aaVersatileDamage") return TYPE_ES(v);
  if (k === "aaMeleeUse") return { club: "clava", greatclub: "gran clava", handaxe: "hacha de mano", "brass-knuckles": "nudilleras" }[v] ?? "gran clava";
  return String(v).replace(/(\d+)ft (cube|line|cone)/, (_, n, s) => `${SHAPE[s]} ${n} pies`).replace(/ (fire|thunder)$/, (_, t) => ` ${TYPE_ES(t)}`);
}
const noOwnRule = (e) => RULE[e.id] === null;
const BASIC = PROP_GROUPS[0][4].map(p => p[0]);
/** Propiedades del arma, con las básicas delante y cada una enlazada a su explicación. */
const props = (e) => [...e.props].filter(k => !(k === "spc" && (noOwnRule(e) || RULE[e.id])))
  .sort((a, b) => (BASIC.includes(b) - BASIC.includes(a)) || propEs(a).localeCompare(propEs(b), "es"))
  .map(k => { const v = propValue(e, k); return `<a href="#p-${k}">${esc(propEs(k))}</a>${v ? ` <span class="v">(${esc(v)})</span>` : ""}`; }).join(", ");
const describe = (e) => {
  const raw = ES.Special?.[e.id] ?? ES.ItemDesc?.[e.id] ?? "";
  return DESC[e.id] ?? tidy(raw.split(/\n\n?(?=-\s)|\n-\s/)[0]);
};

/* ---------------- armas ---------------- */
const WEAPONS = CATALOG.filter(e => e.kind === "weapon" && !isMagicItem(e) && !SKIP.has(e.id)).map(applyTacticalRebalance);
const CATS = [
  ["simples", "Simples", "Simple weapons", "simple", "Las que cualquiera aprende a usar: herramientas, palos, dagas y ballestas ligeras. Casi todas las clases son competentes con ellas."],
  ["marciales", "Marciales", "Martial weapons", "martial", "Las de quien vive de pelear. Las dominan bárbaros, exploradores, guerreros y paladines; otras clases, solo algunas. Mira tus competencias antes de comprar."],
  ["avanzadas", "Avanzadas", "Advanced weapons", "advanced", "Mecanismos, pólvora y armas enormes. Eres competente si lo eres con todas las armas marciales. La dote Artillero (Gunner) da competencia con las avanzadas a distancia."],
  ["exoticas", "Exóticas", "Exotic weapons", "exotic", "Armas raras, de lejos o de oficio, que piden su propia competencia: Armas exóticas. Habla con el DJ sobre cómo conseguirla."]
];
const ofCat = (key, side) => WEAPONS.filter(e => e.category === `${key}${side}`);
/** Una ficha: arriba nombre, precio, daño, peso y propiedades; debajo, a lo ancho, qué es y su regla propia. */
const row = (e, ranged) => {
  const rule = RULE[e.id];
  return `<tbody id="w-${e.id}"><tr class="a"><td class="n" rowspan="2"><b>${esc(e.es)}</b><i>${esc(enName(e.en))}</i></td><td class="c">${money(e.cost)}</td><td class="d">${esc(damage(e))}</td>`
    + (ranged ? `<td class="r">${esc(range(e)) || "—"}</td>` : "") + `<td class="w">${e.weight ? `${num(e.weight)} lb` : "—"}</td><td class="p">${props(e) || "Sin propiedades"}</td></tr>`
    + `<tr class="b"><td colspan="${ranged ? 5 : 4}">${esc(describe(e))}${rule ? `<p class="s"><b>Especial.</b> ${esc(rule)}</p>` : ""}</td></tr></tbody>`;
};
const table = (list, ranged) => `<table class="wt${ranged ? " far" : ""}"><thead><tr><th>Arma</th><th class="c">Precio</th><th>Daño</th>${ranged ? "<th>Alcance</th>" : ""}<th class="w">Peso</th><th>Propiedades</th></tr></thead>`
  + [...list].sort((a, b) => worth(a) - worth(b) || a.es.localeCompare(b.es, "es")).map(e => row(e, ranged)).join("") + "</table>";

const toc = [];
const head = (id, es, en, intro, extra = "") => `<header class="ch"><h1 id="${id}">${esc(es)}</h1><p class="en">${esc(en)}</p>${intro ? `<p class="lead">${esc(intro)}</p>` : ""}${extra}</header>`;
function weaponChapter([id, es, en, key, intro]) {
  const kids = [];
  const side = (s, families, title, titleEn) => {
    const list = ofCat(key, s);
    const blocks = families.map(([f, fes, fen]) => [f, fes, fen, list.filter(e => familyOf(e) === f)]).filter(b => b[3].length);
    kids.push({ id: `${id}-${s}`, title, n: list.length, kids: blocks.map(([f, fes, , l]) => ({ id: `${id}-${s}-${f}`, title: fes.replace("Hondas, cerbatanas y lanzadores", "Hondas y lanzadores"), n: l.length })) });
    return `<section class="side"><h2 id="${id}-${s}">${title} <i>${titleEn}</i></h2>`
      + blocks.map(([f, fes, fen, l]) => `<section class="fam"><h3 id="${id}-${s}-${f}">${esc(fes)} <i>${esc(fen)}</i></h3>${table(l, s === "R")}</section>`).join("") + "</section>";
  };
  const body = side("M", MELEE, "Cuerpo a cuerpo", "Melee") + side("R", RANGED, "A distancia", "Ranged");
  toc.push({ id, title: `Armas ${es.toLowerCase()}`, tab: es, kids });
  return `<section class="chapter ${id}">${head(id, `Armas ${es.toLowerCase()}`, en, intro)}${body}</section>`;
}

/* ---------------- munición corriente ---------------- */
const AMMO_ROWS = [["arrows", "Arcos"], ["crossbow-bolts", "Ballestas"], ["sling-bullets", "Hondas y tirachinas"], ["pellet-bolts", "Arco de bodoques"], ["blowgun-needles", "Cerbatanas"],
  ["paper-cartridges", "Pistolas y fusiles de pólvora"], ["metal-shot", "Arcabuces, mosquetes y pistolas de chispa"], ["rifle-cartridges", "Fusiles Nock, de manivela y de torreta"], ["shotgun-shells", "Escopetas"],
  ["launcher-grenade", "Lanzagranadas y pistola giro"], ["cannonballs", "Cañón"], ["harpoons", "Fusil arponero"], ["bellows-canisters", "Fuelles y lanzallamas"],
  ["aa-round-bullet", "Pistolas, mosquetes y pimenteros de ánima lisa"], ["aa-rifled-bullet", "Rifles y carabinas de ánima rayada"], ["aa-scatter-shell", "Escopetas y trabucos"], ["aa-mini-bullet", "Pistolas y rifles automáticos"],
  ["gc-musketball", "Armas de avancarga"], ["gc-cartridge", "Revólveres y rifles de caza"], ["gc-buckshot", "Escopetas y trabucos de perdigones"],
  ["fb-musketball", "Bindlestick de mecha y chispa"], ["fb-pistol-cartridge", "Revólver y derringer Bindlestick"], ["fb-rifle-cartridge", "Rifles Bindlestick"], ["fb-shotgun-shell", "Escopetas Bindlestick"], ["fb-hand-cannonball", "Cañones Bindlestick"]];
const ammoRows = AMMO_ROWS.map(([id, who]) => { const e = CATALOG.find(x => x.id === id); if (!e) throw new Error(`Falta la munición ${id}`); return applyTacticalRebalance({ ...e, who }); });
const ammoSection = `<section class="fam ammo"><h2 id="municion">Munición corriente <i>Basic ammunition</i></h2><p>Lo que gasta cada arma. El número entre paréntesis es cuántas piezas trae el paquete.</p><div class="two">`
  + [ammoRows.slice(0, 13), ammoRows.slice(13)].map(l => `<table class="mini"><thead><tr><th>Munición</th><th>Para</th><th class="c">Precio</th></tr></thead><tbody>${l.map(e => `<tr><td class="n"><b>${esc(e.es)}</b><i>${esc(enName(e.en))}</i></td><td>${esc(e.who)}</td><td class="c">${money(e.cost)}</td></tr>`).join("")}</tbody></table>`).join("") + "</div></section>";

/* ---------------- propiedades ---------------- */
const TEXT_FIX = [[/la dote Dual Wielder/g, "la dote Luchador con dos armas"]];
const propText = (k, own) => own ?? TEXT_FIX.reduce((s, [a, b]) => s.replace(a, b), ES.PropDesc[k]);
const usedProps = new Map();
for (const e of WEAPONS) for (const k of e.props) usedProps.set(k, (usedProps.get(k) ?? 0) + 1);
const defs = PROP_GROUPS.map(([id, es, en, intro, list]) => [id, es, en, intro, list.map(([k, t]) => [k, propText(k, t)]).filter(([k]) => usedProps.has(k)).sort((a, b) => propEs(a[0]).localeCompare(propEs(b[0]), "es"))]);
{
  const known = new Set(defs.flatMap(d => d[4].map(p => p[0]))), missing = [...usedProps.keys()].filter(k => !known.has(k));
  if (missing.length) throw new Error(`Propiedades sin explicar: ${missing.join(", ")}`);
}
const propsChapter = `<section class="chapter propiedades">${head("propiedades", "Propiedades", "Weapon properties", "Lo que hace cada palabra que has visto junto a un arma. Vienen de fábrica: están incluidas en su precio y no se compran aparte.")}`
  + defs.map(([id, es, en, intro, list]) => `<section class="pg"><h2 id="prop-${id}">${esc(es)} <i>${esc(en)}</i></h2><p class="gi">${esc(intro)}</p><dl>${list.map(([k, t]) => `<div id="p-${k}"><dt>${esc(propEs(k))} <i>${esc(propEn(k))}</i></dt><dd>${esc(t)}</dd></div>`).join("")}</dl></section>`).join("") + "</section>";

/* ---------------- mejoras ---------------- */
const upName = (k) => [ES.Prop[k].replace(/ \((L&L )?Mod\)$/, ""), enName(EN.Prop[k].replace(/ \((L&L )?Mod\)$/, ""))];
const usedDef = new Map();
/** La misma mejora puede estar dos veces (herrero y arquero, con otro precio): el sufijo dice cuál. */
function upgradeDef(key) {
  const [k, which] = key.split(":");
  const list = UPGRADE_DEFS.filter(d => d.key === k && d.craft !== "arcanist" && d.craft !== "leatherworker");
  const d = which === "ammo" ? list.find(x => x.perUnit) : which === "r" ? list.find(x => x.craft === "bowyer" && !x.perUnit) : list[0];
  if (!d) throw new Error(`Mejora desconocida: ${key}`);
  usedDef.set(key, d);
  return d;
}
const upCost = (d) => typeof d.cost === "function" ? "50 % de su precio (mín. 10 po)" : d.perUnit ? `${num(d.cost * 10)} pp por pieza` : d.maxLevel > 1 ? `${num(d.cost)} po cada vez` : `${num(d.cost)} po`;
const upValue = (d) => typeof d.cost === "function" ? 1e9 : d.cost;
const CRAFT = { weaponsmith: "Herrero", bowyer: "Arquero", armourer: "Armero" };
const upTable = (list, slot) => `<table class="ut"><thead><tr><th>Mejora</th><th>${slot ? "Ranura" : "Se pone en"}</th><th>Qué hace</th><th class="c">Precio</th><th>Tiempo</th></tr></thead><tbody>`
  + list.map(([key, who, text]) => {
    const d = upgradeDef(key), [es, en] = upName(d.key);
    return `<tr id="u-${key.replace(":", "-")}"><td class="n"><b>${esc(es)}</b><i>${esc(en)}</i></td><td class="who">${esc(who)}</td><td class="t">${esc(propText(d.key, text ?? PROP_GROUPS.flatMap(g => g[4]).find(p => p[0] === d.key)?.[1]))}</td><td class="c">${esc(upCost(d))}</td><td class="tm">${esc(ES.Upgrade.Time[d.time])}</td></tr>`;
  }).join("") + "</tbody></table>";
const sortUp = (l) => [...l].sort((a, b) => upValue(upgradeDef(a[0])) - upValue(upgradeDef(b[0])));
const pathTable = ([es, en, rows]) => `<h3>${es} <i>${en}</i></h3><table class="path"><thead><tr><th>Arma</th><th>Al elegirla</th><th>Grado mayor</th><th>Grado superior</th><th>Maestro marcial</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join("")}</tr>`).join("")}</tbody></table>`;
const temper = UPGRADE_DEFS.find(d => d.key === "aaMartialImp"), pathDef = UPGRADE_DEFS.find(d => d.key === "aaPathBrutal");
const upgradesChapter = `<section class="chapter mejoras">${head("mejoras", "Mejoras", "Weapon upgrades", "Trabajos de taller para un arma que ya tienes. No vienen con ella: se encargan aparte, se pagan aparte y el artesano se la queda los días que se indican.")}
<section class="ug"><h2 id="up-obra">Obra maestra <i>Masterwork</i></h2><div class="box"><p>${esc(ES.PropDesc.aaMasterwork)}</p><p><b>Precio:</b> 4 veces lo que cuesta el arma, además del arma, y el plazo que diga el artesano. Una espada larga de 15 po sale por 75 po en total. <b>Se pone en</b> cualquier arma.</p></div></section>`
  + UPGRADE_GROUPS.map(([id, es, en, intro, , list]) => `<section class="ug"><h2 id="up-${id}">${esc(es)} <i>${esc(en)}</i></h2>${intro ? `<p class="gi">${esc(intro)}</p>` : ""}${id === "piezas" ? `<p class="gi"><b>Apuntar:</b> con una acción adicional sumas +1 a tu siguiente disparo, o +2 si apuntas otra vez. Lo pierdes si te mueves, si haces otra acción o al disparar. No vale con dos armas ligeras. Algunas piezas mejoran ese bonificador.</p>` : ""}${upTable(id === "ranuras" ? list : sortUp(list), id === "ranuras")}</section>`).join("")
  + `<section class="ug"><h2 id="up-sendas">Templado y sendas marciales <i>Martial tempering &amp; paths</i></h2>
<p class="gi">Valen para cualquier arma. El templado tiene tres grados, que se hacen en orden; cada uno lleva ${ES.Upgrade.Time[temper.time]} de trabajo.</p>
<table class="temper"><thead><tr><th>Grado</th><th>Qué da</th><th class="c">Precio</th></tr></thead><tbody>${[["Mayor", "Greater", "+1 al daño en los críticos."], ["Superior", "Superior", "+1 al daño."], ["Maestro marcial", "Martial master", "+1 al ataque."]].map(([a, b, c], i) => `<tr><td class="n"><b>${a}</b><i>${b}</i></td><td>${c}</td><td class="c">${num(temper.tierCosts[i])} po</td></tr>`).join("")}</tbody></table>
<p class="gi">Además puedes elegir <b>una</b> senda para el arma: ${num(pathDef.cost)} po y ${ES.Upgrade.Time[pathDef.time]}. Da su primer rasgo al momento, y los otros tres según suba el templado.</p>${PATHS.map(pathTable).join("")}</section></section>`;
{
  const shown = new Set([...usedDef.values()]);
  const missing = UPGRADE_DEFS.filter(d => ["weaponsmith", "bowyer"].includes(d.craft) && !shown.has(d) && !["aaMartialImp", "aaPathBrutal", "aaPathSwift"].includes(d.key));
  if (missing.length) throw new Error(`Mejoras sin poner: ${missing.map(d => `${d.key}/${d.craft}`).join(", ")}`);
}

/* ---------------- cómo leerlo ---------------- */
const sample = WEAPONS.find(e => e.id === "trident");
const siglas = [...new Set(WEAPONS.map(e => /\(([A-Z][A-Za-z&]{1,3})\)$/.exec(e.es)?.[1]).filter(Boolean))].sort();
const guide = `<section class="chapter guia">${head("guia", "Cómo leer el catálogo", "How to read this catalogue", "")}
<div class="cols"><div>
<h2>Una ficha <i>An entry</i></h2>
<ul class="keys"><li><b>Nombre</b> en español y, debajo, en inglés.</li><li><b>Precio</b> del arma sola, sin munición ni mejoras.</li><li><b>Daño</b> de un golpe, antes de sumar tu modificador. «A elegir» significa contundente, perforante o cortante, lo que quieras en cada ataque.</li><li><b>Alcance</b> normal y largo, en pies, para las de distancia. Entre uno y otro atacas con desventaja.</li><li><b>Propiedades.</b> Entre paréntesis, su valor en esa arma. Pulsa en una para leer qué hace.</li><li><b>Especial.</b> Una regla que solo tiene esa arma.</li></ul></div>
<div><h2>El dinero <i>Coins</i></h2><table class="mini"><tbody><tr><td><b>po</b></td><td>pieza de oro</td><td><i>gold piece</i></td><td>1 po = 10 pp</td></tr><tr><td><b>pp</b></td><td>pieza de plata</td><td><i>silver piece</i></td><td>1 pp = 10 pc</td></tr><tr><td><b>pc</b></td><td>pieza de cobre</td><td><i>copper piece</i></td><td></td></tr></tbody></table>
<h2>Nombres repetidos <i>Same name</i></h2><p>Las siglas que siguen a algunos nombres (${siglas.join(", ")}) separan modelos distintos que se llaman igual: dilas al comprar. En las armas de fuego lo que los separa es <a href="#fabricantes">quién las fabrica</a>. Una pistola de chispa Vellamo y una de Cormyr no cuestan ni disparan lo mismo.</p></div></div>
<div class="demo">${table([sample], false).replace(/ id="w-[^"]*"/, "")}</div>
<h2>Qué arma puedes usar <i>Proficiency</i></h2>
<p>Puedes comprar cualquiera, pero solo sumas tu bonificador por competencia con las que sabes manejar.</p>
<table class="prof"><tbody>${CATS.map(([id, es, , key, intro]) => `<tr class="${id}"><th>${es}</th><td>${esc(intro)}</td><td class="c">${WEAPONS.filter(e => e.category.startsWith(key)).length} armas</td></tr>`).join("")}</tbody></table>
<h2>Propiedad o mejora <i>Property or upgrade</i></h2>
<div class="cols vs"><div class="is-p"><h3>Propiedad</h3><p>Viene con el arma y ya está en su precio. Es lo que lees en su ficha: Ligera, Sutil, Brutal… Se explican en la página <a href="#propiedades">${page("propiedades") || "—"}</a>.</p></div>
<div class="is-u"><h3>Mejora</h3><p>La encargas después a un artesano, con su propio precio y su tiempo: una mira, un contrapeso, un filo nuevo… Están en la página <a href="#mejoras">${page("mejoras") || "—"}</a>.</p></div></div>
<p>Hay cosas que pueden ser las dos. El bracamarte ya trae Brutal, así que en él es una propiedad y va en su precio. A una espada larga se la puede poner un herrero por 50 po: en ella es una mejora.</p></section>`;

/* ---------------- armas de fuego: quién las hace y qué pasa cuando fallan ---------------- */
const fabs = MAKERS.map(m => [m, WEAPONS.filter(e => e.maker === m).length]).filter(x => x[1]).sort((a, b) => ES.Maker[a[0]].Name.localeCompare(ES.Maker[b[0]].Name, "es"));
const FAULT_ES = {
  spark: "El disparo se queda en humo. Nada más.", jam: "No dispara hasta que la repares.", feed: "Pierdes la mitad de lo que quedaba cargado, y no dispara hasta que la repares.",
  sights: "−2 al ataque hasta que la repares.", barrel: "−2 al daño hasta que la repares.", slip: "El arma cae a tus pies.", kick: "Salvación de Fuerza o acabas derribado.",
  bang: "Salvación de Constitución o quedas ensordecido 1 minuto. Se oye desde muy lejos.", flash: "Salvación de Constitución o quedas cegado hasta el final de tu siguiente turno. No dispara hasta que la repares.",
  burn: "Sufres 1d6 de daño de fuego. No dispara hasta que la repares.", stray: "La bala le da a quien esté más cerca del objetivo, a 10 pies o menos: la mitad de los dados de daño.",
  burst: "Salvación de Destreza: sufres los dados de daño del arma, o la mitad si la superas. No dispara hasta que la repares, con +5 a la CD." };
const guns = `<section class="chapter fabricantes">${head("fabricantes", "Armas de fuego", "Firearms: makers and misfires", "")}
<h2>Quién las fabrica <i>Makers</i></h2><p>El fabricante dice de dónde sale el arma y cómo está hecha. No cambia sus reglas: para eso están las mejoras.</p>
<table class="mini"><tbody>${fabs.map(([m, n]) => `<tr><td class="n"><b>${esc(ES.Maker[m].Name)}</b><i>${esc(EN.Maker[m].Name)}</i></td><td>${esc(ES.Maker[m].Story)}</td><td class="c">${n} ${n === 1 ? "modelo" : "modelos"}</td></tr>`).join("")}</tbody></table>
<h2 id="averias">Cuando falla <i>Misfires</i></h2><p>Si el d20 del ataque sale igual o menor que el número de <a href="#p-aaMisfire">Fallo</a> del arma, el disparo no da y se avería. Tira 1d12 y suma lo que ya haya subido ese número:</p>
<table class="mini"><thead><tr><th class="c">1d12</th><th>Avería</th><th>Qué pasa</th></tr></thead><tbody>${FAULTS.map((f, i) => `<tr><td class="c">${i + 1}${i === FAULTS.length - 1 ? "+" : ""}</td><td class="n"><b>${esc(ES.Misfire.Fault[f.key].Name)}</b><i>${esc(EN.Misfire.Fault[f.key].Name)}</i></td><td>${esc(FAULT_ES[f.key])}</td></tr>`).join("")}</tbody></table>
<ul><li><b>Se va resintiendo.</b> Cada fallo sube el número en 1, hasta 5.</li><li><b>Golpear con ella no es disparar.</b> Un golpe de bayoneta, sable o culata no gasta munición ni avería el arma, y puedes darlo aunque esté encasquillada.</li><li><b>Repararla</b> cuesta una acción y una prueba de herramientas: CD 10 + el número. Con un kit de armero tienes ventaja, y sin herramientas, desventaja. El aceite de armero baja la CD en 5 y, si lo consigues, la deja como nueva.</li><li><b>Limpiarla.</b> Un descanso largo la deja como nueva. Uno corto baja el número en 1, o del todo con un kit de limpieza (4 po) o de armero.</li><li><b>Las salvaciones</b> son contra CD 10 + el número de fallo.</li></ul></section>`;

/* ---------------- índices ---------------- */
const cats = CATS.map(weaponChapter);
toc.push({ id: "fabricantes", title: "Armas de fuego", tab: "Fuego", kids: [{ id: "fabricantes", title: "Quién las fabrica", n: fabs.length }, { id: "averias", title: "Cuando falla", n: FAULTS.length }] });
toc.push({ id: "propiedades", title: "Propiedades", tab: "Propiedades", kids: defs.map(([id, es, , , l]) => ({ id: `prop-${id}`, title: es, n: l.length })) });
toc.push({ id: "mejoras", title: "Mejoras", tab: "Mejoras", kids: [{ id: "up-obra", title: "Obra maestra" }, ...UPGRADE_GROUPS.map(([id, es, , , , l]) => ({ id: `up-${id}`, title: es, n: l.length })), { id: "up-sendas", title: "Templado y sendas marciales" }] });
const tocLine = (k, cls = "") => `<a class="${cls}" href="#${k.id}"><span>${esc(k.title)}</span><em></em><b>${page(k.id)}</b></a>`;
const tocHtml = `<section class="chapter toc"><header class="ch"><h1 id="indice">Índice</h1><p class="en">Contents</p></header><div class="toc-grid">${toc.map(c => `<div class="tb ${c.id}"><a class="tt" href="#${c.id}"><span>${esc(c.title)}</span><b>${page(c.id)}</b></a>`
  + c.kids.map(k => k.kids ? tocLine(k, "k1") + k.kids.map(x => tocLine(x, "k2")).join("") : tocLine(k, "k2")).join("") + "</div>").join("")}
<div class="tb otros"><a class="tt" href="#indice"><span>Para consultar</span></a>${[{ id: "guia", title: "Cómo leer el catálogo" }, { id: "municion", title: "Munición corriente" }, { id: "ix-armas", title: "Armas por nombre" }, { id: "ix-reglas", title: "Reglas por nombre" }].map(k => tocLine(k, "k2")).join("")}</div></div></section>`;

const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function indexOf(entries) {
  const sorted = entries.sort((a, b) => norm(a.name).localeCompare(norm(b.name), "es") || (a.id < b.id ? -1 : 1));
  let letter = "", out = "";
  for (const x of sorted) {
    const l = norm(x.name).charAt(0).toUpperCase();
    if (l !== letter) { letter = l; out += `<h3>${l}</h3>`; }
    out += `<a href="#${x.id}"${x.en ? ' class="e"' : ""}><span>${esc(x.name)}</span><b>${page(x.id)}</b></a>`;
  }
  return `<div class="ix">${out}</div>`;
}
const pair = (id, es, en) => norm(es) === norm(en) ? [{ id, name: es }] : [{ id, name: es }, { id, name: en, en: true }];
const indexes = `<section class="chapter indices">${head("ix-armas", "Todas las armas por nombre", "Weapon index", "Por orden alfabético, en los dos idiomas. Los nombres en inglés van en cursiva.")}${indexOf(WEAPONS.flatMap(e => pair(`w-${e.id}`, e.es, enName(e.en))))}</section>
<section class="chapter indices">${head("ix-reglas", "Propiedades y mejoras por nombre", "Property & upgrade index", "")}<div class="ix-two"><div><h2>Propiedades <i>Properties</i></h2>${indexOf(defs.flatMap(d => d[4]).flatMap(([k]) => pair(`p-${k}`, propEs(k), propEn(k))))}</div><div><h2>Mejoras <i>Upgrades</i></h2>${indexOf([...usedDef].filter(([k]) => !k.includes(":r")).flatMap(([k, d]) => pair(`u-${k.replace(":", "-")}`, ...upName(d.key))))}</div></div></section>`;

const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Catálogo de armas</title><style>${readFileSync(path.join(HERE, "catalog.css"), "utf8")}</style></head><body><div class="cover-slot"></div>${tocHtml}${guide}${cats.join("")}${guns}${propsChapter}${upgradesChapter}<section class="chapter guia">${ammoSection}</section>${indexes}</body></html>`;
writeFileSync(OUT, html);
writeFileSync(OUT.replace(/\.html$/, ".meta.json"), JSON.stringify({ weapons: WEAPONS.length, props: usedProps.size, upgrades: usedDef.size + 4,
  outline: [["Índice", "indice", []], ["Cómo leer el catálogo", "guia", []],
    ...toc.map(c => [c.title, c.id, c.kids.map(k => [k.title, k.id, (k.kids ?? []).map(x => [x.title, x.id])])]),
    ["Munición corriente", "municion", []], ["Todas las armas por nombre", "ix-armas", []], ["Propiedades y mejoras por nombre", "ix-reglas", []]],
  tabs: toc.map(c => ({ id: c.id, tab: c.tab, title: c.title })), counts: CATS.map(([id, es, , key]) => ({ id, es, n: WEAPONS.filter(e => e.category.startsWith(key)).length })) }));
console.log(`${WEAPONS.length} armas, ${usedProps.size} propiedades, ${usedDef.size} mejoras`);
