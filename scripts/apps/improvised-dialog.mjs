/**
 * Ventana del arma improvisada: qué objeto es, su dado, el tipo de daño, si se arroja, si es competente y las propiedades
 * que el DJ le haya concedido. Las de D&D arriba, las del módulo debajo, con buscador; las que llevan valor, con su campo.
 */
import { esc, loc } from "../constants.mjs";
import { PROPERTIES } from "../data/properties.mjs";
import { damageTypeLabel, propName, propTooltip } from "../badges.mjs";
import { ac5eActive, hasImprovisedFighting } from "../improvised-fighting.mjs";
import { IMPROVISED_DICE, IMPROVISED_PRESETS, IMPROVISED_SYSTEM_PROPS, PARAM_DEFAULTS, normalizeImprovised, paramOf, presetConfig, resembleConfig, resembleOptions } from "../improvised.mjs";

const PHYSICAL = ["bludgeoning", "slashing", "piercing"];
const fold = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function damageTypes() {
  const all = Object.keys(CONFIG?.DND5E?.damageTypes ?? {});
  const rest = all.filter(t => !PHYSICAL.includes(t)).sort((a, b) => damageTypeLabel(a).localeCompare(damageTypeLabel(b), game.i18n?.lang));
  return [...PHYSICAL, ...rest.filter(t => t !== "midi-none")];
}

const cap = (s) => String(s ?? "").charAt(0).toLocaleUpperCase() + String(s ?? "").slice(1);

/** «Pesada · Brutal · Flexible 1d4»: las elegidas, con su valor. */
function chosenText(props, values) {
  return props.map(k => `${propName(k)}${values?.[k] ? ` ${valueText(values[k])}` : ""}`).join(" · ");
}

function valueText(v) {
  return v && typeof v === "object" ? `${v.shape} ${v.size}` : String(v ?? "");
}

function propRow(key, cfg) {
  const name = propName(key);
  const tip = propTooltip(key) || name;
  const checked = cfg.props.includes(key);
  const param = paramOf(key);
  const def = key === "ver" ? `1d${IMPROVISED_DICE[Math.min(4, IMPROVISED_DICE.indexOf(cfg.die) + 1)]}` : valueText(PARAM_DEFAULTS[param]);
  const field = param
    ? `<input type="text" class="aa-imp-val" name="value.${esc(key)}" value="${esc(checked ? valueText(cfg.values[key]) : "")}" placeholder="${esc(def)}" aria-label="${esc(`${name}: ${loc("Improvised.ValueLabel")}`)}">`
    : "";
  return `<label class="aa-imp-prop" data-search="${esc(fold(`${name} ${key}`))}" data-tooltip="${esc(tip)}">`
    + `<input type="checkbox" name="props" value="${esc(key)}"${checked ? " checked" : ""}>`
    + `<span class="aa-imp-name">${esc(name)}</span>${field}</label>`;
}

/** HTML de la ventana con la configuración `cfg` ya puesta. */
export function improvisedDialogHTML(actor, item, cfg) {
  const c = normalizeImprovised(cfg);
  const dice = IMPROVISED_DICE.map(d => `<label class="aa-seg-opt"><input type="radio" name="die" value="${d}"${c.die === d ? " checked" : ""}><span>1d${d}</span></label>`).join("");
  const types = damageTypes().map(t => `<option value="${esc(t)}"${c.type === t ? " selected" : ""}>${esc(cap(damageTypeLabel(t)))}</option>`).join("");
  const sysRows = IMPROVISED_SYSTEM_PROPS.map(k => propRow(k, c)).join("");
  const modKeys = PROPERTIES.filter(p => p.kind === "weapon").map(p => p.key)
    .sort((a, b) => propName(a).localeCompare(propName(b), game.i18n?.lang ?? "es"));
  const modRows = modKeys.map(k => propRow(k, c)).join("");
  const check = (name, label, on, lock = "") => `<label class="aa-check"${lock ? ` data-tooltip="${esc(lock)}"` : ""}><input type="checkbox" name="${name}"${on ? " checked" : ""}${lock ? " disabled" : ""}> ${esc(label)}</label>`;
  // Lucha improvisada: competente siempre, y el modo «Destrozar» al atacar.
  const fighter = hasImprovisedFighting(actor ?? item?.actor);
  const fighterHint = fighter ? `<p class="aa-imp-hint aa-imp-feat"><i class="fa-solid fa-burst" inert></i> ${esc(loc(ac5eActive() ? "Improvised.FightingHintAC5E" : "Improvised.FightingHint"))}</p>` : "";
  return `<div class="aa-imp">`
    + `<p class="aa-imp-hint">${esc(loc("Improvised.Hint"))}</p>`
    // Atajos: objetos típicos y «se parece a…» un arma del compendio. Sólo rellenan la ventana; no atacan.
    + `<div class="aa-imp-quick"><span class="aa-imp-lbl" data-tooltip="${esc(loc("Improvised.PresetsHint"))}">${esc(loc("Improvised.Presets"))}</span><div class="aa-imp-presets">`
    + IMPROVISED_PRESETS.map(p => `<button type="button" class="aa-imp-preset" data-preset="${esc(p.key)}">${esc(loc(`Improvised.Preset.${p.key}`))}</button>`).join("")
    + `</div><label class="aa-imp-like" data-tooltip="${esc(loc("Improvised.LikeTip"))}"><span>${esc(loc("Improvised.Like"))}</span>`
    + `<input type="text" name="like" list="aa-imp-like-list" placeholder="${esc(loc("Improvised.LikePlaceholder"))}" autocomplete="off"></label>`
    + `<datalist id="aa-imp-like-list">${resembleOptions().map(o => `<option value="${esc(o.name)}" data-id="${esc(o.id)}"></option>`).join("")}</datalist></div>`
    + `<div class="form-group"><label for="aa-imp-label">${esc(loc("Improvised.Object"))}</label><input id="aa-imp-label" type="text" name="label" value="${esc(c.label)}" placeholder="${esc(loc("Improvised.ObjectPlaceholder"))}" maxlength="60"></div>`
    + `<div class="aa-imp-dmg"><span class="aa-imp-lbl">${esc(loc("Improvised.Damage"))}</span><div class="aa-seg" role="radiogroup" aria-label="${esc(loc("Improvised.Damage"))}">${dice}</div>`
    + `<select name="type" aria-label="${esc(loc("Improvised.DamageType"))}">${types}</select></div>`
    + `<div class="aa-imp-flags">${check("thrown", loc("Improvised.Thrown"), c.thrown)}${check("proficient", loc("Improvised.Proficient"), c.proficient || fighter, fighter ? loc("Improvised.FightingProficient") : "")}${check("keep", loc("Improvised.Keep"), c.keep)}</div>${fighterHint}`
    + `<section class="aa-imp-props"><header><h4>${esc(loc("Improvised.Props"))}</h4><span class="aa-imp-count">${esc(loc("Improvised.Chosen", { n: c.props.length }))}</span>`
    + `<button type="button" class="aa-imp-clear" data-tooltip="${esc(loc("Improvised.ClearTip"))}"${c.props.length ? "" : " disabled"}><i class="fa-solid fa-eraser" inert></i> ${esc(loc("Improvised.Clear"))}</button></header>`
    + `<p class="aa-imp-chosen"${c.props.length ? "" : " hidden"}>${esc(chosenText(c.props, c.values))}</p>`
    + `<div class="aa-search"><i class="fa-solid fa-magnifying-glass" inert></i><input type="search" name="propSearch" placeholder="${esc(loc("Improvised.SearchPlaceholder"))}" aria-label="${esc(loc("Improvised.Search"))}"></div>`
    + `<div class="aa-imp-list">`
    + `<div class="aa-imp-group is-system"><h5>${esc(loc("Improvised.GroupSystem"))}</h5>${sysRows}</div>`
    + `<div class="aa-imp-group is-module"><h5>${esc(loc("Improvised.GroupModule"))}</h5>${modRows}</div>`
    + `<p class="aa-imp-none" hidden>${esc(loc("Improvised.NoMatch"))}</p>`
    + `</div></section></div>`;
}

/** Lee el formulario (un objeto plano: campo → valor, o lista de valores para «props»). */
export function readImprovisedForm(data = {}) {
  const props = Array.isArray(data.props) ? data.props : data.props ? [data.props] : [];
  const values = {};
  for (const [k, v] of Object.entries(data)) if (k.startsWith("value.")) values[k.slice(6)] = v;
  const on = (v) => v === true || v === "on" || v === "true";
  return normalizeImprovised({ label: data.label, die: data.die, type: data.type, thrown: on(data.thrown), proficient: on(data.proficient), keep: on(data.keep), props, values });
}

/** El formulario de la ventana como objeto plano. */
function formToData(form) {
  const out = { props: [] };
  for (const el of form.elements) {
    if (!el.name || el.name === "propSearch" || el.name === "like") continue;
    if (el.type === "radio") { if (el.checked) out[el.name] = el.value; continue; }
    if (el.type === "checkbox") {
      if (el.name === "props") { if (el.checked) out.props.push(el.value); }
      else out[el.name] = el.checked;
      continue;
    }
    out[el.name] = el.value;
  }
  return out;
}

/**
 * Buscador en el sitio, contador y resumen de elegidas y, al marcar una con valor, foco en su campo. Enter en el
 * buscador no envía el formulario (no ataca sin querer).
 */
export function wireImprovisedDialog(root) {
  const search = root.querySelector('input[name="propSearch"]');
  const rows = [...root.querySelectorAll(".aa-imp-prop")];
  const none = root.querySelector(".aa-imp-none");
  const count = root.querySelector(".aa-imp-count");
  search?.addEventListener("keydown", (ev) => { if (ev.key === "Enter") ev.preventDefault(); });
  search?.addEventListener("input", () => {
    const q = fold(search.value.trim());
    let shown = 0;
    for (const r of rows) { const hit = !q || r.dataset.search.includes(q); r.hidden = !hit; if (hit) shown++; }
    for (const g of root.querySelectorAll(".aa-imp-group")) g.hidden = ![...g.querySelectorAll(".aa-imp-prop")].some(r => !r.hidden);
    if (none) none.hidden = shown > 0;
  });
  const chosen = root.querySelector(".aa-imp-chosen");
  const clear = root.querySelector(".aa-imp-clear");
  const refresh = () => {
    const boxes = [...root.querySelectorAll('input[name="props"]:checked')];
    if (count) count.textContent = loc("Improvised.Chosen", { n: boxes.length });
    if (clear) clear.disabled = !boxes.length;
    if (chosen) {
      const vals = Object.fromEntries(boxes.map(b => [b.value, b.closest(".aa-imp-prop")?.querySelector(".aa-imp-val")?.value?.trim() ?? ""]));
      chosen.textContent = chosenText(boxes.map(b => b.value), vals);
      chosen.hidden = !boxes.length;
    }
  };
  // Atajos: un objeto típico (pone también el nombre) o «se parece a…» (copia el arma; el nombre lo pone el jugador).
  const apply = (c, { label = false } = {}) => {
    if (!c) return;
    const f = (sel) => root.querySelector(sel);
    if (label && c.label && f('input[name="label"]')) f('input[name="label"]').value = c.label;
    const die = f(`input[name="die"][value="${c.die}"]`);
    if (die) die.checked = true;
    const type = f('select[name="type"]');
    if (type && [...type.options].some(o => o.value === c.type)) type.value = c.type;
    if (f('input[name="thrown"]')) f('input[name="thrown"]').checked = Boolean(c.thrown);
    for (const b of root.querySelectorAll('input[name="props"]')) {
      b.checked = c.props.includes(b.value);
      const v = b.closest(".aa-imp-prop")?.querySelector(".aa-imp-val");
      if (v) v.value = b.checked ? String(c.values?.[b.value] ?? "") : "";
    }
    refresh();
  };
  for (const b of root.querySelectorAll(".aa-imp-preset")) {
    b.addEventListener("click", (ev) => { ev.preventDefault(); apply(presetConfig(b.dataset.preset), { label: true }); });
  }
  const like = root.querySelector('input[name="like"]');
  like?.addEventListener("keydown", (ev) => { if (ev.key === "Enter") ev.preventDefault(); });
  like?.addEventListener("change", () => {
    const v = like.value.trim().toLowerCase();
    const opt = [...root.querySelectorAll("#aa-imp-like-list option")].find(o => o.value.toLowerCase() === v);
    if (opt) apply(resembleConfig(opt.dataset.id));
  });
  // «Limpiar»: desmarca todas las propiedades, vacía sus valores y el buscador, y deja el foco en el buscador para
  // elegir de nuevo. El dado, el tipo y las casillas de arriba no se tocan.
  clear?.addEventListener("click", (ev) => {
    ev.preventDefault();
    for (const b of root.querySelectorAll('input[name="props"]:checked')) b.checked = false;
    for (const v of root.querySelectorAll(".aa-imp-val")) v.value = "";
    if (search) { search.value = ""; search.dispatchEvent(new Event("input", { bubbles: true })); search.focus(); }
    refresh();
  });
  root.addEventListener("input", (ev) => { if (ev.target?.classList?.contains("aa-imp-val")) refresh(); });
  root.addEventListener("change", (ev) => {
    const box = ev.target;
    if (box?.name !== "props") return;
    refresh();
    if (box.checked) box.closest(".aa-imp-prop")?.querySelector(".aa-imp-val")?.focus();
  });
}

/**
 * Pide la configuración. Con `attack`, el botón principal es «Atacar»; si no, «Guardar». Devuelve la configuración o
 * null si se cancela.
 */
export async function openImprovisedDialog(actor, item, { attack = true, cfg = null } = {}) {
  const DialogV2 = foundry?.applications?.api?.DialogV2;
  if (!DialogV2) return null;
  const { defaultImprovised } = await import("../improvised.mjs");
  const start = cfg ?? defaultImprovised(actor, item);
  const result = await DialogV2.wait({
    window: { title: loc("Improvised.DialogTitle", { name: actor?.name ?? "" }), icon: "fa-solid fa-chair" },
    position: { width: 520 },
    classes: ["armas-ampliadas", "aa-imp-dialog"],
    content: improvisedDialogHTML(actor, item, start),
    buttons: [
      { action: "ok", label: loc(attack ? "Improvised.AttackBtn" : "Improvised.SaveBtn"), icon: attack ? "fa-solid fa-hand-fist" : "fa-solid fa-floppy-disk", default: true,
        callback: (ev, button) => readImprovisedForm(formToData(button.form)) },
      { action: "cancel", label: loc("Improvised.CancelBtn"), icon: "fa-solid fa-xmark", callback: () => null }
    ],
    render: (ev, dialog) => { const el = dialog?.element ?? ev?.target?.element; if (el) wireImprovisedDialog(el); },
    rejectClose: false
  }).catch(() => null);
  return result && typeof result === "object" ? result : null;
}
