/**
 * Encargos a PNJ: cuando un mercader con «Encargo con plazo» mejora un objeto, el servicio se aplica y se cobra como
 * siempre, pero el objeto se queda en el taller (sale de la ficha) hasta que se cumple el plazo en el calendario del
 * mundo. Entonces el DJ activo lo devuelve solo. El DJ puede entregarlo antes («Entregar ya») o cancelarlo (vuelve el
 * objeto original y el oro pagado).
 *
 * Los encargos viven en `flags.armas-ampliadas.commissions` del personaje: los escribe su dueño al encargar (sin
 * permisos de DJ) y el DJ al entregar o cancelar.
 */
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { cardButton, chatCard } from "./chat-card.mjs";
import { addGold } from "./money.mjs";
import { isAuthority } from "./socket.mjs";

/** Servicios que se convierten en encargo con un PNJ en modo plazo. */
export const COMMISSION_KINDS = Object.freeze(["upgrade", "enchant", "arcane", "nybor", "runestone", "material"]);
const FLAG = "commissions";
const DAY = 86400;
/** Un taller avanza unas 100 po de trabajo al día (Encantar, Runas y Materiales no traen plazo propio). */
const GP_PER_DAY = 100;

const clone = (o) => (globalThis.foundry?.utils?.deepClone ?? structuredClone)(o);
const newId = () => globalThis.foundry?.utils?.randomID?.() ?? Math.random().toString(36).slice(2, 18);
const now = () => Number(globalThis.game?.time?.worldTime) || 0;

/** Días que tarda el servicio (con decimales: horas). */
export function commissionDays(kind, plan = {}, item = null) {
  if (kind === "upgrade") {
    const t = String(plan?.def?.time ?? "");
    const d = t.match(/^(\d+(?:\.\d+)?)d$/);
    if (d) return Number(d[1]);
    if (t === "1hUnit") return Math.max(1, Number(item?.system?.quantity) || 1) / 24;
    return 1;
  }
  if (kind === "nybor" || kind === "arcane") return Math.max(1, Number(plan?.days) || 1);
  const cost = Number(plan?.rawCost ?? plan?.cost) || 0;
  return Math.min(30, Math.max(1, Math.ceil(cost / GP_PER_DAY)));
}

/** ¿Este PNJ trabaja por encargo con plazo? (Sin PNJ —la Forja del propio jugador— siempre es al momento.) */
export const isTimedMerchant = (merchant) => !!merchant && merchant.workMode !== "instant";

/** «10 días», «1 día», «3 días 23 h», «5 h». */
export function durationLabel(seconds) {
  const s = Math.max(0, Math.round(seconds));
  let days = Math.floor(s / DAY), hours = Math.ceil((s - days * DAY) / 3600);
  if (hours >= 24) { days += 1; hours = 0; }
  const d = days === 1 ? loc("Commission.Day") : loc("Commission.Days", { n: days });
  if (days && hours) return `${d} ${loc("Commission.Hours", { n: hours })}`;
  if (days) return d;
  return loc("Commission.Hours", { n: Math.max(1, hours) });
}

/** Lo que falta para que esté listo, o «Lista». */
export function timeLeftLabel(c, at = now()) {
  const left = (Number(c?.readyAt) || 0) - at;
  return left <= 0 ? loc("Commission.ReadyNow") : durationLabel(left);
}

/** Los encargos de un personaje. */
export const commissionsOf = (actor) => {
  const list = actor?.flags?.[MODULE_ID]?.[FLAG];
  return Array.isArray(list) ? list : [];
};

/** Todos los encargos del mundo: `[{ actor, c }]`, los más próximos primero. */
export function allCommissions() {
  const actors = globalThis.game?.actors?.contents ?? [...(globalThis.game?.actors ?? [])];
  return actors.flatMap(actor => commissionsOf(actor).map(c => ({ actor, c }))).sort((a, b) => a.c.readyAt - b.c.readyAt);
}

const saveList = (actor, list) => actor.setFlag(MODULE_ID, FLAG, list);

/** Tarjeta de chat de un encargo (con los botones del DJ si sigue abierto). */
async function card(actor, c, body, { open = false } = {}) {
  if (!globalThis.ChatMessage?.create) return null;
  const buttons = open ? [
    { action: "aa-commission-deliver", label: loc("Commission.Deliver"), icon: "fa-solid fa-hand-holding", data: { actor: actor.uuid, id: c.id } },
    { action: "aa-commission-cancel", label: loc("Commission.Cancel"), icon: "fa-solid fa-rotate-left", data: { actor: actor.uuid, id: c.id } }
  ] : [];
  const content = chatCard({ img: c.img, icon: "fa-solid fa-hammer", title: loc("Commission.Title"), subtitle: c.merchantName, body })
    .replace(/<\/div>$/, buttons.length ? `<div class="card-buttons aa-card-buttons aa-gm-only">${buttons.map(cardButton).join("")}</div></div>` : "</div>");
  return ChatMessage.create({ speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor.name }, content, flags: { [MODULE_ID]: { commission: c.id } } });
}

/**
 * Deja el objeto en el taller. `before` es `item.toObject()` antes del servicio; `item` ya lleva el servicio hecho y
 * pagado. El encargo se guarda antes de quitar el objeto de la ficha (si algo falla, nunca se pierde).
 */
export async function placeCommission(actor, { before, item, merchant, kind, service = "", days = 1, paidGp = 0, materials = [] }) {
  if (!actor || !item) throw new Error(loc("Commission.Err.noItem"));
  const at = now();
  const result = clone(item.toObject?.() ?? item);
  result._id ??= item.id;
  const original = clone(before ?? result);
  original._id ??= item.id;
  // El servicio separó un lote de un montón (munición encantada): el encargo es sólo ese lote, y al cancelar
  // vuelve a su montón si sigue en la ficha.
  const split = !!before?._id && before._id !== item.id;
  if (split) {
    original.system ??= {};
    original.system.quantity = Number(result.system?.quantity) || 1;
  }
  const c = {
    id: newId(), kind, service: String(service ?? ""),
    merchantId: merchant?.id ?? "", merchantName: merchant?.name ?? loc("Merchant.DefaultName"),
    itemName: result.name, img: result.img ?? item.img ?? "",
    original, result, paidGp: Math.max(0, Number(paidGp) || 0), materials: [...(materials ?? [])].filter(Boolean),
    placedAt: at, readyAt: at + Math.round(Math.max(0, Number(days) || 0) * DAY),
    ...(split ? { mergeInto: before._id } : {})
  };
  await saveList(actor, [...commissionsOf(actor), c]);
  await actor.deleteEmbeddedDocuments("Item", [item.id]);
  await card(actor, c, `<p>${esc(loc("Commission.Placed", { actor: actor.name, item: original.name ?? result.name, merchant: c.merchantName, service: c.service, time: timeLeftLabel(c, at) }))}</p>`, { open: true });
  return c;
}

/** Vuelve a poner en la ficha unos datos de objeto: con su id de antes, sin equipar y fuera de un contenedor perdido. */
async function restore(actor, data) {
  const d = clone(data);
  d.system ??= {};
  d.system.equipped = false;
  if (d.system.container && !actor.items?.get?.(d.system.container)) d.system.container = null;
  const keepId = !!d._id && !actor.items?.get?.(d._id);
  if (!keepId) delete d._id;
  const [made] = await actor.createEmbeddedDocuments("Item", [d], { keepId });
  return made ?? null;
}

async function take(actor, id) {
  const list = commissionsOf(actor);
  const c = list.find(x => x.id === id);
  if (!c) return null;
  await saveList(actor, list.filter(x => x.id !== id));
  return c;
}

/** Entrega un encargo (cumplido, o antes con `early`). */
export async function deliverCommission(actor, id, { early = false } = {}) {
  const c = commissionsOf(actor).find(x => x.id === id);
  if (!c) return null;
  const made = await restore(actor, c.result);
  await take(actor, id);
  const key = early ? "Commission.ReadyEarly" : "Commission.Ready";
  await card(actor, c, `<p>${esc(loc(key, { item: made?.name ?? c.itemName, merchant: c.merchantName, actor: actor.name }))}</p>`);
  return made;
}

/** Cancela: vuelve el objeto como estaba y el oro pagado; los materiales gastados se nombran en la tarjeta. */
export async function cancelCommission(actor, id) {
  const c = commissionsOf(actor).find(x => x.id === id);
  if (!c) return null;
  const stack = c.mergeInto ? actor.items?.get?.(c.mergeInto) : null;
  let made;
  if (stack) {
    await stack.update({ "system.quantity": (Number(stack.system?.quantity) || 0) + (Number(c.original.system?.quantity) || 0) });
    made = stack;
  } else made = await restore(actor, c.original);
  if (c.paidGp > 0) await addGold(actor, c.paidGp);
  await take(actor, id);
  const lines = [loc(c.paidGp > 0 ? "Commission.Cancelled" : "Commission.CancelledFree", { item: made?.name ?? c.itemName, actor: actor.name, gp: c.paidGp.toLocaleString(globalThis.game?.i18n?.lang ?? "es") })];
  if (c.materials.length) lines.push(loc("Commission.MaterialsNotReturned", { list: c.materials.join(", ") }));
  await card(actor, c, lines.map(l => `<p>${esc(l)}</p>`).join(""));
  return made;
}

let delivering = null;
/** El DJ activo entrega todo lo vencido. @returns {Promise<number>} cuántos */
export async function deliverDue(worldTime = now()) {
  if (!isAuthority()) return 0;
  if (delivering) await delivering.catch(() => {});
  delivering = (async () => {
    let n = 0;
    for (const { actor, c } of allCommissions()) {
      if (c.readyAt > worldTime) continue;
      try { if (await deliverCommission(actor, c.id)) n++; }
      catch (err) { console.error(`${MODULE_ID} | encargo ${c.id}`, err); }
    }
    return n;
  })();
  try { return await delivering; } finally { delivering = null; }
}

/** Nota de la vista previa: «Encargo: lista en 10 días» (o nada si el PNJ trabaja al momento). */
export function commissionPreviewNote(kind, plan, merchant, item = null) {
  if (!isTimedMerchant(merchant) || !COMMISSION_KINDS.includes(kind)) return "";
  return loc("Commission.PreviewNote", { time: durationLabel(commissionDays(kind, plan, item) * DAY) });
}

/** Lista de encargos (Forja del PNJ y Creador de mercaderes). Los botones, sólo para el DJ. */
export function commissionsPanelHTML(entries = [], { gm = false, now: at = now(), showActor = false } = {}) {
  if (!entries.length) return "";
  const rows = entries.map(({ actor, c }) => {
    const ready = c.readyAt <= at;
    const who = showActor ? `<span class="aa-forge-pill">${esc(actor.name)}</span> ` : "";
    const btns = gm ? `<span class="aa-commission-acts">
        <button type="button" data-action="commissionDeliver" data-actor-id="${esc(actor.id)}" data-commission="${esc(c.id)}" data-tooltip="${esc(loc("Commission.Deliver"))}"><i class="fa-solid fa-hand-holding" inert></i> ${esc(loc("Commission.DeliverShort"))}</button>
        <button type="button" data-action="commissionCancel" data-actor-id="${esc(actor.id)}" data-commission="${esc(c.id)}" data-tooltip="${esc(loc("Commission.Cancel"))}" aria-label="${esc(loc("Commission.Cancel"))}"><i class="fa-solid fa-rotate-left" inert></i></button>
      </span>` : "";
    return `<div class="aa-commission-row${ready ? " is-ready" : ""}">
      <img src="${esc(c.img)}" alt="" width="30" height="30">
      <div class="aa-commission-info">
        <div><strong>${esc(c.result?.name ?? c.itemName)}</strong> ${who}<span class="aa-muted">· ${esc(c.service)}</span></div>
        <div class="aa-muted"><i class="fa-solid fa-store" inert></i> ${esc(c.merchantName)} · <i class="fa-solid fa-hourglass-half" inert></i> ${esc(timeLeftLabel(c, at))}</div>
      </div>${btns}
    </div>`;
  }).join("");
  return `<div class="aa-commission-list">${rows}</div>`;
}

/** Entrega lo vencido al avanzar el tiempo del mundo y al cargar (por si el DJ no estaba). */
export function registerCommissions() {
  Hooks.on("updateWorldTime", (worldTime) => { deliverDue(worldTime).catch(err => console.error(`${MODULE_ID} | encargos`, err)); });
  deliverDue().catch(err => console.error(`${MODULE_ID} | encargos`, err));
}
