/** Ventana de las pociones de maná: qué espacios de conjuro gastados se recuperan con lo que ha salido en los dados. */
import { esc, loc } from "../constants.mjs";
import { manaPick, manaSlots } from "../data/mana.mjs";

/** Una fila por nivel, con una casilla por espacio gastado (los que quedan salen llenos y fijos). */
export function manaDialogHTML(slots, total) {
  const best = manaPick(slots, total);
  const row = (s) => {
    const label = loc(s.key === "pact" ? "Mana.Pact" : "Mana.Level", { n: s.level });
    const boxes = Array.from({ length: s.spent }, (_, i) => `<label class="aa-mana-slot" data-tooltip="${esc(loc("Mana.SlotTip", { n: s.level }))}"><input type="checkbox" name="slot" value="${esc(s.key)}" data-level="${s.level}" aria-label="${esc(`${label} (${i + 1})`)}"${i < (best[s.key] ?? 0) ? " checked" : ""}><span></span></label>`).join("");
    const full = Array.from({ length: s.left }, () => `<span class="aa-mana-full" inert></span>`).join("");
    return `<div class="aa-mana-row"><strong>${esc(label)}</strong><div class="aa-mana-slots">${full}${boxes}</div><small>${esc(loc("Mana.Cost", { n: s.level }))}</small></div>`;
  };
  return `<div class="aa-dialog-body aa-mana"><p>${esc(loc("Mana.Ask", { n: total }))}</p><div class="aa-mana-list">${slots.map(row).join("")}</div>`
    + `<p class="aa-mana-left" role="status"></p></div>`;
}

/** Lleva la cuenta: lo que ya no cabe se apaga. */
export function wireManaDialog(root, total) {
  const boxes = [...root.querySelectorAll('input[name="slot"]')], out = root.querySelector(".aa-mana-left");
  const refresh = () => {
    const left = total - boxes.filter(b => b.checked).reduce((n, b) => n + Number(b.dataset.level), 0);
    for (const b of boxes) b.disabled = !b.checked && Number(b.dataset.level) > left;
    if (out) out.textContent = loc(left ? "Mana.Left" : "Mana.NoneLeft", { n: left });
  };
  for (const b of boxes) b.addEventListener("change", refresh);
  refresh();
}

/** Pregunta qué espacios vuelven. Devuelve { spell3: 1, … }, o null si se cierra sin elegir. */
export async function openManaDialog(actor, item, total) {
  const slots = manaSlots(actor), DialogV2 = foundry.applications?.api?.DialogV2;
  if (!slots.length || !DialogV2?.wait) return null;
  const picked = await DialogV2.wait({
    window: { title: loc("Mana.Title", { name: item.name }), icon: "fa-solid fa-droplet" },
    position: { width: 420 },
    classes: ["armas-ampliadas", "aa-mana-dialog"],
    content: manaDialogHTML(slots, total),
    buttons: [{ action: "ok", label: loc("Mana.Ok"), icon: "fa-solid fa-wand-sparkles", default: true,
      callback: (_ev, button) => [...button.form.querySelectorAll('input[name="slot"]:checked')].reduce((o, b) => ({ ...o, [b.value]: (o[b.value] ?? 0) + 1 }), {}) },
    { action: "later", label: loc("Mana.Later"), icon: "fa-solid fa-clock", callback: () => null }],
    render: (ev, dialog) => { const el = dialog?.element ?? ev?.target?.element; if (el) wireManaDialog(el, total); },
    rejectClose: false
  }).catch(() => null);
  return picked && typeof picked === "object" ? picked : null;
}
