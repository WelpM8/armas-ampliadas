/**
 * Puente opcional hacia «Herbolario y Alquimia» (y respaldo hacia «Expedición por Chult»):
 * Si alguno está activo y expone `chultCatalog()` / `buildCatalogItem()`, permite incluir
 * sus hierbas de Hamund, ingredientes y pociones de Medica Plantarum, Medicina Herbal
 * y remedios/pociones en el Generador de Botín, Tiendas y Alijos.
 */
export function chultApi() {
  const hya = globalThis.game?.modules?.get?.("herbolario-y-alquimia");
  if (hya?.active) return hya.api ?? globalThis.HerbolarioAlquimia ?? null;
  if (globalThis.HerbolarioAlquimia) return globalThis.HerbolarioAlquimia;
  const ec = globalThis.game?.modules?.get?.("expedicion-chult");
  if (ec?.active) return ec.api ?? globalThis.ExpedicionChult ?? null;
  return null;
}

/** Lo que tiene Expedición y el Herbolario no: su equipo de viaje (machetes, botas, mosquiteras…) y sus platos. */
export const isTravelGear = (e) => e?.chultKind === "shelterGear" || e?.chultKind === "meal";
/** Y sus 18 pociones y 32 remedios: con Expedición se venden los suyos, no la copia del Herbolario. */
const isJourneyMedicine = (e) => e?.chultKind === "expPotion" || e?.chultKind === "remedy";
function chultGear() {
  const ec = globalThis.game?.modules?.get?.("expedicion-chult");
  const list = ec?.active ? (ec.api ?? globalThis.ExpedicionChult)?.chultCatalog?.() : null;
  return Array.isArray(list) ? list.filter(e => isTravelGear(e) || isJourneyMedicine(e)) : [];
}

/** Todo lo de Expedición por Chult que vende la tienda de expedición. Con una versión anterior a la 1.86.0, sin provisiones. */
export function journeyWares() {
  const ec = globalThis.game?.modules?.get?.("expedicion-chult"), api = ec?.active ? ec.api ?? globalThis.ExpedicionChult : null;
  try { return [...(api?.supplyCatalog?.() ?? []), ...chultGear()].filter(e => e?.id && Number(e.cost) >= 0); } catch (err) { console.warn("armas-ampliadas | tienda de expedición", err); return []; }
}

export function chultCatalog() {
  try {
    const api = chultApi(), res = api?.catalog?.() ?? api?.chultCatalog?.(), list = Array.isArray(res) ? res : [], mine = chultGear();
    const kept = mine.some(isJourneyMedicine) ? list.filter(e => !isJourneyMedicine(e)) : list, have = new Set(kept.map(e => e.id));
    return [...kept, ...mine.filter(e => !have.has(e.id))];
  } catch {
    return [];
  }
}

export function buildChultItem(id, qty = 1, opts = {}) {
  try {
    if (typeof id === "string" && id.startsWith("ec_")) {
      const ec = globalThis.game?.modules?.get?.("expedicion-chult");
      const ecApi = ec?.active ? (ec.api ?? globalThis.ExpedicionChult) : globalThis.ExpedicionChult;
      const built = ecApi?.buildCatalogItem?.(id, qty, opts);
      if (built) return built;
    }
    return chultApi()?.buildCatalogItem?.(id, qty, opts) ?? null;
  } catch {
    return null;
  }
}

let bargains = null;
/**
 * La rebaja de Expedición por Chult en una tienda (1.65.0 o posterior): `{ pct, label, text }`. `text` (1.84.0) la explica entera: el guía y lo ganado en la calle. El precio se
 * pide miles de veces al abrir un catálogo, así que se pregunta una vez por especialidad y se olvida al acabar el turno.
 */
export function guideBargain(specialty = "") {
  if (!bargains) { bargains = new Map(); queueMicrotask(() => { bargains = null; }); }
  if (!bargains.has(specialty)) {
    let found = null;
    try { const ec = globalThis.game?.modules?.get?.("expedicion-chult"); found = ec?.active ? ec.api?.guideBargain?.(specialty) : null; } catch { found = null; }
    const pct = Math.min(90, Math.max(0, Number(found?.pct) || 0));
    bargains.set(specialty, { pct, label: pct ? String(found.label ?? "") : "", text: pct ? String(found.text ?? "") : "" });
  }
  return bargains.get(specialty);
}

/**
 * Bono del clima de hoy de Expedición por Chult al forrajeo de hierbas (se suma a la tirada): la humedad y las esporas
 * lo facilitan, el calor extremo lo dificulta. 0 sin Expedición, con una versión anterior o si algo falla.
 */
export function chultHerbBonus() {
  try {
    const ec = globalThis.game?.modules?.get?.("expedicion-chult");
    if (!ec?.active) return 0;
    return Number(ec.api?.herbForageBonus?.()) || 0;
  } catch {
    return 0;
  }
}
