/**
 * «¿Qué arma busco?»: se cuenta con palabras o se marca lo que se quiere y salen las tres que mejor lo cumplen, a la medida de
 * quien la va a llevar. Con una tienda abierta busca entre lo que hay hoy en ella y lo mete en el carrito.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { stableId } from "../build.mjs";
import { chatCard } from "../chat-card.mjs";
import { STYLE_GROUPS, WANT_BY_ID, allWeapons, pickStyles, rankWeapons, wantsFromText } from "../data/weapon-styles.mjs";
import { applyTacticalRebalance } from "../data/rebalance.mjs";
import { isGoblin } from "../engine/attack.mjs";
import { compareWithEquipped, inspectShopEntry, merchantDailyItems, shopTraits } from "../merchants.mjs";
import { getSetting } from "../settings.mjs";
import { purseCp } from "../money.mjs";
import { isMonk } from "../registry.mjs";
import { damageTypeLabel } from "../badges.mjs";
import { rarityPill } from "./ui.mjs";
import { wbPlaque, wbPurse, wbReplace } from "./workbench.mjs";

const { ApplicationV2 } = foundry.applications.api;
const SHOWN = 3;

/** Lo que cuenta de un personaje al recomendarle un arma. */
export function wielderOf(actor) {
  const ab = actor?.system?.abilities ?? {};
  return { str: Number(ab.str?.mod) || 0, dex: Number(ab.dex?.mod) || 0, strScore: Number(ab.str?.value) || 10, monk: isMonk(actor), small: ["tiny", "sm"].includes(actor?.system?.traits?.size), goblin: isGoblin(actor) };
}

/** ¿Es competente con ella? Un PNJ lo es con todas. */
export function canWield(actor, w) {
  if (!actor || actor.type === "npc") return true;
  const known = actor.system?.traits?.weaponProf?.value, has = (k) => known?.has?.(k) ?? [...(known ?? [])].includes(k);
  const kind = CONFIG.DND5E?.weaponProficienciesMap?.[w.category];
  return Boolean((kind && has(kind)) || has(w.base ?? w.id) || has(w.id) || (isMonk(actor) && w.props.has("aaMonk")));
}

export class StyleFinderApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-style",
    classes: ["armas-ampliadas", "aa-style-app", "aa-wb-app"],
    tag: "form",
    window: { title: "AA.Style.Title", icon: "fa-solid fa-magnifying-glass", resizable: true },
    position: { width: 860, height: 700 },
    actions: {
      toggleWant: function (_ev, target) { this.toggle(target?.dataset?.want); this.render(); },
      moreStyles: function () { this.page++; this.open = null; this.render(); },
      resetStyles: function () { this.wants = []; this.text = ""; this.page = 0; this.open = null; this.render(); },
      inspectStyle: function (_ev, target) { const id = target?.dataset?.id; this.open = this.open === id ? null : id; this.render(); },
      styleCart: async function (_ev, target) { await this.toCart(target?.dataset?.id); },
      styleChat: async function (_ev, target) { await this.toChat(target?.dataset?.id); },
      styleGive: async function (_ev, target) { await this.give(target?.dataset?.id); }
    }
  };

  static _active = null;
  wants = [];
  text = "";
  page = 0;
  open = null;
  opts = { afford: false, skilled: true, powder: false, magic: false, shop: true };

  constructor({ actor = null, merchant = null, ...options } = {}) {
    super(options);
    try { this.opts.powder = getSetting("chultFirearms") === true; } catch { /* sin el ajuste, sin pólvora */ }
    this.setContext(actor, merchant);
    StyleFinderApp._active = this;
  }

  setContext(actor, merchant) {
    this.actor = actor ?? globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? null;
    this.merchant = merchant ?? null;
    this.page = 0; this.open = null;
    this.opts.shop = Boolean(merchant);
  }

  async close(options) { if (StyleFinderApp._active === this) StyleFinderApp._active = null; return super.close(options); }

  /** Marca o desmarca una petición; las contrarias se quitan. */
  toggle(id) {
    if (!WANT_BY_ID[id]) return;
    this.page = 0; this.open = null;
    this.wants = this.wants.includes(id) ? this.wants.filter(w => w !== id) : [...this.wants.filter(w => !WANT_BY_ID[id].not?.includes(w) && !WANT_BY_ID[w].not?.includes(id)), id];
  }

  /** Lo que se escribe marca las peticiones que reconoce. */
  setText(text) {
    this.text = String(text ?? "");
    this.wants = wantsFromText(this.text);
    this.page = 0; this.open = null;
  }

  /** Las armas entre las que se busca y, en una tienda, la fila de cada una. */
  source() {
    if (!this.merchant || !this.opts.shop) return { weapons: undefined, rows: null };
    const rows = new Map(merchantDailyItems(this.merchant, "weapons").filter(x => x.stock > 0).map(x => [x.id, x]));
    return { weapons: [...rows.values()].map(x => applyTacticalRebalance(x.entry)), rows };
  }

  results() {
    const { weapons, rows } = this.source();
    if (!this.wants.length) return { list: [], full: 0, total: 0, rows };
    const ranked = rankWeapons({
      wants: this.wants, weapons, mods: wielderOf(this.actor), magic: Boolean(rows) || (Boolean(game.user?.isGM) && this.opts.magic), firearms: Boolean(rows) || this.opts.powder,
      budget: this.opts.afford && this.actor ? purseCp(this.actor) / 100 : null,
      canUse: this.opts.skilled && this.actor ? (w) => canWield(this.actor, w) : null,
      ...(rows ? { price: (w) => rows.get(w.id)?.cost ?? 0 } : {})
    });
    const pages = Math.max(1, Math.ceil(ranked.length / SHOWN));
    let skip = [], list = [];
    for (let i = 0; i <= this.page % pages; i++) { list = pickStyles(ranked, SHOWN, skip); skip = [...skip, ...list.map(r => r.weapon.id)]; }
    return { list, full: ranked.filter(r => !r.lacks.length).length, total: ranked.length, rows };
  }

  shopEntry(id, rows = this.source().rows) {
    const own = rows?.get(id);
    if (own) return own;
    const w = allWeapons().find(x => x.id === id);
    return w ? { id, source: "catalog", cat: "weapons", en: w.en, es: w.es, rarity: w.rarity || "common", entry: w } : null;
  }

  chip(want) {
    const on = this.wants.includes(want.id);
    return `<button type="button" class="aa-wb-chip${on ? " is-on" : ""}" data-action="toggleWant" data-want="${want.id}" aria-pressed="${on}"><i class="${want.icon}" inert></i> ${esc(loc(`Style.Want.${want.id}`))}</button>`;
  }

  card(r, i, rows) {
    const w = r.weapon, entry = this.shopEntry(w.id, rows), det = inspectShopEntry(entry), open = this.open === w.id;
    const d = w.damage, mod = r.mod ? (r.mod > 0 ? ` + ${r.mod}` : ` − ${Math.abs(r.mod)}`) : "";
    const dice = d ? `${d.number}d${d.die}${mod} ${(d.types ?? []).map(damageTypeLabel).join("/")}` : loc("Style.NoDamage");
    const cmp = this.actor ? compareWithEquipped(this.actor, entry) : null, isGM = Boolean(game.user?.isGM);
    const match = [...r.has.map(id => `<span class="aa-style-hit"><i class="fa-solid fa-check" inert></i> ${esc(loc(`Style.Want.${id}`))}</span>`), ...r.lacks.map(id => `<span class="aa-style-miss"><i class="fa-solid fa-xmark" inert></i> ${esc(loc("Style.Lacks", { want: loc(`Style.Want.${id}`) }))}</span>`)].join("");
    const traits = shopTraits(entry).map(t => `<span class="aa-trait is-${t.tone}"${t.tip ? ` data-tooltip="${esc(t.tip)}"` : ""}>${t.icon} ${esc(t.label)}</span>`).join("");
    const price = `${r.price.toLocaleString(game.i18n.lang)} <small>${esc(loc("Coin.gp"))}</small>`;
    const btn = (action, icon, label, primary = false) => `<button type="button" class="wb-btn${primary ? " is-primary" : ""}" data-action="${action}" data-id="${esc(w.id)}"><i class="fa-solid ${icon}" inert></i> ${esc(label)}</button>`;
    return `<article class="aa-style-card${i === 0 && this.page === 0 ? " is-best" : ""}"${isGM ? ` draggable="true" data-drag="${esc(w.id)}"` : ""}>
      <img src="${esc(det.img)}" alt="" width="56" height="56">
      <div class="aa-style-info">
        <h3><button type="button" class="aa-link-btn" data-action="inspectStyle" data-id="${esc(w.id)}" aria-expanded="${open}">${esc(det.name)}</button>${w.rarity ? rarityPill(w.rarity) : ""}${i === 0 && this.page === 0 ? `<span class="aa-style-best">${esc(loc("Style.Best"))}</span>` : ""}</h3>
        <p class="aa-style-line"><strong>${esc(dice)}</strong><span>${price}</span>${det.stats.filter(s => /lb$|ft$|pies|\//.test(s) && !/d\d/.test(s)).map(s => `<span>${esc(s)}</span>`).join("")}${cmp ? `<span class="aa-cmp ${cmp.better ? "is-better" : "is-worse"}" data-tooltip="${esc(loc("Merchant.CmpTip"))}">${esc(cmp.label)}</span>` : ""}</p>
        <div class="aa-style-match">${match}</div>
        ${traits ? `<div class="aa-shop-traits">${traits}</div>` : ""}
        ${open && det.description ? `<div class="aa-shop-detail-desc aa-style-desc">${det.description}</div>` : ""}
      </div>
      <div class="aa-style-acts">${rows ? btn("styleCart", "fa-cart-plus", loc("Merchant.AddCart"), true) : ""}${isGM && !rows && this.actor ? btn("styleGive", "fa-hand-holding-hand", loc("Style.Give", { name: this.actor.name })) : ""}${btn("styleChat", "fa-comment", loc("Style.Show"))}</div>
    </article>`;
  }

  async _renderHTML() {
    const a = this.actor, { list, full, total, rows } = this.results(), isGM = Boolean(game.user?.isGM);
    const signed = (n) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`), m = wielderOf(a);
    const sub = a ? `<span>${esc(loc("Style.For", { name: a.name }))}</span><span>${esc(loc("Style.Mods", { str: signed(m.str), dex: signed(m.dex) }))}</span>` : `<span>${esc(loc("Style.ForNobody"))}</span>`;
    const check = (name, label) => `<label class="aa-wb-chip"><input type="checkbox" name="${name}"${this.opts[name] ? " checked" : ""}> ${esc(label)}</label>`;
    const checks = [
      this.merchant ? check("shop", loc("Style.OnlyShop", { name: this.merchant.name })) : "",
      a?.type === "character" ? check("skilled", loc("Style.OnlySkilled")) + check("afford", loc("Style.OnlyAfford")) : "",
      rows ? "" : check("powder", loc("Style.Powder")),
      isGM && !rows ? check("magic", loc("Style.Magic")) : ""
    ].join("");
    const groups = STYLE_GROUPS.map(g => `<div class="aa-wb-aside-block"><h4>${esc(loc(`Style.Group.${g.id}`))}</h4><div class="aa-wb-chips">${g.wants.map(w => this.chip(w)).join("")}</div></div>`).join("");
    const empty = (icon, key) => `<div class="aa-wb-empty"><i class="fa-solid ${icon}" inert></i><p>${esc(loc(key))}</p></div>`;
    const main = !this.wants.length ? empty("fa-comment-dots", this.text.trim() ? "Style.NotUnderstood" : "Style.Start")
      : !list.length ? empty("fa-store-slash", rows ? "Style.NoneInShop" : "Style.None")
        : `<div class="aa-style-list">${full ? "" : `<p class="aa-style-note"><i class="fa-solid fa-circle-info" inert></i> ${esc(loc("Style.Closest"))}</p>`}${list.map((r, i) => this.card(r, i, rows)).join("")}</div>`;
    const foot = this.wants.length ? `<footer class="aa-wb-foot"><div class="aa-wb-foot-info"><strong>${esc(loc(!full ? "Style.FullNone" : full === 1 ? "Style.FullOne" : "Style.Full", { n: full }))}</strong><span>${esc(loc("Style.Total", { n: total }))}</span></div><span class="aa-wb-spacer"></span>
      <button type="button" class="wb-btn is-big" data-action="resetStyles">${esc(loc("Style.Reset"))}</button>${total > SHOWN ? `<button type="button" class="wb-btn is-big is-primary" data-action="moreStyles"><i class="fa-solid fa-rotate" inert></i> ${esc(loc("Style.More"))}</button>` : ""}</footer>` : "";
    return `<div class="aa-wb">${wbPlaque({ img: a?.img ?? "", title: loc("Style.Title"), sub, purse: a ? wbPurse(a) : "", emblem: "\\f002" })}
      <div class="aa-wb-body is-split"><aside class="aa-wb-aside">${groups}</aside><main class="aa-wb-main">
        <div class="aa-wb-toolbar"><div class="aa-wb-search aa-style-say"><i class="fa-solid fa-comment" inert></i><input type="search" name="styleText" value="${esc(this.text)}" placeholder="${esc(loc("Style.Placeholder"))}" aria-label="${esc(loc("Style.Say"))}"></div>
        <div class="aa-wb-chips">${checks}</div></div>${main}</main></div>${foot}</div>`;
  }

  _replaceHTML(result, content) {
    const field = content.querySelector?.('[name="styleText"]'), focused = field && field === document.activeElement, at = focused ? field.selectionStart : null;
    wbReplace(content, result);
    if (!focused) return;
    const next = content.querySelector('[name="styleText"]');
    next?.focus(); next?.setSelectionRange?.(at, at);
  }

  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    let timer = null;
    this.element?.addEventListener?.("input", (ev) => {
      if (ev.target?.name !== "styleText") return;
      clearTimeout(timer);
      const text = ev.target.value;
      timer = setTimeout(() => { this.setText(text); this.render(); }, 250);
    });
    this.element?.addEventListener?.("keydown", (ev) => { if (ev.key === "Enter" && ev.target?.name === "styleText") ev.preventDefault(); });
    this.element?.addEventListener?.("change", (ev) => {
      if (!(ev.target?.name in this.opts)) return;
      this.opts[ev.target.name] = ev.target.checked;
      this.page = 0; this.open = null;
      this.render();
    });
    // El DJ puede arrastrarla del compendio a una ficha.
    this.element?.addEventListener?.("dragstart", (ev) => {
      const id = ev.target?.closest?.("[data-drag]")?.dataset?.drag;
      if (id) ev.dataTransfer?.setData?.("text/plain", JSON.stringify({ type: "Item", uuid: `Compendium.${MODULE_ID}.armas.Item.${stableId(id)}` }));
    });
  }

  async toCart(id) {
    const { ForgeApp, openForge } = await import("./forge-app.mjs");
    const row = this.source().rows?.get(id);
    if (!row) { ui.notifications?.warn?.(loc("Merchant.ItemNotFound")); return null; }
    if (ForgeApp._active?.merchant?.id !== this.merchant?.id) await openForge(this.actor, this.merchant);
    const forge = ForgeApp._active, qty = (forge.cart.get(id)?.qty ?? 0) + 1;
    if (qty > row.stock) { ui.notifications?.warn?.(loc("Merchant.OutOfStock", { stock: row.stock })); return null; }
    forge.cart.set(id, { ...row, qty, maxStock: row.stock });
    forge.render();
    ui.notifications?.info?.(loc("Style.InCart", { name: inspectShopEntry(row).name }));
    return qty;
  }

  async toChat(id) {
    const entry = this.shopEntry(id), det = entry && inspectShopEntry(entry);
    if (!det) return null;
    const who = this.actor?.name ?? game.user?.name ?? "";
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker?.({ actor: this.actor }) ?? { alias: who }, flags: { [MODULE_ID]: { kind: "style", weapon: id } },
      content: chatCard({ img: det.img, title: det.name, subtitle: loc("Style.ChatSub", { name: who }), body: `<p>${esc(det.stats.join(" · "))}</p>${this.merchant && this.opts.shop ? `<p class="aa-muted">${esc(loc("Style.ChatShop", { name: this.merchant.name, cost: entry.cost }))}</p>` : ""}` }) });
  }

  async give(id) {
    if (!game.user?.isGM || !this.actor) return null;
    const { buildItem } = await import("../build.mjs");
    const data = buildItem(this.shopEntry(id).entry);
    delete data._id;
    const [made] = await this.actor.createEmbeddedDocuments("Item", [data]);
    ui.notifications?.info?.(loc("Style.Given", { name: this.actor.name, item: data.name }));
    return made;
  }
}

/** Abre el buscador para un personaje y, si se quiere, para una tienda. */
export function openStyleFinder(actor = null, merchant = null) {
  const app = StyleFinderApp._active;
  if (app) { app.setContext(actor, merchant); return app.render({ force: true }); }
  return new StyleFinderApp({ actor, merchant }).render({ force: true });
}

export function registerStyleFinder() {
  Hooks.on("getHeaderControlsActorSheetV2", (app, controls) => {
    const actor = app.document;
    if (actor?.type === "character" && actor.isOwner) controls.push({ icon: "fa-solid fa-magnifying-glass", label: "AA.Style.Title", action: "aaStyle", onClick: () => openStyleFinder(actor) });
  });
}
