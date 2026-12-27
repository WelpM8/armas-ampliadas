/**
 * Base común de los recubrimientos de arma: aceites (*Monster Hunter's Weapon Oils*), hierbas de Hamund y venenos.
 * Aquí está lo que comparten: qué armas o municiones se pueden recubrir, si un recubrimiento sigue activo y quién
 * puso la propiedad «mágica» del arma, para quitarla solo cuando ya no quede ningún recubrimiento que la dé.
 */
import { magicUpdate } from "../magic-sources.mjs";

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

/** Cuánto dura un aceite aplicado: una hora, o diez minutos si va condensado. */
export const oilSeconds = (oil) => (oil?.prep === "condensed" ? 600 : 3600);

/** ¿Sigue activo el aceite? */
export const isOilActive = (oil) => {
  if (!oil) return false;
  const dur = oilSeconds(oil);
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

/**
 * Propiedad «mágica» del arma al poner o quitar un recubrimiento (`remove`: "oil", "herb"; `addMagic`: el nuevo la da).
 * La cuenta es la de todo el módulo (magic-sources.mjs): sigue mágica mientras algo la haga mágica.
 */
export function coatingMagicUpdate(item, { remove = [], addMagic = false } = {}, upd = {}) {
  return magicUpdate(item, upd, { add: addMagic, remove });
}
