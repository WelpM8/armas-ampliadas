/**
 * Banco de armero: la ventana del kit de armero de fuego (Locked & Loaded). Tres partes:
 * 1. Armas de fuego del personaje con su estado; se eligen las que se mantienen (tantas como el modificador de
 *    Destreza) y se reparan las rotas o saboteadas.
 * 2. Mods del arma elegida, por ranura: acoplar desde el inventario o quitar (vuelve al inventario). Fuera del
 *    mantenimiento, tantos cambios como el modificador de Destreza (1 minuto); durante el mantenimiento, sin límite.
 * 3. Sabotear el arma de fuego de una criatura marcada como objetivo.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { wbPlaque, wbIndex, wbHeading, wbFoot, wbReplace } from "./workbench.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { propName, propTooltip } from "../badges.mjs";
import { faultEffect, faultsOf, misfireShown, repairPlan, repairText } from "../engine/misfire.mjs";
import { FAULT } from "../data/misfires.mjs";
import { isLLMalfunctioned, llMaxRel, llQualityOf, llRelOf, weatherWearOf } from "../engine/guns.mjs";
import { byId } from "../data/catalog.mjs";
import { FB_ATTACHMENTS, FB_BARRELS, FB_BODY_MATERIALS, FB_CLASSES, FB_MECHANISMS, FB_STOCKS, buildFazFirearm } from "../data/faz-bindlestick.mjs";
import {
  ALL_CRAFT_FIREARMS, FB_ELEMENTS, FB_ELEMENT_FLAG, GC_CRAFT_FIREARMS, craftFazModularFirearm, installFazAttachment, MOD_SLOTS, attachMod, attachableMods, cartridgeCountOf, craftCodexAmmo, craftCodexFirearm,
  detachMod, gunpowderDosesOf, gunsmithFirearms, gunsmithKitOf, isBenchRepair, isRuined, isSabotaged, maintainFirearms,
  maintainLimit, modChangeLimit, modSlotsOf, needsRepair, repairDC, repairClass, repairFirearm, sabotageFirearm
} from "../engine/gunsmith.mjs";

const { ApplicationV2 } = foundry.applications.api;
const SLOT_ICON = { barrel: "fa-solid fa-grip-lines", frame: "fa-solid fa-border-all", gear: "fa-solid fa-gear", receiver: "fa-solid fa-microchip", sight: "fa-solid fa-crosshairs" };
const itemsOf = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];
const gunOilQty = (actor, id = "ll-gun-oil") => itemsOf(actor).filter(i => i.flags?.[MODULE_ID]?.id === id).reduce((a, i) => a + (Number(i.system?.quantity) || 0), 0);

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
  for (const k of faultsOf(item)) chips.push(`<span class="aa-gs-chip ${FAULT[k].jams ? "is-bad" : "is-warn"}" data-tooltip="${esc(faultEffect(k))}"><i class="${FAULT[k].icon}" inert></i> ${esc(loc(`Misfire.Fault.${k}.Short`))}</span>`);
  if (item.flags?.[MODULE_ID]?.broken && !faultsOf(item).some(k => FAULT[k].jams)) chips.push(`<span class="aa-gs-chip is-bad">${esc(loc("Gunsmith.ChipBroken"))}</span>`);
  const mis = misfireShown(item, item.actor ?? item.parent);
  if (mis.n) chips.push(`<span class="aa-gs-chip${mis.foul ? " is-warn" : ""}" data-tooltip="${esc(loc(mis.foul ? "Hud.MisfireUpTip" : "Hud.MisfireTip", mis))}">${esc(loc(mis.foul ? "Hud.MisfireUp" : "Hud.Misfire", mis))}</span>`);
  if (item.flags?.[MODULE_ID]?.wet) chips.push(`<span class="aa-gs-chip is-bad"><i class="fa-solid fa-droplet" inert></i> ${esc(loc("Hud.Wet"))}</span>`);
  const wear = weatherWearOf(item.actor ?? item.parent, item);
  if (wear) chips.push(`<span class="aa-gs-chip ${wear >= 4 ? "is-bad" : "is-warn"}" data-tooltip="${esc(loc("Hud.WeatherWearTip", { n: wear }))}"><i class="fa-solid fa-cloud-showers-heavy" inert></i> ${esc(loc("Hud.WeatherWear", { n: wear }))}</span>`);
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
  if (!kit) return `<div class="aa-wb aa-gs"><div class="aa-wb-empty is-tall"><i class="fa-solid fa-toolbox" inert></i><p class="aa-gs-empty">${esc(loc("Gunsmith.NoKit"))}</p></div></div>`;
  const guns = gunsmithFirearms(actor);
  const limit = maintainLimit(actor);
  const oils = gunOilQty(actor), fixOils = gunOilQty(actor, "gunsmith-oil");
  const prof = Number(kit.system?.proficiencyMultiplier ?? kit.system?.proficient) || 0;
  const mgChip = isMeatgrinder("guns") ? ` <span class="aa-gs-chip is-bad" data-tooltip="${esc(loc("Gunsmith.MeatgrinderTip"))}"><i class="fa-solid fa-skull-crossbones" inert></i> ${esc(loc("Gunsmith.MeatgrinderBadge"))}</span>` : "";
  const tab = st.tab ?? "maintain";
  const head = wbPlaque({
    img: actor.img || kit.img,
    title: loc("Gunsmith.Title"),
    sub: `<strong>${esc(actor.name)}</strong><span class="${prof ? "" : "is-warn"}" data-tooltip="${esc(loc(prof ? "Gunsmith.Proficient" : "Gunsmith.NotProficient"))}"><i class="fa-solid ${prof ? "fa-circle-check" : "fa-triangle-exclamation"}" inert></i> ${esc(loc(prof ? "Gunsmith.ProfShort" : "Gunsmith.NotProfShort"))}</span>${mgChip}`,
    purse: `<div class="aa-wb-purse"><span class="aa-wb-coin is-main" data-tooltip="${esc(loc("Gunsmith.OilsHave", { n: oils }))}" aria-label="${esc(loc("Gunsmith.OilsHave", { n: oils }))}"><i class="fa-solid fa-oil-can" inert></i>${oils}</span><span class="aa-wb-coin" data-tooltip="${esc(loc("Gunsmith.FixOilsHave", { n: fixOils }))}" aria-label="${esc(loc("Gunsmith.FixOilsHave", { n: fixOils }))}"><i class="fa-solid fa-hammer" inert></i>${fixOils}</span><span class="aa-wb-coin" data-tooltip="${esc(loc("Gunsmith.DexLimit", { n: limit }))}" aria-label="${esc(loc("Gunsmith.DexLimit", { n: limit }))}"><i class="fa-solid fa-hand" inert></i>${limit}</span></div>`,
    emblem: "\\f7d9"
  });

  // 1. Armas y mantenimiento.
  const rows = guns.map(it => {
    const sel = st.selected.has(it.id);
    // La CD que enseña es la que se tira: 10/15/20 si está saboteada o rota; 10 + fallo si solo está averiada o sucia.
    const bench = isBenchRepair(it), plan = bench ? null : repairPlan(actor, it), clean = plan && !plan.stuck;
    const repair = needsRepair(it)
      ? `<button type="button" class="wb-btn" data-action="repair" data-item="${esc(it.id)}" data-tooltip="${esc(bench ? loc("Gunsmith.RepairTip") : repairText(actor, it))}"><i class="fa-solid ${clean ? "fa-broom" : "fa-hammer"}" inert></i> ${esc(loc(clean ? "Gunsmith.CleanBtn" : "Gunsmith.RepairBtn", { dc: plan?.dc ?? repairDC(it) }))}</button>`
      : "";
    const canMaintain = !isRuined(it);
    const max = llMaxRel(it);
    const rel = max ? llRelOf(it) : 0;
    const meter = max ? `<span class="aa-wb-meter${rel <= 2 ? " is-warn" : ""}" style="--v: ${Math.max(0, Math.min(1, rel / max))}" data-tooltip="${esc(loc("Gunsmith.RelTip"))}"><i class="fa-solid fa-dice-d6" inert></i><b></b><em>${rel}/${max}</em></span>` : `<span class="aa-wb-meter is-none">${esc(loc("Gunsmith.NoReliability"))}</span>`;
    return `<div class="aa-wb-row aa-gs-gun${sel ? " is-selected" : ""}">`
      + `<label class="aa-gs-pick"${canMaintain ? "" : " data-tooltip=\"" + esc(loc("Gunsmith.ChipRuined")) + "\""}><input type="checkbox" name="maintain" value="${esc(it.id)}"${sel ? " checked" : ""}${canMaintain ? "" : " disabled"} aria-label="${esc(loc("Gunsmith.MaintainPick", { name: it.name }))}"></label>`
      + `<span class="aa-wb-icon"><img src="${esc(it.img ?? "")}" alt="" width="32" height="32"></span>`
      + `<div class="aa-shop-info"><div class="aa-wb-name"><strong>${esc(it.name)}</strong><span class="aa-muted">${esc(loc(`Gunsmith.Class.${repairClass(it)}`))}</span></div><div class="aa-wb-meta aa-gs-chips">${statusChips(it).replace(/<span class="aa-gs-chip[^"]*" data-tooltip="[^"]*"><i class="fa-solid fa-dice-d6" inert><\/i> \d+\/\d+<\/span>/, "")}</div></div>`
      + meter
      + `<div class="aa-wb-acts">${repair}</div></div>`;
  }).join("");
  const nSel = st.selected.size;
  const maintainBtn = `<button type="button" class="wb-btn is-primary is-big aa-gs-primary" data-action="maintain"${nSel && oils ? "" : " disabled"}>`
    + `<i class="fa-solid fa-oil-can" inert></i> ${esc(loc("Gunsmith.MaintainBtn", { n: nSel, max: limit }))}</button>`;
  const sec1 = `<section class="aa-wb-panel aa-gs-sec" data-gs-tab="maintain"${tab === "maintain" ? "" : " hidden"}>${wbHeading("fa-solid fa-oil-can", loc("Gunsmith.SecFirearms"))}`
    + `<p class="aa-hint aa-gs-hint">${esc(loc("Gunsmith.MaintainHint", { n: limit }))}</p>`
    + (guns.length ? `<div class="aa-wb-list aa-gs-guns">${rows}</div>${oils ? "" : `<div class="aa-wb-note is-warn"><i class="fa-solid fa-triangle-exclamation" inert></i><span class="aa-gs-warn">${esc(loc("Gunsmith.NoOil"))}</span></div>`}`
      : `<div class="aa-wb-empty"><i class="fa-solid fa-gun" inert></i><p class="aa-gs-empty">${esc(loc("Gunsmith.NoFirearms"))}</p></div>`)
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
          + `<button type="button" class="wb-btn" data-action="detach" data-key="${esc(key)}"${blocked ? " disabled" : ""}><i class="fa-solid fa-xmark" inert></i> ${esc(loc("Gunsmith.Detach"))}</button></div>`;
      }
      const opts = attachableMods(actor, modGun, slot);
      if (!opts.length) return `<div class="aa-gs-slot">${title}<span class="aa-gs-none">${esc(loc("Gunsmith.NoModsForSlot"))}</span></div>`;
      return `<div class="aa-gs-slot">${title}<select name="mod-${slot}" aria-label="${esc(loc(`ModSlot.${slot}`))}">`
        + opts.map(o => `<option value="${esc(o.id)}">${esc(o.name)}${Number(o.system?.quantity) > 1 ? ` ×${o.system.quantity}` : ""}</option>`).join("")
        + `</select><button type="button" class="wb-btn" data-action="attach" data-slot="${slot}"${blocked ? " disabled" : ""}><i class="fa-solid fa-plus" inert></i> ${esc(loc("Gunsmith.Attach"))}</button></div>`;
    }).join("");
    const pick = `<select name="modGun" aria-label="${esc(loc("Gunsmith.ModGun"))}">${guns.map(g => `<option value="${esc(g.id)}"${g === modGun ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select>`;
    const counter = left === null ? loc("Gunsmith.ChangesFree") : loc("Gunsmith.ChangesLeft", { n: left, max: lim });
    sec2 = `<section class="aa-wb-panel aa-gs-sec" data-gs-tab="mods"${tab === "mods" ? "" : " hidden"}>${wbHeading("fa-solid fa-wrench", loc("Gunsmith.SecMods"))}`
      + `<div class="aa-gs-modbar">${pick}<label class="aa-check" data-tooltip="${esc(loc("Gunsmith.MaintainingTip"))}"><input type="checkbox" name="maintaining"${st.maintaining ? " checked" : ""}> ${esc(loc("Gunsmith.Maintaining"))}</label>`
      + `<span class="aa-gs-counter${blocked ? " is-warn" : ""}">${esc(counter)}</span></div>`
      + `<div class="aa-gs-slots">${cards}</div><p class="aa-hint aa-gs-hint">${esc(loc("Gunsmith.ModsHint"))}</p></section>`;
  }

  // 3. Sabotaje.
  const tg = targetFirearms(actor);
  const sec3 = `<section class="aa-wb-panel aa-gs-sec" data-gs-tab="sabotage"${tab === "sabotage" ? "" : " hidden"}>${wbHeading("fa-solid fa-user-secret", loc("Gunsmith.SecSabotage"))}`
    + `<p class="aa-hint aa-gs-hint">${esc(loc("Gunsmith.SabotageHint"))}</p>`
    + (tg.length ? `<div class="aa-wb-list aa-gs-targets">${tg.map(({ actor: a, item: it }) => `<div class="aa-wb-row aa-gs-target"><span class="aa-wb-icon"><img src="${esc(it.img ?? "")}" alt="" width="32" height="32"></span><div class="aa-shop-info"><div class="aa-wb-name"><strong>${esc(it.name)}</strong></div><div class="aa-wb-meta"><span><i class="fa-solid fa-user" inert></i>${esc(a.name)}</span></div></div>`
      + (isSabotaged(it) ? `<span class="aa-gs-chip is-bad">${esc(loc("Gunsmith.ChipSabotaged"))}</span>`
        : `<button type="button" class="wb-btn" data-action="sabotage" data-uuid="${esc(it.uuid)}"><i class="fa-solid fa-screwdriver-wrench" inert></i> ${esc(loc("Gunsmith.SabotageBtn"))}</button>`) + `</div>`).join("")}</div>`
      : `<div class="aa-wb-empty"><i class="fa-solid fa-crosshairs" inert></i><p class="aa-gs-empty">${esc(loc("Gunsmith.NoTargets"))}</p></div>`)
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
    return `<option value="${esc(f.id)}"${st.craftGunId === f.id ? " selected" : ""}>${esc(loc("Gunsmith.CraftGunOpt", { name: label, gp: f.costGp, coin: loc("Coin.gp"), days: f.days, checks: f.checks, dc: f.dc }))}${esc(advMark)}</option>`;
  }).join("");
  const sec4 = `<section class="aa-wb-panel aa-gs-sec" data-gs-tab="craft"${tab === "craft" ? "" : " hidden"}>${wbHeading("fa-solid fa-industry", loc("Gunsmith.SecCrafting"))}`
    + `<div class="aa-gs-modbar">`
    + `<select name="craftMode" aria-label="${esc(loc("Gunsmith.CraftMode"))}"><option value="gritty"${craftMode === "gritty" ? " selected" : ""}>${esc(loc("Gunsmith.CraftModeGritty"))}</option><option value="simple"${craftMode === "simple" ? " selected" : ""}>${esc(loc("Gunsmith.CraftModeSimple"))}</option></select>`
    + `<select name="craftRest" aria-label="${esc(loc("Gunsmith.CraftRest"))}"><option value="long"${craftRest === "long" ? " selected" : ""}>${esc(loc("Gunsmith.CraftRestLong"))}</option><option value="short"${craftRest === "short" ? " selected" : ""}>${esc(loc("Gunsmith.CraftRestShort"))}</option></select>`
    + `<span class="aa-gs-counter">${esc(loc("Gunsmith.CraftStock", { doses, carts }))}</span></div>`
    + `<h4 class="aa-wb-subhead">${esc(loc("Gunsmith.CraftAmmoHead"))}</h4>`
    + `<div class="aa-gs-actions aa-gs-craftgrid">${ammoBtns.map(([k, lk]) => `<button type="button" class="wb-btn" data-action="craftAmmo" data-kind="${k}">${esc(loc(lk))}</button>`).join("")}</div>`
    + `<h4 class="aa-wb-subhead">${esc(loc("Gunsmith.CraftGunHead"))}</h4>`
    + `<div class="aa-gs-modbar"><select name="craftGun" aria-label="${esc(loc("Gunsmith.CraftGun"))}">${gunOpts}</select>`
    + `<button type="button" class="wb-btn aa-gs-primary" data-action="craftFirearm"><i class="fa-solid fa-industry" inert></i> ${esc(loc("Gunsmith.CraftGunBtn"))}</button></div>`
    + `</section>`;

  const isEs = (game.i18n?.lang ?? "es").startsWith("es");
  const fb = st.fb ??= { cls: "pistol", mech: "flintlock", body: "cedar", barrel: "normal", stock: "standardStock", att: "" };
  const fbOpt = (map, cur) => Object.entries(map).map(([k, v]) => `<option value="${esc(k)}"${cur === k ? " selected" : ""}>${esc(isEs ? v.es : v.en)}</option>`).join("");
  let fbPreview = "";
  let fbInvalid = false;
  let fbCost = 0;
  try {
    const b = buildFazFirearm({ ...fb, attachments: fb.att ? [fb.att] : [] });
    fbPreview = `<div class="aa-wb-statline"><span><i class="fa-solid fa-burst" inert></i>${esc(b.damage)}</span><span><i class="fa-solid fa-ruler-horizontal" inert></i>${esc(`${b.range[0]}/${b.range[1]} ft`)}</span><span><i class="fa-solid fa-weight-hanging" inert></i>${esc(`${b.weight} lb`)}</span><span><i class="fa-solid fa-dice-d6" inert></i>${esc(`${loc("Gunsmith.FbRel")}: ${b.reliability}/${b.misfire}`)}</span></div>`;
    fbCost = Math.round(b.cost / 2);
  } catch (err) {
    fbInvalid = true;
    fbPreview = `<div class="aa-wb-note is-warn"><i class="fa-solid fa-triangle-exclamation" inert></i><span class="aa-gs-warn">${esc(err.message)}</span></div>`;
  }
  const fbAttOpts = `<option value="">— ${esc(loc("Gunsmith.FbNoAtt"))} —</option>` + fbOpt(FB_ATTACHMENTS, fb.att);
  const fbField = (label, name, opts) => `<div class="form-group"><label>${esc(label)}</label><div class="form-fields"><select name="${name}">${opts}</select></div></div>`;
  const sec5 = `<section class="aa-wb-panel aa-gs-sec" data-gs-tab="modular"${tab === "modular" ? "" : " hidden"}>${wbHeading("fa-solid fa-sliders", loc("Gunsmith.SecFazModular"))}`
    + fbField(loc("Gunsmith.FbClass"), "fbCls", fbOpt(FB_CLASSES, fb.cls))
    + fbField(loc("Gunsmith.FbMech"), "fbMech", fbOpt(FB_MECHANISMS, fb.mech))
    + fbField(loc("Gunsmith.FbBody"), "fbBody", fbOpt(FB_BODY_MATERIALS, fb.body))
    + fbField(loc("Gunsmith.FbBarrel"), "fbBarrel", fbOpt(FB_BARRELS, fb.barrel))
    + fbField(loc("Gunsmith.FbStock"), "fbStock", fbOpt(FB_STOCKS, fb.stock))
    + fbField(loc("Gunsmith.FbAtt"), "fbAtt", fbAttOpts)
    + (fb.att ? `<p class="hint">${esc(loc(`Gunsmith.Att.${fb.att}.Desc`))}</p>` : "")
    + fbPreview
    + (modGun ? `<h4 class="aa-wb-subhead">${esc(loc("Gunsmith.FbInstallHead", { name: modGun.name }))}</h4><div class="aa-gs-modbar"><select name="fbInstallAtt" aria-label="${esc(loc("Gunsmith.FbInstallAtt"))}">${fbOpt(FB_ATTACHMENTS, st.fbInstallAtt ?? "fbScope")}</select><button type="button" class="wb-btn" data-action="installFbAtt"><i class="fa-solid fa-plus" inert></i> ${esc(loc("Gunsmith.FbInstallBtn"))}</button></div><p class="hint">${esc(loc(`Gunsmith.Att.${st.fbInstallAtt ?? "fbScope"}.Desc`))}</p>` : "")
    + `</section>`;

  // Índice lateral y barra inferior según la sección.
  const slotsUsed = modGun ? Object.values(modSlotsOf(modGun)).filter(Boolean).length : 0;
  const index = wbIndex([
    { id: "maintain", icon: "fa-solid fa-oil-can", label: loc("Gunsmith.TabMaintain"), count: guns.length },
    { id: "mods", icon: "fa-solid fa-wrench", label: loc("Gunsmith.SecMods"), count: slotsUsed },
    { id: "sabotage", icon: "fa-solid fa-user-secret", label: loc("Gunsmith.SecSabotage"), count: tg.length },
    { sep: true },
    { id: "craft", icon: "fa-solid fa-industry", label: loc("Gunsmith.TabCraft") },
    { id: "modular", icon: "fa-solid fa-sliders", label: loc("Gunsmith.TabModular") }
  ], tab);
  let foot = "";
  if (tab === "maintain") foot = wbFoot(`<div class="aa-wb-foot-info"><strong>${esc(loc("Gunsmith.FootSelected", { n: nSel, max: limit }))}</strong><span class="${oils ? "" : "is-bad"}">${esc(loc("Gunsmith.FootOil", { n: oils }))}</span></div>`, maintainBtn);
  else if (tab === "mods" && modGun) {
    const lim = modChangeLimit(actor, { maintaining: st.maintaining });
    const left = lim === Infinity ? null : Math.max(0, lim - st.changes);
    foot = wbFoot(`<div class="aa-wb-foot-info"><strong>${esc(modGun.name)}</strong><span>${esc(left === null ? loc("Gunsmith.ChangesFree") : loc("Gunsmith.ChangesLeft", { n: left, max: lim }))}</span></div>`);
  } else if (tab === "craft") foot = wbFoot(`<div class="aa-wb-foot-info"><strong>${esc(loc("Gunsmith.FootPowder", { doses }))}</strong><span>${esc(loc("Gunsmith.FootCarts", { carts }))}</span></div>`);
  else if (tab === "modular") foot = wbFoot(`<div class="aa-wb-foot-info"><strong>${fbInvalid ? "—" : `${fbCost.toLocaleString(game.i18n?.lang)} ${esc(loc("Coin.gp"))}`}</strong><span>${esc(loc("Gunsmith.FootFbCost"))}</span></div>`, `<button type="button" class="wb-btn is-primary is-big aa-gs-primary" data-action="craftFazModular"${fbInvalid ? " disabled" : ""}><i class="fa-solid fa-wrench" inert></i> ${esc(loc("Gunsmith.CraftFazBtn"))}</button>`);
  return `<div class="aa-wb aa-gs">${head}<div class="aa-wb-body">${index}<main class="aa-wb-main">${sec1}${sec2}${sec3}${sec4}${sec5}</main></div>${foot}</div>`;
}

export class GunsmithApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-gunsmith",
    classes: ["armas-ampliadas", "aa-gunsmith-app", "aa-wb-app"],
    tag: "form",
    window: { title: "AA.Gunsmith.Title", icon: "fa-solid fa-screwdriver-wrench", resizable: true },
    position: { width: 780, height: 640 },
    actions: {
      switchTab: function (_ev, target) { this.st.tab = target?.dataset?.tab || "maintain"; this.render(); },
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
        let element = null;
        if (FB_ELEMENT_FLAG[key]) {
          const opts = FB_ELEMENTS.map(t => `<option value="${t}">${esc(loc(`Damage.${t}`))}</option>`).join("");
          element = await foundry.applications.api.DialogV2.prompt({ window: { title: loc(`Gunsmith.Att.${key}.Name`) },
            content: `<div class="form-group"><label>${esc(loc("Forge.Damage"))}</label><div class="form-fields"><select name="element">${opts}</select></div></div>`,
            ok: { label: loc("Gunsmith.FbInstallBtn"), callback: (_e, btn) => btn.form?.elements?.element?.value ?? "fire" }, rejectClose: false }).catch(() => null);
          if (!element) return;
        }
        const r = await installFazAttachment(this.actor, gun, key, { element });
        if (!r.ok) ui.notifications?.warn?.(r.error);
        else ui.notifications?.info?.(loc("Gunsmith.Attached", { mod: loc(`Gunsmith.Att.${key}.Name`), name: gun.name }));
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
    wbReplace(content, result);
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
    content.querySelector('select[name="fbInstallAtt"]')?.addEventListener("change", (ev) => { this.st.fbInstallAtt = ev.target.value; this.render(); });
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

