/**
 * Lo que ponen en la ficha las mejoras de la forja que antes solo eran texto o pedían la salvación sin poner el estado:
 * sus acciones propias, los efectos que llevan enlazados y el contenedor del Bolsillo de contención.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { stableId } from "./build.mjs";
import { fxEffect } from "./magic-parts.mjs";

const BPS = ["bludgeoning", "piercing", "slashing"];
/** Efecto de la acción de cada mejora: en quien falla la salvación (`target`) o en quien la usa. */
const FORGE_FX = Object.freeze({
  aaTranquilizer: { statuses: ["unconscious"], secs: 60, target: true },
  aaUppercut: { statuses: ["stunned"], until: ["turnStartSource"], rounds: 1, target: true },
  aaStaggering: { raw: [["system.attributes.movement.multiplier", "override", "0"]], until: ["turnEndSource"], rounds: 1, target: true },
  aaHalting: { adv: ["save:str"], until: ["isSave", "turnStart"], rounds: 1 },
  aaInvulnerable: { list: [...BPS.map(t => ["di", t]), ["raw", "system.traits.di.bypasses", "add", "mgc"]], secs: 600 }
});
export const FORGE_FX_ACTS = Object.freeze({ aaTranquilizer: "aaTranquil000000", aaUppercut: "aaUppercut000000", aaStaggering: "aaStaggering0000", aaHalting: "aaHalting0000000", aaInvulnerable: "aaInvulnAct00000" });
export const REPEAT_SHOT = "aaRepeatShot0000", DEFIANT = "aaDefiant0000000";

/** El efecto de una mejora para esa pieza; null si no lleva. */
export function forgeEffect(item, prop) {
  const fx = FORGE_FX[prop];
  if (!fx) return null;
  const data = fxEffect(prop, prop, fx, { _id: stableId(`${item.id}:forge:${prop}`), img: item.img, name: loc(`Build.Act.${prop}`), key: "upgradeKey" });
  return { ...data, description: loc(`PropDesc.${prop}`) };
}

/** Bolsillo de contención: un contenedor de verdad en la ficha (250 libras, sin sumar el peso de lo que guarda). */
export function pocketData(item) {
  return {
    name: loc("Forge.PocketName", { item: item.name }), type: "container", img: "icons/containers/bags/pouch-simple-leather-brown.webp",
    system: { description: { value: `<p>${loc("PropDesc.aaPocketHolding")}</p>`, chat: "" }, quantity: 1, weight: { value: 0, units: "lb" }, price: { value: 0, denomination: "gp" }, rarity: "rare", identified: true, equipped: true,
      capacity: { count: null, volume: { value: null, units: "cubicFoot" }, weight: { value: 250, units: "lb" } }, properties: ["mgc", "weightlessContents"] },
    flags: { [MODULE_ID]: { pocketOf: item.id } }
  };
}
const contents = (actor, box) => [...(actor?.items ?? [])].filter(i => i.system?.container === box.id);
/** Al quitar la mejora, el bolsillo se va si está vacío; con cosas dentro se queda hasta que se vacíe. */
export async function removePocket(actor, item) {
  const box = [...(actor?.items ?? [])].find(i => i.flags?.[MODULE_ID]?.pocketOf === item.id);
  if (!box) return true;
  if (contents(actor, box).length) { ui.notifications?.warn?.(loc("Forge.PocketFull", { name: box.name })); return false; }
  await box.delete();
  return true;
}
