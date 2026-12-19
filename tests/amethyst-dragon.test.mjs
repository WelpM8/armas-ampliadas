import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(path.join(ROOT, "scripts", rel));

const { AD_PROPERTIES, AD_PROP_ICONS, AD_ARMOR, AMETHYST_ICONS } = await imp("data/amethyst-dragon.mjs");
const { PROPERTIES, PROP_ICONS } = await imp("data/properties.mjs");
const { CATALOG } = await imp("data/catalog.mjs");
const ARMOR = CATALOG.filter((e) => e.kind === "armor" || e.kind === "shield").map((e) => [e.id, e.en, e.es, e.armorType, e.price, e.ac, e.dex, e.str, e.stealth, e.dmg, [...(e.props ?? [])].join(", "), e.weight]);
const { ITEM_ICONS: ICONS } = await imp("data/icons.mjs");
const { materialOptions, materialCost, applyMaterial, removeMaterial } = await imp("materials.mjs");

// 1. No existing base armor removed
assert.ok(ARMOR.some((r) => r[0] === "leather"), "leather must remain");
assert.ok(ARMOR.some((r) => r[0] === "studded-leather"), "studded-leather must remain");
const hide = ARMOR.find((r) => r[0] === "hide");
assert.ok(hide && String(hide[10]).includes("aaColdWeather") || String(hide[10]).includes("cold-weather"), "hide must have cold-weather property");

// 2. All AD items & properties registered
assert.equal(AD_PROPERTIES.length, 6, "6 Amethyst Dragon properties");
assert.equal(AD_ARMOR.length, 8, "8 Amethyst Dragon armor/shield entries");
for (const p of AD_PROPERTIES) {
  assert.ok(PROPERTIES.some((x) => x.key === p.key), `missing property ${p.key}`);
  assert.ok(PROP_ICONS[p.key] && AD_PROP_ICONS[p.key], `missing icon for ${p.key}`);
}
for (const row of AD_ARMOR) {
  const id = row[0];
  assert.ok(ARMOR.some((r) => r[0] === id), `missing armor ${id} in catalog`);
  assert.ok(ICONS[id] && AMETHYST_ICONS[id], `missing icon for ${id}`);
}

// 3. Language coverage ES & EN
for (const lang of ["es", "en"]) {
  const { AA } = JSON.parse(fs.readFileSync(path.join(ROOT, "lang", `${lang}.json`), "utf8"));
  assert.ok(AA.Build.SourceAmethystDragon, `missing SourceAmethystDragon in ${lang}`);
  assert.ok(AA.Loot.Book.amethystDragon, `missing Loot.Book.amethystDragon in ${lang}`);
  for (const p of AD_PROPERTIES) {
    assert.ok(AA.Prop[p.key], `missing AA.Prop.${p.key} in ${lang}`);
    assert.ok(AA.PropDesc[p.key], `missing AA.PropDesc.${p.key} in ${lang}`);
  }
  for (const row of AD_ARMOR) {
    assert.ok(AA.ItemDesc[row[0]], `missing AA.ItemDesc.${row[0]} in ${lang}`);
  }
  assert.ok(AA.Material.masterforged && AA.MaterialDesc.masterforged && AA.Material.Err.masterforged, `missing masterforged strings in ${lang}`);
  assert.ok(AA.Material.woodenArmor && AA.MaterialDesc.woodenArmor, `missing woodenArmor strings in ${lang}`);
}

// 4. Masterforged & Wooden Armor material mechanics
globalThis.game = { i18n: { has: () => true, format: (k) => k, localize: (k) => k }, settings: { get: () => "es" } };
const makeArmor = (id, name, cat, price, weight, ac, str) => {
  const item = {
    type: "equipment",
    name,
    system: {
      identifier: id,
      type: { value: cat },
      price: { value: price, denomination: "gp" },
      weight: { value: weight },
      armor: { value: ac, dex: null },
      strength: str,
      properties: new Set()
    },
    flags: { "armas-ampliadas": { id } },
    async update(patch) {
      for (const [k, v] of Object.entries(patch)) {
        if (k === "name") this.name = v;
        else if (k === "system.properties") this.system.properties = new Set(v);
        else if (k === "system.price.value") this.system.price.value = v;
        else if (k === "system.weight.value") this.system.weight.value = v;
        else if (k === "system.armor.value") this.system.armor.value = v;
        else if (k === "system.strength") this.system.strength = v;
        else if (k.startsWith("flags.armas-ampliadas.")) {
          const fk = k.slice("flags.armas-ampliadas.".length);
          if (fk.startsWith("-=")) delete this.flags["armas-ampliadas"][fk.slice(2)];
          else this.flags["armas-ampliadas"][fk] = v;
        }
      }
      return this;
    }
  };
  return item;
};

const plate = makeArmor("plate", "Plate", "heavy", 1500, 65, 18, 15);
assert.ok(materialOptions(plate).includes("masterforged"), "plate should allow masterforged");
assert.ok(materialOptions(plate).includes("woodenArmor"), "plate should allow woodenArmor");
assert.equal(materialCost(plate, "masterforged"), 1500, "heavy masterforged costs 1500 gp");
await applyMaterial(plate, "masterforged");
assert.equal(plate.system.price.value, 3000, "plate price +1500");
assert.ok(plate.system.properties.has("aaMasterforged"), "plate has aaMasterforged");
assert.equal(plate.flags["armas-ampliadas"].masterforged, 3, "heavy masterforged stores DR 3");
assert.ok(!plate.system.properties.has("aaMasterwork"), "must not collide with weapon masterwork");

await removeMaterial(plate);
assert.ok(!plate.system.properties.has("aaMasterforged"), "masterforged removed cleanly");

await applyMaterial(plate, "woodenArmor");
assert.equal(plate.system.price.value, 750, "wooden plate half price");
assert.equal(plate.system.weight.value, 32.5, "wooden plate half weight");
assert.equal(plate.system.armor.value, 17, "wooden plate -1 AC");
assert.equal(plate.system.strength, null, "wooden plate removes Str req");
assert.ok(plate.system.properties.has("aaWoodenArmor"), "wooden plate has aaWoodenArmor");

await removeMaterial(plate);
assert.equal(plate.system.armor.value, 18, "wooden plate AC restored");
assert.equal(plate.system.price.value, 1500, "wooden plate price restored");
assert.equal(plate.system.strength, 15, "wooden plate Str restored");

// 5. All 198 Amethyst Dragon gear & materials items registered with icons + ES/EN descriptions
const { AMETHYST_GEAR, AMETHYST_GEAR_ICONS } = await imp("data/amethyst-dragon-gear.mjs");
const { GEAR } = await imp("data/gear.mjs");
assert.equal(AMETHYST_GEAR.length, 99, "99 combat/forge Amethyst Dragon entries kept in AA");
const esJson = JSON.parse(fs.readFileSync(path.join(ROOT, "lang", "es.json"), "utf8"));
const enJson = JSON.parse(fs.readFileSync(path.join(ROOT, "lang", "en.json"), "utf8"));
for (const item of AMETHYST_GEAR) {
  assert.ok(GEAR.some((g) => g.id === item.id), `missing gear ${item.id} in GEAR`);
  assert.ok(ICONS[item.id] && AMETHYST_GEAR_ICONS[item.id], `missing icon for ${item.id}`);
  assert.ok(esJson.AA.Gear[item.id], `missing ES desc for ${item.id}`);
  assert.ok(enJson.AA.Gear[item.id], `missing EN desc for ${item.id}`);
}

console.log("amethyst-dragon: all assertions passed (8 armor/shields, 6 props, 99 combat/forge gear & materials)");
