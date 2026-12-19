import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

function walkMjs(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkMjs(full, acc);
    else if (ent.isFile() && ent.name.endsWith(".mjs")) acc.push(full);
  }
  return acc;
}

// 1. JSON validity & version parity
const mod = JSON.parse(fs.readFileSync(path.join(ROOT, "module.json"), "utf8"));
const constantsSrc = fs.readFileSync(path.join(ROOT, "scripts/constants.mjs"), "utf8");
const verMatch = constantsSrc.match(/export const VERSION = "([^"]+)";/);
assert.ok(verMatch, "VERSION constant must exist in scripts/constants.mjs");
assert.equal(mod.version, verMatch[1], "module.json version must match scripts/constants.mjs VERSION");

// 2. ES/EN i18n parity
const esJson = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/es.json"), "utf8"));
const enJson = JSON.parse(fs.readFileSync(path.join(ROOT, "lang/en.json"), "utf8"));
const esFlat = flatten(esJson.AA ?? esJson);
const enFlat = flatten(enJson.AA ?? enJson);
const expEsFlat = flatten(esJson.EXP ?? {});
const expEnFlat = flatten(enJson.EXP ?? {});

const missingInEn = Object.keys(esFlat).filter(k => !(k in enFlat));
const missingInEs = Object.keys(enFlat).filter(k => !(k in esFlat));
assert.deepEqual(missingInEn, [], `Missing keys in en.json: ${missingInEn.join(", ")}`);
assert.deepEqual(missingInEs, [], `Missing keys in es.json: ${missingInEs.join(", ")}`);

// 3. Static loc("...") key check & UI regressions
const mjsFiles = walkMjs(path.join(ROOT, "scripts"));
const missingLoc = [];
for (const file of mjsFiles) {
  const src = fs.readFileSync(file, "utf8");
  for (const m of src.matchAll(/\bloc\(\s*"([A-Za-z0-9_.-]+)"\s*[,)]/g)) {
    const rel = path.relative(ROOT, file);
    const key = m[1];
    const isHerb = rel.startsWith("scripts/herbolario/") || rel.startsWith("scripts\\herbolario\\");
    const bareKey = isHerb && key.startsWith("EXP.") ? key.slice(4) : key;
    const ok = isHerb ? ((bareKey in expEsFlat) && (bareKey in expEnFlat)) : ((key in esFlat) && (key in enFlat));
    if (!ok) {
      missingLoc.push(`${path.relative(ROOT, file)} -> ${key}`);
    }
  }
  if (file.includes(`${path.sep}apps${path.sep}`)) {
    assert.ok(!src.includes('<a href="#"'), `Found <a href="#"> in ${path.relative(ROOT, file)}`);
    assert.ok(!/\.render\?\.\(\s*true\s*\)/.test(src), `Found legacy render(true) in ${path.relative(ROOT, file)}`);
  }
}
assert.deepEqual(missingLoc, [], `Missing static loc() keys: ${missingLoc.join(", ")}`);


console.log(`STATIC TESTS PASSED (v${mod.version}, ${Object.keys(esFlat).length} i18n keys, ${mjsFiles.length} .mjs files)`);
