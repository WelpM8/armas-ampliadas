/**
 * Ventana «Forja y Encantamientos»: todo en uno para aplicar mejoras de herrero/armero/arcanista (Expanded Armoury),
 * encantar (E), forjar materiales especiales (adamantina, plata, mithral, obra maestra) y munición especial (*Asinine*).
 * Se abre desde la cabecera de la hoja del personaje o con `ArmasAmpliadas.openForge()`.
 */
import { OUTFIT_CATS } from "../data/outfitter.mjs";
import { rarityPill } from "./ui.mjs";
import { wbPlaque, wbPurse, wbIndex, wbHeading, wbReplace } from "./workbench.mjs";
import { applyUpdate, planUpdate } from "../match.mjs";
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { ELEMENTAL_TYPES, EXOTIC_TYPES, PROPERTIES } from "../data/properties.mjs";
import { ENCHANT_COST, enchant, enchantPlan, enchantable } from "../enchant.mjs";
import { DRAGONHIDE_TYPES, applyMaterial, findMaterialIngot, materialOptions, materialPlan, removeMaterial } from "../materials.mjs";
import { RUNESTONE_CREATURES, RUNESTONE_ELEMENTS } from "../data/runestones.mjs";
import { affixedRunestone, applyRunestone, removeRunestone, runestoneOptions, runestonePlan, runestoneable } from "../runestones.mjs";
import { payGold, purseCp } from "../money.mjs";
import { propIcon, propTooltip } from "../badges.mjs";
import { makeRounds, roundOptions, roundPlan, roundable } from "../rounds.mjs";
import { roundOf } from "../data/rounds.mjs";
import { ATTRACT_CREATURES, DETECT_CREATURES, GHESH_ELEM_DAMAGE, GHESH_RESIST_DAMAGE, GHESH_SKILLS, TERRAINS, VENGEFUL_CREATURES, appliedUpgrades, applyFirearmBrand, applyFirearmQuality, applyUpgrade, armorTier, consumeOne, nextUpgradeCost, removeFirearmBrand, removeUpgrade, upgradeOptions, upgradePlan, upgradeable } from "../upgrades.mjs";
import { LL_BRANDS, LL_BRAND_BY_KEY } from "../data/locked-loaded.mjs";
import { isLLFirearm, llQualityOf } from "../engine/guns.mjs";
import { applyArcane, arcaneListOf, arcaneOptions, arcanePlan, arcaneSlots, arcaneable, disenchant, disenchantPlan } from "../arcane.mjs";
import { ARCANE_CREATURE_TYPES, ARCANE_DAMAGE_TYPES } from "../data/arcane.mjs";
import { applyNybor, nyborListOf, nyborOptions, nyborPlan, nyborSlots, nyborable, removeNybor } from "../nybor.mjs";
import { NYBOR_BY_KEY, NYBOR_CREATURE_TYPES } from "../data/nybor.mjs";
import { BRAND_ELEMENTS, BRAND_MILESTONES } from "../data/brands.mjs";
import { actorLevel, applyBrand, brandable, brandsOf, eligibleBrands, inscribeLore, removeBrand, rollBrandForMilestone } from "../brands.mjs";
import {
  RARITY_ORDER, buyCartItems, buyShopItem, compareTraits, compareWithEquipped, filterArcaneOptions, filterMaterials, filterNyborOptions, filterRunestones, filterUpgradeOptions, maxNyborTier,
  cartLb, getMerchantById, inspectShopEntry, loadAfter, maxArcaneTierIndex, merchantDailyItems, merchantPrice, merchantShopItems, merchantTabs,
  logShopTransaction, openMerchantForAll, rerollMerchantStock, resolveMerchant, sellActorItem, sellRate, sellAllLootItems, sellableItems, shopSummary, shopTraits
} from "../merchants.mjs";
import { COMMISSION_KINDS, cancelCommission, commissionDays, commissionPreviewNote, commissionsOf, commissionsPanelHTML, deliverCommission, durationLabel, isTimedMerchant, placeCommission } from "../commissions.mjs";
import { isCoatingActive, isOilActive } from "../engine/coatings.mjs";
import { guideBargain } from "../chult-bridge.mjs";

const { ApplicationV2 } = foundry.applications.api;

const ITEM_SELS = ["uitem", "item", "aitem", "nitem", "rsitem", "bitem", "mitem", "ritem"];

/** Lo último que este usuario dejó abierto en la Forja: { tab, items: { <pestaña>: <id del objeto> } }. */
export function forgeMemory() {
  try {
    const v = game.settings.get(MODULE_ID, "forgeMemory");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}

export async function rememberForge(patch = {}) {
  const cur = forgeMemory();
  const next = { ...cur, ...patch };
  if (cur.items || patch.items) next.items = { ...(cur.items ?? {}), ...(patch.items ?? {}) };
  try { await game.settings.set(MODULE_ID, "forgeMemory", next); } catch { /* sin ajuste registrado: no se recuerda */ }
}
const ENCHANTS = PROPERTIES.filter(p => p.kind === "enchant").map(p => p.key);
const CREATURES = ["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "monstrosity", "ooze", "plant", "undead"];
const DAMAGE_FOR = { aaElemental: ELEMENTAL_TYPES, aaExotic: EXOTIC_TYPES };
const COINS = ["pp", "gp", "ep", "sp", "cp"];
const TABS = [
  { id: "upgrades", icon: "fa-solid fa-wrench", label: "Forge.Tab.upgrades" },
  { id: "enchant", icon: "fa-solid fa-wand-sparkles", label: "Forge.Tab.enchant" },
  { id: "arcane", icon: "fa-solid fa-hat-wizard", label: "Forge.Tab.arcane" },
  { id: "nybor", icon: "fa-solid fa-book-sparkles", label: "Forge.Tab.nybor" },
  { id: "runestones", icon: "fa-solid fa-scroll", label: "Forge.Tab.runestones" },
  { id: "brands", icon: "fa-solid fa-fire-flame-curved", label: "Forge.Tab.brands" },
  { id: "materials", icon: "fa-solid fa-gem", label: "Forge.Tab.materials" },
  { id: "rounds", icon: "fa-solid fa-boxes-packing", label: "Forge.Tab.rounds" },
  { id: "shop", icon: "fa-solid fa-store", label: "Forge.Tab.shop" }
];
const opt = (v, l, sel) => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(l)}</option>`;
const itemOptLabel = (i) => `${i.name}${i.type === "consumable" ? ` ×${i.system.quantity}` : ""}${i.system?.equipped ? ` (${loc("Forge.EquippedTag")})` : ""}`;
const field = (label, input, hidden = false) => `<div class="form-group"${hidden ? " hidden" : ""}><label>${esc(label)}</label><div class="form-fields">${input}</div></div>`;

const MAT_CAT = {
  wood: new Set(["darkwood", "ironwood", "bluewood", "bronzewood", "darkleaf", "deepCoral", "densewood", "duskwood", "livewood", "soarwood", "chitin", "fb_cedar", "fb_pine", "fb_cherry", "fb_mahogany", "fb_walnut", "fb_oak", "fb_hickory", "peachwood"]),
  cloth: new Set(["dragonhide", "shadowsilk", "elukianClay", "shadowstuff", "susalianChainweave", "targath"]),
  crystal: new Set(["deepCrystal", "blendedQuartz", "bloodGlass", "blueIce", "crysteel", "dendritic", "frystalline", "rimefireIce", "riverine", "stygianIce"])
};
const MAT_EFF = {
  ac: new Set(["mithral", "adamantine", "darksteel", "azurite", "dragonhide", "fervidite", "sarishanSteel", "arambarium", "astralDriftmetal", "blendedQuartz", "blueIce", "chitin", "darkleaf", "deepCoral", "dendritic", "duskwood", "elukianClay", "entropium", "firebrass", "frystalline", "fyrite", "hizagkuur", "livewood", "riverine", "susalianChainweave", "targath", "urdukar", "ysgardianHeartwire", "soulboundSteel"]),
  crit: new Set(["masterwork", "tamahagane", "temperedSarishan", "abyssalBloodiron", "arandur", "baatorianGreenSteel", "bloodGlass", "bloodMetal", "calomel", "crysteel", "dlarun", "feverIron", "flametouchedIron", "gehennanMorghuth", "githsilver", "greenStarmetal", "kheferu", "orichalcum", "pandemicSilver", "rimefireIce", "serren", "solarianTruesteel", "stygianIce", "thinaun", "zardazik", "waveWashedSteel"]),
  stealth: new Set(["mithral", "darkwood", "shadowsilk", "glassSteel", "fervidite", "blueIce", "bluewood", "bronzewood", "chitin", "duskwood", "entropium", "firebrass", "shadowstuff", "soarwood", "pearlsteel", "windforgedSteel"]),
  creature: new Set(["silver", "coldIron", "sarishanSteel", "temperedSarishan", "byeshk", "flametouchedIron", "githsilver", "greenStarmetal", "kheferu", "purpleMournlode", "serren", "thinaun", "bloodMetal", "peachwood"])
};
const matCatOf = (m) => MAT_CAT.wood.has(m) ? "wood" : MAT_CAT.cloth.has(m) ? "cloth" : MAT_CAT.crystal.has(m) ? "crystal" : "metal";

/** El precio de una fila: por debajo de 1 po, en plata o en cobre («5 sp», no «0.5 gp»). */
export function priceHTML(gp) {
  if (!(gp > 0)) return esc(loc("Forge.Free"));
  const cp = Math.round(gp * 100), [n, coin] = gp >= 1 ? [gp, "gp"] : cp % 10 ? [cp, "cp"] : [cp / 10, "sp"];
  return `${n.toLocaleString(game.i18n.lang)} <small>${esc(loc(`Coin.${coin}`))}</small>`;
}

export class ForgeApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-forge",
    classes: ["armas-ampliadas", "aa-forge-app", "aa-wb-app"],
    tag: "form",
    window: { title: "AA.Forge.Title", icon: "fa-solid fa-hammer", resizable: true },
    position: { width: 780, height: 720 },
    actions: {
      switchTab: function (_ev, target) {
        const t = target?.dataset?.tab ?? "upgrades";
        this.sel.tab = t;
        if (!this.merchant) { ForgeApp._lastTab = t; rememberForge({ tab: t }); }
        this._restoreItemFor(t);
        this.render();
      },
      openManual: async function () { await openForgeManual("forja"); },
      commissionDeliver: async function (_ev, target) { await this._commissionAction(target, "deliver"); },
      commissionCancel: async function (_ev, target) { await this._commissionAction(target, "cancel"); },
      openMerchants: async function () { const { openMerchants } = await import("./merchant-app.mjs"); openMerchants(this.merchant); },
      openLoot: async function () { const { openLoot } = await import("./loot-app.mjs"); openLoot(); },
      inspectItem: function (_ev, target) { const it = this.actor?.items?.get?.(target?.dataset?.itemId); it?.sheet?.render?.({ force: true }); },
      upgrade: async function () { await this.submitUpgrade(); },
      removeUpgrade: async function (_ev, target) { await this.submitRemoveUpgrade(target?.dataset?.prop); },
      applyLLBrand: async function () { await this.submitLLBrand(); },
      removeLLBrand: async function () { await this.submitRemoveLLBrand(); },
      applyLLQuality: async function () { await this.submitLLQuality(); },
      enchant: async function () { await this.submitEnchant(); },
      arcane: async function () { await this.submitArcane(); },
      disenchant: async function () { await this.submitDisenchant(); },
      nyborApply: async function () { await this.submitNybor(); },
      nyborRemove: async function (_ev, target) { await this.submitRemoveNybor(target?.dataset?.key); },
      runestone: async function () { await this.submitRunestone(); },
      removeRunestone: async function () { await this.submitRemoveRunestone(); },
      applyBrand: async function () { await this.submitBrand(); },
      rollBrand: async function () { await this.rollBrandRandom(); },
      removeBrand: async function (_ev, target) { await this.submitRemoveBrand(Number(target?.dataset?.level)); },
      inscribeLore: async function () { await this.submitLore(); },
      material: async function () { await this.submitMaterial(); },
      removeMaterial: async function () { await this.submitRemoveMaterial(); },
      rounds: async function () { await this.submitRounds(); },
      buyShop: async function () { await this.submitShop(); },
      shopMode: function (_ev, target) { this.sel.shopMode = target?.dataset?.mode ?? "buy"; this.render(); },
      rerollShop: async function () {
        if (!game.user?.isGM || !this.merchant) return;
        this.merchant = await rerollMerchantStock(this.merchant);
        this.cart.clear();
        ui.notifications?.info?.(loc("Merchant.Rerolled", { name: this.merchant.name, count: this.merchant.dailyStock?.length ?? 0 }));
        this.render();
      },
      openShopForAll: async function () {
        if (!game.user?.isGM || !this.merchant) return;
        await openMerchantForAll(this.merchant);
        ui.notifications?.info?.(loc("Merchant.OpenedForAll", { name: this.merchant.name }));
      },
      openStyle: async function () { const { openStyleFinder } = await import("./style-app.mjs"); openStyleFinder(this.actor, this.merchant); },
      addToCart: function (_ev, target) { this.addItemToCart(target?.dataset?.id); },
      cartInc: function (_ev, target) {
        const id = target?.dataset?.id;
        const entry = this.cart.get(id);
        if (!entry) return;
        const st = this.state();
        const live = st.shopItems.find(x => x.id === id);
        const max = (!st.shopAllCatalog && (live?.stock ?? entry.stock) !== undefined)
          ? (live?.stock ?? entry.stock)
          : (entry.maxStock ?? 99);
        if (entry.qty < max) { entry.qty += 1; this.render(); }
      },
      cartDec: function (_ev, target) {
        const id = target?.dataset?.id;
        const entry = this.cart.get(id);
        if (!entry) return;
        if (entry.qty <= 1) this.cart.delete(id);
        else entry.qty -= 1;
        this.render();
      },
      removeFromCart: function (_ev, target) { this.cart.delete(target?.dataset?.id); this.render(); },
      clearCart: function () { this.cart.clear(); this.cartOpen = false; this.render(); },
      toggleCart: function () { this.cartOpen = !this.cartOpen; this.render(); },
      buyCart: async function () { await this.submitCart(); },
      buyRow: async function (_ev, target) { await this.submitBuyRow(target?.dataset?.id); },
      inspectShop: function (_ev, target) {
        const id = target?.dataset?.id;
        this.sel.shopInspect = this.sel.shopInspect === id ? null : id;
        this.render();
      },
      inspectOwnItem: function (_ev, target) {
        const it = this.actor?.items?.get?.(target?.dataset?.id);
        it?.sheet?.render?.({ force: true });
      },
      sellRow: async function (_ev, target) { await this.submitSellRow(target?.dataset?.id, false); },
      sellAllRow: async function (_ev, target) { await this.submitSellRow(target?.dataset?.id, true); },
      toggleSellSelect: function (_ev, target) {
        const id = target?.dataset?.id;
        if (!id) return;
        if (this.sellSelected.has(id)) this.sellSelected.delete(id);
        else this.sellSelected.add(id);
        this.render();
      },
      resetShopFilters: function () {
        this.sel.shopCat = "all";
        this.sel.shopRarity = "all";
        this.sel.shopAmmoType = "all";
        this.sel.shopSearch = "";
        this.sel.shopAffordable = false;
        this.sel.shopLimit = 60;
        this.render();
      },
      showMoreShop: function () {
        this.sel.shopLimit = Math.max(60, Number(this.sel.shopLimit) || 60) + 60;
        this.render();
      },
      selectAllSell: function () {
        const st = this.state();
        for (const x of st.sellItems) { if (!x.equipped && !x.attuned) this.sellSelected.add(x.id); }
        this.render();
      },
      clearSellSelect: function () { this.sellSelected.clear(); this.render(); },
      sellSelected: async function () {
        try {
          const st = this.state();
          const ids = [...this.sellSelected];
          const entries = sellableItems(this.actor, st.m).filter(x => ids.includes(x.id));
          let count = 0;
          let totalGp = 0;
          for (const entry of entries) {
            const res = await sellActorItem(this.actor, entry.item, entry.qty, st.m);
            count += res.qty;
            totalGp += res.gp;
          }
          totalGp = Math.round(totalGp * 100) / 100;
          this.sellSelected.clear();
          if (count) {
            ui.notifications.info(loc("Merchant.SoldSelected", { count, gp: totalGp }));
            await logShopTransaction(loc("Merchant.ChatSoldAllLoot", { actor: this.actor?.name ?? "?", count, gp: totalGp, merchant: st.m?.name ?? loc("Merchant.DefaultName") }));
          }
        } catch (err) { ui.notifications.error(err.message); }
        this.render();
      },
      sellAllLoot: async function () {
        try {
          const st = this.state();
          const res = await sellAllLootItems(this.actor, st.m);
          if (res.count) {
            ui.notifications.info(loc("Merchant.SoldAllLoot", { count: res.count, gp: res.gp }));
            await logShopTransaction(loc("Merchant.ChatSoldAllLoot", { actor: this.actor?.name ?? "?", count: res.count, gp: res.gp, merchant: st.m?.name ?? loc("Merchant.DefaultName") }));
          }
        } catch (err) { ui.notifications.error(err.message); }
        this.render();
      }
    }
  };

  /** Lo elegido en el formulario (se conserva entre renders). */
  sel = {};
  cart = new Map();
  sellSelected = new Set();
  static _active = null;
  static _lastTab = null;

  static refreshMerchant(merchantId) {
    const app = ForgeApp._active;
    if (!app?.merchant || app.merchant.id !== merchantId) return;
    const fresh = getMerchantById(merchantId);
    if (fresh) {
      app.merchant = fresh;
      app.render();
    }
  }

  /** Han cambiado los precios de Expedición por Chult: si hay una tienda abierta, se repinta. */
  static refreshPrices() { if (ForgeApp._active?.merchant) ForgeApp._active.render(); }

  constructor(options = {}) {
    super(options);
    this.merchant = resolveMerchant(options.merchant ?? null);
    this.actor = options.actor ?? this._availableActors(options.actor)[0] ?? null;
    const mem = forgeMemory();
    ForgeApp._lastTab ??= mem.tab ?? null;
    if (!this.merchant && mem.tab) this.sel.tab = mem.tab;
    this._restoreItemFor(this.sel.tab ?? mem.tab);
    ForgeApp._active = this;
  }

  /** Pone en los selectores el objeto recordado para esa pestaña, si el personaje aún lo tiene. */
  _restoreItemFor(tab) {
    const id = tab ? forgeMemory().items?.[tab] : null;
    if (!id || !this.actor?.items?.get?.(id)) return;
    for (const k of ITEM_SELS) this.sel[k] = id;
  }

  async close(options) {
    if (ForgeApp._active === this) ForgeApp._active = null;
    return super.close(options);
  }

  _availableActors(preferred = null) {
    const list = [];
    const seen = new Set();
    const add = (a) => { if (a && !seen.has(a.id)) { seen.add(a.id); list.push(a); } };
    add(preferred);
    add(globalThis.canvas?.tokens?.controlled?.[0]?.actor);
    add(game.user?.character);
    const chars = (game.actors?.contents ?? [...(game.actors ?? [])]).filter(a => a.type === "character" && (game.user?.isGM || a.isOwner));
    for (const c of chars) add(c);
    return list;
  }
  get title() {
    const m = this.merchant ? ` · ${this.merchant.name}` : "";
    return `${loc("Forge.Title")}${m}${this.actor ? ` · ${this.actor.name}` : ""}`;
  }

  /** Lo elegido, con valores por defecto válidos. */
  state() {
    const a = this.actor, s = this.sel, m = this.merchant;
    const allowedTabs = merchantTabs(m);
    const visibleTabs = TABS.filter(t => allowedTabs.includes(t.id));
    const defTab = (m && visibleTabs.some(t => t.id === "shop")) ? "shop" : (visibleTabs.some(t => t.id === ForgeApp._lastTab) ? ForgeApp._lastTab : (visibleTabs[0]?.id ?? "upgrades"));
    const tab = visibleTabs.some(t => t.id === s.tab) ? s.tab : defTab;
    const defMode = (cur) => {
      if (!m) return cur === "buy" ? "buy" : "craft";
      if (m.allowBuy && !m.allowCraft) return "buy";
      if (m.allowCraft && !m.allowBuy) return "craft";
      return cur === "buy" ? "buy" : "craft";
    };

    const playerGpNow = Math.floor(purseCp(a) / 100);

    // Mejoras de forja (Armas y Armaduras)
    const uItems = upgradeable(a);
    const uitem = uItems.find(i => i.id === s.uitem) ?? uItems[0] ?? null;
    const uSearch = String(s.uSearch ?? "").trim();
    const uAffordable = Boolean(s.uAffordable);
    const uq = uSearch.toLowerCase();
    let uOpts = uitem ? filterUpgradeOptions(upgradeOptions(uitem), uitem, m, armorTier) : [];
    if (uq) uOpts = uOpts.filter(d => `${loc(`Prop.${d.key}`)} ${loc(`Upgrade.Craft.${d.craft}`)}`.toLowerCase().includes(uq));
    if (uAffordable) uOpts = uOpts.filter(d => { const q = d.perUnit && uitem?.type === "consumable" ? Math.max(1, Math.floor(Number(uitem.system?.quantity) || 1)) : 1; return merchantPrice(nextUpgradeCost(d, uitem) * q, m) <= playerGpNow; });
    const udef = uOpts.find(d => d.key === s.uprop) ?? uOpts[0] ?? null;
    const uprop = udef?.key ?? "";
    const uterrain = TERRAINS.includes(s.uterrain) ? s.uterrain : TERRAINS[3];
    const uCreatureList = udef?.optionKind === "detectCreature" ? DETECT_CREATURES : udef?.optionKind === "attractCreature" ? ATTRACT_CREATURES : VENGEFUL_CREATURES;
    const ucreature = uCreatureList.includes(s.ucreature) ? s.ucreature : uCreatureList[0];
    const uDamageList = udef?.optionKind === "resistDamage" ? GHESH_RESIST_DAMAGE : GHESH_ELEM_DAMAGE;
    const udamage = uDamageList.includes(s.udamage) ? s.udamage : uDamageList[0];
    const uskill = GHESH_SKILLS.includes(s.uskill) ? s.uskill : GHESH_SKILLS[0];
    const uoption = udef?.optionKind === "terrain" ? uterrain
      : (udef?.optionKind === "creature" || udef?.optionKind === "detectCreature" || udef?.optionKind === "attractCreature") ? ucreature
      : (udef?.optionKind === "resistDamage" || udef?.optionKind === "elemDamage") ? udamage
      : udef?.optionKind === "skill" ? uskill
      : null;
    const upay = s.upay ?? true;

    // Encantamientos (E)
    const items = enchantable(a);
    const item = items.find(i => i.id === s.item) ?? items[0] ?? null;
    const prop = ENCHANTS.includes(s.prop) ? s.prop : ENCHANTS[0];
    const damages = DAMAGE_FOR[prop] ?? [];
    const damage = damages.includes(s.damage) ? s.damage : damages[0] ?? "";
    const creature = CREATURES.includes(s.creature) ? s.creature : CREATURES[0];
    const mode = defMode(s.mode);
    const epay = s.epay ?? true;
    const choice = prop === "aaSlaying" ? creature : DAMAGE_FOR[prop] ? damage : null;

    // Piedras rúnicas (The Complete Armorer's Handbook)
    const rsItems = runestoneable(a);
    const rsitem = rsItems.find(i => i.id === s.rsitem) ?? rsItems[0] ?? null;
    const rsSearch = String(s.rsSearch ?? "").trim();
    const rsSource = ["all", "fimr", "armorer"].includes(s.rsSource) ? s.rsSource : "all";
    const rsAffordable = Boolean(s.rsAffordable);
    const rsq = rsSearch.toLowerCase();
    const rsmode = defMode(s.rsmode);
    let rsOpts = rsitem ? filterRunestones(runestoneOptions(rsitem), m) : [];
    if (rsSource === "fimr") rsOpts = rsOpts.filter(r => r.book === "fimr");
    else if (rsSource === "armorer") rsOpts = rsOpts.filter(r => r.book !== "fimr");
    if (rsq) rsOpts = rsOpts.filter(r => `${loc(`Rune.Name.${r.key}`)} ${loc(`Rarity.${r.rarity}`)}`.toLowerCase().includes(rsq));
    if (rsAffordable) rsOpts = rsOpts.filter(r => merchantPrice(rsmode === "craft" ? Math.round(r.cost / 2) : r.cost, m) <= playerGpNow);
    const rsdef = rsOpts.find(r => r.key === s.rskey) ?? rsOpts[0] ?? null;
    const rskey = rsdef?.key ?? "";
    const rselement = RUNESTONE_ELEMENTS.includes(s.rselement) ? s.rselement : RUNESTONE_ELEMENTS[2]; // fire
    const rscreature = RUNESTONE_CREATURES.includes(s.rscreature) ? s.rscreature : RUNESTONE_CREATURES[0];
    const rspay = s.rspay ?? true;
    const rschoice = rsdef?.choice === "element" ? rselement : (rsdef?.choice === "creature" ? rscreature : null);

    // Marcas de Arma (Weapon Brands)
    const bItems = brandable(a);
    const bitem = bItems.find(i => i.id === s.bitem) ?? bItems[0] ?? null;
    const bLvl = actorLevel(a);
    const bExisting = bitem ? brandsOf(bitem) : [];
    const bmilestone = BRAND_MILESTONES.includes(Number(s.bmilestone))
      ? Number(s.bmilestone)
      : (BRAND_MILESTONES.find(lvl => !bExisting.some(b => b.level === lvl)) ?? 1);
    const bSearch = String(s.bSearch ?? "").trim();
    const bq = bSearch.toLowerCase();
    let bOpts = bitem ? eligibleBrands(bitem, bmilestone) : [];
    if (bq) bOpts = bOpts.filter(b => loc(`Brand.Name.${b.key}`).toLowerCase().includes(bq));
    const bdef = bOpts.find(b => b.key === s.bkey) ?? bOpts[0] ?? null;
    const bkey = bdef?.key ?? "";
    const belem = BRAND_ELEMENTS.includes(s.belem) ? s.belem : BRAND_ELEMENTS[2];
    const bLore = bitem?.flags?.[MODULE_ID]?.lore ?? "";

    // Materiales
    const mats = (a.items?.contents ?? [...a.items]).filter(i => materialOptions(i).length);
    const mitem = mats.find(i => i.id === s.mitem) ?? mats[0] ?? null;
    const mSearch = String(s.mSearch ?? "").trim();
    const mCat = ["all", "metal", "wood", "cloth", "crystal"].includes(s.mCat) ? s.mCat : "all";
    const mEff = ["all", "ac", "crit", "stealth", "creature"].includes(s.mEff) ? s.mEff : "all";
    const mAffordable = Boolean(s.mAffordable);
    const mUseIngot = s.mUseIngot ?? true;
    const mq = mSearch.toLowerCase();
    const mchoice = DRAGONHIDE_TYPES.includes(s.mchoice) ? s.mchoice : DRAGONHIDE_TYPES[2]; // fire
    let mOpts = mitem ? filterMaterials(materialOptions(mitem), m) : [];
    if (mCat !== "all") mOpts = mOpts.filter(mat => matCatOf(mat) === mCat);
    if (mEff !== "all") mOpts = mOpts.filter(mat => MAT_EFF[mEff]?.has(mat));
    if (mq) mOpts = mOpts.filter(mat => `${loc(`Material.${mat}`)} ${loc(`MaterialDesc.${mat}`)}`.toLowerCase().includes(mq));
    if (mAffordable) {
      mOpts = mOpts.filter(mat => {
        const pl = materialPlan(a, mitem, mat, false, mchoice, mUseIngot);
        return !pl.error && merchantPrice(pl.cost, m) <= playerGpNow;
      });
    }
    const material = mOpts.includes(s.material) ? s.material : mOpts[0] ?? "";
    const pay = s.pay ?? true;

    // Munición especial
    const rItems = roundable(a);
    const ritem = rItems.find(i => i.id === s.ritem) ?? rItems[0] ?? null;
    const rOpts = ritem ? roundOptions(ritem) : [];
    const round = rOpts.includes(s.round) ? s.round : rOpts[0] ?? "";
    const stack = Math.floor(Number(ritem?.system?.quantity) || 0);
    const rqty = Math.min(stack, Math.max(1, Math.floor(Number(s.rqty) || stack)));
    const rpay = s.rpay ?? true;

    // Encantamientos arcanos (MrRhexx)
    const aItems = arcaneable(a);
    const aitem = aItems.find(i => i.id === s.aitem) ?? aItems[0] ?? null;
    const aSearch = String(s.aSearch ?? "").trim();
    const aAffordable = Boolean(s.aAffordable);
    const aq = aSearch.toLowerCase();
    const amode = defMode(s.amode);
    const maxArcIdx = m ? maxArcaneTierIndex(m) : 2;
    const adamage = ARCANE_DAMAGE_TYPES.includes(s.adamage) ? s.adamage : ARCANE_DAMAGE_TYPES[2]; // fire
    const acreature = ARCANE_CREATURE_TYPES.includes(s.acreature) ? s.acreature : ARCANE_CREATURE_TYPES[4]; // dragon
    let aOpts = aitem ? filterArcaneOptions(arcaneOptions(aitem), m) : [];
    if (aq) aOpts = aOpts.filter(d => `${loc(`Arcane.Name.${d.key}`)} ${loc(`Arcane.Slot.${d.slot}`)}`.toLowerCase().includes(aq));
    if (aAffordable) {
      aOpts = aOpts.filter(d => {
        const ex = aitem ? arcaneListOf(aitem).find(e => e.key === d.key && !d.stackable) : null;
        const minT = ex ? (ex.tier ?? 0) + 1 : 0;
        if (d.tiers && minT > maxArcIdx) return false;
        const tIdx = d.tiers ? Math.min(d.tiers.length - 1, maxArcIdx, minT) : 0;
        const ch = d.choice === "damage" ? adamage : d.choice === "creature" ? acreature : null;
        const pl = arcanePlan(a, aitem, d.key, tIdx, ch, amode, false);
        return !pl.error && merchantPrice(pl.cost, m) <= playerGpNow;
      });
    }
    const adef = aOpts.find(d => d.key === s.akey) ?? aOpts[0] ?? null;
    const akey = adef?.key ?? "";
    const existingArc = aitem ? arcaneListOf(aitem).find(e => e.key === akey && !adef?.stackable) : null;
    const minTier = existingArc ? (existingArc.tier ?? 0) + 1 : 0;
    const atier = adef?.tiers ? Math.max(minTier, Math.min(adef.tiers.length - 1, maxArcIdx, Number(s.atier ?? minTier) || 0)) : 0;
    const apay = s.apay ?? true;
    const achoice = adef?.choice === "damage" ? adamage : adef?.choice === "creature" ? acreature : null;

    // Encantamientos de Nybor
    const nItems = nyborable(a);
    const nitem = nItems.find(i => i.id === s.nitem) ?? nItems[0] ?? null;
    const nkind = ["all", "prefix", "suffix", "class", "common", "sentient", "curse"].includes(s.nkind) ? s.nkind : "all";
    const nSearch = String(s.nSearch ?? "").trim();
    const nAffordable = Boolean(s.nAffordable);
    const nq = nSearch.toLowerCase();
    const nmode = defMode(s.nmode);
    const maxNybTier = m ? maxNyborTier(m) : "rare";
    const allNOpts = nitem ? filterNyborOptions(nyborOptions(nitem), m) : [];
    let nOpts = nkind === "all" ? allNOpts : allNOpts.filter(d => d.kind === nkind);
    if (nq) nOpts = nOpts.filter(d => `${loc(`Nybor.Name.${d.key}`)} ${loc(`Nybor.Kind.${d.kind}`)}`.toLowerCase().includes(nq));
    if (nAffordable) {
      nOpts = nOpts.filter(d => {
        const ex = nitem ? nyborListOf(nitem).find(e => e.key === d.key) : null;
        const tr = d.forceRare ? "rare" : (!d.hasGreater ? "uncommon" : (ex ? "rare" : (s.ntier === "rare" && maxNybTier === "rare" ? "rare" : "uncommon")));
        const pl = nyborPlan(a, nitem, d.key, tr, d.choice === "creature" ? NYBOR_CREATURE_TYPES[4] : null, nmode, false);
        return !pl.error && merchantPrice(pl.cost, m) <= playerGpNow;
      });
    }
    const ndef = nOpts.find(d => d.key === s.nkey) ?? nOpts[0] ?? null;
    const nkey = ndef?.key ?? "";
    const existingNyb = nitem ? nyborListOf(nitem).find(e => e.key === nkey) : null;
    const ntier = ndef?.forceRare ? "rare" : (!ndef?.hasGreater ? "uncommon" : (existingNyb ? "rare" : (s.ntier === "rare" && maxNybTier === "rare" ? "rare" : "uncommon")));
    const ncreature = NYBOR_CREATURE_TYPES.includes(s.ncreature) ? s.ncreature : NYBOR_CREATURE_TYPES[4];
    const npay = s.npay ?? true;
    const nchoice = ndef?.choice === "creature" ? ncreature : null;

    // Suministros, stock del día y venta de equipo
    const shopMode = s.shopMode === "sell" ? "sell" : "buy";
    const shopAllCatalog = Boolean(game.user?.isGM && s.shopAllCatalog);
    const shopCat = ["all", "weapons", "armor", "wondrous", "oils", "bombs", "potions", "herbs", "ammo", "materials", "gear", "curios", "books", "maps", ...OUTFIT_CATS].includes(s.shopCat) ? s.shopCat : "all";
    const shopRarity = ["all", ...RARITY_ORDER].includes(s.shopRarity) ? s.shopRarity : "all";
    const shopAmmoType = ["all", "arrow", "crossbowBolt", "other"].includes(s.shopAmmoType) ? s.shopAmmoType : "all";
    const sellCat = ["all", "loot", "weapon", "armor", "consumable"].includes(s.sellCat) ? s.sellCat : "all";
    const shopSearch = String(s.shopSearch ?? "").trim();
    const sellSearch = String(s.sellSearch ?? "").trim();
    const shopSort = ["name", "priceAsc", "priceDesc", "rarity"].includes(s.shopSort) ? s.shopSort : "name";
    const shopAffordable = Boolean(s.shopAffordable);
    const shopInspect = s.shopInspect ?? null;
    const rawShopItems = m ? (shopAllCatalog ? merchantShopItems(m, shopCat) : merchantDailyItems(m, shopCat)) : [];
    const q = shopSearch.toLowerCase();
    let shopItems = q ? rawShopItems.filter(x => `${x.es} ${x.en}`.toLowerCase().includes(q)) : [...rawShopItems];
    if (shopCat === "ammo" && shopAmmoType !== "all") {
      shopItems = shopItems.filter(x => shopAmmoType === "other" ? !["arrow", "crossbowBolt"].includes(x.ammoType) : x.ammoType === shopAmmoType);
    }
    if (shopRarity !== "all") shopItems = shopItems.filter(x => (x.rarity || "common") === shopRarity);
    if (shopAffordable) shopItems = shopItems.filter(x => x.cost <= playerGpNow);
    const isEsLang = (game.i18n?.lang ?? "es").startsWith("es");
    if (shopSort === "priceAsc") shopItems.sort((x, y) => x.cost - y.cost || (isEsLang ? x.es.localeCompare(y.es, "es") : x.en.localeCompare(y.en, "en")));
    else if (shopSort === "priceDesc") shopItems.sort((x, y) => y.cost - x.cost || (isEsLang ? x.es.localeCompare(y.es, "es") : x.en.localeCompare(y.en, "en")));
    else if (shopSort === "rarity") shopItems.sort((x, y) => RARITY_ORDER.indexOf(y.rarity) - RARITY_ORDER.indexOf(x.rarity) || (isEsLang ? x.es.localeCompare(y.es, "es") : x.en.localeCompare(y.en, "en")));
    else shopItems.sort((x, y) => (isEsLang ? x.es.localeCompare(y.es, "es") : x.en.localeCompare(y.en, "en")));
    const shopItem = shopItems.find(x => x.id === s.shopItem) ?? shopItems[0] ?? null;
    const shopQty = Math.max(1, Math.floor(Number(s.shopQty) || 1));
    const shopPay = s.shopPay ?? true;
    const sq = sellSearch.toLowerCase();
    const rawSellItems = sellableItems(a, m);
    let sellItems = sq ? rawSellItems.filter(x => x.name.toLowerCase().includes(sq)) : rawSellItems;
    if (sellCat !== "all") {
      sellItems = sellItems.filter(x => {
        if (sellCat === "loot") return x.item.type === "loot";
        if (sellCat === "weapon") return x.item.type === "weapon";
        if (sellCat === "armor") return x.item.type === "equipment";
        if (sellCat === "consumable") return x.item.type === "consumable";
        return true;
      });
    }

    return {
      tab, visibleTabs, m,
      aItems, aitem, aOpts, aSearch, aAffordable, adef, akey, minTier, atier, maxArcIdx, adamage, acreature, amode, apay, achoice,
      nItems, nitem, nkind, nSearch, nAffordable, nOpts, ndef, nkey, maxNybTier, ntier, ncreature, nmode, npay, nchoice, existingNyb,
      shopMode, shopAllCatalog, shopCat, shopRarity, shopAmmoType, sellCat, shopSearch, sellSearch, shopSort, shopAffordable, shopInspect, shopItems, shopItem, shopQty, shopPay, sellItems,
      uItems, uitem, uSearch, uAffordable, uOpts, udef, uprop, uterrain, uCreatureList, ucreature, uDamageList, udamage, uskill, uoption, upay,
      items, item, prop, damage, creature, mode, epay, choice,
      rsItems, rsitem, rsSearch, rsAffordable, rsOpts, rsdef, rskey, rselement, rsmode, rspay, rschoice,
      bItems, bitem, bLvl, bExisting, bmilestone, bOpts, bSearch, bdef, bkey, belem, bLore,
      mats, mitem, mOpts, mSearch, mAffordable, material, mchoice, pay,
      rItems, ritem, rOpts, round, rqty, rpay
    };
  }

  static purseHTML(actor) {
    const gp = Math.floor(purseCp(actor) / 100);
    const detail = COINS.filter(k => Number(actor.system?.currency?.[k])).map(k => `${actor.system.currency[k]} ${loc(`Coin.${k}`)}`).join(", ");
    return `<span class="aa-purse"${detail ? ` data-tooltip="${esc(detail)}"` : ""}><i class="fa-solid fa-coins" inert></i> ${esc(loc("Forge.Purse", { gp: gp.toLocaleString(game.i18n.lang) }))}</span>`;
  }

  static itemStatusHTML(item) {
    if (!item) return "";
    const f = item.flags?.[MODULE_ID] ?? {};
    const pills = [];
    const pill = (text, cls = "") => `<span class="aa-forge-pill${cls ? ` ${cls}` : ""}">${esc(text)}</span>`;
    if (f.material) pills.push(pill(loc(`Material.${f.material}`)));
    if (f.masterwork) pills.push(pill(loc("Material.masterwork")));
    if (f.enchanted) pills.push(pill(loc(`Prop.${f.enchanted}`).replace(/\s*\(E\)$/, ""), "is-magic"));
    if (Array.isArray(f.arcane) && f.arcane.length) {
      for (const e of f.arcane) pills.push(pill(loc(`Arcane.Name.${e.key}`), "is-magic"));
    }
    if (Array.isArray(f.nybor) && f.nybor.length) {
      for (const e of f.nybor) pills.push(pill(loc(`Nybor.Name.${e.key}`), "is-magic"));
    }
    if (f.runestone?.key) pills.push(pill(loc(`Rune.Name.${f.runestone.key}`), "is-magic"));
    if (Array.isArray(f.brands) && f.brands.length) {
      for (const b of f.brands) pills.push(pill(loc("Brand.Pill", { name: loc(`Brand.Name.${b.key}`), level: b.level }), "is-brand"));
    }
    if (f.coatedOil?.name && isOilActive(f.coatedOil)) pills.push(pill(f.coatedOil.name, "is-oil"));
    if (f.herbCoating?.name && isCoatingActive(f.herbCoating)) pills.push(pill(f.herbCoating.name, "is-oil"));
    if (f.coatedPoison?.name) pills.push(pill(f.coatedPoison.name, "is-oil"));
    if (f.llBrand && LL_BRAND_BY_KEY[f.llBrand]) pills.push(pill(LL_BRAND_BY_KEY[f.llBrand].en, "is-brand"));
    if (f.llQuality && f.llQuality !== "average") pills.push(pill(loc(`LLQuality.${f.llQuality}`), f.llQuality === "premium" ? "is-magic" : ""));
    if (Array.isArray(f.llOils)) for (const lo of f.llOils) pills.push(pill(lo.name, "is-oil"));
    const price = item.system?.price?.value ? `${item.system.price.value} ${loc(`Coin.${item.system.price.denomination ?? "gp"}`)}` : null;
    const isMgc = !!item.system?.properties?.has?.("mgc");
    const meta = [
      item.system?.equipped ? loc("Forge.EquippedTag") : null,
      isMgc ? loc("Forge.MagicTag") : null,
      price
    ].filter(Boolean).map(esc).join(" · ");
    const rsKey = item.flags?.[MODULE_ID]?.runestone?.key;
    if (rsKey && !pills.some(p => p.includes("Rune."))) pills.push(`<span class="aa-forge-pill is-runestone"><i class="fa-solid fa-scroll" inert></i> ${esc(loc(`Rune.Name.${rsKey}`))}</span>`);
    const hasRemovable = item.system?.properties && [...item.system.properties].some(k => String(k).startsWith("aa"));
    const pillRow = pills.length ? `<div class="aa-forge-pills">${pills.join("")}</div>` : (hasRemovable ? "" : `<span class="aa-muted" style="font-size:0.8em;">${esc(loc("Forge.NoUpgradesYet"))}</span>`);
    return `<div class="aa-forge-item-card">`
      + `<img src="${esc(item.img ?? "icons/weapons/swords/sword-guard.webp")}" alt="" width="34" height="34">`
      + `<div class="aa-forge-item-info"><div class="aa-forge-item-title"><strong>${esc(item.name)}</strong></div>${meta ? `<div class="aa-forge-item-meta">${meta}</div>` : ""}${pillRow}</div>`
      + `<button type="button" class="aa-forge-inspect-btn" data-action="inspectItem" data-item-id="${esc(item.id)}" data-tooltip="${esc(loc("Forge.InspectItem"))}"><i class="fa-solid fa-up-right-from-square" inert></i></button>`
      + `</div>`;
  }

  static previewDeltas(kind, plan, pay = true, opts = {}) {
    const pills = [];
    const { actor, item, kindKey, tier } = opts;
    if (actor && pay && Number(plan.cost) > 0) {
      const remGp = Math.round(((purseCp(actor) / 100) - plan.cost) * 100) / 100;
      pills.push(`<span class="aa-delta-pill${remGp < 0 ? " is-bad" : ""}">${esc(loc("Forge.DeltaPurse", { gp: remGp.toLocaleString(game.i18n.lang) }))}</span>`);
    }
    const curW = Number(item?.system?.weight?.value);
    if (Number.isFinite(curW) && curW > 0 && kindKey) {
      const flatW = { aaTelescopicSight: 0.25, aaLongshotSight: 2, aaUnderslungFlamer: 2, aaUnderslungShotgun: 3, aaStock: 0.5, aaHeavyBarrel: 1, aaLightBarrel: -1, aaLightFrame: -2, aaBayonetted: 1, aaPopOutKnife: 0.5, aaPopOutSpear: 1, aaReinforcedArmor: 5, aaPlated: 5, aaSpikedArmor: 5 }[kindKey] || 0;
      let nextW = curW + flatW;
      if (kindKey === "aaLightened" || kindKey === "mithral" || kindKey === "darkwood") nextW = Math.round(curW * 50) / 100;
      else if (kindKey === "aaStrengthened") nextW = Math.round(curW * 150) / 100;
      nextW = Math.max(0.25, Math.round(nextW * 100) / 100);
      const dw = Math.round((nextW - curW) * 100) / 100;
      if (dw !== 0) {
        const sign = dw > 0 ? `+${dw}` : `${dw}`;
        pills.push(`<span class="aa-delta-pill">${esc(loc("Forge.DeltaWeight", { from: curW, to: nextW, delta: sign }))}</span>`);
      }
    }
    const statMap = {
      aaDefensive: [["AC", "+1"]], aaBolstered: [["AC", "+1"]], aaShielded: [["AC", "+1"]],
      aaKeenBalance: [["Atk", "+1"]],
      aaHeavyStriking: [["Dmg", "+1"]], aaHeated: [["Dmg", "+1dW🔥"]], aaFrozen: [["Dmg", "+1d4❄️"]],
      aaSlaying: [["Dmg", "+2d6"]], aaVengeful: [["Dmg", "+1d6"]],
      "fimr:precision": [["Atk", "+1"]], "fimr:might": [["Dmg", "+1"]], "fimr:defense": [["AC", "+1"]],
      "fimr:fire": [["Dmg", "+1d6🔥"]], "fimr:frost": [["Dmg", "+1d6❄️"]], "fimr:lightning": [["Dmg", "+1d6⚡"]],
      "fimr:necrotic": [["Dmg", "+1d6💀"]], "fimr:thunder": [["Dmg", "+1d6🔊"]], "fimr:sanctified": [["Dmg", "+1d6✨"]],
      "fimr:hatred": [["Dmg", "+1d6"]]
    };
    if (kindKey && statMap[kindKey]) {
      for (const [sKind, delta] of statMap[kindKey]) {
        pills.push(`<span class="aa-delta-pill is-good">${esc(loc(`Forge.Delta${sKind}`, { delta }))}</span>`);
      }
    } else if (kind === "enchant" && /^magic[123]$/.test(String(kindKey || ""))) {
      const b = `+${kindKey.slice(-1)}`;
      pills.push(`<span class="aa-delta-pill is-good">${esc(loc("Forge.DeltaAtk", { delta: b }))}</span>`);
      pills.push(`<span class="aa-delta-pill is-good">${esc(loc("Forge.DeltaDmg", { delta: b }))}</span>`);
    } else if (kind === "arcane" && Number(tier) > 0) {
      const b = `+${tier}`;
      pills.push(`<span class="aa-delta-pill is-good">${esc(loc("Forge.DeltaAtk", { delta: b }))}</span>`);
    }
    return pills.length ? `<div class="aa-preview-deltas">${pills.join("")}</div>` : "";
  }

  static previewHTML(kind, plan, pay = true, opts = {}) {
    if (plan.error) return `<p class="aa-preview aa-bad" data-preview="${kind}"><i class="fa-solid fa-triangle-exclamation" inert></i> ${esc(plan.error)}</p>`;
    const matDoc = plan.kitItem ?? plan.ingotItem ?? plan.runeItem ?? plan.stoneItem;
    const matQty = Number(matDoc?.system?.quantity) || 0;
    const matBase = plan.kitName ?? plan.ingotName;
    const matUsed = matBase ? `${matBase}${matQty > 1 ? ` (×${matQty})` : ""}` : null;
    const cost = !pay ? loc("Forge.Free")
      : matUsed && plan.cost <= 0 ? loc("Forge.UseKit", { kit: matUsed })
      : matUsed ? `${loc("Forge.UseKit", { kit: matUsed })} + ${loc("Forge.Cost", { cost: plan.cost.toLocaleString(game.i18n.lang) })}`
      : loc("Forge.Cost", { cost: plan.cost.toLocaleString(game.i18n.lang) });
    const extra = plan.craft && plan.time ? ` · ${plan.craft} (${plan.time})` : "";
    const deltas = ForgeApp.previewDeltas(kind, plan, pay, opts);
    const note = commissionPreviewNote(kind, plan, opts.merchant ?? null, opts.item ?? null);
    const noteHTML = note ? `<p class="aa-preview-note"><i class="fa-solid fa-hourglass-half" inert></i> ${esc(note)}</p>` : "";
    return `<div class="aa-preview" data-preview="${kind}"><p class="aa-preview-main"><i class="fa-solid fa-scroll" inert></i> ${esc(cost)}${esc(extra)} · ${esc(loc("Forge.Becomes", { name: plan.name }))}</p>${deltas}${noteHTML}</div>`;
  }

  async _renderHTML() {
    const a = this.actor;
    if (!a) {
      const gmQuick = game.user?.isGM ? `<div class="aa-wb-acts"><button type="button" class="wb-btn" data-action="openMerchants"><i class="fa-solid fa-store" inert></i> ${esc(loc("Merchant.Title"))}</button><button type="button" class="wb-btn" data-action="openLoot"><i class="fa-solid fa-treasure-chest" inert></i> ${esc(loc("Loot.Title"))}</button></div>` : "";
      return `<div class="aa-wb"><div class="aa-wb-empty is-tall"><i class="fa-solid fa-user-slash" inert></i><p>${esc(loc("Forge.NoActor"))}</p>${gmQuick}</div></div>`;
    }
    const st = this.state();
    const actors = this._availableActors(a);
    const actorSel = actors.length > 1
      ? `<select name="actorId" class="aa-actor-select">${actors.map(x => opt(x.id, x.name, a.id)).join("")}</select>`
      : `<strong>${esc(a.name)}</strong>`;
    const mgBadge = (st.m && isMeatgrinder("merchants")) ? ` <span class="aa-gs-chip is-bad" data-tooltip="${esc(loc("Merchant.MeatgrinderTip"))}"><i class="fa-solid fa-skull-crossbones" inert></i> ${esc(loc("Merchant.MeatgrinderBadge"))}</span>` : "";
    const toolBtn = (action, icon, label) => `<button type="button" class="wb-btn is-icon aa-forge-manual-btn" data-action="${action}" data-tooltip="${esc(label)}" aria-label="${esc(label)}"><i class="${icon}" inert></i></button>`;
    const tools = (game.user?.isGM ? toolBtn("openMerchants", "fa-solid fa-store", loc("Merchant.Title")) + toolBtn("openLoot", "fa-solid fa-treasure-chest", loc("Loot.Title")) : "")
      + toolBtn("openManual", "fa-solid fa-book-open", loc("Forge.ManualTip"));
    const head = wbPlaque({
      img: a.img,
      title: loc("Forge.Title"),
      sub: `<span>${esc(loc("Workbench.WorkingFor"))}</span>${actorSel}${mgBadge}`,
      purse: `<div class="aa-wb-plaque-side">${wbPurse(a)}<div class="aa-wb-tools">${tools}</div></div>`,
      emblem: "\\f6e3"
    });
    const mGmCtrls = (st.m && game.user?.isGM)
      ? `<div class="aa-wb-acts"><button type="button" class="wb-btn is-icon" data-action="rerollShop" data-tooltip="${esc(loc("Merchant.RerollDayBtn"))}" aria-label="${esc(loc("Merchant.RerollDayBtn"))}"><i class="fa-solid fa-dice" inert></i></button><button type="button" class="wb-btn is-icon" data-action="openShopForAll" data-tooltip="${esc(loc("Merchant.OpenForAllBtn"))}" aria-label="${esc(loc("Merchant.OpenForAllBtn"))}"><i class="fa-solid fa-users" inert></i></button></div>`
      : "";
    const mMeta = st.m ? [
      `<span><i class="fa-solid fa-location-dot" inert></i>${esc(loc(`Merchant.Settlement.${st.m.settlement}`))}</span>`,
      `<span><i class="fa-solid fa-user" inert></i>${esc(loc(`Merchant.Specialty.${st.m.specialty}`))}</span>`,
      st.m.priceMult !== 1 ? `<span data-tooltip="${esc(loc("Merchant.PriceMultLabel"))}"><i class="fa-solid fa-scale-unbalanced" inert></i>×${esc(st.m.priceMult)}</span>` : "",
      guideBargain(st.m.specialty).pct ? `<span class="aa-guide-bargain" data-tooltip="${esc(guideBargain(st.m.specialty).text || loc("Merchant.GuideBargain", { name: guideBargain(st.m.specialty).label }))}"><i class="fa-solid fa-handshake" inert></i>−${esc(guideBargain(st.m.specialty).pct)} %</span>` : "",
      st.m.allowCraft ? `<span class="aa-work-${esc(st.m.workMode ?? "timed")}" data-tooltip="${esc(loc(`Merchant.WorkModeHint.${st.m.workMode ?? "timed"}`))}"><i class="fa-solid ${st.m.workMode === "instant" ? "fa-bolt" : "fa-hourglass-half"}" inert></i>${esc(loc(`Merchant.WorkMode.${st.m.workMode ?? "timed"}`))}</span>` : ""
    ].join("") : "";
    const mBanner = st.m ? `<div class="aa-wb-sign"><i class="fa-solid fa-store" inert></i><div class="aa-wb-sign-text"><div class="aa-wb-sign-name">${esc(st.m.name)}</div><div class="aa-wb-sign-meta">${mMeta}</div>${st.m.notes ? `<div class="aa-wb-sign-notes">${esc(st.m.notes)}</div>` : ""}</div><span class="aa-wb-spacer"></span>${mGmCtrls}</div>` : "";
    this._shownTab = st.tab;
    const tabCounts = { upgrades: st.uItems.length, enchant: st.items.length, arcane: st.aItems.length, nybor: st.nItems.length, runestones: st.rsItems.length, brands: st.bItems.length, materials: st.mats.length, rounds: st.rItems.length, shop: st.shopItems.length };
    const idx = [];
    for (const t of st.visibleTabs) {
      if (t.id === "shop" && idx.length) idx.push({ sep: true });
      idx.push({ id: t.id, icon: t.icon, label: loc(t.label), count: tabCounts[t.id] ?? 0, tooltip: !(tabCounts[t.id] ?? 0) ? loc("Forge.TabEmpty") : "" });
    }
    const tabs = wbIndex(idx, st.tab);

    let panel = "";
    let foot = "";
    if (st.tab === "upgrades") {
      if (!st.uItems.length) {
        panel = `<p class="aa-muted">${esc(loc("Upgrade.Nothing"))}</p>`;
      } else {
        const plan = this._adjPlan(upgradePlan(a, st.uitem, st.uprop, st.uoption, st.upay));
        const uLabel = (d) => {
          const c = merchantPrice(nextUpgradeCost(d, st.uitem), st.m);
          const rk = d.maxLevel > 1 ? ` R${armorTier(st.uitem, d.key) + 1}` : "";
          return `${loc(`Prop.${d.key}`)}${rk} · ${loc(`Upgrade.Craft.${d.craft}`)} (${d.perUnit ? loc("Upgrade.PerUnitCost", { cost: c }) : `${c.toLocaleString(game.i18n.lang)} ${loc("Coin.gp")}`})`;
        };
        const uApplied = appliedUpgrades(st.uitem);
        const uAppliedHtml = uApplied.length
          ? `<div class="aa-forge-pills" style="margin:4px 0 8px;">${uApplied.map(p => {
              const rk = Number(st.uitem?.flags?.[MODULE_ID]?.props?.[p]);
              return `<span class="aa-forge-pill">${esc(loc(`Prop.${p}`))}${rk > 1 ? ` +${rk}` : ""} <button type="button" class="aa-brand-del" data-action="removeUpgrade" data-prop="${esc(p)}" data-tooltip="${esc(loc("Upgrade.DoRemove"))}"><i class="fa-solid fa-xmark" inert></i></button></span>`;
            }).join("")}</div>`
          : "";
        const uFilterBar = `<div class="aa-forge-filters"><input type="search" name="uSearch" value="${esc(st.uSearch)}" placeholder="${esc(loc("Upgrade.SearchPlaceholder"))}"><label class="aa-check"><input type="checkbox" name="uAffordable"${st.uAffordable ? " checked" : ""}> ${esc(loc("Forge.AffordableOnly"))}</label></div>`;
        const isGun = isLLFirearm(st.uitem);
        const curLLB = st.uitem?.flags?.[MODULE_ID]?.llBrand ?? "";
        const selLLB = this.sel.llBrand ?? (curLLB || LL_BRANDS[0].key);
        const brandCost = st.upay ? merchantPrice(Math.max(1, Math.round((Number(st.uitem?.system?.price?.value) || 100) * 0.25)), st.m) : 0;
        const curLLQ = llQualityOf(st.uitem);
        const selLLQ = this.sel.llQuality ?? curLLQ;
        const llQuals = ["broken", "poor", "average", "premium"];
        const llBrandBox = isGun
          ? `<div class="aa-forge-section" style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08);">`
            + field(loc("LLBrand.Select"), `<select name="llBrand">${LL_BRANDS.map(b => opt(b.key, `${b.en} (×${b.costMult})`, selLLB)).join("")}</select>`)
            + `<p class="aa-prop-rule"><i class="fa-solid fa-industry" inert></i> ${esc(loc(`LLBrand.Desc.${selLLB}`))}</p>`
            + `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;margin-bottom:8px;">`
            + `<button type="button" class="aa-forge-cta" data-action="applyLLBrand"><i class="fa-solid fa-stamp" inert></i> ${esc(loc("LLBrand.ApplyBtn", { cost: brandCost }))}</button>`
            + (curLLB ? `<button type="button" class="aa-forge-cta" data-action="removeLLBrand"><i class="fa-solid fa-xmark" inert></i> ${esc(loc("LLBrand.RemoveBtn"))}</button>` : "")
            + `</div>`
            + field(loc("LLQuality.Select"), `<select name="llQuality">${llQuals.map(q => opt(q, loc(`LLQuality.${q}`), selLLQ)).join("")}</select>`)
            + `<p class="aa-prop-rule"><i class="fa-solid fa-award" inert></i> ${esc(loc(`LLQuality.Desc.${selLLQ}`))}</p>`
            + `<button type="button" class="aa-forge-cta" data-action="applyLLQuality"><i class="fa-solid fa-check" inert></i> ${esc(loc("LLQuality.ApplyBtn"))}</button>`
            + `</div>`
          : "";
        panel = `<p class="aa-hint">${esc(loc("Upgrade.Hint"))}</p>`
          + field(loc("Forge.Item"), `<select name="uitem">${st.uItems.map(i => opt(i.id, itemOptLabel(i), st.uitem?.id)).join("")}</select>`)
          + ForgeApp.itemStatusHTML(st.uitem)
          + uAppliedHtml
          + uFilterBar
          + (st.uOpts.length ? field(loc("Upgrade.Select"), `<select name="uprop">${st.uOpts.map(d => opt(d.key, uLabel(d), st.uprop)).join("")}</select>`) : `<p class="aa-muted">${esc(loc("Upgrade.NoMatch"))}</p>`)
          + (st.uprop ? `<p class="aa-prop-rule">${propIcon(st.uprop)} ${esc(propTooltip(st.uprop))}</p>` : "")
          + field(loc("Upgrade.Terrain"), `<select name="uterrain">${TERRAINS.map(t => opt(t, loc(`Terrain.${t}`), st.uterrain)).join("")}</select>`, st.udef?.optionKind !== "terrain")
          + field(loc("Forge.Creature"), `<select name="ucreature">${st.uCreatureList.map(c => opt(c, loc(`Creature.${c}`), st.ucreature)).join("")}</select>`, !["creature", "detectCreature", "attractCreature"].includes(st.udef?.optionKind))
          + field(loc("Forge.Damage"), `<select name="udamage">${st.uDamageList.map(d => opt(d, loc(`Damage.${d}`), st.udamage)).join("")}</select>`, !["resistDamage", "elemDamage"].includes(st.udef?.optionKind))
          + field(loc("Forge.Skill"), `<select name="uskill">${GHESH_SKILLS.map(k => opt(k, loc(`Skill.${k}`), st.uskill)).join("")}</select>`, st.udef?.optionKind !== "skill")
          + `<label class="aa-check"><input type="checkbox" name="upay"${st.upay ? " checked" : ""}> ${esc(loc("Forge.Pay"))}</label>`
          + ForgeApp.previewHTML("upgrade", plan, st.upay, { merchant: st.m, actor: a, item: st.uitem, kindKey: st.uprop })
          + `<button type="button" class="aa-forge-cta" data-action="upgrade"${plan.error ? " disabled" : ""}><i class="fa-solid fa-wrench" inert></i> ${esc(loc("Upgrade.Do"))}</button>`
          + llBrandBox;
      }
    } else if (st.tab === "enchant") {
      if (!st.items.length) {
        panel = `<p class="aa-muted">${esc(loc("Forge.NothingToEnchant"))}</p>`;
      } else {
        const plan = this._adjPlan(enchantPlan(a, st.item, st.prop, st.choice, st.mode, st.epay));
        panel = `<p class="aa-hint">${esc(loc("Forge.EnchantHint", { weapon: ENCHANT_COST.weapon, ammo: ENCHANT_COST.ammo }))}</p>`
          + field(loc("Forge.Item"), `<select name="item">${st.items.map(i => opt(i.id, itemOptLabel(i), st.item?.id)).join("")}</select>`)
          + ForgeApp.itemStatusHTML(st.item)
          + field(loc("Forge.Prop"), `<select name="prop">${ENCHANTS.map(k => opt(k, loc(`Prop.${k}`), st.prop)).join("")}</select>`)
          + `<p class="aa-prop-rule">${propIcon(st.prop)} ${esc(propTooltip(st.prop))}</p>`
          + field(loc("Forge.Damage"), `<select name="damage">${(DAMAGE_FOR[st.prop] ?? []).map(t => opt(t, loc(`Damage.${t}`), st.damage)).join("")}</select>`, !DAMAGE_FOR[st.prop])
          + field(loc("Forge.Creature"), `<select name="creature">${CREATURES.map(t => opt(t, loc(`Creature.${t}`), st.creature)).join("")}</select>`, st.prop !== "aaSlaying")
          + field(loc("Forge.Mode"), `<select name="mode">${opt("craft", loc("Enchant.Mode.craft"), st.mode)}${opt("buy", loc("Enchant.Mode.buy"), st.mode)}</select>`, !!plan.runeItem)
          + `<label class="aa-check"><input type="checkbox" name="epay"${st.epay ? " checked" : ""}> ${esc(loc("Forge.Pay"))}</label>`
          + ForgeApp.previewHTML("enchant", plan, st.epay, { merchant: st.m, actor: a, item: st.item, kindKey: st.prop })
          + `<button type="button" class="aa-forge-cta" data-action="enchant"${plan.error ? " disabled" : ""}><i class="fa-solid fa-wand-sparkles" inert></i> ${esc(loc("Forge.DoEnchant"))}</button>`;
      }
    } else if (st.tab === "arcane") {
      if (!st.aItems.length) {
        panel = `<p class="aa-muted">${esc(loc("Arcane.Nothing"))}</p>`;
      } else {
        const slots = arcaneSlots(st.aitem);
        const list = arcaneListOf(st.aitem);
        const slotInfo = loc("Arcane.Slots", { minor: slots.minor, major: slots.major });
        const dPlan = this._adjPlan(disenchantPlan(a, st.aitem, st.apay), st.apay);
        panel = `<p class="aa-hint">${esc(loc("Arcane.Hint"))}</p>`
          + field(loc("Forge.Item"), `<select name="aitem">${st.aItems.map(i => opt(i.id, itemOptLabel(i), st.aitem?.id)).join("")}</select>`)
          + ForgeApp.itemStatusHTML(st.aitem)
          + `<p class="aa-prop-rule"><i class="fa-solid fa-circle-info" inert></i> ${esc(slotInfo)}</p>`;
        panel += `<div class="aa-forge-filters"><input type="search" name="aSearch" value="${esc(st.aSearch)}" placeholder="${esc(loc("Arcane.SearchPlaceholder"))}"><label class="aa-check"><input type="checkbox" name="aAffordable"${st.aAffordable ? " checked" : ""}> ${esc(loc("Forge.AffordableOnly"))}</label></div>`;
        if (!st.aOpts.length) {
          panel += `<p class="aa-muted">${esc(loc(st.aSearch || st.aAffordable ? "Arcane.NoMatch" : "Arcane.Full"))}</p>`;
        } else {
          const plan = this._adjPlan(arcanePlan(a, st.aitem, st.akey, st.atier, st.achoice, st.amode, st.apay));
          const aLabel = (d) => `${loc(`Arcane.Name.${d.key}`)} (${loc(`Arcane.Slot.${d.slot}`)}${d.attunement ? `, ${loc("Arcane.AttuneTag")}` : ""})`;
          const tierOpts = (st.adef?.tiers ?? []).map((t, idx) => ({ idx, label: `${t.label} (${merchantPrice(t.cost, st.m).toLocaleString(game.i18n.lang)} ${loc("Coin.gp")})` })).filter(t => t.idx >= st.minTier && t.idx <= st.maxArcIdx);
          panel += field(loc("Arcane.Select"), `<select name="akey">${st.aOpts.map(d => opt(d.key, aLabel(d), st.akey)).join("")}</select>`)
            + (st.akey ? `<p class="aa-prop-rule"><i class="fa-solid fa-hat-wizard" inert></i> ${esc(loc(`Arcane.Desc.${st.akey}`))}</p>` : "")
            + field(loc("Arcane.Tier"), `<select name="atier">${tierOpts.map(t => opt(String(t.idx), t.label, String(st.atier))).join("")}</select>`, !st.adef?.tiers)
            + field(loc("Forge.Damage"), `<select name="adamage">${ARCANE_DAMAGE_TYPES.map(t => opt(t, loc(`Damage.${t}`), st.adamage)).join("")}</select>`, st.adef?.choice !== "damage")
            + field(loc("Forge.Creature"), `<select name="acreature">${ARCANE_CREATURE_TYPES.map(t => opt(t, loc(`Creature.${t}`), st.acreature)).join("")}</select>`, st.adef?.choice !== "creature")
            + field(loc("Forge.Mode"), `<select name="amode">${opt("craft", loc("Enchant.Mode.craft"), st.amode)}${opt("buy", loc("Enchant.Mode.buy"), st.amode)}</select>`)
            + `<label class="aa-check"><input type="checkbox" name="apay"${st.apay ? " checked" : ""}> ${esc(loc("Forge.Pay"))}</label>`
            + ForgeApp.previewHTML("arcane", plan, st.apay, { merchant: st.m, actor: a, item: st.aitem, kindKey: st.akey, tier: st.atier })
            + `<button type="button" class="aa-forge-cta" data-action="arcane"${plan.error ? " disabled" : ""}><i class="fa-solid fa-hat-wizard" inert></i> ${esc(loc("Arcane.Do"))}</button>`;
        }
        if (list.length) {
          panel += `<button type="button" data-action="disenchant"${dPlan.error ? " disabled" : ""} style="margin-top:6px;"><i class="fa-solid fa-ban" inert></i> ${esc(loc("Arcane.DoDisenchant", { cost: st.apay ? dPlan.cost.toLocaleString(game.i18n.lang) : 0 }))}</button>`;
        }
      }
    } else if (st.tab === "nybor") {
      if (!st.nItems.length) {
        panel = `<p class="aa-muted">${esc(loc("Nybor.Nothing"))}</p>`;
      } else {
        const nSlots = nyborSlots(st.nitem);
        const nList = nyborListOf(st.nitem);
        const slotInfo = loc("Nybor.Slots", { major: nSlots.major, common: nSlots.common });
        const curListHtml = nList.length
          ? `<div class="aa-forge-pills" style="margin:4px 0 8px;">${nList.map(e => {
              const d = NYBOR_BY_KEY[e.key];
              const gTag = d?.hasGreater && e.tier === "rare" ? ` (${loc("Nybor.Greater")})` : "";
              return `<span class="aa-forge-pill is-magic">${esc(loc(`Nybor.Name.${e.key}`))}${esc(gTag)} <button type="button" class="aa-brand-del" data-action="nyborRemove" data-key="${esc(e.key)}" data-tooltip="${esc(loc("Nybor.DoRemove"))}"><i class="fa-solid fa-xmark" inert></i></button></span>`;
            }).join("")}</div>`
          : "";
        panel = `<p class="aa-hint">${esc(loc("Nybor.Hint"))}</p>`
          + field(loc("Forge.Item"), `<select name="nitem">${st.nItems.map(i => opt(i.id, itemOptLabel(i), st.nitem?.id)).join("")}</select>`)
          + ForgeApp.itemStatusHTML(st.nitem)
          + curListHtml
          + `<p class="aa-prop-rule"><i class="fa-solid fa-circle-info" inert></i> ${esc(slotInfo)}</p>`
          + field(loc("Nybor.FilterKind"), `<select name="nkind">${["all", "prefix", "suffix", "class", "common", "sentient", "curse"].filter(k => (k !== "curse" && k !== "sentient") || !st.m).map(k => opt(k, loc(`Nybor.Kind.${k}`), st.nkind)).join("")}</select>`)
          + `<div class="aa-forge-filters"><input type="search" name="nSearch" value="${esc(st.nSearch)}" placeholder="${esc(loc("Nybor.SearchPlaceholder"))}"><label class="aa-check"><input type="checkbox" name="nAffordable"${st.nAffordable ? " checked" : ""}> ${esc(loc("Forge.AffordableOnly"))}</label></div>`;
        if (!st.nOpts.length) {
          panel += `<p class="aa-muted">${esc(loc(st.nSearch || st.nAffordable ? "Nybor.NoMatch" : "Nybor.Full"))}</p>`;
        } else {
          const plan = this._adjPlan(nyborPlan(a, st.nitem, st.nkey, st.ntier, st.nchoice, st.nmode, st.npay), st.npay, true);
          const nLabel = (d) => `${loc(`Nybor.Name.${d.key}`)} (${loc(`Nybor.Kind.${d.kind}`)})`;
          const tierDisabled = !st.ndef?.hasGreater || st.ndef?.forceRare || !!st.existingNyb;
          const descKey = st.ntier === "rare" && st.ndef?.hasGreater ? `Nybor.DescGreater.${st.nkey}` : `Nybor.Desc.${st.nkey}`;
          const descTxt = st.nkey ? (loc(descKey) !== `AA.${descKey}` ? loc(descKey) : loc(`Nybor.Desc.${st.nkey}`)) : "";
          panel += field(loc("Nybor.Select"), `<select name="nkey">${st.nOpts.map(d => opt(d.key, nLabel(d), st.nkey)).join("")}</select>`)
            + (descTxt ? `<p class="aa-prop-rule"><i class="fa-solid fa-wand-sparkles" inert></i> ${esc(descTxt)}</p>` : "")
            + field(loc("Nybor.Tier"), `<select name="ntier">${opt("uncommon", loc("Rarity.uncommon"), st.ntier)}${st.maxNybTier === "rare" ? opt("rare", `${loc("Rarity.rare")} (${loc("Nybor.Greater")})`, st.ntier) : ""}</select>`, tierDisabled)
            + field(loc("Forge.Creature"), `<select name="ncreature">${NYBOR_CREATURE_TYPES.map(t => opt(t, loc(`Creature.${t}`), st.ncreature)).join("")}</select>`, st.ndef?.choice !== "creature")
            + field(loc("Forge.Mode"), `<select name="nmode">${opt("craft", loc("Enchant.Mode.craft"), st.nmode)}${opt("buy", loc("Enchant.Mode.buy"), st.nmode)}</select>`)
            + `<label class="aa-check"><input type="checkbox" name="npay"${st.npay ? " checked" : ""}> ${esc(loc("Forge.Pay"))}</label>`
            + ForgeApp.previewHTML("nybor", plan, st.npay, { merchant: st.m, actor: a, item: st.nitem, kindKey: st.nkey, tier: st.ntier })
            + `<button type="button" class="aa-forge-cta" data-action="nyborApply"${plan.error ? " disabled" : ""}><i class="fa-solid fa-wand-sparkles" inert></i> ${esc(loc("Nybor.Do"))}</button>`;
        }
      }
    } else if (st.tab === "runestones") {
      if (!st.rsItems.length) {
        panel = `<p class="aa-muted">${esc(loc("Rune.Nothing"))}</p>`;
      } else {
        const affixed = affixedRunestone(st.rsitem);
        const plan = this._adjPlan(runestonePlan(a, st.rsitem, st.rskey, st.rschoice, st.rsmode, st.rspay));
        const rLabel = (r) => `${r.book === "fimr" ? `[${loc("Rune.FimrTag")}] ` : ""}${loc(`Rune.Name.${r.key}`)} · ${loc(`Rarity.${r.rarity}`)} (${merchantPrice(st.rsmode === "craft" ? Math.round(r.cost / 2) : r.cost, st.m).toLocaleString(game.i18n.lang)} ${loc("Coin.gp")})`;
        panel = `<p class="aa-hint">${esc(loc("Rune.Hint"))}</p>`
          + field(loc("Forge.Item"), `<select name="rsitem">${st.rsItems.map(i => opt(i.id, itemOptLabel(i), st.rsitem?.id)).join("")}</select>`)
          + ForgeApp.itemStatusHTML(st.rsitem);
        if (affixed) {
          panel += `<p class="aa-prop-rule"><i class="fa-solid fa-scroll" inert></i> ${esc(loc("Rune.Affixed", { rune: loc(`Rune.Name.${affixed.key}`) }))} — ${esc(loc(`Rune.Desc.${affixed.key}`))}</p>`
            + `<button type="button" data-action="removeRunestone"><i class="fa-solid fa-ban" inert></i> ${esc(loc("Rune.DoRemove"))}</button>`;
        } else {
          panel += `<div class="aa-forge-filters"><input type="search" name="rsSearch" value="${esc(st.rsSearch)}" placeholder="${esc(loc("Rune.SearchPlaceholder"))}"><select name="rsSource">${opt("all", loc("Rune.SourceAll"), st.rsSource)}${opt("fimr", loc("Rune.SourceFimr"), st.rsSource)}${opt("armorer", loc("Rune.SourceArmorer"), st.rsSource)}</select><label class="aa-check"><input type="checkbox" name="rsAffordable"${st.rsAffordable ? " checked" : ""}> ${esc(loc("Forge.AffordableOnly"))}</label></div>`
            + (st.rsOpts.length ? field(loc("Rune.Select"), `<select name="rskey">${st.rsOpts.map(r => opt(r.key, rLabel(r), st.rskey)).join("")}</select>`) : `<p class="aa-muted">${esc(loc("Rune.NoMatch"))}</p>`)
            + (st.rskey ? `<p class="aa-prop-rule"><i class="fa-solid fa-scroll" inert></i> ${esc(loc(`Rune.Desc.${st.rskey}`))}</p>` : "")
            + field(loc("Forge.Damage"), `<select name="rselement">${RUNESTONE_ELEMENTS.map(t => opt(t, loc(`Damage.${t}`), st.rselement)).join("")}</select>`, st.rsdef?.choice !== "element")
            + field(loc("Rune.Creature"), `<select name="rscreature">${RUNESTONE_CREATURES.map(c => opt(c, loc(`Creature.${c}`), st.rscreature)).join("")}</select>`, st.rsdef?.choice !== "creature")
            + field(loc("Forge.Mode"), `<select name="rsmode">${opt("craft", loc("Enchant.Mode.craft"), st.rsmode)}${opt("buy", loc("Enchant.Mode.buy"), st.rsmode)}</select>`, !!plan.stoneItem)
            + `<label class="aa-check"><input type="checkbox" name="rspay"${st.rspay ? " checked" : ""}> ${esc(loc("Forge.Pay"))}</label>`
            + ForgeApp.previewHTML("runestone", plan, st.rspay, { merchant: st.m, actor: a, item: st.rsitem, kindKey: st.rskey, choice: st.rschoice })
            + `<button type="button" class="aa-forge-cta" data-action="runestone"${plan.error ? " disabled" : ""}><i class="fa-solid fa-scroll" inert></i> ${esc(loc("Rune.Do"))}</button>`;
        }
      }
    } else if (st.tab === "brands") {
      if (!st.bItems.length) {
        panel = `<p class="aa-muted">${esc(loc("Brand.Nothing"))}</p>`;
      } else {
        const milestoneGrid = BRAND_MILESTONES.map(lvl => {
          const ex = st.bExisting.find(b => b.level === lvl);
          const active = st.bLvl >= lvl;
          const badgeCls = ex ? (active ? "is-active" : "is-dormant") : "is-empty";
          const statusTxt = ex ? loc(active ? "Brand.ActiveTag" : "Brand.DormantTag", { level: lvl }) : loc("Brand.EmptySlot");
          const chTxt = ex?.choice ? ` (${loc(`Damage.${ex.choice}`)})` : "";
          const nameTxt = ex ? `${loc(`Brand.Name.${ex.key}`)}${chTxt}` : "—";
          const delBtn = ex ? `<button type="button" class="aa-brand-del" data-action="removeBrand" data-level="${lvl}" data-tooltip="${esc(loc("Brand.DoRemove"))}"><i class="fa-solid fa-xmark" inert></i></button>` : "";
          return `<div class="aa-brand-slot ${badgeCls}">`
            + `<div class="aa-brand-slot-head"><strong>${esc(loc("Brand.Milestone", { level: lvl }))}</strong><span class="aa-brand-status">${esc(statusTxt)}</span>${delBtn}</div>`
            + `<div class="aa-brand-slot-name">${esc(nameTxt)}</div>`
            + `</div>`;
        }).join("");
        const loreBox = st.bLore
          ? `<blockquote class="aa-lore"><strong>${esc(loc("Brand.LoreTitle"))}:</strong> ${esc(st.bLore)}</blockquote>`
          : `<p class="aa-muted" style="font-size:0.85em;">${esc(loc("Brand.NoLoreYet"))}</p>`;
        panel = `<p class="aa-hint">${esc(loc("Brand.Hint", { level: st.bLvl }))}</p>`
          + field(loc("Forge.Item"), `<select name="bitem">${st.bItems.map(i => opt(i.id, itemOptLabel(i), st.bitem?.id)).join("")}</select>`)
          + ForgeApp.itemStatusHTML(st.bitem)
          + `<div class="aa-brand-grid">${milestoneGrid}</div>`
          + field(loc("Brand.MilestoneLabel"), `<select name="bmilestone">${BRAND_MILESTONES.map(lvl => opt(String(lvl), loc("Brand.Milestone", { level: lvl }), String(st.bmilestone))).join("")}</select>`)
          + `<div class="aa-forge-filters"><input type="search" name="bSearch" value="${esc(st.bSearch)}" placeholder="${esc(loc("Brand.SearchPlaceholder"))}"></div>`
          + (st.bOpts.length
            ? field(loc("Brand.Select"), `<select name="bkey">${st.bOpts.map(b => opt(b.key, loc(`Brand.Name.${b.key}`), st.bkey)).join("")}</select>`)
              + (st.bkey ? `<p class="aa-prop-rule"><i class="fa-solid fa-fire-flame-curved" inert></i> ${esc(loc(`Brand.Desc.${st.bkey}`))}</p>` : "")
              + field(loc("Forge.Damage"), `<select name="belem">${BRAND_ELEMENTS.map(t => opt(t, loc(`Damage.${t}`), st.belem)).join("")}</select>`, st.bdef?.choice !== "element")
              + `<div class="aa-brand-actions">`
              + `<button type="button" data-action="rollBrand"><i class="fa-solid fa-dice-d20" inert></i> ${esc(loc("Brand.RollBtn"))}</button>`
              + `<button type="button" class="aa-forge-cta" data-action="applyBrand"><i class="fa-solid fa-fire-flame-curved" inert></i> ${esc(loc("Brand.Do"))}</button>`
              + `</div>`
            : `<p class="aa-muted">${esc(loc(st.bSearch ? "Brand.NoMatch" : "Brand.NoEligible"))}</p>`)
          + `<div class="aa-lore-box">${loreBox}<button type="button" data-action="inscribeLore"><i class="fa-solid fa-feather-pointed" inert></i> ${esc(loc(st.bLore ? "Brand.RegenerateLore" : "Brand.GenerateLore"))}</button></div>`;
      }
    } else if (st.tab === "materials") {
      if (!st.mats.length) {
        panel = `<p class="aa-muted">${esc(loc("Forge.NothingMaterial"))}</p>`;
      } else {
        const availIngot = st.material ? findMaterialIngot(a, st.material) : null;
        const plan = this._adjPlan(materialPlan(a, st.mitem, st.material, st.pay, st.mchoice, st.mUseIngot));
        const matFlag = st.mitem?.flags?.[MODULE_ID]?.material;
        const mwFlag = st.mitem?.flags?.[MODULE_ID]?.masterwork;
        const remMatBtn = (matFlag || mwFlag)
          ? `<div style="margin:4px 0 8px;"><button type="button" data-action="removeMaterial"><i class="fa-solid fa-ban" inert></i> ${esc(loc("Material.DoRemove"))}</button></div>`
          : "";
        const mCatOpts = ["all", "metal", "wood", "cloth", "crystal"].map(k => opt(k, loc(`Forge.MatCat.${k}`), st.mCat)).join("");
        const mEffOpts = ["all", "ac", "crit", "stealth", "creature"].map(k => opt(k, loc(`Forge.MatEff.${k}`), st.mEff)).join("");
        const ingotCheck = availIngot
          ? `<label class="aa-check"><input type="checkbox" name="mUseIngot"${st.mUseIngot ? " checked" : ""}> ${esc(loc("Forge.UseIngot", { name: availIngot.name, value: Number(availIngot.system?.price?.value) || 0 }))}</label>`
          : "";
        panel = field(loc("Forge.Item"), `<select name="mitem">${st.mats.map(i => opt(i.id, itemOptLabel(i), st.mitem?.id)).join("")}</select>`)
          + ForgeApp.itemStatusHTML(st.mitem)
          + remMatBtn
          + `<div class="aa-forge-filters"><input type="search" name="mSearch" value="${esc(st.mSearch)}" placeholder="${esc(loc("Material.SearchPlaceholder"))}"><select name="mCat">${mCatOpts}</select><select name="mEff">${mEffOpts}</select><label class="aa-check"><input type="checkbox" name="mAffordable"${st.mAffordable ? " checked" : ""}> ${esc(loc("Forge.AffordableOnly"))}</label></div>`
          + (st.mOpts.length
            ? field(loc("Forge.Material"), `<select name="material">${st.mOpts.map(m => opt(m, loc(`Material.${m}`), st.material)).join("")}</select>`)
              + (st.material ? `<p class="aa-prop-rule"><i class="fa-solid fa-gem" inert></i> ${esc(loc(`MaterialDesc.${st.material}`))}</p>` : "")
              + field(loc("Forge.Damage"), `<select name="mchoice">${DRAGONHIDE_TYPES.map(t => opt(t, loc(`Damage.${t}`), st.mchoice)).join("")}</select>`, st.material !== "dragonhide")
              + ingotCheck
              + `<label class="aa-check"><input type="checkbox" name="pay"${st.pay ? " checked" : ""}> ${esc(loc("Forge.Pay"))}</label>`
              + ForgeApp.previewHTML("material", plan, st.pay, { merchant: st.m, actor: a, item: st.mitem, kindKey: st.material })
              + `<button type="button" class="aa-forge-cta" data-action="material"${plan.error ? " disabled" : ""}><i class="fa-solid fa-gem" inert></i> ${esc(loc("Forge.DoMaterial"))}</button>`
            : `<p class="aa-muted">${esc(loc("Material.NoMatch"))}</p>`);
      }
    } else if (st.tab === "rounds") {
      if (!st.rItems.length) {
        panel = `<p class="aa-muted">${esc(loc("Forge.NothingRounds"))}</p>`;
      } else {
        const plan = this._adjPlan(roundPlan(a, st.ritem, st.round, st.rqty, st.rpay));
        const label = (k) => { const r = roundOf(k), n = loc(`Round.${k}`); return `${n.charAt(0).toUpperCase()}${n.slice(1)} · ${loc(`DamageType.${r.type}`)} (${loc("Forge.RoundPrice", { cost: merchantPrice(r.cost, st.m), box: r.box })})`; };
        panel = `<p class="aa-hint">${esc(loc("Forge.RoundsHint"))}</p>`
          + field(loc("Forge.Item"), `<select name="ritem">${st.rItems.map(i => opt(i.id, `${i.name} ×${i.system.quantity}`, st.ritem?.id)).join("")}</select>`)
          + field(loc("Forge.Round"), `<select name="round">${st.rOpts.map(k => opt(k, label(k), st.round)).join("")}</select>`)
          + (st.round ? (() => { const r = roundOf(st.round); return `<p class="aa-prop-rule"><i class="fa-solid fa-burst" inert></i> ${esc(loc("DamageType." + r.type))} · ${esc(loc(r.flame ? "Forge.RoundFlameYes" : "Forge.RoundFlameNo"))}</p>`; })() : "")
          + field(loc("Forge.Quantity"), `<input type="number" name="rqty" min="1" max="${Number(st.ritem.system.quantity) || 1}" step="1" value="${st.rqty}">`)
          + `<label class="aa-check"><input type="checkbox" name="rpay"${st.rpay ? " checked" : ""}> ${esc(loc("Forge.Pay"))}</label>`
          + ForgeApp.previewHTML("rounds", plan, st.rpay, { actor: a, item: st.ritem })
          + `<button type="button" class="aa-forge-cta" data-action="rounds"${plan.error ? " disabled" : ""}><i class="fa-solid fa-boxes-packing" inert></i> ${esc(loc("Forge.DoRounds"))}</button>`;
      }
    } else if (st.tab === "shop") {
      const isEs = (game.i18n?.lang ?? "es").startsWith("es");
      const playerGp = Math.floor(purseCp(a) / 100);
      const subTabs = `<div class="aa-wb-seg aa-shop-subtabs" role="tablist">`
        + `<button type="button" role="tab" aria-selected="${st.shopMode === "buy"}" class="${st.shopMode === "buy" ? "is-active" : ""}" data-action="shopMode" data-mode="buy"><i class="fa-solid fa-bag-shopping" inert></i> ${esc(loc("Merchant.SubBuy"))} <b>${st.shopItems.length}</b></button>`
        + `<button type="button" role="tab" aria-selected="${st.shopMode === "sell"}" class="${st.shopMode === "sell" ? "is-active" : ""}" data-action="shopMode" data-mode="sell"><i class="fa-solid fa-hand-holding-dollar" inert></i> ${esc(loc("Merchant.SubSell"))} <b>${st.sellItems.length}</b></button>`
        + `</div>`;
      const metaSpans = (line) => String(line || "").split(" · ").filter(Boolean).slice(0, 4).map(t => `<span>${esc(t)}</span>`).join("");
      const hintIcon = (text) => `<i class="fa-solid fa-circle-info aa-wb-hint-icon" data-tooltip="${esc(text)}" aria-label="${esc(text)}" tabindex="0"></i>`;

      if (st.shopMode === "buy") {
        const availCats = st.m ? new Set(merchantShopItems(st.m, "all").map(i => i.cat)) : null;
        const catPairs = [
          ["weapons", opt("weapons", loc("Merchant.ShopCat.weapons"), st.shopCat)],
          ["armor", opt("armor", loc("Merchant.ShopCat.armor"), st.shopCat)],
          ["oils", opt("oils", loc("Merchant.ShopCat.oils"), st.shopCat)],
          ["bombs", opt("bombs", loc("Merchant.ShopCat.bombs"), st.shopCat)],
          ["potions", opt("potions", loc("Merchant.ShopCat.potions"), st.shopCat)],
          ["herbs", opt("herbs", loc("Merchant.ShopCat.herbs"), st.shopCat)],
          ["ammo", opt("ammo", loc("Merchant.ShopCat.ammo"), st.shopCat)],
          ["materials", opt("materials", loc("Merchant.ShopCat.materials"), st.shopCat)],
          ["wondrous", opt("wondrous", loc("Merchant.ShopCat.wondrous"), st.shopCat)],
          ["gear", opt("gear", loc("Merchant.ShopCat.gear"), st.shopCat)],
          ...["curios", "books", "maps", ...OUTFIT_CATS].map(c => [c, opt(c, loc(`Merchant.ShopCat.${c}`), st.shopCat)])
        ];
        const catOpts = [
          opt("all", loc("Merchant.ShopCat.all"), st.shopCat),
          ...catPairs.filter(([c]) => !availCats || availCats.has(c) || st.shopCat === c).map(([, o]) => o)
        ].join("");
        const sortOpts = [
          opt("name", loc("Merchant.Sort.name"), st.shopSort),
          opt("priceAsc", loc("Merchant.Sort.priceAsc"), st.shopSort),
          opt("priceDesc", loc("Merchant.Sort.priceDesc"), st.shopSort),
          opt("rarity", loc("Merchant.Sort.rarity"), st.shopSort)
        ].join("");
        const gmAllToggle = game.user?.isGM
          ? `<label class="aa-check aa-wb-chip"><input type="checkbox" name="shopAllCatalog"${st.shopAllCatalog ? " checked" : ""}> ${esc(loc("Merchant.ShowAllCatalog"))}</label>`
          : "";
        const payToggle = game.user?.isGM
          ? `<label class="aa-check aa-wb-chip"><input type="checkbox" name="shopPay"${st.shopPay ? " checked" : ""}> ${esc(loc("Forge.Pay"))}</label>`
          : "";
        const affToggle = `<label class="aa-check aa-wb-chip"><input type="checkbox" name="shopAffordable"${st.shopAffordable ? " checked" : ""}> ${esc(loc("Merchant.AffordableOnly"))}</label>`;
        const shopLimit = Math.max(60, Number(this.sel.shopLimit) || 60);
        if (!st.shopAllCatalog && st.m && this.cart.size) {
          const liveById = new Map(merchantDailyItems(st.m, "all").map(x => [x.id, x]));
          for (const [cid, c] of [...this.cart.entries()]) {
            const live = liveById.get(cid);
            if (!live || live.stock <= 0) this.cart.delete(cid);
            else {
              c.stock = live.stock;
              c.maxStock = live.stock;
              c.cost = live.cost;
              if (c.qty > live.stock) c.qty = live.stock;
            }
          }
        }
        const visibleShopItems = st.shopItems.slice(0, shopLimit);
        const rowHTML = (x) => {
          const name = isEs ? x.es : x.en;
          const rawDesc = isEs ? x.entry.esDesc : x.entry.enDesc;
          const gearKey = `Gear.${x.id}`;
          const gearDesc = x.source === "gear" && (game.i18n?.has?.(`AA.${gearKey}`) ?? true) ? loc(gearKey) : "";
          const summary = shopSummary(x);
          const desc = summary || rawDesc || (gearDesc !== `AA.${gearKey}` ? gearDesc : "");
          const cmp = compareWithEquipped(a, x);
          const cmpPill = cmp ? `<span class="aa-cmp ${cmp.better ? "is-better" : "is-worse"}" data-tooltip="${esc(loc("Merchant.CmpTip"))}"><i class="fa-solid ${cmp.better ? "fa-arrow-up" : "fa-arrow-down"}" inert></i> ${esc(cmp.label)}</span>` : "";
          const traits = shopTraits(x);
          const traitCmp = traits.length ? compareTraits(a, x) : null;
          const traitsHTML = traits.length ? `<div class="aa-shop-traits">${traits.map(t => `<span class="aa-trait is-${t.tone}"${t.tip ? ` data-tooltip="${esc(t.tip)}"` : ""}>${t.icon} ${esc(t.label)}</span>`).join("")}</div>` : "";
          const outOfStock = !st.shopAllCatalog && x.stock <= 0;
          const maxAttr = !st.shopAllCatalog && x.stock > 0 ? ` max="${x.stock}"` : ` max="99"`;
          const isOpen = st.shopInspect === x.id;
          let detailHTML = "";
          if (isOpen) {
            const det = inspectShopEntry(x);
            if (det) {
              const statChips = det.stats.map(t => `<span class="aa-wb-tag">${esc(t)}</span>`).join("");
              // La ficha ya explica cada propiedad: la lista aparte solo hace falta si no lo hace.
              const propList = det.props.length && !det.description.includes('class="aa-props"')
                ? `<ul class="aa-shop-prop-list">${det.props.map(pr => `<li>${pr.icon} <strong>${esc(pr.label)}</strong>${pr.rule ? `<span class="aa-muted">${esc(pr.rule)}</span>` : ""}</li>`).join("")}</ul>`
                : "";
              const cmpList = (key, list) => list.length ? `<p class="aa-trait-cmp">${esc(loc(key, { list: list.join(", ") }))}</p>` : "";
              const cmpHTML = traitCmp ? `<div class="aa-trait-cmps"><strong>${esc(loc("Merchant.CmpWith", { name: traitCmp.name }))}</strong>${cmpList("Merchant.CmpGain", traitCmp.gain)}${cmpList("Merchant.CmpLose", traitCmp.lose)}</div>` : "";
              detailHTML = `<div class="aa-shop-detail">${cmpHTML}${statChips ? `<div class="aa-forge-pills">${statChips}</div>` : ""}${propList}${det.description ? `<div class="aa-shop-detail-desc">${det.description}</div>` : ""}</div>`;
            }
          }
          const stock = st.shopAllCatalog ? `<span class="aa-wb-stock"></span>`
            : outOfStock ? `<span class="aa-wb-stock aa-shop-stock is-empty is-low">${esc(loc("Merchant.SoldOut"))}</span>`
              : `<span class="aa-wb-stock aa-shop-left${x.stock <= 1 ? " is-low" : ""}">${esc(x.stock <= 1 ? loc("Merchant.StockLast") : loc("Merchant.StockBadge", { n: x.stock }))}</span>`;
          const meta = summary ? metaSpans(summary) : (desc ? `<span class="aa-wb-meta-text">${esc(desc)}</span>` : "");
          return `<div class="aa-shop-entry${isOpen ? " is-open" : ""}">
            <div class="aa-wb-row aa-shop-row r-${esc(x.rarity || "common")}${outOfStock ? " is-soldout" : ""}">
              <span class="aa-wb-icon"><img src="${esc(x.img)}" alt="" width="32" height="32"></span>
              <div class="aa-shop-info">
                <div class="aa-wb-name aa-shop-title"><button type="button" class="aa-link-btn" data-action="inspectShop" data-id="${esc(x.id)}" aria-expanded="${isOpen}" data-tooltip="${esc(loc("Merchant.InspectItem"))}"><strong>${esc(name)}</strong></button>${rarityPill(x.rarity)}${x.source === "chult" ? `<span class="aa-wb-tag">${esc(loc(`ChultTag.${x.entry?.book || "expedicionChult"}`))}</span>` : ""}${cmpPill}</div>
                <div class="aa-wb-meta aa-shop-meta">${meta}</div>
                ${traitsHTML}
              </div>
              ${stock}
              <span class="aa-wb-price aa-shop-price">${priceHTML(x.cost)}</span>
              <div class="aa-wb-acts aa-shop-buy">
                <input type="number" class="aa-shop-qty" data-qty-for="${esc(x.id)}" min="1"${maxAttr} step="1" value="1"${outOfStock ? " disabled" : ""} aria-label="${esc(loc("Forge.Quantity"))}">
                <button type="button" class="wb-btn is-icon" data-action="addToCart" data-id="${esc(x.id)}" data-tooltip="${esc(loc("Merchant.AddCart"))}" aria-label="${esc(loc("Merchant.AddCart"))}"${outOfStock ? " disabled" : ""}><i class="fa-solid fa-cart-plus" inert></i></button>
                <button type="button" class="wb-btn aa-shop-buyrow" data-action="buyRow" data-id="${esc(x.id)}"${outOfStock ? " disabled" : ""}>${esc(loc("Merchant.BuyShort"))}</button>
              </div>
            </div>
            ${detailHTML}
          </div>`;
        };
        // Agrupadas por categoría cuando se ordena por nombre (como en las maquetas); si no, lista única.
        let rows = "";
        if (st.shopSort === "name") {
          const groups = new Map();
          for (const x of visibleShopItems) { const c = x.cat || "other"; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(x); }
          // En la tienda de Volo, lo suyo va delante; la de expedición, en el orden de sus estanterías. Las demás categorías salen como estaban.
          const FIRST = ["curios", "books", "maps", ...OUTFIT_CATS], rank = (c) => (FIRST.includes(c) ? FIRST.indexOf(c) : FIRST.length);
          for (const [c, list] of [...groups].sort((a, b) => rank(a[0]) - rank(b[0]))) {
            const label = game.i18n?.has?.(`AA.Merchant.ShopCat.${c}`) ? loc(`Merchant.ShopCat.${c}`) : loc("Merchant.ShopCat.all");
            rows += `<div class="aa-wb-group">${esc(label)}</div>${list.map(rowHTML).join("")}`;
          }
        } else rows = visibleShopItems.map(rowHTML).join("");

        const cartArr = [...this.cart.values()];
        const cartTotal = Math.round(cartArr.reduce((s, c) => s + c.cost * c.qty, 0) * 100) / 100;
        const rem = Math.round((purseCp(a) - cartTotal * 100)) / 100;
        const budgetCls = st.shopPay && rem < 0 ? " is-short" : " is-ok";
        const money = (n) => `${n.toLocaleString(game.i18n.lang)} ${loc("Coin.gp")}`;
        const cartQty = cartArr.reduce((s, c) => s + c.qty, 0);
        const cartOpen = !!this.cartOpen && cartArr.length > 0;
        const cartList = cartOpen ? `<div class="aa-shop-cart-list" id="aa-shop-cart-detail">${cartArr.map(c => `<div class="aa-shop-cart-row"><span class="aa-shop-cart-name">${esc(isEs ? c.es : c.en)}</span><span class="aa-shop-cart-ctl"><button type="button" data-action="cartDec" data-id="${esc(c.id)}" data-tooltip="${esc(loc("Merchant.CartDec"))}" aria-label="${esc(loc("Merchant.CartDec"))}">−</button><strong>×${c.qty}</strong><button type="button" data-action="cartInc" data-id="${esc(c.id)}" data-tooltip="${esc(loc("Merchant.CartInc"))}" aria-label="${esc(loc("Merchant.CartInc"))}">+</button> <span class="aa-shop-cart-sum">${esc(money(c.cost * c.qty))}</span> <button type="button" data-action="removeFromCart" data-id="${esc(c.id)}" data-tooltip="${esc(loc("Merchant.ClearCart"))}" aria-label="${esc(loc("Merchant.ClearCart"))}"><i class="fa-solid fa-xmark" inert></i></button></span></div>`).join("")}</div>` : "";
        const leftText = st.shopPay
          ? (rem >= 0 ? loc("Merchant.CartLeft", { gp: rem.toLocaleString(game.i18n.lang) }) : loc("Merchant.CartMissing", { gp: Math.abs(rem).toLocaleString(game.i18n.lang) }))
          : "";
        const load = loadAfter(a, cartLb(cartArr)), loadHTML = load ? `. <span class="aa-shop-cartbar-load is-${load.tier}" data-tooltip="${esc(loc("Merchant.LoadTip", { name: a.name, cur: load.cur, max: load.max }))}">${esc(loc(`Merchant.Load.${load.tier}`, { lb: load.lb, pct: load.pct }))}</span>` : "";
        foot = cartArr.length
          ? `<footer class="aa-wb-foot aa-wb-cart${cartOpen ? " is-open" : ""}">${cartList}`
            + `<button type="button" class="wb-btn is-icon is-big aa-shop-cartbar-toggle" data-action="toggleCart" aria-expanded="${cartOpen}" aria-controls="aa-shop-cart-detail" data-tooltip="${esc(loc(cartOpen ? "Merchant.CartHide" : "Merchant.CartShow"))}" aria-label="${esc(loc(cartOpen ? "Merchant.CartHide" : "Merchant.CartShow"))}"><i class="fa-solid fa-cart-shopping" inert></i><b>${cartQty}</b></button>`
            + `<div class="aa-wb-foot-info"><strong class="aa-shop-cartbar-total">${esc(st.shopPay ? money(cartTotal) : loc("Forge.Free"))}</strong><span>${esc(loc("Merchant.CartCount", { n: cartQty }))}${leftText ? `. <span class="aa-shop-cartbar-left${budgetCls}">${esc(leftText)}</span>` : ""}${loadHTML}</span></div>`
            + `<span class="aa-wb-spacer"></span>`
            + `<button type="button" class="wb-btn is-big aa-shop-cartbar-clear" data-action="clearCart">${esc(loc("Merchant.ClearCart"))}</button>`
            + `<button type="button" class="wb-btn is-primary is-big aa-forge-cta" data-action="buyCart"${st.shopPay && rem < 0 ? " disabled" : ""}><i class="fa-solid fa-coins" inert></i> ${esc(st.shopPay ? `${loc("Merchant.CartPay")} ${money(cartTotal)}` : loc("Merchant.CartPay"))}</button>`
            + `</footer>`
          : `<footer class="aa-wb-foot aa-wb-cart is-empty"><span class="wb-btn is-icon is-big" aria-hidden="true"><i class="fa-solid fa-cart-shopping" inert></i></span><div class="aa-wb-foot-info"><strong>${esc(money(playerGp))}</strong><span>${esc(loc("Merchant.CartEmptyHint"))}</span></div><span class="aa-wb-spacer"></span><button type="button" class="wb-btn is-primary is-big aa-forge-cta" data-action="buyCart" disabled><i class="fa-solid fa-coins" inert></i> ${esc(loc("Merchant.CartPay"))}</button></footer>`;
        const ammoFilterOpts = [
          opt("all", loc("Merchant.AmmoFilter.all"), st.shopAmmoType),
          opt("arrow", loc("Merchant.AmmoFilter.arrow"), st.shopAmmoType),
          opt("crossbowBolt", loc("Merchant.AmmoFilter.crossbowBolt"), st.shopAmmoType),
          opt("other", loc("Merchant.AmmoFilter.other"), st.shopAmmoType)
        ].join("");
        panel = `<div class="aa-wb-toolbar">`
          + subTabs
          + `<div class="aa-shop-toolbar">`
          + `<div class="aa-wb-search aa-search"><i class="fa-solid fa-magnifying-glass" inert></i><input type="search" name="shopSearch" value="${esc(st.shopSearch)}" placeholder="${esc(loc("Merchant.ShopSearchPlaceholder"))}" aria-label="${esc(loc("Merchant.ShopSearch"))}"></div>`
          + `<select name="shopCat" aria-label="${esc(loc("Merchant.ShopCategory"))}" data-tooltip="${esc(loc("Merchant.ShopCategory"))}">${catOpts}</select>`
          + `<select name="shopRarity" aria-label="${esc(loc("Merchant.ShopRarity"))}" data-tooltip="${esc(loc("Merchant.ShopRarity"))}">${[["all", loc("Loot.RarityAll")], ...RARITY_ORDER.map(r => [r, loc(`Rarity.${r}`)])].map(([r, lbl]) => opt(r, lbl, st.shopRarity)).join("")}</select>`
          + `<select name="shopSort" aria-label="${esc(loc("Merchant.Sort.name"))}">${sortOpts}</select>`
          + (st.shopCat === "ammo" ? `<select name="shopAmmoType" aria-label="${esc(loc("Merchant.ShopAmmoType"))}">${ammoFilterOpts}</select>` : "")
          + `</div>`
          + `<div class="aa-wb-chips aa-shop-toggles">${!availCats || availCats.has("weapons") ? `<button type="button" class="aa-wb-chip" data-action="openStyle"><i class="fa-solid fa-magnifying-glass" inert></i> ${esc(loc("Style.Open"))}</button>` : ""}${affToggle}${gmAllToggle}${payToggle}${hintIcon(st.shopAllCatalog ? loc("Merchant.ShopHint") : loc("Merchant.DailyHint"))}</div>`
          + `</div>`
          + (st.shopItems.length
            ? `<div class="aa-wb-list aa-shop-list">${rows}${st.shopItems.length > visibleShopItems.length ? `<div class="aa-wb-more"><span class="aa-muted">${esc(loc("Merchant.ShowingCount", { shown: visibleShopItems.length, total: st.shopItems.length }))}</span><button type="button" class="wb-btn" data-action="showMoreShop"><i class="fa-solid fa-angles-down" inert></i> ${esc(loc("Merchant.ShowMore", { n: Math.min(60, st.shopItems.length - visibleShopItems.length) }))}</button></div>` : ""}</div>`
            : `<div class="aa-wb-empty"><i class="fa-solid fa-store-slash" inert></i><p>${esc(loc("Merchant.ShopEmpty"))}</p>${(st.shopCat !== "all" || st.shopRarity !== "all" || st.shopSearch || st.shopAffordable) ? `<button type="button" class="wb-btn aa-filter-chip" data-action="resetShopFilters"><i class="fa-solid fa-rotate-left" inert></i> ${esc(loc("Merchant.ResetFilters"))}</button>` : ""}</div>`);
      } else {
        const sellPct = Math.round(sellRate(st.m) * 100);
        const sRows = st.sellItems.map(x => `<div class="aa-wb-row aa-shop-row is-sell${this.sellSelected.has(x.id) ? " is-selected" : ""}">
          <input type="checkbox" class="aa-sell-check" data-action="toggleSellSelect" data-id="${esc(x.id)}"${this.sellSelected.has(x.id) ? " checked" : ""} aria-label="${esc(x.name)}">
          <span class="aa-wb-icon"><img src="${esc(x.img)}" alt="" width="32" height="32"></span>
          <div class="aa-shop-info">
            <div class="aa-wb-name aa-shop-title"><button type="button" class="aa-link-btn" data-action="inspectOwnItem" data-id="${esc(x.id)}" data-tooltip="${esc(loc("Forge.InspectItem"))}"><strong>${esc(x.name)}</strong></button>${x.equipped ? `<span class="aa-wb-tag">${esc(loc("Forge.EquippedTag"))}</span>` : ""}${x.attuned ? `<span class="aa-wb-tag is-magic">${esc(loc("Forge.AttunedTag"))}</span>` : ""}</div>
            <div class="aa-wb-meta aa-shop-meta"><span>${esc(loc("Merchant.BasePrice", { gp: x.baseGp }))}</span></div>
          </div>
          <span class="aa-wb-stock">×${x.qty}</span>
          <span class="aa-wb-price aa-shop-price">+${x.unitGp.toLocaleString(game.i18n.lang)} <small>${esc(loc("Coin.gp"))}</small></span>
          <div class="aa-wb-acts aa-shop-buy">
            <input type="number" class="aa-shop-qty" data-sell-qty="${esc(x.id)}" min="1" max="${x.qty}" step="1" value="1" aria-label="${esc(loc("Forge.Quantity"))}">
            <button type="button" class="wb-btn aa-shop-buyrow" data-action="sellRow" data-id="${esc(x.id)}">${esc(loc("Merchant.SellShort"))}</button>
            ${x.qty > 1 ? `<button type="button" class="wb-btn" data-action="sellAllRow" data-id="${esc(x.id)}" data-tooltip="${esc(loc("Merchant.SellAllShort"))}">×${x.qty}</button>` : ""}
          </div>
        </div>`).join("");
        const rawSell = sellableItems(a, st.m);
        for (const sid of [...this.sellSelected]) if (!rawSell.some(x => x.id === sid)) this.sellSelected.delete(sid);
        const selEntries = rawSell.filter(x => this.sellSelected.has(x.id));
        const selGp = Math.round(selEntries.reduce((s, x) => s + x.unitGp * x.qty, 0) * 100) / 100;
        const lootEntries = rawSell.filter(x => x.item.type === "loot" && !x.equipped);
        const lootGp = Math.round(lootEntries.reduce((s, x) => s + x.unitGp * x.qty, 0) * 100) / 100;
        const sellCatOpts = ["all", "loot", "weapon", "armor", "consumable"].map(k => opt(k, loc(`Merchant.SellCat.${k}`), st.sellCat)).join("");
        const sellInfo = selEntries.length
          ? `<div class="aa-wb-foot-info"><strong>+${esc(selGp.toLocaleString(game.i18n.lang))} ${esc(loc("Coin.gp"))}</strong><span>${esc(loc("Merchant.SellSelectedCount", { count: selEntries.length }))}</span></div>`
          : `<div class="aa-wb-foot-info"><strong>${esc(loc("Merchant.SellPct", { pct: sellPct }))}</strong><span>${esc(loc("Merchant.SellFootHint"))}</span></div>`;
        const sellActs = [
          st.sellItems.length ? `<button type="button" class="wb-btn is-big" data-action="selectAllSell"><i class="fa-solid fa-check-square" inert></i> ${esc(loc("Merchant.SelectVisible"))}</button>` : "",
          selEntries.length ? `<button type="button" class="wb-btn is-big is-icon" data-action="clearSellSelect" data-tooltip="${esc(loc("Merchant.ClearSelection"))}" aria-label="${esc(loc("Merchant.ClearSelection"))}"><i class="fa-solid fa-xmark" inert></i></button><button type="button" class="wb-btn is-primary is-big aa-forge-cta" data-action="sellSelected"><i class="fa-solid fa-check-double" inert></i> ${esc(loc("Merchant.SellSelectedBtn", { count: selEntries.length, gp: selGp.toLocaleString(game.i18n.lang) }))}</button>` : "",
          lootEntries.length ? `<button type="button" class="wb-btn is-big${selEntries.length ? "" : " is-primary"} aa-forge-cta" data-action="sellAllLoot"><i class="fa-solid fa-sack-dollar" inert></i> ${esc(loc("Merchant.SellAllLootBtn", { count: lootEntries.length, gp: lootGp.toLocaleString(game.i18n.lang) }))}</button>` : ""
        ].join("");
        foot = `<footer class="aa-wb-foot aa-shop-sellbar">${sellInfo}<span class="aa-wb-spacer"></span>${sellActs}</footer>`;
        panel = `<div class="aa-wb-toolbar">`
          + subTabs
          + `<div class="aa-shop-toolbar">`
          + `<div class="aa-wb-search aa-search"><i class="fa-solid fa-magnifying-glass" inert></i><input type="search" name="sellSearch" value="${esc(st.sellSearch)}" placeholder="${esc(loc("Merchant.SellSearchPlaceholder"))}" aria-label="${esc(loc("Merchant.ShopSearch"))}"></div>`
          + `<select name="sellCat" aria-label="${esc(loc("Merchant.SellCategory"))}">${sellCatOpts}</select>`
          + hintIcon(loc("Merchant.SellHint", { pct: sellPct }))
          + `</div>`
          + `</div>`
          + (st.sellItems.length ? `<div class="aa-wb-list aa-shop-list">${sRows}</div>` : `<div class="aa-wb-empty"><i class="fa-solid fa-box-open" inert></i><p>${esc(loc("Merchant.SellEmpty"))}</p></div>`);
      }
    }

    const activeTab = TABS.find(t => t.id === st.tab) ?? TABS[0];
    const mine = a ? commissionsOf(a).map(c => ({ actor: a, c })) : [];
    const cBox = mine.length ? `<details class="aa-commission-box" open><summary><i class="fa-solid fa-hourglass-half" inert></i> ${esc(loc("Commission.InProgress"))} (${mine.length})</summary>${commissionsPanelHTML(mine, { gm: !!game.user?.isGM })}</details>` : "";
    let main;
    if (st.tab === "shop") {
      main = panel;
    } else {
      // La acción principal de cada pestaña de taller va a la barra inferior, con el resumen del presupuesto.
      const ctaAction = { upgrades: "upgrade", enchant: "enchant", arcane: "arcane", nybor: "nyborApply", runestones: "runestone", brands: "applyBrand", materials: "material", rounds: "rounds" }[st.tab];
      const ctaRe = ctaAction ? new RegExp(`<button type="button" class="aa-forge-cta" data-action="${ctaAction}"[^>]*>[\\s\\S]*?</button>`) : null;
      const cta = ctaRe ? panel.match(ctaRe)?.[0] : null;
      if (cta) {
        panel = panel.replace(cta, "");
        const pm = panel.match(/<p class="aa-preview-main">([\s\S]*?)<\/p>/);
        // «Coste: 10 po · Oficio (10 días) · Quedará: X» → coste destacado y el resto debajo.
        const parts = pm ? pm[1].replace(/^\s*<i[^>]*><\/i>\s*/, "").split(" · ") : [];
        const blocked = /\sdisabled[\s>]/.test(cta.slice(0, cta.indexOf(">") + 1));
        const info = blocked
          ? `<div class="aa-wb-foot-info is-blocked"><strong><i class="fa-solid fa-triangle-exclamation" inert></i> ${esc(loc("Workbench.BlockedTitle"))}</strong><span>${esc(loc("Workbench.BlockedHint"))}</span></div>`
          : parts.length
            ? `<div class="aa-wb-foot-info aa-wb-foot-preview"><strong>${parts[0]}</strong>${parts.length > 1 ? `<span>${parts.slice(1).join(". ")}</span>` : ""}</div>`
            : "";
        foot = `<footer class="aa-wb-foot">${info}<span class="aa-wb-spacer"></span>${cta.replace('class="aa-forge-cta"', 'class="wb-btn is-primary is-big aa-forge-cta"')}</footer>`;
      }
      if (/^<p class="aa-muted">[^<]*<\/p>$/.test(panel)) panel = `<div class="aa-wb-empty"><i class="${esc(activeTab.icon)}" inert></i>${panel}</div>`;
      main = `<div class="aa-wb-panel aa-forge-section${foot ? " has-foot" : ""}" data-tab="${esc(st.tab)}">${wbHeading(activeTab.icon, loc(activeTab.label))}${panel}</div>`;
    }
    return `<div class="aa-wb">${head}${mBanner}${cBox}<div class="aa-wb-body">${tabs}<main class="aa-wb-main">${main}</main></div>${foot}</div>`;
  }

  _replaceHTML(result, content) {
    const active = document.activeElement;
    const focusName = (active && this.element?.contains(active) && ["shopSearch", "sellSearch", "uSearch", "nSearch", "rsSearch", "aSearch", "mSearch", "bSearch"].includes(active.name)) ? active.name : null;
    const selStart = focusName ? active.selectionStart : null;
    const selEnd = focusName ? active.selectionEnd : null;
    const buyQtys = new Map();
    const sellQtys = new Map();
    for (const inp of content.querySelectorAll?.("input[data-qty-for]") ?? []) {
      const v = Math.floor(Number(inp.value) || 1);
      if (v > 1) buyQtys.set(inp.dataset.qtyFor, v);
    }
    for (const inp of content.querySelectorAll?.("input[data-sell-qty]") ?? []) {
      const v = Math.floor(Number(inp.value) || 1);
      if (v > 1) sellQtys.set(inp.dataset.sellQty, v);
    }
    wbReplace(content, result);
    for (const inp of content.querySelectorAll?.("input[data-qty-for]") ?? []) {
      const saved = buyQtys.get(inp.dataset.qtyFor);
      if (saved) {
        const max = Number(inp.max) || 99;
        inp.value = String(Math.max(1, Math.min(max, saved)));
      }
    }
    for (const inp of content.querySelectorAll?.("input[data-sell-qty]") ?? []) {
      const saved = sellQtys.get(inp.dataset.sellQty);
      if (saved) {
        const max = Number(inp.max) || 9999;
        inp.value = String(Math.max(1, Math.min(max, saved)));
      }
    }
    if (focusName) {
      const next = content.querySelector(`[name="${focusName}"]`);
      if (next) {
        next.focus();
        if (selStart !== null && next.setSelectionRange) next.setSelectionRange(selStart, selEnd);
      }
    }
  }

  /** El elemento exterior se conserva entre renders: la escucha se engancha una vez. */
  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    this.element?.addEventListener?.("change", (ev) => {
      const t = ev.target;
      if (!t?.name) return;
      if (t.name === "actorId") {
        this.actor = game.actors?.get?.(t.value) ?? this.actor;
        this.cart.clear();
        this.sellSelected.clear();
        this.render();
        return;
      }
      this.sel[t.name] = t.type === "checkbox" ? t.checked : t.value;
      if (["shopCat", "shopRarity", "shopAmmoType", "shopAffordable", "shopAllCatalog"].includes(t.name)) this.sel.shopLimit = 60;
      if (ITEM_SELS.includes(t.name)) {
        for (const k of ITEM_SELS) this.sel[k] = t.value;
        const tab = this._shownTab ?? this.sel.tab;
        if (tab && tab !== "shop") rememberForge({ items: { [tab]: t.value } });
        delete this.sel.llBrand;
        delete this.sel.llQuality;
      }
      this.render();
    });
    let searchTimer = null;
    this.element?.addEventListener?.("input", (ev) => {
      const t = ev.target;
      if (!t?.name || !["shopSearch", "sellSearch", "uSearch", "nSearch", "rsSearch", "aSearch", "mSearch", "bSearch"].includes(t.name)) return;
      this.sel[t.name] = t.value;
      if (t.name === "shopSearch") this.sel.shopLimit = 60;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => this.render(), 140);
    });
  }

  _adjPlan(plan, pay = true, isNybor = false) {
    if (!this.merchant || !plan || plan._merchantAdjusted) return plan;
    const baseCost = Number(plan.cost) || 0;
    const goldErrKey = isNybor ? "Nybor.Err.gold" : "Enchant.Err.gold";
    const onlyGoldErr = plan.error && plan.error === loc(goldErrKey, { cost: baseCost });
    if (plan.error && !onlyGoldErr) return plan;
    if (baseCost <= 0) return { ...plan, _merchantAdjusted: true };
    const finalCost = merchantPrice(baseCost, this.merchant);
    const error = (pay && this.actor && purseCp(this.actor) < Math.round(finalCost * 100))
      ? loc(goldErrKey, { cost: finalCost })
      : null;
    return { ...plan, cost: finalCost, baseCost, error, _merchantAdjusted: true };
  }

  async _runWithMerchantPay(rawPlan, pay, fn, { isNybor = false } = {}) {
    const plan = this._adjPlan(rawPlan, pay, isNybor);
    if (plan?.error) throw new Error(plan.error);
    if (this.merchant && plan.cost !== plan.baseCost && pay && plan.cost > 0) {
      const finalCost = plan.cost;
      if (purseCp(this.actor) < Math.round(finalCost * 100)) throw new Error(loc(isNybor ? "Nybor.Err.gold" : "Enchant.Err.gold", { cost: finalCost }));
      const done = await fn(false);
      await payGold(this.actor, finalCost);
      const matDoc = plan.kitItem ?? plan.ingotItem ?? plan.runeItem ?? plan.stoneItem;
      if (matDoc) await consumeOne(matDoc);
      return done;
    }
    return fn(pay);
  }

  /**
   * Tras un servicio ya aplicado y pagado: si lo hace un PNJ con «Encargo con plazo», el objeto se queda en el taller.
   * @returns {Promise<object|null>} el encargo, o null si es al momento
   */
  async _finishService(kind, plan, before, done, pay, service = "") {
    if (!done || !isTimedMerchant(this.merchant) || !COMMISSION_KINDS.includes(kind)) return null;
    const paidGp = !pay ? 0 : (plan?._merchantAdjusted ? (Number(plan?.cost) || 0) : merchantPrice(Number(plan?.cost) || 0, this.merchant));
    const materials = [plan?.kitItem, plan?.ingotItem, plan?.runeItem, plan?.stoneItem].filter(Boolean).map(d => d.name);
    const days = commissionDays(kind, plan, before ?? done);
    const c = await placeCommission(this.actor, { before, item: done, merchant: this.merchant, kind, service: service || done.name, days, paidGp, materials });
    ui.notifications.info(loc("Commission.PlacedToast", { item: before?.name ?? done.name, merchant: this.merchant.name, time: durationLabel(c.readyAt - c.placedAt) }));
    return c;
  }

  async _commissionAction(target, what) {
    try {
      if (!game.user?.isGM) throw new Error(loc("Commission.GmOnly"));
      const actor = game.actors?.get?.(target?.dataset?.actorId);
      const id = target?.dataset?.commission;
      if (!actor || !id) return;
      const done = what === "deliver" ? await deliverCommission(actor, id, { early: true }) : await cancelCommission(actor, id);
      if (!done) ui.notifications.warn(loc("Commission.Gone"));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitUpgrade() {
    try {
      const st = this.state();
      const plan = upgradePlan(this.actor, st.uitem, st.uprop, st.uoption, st.upay);
      const before = st.uitem?.toObject?.();
      const done = await this._runWithMerchantPay(plan, st.upay, (p) => applyUpgrade(this.actor, st.uitem, st.uprop, st.uoption, { pay: p }));
      if (!(await this._finishService("upgrade", plan, before, done, st.upay, loc(`Prop.${st.uprop}`)))) ui.notifications.info(loc("Upgrade.Done", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitLLBrand() {
    try {
      const st = this.state();
      if (!st.uitem) return;
      const key = this.sel.llBrand ?? LL_BRANDS[0].key;
      if (st.upay && this.actor) {
        const cost = merchantPrice(Math.max(1, Math.round((Number(st.uitem?.system?.price?.value) || 100) * 0.25)), st.m);
        if (purseCp(this.actor) < Math.round(cost * 100) || !(await payGold(this.actor, cost))) {
          throw new Error(loc("Enchant.Err.gold", { cost }));
        }
      }
      await applyFirearmBrand(st.uitem, key);
      ui.notifications.info(loc("LLBrand.Done", { name: st.uitem.name, brand: LL_BRAND_BY_KEY[key]?.en ?? key }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitLLQuality() {
    try {
      const st = this.state();
      if (!st.uitem) return;
      const q = this.sel.llQuality ?? llQualityOf(st.uitem);
      await applyFirearmQuality(st.uitem, q);
      ui.notifications.info(loc("LLQuality.Done", { name: st.uitem.name, quality: loc(`LLQuality.${q}`) }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }
  async submitRemoveLLBrand() {
    try {
      const st = this.state();
      if (!st.uitem) return;
      await removeFirearmBrand(st.uitem);
      ui.notifications.info(loc("LLBrand.Removed", { name: st.uitem.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }
  async submitRemoveUpgrade(prop) {
    try {
      const st = this.state();
      if (!st.uitem || !prop) return;
      const done = await removeUpgrade(this.actor, st.uitem, prop);
      ui.notifications.info(loc("Upgrade.Removed", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitArcane() {
    try {
      const st = this.state();
      const plan = arcanePlan(this.actor, st.aitem, st.akey, st.atier, st.achoice, st.amode, st.apay);
      const before = st.aitem?.toObject?.();
      const done = await this._runWithMerchantPay(plan, st.apay, (p) => applyArcane(this.actor, st.aitem, st.akey, st.atier, st.achoice, { mode: st.amode, pay: p }));
      if (!(await this._finishService("arcane", plan, before, done, st.apay, plan.label))) ui.notifications.info(loc("Arcane.Done", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitNybor() {
    try {
      const st = this.state();
      const plan = nyborPlan(this.actor, st.nitem, st.nkey, st.ntier, st.nchoice, st.nmode, st.npay);
      const before = st.nitem?.toObject?.();
      const done = await this._runWithMerchantPay(plan, st.npay, (p) => applyNybor(this.actor, st.nitem, st.nkey, st.ntier, st.nchoice, { mode: st.nmode, pay: p }), { isNybor: true });
      if (!(await this._finishService("nybor", plan, before, done, st.npay, plan.label))) ui.notifications.info(loc("Nybor.Done", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitRemoveNybor(key) {
    try {
      const st = this.state();
      if (!st.nitem || !key) return;
      await removeNybor(this.actor, st.nitem, key);
      ui.notifications.info(loc("Nybor.Removed", { name: st.nitem.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitDisenchant() {
    try {
      const st = this.state();
      const plan = disenchantPlan(this.actor, st.aitem, st.apay);
      const done = await this._runWithMerchantPay(plan, st.apay, (p) => disenchant(this.actor, st.aitem, { pay: p }));
      ui.notifications.info(loc("Arcane.DisenchantDone", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitEnchant() {
    try {
      const st = this.state();
      const plan = enchantPlan(this.actor, st.item, st.prop, st.choice, st.mode, st.epay);
      const before = st.item?.toObject?.();
      const done = await this._runWithMerchantPay(plan, st.epay, (p) => enchant(this.actor, st.item, st.prop, st.choice, { mode: st.mode, pay: p }));
      if (!(await this._finishService("enchant", plan, before, done, st.epay, loc(`Prop.${st.prop}`)))) ui.notifications.info(loc("Forge.Enchanted", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitRounds() {
    try {
      const st = this.state();
      const plan = roundPlan(this.actor, st.ritem, st.round, st.rqty, st.rpay);
      const done = await this._runWithMerchantPay(plan, st.rpay, (p) => makeRounds(this.actor, st.ritem, st.round, st.rqty, { pay: p }));
      ui.notifications.info(loc("Forge.RoundsMade", { name: done.name, n: done.system.quantity }));
      this.sel.ritem = null;
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitRunestone() {
    try {
      const st = this.state();
      const plan = runestonePlan(this.actor, st.rsitem, st.rskey, st.rschoice, st.rsmode, st.rspay);
      const before = st.rsitem?.toObject?.();
      const done = await this._runWithMerchantPay(plan, st.rspay, (p) => applyRunestone(this.actor, st.rsitem, st.rskey, st.rschoice, { mode: st.rsmode, pay: p }));
      if (!(await this._finishService("runestone", plan, before, done, st.rspay, plan.label))) ui.notifications.info(loc("Rune.Done", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitBrand() {
    try {
      const st = this.state();
      const done = await applyBrand(this.actor, st.bitem, st.bmilestone, st.bkey, st.bdef?.choice === "element" ? st.belem : null);
      ui.notifications.info(loc("Brand.Done", { name: done.name, brand: loc(`Brand.Name.${st.bkey}`) }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async rollBrandRandom() {
    try {
      const st = this.state();
      if (!st.bitem) return;
      const rolled = rollBrandForMilestone(st.bitem, st.bmilestone);
      if (!rolled) throw new Error(loc("Brand.NoEligible"));
      this.sel.bkey = rolled;
      ui.notifications.info(loc("Brand.Rolled", { brand: loc(`Brand.Name.${rolled}`), level: st.bmilestone }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitRemoveBrand(level) {
    try {
      const st = this.state();
      if (!st.bitem || !level) return;
      const done = await removeBrand(st.bitem, level);
      ui.notifications.info(loc("Brand.Removed", { name: done.name, level }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitLore() {
    try {
      const st = this.state();
      if (!st.bitem) return;
      const done = await inscribeLore(st.bitem);
      ui.notifications.info(loc("Brand.LoreDone", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitRemoveRunestone() {
    try {
      const st = this.state();
      const done = await removeRunestone(this.actor, st.rsitem);
      ui.notifications.info(loc("Rune.Removed", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitMaterial() {
    try {
      const st = this.state();
      const plan = materialPlan(this.actor, st.mitem, st.material, st.pay, st.mchoice, st.mUseIngot);
      const before = st.mitem?.toObject?.();
      const done = await this._runWithMerchantPay(plan, st.pay, async (p) => {
        if (p) {
          if (plan.cost > 0 && !(await payGold(this.actor, plan.cost))) throw new Error(loc("Enchant.Err.gold", { cost: plan.cost }));
          if (plan.ingotItem) await consumeOne(plan.ingotItem);
        }
        return applyMaterial(st.mitem, st.material, st.mchoice);
      });
      if (!(await this._finishService("material", plan, before, done, st.pay, game.i18n?.has?.(`AA.Material.${st.material}`) ? loc(`Material.${st.material}`) : done.name))) ui.notifications.info(loc("Forge.Made", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitRemoveMaterial() {
    try {
      const st = this.state();
      if (!st.mitem) return;
      const done = await removeMaterial(st.mitem);
      ui.notifications.info(loc("Material.Removed", { name: done.name }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  addItemToCart(id) {
    const st = this.state();
    const entry = st.shopItems.find(x => x.id === id);
    if (!entry) return;
    const inp = this.element?.querySelector?.(`[data-qty-for="${CSS?.escape?.(id) ?? id}"]`);
    const qty = Math.max(1, Math.floor(Number(inp?.value) || 1));
    const prev = this.cart.get(id)?.qty ?? 0;
    const nextQty = (!st.shopAllCatalog && entry.stock !== undefined) ? Math.min(entry.stock, prev + qty) : (prev + qty);
    if (nextQty <= 0) return;
    const maxStock = (!st.shopAllCatalog && entry.stock !== undefined) ? entry.stock : 99;
    this.cart.set(id, { ...entry, qty: nextQty, maxStock });
    this.render();
  }

  async submitBuyRow(id) {
    try {
      const st = this.state();
      const entry = st.shopItems.find(x => x.id === id);
      if (!entry) return;
      const inp = this.element?.querySelector?.(`[data-qty-for="${CSS?.escape?.(id) ?? id}"]`);
      const qty = Math.max(1, Math.floor(Number(inp?.value) || 1));
      const created = await buyShopItem(this.actor, st.m, entry, qty, st.shopPay, !st.shopAllCatalog);
      if (!st.shopAllCatalog && entry.stock !== undefined && this.cart.has(id)) {
        const rem = entry.stock - qty;
        if (rem <= 0) this.cart.delete(id);
        else this.cart.get(id).qty = Math.min(this.cart.get(id).qty, rem);
      }
      if (inp) inp.value = "1";
      if (st.m?.id) this.merchant = getMerchantById(st.m.id) ?? st.m;
      const boughtQty = created?.system?.quantity ?? qty;
      ui.notifications.info(loc("Merchant.Bought", { name: created.name, qty: boughtQty }));
      if (st.shopPay) await logShopTransaction(loc("Merchant.ChatBought", { actor: this.actor?.name ?? "?", name: created.name, qty: boughtQty, cost: (entry.cost * qty).toLocaleString(game.i18n.lang), merchant: st.m?.name ?? loc("Merchant.DefaultName") }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitCart() {
    try {
      const st = this.state();
      const items = [...this.cart.values()];
      const totalCost = Math.round(items.reduce((s, c) => s + c.cost * c.qty, 0) * 100) / 100;
      const created = await buyCartItems(this.actor, st.m, items, st.shopPay, !st.shopAllCatalog);
      this.cart.clear();
      if (st.m?.id) this.merchant = getMerchantById(st.m.id) ?? st.m;
      ui.notifications.info(loc("Merchant.BoughtCart", { count: created.length }));
      if (st.shopPay && created.length) await logShopTransaction(loc("Merchant.ChatBoughtCart", { actor: this.actor?.name ?? "?", count: created.length, cost: totalCost.toLocaleString(game.i18n.lang), merchant: st.m?.name ?? loc("Merchant.DefaultName") }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitSellRow(id, sellAll = false) {
    try {
      const st = this.state();
      const entry = st.sellItems.find(x => x.id === id);
      if (!entry) return;
      const inp = this.element?.querySelector?.(`[data-sell-qty="${CSS?.escape?.(id) ?? id}"]`);
      const qty = sellAll ? entry.qty : Math.max(1, Math.floor(Number(inp?.value) || 1));
      const res = await sellActorItem(this.actor, entry.item, qty, st.m);
      if (res.qty >= entry.qty) this.sellSelected.delete(id);
      if (inp) inp.value = "1";
      ui.notifications.info(loc("Merchant.Sold", { name: res.name, qty: res.qty, gp: res.gp }));
      await logShopTransaction(loc("Merchant.ChatSold", { actor: this.actor?.name ?? "?", name: res.name, qty: res.qty, gp: res.gp, merchant: st.m?.name ?? loc("Merchant.DefaultName") }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }

  async submitShop() {
    try {
      const st = this.state();
      const created = await buyShopItem(this.actor, st.m, st.shopItem, st.shopQty, st.shopPay, !st.shopAllCatalog);
      if (st.m?.id) this.merchant = getMerchantById(st.m.id) ?? st.m;
      const boughtQty = created?.system?.quantity ?? st.shopQty;
      ui.notifications.info(loc("Merchant.Bought", { name: created.name, qty: boughtQty }));
      if (st.shopPay && st.shopItem) await logShopTransaction(loc("Merchant.ChatBought", { actor: this.actor?.name ?? "?", name: created.name, qty: boughtQty, cost: (st.shopItem.cost * st.shopQty).toLocaleString(game.i18n.lang), merchant: st.m?.name ?? loc("Merchant.DefaultName") }));
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }
}


/** Abre el manual del módulo directamente en la página indicada (por defecto, reglas de La Forja). */
export async function openForgeManual(pageKey = "forja") {
  const pack = game.packs?.get?.(`${MODULE_ID}.manual`);
  const doc = await pack?.getDocument?.("aaManual00000000");
  if (!doc) {
    ui.notifications?.warn?.(loc("Forge.NoManual"));
    return null;
  }
  const pageId = `aaMan${pageKey}`.padEnd(16, "0").slice(0, 16);
  const sheet = await doc.sheet?.render?.({ force: true, pageId });
  sheet?.goToPage?.(pageId);
  return sheet ?? doc.sheet;
}

/** Abre la forja para un personaje (por defecto el del token seleccionado o el del jugador). */
export function openForge(actor = null, merchant = null) {
  actor ??= globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? game.user.character ?? null;
  const active = ForgeApp._active;
  if (active) {
    if (actor) active.actor = actor;
    active.merchant = resolveMerchant(merchant ?? null);
    active.cart.clear();
    active.sellSelected.clear();
    active.sel.shopInspect = null;
    if (active.merchant) active.sel.tab = merchantTabs(active.merchant).includes("shop") ? "shop" : merchantTabs(active.merchant)[0];
    else if (active.sel.tab === "shop") active.sel.tab = (ForgeApp._lastTab && merchantTabs(null).includes(ForgeApp._lastTab)) ? ForgeApp._lastTab : "upgrades";
    return active.render({ force: true });
  }
  return new ForgeApp({ actor, merchant }).render({ force: true });
}

/** «Actualizar armas» de la cabecera de una ficha: lo que tenga versión ampliada, al momento. Devuelve cuántos cambió. */
export async function updateSheetWeapons(actor) {
  const plan = planUpdate(actor);
  if (!plan.length) { ui.notifications?.info?.(loc("Update.SheetNothing")); return 0; }
  const n = await applyUpdate(actor, plan);
  ui.notifications?.info?.(loc("Update.SheetDone", { n, name: actor.name }));
  return n;
}

export function registerForge() {
  // Botón en la cabecera de las hojas de personaje (dnd5e y Tidy 5e heredan de ActorSheetV2).
  Hooks.on("getHeaderControlsActorSheetV2", (app, controls) => {
    const actor = app.document;
    if (!actor || !["character", "npc"].includes(actor.type)) return;
    const npcMerchant = actor.type === "npc" ? resolveMerchant(null, actor) : null;
    if (npcMerchant) {
      controls.push({
        icon: "fa-solid fa-store",
        label: "AA.Merchant.OpenNpcBtn",
        action: "aaNpcMerchant",
        onClick: () => openForge(game.user?.character ?? globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? null, npcMerchant)
      });
    }
    if (!actor.isOwner) return;
    controls.push({ icon: "fa-solid fa-hammer", label: "AA.Forge.Title", action: "aaForge", onClick: () => openForge(actor) });
    // DJ: pasar al instante las armas, armaduras y munición de esta ficha a su versión ampliada (lo mágico se conserva).
    if (game.user?.isGM) controls.push({ icon: "fa-solid fa-arrows-rotate", label: "AA.Update.SheetBtn", action: "aaUpdateWeapons", onClick: () => updateSheetWeapons(actor) });
  });
  // Botón de la Forja entre las herramientas de los tokens (controles de la escena, a la izquierda).
  Hooks.on("getSceneControlButtons", (controls) => {
    const tokens = controls?.tokens ?? controls?.token;
    if (!tokens?.tools || Array.isArray(tokens.tools)) return;
    const order = Object.keys(tokens.tools).length;
    tokens.tools.aaForge = { name: "aaForge", title: "AA.Forge.Title", icon: "fa-solid fa-hammer", order, button: true, visible: true, onChange: () => openForge() };
  });
}
