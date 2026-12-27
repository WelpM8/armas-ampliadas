// 2.14.0: arcos, ballestas y hondas. Con Ataque adicional nadie se queda muy atrás ni se dispara, y Recarga compensa los tiros que no se dan.
import assert from "node:assert/strict";
import fs from "node:fs";
const es = JSON.parse(fs.readFileSync(new URL("../lang/es.json", import.meta.url), "utf8")), at = (k) => k.split(".").reduce((x, p) => x?.[p], es);
Object.assign(globalThis, { Hooks: { on() {}, once() {}, callAll() {} }, CONFIG: { DND5E: { itemProperties: {}, damageTypes: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" } } }, ChatMessage: { create() {}, getSpeaker: () => ({}) }, ui: { notifications: { warn() {}, info() {} } }, canvas: {}, fromUuidSync: () => null,
  foundry: { utils: { deepClone: (x) => structuredClone(x), escapeHTML: (s) => String(s ?? ""), randomID: () => "id", mergeObject: (a, b) => ({ ...a, ...b }) }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } },
  game: { release: { generation: 14 }, time: { worldTime: 0 }, user: { id: "u", isGM: true, targets: new Set() }, settings: { get: () => false }, modules: { get: () => null }, combat: null, i18n: { lang: "es", localize: (k) => at(k) ?? k, has: (k) => at(k) !== undefined, format: (k, d = {}) => String(at(k) ?? k).replace(/\{(\w+)\}/g, (m, x) => d[x] ?? m) } } });
const { CATALOG } = await import("../scripts/data/catalog.mjs"), { applyTacticalRebalance } = await import("../scripts/data/rebalance.mjs"), { isMagicItem } = await import("../scripts/magic-items.mjs"), { buildItem } = await import("../scripts/build.mjs"), { heldBackAttacks, onPreDamage } = await import("../scripts/engine/damage.mjs"), { propTooltip } = await import("../scripts/badges.mjs"), { migrateBows } = await import("../scripts/migrate.mjs");

/* ---------- la regla ---------- */
const make = (id) => { const it = buildItem(CATALOG.find(e => e.id === id)); it.system.properties = new Set(it.system.properties); it.id = it.uuid = id; return it; };
const archer = (levels, feats = []) => ({ id: "f", uuid: "Actor.f", statuses: new Set(), effects: [], flags: {}, getFlag: () => undefined, items: [{ type: "class", system: { identifier: "fighter", levels } }, ...(levels >= 5 ? [{ type: "feat", name: "Extra Attack", system: {} }] : []), ...feats.map(name => ({ type: "feat", name, system: {} }))], system: { abilities: { str: { value: 14, mod: 2 }, dex: { value: 18, mod: 4 } }, attributes: { prof: 3 } } });
const held = (id, a, mode = "twoHanded", activation = "action") => heldBackAttacks(make(id), mode, { activation: { type: activation } }, a);
assert.deepEqual([1, 5, 11, 20].map(l => held("heavy-crossbow", archer(l))), [0, 1, 2, 3]);
for (const id of ["light-crossbow", "hand-crossbow", "blowgun", "arbalest", "heavy-draw-bow"]) assert.equal(held(id, archer(5)), 1, id);
for (const id of ["longbow", "shortbow", "repeater-crossbow", "chu-ko-nu", "sling", "flame-bellows"]) assert.equal(held(id, archer(5)), 0, `${id}: tira todas las veces`);
for (const e of CATALOG.filter(e => e.kind === "weapon" && (e.props?.has?.("aaBlackpowder") || e.props?.has?.("aaMisfire")) && !e.props.has("aaUnwieldy"))) assert.equal(held(e.id, archer(5)), 0, `${e.id}: la pólvora, aparte`);
for (const f of ["Crossbow Expert", "Experto en ballestas"]) assert.equal(held("heavy-crossbow", archer(5, [f])), 0, f);
assert.equal(held("heavy-crossbow", archer(5), "aaOpportunity"), 0); assert.equal(held("hand-crossbow", archer(5), "offhand"), 0); assert.equal(held("heavy-crossbow", archer(5), "twoHanded", "bonus"), 0); assert.equal(held("double-crossbow", archer(5), "aaDoubleDecked"), 0, "ya dispara dos");
assert.equal(held("ultragreatsword", { ...archer(5), system: { abilities: { str: { value: 24, mod: 7 } } } }), 0, "Fuerza 24 sigue librando de Difícil de manejar"); assert.equal(held("heavy-crossbow", { ...archer(5), system: { abilities: { str: { value: 24, mod: 7 }, dex: { mod: 4 } } } }), 1, "pero no de Recarga");
const shot = (id, a) => { const it = make(id); it.actor = it.parent = a; const c = { subject: { id: "a", item: it, actor: a, activation: { type: "action" }, damage: { includeBase: true }, ability: "dex" }, attackMode: "twoHanded", rolls: [{ base: true, parts: ["1d10", "@mod"], data: { mod: 4 }, options: { properties: [] } }] }; onPreDamage(c); return c.rolls[0]; };
assert.deepEqual(shot("heavy-crossbow", archer(5)).parts, ["1d10", "@mod", "1d10", "1 * @mod"]); assert.match(JSON.stringify(shot("heavy-crossbow", archer(5)).options), /Un solo disparo por acción/); assert.deepEqual(shot("heavy-crossbow", archer(4)).parts, ["1d10", "@mod"]);
assert.match(propTooltip("lod"), /Experto en ballestas/);

/* ---------- Acelerar: su acción es de un solo ataque ---------- */
{
  const { trackTurnShots } = await import("../scripts/engine/damage.mjs");
  const play = (a, shots, turn = 0) => {
    game.combat = { id: "c", started: true, round: 1, turn, combatant: { actor: a } };
    return shots.map(([id, type = "action", mode = "twoHanded"]) => { const item = make(id), subject = { item, actor: a, activation: { type } }; trackTurnShots([{ options: { attackMode: mode } }], { subject }); return heldBackAttacks(item, mode, subject, a); });
  };
  const hasted = (o = {}) => ({ ...archer(5), uuid: `Actor.${Math.random()}`, effects: [{ name: "Hastened", ...o }] }), hc = ["heavy-crossbow"], lb = ["longbow"];
  assert.deepEqual(play(hasted(), [hc, hc]), [1, 0], "el segundo es el de Acelerar");
  assert.deepEqual(play(hasted(), [hc, hc, hc]), [1, 0, 1], "con Oleada de acción, el tercero vuelve a sumar");
  assert.deepEqual(play(hasted(), [lb, lb, hc]), [0, 0, 0], "tras atacar con otra arma, también");
  assert.deepEqual(play(hasted(), [["hand-crossbow", "bonus"], hc]), [0, 1], "una acción adicional antes no cuenta");
  assert.deepEqual(play({ ...archer(5), uuid: "Actor.sin" }, [hc, hc]), [1, 1], "sin Acelerar son dos acciones de Atacar");
  assert.deepEqual(play(hasted({ disabled: true }), [hc, hc]), [1, 1]);
  assert.deepEqual(play(hasted({ name: "Acelerar" }), [hc, hc]), [1, 0]);
  assert.deepEqual(play(hasted({ name: "Longstrider" }), [hc, hc]), [1, 1]);
  const a = hasted(); play(a, [hc, hc]); assert.deepEqual(play(a, [hc, hc], 1), [1, 0], "cada turno empieza de cero");
  game.combat = null;
}

/* ---------- los números ---------- */
const dpr = (e, [mod, pb, ac, att]) => {
  const has = (p) => e.props.has(p), v = e.values ?? {}, one = (e.damage.die + 1) / 2, heavy = e.id === "heavy-draw-bow";
  let die = (e.damage.number ?? 1) * one, flat = mod, hit = pb + mod, n = att, extra = 0;
  if (has("aaStrongDraw")) flat += 2; if (heavy) { flat += 2; hit += 2; } if (has("aaAiming")) hit++; if (has("aaCumbersome")) hit--;
  if (has("aaSteady")) { const [, a, b] = String(v.aaSteady).match(/(\d+)d(\d+)/); die = a * (Number(b) + 1) / 2; }
  if (has("lod") || heavy) { n = 1; extra = has("aaDoubleDecked") ? 0 : att - 1; }
  if (has("aaDoubleDecked")) { n *= 2; hit -= 2; }
  const shots = n + (has("aaRepeater") ? 1 : 0), p = Math.min(.95, (21 + hit - ac) / 20);
  let out = shots * p * (die + flat + extra * (one + mod));
  if (has("aaReload")) out *= (Number(v.aaCapacity) || 3) / ((Number(v.aaCapacity) || 3) + 1);
  if (has("aaMagazine") && has("aaRepeater")) { const t = Math.max(1, (Number(v.aaMagazine) || 6) / shots); out *= t / (t + .5); }
  return out + (has("aaCompositeDraw") ? p * 2 : 0);
};
const LEVELS = { 4: [4, 2, 14, 1], 5: [4, 3, 15, 2], 11: [5, 4, 17, 3] };
const list = CATALOG.filter(e => e.kind === "weapon" && /R$/.test(e.category) && !isMagicItem(e) && e.damage).map(applyTacticalRebalance).filter(e => e.props.has("amm") && !["aaBlackpowder", "aaMisfire", "aaScatter"].some(p => e.props.has(p)));
assert.ok(list.length > 50);
const longbow = list.find(e => e.id === "longbow"), bow = Object.fromEntries(Object.entries(LEVELS).map(([l, x]) => [l, dpr(longbow, x)]));
for (const e of list) {
  const r = (l) => dpr(e, LEVELS[l]) / bow[l], top = e.category.startsWith("exotic") || e.category.startsWith("advanced") ? 1.6 : 1.4;
  for (const l of [5, 11]) assert.ok(r(l) <= top, `${e.id}, nivel ${l}: ${r(l).toFixed(2)} veces el arco largo`);
  if (e.props.has("lod") && e.props.has("two") && !e.props.has("aaDoubleDecked")) for (const l of [5, 11]) assert.ok(r(l) >= .85, `${e.id}, nivel ${l}: se queda en ${r(l).toFixed(2)}`);
}
/* ---------- las que ya estaban ---------- */
{
  const old = (id, props, base) => { const it = { type: "weapon", system: { properties: new Set(props), activities: {}, damage: { base } }, effects: [], flags: { "armas-ampliadas": { id } }, log: [] }; it.update = async (u) => { it.log.push(u); if (u["system.properties"]) it.system.properties = new Set(u["system.properties"]); if (u["system.damage.base.denomination"]) it.system.damage.base.denomination = u["system.damage.base.denomination"]; for (const [k, v] of Object.entries(u)) { const m = k.match(/^system\.activities\.(\w+)$/); if (m) it.system.activities[m[1]] = v; } }; it.createEmbeddedDocuments = async () => {}; return it; };
  const chu = old("chu-ko-nu", ["amm", "two", "aaCapacity", "aaReload"], { number: 1, denomination: 8 }), wind = old("windlass-crossbow", ["amm", "two", "lod"], { number: 2, denomination: 6 }), forged = old("windlass-crossbow", ["amm", "two", "lod"], { number: 2, denomination: 10 }), atl = old("atlatl", ["amm", "aaStrongDraw"], { number: 1, denomination: 8 });
  game.items = [chu, wind, forged, atl]; game.actors = [];
  await migrateBows();
  assert.ok(chu.system.properties.has("aaRepeater") && chu.system.activities.aaRepeater000000); assert.equal(wind.system.damage.base.denomination, 8); assert.equal(forged.log.length, 0); assert.equal(atl.log.length, 0, "a nadie se le quita nada");
  const n = chu.log.length; await migrateBows(); assert.equal(chu.log.length, n);
}
console.log("BOWS_OK", list.length);
