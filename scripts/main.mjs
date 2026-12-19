/**
 * Armas y Armaduras Ampliadas — punto de entrada.
 * Registra las propiedades y categorías en dnd5e, engancha el motor a las tiradas y llena los compendios.
 */
import { MODULE_ID } from "./constants.mjs";
import { isMeatgrinder, registerSettings } from "./settings.mjs";
import { initSocket } from "./socket.mjs";
import { labelAttackModes, registerProperties, registerTools } from "./registry.mjs";
import { registerPacks } from "./packs.mjs";
import { registerFirearms } from "./firearms.mjs";
import { registerAttack } from "./engine/attack.mjs";
import { registerDamage } from "./engine/damage.mjs";
import { registerOnHit } from "./engine/onhit.mjs";
import { registerTohDamage } from "./engine/damage.mjs";
import { registerCards } from "./engine/cards.mjs";
import { registerGuard } from "./engine/ac.mjs";
import { registerSpells } from "./engine/spells.mjs";
import { registerOils } from "./engine/oils.mjs";
import { registerPoisons } from "./engine/poisons.mjs";
import { registerManual } from "./manual.mjs";
import { registerIntoxication, setIntoxicationLevel, adjustIntoxication, recoverIntoxication } from "./engine/intoxication.mjs";
import { registerBaneBridge, syncWeaponBane } from "./bane-bridge.mjs";
import { registerHud, renderHud } from "./apps/hud.mjs";
import { registerGuns, reload, repair, llFixMalfunction, llHummingbirdReload, llUseHexBreaker } from "./engine/guns.mjs";
import { registerFireModes } from "./engine/firemodes.mjs";
import { registerArtillery } from "./engine/artillery.mjs";
import { registerGunsmith } from "./engine/gunsmith.mjs";
import { registerGunsmithApp } from "./apps/gunsmith-app.mjs";
import { registerImprovised } from "./improvised.mjs";
import { applyFirearmQuality } from "./upgrades.mjs";
import { registerAsinine } from "./engine/asinine.mjs";
import { registerCommissions } from "./commissions.mjs";
import { registerChultCaches } from "./chult-caches.mjs";
import { runMigrations, refreshImportedItems } from "./migrate.mjs";
import { UpdateApp, registerUpdateMenu } from "./apps/update-app.mjs";
import { ForgeApp, openForge, openForgeManual, registerForge } from "./apps/forge-app.mjs";
import { registerMerchantSockets } from "./merchants.mjs";
import { openMerchants, registerMerchantMenu } from "./apps/merchant-app.mjs";
import { openLoot, registerLootMenu } from "./apps/loot-app.mjs";
import { registerBadges } from "./badges.mjs";
import { applyFazBodyMaterial, applyMaterial } from "./materials.mjs";
import { buildFazFirearm } from "./data/faz-bindlestick.mjs";
import { buildFazFeat } from "./build.mjs";
import { applyBrand, removeBrand, inscribeLore, registerBrands } from "./brands.mjs";
import { enchant } from "./enchant.mjs";
import { syncPacks } from "./packs.mjs";
import { setWet } from "./engine/attack.mjs";
import { toggleGlow } from "./engine/cards.mjs";
import { herbolarioApi, registerHerbolarioInit, registerHerbolarioReady } from "./herbolario/register.mjs";

Hooks.once("init", () => {
  registerSettings();
  registerProperties();
  registerTools();
  registerPacks();
  registerFirearms();
  registerAttack();
  registerDamage();
  registerUpdateMenu();
  registerForge();
  registerBrands();
  registerMerchantMenu();
  registerLootMenu();
  registerBadges();
  registerGuns();
  registerFireModes();
  registerArtillery();
  registerGunsmith();
  registerGunsmithApp();
  registerImprovised();
  registerHerbolarioInit();
});

Hooks.once("i18nInit", labelAttackModes);

Hooks.once("ready", () => {
  initSocket();
  registerOnHit();
  registerTohDamage();
  registerCards();
  registerGuard();
  registerAsinine();
  registerSpells();
  registerOils();
  registerPoisons();
  registerIntoxication();
  registerManual();
  registerBaneBridge();
  registerMerchantSockets((m) => openForge(null, m), (id) => ForgeApp.refreshMerchant(id));
  globalThis.ArmasAmpliadas = { id: MODULE_ID, isMeatgrinder, openUpdate: () => new UpdateApp().render({ force: true }), openForge, openMerchants, openLoot, openManual: openForgeManual, enchant, applyMaterial, applyFazBodyMaterial, buildFazFeat, buildFazFirearm, applyBrand, removeBrand, inscribeLore, setWet, toggleGlow, syncPacks, syncWeaponBane, renderHud, reload, repair, applyFirearmQuality, llFixMalfunction, llHummingbirdReload, llUseHexBreaker, setIntoxicationLevel, adjustIntoxication, recoverIntoxication, refreshImportedItems, herbolario: herbolarioApi };
  const mod = game.modules?.get(MODULE_ID);
  if (mod) mod.api = globalThis.ArmasAmpliadas;
  registerHud();
  registerCommissions();
  registerChultCaches();
  registerHerbolarioReady();
  runMigrations().catch(err => console.error("armas-ampliadas | migración de iconos", err));
});
