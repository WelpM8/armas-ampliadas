/** Ventana «Equipar rivales» (solo DJ): da a los PNJ seleccionados armas y armadura según su papel, o les devuelve lo suyo. */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { RIVAL_KITS, RIVAL_QUALITY } from "../data/rival-kits.mjs";
import { armRival, disarmRival } from "../engine/rivals.mjs";
import { wbPlaque, wbReplace } from "./workbench.mjs";

const { ApplicationV2 } = foundry.applications.api;
/** El papel que sugiere el nombre de un PNJ (en español o en inglés). */
const HINTS = [
  ["batiri", /batiri|goblin|trasgo/i], ["yuanti", /yuan[- ]?ti|serpent|sierpe/i], ["pirate", /pirat|corsari|bucaner|marinero|sailor|buccaneer/i], ["cultist", /\bcult|fan[aá]tic|acolyte|ac[oó]lito/i],
  ["assassin", /assassin|asesin|\bspy|esp[ií]a|zhent/i], ["mage", /\bmage\b|archmage|\b(archi)?mag[oa]\b|wizard|hechicer|thay|sorcer|warlock|brujo/i], ["gladiator", /gladiat/i], ["knight", /knight|caballer|palad[ií]n/i],
  ["bandit", /bandit|bandid|thug|mat[oó]n|ladr[oó]n|thief|rogue|p[ií]caro/i], ["hunter", /scout|hunter|cazador|explorador|ranger|guide|gu[ií]a/i], ["brute", /\borc|orco|\bogr|berserk|b[aá]rbar|barbarian|bugbear|osgo|gnoll/i],
  ["chultan", /chult|tribal|tribe|guerrero|warrior|mezr|\bomu\b/i], ["soldier", /soldier|soldado|veteran|flaming fist|pu[ñn]o|mercenar/i], ["guard", /guard|vigilant/i]
];
export const suggestRole = (name) => HINTS.find(([, re]) => re.test(String(name ?? "")))?.[0] ?? "guard";

const npcTokens = () => [...new Map((globalThis.canvas?.tokens?.controlled ?? []).map(t => t.actor).filter(a => a?.type === "npc").map(a => [a.uuid, a])).values()];

export class RivalsApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-rivals",
    classes: ["armas-ampliadas", "aa-rivals-app", "aa-wb-app"],
    tag: "form",
    window: { title: "AA.Rival.Title", icon: "fa-solid fa-people-group", resizable: true },
    position: { width: 720, height: 680 },
    actions: {
      pickRole: function (_ev, target) { this.role = target?.dataset?.role ?? "auto"; this.render(); },
      pickQuality: function (_ev, target) { this.quality = target?.dataset?.quality ?? "plain"; this.render(); },
      armRivals: async function () { await this.arm(); },
      undoRival: async function (_ev, target) { await this.undo(target?.dataset?.uuid); }
    }
  };

  static _active = null;
  role = "auto";
  quality = "plain";
  opts = { armor: true, useArmor: false, extras: true, coins: true };
  busy = false;

  constructor({ actors = null, ...options } = {}) {
    super(options);
    this.fixed = actors?.length ? actors : null;
    RivalsApp._active = this;
  }

  /** La ficha desde la que se abrió o los tokens seleccionados ahora. */
  get actors() { return this.fixed ?? npcTokens(); }

  async close(options) { if (RivalsApp._active === this) RivalsApp._active = null; return super.close(options); }

  async arm() {
    if (!game.user?.isGM || this.busy) return 0;
    this.busy = true;
    let n = 0;
    const failed = [];
    try {
      for (const actor of this.actors) {
        try { if (await armRival(actor, this.role === "auto" ? suggestRole(actor.name) : this.role, { quality: this.quality, ...this.opts })) n++; }
        catch (err) { console.error(`${MODULE_ID} | equipar a ${actor.name}`, err); failed.push(actor.name); }
      }
    } finally { this.busy = false; }
    if (n) ui.notifications?.info?.(loc(n === 1 ? "Rival.DoneOne" : "Rival.Done", { n }));
    if (failed.length) ui.notifications?.warn?.(loc("Rival.Failed", { names: failed.join(", ") }));
    this.render();
    return n;
  }

  async undo(uuid) {
    const actor = this.actors.find(a => a.uuid === uuid);
    try { if (await disarmRival(actor)) ui.notifications?.info?.(loc("Rival.Undone", { name: actor.name })); }
    catch (err) { ui.notifications?.error?.(err.message); }
    this.render();
  }

  row(actor) {
    const rival = actor.flags?.[MODULE_ID]?.rival, role = this.role === "auto" ? suggestRole(actor.name) : this.role;
    const gear = [...(actor.items ?? [])].filter(i => i.flags?.[MODULE_ID]?.rivalGear).map(i => (Number(i.system?.quantity) > 1 ? `${i.name} ×${i.system.quantity}` : i.name));
    return `<div class="aa-wb-row aa-rival-row"><span class="aa-wb-icon"><img src="${esc(actor.img ?? "icons/svg/mystery-man.svg")}" alt="" width="32" height="32"></span>
      <div class="aa-shop-info"><div class="aa-wb-name"><strong>${esc(actor.name)}</strong> <span class="aa-wb-tag">${esc(loc(`Rival.Role.${rival ? rival.role : role}`))}</span></div>
      <div class="aa-wb-meta"><span class="aa-wb-meta-text">${esc(rival ? (gear.join(", ") || loc("Rival.NothingLeft")) : loc("Rival.NotYet"))}</span></div></div>
      ${rival ? `<div class="aa-wb-acts"><button type="button" class="wb-btn" data-action="undoRival" data-uuid="${esc(actor.uuid)}"><i class="fa-solid fa-rotate-left" inert></i> ${esc(loc("Rival.Undo"))}</button></div>` : ""}</div>`;
  }

  async _renderHTML() {
    if (!game.user?.isGM) return `<p class="aa-empty"><i class="fa-solid fa-lock" inert></i> ${esc(loc("Merchant.GmOnly"))}</p>`;
    const actors = this.actors, n = actors.length;
    const roles = [["auto", "fa-solid fa-wand-magic-sparkles"], ...Object.entries(RIVAL_KITS).map(([k, v]) => [k, v.icon])]
      .map(([k, icon]) => `<button type="button" class="aa-rival-role${this.role === k ? " is-on" : ""}" data-action="pickRole" data-role="${k}" aria-pressed="${this.role === k}"><i class="${icon}" inert></i><strong>${esc(loc(`Rival.Role.${k}`))}</strong><small>${esc(loc(`Rival.RoleHint.${k}`))}</small></button>`).join("");
    const quality = Object.keys(RIVAL_QUALITY).map(k => `<button type="button" class="aa-wb-chip${this.quality === k ? " is-on" : ""}" data-action="pickQuality" data-quality="${k}" aria-pressed="${this.quality === k}">${esc(loc(`Rival.Quality.${k}`))}</button>`).join("");
    const check = (k) => `<label class="aa-wb-chip"${k === "useArmor" ? ` data-tooltip="${esc(loc("Rival.Opt.useArmorTip"))}"` : ""}><input type="checkbox" name="${k}"${this.opts[k] ? " checked" : ""}${k === "useArmor" && !this.opts.armor ? " disabled" : ""}> ${esc(loc(`Rival.Opt.${k}`))}</label>`;
    return `<div class="aa-wb">${wbPlaque({ title: loc("Rival.Title"), sub: `<span>${esc(n ? loc(n === 1 ? "Rival.SelectedOne" : "Rival.Selected", { n }) : loc("Rival.SelectNone"))}</span>`, emblem: "\\f0c0" })}
      <div class="aa-wb-body is-single"><main class="aa-wb-main"><div class="aa-rival-form">
        <div class="aa-rival-roles">${roles}</div>
        <div class="aa-rival-line"><h4>${esc(loc("Rival.QualityLabel"))}</h4><div class="aa-wb-chips">${quality}</div><p>${esc(loc(`Rival.QualityHint.${this.quality}`))}</p></div>
        <div class="aa-rival-line"><h4>${esc(loc("Rival.Carries"))}</h4><div class="aa-wb-chips">${["armor", "useArmor", "extras", "coins"].map(check).join("")}</div></div>
      </div>${n ? `<div class="aa-wb-list">${actors.map(a => this.row(a)).join("")}</div>` : `<div class="aa-wb-empty"><i class="fa-solid fa-arrow-pointer" inert></i><p>${esc(loc("Rival.Empty"))}</p></div>`}</main></div>
      <footer class="aa-wb-foot"><div class="aa-wb-foot-info"><strong>${esc(loc(`Rival.Role.${this.role}`))}</strong><span>${esc(loc("Rival.FootHint"))}</span></div><span class="aa-wb-spacer"></span>
      <button type="button" class="wb-btn is-primary is-big aa-forge-cta" data-action="armRivals"${n && !this.busy ? "" : " disabled"}><i class="fa-solid fa-khanda" inert></i> ${esc(loc(!n ? "Rival.ArmNone" : n === 1 ? "Rival.ArmOne" : "Rival.Arm", { n }))}</button></footer></div>`;
  }

  _replaceHTML(result, content) { wbReplace(content, result); }

  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    this.element?.addEventListener?.("change", (ev) => {
      if (!(ev.target?.name in this.opts)) return;
      this.opts[ev.target.name] = ev.target.checked;
      if (!this.opts.armor) this.opts.useArmor = false;
      this.render();
    });
  }
}

/** Abre la ventana para una ficha o, sin ella, para los tokens seleccionados. */
export function openRivals(actor = null) {
  if (!game.user?.isGM) return null;
  const app = RivalsApp._active;
  if (app) { app.fixed = actor ? [actor] : null; return app.render({ force: true }); }
  return new RivalsApp({ actors: actor ? [actor] : null }).render({ force: true });
}

export function registerRivalsApp() {
  Hooks.on("getHeaderControlsActorSheetV2", (app, controls) => {
    if (app.document?.type === "npc" && game.user?.isGM) controls.push({ icon: "fa-solid fa-people-group", label: "AA.Rival.Title", action: "aaRivals", onClick: () => openRivals(app.document) });
  });
  Hooks.on("getSceneControlButtons", (controls) => {
    const tokens = controls?.tokens ?? controls?.token;
    if (!game.user?.isGM || !tokens?.tools || Array.isArray(tokens.tools)) return;
    tokens.tools.aaRivals = { name: "aaRivals", title: "AA.Rival.Title", icon: "fa-solid fa-people-group", order: Object.keys(tokens.tools).length, button: true, visible: true, onChange: () => openRivals() };
  });
  let timer = null;
  Hooks.on("controlToken", () => { clearTimeout(timer); timer = setTimeout(() => { if (RivalsApp._active && !RivalsApp._active.fixed) RivalsApp._active.render(); }, 80); });
}
