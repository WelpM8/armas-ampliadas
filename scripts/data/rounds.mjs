/**
 * Munición especial de *The Asinine Armory*: cambia el tipo de daño de las armas con «Munición especial» (Rounds).
 * Se compra por cajas: `cost` po más por cada caja de `box` piezas. `flame`: si vale para el lanzallamas.
 * El adjetivo de cada una, en `AA.Round.<key>` («Balas de metal (criogénica)»).
 */
export const ROUNDS = Object.freeze([
  { key: "siege", type: "bludgeoning", box: 30, cost: 10, flame: false },
  { key: "needle", type: "piercing", box: 30, cost: 10, flame: false },
  { key: "shredder", type: "slashing", box: 30, cost: 10, flame: false },
  { key: "explosive", type: "fire", box: 20, cost: 20, flame: false },
  { key: "cryo", type: "cold", box: 20, cost: 20, flame: true },
  { key: "shock", type: "lightning", box: 20, cost: 20, flame: true },
  { key: "echo", type: "thunder", box: 20, cost: 30, flame: true },
  { key: "acidic", type: "acid", box: 20, cost: 30, flame: true },
  { key: "psionic", type: "psychic", box: 10, cost: 30, flame: false },
  { key: "whistle", type: "force", box: 10, cost: 50, flame: false },
  { key: "hallowed", type: "radiant", box: 10, cost: 50, flame: false },
  { key: "entropy", type: "necrotic", box: 10, cost: 50, flame: false }
]);

const BY_KEY = new Map(ROUNDS.map(r => [r.key, r]));
/** Los datos de un tipo de munición especial (o null). */
export const roundOf = (key) => { const r = BY_KEY.get(key); return r ? { ...r } : null; };
