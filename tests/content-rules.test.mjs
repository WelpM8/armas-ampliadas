// Todo el contenido sigue las reglas de docs/anadir-contenido.md (fallo, toxicidad, intoxicación, adicción, vías de veneno…), y la
// guía dice las mismas cifras que el juego.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkContent } from "../tools/check-content.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const all = await checkContent(), by = new Map(all.map(r => [r.id, r]));
assert.ok(all.length > 1200, `revisa el catálogo entero (${all.length})`);
assert.deepEqual(all.filter(r => r.errors.length).map(r => `${r.id}: ${r.errors.join("; ")}`), []);

// Lo que cuenta de cada cosa es lo que hace.
const does = (id) => by.get(id).does.join(" · ");
assert.match(does("blunderbuss"), /falla con 1–2/); assert.match(does("cannon"), /falla con 1–3/); assert.match(does("gond-old-reliable"), /nunca falla/);
assert.match(does("pfr_calacazaPoison"), /la víctima y no cuenta/); assert.match(does("icestoneTrunk"), /se unta en un arma/); assert.match(does("frozenFuel"), /contra otros/);
assert.match(does("fleshwort"), /toxicidad.*hace sola: .*cura/); assert.match(does("pfr_azureLeaves"), /adicción low/);

// La guía, con las cifras de los datos.
const guide = fs.readFileSync(path.join(ROOT, "docs/anadir-contenido.md"), "utf8");
const { ADDICTION_RISKS } = await imp("data/alcohol-drugs.mjs"), { HERB_BIOMES } = await imp("herbolario/data/hamund-herbs.mjs"), { MISFIRE_CAP, FAULTS } = await imp("data/misfires.mjs"), { toxicityDC } = await imp("herbolario/hamund.mjs");
for (const [k, v] of Object.entries(ADDICTION_RISKS)) assert.ok(guide.includes(`| \`${k}\` | ${v.dc} | ${v.satiationDays} |`), `adicción ${k}`);
for (const b of HERB_BIOMES) assert.ok(guide.includes(`\`${b}\``), `bioma ${b}`);
assert.ok(guide.includes(`(hasta ${MISFIRE_CAP})`) && guide.includes(`1d${FAULTS.length} en la tabla`));
assert.equal(toxicityDC(2, { dcMod: 0, baseDC: 10 }) - toxicityDC(1, { dcMod: 0, baseDC: 10 }), 5); assert.equal(toxicityDC(1, { dcMod: 0, baseDC: 10 }), 15);
// Cada archivo y cada nombre que cita existen.
const src = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? src(path.join(dir, d.name)) : /\.mjs$/.test(d.name) ? [path.join(dir, d.name)] : []);
const files = src(path.join(ROOT, "scripts")), code = files.map(f => fs.readFileSync(f, "utf8")).join("\n");
for (const [, name] of guide.matchAll(/`([A-Z][A-Z_]{3,})(?:\.[^`]*)?`/g)) if (!["ERROR", "AVISO"].includes(name)) assert.ok(new RegExp(`\\b${name}\\b`).test(code), `la guía cita ${name}, que ya no existe`);
for (const [, file] of guide.matchAll(/`(?:[\w-]+\/)*([\w-]+\.mjs)`/g)) assert.ok(files.some(f => f.endsWith(`/${file}`)) || fs.existsSync(path.join(ROOT, "tools", file)), `la guía cita ${file}, que ya no existe`);
console.log("content-rules OK");
