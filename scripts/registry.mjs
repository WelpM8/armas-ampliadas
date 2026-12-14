/**
 * Registro en dnd5e: propiedades de objeto, categoría «Avanzada», modos de ataque nuevos y las habilidades de Ágil y
 * Engorrosa. Todo se hace en `init`, antes de que dnd5e traduzca su configuración.
 */
import { propTypeEntries } from "./prop-origin.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { getSetting } from "./settings.mjs";
import { ATTACK_MODES, PROPERTIES } from "./data/properties.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { stableId } from "./build.mjs";
import { shatterModeAvailable } from "./improvised-fighting.mjs";

/**
 * La tarjeta de ataque de dnd5e nombra el modo con «DND5E.ATTACK.Mode.<Modo>» (aaMomentum → AaMomentum). Los modos del
 * módulo no traen esa clave, así que salía tal cual; se añade al cargar los idiomas, sin pisar la que ya exista.
 * Funciona tanto si Foundry guarda los textos de dnd5e anidados como con su clave con puntos.
 */
export function labelAttackModes() {
  const i18n = globalThis.game?.i18n, tr = i18n?.translations;
  if (!tr) return;
  const group = foundry.utils.getProperty(tr, "DND5E.ATTACK.Mode");
  for (const k of Object.keys(ATTACK_MODES)) {
    const name = `${k.charAt(0).toUpperCase()}${k.slice(1)}`, key = `DND5E.ATTACK.Mode.${name}`;
    if (i18n.has?.(key)) continue;
    const label = loc(`Mode.${k}`);
    if (group && typeof group === "object") group[name] = label;
    else tr[key] = label;
  }
}

/** ¿Tiene el objeto esta propiedad? */
export const hasProp = (item, key) => !!item?.system?.properties?.has?.(key);

/** Valor de una propiedad con parámetro (dados de Flexible o Impulso, tipo de Elemental…). */
export const propValue = (item, key) => item?.flags?.[MODULE_ID]?.props?.[key] ?? null;

/** Guarda el valor de una propiedad con parámetro. */
export const setPropValue = (item, key, value) => item.update({ [`flags.${MODULE_ID}.props.${key}`]: value });

/**
 * Herramientas nuevas de dnd5e: el kit de armero de fuego (Locked & Loaded), con Destreza. Sale en «Herramientas» de la
 * ficha del personaje para darle competencia o pericia, y el kit del compendio es su objeto base.
 */
export function registerTools() {
  const tools = CONFIG.DND5E?.tools;
  if (!tools) return;
  tools.gunsmith ??= { ability: "dex", id: `Compendium.${MODULE_ID}.equipo.Item.${stableId("ll-gunsmiths-kit")}` };
}

export function registerProperties() {
  const D = CONFIG.DND5E;
  for (const p of PROPERTIES) D.itemProperties[p.key] = { label: `AA.Prop.${p.key}`, abbreviation: `AA.Prop.${p.key}` };
  // Cada propiedad sólo en los tipos de objeto donde puede ir (la ficha de un arma no ofrece las de armadura), y en todos
  // donde el catálogo o la Forja la ponen: dnd5e guarda como propiedades sólo las casillas de la ficha, así que una que no
  // tenga casilla se perdería al editar el objeto (pasaba con plata o Hierro frío en munición, o Sigilosa en armaduras).
  D.validProperties.consumable.ammo ??= new Set();
  const target = { weapon: D.validProperties.weapon, equipment: D.validProperties.equipment, ammo: D.validProperties.consumable.ammo };
  for (const [key, types] of propTypeEntries()) {
    if (!D.itemProperties[key] && !Object.values(D.validProperties).some(v => v?.has?.(key))) continue;
    for (const t of types) target[t]?.add(key);
  }
  // «Pesada» también vale para armaduras y escudos (Armadura con pinchos pesada, Escudo torre).
  D.validProperties.equipment.add("hvy");

  // Categoría «Avanzada»: quien es competente con todas las marciales lo es con las avanzadas.
  D.weaponTypes.advancedM = "AA.WeaponType.advancedM";
  D.weaponTypes.advancedR = "AA.WeaponType.advancedR";
  D.weaponProficienciesMap.advancedM = "mar";
  D.weaponProficienciesMap.advancedR = "mar";
  D.weaponTypeMap.advancedM = "melee";
  D.weaponTypeMap.advancedR = "ranged";

  // Categoría «Exótica» (variantes únicas de Galore): competencia propia, «Armas exóticas», o la marcial (ajuste).
  D.weaponTypes.exoticM = "AA.WeaponType.exoticM";
  D.weaponTypes.exoticR = "AA.WeaponType.exoticR";
  D.weaponProficiencies.exo = "AA.WeaponProf.exo";
  D.weaponTypeMap.exoticM = "melee";
  D.weaponTypeMap.exoticR = "ranged";
  applyExoticProficiency();

  // Modos de ataque: dnd5e sella el objeto, así que se pone uno nuevo (sellado igual) con los del módulo.
  D.attackModes = Object.seal({
    ...D.attackModes,
    ...Object.fromEntries(Object.keys(ATTACK_MODES).map(k => [k, { label: `AA.Mode.${k}` }]))
  });

  // Armas nuevas en las listas de competencia (las del manual siguen con su objeto del sistema).
  for (const e of CATALOG) {
    if (e.kind !== "weapon" || e.base || D.weaponIds[e.id]) continue;
    D.weaponIds[e.id] = `Compendium.${MODULE_ID}.armas.Item.${stableId(e.id)}`;
  }
  // Munición de los fuelles.
  if (D.consumableTypes?.ammo?.subtypes) {
    D.consumableTypes.ammo.subtypes.bellowsCanister = "AA.Ammo.bellowsCanister";
    D.consumableTypes.ammo.subtypes.metalShot = "AA.Ammo.metalShot";
    for (const k of ["rifleRound", "shotgunShell", "grenadeRound", "cannonball", "ballistaBolt", "harpoonRound"]) D.consumableTypes.ammo.subtypes[k] = `AA.Ammo.${k}`;
  }

  wrapWeaponData();
}

/** ¿Tiene niveles de monje? */
export const isMonk = (actor) => !!actor?.classes?.monk;

/** Las exóticas piden su competencia propia o, con el ajuste, la marcial. */
export function applyExoticProficiency() {
  const D = CONFIG.DND5E;
  let mode = "own";
  try { mode = getSetting("exoticProficiency") ?? "own"; } catch { /* aún sin registrar */ }
  const key = mode === "martial" ? "mar" : "exo";
  D.weaponProficienciesMap.exoticM = key;
  D.weaponProficienciesMap.exoticR = key;
}

/** Amplía los modos de ataque y las habilidades de las armas según sus propiedades. */
function wrapWeaponData() {
  const proto = CONFIG.Item.dataModels.weapon?.prototype;
  if (!proto || proto[`_${MODULE_ID}`]) return;
  const modes = Object.getOwnPropertyDescriptor(proto, "attackModes");
  const abilities = Object.getOwnPropertyDescriptor(proto, "availableAbilities");
  const proficiency = Object.getOwnPropertyDescriptor(proto, "proficiencyMultiplier");
  if (modes?.get) Object.defineProperty(proto, "attackModes", {
    configurable: true,
    get() {
      const list = modes.get.call(this);
      const extra = Object.entries(ATTACK_MODES).filter(([, m]) => (m.improvisedFighting ? shatterModeAvailable(this.parent) : this.properties?.has?.(m.prop)))
        .map(([value]) => ({ value, label: CONFIG.DND5E.attackModes[value].label }));
      if (!extra.length) return list;
      // Los modos del módulo van tras los de empuñar y antes de «Arrojadiza».
      const thrownAt = list.findIndex(m => m.value === "thrown");
      if (thrownAt < 0) return [...list, ...extra];
      const at = list[thrownAt - 1]?.rule ? thrownAt - 1 : thrownAt;
      return [...list.slice(0, at), ...extra, ...list.slice(at)];
    }
  });
  if (abilities?.get) Object.defineProperty(proto, "availableAbilities", {
    configurable: true,
    get() {
      const melee = CONFIG.DND5E.defaultAbilities.meleeAttack, ranged = CONFIG.DND5E.defaultAbilities.rangedAttack;
      if (this.properties?.has?.("aaCumbersome")) return new Set([melee]);
      if (this.properties?.has?.("aaAgile") || this.properties?.has?.("aaOneHandFinesse")) return new Set([melee, ranged]);
      // Arma de monje: el monje elige Fuerza o Destreza.
      if (this.properties?.has?.("aaMonk") && isMonk(this.parent?.actor)) return new Set([melee, ranged]);
      // Armadura equilibrada (|FUE - DES| <= 4): permite usar Fuerza o Destreza en armas cuerpo a cuerpo.
      const act = this.parent?.actor;
      if (act && CONFIG.DND5E.weaponTypeMap?.[this.type?.value] === "melee") {
        const balanced = act.items?.some?.(i => i.system?.equipped && i.type === "equipment" && i.system?.properties?.has?.("aaBalanced"));
        if (balanced) {
          const str = Number(act.system?.abilities?.str?.value) || 0;
          const dex = Number(act.system?.abilities?.dex?.value) || 0;
          if (Math.abs(str - dex) <= 4) return new Set([melee, ranged]);
        }
      }
      return abilities.get.call(this);
    }
  });
  // Arma de monje: el monje es competente con ella.
  if (proficiency?.get) Object.defineProperty(proto, "proficiencyMultiplier", {
    configurable: true,
    get() {
      const base = proficiency.get.call(this);
      if (base >= 1 || Number.isFinite(this.proficient)) return base;
      return this.properties?.has?.("aaMonk") && isMonk(this.parent?.actor) ? 1 : base;
    }
  });
  Object.defineProperty(proto, `_${MODULE_ID}`, { value: true });
}
