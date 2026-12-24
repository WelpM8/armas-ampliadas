/**
 * Ventana «Herbolario de Hamund»: forrajeo por bioma, recolección dirigida (Picking CD 25),
 * uso con toxicidad opcional, destilación de tinturas (Mona), mercader (Harry Holderhek) y catálogo A–Z.
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { wbPlaque, wbIndex, wbPurse, wbReplace } from "../../apps/workbench.mjs";
import { HT, rarityLabel, L, herbName } from "../i18n.mjs";
import { gp as gpText, herbFull, herbNameHtml, herbNameText, herbSummary, hmText, num, usesLabel } from "../herb-text.mjs";
import { card, postCard } from "../chat.mjs";
import { chultHerbBonus } from "../../chult-bridge.mjs";
import { managedMessage } from "../compat.mjs";
import { HAMUND_DESCRIPTIONS } from "../data/hamund-descriptions.mjs";
import { AMETHYST_FLORA_HERBS } from "../data/amethyst-dragon-flora.mjs";
import { HAMUND_TABLES, herbItemData } from "../data/hamund-herbs.mjs";
import { adFloraItemData } from "../data/amethyst-dragon-flora.mjs";
import { hmItemData } from "../data/herbal-medicine.mjs";
import { mpPotionItemData } from "../data/medica-plantarum.mjs";
import { openHerbalSheet } from "../items-pack.mjs";
import {
  HAMUND_HERBS,
  HERBS_BY_ID,
  HERB_BIOMES,
  activeHerb,
  activeHerbName,
  brewTincture,
  herbIdentifyBudget,
  herbKind,
  herbSpec,
  herbIdentifyDC,
  identifyHamundHerb,
  isHerbIdentified,
  apothecaryDC,
  buyFromHarry,
  craftHerbalMedicine,
  forageMedicinalHerbs,
  hasApothecary,
  hasCodex,
  HERBAL_MEDICINE_ITEMS,
  HM_BY_ID,
  makePoultice,
  medicinalHerbsQty,
  giveWildHerbalMed,
  useHerbalMedicine,
  wildHerbalMedForage,
  clearActiveHerb,
  herbStatus,
  giveHamundHerb,
  harryPrice,
  herbsFromForage,
  tinctureCost,
  toxicityDC,
  useHamundHerb,
  zoneToHerbBiomes
} from "../hamund.mjs";
import {
  MP_BIOMES,
  MP_ING_BY_ID,
  MP_INGREDIENTS,
  MP_RECIPES,
  giveMpIngredient,
  mpCraftPotion,
  mpForageThresholds,
  mpIngName,
  mpLabel,
  mpLearnRecipe,
  mpMatchIngredients,
  mpNotebook,
  mpRecEffect,
  mpRecName,
  mpRollForage,
  zoneToMpBiomes
} from "../medica-plantarum.mjs";
import { getDCMod, getSetting, getPickDC, getRules, isUnifiedForage, setSetting } from "../settings.mjs";
import { members } from "../toa.mjs";
import { currentZone } from "../zones.mjs";
import { purseCp } from "../../money.mjs";
import { openManual } from "../manual-pack.mjs";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();


function herbChipsHtml(h) {
  const chips = [];
  const tox = String(h?.toxicity ?? "").toLowerCase();
  if (tox && ["ninguna", "baja", "media", "alta"].includes(tox)) {
    const label = tox === "ninguna" ? HT("ToxNone") : HT(h.toxDC ? "ToxLevelDC" : "ToxLevel", { level: HT(`Tox.${tox}`), dc: h.toxDC });
    chips.push(`<span class="aa-herb-chip aa-tox-${tox}">${esc(label)}</span>`);
  }
  if (String(h?.id ?? "").startsWith("ad_")) {
    chips.push(`<span class="aa-herb-chip aa-src-ad">Amethyst</span>`);
  }
  return chips.length ? `<span class="aa-herb-chips">${chips.join("")}</span>` : "";
}

function iconBadgeHtml(kind = "herb") {
  const map = {
    herb: ["fa-seedling", "is-herb"],
    tincture: ["fa-flask", "is-tincture"],
    kit: ["fa-kit-medical", "is-kit"],
    codex: ["fa-book-medical", "is-codex"],
    hm: ["fa-mortar-pestle", "is-hm"]
  };
  const [icon, cls] = map[kind] ?? map.herb;
  return `<span class="exp-hamund-icon-badge ${cls}" aria-hidden="true"><i class="fa-solid ${icon}"></i></span>`;
}

/** Ficha completa (la misma del compendio) de un objeto del Herbolario: kind "herb" | "hm" | "mp". */
function fullCardHtml(kind, id) {
  if (kind === "herb") return (String(id).startsWith("ad_") ? adFloraItemData(id) : herbItemData(id, 1))?.system?.description?.value ?? "";
  if (kind === "hm") return hmItemData(id, 1)?.system?.description?.value ?? "";
  if (kind === "mp") return mpPotionItemData(id, 1, { dcMod: getDCMod() })?.system?.description?.value ?? "";
  return "";
}

export class HamundApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "herbolario-y-alquimia",
    classes: ["expedicion", "exp-hamund-app", "aa-wb-app"],
    tag: "section",
    window: { title: "AA.Herbal.WindowTitle", icon: "fa-solid fa-seedling", resizable: true },
    position: { width: 860, height: 700 },
    actions: {
      switchTab: function (_ev, t) { this.tab = t.dataset.tab; this.render(); },
      forageRoll: async function () { await this._doForage(); },
      pickRoll: async function () { await this._doPick(); },
      useHerb: async function (_ev, t) { await this._doUse(t.dataset.itemId); },
      identifyHerb: async function (_ev, t) { await this._doIdentify(t.dataset.itemId, false); },
      revealHerb: async function (_ev, t) { await this._doIdentify(t.dataset.itemId, true); },
      brewHerb: async function (_ev, t) { await this._doBrew(t.dataset.itemId, t.dataset.mona === "1"); },
      buyHerb: async function (_ev, t) { await this._doBuy(t.dataset.herbId); },
      giveHerb: async function (_ev, t) { await this._doGive(t.dataset.herbId); },
      clearActive: async function () { const a = this._selectedActor(); if (a) { await clearActiveHerb(a); this.render(); } },
      craftHm: async function (_ev, t) { await this._doCraftHm(t.dataset.hmId, { batch: t.dataset.batch === "1", useCodex: t.dataset.codex === "1" }); },
      useHm: async function (_ev, t) { await this._doUseHm(t.dataset.itemId); },
      giveHm: async function (_ev, t) { await this._doGiveHm(t.dataset.hmId); },
      poultice: async function () { await this._doPoultice(); },
      mpForageRoll: async function () { await this._doMpForage(); },
      mpCraft: async function (_ev, t) { await this._doMpCraft(t.dataset.recId); },
      mpLearn: async function (_ev, t) { await this._doMpLearn(t.dataset.recId, false); },
      mpUnlock: async function (_ev, t) { await this._doMpLearn(t.dataset.recId, true); },
      mpGiveIng: async function () { await this._doMpGiveIng(); },
      openManual: async function () { await openManual(); },
      // Como en la Tienda de armas: el nombre despliega la ficha completa; otra pulsación la cierra.
      inspectHerb: function (_ev, t) {
        const key = `${t.dataset.kind}:${t.dataset.id}`;
        this.inspect = this.inspect === key ? null : key;
        this.render();
      },
      openHerbSheet: async function (_ev, t) {
        if (t.dataset.kind === "own") return this._selectedActor()?.items?.get?.(t.dataset.id)?.sheet?.render({ force: true });
        if (!(await openHerbalSheet(t.dataset.kind, t.dataset.id))) ui.notifications?.warn?.(HT("SheetMissing"));
      }
    }
  };

  constructor(options = {}) {
    super(options);
    this.tab = "forage";
    this.actorId = null;
    this.biome = null;
    this.pickHerbId = null;
    this.search = "";
    this.filterBiome = "all";
    this.harryDiscount = false;
    this.useMedHerbs = false;
    this.mpBiome = zoneToMpBiomes(currentZone()?.id)[0] ?? "tropicalForest";
    this.mpSearch = "";
    this.mpFilter = "all";
    this.mpIngId = MP_INGREDIENTS[0]?.id ?? "";
    this.inspect = null;
  }

  /** Nombre que despliega la ficha completa. */
  _nameBtn(kind, id, labelHtml) {
    const open = this.inspect === `${kind}:${id}`;
    return `<button type="button" class="exp-hamund-name" data-action="inspectHerb" data-kind="${esc(kind)}" data-id="${esc(id)}" aria-expanded="${open}" data-tooltip="${esc(HT("InspectTip"))}">${labelHtml}<i class="fa-solid fa-chevron-down exp-hamund-caret" inert></i></button>`;
  }

  /** Botón del libro: abre el objeto desde el compendio (se puede arrastrar a una ficha). */
  _sheetBtn(kind, id) {
    return `<button type="button" class="exp-btn exp-mini is-icon" data-action="openHerbSheet" data-kind="${esc(kind)}" data-id="${esc(id)}" data-tooltip="${esc(HT("OpenSheetTip"))}" aria-label="${esc(HT("OpenSheetTip"))}"><i class="fa-solid fa-book-open" inert></i></button>`;
  }

  /** Ficha desplegada bajo la fila, si es la abierta. */
  _detailHtml(kind, id) {
    return this.inspect === `${kind}:${id}` ? `<div class="exp-hamund-detail">${fullCardHtml(kind, id)}</div>` : "";
  }

  get title() { return HT("WindowTitle"); }

  /** El grupo, y además quien la abrió (desde el HUD puede ser un PNJ o un aliado que no está en el grupo). */
  _visibleActors() {
    const list = members().filter(a => game.user?.isGM || a.isOwner);
    const asked = this.guestId ? game.actors?.get?.(this.guestId) : null;
    return asked?.isOwner && !list.some(a => a.id === asked.id) ? [asked, ...list] : list;
  }

  _selectedActor() {
    const list = this._visibleActors();
    if (this.actorId && list.some(a => a.id === this.actorId)) return list.find(a => a.id === this.actorId);
    const owned = list.find(a => a.isOwner);
    const fallback = owned ?? list[0] ?? null;
    this.actorId = fallback?.id ?? null;
    return fallback;
  }

  _selectedBiome() {
    if (this.biome && HERB_BIOMES.includes(this.biome)) return this.biome;
    const z = currentZone()?.id ?? currentZone()?.zone ?? "forest";
    const mapped = zoneToHerbBiomes(z)[0] ?? "forest";
    this.biome = mapped;
    return mapped;
  }

  _allHerbs() {
    return [...HAMUND_HERBS, ...AMETHYST_FLORA_HERBS];
  }

  _herbsForBiome(biome) {
    const tbl = HAMUND_TABLES[biome];
    if (biome === "barovia" && tbl) {
      const ids = new Set([...(tbl.common ?? []), ...(tbl.rare ?? [])]);
      return this._allHerbs().filter(h => ids.has(h.id) || h.env === "barovia");
    }
    return this._allHerbs().filter(h => h.env === biome);
  }

  _filterHerbs() {
    const q = norm(this.search);
    const base = this.filterBiome === "all" ? this._allHerbs() : this._herbsForBiome(this.filterBiome);
    return base.filter(h => {
      if (!q) return true;
      const full = HAMUND_DESCRIPTIONS[h.id];
      const fullT = herbFull(h.id);
      return norm(`${h.name} ${h.en} ${h.summary} ${herbSummary(h)} ${h.flavor ?? ""} ${full?.lore ?? ""} ${full?.effect ?? ""} ${fullT?.lore ?? ""} ${fullT?.effect ?? ""}`).includes(q);
    });
  }

  _catalogRowsHtml(filtered, gm) {
    return filtered.map(h => `
      <li class="exp-hamund-item${this.inspect === `herb:${h.id}` ? " is-open" : ""}">
        <div class="exp-hamund-head-row">
          ${iconBadgeHtml("herb")}
          <div>
            ${this._nameBtn("herb", h.id, herbNameHtml(h))} · <small>${esc(loc(`Hamund.Biome.${h.env}`))} · ${gpText(h.price)}${h.prep ? " · Prep." : ""}</small>${herbChipsHtml(h)}
          </div>
        </div>
        <div class="exp-hamund-actions">
          ${this._sheetBtn("herb", h.id)}
          ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="giveHerb" data-herb-id="${esc(h.id)}"><i class="fa-solid fa-plus"></i> ${esc(loc("Hamund.GiveBtn"))}</button>` : ""}
        </div>
        ${this._detailHtml("herb", h.id)}
      </li>`).join("");
  }

  _shopRowsHtml(filtered) {
    return filtered.map(h => {
      const price = harryPrice(h.id, { discount: this.harryDiscount });
      return `
        <li class="exp-hamund-item${this.inspect === `herb:${h.id}` ? " is-open" : ""}">
          <div class="exp-hamund-head-row">
            ${iconBadgeHtml("herb")}
            <div>
              ${this._nameBtn("herb", h.id, herbNameHtml(h))} · <small>${esc(loc(`Hamund.Biome.${h.env}`))}${h.prep ? " · Prep." : ""}</small>${herbChipsHtml(h)}
            </div>
          </div>
          <div class="exp-hamund-actions">
            ${this._sheetBtn("herb", h.id)}
            <button type="button" class="exp-btn exp-mini" data-action="buyHerb" data-herb-id="${esc(h.id)}"><i class="fa-solid fa-coins"></i> ${gpText(price)}</button>
          </div>
          ${this._detailHtml("herb", h.id)}
        </li>`;
    }).join("");
  }


  _mpRowsHtml(actor, gm) {
    const q = norm(this.mpSearch);
    const nb = mpNotebook(actor);
    const list = MP_RECIPES.filter(r => {
      if (this.mpFilter === "known" && !nb.knownSet.has(r.id)) return false;
      if (this.mpFilter === "standard" && !r.standard) return false;
      return !q || norm(`${r.name} ${r.en} ${r.effect} ${mpRecEffect(r.id)}`).includes(q);
    });
    if (!list.length) return `<li class="exp-hint">${esc(loc("Hamund.EmptyCatalog"))}</li>`;
    return list.map(r => {
      const known = nb.knownSet.has(r.id);
      const match = actor ? mpMatchIngredients(actor, r.id) : { ok: false, missing: [] };
      const ingText = r.ingredients.map(req => {
        if (req.id) return `${mpIngName(req.id)}${req.qty > 1 ? ` ×${req.qty}` : ""}`;
        return mpLabel(req.label ?? "Ingrediente");
      }).join(", ");
      const complex = r.rarity === "rare" || r.rarity === "veryRare" || r.rarity === "legendary";
      const missingTip = match.missing.length ? `${loc("Hamund.MP.Missing")}: ${match.missing.join(", ")}` : "";
      const dcText = r.saveDC ? ` (${L({ es: "CD", en: "DC" })} ${r.saveDC + getDCMod()})` : "";
      return `<li class="exp-hamund-item${this.inspect === `mp:${r.id}` ? " is-open" : ""}">
        <div class="exp-hamund-head-row">
          ${iconBadgeHtml(r.id === "mpLuckyCat" || r.id === "mpPoison" ? "kit" : "tincture")}
          <div>
            ${this._nameBtn("mp", r.id, `<strong>${esc(mpRecName(r.id))}</strong>`)} <span class="exp-tag">${esc(loc(`Hamund.Rarity.${r.rarity}`))}</span>${r.standard ? ` <span class="exp-tag">${esc(loc("Hamund.MP.Standard"))}</span>` : ""}${r.homebrew ? ` <span class="exp-tag">Homebrew</span>` : ""} <span class="exp-hint">(${r.copyHours} h)</span>
            <div class="exp-hint"><strong>${esc(loc("Hamund.MP.Ingredients"))}:</strong> ${esc(ingText)}${esc(dcText)}</div>
          </div>
        </div>
        <div class="exp-hamund-actions">
          ${this._sheetBtn("mp", r.id)}
          ${known
            ? `<button type="button" class="exp-btn exp-mini" data-action="mpCraft" data-rec-id="${esc(r.id)}" ${match.ok ? "" : `disabled title="${esc(missingTip)}"`}><i class="fa-solid fa-flask"></i> ${esc(loc("Hamund.MP.CraftBtn"))}</button>`
            : `<button type="button" class="exp-btn exp-mini" data-action="mpLearn" data-rec-id="${esc(r.id)}"><i class="fa-solid fa-book-open"></i> ${esc(complex ? loc("Hamund.MP.DecipherBtn", { pct: nb.decipherPct }) : loc("Hamund.MP.CopyBtn"))}</button>
               ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="mpUnlock" data-rec-id="${esc(r.id)}" title="${esc(loc("Hamund.MP.UnlockTip"))}"><i class="fa-solid fa-unlock"></i></button>` : ""}`}
        </div>
        ${this._detailHtml("mp", r.id)}
      </li>`;
    }).join("");
  }

  _hmRowsHtml(actor, gm) {
    const q = norm(this.search);
    const apoth = hasApothecary(actor);
    const codex = hasCodex(actor);
    const ownedMap = new Map();
    for (const i of actor?.items ?? []) {
      const k = i.flags?.[MODULE_ID]?.herbalMed;
      if (k && isHerbIdentified(i) && !ownedMap.has(k)) ownedMap.set(k, i);
    }
    return HERBAL_MEDICINE_ITEMS.filter(x => { const t = hmText(x); return !q || norm(`${x.name} ${x.enName} ${x.summary} ${x.lore} ${x.effect} ${x.ingredient ?? ""} ${t.summary} ${t.lore} ${t.effect}`).includes(q); }).map(x => {
      const owned = ownedMap.get(x.id);
      const codexPrice = Math.round((x.price * 0.5) * 100) / 100;
      return `
      <li class="exp-hamund-item${this.inspect === `hm:${x.id}` ? " is-open" : ""}">
        <div class="exp-hamund-head-row">
          ${iconBadgeHtml(x.id === "hmAntidoteKit" ? "kit" : "hm")}
          <div>
            ${this._nameBtn("hm", x.id, herbNameHtml({ name: x.name, en: x.enName }))} · <small>${gpText(x.price)}${x.uses > 1 ? ` · ${usesLabel(x.uses)}` : ""}</small>
          </div>
        </div>
        <div class="exp-hamund-actions">
          ${this._sheetBtn("hm", x.id)}
          ${owned ? `<button type="button" class="exp-btn exp-mini" data-action="useHm" data-item-id="${esc(owned.id)}">${esc(loc("Hamund.UseBtn"))}</button>` : ""}
          <button type="button" class="exp-btn exp-mini" data-action="craftHm" data-hm-id="${esc(x.id)}"><i class="fa-solid fa-mortar-pestle"></i> ${this.useMedHerbs ? `${Math.max(1, Math.ceil(x.price / 5))} lb` : gpText(x.price)}</button>
          ${apoth ? `<button type="button" class="exp-btn exp-mini" data-action="craftHm" data-hm-id="${esc(x.id)}" data-batch="1" title="${esc(loc("Hamund.BatchHint"))}">×2</button>` : ""}
          ${codex && x.price <= 50 ? `<button type="button" class="exp-btn exp-mini" data-action="craftHm" data-hm-id="${esc(x.id)}" data-codex="1" title="${esc(loc("Hamund.CodexHint"))}">${gpText(codexPrice)}</button>` : ""}
          ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="giveHm" data-hm-id="${esc(x.id)}"><i class="fa-solid fa-plus"></i> ${esc(loc("Hamund.GiveBtn"))}</button>` : ""}
        </div>
        ${this._detailHtml("hm", x.id)}
      </li>`;
    }).join("");
  }

  async _renderHTML() {
    const actor = this._selectedActor();
    const biome = this._selectedBiome();
    const list = this._visibleActors();
    const actorOpts = list.map(a => `<option value="${esc(a.id)}"${a.id === actor?.id ? " selected" : ""}>${esc(a.name)}</option>`).join("");
    const biomeOpts = HERB_BIOMES.map(b => `<option value="${esc(b)}"${b === biome ? " selected" : ""}>${esc(loc(`Hamund.Biome.${b}`))}</option>`).join("");

    const gm = !!game.user?.isGM;
    if (!gm && this.tab === "shop") this.tab = "use";
    const tabIcons = {
      forage: "fa-leaf",
      use: "fa-mortar-pestle",
      apothecary: "fa-kit-medical",
      medica: "fa-flask",
      shop: "fa-coins",
      catalog: "fa-book-open"
    };
    const tabIds = ["forage", "use", "apothecary", "medica", ...(gm ? ["shop"] : []), "catalog"];
    const tabs = wbIndex(tabIds.flatMap(t => [...(t === "shop" || (t === "catalog" && !gm) ? [{ sep: true }] : []), { id: t, icon: `fa-solid ${tabIcons[t]}`, label: loc(`Hamund.Tab.${t}`) }]), this.tab, { tabClass: "hya-tab" });

    let body = "";
    if (this.tab === "forage") {
      const biomeHerbs = this._herbsForBiome(biome);
      if (!this.pickHerbId || !biomeHerbs.some(h => h.id === this.pickHerbId)) this.pickHerbId = biomeHerbs[0]?.id ?? null;
      const pickOpts = biomeHerbs.map(h =>
        `<option value="${esc(h.id)}"${h.id === this.pickHerbId ? " selected" : ""}>${esc(herbNameText(h))} — ${h.rarity === "rare" ? loc("Hamund.Rare") : loc("Hamund.Common")}</option>`
      ).join("");
      body = `
        <div class="exp-hamund-box">
          <div class="exp-hamund-row">
            <label>${esc(loc("Hamund.BiomeLabel"))} <select data-role="biome">${biomeOpts}</select></label>
            <button type="button" class="exp-btn" data-action="forageRoll"><i class="fa-solid fa-leaf"></i> ${esc(loc("Hamund.ForageButton"))}</button>
          </div>
          <p class="exp-hint">${esc(loc("Hamund.ForageHint"))}</p>
        </div>
        <div class="exp-hamund-box">
          <h4>${esc(loc("Hamund.PickTitle").replace("25", String(getPickDC())))}</h4>
          <div class="exp-hamund-row">
            <select data-role="pickHerb">${pickOpts}</select>
            <button type="button" class="exp-btn" data-action="pickRoll"><i class="fa-solid fa-magnifying-glass"></i> ${esc(loc("Hamund.PickButton").replace("25", String(getPickDC())))}</button>
          </div>
          <p class="exp-hint">${esc(loc("Hamund.PickHint"))}</p>
        </div>`;
    } else if (this.tab === "use") {
      const active = activeHerb(actor);
      const used = Number(actor?.getFlag(MODULE_ID, "hamundHerbsUsed") ?? 0);
      const toxOn = !!getRules()?.extras?.hamundToxicity;
      const items = (actor?.items ?? []).filter(i => {
        const fl = i.flags?.[MODULE_ID];
        return fl?.hamundHerb || (herbKind(i) && !isHerbIdentified(i)) || takes(i);
      });
      const rows = items.length
        ? items.map(i => {
          const f = i.flags[MODULE_ID];
          const isHamund = !!f.hamundHerb, canBrew = !!HERBS_BY_ID[f.hamundHerb];
          const isTinc = !!f.tincture;
          const identified = isHerbIdentified(i);
          const idDC = herbIdentifyDC(f.hamundHerb ?? f.herbalMed ?? f.mpIngredient, i);
          const cost = isHamund ? tinctureCost(f.hamundHerb, { actor }) : 0;
          const monaCost = isHamund ? tinctureCost(f.hamundHerb, { actor, mona: true }) : 0;
          const qty = Number(i.system?.quantity ?? 1);
          const usesLeft = Math.max(0, Number(i.system?.uses?.max ?? 1) - Number(i.system?.uses?.spent ?? 0));
          const nameHtml = `<strong>${esc(i.name)}</strong>`;
          return `<li class="exp-hamund-item${!identified ? " is-unidentified" : ""}${this.inspect === `own:${i.id}` ? " is-open" : ""}">
            <div class="exp-hamund-head-row">
              ${iconBadgeHtml(isTinc || f.mpPotion || f.potion || f.adId ? "tincture" : f.herbalMed || f.remedy ? "hm" : "herb")}
              <div>
                ${identified ? this._nameBtn("own", i.id, nameHtml) : nameHtml} <small>(×${qty}${usesLeft > 1 ? `, ${usesLabel(usesLeft)}` : ""})</small>
                ${!identified
                  ? `<div class="exp-hamund-chips"><span class="exp-chip exp-chip-tox">${esc(HT("UnidentifiedDC", { dc: idDC }))}</span></div><p class="exp-hint">${esc(HT("UnidentifiedHint"))}</p>`
                  : ""}
              </div>
            </div>
            <div class="exp-hamund-actions">
              ${identified ? this._sheetBtn("own", i.id) : ""}
              ${!identified
                ? `<button type="button" class="exp-btn exp-mini" data-action="identifyHerb" data-item-id="${esc(i.id)}"${herbIdentifyBudget(actor) <= 0 ? " disabled" : ""}><i class="fa-solid fa-magnifying-glass"></i> ${esc(HT("IdentifyBtn", { dc: idDC }))}</button>
                   ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="revealHerb" data-item-id="${esc(i.id)}"><i class="fa-solid fa-eye"></i> ${esc(HT("RevealBtn"))}</button>` : ""}`
                : isHamund ? `<button type="button" class="exp-btn exp-mini" data-action="useHerb" data-item-id="${esc(i.id)}">${esc(loc("Hamund.UseBtn"))}</button>
                   ${canBrew && !isTinc ? `<button type="button" class="exp-btn exp-mini" data-action="brewHerb" data-item-id="${esc(i.id)}" data-mona="0" title="${esc(loc("Hamund.BrewHint", { cost: num(cost) }))}">${esc(loc("Hamund.BrewBtn", { cost: num(cost) }))}</button>
                   ${gm ? `<button type="button" class="exp-btn exp-mini" data-action="brewHerb" data-item-id="${esc(i.id)}" data-mona="1" title="${esc(loc("Hamund.MonaHint", { cost: num(monaCost) }))}">${esc(loc("Hamund.MonaBtn", { cost: num(monaCost) }))}</button>` : ""}` : ""}`
                  : takes(i) ? `<button type="button" class="exp-btn exp-mini" data-action="${f.herbalMed ? "useHm" : "useHerb"}" data-item-id="${esc(i.id)}">${esc(loc("Hamund.UseBtn"))}</button>` : ""}
            </div>
            ${identified && this.inspect === `own:${i.id}` ? `<div class="exp-hamund-detail">${i.system?.description?.value ?? ""}</div>` : ""}
          </li>`;
        }).join("")
        : `<p class="exp-hint">${esc(HT("NothingToUse"))}</p>`;

      body = `
        <div class="exp-hamund-status">
          <span><strong>${esc(loc("Hamund.ActiveLabel"))}:</strong> ${active ? `${esc(activeHerbName(active))} <button type="button" class="exp-btn exp-mini" data-action="clearActive">${esc(loc("Hamund.ClearActive"))}</button>` : esc(loc("Hamund.None"))}</span>
          <span><strong>${esc(loc("Hamund.GoldLabel"))}:</strong> ${gpText(purseCp(actor) / 100)}</span>
          ${toxOn && active ? `<span><strong>${esc(loc("Hamund.NextToxDC"))}:</strong> ${esc(loc("ActCard.DC", { dc: toxicityDC(used + 1) }))}</span>` : ""}
          ${items.some(i => !isHerbIdentified(i)) ? `<span>${esc(HT("AttemptsLeft", { n: herbIdentifyBudget(actor) }))}</span>` : ""}
          ${(() => { const ads = herbStatus(actor).addictions; return ads.length ? `<span><strong>${esc(HT("Addiction"))}:</strong> ${ads.map(a => esc(a.name)).join(", ")}</span>` : ""; })()}
        </div>
        <ul class="exp-hamund-list">${rows}</ul>`;
    } else if (this.tab === "apothecary") {
      const apoth = hasApothecary(actor);
      const codex = hasCodex(actor);
      const dc = apothecaryDC(actor);
      const medLbs = medicinalHerbsQty(actor);
      const gp = purseCp(actor) / 100;
      body = `
        <div class="exp-hamund-status">
          <span><strong>${esc(loc("Hamund.ApothLabel"))}:</strong> ${apoth ? esc(loc("Hamund.Yes")) : esc(loc("Hamund.No"))}</span>
          <span><strong>${esc(loc("Hamund.CodexLabel"))}:</strong> ${codex ? esc(loc("Hamund.Yes")) : esc(loc("Hamund.No"))}</span>
          <span><strong>${esc(loc("Hamund.ApothDCLabel"))}:</strong> ${dc ? `${L({ es: "CD", en: "DC" })} ${dc}` : "—"}</span>
          <span><strong>${esc(loc("Hamund.MedHerbsLabel"))}:</strong> ${medLbs} lb (${gpText(medLbs * 5)})</span>
          <span><strong>${esc(loc("Hamund.GoldLabel"))}:</strong> ${gpText(gp)}</span>
        </div>
        <div class="exp-hamund-box">
          <div class="exp-hamund-row">
            <label class="exp-hamund-check"><input type="checkbox" data-role="useMedHerbs"${this.useMedHerbs ? " checked" : ""}> ${esc(loc("Hamund.PayWithHerbs"))}</label>
            ${apoth && medLbs >= 1 ? `<button type="button" class="exp-btn exp-mini" data-action="poultice"><i class="fa-solid fa-kit-medical"></i> ${esc(loc("Hamund.PoulticeBtn"))}</button>` : ""}
          </div>
          <p class="exp-hint">${esc(loc("Hamund.ApothHint"))}</p>
        </div>
        <div class="exp-hamund-row">
          <input type="search" data-role="search" value="${esc(this.search)}" placeholder="${esc(loc("Hamund.SearchPlaceholder"))}">
        </div>
        <ul class="exp-hamund-list" data-role="hmList">${this._hmRowsHtml(actor, gm)}</ul>`;
    } else if (this.tab === "medica") {
      const nb = mpNotebook(actor);
      const th = mpForageThresholds();
      const mpBiomeOpts = MP_BIOMES.map(b => `<option value="${b}"${b === this.mpBiome ? " selected" : ""}>${esc(loc(`Hamund.MP.Biome.${b}`))}</option>`).join("");
      const allMpIngs = (actor?.items ?? []).filter(i => i.flags?.[MODULE_ID]?.mpIngredient);
      const ownedIngs = allMpIngs.filter(i => isHerbIdentified(i));
      const unidMpCount = allMpIngs.length - ownedIngs.length;
      const ownedParts = ownedIngs.map(i => `${i.name} ×${Number(i.system?.quantity ?? 1)}`);
      if (unidMpCount > 0) ownedParts.push(HT("UnidentifiedMore", { n: unidMpCount }));
      const ownedSummary = ownedParts.length ? ownedParts.join(" · ") : loc("Hamund.MP.NoIngredients");
      const ingOpts = MP_INGREDIENTS.map(i => `<option value="${i.id}"${i.id === this.mpIngId ? " selected" : ""}>${esc(L({ es: `${i.name} (${i.en})`, en: i.en }))}</option>`).join("");
      body = `
        <div class="exp-hamund-box">
          <div class="exp-hamund-row">
            <label>${esc(loc("Hamund.BiomeLabel"))} <select data-role="mpBiome">${mpBiomeOpts}</select></label>
            <button type="button" class="exp-btn" data-action="mpForageRoll"><i class="fa-solid fa-seedling"></i> ${esc(loc("Hamund.MP.ForageBtn"))}</button>
          </div>
          <p class="exp-hint">${esc(loc("Hamund.MP.ForageHint", { c: th.common, u: th.uncommon, r: th.rare }))}</p>
        </div>
        <div class="exp-hamund-status">
          <span><strong>${esc(loc("Hamund.MP.Notebook"))}:</strong> ${nb.count}/${MP_RECIPES.length} · <strong>${esc(loc("Hamund.MP.DecipherChance"))}:</strong> ${nb.decipherPct}%</span>
          <span><strong>${esc(loc("Hamund.MP.Pouch"))}:</strong> ${esc(ownedSummary)}</span>
        </div>
        ${gm ? `<div class="exp-hamund-row"><select data-role="mpIngSelect">${ingOpts}</select><button type="button" class="exp-btn exp-mini" data-action="mpGiveIng"><i class="fa-solid fa-plus"></i> ${esc(loc("Hamund.GiveBtn"))}</button></div>` : ""}
        <div class="exp-hamund-row">
          <input type="search" data-role="mpSearch" value="${esc(this.mpSearch)}" placeholder="${esc(loc("Hamund.MP.SearchPlaceholder"))}">
          <select data-role="mpFilter">
            <option value="all"${this.mpFilter === "all" ? " selected" : ""}>${esc(loc("Hamund.MP.FilterAll"))}</option>
            <option value="known"${this.mpFilter === "known" ? " selected" : ""}>${esc(loc("Hamund.MP.FilterKnown"))}</option>
            <option value="standard"${this.mpFilter === "standard" ? " selected" : ""}>${esc(loc("Hamund.MP.Standard"))}</option>
          </select>
        </div>
        <ul class="exp-hamund-list" data-role="mpList">${this._mpRowsHtml(actor, gm)}</ul>`;
    } else if (this.tab === "shop") {
      const fBiomeOpts = `<option value="all">${esc(loc("Hamund.AllBiomes"))}</option>`
        + HERB_BIOMES.map(b => `<option value="${esc(b)}"${b === this.filterBiome ? " selected" : ""}>${esc(loc(`Hamund.Biome.${b}`))}</option>`).join("");
      const filtered = this._filterHerbs();
      const gp = purseCp(actor) / 100;
      body = `
        <div class="exp-hamund-box">
          <p class="exp-hint">${esc(loc("Hamund.ShopIntro"))} <strong>${gpText(gp)}</strong>.</p>
          <label class="exp-hamund-check"><input type="checkbox" data-role="harryDiscount"${this.harryDiscount ? " checked" : ""}> ${esc(loc("Hamund.ShopDiscount"))}</label>
        </div>
        <div class="exp-hamund-row">
          <input type="search" data-role="search" value="${esc(this.search)}" placeholder="${esc(loc("Hamund.SearchPlaceholder"))}">
          <select data-role="filterBiome">${fBiomeOpts}</select>
        </div>
        <ul class="exp-hamund-list" data-role="shopList">${this._shopRowsHtml(filtered)}</ul>`;
    } else {
      const fBiomeOpts = `<option value="all">${esc(loc("Hamund.AllBiomes"))}</option>`
        + HERB_BIOMES.map(b => `<option value="${esc(b)}"${b === this.filterBiome ? " selected" : ""}>${esc(loc(`Hamund.Biome.${b}`))}</option>`).join("");
      const filtered = this._filterHerbs();
      const gm = !!game.user?.isGM;
      body = `
        <div class="exp-hamund-row">
          <input type="search" data-role="search" value="${esc(this.search)}" placeholder="${esc(loc("Hamund.SearchPlaceholder"))}">
          <select data-role="filterBiome">${fBiomeOpts}</select>
        </div>
        <ul class="exp-hamund-list" data-role="catalogList">${this._catalogRowsHtml(filtered, gm)}</ul>`;
    }

    const portrait = actor?.img || "icons/svg/mystery-man.svg";
    const isBarovia = biome === "barovia";
    const dcMod = getDCMod();
    const dcModLabel = dcMod > 0 ? `+${dcMod}` : String(dcMod);
    const active = activeHerb(actor);
    const usedToday = Number(actor?.getFlag(MODULE_ID, "hamundHerbsUsed") ?? 0);
    const medLbsNow = medicinalHerbsQty(actor);
    const nextDC = toxicityDC(usedToday + 1);

    const T = (k, d) => (d ? game.i18n.format(`AA.Herbal.${k}`, d) : game.i18n.localize(`AA.Herbal.${k}`));
    const sub = `<label class="aa-wb-actor"><span class="aa-wb-sr">${esc(T("Herbalist"))}</span><select data-role="actor" aria-label="${esc(T("Herbalist"))}">${actorOpts}</select></label>`
      + `<span class="hya-biome-pill${isBarovia ? " is-gothic" : ""}"><i class="fa-solid ${isBarovia ? "fa-moon" : "fa-seedling"}" inert></i> ${esc(loc(`Hamund.Biome.${biome}`))}</span>`
      + (gm ? `<label class="aa-wb-dcmod${dcMod !== 0 ? " is-on" : ""}" data-tooltip="${esc(T("DcModTip"))}"><i class="fa-solid fa-sliders" inert></i><span>${esc(T("DcShort"))}</span><input type="number" data-role="dcModifier" min="-5" max="10" step="1" value="${dcMod}" aria-label="${esc(T("DcModTip"))}"></label>` : (dcMod !== 0 ? `<span class="hya-mg-pill"><i class="fa-solid fa-sliders" inert></i> ${dcModLabel} ${esc(T("DcShort"))}</span>` : ""));
    const badge = (icon, val, tip) => `<span class="aa-wb-coin" data-tooltip="${esc(tip)}" aria-label="${esc(`${tip}: ${val}`)}"><i class="fa-solid ${icon}" inert></i>${esc(val)}</span>`;
    const purse = `<div class="aa-wb-plaque-side">${wbPurse(actor)}<div class="aa-wb-purse">${badge("fa-skull-crossbones", T("NextDc", { dc: nextDC }), T("NextDcTip"))}${badge("fa-mortar-pestle", `${medLbsNow} lb`, T("MedHerbsTip"))}<button type="button" class="wb-btn is-icon hya-manual-btn" data-action="openManual" data-tooltip="${esc(T("ManualTip"))}" aria-label="${esc(T("ManualTip"))}"><i class="fa-solid fa-book-open" inert></i></button></div></div>`;
    const plaque = wbPlaque({ img: portrait, title: T("WindowTitle"), sub, purse, emblem: "\\f4d8" });
    const activeNote = active && this.tab !== "use" ? `<div class="aa-wb-note hya-active"><i class="fa-solid fa-leaf" inert></i><span><strong>${esc(loc("Hamund.ActiveLabel"))}:</strong> ${esc(activeHerbName(active))}</span></div>` : "";
    return `<div class="aa-wb is-herbal exp-hamund hya-hud${isBarovia ? " is-barovia" : ""}">${plaque}<div class="aa-wb-body">${tabs}<main class="aa-wb-main"><div class="aa-wb-panel hya-body" data-tab="${esc(this.tab)}"><div class="aa-wb-heading"><h3><i class="fa-solid ${tabIcons[this.tab] ?? "fa-leaf"}" inert></i> ${esc(loc(`Hamund.Tab.${this.tab}`))}</h3></div>${activeNote}${body}</div></main></div></div>`;
  }

  _replaceHTML(result, content) {
    wbReplace(content, result);
    content.querySelector('[data-role="actor"]')?.addEventListener("change", e => { this.actorId = e.target.value; this.render(); });
    content.querySelector('[data-role="dcModifier"]')?.addEventListener("change", async e => { const v = Math.max(-5, Math.min(10, Math.round(Number(e.target.value) || 0))); await setSetting("dcModifier", v); this.render(); });
    content.querySelector('[data-role="biome"]')?.addEventListener("change", e => {
      this.biome = e.target.value;
      const mapped = zoneToMpBiomes(this.biome)[0];
      if (mapped) this.mpBiome = mapped;
      this.render();
    });
    content.querySelector('[data-role="pickHerb"]')?.addEventListener("change", e => { this.pickHerbId = e.target.value; });
    content.querySelector('[data-role="filterBiome"]')?.addEventListener("change", e => { this.filterBiome = e.target.value; this.render(); });
    content.querySelector('[data-role="mpBiome"]')?.addEventListener("change", e => { this.mpBiome = e.target.value; });
    content.querySelector('[data-role="mpFilter"]')?.addEventListener("change", e => { this.mpFilter = e.target.value; this.render(); });
    content.querySelector('[data-role="mpIngSelect"]')?.addEventListener("change", e => { this.mpIngId = e.target.value; });
    content.querySelector('[data-role="mpSearch"]')?.addEventListener("input", e => {
      this.mpSearch = e.target.value;
      const ul = content.querySelector('[data-role="mpList"]');
      if (ul) ul.innerHTML = this._mpRowsHtml(this._selectedActor(), !!game.user?.isGM);
    });
    content.querySelector('[data-role="harryDiscount"]')?.addEventListener("change", e => { this.harryDiscount = e.target.checked; this.render(); });
    content.querySelector('[data-role="useMedHerbs"]')?.addEventListener("change", e => { this.useMedHerbs = e.target.checked; this.render(); });
    content.querySelector('[data-role="search"]')?.addEventListener("input", e => {
      this.search = e.target.value;
      const filtered = this._filterHerbs();
      const catUl = content.querySelector('[data-role="catalogList"]');
      if (catUl) catUl.innerHTML = this._catalogRowsHtml(filtered, !!game.user?.isGM);
      const shopUl = content.querySelector('[data-role="shopList"]');
      if (shopUl) shopUl.innerHTML = this._shopRowsHtml(filtered);
      const hmUl = content.querySelector('[data-role="hmList"]');
      if (hmUl) hmUl.innerHTML = this._hmRowsHtml(this._selectedActor(), !!game.user?.isGM);
    });
  }

  async _rollSkillDialog(actor, skill = "sur") {
    if (!actor) return null;
    if (actor.rollSkill) {
      const res = await actor.rollSkill({ skill }, { configure: true }, managedMessage());
      const roll = Array.isArray(res) ? res[0] : res;
      if (!roll || roll.total == null) return null;
      return Number(roll.total);
    }
    const mod = actor.system?.skills?.[skill]?.total ?? 0;
    const r = await new Roll(`1d20 + ${mod}`).evaluate();
    return r.total;
  }

  async _doForage() {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const biome = this._selectedBiome();
    const rolled = await this._rollSkillDialog(actor, "sur");
    if (rolled === null) return; // diálogo cancelado
    // Clima del día de Expedición por Chult (si está): la humedad facilita el forrajeo, el calor extremo lo dificulta.
    const total = rolled + chultHerbBonus();
    const found = herbsFromForage(total, biome);
    for (const h of found) await giveHamundHerb(actor, h.id, 1);
    const medLbs = total >= 16 ? await forageMedicinalHerbs(actor) : 0;
    const wildHm = wildHerbalMedForage(total, biome);
    if (wildHm) await giveWildHerbalMed(actor, wildHm.id, 1);
    let mpFound = null;
    if (isUnifiedForage()) {
      const mpBiome = zoneToMpBiomes(biome)[0] ?? this.mpBiome;
      mpFound = mpRollForage(mpBiome, total, { actor });
      if (mpFound) await giveMpIngredient(actor, mpFound.id, 1, { biome: mpBiome });
    }
    const anyFound = found.length > 0 || medLbs > 0 || !!wildHm || !!mpFound;
    const needId = getSetting("requireHerbIdentification") !== false;
    const unidLabel = (r) => HT("UnidentifiedName", { rarity: rarityLabel(r ?? "common") });
    const names = found.map(h => `<strong>${esc(needId ? unidLabel(h.rarity) : herbName(h))}</strong> (${h.rarity === "rare" ? loc("Hamund.Rare") : loc("Hamund.Common")})`).join(", ");
    const msg = found.length
      ? loc("Hamund.ForageSuccess", { name: actor.name, total, herbs: names })
      : loc("Hamund.ForageFail", { name: actor.name, total });
    const mpLine = mpFound
      ? `<p class="exp-hint"><strong>Medica Plantarum:</strong> ${esc(needId ? unidLabel(mpFound.biomes?.[zoneToMpBiomes(biome)[0] ?? this.mpBiome] ?? "common") : L({ es: `${mpFound.name} (${mpFound.en})`, en: mpFound.en }))}</p>`
      : "";
    const hmLine = wildHm
      ? (needId
        ? `<p class="exp-hint"><strong>${esc(unidLabel(wildHm.rarity))}</strong></p>`
        : `<p class="exp-hint"><strong>${esc(hmText(wildHm).name)}:</strong> ${esc(hmText(wildHm).summary)}</p>`)
      : "";
    const medLine = (medLbs ? `<p class="exp-hint"><strong>${esc(needId ? unidLabel("common") : loc("Hamund.MedHerbsLabel"))}:</strong> +${medLbs} lb</p>` : "") + hmLine + mpLine;
    const details = (needId ? "" : found.map(h => `<p class="exp-hint"><strong>${esc(herbName(h))}:</strong> ${esc(herbFull(h.id)?.effect ?? herbSummary(h))}</p>`).join("")) + medLine;
    await postCard(card({ icon: "fa-solid fa-seedling", kind: "hamund", tone: anyFound ? "good" : "neutral", title: loc("Hamund.Title"), body: `<p>${msg}</p>${details}` }));
    this.render();
  }

  async _doPick() {
    const actor = this._selectedActor();
    const spec = herbSpec(this.pickHerbId);
    if (!actor || !spec) return ui.notifications.warn(loc("Hamund.NoActor"));
    const total = await this._rollSkillDialog(actor, "sur");
    if (total === null) return; // diálogo cancelado
    const pickDC = getPickDC();
    const ok = total >= pickDC;
    // La buscaba a ella: sabe cuál es.
    if (ok) await giveHamundHerb(actor, spec.id, 1, { identified: true });
    const msg = ok
      ? loc("Hamund.PickSuccess", { name: actor.name, total, herb: esc(herbName(spec)) })
      : loc("Hamund.PickFail", { name: actor.name, total, herb: esc(herbName(spec)) });
    const details = ok ? `<p class="exp-hint">${esc(herbFull(spec.id)?.effect ?? herbSummary(spec))}</p>` : "";
    await postCard(card({ icon: "fa-solid fa-magnifying-glass", kind: "hamund", tone: ok ? "good" : "warn", title: loc("Hamund.PickTitle"), body: `<p>${msg}</p>${details}` }));
    this.render();
  }

  async _doIdentify(itemId, force = false) {
    const actor = this._selectedActor();
    const item = actor?.items?.get(itemId);
    if (!actor || !item) return;
    const res = await identifyHamundHerb(actor, item, { force });
    if (!res.ok) {
      if (res.reason === "noBudget") ui.notifications.warn(HT("NoIdentifyBudget"));
      return;
    }
    if (res.forced) {
      ui.notifications.info(HT("HerbRevealed", { herb: res.herb }));
    } else if (res.success) {
      ui.notifications.info(HT("Identified", { herb: res.herb, total: res.total, dc: res.dc }));
      await postCard(card({ icon: "fa-solid fa-leaf", kind: "hamund", title: HT("IdentifiedTitle"), body: `<p>${HT("IdentifiedBody", { name: `<strong>${esc(actor.name)}</strong>`, herb: `<strong>${esc(res.herb)}</strong>`, skill: `<strong>${esc(res.skill)}</strong>`, total: res.total, dc: res.dc })}</p><p><small>${esc(HT("AttemptsLeft", { n: res.remaining }))}</small></p>` }));
    } else {
      ui.notifications.warn(HT("IdentifyFailed", { total: res.total, dc: res.dc }));
      await postCard(card({ icon: "fa-solid fa-magnifying-glass", kind: "hamund", tone: "warn", title: HT("IdentifyFailedTitle"), body: `<p>${HT("IdentifyFailedBody", { name: `<strong>${esc(actor.name)}</strong>`, skill: `<strong>${esc(res.skill)}</strong>`, total: res.total, dc: res.dc })}</p><p><small>${esc(HT("AttemptsLeft", { n: res.remaining }))}</small></p>` }));
    }
    this.render();
  }

  async _doUse(itemId) {
    const actor = this._selectedActor();
    const item = actor?.items?.get(itemId);
    if (!actor || !item) return;
    // Como desde la ficha: tira la curación o la salvación, gasta la dosis y `register.mjs` pone el efecto y la toxicidad.
    if (item.use && hasButtons(item)) { await item.use(); return this.render(); }
    const spec = herbSpec(item.flags?.[MODULE_ID]?.hamundHerb), res = await useHamundHerb(actor, item);
    await announceHerbUse(actor, res);
    if (res.ok) {
      ui.notifications.info(loc("Hamund.UseOk", { name: actor.name, herb: res.herb }));
      const eff = spec ? (herbFull(spec.id)?.effect ?? herbSummary(spec)) : "";
      await postCard(card({ icon: "fa-solid fa-seedling", kind: "hamund", tone: "good", title: res.herb, body: `<p><strong>${esc(actor.name)}</strong>: ${esc(eff)}</p>` }));
    }
    this.render();
  }

  async _doBrew(itemId, mona = false) {
    const actor = this._selectedActor();
    const item = actor?.items?.get(itemId);
    if (!actor || !item) return;
    const res = await brewTincture(actor, item, { mona });
    if (!res.ok) {
      if (res.reason === "noGold") ui.notifications.warn(loc("Hamund.NoGold", { cost: num(res.cost), gp: num(res.gp) }));
      return;
    }
    ui.notifications.info(loc("Hamund.BrewOk", { name: res.name, cost: res.cost, days: res.days }));
    this.render();
  }

  async _doBuy(herbId) {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const res = await buyFromHarry(actor, herbId, { discount: this.harryDiscount });
    if (!res.ok) {
      if (res.reason === "noGold") ui.notifications.warn(loc("Hamund.NoGold", { cost: num(res.cost), gp: num(res.gp) }));
      return;
    }
    ui.notifications.info(loc("Hamund.BuyOk", { name: actor.name, herb: res.herb, cost: res.cost }));
    this.render();
  }

  async _doGive(herbId) {
    const actor = this._selectedActor();
    const spec = herbSpec(herbId);
    if (!actor || !spec) return;
    await giveHamundHerb(actor, spec.id, 1);
    ui.notifications.info(loc("Hamund.GiveOk", { name: actor.name, herb: herbName(spec) }));
    this.render();
  }
  async _doCraftHm(hmId, { batch = false, useCodex = false } = {}) {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const res = await craftHerbalMedicine(actor, hmId, { batch, useCodex, useHerbs: this.useMedHerbs });
    if (!res.ok) {
      if (res.reason === "noGold") ui.notifications.warn(loc("Hamund.NoGold", { cost: num(res.cost), gp: num(res.gp) }));
      if (res.reason === "noHerbs") ui.notifications.warn(loc("Hamund.NoMedHerbs", { need: res.lbsNeeded, have: res.haveLbs }));
      return;
    }
    ui.notifications.info(loc("Hamund.CraftHmOk", { name: res.name, qty: res.qty, cost: res.cost }));
    this.render();
  }

  async _doUseHm(itemId) {
    const actor = this._selectedActor();
    const item = actor?.items?.get(itemId);
    if (!actor || !item) return;
    if (item.use && hasButtons(item)) { await item.use(); return this.render(); }
    const spec = HM_BY_ID[item.flags?.[MODULE_ID]?.herbalMed], res = await useHerbalMedicine(actor, item);
    if (res.ok) {
      ui.notifications.info(loc("Hamund.UseOk", { name: actor.name, herb: res.name }));
      await postCard(card({ icon: "fa-solid fa-mortar-pestle", kind: "hamund", tone: "good", title: res.name, body: `<p><strong>${esc(actor.name)}</strong>: ${esc(hmText(spec).effect ?? "")}</p>` }));
    }
    await announceHerbUse(actor, res);
    this.render();
  }

  async _doGiveHm(hmId) {
    const actor = this._selectedActor();
    const spec = HM_BY_ID[hmId];
    if (!actor || !spec) return;
    await actor.createEmbeddedDocuments("Item", [hmItemData(hmId, 1, { customDC: apothecaryDC(actor) })]);
    ui.notifications.info(loc("Hamund.GiveOk", { name: actor.name, herb: hmText(spec).name }));
    this.render();
  }


  async _doMpForage() {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const total = await this._rollSkillDialog(actor, "nat");
    if (total === null) return; // diálogo cancelado
    const found = mpRollForage(this.mpBiome, total, { actor });
    const needId = getSetting("requireHerbIdentification") !== false;
    if (found) await giveMpIngredient(actor, found.id, 1, { biome: this.mpBiome });
    const itemLabel = found && needId
      ? HT("UnidentifiedName", { rarity: rarityLabel(found.biomes?.[this.mpBiome] ?? "common") })
      : found && mpIngName(found.id);
    const msg = found
      ? loc("Hamund.MP.ForageOk", { name: actor.name, total, item: itemLabel })
      : loc("Hamund.MP.ForageFail", { name: actor.name, total });
    await postCard(card({ icon: "fa-solid fa-seedling", kind: "hamund", tone: found ? "good" : "warn", title: loc("Hamund.Tab.medica"), body: `<p>${esc(msg)}</p>` }));
    this.render();
  }

  async _doMpLearn(recipeId, gmForce = false) {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const res = await mpLearnRecipe(actor, recipeId, { gmForce });
    if (res.ok) {
      ui.notifications.info(loc("Hamund.MP.LearnOk", { name: actor.name, recipe: mpRecName(res.recipe.id) }));
    } else if (res.reason === "decipherFailed") {
      ui.notifications.warn(loc("Hamund.MP.LearnFail", { rolled: res.rolled, target: res.target, recipe: mpRecName(res.recipe.id) }));
    }
    this.render();
  }

  async _doMpCraft(recipeId) {
    const actor = this._selectedActor();
    if (!actor) return ui.notifications.warn(loc("Hamund.NoActor"));
    const res = await mpCraftPotion(actor, recipeId);
    if (!res.ok) {
      if (res.reason === "missingIngredients") ui.notifications.warn(`${loc("Hamund.MP.Missing")}: ${res.missing.join(", ")}`);
      return;
    }
    ui.notifications.info(loc("Hamund.MP.CraftOk", { name: actor.name, recipe: mpRecName(res.recipe.id) }));
    await postCard(card({ icon: "fa-solid fa-flask", kind: "hamund", tone: "good", title: mpRecName(res.recipe.id), body: `<p><strong>${esc(actor.name)}</strong>: ${esc(mpRecEffect(res.recipe.id))}</p>` }));
    this.render();
  }

  async _doMpGiveIng() {
    const actor = this._selectedActor();
    const spec = MP_ING_BY_ID[this.mpIngId];
    if (!actor || !spec) return;
    await giveMpIngredient(actor, spec.id, 1);
    ui.notifications.info(loc("Hamund.GiveOk", { name: actor.name, herb: mpIngName(spec.id) }));
    this.render();
  }

  async _doPoultice() {
    const actor = this._selectedActor();
    if (!actor) return;
    const res = await makePoultice(actor);
    if (res.ok) {
      await postCard(card({ icon: "fa-solid fa-kit-medical", kind: "hamund", tone: "good", title: loc("Hamund.PoulticeBtn"), body: `<p>${esc(loc("Hamund.PoulticeOk", { name: actor.name, left: res.remaining }))}</p>` }));
    }
    this.render();
  }
}

/** Lo demás del libro que se toma o se aplica (remedios, pociones, bebidas de Amethyst Dragon): también sale en «Usar». */
function takes(item) {
  const f = item?.flags?.[MODULE_ID] ?? {};
  return item?.type === "consumable" && !!(f.herbalMed || f.mpPotion || f.potion || f.remedy || f.adId) && isHerbIdentified(item) && hasButtons(item);
}
const hasButtons = (item) => Number(item.system?.activities?.size ?? Object.keys(item.system?.activities ?? {}).length) > 0;

/** Lo que pasa además del efecto (toxicidad, adicción, veneno): aviso y tarjeta. Vale para la ficha, el HUD y la ventana. */
export async function announceHerbUse(actor, res) {
  if (!actor || !res) return;
  if (res.poisoned) {
    const text = loc("Hamund.ToxFail", { name: actor.name, herb: res.herb, total: res.saveTotal, dc: res.dc });
    ui.notifications?.warn?.(text);
    await postCard(card({ icon: "fa-solid fa-skull-crossbones", kind: "hamund", tone: "warn", title: res.herb, body: `<p>${esc(text)}</p>` }));
  }
  const notes = [
    res.addicted ? `<p><strong>${esc(HT("Addiction"))}:</strong> ${esc(HT("AddictedSave", { name: actor.name }))}</p>` : "",
    res.hmPoisoned ? `<p><strong>${esc(HT("Poisoned"))}:</strong> ${esc(HT("PoisonedSave", { name: actor.name, dc: 15 + getDCMod() }))}</p>` : ""
  ].join("");
  if (notes) await postCard(card({ icon: "fa-solid fa-mortar-pestle", kind: "hamund", tone: "warn", title: res.name ?? res.herb, body: notes }));
}

let app = null, redraw = null;
/** Con la ventana abierta, lo que cambie en la mochila, el dinero o los efectos de quien se mira se ve al momento. */
function follow() {
  const touch = (doc) => {
    const actor = doc?.documentName === "Actor" ? doc : doc?.parent;
    if (!app?.rendered || actor?.id !== app.actorId) return;
    // Escribiendo en el buscador no: perdería el cursor.
    if (globalThis.document?.activeElement?.matches?.("#herbolario-y-alquimia input, #herbolario-y-alquimia select")) return;
    clearTimeout(redraw);
    redraw = setTimeout(() => { if (app?.rendered) app.render(); }, 120);
  };
  for (const h of ["createItem", "updateItem", "deleteItem", "updateActor", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) Hooks.on(h, touch);
}

export function openHerbalism(actorId = null, { tab = null } = {}) {
  if (!app) { app = new HamundApp(); follow(); }
  if (actorId) { app.actorId = actorId; app.guestId = actorId; }
  if (tab) app.tab = tab;
  return app.render({ force: true });
}
