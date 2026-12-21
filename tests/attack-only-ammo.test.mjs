// 2.4.19: munición con bonificador solo al ataque (2.4.17–2.4.18). La migración debe corregir también las copias en
// virote (id «hasted-bolts», baseId «hasted-ammo»), no sólo las flechas; y no tocar lo que ya está bien.
import assert from "node:assert/strict";

globalThis.Hooks = { on() {}, once() {} };
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: {} } };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x), mergeObject: (a, b) => ({ ...a, ...b }), getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o), setProperty() {} } };

const M = "armas-ampliadas";
const mkItem = (flags, magicalBonus) => {
  const it = {
    flags: { [M]: flags }, system: { magicalBonus }, updates: [],
    async update(patch) { this.updates.push(patch); }
  };
  return it;
};
const arrow = mkItem({ id: "hasted-ammo" }, 2);
const bolt = mkItem({ id: "hasted-bolts", baseId: "hasted-ammo" }, 2);
const vampBolt = mkItem({ id: "vampiric-bolts", baseId: "vampiric-ammo" }, 1);
const fine = mkItem({ id: "hasted-ammo", attackOnlyBonus: 2 }, "");
const other = mkItem({ id: "acid-bulb" }, null);
globalThis.game = { items: [arrow, other], actors: [{ items: [bolt, vampBolt, fine] }], settings: { get: () => null }, i18n: { localize: (k) => k, format: (k) => k } };

const { migrateAttackOnlyAmmo } = await import("../scripts/migrate.mjs");
const n = await migrateAttackOnlyAmmo();

// 2.7.11: sin bonificador es "" (magicalBonus es un FormulaField: con null Foundry no lo cambia).
const want = (bonus) => ({ "system.magicalBonus": "", [`flags.${M}.attackOnlyBonus`]: bonus });
assert.deepEqual(arrow.updates, [want(2)], "flecha apresurada migrada");
assert.deepEqual(bolt.updates, [want(2)], "virote apresurado migrado (por baseId)");
assert.deepEqual(vampBolt.updates, [want(1)], "virote vampírico migrado (por baseId)");
assert.deepEqual(fine.updates, [], "lo ya migrado no se toca");
assert.deepEqual(other.updates, [], "otra munición no se toca");
assert.equal(n, 3);
// Con null (objetos viejos) tampoco se vuelve a tocar.
const old = mkItem({ id: "hasted-ammo", attackOnlyBonus: 2 }, null);
globalThis.game.items = [old]; globalThis.game.actors = [];
await migrateAttackOnlyAmmo();
assert.deepEqual(old.updates, []);
console.log("attack-only-ammo: OK");
