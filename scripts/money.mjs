/** Pagar y recibir monedas en la bolsa del personaje (con cambio). */
const COIN = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };

export const purseCp = (actor) => Object.entries(COIN).reduce((n, [k, v]) => n + (Number(actor?.system?.currency?.[k]) || 0) * v, 0);

/** Paga `gp` piezas de oro: primero oro, luego rompe platino, y lo que falte con plata, cobre y electro. Si no llega, no paga. */
export async function payGold(actor, gp) {
  let need = Math.round(gp * 100);
  if (purseCp(actor) < need) return false;
  const c = Object.fromEntries(Object.keys(COIN).map(k => [k, Number(actor.system.currency?.[k]) || 0]));
  const payGp = () => { const n = Math.min(c.gp, Math.floor(need / 100)); c.gp -= n; need -= n * 100; };
  payGp();
  while (need >= 100 && c.pp > 0) { c.pp--; c.gp += 10; payGp(); }
  for (const k of ["sp", "cp", "ep", "gp", "pp"]) while (need > 0 && c[k] > 0) { c[k]--; need -= COIN[k]; }
  let change = -need;
  for (const k of ["gp", "sp", "cp"]) { const n = Math.floor(change / COIN[k]); c[k] += n; change -= n * COIN[k]; }
  await actor.update({ "system.currency": c });
  return true;
}

/** Suma `gp` piezas de oro (con cambio en plata y cobre si trae decimales) a la bolsa del personaje. */
export async function addGold(actor, gp) {
  let add = Math.round((Number(gp) || 0) * 100);
  if (!actor || add <= 0) return false;
  const c = Object.fromEntries(Object.keys(COIN).map(k => [k, Number(actor.system.currency?.[k]) || 0]));
  for (const k of ["gp", "sp", "cp"]) {
    const n = Math.floor(add / COIN[k]);
    c[k] += n;
    add -= n * COIN[k];
  }
  await actor.update({ "system.currency": c });
  return true;
}
