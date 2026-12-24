/** Cuentas de las pociones de maná: espacios de conjuro gastados cuya suma de niveles no pase de lo que salga en los dados. */
export const MANA_MAX_LEVEL = 5;

/** Espacios gastados que puede devolver una poción: [{ key, level, left, max, spent }], de menor a mayor nivel. */
export function manaSlots(actor) {
  return Object.entries(actor?.system?.spells ?? {}).map(([key, s]) => {
    const level = Number(key.match(/^spell(\d)$/)?.[1] ?? s?.level), max = Number(s?.max) || 0, left = Math.max(0, Number(s?.value) || 0);
    return { key, level, max, left, spent: Math.max(0, max - left) };
  }).filter(s => s.level >= 1 && s.level <= MANA_MAX_LEVEL && s.spent > 0).sort((a, b) => a.level - b.level || (a.key === "pact" ? 1 : -1));
}

/** Propuesta de partida: los espacios más altos que quepan. */
export function manaPick(slots, total) {
  const out = {};
  let left = total;
  for (const s of [...slots].reverse()) {
    const n = Math.min(s.spent, Math.floor(left / s.level));
    if (n > 0) { out[s.key] = n; left -= n * s.level; }
  }
  return out;
}

/** Los cambios de la ficha para lo elegido, o null si no hay nada elegido o se pasa. */
export function manaUpdate(actor, picked, total) {
  const update = {};
  let sum = 0;
  for (const s of manaSlots(actor)) {
    const n = Math.min(s.spent, Math.max(0, Math.floor(Number(picked?.[s.key]) || 0)));
    if (!n) continue;
    sum += n * s.level;
    update[`system.spells.${s.key}.value`] = s.left + n;
  }
  return sum && sum <= total ? update : null;
}
