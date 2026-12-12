/**
 * Generador de Lore de los Reinos Olvidados (Forgotten Realms) para armas y armas con Marca.
 */

export const FR_ORIGINS = [
  { id: "gauntlgrym", es: "las fraguas primordiales de Gauntlgrym", en: "the primordial forges of Gauntlgrym", tags: ["fire", "dwarf", "heavy", "adamantine"] },
  { id: "mithralHall", es: "las galerías profundas del Salón de Mithril", en: "the deep halls of Mithral Hall", tags: ["mithral", "dwarf", "holy", "melee"] },
  { id: "mythDrannor", es: "las torres caídas de Myth Drannor", en: "the fallen spires of Myth Drannor", tags: ["arcane", "elf", "finesse", "elemental"] },
  { id: "waterdeep", es: "los talleres gremiales de Aguasprofundas", en: "the guild workshops of Waterdeep", tags: ["urban", "ranged", "firearm", "noble"] },
  { id: "neverwinter", es: "las forjas reconstruidas de Noyvern", en: "the rebuilt forges of Neverwinter", tags: ["fire", "urban", "craft"] },
  { id: "baldursGate", es: "las armerías secretas de Puerta de Baldur", en: "the hidden armories of Baldur's Gate", tags: ["shadow", "dreadful", "urban"] },
  { id: "silverymoon", es: "los círculos arcanos de Lunargenta", en: "the arcane circles of Silverymoon", tags: ["arcane", "holy", "ranged"] },
  { id: "candlekeep", es: "las bóvedas selladas de Candelero", en: "the sealed vaults of Candlekeep", tags: ["mental", "arcane", "ethereal"] },
  { id: "menzoberranzan", es: "las cavernas de Menzoberranzan", en: "the caverns of Menzoberranzan", tags: ["unholy", "shadow", "poison", "drow"] },
  { id: "thay", es: "las ciudadelas rojas de Thay", en: "the red citadels of Thay", tags: ["unholy", "necrotic", "arcane"] },
  { id: "anauroch", es: "las ruinas flotantes del antiguo Netheril en Anauroch", en: "the fallen enclaves of ancient Netheril in Anauroch", tags: ["force", "arcane", "ethereal", "ancient"] },
  { id: "adbar", es: "los yunques incesantes de Ciudadela Adbar", en: "the tireless anvils of Citadel Adbar", tags: ["dwarf", "siege", "heavy"] },
  { id: "icewindDale", es: "las nieves eternas del Valle del Viento Helado", en: "the endless snows of Icewind Dale", tags: ["cold", "wild"] },
  { id: "chult", es: "las ruinas cubiertas de selva de Mezro en Chult", en: "the jungle-choked ruins of Mezro in Chult", tags: ["wild", "holy", "beast"] },
  { id: "cormyr", es: "las armerías reales de Suzail en Cormyr", en: "the royal armories of Suzail in Cormyr", tags: ["noble", "holy", "melee"] },
  { id: "luskan", es: "los muelles brumosos de Luskan", en: "the mist-shrouded docks of Luskan", tags: ["firearm", "shadow", "ranged"] }
];

export const FR_ERAS = [
  { es: "durante la Caída de Myth Drannor", en: "during the Fall of Myth Drannor" },
  { es: "en los días convulsos de la Era de los Trastornos", en: "in the turbulent days of the Time of Troubles" },
  { es: "tras el cataclismo de la Plaga de Conjuros", en: "in the wake of the Spellplague" },
  { es: "durante la Guerra de la Marca de Plata", en: "during the War of the Silver Marches" },
  { es: "cuando las forjas de Gauntlgrym volvieron a arder", en: "when the forges of Gauntlgrym were rekindled" },
  { es: "en tiempos de la Cruzada de la Costa de la Espada", en: "during the Sword Coast Crusade" },
  { es: "bajo la sombra del Retorno de los Archimagos", en: "beneath the shadow of the Return of the Archwizards" },
  { es: "siglos antes del Calendario de los Valles actual", en: "centuries before the current Dalereckoning" }
];

export const FR_FACTIONS = [
  { es: "un herrero devoto de Gond", en: "a devout smith of Gond", tags: ["firearm", "craft", "ranged"] },
  { es: "un maestro runista del clan Battlehammer", en: "a runemaster of Clan Battlehammer", tags: ["dwarf", "heavy", "melee"] },
  { es: "un agente encubierto de los Arpistas", en: "a covert Harper agent", tags: ["noble", "arcane", "ranged"] },
  { es: "un paladín de la Orden del Guantelete", en: "a paladin of the Order of the Gauntlet", tags: ["holy", "melee"] },
  { es: "un sicario de los Zhentarim", en: "an enforcer of the Zhentarim", tags: ["shadow", "dreadful"] },
  { es: "un Mago Rojo renegado de Thay", en: "a renegade Red Wizard of Thay", tags: ["unholy", "arcane", "necrotic"] },
  { es: "un cantarín de hoja élfico de Cormanthor", en: "an elven bladesinger of Cormanthor", tags: ["elf", "finesse", "arcane"] },
  { es: "un armero de la Guardia de la Ciudad de Aguasprofundas", en: "an armorer of the Waterdeep City Guard", tags: ["urban", "noble"] },
  { es: "un sacerdote guerrero de Tempus", en: "a war priest of Tempus", tags: ["melee", "siege"] },
  { es: "un erudito errante bajo el favor de Mystra", en: "a wandering scholar favored by Mystra", tags: ["arcane", "force"] },
  { es: "un explorador veterano de los Diez Pueblos", en: "a veteran ranger of Ten-Towns", tags: ["cold", "ranged", "wild"] },
  { es: "un artesano goblin renegado de las Colinas Cragmaw", en: "a cunning goblin tinker from the Cragmaw Hills", tags: ["goblin"] }
];

export const FR_OMENS = [
  { es: "Se dice que sus marcas brillan con luz tenue cuando un enemigo ancestral se acerca.", en: "Its brands are said to glow faintly whenever an ancient foe draws near." },
  { es: "Quienes la empuñan aseguran escuchar un eco metálico de juramentos olvidados.", en: "Wielders claim to hear a faint metallic echo of forgotten oaths." },
  { es: "El acero conserva aún el hollín sagrado de su temple original.", en: "The steel still bears the faint soot of its original quenching." },
  { es: "Pasó de mano en mano en tabernas y campos de batalla de toda Faerûn antes de perderse.", en: "It passed through taverns and battlefields across Faerûn before vanishing from history." },
  { es: "En su guarnición permanece grabada una runa en alfabeto dethek casi borrada por el tiempo.", en: "A time-worn Dethek rune remains etched near the hilt." },
  { es: "Las crónicas de Candelero mencionan un arma idéntica vista por última vez en la Costa de la Espada.", en: "Candlekeep chronicles mention a matching weapon last seen along the Sword Coast." }
];

const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];

/**
 * Genera lore de los Reinos Olvidados coherente con el arma, su material y sus Marcas.
 */
export function generateWeaponLore(item, brands = [], lang = "es", rng = Math.random) {
  const isEs = String(lang).startsWith("es");
  const keys = new Set((brands ?? []).map(b => b.key));
  const id = String(item?.flags?.["armas-ampliadas"]?.id ?? item?.system?.identifier ?? item?.name ?? "").toLowerCase();
  const mat = String(item?.flags?.["armas-ampliadas"]?.material ?? "").toLowerCase();

  const tags = new Set();
  if (id.includes("goblin")) tags.add("goblin");
  if (mat === "mithral") tags.add("mithral");
  if (mat === "adamantine") tags.add("adamantine");
  if (keys.has("holy")) tags.add("holy");
  if (keys.has("unholy") || keys.has("sappingStrike")) tags.add("unholy");
  if (keys.has("elementalStrike") || keys.has("redirectLesser") || keys.has("redirectGreater")) tags.add("arcane");
  if (keys.has("forceReach") || keys.has("forceDart")) tags.add("force");
  if (keys.has("etherealStrike") || keys.has("mentalWound")) tags.add("ethereal");
  if (keys.has("dreadful")) tags.add("dreadful");
  if (keys.has("siegeWeapon")) tags.add("siege");

  const matchOrigin = FR_ORIGINS.filter(o => o.tags.some(t => tags.has(t)));
  const origin = pick(matchOrigin.length ? matchOrigin : FR_ORIGINS, rng);
  const era = pick(FR_ERAS, rng);
  const matchFact = FR_FACTIONS.filter(f => f.tags.some(t => tags.has(t)));
  const faction = pick(matchFact.length ? matchFact : FR_FACTIONS, rng);
  const omen = pick(FR_OMENS, rng);

  const l = isEs ? "es" : "en";
  if (isEs) {
    const brandNote = brands.length
      ? ` Sus marcas latentes fueron grabadas para despertar al compás de la pericia de su portador.`
      : "";
    return `Forjada en ${origin[l]} ${era[l]} por ${faction[l]}.${brandNote} ${omen[l]}`;
  }
  const brandNote = brands.length
    ? ` Its dormant brands were etched to awaken alongside its wielder's mastery.`
    : "";
  return `Forged in ${origin[l]} ${era[l]} by ${faction[l]}.${brandNote} ${omen[l]}`;
}
