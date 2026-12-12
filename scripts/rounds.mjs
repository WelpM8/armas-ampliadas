/**
 * Munición especial de *The Asinine Armory* hecha en la Forja: sobre un montón de munición, eliges el tipo (cambia el
 * tipo de daño de las armas con «Munición especial») y cuántas piezas. Se paga por caja, como en el libro: `cost` po por
 * cada `box` piezas o fracción. Si conviertes parte del montón, se separa en otro objeto.
 */
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { ROUNDS, roundOf } from "./data/rounds.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { ammoTypeOf } from "./build.mjs";
import { payGold, purseCp } from "./money.mjs";

const isAmmo = (i) => i?.type === "consumable" && i.system?.type?.value === "ammo";
/** Subtipos de munición que usa algún arma con «Munición especial» (convertir otra no serviría de nada). */
export const ROUND_AMMO = Object.freeze([...new Set(CATALOG.filter(e => e.kind === "weapon" && e.props.has("aaRounds")).map(e => ammoTypeOf(e.id)).filter(Boolean))]);
const fitsRounds = (i) => ROUND_AMMO.includes(i?.system?.type?.subtype);
const stackOf = (i) => Math.max(0, Math.floor(Number(i?.system?.quantity) || 0));

/** Munición del personaje que aún no es especial y que usa algún arma con «Munición especial». */
export const roundable = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])]).filter(i => isAmmo(i) && fitsRounds(i) && stackOf(i) > 0 && !i.flags?.[MODULE_ID]?.round);

/** Tipos que admite esa munición (las bombonas del lanzallamas, sólo las que valen para él). */
export const roundOptions = (item) => ROUNDS.filter(r => item?.system?.type?.subtype !== "bellowsCanister" || r.flame).map(r => r.key);

/** Cuánto cuesta convertir `qty` piezas: `cost` por caja empezada. */
export const roundCost = (key, qty) => { const r = roundOf(key); return r ? r.cost * Math.ceil(Math.max(0, qty) / r.box) : 0; };

/** Cómo se llamará. */
export const roundName = (item, key) => loc("Rounds.Name", { name: item?.name ?? "", round: loc(`Round.${key}`) });

/**
 * Lo que costaría y cómo quedaría, sin tocar nada (para la forja).
 * @returns {{cost: number, name: string, error: string|null}}
 */
export function roundPlan(actor, item, key, qty, pay = true) {
  const n = Math.floor(Number(qty) || 0);
  const plan = { cost: roundCost(key, n), name: item ? roundName(item, key) : "", error: null };
  if (!isAmmo(item)) return { ...plan, error: loc("Rounds.Err.kind") };
  if (!fitsRounds(item)) return { ...plan, error: loc("Rounds.Err.useless") };
  if (item.flags?.[MODULE_ID]?.round) return { ...plan, error: loc("Rounds.Err.already", { round: loc(`Round.${item.flags[MODULE_ID].round}`) }) };
  if (!roundOf(key)) return { ...plan, error: loc("Rounds.Err.kind") };
  if (!roundOptions(item).includes(key)) return { ...plan, error: loc("Rounds.Err.flame", { round: loc(`Round.${key}`) }) };
  if (n < 1 || n > stackOf(item)) return { ...plan, error: loc("Rounds.Err.qty", { n: stackOf(item) }) };
  if (pay && purseCp(actor) < plan.cost * 100) return { ...plan, error: loc("Enchant.Err.gold", { cost: plan.cost }) };
  return plan;
}

/** Hace la munición especial. Devuelve el objeto convertido (el mismo si es todo el montón, uno nuevo si es parte). */
export async function makeRounds(actor, item, key, qty, { pay = true } = {}) {
  const plan = roundPlan(actor, item, key, qty, pay);
  if (plan.error) throw new Error(plan.error);
  if (pay && !(await payGold(actor, plan.cost))) throw new Error(loc("Enchant.Err.gold", { cost: plan.cost }));
  const n = Math.floor(Number(qty)), stack = stackOf(item), r = roundOf(key);
  const price = item.system?.price ?? { value: 0, denomination: "gp" };
  const value = (part) => price.denomination === "gp" ? Math.round((Number(price.value) * part + plan.cost) * 100) / 100 : Number(price.value) * part;
  const note = `<p><strong>${esc(loc("Prop.aaRounds"))}:</strong> ${esc(loc("Rounds.Desc", { round: loc(`Round.${key}`), type: loc(`DamageType.${r.type}`) }))}</p>`;
  const changes = { name: plan.name, "system.price.value": value(n / stack), "system.description.value": `${item.system?.description?.value ?? ""}${note}`, [`flags.${MODULE_ID}.round`]: key };
  if (n >= stack) { await item.update(changes); return item; }
  const data = item.toObject();
  delete data._id;
  data.name = plan.name;
  data.system = { ...data.system, quantity: n, price: { ...(data.system?.price ?? {}), value: value(n / stack) }, description: { ...(data.system?.description ?? {}), value: changes["system.description.value"] } };
  data.flags = { ...(data.flags ?? {}), [MODULE_ID]: { ...(data.flags?.[MODULE_ID] ?? {}), round: key } };
  await item.update({ "system.quantity": stack - n, "system.price.value": price.denomination === "gp" ? Math.round(Number(price.value) * (stack - n) / stack * 100) / 100 : Number(price.value) });
  const [made] = await actor.createEmbeddedDocuments("Item", [data]);
  return made;
}
