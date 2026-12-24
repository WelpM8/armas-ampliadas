/**
 * Integración del pilar de Herbolario, Forrajeo y Botica (reglas de Hamund +
 * Medica Plantarum + Herbal Medicine + Amethyst Dragon) dentro de `armas-ampliadas` v2.0.0.
 *
 * Mantiene compatibilidad hacia atrás con `heridas-graves` y actores previos:
 * - Expone `globalThis.HerbolarioAlquimia`
 * - Lee tanto `flags["armas-ampliadas"]` como el legado `flags["herbolario-y-alquimia"]`
 */
import { LEGACY_HYA_ID, MODULE_ID, log, logError } from "./constants.mjs";
import { HT } from "./i18n.mjs";
import { getDCMod, getMpDCs, getPickDC, getRules, getToxicityBaseDC, isToxicityEnabled, isUnifiedForage, registerSettings } from "./settings.mjs";
import { itemDocs, itemFolders, syncItemsPack } from "./items-pack.mjs";
import { openManual, syncManualPack } from "./manual-pack.mjs";
import * as Hamund from "./hamund.mjs";
import * as MedicaPlantarum from "./medica-plantarum.mjs";
import { announceHerbUse, openHerbalism } from "./apps/hamund-app.mjs";
import { refreshHerbalItems } from "./refresh.mjs";
import { isAuthority } from "./socket.mjs";
import { openCoatingDialog } from "../engine/herb-coatings.mjs";
import { buildCatalogItem, catalogEntries } from "./aa-bridge.mjs";
import { AMETHYST_FLORA_BY_ID, AMETHYST_FLORA_HERBS } from "./data/amethyst-dragon-flora.mjs";
import { AD_HERB_ITEMS } from "./data/amethyst-dragon-herbalism.mjs";

export const herbolarioApi = Object.freeze({
  hamund: Hamund,
  medicaPlantarum: MedicaPlantarum,
  amethystFlora: AMETHYST_FLORA_HERBS,
  amethystFloraById: AMETHYST_FLORA_BY_ID,
  amethystHerbalism: AD_HERB_ITEMS,
  openHerbalism,
  refreshHerbalItems,
  openManual,
  getRules,
  getDCMod,
  getPickDC,
  getToxicityBaseDC,
  getMpDCs,
  isToxicityEnabled,
  isUnifiedForage,
  itemDocs,
  itemFolders,
  catalog: catalogEntries,
  chultCatalog: catalogEntries,
  buildCatalogItem
});

function readHerbFlags(doc) {
  const f = doc?.flags?.[MODULE_ID];
  return f?.hamundHerb || f?.herbalMed || f?.adId
    ? doc.flags[MODULE_ID]
    : (doc?.flags?.[LEGACY_HYA_ID] ?? null);
}

export function registerHerbolarioInit() {
  registerSettings();

  game.keybindings?.register?.(MODULE_ID, "openHerbalism", {
    name: "AA.Herbal.KeyOpen.Name",
    hint: "AA.Herbal.KeyOpen.Hint",
    editable: [{ key: "KeyB", modifiers: ["Shift"] }],
    onDown: () => { openHerbalism(); return true; }
  });

  // Compatibilidad directa con heridas-graves (clinic.mjs lee globalThis.HerbolarioAlquimia)
  globalThis.HerbolarioAlquimia = herbolarioApi;

  // Debe registrarse en `init` (no en `ready`), porque Foundry v14 construye los controles de escena antes de `ready`.
  Hooks.on("getSceneControlButtons", (controls) => {
    const tokenControls = controls?.tokens ?? controls?.token ?? (Array.isArray(controls) ? controls.find(c => c.name === "token") : null);
    if (!tokenControls?.tools) return;
    const tool = {
      name: "herbolario-y-alquimia",
      title: "AA.Herbal.ToolTitle",
      icon: "fa-solid fa-seedling",
      button: true,
      visible: true,
      order: Array.isArray(tokenControls.tools) ? 95 : Object.keys(tokenControls.tools).length,
      onChange: () => openHerbalism()
    };
    if (Array.isArray(tokenControls.tools)) {
      if (!tokenControls.tools.some(t => t.name === tool.name)) tokenControls.tools.push(tool);
    } else {
      tokenControls.tools[tool.name] = tool;
    }
  });
}

export function registerHerbolarioReady() {
  if (globalThis.game?.modules?.get?.(LEGACY_HYA_ID)?.active) {
    globalThis.ui?.notifications?.warn?.(HT("LegacyModuleWarn"));
  }
  globalThis.HerbolarioAlquimia = herbolarioApi;


  // Sin identificar no se usa: hacerlo diría qué es.
  Hooks.on("dnd5e.preUseActivity", (activity) => {
    const item = activity?.item;
    if (!Hamund.herbKind(item) || Hamund.isHerbIdentified(item)) return;
    ui.notifications?.warn(HT("IdentifyFirst"));
    return false;
  });
  // Identificada desde la ficha de dnd5e: que se le ponga también el nombre y el texto de verdad.
  Hooks.on("updateItem", (item, changes, _options, userId) => {
    if (userId !== globalThis.game?.user?.id || changes?.system?.identified !== true || item?.flags?.[MODULE_ID]?.identified !== false || !item.actor) return;
    Hamund.identifyHamundHerb(item.actor, item, { force: true }).catch(err => logError("error al revelar una hierba", err));
  });

  Hooks.on("dnd5e.postUseActivity", async (activity) => {
    try {
      const item = activity?.item;
      const actor = item?.actor;
      if (!item || !actor || !actor.isOwner) return;
      const f = readHerbFlags(item);
      if (f?.adId) return void await Hamund.relieveExhaustion(actor, item);
      if (!f?.hamundHerb && !f?.herbalMed) return;
      const res = await Hamund.handleSheetHerbUse(actor, item);
      await announceHerbUse(actor, res);
      if (res?.coating) await openCoatingDialog(actor, item);
    } catch (err) {
      logError("error al procesar uso de hierba", err);
    }
  });

  // El fin de una hierba lo ven todos los clientes: solo lo atiende quien lo borró o apagó (si no, el cansancio de después se
  // ponía una vez por cada dueño conectado).
  const onHerbEnd = (effect, userId) => {
    try {
      if (userId !== globalThis.game?.user?.id) return;
      const actor = effect?.parent;
      if (actor?.isOwner && effect?.flags?.[MODULE_ID]?.hamundPoisoned) return void actor.unsetFlag?.(MODULE_ID, "hamundPoisonBaseDC");
      if (actor?.isOwner && (effect?.flags?.[MODULE_ID]?.adEffect || effect?.flags?.[MODULE_ID]?.hmLuckyCatOnEnd)) return void Hamund.handleEffectEnded(actor, effect).catch(err => logError("error al finalizar efecto de hierba", err));
      const herbId = effect?.flags?.[MODULE_ID]?.hamundEffect ?? effect?.flags?.[LEGACY_HYA_ID]?.hamundEffect;
      if (!actor || !actor.isOwner || !herbId) return;
      Hamund.handleEffectEnded(actor, effect).catch(err => logError("error al finalizar efecto de hierba", err));
      const stillHas = (actor.effects ?? []).some(e =>
        e.id !== effect.id && !e.disabled && (e.flags?.[MODULE_ID]?.hamundEffect ?? e.flags?.[LEGACY_HYA_ID]?.hamundEffect)
      );
      if (!stillHas && actor.getFlag?.(MODULE_ID, "hamundActive")?.id === herbId) {
        actor.unsetFlag?.(MODULE_ID, "hamundActive")?.catch?.(() => {});
      }
    } catch (err) {
      logError("error al finalizar efecto de hierba", err);
    }
  };
  Hooks.on("deleteActiveEffect", (effect, options, userId) => { if (!effect?.disabled && !options?.herbalRenew) onHerbEnd(effect, userId); });
  // El reloj del mundo: lo que ya ha durado lo suyo se quita (y con ello llega lo de después). Lo hace un solo DJ.
  Hooks.on("updateWorldTime", (worldTime) => {
    if (!isAuthority()) return;
    // Un respiro: si Foundry u otro módulo lo quitan antes, ya no está.
    setTimeout(async () => {
      for (const actor of globalThis.game?.actors ?? []) {
        const ids = Hamund.herbalExpired(actor, worldTime).map(e => e.id);
        if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids).catch(err => logError("error al caducar un efecto", err));
      }
    }, 250);
  });
  // Los efectos que caducan pueden apagarse en vez de borrarse.
  Hooks.on("updateActiveEffect", (effect, changed, _options, userId) => { if (changed?.disabled === true) onHerbEnd(effect, userId); });

  Hooks.on("dnd5e.restCompleted", (actor, data) => {
    try {
      if (data?.longRest && actor?.isOwner) Hamund.resetHamundLongRest(actor);
      else if (actor?.isOwner) Hamund.resetHerbIdentifyBudget(actor, "short");
    } catch (err) {
      logError("error al reiniciar toxicidad tras descanso largo", err);
    }
  });

  if (globalThis.game?.user?.isGM) {
    syncItemsPack().catch(err => logError("error sincronizando compendio herbolario", err));
    syncManualPack().catch(err => logError("error sincronizando manual herbolario", err));
  }
  log(`pilar de herbolario listo (${AMETHYST_FLORA_HERBS.length} flora Cap. 13 + ${AD_HERB_ITEMS.length} ítems AD)`);
}
