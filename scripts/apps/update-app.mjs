/**
 * Ventana «Actualizar armas de las fichas»: lista, por personaje, las armas, armaduras, escudos y munición que tienen
 * versión ampliada, con lo que cambia en reglas, y actualiza lo que se marque (conservando lo mágico).
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { applyUpdate, diffParts, newName, planUpdate } from "../match.mjs";
import { propIcon } from "../badges.mjs";
import { refreshImportedItems } from "../migrate.mjs";
import { refreshHerbalItems } from "../herbolario/refresh.mjs";
import { placePacks, syncPacks } from "../packs.mjs";
import { openDiagnostics } from "./diagnostics-app.mjs";

import { wbPlaque, wbHeading, wbReplace } from "./workbench.mjs";
const { ApplicationV2 } = foundry.applications.api;
const playerOwned = (a) => a.hasPlayerOwner ?? Object.entries(a.ownership ?? {}).some(([id, lvl]) => lvl >= 3 && game.users.get(id) && !game.users.get(id).isGM);

export class UpdateApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-update",
    classes: ["armas-ampliadas", "aa-update-app", "aa-wb-app"],
    tag: "form",
    window: { title: "AA.Update.Title", icon: "fa-solid fa-hammer", resizable: true },
    position: { width: 720, height: 680 },
    actions: {
      selectAll: function () {
        for (const i of this.element?.querySelectorAll?.("input[data-item], input[data-all]") ?? []) { i.checked = true; i.indeterminate = false; }
        this.#count();
      },
      selectPCs: function () {
        for (const fs of this.element?.querySelectorAll?.("fieldset[data-pc]") ?? []) {
          const isPc = fs.dataset.pc === "1";
          for (const i of fs.querySelectorAll("input[data-item], input[data-all]")) { i.checked = isPc; i.indeterminate = false; }
        }
        this.#count();
      },
      clearAll: function () {
        for (const i of this.element?.querySelectorAll?.("input[data-item], input[data-all]") ?? []) { i.checked = false; i.indeterminate = false; }
        this.#count();
      },
      update: async function () {
        const pick = {};
        for (const i of this.element?.querySelectorAll?.("input[data-item]:checked") ?? []) (pick[i.dataset.actor] ??= []).push(i.dataset.item);
        const n = await this.apply(pick);
        ui.notifications.info(loc("Update.Done", { n }));
        this.render();
      },
      refreshImported: async function () {
        const res = await refreshImportedItems({ dryRun: false });
        ui.notifications?.info?.(loc("Update.RefreshDone", res));
        this.render();
      },
      refreshHerbs: async function () {
        const res = await refreshHerbalItems({ dryRun: false });
        ui.notifications?.info?.(loc("Update.RefreshHerbsDone", res));
        this.render();
      },
      tests: function () { openDiagnostics(); },
      syncPacks: async function () {
        const res = await syncPacks({ force: true });
        await placePacks();
        const updated = Object.values(res).filter(v => v === "updated").length;
        ui.notifications?.info?.(loc("Update.SyncPacksDone", { updated }));
        this.render();
      }
    }
  };

  get title() { return loc("Update.Title"); }

  /** Personajes con algo que actualizar (primero los de jugadores). */
  plans() {
    return game.actors.filter(a => ["character", "npc"].includes(a.type))
      .map(actor => ({ actor, plan: planUpdate(actor) }))
      .filter(x => x.plan.length)
      .sort((a, b) => Number(playerOwned(b.actor)) - Number(playerOwned(a.actor)) || a.actor.name.localeCompare(b.actor.name));
  }

  async _renderHTML() {
    const rows = this.plans();
    const plaque = wbPlaque({ title: loc("Update.Title"), sub: `<span>${esc(loc("Update.PlaqueSub"))}</span>`, emblem: "\\f6e3" });
    if (!rows.length) return `<div class="aa-wb">${plaque}<div class="aa-wb-empty is-tall"><i class="fa-solid fa-circle-check" inert></i><p>${esc(loc("Update.Nothing"))}</p><div class="aa-wb-acts"><button type="button" class="wb-btn" data-action="refreshImported" data-tooltip="${esc(loc("Update.RefreshTip"))}"><i class="fa-solid fa-rotate" inert></i> ${esc(loc("Update.RefreshBtn"))}</button><button type="button" class="wb-btn" data-action="refreshHerbs" data-tooltip="${esc(loc("Update.RefreshHerbsTip"))}"><i class="fa-solid fa-seedling" inert></i> ${esc(loc("Update.RefreshHerbsBtn"))}</button><button type="button" data-action="syncPacks" data-tooltip="${esc(loc("Update.SyncPacksTip"))}"><i class="fa-solid fa-boxes-packing" inert></i> ${esc(loc("Update.SyncPacksBtn"))}</button><button type="button" class="wb-btn" data-action="tests" data-tooltip="${esc(loc("Update.TestsTip"))}"><i class="fa-solid fa-stethoscope" inert></i> ${esc(loc("Update.TestsBtn"))}</button></div>`;
    const part = (p) => `<span class="aa-diff-part${p.text.startsWith("−") ? " aa-lose" : p.text.startsWith("+") ? " aa-gain" : ""}">${p.prop ? `${propIcon(p.prop)} ` : ""}${esc(p.text)}</span>`;
    const allItems = rows.flatMap(r => r.plan);
    const weaponsN = allItems.filter(p => p.item.type === "weapon").length;
    const armorsN = allItems.filter(p => p.item.type === "equipment").length;
    const ammoN = allItems.filter(p => p.item.type === "consumable").length;
    const summaryBar = `<div class="aa-wb-chips aa-update-select">`
      + `<button type="button" class="aa-wb-chip" data-action="selectAll">${esc(loc("Update.SelectAll"))}</button>`
      + `<button type="button" class="aa-wb-chip" data-action="selectPCs">${esc(loc("Update.SelectPCs"))}</button>`
      + `<button type="button" class="aa-wb-chip" data-action="clearAll">${esc(loc("Update.ClearAll"))}</button>`
      + `</div>`;
    const row = (actor, on) => ({ item, entry }) => {
      const mag = Number(item.system?.magicalBonus) || Number(item.flags?.[MODULE_ID]?.attackOnlyBonus) || 0;
      const magPill = mag > 0 ? ` <span class="aa-forge-pill">${esc(loc("Update.MagicPreserved", { bonus: mag }))}</span>` : "";
      return `<li class="aa-update-row"><label>`
        + `<input type="checkbox" data-actor="${actor.id}" data-item="${item.id}"${on ? " checked" : ""}>`
        + `<img src="${esc(item.img ?? "")}" alt="" width="28" height="28">`
        + `<span class="aa-update-names">${esc(item.name)} <span class="aa-arrow">→</span> <strong>${esc(newName(item, entry))}</strong>${magPill}</span></label>`
        + `<div class="aa-diff">${diffParts(item, entry).map(part).join(" · ")}</div></li>`;
    };
    return `<div class="aa-wb">${plaque}<div class="aa-wb-body is-single"><main class="aa-wb-main"><div class="aa-wb-panel">${wbHeading("fa-solid fa-arrows-rotate", loc("Update.Summary", { actors: rows.length, items: allItems.length, weapons: weaponsN, armors: armorsN, ammo: ammoN }))}<p class="aa-hint">${esc(loc("Update.Hint"))}</p>${summaryBar}`
      + rows.map(({ actor, plan }) => {
        const on = playerOwned(actor);
        return `<fieldset class="aa-update-actor" data-pc="${on ? "1" : "0"}"><legend><label><input type="checkbox" data-actor="${actor.id}" data-all${on ? " checked" : ""}> `
          + `<img src="${esc(actor.img ?? "")}" alt="" width="20" height="20"> ${esc(actor.name)} (${plan.length})</label></legend>`
          + `<ul class="aa-update-list">${plan.map(row(actor, on)).join("")}</ul></fieldset>`;
      }).join("")
      + `</div></main></div><footer class="aa-wb-foot aa-update-footer"><div class="aa-wb-foot-info"><strong class="aa-update-count"></strong><span>${esc(loc("Update.FootHint"))}</span></div><span class="aa-wb-spacer"></span><button type="button" class="wb-btn is-big" data-action="refreshImported" data-tooltip="${esc(loc("Update.RefreshTip"))}"><i class="fa-solid fa-rotate" inert></i> ${esc(loc("Update.RefreshBtn"))}</button><button type="button" class="wb-btn is-big" data-action="refreshHerbs" data-tooltip="${esc(loc("Update.RefreshHerbsTip"))}"><i class="fa-solid fa-seedling" inert></i> ${esc(loc("Update.RefreshHerbsBtn"))}</button><button type="button" class="wb-btn is-big" data-action="syncPacks" data-tooltip="${esc(loc("Update.SyncPacksTip"))}"><i class="fa-solid fa-boxes-packing" inert></i> ${esc(loc("Update.SyncPacksBtn"))}</button><button type="button" class="wb-btn is-big" data-action="tests" data-tooltip="${esc(loc("Update.TestsTip"))}"><i class="fa-solid fa-stethoscope" inert></i> ${esc(loc("Update.TestsBtn"))}</button><button type="button" class="wb-btn is-primary is-big aa-forge-cta" data-action="update"><i class="fa-solid fa-hammer" inert></i> ${esc(loc("Update.Button"))}</button></footer></div>`;
  }

  _replaceHTML(result, content) { wbReplace(content, result); }

  #count() {
    const n = this.element?.querySelectorAll?.("input[data-item]:checked")?.length ?? 0;
    const el = this.element?.querySelector?.(".aa-update-count");
    if (el) el.textContent = loc("Update.Count", { n });
    const btn = this.element?.querySelector?.('[data-action="update"]');
    if (btn) btn.disabled = n === 0;
  }

  /** El elemento exterior se conserva entre renders: la escucha se engancha una vez. */
  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    const root = this.element;
    root?.addEventListener?.("change", (ev) => {
      const t = ev.target;
      if (t?.dataset?.all !== undefined) for (const i of root.querySelectorAll(`input[data-item][data-actor="${t.dataset.actor}"]`)) i.checked = t.checked;
      else if (t?.dataset?.item) {
        const all = root.querySelector(`input[data-all][data-actor="${t.dataset.actor}"]`), mine = [...root.querySelectorAll(`input[data-item][data-actor="${t.dataset.actor}"]`)];
        if (all) { all.checked = mine.every(i => i.checked); all.indeterminate = !all.checked && mine.some(i => i.checked); }
      }
      this.#count();
    });
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    this.#count();
  }

  /**
   * Actualiza lo elegido.
   * @param {string[]|Record<string, string[]>} pick  Ids de personaje (todo lo suyo) o, por personaje, los ids de los objetos.
   * @returns {Promise<number>}
   */
  async apply(pick) {
    const sel = Array.isArray(pick) ? Object.fromEntries(pick.map(id => [id, null])) : (pick ?? {});
    let n = 0;
    for (const [id, items] of Object.entries(sel)) {
      const actor = game.actors.get(id);
      if (!actor) continue;
      const plan = planUpdate(actor).filter(p => !items || items.includes(p.item.id));
      n += await applyUpdate(actor, plan);
    }
    return n;
  }
}

export function registerUpdateMenu() {
  game.settings.registerMenu(MODULE_ID, "update", { name: "AA.Update.Title", label: "AA.Update.Open", hint: "AA.Update.MenuHint", icon: "fa-solid fa-hammer", type: UpdateApp, restricted: true });
}
