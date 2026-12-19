/**
 * Banco de armero: la ventana del kit de armero de fuego (Locked & Loaded). Tres partes:
 * 1. Armas de fuego del personaje con su estado; se eligen las que se mantienen (tantas como el modificador de
 *    Destreza) y se reparan las rotas o saboteadas.
 * 2. Mods del arma elegida, por ranura: acoplar desde el inventario o quitar (vuelve al inventario). Fuera del
 *    mantenimiento, tantos cambios como el modificador de Destreza (1 minuto); durante el mantenimiento, sin límite.
 * 3. Sabotear el arma de fuego de una criatura marcada como objetivo.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { propName, propTooltip } from "../badges.mjs";
import { isLLMalfunctioned, llMaxRel, llQualityOf, llRelOf, usesLLRules } from "../engine/guns.mjs";
import { byId } from "../data/catalog.mjs";
import { FB_ATTACHMENTS, FB_BARRELS, FB_BODY_MATERIALS, FB_CLASSES, FB_MECHANISMS, FB_STOCKS, buildFazFirearm } from "../data/faz-bindlestick.mjs";
import {
  ALL_CRAFT_FIREARMS, GC_CRAFT_FIREARMS, craftFazModularFirearm, installFazAttachment, MOD_SLOTS, attachMod, attachableMods, cartridgeCountOf, craftCodexAmmo, craftCodexFirearm,
  detachMod, gunpowderDosesOf, gunsmithFirearms, gunsmithKitOf, isRuined, isSabotaged, maintainFirearms,
  maintainLimit, modChangeLimit, modSlotsOf, needsRepair, repairDC, repairClass, repairFirearm, sabotageFirearm
} from "../engine/gunsmith.mjs";

const { ApplicationV2 } = foundry.applications.api;
const SLOT_ICON = { barrel: "fa-solid fa-grip-lines", frame: "fa-solid fa-border-all", gear: "fa-solid fa-gear", receiver: "fa-solid fa-microchip", sight: "fa-solid fa-crosshairs" };
const itemsOf = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];
const gunOilQty = (actor) => itemsOf(actor).filter(i => i.flags?.[MODULE_ID]?.id === "ll-gun-oil").reduce((a, i) => a + (Number(i.system?.quantity) || 0), 0);

/** Estado de un arma en chips: fiabilidad, calidad, saboteada, rota, encasquillada, inservible. */
function statusChips(item) {
  const chips = [];
  const max = llMaxRel(item);
  if (max) {
    const r = llRelOf(item);
    chips.push(`<span class="aa-gs-chip${r <= 2 ? " is-warn" : ""}" data-tooltip="${esc(loc("Gunsmith.RelTip"))}"><i class="fa-solid fa-dice-d6" inert></i> ${r}/${max}</span>`);
  }
  const q = llQualityOf(item);
  if (q !== "average") chips.push(`<span class="aa-gs-chip${q === "broken" ? " is-bad" : q === "premium" ? " is-good" : ""}">${esc(loc(`LLQuality.${q}`))}</span>`);
  if (isRuined(item)) chips.push(`<span class="aa-gs-chip is-bad"><i class="fa-solid fa-skull" inert></i> ${esc(loc("Gunsmith.ChipRuined"))}</span>`);
  if (isSabotaged(item)) chips.push(`<span class="aa-gs-chip is-bad" data-tooltip="${esc(loc("Gunsmith.SabotagedTip"))}"><i class="fa-solid fa-screwdriver-wrench" inert></i> ${esc(loc("Gunsmith.ChipSabotaged"))}</span>`);
  if (item.flags?.[MODULE_ID]?.broken) chips.push(`<span class="aa-gs-chip is-bad">${esc(loc("Gunsmith.ChipBroken"))}</span>`);
  if (isLLMalfunctioned(item)) chips.push(`<span class="aa-gs-chip is-warn">${esc(loc("Gunsmith.ChipJammed"))}</span>`);
  const mods = Object.values(modSlotsOf(item)).filter(Boolean).length;
  if (mods) chips.push(`<span class="aa-gs-chip"><i class="fa-solid fa-wrench" inert></i> ${esc(loc("Gunsmith.ChipMods", { n: mods }))}</span>`);
  return chips.join("");
}

/** Objetivos marcados que llevan armas de fuego (para sabotear). */
function targetFirearms(actor) {
  const out = [];
  for (const t of game.user?.targets ?? []) {
    const a = t.actor;
    if (!a || a === actor) continue;
    for (const it of gunsmithFirearms(a)) out.push({ actor: a, item: it });
  }
  return out;
}

/** HTML de la ventana. `st`: { selected: Set, maintaining, changes, modItemId }. */
export function gunsmithHTML(actor, st) {
  const kit = gunsmithKitOf(actor);
  if (!kit) return `<div class="aa-gs"><p class="aa-gs-empty"><i class="fa-solid fa-toolbox" inert></i> ${esc(loc("Gunsmith.NoKit"))}</p></div>`;
  const guns = gunsmithFirearms(actor);
  const limit = maintainLimit(actor);
  const oils = gunOilQty(actor);
  const prof = Number(kit.system?.proficiencyMultiplier ?? kit.system?.proficient) || 0;
  const mgChip = isMeatgrinder("guns") ? ` <span class="aa-gs-chip is-bad" data-tooltip="${esc(loc("Gunsmith.MeatgrinderTip"))}"><i class="fa-solid fa-skull-crossbones" inert></i> ${esc(loc("Gunsmith.MeatgrinderBadge"))}</span>` : "";
  const head = `<header class="aa-gs-head"><img src="${esc(kit.img ?? "")}" alt="" width="36" height="36"><div><strong>${esc(kit.name)}</strong>${mgChip}`
    + `<small>${esc(loc(prof ? "Gunsmith.Proficient" : "Gunsmith.NotProficient"))} · ${esc(loc("Gunsmith.DexLimit", { n: limit }))} · ${esc(loc("Gunsmith.OilsHave", { n: oils }))}</small></div></header>`;

  // 1. Armas y mantenimiento.
  const rows = guns.map(it => {
    const sel = st.selected.has(it.id);
    const repair = needsRepair(it)
      ? `<button type="button" data-action="repair" data-item="${esc(it.id)}" data-tooltip="${esc(loc("Gunsmith.RepairTip"))}"><i class="fa-solid fa-hammer" inert></i> ${esc(loc("Gunsmith.RepairBtn", { dc: repairDC(it) }))}</button>`
      : "";
    const canMaintain = !isRuined(it);
    return `<li class="aa-gs-gun${sel ? " is-selected" : ""}">`
      + `<label class="aa-gs-pick"${canMaintain ? "" : " data-tooltip=\"" + esc(loc("Gunsmith.ChipRuined")) + "\""}><input type="checkbox" name="maintain" value="${esc(it.id)}"${sel ? " checked" : ""}${canMaintain ? "" : " disabled"} aria-label="${esc(loc("Gunsmith.MaintainPick", { name: it.name }))}"></label>`
      + `<img src="${esc(it.img ?? "")}" alt="" width="32" height="32"><div class="aa-gs-gun-info"><span class="aa-gs-gun-name">${esc(it.name)}</span>`
      + `<small>${esc(loc(`Gunsmith.Class.${repairClass(it)}`))}${usesLLRules(it) ? "" : ` · ${esc(loc("Gunsmith.NoReliability"))}`}</small><div class="aa-gs-chips">${statusChips(it)}</div></div>`
      + `<div class="aa-gs-gun-btns">${repair}</div></li>`;
  }).join("");
  const nSel = st.selected.size;
  const maintainBtn = `<button type="button" class="aa-gs-primary" data-action="maintain"${nSel && oils ? "" : " disabled"}>`
    + `<i class="fa-solid fa-oil-can" inert></i> ${esc(loc("Gunsmith.MaintainBtn", { n: nSel, max: limit }))}</button>`;
  const sec1 = `<section class="aa-gs-sec"><h3><i class="fa-solid fa-gun" inert></i> ${esc(loc("Gunsmith.SecFirearms"))}</h3>`
    + `<p class="aa-gs-hint">${esc(loc("Gunsmith.MaintainHint", { n: limit }))}</p>`
    + (guns.length ? `<ul class="aa-gs-guns">${rows}</ul><div class="aa-gs-actions">${maintainBtn}${oils ? "" : `<span class="aa-gs-warn">${esc(loc("Gunsmith.NoOil"))}</span>`}</div>`
      : `<p class="aa-gs-empty">${esc(loc("Gunsmith.NoFirearms"))}</p>`)
    + `</section>`;

  // 2. Mods por ranura.
  const modGun = guns.find(g => g.id === st.modItemId) ?? guns[0];
  let sec2 = "";
  if (modGun) {
    const slots = modSlotsOf(modGun);
    const lim = modChangeLimit(actor, { maintaining: st.maintaining });
    const left = lim === Infinity ? null : Math.max(0, lim - st.changes);
    const blocked = left === 0;
    const cards = MOD_SLOTS.map(slot => {
      const key = slots[slot];
      const title = `<header><i class="${SLOT_ICON[slot]}" inert></i> ${esc(loc(`ModSlot.${slot}`))}</header>`;
      if (key) {
        return `<div class="aa-gs-slot is-full">${title}<span class="aa-gs-mod" data-tooltip="${esc(propTooltip(key) || "")}">${esc(propName(key))}</span>`
          + `<button type="button" data-action="detach" data-key="${esc(key)}"${blocked ? " disabled" : ""}><i class="fa-solid fa-xmark" inert></i> ${esc(loc("Gunsmith.Detach"))}</button></div>`;
      }
      const opts = attachableMods(actor, modGun, slot);
      if (!opts.length) return `<div class="aa-gs-slot">${title}<span class="aa-gs-none">${esc(loc("Gunsmith.NoModsForSlot"))}</span></div>`;
      return `<div class="aa-gs-slot">${title}<select name="mod-${slot}" aria-label="${esc(loc(`ModSlot.${slot}`))}">`
        + opts.map(o => `<option value="${esc(o.id)}">${esc(o.name)}${Number(o.system?.quantity) > 1 ? ` ×${o.system.quantity}` : ""}</option>`).join("")
        + `</select><button type="button" data-action="attach" data-slot="${slot}"${blocked ? " disabled" : ""}><i class="fa-solid fa-plus" inert></i> ${esc(loc("Gunsmith.Attach"))}</button></div>`;
    }).join("");
    const pick = `<select name="modGun" aria-label="${esc(loc("Gunsmith.ModGun"))}">${guns.map(g => `<option value="${esc(g.id)}"${g === modGun ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select>`;
    const counter = left === null ? loc("Gunsmith.ChangesFree") : loc("Gunsmith.ChangesLeft", { n: left, max: lim });
    sec2 = `<section class="aa-gs-sec"><h3><i class="fa-solid fa-wrench" inert></i> ${esc(loc("Gunsmith.SecMods"))}</h3>`
      + `<div class="aa-gs-modbar">${pick}<label class="aa-check" data-tooltip="${esc(loc("Gunsmith.MaintainingTip"))}"><input type="checkbox" name="maintaining"${st.maintaining ? " checked" : ""}> ${esc(loc("Gunsmith.Maintaining"))}</label>`
      + `<span class="aa-gs-counter${blocked ? " is-warn" : ""}">${esc(counter)}</span></div>`
      + `<div class="aa-gs-slots">${cards}</div><p class="aa-gs-hint">${esc(loc("Gunsmith.ModsHint"))}</p></section>`;
  }

  // 3. Sabotaje.
  const tg = targetFirearms(actor);
  const sec3 = `<section class="aa-gs-sec"><h3><i class="fa-solid fa-user-secret" inert></i> ${esc(loc("Gunsmith.SecSabotage"))}</h3>`
    + `<p class="aa-gs-hint">${esc(loc("Gunsmith.SabotageHint"))}</p>`
    + (tg.length ? `<ul class="aa-gs-targets">${tg.map(({ actor: a, item: it }) => `<li><img src="${esc(it.img ?? "")}" alt="" width="24" height="24"><span>${esc(it.name)} <small>(${esc(a.name)})</small></span>`
      + (isSabotaged(it) ? `<span class="aa-gs-chip is-bad">${esc(loc("Gunsmith.ChipSabotaged"))}</span>`
        : `<button type="button" data-action="sabotage" data-uuid="${esc(it.uuid)}"><i class="fa-solid fa-screwdriver-wrench" inert></i> ${esc(loc("Gunsmith.SabotageBtn"))}</button>`) + `</li>`).join("")}</ul>`
      : `<p class="aa-gs-empty">${esc(loc("Gunsmith.NoTargets"))}</p>`)
    + `</section>`;
  // 4. Fabricación (The Gunpowder Codex).
  const craftMode = st.craftMode ?? "gritty";
  const craftRest = st.craftRest ?? "long";
  const doses = gunpowderDosesOf(actor);
  const carts = cartridgeCountOf(actor);
  const ammoBtns = craftMode === "simple"
    ? [["bullet", "Gunsmith.CraftBtn.bullet"]]
    : [
        ["musketball", "Gunsmith.CraftBtn.musketball"],
        ["cartridge", "Gunsmith.CraftBtn.cartridge"],
        ["buckshot", "Gunsmith.CraftBtn.buckshot"],
        ["gunpowder", "Gunsmith.CraftBtn.gunpowder"],
        ["bomb", "Gunsmith.CraftBtn.bomb"],
        ["concussive", "Gunsmith.CraftBtn.concussive"],
        ["explosive", "Gunsmith.CraftBtn.explosive"]
      ];
  const failMap = actor?.flags?.[MODULE_ID]?.gcCraftFail ?? {};
  const gunOpts = ALL_CRAFT_FIREARMS.map(f => {
    const e = byId(f.id);
    const label = game.i18n?.lang === "en" ? (e?.en ?? f.id) : (e?.es ?? e?.en ?? f.id);
    const advMark = failMap[f.id] ? ` (${loc("Gunsmith.CraftAdvShort")})` : "";
    return `<option value="${esc(f.id)}"${st.craftGunId === f.id ? " selected" : ""}>${esc(label)} · ${f.costGp} gp · ${f.days}d · ${f.checks}×CD ${f.dc}${esc(advMark)}</option>`;
  }).join("");
  const sec4 = `<section class="aa-gs-sec"><h3><i class="fa-solid fa-hammer" inert></i> ${esc(loc("Gunsmith.SecCrafting"))}</h3>`
    + `<div class="aa-gs-modbar">`
    + `<select name="craftMode" aria-label="${esc(loc("Gunsmith.CraftMode"))}"><option value="gritty"${craftMode === "gritty" ? " selected" : ""}>${esc(loc("Gunsmith.CraftModeGritty"))}</option><option value="simple"${craftMode === "simple" ? " selected" : ""}>${esc(loc("Gunsmith.CraftModeSimple"))}</option></select>`
    + `<select name="craftRest" aria-label="${esc(loc("Gunsmith.CraftRest"))}"><option value="long"${craftRest === "long" ? " selected" : ""}>${esc(loc("Gunsmith.CraftRestLong"))}</option><option value="short"${craftRest === "short" ? " selected" : ""}>${esc(loc("Gunsmith.CraftRestShort"))}</option></select>`
    + `<span class="aa-gs-counter">${esc(loc("Gunsmith.CraftStock", { doses, carts }))}</span></div>`
    + `<div class="aa-gs-actions">${ammoBtns.map(([k, lk]) => `<button type="button" data-action="craftAmmo" data-kind="${k}">${esc(loc(lk))}</button>`).join("")}</div>`
    + `<div class="aa-gs-modbar"><select name="craftGun" aria-label="${esc(loc("Gunsmith.CraftGun"))}">${gunOpts}</select>`
    + `<button type="button" class="aa-gs-primary" data-action="craftFirearm"><i class="fa-solid fa-industry" inert></i> ${esc(loc("Gunsmith.CraftGunBtn"))}</button></div>`
    + `</section>`;

  const isEs = (game.i18n?.lang ?? "es").startsWith("es");
  const fb = st.fb ??= { cls: "pistol", mech: "flintlock", body: "cedar", barrel: "normal", stock: "standardStock", att: "" };
  const fbOpt = (map, cur) => Object.entries(map).map(([k, v]) => `<option value="${esc(k)}"${cur === k ? " selected" : ""}>${esc(isEs ? v.es : v.en)}</option>`).join("");
  let fbPreview = "";
  let fbInvalid = false;
  try {
    const b = buildFazFirearm({ ...fb, attachments: fb.att ? [fb.att] : [] });
    fbPreview = `<p class="aa-gs-counter">${esc(`${b.damage} · ${b.range[0]}/${b.range[1]} ft · ${b.weight} lb · ${Math.round(b.cost / 2)} gp (${loc("Gunsmith.FbRel")}: ${b.reliability}/${b.misfire})`)}</p>`;
  } catch (err) {
    fbInvalid = true;
    fbPreview = `<p class="aa-gs-warn">${esc(err.message)}</p>`;
  }
  const fbAttOpts = `<option value="">— ${esc(loc("Gunsmith.FbNoAtt"))} —</option>` + fbOpt(FB_ATTACHMENTS, fb.att);
  const sec5 = `<section class="aa-gs-sec"><h3><i class="fa-solid fa-sliders" inert></i> ${esc(loc("Gunsmith.SecFazModular"))}</h3>`
    + `<div class="aa-gs-modbar">`
    + `<select name="fbCls">${fbOpt(FB_CLASSES, fb.cls)}</select>`
    + `<select name="fbMech">${fbOpt(FB_MECHANISMS, fb.mech)}</select>`
    + `<select name="fbBody">${fbOpt(FB_BODY_MATERIALS, fb.body)}</select>`
    + `<select name="fbBarrel">${fbOpt(FB_BARRELS, fb.barrel)}</select>`
    + `<select name="fbStock">${fbOpt(FB_STOCKS, fb.stock)}</select>`
    + `<select name="fbAtt">${fbAttOpts}</select>`
    + `</div>${fbPreview}`
    + `<div class="aa-gs-actions"><button type="button" class="aa-gs-primary" data-action="craftFazModular"${fbInvalid ? " disabled" : ""}><i class="fa-solid fa-wrench" inert></i> ${esc(loc("Gunsmith.CraftFazBtn"))}</button></div>`
    + (modGun ? `<div class="aa-gs-modbar"><select name="fbInstallAtt" aria-label="${esc(loc("Gunsmith.FbInstallAtt"))}">${fbOpt(FB_ATTACHMENTS, st.fbInstallAtt ?? "fbScope")}</select><button type="button" data-action="installFbAtt"><i class="fa-solid fa-plus" inert></i> ${esc(loc("Gunsmith.FbInstallBtn"))}</button></div>` : "")
    + `</section>`;
  return `<div class="aa-gs">${head}${sec1}${sec2}${sec3}${sec4}${sec5}</div>`;
}

export class GunsmithApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-gunsmith",
    classes: ["armas-ampliadas", "aa-gunsmith-app"],
    tag: "form",
    window: { title: "AA.Gunsmith.Title", icon: "fa-solid fa-screwdriver-wrench", resizable: true },
    position: { width: 560, height: "auto" },
    actions: {
      maintain: async function () {
        const items = [...this.st.selected].map(id => this.actor.items.get(id)).filter(Boolean);
        const n = await maintainFirearms(this.actor, items);
        if (n) { this.st.maintaining = true; this.st.selected.clear(); }
        this.render();
      },
      repair: async function (_ev, t) { const it = this.actor.items.get(t.dataset.item); if (it) await repairFirearm(this.actor, it); this.render(); },
      attach: async function (_ev, t) {
        if (!this.canChange()) return;
        const sel = this.element.querySelector(`select[name="mod-${t.dataset.slot}"]`);
        const gun = this.modGun(), mod = this.actor.items.get(sel?.value);
        if (!gun || !mod) return;
        const r = await attachMod(this.actor, gun, mod);
        if (!r.ok) ui.notifications?.warn?.(r.error);
        else { this.st.changes++; ui.notifications?.info?.(loc("Gunsmith.Attached", { mod: mod.name, name: gun.name })); }
        this.render();
      },
      detach: async function (_ev, t) {
        if (!this.canChange()) return;
        const gun = this.modGun();
        if (!gun) return;
        const r = await detachMod(this.actor, gun, t.dataset.key);
        if (!r.ok) ui.notifications?.warn?.(r.error);
        else { this.st.changes++; ui.notifications?.info?.(loc("Gunsmith.Detached", { mod: propName(t.dataset.key), name: gun.name })); }
        this.render();
      },
      sabotage: async function (_ev, t) {
        const it = typeof fromUuid === "function" ? await fromUuid(t.dataset.uuid) : null;
        if (it) { try { await sabotageFirearm(this.actor, it); } catch (err) { ui.notifications?.warn?.(err.message); } }
        this.render();
      },
      craftAmmo: async function (_ev, t) {
        const r = await craftCodexAmmo(this.actor, t.dataset.kind, { mode: this.st.craftMode ?? "gritty", rest: this.st.craftRest ?? "long" });
        if (r?.error && r.error !== "cancelled" && r.error !== "noKit") ui.notifications?.warn?.(loc(`Gunsmith.CraftErr.${r.error}`));
        this.render();
      },
      installFbAtt: async function () {
        const gun = this.modGun();
        const sel = this.element.querySelector('select[name="fbInstallAtt"]');
        const key = sel?.value;
        if (!gun || !key) return;
        const r = await installFazAttachment(this.actor, gun, key);
        if (!r.ok) ui.notifications?.warn?.(r.error);
        else ui.notifications?.info?.(loc("Gunsmith.Attached", { mod: FB_ATTACHMENTS[key]?.es ?? key, name: gun.name }));
        this.render();
      },
      craftFazModular: async function () {
        const r = await craftFazModularFirearm(this.actor, { ...(this.st.fb ?? {}), attachments: this.st.fb?.att ? [this.st.fb.att] : [] });
        if (r?.error && r.error !== "cancelled" && r.error !== "noKit" && r.error !== "invalid") ui.notifications?.warn?.(loc(`Gunsmith.CraftErr.${r.error}`));
        this.render();
      },
      craftFirearm: async function () {
        const sel = this.element.querySelector('select[name="craftGun"]');
        const id = sel?.value ?? this.st.craftGunId ?? GC_CRAFT_FIREARMS[0]?.id;
        const r = await craftCodexFirearm(this.actor, id);
        if (r?.error && r.error !== "cancelled" && r.error !== "noKit") ui.notifications?.warn?.(loc(`Gunsmith.CraftErr.${r.error}`));
        this.render();
      }
    }
  };

  constructor(actor, options = {}) {
    super(options);
    this.actor = actor;
    this.st = { selected: new Set(), maintaining: false, changes: 0, modItemId: null };
  }

  get title() { return `${loc("Gunsmith.Title")}: ${this.actor?.name ?? ""}`; }

  modGun() {
    const guns = gunsmithFirearms(this.actor);
    return guns.find(g => g.id === this.st.modItemId) ?? guns[0] ?? null;
  }

  canChange() {
    const lim = modChangeLimit(this.actor, { maintaining: this.st.maintaining });
    if (this.st.changes < lim) return true;
    ui.notifications?.warn?.(loc("Gunsmith.ChangesUsed", { n: lim }));
    return false;
  }

  async _renderHTML() { return gunsmithHTML(this.actor, this.st); }

  _replaceHTML(result, content) {
    content.innerHTML = result;
    content.querySelectorAll('input[name="maintain"]').forEach(box => box.addEventListener("change", () => {
      if (box.checked && this.st.selected.size >= maintainLimit(this.actor)) {
        box.checked = false;
        ui.notifications?.warn?.(loc("Gunsmith.LimitReached", { n: maintainLimit(this.actor) }));
        return;
      }
      if (box.checked) this.st.selected.add(box.value); else this.st.selected.delete(box.value);
      this.render();
    }));
    content.querySelector('select[name="modGun"]')?.addEventListener("change", (ev) => { this.st.modItemId = ev.target.value; this.render(); });
    content.querySelector('select[name="craftMode"]')?.addEventListener("change", (ev) => { this.st.craftMode = ev.target.value; this.render(); });
    content.querySelector('select[name="craftRest"]')?.addEventListener("change", (ev) => { this.st.craftRest = ev.target.value; this.render(); });
    for (const [sel, key] of [["fbCls", "cls"], ["fbMech", "mech"], ["fbBody", "body"], ["fbBarrel", "barrel"], ["fbStock", "stock"], ["fbAtt", "att"]]) {
      content.querySelector(`select[name="${sel}"]`)?.addEventListener("change", (ev) => {
        this.st.fb ??= {};
        this.st.fb[key] = ev.target.value;
        this.render();
      });
    }
    content.querySelector('select[name="craftGun"]')?.addEventListener("change", (ev) => { this.st.craftGunId = ev.target.value; });
    content.querySelector('input[name="maintaining"]')?.addEventListener("change", (ev) => {
      this.st.maintaining = ev.target.checked;
      if (!this.st.maintaining) this.st.changes = 0;
      this.render();
    });
  }

  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    const refresh = (doc) => { if (doc?.parent === this.actor || doc?.actor === this.actor) this.render(); };
    this._hooks = [["updateItem", refresh], ["createItem", refresh], ["deleteItem", refresh], ["targetToken", () => this.render()]]
      .map(([h, fn]) => [h, Hooks.on(h, fn)]);
  }

  _onClose(options) {
    for (const [h, id] of this._hooks ?? []) Hooks.off(h, id);
    super._onClose?.(options);
  }
}

const open = new Map();
/** Usar el kit de armero (su acción «Banco de armero») abre el banco. */
export function registerGunsmithApp() {
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    const item = activity?.item;
    if (item?.flags?.[MODULE_ID]?.id !== "ll-gunsmiths-kit") return;
    openGunsmith(activity.actor ?? item.actor);
  });
}

/** Abre (o trae al frente) el banco de armero del actor. */
export function openGunsmith(actor) {
  if (!actor) return null;
  const app = open.get(actor.uuid) ?? new GunsmithApp(actor, { id: `armas-ampliadas-gunsmith-${String(actor.id ?? "x")}` });
  open.set(actor.uuid, app);
  app.render({ force: true });
  return app;
}

