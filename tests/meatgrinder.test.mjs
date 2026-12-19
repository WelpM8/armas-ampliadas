import assert from "node:assert/strict";
import { isMeatgrinder } from "../scripts/settings.mjs";
import { merchantPrice } from "../scripts/merchants.mjs";
import { repairDC } from "../scripts/engine/gunsmith.mjs";
import { expiredAddictions } from "../scripts/engine/intoxication.mjs";

const prevGame = globalThis.game;
const settings = new Map([
  ["meatgrinder", "off"],
  ["meatgrinderDrugs", true],
  ["meatgrinderGuns", true],
  ["meatgrinderMerchants", true]
]);
globalThis.game = {
  settings: { get: (_m, k) => settings.get(k) },
  modules: new Map([["expedicion-chult", { active: true, api: { isMeatgrinder: () => true } }]])
};

assert.equal(isMeatgrinder(), false);
assert.equal(merchantPrice(100, { priceMult: 1 }), 100);
assert.equal(repairDC({ system: { type: { value: "martialR" } } }), 15);

settings.set("meatgrinder", "on");
assert.equal(isMeatgrinder(), true);
assert.equal(merchantPrice(100, { priceMult: 1 }), 125);
assert.equal(repairDC({ system: { type: { value: "martialR" } } }), 17);

// Toggles independientes: apagar armas y mercaderes dejando solo drogas
settings.set("meatgrinderGuns", false);
settings.set("meatgrinderMerchants", false);
assert.equal(isMeatgrinder("drugs"), true);
assert.equal(isMeatgrinder("guns"), false);
assert.equal(isMeatgrinder("merchants"), false);
assert.equal(merchantPrice(100, { priceMult: 1 }), 100);
assert.equal(repairDC({ system: { type: { value: "martialR" } } }), 15);

const actor = {
  flags: {
    "armas-ampliadas": {
      intoxication: {
        addictions: {
          "dream-mist": { id: "dream-mist", addicted: true, dc: 14, satiationDays: 4, updatedAt: 0 }
        }
      }
    }
  }
};
assert.equal(expiredAddictions(actor, 2 * 86400).length, 1);
settings.set("meatgrinderDrugs", false);
assert.equal(expiredAddictions(actor, 2 * 86400).length, 0);

settings.set("meatgrinder", "auto");
settings.set("meatgrinderGuns", true);
assert.equal(isMeatgrinder("guns"), true, "Auto debe sincronizar con expedicion-chult");

globalThis.game = prevGame;
console.log("meatgrinder: OK");
