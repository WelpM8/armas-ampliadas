/**
 * Ventana «Pruebas del módulo» (2.7.9): ejecuta las pruebas de diagnostics.mjs dentro del mundo y muestra el resultado
 * por grupos, con un informe para copiar. Solo para el DJ (crea y borra un personaje temporal).
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { DIAG_GROUPS, diagnosticsReport, runDiagnostics } from "../diagnostics.mjs";
import { wbPlaque, wbReplace } from "./workbench.mjs";

const { ApplicationV2 } = foundry.applications.api;
const ICON = { pass: "fa-solid fa-circle-check", fail: "fa-solid fa-circle-xmark", warn: "fa-solid fa-triangle-exclamation", skip: "fa-solid fa-circle-minus" };

export class DiagnosticsApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "armas-ampliadas-diagnostics",
    classes: ["armas-ampliadas", "aa-diag-app", "aa-wb-app"],
    window: { title: "AA.Diag.Title", icon: "fa-solid fa-stethoscope", resizable: true },
    position: { width: 640, height: 620 },
    actions: {
      run: async function () {
        if (!game.user?.isGM) return ui.notifications?.warn?.(loc("Diag.GmOnly"));
        this.running = true;
        this.results = null;
        await this.render();
        try {
          let last = 0;
          this.results = await runDiagnostics({
            onProgress: (n, label) => {
              const now = Date.now();
              if (now - last < 120) return;
              last = now;
              const el = this.element?.querySelector?.(".aa-diag-progress");
              if (el) el.textContent = label ? loc("Diag.ProgressItem", { n, label }) : loc("Diag.ProgressN", { n });
            }
          });
        } finally {
          this.running = false;
          await this.render();
        }
        const failed = this.results?.filter(r => r.status === "fail").length ?? 0;
        ui.notifications?.[failed ? "warn" : "info"]?.(failed ? loc("Diag.DoneFail", { n: failed }) : loc("Diag.DoneOk"));
      },
      copy: async function () {
        if (!this.results) return;
        const text = diagnosticsReport(this.results);
        try {
          if (game.clipboard?.copyPlainText) await game.clipboard.copyPlainText(text);
          else await navigator.clipboard.writeText(text);
          ui.notifications?.info?.(loc("Diag.Copied"));
        } catch {
          ui.notifications?.warn?.(loc("Diag.CopyFailed"));
        }
      }
    }
  };

  get title() { return loc("Diag.Title"); }

  async _renderHTML() {
    const plaque = wbPlaque({ title: loc("Diag.Title"), sub: `<span>${esc(loc("Diag.PlaqueSub"))}</span>`, emblem: "\\f0f1" });
    const results = this.results;
    let body;
    if (this.running) {
      body = `<div class="aa-wb-empty is-tall"><i class="fa-solid fa-spinner fa-spin" inert></i><p>${esc(loc("Diag.Running"))}</p><p class="aa-diag-progress" aria-live="polite"></p></div>`;
    } else if (!results) {
      body = `<div class="aa-wb-empty is-tall"><i class="fa-solid fa-stethoscope" inert></i><p>${esc(loc("Diag.Intro"))}</p></div>`;
    } else {
      body = `<div class="aa-diag-list">${DIAG_GROUPS.map(g => {
        const rows = results.filter(r => r.group === g);
        if (!rows.length) return "";
        return `<section class="aa-diag-group"><h3>${esc(loc(`Diag.Group.${g}`))}</h3>${rows.map(r => `<div class="aa-diag-row is-${esc(r.status)}"><i class="${ICON[r.status] ?? ICON.skip}" inert></i><div><strong>${esc(loc(`Diag.Check.${r.key}`))}</strong>${r.detail ? `<span>${esc(r.detail)}</span>` : ""}</div></div>`).join("")}</section>`;
      }).join("")}</div>`;
    }
    const count = (s) => results?.filter(r => r.status === s).length ?? 0;
    const summary = results ? loc("Diag.Summary", { pass: count("pass"), fail: count("fail"), warn: count("warn") }) : loc("Diag.FootHint");
    const foot = `<footer class="aa-wb-foot"><div class="aa-wb-foot-info"><span>${esc(summary)}</span></div><span class="aa-wb-spacer"></span>`
      + (results ? `<button type="button" class="wb-btn is-big" data-action="copy"><i class="fa-solid fa-copy" inert></i> ${esc(loc("Diag.CopyBtn"))}</button>` : "")
      + `<button type="button" class="wb-btn is-primary is-big" data-action="run"${this.running ? " disabled" : ""}><i class="fa-solid fa-play" inert></i> ${esc(loc(results ? "Diag.RunAgain" : "Diag.RunBtn"))}</button></footer>`;
    return `<div class="aa-wb">${plaque}<div class="aa-wb-body is-single"><main class="aa-wb-main"><div class="aa-wb-panel">${body}</div></main></div>${foot}</div>`;
  }

  _replaceHTML(result, content) { wbReplace(content, result); }
}

export const openDiagnostics = () => new DiagnosticsApp().render({ force: true });

export function registerDiagnosticsMenu() {
  game.settings.registerMenu(MODULE_ID, "diagnostics", { name: "AA.Diag.Title", label: "AA.Diag.Open", hint: "AA.Diag.MenuHint", icon: "fa-solid fa-stethoscope", type: DiagnosticsApp, restricted: true });
}
