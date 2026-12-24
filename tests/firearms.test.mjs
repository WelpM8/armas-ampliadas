// 2.9.0: rebalanceo de las armas de fuego, Talleres de Gond, fiabilidad por balas, cerrojo y migración.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const [es, en] = ["es", "en"].map(l => JSON.parse(fs.readFileSync(path.join(ROOT, `lang/${l}.json`), "utf8"))), at = (o, k) => k.split(".").reduce((x, p) => (x && typeof x === "object" ? x[p] : undefined), o);
class ForcedDeletion {}
Object.assign(globalThis, {
  Hooks: { on() {}, once() {}, callAll() {} }, CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } },
  ChatMessage: { create: async () => ({}) }, ui: { notifications: { warn() {}, info() {}, error() {} } },
  foundry: { data: { operators: { ForcedDeletion } }, utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id", mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } } }
});
globalThis.game = { release: { generation: 14 }, user: { isGM: true, targets: new Set() }, users: [], actors: [], items: [], modules: { get: () => null }, settings: { get: () => undefined, set: async () => {} },
  i18n: { lang: "es", localize: (k) => at(es, k) ?? k, has: (k) => at(es, k) !== undefined, format: (k, d = {}) => String(at(es, k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } };

const M = "armas-ampliadas", { CATALOG } = await imp("data/catalog.mjs"), { applyTacticalRebalance } = await imp("data/rebalance.mjs"), { isFirearm, rankWeapons } = await imp("data/weapon-styles.mjs"), { isMagicItem } = await imp("magic-items.mjs");
const { FIREARM_PATCHES, GOND_WEAPONS } = await imp("data/firearms.mjs"), { FIREARMS_WERE } = await imp("data/firearms-were.mjs"), { GUN_ICONS } = await imp("data/gun-icons.mjs"), { buildItem, ammoTypeOf } = await imp("build.mjs"), { PROP } = await imp("data/properties.mjs");
const entry = (id) => applyTacticalRebalance(CATALOG.find(e => e.id === id)), guns = CATALOG.filter(e => e.kind === "weapon" && isFirearm(e)).map(applyTacticalRebalance), plain = guns.filter(e => !isMagicItem(e));
const avg = (e) => e.damage?.die ? e.damage.number * (e.damage.die + 1) / 2 : 0, num = (e, k) => parseInt(e.values?.[k]) || 0, shots = (e) => num(e, "aaLLReload") || num(e, "aaCapacity") || num(e, "aaReload") || num(e, "aaLongLoad") || num(e, "aaMagazine") || (e.props.has("aaRepeater") ? 6 : 1), gp = (e) => e.cost.value;

/* ---------- el criterio ---------- */
const LOW = new Set(["ll-jet-blaster", "ll-coat-pistol", "ll-signal-gun", "ll-dart-rifle", "ll-messenger-pistol", "blackpowder-grenade", "dwarven-drakegun", "gh-flame-bellows", "toh-blunderbuss", "gond-knuckle-revolver", "aa-automatic-pistol", "ll-recurve-bolter", "gond-clockwork-spitter"]);
for (const e of plain) {
  if (LOW.has(e.id)) continue;
  assert(avg(e) >= 5.5, `${e.id}: ${avg(e)}, menos que una ballesta pesada`);
  if (shots(e) === 1 && e.props.has("two")) assert(avg(e) >= 9, `${e.id}: larga de un tiro con ${avg(e)}`);
  if (/bolt-action|anti-material/.test(e.id)) assert(avg(e) >= 13, `${e.id}: de cerrojo, un tiro por turno`);
}
const revolvers = plain.filter(e => /revolver/.test(e.id) && !/rifle|musket|sniper/.test(e.id)), sig = (e) => JSON.stringify([e.damage.number, e.damage.die, [...e.props].filter(p => !/Capacity|LLReload|Reliability|Misfire|Blackpowder|^amm$/.test(p)).sort()]);
assert(revolvers.length >= 12); assert.equal(new Set(revolvers.map(sig)).size, revolvers.length, "no hay dos revólveres iguales");
for (const e of plain.filter(x => avg(x) >= 20)) assert(gp(e) >= 700 || e.props.has("hvy"), `${e.id}: ${avg(e)} de daño por ${gp(e)} po`);
for (const [id, p] of Object.entries(FIREARM_PATCHES)) for (const k of p.addProps ?? []) { assert(PROP[k], `${id}: ${k}`); if (["aaSteady", "aaStrength", "aaMeleeUse"].includes(k)) assert(p.values?.[k] ?? CATALOG.find(e => e.id === id).values?.[k], `${id}: falta el valor de ${k}`); }
const { FB_CLASSES } = await imp("data/faz-bindlestick.mjs");
for (const e of plain.filter(x => x.fbMeta)) assert.equal(`${e.damage.number}d${e.damage.die}`, FB_CLASSES[e.fbMeta.cls].dmg, `${e.id}: como las montadas en la armería`);

for (const e of plain) if (e.id !== "gh-flame-bellows") assert(!e.props.has("lod"), `${e.id}: «Carga» la deja en un tiro por turno`);
/* ---------- Talleres de Gond ---------- */
assert.equal(GOND_WEAPONS.length, 31); assert.equal(GOND_WEAPONS.filter(w => w.rarity).length, 7);
for (const w of GOND_WEAPONS) {
  assert(isFirearm(entry(w.id)), w.id); assert(ammoTypeOf(w.id), `${w.id}: munición`); const ns = w.rarity ? "Special" : "ItemDesc";
  for (const l of [es, en]) assert(l.AA[ns][w.id]?.length > 120, `${w.id}: texto`); for (const p of w.props) assert(PROP[p] || ["amm", "two", "lgt", "hvy", "mgc", "sil"].includes(p), `${w.id}: ${p}`);
  const d = buildItem(entry(w.id)); assert(d.system.activities.aaAttack00000000 && d.system.activities.aaReload00000000); assert.match(d.system.description.value, /Talleres de Gond/); assert(d.system.description.value.includes(es.AA[ns][w.id].slice(0, 40)), `${w.id}: enseña su texto`);
  assert.doesNotMatch(d.system.description.value, /undefined|NaN|AA\.[A-Z]/);
}
const old = buildItem(entry("gond-old-reliable")); assert.equal(Number(old.system.magicalBonus), 2); assert(!old.system.properties.includes("aaMisfire")); assert(Object.values(old.system.activities).some(a => a.name === "La séptima bala"));
const hit = (id, use) => { const p = buildItem(entry(id)).system.activities[use].damage.parts[0]; return `${p.number}d${p.denomination} ${p.types}`; };
assert.equal(hit("gond-axe-pistol", "aaMeleeUse000000"), "1d6 slashing", "la pistola-hacha pega como un hacha de mano"); assert.equal(hit("gond-hand-gonne", "aaMeleeUse000000"), "2d4 bludgeoning");
assert(rankWeapons({ wants: ["firearm", "oneHand", "hide"] }).some(r => r.weapon.id === "gond-snub-revolver" && !r.lacks.length));

/* ---------- iconos ---------- */
for (const e of guns) { const img = buildItem(CATALOG.find(x => x.id === e.id)).img; assert(!/weapons\/guns\//.test(img), `${e.id}: icono compartido`); if (GUN_ICONS[e.id]) { assert.equal(img, GUN_ICONS[e.id]); assert(fs.existsSync(path.join(ROOT, img.replace(`modules/${M}/`, ""))), img); } }

/* ---------- fiabilidad: una por cada seis balas ---------- */
const G = await imp("engine/guns.mjs");
const live = (id) => { const d = buildItem(entry(id)); d.id = id; d.system.properties = new Set(d.system.properties); d.getFlag = (m, k) => d.flags?.[m]?.[k]; d.setFlag = async (m, k, v) => { d.flags[m][k] = v; }; d.update = async (u) => { for (const [k, v] of Object.entries(u)) { const del = v instanceof ForcedDeletion || k.includes(".-="), ks = k.replace(".-=", ".").split("."); let o = d; for (const x of ks.slice(0, -1)) o = o[x] ??= {}; if (del) delete o[ks.at(-1)]; else o[ks.at(-1)] = v; } return d; }; return d; };
{ const gun = live("gc-musket"); for (let i = 1; i <= 12; i++) { gun.flags[M].llReload = 0; await G.llReloadWeapon(gun); assert.equal(gun.flags[M].llReload, 1); assert.equal(G.llRelOf(gun), 6 - Math.floor(i / 6), `mosquete tras ${i} balas`); } }
{ const gun = live("aa-revolver"), top = G.llMaxRel(gun); gun.flags[M].llReload = 0; await G.llReloadWeapon(gun); assert.equal(G.llRelOf(gun), top - 1, "un tambor de seis, una por recarga"); }
{ const gun = live("aa-bolt-action-rifle"); for (let i = 0; i < 6; i++) { gun.flags[M].llReload = 2; await G.llReloadWeapon(gun); } assert.equal(G.llRelOf(gun), G.llMaxRel(gun) - 1, "carga lenta: también por balas"); }
assert.equal(G.llMaxReload(live("toh-dwarven-revolving-musket")), 8, "su cargador es de ocho"); assert.equal(G.llLoudDistance(live("gond-air-rifle")), 5, "el de aire apenas suena"); assert(G.llLoudDistance(live("aa-revolver")) > 300);

/* ---------- migración ---------- */
const { migrateFirearms } = await imp("migrate.mjs");
{
  const back = (id) => { const d = live(id), was = FIREARMS_WERE[id] ?? {}, raw = CATALOG.find(e => e.id === id); const [n, f] = (was.dice ?? `${d.system.damage.base.number}d${d.system.damage.base.denomination}`).split("d").map(Number); Object.assign(d.system.damage.base, { number: n, denomination: f }); if (was.gp) d.system.price.value = was.gp[0]; if (was.aaMisfire) d.flags[M].props.aaMisfire = was.aaMisfire;
    d.system.properties = new Set(raw.props); d.img = "icons/weapons/guns/gun-purple.webp"; d.effects ??= []; d.createEmbeddedDocuments = async (_t, l) => d.effects.push(...l); return d; };
  const rev = back("aa-revolver"), lever = back("aa-lever-action-rifle"), bolt = back("aa-bolt-action-rifle"), mine = back("aa-musket"), sword = { ...live("longsword") };
  lever.system.activities.aaCycleAction000 = { type: "utility", activation: { type: "bonus" } }; lever.flags[M].unchambered = true; bolt.system.activities.aaCycleAction000.activation.type = "action";
  Object.assign(mine.system.damage.base, { number: 3, denomination: 12 }); mine.system.price.value = 7; mine.img = "mi/foto.webp";
  const perc = back("percussion-revolver"), pist = back("blackpowder-pistol"), recent = live("fb-revolver"); recent.system.price.value = 320; assert(perc.system.properties.has("lod"));
  game.items = [rev, lever, bolt, mine, sword, perc, pist, recent]; assert(await migrateFirearms() >= 4);
  assert.deepEqual([rev.system.damage.base.number, rev.system.damage.base.denomination, rev.system.price.value, rev.flags[M].props.aaMisfire], [2, 8, 900, "2"]); assert([...rev.system.properties].includes("aaBrutal")); assert.equal(rev.img, GUN_ICONS["aa-revolver"]);
  assert(!lever.system.activities.aaCycleAction000 && !lever.flags[M].unchambered, "la palanca no se queda atascada"); assert.equal(bolt.system.activities.aaCycleAction000.activation.type, "bonus");
  assert(![...perc.system.properties].includes("lod") && ![...pist.system.properties].includes("lod")); assert([...pist.system.properties].includes("aaCapacity") && pist.flags[M].props.aaCapacity === "1"); assert.equal(recent.system.price.value, 520, "también desde la 2.9.0");
  assert.deepEqual([mine.system.damage.base.number, mine.system.damage.base.denomination, mine.system.price.value, mine.img], [3, 12, 7, "mi/foto.webp"], "lo que cambió el DJ se queda");
}
console.log("firearms OK");
