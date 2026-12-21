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

export function chultCatalog() {
  try {
    const api = chultApi();
    const res = api?.catalog?.() ?? api?.chultCatalog?.();
    return Array.isArray(res) ? res : [];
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
