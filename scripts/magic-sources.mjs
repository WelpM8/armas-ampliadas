/**
 * La propiedad «mágica» (`mgc`) la pueden poner muchas cosas a la vez: encantamientos (E), arcanos, Nybor, piedras
 * rúnicas, marcas, la marca Progress Co., materiales (githsilver, thinaun), mejoras mágicas y recubrimientos (aceites,
 * hierbas mágicas). Aquí se lleva la cuenta: el arma es mágica mientras le quede alguna de ellas, y al quitar la última
 * deja de serlo, salvo que ya fuera mágica de por sí (2.7.10).
 *
 * `flags.armas-ampliadas.mgcBase` guarda cómo era el arma antes de la primera: false (no era mágica), true (ya lo era).
 * Sin ese dato (objetos de versiones anteriores) se conserva la propiedad, para no quitársela a un arma mágica.
 */
import { MODULE_ID } from "./constants.mjs";
import { HERB_COATINGS } from "./herbolario/data/herb-coatings.mjs";
import { isCoatingActive, isOilActive } from "./engine/coatings.mjs";
import { unsetPath } from "./engine/util.mjs";

/** Mejoras de forja que hacen mágica el arma (sendas arcanas y modificaciones arcanas de Locked & Loaded). */
export const MAGIC_UPGRADES = Object.freeze(new Set(["aaPathArcane", "aaModArcaneReceiver0", "aaModArcaneReceiver1", "aaModArcaneReceiver2", "aaModArcaneReceiver3", "aaModHexBreakerRifling", "aaModOilTank", "aaModSeekerScope", "aaModSpellSink", "aaModDevilScope", "aaModPrismaticFocuser", "aaModVolcanicRifling"]));
const MAGIC_MATERIALS = new Set(["githsilver", "thinaun"]);

/** Lo que hace mágica el arma ahora (con `props` si ya se han cambiado), sin contar `except`. */
export function magicSources(item, { props = null, except = [] } = {}) {
  const f = item?.flags?.[MODULE_ID] ?? {};
  const P = props ?? new Set(item?.system?.properties ?? []);
  const src = [];
  const add = (k, on) => { if (on && !except.includes(k)) src.push(k); };
  add("enchant", f.enchanted);
  add("arcane", f.arcane?.length);
  add("nybor", f.nybor?.length);
  add("runestone", f.runestone);
  add("brands", f.brands?.length);
  add("llBrand", f.llBrand === "progressCo");
  add("material", MAGIC_MATERIALS.has(f.material));
  add("upgrade", [...P].some(p => MAGIC_UPGRADES.has(p)));
  add("oil", isOilActive(f.coatedOil));
  add("herb", isCoatingActive(f.herbCoating) && Boolean(HERB_COATINGS[f.herbCoating?.herb]?.magical));
  return src;
}

/**
 * Añade a `upd` (los cambios que se van a guardar, que pueden traer ya `system.properties`) la propiedad mágica que
 * toca: `add` si el cambio da magia, `remove` con lo que se quita (por ejemplo ["runestone"]). `legacyNotMagic`:
 * el sistema sabía, por su cuenta, que el arma no era mágica antes (datos de versiones anteriores).
 */
export function magicUpdate(item, upd = {}, { add = false, remove = [], legacyNotMagic = false } = {}) {
  const f = item?.flags?.[MODULE_ID] ?? {};
  const props = new Set(upd["system.properties"] ?? item?.system?.properties ?? []);
  const others = magicSources(item, { props, except: remove });
  let base = typeof f.mgcBase === "boolean" ? f.mgcBase : undefined;
  if (base === undefined && props.has("mgc") && (legacyNotMagic || f.coatMgc || f.coatedOil?.addedMgc || f.herbCoating?.addedMgc)) base = false;
  if (add) {
    if (base === undefined) base = !props.has("mgc") ? false : (others.length ? undefined : true);
    props.add("mgc");
  } else if (!others.length) {
    if (base === false) props.delete("mgc");
    base = undefined;
  }
  upd["system.properties"] = [...props];
  if (base !== undefined) upd[`flags.${MODULE_ID}.mgcBase`] = base;
  else if (f.mgcBase !== undefined) unsetPath(upd, `flags.${MODULE_ID}.mgcBase`);
  if (f.coatMgc) unsetPath(upd, `flags.${MODULE_ID}.coatMgc`);
  return upd;
}
