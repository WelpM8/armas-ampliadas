/**
 * Lo que la Tienda Patentada de Volo trae de los otros módulos, si están activos: sus libros y su instrumental (*Heridas Graves*) y sus
 * mapas (*Expedición por Chult*). Los dos exponen lo mismo en su API: `voloCatalog()`, con `{ id, cat, en, es, img, rarity, cost }`, y
 * `buildVoloItem(id)`, con los datos del objeto. Aquí no se copia nada: ficha y precio son los suyos.
 */
const SOURCES = ["heridas-graves", "expedicion-chult"];
const apiOf = (id) => { const m = globalThis.game?.modules?.get?.(id); return m?.active ? m.api ?? null : null; };

export function voloWares() {
  return SOURCES.flatMap(id => {
    try {
      const list = apiOf(id)?.voloCatalog?.();
      return Array.isArray(list) ? list.filter(e => e?.id && e.cat && Number(e.cost) > 0) : [];
    } catch (err) { console.warn(`armas-ampliadas | tienda de Volo (${id})`, err); return []; }
  });
}

export function buildVoloWare(id) {
  for (const mod of SOURCES) {
    try { const built = apiOf(mod)?.buildVoloItem?.(id); if (built) return built; } catch (err) { console.warn(`armas-ampliadas | tienda de Volo (${id})`, err); }
  }
  return null;
}
