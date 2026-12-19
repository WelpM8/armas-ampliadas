/**
 * Helper de autoridad para escritura en compendios.
 */
export function isAuthority() {
  if (!globalThis.game?.user?.isGM) return false;
  const activeGMs = (game.users ?? []).filter(u => u.isGM && u.active).sort((a, b) => a.id.localeCompare(b.id));
  return activeGMs.length === 0 || activeGMs[0].id === game.user.id;
}
