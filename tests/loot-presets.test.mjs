import assert from "node:assert/strict";

globalThis.foundry = {
  utils: {
    escapeHTML: (s) => String(s ?? ""),
    deepClone: (o) => structuredClone(o),
    mergeObject: (a, b) => Object.assign({}, a, b),
    randomID: () => "testid12"
  }
};
globalThis.CONFIG = { DND5E: { weaponTypeMap: { simpleM: 'melee', martialM: 'melee', simpleR: 'ranged', martialR: 'ranged' } } };
globalThis.game = {
  i18n: { localize: (k) => k, format: (k) => k, has: () => true },
  modules: { get: () => null },
  settings: { get: () => false }
};

const loot = await import("../scripts/loot.mjs");

// Verify new themes exist
assert.ok(loot.LOOT_THEMES.includes("healing"), "healing theme missing");
assert.ok(loot.LOOT_THEMES.includes("blacksmith"), "blacksmith theme missing");

// Verify theme matchers work on representative entries
assert.equal(loot.lootThemeMatches({ source: "chult", chultKind: "remedy", es: "Tónico" }, "healing"), true);
assert.equal(loot.lootThemeMatches({ folder: "potions", es: "Poción curativa" }, "healing"), true);
assert.equal(loot.lootThemeMatches({ kind: "weapon", folder: "weapons", es: "Espada larga" }, "blacksmith"), true);
assert.equal(loot.lootThemeMatches({ folder: "materials", id: "mithral-ingot" }, "blacksmith"), true);

// Verify noDuplicates avoids repeats when pool is big enough
const minerals = await loot.generateLoot({
  tier: "t2", maxRarity: "veryRare", theme: "realms",
  equipmentCount: 0, materialsCount: 6, ammoCount: 0, herbsCount: 0, drugsCount: 0, consumablesCount: 0,
  includeCoins: false, noDuplicates: true
});
assert.equal(minerals.items.length, 6, "minerals should roll 6 items");
const names = minerals.items.map(x => x.itemData?.name ?? x.name);
assert.equal(new Set(names).size, 6, `expected 6 unique minerals, got: ${names.join(", ")}`);

// Verify blacksmith preset config rolls items
const smith = await loot.generateLoot({
  tier: "t2", maxRarity: "rare", theme: "blacksmith",
  equipmentCount: 2, equipmentScope: "weapon", materialsCount: 4, ammoCount: 1,
  herbsCount: 0, drugsCount: 0, consumablesCount: 1, noDuplicates: true
});
assert.equal(smith.items.length, 8, "blacksmith should roll 8 items");

console.log("loot-presets.test.mjs: ALL PASSED");
