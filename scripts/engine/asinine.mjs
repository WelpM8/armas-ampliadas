/**
 * Palabras clave de *The Asinine Armory* que necesitan algo más que una actividad de dnd5e:
 *
 * - A medida: «Reconfigurar» pregunta el tipo de daño (contundente, perforante o cortante) y lo cambia en el arma
 *   (también en su «Golpe de vuelta», si lo tiene).
 * - Bomba pegajosa (Goblin Arsenal): gasta una al lanzarla.
 * - Acorralar: tira tu Atletismo contra el objetivo marcado (Mediano o más pequeño) y saca la tarjeta enfrentada.
 *
 * Explosiva, Gancho, Elevar y Retorno son actividades normales (salvación, prueba y daño); Sujeta y Escudo, efectos
 * (ac.mjs); Chatarra y Munición especial, el motor de daño; Retroceso, un aviso del de ataque.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { chatCard } from "../chat-card.mjs";
import { contestCard } from "./cards.mjs";
import { STICKY } from "../build.mjs";
import { targetsOf } from "./util.mjs";

export const KITTED_TYPES = Object.freeze(["bludgeoning", "piercing", "slashing"]);
const SIZES = ["tiny", "sm", "med", "lg", "huge", "grg"];
const KITTED = "aaKitted00000000", CORRAL = "aaCorral00000000", RETURN = "aaReturn00000000";

/** Cambia el tipo de daño de un arma A medida (y el de su Golpe de vuelta). */
export async function setKittedType(item, type) {
  if (!KITTED_TYPES.includes(type)) return false;
  const update = { "system.damage.base.types": [type] };
  const ret = item.system?.activities?.[RETURN] ?? item.system?.activities?.get?.(RETURN);
  if (ret?.damage?.parts?.length) {
    const parts = (ret.damage.parts.map(p => (typeof p.toObject === "function" ? p.toObject() : { ...p })));
    parts[0].types = [type];
    update[`system.activities.${RETURN}.damage.parts`] = parts;
  }
  await item.update(update);
  return true;
}

/** «Reconfigurar»: pregunta el tipo y lo aplica. Devuelve el tipo elegido (o null si se cancela). */
export async function reconfigure(item, actor = item?.actor) {
  const rawTypes = item.system?.damage?.base?.types;
  const current = (rawTypes instanceof Set ? [...rawTypes][0] : rawTypes?.[0]) ?? null;
  const type = await foundry.applications.api.DialogV2.wait({
    window: { title: loc("Asinine.KittedTitle", { name: item.name }), icon: "fa-solid fa-toolbox" },
    content: `<p>${esc(loc("Asinine.KittedAsk"))}</p>`,
    buttons: KITTED_TYPES.map(t => ({ action: t, label: loc(`DamageType.${t}`), default: t === current })),
    rejectClose: false
  });
  if (!KITTED_TYPES.includes(type)) return null;
  await setKittedType(item, type);
  await ChatMessage.create({ content: chatCard({ img: item.img, title: loc("Build.Act.kitted"), subtitle: item.name,
    body: `<p>${esc(loc("Asinine.Kitted", { name: item.name, type: loc(`DamageType.${type}`) }))}</p>` }),
  speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor?.name }, flags: { [MODULE_ID]: { kind: "kitted", item: item.uuid, type } } });
  return type;
}

/** Acorralar: tu Atletismo contra el objetivo marcado, que debe ser Mediano o más pequeño. */
export async function corral(actor, item) {
  const tActor = targetsOf()[0]?.actor ?? null;
  if (!tActor) { ui.notifications?.warn?.(loc("Asinine.NoTarget")); return null; }
  if (SIZES.indexOf(tActor.system?.traits?.size ?? "med") > SIZES.indexOf("med")) {
    ui.notifications?.warn?.(loc("Asinine.TooBig", { target: tActor.name })); return null;
  }
  const [roll] = await actor.rollSkill({ skill: "ath" }, { configure: false }) ?? [];
  const total = Number(roll?.total);
  if (!Number.isFinite(total)) return null;
  return contestCard("corral", actor, tActor, total, item);
}

/** Tras usar una actividad de Asinine. */
export async function onAsinineUsed(activity) {
  const item = activity?.item, actor = activity?.actor ?? item?.actor;
  if (!item) return null;
  if (activity.id === KITTED) return reconfigure(item, actor);
  if (activity.id === CORRAL && actor) return corral(actor, item);
  if (activity.id === STICKY && Number(item.system?.quantity) > 0) return item.update({ "system.quantity": Number(item.system.quantity) - 1 });
  return null;
}

/** Sin bombas en la bolsa no se lanza ninguna. */
export function onStickyPreUse(activity) {
  if (activity?.id !== STICKY || !activity.item?.isEmbedded || Number(activity.item.system?.quantity) > 0) return undefined;
  ui.notifications?.warn?.(loc("Asinine.NoBombs", { name: activity.item.name }));
  return false;
}

export function registerAsinine() {
  Hooks.on("dnd5e.preUseActivity", (activity) => onStickyPreUse(activity));
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    if (![KITTED, CORRAL, STICKY].includes(activity?.id)) return;
    onAsinineUsed(activity).catch(err => ui.notifications?.warn?.(err.message));
  });
}
