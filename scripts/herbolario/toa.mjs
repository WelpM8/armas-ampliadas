/**
 * Proveedor de grupo agnóstico de campaña (reemplaza la lista de Chult/ToA).
 */
export function members() {
  const actors = [...(globalThis.game?.actors ?? [])];
  const pcs = actors.filter(a => a?.type === "character" && a.hasPlayerOwner);
  return pcs.length ? pcs : actors.filter(a => a?.type === "character");
}
