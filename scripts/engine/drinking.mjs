/**
 * Beber (2.15.0): la salvación con sus consecuencias, la resaca y la adicción al alcohol. Regla de la casa sobre *Alcohol &
 * Drugs*, que da niveles de ebriedad pero no dice qué pasa a la mañana siguiente ni qué le hace a uno beber todos los días.
 *
 *  · Fallar la salvación suma los niveles de la bebida (`intoxLevel`: 1; las extremas, 2; Sangre de Amn, 3).
 *  · Acostarse con nivel 3 o más deja resaca. Dura 8 horas, o hasta que algo la quite.
 *  · Cada día que se llega a nivel 3 cuenta para la costumbre; un día sin beber la baja. A la tercera, salvación o adicción.
 *  · Quien es adicto se calma con cualquier copa, aunque supere la salvación. La abstinencia y la cura son las de siempre.
 *
 * La usan la tarjeta de las bebidas de este módulo y las posadas de *Expedición por Chult* (`ArmasAmpliadas.drink`).
 */
import { chatCard } from "../chat-card.mjs";
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { ALCOHOL, DRINKING } from "../data/alcohol-drugs.mjs";
import { rollMode } from "../roll-modes.mjs";
import { addictionTerms, adjustIntoxication, getIntoxicationState, hasPoisonTrait, recordAddictionState } from "./intoxication.mjs";

const raw = (actor) => actor?.flags?.[MODULE_ID]?.intoxication ?? {};
const note = (actor, patch) => actor.setFlag?.(MODULE_ID, "intoxication", patch);
const hangoverOf = (actor) => [...(actor?.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.hangover);

/** Cómo está alguien con la bebida: lo leen las posadas. `immune`: al veneno; `resist`: tira con ventaja. */
export function drinkingStatus(actor) {
  const s = getIntoxicationState(actor);
  return { level: s.level, points: s.points, hangover: hangoverOf(actor).length > 0, addicted: !!s.addictions?.[ALCOHOL.id]?.addicted,
    withdrawal: [...(actor?.effects ?? [])].some(e => e.flags?.[MODULE_ID]?.withdrawalEffect && e.flags[MODULE_ID].drugId === ALCOHOL.id),
    habit: Number(raw(actor).habit) || 0, immune: hasPoisonTrait(actor, "di"), resist: hasPoisonTrait(actor, "dr") };
}

/**
 * Se bebe algo. `total`: lo que sacó en la salvación de Constitución; `dc`: la CD, ya con la Picadora de carne si toca.
 * @returns {Promise<{immune: boolean, saved: boolean, gained: number, level: number, cured: boolean, calmed: boolean}|null>}
 */
export async function drink(actor, { dc = 10, level = 1, total = 0, curesHangover = false } = {}) {
  if (!actor) return null;
  const st = drinkingStatus(actor), saved = st.immune || Number(total) >= Number(dc), gained = saved ? 0 : Math.max(0, Number(level) || 0);
  await note(actor, { drank: true, ...(curesHangover && gained ? { noHangover: true } : {}) });
  const now = gained ? await adjustIntoxication(actor, gained) : { level: st.level };
  const cured = curesHangover && gained > 0 ? await cureHangover(actor) : false;
  // Al que lo necesita le vale cualquier copa.
  if (st.addicted) await recordAddictionState(actor, ALCOHOL, true);
  return { immune: st.immune, saved, gained, level: now?.level ?? st.level, cured, calmed: st.addicted };
}

/** Lo que hace una resaca: 1 (se acostó con nivel 3–5) o 2 (6 o más). */
export const hangoverChanges = (degree) => [...rollMode("init", "dis"), ...rollMode("skill:prc", "dis"), ...(degree > 1 ? rollMode("check:all", "dis") : [])];
export async function applyHangover(actor, degree) {
  await cureHangover(actor);
  await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc(degree > 1 ? "Engine.HangoverBad" : "Engine.Hangover"), img: "icons/consumables/potions/potion-flask-corked-orange.webp",
    description: `<p>${esc(loc(degree > 1 ? "Engine.HangoverBadDesc" : "Engine.HangoverDesc"))}</p>`, disabled: false, duration: { seconds: DRINKING.hangoverHours * 3600 },
    changes: hangoverChanges(degree), flags: { [MODULE_ID]: { hangover: degree } }
  }]);
  return degree;
}
/** Quita la resaca. @returns {Promise<boolean>} si la había. */
export async function cureHangover(actor) {
  const ids = hangoverOf(actor).map(e => e.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
  return ids.length > 0;
}

/** Los descansos que aún se están apuntando: `wakeUp` los espera. */
const sleeping = new Set();
/**
 * Amanece: la resaca empieza a contar ahora. Lo llama quien pasa la fecha después del descanso (Expedición por Chult): si no,
 * las 8 horas se irían enteras en el salto de la noche.
 */
export async function wakeUp(list = []) {
  await Promise.allSettled([...sleeping]);
  const out = [];
  for (const actor of list) {
    const degree = Number(raw(actor).hungover) || 0;
    if (!degree) continue;
    await note(actor, { hungover: 0 });
    await applyHangover(actor, degree);
    out.push({ actor, degree });
  }
  return out;
}

/** Un descanso largo: con qué nivel se acostó, la resaca y la costumbre. El nivel lo pone a 0 `intoxication.mjs`. */
export async function sleepItOff(actor) {
  const s = getIntoxicationState(actor), r = raw(actor), peak = Math.max(Number(r.peak) || 0, s.level);
  await cureHangover(actor);
  const heavy = peak >= DRINKING.heavy, habit = heavy ? (Number(r.habit) || 0) + 1 : r.drank ? Number(r.habit) || 0 : Math.max(0, (Number(r.habit) || 0) - 1);
  const degree = r.noHangover || s.level < DRINKING.heavy ? 0 : s.level >= DRINKING.veryHeavy ? 2 : 1;
  if (peak || r.drank || r.habit || r.noHangover || r.hungover) await note(actor, { peak: 0, drank: false, noHangover: false, habit, hungover: degree });
  if (degree) await applyHangover(actor, degree);
  const asks = heavy && habit >= DRINKING.habit && !s.addictions?.[ALCOHOL.id]?.addicted;
  if (asks) await askHabit(actor);
  return { peak, degree, habit, asks };
}

/* La costumbre: la tarjeta con su salvación. */
const habitDC = () => addictionTerms({ dc: DRINKING.habitDC, satiationDays: 1 }).dc;
async function askHabit(actor) {
  const dc = habitDC();
  return globalThis.ChatMessage?.create?.({ speaker: ChatMessage.getSpeaker({ actor }), content: chatCard({ icon: "fa-solid fa-wine-bottle", title: loc("Engine.HabitTitle"), subtitle: actor.name,
    body: `<p>${esc(loc("Engine.HabitBody", { name: actor.name, n: DRINKING.habit }))}</p>`, buttons: [{ action: "aa-drink-habit", icon: "fa-solid fa-dice-d20", label: loc("Engine.HabitBtn", { dc }), data: { actor: actor.uuid } }] }), flags: { [MODULE_ID]: { kind: "drinkHabit" } } });
}
/** La salvación contra la costumbre: si falla, adicción al alcohol; si la supera, un día menos en la cuenta. */
export async function rollHabit(actor) {
  if (!actor) return null;
  const st = drinkingStatus(actor);
  if (st.addicted || st.habit < DRINKING.habit) return void ui.notifications?.info?.(loc("Engine.HabitDone", { name: actor.name }));
  const rolls = await actor.rollSavingThrow?.({ ability: "con", target: habitDC(), advantage: st.resist }, { configure: false }), total = rolls?.[0]?.total;
  if (!Number.isFinite(total)) return null;
  const ok = total >= habitDC();
  await note(actor, { habit: ok ? DRINKING.habit - 1 : DRINKING.habit });
  if (!ok) await recordAddictionState(actor, ALCOHOL, true);
  ui.notifications?.[ok ? "info" : "warn"]?.(loc(ok ? "Engine.HabitSaved" : "Engine.HabitFailed", { name: actor.name }));
  return ok;
}

/** Beber desde la tarjeta de una bebida del módulo: tira y apunta lo que salga. */
export async function rollDrink(actor, { dc, level, curesHangover = false }) {
  const st = drinkingStatus(actor);
  let total = Infinity;
  if (!st.immune) {
    const rolls = await actor.rollSavingThrow?.({ ability: "con", target: dc, advantage: st.resist }, { configure: false });
    total = rolls?.[0]?.total;
    if (!Number.isFinite(total)) return null;
  }
  const r = await drink(actor, { dc, level, total, curesHangover });
  ui.notifications?.info?.(loc(r.immune ? "Engine.DrinkImmune" : r.saved ? "Engine.DrinkSaved" : "Engine.DrinkFailed", { name: actor.name, level: r.level }));
  return r;
}

export function registerDrinking() {
  // Antes que el motor de ebriedad: hay que leer el nivel con el que se acuesta, y aquel lo pone a 0.
  Hooks.on("dnd5e.restCompleted", (actor, result) => {
    if (!result?.longRest || !actor?.isOwner) return;
    const night = sleepItOff(actor).catch(err => console.warn(`${MODULE_ID} | resaca`, err));
    sleeping.add(night);
    night.finally(() => sleeping.delete(night));
  });
  Hooks.on("renderChatMessageHTML", (_msg, html) => {
    const root = html?.[0] ?? html;
    for (const btn of root?.querySelectorAll?.('[data-action="aa-drink-habit"], [data-aa-drink]') ?? []) {
      if (btn.dataset.aaBound) continue;
      btn.dataset.aaBound = "1";
      btn.addEventListener("click", async (ev) => {
        ev.preventDefault();
        if (btn.disabled) return;
        btn.disabled = true;
        try {
          const doc = await fromUuid(btn.dataset.actor ?? btn.dataset.actorUuid), actor = doc?.actor ?? doc;
          if (!actor?.isOwner) throw new Error(loc("Errors.notOwner"));
          if (btn.dataset.aaDrink !== undefined) await rollDrink(actor, { dc: Number(btn.dataset.dc), level: Number(btn.dataset.level) || 1, curesHangover: btn.dataset.cures === "1" });
          else await rollHabit(actor);
        } catch (err) { ui.notifications?.error?.(err.message); } finally { btn.disabled = false; }
      });
    }
  });
}
