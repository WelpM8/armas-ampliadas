/**
 * Ventana «Creador de Tiendas y Mercaderes» (sólo DJ).
 * Permite crear, guardar y gestionar tiendas por tamaño de asentamiento y especialidad,
 * rerollear su inventario del día y abrirlas como ventana directamente para toda la mesa.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { rarityPill } from "./ui.mjs";
import { wbPlaque, wbHeading, wbReplace } from "./workbench.mjs";
import {
  MERCHANT_SPECIALTIES,
  SETTLEMENT_TIERS,
  deleteMerchant,
  getMerchantById,
  getMerchants,
  merchantShopItems,
  merchantTabs,
  normalizeMerchant,
  openMerchantForAll,
  rerollMerchantStock,
  sendMerchantToChat,
  tierOf,
  upsertMerchant
} from "../merchants.mjs";
import { openForge } from "./forge-app.mjs";
import { allCommissions, cancelCommission, commissionsPanelHTML, deliverCommission, deliverDue } from "../commissions.mjs";

const MERCHANT_PRESETS = {
  villageSmith: { settlement: "village", specialty: "smith", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: true },
  royalArmory: { settlement: "city", specialty: "all", priceMult: 1.15, sellMult: 0.5, allowBuy: true, allowCraft: true },
  arcaneTower: { settlement: "metropolis", specialty: "arcanist", priceMult: 1.25, sellMult: 0.5, allowBuy: true, allowCraft: true },
  alchemistShop: { settlement: "town", specialty: "alchemist", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: false },
  jewelerShop: { settlement: "city", specialty: "jeweler", priceMult: 1.1, sellMult: 0.6, allowBuy: true, allowCraft: false },
  tavernShop: { settlement: "town", specialty: "tavern", priceMult: 1, sellMult: 0.4, allowBuy: true, allowCraft: false },
  weaponsDealerShop: { settlement: "town", specialty: "weaponsDealer", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: true },
  gunsmithShop: { settlement: "town", specialty: "gunsmith", priceMult: 1.05, sellMult: 0.5, allowBuy: true, allowCraft: true },
  monsterHunterGuild: { settlement: "city", specialty: "monsterHunter", priceMult: 1.1, sellMult: 0.55, allowBuy: true, allowCraft: true },
  blackMarketShop: { settlement: "city", specialty: "blackMarket", priceMult: 1.25, sellMult: 0.45, allowBuy: true, allowCraft: true },
  herbalistShop: { settlement: "town", specialty: "herbalist", priceMult: 1, sellMult: 0.5, allowBuy: true, allowCraft: false },
  chultTraderShop: { settlement: "city", specialty: "chultTrader", priceMult: 1.05, sellMult: 0.5, allowBuy: true, allowCraft: true },
  voloShop: { settlement: "city", specialty: "volo", priceMult: 1.2, sellMult: 0.3, allowBuy: true, allowCraft: false }
};

const { ApplicationV2 } = foundry.applications.api;
const iconBtn = (act, icon, label, extra = "", cls = "") => `<button type="button" class="wb-btn is-icon is-big${cls ? ` ${cls}` : ""}" data-action="${act}" data-tooltip="${esc(label)}" aria-label="${esc(label)}"${extra}><i class="${icon}" inert></i></button>`;
const opt = (v, l, sel) => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(l)}</option>`;

export class MerchantCreatorApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-merchants",
    classes: ["armas-ampliadas", "aa-merchant-app", "aa-wb-app"],
    tag: "form",
    window: { title: "AA.Merchant.Title", icon: "fa-solid fa-store", resizable: true },
    position: { width: 880, height: 720 },
    actions: {
      newMerchant: function () { this.stockSearch = ""; this.draft = normalizeMerchant({ id: "", name: "" }); this.render(); },
      commissionDeliver: async function (_ev, target) { await this._commissionAction(target, "deliver"); },
      commissionCancel: async function (_ev, target) { await this._commissionAction(target, "cancel"); },
      deliverAllReady: async function () {
        const n = await deliverDue();
        if (n) ui.notifications?.info?.(loc("Commission.DeliveredAllToast", { n }));
        this.render();
      },
      duplicateMerchant: async function () {
        this._syncDraftFromDOM();
        const copy = normalizeMerchant({ ...(this.draft ?? {}), id: "", name: `${this.draft?.name || loc("Merchant.DefaultName")} (2)` });
        this.draft = await upsertMerchant(copy);
        ui.notifications?.info?.(loc("Merchant.Duplicated", { name: this.draft.name }));
        this.render();
      },
      applyPreset: function (_ev, target) {
        const p = MERCHANT_PRESETS[target?.dataset?.preset];
        if (!p) return;
        this.draft = normalizeMerchant({ ...(this.draft ?? {}), workMode: "timed", ...p, dailyStock: [], name: loc(`Merchant.PresetName.${target.dataset.preset}`) });
        this.render();
      },
      filterSpec: function (_ev, target) { this.specFilter = target?.dataset?.spec || "all"; this.render(); },
      selectMerchant: function (_ev, target) {
        const m = getMerchantById(target?.dataset?.id);
        if (m) { this.stockSearch = ""; this.draft = normalizeMerchant(m); this.render(); }
      },
      saveMerchant: async function () {
        this._syncDraftFromDOM();
        this.draft = await upsertMerchant(this.draft);
        ui.notifications?.info?.(loc("Merchant.Saved", { name: this.draft.name }));
        this.render();
      },
      rerollStock: async function () {
        this._syncDraftFromDOM();
        this.draft = await rerollMerchantStock(this.draft);
        ui.notifications?.info?.(loc("Merchant.Rerolled", { name: this.draft.name, count: this.draft.dailyStock?.length ?? 0 }));
        this.render();
      },
      openStore: async function () {
        this._syncDraftFromDOM();
        this.draft = await upsertMerchant(this.draft);
        openForge(null, this.draft);
      },
      openForAll: async function () {
        this._syncDraftFromDOM();
        this.draft = await upsertMerchant(this.draft);
        await openMerchantForAll(this.draft);
        ui.notifications?.info?.(loc("Merchant.OpenedForAll", { name: this.draft.name }));
        this.render();
      },
      sendChat: async function () {
        this._syncDraftFromDOM();
        this.draft = await upsertMerchant(this.draft);
        await sendMerchantToChat(this.draft);
        ui.notifications?.info?.(loc("Merchant.SentChat", { name: this.draft.name }));
        this.render();
      },
      stockInc: function (_ev, target) {
        this._syncDraftFromDOM();
        const id = target?.dataset?.id;
        const row = this.draft?.dailyStock?.find(x => x.id === id);
        if (!row) return;
        row.qty = Math.min(99, (Number(row.qty) || 1) + 1);
        this.render();
      },
      stockDec: function (_ev, target) {
        this._syncDraftFromDOM();
        const id = target?.dataset?.id;
        if (!this.draft?.dailyStock) return;
        const row = this.draft.dailyStock.find(x => x.id === id);
        if (!row) return;
        if ((Number(row.qty) || 1) <= 1) this.draft.dailyStock = this.draft.dailyStock.filter(x => x.id !== id);
        else row.qty = Number(row.qty) - 1;
        this.render();
      },
      stockRemove: function (_ev, target) {
        this._syncDraftFromDOM();
        const id = target?.dataset?.id;
        if (!this.draft?.dailyStock) return;
        this.draft.dailyStock = this.draft.dailyStock.filter(x => x.id !== id);
        this.render();
      },
      clearStock: function () {
        this._syncDraftFromDOM();
        if (!this.draft) return;
        this.draft.dailyStock = [];
        this.render();
      },
      addStockItem: function (_ev, target) {
        this._syncDraftFromDOM();
        const id = target?.dataset?.id;
        if (!this.draft || !id) return;
        this.draft.dailyStock ??= [];
        const existing = this.draft.dailyStock.find(x => x.id === id);
        if (existing) existing.qty = Math.min(99, (Number(existing.qty) || 1) + 1);
        else this.draft.dailyStock.push({ id, qty: 1 });
        this.render();
      },
      deleteMerchant: async function (_ev, target) {
        const id = target?.dataset?.id || this.draft?.id;
        if (!id) return;
        await deleteMerchant(id);
        if (this.draft?.id === id) this.draft = normalizeMerchant({ id: "", name: "" });
        ui.notifications?.info?.(loc("Merchant.Deleted"));
        this.render();
      }
    }
  };

  draft = null;
  specFilter = "all";
  stockSearch = "";

  constructor(options = {}) {
    super(options);
    const first = getMerchants()[0];
    this.draft = normalizeMerchant(options.merchant ?? first ?? {});
  }

  _dailyStockEditorHTML(d) {
    if (!d.allowBuy) return "";
    const isEs = (game.i18n?.lang ?? "es").startsWith("es");
    const allCatalog = merchantShopItems(d, "all");
    const catalogMap = new Map(allCatalog.map(x => [x.id, x]));
    const stock = Array.isArray(d.dailyStock) ? d.dailyStock : [];
    const rows = stock.map(s => {
      const info = catalogMap.get(s.id);
      const name = info ? (isEs ? info.es : info.en) : s.id;
      const rar = info?.rarity ? ` ${rarityPill(info.rarity)}` : "";
      return `<div class="aa-merchant-stock-row">
        <span class="aa-merchant-stock-name">${esc(name)}${rar}</span>
        <span class="aa-merchant-stock-ctrls">
          <button type="button" class="aa-forge-inspect-btn" data-action="stockDec" data-id="${esc(s.id)}">-</button>
          <strong>×${Number(s.qty) || 1}</strong>
          <button type="button" class="aa-forge-inspect-btn" data-action="stockInc" data-id="${esc(s.id)}">+</button>
          <button type="button" class="aa-forge-inspect-btn" data-action="stockRemove" data-id="${esc(s.id)}"><i class="fa-solid fa-xmark" inert></i></button>
        </span>
      </div>`;
    }).join("");
    const sq = this.stockSearch.trim().toLowerCase();
    const hits = sq.length >= 2 ? allCatalog.filter(x => `${x.es} ${x.en} ${x.id}`.toLowerCase().includes(sq)).slice(0, 8) : [];
    const hitHtml = sq.length >= 2 ? `<div class="aa-loot-search-hits">${hits.map(h => `<button type="button" class="aa-filter-chip" data-action="addStockItem" data-id="${esc(h.id)}"><i class="fa-solid fa-plus" inert></i> ${esc(isEs ? h.es : h.en)} <small>(${esc(loc(`Rarity.${h.rarity}`))})</small></button>`).join("") || `<span class="aa-muted">${esc(loc("Merchant.ShopEmpty"))}</span>`}</div>` : "";
    const clearBtn = stock.length ? `<button type="button" class="aa-filter-chip" data-action="clearStock" style="margin-left:auto;"><i class="fa-solid fa-trash" inert></i> ${esc(loc("Merchant.ClearStock"))}</button>` : "";
    return `<details class="aa-merchant-stock-box"${sq.length >= 2 ? " open" : ""}><summary style="display:flex;align-items:center;gap:6px;"><i class="fa-solid fa-boxes-stacked" inert></i> <span>${esc(loc("Merchant.DailyStockEdit", { count: stock.length }))}</span>${clearBtn}</summary><div class="aa-loot-add-search" style="margin-top:6px;"><input type="text" name="stockSearch" value="${esc(this.stockSearch)}" placeholder="${esc(loc("Merchant.AddStockPlaceholder"))}">${hitHtml}</div><div class="aa-merchant-stock-list">${rows}</div></details>`;
  }

  _capabilitiesSummary(m) {
    const t = tierOf(m);
    const tabs = merchantTabs(m).map(k => loc(`Forge.Tab.${k}`)).join(" · ");
    const paths = t.paths.length ? t.paths.map(p => loc(`Prop.${p}`).replace(/^Senda /, "")).join(", ") : loc("Merchant.None");
    const mats = t.materials.map(k => loc(`Material.${k}`)).join(", ");
    const stockCount = m.dailyStock?.length || t.stockSize || 0;
    const sellPct = Math.round((m.sellMult ?? 0.5) * 100);
    const updatedStr = m.stockUpdatedAt ? ` · <span class="aa-muted">${esc(loc("Merchant.LastReroll", { date: new Date(m.stockUpdatedAt).toLocaleString(game.i18n.lang, { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) }))}</span>` : "";
    const matNames = t.materials.map(k => loc(`Material.${k}`));
    const matsHtml = matNames.length > 6
      ? `<details class="aa-cap-mats"><summary>${esc(loc("Merchant.CapMatsCount", { n: matNames.length }))}: ${esc(matNames.slice(0, 5).join(", "))}<span class="aa-cap-more">${esc(loc("Merchant.CapMatsMore", { n: matNames.length - 5 }))}</span></summary><div>${esc(matNames.join(", "))}</div></details>`
      : esc(mats || loc("Merchant.None"));
    const arcane = t.maxArcaneRank ? `R${t.maxArcaneRank} ${t.allowArcaneMajor ? loc("Merchant.CapMajor") : loc("Merchant.CapMinor")}` : loc("Merchant.None");
    return `<div class="aa-merchant-summary"><dl class="aa-cap-grid">
      <dt>${esc(loc("Merchant.CapTabs"))}</dt><dd>${esc(tabs)}</dd>
      <dt>${esc(loc("Merchant.CapStock"))}</dt><dd>${stockCount} ${esc(loc("Merchant.CapStockUnit"))}${updatedStr} · ${esc(loc("Merchant.CapSell"))} ${sellPct}%</dd>
      <dt>${esc(loc("Merchant.CapMartial"))}</dt><dd>${t.maxMartialRank ? `R${t.maxMartialRank}` : esc(loc("Merchant.None"))} · ${esc(loc("Merchant.CapPaths"))}: ${esc(paths)}</dd>
      <dt>${esc(loc("Merchant.CapMagic"))}</dt><dd>${esc(t.allowEnchantE ? loc("Merchant.Yes") : loc("Merchant.No"))} (E) · ${esc(loc("Merchant.CapArcane"))}: ${esc(arcane)}</dd>
      <dt>${esc(loc("Merchant.CapRunes"))}</dt><dd>${esc(loc(`Rarity.${t.maxRuneRarity}`))}</dd>
      <dt>${esc(loc("Merchant.CapMats"))}</dt><dd>${matsHtml}</dd>
    </dl></div>`;
  }

  async _commissionAction(target, what) {
    try {
      const actor = game.actors?.get?.(target?.dataset?.actorId);
      const id = target?.dataset?.commission;
      if (!actor || !id) return;
      const done = what === "deliver" ? await deliverCommission(actor, id, { early: true }) : await cancelCommission(actor, id);
      if (!done) ui.notifications?.warn?.(loc("Commission.Gone"));
    } catch (err) { ui.notifications?.error?.(err.message); }
    this.render();
  }

  async _renderHTML() {
    if (!game.user?.isGM) return `<p class="aa-empty"><i class="fa-solid fa-lock" inert></i> ${esc(loc("Merchant.GmOnly"))}</p>`;
    const list = getMerchants();
    const d = this.draft ?? normalizeMerchant({});

    let filteredList = this.specFilter === "all" ? list : list.filter(m => m.specialty === this.specFilter);
    if (this.specFilter !== "all" && !filteredList.length) { this.specFilter = "all"; filteredList = list; }
    const specFilters = list.length > 1 ? `<div class="aa-filter-bar">${[["all", loc("Merchant.FilterAll")], ...Object.keys(MERCHANT_SPECIALTIES).map(k => [k, loc(`Merchant.Specialty.${k}`)])].map(([k, lbl]) => `<button type="button" class="aa-filter-chip${this.specFilter === k ? " is-active" : ""}" data-action="filterSpec" data-spec="${k}">${esc(lbl)}</button>`).join("")}</div>` : "";
    const listHTML = `<aside class="aa-wb-aside aa-merchant-list">
      <div class="aa-wb-aside-block">
        <div class="aa-wb-aside-head"><h4>${esc(loc("Merchant.SavedList"))}</h4><span class="aa-muted">${filteredList.length}/${list.length}</span></div>
        ${specFilters}
      </div>
      ${filteredList.length ? `<div class="aa-wb-signlist aa-merchant-chips">${filteredList.map(m => `<button type="button" class="aa-wb-signrow aa-merchant-chip${m.id === d.id ? " is-active" : ""}" data-action="selectMerchant" data-id="${esc(m.id)}"${m.id === d.id ? ` aria-current="true"` : ""}>
        <i class="fa-solid fa-store" inert></i><span class="aa-wb-signrow-text"><span>${esc(m.name)}</span>
        <small><span>${esc(loc(`Merchant.Settlement.${m.settlement}`))}</span><span>${esc(loc(`Merchant.Specialty.${m.specialty}`))}</span></small></span>
      </button>`).join("")}</div>` : `<div class="aa-wb-empty"><i class="fa-solid fa-store-slash" inert></i><p>${esc(loc("Merchant.EmptyList"))}</p></div>`}
      <div class="aa-loot-roll-bar"><button type="button" class="wb-btn is-big" data-action="newMerchant"><i class="fa-solid fa-plus" inert></i> ${esc(loc("Merchant.NewBtn"))}</button></div>
    </aside>`;

    const settlementOpts = Object.keys(SETTLEMENT_TIERS).map(k => opt(k, loc(`Merchant.Settlement.${k}`), d.settlement)).join("");
    const specialtyOpts = Object.keys(MERCHANT_SPECIALTIES).map(k => opt(k, loc(`Merchant.Specialty.${k}`), d.specialty)).join("");

    const formHTML = `<div class="aa-wb-panel aa-forge-section">
      ${wbHeading("fa-solid fa-store", d.name || loc("Merchant.NewTitle"))}
      <div class="aa-wb-chips aa-preset-row">
        <span class="aa-wb-addbar-label">${esc(loc("Merchant.PresetsLabel"))}</span>
        ${Object.keys(MERCHANT_PRESETS).map(k => `<button type="button" class="aa-wb-chip" data-action="applyPreset" data-preset="${k}">${esc(loc(`Merchant.Preset.${k}`))}</button>`).join("")}
      </div>
      <div class="form-group"><label>${esc(loc("Merchant.NameLabel"))}</label><div class="form-fields"><input type="text" name="name" value="${esc(d.name)}"></div></div>
      <div class="form-group"><label>${esc(loc("Merchant.SettlementLabel"))}</label><div class="form-fields"><select name="settlement">${settlementOpts}</select></div></div>
      <div class="form-group"><label>${esc(loc("Merchant.SpecialtyLabel"))}</label><div class="form-fields"><select name="specialty">${specialtyOpts}</select></div></div>
      <div class="form-group"><label>${esc(loc("Merchant.PriceMultLabel"))}</label><div class="form-fields"><input type="number" name="priceMult" min="0.25" max="5" step="0.05" value="${esc(d.priceMult)}"></div></div>
      <div class="form-group"><label>${esc(loc("Merchant.SellMultLabel"))}</label><div class="form-fields"><input type="number" name="sellMult" min="0" max="1" step="0.05" value="${esc(d.sellMult ?? 0.5)}"></div></div>
      <div class="form-group"><label>${esc(loc("Merchant.NotesLabel"))}</label><div class="form-fields"><input type="text" name="notes" value="${esc(d.notes)}" placeholder="${esc(loc("Merchant.NotesPlaceholder"))}"></div></div>
      <div class="aa-merchant-checks">
        <label class="aa-check"><input type="checkbox" name="allowBuy"${d.allowBuy ? " checked" : ""}> ${esc(loc("Merchant.AllowBuy"))}</label>
        <label class="aa-check"><input type="checkbox" name="allowCraft"${d.allowCraft ? " checked" : ""}> ${esc(loc("Merchant.AllowCraft"))}</label>
      </div>
      ${d.allowCraft ? `<div class="form-group"><label>${esc(loc("Merchant.WorkModeLabel"))}</label><div class="form-fields"><select name="workMode">${["timed", "instant"].map(k => opt(k, loc(`Merchant.WorkMode.${k}`), d.workMode ?? "timed")).join("")}</select></div></div><p class="aa-hint">${esc(loc(`Merchant.WorkModeHint.${d.workMode ?? "timed"}`))}</p>` : ""}
      ${this._capabilitiesSummary(d)}
      ${this._dailyStockEditorHTML(d)}
    </div>`;
    const footHTML = `<footer class="aa-wb-foot aa-merchant-actions">
        <div class="aa-wb-acts aa-merchant-actions-more">
          ${iconBtn("rerollStock", "fa-solid fa-dice", loc("Merchant.RerollDayBtn"))}
          ${iconBtn("sendChat", "fa-solid fa-comments", loc("Merchant.SendChatBtn"))}
          ${list.some(m => m.id === d.id) ? iconBtn("duplicateMerchant", "fa-solid fa-copy", loc("Merchant.DuplicateBtn")) + iconBtn("deleteMerchant", "fa-solid fa-trash", loc("Merchant.DeleteBtn"), ` data-id="${esc(d.id)}"`, "is-danger") : ""}
        </div>
        <span class="aa-wb-spacer"></span>
        <div class="aa-wb-acts aa-merchant-actions-main">
          <button type="button" class="wb-btn is-big" data-action="openForAll"><i class="fa-solid fa-users" inert></i> ${esc(loc("Merchant.OpenForAllBtn"))}</button>
          <button type="button" class="wb-btn is-big" data-action="openStore"><i class="fa-solid fa-door-open" inert></i> ${esc(loc("Merchant.OpenStoreBtn"))}</button>
          <button type="button" class="wb-btn is-primary is-big aa-forge-cta" data-action="saveMerchant"><i class="fa-solid fa-floppy-disk" inert></i> ${esc(loc("Merchant.SaveBtn"))}</button>
        </div>
      </footer>`;

    const pending = allCommissions();
    const nowTime = Number(globalThis.game?.time?.worldTime) || 0;
    const readyCount = pending.filter(x => x.c.readyAt <= nowTime).length;
    const deliverAllBtn = readyCount ? ` <button type="button" class="aa-filter-chip" data-action="deliverAllReady" style="margin-left:auto;"><i class="fa-solid fa-hand-holding" inert></i> ${esc(loc("Commission.DeliverAllReady", { n: readyCount }))}</button>` : "";
    const pendingHTML = pending.length ? `<details class="aa-commission-box" open><summary style="display:flex;align-items:center;gap:6px;"><i class="fa-solid fa-hourglass-half" inert></i> <span>${esc(loc("Commission.Pending"))} (${pending.length})</span>${deliverAllBtn}</summary>${commissionsPanelHTML(pending, { gm: true, showActor: true })}</details>` : "";
    const plaque = wbPlaque({ title: loc("Merchant.Title"), sub: `<span>${esc(loc("Merchant.PlaqueSub", { n: list.length }))}</span>`, emblem: "\\f54e" });
    return `<div class="aa-wb">${plaque}${pendingHTML}<div class="aa-wb-body is-split">${listHTML}<main class="aa-wb-main">${formHTML}</main></div>${footHTML}</div>`;
  }

  _syncDraftFromDOM() {
    if (!this.draft || !this.element) return;
    for (const el of this.element.querySelectorAll("input[name], select[name]")) {
      const n = el.name;
      if (n === "stockSearch") { this.stockSearch = el.value; continue; }
      if (el.type === "checkbox") this.draft[n] = el.checked;
      else if (n === "priceMult") this.draft.priceMult = Number(el.value) || 1;
      else if (n === "sellMult") this.draft.sellMult = Math.max(0, Math.min(1, Number(el.value) ?? 0.5));
      else this.draft[n] = el.value;
    }
  }

  _replaceHTML(result, content) {
    const active = document.activeElement;
    const focusName = (active && this.element?.contains(active) && ["name", "notes", "priceMult", "sellMult", "stockSearch"].includes(active.name)) ? active.name : null;
    const s1 = (focusName && active.type !== "number") ? active.selectionStart : null;
    const s2 = (focusName && active.type !== "number") ? active.selectionEnd : null;
    wbReplace(content, result);
    if (focusName) {
      const next = content.querySelector(`[name="${focusName}"]`);
      if (next) {
        next.focus();
        if (s1 !== null && next.type !== "number" && next.setSelectionRange) next.setSelectionRange(s1, s2);
      }
    }
  }

  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    this.element?.addEventListener?.("change", (ev) => {
      const t = ev.target;
      if (!t?.name || !this.draft) return;
      if (t.name === "stockSearch") { this.stockSearch = t.value; this.render(); return; }
      if (t.type === "checkbox") this.draft[t.name] = t.checked;
      else if (t.name === "priceMult") this.draft.priceMult = Number(t.value) || 1;
      else if (t.name === "sellMult") this.draft.sellMult = Math.max(0, Math.min(1, Number(t.value) ?? 0.5));
      else {
        this.draft[t.name] = t.value;
        if (t.name === "settlement" || t.name === "specialty") this.draft.dailyStock = [];
      }
      this.render();
    });
    let stTimer = null;
    this.element?.addEventListener?.("input", (ev) => {
      const t = ev.target;
      if (t?.name !== "stockSearch") return;
      this.stockSearch = t.value;
      clearTimeout(stTimer);
      stTimer = setTimeout(() => this.render(), 140);
    });
  }
}

export function openMerchants(merchant = null) {
  return new MerchantCreatorApp({ merchant }).render({ force: true });
}

export function registerMerchantMenu() {
  game.settings.registerMenu(MODULE_ID, "merchantMenu", {
    name: "AA.Merchant.MenuName",
    label: "AA.Merchant.MenuLabel",
    hint: "AA.Merchant.MenuHint",
    icon: "fa-solid fa-store",
    type: MerchantCreatorApp,
    restricted: true
  });
}
