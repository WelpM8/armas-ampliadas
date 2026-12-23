import process from "node:process";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SUITES = [
  "static.test.mjs",
  "nybor-properties.test.mjs",
  "forge-hud.test.mjs",
  "loot-merchants.test.mjs",
  "systems-extra.test.mjs",
  "fimr.test.mjs",
  "locked-loaded.test.mjs",
  "motr.test.mjs",
  "alcohol-drugs.test.mjs",
  "fixes-poisons-brands.test.mjs",
  "fixes-1-57-1.test.mjs",
  "commissions.test.mjs",
  "commissions-ui.test.mjs", "shop-forge-loot.test.mjs", "chult-caches.test.mjs", "packs-sync.test.mjs",
  "hands.test.mjs",
  "apps-polish.test.mjs",
  "workbench.test.mjs",
  "hooks-dnd5e6.test.mjs",
  "srd-terms.test.mjs",
  "herbal-i18n.test.mjs",
  "hamund-en.test.mjs",
  "ad-flora-en.test.mjs",
  "ad-herbalism-en.test.mjs",
  "herbal-medicine-en.test.mjs",
  "medica-plantarum-en.test.mjs",
  "herb-text.test.mjs",
  "herbal-docs-en.test.mjs",
  "herbal-refresh.test.mjs",
  "hamund-app-en.test.mjs",
  "hamund-app-inspect.test.mjs",
  "herb-compendium-ids.test.mjs",
  "intox-card.test.mjs",
  "pfr-victim-effects.test.mjs",
  "effect-names-i18n.test.mjs",
  "herb-coatings.test.mjs",
  "weapon-coatings.test.mjs",
  "diagnostics.test.mjs",
  "packs-prebuilt.test.mjs",
  "update-notes.test.mjs",
  "improvised.test.mjs",
  "hud-polish.test.mjs",
  "hud-coatings.test.mjs",
  "chult-herb-bonus.test.mjs",
  "props-auto.test.mjs",
  "artillery.test.mjs",
  "upgrade-provenance.test.mjs",
  "sheet-props.test.mjs",
  "descriptions.test.mjs",
  "magic-items.test.mjs",
  "gunsmith.test.mjs",
  "gunpowder-codex.test.mjs",
  "faz-bindlestick.test.mjs",
  "expedition-rain.test.mjs",
  "deck-scrollbar.test.mjs",
  "nimble-execute.test.mjs",
  "damage-rebuild.test.mjs",
  "attack-sides.test.mjs",
  "improvised-fighting.test.mjs",
  "meatgrinder.test.mjs",
  "chult-integration.test.mjs",
  "tome-of-heroes.test.mjs",
  "amethyst-dragon.test.mjs", "herbolario-merge.test.mjs",
  "adhoe-integration-v27.test.mjs",
  "regressions-2-4.test.mjs", "herbolario-descriptions.test.mjs",
  "enchanted-ammo-descriptions.test.mjs", "tome-of-heroes-descriptions.test.mjs",
  "amethyst-dragon-descriptions.test.mjs", "attack-only-ammo.test.mjs", "loot-presets.test.mjs"
];

for (const file of SUITES) {
  execFileSync(process.execPath, [path.join(DIR, file)], { stdio: "inherit" });
}

console.log(`ALL ${SUITES.length} TEST SUITES PASSED`);
