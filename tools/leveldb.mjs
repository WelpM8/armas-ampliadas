/**
 * LevelDB mínimo, sin dependencias, para los compendios del módulo.
 *
 * Escribe una base «recién creada»: CURRENT → MANIFEST-000002 (comparador por bytes, log 3) y 000003.log con los
 * documentos en lotes (WriteBatch). Es el mismo estado en que queda una base de LevelDB antes de su primera
 * compactación: al abrirla, LevelDB (classic-level, el que usa Foundry) reproduce el log y la compacta él mismo.
 * También lee ese mismo formato, para las pruebas. Formato: https://github.com/google/leveldb/blob/main/doc/log_format.md
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const BLOCK = 32768;
const T = new Uint32Array(256);
for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0x82F63B78 : c >>> 1; T[i] = c >>> 0; }
/** CRC32C (Castagnoli). */
export function crc32c(buf, crc = 0) {
  crc = (crc ^ 0xFFFFFFFF) >>> 0;
  for (const b of buf) crc = (T[(crc ^ b) & 0xFF] ^ (crc >>> 8)) >>> 0;
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
const mask = (c) => ((((c >>> 15) | (c << 17)) >>> 0) + 0xA282EAD8) >>> 0;
const unmask = (m) => { const r = (m - 0xA282EAD8) >>> 0; return ((r >>> 17) | (r << 15)) >>> 0; };

function varint(n) {
  const out = [];
  while (n >= 0x80) { out.push((n % 128) | 0x80); n = Math.floor(n / 128); }
  out.push(n);
  return Buffer.from(out);
}
function readVarint(buf, i) {
  let n = 0, mul = 1;
  for (;;) { const x = buf[i++]; n += (x & 0x7F) * mul; if (x < 0x80) return [n, i]; mul *= 128; }
}

/** Registros → fichero en formato de log (bloques de 32 KiB, fragmentos FULL/FIRST/MIDDLE/LAST). */
export function encodeLog(records) {
  const parts = [];
  let size = 0;
  const push = (b) => { parts.push(b); size += b.length; };
  for (const rec of records) {
    let p = 0, first = true;
    for (;;) {
      let left = BLOCK - (size % BLOCK);
      if (left < 7) { push(Buffer.alloc(left)); left = BLOCK; }
      const frag = rec.subarray(p, p + left - 7);
      const end = p + frag.length >= rec.length;
      const type = first && end ? 1 : first ? 2 : end ? 4 : 3;
      const head = Buffer.alloc(7);
      head.writeUInt32LE(mask(crc32c(Buffer.concat([Buffer.from([type]), frag]))), 0);
      head.writeUInt16LE(frag.length, 4);
      head.writeUInt8(type, 6);
      push(head); push(frag);
      p += frag.length; first = false;
      if (end) break;
    }
  }
  return Buffer.concat(parts);
}

/** Fichero de log → registros, comprobando el CRC de cada fragmento. */
export function decodeLog(data) {
  const out = [];
  let buf = [], i = 0;
  while (i + 7 <= data.length) {
    const left = BLOCK - (i % BLOCK);
    if (left < 7) { i += left; continue; }
    const crc = data.readUInt32LE(i), len = data.readUInt16LE(i + 4), type = data[i + 6];
    if (type === 0 && len === 0) { i += left; continue; }
    const frag = data.subarray(i + 7, i + 7 + len);
    if (unmask(crc) !== crc32c(Buffer.concat([Buffer.from([type]), frag]))) throw new Error(`CRC incorrecto en ${i}`);
    i += 7 + len;
    if (type === 1) out.push(Buffer.from(frag));
    else if (type === 2) buf = [frag];
    else if (type === 3) buf.push(frag);
    else if (type === 4) { buf.push(frag); out.push(Buffer.concat(buf)); buf = []; }
    else throw new Error(`tipo de fragmento ${type}`);
  }
  return out;
}

function encodeBatch(seq, puts) {
  const head = Buffer.alloc(12);
  head.writeBigUInt64LE(BigInt(seq), 0);
  head.writeUInt32LE(puts.length, 8);
  const parts = [head];
  for (const [k, v] of puts) parts.push(Buffer.from([1]), varint(k.length), k, varint(v.length), v);
  return Buffer.concat(parts);
}
function decodeBatch(b) {
  const seq = Number(b.readBigUInt64LE(0)), count = b.readUInt32LE(8);
  let i = 12;
  const out = [];
  for (let n = 0; n < count; n++) {
    const type = b[i++];
    let len; [len, i] = readVarint(b, i); const k = b.subarray(i, i + len); i += len;
    if (type === 1) { [len, i] = readVarint(b, i); out.push([k, b.subarray(i, i + len)]); i += len; }
    else out.push([k, null]);
  }
  return { seq, puts: out };
}

/** VersionEdit de una base nueva: comparador por bytes, log 3, siguiente fichero 4, secuencia 0. */
function newDbEdit() {
  const name = Buffer.from("leveldb.BytewiseComparator");
  return Buffer.concat([varint(1), varint(name.length), name, varint(2), varint(3), varint(3), varint(4), varint(4), varint(0)]);
}

/**
 * Escribe la base en `dir` (borra lo que hubiera). `entries`: [[clave, valor]] con clave y valor en texto o Buffer.
 * Las claves se ordenan como LevelDB (bytes) y se reparten en lotes.
 */
export function writeDb(dir, entries, { batchSize = 256 } = {}) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const puts = entries.map(([k, v]) => [Buffer.from(k), Buffer.from(v)]).sort((a, b) => Buffer.compare(a[0], b[0]));
  const batches = [];
  for (let i = 0; i < puts.length; i += batchSize) batches.push(encodeBatch(i + 1, puts.slice(i, i + batchSize)));
  writeFileSync(path.join(dir, "000003.log"), encodeLog(batches));
  writeFileSync(path.join(dir, "MANIFEST-000002"), encodeLog([newDbEdit()]));
  writeFileSync(path.join(dir, "CURRENT"), "MANIFEST-000002\n");
}

/** Lee una base escrita por `writeDb` (solo MANIFEST + log, sin tablas): Map clave → valor (texto). */
export function readDb(dir) {
  const manifest = readFileSync(path.join(dir, "CURRENT"), "utf8").trim();
  const edits = decodeLog(readFileSync(path.join(dir, manifest)));
  if (!edits.length) throw new Error("MANIFEST vacío");
  if (readdirSync(dir).some(f => f.endsWith(".ldb") || f.endsWith(".sst"))) throw new Error("la base tiene tablas: ábrela con LevelDB");
  const state = new Map();
  for (const f of readdirSync(dir).filter(f => f.endsWith(".log")).sort()) {
    for (const rec of decodeLog(readFileSync(path.join(dir, f)))) {
      for (const [k, v] of decodeBatch(rec).puts) { if (v) state.set(k.toString(), v.toString()); else state.delete(k.toString()); }
    }
  }
  return state;
}
