/**
 * Base común de los recubrimientos de arma: aceites (*Monster Hunter's Weapon Oils*), hierbas de Hamund y venenos.
 * Aquí está lo que comparten: qué armas o municiones se pueden recubrir, si un recubrimiento sigue activo y quién
 * puso la propiedad «mágica» del arma, para quitarla solo cuando ya no quede ningún recubrimiento que la dé.
 */
import { MODULE_ID } from "../constants.mjs";
import { HERB_COATINGS } from "../herbolario/data/herb-coatings.mjs";
import { unsetPath } from "./util.mjs";

const itemsOf = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];
const isAmmo = (i) => i?.type === "consumable" && i.system?.type?.value === "ammo";
const isMeleeWeapon = (i) => i?.type === "weapon" && (globalThis.CONFIG?.DND5E?.weaponTypeMap?.[i.system?.type?.value] ?? (String(i.system?.type?.value ?? "").endsWith("M") ? "melee" : "ranged")) === "melee";
export const damageTypesOf = (i) => { const t = i?.system?.damage?.base?.types; return t ? [...t] : []; };

/**
 * Armas y munición del actor que se pueden recubrir (equipadas primero).
 * `weapons`: "any" (cualquier arma), "melee" (cuerpo a cuerpo) o false; `ammo`: también la munición que quede;
 * `damageTypes`: las armas tienen que hacer alguno de esos tipos de daño (la munición sin tipo propio usa el del arma).
 */
export function coatTargets(actor, { weapons = "any", ammo = true, damageTypes = null } = {}) {
  return itemsOf(actor)
    .filter(i => {
      if (isAmmo(i)) {
        if (!ammo || (Number(i.system?.quantity ?? 1) || 0) <= 0) return false;
        const own = damageTypesOf(i);
        return !damageTypes || !own.length || own.some(t => damageTypes.includes(t));
      }
      if (i?.type !== "weapon" || !weapons) return false;
      if (weapons === "melee" && !isMeleeWeapon(i)) return false;
      return !damageTypes || damageTypesOf(i).some(t => damageTypes.includes(t));
    })
    .sort((a, b) => (b.system?.equipped ? 1 : 0) - (a.system?.equipped ? 1 : 0));
}

/** ¿Sigue activo el aceite? Una hora (diez minutos si es condensado). */
export const isOilActive = (oil) => {
  if (!oil) return false;
  const dur = oil.prep === "condensed" ? 600 : 3600;
  const now = globalThis.game?.time?.worldTime;
  if (oil.appliedWorldTime != null && now != null) return (now - oil.appliedWorldTime) < dur;
  return true;
};

/** ¿Sigue activo el recubrimiento de hierba? Las permanentes y las de «hasta un descanso largo» no caducan con el tiempo. */
export function isCoatingActive(c, now = globalThis.game?.time?.worldTime) {
  if (!c) return false;
  if (c.permanent || c.seconds == null) return true;
  if (c.appliedWorldTime == null || now == null) return true;
  return now - c.appliedWorldTime < c.seconds;
}

/** Magia que el arma tiene de por sí (encantamientos, runas, marcas…), no por un recubrimiento. */
const ownMagic = (f) => Boolean(f.enchant || f.enchanted || f.arcane?.length || f.nybor?.length || f.brands?.length || f.runestone || f.llBrand === "progressCo");

/**
 * Propiedad «mágica» del arma después de quitar unos recubrimientos (`remove`: "oil", "herb") y, si `addMagic`,
 * de poner uno que la da. `coatMgc` dice que la puso un recubrimiento (y no el arma), para poder quitarla después.
 * Se respetan los `addedMgc` que guardaban las versiones anteriores.
 */
export function coatingMagic(item, { remove = [], addMagic = false } = {}) {
  const props = new Set(item?.system?.properties ?? []);
  const f = item?.flags?.[MODULE_ID] ?? {};
  let claimed = props.has("mgc") && Boolean(f.coatMgc || f.coatedOil?.addedMgc || f.herbCoating?.addedMgc);
  const stillMagic = (!remove.includes("oil") && isOilActive(f.coatedOil))
    || (!remove.includes("herb") && isCoatingActive(f.herbCoating) && Boolean(HERB_COATINGS[f.herbCoating?.herb]?.magical));
  if (addMagic) {
    if (!props.has("mgc")) { props.add("mgc"); claimed = true; }
  } else if (claimed && !stillMagic) {
    if (!ownMagic(f)) props.delete("mgc");
    claimed = false;
  }
  return { props, coatMgc: claimed };
}

/** Lo mismo, como cambios para `item.update()` (propiedades y la marca `coatMgc`). */
export function coatingMagicUpdate(item, opts = {}, upd = {}) {
  const { props, coatMgc } = coatingMagic(item, opts);
  upd["system.properties"] = [...props];
  if (coatMgc) upd[`flags.${MODULE_ID}.coatMgc`] = true;
  else if (item?.flags?.[MODULE_ID]?.coatMgc) unsetPath(upd, `flags.${MODULE_ID}.coatMgc`);
  return upd;
}
