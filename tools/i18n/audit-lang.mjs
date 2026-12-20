#!/usr/bin/env node
/**
 * Auditoría de traducciones: claves que faltan en lang/en.json y textos ingleses que parecen españoles.
 * Uso (desde la carpeta que contiene los repos):
 *   node armas-ampliadas/tools/i18n/audit-lang.mjs armas-ampliadas expedici-n-chult heridas-graves
 * Los nombres propios con tilde de los libros (Saluwé, val'Assanté, Elonbé…) y los nombres de los módulos no cuentan.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => (v && typeof v === "object" ? Object.assign(a, flat(v, `${p}${k}.`)) : (a[`${p}${k}`] = v, a)), {});
const SPANISH = /[áéíóúñ¿¡]|\b(de la|del|para|una|los|las|que|por|tirada|salvación|daño|arma|armadura|hierba|durante|puedes)\b/;
const PROPER = /\b(?:[A-Z]|val'|al')[\w'’-]*[áéíóúñ][\w'’-]*|Heridas Graves|\b(?:protégé|café|fiancée?|résumé|cliché|décor|façade)/g; // préstamos del inglés y nombres propios con tilde (Saluwé, val'Assanté, Khafré…)

let problems = 0;
for (const repo of process.argv.slice(2)) {
  const read = (lg) => flat(JSON.parse(fs.readFileSync(path.join(repo, "lang", `${lg}.json`), "utf8")));
  const es = read("es"), en = read("en");
  const missing = Object.keys(es).filter(k => !(k in en));
  const extra = Object.keys(en).filter(k => !(k in es));
  const spanish = Object.keys(en).filter(k => typeof en[k] === "string" && SPANISH.test(en[k].replace(/<[^>]+>/g, " ").replace(PROPER, "")));
  problems += missing.length + extra.length + spanish.length;
  console.log(`== ${repo}: ${Object.keys(en).length} claves · faltan en inglés ${missing.length} · sobran ${extra.length} · inglés con pinta española ${spanish.length}`);
  for (const k of [...missing.map(k => `falta  ${k}`), ...extra.map(k => `sobra  ${k}`), ...spanish.map(k => `revisar ${k} = ${String(en[k]).slice(0, 100)}`)]) console.log(`   ${k}`);
}
process.exitCode = problems ? 1 : 0;
