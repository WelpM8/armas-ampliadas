/**
 * Ventana «Creador de Loot» (sólo DJ).
 * Genera botín rápido para enemigos derrotados y encuentros: equipo de los compendios,
 * materiales de forja, consumibles, monedas y Marcas de Arma con Lore de los Reinos Olvidados.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { rarityPill } from "./ui.mjs";
import { wbPlaque, wbReplace } from "./workbench.mjs";
import { BRAND_MILESTONES } from "../data/brands.mjs";
import { RARITY_ORDER } from "../merchants.mjs";
import { chultCatalog } from "../chult-bridge.mjs";
import {
  LOOT_THEMES,
  LOOT_TIERS,
  addSpecificLootEntry,
  awardLootToActor,
  distributeLoot as giveLootToParty,
  formatCoins,
  generateLoot,
  addLootEntry,
  inspectLootEntry,
  lootTotalValueGp,
  partyMembers,
  rerollLootEntry,
  rollCoins,
  searchLootCatalog,
  sendLootToChat,
  splitCoinsToParty
} from "../loot.mjs";

const TIER_PRESETS = new Set(["minion", "boss", "hoard"]);
const PRESET_GROUPS = [
  { key: "tier", ids: ["minion", "boss", "hoard"] },
  { key: "specialty", ids: ["blacksmith", "mineralsOnly", "healingOnly", "herbsOnly", "drugsOnly", "chultSurvival"] },
  { key: "theme", ids: ["tavernBrawl", "alchemistStash", "gunpowderCache", "hunterPack", "relicVault", "herbalistSatchel", "chultExpedition", "undeadCrypt", "underdarkStash", "smugglerWeird"] }
];
const readCustomPresets = () => {
  try {
    const v = game.settings.get(MODULE_ID, "customLootPresets");
    return Array.isArray(v) ? v.filter(x => x && x.id && x.name && x.cfg) : [];
  } catch { return []; }
};
const writeCustomPresets = async (list) => {
  try { await game.settings.set(MODULE_ID, "customLootPresets", list); } catch { /* sin ajuste */ }
};
const MAX_LOOT_HISTORY = 10;
const readLootHistory = () => {
  try {
    const v = game.settings.get(MODULE_ID, "lootHistory");
    return Array.isArray(v) ? v.filter(x => x && x.id && x.loot && Array.isArray(x.loot.items)) : [];
  } catch { return []; }
};
const writeLootHistory = async (list) => {
  try { await game.settings.set(MODULE_ID, "lootHistory", list.slice(0, MAX_LOOT_HISTORY)); } catch { /* sin ajuste */ }
};
const LOOT_PRESETS = {
  minion: { tier: "t1", maxRarity: "uncommon", theme: "any", equipmentCount: 1, equipmentScope: "all", materialsCount: 0, ammoCount: 1, herbsCount: 0, drugsCount: 0, consumablesCount: 1, includeCoins: true, coinMult: 1, includeMaterials: false, includeBrands: true, brandChance: 0.25, brandMaxMilestone: 1 },
  boss: { tier: "t2", maxRarity: "rare", theme: "any", equipmentCount: 2, equipmentScope: "weapon", materialsCount: 2, ammoCount: 1, herbsCount: 1, drugsCount: 1, consumablesCount: 1, includeCoins: true, coinMult: 1.5, includeMaterials: true, includeBrands: true, brandChance: 0.6, brandMaxMilestone: 5 },
  hoard: { tier: "t4", maxRarity: "legendary", theme: "any", equipmentCount: 3, equipmentScope: "all", materialsCount: 3, ammoCount: 2, herbsCount: 2, drugsCount: 1, consumablesCount: 2, includeCoins: true, coinMult: 2, includeMaterials: true, includeBrands: true, brandChance: 0.8, brandMaxMilestone: 17 },
  tavernBrawl: { tier: "t1", maxRarity: "uncommon", theme: "tavern", equipmentCount: 1, equipmentScope: "weapon", materialsCount: 0, ammoCount: 0, herbsCount: 0, drugsCount: 3, consumablesCount: 1, includeCoins: true, coinMult: 0.75, includeMaterials: false, includeBrands: false, brandChance: 0, brandMaxMilestone: 1 },
  alchemistStash: { tier: "t2", maxRarity: "rare", theme: "alchemist", equipmentCount: 0, equipmentScope: "all", materialsCount: 2, ammoCount: 0, herbsCount: 2, drugsCount: 2, consumablesCount: 2, includeCoins: true, coinMult: 1, includeMaterials: false, includeBrands: false, brandChance: 0, brandMaxMilestone: 1 },
  gunpowderCache: { tier: "t2", maxRarity: "rare", theme: "gunpowder", equipmentCount: 2, equipmentScope: "weapon", materialsCount: 1, ammoCount: 3, herbsCount: 0, drugsCount: 0, consumablesCount: 1, includeCoins: true, coinMult: 1, includeMaterials: false, includeBrands: true, brandChance: 0.35, brandMaxMilestone: 5 },
  hunterPack: { tier: "t2", maxRarity: "rare", theme: "monsterHunter", equipmentCount: 1, equipmentScope: "all", materialsCount: 2, ammoCount: 2, herbsCount: 1, drugsCount: 0, consumablesCount: 2, includeCoins: true, coinMult: 1, includeMaterials: true, includeBrands: true, brandChance: 0.4, brandMaxMilestone: 5 },
  relicVault: { tier: "t3", maxRarity: "veryRare", theme: "realms", equipmentCount: 2, equipmentScope: "wondrous", materialsCount: 3, ammoCount: 1, herbsCount: 0, drugsCount: 0, consumablesCount: 1, includeCoins: true, coinMult: 2, includeMaterials: true, includeBrands: true, brandChance: 0.5, brandMaxMilestone: 11 },
  herbalistSatchel: { tier: "t1", maxRarity: "rare", theme: "herbalist", equipmentCount: 0, equipmentScope: "all", materialsCount: 1, ammoCount: 0, herbsCount: 4, drugsCount: 1, consumablesCount: 1, includeCoins: true, coinMult: 0.75, includeMaterials: false, includeBrands: false, brandChance: 0, brandMaxMilestone: 1 },
  chultExpedition: { tier: "t2", maxRarity: "rare", theme: "chult", equipmentCount: 1, equipmentScope: "all", materialsCount: 1, ammoCount: 1, herbsCount: 2, drugsCount: 1, consumablesCount: 1, includeCoins: true, coinMult: 1, includeMaterials: true, includeBrands: true, brandChance: 0.35, brandMaxMilestone: 5 },
  chultSurvival: { tier: "t2", maxRarity: "rare", theme: "chult", equipmentCount: 1, equipmentScope: "armor", materialsCount: 1, ammoCount: 1, herbsCount: 4, drugsCount: 0, consumablesCount: 2, includeCoins: false, coinMult: 0, includeMaterials: true, includeBrands: false, brandChance: 0, brandMaxMilestone: 1 },
  blacksmith: { tier: "t2", maxRarity: "rare", theme: "blacksmith", equipmentCount: 2, equipmentScope: "weapon", materialsCount: 4, ammoCount: 1, herbsCount: 0, drugsCount: 0, consumablesCount: 1, includeCoins: true, coinMult: 1, includeMaterials: true, includeBrands: true, brandChance: 0.3, brandMaxMilestone: 5 },
  mineralsOnly: { tier: "t2", maxRarity: "veryRare", theme: "realms", equipmentCount: 0, equipmentScope: "all", materialsCount: 6, ammoCount: 0, herbsCount: 0, drugsCount: 0, consumablesCount: 0, includeCoins: false, coinMult: 0, includeMaterials: false, includeBrands: false, brandChance: 0, brandMaxMilestone: 1 },
  drugsOnly: { tier: "t1", maxRarity: "rare", theme: "tavern", equipmentCount: 0, equipmentScope: "all", materialsCount: 0, ammoCount: 0, herbsCount: 0, drugsCount: 5, consumablesCount: 0, includeCoins: false, coinMult: 0, includeMaterials: false, includeBrands: false, brandChance: 0, brandMaxMilestone: 1 },
  healingOnly: { tier: "t2", maxRarity: "rare", theme: "healing", equipmentCount: 0, equipmentScope: "all", materialsCount: 0, ammoCount: 0, herbsCount: 2, drugsCount: 0, consumablesCount: 4, includeCoins: false, coinMult: 0, includeMaterials: false, includeBrands: false, brandChance: 0, brandMaxMilestone: 1 },
  herbsOnly: { tier: "t2", maxRarity: "rare", theme: "herbalist", equipmentCount: 0, equipmentScope: "all", materialsCount: 0, ammoCount: 0, herbsCount: 6, drugsCount: 0, consumablesCount: 0, includeCoins: false, coinMult: 0, includeMaterials: false, includeBrands: false, brandChance: 0, brandMaxMilestone: 1 },
  smugglerWeird: { tier: "t3", maxRarity: "veryRare", theme: "any", equipmentCount: 1, equipmentScope: "all", materialsCount: 2, ammoCount: 2, herbsCount: 2, drugsCount: 2, consumablesCount: 2, includeCoins: true, coinMult: 1.5, includeMaterials: true, includeBrands: true, brandChance: 0.45, brandMaxMilestone: 11 },
  undeadCrypt: { tier: "t2", maxRarity: "rare", theme: "undead", equipmentCount: 1, equipmentScope: "all", materialsCount: 2, ammoCount: 1, herbsCount: 1, drugsCount: 0, consumablesCount: 2, includeCoins: true, coinMult: 1.25, includeMaterials: true, includeBrands: true, brandChance: 0.4, brandMaxMilestone: 5 },
  underdarkStash: { tier: "t3", maxRarity: "veryRare", theme: "underdark", equipmentCount: 1, equipmentScope: "all", materialsCount: 2, ammoCount: 1, herbsCount: 1, drugsCount: 2, consumablesCount: 1, includeCoins: true, coinMult: 1.25, includeMaterials: true, includeBrands: true, brandChance: 0.45, brandMaxMilestone: 11 }
};

const { ApplicationV2 } = foundry.applications.api;
const evStop = (ev) => { try { ev?.preventDefault?.(); ev?.stopPropagation?.(); } catch { /* noop */ } };
const opt = (v, l, sel) => `<option value="${esc(v)}"${String(v) === String(sel) ? " selected" : ""}>${esc(l)}</option>`;
const field = (label, input) => `<div class="form-group"><label>${esc(label)}</label><div class="form-fields">${input}</div></div>`;
/** Campos que se recuerdan entre sesiones (el nombre del encuentro y el destinatario, no). */
const REMEMBERED = ["tier", "maxRarity", "equipmentCount", "equipmentScope", "materialsCount", "ammoCount", "herbsCount", "drugsCount", "consumablesCount", "includeCoins", "coinMult", "includeMaterials", "includeBrands", "noDuplicates", "brandChance", "brandMaxMilestone", "theme", "scale"];
function savedLootConfig() {
  try {
    const v = game.settings.get(MODULE_ID, "lootConfig");
    if (!v || typeof v !== "object") return {};
    return Object.fromEntries(Object.entries(v).filter(([k]) => REMEMBERED.includes(k)));
  } catch { return {}; }
}

export class LootCreatorApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-loot",
    classes: ["armas-ampliadas", "aa-loot-app", "aa-wb-app"],
    tag: "form",
    window: { title: "AA.Loot.Title", icon: "fa-solid fa-treasure-chest", resizable: true },
    position: { width: 860, height: 720 },
    actions: {
      filterCat: function (_ev, target) { this.catFilter = target?.dataset?.cat || "all"; this.render(); },
      filterRarity: function (_ev, target) { this.rarityFilter = target?.dataset?.rarity || "all"; this.render(); },
      filterBook: function (_ev, target) { this.bookFilter = target?.dataset?.book || "all"; this.render(); },
      resetLootFilters: function () { this.catFilter = "all"; this.rarityFilter = "all"; this.bookFilter = "all"; this.render(); },
      rollLoot: function () { this.doGenerate(); },
      rerollCoins: async function () {
        if (!this.loot) await this.doGenerate(false);
        this.loot.coins = rollCoins(this.cfg.tier, (Number(this.cfg.coinMult) || 1) * (Number(this.cfg.scale) || 1));
        this.render();
      },
      splitCoins: async function () {
        try {
          if (!this.loot) return;
          const res = await splitCoinsToParty(this.loot);
          if (!res.count) ui.notifications?.warn?.(loc("Loot.SplitCoinsNoParty"));
          else if (res.eachGp <= 0) ui.notifications?.warn?.(loc("Loot.SplitCoinsTooSmall"));
          else ui.notifications?.info?.(loc("Loot.SplitCoinsDone", { total: res.totalGp, count: res.count, each: res.eachGp }));
        } catch (err) { ui.notifications?.error?.(err.message); }
        this.render();
      },
      saveCustomPreset: async function () {
        if (!game.user?.isGM) return;
        const name = await foundry.applications.api.DialogV2.prompt({
          window: { title: loc("Loot.CustomPresetSaveTitle"), icon: "fa-solid fa-bookmark" },
          content: `<div class="form-group"><label>${esc(loc("Loot.CustomPresetName"))}</label><div class="form-fields"><input type="text" name="presetName" maxlength="40" placeholder="${esc(loc("Loot.CustomPresetPlaceholder"))}" autofocus></div></div>`,
          ok: { label: loc("Loot.CustomPresetSave"), icon: "fa-solid fa-check", callback: (_e, btn) => btn.form?.elements?.presetName?.value?.trim() || "" },
          rejectClose: false
        });
        if (!name) return;
        const list = readCustomPresets();
        const id = foundry?.utils?.randomID?.(8) ?? `cp${Date.now().toString(36)}`;
        const cfgSnap = Object.fromEntries(REMEMBERED.map(k => [k, this.cfg[k]]));
        list.push({ id, name: name.slice(0, 40), cfg: cfgSnap });
        await writeCustomPresets(list);
        this.activePreset = `custom:${id}`;
        this.render();
      },
      applyCustomPreset: function (_ev, target) {
        const id = target?.dataset?.id;
        const p = readCustomPresets().find(x => x.id === id);
        if (!p) return;
        this.activePreset = `custom:${id}`;
        this.cfg = { ...this.cfg, ...p.cfg };
        this._saveCfg();
        this.doGenerate();
      },
      renameCustomPreset: async function (_ev, target) {
        evStop(_ev);
        if (!game.user?.isGM) return;
        const id = target?.dataset?.id;
        const list = readCustomPresets();
        const item = list.find(x => x.id === id);
        if (!item) return;
        const name = await foundry.applications.api.DialogV2.prompt({
          window: { title: loc("Loot.CustomPresetRenameTitle"), icon: "fa-solid fa-pen" },
          content: `<div class="form-group"><label>${esc(loc("Loot.CustomPresetName"))}</label><div class="form-fields"><input type="text" name="presetName" maxlength="40" value="${esc(item.name)}" autofocus></div></div>`,
          ok: { label: loc("Loot.CustomPresetSave"), icon: "fa-solid fa-check", callback: (_e, btn) => btn.form?.elements?.presetName?.value?.trim() || "" },
          rejectClose: false
        });
        if (!name) return;
        item.name = name.slice(0, 40);
        await writeCustomPresets(list);
        this.render();
      },
      exportCustomPresets: async function () {
        const list = readCustomPresets();
        const jsonText = JSON.stringify(list, null, 2);
        try { await navigator.clipboard?.writeText?.(jsonText); ui.notifications?.info?.(loc("Loot.CustomPresetExported", { n: list.length })); } catch { /* fallback dialog */ }
        await foundry.applications.api.DialogV2.prompt({
          window: { title: loc("Loot.CustomPresetExport"), icon: "fa-solid fa-file-export" },
          content: `<p>${esc(loc("Loot.CustomPresetExportHint"))}</p><textarea rows="10" style="width:100%;font-family:monospace;font-size:11px;" readonly>${esc(jsonText)}</textarea>`,
          ok: { label: "OK", icon: "fa-solid fa-check" },
          rejectClose: false
        });
      },
      importCustomPresets: async function () {
        if (!game.user?.isGM) return;
        const raw = await foundry.applications.api.DialogV2.prompt({
          window: { title: loc("Loot.CustomPresetImport"), icon: "fa-solid fa-file-import" },
          content: `<p>${esc(loc("Loot.CustomPresetImportHint"))}</p><textarea name="json" rows="10" style="width:100%;font-family:monospace;font-size:11px;" placeholder="[{ &quot;name&quot;: &quot;...&quot;, &quot;cfg&quot;: { ... } }]"></textarea>`,
          ok: { label: loc("Loot.CustomPresetImport"), icon: "fa-solid fa-check", callback: (_e, btn) => btn.form?.elements?.json?.value?.trim() || "" },
          rejectClose: false
        });
        if (!raw) return;
        try {
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) throw new Error("JSON array expected");
          const current = readCustomPresets();
          let added = 0;
          for (const entry of parsed) {
            if (!entry?.name || typeof entry.cfg !== "object" || !entry.cfg) continue;
            const id = foundry?.utils?.randomID?.(8) ?? `cp${Date.now().toString(36)}${added}`;
            const cfgSnap = Object.fromEntries(REMEMBERED.filter(k => k in entry.cfg).map(k => [k, entry.cfg[k]]));
            current.push({ id, name: String(entry.name).slice(0, 40), cfg: cfgSnap });
            added++;
          }
          await writeCustomPresets(current);
          ui.notifications?.info?.(loc("Loot.CustomPresetImported", { n: added }));
          this.render();
        } catch (err) {
          ui.notifications?.error?.(loc("Loot.CustomPresetImportErr", { msg: err?.message ?? String(err) }));
        }
      },
      restoreHistory: function (_ev, target) {
        const id = target?.dataset?.id;
        const entry = readLootHistory().find(x => x.id === id);
        if (!entry?.loot) return;
        this.loot = JSON.parse(JSON.stringify(entry.loot));
        this.assign = {};
        this.inspectUid = null;
        this.catFilter = "all"; this.rarityFilter = "all"; this.bookFilter = "all";
        this.render();
      },
      clearHistory: async function () {
        await writeLootHistory([]);
        this.render();
      },
      exportRollTable: async function () {
        if (!game.user?.isGM) return;
        if (!this.loot?.items?.length) { ui.notifications?.warn?.(loc("Loot.RollTableEmpty")); return; }
        const label = this.loot.sourceName || (this.activePreset && LOOT_PRESETS[this.activePreset] ? loc(`Loot.Preset.${this.activePreset}`) : loc("Loot.Title"));
        const name = `${loc("Loot.RollTablePrefix")}: ${label}`;
        const results = this.loot.items.map((x, idx) => ({
          type: "text",
          weight: 1,
          range: [idx + 1, idx + 1],
          name: `${x.itemData?.name ?? x.name}${(Number(x.quantity) || 1) > 1 ? ` ×${x.quantity}` : ""}`,
          img: x.itemData?.img ?? x.img ?? "icons/svg/chest.svg"
        }));
        try {
          const table = await RollTable.create({
            name,
            formula: `1d${results.length}`,
            replacement: true,
            displayRoll: true,
            results
          });
          ui.notifications?.info?.(loc("Loot.RollTableDone", { name: table?.name ?? name, n: results.length }));
          table?.sheet?.render?.({ force: true });
        } catch (err) {
          ui.notifications?.error?.(err?.message ?? String(err));
        }
      },
      deleteCustomPreset: async function (_ev, target) {
        evStop(_ev);
        if (!game.user?.isGM) return;
        const id = target?.dataset?.id;
        if (!id) return;
        const next = readCustomPresets().filter(x => x.id !== id);
        await writeCustomPresets(next);
        if (this.activePreset === `custom:${id}`) this.activePreset = null;
        this.render();
      },
      applyPreset: function (_ev, target) {
        const key = target?.dataset?.preset;
        const p = LOOT_PRESETS[key];
        if (!p) return;
        this.activePreset = key;
        const isTierPreset = TIER_PRESETS.has(key);
        const next = isTierPreset
          ? { ...this.cfg, ...p }
          : {
              ...this.cfg,
              ...p,
              tier: this.cfg.tier,
              maxRarity: this.cfg.maxRarity,
              brandMaxMilestone: LOOT_TIERS[this.cfg.tier]?.brandMilestone ?? this.cfg.brandMaxMilestone
            };
        this.cfg = next;
        this._saveCfg();
        this.doGenerate();
      },
      distributeLoot: async function () {
        try {
          if (!this.loot) return;
          const res = await giveLootToParty(this.loot, this.assign);
          for (const uid of Object.keys(this.assign)) if (!this.loot.items.some(x => x.uid === uid)) delete this.assign[uid];
          if (res.count) ui.notifications?.info?.(loc("Loot.DistributeDone", { n: res.count }));
          if (res.failed?.length) ui.notifications?.warn?.(loc("Loot.DistributeFailed", { names: res.failed.join(", ") }));
        } catch (err) { ui.notifications?.error?.(err.message); }
        this.render();
      },
      addExtra: async function (_ev, target) {
        if (!this.loot) await this.doGenerate(false);
        await addLootEntry(this.loot, target?.dataset?.cat ?? "equipment", this.cfg);
        this.render();
      },
      addSpecific: async function (_ev, target) {
        if (!this.loot) await this.doGenerate(false);
        const src = target?.dataset?.source;
        const id = target?.dataset?.id;
        if (src && id) await addSpecificLootEntry(this.loot, src, id, this.cfg);
        this.render();
      },
      inspectItem: function (_ev, target) {
        const uid = target?.dataset?.uid;
        this.inspectUid = this.inspectUid === uid ? null : uid;
        this.render();
      },
      clearLoot: function () {
        if (!this.loot) return;
        this.loot.items = [];
        this.assign = {};
        this.inspectUid = null;
        this.render();
      },
      incQty: function (_ev, target) {
        const entry = this.loot?.items?.find(x => x.uid === target?.dataset?.uid);
        if (!entry) return;
        entry.quantity = Math.min(99, (Number(entry.quantity) || 1) + 1);
        if (entry.itemData?.system) entry.itemData.system.quantity = entry.quantity;
        this.render();
      },
      decQty: function (_ev, target) {
        const entry = this.loot?.items?.find(x => x.uid === target?.dataset?.uid);
        if (!entry) return;
        entry.quantity = Math.max(1, (Number(entry.quantity) || 1) - 1);
        if (entry.itemData?.system) entry.itemData.system.quantity = entry.quantity;
        this.render();
      },
      rerollItem: async function (_ev, target) {
        const uid = target?.dataset?.uid;
        if (!this.loot || !uid) return;
        await rerollLootEntry(this.loot, uid, this.cfg);
        this.render();
      },
      removeItem: function (_ev, target) {
        const uid = target?.dataset?.uid;
        if (!this.loot || !uid) return;
        this.loot.items = this.loot.items.filter(x => x.uid !== uid);
        delete this.assign[uid];
        this.render();
      },
      sendChat: async function () {
        try {
          if (!this.loot) await this.doGenerate(false);
          await sendLootToChat(this.loot);
          ui.notifications?.info?.(loc("Loot.SentChat"));
        } catch (err) { ui.notifications?.error?.(err.message); }
      },
      awardActor: async function () {
        try {
          if (!this.loot) await this.doGenerate(false);
          const chars = (game.actors?.contents ?? [...(game.actors ?? [])]).filter(a => a.type === "character");
          const selActor = this.cfg.targetActorId ? game.actors?.get?.(this.cfg.targetActorId) : null;
          const actor = selActor ?? globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? chars[0] ?? game.user?.character ?? null;
          const res = await awardLootToActor(actor, this.loot);
          ui.notifications?.info?.(loc("Loot.Awarded", { name: res.actor.name, count: res.count }));
          // Entregado: se vacía para no darlo dos veces (queda en el historial).
          this.loot.items = []; this.loot.coins = { pp: 0, gp: 0, sp: 0, cp: 0 };
          this.assign = {}; this.inspectUid = null;
          this.render();
        } catch (err) { ui.notifications?.error?.(err.message); }
      }
    }
  };

  cfg = {
    sourceName: "",
    tier: "t2",
    maxRarity: "rare",
    equipmentCount: 1,
    equipmentScope: "all",
    materialsCount: 1,
    ammoCount: 1,
    herbsCount: 1,
    drugsCount: 1,
    consumablesCount: 1,
    includeCoins: true,
    coinMult: 1,
    includeMaterials: true,
    includeBrands: true,
    noDuplicates: true,
    brandChance: 0.4,
    brandMaxMilestone: 5,
    theme: "any",
    scale: 1
  };

  loot = null;
  addSearch = "";
  catFilter = "all";
  rarityFilter = "all";
  bookFilter = "all";
  /** uid del objeto → id del personaje que se lo lleva. */
  assign = {};
  moreOpen = false;

  constructor(options = {}) {
    super(options);
    this.cfg = { ...this.cfg, ...savedLootConfig() };
  }

  /** Lo apunta en el historial, para poder recuperarlo si se cierra la ventana sin repartirlo. */
  _remember(label) {
    if (!this.loot?.items?.length) return;
    const hist = readLootHistory();
    hist.unshift({ id: this.loot.id || `${Date.now()}`, ts: Date.now(), label, count: this.loot.items.length, totalGp: lootTotalValueGp(this.loot), loot: JSON.parse(JSON.stringify(this.loot)) });
    void writeLootHistory(hist);
  }

  _saveCfg() {
    const keep = Object.fromEntries(REMEMBERED.map(k => [k, this.cfg[k]]));
    try { Promise.resolve(game.settings.set(MODULE_ID, "lootConfig", keep)).catch(() => {}); } catch { /* sin ajuste registrado */ }
  }

  async doGenerate(render = true) {
    this.assign = {};
    this.catFilter = "all";
    this.rarityFilter = "all";
    this.bookFilter = "all";
    this.loot = await generateLoot(this.cfg);
    if (this.loot?.items?.length) {
      const label = this.loot.sourceName || (this.activePreset?.startsWith("custom:") ? (readCustomPresets().find(p => `custom:${p.id}` === this.activePreset)?.name ?? loc("Loot.Title")) : (this.activePreset && LOOT_PRESETS[this.activePreset] ? loc(`Loot.Preset.${this.activePreset}`) : loc(`Loot.Theme.${this.loot.theme}`)));
      this._remember(label);
    }
    if (render) this.render();
  }

  async _renderHTML() {
    if (!game.user?.isGM) return `<p class="aa-empty"><i class="fa-solid fa-lock" inert></i> ${esc(loc("Merchant.GmOnly"))}</p>`;
    const c = this.cfg;
    const tierOpts = Object.keys(LOOT_TIERS).map(k => opt(k, loc(`Loot.Tier.${k}`), c.tier)).join("");
    const themeOpts = LOOT_THEMES.map(k => opt(k, loc(`Loot.Theme.${k}`), c.theme)).join("");
    const scaleOpts = [1, 2, 3, 4].map(n => opt(String(n), `${n}×`, String(c.scale || 1))).join("");
    const rarityOpts = RARITY_ORDER.map(r => opt(r, loc(`Rarity.${r}`), c.maxRarity)).join("");
    const scopeOpts = ["all", "weapon", "armor", "wondrous"].map(s => opt(s, loc(`Loot.Scope.${s}`), c.equipmentScope)).join("");
    const mstoneOpts = BRAND_MILESTONES.map(m => opt(m, loc("Brand.Milestone", { level: m }), c.brandMaxMilestone)).join("");
    const chanceOpts = [
      opt("0.25", "25%", c.brandChance),
      opt("0.4", "40%", c.brandChance),
      opt("0.6", "60%", c.brandChance),
      opt("0.8", "80%", c.brandChance),
      opt("1", "100%", c.brandChance)
    ].join("");

    const configHTML = `<aside class="aa-wb-aside aa-forge-section">
      <div class="aa-wb-aside-block">
        <div class="aa-preset-head"><h4>${esc(loc("Loot.PresetsLabel"))}</h4><button type="button" class="aa-wb-chip aa-preset-save-btn" data-action="saveCustomPreset" data-tooltip="${esc(loc("Loot.CustomPresetSaveTitle"))}"><i class="fa-solid fa-plus" inert></i> ${esc(loc("Loot.CustomPresetSave"))}</button></div>
        ${PRESET_GROUPS.map(g => `<div class="aa-preset-group"><span class="aa-preset-group-label">${esc(loc(`Loot.PresetGroup.${g.key}`))}</span><div class="aa-wb-chips aa-preset-row">${g.ids.filter(k => LOOT_PRESETS[k]).map(k => {
          const tip = loc(TIER_PRESETS.has(k) ? "Loot.PresetTierTip" : "Loot.PresetThemeTip");
          return `<button type="button" class="aa-wb-chip${this.activePreset === k ? " is-active" : ""}" data-action="applyPreset" data-preset="${k}" data-kind="${TIER_PRESETS.has(k) ? "tier" : "theme"}" data-tooltip="${esc(tip)}">${esc(loc(`Loot.Preset.${k}`))}</button>`;
        }).join("")}</div></div>`).join("")}
        ${(() => {
          const custom = readCustomPresets();
          // Sin preajustes propios también se puede importar (en un mundo nuevo no hay ninguno).
          if (!custom.length && !game.user?.isGM) return "";
          const ioBtns = `<span class="aa-custom-preset-io"><button type="button" class="aa-custom-preset-del" data-action="importCustomPresets" data-tooltip="${esc(loc("Loot.CustomPresetImport"))}" aria-label="${esc(loc("Loot.CustomPresetImport"))}"><i class="fa-solid fa-file-import" inert></i></button>${custom.length ? `<button type="button" class="aa-custom-preset-del" data-action="exportCustomPresets" data-tooltip="${esc(loc("Loot.CustomPresetExport"))}" aria-label="${esc(loc("Loot.CustomPresetExport"))}"><i class="fa-solid fa-file-export" inert></i></button>` : ""}</span>`;
          return `<div class="aa-preset-group"><div class="aa-preset-head"><span class="aa-preset-group-label">${esc(loc("Loot.PresetGroup.custom"))}</span>${ioBtns}</div><div class="aa-wb-chips aa-preset-row">${custom.map(p => `<span class="aa-custom-preset-wrap"><button type="button" class="aa-wb-chip${this.activePreset === `custom:${p.id}` ? " is-active" : ""}" data-action="applyCustomPreset" data-id="${esc(p.id)}">${esc(p.name)}</button><button type="button" class="aa-custom-preset-del" data-action="renameCustomPreset" data-id="${esc(p.id)}" aria-label="${esc(loc("Loot.CustomPresetRenameTitle"))}" data-tooltip="${esc(loc("Loot.CustomPresetRenameTitle"))}"><i class="fa-solid fa-pen" inert></i></button><button type="button" class="aa-custom-preset-del" data-action="deleteCustomPreset" data-id="${esc(p.id)}" aria-label="${esc(loc("Loot.CustomPresetDelete"))}" data-tooltip="${esc(loc("Loot.CustomPresetDelete"))}">×</button></span>`).join("")}</div></div>`;
        })()}
      </div>
      <div class="aa-wb-aside-block is-form">
        <h4>${esc(loc("Loot.ConfigLegend"))}</h4>
      ${field(loc("Loot.SourceLabel"), `<input type="text" name="sourceName" value="${esc(c.sourceName)}" placeholder="${esc(loc("Loot.SourcePlaceholder"))}">`)}
      ${field(loc("Loot.TierLabel"), `<div class="aa-loot-pair"><select name="tier">${tierOpts}</select><select name="scale" data-tooltip="${esc(loc("Loot.ScaleLabel"))}" aria-label="${esc(loc("Loot.ScaleLabel"))}">${scaleOpts}</select></div>`)}
      ${field(loc("Loot.ThemeLabel"), `<select name="theme">${themeOpts}</select>`)}
      ${field(loc("Loot.RarityLabel"), `<select name="maxRarity">${rarityOpts}</select>`)}
      <details class="aa-loot-more"${this.moreOpen ? " open" : ""}>
        <summary><i class="fa-solid fa-sliders" inert></i> ${esc(loc("Loot.MoreOptions"))}</summary>
        ${field(loc("Loot.EquipmentCount"), `<div class="aa-loot-pair"><input type="number" name="equipmentCount" min="0" max="10" step="1" value="${c.equipmentCount}"><select name="equipmentScope">${scopeOpts}</select></div>`)}
        ${field(loc("Loot.MaterialsCount"), `<input type="number" name="materialsCount" min="0" max="10" step="1" value="${c.materialsCount}">`)}
        ${field(loc("Loot.AmmoCount"), `<input type="number" name="ammoCount" min="0" max="10" step="1" value="${c.ammoCount ?? 0}">`)}
        ${field(loc("Loot.HerbsCount"), `<input type="number" name="herbsCount" min="0" max="10" step="1" value="${c.herbsCount ?? 0}">`)}
        ${field(loc("Loot.DrugsCount"), `<input type="number" name="drugsCount" min="0" max="10" step="1" value="${c.drugsCount ?? 0}">`)}
        ${field(loc("Loot.ConsumablesCount"), `<input type="number" name="consumablesCount" min="0" max="10" step="1" value="${c.consumablesCount}">`)}
        <div class="aa-merchant-checks">
          <label class="aa-check"><input type="checkbox" name="includeCoins"${c.includeCoins ? " checked" : ""}> ${esc(loc("Loot.IncludeCoins"))}</label>
          <label class="aa-check"><input type="checkbox" name="includeMaterials"${c.includeMaterials ? " checked" : ""}> ${esc(loc("Loot.IncludeMaterials"))}</label>
          <label class="aa-check"><input type="checkbox" name="includeBrands"${c.includeBrands ? " checked" : ""}> ${esc(loc("Loot.IncludeBrands"))}</label>
          <label class="aa-check"><input type="checkbox" name="noDuplicates"${c.noDuplicates !== false ? " checked" : ""}> ${esc(loc("Loot.NoDuplicates"))}</label>
        </div>
        ${c.includeCoins ? field(loc("Loot.CoinMult"), `<input type="number" name="coinMult" min="0.25" max="10" step="0.25" value="${c.coinMult}">`) : ""}
        ${c.includeBrands ? field(loc("Loot.BrandSettings"), `<div class="aa-loot-pair"><select name="brandChance">${chanceOpts}</select><select name="brandMaxMilestone">${mstoneOpts}</select></div>`) : ""}
      </details>
      </div>
      <div class="aa-loot-roll-bar"><button type="button" class="wb-btn is-primary is-big aa-forge-cta aa-loot-roll" data-action="rollLoot"><i class="fa-solid fa-dice-d20" inert></i> ${esc(loc(this.loot ? "Loot.RerollBtn" : "Loot.RollBtn"))}</button></div>
      ${(() => {
        const hist = readLootHistory();
        if (!hist.length) return "";
        return `<details class="aa-loot-more aa-loot-history"><summary><i class="fa-solid fa-clock-rotate-left" inert></i> ${esc(loc("Loot.HistoryTitle", { n: hist.length }))}</summary><div class="aa-history-list">${hist.map(h => `<div class="aa-history-row"><button type="button" class="aa-history-btn" data-action="restoreHistory" data-id="${esc(h.id)}"><b>${esc(h.label)}</b> <span>(${h.count})</span></button></div>`).join("")}<button type="button" class="aa-wb-chip aa-history-clear" data-action="clearHistory">${esc(loc("Loot.HistoryClear"))}</button></div></details>`;
      })()}
    </aside>`;

    let resultHTML = "";
    let lootFoot = "";
    if (this.loot) {
      const coinsTxt = formatCoins(this.loot.coins);
      const catOf = (x) => {
        if (x.category === "herbs") return "herbs";
        if (x.category === "drugs" || x.book === "alcoholDrugs") return "drugs";
        if (x.category === "material" || x.itemData?.system?.type?.value === "material") return "material";
        if (x.category === "ammo" || (x.itemData?.type === "consumable" && x.itemData?.system?.type?.value === "ammo")) return "ammo";
        if (x.itemData?.type === "consumable" || x.category === "consumable") return "consumable";
        return "equipment";
      };
      const bookOf = (x) => {
        const b = x.book ?? x.itemData?.flags?.[MODULE_ID]?.book ?? "expanded";
        return ["materialsRealms", "alcoholDrugs", "lockedLoaded", "gunpowderCodex", "fazBindlestick", "gond", "grimHollow", "tomeOfHeroes", "amethystDragon", "fimr", "nybor", "hamund", "herbalMedicine", "medicaPlantarum", "expedicionChult"].includes(b) ? b : "other";
      };
      const visibleItems = this.loot.items.filter(x =>
        (this.catFilter === "all" || catOf(x) === this.catFilter)
        && (this.rarityFilter === "all" || (x.rarity || "common") === this.rarityFilter)
        && (this.bookFilter === "all" || bookOf(x) === this.bookFilter)
      );
      const hasFilter = this.catFilter !== "all" || this.rarityFilter !== "all" || this.bookFilter !== "all";
      const filterBar = (this.loot.items.length > 4 || hasFilter)
        ? `<div class="aa-loot-toolbar">${[["all", "Loot.FilterAll"], ["equipment", "Loot.FilterEquip"], ["material", "Loot.FilterMat"], ["consumable", "Loot.FilterCons"], ["herbs", "Loot.FilterHerbs"], ["drugs", "Loot.FilterDrugs"], ["ammo", "Loot.FilterAmmo"]].map(([k, lk]) => `<button type="button" class="aa-wb-chip aa-filter-chip${this.catFilter === k ? " is-on" : ""}" data-action="filterCat" data-cat="${k}" aria-pressed="${this.catFilter === k}">${esc(loc(lk))}</button>`).join("")}`
          + `<span class="aa-toolbar-sep" aria-hidden="true"></span>`
          + `<select name="lootRarity" aria-label="${esc(loc("Loot.RarityLabel"))}">${[["all", loc("Loot.RarityAll")], ...RARITY_ORDER.map(r => [r, loc(`Rarity.${r}`)])].map(([r, lbl]) => opt(r, lbl, this.rarityFilter)).join("")}</select>`
          + `<select name="lootBook" aria-label="${esc(loc("Loot.Book.all"))}">${[["all", "Loot.Book.all"], ["materialsRealms", "Loot.Book.materialsRealms"], ["alcoholDrugs", "Loot.Book.alcoholDrugs"], ["lockedLoaded", "Loot.Book.lockedLoaded"], ["gunpowderCodex", "Loot.Book.gunpowderCodex"], ["fazBindlestick", "Loot.Book.fazBindlestick"], ["gond", "Loot.Book.gond"], ["grimHollow", "Loot.Book.grimHollow"], ["tomeOfHeroes", "Loot.Book.tomeOfHeroes"], ["amethystDragon", "Loot.Book.amethystDragon"], ["fimr", "Loot.Book.fimr"], ["nybor", "Loot.Book.nybor"], ["hamund", "Loot.Book.hamund"], ["herbalMedicine", "Loot.Book.herbalMedicine"], ["medicaPlantarum", "Loot.Book.medicaPlantarum"], ["expedicionChult", "Loot.Book.expedicionChult"], ["other", "Loot.Book.other"]].map(([bk, lk]) => opt(bk, loc(lk), this.bookFilter)).join("")}</select>`
          + `</div>`
        : "";
      const party = partyMembers();
      const nAssigned = this.loot.items.filter(x => this.assign[x.uid] && party.some(p => p.id === this.assign[x.uid])).length;
      const rows = visibleItems.map(x => {
        const brandPills = (x.brands ?? []).map(b => `<span class="aa-forge-pill is-brand">${esc(loc("Brand.Pill", { name: loc(`Brand.Name.${b.key}`), level: b.level }))}</span>`).join("");
        const isOpen = this.inspectUid === x.uid;
        let detHtml = "";
        if (isOpen) {
          const det = inspectLootEntry(x);
          if (det) {
            const statChips = det.stats.map(s => `<span class="aa-forge-pill">${esc(s)}</span>`).join("");
            const propList = det.props.length
              ? `<ul class="aa-shop-prop-list">${det.props.map(pr => `<li>${pr.icon} <strong>${esc(pr.label)}</strong>${pr.rule ? ` — <span class="aa-muted">${esc(pr.rule)}</span>` : ""}</li>`).join("")}</ul>`
              : "";
            detHtml = `<div class="aa-shop-detail">${statChips ? `<div class="aa-forge-pills">${statChips}</div>` : ""}${propList}${det.description ? `<div class="aa-shop-detail-desc">${det.description}</div>` : ""}</div>`;
          }
        }
        const qtyN = Number(x.quantity) || 1;
        const meta = [
          x.lore ? `<span class="aa-wb-meta-text">${esc(x.lore)}</span>` : ""
        ].join("");
        const tags = `${brandPills}${x.source === "chult" ? `<span class="aa-wb-tag">${esc(loc(`ChultTag.${x.book || "expedicionChult"}`))}</span>` : ""}`;
        return `<div class="aa-shop-entry${isOpen ? " is-open" : ""}">
          <div class="aa-wb-row aa-loot-row r-${esc(x.rarity || "common")}">
            <span class="aa-wb-icon"><img src="${esc(x.img || "icons/svg/chest.svg")}" alt="" width="32" height="32" onerror="this.onerror=null;this.src='icons/svg/chest.svg'"></span>
            <div class="aa-shop-info">
              <div class="aa-wb-name aa-loot-card-title"><button type="button" class="aa-link-btn" data-action="inspectItem" data-uid="${esc(x.uid)}" aria-expanded="${isOpen}">${esc(x.name)}</button>${rarityPill(x.rarity)}</div>
              ${(meta || tags || party.length) ? `<div class="aa-wb-meta aa-loot-meta">${party.length ? `<label class="aa-loot-assign"><i class="fa-solid fa-hand-holding-hand" inert></i><select data-assign="${esc(x.uid)}" aria-label="${esc(`${loc("Loot.AssignTo")}: ${x.name}`)}" data-tooltip="${esc(loc("Loot.AssignTo"))}">${opt("", loc("Loot.AssignNone"), this.assign[x.uid] ?? "")}${party.map(p => opt(p.id, p.name, this.assign[x.uid] ?? "")).join("")}</select></label>` : ""}${tags}${meta}</div>` : ""}
            </div>
            <div class="aa-qty"><button type="button" data-action="decQty" data-uid="${esc(x.uid)}" data-tooltip="${esc(loc("Loot.DecQty"))}" aria-label="${esc(loc("Loot.DecQty"))}"${qtyN <= 1 ? " disabled" : ""}>−</button><span>${qtyN}</span><button type="button" data-action="incQty" data-uid="${esc(x.uid)}" data-tooltip="${esc(loc("Loot.IncQty"))}" aria-label="${esc(loc("Loot.IncQty"))}">+</button></div>
            <span class="aa-wb-price">${x.priceGp ? `${(x.priceGp * qtyN).toLocaleString(game.i18n.lang)} <small>${esc(loc("Coin.gp"))}</small>` : "—"}</span>
            <div class="aa-wb-acts">
              <button type="button" class="wb-btn is-icon" data-action="rerollItem" data-uid="${esc(x.uid)}" data-tooltip="${esc(loc("Loot.RerollItem"))}" aria-label="${esc(loc("Loot.RerollItem"))}"><i class="fa-solid fa-rotate" inert></i></button>
              <button type="button" class="wb-btn is-icon" data-action="removeItem" data-uid="${esc(x.uid)}" data-tooltip="${esc(loc("Loot.RemoveItem"))}" aria-label="${esc(loc("Loot.RemoveItem"))}"><i class="fa-solid fa-xmark" inert></i></button>
            </div>
          </div>
          ${detHtml}
        </div>`;
      }).join("");

      const subBits = [
        loc("Loot.ItemsCount", { n: this.loot.items.length }),
        this.loot.scale > 1 ? `${this.loot.scale}×` : "",
        this.loot.theme && this.loot.theme !== "any" ? loc(`Loot.Theme.${this.loot.theme}`) : ""
      ].filter(Boolean);
      const coinsNote = coinsTxt ? `<div class="aa-wb-note aa-loot-coins"><i class="fa-solid fa-coins" inert></i><span><strong>${esc(loc("Loot.CoinsLabel"))}:</strong> ${esc(coinsTxt)}</span><span class="aa-wb-spacer"></span><button type="button" class="wb-btn is-icon" data-action="splitCoins" data-tooltip="${esc(loc("Loot.SplitCoinsBtn"))}" aria-label="${esc(loc("Loot.SplitCoinsBtn"))}"><i class="fa-solid fa-people-arrows" inert></i></button><button type="button" class="wb-btn is-icon" data-action="rerollCoins" data-tooltip="${esc(loc("Loot.RerollCoins"))}" aria-label="${esc(loc("Loot.RerollCoins"))}"><i class="fa-solid fa-rotate" inert></i></button></div>` : "";
      const listHTML = rows
        ? `<div class="aa-wb-list aa-loot-list">${rows}</div>`
        : `<div class="aa-wb-empty"><i class="fa-solid fa-filter-circle-xmark" inert></i><p>${esc(loc("Loot.NoItems"))}</p>${(this.catFilter !== "all" || this.rarityFilter !== "all" || this.bookFilter !== "all") ? `<button type="button" class="wb-btn aa-filter-chip" data-action="resetLootFilters">${esc(loc("Loot.ResetFilters"))}</button>` : ""}</div>`;
      const addBtn = (cat, icon, key) => `<button type="button" class="aa-wb-chip" data-action="addExtra" data-cat="${cat}"><i class="fa-solid ${icon}" inert></i> ${esc(loc(key))}</button>`;
      const addHTML = `<div class="aa-wb-addbar aa-loot-add">
          <span class="aa-wb-addbar-label">${esc(loc("Loot.AddLabel"))}</span>
          ${addBtn("equipment", "fa-shield-halved", "Loot.AddEquip")}${addBtn("brandedWeapon", "fa-fire-flame-curved", "Loot.AddBranded")}${addBtn("material", "fa-gem", "Loot.AddMat")}${addBtn("consumable", "fa-flask", "Loot.AddCons")}${chultCatalog().length ? addBtn("herbs", "fa-leaf", "Loot.AddHerbs") : ""}${addBtn("drugs", "fa-wine-bottle", "Loot.AddDrugs")}${addBtn("ammo", "fa-bullseye", "Loot.AddAmmo")}
          <div class="aa-wb-search aa-loot-add-search"><i class="fa-solid fa-magnifying-glass" inert></i><input type="text" name="addSearch" value="${esc(this.addSearch)}" placeholder="${esc(loc("Loot.AddSearchPlaceholder"))}" aria-label="${esc(loc("Loot.AddSearchPlaceholder"))}"></div>
          ${this.addSearch.trim().length >= 2 ? `<div class="aa-wb-chips aa-loot-search-hits">${searchLootCatalog(this.addSearch, 8).map(h => `<button type="button" class="aa-wb-chip aa-filter-chip" data-action="addSpecific" data-source="${esc(h.source)}" data-id="${esc(h.id)}"><i class="fa-solid fa-plus" inert></i> ${esc(h.name)} <small class="aa-rarity aa-rarity-${esc(h.rarity)}">${esc(loc(`Rarity.${h.rarity}`))}</small></button>`).join("") || `<span class="aa-muted">${esc(loc("Loot.NoItems"))}</span>`}</div>` : ""}
        </div>`;
      resultHTML = `<div class="aa-wb-toolbar aa-loot-head"><div class="aa-wb-heading"><h3><i class="fa-solid fa-gem" inert></i> ${esc(loc("Loot.PreviewLegend"))}</h3><p>${esc(subBits.join(". "))}</p></div>${filterBar}</div>${coinsNote}${listHTML}${addHTML}`;
      const chars = (game.actors?.contents ?? [...(game.actors ?? [])]).filter(a => a.type === "character");
      const defActor = this.cfg.targetActorId || globalThis.canvas?.tokens?.controlled?.[0]?.actor?.id || chars[0]?.id || "";
      const actorSel = chars.length ? `<select name="targetActorId" aria-label="${esc(loc("Loot.AwardBtn"))}">${chars.map(a => opt(a.id, a.name, defActor)).join("")}</select>` : "";
      lootFoot = `<footer class="aa-wb-foot aa-loot-footer">
          <div class="aa-wb-foot-info aa-loot-total"><strong>${lootTotalValueGp(this.loot).toLocaleString(game.i18n.lang)} ${esc(loc("Coin.gp"))}</strong><span>${esc(loc("Loot.TotalValue"))}</span></div>
          ${this.loot.items.length ? `<button type="button" class="wb-btn is-icon is-big" data-action="exportRollTable" data-tooltip="${esc(loc("Loot.RollTableBtn"))}" aria-label="${esc(loc("Loot.RollTableBtn"))}"><i class="fa-solid fa-table-list" inert></i></button>` : ""}
          ${this.loot.items.length ? `<button type="button" class="wb-btn is-icon is-big" data-action="clearLoot" data-tooltip="${esc(loc("Loot.ClearAll"))}" aria-label="${esc(loc("Loot.ClearAll"))}"><i class="fa-solid fa-trash" inert></i></button>` : ""}
          <span class="aa-wb-spacer"></span>
          <button type="button" class="wb-btn is-big" data-action="sendChat"><i class="fa-solid fa-comments" inert></i> ${esc(loc("Loot.SendChatBtn"))}</button>
          ${party.length && this.loot.items.length ? `<button type="button" class="wb-btn is-big aa-loot-distribute" data-action="distributeLoot" data-tooltip="${esc(loc("Loot.DistributeHint"))}"${nAssigned ? "" : " disabled"}><i class="fa-solid fa-people-arrows" inert></i> ${esc(loc("Loot.DistributeBtn", { n: nAssigned }))}</button>` : ""}
          <span class="aa-wb-foot-group">${actorSel}<button type="button" class="wb-btn is-primary is-big aa-forge-cta" data-action="awardActor"><i class="fa-solid fa-hand-holding-hand" inert></i> ${esc(loc("Loot.AwardBtn"))}</button></span>
        </footer>`;
    } else {
      resultHTML = `<div class="aa-wb-empty is-tall"><i class="fa-solid fa-treasure-chest" inert></i><p>${esc(loc("Loot.EmptyHint"))}</p></div>`;
    }

    const plaque = wbPlaque({ title: loc("Loot.Title"), sub: `<span>${esc(c.sourceName || loc("Loot.PlaqueSub"))}</span>`, emblem: "\\f3a5" });
    return `<div class="aa-wb">${plaque}<div class="aa-wb-body is-split">${configHTML}<main class="aa-wb-main">${resultHTML}</main></div>${lootFoot}</div>`;
  }

  _replaceHTML(result, content) {
    const active = document.activeElement;
    const focusName = (active && this.element?.contains(active) && ["sourceName", "addSearch"].includes(active.name)) ? active.name : null;
    const s1 = focusName ? active.selectionStart : null;
    const s2 = focusName ? active.selectionEnd : null;
    wbReplace(content, result);
    if (focusName) {
      const next = content.querySelector(`[name="${focusName}"]`);
      if (next) {
        next.focus();
        if (s1 !== null && next.setSelectionRange) next.setSelectionRange(s1, s2);
      }
    }
  }

  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    this.element?.addEventListener?.("change", (ev) => {
      const t = ev.target;
      if (t?.dataset?.assign) { this.assign[t.dataset.assign] = t.value; this.render(); return; }
      if (t?.name === "lootRarity") { this.rarityFilter = t.value || "all"; this.render(); return; }
      if (t?.name === "lootBook") { this.bookFilter = t.value || "all"; this.render(); return; }
      if (!t?.name) return;
      if (t.name === "addSearch") { this.addSearch = t.value; this.render(); return; }
      if (t.type === "checkbox") this.cfg[t.name] = t.checked;
      else if (["equipmentCount", "materialsCount", "ammoCount", "herbsCount", "drugsCount", "consumablesCount", "coinMult", "brandChance", "brandMaxMilestone", "scale"].includes(t.name)) {
        this.cfg[t.name] = Number(t.value) || 0;
      } else {
        this.cfg[t.name] = t.value;
      }
      if (t.name === "tier" && LOOT_TIERS[t.value]) {
        const td = LOOT_TIERS[t.value];
        this.cfg.maxRarity = td.maxRarity;
        this.cfg.brandChance = td.brandChance;
        this.cfg.brandMaxMilestone = td.brandMilestone;
      }
      this._saveCfg();
      this.render();
    });
    // «Más opciones» sigue abierto entre renders (toggle no burbujea: en captura).
    this.element?.addEventListener?.("toggle", (ev) => {
      if (ev.target?.classList?.contains?.("aa-loot-more")) this.moreOpen = ev.target.open;
    }, true);
    let addTimer = null;
    this.element?.addEventListener?.("input", (ev) => {
      const t = ev.target;
      if (t?.name !== "addSearch") return;
      this.addSearch = t.value;
      clearTimeout(addTimer);
      addTimer = setTimeout(() => this.render(), 140);
    });
  }
}

export function openLoot() {
  LootCreatorApp._active ??= null;
  if (LootCreatorApp._active?.rendered) return LootCreatorApp._active.render({ force: true });
  const app = new LootCreatorApp();
  LootCreatorApp._active = app;
  return app.render({ force: true });
}

/** Abre el Generador con un botín ya hecho (p. ej. los hallazgos de un alijo de Chult) para retocarlo o repartirlo. */
export function openLootWith(loot, { sourceName = "", theme = "any" } = {}) {
  const app = LootCreatorApp._active?.rendered ? LootCreatorApp._active : new LootCreatorApp();
  LootCreatorApp._active = app;
  app.loot = JSON.parse(JSON.stringify(loot));
  app.assign = {};
  app.inspectUid = null;
  app.catFilter = "all"; app.rarityFilter = "all"; app.bookFilter = "all";
  app._remember(sourceName || loc("Loot.Title"));
  app.cfg = { ...app.cfg, sourceName, theme, ...(loot?.tier ? { tier: loot.tier } : {}), ...(loot?.maxRarity ? { maxRarity: loot.maxRarity } : {}) };
  return app.render({ force: true });
}

export function registerLootMenu() {
  game.settings.registerMenu("armas-ampliadas", "lootMenu", {
    name: "AA.Loot.MenuName",
    label: "AA.Loot.MenuLabel",
    hint: "AA.Loot.MenuHint",
    icon: "fa-solid fa-treasure-chest",
    type: LootCreatorApp,
    restricted: true
  });
}
