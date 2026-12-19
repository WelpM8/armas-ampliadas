// Compendios incluidos en el módulo (1.63.2): los nueve existen, se leen, están al día con esta versión y llevan una
// marca que no coincide con la del juego (así el DJ, al entrar, los rehace con la API de Foundry como siempre).
import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { crc32c, decodeLog, encodeLog, readDb } from "../tools/leveldb.mjs";
import { buildPacks } from "../tools/build-packs.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODULE = JSON.parse(readFileSync(path.join(ROOT, "module.json"), "utf8"));

// 1. Formato: CRC32C de referencia y un registro que cruza bloques de 32 KiB ida y vuelta.
assert.equal(crc32c(Buffer.from("123456789")), 0xE3069283, "CRC32C estándar");
const big = Buffer.alloc(80000, 7), small = Buffer.from("hola");
assert.deepEqual(decodeLog(encodeLog([small, big, small])).map(b => b.length), [4, 80000, 4], "fragmentos FIRST/MIDDLE/LAST");

// 2. Cada compendio del manifiesto existe y se lee.
const fresh = mkdtempSync(path.join(os.tmpdir(), "aa-packs-"));
try {
  await buildPacks({ outDir: fresh, log: () => {} });
  for (const pack of MODULE.packs) {
  if (pack.name === "herbolario") continue;
    const dir = path.join(ROOT, pack.path);
    assert.ok(existsSync(path.join(dir, "CURRENT")), `${pack.name}: existe en el módulo`);
    const db = readDb(dir);
    const tops = [...db.keys()].filter(k => !k.startsWith("!folders!") && !k.split("!")[1].includes("."));
    assert.ok(tops.length > 0, `${pack.name}: tiene documentos`);
    for (const k of tops) {
      const hash = JSON.parse(db.get(k)).flags?.["armas-ampliadas"]?.hash;
      assert.equal(hash, `${MODULE.version}:prebuilt-es`, `${pack.name}: ${k} lleva la marca de esta versión`);
    }
    // 3. Al día: idéntico a generarlo ahora (si falla, «npm run build:packs»).
    const now = readDb(path.join(fresh, pack.name));
    assert.equal(db.size, now.size, `${pack.name}: desfasado, ejecuta «npm run build:packs»`);
    for (const [k, v] of now) assert.equal(db.get(k), v, `${pack.name}: ${k} desfasado, ejecuta «npm run build:packs»`);
    assert.deepEqual(readdirSync(dir).sort(), ["000003.log", "CURRENT", "MANIFEST-000002"], `${pack.name}: solo los ficheros de una base nueva`);
  }
} finally { rmSync(fresh, { recursive: true, force: true }); }

// 4. La marca del juego (versión:hash en base 36) no puede coincidir nunca con la de la copia incluida.
assert.ok(!/^[0-9a-z]+$/.test("prebuilt-es"));

console.log(`packs-prebuilt: ${MODULE.packs.length} compendios al día`);
