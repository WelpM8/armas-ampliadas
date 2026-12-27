import { MODULE_ID, loc, esc } from "./constants.mjs";
import { PROP, PROP_ICONS } from "./data/properties.mjs";
import { propGroup } from "./prop-origin.mjs";

/**
 * Las propiedades con su icono y su regla al pasar el ratón: en las descripciones, en las tarjetas, en el panel de
 * armas y en la hoja del objeto (las pastillas de la descripción y las casillas de «Detalles»).
 */

const SYS = ["amm", "fin", "hvy", "lgt", "lod", "rch", "spc", "thr", "two", "ver", "ret"];
const hasRule = (key) => !!PROP[key] || key === "hvy" || key === "lod";

/** El nombre de una propiedad, del módulo o del sistema. */
export function propName(key) {
  if (PROP[key]) return loc(`Prop.${key}`);
  if (SYS.includes(key)) return loc(`SysProp.${key}`);
  const sys = globalThis.CONFIG?.DND5E?.itemProperties?.[key]?.label;
  return sys ? game.i18n.localize(sys) : key;
}

/** «Nombre: regla», para el tooltip; vacío si es una propiedad del sistema sin regla propia del módulo. */
export const propTooltip = (key) => hasRule(key) ? `${propName(key)}: ${loc(`PropDesc.${key}`)}` : "";

/** Nombre de un tipo de daño («cortante»). */
export function damageTypeLabel(t) {
  for (const k of [`DamageType.${t}`, `Damage.${t}`]) { const v = loc(k); if (!v.startsWith("AA.")) return v; }
  const sys = CONFIG.DND5E?.damageTypes?.[t]?.label;
  return sys ? game.i18n.localize(sys).toLowerCase() : t;
}

/** Ficha compacta de una propiedad: sólo el icono, con nombre, valor y regla en el tooltip. */
export function propChip(key, value) {
  const v = propValueText(key, value);
  const name = `${propName(key)}${v ? ` (${v})` : ""}`;
  const rule = hasRule(key) ? `: ${loc(`PropDesc.${key}`)}` : "";
  return `<span class="aa-chip" data-aa-prop="${esc(key)}" data-tooltip="${esc(name + rule)}" data-tooltip-direction="UP" aria-label="${esc(name)}">${propIcon(key) || esc(name)}</span>`;
}

/** El `<i>` del icono de una propiedad (o nada si no tiene). */
export const propIcon = (key) => PROP_ICONS[key] ? `<i class="${PROP_ICONS[key]}" inert></i>` : "";

/** El valor entre paréntesis de una propiedad («3d6», «cono 15»…). */
export function propValueText(key, value) {
  if (value === undefined || value === null || value === "" || value === true) return "";
  if (key === "aaScatter" && typeof value === "object") return `${loc(`Scatter.${value.shape}`)} ${value.size}`;
  if (key === "aaCamouflaged") return loc(`Terrain.${value}`);
  if (key === "aaBolstered" && Number.isFinite(Number(value))) return `+${Number(value)}`;
  if (key === "aaLightened" && Number.isFinite(Number(value))) return `-${Number(value)}`;
  if (key === "aaMeleeUse") return game.i18n?.has?.(`AA.MeleeUse.${value}`) ? loc(`MeleeUse.${value}`) : String(value);
  if (key === "aaElemental" || key === "aaExotic" || key === "aaVersatileDamage") return damageTypeLabel(value);
  return String(value);
}

/** Insignia de una propiedad: icono, nombre, valor y la regla en el tooltip. */
export function propBadge(key, value) {
  const v = propValueText(key, value);
  const tip = propTooltip(key);
  return `<span class="aa-prop" data-aa-prop="${esc(key)}"${tip ? ` data-tooltip="${esc(tip)}" data-tooltip-direction="UP"` : ""}>`
    + `${propIcon(key)} ${esc(propName(key))}${v ? ` (${esc(v)})` : ""}</span>`;
}

/** Propiedad del módulo (o «pesada») cuyo nombre es este texto, para reconocer las pastillas de la hoja. */
function keyByName(text) {
  const t = text.trim().toLocaleLowerCase();
  if (!t) return null;
  const names = (k) => [propName(k), game.i18n.localize(CONFIG.DND5E?.itemProperties?.[k]?.label ?? "")];
  return [...Object.keys(PROP), "hvy"].find(k => names(k).some(n => n.toLocaleLowerCase() === t)) ?? null;
}

function decorate(el, key, iconTarget = el) {
  if (!key || el.dataset.aaProp) return;
  el.dataset.aaProp = key;
  const tip = propTooltip(key);
  if (tip && !el.dataset.tooltip) { el.dataset.tooltip = tip; el.dataset.tooltipDirection = "UP"; }
  if (PROP_ICONS[key]) iconTarget.insertAdjacentHTML("afterbegin", `<i class="${PROP_ICONS[key]} aa-prop-icon" inert></i> `);
}

/**
 * Pone icono y tooltip a las propiedades del módulo en una hoja de objeto de dnd5e: las pastillas de la pestaña de
 * descripción (`.pills .pill .label`) y las casillas de la pestaña de detalles (`label.checkbox > dnd5e-checkbox`).
 * Se puede llamar tantas veces como se quiera: cada elemento se marca una vez.
 */
const openPropsPanels = new Set();

function propKeyOfBox(box) {
  const raw = box.getAttribute("name") || box.getAttribute("data-tidy-field") || "";
  return raw.startsWith("system.properties.") ? raw.slice("system.properties.".length) : "";
}

export function decorateProperties(root) {
  if (!root?.querySelectorAll) return;
  for (const box of root.querySelectorAll('dnd5e-checkbox[name^="system.properties."], input[name^="system.properties."], [data-tidy-field^="system.properties."]')) {
    const key = propKeyOfBox(box);
    if (!hasRule(key)) continue;
    const label = box.closest("label");
    if (label) decorate(label, key, label.querySelector("span") ?? label);
  }
  for (const pill of root.querySelectorAll(".pills .pill .label")) decorate(pill, keyByName(pill.textContent));
}

/**
 * Ordena la lista de casillas de propiedades de la ficha del objeto por su origen: arriba las de dnd5e; debajo, en
 * desplegables, las propiedades del módulo, encantamientos (E), materiales, mejoras de la Forja y mods. Un desplegable
 * se abre solo si tiene alguna marcada (y recuerda si lo abriste). Sólo mueve las casillas: el nombre y el valor de cada
 * una no cambian, así que guardar, la Forja y la automatización leen lo mismo.
 * Además, en la hoja estándar, si el objeto tiene una propiedad que su tipo no ofrece, le añade la casilla (marcada) en
 * «Otras»: dnd5e guarda como propiedades sólo las casillas que hay en la ficha, y sin ella se perdería al editar.
 */
const PROP_GROUP_ORDER = ["property", "enchant", "material", "upgrade", "mod", "other"];
const PROP_GROUP_ICONS = { property: "fa-solid fa-tags", enchant: "fa-solid fa-wand-magic-sparkles", material: "fa-solid fa-gem",
  upgrade: "fa-solid fa-hammer", mod: "fa-solid fa-gun", other: "fa-solid fa-circle-question" };

/** Grupo de cada casilla: null = se queda arriba con las de dnd5e. */
export function sheetPropGroup(key) {
  const g = propGroup(key);
  if (g === "property" && !PROP[key]) return null;
  return g;
}

function orphanRow(key) {
  const label = document.createElement("label");
  label.className = "checkbox aa-prop-orphan";
  const cfg = CONFIG.DND5E?.itemProperties?.[key];
  const text = cfg?.label ? game.i18n.localize(cfg.label) : key;
  label.innerHTML = `<dnd5e-checkbox name="system.properties.${esc(key)}" checked></dnd5e-checkbox><span>${esc(text)}</span>`;
  return label;
}

export function groupSheetProperties(app, root, item) {
  if (!root?.querySelectorAll || root.querySelector(".aa-prop-groups")) return;
  const boxes = [...root.querySelectorAll('dnd5e-checkbox[name^="system.properties."], input[name^="system.properties."], [data-tidy-field^="system.properties."]')];
  if (!boxes.length) return;
  const container = (boxes[0].closest("label") ?? boxes[0]).parentElement;
  if (!container) return;
  const source = item?._source?.system?.properties ?? item?.system?.properties ?? [];
  const active = new Set(source);
  const groups = Object.fromEntries(PROP_GROUP_ORDER.map(g => [g, []]));
  const seen = new Set();
  for (const box of boxes) {
    const key = propKeyOfBox(box);
    seen.add(key);
    const g = sheetPropGroup(key);
    if (g) groups[g].push({ key, row: box.closest("label") ?? box, checked: Boolean(box.checked || active.has(key)) });
  }
  // Casillas que faltan (sólo en la hoja estándar, que usa <dnd5e-checkbox>).
  if (boxes[0].tagName === "DND5E-CHECKBOX") {
    for (const key of active) {
      if (seen.has(key) || !key) continue;
      const row = orphanRow(key);
      container.appendChild(row);
      groups.other.push({ key, row, checked: true });
    }
  }
  if (!PROP_GROUP_ORDER.some(g => groups[g].length)) return;

  const wrap = document.createElement("div");
  wrap.className = "aa-prop-groups";
  const panelKey = item?.uuid ?? app?.id ?? "default";
  const typeLabel = item?.type === "equipment" ? "equipment" : item?.type === "consumable" ? "consumable" : "weapon";
  for (const g of PROP_GROUP_ORDER) {
    const rows = groups[g];
    if (!rows.length) continue;
    rows.sort((x, y) => Number(y.checked) - Number(x.checked));
    const n = rows.filter(r => r.checked).length;
    const id = `${panelKey}:${g}`;
    const details = document.createElement("details");
    details.className = `aa-prop-group aa-prop-group-${g}`;
    details.open = n > 0 || openPropsPanels.has(id);
    details.addEventListener("toggle", () => details.open ? openPropsPanels.add(id) : openPropsPanels.delete(id));
    const title = loc(g === "property" ? `Sheet.PropGroup.property_${typeLabel}` : `Sheet.PropGroup.${g}`);
    const count = n ? loc("Sheet.PropGroupActive", { n, total: rows.length }) : String(rows.length);
    const summary = document.createElement("summary");
    summary.innerHTML = `<i class="${PROP_GROUP_ICONS[g]}" inert></i> <span>${esc(title)}</span><span class="aa-prop-group-count">${esc(count)}</span>`;
    summary.dataset.tooltip = loc(`Sheet.PropGroupHint.${g}`);
    const grid = document.createElement("div");
    grid.className = "aa-props-grid";
    for (const { row } of rows) grid.appendChild(row);
    details.append(summary, grid);
    wrap.appendChild(details);
  }
  container.appendChild(wrap);
}

function parseMomentumFormula(raw, item) {
  const txt = String(raw ?? "").trim();
  const m = txt.match(/^(\d+)d(\d+)(?:\s*([+-]\s*.+))?$/i);
  if (m) {
    return {
      number: Number(m[1]),
      denomination: Number(m[2]),
      bonus: (m[3] ?? "").replace(/^\+\s*/, "").trim()
    };
  }
  const base = item?.system?.damage?.base;
  return {
    number: base?.denomination ? (Number(base.number) || 1) + 1 : 2,
    denomination: Number(base?.denomination) || 0,
    bonus: ""
  };
}

function findMomentumCheckbox(root) {
  return root.querySelector(
    'dnd5e-checkbox[name="system.properties.aaMomentum"], ' +
    'input[name="system.properties.aaMomentum"], ' +
    '[data-tidy-field="system.properties.aaMomentum"]'
  );
}

function injectMomentumDamageField(app, root, item) {
  if (!root || item?.type !== "weapon") return;
  if (root.querySelector(".aa-momentum-damage")) return;

  const versatileAnchor = root.querySelector(
    '[name^="system.damage.versatile"], [data-tidy-field^="system.damage.versatile"]'
  )?.closest("fieldset, .form-group, section");
  const baseAnchor = root.querySelector(
    '[name^="system.damage.base"], [data-tidy-field^="system.damage.base"]'
  )?.closest("fieldset, .form-group, section");
  const propAnchor = findMomentumCheckbox(root)?.closest("fieldset, .form-group, section");
  const anchor = versatileAnchor ?? baseAnchor ?? propAnchor;
  if (!anchor) return;

  const hasMom = !!item.system?.properties?.has?.("aaMomentum");
  const rawVal = item.flags?.[MODULE_ID]?.props?.aaMomentum ?? "";
  const parsed = parseMomentumFormula(rawVal, item);
  const diceOpts = ["", 4, 6, 8, 10, 12, 20].map((d) => {
    const label = d ? `d${d}` : "—";
    const sel = Number(parsed.denomination) === Number(d) ? " selected" : "";
    return `<option value="${d}"${sel}>${label}</option>`;
  }).join("");

  const isFieldset = anchor.tagName === "FIELDSET";
  const box = document.createElement(isFieldset ? "fieldset" : "div");
  box.className = isFieldset ? "aa-momentum-damage card" : "form-group aa-momentum-damage";
  box.hidden = !hasMom;
  box.style.display = hasMom ? "" : "none";

  const fieldsHtml = `
    <div class="form-group">
      <label>${esc(loc("Momentum.Label"))}</label>
      <div class="form-fields">
        <input type="number" class="aa-mom-num" min="1" step="1" value="${esc(parsed.number || "")}" placeholder="${esc(loc("Momentum.Number"))}" ${app.isEditable === false ? "disabled" : ""} />
        <select class="aa-mom-die" ${app.isEditable === false ? "disabled" : ""}>${diceOpts}</select>
        <input type="text" class="aa-mom-bonus" value="${esc(parsed.bonus)}" placeholder="${esc(loc("Momentum.Bonus"))}" ${app.isEditable === false ? "disabled" : ""} />
      </div>
      <p class="hint">${esc(loc("Momentum.Hint"))}</p>
    </div>`;

  if (isFieldset) {
    box.innerHTML = `<legend>${esc(loc("Prop.aaMomentum"))}</legend>${fieldsHtml}`;
  } else {
    box.innerHTML = `
      <label>${esc(loc("Momentum.Label"))}</label>
      <div class="form-fields">
        <input type="number" class="aa-mom-num" min="1" step="1" value="${esc(parsed.number || "")}" placeholder="${esc(loc("Momentum.Number"))}" ${app.isEditable === false ? "disabled" : ""} />
        <select class="aa-mom-die" ${app.isEditable === false ? "disabled" : ""}>${diceOpts}</select>
        <input type="text" class="aa-mom-bonus" value="${esc(parsed.bonus)}" placeholder="${esc(loc("Momentum.Bonus"))}" ${app.isEditable === false ? "disabled" : ""} />
      </div>
      <p class="hint">${esc(loc("Momentum.Hint"))}</p>`;
  }

  anchor.insertAdjacentElement("afterend", box);

  const numEl = box.querySelector(".aa-mom-num");
  const dieEl = box.querySelector(".aa-mom-die");
  const bonusEl = box.querySelector(".aa-mom-bonus");

  const saveMomentum = async () => {
    if (app.isEditable === false) return;
    const n = Math.max(1, Number(numEl.value) || 1);
    const d = Number(dieEl.value) || 0;
    const b = String(bonusEl.value ?? "").trim();
    if (!d) {
      await item.unsetFlag(MODULE_ID, "props.aaMomentum");
      return;
    }
    const bonusPart = b ? (b.startsWith("+") || b.startsWith("-") ? ` ${b}` : ` + ${b}`) : "";
    await item.setFlag(MODULE_ID, "props.aaMomentum", `${n}d${d}${bonusPart}`);
  };

  numEl?.addEventListener("change", saveMomentum);
  dieEl?.addEventListener("change", saveMomentum);
  bonusEl?.addEventListener("change", saveMomentum);

  const momCheckbox = findMomentumCheckbox(root);
  momCheckbox?.addEventListener("change", async (ev) => {
    const checked = Boolean(ev.currentTarget?.checked);
    box.hidden = !checked;
    box.style.display = checked ? "" : "none";
    if (checked && !item.flags?.[MODULE_ID]?.props?.aaMomentum && dieEl?.value) {
      await saveMomentum();
    }
  });
}

function handleItemSheetRender(app, html) {
  const item = app?.document ?? app?.item;
  if (!item || item.documentName !== "Item") return;
  const root = html instanceof HTMLElement ? html : html?.[0] ?? app?.element;
  if (!root || !root.querySelectorAll) return;

  const run = () => {
    if (item.type === "weapon" || item.type === "equipment" || item.type === "consumable") {
      decorateProperties(root);
      groupSheetProperties(app, root, item);
      injectMomentumDamageField(app, root, item);
    }
  };
  run();

  // Tidy5e (Svelte) puede renderizar pestañas de Detalles de forma diferida al cambiar de tab
  if (!root.dataset.aaObserverAttached) {
    root.dataset.aaObserverAttached = "1";
    const obs = new MutationObserver(() => {
      const needMom = item.type === "weapon" && !root.querySelector(".aa-momentum-damage");
      const needProps = !root.querySelector(".aa-prop-groups") && root.querySelector('[name^="system.properties."], [data-tidy-field^="system.properties."]');
      if (needMom || needProps) run();
    });
    obs.observe(root, { childList: true, subtree: true });
  }
}

export function registerBadges() {
  Hooks.on("renderItemSheet5e", handleItemSheetRender);
  Hooks.on("renderApplicationV2", handleItemSheetRender);
  Hooks.on("tidy5e-sheet.renderItemSheet", handleItemSheetRender);
}
