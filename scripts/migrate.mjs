/**
 * Al pasar a la 1.1: los objetos del módulo que ya estaban en fichas o en el mundo con el icono genérico de la 1.0
 * (uno por categoría, algunos inexistentes en el núcleo) pasan al suyo. Los iconos que haya puesto alguien se respetan.
 */
import { MODULE_ID, VERSION } from "./constants.mjs";
import { ITEM_ICONS } from "./data/icons.mjs";
import { getSetting, setSetting } from "./settings.mjs";
import { unsetPath } from "./engine/util.mjs";
import { forgeActNames, forgeActivity } from "./upgrades.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { GEAR } from "./data/gear.mjs";
import { STICKY, TRIP_DC, ammoTypeOf, buildItem, buildGear, stableId } from "./build.mjs";
import { REBALANCE_PATCHES, applyTacticalRebalance } from "./data/rebalance.mjs";
import { migrateRollModes } from "./roll-modes.mjs";
import { BREWS } from "./data/brews.mjs";
import { FIMR_WAS } from "./data/fimr-fixes.mjs";
import { MAGIC_AMMO_FX } from "./data/magic-ammo-fx.mjs";
import { MAGIC_ARMOR_FX } from "./data/magic-armor-fx.mjs";
import { MAGIC_GEAR_FX } from "./data/magic-gear-fx.mjs";
import { FIREARM_PATCHES } from "./data/firearms.mjs";
import { FIREARMS_WERE, MISFIRE_WERE } from "./data/firearms-were.mjs";
import { OLD_NAMES } from "./data/firearm-makers.mjs";
import { FB_CLASSES, buildFazFirearm, fazAmmoOf } from "./data/faz-bindlestick.mjs";
import { GUN_ICONS } from "./data/gun-icons.mjs";
import { isFirearm } from "./data/weapon-styles.mjs";
import { cycleKind } from "./engine/artillery.mjs";
import { MAGIC_WEAPON_FX } from "./data/magic-weapon-fx.mjs";
import { runestoneChanges } from "./runestones.mjs";
import { DEFIANT, FORGE_FX_ACTS, REPEAT_SHOT, forgeEffect, pocketData } from "./forge-fx.mjs";
import { refreshHerbalItems } from "./herbolario/refresh.mjs";

const OLD_ITEM_ICONS = new Set([
  "icons/weapons/swords/sword-guard-brown.webp", "icons/weapons/swords/greatsword-guard.webp",
  "icons/weapons/bows/shortbow-recurve.webp", "icons/weapons/bows/longbow-recurve.webp",
  "icons/weapons/swords/greatsword-crossguard-steel.webp", "icons/weapons/guns/gun-pistol-flintlock-metal.webp",
  "icons/equipment/chest/breastplate-collared-leather-brown.webp", "icons/equipment/chest/breastplate-scale-grey.webp",
  "icons/equipment/chest/breastplate-banded-steel.webp", "icons/equipment/chest/shirt-collared-brown.webp",
  "icons/equipment/shield/heater-steel-worn.webp", "icons/weapons/ammunition/arrows-war-quivers.webp",
  "icons/magic/defensive/shield-barrier-glowing-triangle-blue.webp"
]);
const OLD_SPELL_EFFECT = "icons/magic/defensive/shield-barrier-glowing-triangle-blue.webp";
const NEW_SPELL_EFFECT = "icons/magic/defensive/shield-barrier-blue.webp";

const all = (c) => c?.contents ?? [...(c ?? [])];

const BROKEN_ICON_MAP = {
  "icons/weapons/daggers/dagger-straight-steel.webp": "icons/weapons/daggers/dagger-straight-blue.webp",
  "icons/equipment/chest/breastplate-collared-leather-brown.webp": "icons/equipment/chest/breastplate-collared-leather-brown.webp",
  "icons/weapons/thrown/throwing-star-grey.webp": "icons/weapons/thrown/bomb-spiked-purple.webp",
  "icons/weapons/thrown/bomb-fuse-iron.webp": "icons/weapons/thrown/bomb-spiked-purple.webp",
  "icons/commodities/gems/gem-dust-blue.webp": "icons/commodities/gems/gem-faceted-blue.webp",
  "icons/commodities/gems/gem-dust-purple.webp": "icons/commodities/gems/gem-faceted-diamond-white.webp",
  "icons/weapons/thrown/bomb-fire-orange.webp": "icons/weapons/thrown/bomb-spiked-purple.webp",
  "icons/weapons/bows/shortbow-recurve-brown.webp": "icons/weapons/bows/shortbow-recurve.webp",
  "icons/magic/fire/flame-burning-orange.webp": "icons/magic/fire/flame-burning-embers-orange.webp",
  "icons/magic/fire/flame-burning-bottle-orange.webp": "icons/magic/fire/flame-burning-embers-orange.webp",
  "icons/magic/fire/flame-burning-green.webp": "icons/magic/fire/flame-burning-embers-orange.webp",
  "icons/magic/fire/explosion-fireball-smoke-orange.webp": "icons/magic/fire/explosion-fireball-medium-orange.webp",
  "icons/magic/fire/meteor-falling-orange.webp": "icons/magic/fire/projectile-fireball-smoke-orange.webp",
  "icons/magic/fire/spark-embers-orange.webp": "icons/magic/fire/flame-burning-embers-orange.webp",
  "icons/weapons/ammunition/arrow-broadhead-glowing-blue.webp": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "icons/weapons/ammunition/arrow-broadhead-glowing-green.webp": "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp",
  "icons/weapons/ammunition/arrows-barbed-red.webp": "icons/weapons/ammunition/arrows-war-red.webp",
  "icons/weapons/ammunition/arrows-barbed-black.webp": "icons/weapons/ammunition/arrow-broadhead.webp",
  "icons/weapons/ammunition/arrows-barbed-brown.webp": "icons/weapons/ammunition/arrow-broadhead.webp",
  "icons/weapons/ammunition/arrows-blunt-brown.webp": "icons/weapons/ammunition/arrows-bodkin-yellow-red.webp",
  "icons/weapons/ammunition/arrow-feather-white.webp": "icons/weapons/ammunition/arrows-fletching-white.webp",
  "icons/magic/nature/flower-glowing-pink.webp": "icons/magic/life/heart-cross-green.webp",
  "icons/magic/nature/leaf-glowing-green.webp": "icons/magic/life/heart-cross-green.webp",
  "icons/magic/nature/plant-sprout-green.webp": "icons/magic/life/heart-cross-green.webp",
  "icons/magic/nature/thorn-vines-green.webp": "icons/magic/control/debuff-chains-ropes-net-white.webp",
  "icons/magic/nature/root-vines-entangle-green.webp": "icons/magic/control/debuff-energy-snare-purple-pink.webp",
  "icons/magic/nature/sparkle-green.webp": "icons/magic/light/explosion-star-glow-blue-purple.webp",
  "icons/magic/water/wave-tsunami-blue.webp": "icons/magic/defensive/shield-barrier-blue.webp",
  "icons/magic/water/bubble-water-blue.webp": "icons/magic/water/snowflake-ice-blue.webp",
  "icons/magic/water/ice-shard-blue.webp": "icons/magic/water/snowflake-ice-blue.webp",
  "icons/magic/water/splash-water-blue.webp": "icons/magic/water/snowflake-ice-blue.webp",
  "icons/magic/air/wind-weather-tornado-blue.webp": "icons/magic/air/wind-vortex-swirl-purple.webp",
  "icons/magic/air/wind-weather-gust-blue.webp": "icons/magic/air/wind-weather-snow-gusts.webp",
  "icons/magic/air/wind-swirl-blue.webp": "icons/magic/air/wind-vortex-swirl-purple.webp",
  "icons/magic/air/fog-envelope-smoke-gray.webp": "icons/magic/air/wind-weather-snow-gusts.webp",
  "icons/magic/air/fog-envelope-smoke-blue.webp": "icons/magic/air/wind-weather-snow-gusts.webp",
  "icons/magic/earth/crack-ground-orange.webp": "icons/magic/earth/strike-fist-stone.webp",
  "icons/magic/earth/crumble-stone-tan.webp": "icons/magic/earth/strike-fist-stone.webp",
  "icons/magic/earth/petrify-stone-gray.webp": "icons/magic/defensive/armor-stone-skin.webp",
  "icons/magic/death/skull-horned-glow-ice-blue.webp": "icons/magic/unholy/silhouette-robe-evil-power.webp",
  "icons/magic/death/hand-withered-green.webp": "icons/magic/unholy/silhouette-robe-evil-power.webp",
  "icons/magic/death/skull-energy-green.webp": "icons/magic/unholy/silhouette-robe-evil-power.webp",
  "icons/magic/death/skull-energy-purple.webp": "icons/magic/unholy/silhouette-robe-evil-power.webp",
  "icons/magic/death/cloud-necrotic-purple.webp": "icons/magic/unholy/silhouette-robe-evil-power.webp",
  "icons/magic/acid/dissolve-beam-green.webp": "icons/magic/acid/dissolve-pool-bubbles.webp",
  "icons/magic/acid/swarm-bugs-green.webp": "icons/magic/acid/dissolve-pool-bubbles.webp",
  "icons/magic/acid/dissolve-metal-rust.webp": "icons/magic/acid/dissolve-pool-bubbles.webp",
  "icons/magic/acid/dissolve-pool-green.webp": "icons/magic/acid/dissolve-pool-bubbles.webp",
  "icons/magic/acid/cloud-poison-green.webp": "icons/magic/acid/dissolve-pool-bubbles.webp",
  "icons/magic/control/hypnosis-mesmerism-eye-purple.webp": "icons/magic/control/hypnosis-mesmerism-swirl.webp",
  "icons/magic/control/fear-fright-purple.webp": "icons/magic/control/fear-fright-white.webp",
  "icons/magic/control/mind-blast-purple.webp": "icons/magic/control/hypnosis-mesmerism-swirl.webp",
  "icons/magic/control/sleep-zzz-blue.webp": "icons/magic/control/debuff-chains-ropes-net-white.webp",
  "icons/magic/holy/barrier-shield-winged-gold.webp": "icons/magic/holy/prayer-hands-glowing-yellow.webp",
  "icons/magic/defensive/barrier-shield-dome-blue.webp": "icons/magic/defensive/barrier-shield-dome-blue-purple.webp",
  "icons/magic/sonic/explosion-shock-wave-purple.webp": "icons/magic/sonic/explosion-shock-wave-teal.webp",
  "icons/magic/sonic/scream-yell-blue.webp": "icons/magic/sonic/bell-alarm-red-purple.webp",
  "icons/magic/sonic/silence-mute-purple.webp": "icons/magic/sonic/bell-alarm-red-purple.webp",
  "icons/magic/sonic/sound-wave-blue.webp": "icons/magic/sonic/explosion-shock-wave-teal.webp",
  "icons/magic/movement/chevron-up-blue.webp": "icons/magic/control/buff-flight-wings-runes-blue-white.webp",
  "icons/magic/movement/chevrons-triple-yellow.webp": "icons/magic/control/buff-flight-wings-runes-blue-white.webp",
  "icons/magic/movement/shrink-down-blue.webp": "icons/magic/control/silhouette-hold-change-blue.webp",
  "icons/magic/light/orb-glowing-yellow.webp": "icons/magic/light/explosion-star-glow-orange.webp",
  "icons/magic/light/moon-crescent-blue.webp": "icons/magic/light/explosion-star-glow-blue-purple.webp",
  "icons/commodities/materials/dye-red.webp": "icons/commodities/materials/liquid-orange.webp",
  "icons/commodities/materials/slime-amber.webp": "icons/commodities/materials/liquid-orange.webp",
  "icons/commodities/bones/tooth-fang-white.webp": "icons/commodities/bones/skull-hollow-brown-red.webp"
};

/** Cambia los iconos viejos o rotos (404 en Foundry v14). @returns {Promise<number>} cuántos documentos cambió. */
export async function migrateIcons() {
  let n = 0;
  const fixItem = async (item) => {
    const id = item.flags?.[MODULE_ID]?.id;
    const baseId = item.flags?.[MODULE_ID]?.baseId;
    const mapped = BROKEN_ICON_MAP[item.img];
    const img = (id && (OLD_ITEM_ICONS.has(item.img) || mapped) && (ITEM_ICONS[id] ?? (baseId && ITEM_ICONS[baseId]))) || mapped;
    if (img && item.img !== img) { await item.update({ img }); n++; }
    for (const ef of all(item.effects)) {
      const efImg = BROKEN_ICON_MAP[ef.img];
      if (efImg && ef.img !== efImg) { await ef.update({ img: efImg }); n++; }
    }
  };
  for (const item of all(game.items)) await fixItem(item);
  for (const actor of all(game.actors)) {
    for (const item of all(actor.items)) await fixItem(item);
    for (const ef of all(actor.effects)) {
      const efImg = (ef.flags?.[MODULE_ID]?.spellAC && ef.img === OLD_SPELL_EFFECT) ? NEW_SPELL_EFFECT : BROKEN_ICON_MAP[ef.img];
      if (efImg && ef.img !== efImg) { await ef.update({ img: efImg }); n++; }
    }
  }
  return n;
}

/** Acciones que se añadieron después a armas del catálogo y que las ya repartidas no tienen. */
const LATE_ACTIVITIES = ["aaRepeater000000", "aaDoubleEnded000", "aaBayonet0000000", "aaParrying000000", "aaAim00000000000", "aaCycleAction000", "aaLiveAmmo000000"];

/**
 * Da a las armas del mundo y de las fichas las acciones que les faltan: Repetición (L&L) desde 1.69 (también en
 * armas que no son del catálogo pero tienen la propiedad) y las de Expanded Armoury que no se creaban hasta 1.70
 * (doble extremo, bayoneta, parada). Sólo añade lo que falta. Devuelve cuántas armas tocó.
 */
export async function migrateMissingActivities() {
  let n = 0, repeater = null;
  const built = new Map();
  const has = (item, key) => item.system?.activities?.has?.(key) ?? Boolean(item.system?.activities?.[key]);
  const hasPropOf = (item, key) => item.system?.properties?.has?.(key) ?? [...(item.system?.properties ?? [])].includes(key);
  const fix = async (item) => {
    // 1.73.0: el kit de armero pasa a ser la herramienta «gunsmith» de dnd5e (competencia desde la ficha, Destreza) y
    // su acción abre el banco de armero.
    if (item?.type === "tool" && item.flags?.[MODULE_ID]?.id === "ll-gunsmiths-kit") {
      const kit = buildGear(GEAR.find(g => g.id === "ll-gunsmiths-kit"));
      const update = {};
      if (item.system?.type?.baseItem !== "gunsmith") update["system.type.baseItem"] = "gunsmith";
      if (item.system?.ability === "int") update["system.ability"] = "dex";
      if (item.system?.proficient === 0) update["system.proficient"] = null;
      // 1.74.0: el icono de tenazas no existe en Foundry (404); el de la llave sí.
      if (item.img === "icons/tools/smith/tongs-steel-grey.webp") update.img = kit.img;
      if (!has(item, "aaGearUse0000000")) update["system.activities.aaGearUse0000000"] = foundry.utils.deepClone(kit.system.activities.aaGearUse0000000);
      if (Object.keys(update).length) { await item.update(update); n++; }
      return;
    }
    if (item?.type !== "weapon") return;
    const update = {};
    const id = item.flags?.[MODULE_ID]?.id;
    const entry = id ? CATALOG.find(e => e.id === id) : null;
    if (entry) {
      if (!built.has(id)) built.set(id, buildItem(entry).system.activities ?? {});
      const acts = built.get(id);
      for (const key of LATE_ACTIVITIES) if (acts[key] && !has(item, key)) update[`system.activities.${key}`] = foundry.utils.deepClone(acts[key]);
    } else if (hasPropOf(item, "aaLLRepeating") && !has(item, "aaRepeater000000")) {
      repeater ??= buildItem(CATALOG.find(e => e.id === "ll-repeating-carbine")).system.activities.aaRepeater000000;
      update["system.activities.aaRepeater000000"] = foundry.utils.deepClone(repeater);
    }
    if (!Object.keys(update).length) return;
    await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

export const UPDATE_NOTES = {
  "2.20.0": [
    "<strong>El carrito dice lo que pesa:</strong> antes de pagar se ve cuántas libras son y cómo quedaría de cargado quien compra, con la regla de carga de la mesa (la de Heridas Graves o la de dnd5e)."
  ],
  "2.19.0": [
    "<strong>Las tiendas reponen solas:</strong> en el Creador de mercaderes, Restocks. Cada día, cada 3 o cada semana. The Dry Boot viene con 3; las demás siguen como estaban hasta que lo cambies.",
    "<strong>Escasez con la Picadora de carne:</strong> una casilla en The Dry Boot para quitarla o ponerla. Se nota al momento.",
    "<strong>Corregido:</strong> si dos jugadores compraban a la vez en la misma tienda, se perdía una de las compras o se vendía dos veces lo último que quedaba.",
    "<strong>Precios de menos de 1 po</strong> en plata o cobre: 5 sp en vez de 0.5 gp."
  ],
  "2.18.0": [
    "<strong>The Dry Boot, la tienda de expedición:</strong> una plantilla nueva en el Creador de mercaderes (Outfitter). Con Expedición por Chult 1.86.0 vende todo lo suyo para el viaje: provisiones, equipo, platos, remedios y pociones. Aquí le añadimos cuerdas de seda, faroles, garfios y ropa de camino.",
    "<strong>Por estanterías:</strong> provisiones, agua y víveres, campamento, camino y canoa, ropa, botiquín y pociones. Las provisiones están siempre; lo demás cambia.",
    "<strong>Con la Picadora de carne</strong> hay menos cosas y menos unidades de cada una.",
    "<strong>Precios a tu gusto:</strong> si cambias uno en Expedición por Chult, vale en todas las tiendas y es el que se cobra, sin el 25 % de la Picadora."
  ],
  "2.17.0": [
    "<strong>Las tiendas, en la ciudad:</strong> con Expedición por Chult 1.84.0, los mercaderes que elijas salen con un botón en la tarjeta de Puerto Nyanzaru y en su ventana. Cada jugador abre la tienda en su pantalla, sin que la abras tú para todos.",
    "<strong>Rebajas de la calle:</strong> si se ganan un descuento por algo que pasa en la ciudad, los precios de ese día ya salen rebajados, y al pasar el ratón por la rebaja se lee de dónde viene.",
    "<strong>Corregido:</strong> las plantillas de taberna y de joyería creaban un mercader sin nombre."
  ],
  "2.16.0": [
    "<strong>La Tienda Patentada de Volo:</strong> una plantilla nueva en el Creador de mercaderes (Volo's Emporium). Vende doce curiosidades suyas (la pluma que mejora las historias, el verdadómetro, las botas de retirada estratégica…) y rarezas de otros libros. Es cara y compra barato.",
    "<strong>Con los otros módulos trae más:</strong> sus libros y su instrumental, de Heridas Graves 3.25.0, y mapas a sitios pequeños de Chult, de Expedición 1.83.0. Sus libros están siempre; los mapas cambian, de cuatro en cuatro.",
    "<strong>Los compendios, ordenados:</strong> el de Equipo tenía 502 cosas en una sola carpeta. Ahora los objetos mágicos van por rareza y lo demás por ropa, herramientas, pólvora, relojería, fetiches… Los conjuros van por nivel.",
    "<strong>Corregido:</strong> once nombres en inglés salían rotos, como «10) Paper Cartridges (ToH»."
  ],
  "2.15.0": [
    "<strong>Beber tiene mañana siguiente:</strong> quien se acuesta con ebriedad 3 o más se levanta con resaca durante 8 horas (desventaja en iniciativa y Percepción; con 6 o más, en todas las pruebas de característica). El tónico antirresaca de los gnomos la quita.",
    "<strong>Y se hace costumbre:</strong> al tercer día pasándose sale una salvación de Constitución CD 11. Si falla, adicción al alcohol, con su abstinencia y su cura en la clínica de Heridas Graves como las demás. Un día sin beber baja la cuenta.",
    "<strong>Las bebidas del módulo:</strong> su tarjeta trae un botón que tira la salvación y apunta la ebriedad. Quien resiste el veneno tira con ventaja.",
    "<strong>Corregido:</strong> superar o curar una adicción no la quitaba de verdad: volvía a aparecer."
  ],
  "2.14.0": [
    "<strong>Las ballestas ya no se quedan atrás:</strong> con Ataque adicional seguían disparando una vez por turno y hacían casi la mitad de daño que un arco. Ahora ese disparo suma un dado del arma y el modificador por cada ataque al que se renuncia, como en las armas difíciles de manejar. Con la dote Experto en ballestas se dispara todas las veces, como siempre. La acción que da Acelerar no suma. (Regla de la casa, a propósito.)",
    "<strong>Ballestas de repetición:</strong> la normal lleva cargador de 6 y cuesta 150 po. El chu-ko-nu y la de mano ganan el disparo con acción adicional, que era lo que prometía su nombre.",
    "<strong>Otros ajustes:</strong> la ballesta de torno hace 2d8. El átlatl nuevo cambia Tiro fuerte por Impulso (1d10): por 15 po superaba al arco largo con una mano. Los que ya tienen sus personajes no cambian.",
    "<strong>Precios:</strong> de torno 150, arbalesta 160, doble 200, de mano doble 150, de mano de repetición 200, de muñeca 60.",
    "La propiedad Recarga explica su regla al pasar el ratón."
  ],
  "2.13.1": [
    "<strong>HUD más ligero:</strong> el panel desenfocaba el mapa que tenía detrás en cada fotograma, y no se notaba. Quitarlo baja a menos de la mitad lo que cuesta tenerlo abierto. Además ya no se rehace a cada paso del token ni cuando no ha cambiado nada."
  ],
  "2.13.0": [
    "<strong>Reacciones con Midi-QOL:</strong> cada una se ofrece solo cuando toca. Bloquear y Parada, si te aciertan cuerpo a cuerpo; Desarmadora y Desdén, si fallan contra ti; Dlarun, si te dan con fuego. Antes salían todas a cada golpe. Las que dependen de otro (proteger a un aliado, Guardia) no se ofrecen: se usan desde el HUD o la ficha.",
    "<strong>Reacciones que ahora hacen algo:</strong> Defensiva suma su 1d4 a la CA; Desviar resta su dado al daño; Desviar ataques lo deja a la mitad; Desviar elementos, Dlarun, Hierro febril y el Escudo protector dan su resistencia; Acero ligado al alma, su ventaja; Armadura reactiva, su +4 a la CA. También las runas atrapaflechas y del escudo elemental. Antes solo salía un mensaje.",
    "<strong>Forja:</strong> Ráfaga, Desviar, Extremo opuesto, Afortunada, Ensangrentada, Recargar y Liberación rápida salían con un nombre interno. Ya tienen el suyo, y Ensangrentada cura sus 2d6. Los objetos que ya tenían se arreglan solos al entrar."
  ],
  "2.12.0": [
    "<strong>Bane Weapons 5e 1.1:</strong> cada arma le entrega todos sus bonos contra tipos de criatura a la vez (runa, mejora, material, aceite), con su nombre en el chat. Antes solo iba el primero.",
    "<strong>Tu bane se respeta:</strong> si le ponías uno a mano a un arma con runa o mejora, Armería lo borraba al sincronizar. Ya no, tampoco con la 1.0.",
    "<strong>Aceite condensado:</strong> con Bane Weapons, su daño duraba cinco minutos más que el propio aceite. Ahora acaban juntos."
  ],
  "2.11.9": [
    "<strong>Vino mataconjuros:</strong> era el único veneno que no pedía su salvación ni la mencionaba. Ahora pide Constitución CD 15 desde la ficha y deja un recordatorio en quien la falla.",
    "<strong>Hierba especia de mantequilla:</strong> su texto ya dice la CD (Constitución 10).",
    "<strong>Textos:</strong> once objetos hablaban de «vosotros»; ahora dicen «ustedes»."
  ],
  "2.11.8": [
    "<strong>Con Expedición por Chult 1.65:</strong> si el guía conoce el mercado negro, las tiendas y los encargos les salen más baratos, y más aún en un mercado negro. La rebaja sale en el letrero de la tienda. Además, cada alijo trae un frasco de contrabando: una droga, un veneno o un licor raro.",
    "<strong>Encargos con la Picadora de carne:</strong> cobraban menos de lo que decía el precio en pantalla. Corregido."
  ],
  "2.11.7": [
    "<strong>Con Expedición por Chult 1.63:</strong> la guía Beatrix Flint deja a punto las armas de fuego del grupo: secas, limpias y sin averías. Las saboteadas y las inservibles siguen pidiendo su banco."
  ],
  "2.11.6": [
    "<strong>Banco de armero:</strong> enseña también si el arma está mojada o desgastada por el clima, y cuántos aceites de armero te quedan (los que bajan la CD al reparar).",
    "<strong>Al cargar el mundo:</strong> si un efecto antiguo acababa de borrarse, los demás de ese personaje se quedaban sin poner al día. Corregido."
  ],
  "2.11.5": [
    "<strong>Bayonetas y culatas:</strong> golpear con un arma de fuego ya no cuenta como disparo. No gasta bala, no puede averiarla y se puede hacer aunque esté encasquillada.",
    "<strong>Panel:</strong> un arma averiada sale en rojo y apagada, con el motivo; una sucia o con la mira torcida, en ámbar. «Reparar» dice la CD y con qué herramientas la harías, y pasa a llamarse «Limpiar» cuando el arma solo está sucia.",
    "<strong>Banco de armero:</strong> el botón enseña la CD que de verdad se tira. Antes ponía 10, 15 o 20 también para las averías. Cada avería explica qué le hace al arma.",
    "<strong>Número de fallo a la vista:</strong> cuenta también la Picadora de carne y, en el panel, la munición volátil elegida. Y un arma saboteada ya no se delata en el panel: hay que examinarla en el banco.",
    "<strong>Desgaste de Expedición por Chult:</strong> el arma dañada por el clima lo dice en el panel («Desgastada 2/5») y su bono de ataque ya lo descuenta."
  ],
  "2.11.4": [
    "<strong>Pociones y remedios de Chult en las tiendas:</strong> con Expedición por Chult se venden los suyos (18 pociones y 32 remedios) y con su nombre. Antes salía una copia incompleta, con claves como «bitterBark», y sus remedios no hacían nada al usarlos.",
    "<strong>Descripciones repasadas:</strong> de más de 3.700 fichas, se han corregido las pocas que hablaban del programa: pociones de expedición, 21 lotes de equipo, flechas y virotes perforacorazas y aceite de mantenimiento."
  ],
  "2.11.3": [
    "<strong>Más de Expedición por Chult en las tiendas:</strong> con su versión 1.57.0, la tienda general y el mercader de Chult venden sus 42 objetos de viaje, y la taberna, además, sus platos especiales.",
    "<strong>Botín:</strong> pedir hierbas ya no puede dar un machete o unas botas de viaje. El equipo de Expedición sale con los consumibles."
  ],
  "2.11.2": [
    "<strong>El único Herbolario de la mesa:</strong> Expedición por Chult 1.56.0 ya no lleva su copia de las hierbas y usa este. Lo que repartió la copia se pasa aquí solo al abrir el mundo, con sus dosis, las fórmulas aprendidas y las adicciones.",
    "<strong>El equipo de viaje de Expedición</strong> (machetes, botas, mosquiteras…) vuelve a salir en la tienda general, el mercader de Chult y el botín con temática de Chult."
  ],
  "2.11.1": [
    "<strong>El veneno de las hierbas se quita solo:</strong> el de la toxicidad dura 1 hora de juego y se va al cumplirse, o con cualquier descanso. Antes se quedaba hasta que alguien lo quitara a mano.",
    "<strong>Lo que dura, se acaba:</strong> los efectos de hierbas, remedios, drogas y pociones se quitan al pasar su tiempo en el reloj del mundo, y entonces llega lo de después (el cansancio, la resaca, el 1d6 del <em>Gato de la suerte</em>, que no lo miraba nadie).",
    "<strong>Generosidad de la naturaleza</strong> avisa en el chat cuando sale el 20. Y cerrar la ventana de la salvación de toxicidad ya no cuenta como fallarla: se tira sola."
  ],
  "2.11.0": [
    "<strong>Las bebidas y remedios de Amethyst Dragon ya se usan:</strong> cervezas, vinos, ungüentos, tinturas, humos… llevaban su texto, pero ningún botón. Ahora 64 objetos gastan su dosis, tiran su curación o su salvación y ponen su efecto, y las bebidas sacan la tarjeta de intoxicación.",
    "<strong>Drogas:</strong> hacen lo suyo se supere o no la salvación contra intoxicarse, y cualquier sustancia puede enganchar, no solo las de <em>Alcohol &amp; Drugs</em>. Si descansa un jugador desde su ordenador, la borrachera baja y sale el aviso de adicción (antes, solo si descansaba el DJ).",
    "<strong>Hierbas:</strong> sin identificar no dicen qué son ni en la cabecera de la ficha ni en sus botones. Las que se arrojan no cuentan como tomadas. El cansancio de después se pone una vez, no una por ordenador conectado. La flora se gasta al usarla, los envases vacíos desaparecen y seis venenos y plantas tiran por fin su daño.",
    "<strong>Ventana del Herbolario:</strong> <em>Usar</em> tira y gasta como desde la ficha, y enseña también remedios, pociones y bebidas. La hierba que buscas a propósito llega ya identificada. Se paga con cualquier moneda. Lo que ya tienen en las fichas se pone al día solo."
  ],
  "2.10.0": [
    "<strong>Las armas de fuego se averían:</strong> todas, también las mágicas, tienen un número de fallo. Con ese número o menos en el d20 el disparo falla y se tira 1d12 en la tabla de averías: desde un chasquido hasta que el arma te reviente en las manos, pasando por una bala perdida que le da a quien esté al lado. Cada fallo sube el número en 1, hasta 5.",
    "<strong>Reparar cuesta una acción y una tirada.</strong> Con kit de armero tienes ventaja; sin herramientas, desventaja. El aceite de armero, el kit de limpieza, los descansos y el mantenimiento también cuentan. Hay un ajuste para dejarlo solo en encasquillarse o quitarlo.",
    "<strong>Fabricantes:</strong> las que se llamaban igual son ahora modelos de casas distintas: <em>Pistola de chispa Vellamo</em>, <em>de Cormyr</em>, <em>Brasamar</em>… Es nombre e historia, sin beneficios. Las que ya tienen cambian de nombre si no se lo habían cambiado ustedes.",
    "<strong>Piezas, mods y marcas, repasados:</strong> funcionan de verdad la mira táctica avanzada, la mira buscadora, el cerrojo recto, el silenciador, la recámara elemental, el enlazador etéreo, los cargadores rápidos y disparar a quemarropa sin culata. El banco de armero explica qué hace cada accesorio."
  ],
  "2.9.1": [
    "<strong>Armas de fuego, segunda vuelta:</strong> las de varios tiros pierden la propiedad <em>Carga</em>, que las dejaba en un disparo por turno (el <em>Revólver de percusión</em>, los fusiles de manivela y de torreta, el <em>Rifle de cerrojo (FB)</em>…). Las de un tiro llevan todas las mismas reglas: capacidad 1 y recargar.",
    "<strong>Precios:</strong> suben las que hacían mucho por muy poco, sobre todo las de repetición de Faz Bindlestick y de Locked &amp; Loaded. El <em>Revólver (FB)</em> pasa de 320 a 520 po."
  ],
  "2.9.0": [
    "<strong>Armas de fuego, rebalanceadas una a una:</strong> casi todas pegaban como un arco y costaban como un caballo. Un mosquete hace ahora 2d12 (antes 1d12), un revólver 2d6 o 2d8 (antes 1d10) y un rifle de cerrojo 3d8 (antes 2d8). El precio sube con lo que hace cada una. Las que ya están en el mundo se actualizan solas si siguen como venían.",
    "<strong>Ningún revólver repetido:</strong> los de antes tienen cada uno lo suyo y hay ocho nuevos: de doble acción, de marina, corto, de cañón largo, matagigantes, de metralla, de nudillera y con sable.",
    "<strong>Talleres de Gond:</strong> 24 armas nuevas, de la <em>Culebrina de mano</em> por 45 po al <em>Rifle matadinosaurios</em>, y siete mágicas con nombre, como <em>El Viejo Confiable de Garl</em>, que nunca se encasquilla. Su guía está en el manual, en <em>Armas de fuego</em>.",
    "<strong>Recargar y cuidar:</strong> la fiabilidad baja cada seis balas, no en cada recarga: un mosquete quedaba inservible a los cinco tiros. La palanca y la corredera ya no piden acción adicional, y el cerrojo pide una adicional en vez de la acción.",
    "<strong>Iconos propios:</strong> 59 dibujos nuevos. Antes, casi todas las armas de fuego compartían dos."
  ],
  "2.8.0": [
    "<strong>¿Qué arma busco?</strong> Los jugadores escriben lo que quieren («algo a una mano, con alcance y que derribe») o lo marcan, y salen las tres armas que mejor lo cumplen, con lo que le falta a cada una, su precio y la comparación con la que llevan. Está en la cabecera de la ficha y en la <em>Tienda</em>, donde busca entre lo que hay ese día y lo mete en el carrito.",
    "<strong>Equipar rivales:</strong> selecciona los tokens de los PNJ y pulsa el botón nuevo de la barra de tokens (o ábrelo desde su ficha). Guardia, pirata, cazador, guerrero chultano, goblin batiri, yuan-ti… 14 papeles, en versión corriente, veterana o de jefe. Sus armas de antes se guardan y se devuelven con un clic. Al caer, o al acabar el combate, una tarjeta solo para el DJ pasa lo que llevaban al <em>Generador de botín</em>.",
    "<strong>Forja:</strong> quitar una mejora de grado, una runa o un encantamiento deja la pieza como vino de fábrica: antes se llevaba también la propiedad, la sintonización o el crítico que ya tenía. La <em>Ballesta de repetición</em> vuelve a tener precio.",
    "<strong>Generador de botín:</strong> los materiales se aplican ahora como en la <em>Forja</em>, con su precio y sus efectos, y se pueden quitar. Las armas con Marca ya no salen siempre con la Marca al máximo, y volver a tirar un objeto da otro del mismo tipo.",
    "<strong>Tienda:</strong> estantería nueva, <em>Equipo de aventura</em>, con más de cien objetos que no vendía nadie. Lo que vale menos de 1 po se cobra en plata y cobre (una cerveza costaba una moneda de oro). Ningún mercader paga por un objeto más de lo que pide por él. Al renovar el stock, los mercaderes traen más género y sobre todo armas y armaduras: una herrería de ciudad tenía tres armas al día."
  ],
  "2.7.57": [
    "<strong>Pociones de maná:</strong> al beberlas tiran solas y una ventana deja marcar qué espacios de conjuro vuelven, con la cuenta de los niveles que quedan. Si no serviría de nada (sin espacios gastados, o ya tomaste una desde el último descanso largo), avisa y no se gasta.",
    "<strong>Munición viva:</strong> el cañón tiene por fin su botón, <em>Cargar con una criatura</em>. Pregunta si quiere; si no, sale la tirada enfrentada, y en su turno otra para que intente salir. Al disparar, una tarjeta le aplica el daño y la prueba del aterrizaje.",
    "<strong>Munición de asedio de Arcanis, como en el libro:</strong> la carmesí es una <em>bola de fuego</em> de nivel 6 (no un muro), la amarilla una <em>plaga de insectos</em> y la negra y carmesí <em>oscuridad</em> con <em>bola de fuego</em>. Los ocho silbatos de monstruo bajan a su rareza y precio.",
    "<strong>41 objetos de Arcanis con su botón:</strong> silbatos y figurillas invocan a sus criaturas; cuernos, anillos, capas, tiaras, el <em>Reloj de arena de Kroneus</em>, la <em>Moneda de Larissa</em>, el <em>Puente pétreo</em>… lanzan o hacen lo que antes solo estaba escrito.",
    "<strong>Textos:</strong> la munición, las armas de fuego mágicas y varias piezas de equipo que solo tenían una frase cuentan ya algo más; 50 fichas en inglés que iban en un bloque tienen sus habilidades en lista, como en español; y nadie os manda ya a un capítulo o a una página del libro.",
    "<strong>Pruebas del módulo:</strong> comprueban también las pociones: beber, acabarse, la resaca, la cura y las de maná."
  ],
  "2.7.56": [
    "<strong>Arcanis, comparado con el libro entero:</strong> 142 objetos de <em>Forged in Magic</em> tenían mal la rareza, la sintonización o el precio, y diez de <em>Tome of Heroes</em> no decían que piden sintonización: revisa las que ya llevan puestas. También se corrigen textos cortados o mezclados y vuelve la historia de <em>Culdari</em>, <em>Rompetierras</em>, <em>Hoja de Natüs</em>, <em>Beso de Beltine</em> y otras armas.",
    "<strong>Pociones que ahora hacen algo:</strong> <em>Elixir de furia</em>, <em>Furia roja</em>, <em>Pujanza</em>, <em>Aceite de desvío</em>, <em>Nervios de acero</em>, <em>Alerta sobrenatural</em>, <em>Tigre sagrado</em>, <em>Ungüento voei</em>, <em>Pinturas de guerra</em>… ponen su efecto. Si dejan cansancio al acabar, sale una tarjeta para aplicarlo.",
    "<strong>Elixir de salud, Poción de vitalidad y Sales aromáticas</strong> quitan de verdad las condiciones que dicen.",
    "<strong>Botellas, bombas y cristales</strong> que se lanzan tiran su ataque y su daño. <strong>Fetiches y polvos</strong> de Arcanis tienen botón y se deshacen al gastarse.",
    "<strong>Nuevas acciones:</strong> <em>Flautas del juglar loco</em>, <em>Collar y llave de sumisión</em>, <em>Horquillas de peinado prensil</em>, <em>Amuleto de los fieles</em>, <em>Guantes del diplomático</em>, <em>Honda buscadora</em> y otros.",
    "<strong>Runas de Arcanis:</strong> <em>Aguante</em> y <em>Serenidad</em> dan la ventaja que prometen (daban un +2). Cada runa, kit y lingote explica en su ficha qué hace en la Forja.",
    "<strong>Fichas con más vida:</strong> más de 600 armas y armaduras corrientes cuentan quién las usa y para qué, en español y en inglés, y desaparecen las notas internas del módulo.",
    "<strong>Lo ya repartido</strong> se pone al día solo al entrar el DJ. Los textos que hayas retocado a mano se respetan; para renovarlos también, usa <em>Actualizar objetos</em> en la ventana de actualización."
  ],
  "2.7.55": [
    "<strong>Con rebordes baja la CA de verdad:</strong> al impactar a quien lleva armadura intermedia o pesada, su CA baja 1 (sin acumularse). <strong>Irrompible (armadura)</strong> protege de esto y de <em>Destrozadora</em>.",
    "<strong>Armaduras que se reparan:</strong> una armadura dañada gana la acción <em>Reparar armadura</em> (1 hora, herramientas de herrero o de peletero, CD 10 + los puntos perdidos). Si la usa el DJ, queda reparada sin tirada.",
    "<strong>Ensangrentada</strong> cura 2d6 sola cuando la víctima cae a 0. <strong>Afortunada</strong> ofrece repetir el ataque al fallarlo, y la flecha o la bala del fallo vuelve.",
    "<strong>Bomba pegajosa:</strong> ya no estalla ni ataca. Salvación de Destreza CD 12 o apresado; se suelta con Atletismo CD 12, también un aliado. Se gasta al lanzarla.",
    "<strong>Redes:</strong> el <em>Lanzarredes</em> y la <em>Red cazarratas</em> no apresaban; ahora sí, y cada red dice cómo salir de ella.",
    "<strong>54 armas</strong> hablaban de una «Maestría» de las reglas de 2024 que no hacía nada: fuera del texto. Todas conservan sus propiedades, y ocho que se quedaban cortas ganan otra: <em>Maza tachonada</em> (Veloz), <em>Jabalina pesada</em> (Impulso 1d10), <em>Ballesta de torno</em> (Demoledora), <em>Lanzador de jabalinas</em> (Afianzada 1d12), <em>Clava nudosa</em> (Pendenciera), <em>Martillo de cantero</em> (Con asta), <em>Hachuela</em> (Diestra) y <em>Lanzarredes</em> (Enredadora).",
    "<strong>Recuperado de Forged in Magic:</strong> <em>Culdari</em>, <em>Rompetierras</em>, <em>Daga de Yig</em>, <em>Cabezas de bronce</em>, <em>Bastón de las nubes</em>, <em>Cuerno de tormenta</em>, <em>Anillo de bilocación</em>, <em>Vara del segador</em>, <em>Aceite santificado</em>, <em>Armadura de torneo</em> y otros tenían el texto cortado o equivocado. Ahora dicen y hacen lo del libro.",
    "<strong>Lo ya repartido</strong> se pone al día solo al entrar el DJ."
  ],
  "2.7.54": [
    "<strong>Panel de armas:</strong> las acciones de las armas mágicas llevan un icono según lo que hacen (conjuro, salvación, ataque, curación, invocación…) y se apagan cuando ya no quedan cargas para usarlas.",
    "<strong>La última flecha mágica también cuenta:</strong> la munición que da una acción al impactar (<em>Llama verde</em>, <em>Flecha perforadora</em>, <em>Flechas de gusanos</em>, <em>Virote nocturno de Mabar</em>…) se queda en la ficha con 0 en vez de desaparecer antes de poder usarla.",
    "<strong>Arma sagrada:</strong> la salvación contra un conjuro lanzado desde un objeto ya no puede fallar al buscar de dónde viene; y una tarjeta cuyo objeto ya no existe lo avisa en vez de no hacer nada.",
    "<strong>El manual y la tienda dicen lo mismo:</strong> las tablas de armas del manual enseñaban el precio, el daño y las propiedades de antes de los ajustes (el <em>Trabuco</em>, 750 po en vez de 300).",
    "<em>Ballesta de relojería</em> y <em>Mosquete giratorio enano</em>: afianzarse no cambiaba nada; ahora suben a 1d10, como la ballesta ligera.",
    "La ficha del <em>Martillo traliano</em> corriente llevaba el texto de su versión mágica."
  ],
  "2.7.53": [
    "<strong>Las armas mágicas hacen lo que dice su texto.</strong> Las que pegan más a muertos vivientes, infernales, celestiales, troles o al lanzarlas lo suman solas contra el objetivo marcado. Con un 20, al impactar o al dejar a alguien a 0, sale una tarjeta con el botón de lo que toca (el veneno de <em>Muerteverde</em>, el destello de <em>Fuego nocturno</em>…). Sus conjuros y cargas están entre las acciones.",
    "<strong>Más de 180 objetos maravillosos</strong> (anillos, capas, bastones, varitas, brazales, cuernos…): resistencias, ventajas y bonificadores al equiparlos, y sus conjuros y cargas para usarlos con un clic.",
    "<strong>Munición mágica:</strong> <em>Escalofriante</em> impide curarse, <em>Guiadora</em> da ventaja al siguiente ataque, <em>Rompeconjuros</em> estorba la concentración, dos <em>Perseguidoras</em> dan ventaja, <em>Flecha de fase</em> ignora la cobertura…",
    "<strong>Mejoras de la forja que no hacían nada:</strong> <em>Sagrada</em> da ventaja contra conjuros a ti y a tus aliados a 15 pies, <em>Desafiante</em> convierte un crítico en golpe normal, <em>Repetidora</em> ofrece el segundo virote tras un crítico, <em>Bolsillo de contención</em> crea un contenedor de verdad e <em>Irrompible</em> evita que el arma de fuego se rompa. <em>Frenadora</em>, <em>De salto</em> y <em>Disfrazada</em> tienen su acción o su aviso.",
    "<strong>Salvaciones que no ponían el estado:</strong> las granadas cáscara de destello y de polvo ciegan, la <em>Red (AD)</em> apresa, las <em>Flechas de hechizo</em> hechizan, <em>Soporífera</em> duerme y <em>Gancho aturdidor</em> aturde.",
    "<strong>Daño corregido</strong> en trece armas de <em>Forged in Magic</em> que no coincidían con su texto: <em>Ira</em> 2d8 de fuego, <em>Inquebrantable</em> 2d8 de relámpago y 2d8 de trueno, <em>Madre de las Sombras</em> 1d10, <em>Fuego nocturno</em> hace daño radiante…",
    "Los que ya tengan tus personajes se actualizan solos, sin tocar las cargas gastadas ni lo que hayas cambiado a mano."
  ],
  "2.7.52": [
    "<strong>Armas Difíciles de manejar (Ultramandoble, Espada sierra, Akanabo…):</strong> solo dejan atacar una vez por turno, y desde el nivel 5 hacían menos daño que un mandoble. Ahora, si tienes Ataque adicional, ese golpe suma un dado del arma y tu modificador por cada ataque al que renuncias. Se calcula solo y sale explicado en la tarjeta.",
    "<strong>Ultramandoble:</strong> además es Demoledor (doble daño a puertas y muros) y puede derribar de un golpe (Zancadilla).",
    "<strong>Mandoble colosal</strong> (1500 po, Fuerza 20): 2d10 en vez de 2d8, y con Impulso, 3d10.",
    "<strong>Armas a dos manos que pegaban como una daga:</strong> suben un dado el Kau sin ke, el Kyōgetsu-shōge, el Sodegarami, la Pértiga atrapahombres y el Tridente de pescador; la Escopeta chatarra goblin pasa de 1d4 a 1d8."
  ],
  "2.7.51": [
    "<strong>Cada arma tiene su motivo.</strong> Más de 80 armas normales ganan propiedades de las que ya había: el <em>Arco largo</em> y la <em>Jabalina</em> ignoran la desventaja a largo alcance, el <em>Arco corto</em> y la <em>Ballesta de mano</em> disparan sin desventaja con un enemigo encima, la <em>Guadaña</em> derriba, la <em>Sartén</em> desvía golpes… Ninguna arma sobra ya por culpa de otra más barata.",
    "<strong>La tienda lo enseña también en las armas:</strong> sus ventajas y sus pegas bajo cada una, y al abrirla, lo que ganas y lo que pierdes frente a la que llevas.",
    "<strong>Zancadilla, arreglada:</strong> su CD usaba la característica de lanzar conjuros; ahora usa Fuerza o Destreza, la mejor, y al fallar el objetivo queda derribado.",
    "<strong>Desarmar:</strong> las armas de <em>Guantelete</em> y <em>Vestidas</em> ya cuentan como imposibles de quitar. <em>Apresadora</em> tiene su botón.",
    "<strong>Precios:</strong> las armas de pólvora básicas bajan (Trabuco 750 → 300 po, Pistola de pólvora 250 → 150…) y suben el Bastón-pistola (220) y el Rifle de ráfaga (1200), que hacían demasiado por poco.",
    "Las del módulo que ya tengan tus personajes ganan sus propiedades solas, una única vez: si quitas alguna a mano, no vuelve. Las normales de dnd5e se cambian en <em>Actualizar armas de las fichas</em>."
  ],
  "2.7.50": [
    "<strong>Cada armadura tiene su motivo.</strong> Las normales, clásicas incluidas, traen ahora propiedades de las que ya había en la forja: el <em>Cuero</em> es Articulado (+1 a la iniciativa), la <em>Coraza</em> es Transpirable, las <em>Placas</em> están Endurecidas, el <em>Camisote</em> es Ocultable… La CA no cambia.",
    "<strong>La tienda lo enseña:</strong> bajo cada armadura salen sus ventajas y sus pegas, y al abrirla ves lo que ganas y lo que pierdes frente a la que llevas puesta.",
    "<strong>Propiedades que eran solo texto y ya funcionan:</strong> <em>Endurecida</em> para sola el primer crítico, <em>Acolchada</em> devuelve un Dado de Golpe más al descansar, <em>Empaladora</em>, <em>Bruñida</em> y <em>Liberación rápida</em> tienen su botón, <em>Decorada</em> sirve de canalizador y <em>Aparatosa</em> frena al trepar y nadar.",
    "<strong>Calor de Chult:</strong> con Expedición 1.55.2, una armadura Transpirable no pide salvación por el calor.",
    "<strong>Precios:</strong> suben las que daban demasiado por poco (Placas de quitina 1700 po, Piel de centinela 1600, Caparazón blindado 3800, Tachones recios 75, Escudo torre de bastión 90…).",
    "Las del módulo que ya tengan tus personajes ganan sus propiedades solas. Las normales de dnd5e se cambian en <em>Actualizar armas de las fichas</em>."
  ],
  "2.7.49": [
    "<strong>Las armaduras y escudos mágicos ya hacen lo que dicen.</strong> 52 piezas de Nybor y Forged in Magic traen sus resistencias, ventajas, conjuros, reacciones y cargas listas para usar en la ficha: antes casi todas eran solo texto. Las que piden sintonización solo funcionan sintonizadas.",
    "Las que ya tengan tus personajes se ponen al día solas, sin perder las cargas gastadas.",
    "<strong>Defensas arregladas:</strong> <em>Atrapa-flechas</em>, <em>Protegida</em>, la adamantina y los encantamientos defensivos de Nybor no contaban contra armas corrientes ni ataques naturales de monstruos. Ahora sí.",
    "<strong>Escudos arreglados:</strong> <em>Arraigada</em> (Pavés, Escudo torre), <em>Aligerada</em> (Broquel de duelo) y la Intimidación de los pinchos no hacían nada en un escudo. Ojo: <em>Arraigada</em> también da su desventaja en pruebas y salvaciones de Destreza, como dice su ficha.",
    "Dos fichas a las que les faltaba el final (<em>Armadura de torneo</em> y <em>Hermandad de la Cicatriz</em>) están completas; el libro no trae el texto entero, así que el efecto de la de torneo es una propuesta del módulo."
  ],
  "2.7.48": [
    "Al día con Expedición por Chult 1.55 (dados 3D). En la armería no cambia nada."
  ],
  "2.7.47": [
    "<strong>Ataques sin dados de daño, arreglado:</strong> si una iniciativa pedida con Flash Rolls se quedaba a medias, Flash Rolls borraba las tarjetas de ataque de ese personaje. Ahora se quita sola la marca que dejaba."
  ],
  "2.7.46": [
    "Las adicciones ya no salen en la clínica con una fecha imposible («día 864000»)."
  ],
  "2.7.45": [
    "La clínica de Heridas Graves enseña las adicciones por su nombre."
  ],
  "2.7.44": [
    "<strong>Arma improvisada y manos del HUD:</strong> al elegir una opción, la ventana ya no puede desplazarse y dejar un hueco vacío (pasaba en la de elegir guía de Expedición)."
  ],
  "2.7.43": [
    "<strong>Doce remedios de la selva nuevos</strong> en el Herbolario, uno por cada enfermedad que añade Expedición por Chult 1.54.0: fiebre amarilla, chikungunya, rabia, tifoidea y las demás.",
    "La malaria y el dengue se llaman así en todas partes (antes, «paludismo» y «fiebre quebrantahuesos»)."
  ],
  "2.7.42": [
    "<strong>Manuales al día</strong>, el del módulo y el del Herbolario: identificar hierbas, recubrir armas, pruebas del módulo, plantillas de botín y todos los ajustes.",
    "<strong>Se leen bien:</strong> las descripciones de objetos mágicos, aceites, runas y conjuros salían con asteriscos y almohadillas. Ahora llevan sus títulos, listas y negritas.",
    "<strong>Página nueva:</strong> «Equipo y materiales por libro». Antes todo ese equipo estaba dentro de la página de Galore, que pesaba tanto que costaba abrirla.",
    "El índice enlaza todas las páginas, y los conjuros de Arcane Artillery y Arcanis enseñan su alcance."
  ],
  "2.7.41": [
    "<strong>Identificar hierbas desde el HUD:</strong> si el personaje lleva hierbas sin identificar, sale un botón con cuántas son. Abre el Herbolario en «Usar / Tinturas».",
    "<strong>Lo que forrajea Expedición por Chult</strong> (1.53.0 o posterior) llega aquí y se puede identificar. También las hierbas medicinales a granel, que ahora piden identificarse.",
    "<strong>En montones:</strong> las iguales sin identificar van juntas (un intento, no uno por hoja) y, al reconocer una, se reconocen todas.",
    "<strong>Arreglos:</strong> la pestaña de la botica delataba las plantas sin identificar; ya no se pueden usar desde la ficha sin saber qué son; identificarlas desde la ficha de dnd5e también pone su nombre."
  ],
  "2.7.40": [
    "<strong>Pociones, drogas, hierbas y borrachera:</strong> sus ventajas y desventajas vuelven a funcionar. Midi-QOL retiró parte de las claves que usaban y AC5E las aplicaba a más tiradas de la cuenta (la coca daba ventaja en <em>todas</em> las salvaciones, no solo en Constitución). Ahora usan los campos propios de D&amp;D 5e y cada una toca solo lo que dice.",
    "<strong>Con condición:</strong> la ventaja en Sigilo con luz tenue (aceite de sombra, seda sombría…) y contra veneno (piedra azul, irtios…) no saltaba nunca; ya sí, con AC5E.",
    "<strong>Borrachera:</strong> perder la competencia en habilidades se notaba en el texto pero no en la tirada; corregido.",
    "<strong>También:</strong> el aceite de brillo argénteo hace que el arma cuente como plateada, la reducción de daño arcana reduce, y el arbusto adormecedor da sus PG temporales.",
    "<strong>Lo ya repartido</strong> se pone al día solo al entrar el DJ."
  ],
  "2.7.39": [
    "<strong>Daño de propiedades, mejoras, runas, encantamientos, marcas, aceites y munición:</strong> si Midi-QOL, AC5E o la ventana de daño rehacen la tirada, todo vuelve a su sitio una sola vez: dados, bonos, tipo de daño, propiedades (mágica, plata, adamantina) y notas. Se perdían las armas y munición que cambian el tipo, la munición que sustituye el daño y lo que da otro objeto equipado; <em>Demolición</em> y <em>Asedio</em> podían contar el daño dos veces.",
    "<strong>Ventajas y desventajas del arma:</strong> ahora cambian el dado también en las tiradas rápidas y salen marcadas en la ventana (antes solo se leía el motivo). <em>A quemarropa</em>, <em>Combate cercano</em> y <em>Vuelo certero</em> quitan de verdad la desventaja de Midi-QOL.",
    "<strong>Críticos:</strong> el daño extra de <em>Mejora marcial</em> no llegaba a la tirada; <em>Cruel</em> no sumaba si el arma ya tiraba ese mismo dado; <em>Atronadora</em> y el <em>Rifle matador feroz</em> cuentan también el crítico elegido en la ventana; <em>Acero lavado por las olas</em> bajaba la CA con cualquier golpe y ahora solo con un crítico.",
    "<strong>Arco corazón de tormenta:</strong> le faltaba su 1d6 de relámpago. El disparo preciso al torso amplía el crítico y la culata hidráulica ya no cuenta ataques al redibujar la ventana."
  ],
  "2.7.38": [
    "<strong>Textos de Expedición</strong> igualados con la 1.50.73 y la CD de venenos, adicciones y toxicidad en el idioma de la mesa (salía «CD» en inglés)."
  ],
  "2.7.37": [
    "<strong>Daño que se pegaba a otra actividad:</strong> al usar una segunda actividad de la misma arma en los 15 segundos siguientes a un ataque, se le sumaba el daño extra de ese ataque; ya no.",
    "<strong>Generador de botín:</strong> el botón de importar preajustes sale también cuando aún no hay ninguno, y la tabla exportada usa el nombre de cada resultado (Foundry 14).",
    "<strong>Textos de Expedición</strong> igualados con la 1.50.72 y compendios regenerados con esta versión."
  ],
  "2.7.36": [
    "<strong>Descripciones pulidas (ES/EN):</strong> añadida la descripción de <em>Estuche impermeable para pólvora</em> (<code>waterproof-case</code>) y corregido <em>Aceite de armero</em> (<code>gunsmith-oil</code>) para indicar que es exclusivo de armas de fuego (sin ballestas).",
  ],
  "2.7.35": [
    "<strong>Pulido del tooltip de arma rota en el HUD:</strong> importado <code>misfireOf</code> en <code>scripts/apps/hud.mjs</code> para que el tooltip de arma de fuego rota muestre la CD real (<code>CD 10 + fallo</code>, más <code>+2</code> en Meatgrinder) en vez de <code>CD 10</code> fijo."
  ],
  "2.7.34": [
    "<strong>Tooltip inteligente de reparación y Estuche impermeable:</strong> el chip de arma rota en el HUD detecta <em>Aceite de armero</em> (exclusivo de armas de fuego), herramientas de hojalatero o reparación sin prueba (Asinine); añadido el objeto <em>Estuche impermeable para pólvora</em> (5 po, 1 lb) que protege armas de fuego de la lluvia salvo inmersión forzada."
  ],
  "2.7.33": [
    "<strong>Sincronización bidireccional de <em>Medica Plantarum</em>:</strong> al identificar un espécimen desde el Herbolario de Armas Ampliadas, también queda registrado en <code>expedicion-chult.mpSeen</code> si el módulo está activo."
  ],
  "2.7.27": [
    "<strong>Mantenimiento interno:</strong> versión sincronizada y ventanas del botín abiertas como pide Foundry 14."
  ],
  "2.7.26": [
    "<strong>Encargos en curso siempre visibles en la Forja (fix DJ):</strong> quitada la condición <code>st.m ?</code> en <code>scripts/apps/forge-app.mjs:1127</code> que ocultaba la caja <strong>In progress</strong> (y los botones del DJ <strong>Deliver / Cancel</strong>) cuando la Forja se abría de forma directa sin venir de un mercader concreto."
  ],
  "2.7.25": [
    "<strong>Iconos 404 corregidos en Foundry v14:</strong> sustituido <code>icons/commodities/treasure/chest-wooden-gold.webp</code> (incluido el <code>onerror</code> fallback de <code>loot-app.mjs</code>) por <code>icons/svg/chest.svg</code>, y <code>shield/buckler-wooden-round-brown</code> en <code>tome-of-heroes.mjs</code> por <code>icons/svg/shield.svg</code>."
  ],
  "2.7.24": [
    "<strong>Historial reciente (<code>lootHistory</code>)</strong>: guarda automáticamente los últimos 10 botines generados en el <em>Loot Creator</em> para restaurarlos en un clic o vaciar la lista.",
    "<strong>Exportar a <code>RollTable</code></strong>: botón en el pie del botín para convertir la tirada actual en una tabla nativa tirabile de Foundry VTT (<code>1dN</code>) con nombres, cantidades e iconos.",
    "<strong>Presets personalizados completos</strong>: ahora se pueden <strong>renombrar</strong> (<code>✎</code>) y <strong>exportar/importar por JSON</strong> entre campañas o mundos."
  ],
  "2.7.23": [
    "<strong>Presets agrupados y personalizados (<code>scripts/apps/loot-app.mjs</code>, <code>scripts/settings.mjs</code>, <code>styles/workbench.css</code>)</strong>: los 19 presets del <em>Loot Creator</em> se muestran ahora en tres grupos (<em>Grado</em>, <em>Especialidades</em> y <em>Temáticos y raros</em>); además el DJ puede <strong>guardar y eliminar sus propios presets</strong> (<code>customLootPresets</code>).",
    "<strong>Opción «Evitar duplicados» (<code>scripts/loot.mjs</code>)</strong>: activada por defecto en <code>generateLoot()</code> y en <em>Más opciones</em>, para que las tiradas de varios materiales, hierbas o drogas no repitan objetos mientras queden opciones únicas.",
    "<strong>Pruebas (<code>tests/loot-presets.test.mjs</code>)</strong>: nuevas verificaciones para los temas <code>healing</code> y <code>blacksmith</code>, <code>noDuplicates</code> y el preset <em>Herrero</em>."
  ],
  "2.7.20": [
    "Añadidos <strong>9 presets nuevos</strong> (<em>Herrero / Forja</em>, <em>Solo minerales</em>, <em>Solo drogas y licores</em>, <em>Solo curaciones</em>, <em>Solo hierbas</em>, <em>Supervivencia en Chult</em>, <em>Contrabando exótico</em>, <em>Cripta y no muertos</em> y <em>Alijo de la Suboscura</em>) y los temas <code>healing</code> y <code>blacksmith</code>.",
    "Los presets temáticos respetan tu <code>Encounter tier</code>, <code>Maximum rarity</code> y <code>1×–4×</code> actuales; solo los presets de grado (<em>Minion</em>, <em>Boss / Elite</em>, <em>Legendary Hoard</em>) cambian Tier y rareza.",
    "Corregido el resaltado CSS <code>.aa-wb-chip.is-active</code> en <code>styles/workbench.css</code> y añadidos tooltips distintivos en cada chip."
  ],
  "2.7.18": [
    "Sincronización de los <strong>20 remedios herbales</strong> de <code>expedicion-chult</code> con sus <code>_id</code> fijos de 16 caracteres y paridad ES/EN."
  ],
  "2.7.17": [
    "<strong>Pulidora de identificación en la ficha de Foundry (<code>dnd5e 6.1.2</code>)</strong>: <code>giveHamundHerb()</code>, <code>giveMpIngredient()</code> y <code>giveWildHerbalMed()</code> ahora también rellenan <code>system.unidentified.description</code> al crear el ítem oculto y <code>identifyHamundHerb()</code> lo limpia al identificarlo, evitando descripciones vacías o incongruencias al abrir la ficha directamente fuera del panel del Herbolario.",
    "<strong>Pulidora de <em>Medica Plantarum</strong></em>: el resumen de la bolsa (<em>Pouch</em>) en la pestaña <em>Medica Plantarum</em> ahora separa los ingredientes ya identificados de los pendientes (<code>+N sin identificar</code>), y el forrajeo directo (<code>_doMpForage</code>) tampoco revela el nombre real en el chat cuando la identificación está activa."
  ],
  "2.7.16": [
    "<strong>Identificación unificada de hierbas e ingredientes</strong>: cuando <strong>Identificar hierbas en descansos</strong> está activo, <code>giveMpIngredient()</code> (<em>Medica Plantarum</em>) y <code>giveWildHerbalMed()</code> (<em>Herbal Medicine</em> silvestre) ahora también entregan los hallazgos <strong>sin identificar</strong> (sin marcar <code>mpSeen</code> ni revelar nombre/efecto en el chat), aparecen en la pestaña <strong>Usar / Tinturas</strong> con los botones <strong>Identificar</strong> y <strong>Revelar (DJ)</strong> usando el mismo presupuesto de descansos, y <code>identifyHamundHerb()</code> revela cualquiera de los tres pools.",
    "<strong>Protección de recetas</strong>: <code>mpMatchIngredients()</code> ignora ingredientes de <em>Medica Plantarum</em> que sigan sin identificar."
  ],
  "2.7.15": [
    "<strong>Compatibilidad dnd5e 6.1.2 (Médica Plantarum)</strong>: actualizadas las 8 claves de ataque en <code>scripts/herbolario/data/medica-plantarum.mjs</code> de <code>system.bonuses.{mwak,rwak,msak,rsak}.attack</code> a <code>system.rolls.attack.{mwak,rwak,msak,rsak}.bonus</code> para eliminar los avisos de depreciación en consola."
  ],
  "2.7.14": [
    "<strong>Traducciones (<code>lang/es.json</code>, <code>lang/en.json</code>):</strong> eliminadas las 7 claves huérfanas de Flash Token Bar heredadas de <em>Expedición por Chult</em> (<code>EXP.Save.RollAll</code>, <code>EXP.Save.RollFlash</code>, <code>EXP.Settings.flashAuto.{Name,Hint}</code>, <code>EXP.Tip.card.exp-save-all</code>, <code>EXP.Tip.flashCamp</code>, <code>EXP.Tip.flashMarch</code>).",
    "<strong>Compatibilidad (<code>module.json</code>):</strong> añadido <code>\"verified\": \"6.1.2\"</code> para <code>dnd5e</code>."
  ],
  "2.7.13": [
    "Con <em>Expedición por Chult</em> 1.42.0, el forrajeo del Herbolario usa el clima del día: la humedad y las esporas lo facilitan y el calor extremo lo dificulta."
  ],
  "2.7.12": [
    "<strong>Recubrimientos a la vista en el HUD de armas:</strong> el aceite, la hierba y el veneno que lleva un arma salen en su casilla de la barra de BG3 con lo que les queda (minutos u horas de juego, o golpes del veneno) y una barra que se vacía; si lleva más de uno, «+N». En el panel propio, una ficha por recubrimiento con su nombre, lo que queda y su barra. Se actualiza solo al pasar el tiempo del mundo.",
    "Las armas con cargas propias (usos) enseñan las que les quedan en la esquina de su casilla y en el panel, sin abrir la ficha; en rojo cuando no queda ninguna."
  ],
  "2.7.11": [
    "<strong>Arreglos que encontraron las Pruebas del módulo en tu mundo:</strong> quitar un <em>material</em> (aurorum, dlarun, hierro febril, mournlode morado, zardazik…) dejaba su acción en el arma; quitar un <em>arcano</em> o un encantamiento de <em>Nybor</em> que da bonificador (+1 de arma, escudo, armadura o munición) lo dejaba puesto; la <em>munición asesina</em> arcana no se podía aplicar (su acción tenía un identificador mal formado); y la tarjeta de salvación del <em>veneno al impactar</em> no salía (el nombre del estado).",
    "La migración que quita el bonificador mágico de la munición que solo da bonificador al ataque ahora sí lo quita.",
    "Si una prueba falla, el informe dice también en qué archivo y línea saltó el error."
  ],
  "2.7.10": [
    "<strong>Pruebas del módulo: ahora también la Forja.</strong> Prueban <em>todas</em> las mejoras, materiales, encantamientos (E), arcanos, de Nybor, piedras rúnicas, marcas y marcas y calidades de armas de fuego (unas 850): cada una se aplica a una pieza limpia, se pasa por el motor de combate y se quita, comprobando que la pieza vuelve a estar igual. Puede tardar uno o dos minutos; la ventana dice qué está probando.",
    "<strong>Arreglos que encontraron esas pruebas:</strong> quitar una <em>piedra rúnica</em> o todas las <em>marcas</em> dejaba el arma mágica para siempre; las marcas dejaban además <em>Arrojadiza</em>, <em>Retornable</em> o <em>Alcance</em> y el alcance cambiado. <em>Desencantar</em> los arcanos dejaba <em>Retornable</em> (Vínculo con el arma), <em>Foco</em> (Arma foco), la sintonización y el alcance de <em>Extender</em>. Quitar un módulo arcano de arma de fuego dejaba la sintonización. Quitar la <em>madera oscura</em> de un arco le quitaba <em>Pesada</em>, y quitar <em>Maestra forjada</em> de una armadura dejaba su reducción de daño.",
    "<strong>Una sola cuenta de la propiedad mágica</strong> para todo el módulo (encantamientos, arcanos, Nybor, runas, marcas, materiales, mejoras y recubrimientos): el arma sigue siendo mágica mientras le quede algo que la haga mágica, y deja de serlo al quitar lo último, salvo que ya lo fuera. En armas de versiones anteriores sin ese dato, la propiedad se conserva para no quitársela a un arma mágica."
  ],
  "2.7.9": [
    "<strong>Nuevo: Pruebas del módulo.</strong> En los ajustes del módulo (y con un botón en el Actualizador) el DJ puede comprobar dentro de su mundo que todo funciona: versiones y módulos de la mesa, datos (venenos, aceites, hierbas, compendios, textos de su idioma), <em>cada propiedad de arma</em> pasada por el motor de combate con un arma real, aceites, hierbas y venenos aplicados a un arma, la propiedad mágica al caducar, el veneno al impactar y la intoxicación.",
    "Usa un personaje temporal que se borra al terminar, y las tarjetas de las pruebas no salen al chat: no cambia nada de tu mundo. Si algo falla, dice qué y en qué arma; con <em>Copiar informe</em> lo puedes pegar para revisarlo."
  ],
  "2.7.8": [
    "<strong>La salvación de un arma recubierta sale aunque no tengas objetivo seleccionado.</strong> Si impactas sin seleccionar a nadie, la tarjeta del aceite, la hierba o el veneno habla de «la criatura impactada» y su botón tira la salvación del token que tengas seleccionado al pulsarlo (o del marcado como objetivo). Si la hierba solo sirve contra un tipo de criatura o no afecta a quien resiste un daño, la tarjeta lo dice. El veneno se gasta igual, porque el golpe entró.",
    "<strong>En un arma solo se untan venenos de herida</strong> (veneno drow, de serpiente, de guiverno, de araña, saliva de necrófago…), como dice cada ficha. Los de contacto, ingeridos o inhalados (sangre de asesino, suero de la verdad, humo de othur…) se usan con su propia acción y ya no aparecen en <em>Recubrir arma</em>. El <em>Basic Poison</em> del SRD se sigue untando."
  ],
  "2.7.7": [
    "<strong>Aceites, hierbas y venenos de arma, con una misma base.</strong> Comparten qué armas se pueden recubrir, cuándo caducan y quién hizo mágica el arma.",
    "<strong>Arreglado:</strong> volver a untar un aceite (o mezclar aceite e hierba en la misma arma) podía dejarla <em>mágica para siempre</em>, o quitarle la propiedad mágica mientras aún le quedaba un recubrimiento. Ahora sigue siendo mágica mientras le quede alguno y deja de serlo al acabarse todos; un arma mágica de por sí no la pierde nunca.",
    "<strong>Venenos de arma:</strong> la salvación sale <em>al impactar</em>, no al atacar, con un botón que tira la salvación de la víctima y aplica el estado si falla, y el daño del veneno para tirarlo. Fallar el ataque ya no gasta el veneno. Solo se untan en armas cortantes o perforantes (o munición), y los venenos que solo hacen daño (serpiente, guiverno, gusano púrpura…) ya no marcan al objetivo como envenenado.",
    "<strong>HUD:</strong> botón <em>Recubrir arma</em> con todo lo que tengas para untar (aceites, hierbas identificadas y venenos), botón para limpiar la hierba de un arma, y la Forja muestra también la hierba o el veneno que lleva."
  ],
  "2.7.6": [
    "<strong>Recubrir armas con hierbas, de verdad.</strong> Las 19 hierbas de Hamund que se untan en un arma o munición (<em>Icicle Moss</em>, <em>Fire Flower</em>, <em>Mud Bane</em>, <em>Nature's Curse</em>, <em>Silver Root</em>…) ya no se «toman»: al usarlas eliges el arma o la munición y el motor de la Armería hace el resto mientras duren, como con los aceites. Suma el daño extra (+1d8 de su tipo, solo al primer impacto de cada turno), pide la salvación de la víctima al impactar con su botón (y aplica <em>envenenado</em> si falla), hace el arma mágica o plateada, deja un recordatorio en la tirada de ataque y caduca sola. Ya no ocupan el hueco de hierba activa ni piden la salvación de toxicidad.",
    "<strong>HUD:</strong> el recubrimiento aparece en el arma con su tiempo restante. En la barra de BG3, la casilla de un arma con aceite o hierba brilla mientras dure, y el icono indica qué lleva (matraz para aceite, brote para hierba, destello para otras mejoras). Los nombres largos ocupan hasta dos líneas en vez de cortarse.",
    "<strong>Refrescar fichas del Herbolario</strong> pone al día también las acciones y los efectos: los venenos de la 2.7.4 reciben su salvación con el efecto para la víctima con un clic.",
    "Los efectos salen en el idioma de Foundry («Herb: …», el bajón de la hoja de coca y las etiquetas de Midi-QOL)."
  ],
  "2.7.5": [
    "<strong>Venenos y peligros de <em>Plants and Fungi of the Realms</em>: el efecto es para la víctima.</strong> Desde la 2.7.3, usar uno de estos 12 objetos desde la hoja (o «Usar» en el Herbolario) le aplicaba el estado <em>a quien lo usaba</em> y sin tirada: untar <em>Bloodspine Poison</em> en tu arma te dejaba paralizado 2 horas. Ahora el estado va en la ficha enlazado a su salvación: en la tarjeta de chat, dnd5e ofrece aplicarlo a quien falle. Usarlos ya no cuenta como hierba ingerida. <em>Butterspice Weed</em> (se fuma) sigue aplicándose a quien lo usa. Los venenos que tus personajes ya tienen conviene volver a darlos desde el compendio para que traigan el efecto.",
    "<strong>Ids del compendio de hierbas estables.</strong> En la 2.7.4, <em>Polypad</em> entró en mitad de la lista y cambió el id de 185 hierbas del compendio (enlaces y objetos copiados apuntaban a otra hierba). Vuelven a sus ids de siempre y las nuevas van detrás. El compendio se rehace solo al cargar.",
    "<strong>Orcish Rotgut:</strong> la tarjeta de chat decía «CD 14 para orcos»; ahora usa la CD de la bebida (16)."
  ],
  "2.7.4": [
    "<strong>Alcohol unificado en los 3 libros (escala Baja / Media / Alta / Extrema):</strong> subidas las 2 bebidas de <em>Alcohol &amp; Drugs</em> que quedaban por debajo del suelo de <strong>Baja</strong> (<code>goblin-boblin</code> y <code>table-wine</code>: CD <code>7</code> → <code>8</code>) y realineados los alcoholes de <em>Plants and Fungi of the Realms</em> (<code>pfr_angelWine</code> y <code>pfr_sunberryWine</code>: CD <code>10</code> → <code>12</code> Media; <code>pfr_blackcornWhiskey</code>: CD <code>14</code> → <code>15</code> Alta; <code>pfr_helmthornWine</code> se mantiene en CD <code>10</code> Baja). <code>terran-brandy</code> (CD <code>17</code>) y <code>Orcish Rotgut</code> (CD <code>18</code> / <code>16</code> orcos) quedan como grado <strong>Extremo</strong> (<code>intoxLevel: 2</code>)."
  ],
  "2.7.3": [
    "<strong>Curva adaptada de alcoholes restaurada + nuevo grado Extremo:</strong> los 21 alcoholes de <em>Amethyst Dragon</em> vuelven a la progresión de balanceo <strong>8–18</strong> en cuatro grados: Baja <code>8–11</code>, Media <code>12–14</code>, Alta <code>15–16</code> (<em>Moonshine</em> CD <code>15</code>, <em>Shadowkarst Vodka</em> CD <code>16</code>) y el nuevo grado <strong>Extrema</strong> <code>17–18+</code> (<code>intoxLevel: 2</code> en <em>Alcohol &amp; Drugs</em> para <em>Orcish Rotgut</em> CD <code>18</code> / <code>16</code> orcos). Los no potables pasan a veneno CD <code>16</code> (<em>Cleaning Alcohol</em>) y CD <code>9</code> (<em>Disinfectant Alcohol</em>), y <code>ad_blueYew</code> referencia <em>Sapphiriate CD 12</em>.",
    "<strong>Automatización real de 13 sustancias de <em>Plants and Fungi of the Realms</em> (<code>hamund-effects.mjs</code>):</strong> añadidas condiciones/efectos nativos de Foundry v14 (<code>statuses</code> y <code>ActiveEffect</code>) para <code>pfr_butterspiceWeed</code> (<code>-2</code> a salv. DES), <code>pfr_bloodspinePoison</code> / <code>pfr_maragaPoison</code> / <code>pfr_serpentSweatPoison</code> (<em>paralyzed</em>), <code>pfr_calacazaPoison</code> / <code>pfr_chokingCinderFungus</code> / <code>pfr_devilsCrownOil</code> / <code>pfr_dragonsBreathPoison</code> / <code>pfr_firethornPoison</code> (<em>poisoned</em>), <code>pfr_greenSleepingDust</code> (<em>unconscious</em>), <code>pfr_scarletHeartMushroom</code> (<em>blinded</em>), <code>pfr_tormentToadstool</code> (<em>incapacitated</em>) y <code>pfr_violetSlime</code> (<code>OverTime</code> <code>2d6</code> ácido). Los efectos narrativos complejos (<code>pfr_itchingPowder</code>, <code>pfr_roseOfForgetfulness</code>, <code>pfr_spellslayerWine</code>) siguen en la tarjeta como regla de mesa.",
    "<strong><code>CLAUDE.md</code> corregido y ampliado:</strong> documentada la curva 8–18 en 4 grados (Baja, Media, Alta, Extrema), el conteo unificado de <strong>293</strong> hierbas, la diferencia exacta entre automatización en código y reglas de mesa, y los contratos con <em>Expedición por Chult</em> y <em>Heridas Graves</em>."
  ],
  "2.7.2": [
    "<strong>Auditoría y ampliación de <em>Plants and Fungi of the Realms</em>:</strong> completados los 3 detalles faltantes en <code>corpsebomb</code> (<code>-1</code> acumulativo por hora y fin con un éxito), <code>rubyBlushrose</code> (perfume CD 11 dura <code>1d6</code> min) y <code>spiritMoss</code> (eliminar esporas con calor o <em>remove disease</em>) en ES y EN.",
    "<strong>21 sustancias nuevas (<code>269</code> en <code>HAMUND_HERBS</code>, <code>293</code> en forrajeo con AD Cap. 13):</strong> 6 drogas y vinos conectados a <em>Alcohol &amp; Drugs</em> (<code>pfr_azureLeaves</code> adictiva, <code>pfr_butterspiceWeed</code>, <code>pfr_blackcornWhiskey</code>, <code>pfr_angelWine</code>, <code>pfr_helmthornWine</code>, <code>pfr_sunberryWine</code>) y 15 venenos/peligros integrados con la toxicidad de Hamund, con descripciones completas ES/EN.",
    "<strong>Pulido de automatización, SRD y compendios:</strong> corregidos los términos SRD 5.1 en <code>amethyst-dragon-herbalism.mjs</code> (<em>útiles de sanador</em> y <em>útiles de herborista</em>), actualizado el conteo de <code>herb-text.test.mjs</code> a <code>293</code>, regenerados los 10 compendios preconstruidos en <code>packs/</code> (antes en <code>2.6.4</code>) y actualizados <code>CLAUDE.md</code>, <code>CHANGELOG.md</code> y <code>docs/traduccion.md</code>."
  ],
  "2.7.1": [
    "Completado el 81/81 de The Amethyst Dragon's Hoard of Everything (Cap. 5) sin resúmenes: reescritos los 32 consumibles de alquimia/botica restantes y las 15 estaciones de trabajo/kits con sus reglas exactas del PDF en español e inglés (incl. Bloodlust Mist, Burn Salve, Buttery Lure, Cooked Rust Monster Saliva, Drops of Enlightenment, Expulsion Drops, Eyebright Ointment, Fortifying Powder, Garlic Essence Oil, Iron Lung Bundle, Jade Pillow Tea, Luminous Ink/Paste, Mindcleansing Extract, Puzzler Powder, Snakeroot Poultice, Soothing Balm/Mist/Tea y Unburning Smoke of Burning)."
  ],
  "2.7.0": [
    "Revisión completa de The Amethyst Dragon's Hoard of Everything (Cap. 5 y 13) frente al PDF oficial: corregidas las CDs de alcohol en 17 entradas (incluidos Ale CD 8, Grog CD 7, Small Beer CD 4, Sapphiriate CD 10, Orcish Rotgut CD 16/14 y Gnomish Toadstool Tonic CD 11 antiresaca), separados Cleaning/Disinfectant Alcohol como venenos no potables y restauradas las reglas exactas de Berserker Juice, Blue Life Elixir, Jolt Juice, Love Potion, Poison Smoke, Moonlight Cheese, Cheese of Burning Protection, Castar Berry Remedy, Thrice-Mulled Cider, Tincture of the Pure Stomach y Tincture of Wakefulness en ES/EN.",
    "Las 24 plantas del Capítulo 13 de ADHoE (incl. ad_blueYew corregido a Sapphiriate CD 10) quedan integradas en el motor de toxicidad acumulativa y límite de 1 hierba activa de Hamund (hamund.mjs).",
    "Las bebidas alcohólicas, alcoholes no potables, adictivos e intoxicantes de ADHoE quedan conectados al motor de ebriedad y adicción de Alcohol & Drugs (0–10 niveles, salvaciones, avisos de antiresaca y riesgo de dependencia en intoxication.mjs)."
  ],
  "2.6.5": [
    "<strong>Herbolario de Hamund completo (248 hierbas):</strong> añadida <em>Almohadilla de coral</em> (<em>Polypad</em>, Costa, rara, <code>100 po</code>, requiere preparación), que era la única hierba del libro <em>Hamund's Herbalism Handbook</em> que faltaba en el catálogo. Conjura un elemental de agua y uno de tierra durante 4 horas; textos completos en español e inglés."
  ],
  "2.6.4": [
    "<strong>Herbolario como la Tienda de armas.</strong> En el Catálogo, la Tienda de Harry, la Botica, Medica Plantarum y «Usar / Tinturas», pulsa el <strong>nombre</strong> de una hierba o preparado para desplegar su ficha completa (historia, efecto con todas sus reglas, toxicidad, preparación y fuente), la misma del compendio y en el idioma de Foundry. Otra pulsación la cierra.",
    "El botón del <strong>libro</strong> de cada fila abre el objeto desde el compendio del Herbolario (desde ahí se puede arrastrar a una ficha); en «Usar / Tinturas» abre la hoja del objeto del personaje. Las hierbas sin identificar no se despliegan.",
    "Las filas ya no llevan el resumen de una línea: así no hay dos textos distintos de la misma hierba. Fichas en inglés: sin el nombre repetido en la entradilla y con el pie «Herbalism & Apothecary»."
  ],
  "2.6.3": [
    "<strong>Herbolario en inglés, completo.</strong> Con Foundry en inglés, todo el Herbolario sale en inglés con el vocabulario del SRD: la flora y el herbolario de <em>Amethyst Dragon</em> (alcoholes con su CD de siempre), <em>Herbal Medicine</em> (34 preparados, el Códice, la dote <em>Apothecary</em>), <em>Medica Plantarum</em> (99 ingredientes y 41 fórmulas), las dotes, conjuros y trasfondo de Hamund, los útiles de herborista y suministros de alquimista, las pociones de expedición y los remedios. La ventana muestra los nombres y efectos en inglés. Con Foundry en español no cambia nada.",
    "<strong>Nuevo botón en el Actualizador: «Refrescar fichas del Herbolario».</strong> Las hierbas y preparados que tus personajes ya llevan conservan el idioma con el que se crearon; el botón les pone el nombre y la descripción en el idioma actual. No toca cantidades, cargas ni identificación, respeta los nombres puestos a mano y deja tal cual las hierbas sin identificar.",
    "Nombres SRD en inglés: <em>Alchemist's Supplies (AD)</em> y <em>Herbalism Kit (AD)</em> (antes «Alchemist's Kit»). Los manuales llevan la atribución CC-BY-4.0 del SRD 5.1 y la página 9 del manual del Herbolario vuelve a su sitio (salía la primera)."
  ],
  "2.6.2": [
    "<strong>Herbolario en inglés (2.ª parte).</strong> Las 247 hierbas de Hamund tienen su descripción completa en inglés (historia, efecto y notas), con el vocabulario del SRD: <em>DC 15 Constitution saving throw</em>, <em>poisoned</em>, <em>restrained</em>, <em>herbalism kit</em>… Las cifras, CD y dados son los mismos que en español. El compendio se rehace solo al cambiar el idioma."
  ],
  "2.6.1": [
    "<strong>Herbolario en inglés (1.ª parte).</strong> Con Foundry en inglés, la ventana del Herbolario, sus avisos y tarjetas, los ajustes, las carpetas del compendio y las piezas de las fichas (rareza, bioma, tipo, usos, <em>Effect</em>, <em>Preparation</em>, actividades, tinturas, tablas de efectos) salen en inglés con el vocabulario oficial. Con Foundry en español no cambia nada. Las descripciones largas llegan en las próximas versiones."
  ],
  "2.6.0": [
    "<strong>Vocabulario oficial del SRD 5.1.</strong> Los textos usan los términos del manual: <em>útiles de herborista</em>, <em>útiles de envenenador</em>, <em>útiles de sanador</em>, <em>suministros de alquimista</em> y <em>cansancio</em> (antes «kit de herbolario», «botiquín de sanador», «agotamiento»…). Solo cambia el texto: las reglas y los objetos que ya tienes funcionan igual.",
    "Los útiles de herborista se reconocen también con su nombre oficial («Útiles de herborista»): antes, con ese nombre, el Herbolario no los encontraba.",
    "Propiedades de armas con su nombre oficial: <em>Recarga</em> (antes «Carga»), <em>Gran alcance</em> (antes «Alcance»); la propiedad de las armas de fuego pasa a llamarse <em>Recargar</em> para no confundirse con Recarga."
  ],
  "2.5.3": [
    "<strong>Cicatriza-heridas vuelve a funcionar:</strong> con dnd5e 6 la armadura no duplicaba los PG recuperados con Dados de Golpe, porque el módulo leía la tirada con la forma antigua. Ahora los duplica.",
    "<strong>Lentitud (maldición de Nybor):</strong> la desventaja en la iniciativa no se aplicaba con dnd5e 6. Ahora sí (y si además tienes ventaja, se anulan, como manda la regla)."
  ],
  "2.5.2": [
    "<strong>Pulido de las ventanas de taller.</strong> Las listas ya no vuelven arriba tras cada acción (añadir al carrito, comprar, mantener…) mientras sigas en la misma sección. Con la ventana estrecha, el índice se pliega a iconos y las filas de la tienda se simplifican.",
    "Si una acción de la Forja no se puede hacer (falta una competencia, dinero…), la barra inferior lo dice en vez de pedir que elijas un objeto. Las pestañas sin nada, la venta y la Forja sin personaje tienen su propio estado vacío."
  ],
  "2.5.1": [
    "<strong>HUD de armas con el estilo de las ventanas de taller.</strong> El panel propio lleva placa de cuero con el retrato, la CA en un escudo de latón y las manos; cada arma, en una fila con la barra de su rareza, el ataque en un sello de latón, la carga y la fiabilidad como medidores y el botón de atacar destacado.",
    "La barra dentro de BG3 Inspired HUD conserva la rejilla y los colores de BG3, y toma del módulo los acentos: la CA y los botones del riel en latón, la barra de rareza bajo cada casilla de ataque y separadores más finos."
  ],
  "2.5.0": [
    "<strong>Ventanas de taller rediseñadas.</strong> La Forja (con la Tienda), el Generador de botín, el Banco de armero, el Creador de mercaderes, el Actualizador, el Herbolario y Botica y las ventanas de <em>Mejoras y detalles</em> y <em>Manos</em> comparten ahora un mismo estilo: placa de latón con el retrato y el monedero, índice lateral de secciones, filas de objeto con la rareza en color y el precio alineado, y una barra inferior con la acción principal (pagar, forjar, mantener, entregar…).",
    "La Tienda agrupa el surtido por categoría y el carrito vive en la barra inferior. El Banco de armero separa Mantenimiento, Mods, Sabotaje, Fabricación y el constructor modular. El Herbolario conserva su acento verde y su título ya está traducido.",
    "Funciona con los temas claro y oscuro de Foundry. No cambia ninguna regla, precio ni acción."
  ],
  "2.4.19": [
    "<strong>Corrección de la migración de bonificador solo al ataque:</strong> las copias en <em>virote</em> de la munición apresurada y vampírica (<em>Virotes apresurados</em>, <em>Virotes vampíricos</em>) también se migran; antes solo se corregían las flechas y los virotes seguían sumando el bono al daño."
  ],
  "2.4.18": [
    "<strong>Migración y visualización de bonificador solo al ataque:</strong> las copias ya guardadas en fichas o en el mundo de <em>Munición apresurada</em>, <em>vampírica</em>, <em>de desintegración</em> y <em>Virote nocturno de Mabar</em> se actualizan solas para quitar el bono del daño y moverlo a <code>attackOnlyBonus</code>. El HUD y el actualizador de objetos ahora también muestran ese bono."
  ],
  "2.4.17": [
    "<strong>Bonificador solo al ataque en munición encantada:</strong> <em>Munición apresurada</em> (+2), <em>Munición vampírica</em> (+1), <em>Munición de desintegración</em> (+1) y <em>Virote nocturno de Mabar</em> (+2) ya no suman su bonificador al daño; ahora se aplica únicamente a la tirada de ataque mediante <code>flags[\"armas-ampliadas\"].attackOnlyBonus</code>, tal como indican sus libros."
  ],
  "2.4.16": [
    "<strong>Compatibilidad:</strong> precisado el estándar visual de tarjetas y formato en <code>CLAUDE.md</code> (<code>expCard</code>, pills, cajas de toxicidad/regla y tablas limpias). Sin cambios de datos ni de reglas."
  ],
  "2.4.15": [
    "<strong>Compatibilidad:</strong> actualizada la guía <code>CLAUDE.md</code> con el criterio de descripciones (claras y cortas en objetos simples; mecánicas completas en objetos complejos). Sin cambios de datos ni de reglas."
  ],
  "2.4.14": [
    "<strong>Compatibilidad:</strong> añadido <code>CLAUDE.md</code> en la raíz del módulo para futuras revisiones. Sin cambios de mecánicas ni de datos; totalmente compatible con <em>Expedición por Chult</em> v1.39.0 y <em>Heridas Graves</em> v3.18.2."
  ],
  "2.4.13": [
    "<strong>Balanceo intencional — Zapatos acolchados (<code>ad-shoes-padded</code>):</strong> subidos de <strong>3 po (común)</strong> a <strong>50 po (poco común)</strong> manteniendo el bono pasivo <code>+2</code> a Sigilo. <em>Nota:</em> difiere del precio del PDF (3 po) de forma deliberada para equilibrar su utilidad en mesa."
  ],
  "2.4.12": [
    "<strong>Amethyst Dragon con fichas completas:</strong> los 99 objetos de Armería sacados de <em>The Amethyst Dragon's Hoard of Everything</em> (alquimia, munición, calzado, herramientas, equipo, minerales, materiales y metales) están reescritos desde el PDF, en español e inglés, con las reglas de armadura y arma de cada material.",
    "<strong>Datos corregidos con el libro:</strong> el huevo de dragón es CD 15 con 4d6 de fuego y 4d6 de trueno en 20 pies; la piedra de trueno solo ensordece; el cristal voltaico y la escarcha de bruja son ataques sin salvación; el orbe rebotador envenena (alucinaciones); el error púrpura de Vendar es una bebida; el keth es una pelota orca. Precios y pesos según las tablas del libro."
  ],
  "2.4.11": [
    "<strong>Tome of Heroes con fichas completas:</strong> las 105 fichas del libro (herramientas, bombas, pólvora, botellas, equipo, venenos, creaciones y mejoras de relojería, vehículos, materiales de forja, munición y objetos y armas mágicas) están reescritas desde el PDF, en español e inglés. Antes eran resúmenes de una línea y varios no eran del libro.",
    "<strong>Datos corregidos con el libro:</strong> los venenos tienen sus CD y daños reales (p. ej. gu CD 19 y 10d10, veneno de abeja CD 15 con parálisis, acónito CD 13 y 4d6) y aplican su estado (paralizado, inconsciente, incapacitado, cegado, apresado); la bomba de mano es un ataque sin salvación; pesos de los manteletes, el deslizador de arena y el cilindro de disolvente."
  ],
  "2.4.10": [
    "<strong>Munición encantada con fichas completas:</strong> las 138 municiones de <em>Enchanted Ammunition: 101 Alchemical Arrows and Booming Bolts</em> y <em>The Legendary Locker</em> (y sus versiones en virote) tienen ahora su descripción entera, en español e inglés: el aspecto de cada pieza y todas sus reglas, en lugar del resumen de una línea. Las que tienen variantes (auxilio, pólvora negra, matanubes, munición elemental, cegadora, control mental, ligada a conjuro, devastación) traen su tabla con la variante resaltada."
  ],
  "2.4.9": [
    "<strong>Con Expedición por Chult:</strong> los textos del herbolario que comparten los dos módulos son idénticos (antes 7 diferían, como la ayuda al orientador o el forrajeo, y salía uno u otro según cuál cargara último). Expedición 1.39 abre este Herbolario y Botica desde sus propios botones, así que con los dos activos sólo hay un herbolario."
  ],
  "2.4.8": [
    "<strong>Arreglos de un repaso completo:</strong> la pestaña de uso de Hamund del Herbolario daba error al abrirse (variable inexistente) y <em>Tiro fuerte</em> (Grim Hollow) rompía todo el cálculo de daño del arma; los dos funcionan.",
    "<strong>Descripciones de la botica:</strong> las 24 plantas y hongos del Cap. 13 y los objetos de herboristería y alcohol de <em>Amethyst Dragon</em> salían con la tarjeta vacía; ahora muestran su texto, rareza, bioma y toxicidad. La flora del Cap. 13 también está en el compendio del Herbolario, en la carpeta de su bioma.",
    "<strong>Lluvia en Expedición por Chult:</strong> Expedición ya moja la pólvora sola al amanecer con lluvia fuerte o tormenta; el aviso de Armas Ampliadas sólo lista las armas que sigan secas y, si no queda ninguna, no sale (antes ofrecía mojar armas ya mojadas).",
    "<strong>Pulido:</strong> el historial de cambios recupera las versiones 1.78.8 a 2.4.7 y la prueba de integración con Expedición por Chult ya no depende de una carpeta concreta."
  ],
  "2.4.7": [
    "<strong>Identificación de hierbas en descansos:</strong> nueva mecánica opcional (ajuste <em>Identificar hierbas en descansos</em>, activado por defecto). Las hierbas forrajeadas o halladas llegan como <em>Hierba sin identificar (rareza)</em> con <code>system.identified = false</code>; desde el HUD de Herbolario puedes intentar identificarlas con <strong>Naturaleza o Supervivencia</strong> (CD 10 común / 13 poco común / 16 rara / 19 muy rara; suma competencia con Kit de Herbolario o rasgos de herbolista). <strong>1 intento</strong> en descanso corto y <strong>3 intentos</strong> en descanso largo (más botón <em>Revelar</em> solo para DJ). Comprar a Harry entrega las hierbas ya identificadas."
  ],
  "2.4.6": [
    "<strong>Descripciones completas al 100% en <code>CATALOG</code>:</strong> añadidas las <strong>72 descripciones faltantes</strong> en español e inglés (<code>ItemDesc</code>) para <em>Grim Hollow</em> (37 armas, incluida <em>Arbalesta (GH)</em>), <em>Gunpowder Codex</em> (17 armas de fuego) y <em>Tome of Heroes</em> (18 armas y municiones). Ahora las <strong>1.373 entradas</strong> de <code>CATALOG</code> tienen descripción propia."
  ],
  "2.4.5": [
    "<strong>Generador de Botín ampliado (munición, hierbas, drogas/alcohol y minerales/materiales):</strong> añadidos pools dedicados (<code>ammoPool</code>, <code>herbsPool</code>, <code>drugsAlcoholPool</code>), contadores independientes en <em>Más opciones</em>, filtro <em>Drogas y alcohol</em>, botón rápido <em>+ Drogas / Alcohol</em> y presets enriquecidos (<em>Botín de jefe</em>, <em>Tesoro de dragón</em>, <em>Alijo alquímico</em>, <em>Bolsa de herbolario</em>, <em>Pelea de taberna</em>, <em>Alijo de pólvora</em>, <em>Expedición a Chult</em>).",
    "<strong>Drogas y alcohol integrados en consumibles generales:</strong> ahora <code>alcoholDrugs</code> entra en <code>consumablesPool()</code> y en el filtro dedicado <em>Drogas y alcohol</em>.",
    "<strong>Hotfix en <code>lootThemeMatches</code>:</strong> eliminada una condición duplicada muerta para el tema <code>barovia</code> que referenciaba una variable <code>txt</code> fuera de ámbito."
  ],
  "2.4.4": [
    "<strong>23 variantes de virotes especiales (<code>crossbowBolt</code>):</strong> todas las flechas especiales de <em>Archer's Armory</em> (hielo, rayo, veneno, ácido, trueno, cuerda, humo, perforacorazas, hechizo, marca del cazador, supresora, destello, sagrada, corrupción, drenavida, cobardía, polimorfia, cuchilla, explosiva, boxeo, teletransporte, disruptora y buscadora) ahora tienen su equivalente en virote con la misma automatización de ataque, daño, actividades y estados.",
    "<strong>4 virotes pesados exclusivos de arbalesta:</strong> añadidos <em>Rompecorazas</em> (+1 ataque, +1d4 perforante, Perforadora), <em>Asedio</em> (+1d6 perforante, doble daño a objetos/estructuras), <em>Choque cinético</em> (+1d6 fuerza, salvación FUE CD 14 o derribado y empujado 10 pies) y <em>Silbantes</em> (+1d4 trueno, ignora cobertura media).",
    "<strong>Fix elemental de trueno:</strong> añadido <code>thunder-arrows</code> / <code>thunder-bolts</code> al mapa de conversión elemental en <code>damage.mjs</code>."
  ],
  "2.4.3": [
    "<strong>Hotfix iconos 404 de armas y etiqueta de <code>aaStrongDraw</code>:</strong> reemplazadas las 12 rutas de iconos rotas en <em>Armas</em> (16 entradas en <code>archers</code>, <code>grim-hollow</code>, <code>gunpowder-codex</code>, <code>icons</code>, <code>nybor</code> y <code>tome-of-heroes</code>) por iconos nativos válidos de Foundry v14, y actualizada la ficha de <em>Tiro fuerte</em> (<code>aaStrongDraw</code>) de <code>info</code> a <code>auto</code> porque ya se automatiza en <code>attack.mjs</code> y <code>damage.mjs</code>."
  ],
  "2.4.2": [
    "<strong>Hotfix validación de página 9 del Manual e iconos 404:</strong> corregida la firma de <code>page()</code> en <code>manual-pack.mjs</code> (ID alfanumérico válido de 16 caracteres <code>hyaManualPage009</code>) y reemplazados los 9 iconos rotos de <em>Amethyst Dragon Herbalism</em> por iconos nativos válidos de Foundry v14."
  ],
  "2.4.1": [
    "<strong>Hotfix compendio Herbolario y Botica:</strong> añadido <code>herbolario</code> a <code>packFolders</code> (ahora aparece dentro de la carpeta <em>Armería y Botica Ampliadas</em>) y activada la sincronización automática <code>syncItemsPack()</code> + <code>syncManualPack()</code> al iniciar como DJ para poblarlo con todas las hierbas, flora Cap. 13 y botica."
  ],
  "2.4.0": [
    "<strong>Compendio visible «Armas Ampliadas · Herbolario y Botica»:</strong> nuevo compendio propio <code>armas-ampliadas.herbolario</code> con todas las hierbas de Hamund, Flora de <em>Amethyst Dragon Cap. 13</em>, <em>Herbal Medicine</em>, <em>Medica Plantarum</em> y botica/alcohol.",
    "<strong>Manual de Herbolario y Botica renovado (sin pisar el manual principal):</strong> ahora <code>manual-pack.mjs</code> gestiona solo su propia entrada dentro de <code>armas-ampliadas.manual</code>, actualiza los conteos a la versión fusionada y añade la página 9 con la tabla completa de las 24 plantas/hongos de <em>Amethyst Dragon</em>.",
    "<strong>Correcciones de consola y tienda:</strong> corregido el icono roto <code>icons/magic/earth/construct-stone-golem.webp</code> (404, incluida <em>Hanseath Rock Stout</em>) y añadida la clave faltante <code>AA.ChultTag.herbolarioAlquimia</code>."
  ],
  "2.3.1": [
    "<strong>Pulidora de drogas y hoja de coca (<code>coca-leaf</code>):</strong> las tarjetas de consumo ahora muestran el resumen de fases (inicial, secundario, bajón y sobredosis) y añaden botones directos para <strong>+2d4 PG temp.</strong> y <strong>Bajón (1d3 inevitable / -1 salvaciones 1 h)</strong>.",
    "<strong>Sincronización con Heridas Graves:</strong> estabilizar una adicción en la Clínica ahora reinicia <code>updatedAt</code> y limpia <code>warnedAt</code> para reiniciar correctamente el reloj de abstinencia."
  ],
  "2.3.0": [
    "<strong>UI de Herbolario aislada y unificada:</strong> eliminado el bloque <code>:root</code> global de <code>styles/herbolario.css</code> para evitar conflictos con las variables <code>--exp-*</code> de <em>Expedición por Chult</em> v1.29.0+, y armonizada la paleta (botica oscura + latón envejecido).",
    "<strong>Chips de toxicidad y origen:</strong> el catálogo y la tienda muestran etiquetas compactas de toxicidad/CD y fuente (<em>Amethyst</em>)."
  ],
  "2.2.0": [
    "Forrajeo orgánico con Capítulo 13: rollBiomeHerb() en hamund.mjs ahora incluye las 24 plantas/hongos de Amethyst Dragon en el sorteo aleatorio por bioma y rareza (271 hierbas totales en forrajeo).",
    "Nueva página buscable en el manual: «Alcoholes, Toxicidad y Drogas» con las 22 bebidas (alcoholDC / toxicity), los 10 niveles de Intoxicación y la tabla de Adicción."
  ],
  "2.1.0": [
    "Manual unificado actualizado («Armería y Botica Ampliadas — Manual»): añadida nueva página con buscador en vivo para las 24 plantas/hongos del Capítulo 13, tabla de zonas de Chult → biomas de Hamund y guía de integración.",
    "Iconos de las 24 plantas del Capítulo 13 unificados a SVG nativos de Foundry (0 enlaces rotos garantizados en cualquier instalación)."
  ],
  "2.0.8": [
    "Protección anti-duplicados en Foundry: añadido herbolario-y-alquimia a relationships.conflicts en module.json para avisar si ambos módulos quedan activos a la vez.",
    "Añadido aviso amable en consola/notificación si se detecta herbolario-y-alquimia independiente activo junto con Armería y Botica Ampliadas."
  ],
  "2.0.7": [
    "Sincronización de biomas con Expedición por Chult: scripts/herbolario/zones.mjs ahora detecta automáticamente la zona del hexágono activo de ToA (coastalJungle, jungle, deepJungle, coast, lake, river, swamp, mountain, hill, grassland, wasteland, ruins) y la traduce al bioma de Hamund correspondiente.",
    "Verificada paridad exacta 1:1 (247/247) de hierbas de Hamund entre expedicion-chult y Armería y Botica Ampliadas."
  ],
  "2.0.6": [
    "Compatibilidad total con Expedición por Chult (v1.26.0): chult-bridge.mjs ahora enruta automáticamente cualquier ID legado ec_* hacia ExpedicionChult.buildCatalogItem() mientras mantiene los IDs hya_* y hya_adflora_* como fuente única sin duplicados en Tienda y Botín.",
    "Preservado id armas-ampliadas y globalThis.ArmasAmpliadas.setWet() para las mecánicas de lluvia de expedicion-chult."
  ],
  "2.0.5": [
    "Panel de Herbolario y Botica (Shift+B): integradas las 24 plantas/hongos del Capítulo 13 de Amethyst Dragon directamente en el catálogo, búsqueda por sabor/descripción y filtros por bioma (271 hierbas visibles: 247 Hamund + 24 Cap. 13).",
    "giveHamundHerb() ahora soporta entrega directa de las 24 plantas nuevas con sus Actividades dnd5e 6.1+, toxicidad Hamund y flags Midi-QOL/AC5e.",
    "Verificados los 81 ítems de AD_HERB_ITEMS: 0 descripciones vacías/cortas, 0 iconos faltantes y 0 precios ≤ 0."
  ],
  "2.0.4": [
    "Pulido de balance y erratas: corregida 'Ballas rojas' → 'Bayas rojas' en Acebo de bayas invernales y sincronizado el texto de Tejo azul con Zafiriato / Sapphiriate (Alcohol CD 14).",
    "Auditada la curva de las 22 bebidas alcohólicas (baja CD 8–11, media CD 12–14, alta CD 15–17) y verificados 0 ítems sin precio en los 99 artículos de Amethyst Dragon."
  ],
  "2.0.3": [
    "Descripciones profesionales de mesa y adaptación completa a Hamund en las 24 plantas/hongos del Capítulo 13: texto ambientado (flavor), toxicidad (ninguna/baja/media/alta) y CD de Constitución.",
    "Compatibilidad nativa con dnd5e 6.1+ Activities (save/heal/utility), Midi-QOL (autoTarget y flags) y AC5e (automated-conditions-5e / ac5e riderStatuses)."
  ],
  "2.0.2": [
    "Implementación completa de flora de Amethyst Dragon Cap. 13: adFloraItemData() genera ítems dnd5e 6.1+ con tarjeta estilizada, bioma/rareza de Hamund, vínculos a licores/forja y flags duales para Heridas Graves.",
    "Conectadas las 24 plantas/hongos a buildCatalogItem() (aa-bridge.mjs) para creación real desde Botín y Tiendas, y añadidas a itemDocs() (items-pack.mjs)."
  ],
  "2.0.1": [
    "Pulidora completa v2.0.1: auditados los 6 compendios de ítems (746 armas, 146 armaduras, 477 municiones, 878 equipo, 360 materiales) con 0 duplicados y 0 descripciones vacías.",
    "Conectadas las 24 plantas y hongos del Capítulo 13 de Amethyst Dragon (formato Hamund) al catálogo de botín y tiendas (aa-bridge.mjs).",
    "Eliminado scripts/herbolario/main.mjs huérfano (reemplazado por register.mjs) y verificada la ausencia total de imports rotos."
  ],
  "2.0.0": [
    "Unificación completa en «Armería y Botica Ampliadas» manteniendo el id técnico armas-ampliadas para cero roturas con mundos activos, macros, Expedición por Chult y Heridas Graves.",
    "Integrado el pilar completo de herbolario-y-alquimia (v1.9.1): 247 hierbas de Hamund, Herbal Medicine, Medica Plantarum, 81 ítems de botica/alquimia/alcohol de Amethyst Dragon (incluyendo Orcish Rotgut CD 17 / alta) y compatibilidad globalThis.HerbolarioAlquimia.",
    "Añadidas 24 plantas y hongos del Capítulo 13 de The Amethyst Dragon's Hoard of Everything adaptadas al formato de biomas y rareza de Hamund (Blue Yew, Ice Land Poppy, Dark Opal Tea, Green Faerie Mushroom, Skullcap Mushroom, Umbraleaf, etc.).",
    "Conservado íntegro el motor de Alcohol & Drugs (niveles 1–10 de intoxicación, tabla de adicción y 84 ítems) junto con todo el sistema de Forja, armas, armaduras y materiales."
  ],
  "1.94.0": [
    "Reorganización limpia de The Amethyst Dragon's Hoard of Everything entre los 3 módulos (sin duplicados y conservando intactas todas las plantas de Hamund, Herbal Medicine y Medica Plantarum).",
    "Migrados a herbolario-y-alquimia (v1.9.0): 81 ítems (Herboristería, Alquimia de taller/brebajes, equipos de destilación/fermentación y bebidas con Alcohol CD / toxicidad).",
    "Migrados a expedicion-chult (v1.26.0): 23 ítems (Comidas de ambientación, ropa climática, Water Bead, raciones y Warboar Wagon).",
    "Mantenidos en armas-ampliadas (v1.94.0): 8 armaduras/escudos + 6 propiedades, Forja magistral, Madera tratada y 99 ítems de combate, munición, bombas tácticas, equipo y materiales del Cap. 13."
  ],
  "1.93.0": [
    "Automatización completa para Amethyst Dragon en Foundry v14 + dnd5e 6 + AC5e.",
    "Armaduras y escudos: Escudo torre de bastión con actividad de acción adicional y efecto real de Cobertura ¾ (+5 CA y salv. Destreza); Protección de seda interior con efecto pasivo (+1 CA y ventaja vs. venenos de contacto); Abrigada (aaColdWeather) con ventaja automática AC5e contra frío extremo; Forja magistral (aaMasterforged) con reducción real de daño B/P/S (1/2/3) tanto de serie como desde la forja.",
    "Equipo y consumibles: Zapatos acolchados (+2 Sigilo pasivo), Pieles de invierno y Túnicas del desierto con efectos pasivos AC5e, y 10 consumibles alquímicos/herbales (Berserker Juice, Jolt Juice, Antitoxin, Bloodlust Mist, Cheese of Burning Protection, Courage Extract, Drops of Enlightenment, Eyebright, Iron Lung, Coughstop) con efectos activos automáticos."
  ],
  "1.92.0": [
    "The Amethyst Dragon's Hoard of Everything — Expansión completa (198 nuevos ítems): equipo de aventuras (Cap. 5) y materiales (Cap. 13).",
    "Alquimia (28): kit, 5 laboratorios (común–legendario), surtido de reactivos y 21 consumibles (Dragon's Egg, Jolt Crystal, Thunderstone, Witch's Frost, flechas de ácido/fuego/señal, Smokestick, Water Bead, etc.).",
    "Alcohol y Comidas (40): equipos de destilación/fermentación, 23 bebidas con Alcohol DC (Blackroot Ale, Orcish Rotgut, Sapphiriate, Shadowkarst Vodka, alcohol de limpieza/desinfectante) y 15 platos/bebidas.",
    "Herboristería (41): kit, 5 boticas (común–legendario) y 35 remedios (Burn Salve, Snakeroot Poultice, Soothing Balm, Iron Lung Bundle, Tincture of Wakefulness, Garlic Essence Oil, etc.).",
    "Equipo general (28): munición barbed y glass, Saaf Nreth, calzado (incluye Zapatos acolchados +2 Sigilo), ropa climática, herramientas, Red (AD), cinturones/bandoleras de pociones y Warboar Wagon.",
    "Capítulo 13 (61): 27 minerales (Blood of Magic, Green Cloudstone, Sparkstone, Weirdrock...), 17 otros materiales (Bone, Chitin, Dragon Hide/Scale, Ghostfeather Weave, Unicorn Horn, Wyvernskin...) y 17 metales/aleaciones (Adamansten, Elven Silversteel, Dark Elf Steel, Ironglass, Vulcanium...)."
  ],
  "1.91.0": [
    "The Amethyst Dragon's Hoard of Everything (Cap. 5: Armaduras y escudos): añadidas 8 piezas/variantes sin eliminar equipo base, incluyendo Cuero tachonado polar (ad-winter-studded-leather) y la propiedad Abrigada (aaColdWeather) en Pieles (hide).",
    "Propiedades formalizadas: Ocultable (aaConcealed), Ruidosa (aaNoisy), Aparatosa (aaCumbersomeArmor, separada de Engorrosa de armas), Abrigada (aaColdWeather), Forja magistral (aaMasterforged) y Madera tratada (aaWoodenArmor).",
    "Calidades de armadura en la forja: Forja magistral (reduce daño B/P/S no mágico en 1/2/3, distinta de Obra maestra de armas) y Madera tratada (mitad de precio y peso, -1 CA, sin requisito de Fuerza e inflamable).",
    "Nuevas piezas con identidad propia: Camisote de malla ligero, Protección de seda interior (+1 CA ocultable), Semiplacas de púas de acometida, Placas con cuchillas, Broquel de duelo, Escudo de púas de carga y Escudo torre de bastión (+3 CA y cobertura 3/4 como acción adicional).",
    "Filtro de libro Amethyst Dragon en el generador de botín, descripciones bilingües ES/EN y suite dedicada tests/amethyst-dragon.test.mjs."
  ],
  "1.90.0": [
    "Automatizaciones completas de Tome of Heroes: dados explosivos en Pólvora explosiva (aaGunpowder), actividad de ataque secundaria en Doble cabeza (aaDoubleHeaded), reacción 1/DL en Acero ligado al alma, -1 CA acumulativo en crítico para Acero lavado por las olas, peso -25 % en Acero forjado por el viento y detección de no muertos para Madera de melocotonero.",
    "Suite de pruebas dedicada tests/tome-of-heroes.test.mjs (38/38 pruebas pasando)."
  ],
  "1.89.2": [
    "Manual actualizado: nueva página «Tome of Heroes: Equipo y Materiales» con las propiedades nuevas y los 4 materiales especiales.",
    "Armas y flechas mágicas de Tome of Heroes pulidas: las 8 armas mágicas del Cap. 7 reciben propiedades tácticas aa* y las 10 entradas tienen descripciones especiales ES/EN completas.",
    "La Forja: los 4 materiales especiales de Tome of Heroes quedan clasificados en los filtros de categoría y efecto."
  ],
  "1.89.1": [
    "Rebalanceo táctico de Tome of Heroes: las 31 armas y las 4 armaduras/escudos reciben propiedades aa* del módulo para que ninguna se sienta simplona.",
    "Buffs y precios corregidos: Puño de granito (10 po, 1d6, brawler/demolish/glove), Látigo de seda de gusano (25 po, disarm/entangling/tripping), Khopesh (15 po, bypass/disarm/hook), Hoja de duelo élfica (agile/defensive/parry), Mosquete giratorio enano (350 po), Cota de monedas en seda (750 po) y Armadura de acero pétreo (4.500 po, bolstered/bulky/cumbersome/plated/rooted)."
  ],
  "1.89.0": [
    "Tome of Heroes (Kobold Press, 2022): 31 armas nuevas/variantes (sencillas y marciales), 4 armaduras y escudos nuevos (Cota de monedas en seda, Acero pétreo, Escudo cometa y Mánica), 2 propiedades nuevas (Doble cabeza, Pólvora) y 4 materiales especiales (Madera de melocotonero, Acero ligado al alma, Acero lavado por las olas y Acero forjado por el viento).",
    "Equipo y objetos mágicos ToH: 4 municiones, 8 armas mágicas del Cap. 7, 4 herramientas de artesano, 3 bombas, 4 envases de pólvora, 6 botellas elementales, 23 piezas de equipo, 10 venenos, 7 creaciones y 9 mejoras de relojería, 4 vehículos y 19 objetos maravillosos/pociones.",
    "Filtro «Tome of Heroes» en el generador de botín, traducciones ES/EN completas y compendios reconstruidos."
  ],
  "1.88.2": [
    { es: "Ajuste fino FIMR: León del invierno actualizado de 1d6 a 2d8 de frío adicional (según su descripción) y Lantas Dalo pasado a actividad condicional Vs. trol (+2d6 fuego).", en: "FIMR fine-tuning: Lion of Winter updated from 1d6 to 2d8 bonus cold damage (matching description) and Lantas Dalo moved to a conditional Vs. Troll (+2d6 fire) activity." }
  ],
  "1.88.1": [
    { es: "Pulida de armas mágicas FIMR: corregidos 13 bonificadores mágicos desincronizados con su descripción (León del invierno +2 y 2d8 frío automático, Muerte silenciosa +3, Brazalete escama esmeralda +1, Gladio del gladiador indomable +1, Armonía/Lantas Dalo/Hoja lunar/Espada aullante/Don de Althares/Cradok Durass/Heraldo/Diente de Kur/Látigo del Rey Demonio +1 base).", en: "FIMR magic weapon polish: fixed 13 magicalBonus values out of sync with descriptions (Lion of Winter +2 & auto 2d8 cold, Silent Death +3, Emerald Scale Tail Bracer +1, Gladius of the Indomitable Gladiator +1, Harmony/Lantas Dalo/Moon Blade/Screaming Sword/Althares' Gift/Cradok Durass/Doomherald/Kur's Tooth/Devil King's Lash +1 base)." },
    { es: "Añadida propiedad Retornable (`ret`) a Clavas del doble, Daga de los mil cortes y Heraldo de la perdición.", en: "Added Returning (`ret`) property to Clubs of Deuce, Dagger of One Thousand Cuts, and Doomherald." }
  ],
  "1.88.0": [
    { es: "Soporte de actividades condicionales (`baneActs`) en `build.mjs` para armas mágicas con daño extra contra tipos de criatura específicos.", en: "Added conditional creature-type activity support (`baneActs`) in `build.mjs` for magic weapons." },
    { es: "Corregidas propiedades y automatizaciones en 8 armas mágicas (FIMR): Bandolera de dagas enemigas (retornable + actividad +1d6 perforante vs sus 8 tipos), Arco argénteo (+1 y 1d6 frío automático), Canción sombría (retornable + acción adicional +3d6), Mayal de Kihuk-Mak (alcance +2d8 necr. vs infernales), Beso de Beltine (versátil 1d8 + 2d6 rad. vs no muertos + salv. SAB CD 15), Colmillo del corazón (+3d6 vs celestial/val), Gladio de luz (+1d10 rad. vs no muerto/infernal) y Matademonios (+3 total vs infernal).", en: "Fixed properties and automation on 8 magic weapons (FIMR): Bandoleer of Foe Daggers (returning + +1d6 piercing vs 8 creature types), Silverbow (+1 & automatic 1d6 cold), Shadowsong (returning + +3d6 bonus strike), Flail of Kihuk-Mak (reach + +2d8 nec. vs fiends), Beltine's Kiss (versatile 1d8 + +2d6 rad. vs undead + WIS DC 15 save), Heart's Fang (+3d6 vs celestial/val), Gladius of Light (+1d10 rad. vs undead/fiend), and Demonsbane (+3 total vs fiends)." }
  ],
  "1.87.0": [
    { es: "Rebalanceo de precios en 41 municiones tácticas y alquímicas (Grim Hollow y Archers Armory): alquímicas 75→35 po (honda 55→25 po), especializadas ×5 100→55 po (cartuchos 250→125 po) y explosivas de un uso 60→25 po.", en: "Price rebalance across 41 tactical and alchemical munitions (Grim Hollow and Archers Armory): alchemical 75→35 gp (sling 55→25 gp), specialized ×5 100→55 gp (cartridges 250→125 gp), and single-use explosives 60→25 gp." },
    { es: "Añadidas las 7 descripciones que faltaban (ES/EN) para munición de Grim Hollow (flecha contundente/cortante, bala perforante, depósito de fuelle, postas de dragón, cargador vacío y cartuchos de papel).", en: "Added the 7 missing descriptions (ES/EN) for Grim Hollow ammunition (bludgeoning/slashing arrows, piercing sling bullet, bellows canister, dragon shot, empty magazine, and paper cartridges)." }
  ],
  "1.86.2": [
    { es: "Pulida de descripciones (ES/EN): añadidas las 5 descripciones que faltaban (plated-chainmail, spiked-shield, steel-buckler, pavise y aspis).", en: "Description polish (ES/EN): added the 5 missing descriptions (plated-chainmail, spiked-shield, steel-buckler, pavise, and aspis)." },
    { es: "Corregida errata en fimr-ssressen-scale (EN) y limpiados bloques parentéticos redundantes en heater-shield, wooden-cuirass, segmented-plate y metal-cuirass.", en: "Fixed typo in fimr-ssressen-scale (EN) and cleaned redundant parenthetical stat blocks in heater-shield, wooden-cuirass, segmented-plate, and metal-cuirass." }
  ],
  "1.86.1": [
    { es: "Actualizadas las descripciones (ES/EN) de las 5 armaduras que conservaban precios o desventaja de Sigilo antiguos (coin-armor, lamellar-armor, wooden-cuirass, segmented-plate y bronze-plate-mail).", en: "Updated descriptions (ES/EN) for the 5 armors that still listed old prices or Stealth disadvantage (coin-armor, lamellar-armor, wooden-cuirass, segmented-plate, and bronze-plate-mail)." }
  ],
  "1.86.0": [
    { es: "Rebalanceo táctico de 35 armaduras, escudos y ropa táctica: propiedades mundanas coherentes con su lore y precios corregidos en piezas de gama alta.", en: "Tactical rebalance of 35 armors, shields, and tactical clothing: fitting mundane properties and corrected prices on high-end pieces." },
    { es: "La tienda y los 9 compendios preconstruidos reflejan los nuevos precios, propiedades y ausencia de desventaja de Sigilo en la armadura de monedas.", en: "The shop and all 9 prebuilt compendia reflect the new prices, properties, and removed Stealth disadvantage on coin armor." }
  ],
  "1.85.1": [
    { es: "Sincronizadas las descripciones estáticas (ES/EN) de las armas rebalanceadas: eliminados los resúmenes entre paréntesis desactualizados para que solo se muestren los dados, precios y propiedades tácticas reales.", en: "Synced static descriptions (ES/EN) of rebalanced weapons: removed stale parenthetical stat summaries so sheets always reflect live dice, prices, and tactical properties." }
  ],
  "1.85.0": [
    { es: "Rebalance táctico permanente en 111 armas: precios coherentes en Grim Hollow, mejoras de daño/momentum en armas pesadas y caras (Wrath maul/axe, Claymore, Sheathed staff versátil 1d8/1d10, Arco compuesto, Hacha/Martillo de dos cabezas, Ballesta de repetición/doble) y propiedades tácticas propias para armas simples, exóticas y marciales.", en: "Permanent tactical rebalance across 111 weapons: fair Grim Hollow pricing, damage/momentum buffs for underwhelming heavy/pricey weapons (Wrath maul/axe, Claymore, Sheathed staff versatile 1d8/1d10, Composite bows, Double-headed axe/hammer, Repeater/Double crossbow), and fitting tactical properties for simple, exotic, and martial weapons." },
    { es: "Precios de tienda y los 9 compendios preconstruidos actualizados y sincronizados con el rebalance.", en: "Shop pricing and all 9 prebuilt compendia rebuilt and synced with the rebalance." }
  ],
  "1.82.1": [
    "Grim Hollow: añadidas descripciones completas bilingües (ES/EN) a las 32 variantes de munición alquímica y especializada."
  ],
  "1.82.0": [
    "Nuevo ajuste del mundo «Armas de fuego en el botín de Chult» (desactivado por defecto).",
    "Cuando está activo, el botín de Chult incluye armas de fuego y su munición, y las armas halladas llegan automáticamente marcadas como rotas (broken), mojadas (wet, si usan pólvora negra) y con calidad pobre (llQuality: \"poor\", si usan fiabilidad L&L), listas para repararse/mantenerse con el armero."
  ],
  "1.81.2": [
    "Tienda y botín: las armas marcadas como group: \"firearm\" (incluido el Fuelle de llamas / Flame bellows de Grim Hollow) ahora se clasifican correctamente en Armero de fuego (gunsmith) y quedan fuera de mercaderes sin pólvora."
  ],
  "1.81.1": [
    "Pulido de Grim Hollow: la munición especializada Brutal ahora añade automáticamente +1 dado en críticos (igual que la propiedad Brutal en armas).",
    "Documentado en el manual interno que Cavalry hammer, Cavalry pick y Punching dagger (GH) usan Perforadora (E) de serie (ventaja automática contra CA 20+)."
  ],
  "1.81.0": [
    "Grim Hollow: automatizaciones activas para Tiro fuerte (desventaja con FUE < 13 y +1 + ⌊mod FUE / 2⌋ al daño), Retornante (aviso en chat según d20 par/impar), Afianzada y munición de largo alcance (+50%).",
    "Actividades reales en los objetos para Defensiva, Desarmadora, Enredadora, Guardia, Con asta, Afianzada y Zancadilla.",
    "12 variantes de munición alquímica (Ácido, Fuego de alquimista, Agua bendita, Aceite de guerra) y 20 variantes especializadas (Perforadora, Bendita, Brutal, Incendiaria, Plateada) listas para usar.",
    "Nueva página de referencia de Grim Hollow en el manual interno y filtro de pólvora en botín actualizado para aaBlackpowder."
  ],
  "1.79.2": [
    "<strong>Manual actualizado:</strong> actualizada la sección de integraciones para reflejar la compatibilidad con <em>Herbolario y Alquimia 1.8.2+</em> / <em>Expedición por Chult 1.24.0+</em> (439 entradas) y la nueva temática <strong>Barovia (nieblas y horror)</strong> del Generador de Botín."
  ],
  "1.79.1": [
    "<strong>Pulidora de i18n y manual:</strong> colocada la etiqueta inglesa <code>AA.Loot.Theme.barovia</code> en su bloque correcto de <code>lang/en.json</code> (eliminando cualquier entrada fuera de lugar) y pulida la redacción del manual sobre las 439 entradas del puente con <em>Herbolario y Alquimia</em>."
  ],
  "1.79.0": [
    "<strong>Generador de Botín — temática <em>Barovia</em> y puente <em>Herbolario y Alquimia</em> (439 entradas):</strong> añadida la temática <code>barovia</code> en <code>LOOT_THEMES</code> para filtrar plantas, venenos, aceites y objetos de horror gótico de Barovia.",
    "<strong>Compatibilidad completa con <code>source: &quot;herbolario&quot;</code>:</strong> corregido <code>lootThemeMatches()</code> para reconocer tanto <code>herbolario</code> como <code>chult</code> en todas las temáticas (Herbolario, Alquimista, Cazador, Taberna, Inframundo y Barovia)."
  ],
  "1.78.8": [
    "<strong>Puente con <em>Herbolario y Alquimia</em>:</strong> <code>chult-bridge.mjs</code> ahora prioriza <code>herbolario-y-alquimia</code> (con respaldo a <em>Expedición por Chult</em>) para incluir sus 360 hierbas, ingredientes, remedios y pociones en el Generador de Botín, Tiendas y Alijos."
  ],
  "1.78.7": [
    "<strong>Pulido Foundry v14 (ActiveEffects):</strong> migrados los efectos de armas <em>Fancy</em>, <em>Reaper</em> y <em>Seer</em> en <code>build.mjs</code> a <code>aeChange()</code> y reconstruidos los compendios."
  ],
  "1.78.6": [
    "<strong>Corrección del susurro de actualización:</strong> solucionado el texto <code>[object Object]</code> en la tarjeta de novedades de la <code>v1.78.5</code>."
  ],
  "1.78.5": [
    "<strong>Integración con Expedición por Chult (1.22.4+):</strong> el Generador de Botín y las Tiendas ahora incluyen sus 360 hierbas de Hamund, ingredientes y pociones de <em>Medica Plantarum</em>, <em>Medicina Herbal</em> y remedios/pociones de expedición.",
    "<strong>Nuevas etiquetas y filtros:</strong> temática y plantilla «Herbolario y Botánica» / «Expedición por Chult» en botín, nuevas especialidades («Herbolario y Boticario», «Mercader de Chult») y categoría «Hierbas e ingredientes» en tiendas."
  ],
  "1.78.4": [
    "Ampliada y traducida al detalle la sección de <strong>Materiales de Faz Bindlestick</strong> en el Manual (peso, límite de carga, Ligera/Pesada/FUE, inmunidad a encasquillamiento del Cobre de Mechanus y efectos en arcos/ballestas)."
  ],
  "1.78.3": [
    "Actualizado el Manual integrado con la documentación del <strong>Modo Picadora de carne modular</strong>, el puente de adicciones con <strong>Heridas Graves</strong> y <code>isMeatgrinder()</code> en la API."
  ],
  "1.78.2": [
    "Añadidas insignias visuales de Picadora de carne en Mercaderes/Forja (+25 %) y en el Banco de Armero (+1 encasquillamiento / +2 CD reparación), y expuesta <code>isMeatgrinder()</code> en <code>game.modules.get(\"armas-ampliadas\").api</code>."
  ],
  "1.78.1": [
    "<strong>Picadora de carne modular:</strong> ahora puedes activar o desactivar por separado las reglas de Picadora de carne para <strong>Alcohol y drogas</strong> (<code>meatgrinderDrugs</code>), <strong>Armas de fuego</strong> (<code>meatgrinderGuns</code>) y <strong>Mercaderes</strong> (<code>meatgrinderMerchants</code>)."
  ],
  "1.78.0": [
    "<strong>Modo Picadora de carne (<code>meatgrinder</code>):</strong> nuevo ajuste del mundo (Desactivado / Activado / Auto sincronizado con Expedición por Chult, Heridas Graves o Tomb of Annihilation) que añade +2 CD y mitad de días de saciedad en Alcohol y drogas, +1 encasquillamiento y +2 CD de reparación en armas de fuego, y +25 % de escasez en mercaderes."
  ],
  "1.77.4": [
    "Integración con Heridas Graves: las adicciones activas de Alcohol & Drugs aparecen en la Clínica para tratarlas o estabilizar la abstinencia con Medicina."
  ],
  "1.77.3": [
    "Actualizado midiWorkflowOf() para usar MidiQOL.Workflow.workflowFor(activity) en lugar de pasar UUIDs de actividad/arma a Workflow.getWorkflow(), eliminando el aviso de Midi-QOL 14.6.9+."
  ],
  "1.77.2": [
    "Corregida la importación de buildFazFeat en main.mjs para eliminar el error de arranque en el hook ready."
  ],
  "1.77.1": [
    "Corregida la lectura segura de propiedades en el constructor de ítems (build.mjs).",
    "Corregida la referencia del arma seleccionada al instalar accesorios de Faz Bindlestick en el Banco de Armero."
  ],
  "1.77.0": [
    "<strong>Faz Bindlestick's Guide to Firearms:</strong> sistema modular completo (<code>buildFazFirearm</code>) con 5 clases, 6 mecanismos, 12 materiales de cuerpo, 5 cañones, 5 culatas y accesorios (ópticas, bocachas y bajos de cañón), además de 20 armas de ejemplo (11 simples y 9 marciales), 6 municiones base + 8 variantes, equipo táctico y 9 dotes.",
    "<strong>Materiales exclusivos para armas de fuego, arcos y ballestas:</strong> <code>applyFazBodyMaterial</code> aplica 7 maderas especiales y 5 metales/especiales (incluidos mithral, adamantina y cobre forjado en Mechanus) con bonificadores en ataque, daño y resistencia a encasquillamiento.",
    "<strong>Motor de combate integrado:</strong> desventaja por requisito de FUE, modificadores de culata y mira telescópica, munición FMJ (+2 vs armadura pesada), Éter (+1d8 fuerza) y Punta hueca (+1 dado vs sin armadura), Potenciador elemental (+1d6) y cañón de deslizamiento / cobre de Mechanus inmunes a encasquillamiento."
  ],
  "1.76.1": [
    "<strong>Armas encantadas de <em>The Gunpowder Codex</em> al completo:</strong> <em>Arma humeante</em> (<code>+1d10</code> necrótico y bloqueo tras sobrecarga hasta el amanecer), <em>Aliento del invierno</em> (<code>+1d6</code> frío), <em>Revólver del vaquero</em> (ventaja automática al gastar carga) y <em>Cantofuego</em> (<code>+CAR</code> en ataque y daño).",
    "<strong>Pulido de cartuchos, botín y mercaderes:</strong> Los cartuchos concusivos y explosivos aplican su daño en cualquier arma, los filtros de botín y armero de fuego incluyen el catálogo del Codex y la botonera de fabricación en el Banco de Armero se adapta sin desbordar."
  ],
  "1.76.0": [
    "The Gunpowder Codex v1.1: añadidas 17 armas de fuego (adaptadas con Fiabilidad L&L + Misfire), Bayoneta, 5 municiones (incluidos cartuchos concusivo y explosivo), pólvora, bomba y 10 armas encantadas.",
    "Recarga y mano libre (engine/guns.mjs): recarga rápida con comprobación de mano libre y efectos automáticos de cartuchos alquímicos y armas encantadas.",
    "Fabricación en Banco de Armero (engine/gunsmith.mjs, apps/gunsmith-app.mjs): modos Simple y Gritty para munición, pólvora, bombas, cartuchos alquímicos y armas de fuego desde cero."
  ],
  "1.75.8": [
    "Encantamientos arcanos y de Nybor (arcane.mjs, nybor.mjs): limpieza correcta de actividades aaArc* y aaNyb* en ActivityCollection/Map al actualizar, desencantar o retirar encantamientos."
  ],
  "1.75.7": [
    "<strong>Venenos personalizados y descansos:</strong> los venenos creados a mano en Foundry leen correctamente su CD y daño desde las actividades de <code>dnd5e</code> 6, y la limpieza al descansar se ejecuta una sola vez en mesa multijugador.",
    "<strong>Armas A medida:</strong> la ventana de reconfiguración preselecciona el tipo de daño actual del arma."
  ],
  "1.75.6": [
    "<strong>Limpiar aceite en el HUD:</strong> al quitar un aceite desde el HUD, las armas encantadas conservan correctamente su propiedad mágica (<code>mgc</code>)."
  ],
  "1.75.5": [
    "<strong>Tarjetas de chat más seguras:</strong> las salvaciones de munición especial (<code>aa-ll-save</code>) resuelven fichas no enlazadas, comprueban permisos y pasan el CD nativo de dnd5e 6; cancelar una tirada enfrentada o de frenesí ya no produce error.",
    "<strong>Descansos e intoxicación sin duplicados:</strong> la recuperación de intoxicación y los avisos de abstinencia tras un descanso se ejecutan una sola vez en mesa multijugador, y los botones de tarjetas validan permisos."
  ],
  "1.75.4": [
    "<strong>Cero daño duplicado con Bane Weapons 5e:</strong> corregido <code>isBaneHandled()</code> para la API asíncrona real de <em>Bane Weapons 5e</em> (<code>BaneWeapons.getBane</code> devuelve una promesa), de modo que el dado extra contra tipos de criatura ya no se suma dos veces.",
    "<strong>Puente seguro sin Midi-QOL:</strong> el puente con <em>Bane Weapons 5e</em> solo sincroniza cuando <em>Midi-QOL</em> también está activo."
  ],
  "1.75.3": [
    "<strong>Matadora de Nybor (mayor):</strong> el encantamiento de Nybor <em>Matador de enemigos</em> en rango raro aplica correctamente <code>2d6</code> en lugar de <code>1d6</code> al sincronizarse con <em>Bane Weapons 5e</em>.",
    "<strong>Sincronización limpia en Arcanos, Nybor y Runas:</strong> aplicar un encantamiento arcano de matadora o retirar runas y propiedades de Nybor actualiza al instante los efectos automáticos contra tipos de criatura.",
    "<strong>Sintonización protegida al quitar runas:</strong> retirar una piedra rúnica ya no borra la sintonización requerida si el arma conserva encantamientos de Nybor o receptores arcanos."
  ],
  "1.75.2": [
    "<strong>Tienda y munición por paquetes:</strong> comprar munición u objetos en paquete en la tienda (como flechas de 20 en 20) ahora entrega el paquete completo multiplicado por las cajas compradas, tanto en compra directa como en carrito.",
    "<strong>Forja con mercaderes (descuentos y recargos):</strong> los servicios de forja, encantamiento, arcanos, Nybor, runas y materiales validan y cobran correctamente el oro con el multiplicador del mercader sin rechazar compras con descuento ni cobrar de menos o duplicar el cálculo en encargos.",
    "<strong>Marcas de armas de fuego y encantamientos:</strong> corregido el cobro al aplicar una marca de fabricante de <em>Locked &amp; Loaded</em> desde la Forja, y el encantamiento <em>Matadora</em> sincroniza ahora sus efectos automáticos al aplicarse."
  ],
  "1.75.1": [
    "<strong>Tiradas blindadas con Midi-QOL, AC5E y Nik's Tweaks:</strong> cuando la ventana de daño se reconstruye al abrirse o cambiar opciones, se conservan sin duplicarse <em>Diestra</em> (mano torpe y desmontable), <em>Obra maestra</em>, <em>Arma de monje</em>, <em>Demoledora</em>, <em>Pólvora común</em>, <em>Munición especial</em>, <em>Armadura equilibrada</em>, <em>Liquidadora</em>, <em>Cruel de Nybor</em> y los dados extra de crítico.",
    "<strong>Ataques, represalia y arrojadizas:</strong> corregido el motivo de <em>Emboscada</em> en el chat, la runa de <em>Represalia</em> ya no se gasta si cancelas el diálogo de ataque, y lanzar armas arrojadizas ya no activa efectos exclusivos de cuerpo a cuerpo como <em>Vibrante</em>.",
    "<strong>Armas de fuego y objetivos de Midi-QOL:</strong> <em>Doble carga</em> gasta 2 balas también en el sistema unificado, y los efectos al dañar (como el <em>Cañón aturdidor</em> o las defensas de adamantina) leen los objetivos directamente del flujo de Midi-QOL.",
    "<strong>Foundry 14.371 limpio:</strong> distancias y luz de token compatibles con <code>TokenDocument</code> sin avisos de compatibilidad, y actualización de objetos protegida contra IDs de efectos duplicados."
  ],
  "1.75.0": [
    "<strong>Descripciones completas (ES/EN):</strong> completadas y unificadas contra sus libros originales todas las descripciones y reglas especiales del catálogo (incluidos los suplementos de armas, armaduras, objetos mágicos, virotes y equipo base, hasta 5.398 claves en ambos idiomas).",
    "<strong>Propiedades automáticas ajustadas:</strong> añadidas <em>Desarmar</em> (kama, brazalete con garras, nekode, guantelete con hoja), <em>Retorno</em> (goblerán) y <em>Oculta</em> (bagh nakh, púa arrojadiza, arco de muñeca y ballestas picaresca y de asesino).",
    "<strong>Tienda, Forja y Mercaderes:</strong> corregido el cobro de marcas de fabricante de armas de fuego, limitado el carrito al stock diario real, sincronizado el inventario al instante tras editar un mercader, añadida la plantilla <em>Vendedor de armas</em> (armas, flechas y virotes) y botón de entrega masiva de encargos listos.",
    "<strong>Junto con todo lo de la 1.74:</strong> Lucha improvisada (con Automated Conditions 5e), Diestra y Ejecutora con Midi-QOL y la barra de armas del HUD."
  ],
  "1.74.3": [
    "<strong>Diestra y Ejecutora con Midi-QOL, de verdad:</strong> Midi-QOL rehace la tirada de daño al abrir la ventana y se perdía lo que el módulo había añadido (la mano torpe salía «1d6 + 1» sin tu modificador). Ahora se vuelve a asegurar al final, sin duplicar: Diestra suma tu modificador con la característica explícita (por ejemplo <code>@abilities.dex.mod</code>) y Ejecutora, Montado, Rompecargas, el machete y la ballesta del asesino recuperan su dado extra."
  ],
  "1.74.2": [
    "<strong>Lucha improvisada:</strong> con Automated Conditions 5e, la ventana del arma improvisada ya explica que «Destrozar» es una casilla en la ventana del daño (antes hablaba del modo de ataque, que con ese módulo no aparece)."
  ],
  "1.74.1": [
    "<strong>Lucha improvisada con Automated Conditions 5e:</strong> si ese módulo está activo, «Destrozar» ya no se elige al atacar: la improvisada lleva un efecto y, al tirar el daño tras impactar (como dice la dote), aparece la casilla opcional <em>Destrozar (daño máximo)</em> en la ventana del daño. Pone al máximo sólo el dado del arma (también en crítico), una vez por turno y sólo con esa arma. Si el daño sale al máximo, el objeto se rompe. Con Midi-QOL, la ventana del daño tiene que mostrarse para poder marcar la casilla. Sin Automated Conditions 5e sigue el modo de ataque «Destrozar»."
  ],
  "1.74.0": [
    "<strong>Lucha improvisada (Improvised Fighting):</strong> si el personaje tiene la dote, es competente con todas las armas improvisadas y aparece el modo de ataque <em>Destrozar (daño máximo)</em> en las improvisadas no mágicas. Una vez por turno hace el daño máximo sin tirar; si el golpe entra, el objeto se rompe y la improvisada vuelve a preguntar qué coges.",
    "<strong>Diestra con la mano torpe:</strong> ahora suma siempre tu modificador al daño del ataque con la mano torpe (antes, un ataque reciente a una mano con la misma arma podía quitárselo) y lo indica en la tarjeta.",
    "<strong>Ejecutora:</strong> el dado extra sale también si quien tira el daño no tiene el objetivo marcado (se usa el objetivo que impactó Midi-QOL), y contra criaturas aturdidas o petrificadas, que también están incapacitadas.",
    "<strong>Descripciones:</strong> objetos mágicos, pociones, aceites, alcoholes y drogas con descripciones nuevas y ordenadas (tipo, rareza, sintonización, cargas, maldición).",
    "<strong>Kit de armero:</strong> su icono ya no da error 404 en la consola."
  ],
  "1.73.3": [
    "<strong>Arranque tras actualizar:</strong> la primera vez que se abre el mundo con una versión nueva, el módulo rehace sus compendios (unos 3000 objetos). Ahora lo hace por tandas, así Foundry no se queda congelado, y avisa con un mensaje mientras tanto. En los arranques siguientes no hace nada.",
    "<strong>Consola más limpia:</strong> quitados los avisos «No ability, skill, tool…» y «No valid rule found…» que salían al cargar: venían de textos del Manual y de estas novedades."
  ],
  "1.73.2": [
    "<strong>Barra de armas en el HUD de BG3:</strong> cuando las armas no caben, aparece debajo de las casillas una barra para moverlas de izquierda a derecha. Arrastra el asa o pulsa en la barra para saltar a esa parte; la rueda del ratón sigue funcionando. Antes dependía de la barra del navegador, que en Foundry podía no verse."
  ],
  "1.73.1": [
    "<strong>Expedición por Chult, pólvora y lluvia:</strong> el aviso para mojar las armas de pólvora con lluvia fuerte o tormenta sólo salía una vez en toda la campaña. Expedición guarda el día en Tomb of Annihilation y el módulo no lo encontraba, así que creía que ya había avisado «hoy». Ahora avisa cada día de lluvia; sin Tomb of Annihilation, usa el día del calendario de Foundry. Comprobado también el aviso de los alijos y la cola de compendios compartida: siguen funcionando."
  ],
  "1.73.0": [
    "<strong>Banco de armero:</strong> si un personaje lleva un kit de armero de fuego, su panel de armas muestra un botón nuevo (llave y destornillador). Abre una ventana para trabajar con las armas de fuego como dice Locked & Loaded.",
    "<strong>Mantener varias armas a la vez:</strong> tantas como el modificador de Destreza (mínimo 1), con 1 aceite de arma cada una. El mantenimiento también quita el sabotaje y el encasquillado.",
    "<strong>Reparar:</strong> un arma rota o saboteada se repara con una prueba de Destreza con el kit: CD 10 si es simple, 15 si es marcial y 20 si es artillería. Si un arma de calidad rota falla la prueba, se rompe para siempre y queda inservible.",
    "<strong>Mods por ranura:</strong> se acoplan desde el inventario y, al quitarlos, vuelven a él. Sin mantenimiento se pueden hacer tantos cambios como el modificador de Destreza; durante el mantenimiento, sin límite.",
    "<strong>Sabotear:</strong> se sabotea el arma de fuego de una criatura marcada como objetivo. Sólo lo ven el DJ y quien sabotea, y el arma no puede disparar hasta que se mantenga o se repare.",
    "<strong>Competencia con el kit de armero:</strong> ahora es una herramienta de dnd5e. En la ficha del personaje, Herramientas → «Kit de armero de fuego» (Destreza): ahí se le da competencia o pericia. El kit la toma sola, y la reparación usa la tirada de herramienta de dnd5e, con ventaja, bonificadores y Midi-QOL. Usar el kit desde la ficha también abre el banco. Los kits que ya tengan tus jugadores se actualizan solos.",
    "<strong>Nombres de las acciones del equipo:</strong> 131 objetos tenían un nombre propio para su acción («Soplar el silbato», «Aplicar aceite», «Lanzar»…) pero salían todos como «Usar». Ya sale cada uno con el suyo."
  ],
  "1.72.0": [
    "<strong>Objetos mágicos, aparte:</strong> las 469 armas, armaduras, escudos y municiones mágicas con nombre propio (Forged in Magic, Nybor, The Archer's Armory, munición encantada, Legendary Locker) son tesoro para dar como recompensa, no equipo de tienda. En los compendios pasan a una carpeta «Objetos mágicos» por rareza, dentro de armas, armaduras y munición.",
    "<strong>Manual:</strong> las páginas de armas, armaduras y munición sólo muestran equipo, con un aviso que lleva a la página nueva «Objetos mágicos (recompensas)», que los reúne por tipo y rareza con su valor y su efecto.",
    "<strong>Arma improvisada:</strong> «Se parece a…» ya no ofrece armas mágicas.",
    "<strong>Locked & Loaded, revisado con el libro:</strong> el mantenimiento pide el kit de armero además del aceite (1 hora; tantas armas como tu modificador de Destreza, 1 aceite por arma). Las CD del kit (10/15/20) son para reparar un arma rota o saboteada. Los aceites se aplican durante el mantenimiento o en 10 minutos con el kit, y los mods se acoplan en 1 minuto o durante el mantenimiento. El equipo de pistolero tiene su contenido real (farol, espejo, 40 disparos, 5 aceites…) y pesa 39 lb. Armas, mods, aceites, marcas y precios ya coincidían con el libro."
  ],
  "1.71.4": [
    "<strong>Kit de armero y aceite de arma (Locked & Loaded):</strong> sus descripciones explican ahora para qué sirven. El mantenimiento lleva 1 hora y 1 aceite de arma, devuelve la fiabilidad al máximo y despeja un encasquillado. Los mods se instalan desde La Forja, uno por ranura, y el kit da las CD para mantener, modificar o sabotear.",
    "<strong>Libro de origen corregido:</strong> los 26 mods de armas de fuego decían venir de Expanded Armoury en vez de Locked & Loaded, y 3 kits de armas orientales también. Ahora cada objeto cita su libro, y los mods ya no piden «herramientas de manitas o herrero»."
  ],
  "1.71.3": [
    "<strong>Propiedades de la ficha, ordenadas:</strong> en la ficha de un objeto, debajo de las propiedades de dnd5e, las del módulo van en grupos plegables según de dónde salen: propiedades del arma (o de la armadura o la munición), encantamientos (E), materiales, mejoras de la Forja y mods de armas de fuego. Cada grupo dice cuántas tiene activas y se abre solo si tiene alguna marcada.",
    "<strong>Cada propiedad donde corresponde:</strong> la ficha de un arma ya no ofrece las 81 propiedades que sólo valen para armaduras. Y al revés, armaduras, escudos y munición aceptan ahora todo lo que el catálogo y la Forja les ponen.",
    "<strong>Ninguna propiedad se pierde al guardar:</strong> dnd5e guarda como propiedades sólo las casillas que salen en la ficha. Antes, editar una munición de plata o de Hierro frío forjada le quitaba el material, y editar algunos escudos les quitaba Sigilosa, Sujeta o Retorno. Ahora, si un objeto tiene una propiedad que su tipo no ofrece, sale marcada en el grupo «Otras» y se conserva.",
    "<strong>Nombres sin repetir:</strong> propiedades distintas que se llamaban igual tienen ahora nombre propio. Por ejemplo, Crippling pasa a «Mutiladora» y Shredding a «Destrozadora» (Lacerate sigue siendo «Desgarradora»), y en inglés Balanced Throw, Explosive (L&L), Repeating (L&L) y Nimble (Armor)."
  ],
  "1.71.2": [
    "<strong>Propiedades y mejoras, cada una en su sitio:</strong> una propiedad que el arma trae de serie (el Brutal del Zweihänder, el Desviar de la katana, la Defensiva del estoque…) o que el DJ le da a una arma improvisada ya no sale como «mejora» en el panel ni en la Forja. Sólo cuenta como mejora lo que se forjó, y la Forja ya no ofrece «retirar» una propiedad de serie.",
    "<strong>Manual: propiedades por su origen:</strong> la página «Propiedades» separa las propiedades de serie de armas, armaduras y escudos de los encantamientos de munición (E), los materiales (Acero cristalino, Hierro frío…), las mejoras de la Forja y los mods de armas de fuego. Antes salían todas juntas como si fueran del arma.",
    "<strong>Runas de Arcanis en el manual:</strong> la tabla de Forged in Magic salía vacía y la de piedras rúnicas daba un texto genérico para estas runas; ahora salen las 25 con su efecto."
  ],
  "1.71.1": [
    "<strong>Apuntar, más fiable:</strong> el bonificador ya no se pierde al pulsar el ataque de la misma arma antes de tirar (pasaba con armas de fuego que no son del compendio del módulo), y sólo lo borra el cliente de quien mueve el token. Además ya funciona en todas las armas de fuego que tienen el botón, también la pistola de palma, el bastón-pistola, el rifle de ráfagas de Expanded, la recortada y las de Forged in Magic (antes el botón salía pero no sumaba).",
    "<strong>Cerrojo sin bloqueos:</strong> un rifle «de cerrojo» que no trae la acción de accionarlo (de otro compendio o hecho a mano) ya no se queda sin poder disparar.",
    "<strong>Manual y README al día:</strong> el manual del módulo explica las manos, el arma de reserva, los conjuntos I / II, la barra desplazable y las reglas de Arcane Artillery, con los accesorios descritos como en el libro."
  ],
  "1.71.0": [
    "<strong>Reglas de Arcane Artillery (Definitive Edition), sacadas del libro:</strong> las propiedades de sus armas de fuego y accesorios ya hacen lo que dice el libro, no sólo avisan.",
    "<strong>Apuntar:</strong> las armas de fuego tienen la acción «Apuntar» (acción adicional): +1 al siguiente disparo y +2 si apuntas otra vez. Se pierde al moverte, al usar otra acción o al disparar. La culata, la empuñadura de pistola y las miras suben ese bono; el freno de boca lo baja 1; el punto luminoso da además ventaja en alcance normal; la empuñadura delantera da +1 sin apuntar y el cañón pesado, desventaja sin apuntar. Con mira telescópica o de largo alcance hay que apuntar antes de disparar.",
    "<strong>Ráfaga y Automática:</strong> nuevos modos de ataque «en línea» (la primera tirada normal y las siguientes de la misma salva con desventaja: 3 objetivos la ráfaga, 6 la automática) y «a un objetivo» (con desventaja; si acierta, varias tiradas de daño). La ráfaga deja dos ataques por ronda y la automática uno. El compensador de retroceso quita la desventaja.",
    "<strong>Multidisparo:</strong> cada disparo tras el primero en el turno lleva −1 acumulado (−1, −2…), hasta los cañones del arma.",
    "<strong>Desgarradora y Rompecoberturas:</strong> al impactar, la armadura del objetivo pierde 1 de CA y se destroza a −3 (ligera), −5 (intermedia) o −8 (pesada); Rompecoberturas avisa de que daña la cobertura y cuenta como arma de asedio.",
    "<strong>Culatazo, corregido:</strong> ahora sigue el libro. El objetivo alcanzado hace una salvación de Constitución (CD 8 + competencia + Destreza), con desventaja si lleva armadura pesada, o queda derribado: sale una tarjeta con el botón de la salvación.",
    "<strong>Cerrojo, palanca y corredera:</strong> el rifle de cerrojo, el antimaterial, los de palanca y la escopeta de corredera tienen que accionar el mecanismo tras cada disparo (acción el cerrojo; acción adicional la palanca, la corredera y el cerrojo con Cerrojo recto). Hasta entonces no disparan.",
    "<strong>Riel:</strong> las miras, empuñaduras, bípode, freno de boca y acoples se forjan sólo en armas con riel de accesorios, como dice el libro. Lo ya montado no cambia."
  ],
  "1.70.0": [
    "<strong>Conjuntos de armas, como en BG3:</strong> junto a la CA de la barra (y en el panel) hay un botón «⇄ I / II». Al pulsarlo, lo que llevas en la mano se guarda en el conjunto actual y se equipa el otro: por ejemplo, I espada y escudo, II arco largo. La primera vez el II está vacío; equipa lo que quieras y quedará guardado en él. La armadura, los ataques naturales y lo que no ocupa mano no se tocan.",
    "<strong>Arreglo heredado:</strong> el bastón espada (ataque con el otro extremo), las armas con bayoneta (ataque de bayoneta) y la partesana y la espada de parada (Parada) no recibían su acción desde la versión 1.57. Ya la tienen, también las que ya estaban en fichas.",
    "<strong>Automática (L&amp;L):</strong> tras tirar el daño sale una tarjeta para repetir hasta N dados, los más bajos, gastando 1 bala del cargador por dado; dice el daño nuevo que hay que aplicar.",
    "<strong>Ráfaga (L&amp;L):</strong> con varios objetivos marcados, gasta 1 bala por objetivo (no dispara si no hay suficientes), compara la tirada con la CA de cada uno y reparte el daño total a partes iguales entre los alcanzados.",
    "<strong>Carga lenta:</strong> cada uso de «Recargar» mete una sola bala, así que llenar el arma cuesta tantas acciones como balas tiene (la escopeta de palanca, 4; el fusil de andanada Nock, 7).",
    "<strong>Más propiedades automáticas:</strong> <em>Palas curvas</em> suma +1 contra cobertura media y +2 contra tres cuartos (la cobertura cuenta la mitad); <em>Cuerda silenciosa</em>, y el <em>Supresor</em> a más de 30 pies, hacen que fallar estando oculto no te delate; con el <em>Cañón aturdidor</em>, si el disparo deja a alguien a 0 PG, cae inconsciente y estable (lo aplica el DJ)."
  ],
  "1.69.3": [
    "<strong>Nueva propiedad «No ocupa mano»:</strong> márcala en la ficha de un arma (entre sus propiedades) para que cuente 0 manos, se llame como se llame: la cola de un tiefling, un arma montada al hombro, un ataque con la cabeza. Las armas que no la tienen siguen como siempre; el golpe desarmado y los ataques naturales ya se detectan solos."
  ],
  "1.69.2": [
    "<strong>Golpes desarmados y ataques naturales ya no ocupan mano:</strong> el golpe desarmado (puñetazo, patada, cabezazo) y los ataques naturales de las criaturas cuentan 0 manos aunque vengan como arma normal (importados con Plutonium o de compendios viejos): Mordisco, Garras, Coletazo, Cornada, Tentáculos, Aguijón, Pezuñas, Embestida… y sus nombres en inglés (Bite, Claws, Tail, Slam, Gore…), con o sin paréntesis como «Bite (Wolf Form)». Un lobo con mordisco y una cimitarra ya no sale con las manos llenas. Lo que se empuña sigue contando aunque se parezca: guanteletes de garra, nudilleras, látigo o una daga llamada «Colmillo de víbora»."
  ],
  "1.69.1": [
    "<strong>Barra de BG3 con desplazamiento:</strong> cuando las armas no caben, su franja se desplaza a lo ancho con una barra fina debajo, arrastrando o con la rueda del ratón; al volver a pintarse, no pierde la posición.",
    "<strong>Forja en los controles de la escena:</strong> un botón con el martillo entre las herramientas de los tokens (a la izquierda) abre la Forja del token seleccionado.",
    "<strong>Actualizar armas desde la ficha (DJ):</strong> en el menú de la cabecera de cualquier ficha, «Actualizar armas (Armas Ampliadas)» pasa al momento sus armas, armaduras, escudos y munición a la versión del módulo, conservando lo mágico, como la ventana «Actualizar armas de las fichas» pero sólo para esa ficha."
  ],
  "1.69.0": [
    "<strong>Espada y arco a la vez, sin aviso rojo:</strong> un arma a distancia equipada que no cabe en las manos (el arco largo con la espada en la mano) queda «de reserva» —a la espalda o al cinto— en vez de contar como conflicto. El HUD lo dice con una nota azul y una etiqueta «Reserva»; en la barra de BG3, su casilla sale con borde discontinuo. El conflicto rojo sigue para lo que de verdad no cabe (mandoble y escudo).",
    "<strong>Panel sin BG3, con fichas:</strong> al pasar el ratón por la imagen de un arma del panel aparece la misma ficha que en la barra de BG3 (ataque, daño, alcance, manos, crítico, propiedades, mejoras); clic derecho abre sus detalles. El arsenal del panel también enseña la ficha de cada arma.",
    "<strong>Arma improvisada, atajos:</strong> botones de objetos típicos (pata de mesa, botella rota, silla, sartén, piedra, jarra, viga) y un campo «Se parece a…» con las armas cuerpo a cuerpo del compendio: si el objeto se parece a una daga, copia su dado, su daño, si se arroja y sus propiedades (regla del Manual del DJ). Sólo rellenan la ventana: el DJ sigue decidiendo.",
    "<strong>Propiedades que ahora actúan solas:</strong> <em>Repetición (L&amp;L)</em> da su ataque con la acción adicional (también a las armas que ya estaban en fichas); <em>Culatazo</em> avisa del retroceso al fallar por 5 o con Fuerza menor de 15 y te derriba con un 1; <em>Retroceso</em> dice cuántos pies retrocedes, una vez por turno; <em>Dispersión (L&amp;L)</em> calcula la mitad del daño para la criatura de al lado al impactar dentro del alcance normal; <em>Empuñadura vertical</em> da ventaja para resistir Desarmar y la <em>Correa táctica</em> impide que te quiten el arma aunque pierdas la tirada."
  ],
  "1.68.1": [
    "<strong>Arma improvisada, botón «Limpiar»:</strong> en la ventana, junto al contador de propiedades, un botón quita de golpe todas las elegidas, sus valores y la búsqueda, y deja el cursor en el buscador para escoger otras rápido. El dado, el tipo de daño y las casillas de arriba no se tocan."
  ],
  "1.68.0": [
    "<strong>Daño bien mostrado:</strong> las armas de daño fijo (la pistola de bolsillo, 2 perforante) y la cerbatana (1, no «1d1») ya enseñan su daño en el HUD, en las fichas y en los detalles; los alcances salen en pies.",
    "<strong>Ficha del arma más completa:</strong> al pasar el ratón por un arma de la barra de BG3 se ven, cada uno en su línea, el alcance, las manos que ocupa (1, 2 o «1 · 2 a dos manos»), el crítico ampliado y la maestría. Las armas del arsenal enseñan también su ataque, para decidir el cambio.",
    "<strong>Nombres en las casillas:</strong> si en BG3 tienes activado «Mostrar nombres de objetos», las casillas de armas, acciones, munición y arsenal muestran su nombre al pie, como las de BG3.",
    "<strong>Riel ordenado:</strong> con muchos avisos a la vez, los botones del lado se reparten en dos filas parejas, sin un botón suelto debajo."
  ],
  "1.67.1": [
    "<strong>Arma improvisada, corregida:</strong> su actividad «Cambiar objeto improvisado» tenía un identificador que Foundry no acepta (17 caracteres en lugar de 16); si ya pusiste el arma en una ficha con la 1.67.0, vuelve a arrastrarla desde el compendio. Al quitar una propiedad, su botón desaparece también en Foundry v14.",
    "<strong>Ventana más segura:</strong> pulsar atacar otra vez con la ventana abierta ya no abre otra ni ataca dos veces, y Enter en el buscador de propiedades ya no lanza el ataque. «Cambiar objeto improvisado» lleva su icono (una silla) en el HUD."
  ],
  "1.67.0": [
    "<strong>Arma improvisada:</strong> nueva arma simple en el compendio <em>Armas</em> para lo que se coja del entorno. Al atacar, una ventana pregunta qué objeto es, el dado (1d4 a 1d12), el tipo de daño, si se arroja (20/60), si eres competente y las propiedades que conceda el DJ —las 239 del módulo, con buscador—, que funcionan en ese ataque como en cualquier arma (también Desarmar, Momentum, Flexible…). Después, el ataque sigue solo.",
    "<strong>El DJ lo ve:</strong> cuando un jugador configura o cambia su objeto improvisado, el DJ recibe una tarjeta privada con el objeto, el dado y las propiedades."
  ],
  "1.66.0": [
    "<strong>Fichas de acción:</strong> Parada, Recargar, Mantener, runas… enseñan al pasar el ratón su ficha, con el icono del color de su coste (dorado acción, verde adicional, morado reacción), coste, usos (o carga y fiabilidad), descripción y «Clic: usar».",
    "<strong>Detalles del arma rehechos</strong> (clic derecho): nombre del color de su rareza, tipo, ataque, daño y alcance destacados, <em>propiedades con su nombre escrito</em> (antes solo iconos), Mejoras y Marcas, y barras de carga y fiabilidad en las armas de fuego."
  ],
  "1.65.0": [
    "<strong>Ficha del arma al pasar el ratón, como las de BG3:</strong> en la barra de armas, la casilla de ataque, la de Mejoras y Marcas y las del arsenal enseñan la ficha de objeto de BG3: imagen, nombre del color de su rareza, ataque y daño, <em>propiedades</em> como etiquetas, Mejoras y Marcas (las Marcas en dorado), arma de fuego (carga, fiabilidad, calidad, fabricante, aceites) y estados."
  ],
  "1.64.1": [
    "<strong>El riel también crece:</strong> la CA, las manos y los botones de Forja, Arsenal, Tienda y Manual siguen el tamaño que elijas con − y +.",
    "<strong>Mejoras y Marcas a la vista otra vez:</strong> cada arma con mejoras, Marcas, calidad o fabricante (armas de fuego), aceites o cargas tiene su casilla ✨ con el número (dorada si hay Marca); al pasar el ratón, la lista; con un clic, los detalles."
  ],
  "1.64.0": [
    "<strong>Barra de armas de BG3 más grande:</strong> por defecto, 2 filas de casillas un 50 % mayores en la misma altura que las 3 de BG3, con las marcas de las esquinas (+5, ×18, 2/6) más legibles.",
    "<strong>Botones − y +</strong> en la esquina de la barra (al pasar el ratón): Como BG3, Grande, Muy grande y Enorme. Cada jugador guarda su tamaño; también en los ajustes del módulo."
  ],
  "1.63.4": [
    "<strong>Aviso de novedades completo:</strong> al actualizar, este aviso enseña todas las versiones desde la última que viste (no solo la última), y vuelve a tener notas desde la 1.57.1.",
    "<strong>README al día:</strong> con los números reales de los compendios y el contador de manos."
  ],
  "1.63.3": [
    "<strong>La mano principal se queda:</strong> al cambiar un arma por otra desde el HUD se guarda la de la mano secundaria, como hasta la 1.59.1 (en la 1.61 se guardaba la principal).",
    "<strong>Revisado contra la 1.59.1:</strong> los 2.780 objetos de los compendios salen idénticos, con su automatización, y las pruebas de entonces siguen pasando."
  ],
  "1.63.2": [
    "<strong>Compendios llenos desde el principio:</strong> los nueve compendios vienen con todo su contenido (antes tres venían vacíos y seis con una copia muy antigua). Al entrar el DJ se siguen poniendo al día como siempre."
  ],
  "1.63.1": [
    "<strong>Corregido el daño de Byeshk y Metal estelar verde:</strong> fallaban al tirar daño contra infernales y celestiales.",
    "<strong>Corregido el daño de los Materiales de los Reinos:</strong> con Madera azul, Oricalco, Acero vítreo, Acero baatoriano… salía un error en cada golpe y efectos como la runa vampírica no se aplicaban.",
    "<strong>Nuevo ajuste «Control de manos»:</strong> personajes jugadores (por defecto; las fichas de monstruo traen todo equipado), todos o desactivado."
  ],
  "1.63.0": [
    "<strong>Tienda más clara:</strong> filtros en una barra, cada artículo en una línea con su precio y «Comprar», y rarezas con color (gris, verde, azul, morado y naranja).",
    "<strong>Generador de botín ordenado:</strong> «Generar» al final de la configuración, filtros solo cuando hay muchos objetos, cantidad con − y + y las acciones finales en un pie.",
    "<strong>Creador de tiendas:</strong> capacidades en una ficha, materiales plegados, y «Eliminar» aparte y en rojo."
  ],
  "1.62.0": [
    "<strong>Ves qué se guarda antes de equipar:</strong> en el arsenal, lo que obliga a guardar otra cosa dice qué («Cambiar»).",
    "<strong>Garras y mordiscos no ocupan manos</strong>, y la especie thri-kreen tiene cuatro brazos sola.",
    "<strong>Contador de manos con marcas</strong> y aviso si equipas desde la ficha algo que ya no cabe."
  ],
  "1.61.0": [
    "<strong>Manos:</strong> cada arma o escudo ocupa sus manos (dos manos 2, una mano o escudo 1). Un personaje tiene 2, o 4 con «Brazos secundarios»; se pueden fijar a mano con un clic en el contador de manos del HUD.",
    "<strong>Equipar ya no quita de más:</strong> si cabe, no se guarda nada; si no, solo lo justo."
  ],
  "1.60.0": [
    "<strong>Barra de armas para BG3 rehecha:</strong> misma altura, casillas y tema que la barra de BG3; un bloque por arma; clic derecho para los detalles; el arsenal se abre en una bandeja encima.",
    "<strong>Panel propio más limpio:</strong> herramientas arriba y un botón «⋯» con Manual, Compacto, Tamaño y Fijar posición."
  ],
  "1.59.1": [
    "<strong>Compendios que no se pisan con otros módulos:</strong> se acabó el «Error al sincronizar compendios: armas» y el fallo de Midi-QOL en <code>getWeaponBaseTypes</code>."
  ],
  "1.59.0": [
    "<strong>Alijos de Chult con hallazgos del arsenal:</strong> con Expedición por Chult, al abrir un alijo el DJ recibe hallazgos del arsenal (armas con Marca o material, consumibles, materiales de la selva) y el Generador de botín tiene la temática <em>Chult (selva)</em>."
  ],
  "1.58.0": [
    "<strong>Encargos a PNJ:</strong> los mercaderes con Forja trabajan con plazo; el objeto se queda en el taller y vuelve mejorado cuando pasa el tiempo del mundo.",
    "<strong>Tienda que compara:</strong> cada artículo dice si mejora tu CA o tu daño medio. La Forja recuerda la última pestaña y el Botín se reparte entre el grupo."
  ],
  "1.57.1": [
    "<strong>Correcciones:</strong> runas de Arcanis duplicadas en el compendio, nombres de los modos de ataque en la tarjeta de dnd5e, el Iluminador devuelve la luz que tenía el token y nombres repetidos entre libros."
  ],
  "1.57.0": [
    "<strong>Alcohol &amp; Drugs (84 consumibles y tabla de taberna):</strong> Integrados 50 licores/cervezas/vinos/sidras/champanes, 9 alcoholes mágicos y 25 drogas con salvaciones, riesgos de adicción, efectos activos automáticos y la nueva RollTable <code>ad-tavern-drinks</code> (15 tablas en total).",
    "<strong>Motor de Intoxicación, Calendario de Adicciones y Abstinencia:</strong> Seguimiento automático (0–10) con <code>ActiveEffect</code> nativo v14, control de saciedad por tiempo de mundo (<code>worldTime</code>) con botones en chat y selector de adicciones en el HUD.",
    "<strong>Venenos, Aceites y HUD ampliado:</strong> Recubrimiento automático de armas/munición (×3) con condición enlazada y limpieza en el HUD, expiración automática por tiempo para aceites, filtros por propiedad en el Arsenal y soporte completo en BG3 Deck.",
    "<strong>Compatibilidad dnd5e 6.x, Hierro frío y Bane Weapons:</strong> Detección unificada de tipos de criatura (principal, subtipo y personalizado ES/EN), sincronización de Hierro frío y <em>Sacred</em> en <code>bane-weapons-5e</code>, rutas nativas <code>system.rolls</code> y botón para refrescar descripciones e iconos en ítems importados.",
    "<strong>Botín, Mercaderes y Compendios ampliados:</strong> 3 nuevas temáticas y 5 plantillas en Botín (<em>Reyerta de taberna</em>, <em>Alijo alquímico</em>, <em>Arsenal de pólvora</em>, <em>Botín cazamonstruos</em> y <em>Cámara de reliquias</em>), 3 nuevas especialidades y plantillas en Mercaderes (<em>Armero de pólvora</em>, <em>Gremio cazamonstruos</em> y <em>Mercado negro</em>) con aceites de armas de fuego, trampas y reliquias de FiMR/Locked &amp; Loaded, carpeta <em>Gemas y polvo arcano</em> en <code>materiales</code> y botón <em>Sincronizar compendios</em>."
  ],
  "1.56.0": [
    "<strong>Materials of the Realms (52 materiales, 112 objetos y 2 tablas):</strong> Integrados 52 materiales especiales en La Forja, 29 venenos (con áreas y estados), 46 gemas (26 con actividades/efectos), 16/16 objetos alquímicos activos, 21 lingotes/núcleos y 2 nuevas RollTables (<code>motr-materials</code> y <code>motr-alchemy-poisons</code>).",
    "<strong>Automatización de materiales en Forja, Combate y CA:</strong> Soporte automático de peso, sigilo, FUE, <code>foc</code>/<code>mgc</code>, resistencias, actividades nativas (<em>Dlarun</em>, <em>Fever Iron</em>, <em>Mournlode</em>, <em>Zardazik</em>), críticos 19–20, daños extra y cálculos en <code>attack.mjs</code>, <code>damage.mjs</code> y <code>ac.mjs</code> (52/52 materiales automatizados, incluidos <em>Aurorum</em>, <em>Bronzewood</em>, <em>Densewood</em>, <em>Frystalline</em>, <em>Pearlsteel</em>, <em>Soarwood</em> y <em>Urdukar</em>).",
    "<strong>Botín, Mercaderes y Manual renovados:</strong> Escala de encuentro (1–4) y afinidad temática en Botín, editor de stock diario en Mercaderes, filtro por rareza, venta por lotes, filtros de materiales por tipo/efecto y uso opcional de lingotes en La Forja, especialidad de Joyero / Gemólogo en Mercaderes y filtro por suplemento en Botín, y nuevo capítulo completo de <em>Materials of the Realms</em> en el Manual.",
    "<strong>Pulido de iconos e i18n:</strong> Corregidos 78 iconos pendientes (lingote de azurita, 20 bombas Ghesh y 57 kits) más los 112 de MotR, con paridad 100% ES/EN (4.340 claves)."
  ],
  "1.55.0": [
    "Nueva expansión: Locked & Loaded — A Guide to Firearms & The Gunslinger (26 armas de fuego simples y marciales, munición, kit de armero, aceite de mantenimiento y 5 objetos mágicos del Apéndice A).",
    "Fiabilidad, Recarga numérica y Mantenimiento: seguimiento en el HUD y motor de combate de Reload (N), dado de Fiabilidad (d4/d6/d8) y consumo de Aceite de mantenimiento.",
    "11 Marcas de Fabricante de armas de fuego (Awe & Sons, Big Brain Inc., Bunker Breaker, Harrion Arms, Hummingbird, Hunter-Killer, Progress Co., Shooter's Stock, Vortex, Whisper y Young Junker) aplicables desde La Forja.",
    "26 Mods de arma de fuego en 5 ranuras exclusivas (Cañón, Armazón, Equipo, Receptor y Mira) y 21 Aceites de arma de fuego (24 h o hasta fiabilidad 1, con soporte de 2 aceites mediante Depósito de aceite).",
    "Nuevo capítulo de Locked & Loaded en el Manual del módulo y suite completa de pruebas unitarias."
  ],
  "1.54.1": [
    "<strong>Manual del módulo renovado (<code>scripts/manual.mjs</code>, <code>styles/armas.css</code>):</strong> Sustituidos todos los iconos incompatibles por iconos FontAwesome 6 Free válidos, añadidas cabeceras fijas y hover elegante en las tablas, incorporados los 4 materiales especiales de Arcanis en la guía de La Forja y ampliada la sección de <em>Forged in Magic: Reforged</em> con contadores dinámicos, resumen de automatizaciones y tabla completa de las 25 Runas de Arcanis."
  ],
  "1.54.0": [
    "<strong>Automatización de <em>Forged in Magic: Reforged</em> (<code>scripts/build.mjs</code>, <code>scripts/data/fimr-weapons.mjs</code>, <code>scripts/data/fimr-gear.mjs</code>):</strong> Añadidos efectos pasivos nativos (<code>ActiveEffect</code>), actividades y resistencias a <em>Armadura de esquirlas de hielo</em> (resistencia al frío), <em>Escamas de Yarris</em> (velocidad de nado 30 pies), <em>Cazador de sombras</em> (resistencia necrótica + aura radiante <code>4d6</code> CD 16 Carisma), <em>Escudo del Defensor</em> (<code>+2</code> CA), <em>Anillos de lucidez</em> (inmunidad a hechizado/aturdido), fetiches de animales y monstruos (velocidad, habilidades, resistencia al frío y ataques/salvaciones de basilisco, behir y remorhaz) y las 10 municiones mágicas de asedio con sus áreas, salvaciones y conjuros reales.",
    "<strong>Motor de combate FiMR (<code>scripts/engine/damage.mjs</code>, <code>scripts/engine/attack.mjs</code>):</strong> Automatizado el daño extra de <em>Beso de Beltine</em> (<code>+2d6</code> radiante contra muertos vivientes) y añadidos avisos contextuales en críticos y tiradas para <em>La Hoja de Natüs</em>, <em>Rompetierras</em>, <em>Brazalete de cola</em>, <em>Atavío de los forestales</em> y <em>Armadura de esquirlas de hielo</em>."
  ],
  "1.53.0": [
    "<strong>Traducción y limpieza integral de <em>Forged in Magic: Reforged</em> (<code>lang/es.json</code>, <code>lang/en.json</code>):</strong> Traducidas al español y limpiadas de textos residuales del PDF todas las 327 entradas restantes de FiMR (89 de armas/armaduras/munición y 238 de equipo, pociones, fetiches, anillos, varas, bastones, varitas, artefactos y objetos maravillosos), logrando cobertura 100% en español.",
    "<strong>Bala zumbadora (<code>scripts/data/fimr-weapons.mjs</code>):</strong> Añadido su daño adicional de <code>2d6</code> de trueno (<code>thunder</code>) al impactar."
  ],
  "1.52.1": [
    "<strong>Pulido de ítems de <em>Forged in Magic: Reforged</em> (<code>lang/es.json</code>, <code>lang/en.json</code>, <code>scripts/build.mjs</code>, <code>scripts/data/fimr-weapons.mjs</code>):</strong> Limpiadas más de 130 descripciones extraídas del PDF con restos de tablas, cabeceras de página o placeholders genéricos (incluidas las 10 municiones de asedio con su conjuro exacto, <em>Kelisar</em>, <em>Loriga del Sol Negro</em>, <em>Armadura de la luz de Illiir</em>, <em>Martillo traliano</em>, esferas alquímicas y fetiches), y añadida resistencia al daño de fuego nativa en <code>buildArmor</code> para la <em>Loriga del Sol Negro</em>."
  ],
  "1.52.0": [
    "<strong>Marcas de Arma al cargar y en Midi-QOL (<code>scripts/brands.mjs</code>, <code>scripts/engine/damage.mjs</code>):</strong> Al iniciar la partida se sincronizan automáticamente las armas con Marcas de Arma ya existentes en fichas de personaje (horneando sus dados extra en actividades), y <code>onBuildDamage</code> reinyecta <code>magicalPlus1</code> incluso si <code>Midi-QOL</code> reconstruye <code>parts</code> tras <code>preRollDamageV2</code>.",
    "<strong>Generador de Botín + FiMR (<code>scripts/loot.mjs</code>):</strong> Añadidos los objetos maravillosos, consumibles y los 4 materiales especiales de <em>Forged in Magic: Reforged</em> (<code>fervidite</code>, <code>glassSteel</code>, <code>sarishanSteel</code>, <code>temperedSarishan</code>) a los pools del botín, y horneado directo de Marcas de Arma al imbuir botín."
  ],
  "1.51.2": [
    "<strong>Corrección de esquema en Munición de asedio (<code>dnd5e 6.1.1</code>):</strong> Añadida la propiedad <code>quantity: 1</code> a los 10 proyectiles de asedio (20 objetos con su variante de virote) en <code>scripts/data/fimr-weapons.mjs</code> y blindado <code>buildAmmo</code>/<code>unitPrice</code> en <code>scripts/build.mjs</code> para evitar <code>NaN</code> en <code>system.weight.value</code> y <code>system.price.value</code> durante la sincronización del compendio.",
    "<strong>Enrichers del Manual:</strong> Corregidos los enrichers de la prueba de Acrobacias o Atletismo y de la referencia a Juego de manos en <code>scripts/manual.mjs</code> para evitar avisos en consola al abrir el diario."
  ],
  "1.51.1": [
    "<strong>Marcas de Arma en Midi-QOL e icono 404 (<code>brands.mjs</code>, <code>engine/damage.mjs</code>):</strong> Las armas con Marcas de Arma (incluidas las del generador de Botín) ahora hornean sus dados elementales/extra activos según el nivel del portador y aplican el <code>+1</code> de <em>Mágica +1</em> directamente en <code>postBuildDamageRollConfig</code> para Midi-QOL; además se corrige el icono 404 <code>fog-envelope-smoke-blue.webp</code>."
  ],
  "1.51.0": [
    "<strong>Forged in Magic: REFORGED (Arcanis 5E):</strong> Integración completa del suplemento con 6 cualidades nuevas (<em>Penetrante</em>, <em>Empuñadura de cesta</em>, <em>Daño versátil</em>, <em>Uso cuerpo a cuerpo</em>, <em>Emboscada</em>, <em>Vestida</em>), 4 materiales especiales (<em>Fervidita</em>, <em>Acero vítreo</em>, <em>Acero de Sarish</em> y <em>Templado</em>), 12 armas y 3 armaduras base, 14 municiones, 21 armaduras y 7 escudos mágicos, 73 armas mágicas, 12 artefactos, 29 fetiches, 30 anillos, 24 varas/bastones/varitas, ~130 objetos maravillosos, 38 objetos alquímicos/elixires/pociones, 21 conjuros, 25 Runas de Arcanis y 2 tablas aleatorias nuevas."
  ],
  "1.50.3": [
    "<strong>Acabado visual profesional del HUD y barra BG3 (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>):</strong> Las casillas de ataque sin munición muestran su dado de daño (<code>1d12</code>, <code>2d12</code> con Impulso, etc.) en la esquina superior; las acciones adicionales y reacciones se distinguen por color (verde esmeralda / violeta) tanto en la barra BG3 como en el panel estándar; las armas con aceites, marcas o encantamientos activos lucen borde resaltado; y la rejilla BG3 completa 14 columnas (42 casillas) para llenar la barra de extremo a extremo."
  ],
  "1.50.2": [
    "<strong>Tamaño completo y espaciado profesional en la barra BG3 (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>):</strong> Conserva la anchura original completa de la barra central de BG3 (sin encogerse al ocultar su rejilla), elimina el recorte de la 3.ª fila, organiza los botones laterales (CA, Forja, Aceites, Botín, Tienda, Manual) en una columna limpia de 2×N sin superponerse con los iconos de armas, y da aire a los 3 botones de la columna derecha (<em>Short Rest</em>, <em>Long Rest</em> y <em>Armas/BG3</em>)."
  ],
  "1.50.1": [
    "<strong>Rejilla 3×N estilo BG3 y corrección de A dos manos / tooltips (<code>apps/hud.mjs</code>, <code>engine/damage.mjs</code>, <code>styles/armas.css</code>):</strong> Rediseñada la barra clonada como una rejilla auténtica de 3 filas con casillas vacías de relleno y variables CSS exactas de <code>bg3-hud-core</code>; corregidos los tooltips que mostraban <code>AA.Prop.*</code> usando <code>propLabel()</code>; ocultado <em>A una mano</em> en armas con propiedad <em>A dos manos</em> (<code>two</code>); y evitado que <em>Versátil</em> escale un arma <code>two</code> de <code>1d12</code> a <code>1d20</code>."
  ],
  "1.50.0": [
    "<strong>Integración real dentro de la columna de Descanso de BG3 (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>):</strong> El botón <em>Armas</em> ahora se inserta directamente dentro de <code>.bg3-restturn-container</code> (junto a <em>Short Rest</em> y <em>Long Rest</em>, usando sus mismas clases y variables CSS de <code>bg3-hud-core</code>) para no chocar nunca con el chat de Foundry; al pulsarlo, reemplaza únicamente la rejilla central (<code>.bg3-hud-region-center</code>) manteniendo intactos tu retrato de BG3 y los botones de descanso."
  ],
  "1.49.1": [
    "<strong>Pulido de munición y selectores en el HUD (<code>apps/hud.mjs</code>, <code>tests/forge-hud.test.mjs</code>):</strong> Al atacar desde el HUD o la barra BG3 (incluso con tirada rápida), se envía explícitamente la munición seleccionada (<code>ammunition</code>); los selectores de munición y aceites pasan automáticamente a un desplegable limpio cuando hay más de 4 opciones; y se reinicia el estado de la barra BG3 si desactivas el módulo."
  ],
  "1.49.0": [
    "<strong>Selector de munición, aceites y Manual desde el HUD (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>, <code>lang/*.json</code>):</strong> Añadido acceso directo al <strong>Manual</strong> y a los <strong>Aceites de arma</strong> del inventario tanto en la barra clonada de BG3 como en el panel estándar; además, las armas con munición muestran un <strong>selector rápido de munición</strong> (casilla en la barra BG3 o botón en el panel) para elegir qué flechas/virotes/balas usar sin abrir la ficha."
  ],
  "1.48.0": [
    "<strong>Separadores visuales estilo BG3 y documentación al día (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>, <code>README.md</code>):</strong> Añadidos separadores verticales de puntos (<code>aa-bg3-sep</code>) entre cada arma o pieza de equipo dentro de la barra clonada de BG3 para distinguir de un vistazo sus modos y actividades, y actualizado <code>README.md</code> con todas las cifras y sistemas actuales del módulo."
  ],
  "1.47.2": [
    "<strong>Pulido de la barra BG3 (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>):</strong> Evita que arrastrar o hacer doble clic mueva la barra clonada fuera de su sitio, garantiza altura mínima de <code>96 px</code> y <code>box-sizing: border-box</code> para encajar al píxel con <em>BG3 Inspired HUD</em>, y resalta en rojo las insignias de armas mojadas, encasquilladas o sin munición."
  ],
  "1.47.1": [
    "<strong>Barra clonada con estética BG3 (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>):</strong> El botón lateral de <em>Armas Ampliadas</em> adopta el diseño de los botones de descanso de <em>BG3 Inspired HUD</em> y, al pulsarlo, reemplaza la barra de BG3 por una barra con su mismo estilo visual: retrato circular con CA, cuadrícula de casillas cuadradas (<code>aa-bg3-slot</code>) para ataques, modos, acciones de Nybor/runas/armaduras y utilidades (clic derecho para inspeccionar el objeto), y botones laterales de <strong>La Forja</strong> y <strong>BG3</strong> para volver."
  ],
  "1.47.0": [
    "<strong>Cambio de barra integrado en BG3 Inspired HUD (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>, <code>lang/*.json</code>):</strong> Cuando usas <em>BG3 Inspired HUD</em> en modo <em>Automático</em>, ya no queda ningún panel flotando suelto: aparece una pestaña acoplada al borde de la barra de BG3 (<code>⚔️ Armas (N)</code> + acceso directo a La Forja) que <strong>reemplaza la barra de BG3 en su mismo sitio y tamaño</strong> por una cuadrícula con estilo BG3 de tus armas, modos de ataque, aceites, cargas y habilidades de Nybor/runas. Pulsa <code>← BG3</code> o <code>Esc</code> para volver al instante."
  ],
  "1.46.1": [
    "<strong>HUD anclado abajo y pulido visual (<code>apps/hud.mjs</code>, <code>styles/armas.css</code>, <code>data/properties.mjs</code>):</strong> Al desplegar el Panel de armas desde la flecha (<code>▲</code>), ahora se expande siempre <strong>hacia arriba</strong> desde su borde inferior (incluso tras arrastrarlo) sin tapar la barra de macros; añadida barra de desplazamiento dorada fina en la lista de armas, cabecera fija en modo compacto y diferenciado el icono de <em>Sutil</em> (<code>fa-wind</code>) frente a <em>Ligera</em> (<code>fa-feather-pointed</code>)."
  ],
  "1.46.0": [
    "<strong>Manual dividido por categorías y Enrichers de <code>dnd5e</code> (<code>scripts/manual.mjs</code>, <code>packs/manual</code>):</strong> La página de armas se ha organizado en cuatro secciones independientes (<strong>Armas: Simples</strong>, <strong>Armas: Marciales</strong>, <strong>Armas: Avanzadas</strong> y <strong>Armas: Exóticas y Especiales</strong>) con contadores por tipo y notas de competencia; además, el Manual integra <em>enrichers</em> nativos de <code>dnd5e</code> (referencias de reglas, daño, curación, salvaciones, pruebas y herramientas) para mostrar tooltips de reglas/daños/estados y lanzar tiradas directamente desde el diario."
  ],
  "1.45.1": [
    "<strong>Limpieza de aceites, Foundry v14 y Manual (<code>engine/oils.mjs</code>, <code>main.mjs</code>, <code>manual.mjs</code>):</strong> Al caducar un aceite tras un descanso, se retira la propiedad <code>mgc</code> si la añadió el aceite y el objeto no tiene otra magia; <code>ArmasAmpliadas.openUpdate()</code> usa <code>render({ force: true })</code>; y completada la maquetación con tarjetas en las páginas de <em>Galore</em> y <em>Asinine</em> del Manual."
  ],
  "1.45.0": [
    "<strong>Rediseño profesional del Manual (<code>scripts/manual.mjs</code>, <code>styles/armas.css</code>, <code>packs/manual</code>):</strong> Maquetación unificada con bloques destacados, tarjetas en cuadrícula, insignias por tipo de automatización y tablas envueltas en todas las páginas; y documentación actualizada con buscadores/filtros y reversión en La Forja, cargas/aceites/armaduras en el HUD, automatizaciones recientes de Nybor y Propiedades, y Objetos maravillosos en Botín y Tienda."
  ],
  "1.44.3": [
    "<strong>Pulido de filtro arcano (<code>apps/forge-app.mjs</code>):</strong> Al usar «Solo lo que puedo pagar» en Encantamientos arcanos con un mercader de nivel limitado, se descartan correctamente los grados superiores a <code>maxArcIdx</code>."
  ],
  "1.44.2": [
    "<strong>Filtros completos en La Forja (<code>apps/forge-app.mjs</code>, <code>lang/*.json</code>):</strong> Añadidos buscador por texto y filtro «Solo lo que puedo pagar» en <em>Encantamientos arcanos</em> y <em>Materiales</em>, además de buscador en <em>Marcas de arma</em>, manteniendo foco y cursor al escribir."
  ],
  "1.44.1": [
    "<strong>Pulido de Tienda en inglés y cobertura de pruebas (<code>apps/forge-app.mjs</code>, <code>tests/</code>):</strong> Corregida la descripción de objetos <code>gear</code> en inglés en la pestaña Tienda de La Forja usando <code>Gear.&lt;id&gt;</code>; y ampliada la suite de regresión (<code>systems-extra.test.mjs</code>) para cubrir CA/propiedades de armadura (<code>ac.mjs</code>), piedras rúnicas, encantamientos arcanos y marcas de arma."
  ],
  "1.44.0": [
    "<strong>Suite de pruebas automatizadas (Punto 5 — <code>package.json</code>, <code>tests/</code>):</strong> Añadida batería permanente de regresión ejecutada con <code>npm test</code> o <code>node tests/run-all.mjs</code> cubriendo validación estática e i18n, encantamientos Nybor y propiedades, reversión en La Forja y HUD, y botín y mercaderes."
  ],
  "1.43.1": [
    "<strong>Pulido de Botín y Tienda (<code>loot.mjs</code>, <code>apps/forge-app.mjs</code>):</strong> Conversión exacta de denominaciones (<code>pp</code>/<code>gp</code>/<code>ep</code>/<code>sp</code>/<code>cp</code>) al calcular <code>priceGp</code> y el valor total del botín; y sincronización automática del carrito si se compra directamente un objeto con stock limitado."
  ],
  "1.43.0": [
    "<strong>Botín y Mercaderes (Punto 4 — <code>loot.mjs</code>, <code>merchants.mjs</code>, <code>apps/forge-app.mjs</code>, <code>apps/loot-app.mjs</code>, <code>apps/merchant-app.mjs</code>):</strong> Corregida la generación y relanzado de objetos maravillosos de Nybor (<code>scope: wondrous</code>, <code>source: gear</code> y categoría <code>wondrous</code>) en el Creador de Loot; añadido el filtro de categoría <em>Objetos maravillosos</em> en la pestaña Tienda de La Forja; protegida la compra directa y por carrito cobrando y verificando el stock antes de descontar inventario (con reembolso si falla el socket); añadido control para montos demasiado pequeños en el reparto de monedas; y preservado el foco numérico seguro en el Creador de Mercaderes."
  ],
  "1.42.1": [
    "<strong>Pulido de reversión, filtros y HUD (<code>upgrades.mjs</code>, <code>forge-app.mjs</code>, <code>hud.mjs</code>):</strong> Guardado exacto de <code>denBefore</code>, <code>vdenBefore</code>, <code>prevMagProp</code> y <code>prevScatter</code> al revertir mejoras; cálculo por unidad en «Solo lo que puedo pagar» para munición; apertura de hojas con <code>render({ force: true })</code> (Foundry v14); y subtítulo de CA en armaduras/escudos del HUD."
  ],
  "1.42.0": [
    "<strong>Calidad de vida en La Forja y el HUD (Punto 3 — <code>forge-app.mjs</code>, <code>loot-app.mjs</code>, <code>hud.mjs</code>, <code>upgrades.mjs</code>, <code>materials.mjs</code>):</strong> Añadidos buscadores por texto y filtro «Solo lo que puedo pagar» en <em>Mejoras</em>, <em>Nybor</em> y <em>Piedras rúnicas</em>; botones para retirar mejoras físicas (<code>removeUpgrade</code>) o materiales/obra maestra (<code>removeMaterial</code>) aplicados por error; corregido el enlace de vista previa en Tienda y Botín para que no abra el navegador en la app de escritorio; y mejoras en el HUD del token (cargas <code>rem/max</code> en botones, habilidades activables de Nybor/Runas en armaduras/escudos e indicador de aceite activo en munición)."
  ],
  "1.41.2": [
    "<strong>Correcciones críticas de combate y compatibilidad (<code>damage.mjs</code>, <code>attack.mjs</code>, <code>cards.mjs</code>):</strong> Añadido helper <code>isMelee</code> faltante en <code>damage.mjs</code> (evita <code>ReferenceError</code> con <em>Berserker</em> y <em>Del bárbaro</em>); corregida <em>Armadura equilibrada</em> (<code>aaBalanced</code>) y mejoras desarmadas (<code>aaFingerblades</code>/<code>aaSparkBracers</code>) para que apliquen desde la armadura equipada incluso con armas estándar; resolución de <code>origin</code> como UUID en <em>De escamas de dragón</em>; ventaja nativa en Supervivencia para <em>Del explorador</em> y aviso en Sigilo para <em>De la cima sombría</em>; y cierre mediante socket GM en tarjetas de <em>Furia berserker</em> y <em>Del trol</em> para que cualquier jugador pueda pulsarlas."
  ],
  "1.41.1": [
    "<strong>Pulido de compatibilidad con dnd5e 6.1.1, Midi-QOL y AC5e (<code>attack.mjs</code>, <code>damage.mjs</code>, <code>nybor.mjs</code>):</strong> Movidas las notas de salvaciones y habilidades a <code>postBuildSavingThrowRollConfig</code> y <code>postBuildSkillRollConfig</code> para que aparezcan siempre en las tarjetas de chat; añadido Active Effect condicional de <em>AC5e</em> para <em>De escamas de dragón</em>; y limpieza de etiquetas <code>[bludgeoning]</code> → <code>[force]</code> en <em>Del monje</em> para compatibilidad completa con Midi-QOL."
  ],
  "1.41.0": [
    "<strong>Automatización de propiedades de equipo y armas (Punto 2 — <code>upgrades.mjs</code>, <code>materials.mjs</code>, <code>ac.mjs</code>, <code>attack.mjs</code>, <code>damage.mjs</code>):</strong> <em>Liberación rápida</em> (<code>aaQuickRelease</code>) añade actividad para desequipar la armadura con 1 acción; <em>Decorada</em> y <em>Cristal profundo</em> añaden la propiedad nativa de canalizador (<code>foc</code>); <em>Equilibrada</em> (<code>aaBalanced</code>) usa automáticamente Destreza en ataque y daño si la diferencia FUE/DES ≤ 4.",
    "<strong>Notas y avisos automáticos:</strong> Añadidos en tiradas de ataque, habilidad y salvación para <em>Palas curvas</em> (cobertura +1/+3), <em>Sigilosa</em> (fallo oculto), <em>Arnés de escalada</em> (Atletismo), <em>Con bolsillos</em> (Juego de manos), <em>Transpirable</em> y <em>Aislada</em> (CON contra calor/frío), y actualizado el Manual (<code>properties.mjs</code>)."
  ],
  "1.40.1": [
    "<strong>Pulido y correcciones de Nybor + Midi-QOL/AC5e (<code>damage.mjs</code>, <code>attack.mjs</code>, <code>cards.mjs</code>):</strong> Corregida la guarda de <code>onPreDamage</code> para que <em>Del bárbaro</em>, <em>Del explorador</em>, <em>Del monje</em> y <em>Del pícaro</em> funcionen también al atacar con armas estándar o ataques desarmados oficiales; fijado <code>options.type = \"force\"</code> en <em>Del monje</em>; ventaja automática en <em>De escamas de dragón</em> frente a alientos/presencia pavorosa; y botones interactivos en chat para <em>Maldición de furia berserker</em> (tirar SAB CD 15) y <em>Del trol</em> (+5 PG temp.)."
  ],
  "1.40.0": [
    "<strong>Automatización integral de Encantamientos de Nybor (<code>nybor.mjs</code>, <code>engine/attack.mjs</code>, <code>engine/damage.mjs</code>):</strong> Añadidos Active Effects y actividades automáticas para <em>De sombra arbórea</em> (Sigilo en penumbra/oscuridad), <em>Contundente</em> (ataque de escudo 1d6), <em>Protector</em> (reacción), <em>De venganza</em> (reacción 1d6 psíquico SAB CD 13), <em>Del trol</em> (+5 PG temp. al inicio de turno si no sufrió ácido/fuego), <em>Del explorador</em> (ventaja Supervivencia y +1d4 vs presa marcada), <em>Del bárbaro</em> (+2 en Furia), <em>Del monje</em> (ataques desarmados mágicos de fuerza), <em>Del pícaro</em> (aviso PG temp. en Ataque furtivo), <em>De acero oscuro</em> y <em>De escamas de dragón</em> (avisos de salvación), <em>Leal</em> y los 4 <em>Objetos conscientes</em> (actividad de comunicación).",
    "<strong>Maldiciones de Nybor activas:</strong> <em>Maldición de fragilidad</em> aplica vulnerabilidad contundente; <em>Maldición de torpeza</em> impone desventaja en iniciativa y salvaciones de Destreza; <em>Maldición de furia berserker</em> avisa en chat (SAB CD 15) al recibir daño; y <em>Maldición del imán de proyectiles</em> alerta ante ataques a distancia cercanos."
  ],
  "1.39.0": [
    "<strong>Descripciones de Materiales, Kits y Polvo de Gemas (<code>lang/*.json</code>, <code>build.mjs</code>):</strong> Añadida la descripción faltante de <em>Polvo de gemas común (Común)</em>, corregida la atribución de libro en el compendio de materiales (<em>Nybor</em>, <em>Ghesh</em> y <em>Martial Weapon Upgrades</em>) y enriquecidas las descripciones de los 12 kits de <em>The Complete Armorer's Handbook</em>, los kits de <em>Sendas marciales</em>, el polvo de gemas y las piedras rúnicas con su regla mecánica y su uso en La Forja.",
    "<strong>Rediseño integral del Manual del módulo (<code>manual.mjs</code>, <code>armas.css</code>):</strong> Nueva estética editorial con cabecera de estadísticas en vivo, tarjetas de guía rápida para Jugadores y DJ, bloques destacados por sistema, tablas estilizadas, conteos actualizados, las 9 pestañas de La Forja y cobertura completa de <em>Nybor's Tome of Enchantments</em> y <em>Weapon Brands</em>."
  ],
  "1.38.1": [
    "<strong>Corrección crítica en La Forja / Tienda (<code>merchants.mjs</code>):</strong> Eliminado un bloque duplicado en <code>sellableItems</code> que provocaba el error <code>category is not defined</code> al abrir La Forja desde el HUD o la barra de herramientas."
  ],
  "1.38.0": [
    "<strong>Auditoría integral de Materiales, Encantamientos y Nybor:</strong> Corregido el lingote de acero <em>Tamahagane</em> para que la Forja lo detecte y consuma automáticamente, normalizado el nombre en español de la <em>Piedra marina de Azurita</em> y completada la aplicación física de <em>Mithral</em> en el generador de botín.",
    "<strong>Polvo de gemas funcional en Nybor:</strong> Añadido el <em>Polvo de gemas común (10 po)</em> y conectado el consumo automático de polvo de gemas (10 / 100 / 1.000 po) al forjar encantamientos de Nybor para descontar su valor del coste en oro.",
    "<strong>6 nuevos encantamientos icónicos de Nybor (Cap. 5):</strong> <em>De desplazador</em> (desventaja automática contra el portador), <em>Glamurosa</em> (+1 CA en Mayor y actividad ilusoria), <em>De sombra arbórea</em>, <em>Contundente</em> (escudo), <em>Saludable</em> (inmunidad a enfermedades) y <em>Vampírica</em> (+1d4/+1d8 necrótico automático con robo de vida)."
  ],
  "1.37.1": [
    "<strong>Correcciones de combate y limpieza de flags (Nybor):</strong> El encantamiento <em>De adamantina</em> (y <em>Construct's Armor</em>) anula ahora mecánicamente los golpes críticos y en grado <em>Mayor</em> reduce en 2 el daño físico recibido; <em>Sañuda</em> suma automáticamente sus dados extra (+1d6/+2d6) al crítico, y retirar todos los encantamientos de Nybor limpia por completo los flags temporales."
  ],
  "1.37.0": [
    "<strong>Pulido general — Manual de Nybor, HUD y Creador de Loot:</strong> Añadida la sección completa de <em>Nybor's Tome of Enchantments</em> en el Manual de la Forja (ranuras, costes exponenciales, días y automatización); el HUD de armas muestra ahora insignias con tooltip para encantamientos de <em>Nybor</em> y <em>Arcanos</em>, y el <em>Creador de Loot</em> añade el filtro <em>Objetos maravillosos</em>."
  ],
  "1.36.1": [
    "<strong>Pulido de Nybor, Tienda e Inspección:</strong> Los mercaderes arcanistas y generales ofrecen ahora la categoría <em>Objetos maravillosos</em> (incluidos los 33 objetos de Nybor) además de armas y armaduras mágicas; la ventana de inspección muestra sintonización, cargas diarias y bonificadores de armadura mágica; el generador de botín incluye objetos maravillosos en tesoros raros+, y quitar encantamientos de Nybor restaura exactamente el peso, fuerza, alcance y umbral crítico originales."
  ],
  "1.36.0": [
    "<strong>Nybor Parte 2 — Objetos Maravillosos, Encantamientos de Clase, Sentiencia y Polvo de Gemas:</strong> Añadidos los <strong>33 Objetos Maravillosos</strong> del Capítulo 4 (anillos, brazales, botas, capas, varas, bastones, amuletos y yelmos) al compendio de equipo, los <strong>2 Polvos de Gemas</strong> (100 po / 1.000 po) al compendio de materiales y tiendas, <strong>12 Encantamientos de Clase</strong> y <strong>4 Encantamientos de Sentiencia</strong> en la pestaña <em>Nybor</em> de la Forja."
  ],
  "1.35.0": [
    "<strong>Gran Expansión — Nybor's Tome of Enchantments:</strong> Añadidas las <strong>33 armaduras y escudos mágicos</strong> (Cap. 2) y las <strong>33 armas mágicas únicas</strong> (Cap. 3) de Nybor a los compendios, tiendas y botín. Nueva pestaña <strong>Nybor</strong> en la Forja para combinar hasta 3 encantamientos principales (prefijos y sufijos en versión <em>Infrecuente</em> o <em>Mayor/Rara</em>), 2 encantamientos comunes y maldiciones opcionales, con automatización en el motor de combate (críticos, daños elementales/especiales, resistencias, CA y notas)."
  ],
  "1.34.0": [
    "<strong>Materiales en tienda, filtro de venta, registro en chat y reparto de monedas:</strong> Las tiendas (herrerías, arcanistas y generales) venden ahora también <em>Materiales de forja</em>, la pestaña <em>Vender equipo</em> añade filtro por tipo (Botín, Armas, Armaduras, Consumibles) y cada compra/venta deja registro privado en el chat. En el <em>Creador de Loot</em> se añade el botón <em>Repartir monedas al grupo</em> y en el HUD el título del arma se ajusta sin desbordar."
  ],
  "1.33.0": [
    "<strong>Pulido integral de HUD, Tienda y Generador de Loot:</strong> El HUD muestra alcance y maestría en cada arma, detalle de armadura/escudo al pasar sobre CA, aviso ámbar cuando quedan ≤5 unidades de munición y acceso rápido al <em>Creador de Loot</em> para el DJ. En la Tienda el carrito permite ajustar cantidades con <code>-</code>/<code>+</code> y el gestor de mercaderes conserva el foco y sincroniza cambios al instante. En el <em>Creador de Loot</em> se añade <em>+ Munición</em>, reutilización limpia de ventana y entrega corregida al personaje seleccionado."
  ],
  "1.32.1": [
    "<strong>Pulido de tienda, inspección y virotes:</strong> La tienda muestra ahora toda la munición compatible (flechas, virotes de ballesta y balas según la especialidad del mercader) con filtro por <em>Tipo de munición</em>, inspección enriquecida (subtipo de munición, lote, bonificador mágico, daño extra, maestría traducida y CA/DES en ES/EN), y corrección al alternar entre Tienda y Forja."
  ],
  "1.32.0": [
    "<strong>164 variantes de virotes para ballesta:</strong> Toda la munición de flechas y munición encantada/alquímica compatible (164 tipos: elementales, explosivos, perforacorazas, encantados, alquímicos, orientales y especiales) cuenta ahora con su variante exacta de virote (<code>crossbowBolt</code>) con sus mismas propiedades, descripción, icono, actividades y automatización en ataque y daño."
  ],
  "1.31.0": [
    "<strong>HUD mejorado y 72 descripciones completas:</strong> El panel del token añade conteo de munición compatible, tooltips detallados en marcas/materiales/aceites (con botón rápido <em>Limpiar aceite</em>), alerta visual en <em>Recargar</em>/<em>Reparar</em> urgentes, acceso directo a la <em>Tienda</em> y clic en armas para abrir su ficha. Además se han redactado las 72 descripciones que faltaban en armas, armaduras, escudos y munición del catálogo."
  ],
  "1.30.1": [
    "<strong>Pulido de venta masiva y ajuste de botín:</strong> Añadido botón <em>Vender todo el botín</em> en <em>Vender equipo</em> para liquidar gemas y tesoros de un clic, reutilización limpia de la ventana de tienda al abrirla para la mesa, y botones <code>-</code>/<code>+</code> para ajustar cantidades en el <em>Creador de Loot</em>."
  ],
  "1.30.0": [
    "<strong>Inspección completa en Tienda y Creador de Loot:</strong> Haz clic en cualquier objeto o en su icono de ojo para desplegar sus estadísticas (daño, CA, alcance, maestría, peso), todas sus propiedades con su regla explicada y su descripción completa antes de comprar o repartir. La tienda añade también ordenación por precio/rareza y filtro <em>Solo lo que puedo pagar</em>, y el <em>Creador de Loot</em> suma el botón <em>+ Arma con Marca</em> y limpieza rápida."
  ],
  "1.29.1": [
    "<strong>Pulido de Tiendas y Creador de Loot:</strong> Búsqueda en vivo sin perder el foco en <em>Comprar</em> y <em>Vender equipo</em>, botón rápido para vender lotes completos, duplicado y marca de hora del último reroll en tiendas, más re-tirada rápida de monedas y selector de personaje destinatario en el <em>Creador de Loot</em>."
  ],
  "1.29.0": [
    "<strong>Tiendas renovadas para toda la mesa:</strong> Cada tienda guardada genera y conserva su propio <em>stock del día</em> con botón <em>Reroll día</em>, se abre directamente como ventana para todos los jugadores (<em>Abrir para la mesa</em>), añade <em>selector de personaje</em>, <em>escaparate visual con carrito y presupuesto</em> (cuánto cuesta todo vs tu oro) y pestaña <em>Vender equipo</em> con recompra configurable."
  ],
  "1.28.1": [
    "<strong>Limpieza de iconos 404 (Foundry v14):</strong> Corregidas 63 rutas de iconos inexistentes en munición encantada, arsenal goblin, armaduras, aceites y efectos activos, y activada la migración automática de iconos (<code>VERSION = 1.28.1</code>) para curar también los objetos ya existentes en fichas y en el mundo."
  ],
  "1.28.0": [
    "<strong>Tiendas ampliadas y Creador de Loot mejorado:</strong> Los mercaderes y herreros venden ahora también <em>Armas</em>, <em>Armaduras y escudos</em> del catálogo con buscador por nombre en la pestaña <em>Suministros</em> y plantillas rápidas (<em>Herrería de aldea</em>, <em>Armería real</em>, <em>Torre arcanista</em>, <em>Botica</em>). El <em>Creador de Loot</em> suma plantillas de encuentro (<em>Esbirro</em>, <em>Jefe</em>, <em>Tesoro legendario</em>), botones rápidos para añadir piezas sueltas y cálculo del valor total en po."
  ],
  "1.27.3": [
    "<strong>Corrección crítica de Marcas de Arma e iconos:</strong> Corregido el error <code>ReferenceError: die is not defined</code> en <code>damage.mjs</code> que interrumpía la automatización de daño de las marcas (<em>Potencia de daño</em>, <em>Golpe elemental</em>, <em>Dardo de fuerza</em>, <em>Herida mental</em>, <em>Golpe drenante</em>, <em>Pavorosa</em>, <em>Golpe etéreo</em> y <em>Metralla</em>); añadido alcance progresivo (+5 pies) en <em>Alcance de fuerza</em>, propiedad <code>ret</code> en <em>Retornante</em>, aviso al fallar de <em>Redirigir (Menor/Mayor)</em> y corregidas 4 rutas de iconos 404."
  ],
  "1.27.2": [
    "<strong>Panel del token (HUD) y armas de fuego:</strong> El panel del token muestra ahora las <em>Marcas de Arma</em> activas/latentes y los <em>Aceites</em> activos; corregida la referencia nula en <code>onGunRolled</code> y la CD de reparación con <em>Frasco de pólvora fina</em>."
  ],
  "1.27.1": [
    "<strong>Pulido de automatizaciones, tiendas y botín:</strong> Efectos activos de <em>Sagrada</em>/<em>Impía</em> se activan automáticamente al alcanzar el nivel 17 del portador; tirada automática de 1d20 para la marca <em>Frugal</em>; precios con multiplicador de mercader alineados en los selectores de Arcanos, Runas y Munición; nueva categoría <em>Pociones y venenos</em> en tiendas; y recogida de botín por socket para jugadores más materiales aleatorios en el <em>Creador de Loot</em>."
  ],
  "1.27.0": [
    "<strong>Creador de Loot (sólo DJ):</strong> Nueva herramienta accesible desde <em>Ajustes del módulo</em>, el botón <em>Botín</em> en La Forja o <code>ArmasAmpliadas.openLoot()</code> para generar tesoros de enemigos derrotados por grado/rareza (armas, armaduras, materiales/lingotes, aceites/bombas/munición, monedas y armas con Marcas + Lore de los Reinos Olvidados), con re-tirada individual, entrega directa o tarjeta en el chat con botón <em>Recoger botín</em>.",
    "<strong>Equilibrio de Marcas y Encantamientos:</strong> Las armas con Marcas de Arma ya no admiten Encantamientos (E) ni Encantamientos arcanos (y viceversa), conservando compatibilidad total con mejoras físicas de forja, materiales y aceites."
  ],
  "1.26.0": [
    "<strong>Marcas de Arma (Weapon Brands):</strong> Nuevo apartado independiente <em>Marcas</em> en La Forja con las 28 marcas progresivas (hitos de nivel 1, 5, 11 y 17), tablas aleatorias de cuerpo a cuerpo y a distancia, estados activos/latentes y automatización completa en ataque y daño.",
    "<strong>Crónicas de los Reinos Olvidados:</strong> Generador integrado de lore de Faerûn (orígenes, eras, facciones y presagios) inscribible directamente en la descripción de cada arma."
  ],
  "1.25.0": [
    "<strong>Arsenal Goblin (20 armas):</strong> Añadidas armas simples, marciales y exóticas goblin con la propiedad automatizada <em>Ajuste goblin</em> (desventaja para no goblins) y fallo explosivo en la <em>Escopeta chatarra goblin</em>.",
    "<strong>Arcane Artillery (30 armas de fuego, 6 municiones, 18 conjuros y 23 accesorios y piezas de forja):</strong> Nuevas armas de pólvora, munición mundana (<em>Flechete</em>, <em>Posta</em>, etc.), conjuros balísticos y accesorios acoplables en La Forja (<em>Mira de punto luminoso</em> +1 ataque, <em>Freno de boca</em> +2 daño, <em>Cañón estriado</em> +30/+10 pies, <em>Lanzallamas acoplado</em> y <em>Escopeta acoplada</em>)."
  ],
  "1.24.0": [
    "<strong>Creador de Forjas y Mercaderes:</strong> Crea herrerías, arcanistas, alquimistas o forjas completas por tamaño de asentamiento (<em>Aldea</em> a <em>Metrópolis</em>) y multiplicador de precio, envíalos al chat para la mesa o vincúlalos a un Actor NPC.",
    "<strong>Pestaña Suministros:</strong> Los mercaderes ahora venden directamente Aceites de arma, Bombas de Ghesh y Munición encantada filtrados por la rareza del asentamiento."
  ],
  "1.23.5": [
    "<strong>Preparaciones especiales de aceites:</strong> Al aplicar un aceite ahora puedes elegir <em>Estándar</em>, <em>Aceite condensado</em> (10 min, CD +4), <em>Aceite de enjambre</em> o <em>Aceite látigo</em> (15 pies).",
    "<strong>Manual de Sendas marciales:</strong> Añadida la tabla de disponibilidad por tamaño de asentamiento (Aldea a Metrópolis) y precisado el rasgo <em>Asesinato brutal</em> (R3)."
  ],
  "1.23.4": [
    "<strong>Interfaz profesional de La Forja:</strong> Tarjeta visual del objeto seleccionado con icono, valor, estado mágico, píldoras de mejoras aplicadas y botón directo <em>Ver objeto</em>, más contadores en las 6 pestañas y sincronización del objeto elegido entre pestañas."
  ],
  "1.23.3": [
    "<strong>La Forja más clara y sin iconos rotos:</strong> Añadido el resumen de estado actual (<em>Forjado actualmente</em>) bajo el objeto en todas las pestañas de La Forja y corregidos los 9 iconos que daban error 404 (<code>sword-guard-steel.webp</code>).",
    "<strong>Combate y Manual:</strong> Soporte completo de aceites sobre munición en ataque y daño, umbral crítico <code>19</code> nativo para <em>Crítico mejorado</em> y nuevo resumen rápido de compatibilidad y límites por objeto en el Manual."
  ],
  "1.23.2": [
    "<strong>Daño elemental y arcano nativo en La Forja:</strong> <em>Elemental</em>, <em>Exótica</em>, <em>Voltaica</em>, <em>Poder mágico</em>, <em>Tempestad</em>, <em>Abrasadora</em> y <em>Filo elemental</em> ahora se graban directamente en las actividades de ataque del arma para tirar sus dados de forma nativa con <code>dnd5e 6.1</code> y <code>Midi-QOL</code> (sin duplicados).",
    "<strong>Correcciones en Encantar, Desencantar y Motor de daño:</strong> Añadida la propiedad mágica (<code>mgc</code>) al encantar, preservado el nombre al combinar material + encantamiento, corregido el fallo de <code>isCrit</code> en <em>Atronadora</em> y actualizado el Manual de La Forja."
  ],
  "1.23.1": [
    "<strong>Pulido de Aceites de arma:</strong> Añadido selector de criatura al usar <em>Aceite matador</em>, comprobación de caducidad de 1 hora (<code>worldTime</code> + limpieza en descanso) y aviso al aplicar <em>Aceite lunar</em> en armas sin plata.",
    "<strong>Sendas marciales y Manual:</strong> Añadido el efecto automático de <code>+1d4</code> a la Iniciativa para <em>Senda veloz</em> + <em>Templado marcial R2+</em> en armas sutiles, traducidos los objetivos de aceites y añadida la tabla completa de progresión de Sendas marciales en el Manual."
  ],
  "1.23.0": [
    "<strong>75 Aceites de arma (<em>Monster Hunter's Weapon Oils</em>):</strong> Añadidos los 25 aceites en sus 3 grados (<em>Base</em>, <em>Mejorado</em>, <em>Perfeccionado</em>) al compendio <code>equipo</code> y la tabla <code>AA · Aceites de arma (Monster Hunter)</code>, con selector automático al usarlos y bonificadores automatizados en combate.",
    "<strong>Mejoras Marciales en La Forja (<em>Martial Weapon Upgrades</em>):</strong> Añadido <em>Templado marcial</em> (<code>R1–R3</code>: Mayor, Superior, Maestro marcial) y las 3 <em>Sendas marciales</em> excluyentes (<em>Arcana</em>, <em>Brutal</em>, <em>Veloz</em>) con sus kits en <code>materiales</code> y nueva página en el Manual."
  ],
  "1.22.6": [
    "<strong>Auditoría completa de scripts e i18n:</strong> Añadida la clave faltante <code>AA.Build.Act.venomousWhen</code> en español e inglés para la actividad <em>Inyectar veneno</em> y verificados todos los scripts del módulo sin errores de carga."
  ],
  "1.22.5": [
    "<strong>Acceso directo al Manual de La Forja:</strong> Añadido el botón <em>Reglas</em> en la cabecera de <em>La Forja</em> y <code>ArmasAmpliadas.openManual()</code> para abrir directamente la página de reglas, rangos y precios del compendio."
  ],
  "1.22.4": [
    "<strong>Corrección crítica en La Forja:</strong> Corregido el error de renderizado en la ventana de <em>La Forja</em> (<code>VENGEFUL_CREATURES is not defined</code> y variables de selectores de Ghesh en <code>ForgeApp.state()</code>)."
  ],
  "1.22.3": [
    "<strong>Coherencia y controles de La Forja:</strong> El desplegable de <em>Mejoras</em> muestra el coste real del siguiente rango (<code>R2</code>, <code>R3</code>, <code>R4</code>); añadida la casilla <em>Cobrar oro al personaje</em> en <em>Encantar (E)</em>; corregido el contador de inventario (<code>×N</code>) en piedras rúnicas; y actualizados los textos de <em>Materiales</em> y <em>Encantar (E)</em> en ES/EN.",
    "<strong>Manual de La Forja:</strong> Documentado el tope por armadura de <em>Protegida</em> (<code>R1</code> ligera, <code>R2</code> media, <code>R3</code> pesada) y el conteo dinámico de piedras rúnicas."
  ],
  "1.22.2": [
    "<strong>Pulido del Manual de La Forja:</strong> Corregida la interpolación en materiales, actualizados los rangos reales (<code>R1–R2</code>, <code>R1–R3</code>, <code>R1–R4</code>) e incompatibilidades, documentadas las 6 pestañas de la Forja (incluidos Encantamientos Arcanos, ritmo diario, desencantamiento y Piedras Rúnicas), actualizada la bienvenida y eliminada la página duplicada antigua."
  ],
  "1.22.1": [
    "<strong>Iconos de <em>Paquetes de equipo</em>:</strong> Sustituidos todos los iconos SVG en blanco y negro de <code>PACKS</code> y <code>STD_GEAR</code> por iconos <code>.webp</code> a color de Foundry VTT.",
    "<strong>Nueva guía de La Forja en el Manual:</strong> Añadida la página dinámica <em>La Forja: reglas, rangos y precios</em> y completadas las 17 claves <code>AA.Upgrade.Time.*</code> (<code>6d</code>–<code>150d</code>)."
  ],
  "1.22.0": [
    "<strong><em>Enchanted Ammunition 101</em> y <em>The Legendary Locker</em> (138 municiones):</strong> Integradas 114 variantes alquímicas/mágicas y 24 municiones legendarias con 4 propiedades nuevas (<em>Alquímica</em>, <em>Pesada</em>, <em>Impacto</em> y <em>Desequilibrada</em>).",
    "<strong>Automatización y tablas:</strong> Sustitución de daño base, paso de dado, crítico 19–20, ventaja contra armadura metálica, plantillas de área y dos tablas aleatorias nuevas (<code>AA · Munición encantada 101</code> y <code>AA · El casillero legendario</code>)."
  ],
  "1.21.2": [
    "<strong>Pulido de <em>Ghesh's Guide to Making Things</em>:</strong> Habilitado <em>Mithral</em> en túnicas y <em>Azurita</em> en armas a distancia, corregido el requisito de <em>Tejida con mithral</em> y automatizada <em>Protegida</em> (desventaja para aberraciones, celestiales, elementales, feéricos, infernales y muertos vivientes)."
  ],
  "1.21.1": [
    "<strong>69 modificaciones de Forja de Ghesh y kits en <code>materiales</code>:</strong> Completadas las 33 modificaciones restantes (17 de armadura/escudo y 16 de arma), corregido el flag AC5e de <em>Azurita</em>, unificada la salvación de la <em>Mina de tropiezo</em> y completados los estados automáticos en bombas."
  ],
  "1.21.0": [
    "<strong>Integración de <em>Ghesh's Guide to Making Things</em>:</strong> Añadido el material <em>Azurita</em> (ventaja en salvaciones contra conjuros en armaduras; penetra <em>Armadura de mago</em> y <em>Escudo</em> en armas), 20 bombas/granadas con CD de granadero automática y su tabla aleatoria <code>AA · Bombas y granadas (Ghesh)</code>."
  ],
  "1.20.0": [
    "<strong><em>The Archer's Armory</em>:</strong> Integrados arcos y ballestas especializados, decenas de flechas y virotes especiales automatizados, la tabla aleatoria <code>AA · Munición especial</code> (54 resultados), las mejoras <em>Cuerda silenciosa</em> y <em>Palas curvas</em> y las runas <em>Voltaica</em> y <em>Buscadora</em>."
  ],
  "1.18.0": [
    "<strong><em>Oriental Campaigns</em> y pulido de botín:</strong> Añadidas armas tradicionales y exóticas orientales, el acero <em>Tamahagane</em> (+400 po), las modificaciones <em>Cuchilla oculta</em>, <em>Lanza oculta</em> y <em>Compartimento secreto</em>, y mejoras en pociones y aceites."
  ],
  "1.17.1": [
    "<strong>Ampliación y pulido fiel a <em>The Complete Armorer's Handbook</em>:</strong> Completadas las <strong>39 piedras rúnicas</strong> del libro (añadidas <em>Caos</em>, <em>Paso ligero</em>, <em>Indetectabilidad</em>, <em>Berserker</em>, <em>Cáliz</em>, <em>Muerte</em>, <em>Caza</em>, <em>Atrapaalmas</em>, <em>Superconductor</em>, <em>Arma sangrienta</em>, <em>Sacudetierras</em>, <em>Mimo</em>, <em>Caminadiurno</em>, <em>Apertura</em>, <em>Bastión</em>, <em>Fénix</em>, <em>Desplazamiento</em>, <em>Marca y retorno</em> y <em>Represalia</em>) y corregidas todas las raridades, filtros por tipo de objeto, cargas y efectos de combate (<em>Matalobos</em> +2d6 radiante vs cambiaformas, <em>Tempestad</em> +1d10 relámpago, <em>Guerrero</em> inmunidad a desarmar).",
    "<strong>Munición especial del manual:</strong> Añadidas <em>Flechas petardo</em>, <em>Flechas sombrías</em>, <em>Flechas de punta ancha</em> (+1d6 perforante sin armadura), <em>Dardos frenéticos</em> y <em>Dardos soporíferos</em>, además de automatizar <em>Flechas bodkin</em> (+1 ataque vs armadura)."
  ],
  "1.17.0": [
    "<strong>Integración de <em>The Complete Armorer's Handbook</em> en la Forja:</strong> Añadida la nueva pestaña <strong>Runas</strong> con las 20 piedras rúnicas (10 de arma y 10 de armadura/escudo), requisito de la mejora <em>Rúnico</em>, sintonización automática, efectos activos y actividades en ficha, extracción de runas y tabla aleatoria <em>Piedras rúnicas</em>.",
    "<strong>5 materiales especiales nuevos y 12 mejoras de Forja sin duplicados:</strong> Incorporados <em>Madera oscura</em>, <em>Cristal profundo</em>, <em>Piel de dragón</em> (con selector de tipo de daño elemental), <em>Maderaférrea</em> y <em>Seda sombría</em> junto con sus lingotes/materiales, más mejoras como <em>Templada</em> (3 niveles), <em>Silenciada</em>, <em>Superior</em> (sube el dado de daño), <em>Dentada</em> (+1d4 cortante) y <em>Con aletas</em>.",
    "<strong>Nuevos escudos y herramientas:</strong> Añadidos <em>Escudo cometa</em> (+2 CA, Fue 13), <em>Escudo torre</em> (+3 CA, Fue 15, aviso de ataque de oportunidad) y <em>Herramientas de herrero rúnico</em>."
  ],
  "1.16.1": [
    "<strong>Pulido del compendio <em>Paquetes de equipo</em> y compatibilidad dnd5e 6.1:</strong> Actualizado el esquema de capacidad de contenedores al formato nativo de <code>dnd5e 6.x</code>, creación en dos fases en <code>syncPack</code> (contenedores antes que su contenido), 10 usos reales para el <em>Kit de sanador</em>, subtipos correctos de herramientas y actividad limpia sin plantilla en la <em>Vara lunar</em>."
  ],
  "1.16.0": [
    "<strong>Nuevo compendio <em>Paquetes de equipo</em> (43 paquetes en contenedores reales):</strong> Integrado <em>40+ Equipment Packs</em> con los 5 paquetes iniciales alternativos, 23 paquetes de clase/trasfondo, 8 lotes de armas y armaduras y 7 lotes raciales, cada uno como contenedor (<code>type: 'container'</code>) con todos sus objetos dentro.",
    "<strong>Reemplazos integrados con el módulo:</strong> Los paquetes incluyen directamente las versiones ampliadas del catálogo y equipo cuando encajan (<em>Rodela</em>, <em>Escudo con pinchos</em>, <em>Escudo de embestida</em>, <em>Malla con placas</em>, <em>Daga de parada</em>, <em>Arco de caza</em>, <em>Ballesta picaresca</em>, <em>Abrojos dentados</em>, <em>Cepo de hierro</em>, <em>Aceite de brillo argénteo</em>, <em>Kit de reparación de armero</em>, etc.), más <em>Vara lunar</em>, <em>Ropa de invierno</em>, <em>Equipo de monta</em> y <em>Kit de cuerdas</em>."
  ],
  "1.15.1": [
    "<strong>Pulido de la Forja y combate:</strong> La pestaña <em>Materiales</em> muestra ahora la descripción mecánica de cada material antes de forjar; <em>Hierro frío</em> ya no duplica su dado adicional si tanto el arma como la munición son de hierro frío; y <em>Reforzada</em>, <em>Aligerada</em> y <em>Conversión sutil</em> declaran conflictos mutuos en armas para evitar sobrescrituras."
  ],
  "1.15.0": [
    "<strong>Nuevos materiales especiales en la Forja (<em>Hierro frío</em> y <em>Acero oscuro</em>):</strong> El <em>Hierro frío</em> (+200 po en armas c/c y munición) supera resistencias de feéricos e infernales e inflige <code>+1d4</code> adicional contra feéricos; el <em>Acero oscuro</em> (+1.500 po en armaduras) otorga automáticamente resistencia al daño de rayo mediante efecto activo.",
    "<strong>5 nuevas mejoras de maestro armero (<em>Travelling Merchant</em>):</strong> Añadidas a la Forja <em>Equilibrio afilado</em> (+1 ataque), <em>Impacto pesado</em> (+1 daño), <em>Filo perforacorazas</em> (+2 daño contra objetivos con armadura), <em>Vuelo certero</em> (sin desventaja a largo alcance) y <em>Conversión sutil</em> (otorga <em>Sutil</em> a armas ligeras), junto con sus 5 kits y los 2 nuevos lingotes en el compendio de equipo.",
    "<strong>4 consumibles y herramientas de taller + nueva tabla de botín:</strong> Añadidos <em>Aceite de brillo argénteo</em>, <em>Aceite de piedra de afilar</em>, <em>Bolsa de cargas de pólvora</em> y <em>Kit de reparación de armero</em>, además de la nueva tabla <em>Pociones, aceites y venenos</em> en el compendio <code>tablas</code>."
  ],
  "1.14.0": [
    "<strong>Nueva pestaña <em>Arcano (MrRhexx)</em> en la Forja (28 encantamientos permanentes + Desencantar):</strong> Añadido el sistema completo de encantamientos permanentes de <em>What They Don't Tell You About Magic Items</em> para <strong>armas</strong> (menores y mayores), <strong>armaduras</strong>, <strong>escudos</strong> y <strong>munición</strong>, con límite de ranuras (<code>2 menores</code> o <code>1 menor + 1 mayor</code>), mejoras por niveles pagando sólo la diferencia de oro, cálculo automático de días según competencia/experiencia en Arcano y opción <em>Desencantar (3.000 po)</em>.",
    "<strong>Automatización arcana en combate:</strong> <em>Mejora de arma/escudo/munición</em> (<code>+1/+2/+3</code>), <em>Foco de arma</em> (usa tu característica mágica si es mayor), <em>Extender</em> (<code>+5 pies</code>), <em>Vínculo con arma</em> (<code>ret</code> + actividad), <em>Crítico mejorado</em> (19-20 y aviso por superar CA en 10+), <em>Crítico brutal</em> (acumulable), <em>Poder mágico</em> (<code>1d4/2d6/3d8</code> del tipo elegido), <em>Azote de criaturas</em> (<code>+3d8</code>), <em>Armadura endurecida</em> (anula críticos), <em>Reducción de daño</em> e <em>Invulnerabilidad</em>.",
    "<strong>33 nuevos consumibles en <em>Equipo</em> (<em>Pociones y aceites</em> y <em>Venenos</em>):</strong> Añadidas todas las pociones de curación, pociones de maná (<code>1d4+1</code> a <code>4d4+4</code>), aceites mágicos y 14 venenos clásicos con sus CDs, daños y estados nativos."
  ],
  "1.13.1": [
    "<strong>Pulido y automatización de ballestas y virotes especiales (<em>Monster Hunter's Armory</em>):</strong> El <em>Virote perforante</em> suma ahora +1 al ataque contra objetivos con armadura, el <em>Virote de precisión</em> amplía el crítico en 1, el <em>Virote de punta ancha</em> añade <code>1d4</code> cortante base y la <em>Ballesta de asesino</em> suma <code>+1d6</code> contra criaturas sorprendidas.",
    "<strong>Actividades nativas en virotes y correcciones menores:</strong> Añadidas actividades de área/daño a <em>Virote explosivo</em>, <em>Virote de metralla</em>, <em>Virote de cebo</em> y <em>Virote sangrante</em>; objetivo explícito en <em>Bomba aturdidora</em> y etiquetas de fuente completas en el <em>Manual</em>."
  ],
  "1.13.0": [
    "<strong>2 nuevos suplementos integrados (31 objetos nuevos sin duplicados):</strong> Añadidos objetos de <em>Monster Hunter's Armory (Anniversary Edition)</em> (Jani Hietikko) y <em>From Wrists to Fists 2.0</em>: 12 armas (incluidas espadas de plata caballerescas, ballestas especializadas y armas de puño/monje), 7 virotes especiales, 2 armaduras ligeras/medias, 9 bombas alquímicas y el <em>Kit de conservación</em>, todos con iconos verificados del núcleo de Foundry.",
    "<strong>2 nuevas propiedades automatizadas:</strong> <em>Desgarradora</em> (<code>aaCrippling</code>, suma automáticamente el modificador secundario de FUE o DES al daño de forma idempotente) y <em>A quemarropa</em> (<code>aaPointBlank</code>, aviso de disparo sin desventaja a 5 pies)."
  ],
  "1.12.2": [
    "<strong>Corrección de ID en <em>Escudo arrojadizo</em>:</strong> Acortado el identificador de la actividad <em>Lanzar escudo</em> a 16 caracteres exactos (<code>aaThrowShield000</code>) para cumplir con la validación estricta de <code>DataModel</code> en Foundry v14."
  ],
  "1.12.1": [
    "<strong>Tipos de munición en las 25 armas nuevas y automatizaciones adicionales:</strong> Asignado el tipo de munición correcto en <code>AMMO_FOR</code> a todas las armas de distancia y de pólvora de los nuevos suplementos (<em>arcos, ballestas, cerbatanas, hondas y armas de fuego</em>); además, el <em>Arco de gran tensión</em> suma automáticamente FUE al ataque y al daño, y el <em>Frasco de pólvora de precisión</em> reduce en 1 la puntuación de pifia."
  ],
  "1.12.0": [
    "<strong>3 nuevos suplementos integrados (78 objetos nuevos sin duplicados):</strong> Añadidos objetos de <em>The Fighter's Manual of Exotic Weapons</em> (Derek Lamb), <em>Exotic Weapons</em> (Zachary Tounzen) y <em>A Travelling Merchant's Account of Traditional &amp; Exotic Weapons</em> (Falling Feather Studio): 64 armas (simples, marciales, exóticas y de pólvora tempranas), 11 municiones especializadas y 3 accesorios de pólvora, todos con iconos verificados del núcleo de Foundry.",
    "<strong>Nueva propiedad automatizada <em>Letal</em> (<code>aaLethal</code>):</strong> Reduce automáticamente el umbral de golpe crítico a 19-20 (o 18-20 si ya posees crítico ampliado) en <code>onBuildAttack</code>."
  ],
  "1.11.2": [
    "<strong>Pulido de <em>Escudo arrojadizo</em> y compatibilidad v14 de <em>Aspis</em>:</strong> El <em>Escudo arrojadizo</em> incorpora ahora su actividad de lanzamiento a distancia (<code>20/60 pies</code>, acción) y <em>Golpe de vuelta</em> (<code>aaReturn</code>) además del golpe cuerpo a cuerpo; asimismo, el efecto de cobertura del <em>Aspis</em> usa <code>aeChange</code> nativo de Foundry v14 (<code>type</code>) para evitar advertencias de obsolescencia."
  ],
  "1.11.1": [
    "<strong>Nuevas mejoras de forja y kits físicos (<em>Clockwork Dragon</em>):</strong> Añadidas 3 mejoras permanentes en la <em>Forja</em> (pestaña <em>Mejoras</em>): <em>Sigilosa</em> (silenciador para armas a distancia y de fuego, 35 po), <em>Retorno</em> (cadena de agarre para armas arrojadizas con su actividad automática <em>Golpe de vuelta</em>, 25 po) y <em>Brutal</em> (contrapeso cuerpo a cuerpo para críticos, 50 po).",
    "<strong>Nuevos kits de botín en <em>Equipo</em> y <em>Botín de Herrero y Armero</em>:</strong> Añadidos <em>Silenciador de cañón</em>, <em>Cadena de agarre</em> y <em>Contrapeso brutal</em> con iconos verificados del núcleo de Foundry."
  ],
  "1.11.0": [
    "<strong>Nuevos suplementos integrados: <em>Clockwork Dragon's Expanded Armory</em> y <em>Exotic Weapons</em> (Heath Harris):</strong> Añadidos 50 objetos nuevos sin duplicar el catálogo previo (41 armas tradicionales, avanzadas, etéricas y exóticas; 6 armaduras y 3 escudos), todos con iconos verificados del núcleo de Foundry.",
    "<strong>Automatización del <em>Machete</em>:</strong> Suma automáticamente +1 dado de daño del arma contra criaturas de tipo planta."
  ],
  "1.10.11": [
    "<strong>Aviso en chat de <em>Desmontable</em> y <em>Manual</em> actualizado:</strong> Al atacar en modo <em>Separada</em> o con <em>Mano torpe (separada)</em>, la tarjeta muestra el recordatorio de que pierde la propiedad <em>Alcance</em> (5 pies); también se ha actualizado el <em>Manual</em> del compendio con el flujo de combate con dos armas."
  ],
  "1.10.10": [
    "<strong>Combate con dos armas para armas <em>Desmontables (Split)</em>:</strong> Las armas con <code>aaSplit</code> (<em>Hacha abanico</em> y <em>Cadena con pinchos</em>) incluyen ahora la actividad adicional <em>Mano torpe (separada)</em> (acción adicional, daño del paréntesis sin <code>@mod</code>, sumando <code>@mod</code> automáticamente si tienes <em>Lucha con dos armas</em> o <em>Diestra</em>)."
  ],
  "1.10.9": [
    "<strong>Seguimiento de modo en armas <em>Versátil</em> puras:</strong> <code>onBuildAttack</code> registra ahora el modo elegido (<code>twoHanded</code> / <code>oneHanded</code>) incluso en armas versátiles que no llevan propiedades <code>aa*</code> del módulo."
  ],
  "1.10.8": [
    "<strong>Pulido general para Foundry v14 + AC5e + Midi-QOL:</strong> Extendida la aplicación idempotente en <code>postBuildDamageRollConfig</code> al resto de modos con cambio de dados (<em>Ráfaga</em>, <em>Afianzado</em>, <em>Separada</em>, <em>Chatarra</em> y <em>Con ki</em>), reforzada la lectura de actor en <em>Distractora</em> (<code>rollSavingThrow</code>) y actualizado <code>ForgeApp.render({ force: true })</code> para <code>ApplicationV2</code>."
  ],
  "1.10.7": [
    "<strong>Compatibilidad nativa de efectos en Foundry v14 (<code>type</code>) y armas de pólvora:</strong> Todos los efectos activos creados en tiempo de ejecución (guardia, escudos, armaduras, efectos al impactar y conjuros de CA) usan ahora <code>type</code> en Foundry v14 (manteniendo <code>mode</code> en v13) para eliminar advertencias de obsolescencia; además, <code>guns.mjs</code> lee <code>process.config.subject</code> y <code>rolls[0].options.attackMode</code> para <em>Doble carga</em> y rango de pifia."
  ],
  "1.10.6": [
    "<strong>Corrección definitiva de <em>Con impulso (Momentum)</em> en Foundry v14 + dnd5e 6.1 + Midi-QOL + AC5e:</strong> Los hooks de diálogo (<code>postBuildAttackRollConfig</code> y <code>postBuildDamageRollConfig</code>) ahora leen correctamente <code>process.config.subject</code> y el último modo guardado en la actividad (<code>dnd5e.last.&lt;actividad&gt;.attackMode</code>), priorizan el modo recién tirado frente al modo por defecto del arma (<code>twoHanded</code>/<code>oneHanded</code>) y aplican el dado de <em>Con impulso</em> de forma idempotente incluso cuando <em>AC5e</em> o el diálogo reconstruyen las tiradas de daño."
  ],
  "1.10.5": [
    "<strong>Iconos 100% verificados del núcleo de Foundry:</strong> Reemplazadas todas las rutas de iconos inexistentes en <em>Expanded Armoury</em>, materiales/runas/kits de forja, equipo táctico, <em>Expanded Armory and Gear</em> y las <em>Tablas de botín</em> por rutas reales y verificadas del núcleo de Foundry VTT para eliminar los errores 404 de imágenes."
  ],
  "1.10.4": [
    "<strong>Corrección de pestañas en la Forja (Foundry v14):</strong> Renombrada la acción interna de cambio de pestaña a <code>switchTab</code> para evitar el conflicto con <code>ApplicationV2._onClickTab</code> y el error <em>You must pass both the tab and tab group identifier</em> al cambiar entre <em>Mejoras</em>, <em>Encantar</em>, <em>Materiales</em> y <em>Munición</em>."
  ],
  "1.10.3": [
    "<strong>Corrección de <em>Con impulso (Momentum)</em> y <em>Versátil</em> con Midi-QOL:</strong> Al cambiar el modo a <em>Con impulso</em> en el diálogo de tirada de ataque, el módulo guarda el modo final tras lanzar el d20 (<code>rollAttackV2</code>) y sustituye el dado base aunque la fórmula venga combinada (por ejemplo <code>1d12 + @mod</code>) o Midi-QOL envíe <code>oneHanded</code> por defecto."
  ],
  "1.10.2": [
    "<strong>Integración de <em>Aspis</em> en HUD y motor de ataque:</strong> El botón de cobertura del escudo <em>Aspis</em> tiene ahora su icono propio y muestra la etiqueta activa <em>Cobertura ¾ (+5 CA)</em> en el HUD, además de avisos en las tiradas de ataque."
  ],
  "1.10.1": [
    "<strong>Automatización del escudo <em>Aspis</em>:</strong> Añadida la actividad <em>Cubrirse tras el Aspis (¾)</em> (acción adicional) con su efecto automático de cobertura de tres cuartos (<code>+5 CA</code>, <code>+5</code> salvaciones de DES y velocidad a la mitad durante 1 asalto).",
    "<strong>Selector nativo de daño en <em>Brazalete con garras</em> y <em>Jian</em>:</strong> Ambos permiten elegir entre daño perforante y cortante directamente en el diálogo de tirada de dnd5e."
  ],
  "1.10.0": [
    "<strong>Nuevo suplemento integrado: <em>Expanded Armory and Gear Vol. 1 & 2</em>:</strong> Añadidos los objetos nuevos sin duplicar el catálogo previo.",
    "<strong>10 armas nuevas (Marciales c/c y a distancia):</strong> <em>Brazalete con garras</em>, <em>Mandoble colosal</em> (<code>2d8</code>, FUE 20), <em>Jitte</em>, <em>Kama</em>, <em>Nekode</em>, <em>Jian</em>, <em>Kopis</em>, <em>Hacha doble orca</em>, <em>Hoja anular</em> y <em>Boleadoras</em>.",
    "<strong>Nuevo escudo y equipo de aventura:</strong> Escudo <em>Aspis</em> (+3 CA, cobertura ¾), <em>Cuchillas de armadura</em>, <em>Alambre metálico flexible</em> y 4 paquetes de equipo (<em>Cazarrecompensas</em>, <em>Detective</em>, <em>Ninja</em> y <em>Explorador de campo</em>)."
  ],
  "1.9.1": [
    "<strong>Aceite de armero automatizado:</strong> Al reparar un arma de fuego encasquillada (desde el HUD o la tarjeta de fallo en el chat), si el personaje lleva <em>Aceite de armero</em> en su bolsa, se consume 1 unidad automáticamente para repararla sin tirada de herramientas.",
    "<strong>Manual del compendio al día:</strong> El <em>Manual</em> interno ahora documenta también el botín físico de forja, las 5 <em>Tablas de botín</em> y el plegado de propiedades en Tidy 5e y dnd5e."
  ],
  "1.9.0": [
    "<strong>Nuevo equipo táctico, trampas y bombas (Compendio Equipo):</strong> Añadidos 6 objetos nuevos con actividades y estados automáticos (<em>Bomba cegadora</em>, <em>Frasco de escarcha</em>, <em>Cepo de hierro</em>, <em>Abrojos dentados</em>, <em>Cuerno de pólvora negra</em> y <em>Aceite de armero</em>) más el <em>Kit de templado maestro</em> (descuenta 100 po al forjar Obra maestra).",
    "<strong>Munición especializada (Compendio Munición):</strong> Añadidas <em>Flechas romas (20)</em> (daño contundente), <em>Flechas incendiarias (10)</em> (+1d4 fuego) y <em>Virotes de agarre (5)</em>.",
    "<strong>Iconos y tablas de botín pulidas:</strong> Todos los lingotes, runas de encantamiento y kits de forja tienen ahora su propio icono de Foundry en lugar del genérico; además, se suma la 5.ª tabla <em>Munición Especializada y Táctica</em> (<code>1d5</code>) y se amplían las de Lingotes (<code>1d8</code>) y Equipo (<code>1d14</code>)."
  ],
  "1.8.0": [
    "<strong>Nuevo compendio <em>Tablas de botín</em>:</strong> Añadidas 4 tablas aleatorias (<em>Botín de Herrero y Armero</em>, <em>Botín de Arcanista: Núcleos y Runas (E)</em>, <em>Lingotes de Materiales Especiales</em> y <em>Equipo de Aventura y Bombas</em>) enlazadas directamente a los objetos del compendio <em>Equipo</em> para generar recompensas en un clic."
  ],
  "1.7.4": [
    "<strong>Botón dinámico de Desbloquear en el HUD:</strong> Cuando una armadura <em>Bloqueable</em> está cerrada, su botón en el HUD cambia automáticamente a <em>Desbloquear armadura</em>.",
    "<strong>Detalle en la pestaña Munición de la Forja:</strong> Muestra el tipo de daño y si el cartucho es compatible con lanzallamas antes de fabricarlo."
  ],
  "1.7.3": [
    "<strong>Seguridad en armadura Bloqueable:</strong> Si desequipas o retiras una armadura con <em>Bloqueable</em> mientras estaba cerrada, el efecto de bloqueo (<code>+5 CA</code>, velocidad <code>0</code>, incapacitado) se limpia automáticamente.",
    "<strong>Detalle en la Forja:</strong> Al usar kits, lingotes o runas del inventario, la vista previa indica cuántas unidades tienes disponibles (<code>×N</code>)."
  ],
  "1.7.2": [
    "<strong>Púas de armadura directas:</strong> La actividad <em>Púas de armadura</em> (<code>aaSpikedArmor</code>) pasa a ser tirada de daño directa (<code>1d4 + FUE</code> perforante) al empujar o agarrar, sin pedir tirada de ataque.",
    "<strong>Forja más clara:</strong> Los selectores de la Forja indican si un objeto está <code>(equipada)</code> y ocultan el selector <em>Modo</em> cuando vas a consumir una Runa de encantamiento del inventario."
  ],
  "1.7.1": [
    "<strong>Runas de encantamiento (E) como botín:</strong> Añadidas las 10 Runas de encantamiento (<em>Runa elemental</em>, <em>exótica</em>, <em>matadora</em>, <em>luminosa</em>, etc.) a la carpeta <em>Materiales y kits de forja</em> del compendio <em>Equipo</em>. Si un jugador tiene la runa, puede encantar en la Forja sin pagar oro ni requerir conjuros/herrero.",
    "<strong>Caparazón blindado (Shellskin):</strong> Ahora incluye <code>aaBolstered: 2</code> automático en su nivel de refuerzo."
  ],
  "1.7.0": [
    "<strong>Materiales y Kits de Forja como botín (Compendio Equipo):</strong> Añadida la carpeta <em>Materiales y kits de forja</em> en el compendio <em>Equipo</em> con 23 objetos físicos (Lingotes de adamantina, plata y mithral + 20 kits de mejora de <em>Expanded Armoury</em>) listos para dar como drop o vender en tiendas.",
    "<strong>Consumo automático en la Forja:</strong> Si un personaje tiene el lingote o kit en su inventario, la Forja lo detecta automáticamente y lo consume en lugar de cobrar oro."
  ],
  "1.6.4": [
    "<strong>Propiedades plegables en Tidy 5e y dnd5e:</strong> En la ficha de armas, armaduras y munición, las propiedades adicionales no marcadas de <em>Armas Ampliadas</em> se agrupan en un desplegable limpio (<em>Propiedades ampliadas</em>), manteniendo visibles arriba las que ya están activas."
  ],
  "1.6.3": [
    "<strong>Manual del compendio actualizado:</strong> La guía interna del módulo (<em>Manual</em>) ahora documenta por completo <em>Expanded Armoury</em>, el modo de ataque <em>Doble carga</em> y las mejoras de los 6 oficios en la pestaña <em>Mejoras</em> de la Forja."
  ],
  "1.6.2": [
    "<strong>HUD y fichas más claros:</strong> Las propiedades con nivel o parámetro (<em>Reforzada +1/+2/+3</em>, <em>Aligerada -1/-2/-3</em>, <em>Camuflada</em> con su terreno y <em>Elemental/Exótica</em>) muestran etiquetas traducidas y legibles; las armaduras <em>Con pinchos</em> y el estado de <em>Bloqueada</em> o <em>Equilibrada inactiva</em> aparecen en el HUD.",
    "<strong>Consumo de munición en Doble carga:</strong> Disparar en modo <em>Doble carga</em> con capacidad registrada gasta 2 proyectiles."
  ],
  "1.6.1": [
    "<strong>Pulido de automatización:</strong> <em>Parada reactiva</em> ahora aplica automáticamente +2 CA hasta el inicio de tu próximo turno; <em>De precisión (Mira)</em> aplica −1 CA tras disparar; <em>Sangrante</em> expira al inicio del turno del objetivo; y sacar 1 natural con <em>Incandescente</em> o <em>Gélida</em> avisa en el chat.",
    "<strong>Lógica de Forja corregida:</strong> Al forjar <em>Reforzada</em> en un arma añade <em>Pesada</em> y retira <em>Sutil/Ligera</em>; <em>Aligerada</em> y <em>Parada reactiva</em> reducen un paso el dado de daño; y <em>Incandescente/Gélida</em> pasan exclusivamente a la pestaña de Mejoras (Arcanista)."
  ],
  "1.6.0": [
    "<strong>Forjadora y Encantamientos todo en uno:</strong> Nueva pestaña <em>Mejoras</em> en la Forja para aplicar propiedades de <em>Expanded Armoury</em> (Herrero, Arquero/Flechero, Arcanista, Armero, Peletero y Maestro armero) con costes, tiempos de trabajo, niveles (+1/+2/+3) y selector de terreno.",
    "<strong>Automatización de armaduras:</strong> Al equipar armaduras con <em>Reforzada</em>, <em>Aligerada</em>, <em>Enchapada</em>, <em>Eslabonada</em>, <em>Encuerada</em>, <em>Camuflada</em>, <em>Con bolsillos</em>, <em>Equilibrada</em> (FUE/DES), <em>Con pinchos</em>, <em>Bloqueable</em> (+5 CA, velocidad 0) o <em>Arraigada</em> se aplican sus efectos y actividades automáticamente."
  ],
  "1.5.0": [
    "<strong>Expanded Armoury integrado:</strong> 17 armas nuevas y adaptadas (Simples, Marciales, Avanzada <em>Ballesta de mano doble</em> y 5 Exóticas únicas como <em>Bastón espada</em>, <em>Katana dentada</em>, <em>Tantō</em>, <em>Chakram</em> y <em>Partesana</em>).",
    "<strong>15 Armaduras nuevas:</strong> Ligeras, medias, pesadas y 3 armaduras especiales (<em>Piel de medianoche</em>, <em>Piel de centinela</em> y <em>Caparazón blindado</em>).",
    "<strong>20 propiedades y mejoras en la Forja:</strong> <em>Sangrante</em>, <em>Gélida</em>, <em>Incandescente</em> (+1 dado fuego en Forja por 40 po / 30 po), <em>Reforzada</em> (+1 daño), <em>De precisión</em> (+1 ataque), <em>Doble extremo</em>, <em>Con bayoneta</em>, <em>Parada reactiva</em> y <em>Doble carga</em>."
  ],
  "1.4.5": [
    "<strong>Momentum en Tidy 5e y hoja estándar:</strong> Al activar <em>Momentum</em> aparece su sección de daño (<em>Dados / Dado / Bonus</em>) igual que <em>Versátil</em>.",
    "<strong>Modo de ataque fiable:</strong> <em>Con impulso</em> y <em>Versátil</em> recuerdan el modo elegido entre el ataque y el daño (compatible con Midi-QOL y tiradas rápidas).",
    "<strong>HUD compacto y BG3 Inspired HUD:</strong> El panel se acopla sin estorbar sobre la barra de BG3 en modo compacto arrastrable (ajuste <code>hudMode</code>).",
    "<strong>Registro de novedades:</strong> Este resumen aparece una vez al entrar tras cada actualización."
  ]
};

const MAX_NOTES = 8;
const cmpVersion = (a, b) => {
  const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
};

/**
 * Notas de novedades que tocan al entrar: las de todas las versiones posteriores a la última que vio el DJ, hasta la
 * actual, de la más nueva a la más vieja (como mucho 8). Sin versión anterior (instalación nueva), solo la actual.
 * @returns {{version: string, items: string[]}[]}
 */
export function notesSince(previous, current = VERSION) {
  const valid = /^\d+\.\d+\.\d+$/.test(String(previous ?? ""));
  return Object.keys(UPDATE_NOTES)
    .filter(v => cmpVersion(v, current) <= 0 && (valid ? cmpVersion(v, previous) > 0 : v === current))
    .sort((a, b) => cmpVersion(b, a))
    .slice(0, MAX_NOTES)
    .map(v => ({ version: v, items: UPDATE_NOTES[v] }));
}

async function notifyUpdate(version, previous) {
  const notes = notesSince(previous, version);
  if (!notes.length || typeof ChatMessage === "undefined") return;
  const list = notes.length === 1
    ? notes[0].items.map((li) => `<li>${li}</li>`).join("")
    : notes.map(n => `<li><strong>v${n.version}</strong><ul style="margin:2px 0 0 14px;padding:0;">${n.items.map(li => `<li>${li}</li>`).join("")}</ul></li>`).join("");
  await ChatMessage.create({
    whisper: [game.user.id],
    speaker: { alias: "Armas y Armaduras Ampliadas" },
    content: `
      <div class="aa-chat-card" style="padding:8px 10px;">
        <div style="font-weight:700;margin-bottom:6px;"><i class="fa-solid fa-wand-magic-sparkles"></i> Armas y Armaduras Ampliadas — Actualización v${version}${notes.length > 1 ? ` <span style="font-weight:400;opacity:0.8;">(desde la v${previous})</span>` : ""}</div>
        <ul style="margin:0 0 6px 16px;padding:0;display:flex;flex-direction:column;gap:4px;font-size:12px;">${list}</ul>
        <div style="font-size:11px;opacity:0.8;">Consulta el historial completo en <code>CHANGELOG.md</code>.</div>
      </div>`
  });
}


const CATALOG_BY_ID = new Map(CATALOG.map(c => [c.id, c]));
const GEAR_BY_ID = new Map(GEAR.map(g => [g.id, g]));

function preserveCustomBlocks(nextDesc, curDesc) {
  let out = String(nextDesc ?? "");
  const cur = String(curDesc ?? "");
  const blocks = [
    ...(cur.match(/<div\s+class="aa-brands-block"[\s\S]*?<\/div>/gi) ?? []),
    ...(cur.match(/<blockquote\s+class="aa-lore"[\s\S]*?<\/blockquote>/gi) ?? [])
  ];
  for (const blk of blocks) {
    if (!out.includes(blk)) out = out ? `${out}${blk}` : blk;
  }
  return out;
}

/**
 * Refresca selectivamente las descripciones mejoradas y los iconos en ítems ya importados en el mundo y fichas,
 * conservando sus mejoras, runas, marcas, materiales y bloques aa-brands-block / aa-lore actuales.
 */
export async function refreshImportedItems({ dryRun = false } = {}) {
  let inspected = 0;
  let updated = 0;
  const refreshOne = async (item) => {
    const f = item?.flags?.[MODULE_ID];
    const id = f?.id ?? f?.baseId;
    if (!id) return;
    const cat = CATALOG_BY_ID.get(id);
    const gear = cat ? null : GEAR_BY_ID.get(id);
    if (!cat && !gear) return;
    inspected++;
    const built = cat ? buildItem(cat) : buildGear(gear);
    if (!built) return;
    const patch = {};
    if (built.img && item.img !== built.img) patch.img = built.img;
    const curDesc = String(item.system?.description?.value ?? "");
    const nextDesc = preserveCustomBlocks(built.system?.description?.value ?? "", curDesc);
    if (nextDesc && curDesc !== nextDesc) patch["system.description.value"] = nextDesc;
    if (Object.keys(patch).length) {
      if (!dryRun && item.update) await item.update(patch);
      updated++;
    }
  };
  for (const item of all(game.items)) await refreshOne(item);
  for (const actor of all(game.actors)) {
    for (const item of all(actor.items)) await refreshOne(item);
  }
  return { inspected, updated, dryRun };
}

/**
 * 2.7.49: las armaduras y escudos mágicos con nombre propio traen efectos y acciones. A las que ya estaban en el mundo se les
 * añade lo que les falte, sin tocar lo que el DJ haya cambiado ni las cargas gastadas.
 */
export async function migrateMagicArmor(only = null) {
  let n = 0;
  const fix = async (item) => {
    const id = item?.type === "equipment" ? item.flags?.[MODULE_ID]?.id : null;
    const def = MAGIC_ARMOR_FX[id];
    if (!def || (only && !only.has(id))) return;
    const built = buildItem(CATALOG_BY_ID.get(id));
    const update = {};
    for (const [key, act] of Object.entries(built.system.activities)) {
      if (!(item.system?.activities?.has?.(key) ?? item.system?.activities?.[key])) update[`system.activities.${key}`] = foundry.utils.deepClone(act);
    }
    const effects = built.effects.filter(e => !item.effects?.some?.(x => (x.id ?? x._id) === e._id));
    if (!Object.keys(update).length && !effects.length) return;
    // Las cuentas nuevas (varias cosas «al amanecer», recargas parciales) entran con las acciones que las usan.
    if (def.pool === false || def.recharge || !built.system.uses.max) {
      update["system.uses.max"] = built.system.uses.max;
      update["system.uses.recovery"] = foundry.utils.deepClone(built.system.uses.recovery);
    }
    if (built.system.proficient !== null && item.system?.proficient == null) update["system.proficient"] = built.system.proficient;
    if (Object.keys(update).length) await item.update(update);
    if (effects.length) await item.createEmbeddedDocuments("ActiveEffect", foundry.utils.deepClone(effects), { keepId: true });
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/**
 * 2.7.50: las armaduras y escudos normales del módulo ganan propiedades. A los que ya estaban en el mundo se les añaden las
 * que les falten (con su efecto o su acción); no se toca el precio, la CA ni lo que tengan de más.
 */
export async function migrateArmorProps() {
  let n = 0;
  const fix = async (item) => {
    const id = item?.type === "equipment" ? item.flags?.[MODULE_ID]?.id : null;
    const entry = id && !MAGIC_ARMOR_FX[id] ? CATALOG_BY_ID.get(id) : null;
    if (!entry || !["armor", "shield"].includes(entry.kind)) return;
    const built = buildItem(entry);
    const props = new Set(item.system?.properties ?? []);
    const update = {};
    let add = [...built.system.properties].filter(p => !props.has(p) && p !== "stealthDisadvantage");
    // Lo que se contradice con una mejora hecha en la forja se queda como lo dejó el jugador.
    if (props.has("aaInsulated")) add = add.filter(p => p !== "aaBreathable");
    // El Pavés perdió Arraigada: castigaba la Destreza sin que se notara.
    const drop = id === "pavise" && props.has("aaRooted") && !item.flags[MODULE_ID].upgradeHistory?.aaRooted;
    if (drop) props.delete("aaRooted");
    if (add.length || drop) update["system.properties"] = [...props, ...add];
    for (const [k, v] of Object.entries(entry.values ?? {})) if (add.includes(k)) update[`flags.${MODULE_ID}.props.${k}`] = v;
    for (const p of add) if (built.flags[MODULE_ID].props?.[p] !== undefined) update[`flags.${MODULE_ID}.props.${p}`] = built.flags[MODULE_ID].props[p];
    for (const [key, act] of Object.entries(built.system.activities)) {
      if (!(item.system?.activities?.has?.(key) ?? item.system?.activities?.[key])) update[`system.activities.${key}`] = foundry.utils.deepClone(act);
    }
    // Un efecto de la misma propiedad (p. ej. Articulada +2 de la forja) manda sobre el de serie.
    const effects = built.effects.filter(e => !item.effects?.some?.(x => (x.id ?? x._id) === e._id
      || (e.flags?.[MODULE_ID]?.upgradeKey && x.flags?.[MODULE_ID]?.upgradeKey === e.flags[MODULE_ID].upgradeKey)));
    if (!Object.keys(update).length && !effects.length) return;
    if (Object.keys(update).length) await item.update(update);
    if (effects.length) await item.createEmbeddedDocuments("ActiveEffect", foundry.utils.deepClone(effects), { keepId: true });
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/**
 * 2.7.51: las armas normales del módulo que ganaron propiedades en la cuarta pasada del rebalanceo. Solo se añaden esas, con su
 * acción y su efecto; lo que el jugador quitó en la forja no vuelve. De paso, Zancadilla deja de usar la CD de conjuros.
 */
export async function migrateWeaponProps(only = null) {
  let n = 0;
  const fix = async (item) => {
    if (item?.type !== "weapon") return;
    const update = {};
    const trip = item.system?.activities?.get?.("aaTripping000000") ?? item.system?.activities?.aaTripping000000;
    if (trip?.save?.dc?.calculation === "spellcasting") update["system.activities.aaTripping000000.save.dc"] = { calculation: "", formula: TRIP_DC };
    const id = item.flags?.[MODULE_ID]?.id, patch = id ? REBALANCE_PATCHES[id] : null, entry = patch?.addProps ? CATALOG_BY_ID.get(id) : null;
    let effects = [];
    if (entry && !item.flags[MODULE_ID].improvised && (!only || only.has(id))) {
      const built = buildItem(entry), props = new Set(item.system?.properties ?? []);
      const removed = new Set(Object.values(item.flags[MODULE_ID].upgradeHistory ?? {}).flatMap(h => h?.deletedProps ?? []));
      const add = patch.addProps.filter(p => !props.has(p) && !removed.has(p));
      if (add.length) {
        update["system.properties"] = [...props, ...add];
        for (const p of add) if (patch.values?.[p] !== undefined) update[`flags.${MODULE_ID}.props.${p}`] = patch.values[p];
        for (const [key, act] of Object.entries(built.system.activities)) {
          if (!(item.system?.activities?.has?.(key) ?? item.system?.activities?.[key])) update[`system.activities.${key}`] = foundry.utils.deepClone(act);
        }
      }
      if (add.length || trip) effects = built.effects.filter(e => !item.effects?.some?.(x => (x.id ?? x._id) === e._id));
      // La Zancadilla de antes no llevaba el efecto de derribar.
      const prone = built.effects.find(e => e.flags?.[MODULE_ID]?.tripping);
      if (trip && prone && !(trip.effects?.length)) update["system.activities.aaTripping000000.effects"] = [{ _id: prone._id }];
    }
    if (!Object.keys(update).length && !effects.length) return;
    if (effects.length) await item.createEmbeddedDocuments("ActiveEffect", foundry.utils.deepClone(effects), { keepId: true });
    if (Object.keys(update).length) await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/** 2.7.52: dado de antes de las armas que suben de daño. Solo se cambia si sigue siendo ese (la forja pudo mejorarlo). */
const DICE_52 = Object.freeze({
  "full-blade": [2, 8], "kau-sin-ke": [1, 4], "kyogetsu-shogi": [1, 4], "sode-garami": [1, 4], "fimr-man-catcher": [1, 4], "fishermans-fork": [1, 6], "goblin-firestick": [1, 4]
});
export async function migrateWeaponDice() {
  const n = await migrateWeaponProps(new Set(["ultragreatsword", "full-blade"]));
  let m = 0;
  const fix = async (item) => {
    const id = item?.type === "weapon" ? item.flags?.[MODULE_ID]?.id : null, old = DICE_52[id];
    const base = item?.system?.damage?.base;
    if (!old || Number(base?.number) !== old[0] || Number(base?.denomination) !== old[1]) return;
    const { number, die } = REBALANCE_PATCHES[id].damage;
    await item.update({ "system.damage.base.number": number, "system.damage.base.denomination": die });
    m++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n + m;
}

/** 2.14.0: arcos y ballestas. Lo nuevo (cargador, repetición) y el dado de la ballesta de torno, si nadie lo cambió. Las propiedades que ya tenían se quedan. */
export async function migrateBows() {
  const n = await migrateWeaponProps(new Set(["repeater-crossbow", "chu-ko-nu", "repeating-hand-crossbow"]));
  let m = 0;
  const fix = async (item) => {
    const base = item?.type === "weapon" && item.flags?.[MODULE_ID]?.id === "windlass-crossbow" ? item.system?.damage?.base : null;
    if (Number(base?.number) !== 2 || Number(base?.denomination) !== 6) return;
    await item.update({ "system.damage.base.denomination": REBALANCE_PATCHES["windlass-crossbow"].damage.die });
    m++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n + m;
}

/** Daño extra que traían mal algunas armas de Forged in Magic antes de la 2.7.53 (no coincidía con su texto). */
const DAMAGE_52 = Object.freeze({
  "fimr-culdari": "2d6 necrotic", "fimr-devil-kings-lash": "2d6 fire", "fimr-firecrux-flamberge": "1d6 fire", "fimr-screaming-sword": "1d6 psychic", "fimr-shadow-mother": "2d6 necrotic",
  "fimr-sword-soldier-saints": "1d8 radiant", "fimr-wrath": "2d6 fire", "fimr-thunderbow": "1d6 thunder", "fimr-nightfire": "1d6 necrotic"
});
const MAGIC_52 = Object.freeze({ "fimr-whip-hussuma": 2, "fimr-mercy": 3 });
/** Objetos cuya salvación no ponía el estado que promete. */
const LINKED_53 = new Set(["eggshell-flash", "eggshell-dust", "ad-net", "antimagic-bomb", "charm-arrows", "charm-bolts"]);
const plainParts = (parts) => (parts ?? []).map(p => `${p.number}d${p.denomination} ${[...(p.types ?? [])].join("/")}`).join(" + ");
const actIn = (item, key) => item.system?.activities?.get?.(key) ?? item.system?.activities?.[key] ?? null;
const listActs = (item) => { const a = item.system?.activities; return a?.contents ?? (a instanceof Map ? [...a.values()] : Object.values(a ?? {})); };

/**
 * 2.7.53: las armas, la munición y los objetos mágicos con nombre propio traen sus acciones y efectos, y las mejoras de la forja
 * que no hacían nada, las suyas. Se añade lo que falte a lo que ya hay en el mundo; se corrige el daño que venía mal solo si
 * nadie lo cambió, y no se tocan las cargas gastadas.
 */
export async function migrateMagicItems(only = null) {
  let n = 0;
  const fix = async (item) => {
    const f = item?.flags?.[MODULE_ID] ?? {}, id = f.id;
    if (only && !only.has(id)) return;
    const entry = CATALOG_BY_ID.get(id) ?? GEAR.find(g => g.id === id);
    const def = MAGIC_WEAPON_FX[id] ?? MAGIC_AMMO_FX[f.baseId ?? id] ?? MAGIC_GEAR_FX[id];
    const update = {}, effects = [];
    const missing = (list) => { for (const e of list) if (!item.effects?.some?.(x => (x.id ?? x._id) === e._id) && !effects.some(x => x._id === e._id)) effects.push(e); };
    if (item.system?.attunement === true || item.system?.attunement === "true") update["system.attunement"] = "required";
    if (entry && (def || LINKED_53.has(id))) {
      const built = ["weapon", "ammo"].includes(entry.kind) ? buildItem(entry) : buildGear(entry);
      for (const [key, act] of Object.entries(built.system.activities)) {
        const cur = actIn(item, key);
        if (!cur) update[`system.activities.${key}`] = foundry.utils.deepClone(act);
        else if (act.effects?.length && !cur.effects?.length) update[`system.activities.${key}.effects`] = foundry.utils.deepClone(act.effects);
      }
      missing(built.effects);
      if (def) {
        const max = String(built.system.uses?.max ?? ""), cur = String(item.system?.uses?.max ?? "");
        if (max !== cur && (entry.uses ? cur === String(entry.uses.max) || !cur : !cur || (entry.kind === "consumable" && cur === "1"))) {
          update["system.uses.max"] = max; update["system.uses.recovery"] = foundry.utils.deepClone(built.system.uses.recovery ?? []);
          if (built.system.uses.spent) update["system.uses.spent"] = built.system.uses.spent;
        } else if (def.recharge && max) {
          // Solo la recarga de fábrica («todas al alba»): una puesta a mano se respeta.
          const now = [...(item.system?.uses?.recovery ?? [])], want = built.system.uses.recovery ?? [];
          if (now.length + want.length && now.every(r => (r.type ?? "recoverAll") === "recoverAll") && JSON.stringify(now) !== JSON.stringify(want)) update["system.uses.recovery"] = foundry.utils.deepClone(want);
        }
        if (["consumable", "ammo"].includes(entry.kind) && item.system?.uses?.autoDestroy !== built.system.uses.autoDestroy) update["system.uses.autoDestroy"] = built.system.uses.autoDestroy;
        if (built.system.proficient !== null && built.system.proficient !== undefined && item.system?.proficient == null) update["system.proficient"] = built.system.proficient;
        const props = new Set(item.system?.properties ?? []), add = (def.props ?? []).filter(p => !props.has(p)), drop = (def.drop ?? []).filter(p => props.has(p));
        if (add.length || drop.length) update["system.properties"] = [...props, ...add].filter(p => !drop.includes(p));
      }
      if (entry.kind === "weapon") {
        // Los ataques aparte («Vs. infernal») sobran: ahora lo suma el propio ataque.
        if (def && !entry.baneActs) for (const a of listActs(item)) if (/^aaBane0/.test(a.id ?? a._id ?? "")) unsetPath(update, `system.activities.${a.id ?? a._id}`);
        const now = actIn(item, "aaAttack00000000")?.damage?.parts, want = built.system.activities.aaAttack00000000?.damage?.parts;
        if (def?.dmg && now && plainParts(now) === (DAMAGE_52[id] ?? "") && plainParts(want) !== plainParts(now)) update["system.activities.aaAttack00000000.damage.parts"] = foundry.utils.deepClone(want);
        if (id in MAGIC_52 && Number(item.system?.magicalBonus) === MAGIC_52[id]) update["system.magicalBonus"] = def.magic === null ? "" : String(def.magic);
        if (def?.types && [...(item.system?.damage?.base?.types ?? [])].join() === entry.damage.types.join()) update["system.damage.base.types"] = [...def.types];
        if (def?.reach && item.system?.range?.value !== def.reach.value) { update["system.range.value"] = def.reach.value; update["system.range.long"] = def.reach.long; }
      }
    }
    if (REBALANCE_PATCHES[id]?.values?.aaSteady && !f.props?.aaSteady && [...(item.system?.properties ?? [])].includes("aaSteady")) update[`flags.${MODULE_ID}.props.aaSteady`] = REBALANCE_PATCHES[id].values.aaSteady;
    // Mejoras de la forja ya puestas.
    const has = (p) => item.system?.properties?.has?.(p) ?? [...(item.system?.properties ?? [])].includes(p);
    for (const [p, key] of Object.entries({ ...FORGE_FX_ACTS, aaDefiant: DEFIANT, aaRepeatingMod: REPEAT_SHOT })) {
      if (!has(p)) continue;
      const fx = forgeEffect(item, p), cur = actIn(item, key);
      if (!cur) { const act = forgeActivity(p, item); if (act) update[`system.activities.${key}`] = { ...act, ...(fx ? { effects: [{ _id: fx._id }] } : {}) }; }
      else if (fx && !cur.effects?.length) update[`system.activities.${key}.effects`] = [{ _id: fx._id }];
      if (fx) missing([fx]);
    }
    if (has("aaPocketHolding") && item.actor?.createEmbeddedDocuments && !all(item.actor.items).some(i => i.flags?.[MODULE_ID]?.pocketOf === item.id)) await item.actor.createEmbeddedDocuments("Item", [pocketData(item)]);
    if (!Object.keys(update).length && !effects.length) return;
    if (Object.keys(update).length) await item.update(update);
    if (effects.length) await item.createEmbeddedDocuments("ActiveEffect", foundry.utils.deepClone(effects), { keepId: true });
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/** Armas que solo tenían una propiedad muy de nicho y ganan otra. */
const WEAPONS_55 = new Set(["studded-mace", "windlass-crossbow", "heavy-javelin", "spring-loaded-javelin-thrower", "knobbed-club", "hatchet", "masons-hammer", "net-launcher"]);
/** Objetos de *Forged in Magic* a los que les faltaba texto (o llevaban el de otro), con las acciones que les tocan. */
const MAGIC_55 = new Set(["fimr-culdari", "fimr-earthbreaker", "fimr-sickle-sword-myrantian", "fimr-whip-hussuma", "fimr-sanctified-oil", "fimr-brazen-heads", "fimr-dagger-of-yig",
  "fimr-ring-bilocation", "fimr-rod-of-the-reaper", "fimr-staff-of-clouds", "fimr-stormhorn", "fimr-tourney-armor"]);
/** Los que solo cambian de texto. */
const TEXT_55 = new Set([...MAGIC_55, "fimr-brotherhood-scar-armor", "fimr-amulet-faithful", "fimr-gloves-diplomat", "sticky-bomb", "ratcatchers-net", "net-launcher", "machete", "gh-arbalest"]);
const ATTUNE_55 = { "fimr-earthbreaker": ["", "required"], "fimr-sickle-sword-myrantian": ["", "required"], "fimr-dagger-of-yig": ["required", ""] };

/**
 * 2.7.55: las propiedades de ocho armas, las acciones y los textos recuperados del libro, la bomba pegajosa (salvación en vez de
 * ataque) y las redes que no apresaban. Lo que la forja puso o quitó se respeta.
 */
export async function migrateRecovered() {
  let n = await migrateWeaponProps(WEAPONS_55) + await migrateMagicItems(MAGIC_55) + await migrateMagicArmor(MAGIC_55);
  const fix = async (item) => {
    const f = item?.flags?.[MODULE_ID], id = f?.id;
    const entry = CATALOG_BY_ID.get(id) ?? GEAR_BY_ID.get(id);
    if (!entry || f.improvised) return;
    const cur = String(item.system?.description?.value ?? ""), stale = TEXT_55.has(id) || /Maestría —|Mastery —/.test(cur);
    if (!stale) return;
    const built = CATALOG_BY_ID.has(id) ? buildItem(entry) : buildGear(entry), update = {}, drop = [];
    const desc = preserveCustomBlocks(built.system.description.value, cur);
    if (desc !== cur) update["system.description.value"] = desc;
    const [was, now] = ATTUNE_55[id] ?? [];
    if (was !== undefined && (item.system?.attunement ?? "") === was) update["system.attunement"] = now;
    if (id === "sticky-bomb") {
      const props = [...(item.system?.properties ?? [])];
      if (props.includes("aaDemolish") && !f.upgradeHistory?.aaDemolish) update["system.properties"] = props.filter(p => p !== "aaDemolish");
      if (!actIn(item, STICKY)) update[`system.activities.${STICKY}`] = foundry.utils.deepClone(built.system.activities[STICKY]);
      if (actIn(item, "aaAttack00000000")) unsetPath(update, "system.activities.aaAttack00000000");
    }
    // Enredar gastaba siempre; el aceite tenía un uso que no hacía nada.
    if (id === "fimr-whip-hussuma") for (const [key, act] of Object.entries(built.system.activities)) if (act.uses?.max && actIn(item, key) && !actIn(item, key).uses?.max) {
      update[`system.activities.${key}.uses`] = foundry.utils.deepClone(act.uses);
      update[`system.activities.${key}.consumption.targets`] = foundry.utils.deepClone(act.consumption.targets);
    }
    if (id === "fimr-sanctified-oil" && actIn(item, "aaGearUse0000000")) unsetPath(update, "system.activities.aaGearUse0000000");
    const attack = built.system.activities.aaAttack00000000;
    if (["ratcatchers-net", "net-launcher"].includes(id) && actIn(item, "aaAttack00000000") && !actIn(item, "aaAttack00000000").effects?.length) update["system.activities.aaAttack00000000.effects"] = foundry.utils.deepClone(attack.effects);
    const has = (e) => item.effects?.some?.(x => (x.id ?? x._id) === e._id);
    const add = ["sticky-bomb", "ratcatchers-net", "net-launcher"].includes(id) ? built.effects.filter(e => !has(e)) : [];
    if (id === "fimr-tourney-armor") for (const e of all(item.effects)) if ((e.id ?? e._id) === stableId("fimr-tourney-armor:passive")) drop.push(e.id ?? e._id);
    if (!Object.keys(update).length && !add.length && !drop.length) return;
    if (add.length) await item.createEmbeddedDocuments("ActiveEffect", foundry.utils.deepClone(add), { keepId: true });
    if (drop.length) await item.deleteEmbeddedDocuments("ActiveEffect", drop);
    if (Object.keys(update).length) await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

const ATTACK_ONLY_AMMO = Object.freeze({
  "hasted-ammo": 2,
  "vampiric-ammo": 1,
  "disintegration-ammo": 1,
  "mabaran-nightbolt": 2
});

/** Corrige copias previas en mundo/fichas que aún tenían magicalBonus en munición de solo ataque. */
export async function migrateAttackOnlyAmmo() {
  let updated = 0;
  const fix = async (item) => {
    const f = item?.flags?.[MODULE_ID];
    // Los virotes («hasted-bolts») guardan la flecha de origen en baseId.
    const bonus = ATTACK_ONLY_AMMO[f?.baseId] ?? ATTACK_ONLY_AMMO[f?.id];
    if (!bonus) return;
    const hasMagic = String(item.system?.magicalBonus ?? "").trim() !== "";
    const hasFlag = Number(f?.attackOnlyBonus) === bonus;
    if (!hasMagic && hasFlag) return;
    const patch = {};
    if (hasMagic) patch["system.magicalBonus"] = "";
    if (!hasFlag) patch[`flags.${MODULE_ID}.attackOnlyBonus`] = bonus;
    if (Object.keys(patch).length && item.update) {
      await item.update(patch);
      updated++;
    }
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) {
    for (const item of all(actor.items)) await fix(item);
  }
  return updated;
}

/* ---------- 2.7.56: el libro de Arcanis, las pociones y los textos ---------- */

/** Objetos que ganan acciones o cargas (o cambian las que tenían). */
const MAGIC_56 = new Set([
  "fimr-seeking-sling", "fimr-blade-of-natus", "fimr-brooch-golden-boughs", "fimr-amulet-faithful", "fimr-gloves-diplomat", "fimr-pipes-madcap-minstrel", "fimr-orb-vision-greater",
  "fimr-collar-key-submission", "fimr-hairpins-coiffure", "fimr-ring-illusionary-life", "fimr-saddle-mount-mastery", "fimr-war-paints-skohir", "oil-slipperiness", "oil-etherealness",
  "toh-bottle-cold", "toh-sapper-tar", "toh-slughide-cylinder", "toh-slughide-sphere", "toh-trip-sphere", "ad-smokestick", "ad-arrows-barbed", "ad-bolts-barbed", "ad-arrows-glass", "ad-bolts-glass", "ad-bullets-glass", "ad-saaf-nreth",
  ...["hyena", "monkey", "owl", "panther", "rhino", "wolf", "horse", "tiger", "ankheg", "blink-dog", "bulette", "giant-spider", "mimic", "winter-wolf"].map(k => `fimr-fetish-${k}`),
  ...["ephemeral-allies", "mirages", "shrinking-enlargement", "warding"].map(k => `fimr-dust-${k}`)
]);
/** Su botón de usar cambia de tipo (tira ataque, cura) o deja su sitio a las acciones nuevas. */
const USE_56 = new Set(["toh-bottle-acid", "toh-bottle-fire", "toh-bomb-handheld", "ad-jolt-crystal", "ad-witchs-frost", "fimr-oil-puissance"]);
const NO_USE_56 = new Set(["fimr-war-paints-skohir", "toh-bottle-cold", "oil-slipperiness", "oil-etherealness"]);
/** Efectos de fábrica que ya no tocan. */
const DROP_56 = { "fimr-brooch-golden-boughs": "fimr-brooch-golden-boughs:passive", "fimr-fetish-winter-wolf": "fimr-fetish-winter-wolf-passive" };
/** De Tome of Heroes, los que piden sintonización y no lo decían en su ficha. */
const ATTUNE_56 = new Set([
  "toh-fletchers-retort-gloves", "toh-soulbound-wraps", "toh-victory-banner", "toh-knight-sergeants-surcoat", "toh-beads-of-contemplation",
  "toh-cloak-of-tentacles", "toh-esquires-rowels", "toh-medics-sash", "toh-paired-gauntlets-of-striking", "toh-serpentine-sandals"
]);
/** Textos corregidos: los demás solo cambian si nadie los ha tocado. */
const TEXT_56 = new Set(`
  ad-glassware ad-net bolas claw-bracer fimr-addertongue fimr-amulet-faithful fimr-amulet-tatlakli fimr-armbands-blade-turning fimr-beltines-kiss
  fimr-blade-of-natus fimr-bracers-thunderer fimr-brazen-heads fimr-bridle-horsemanship fimr-bridle-horsemanship-lesser fimr-brooch-golden-boughs
  fimr-cape-feline-form fimr-collar-key-submission fimr-cradok-durass fimr-crown-darkness fimr-crown-of-shadows fimr-culdari fimr-dagger-thousand-cuts
  fimr-deck-crazemu fimr-despair fimr-devilskin-knot fimr-doomherald fimr-earthbreaker fimr-eelskin-cloak fimr-emerald-scale-tail-bracer
  fimr-fangs-night fimr-fetish-winter-wolf fimr-fetish-wolf fimr-fins-yarris fimr-flagon-conviviality fimr-fleshripper fimr-glory
  fimr-gloves-arcane-manipulation fimr-gloves-diplomat fimr-hairpins-coiffure fimr-hearts-fang fimr-horn-war fimr-kirtle-keepsakes
  fimr-lance-errant-knight fimr-mask-voei-witchdoctor fimr-mercy fimr-moon-cauldron fimr-necromantic-shroud fimr-orb-moon-tribe fimr-orb-vision-lesser
  fimr-ordainer-circlet fimr-potion-bloodmastery-greater fimr-potion-bloodmastery-lesser fimr-ring-lucidity-greater fimr-ring-lucidity-lesser
  fimr-roofwalkers-hauberk fimr-rope-compelling fimr-scabbard-blessed fimr-seeking-sling fimr-sentinel-necklace fimr-serpent-boots
  fimr-serpent-boots-lesser fimr-sickle-sword-myrantian fimr-sword-of-wonder-1 fimr-sword-of-wonder-2 fimr-tabard-tenacity fimr-tapestry-portals
  fimr-titan-bone-altar fimr-tourney-armor fimr-whip-hussuma nekode peachwood-plank ring-blade solarshot steel-plates stickysparkler
  stickysparkler-bolt toh-cestus-1 toh-cw-assassin-snake toh-cw-gardener toh-cw-kestrel toh-cw-lantern toh-cw-tutor toh-cw-warhorse toh-cw-watch-owl
  toh-deepstone-cestus toh-gardeners-tools toh-giantstrike-cestus`.trim().split(/\s+/));
const PIECES_56 = /^(kit|rune|fimr-rune)-|-ingot$/;
/** Notas de versiones anteriores que ya no salen en las fichas. */
const NOTES_56 = /Cap[íi]tulo Nueve|Chapter Nine|p[áa]?g\. ?103|m[óo]dulo\b|\bPDF\b|\bmodule\b|Galore|Ajústalas|Adjust as you like/i;

/** ¿El texto de una ficha es el nuestro sin retoques? Todas sus frases siguen en el texto nuevo (que solo añade). */
export function ourText(cur, next) {
  const plain = (html) => String(html).replace(/<(blockquote|div)\s+class="aa-(lore|brands-block)"[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/(\d) ?ft\b\.?/g, "$1 pies").replace(/\s+/g, " ").trim();
  const now = plain(next);
  return plain(cur).split(/(?<=[.!?])\s+/).every(s => now.includes(s.replace(/[.!?]$/, "")) || NOTES_56.test(s));
}

/**
 * 2.7.56: rareza, sintonización y precio de Forged in Magic según el libro; pociones y objetos de un solo uso con su efecto;
 * textos corregidos y ampliados. Lo que el DJ haya cambiado a mano se queda como está.
 */
export async function migrateArcanis() {
  let n = await migrateMagicItems(MAGIC_56);
  const fix = async (item) => {
    const f = item?.flags?.[MODULE_ID], id = f?.id;
    const entry = CATALOG_BY_ID.get(id) ?? GEAR_BY_ID.get(id);
    if (!entry || f.improvised) return;
    const built = CATALOG_BY_ID.has(id) ? buildItem(entry) : buildGear(entry), update = {}, sys = item.system ?? {};
    const was = FIMR_WAS[id];
    if (was) {
      if ((sys.rarity ?? "") === was[0]) update["system.rarity"] = built.system.rarity;
      if ((sys.attunement ?? "") === was[1] && "attunement" in built.system) update["system.attunement"] = built.system.attunement;
      if (Number(sys.price?.value) === was[2]) update["system.price.value"] = built.system.price.value;
      for (const [k, v] of Object.entries(update)) if (v === k.split(".").reduce((o, x) => o?.[x], item)) delete update[k];
    }
    if (ATTUNE_56.has(id) && !sys.attunement) update["system.attunement"] = "required";
    const cur = String(sys.description?.value ?? ""), next = preserveCustomBlocks(built.system.description.value, cur);
    if (next !== cur && (TEXT_56.has(id) || PIECES_56.test(id) || ourText(cur, next))) update["system.description.value"] = next;
    const useKey = "aaGearUse0000000", use = actIn(item, useKey), want = built.system.activities?.[useKey], brew = BREWS[id], effects = [], drop = [];
    let swap = null;
    if (use && want && USE_56.has(id) && use.type !== want.type) swap = want;
    else if (use && NO_USE_56.has(id)) unsetPath(update, `system.activities.${useKey}`);
    else if (!use && want && brew) update[`system.activities.${useKey}`] = foundry.utils.deepClone(want);
    else if (use && want && brew) {
      if (want.effects?.length && !use.effects?.length) update[`system.activities.${useKey}.effects`] = foundry.utils.deepClone(want.effects);
      if (want.roll?.formula && !use.roll?.formula) update[`system.activities.${useKey}.roll`] = foundry.utils.deepClone(want.roll);
    }
    const extra = built.system.activities?.aaGearExtra00000;
    if (extra && ["toh-bottle-fire", "fimr-elixir-valinor-heart"].includes(id) && !actIn(item, "aaGearExtra00000")) update["system.activities.aaGearExtra00000"] = foundry.utils.deepClone(extra);
    if (id === "fimr-oil-deflection" && String(sys.uses?.max ?? "1") === "1") { update["system.uses.max"] = "3"; update["system.uses.autoDestroy"] = true; }
    if (id === "ad-net" && String(use?.save?.dc?.formula) === "12") update[`system.activities.${useKey}.save.dc`] = foundry.utils.deepClone(want.save.dc);
    const has = (e) => item.effects?.some?.(x => (x.id ?? x._id) === e._id);
    if (brew) effects.push(...built.effects.filter(e => !has(e)));
    const old = DROP_56[id] ? stableId(DROP_56[id]) : null;
    if (old && !built.effects.some(e => e._id === old) && has({ _id: old })) drop.push(old);
    // Las dos runas de Arcanis que daban un +2 donde su texto dice ventaja.
    for (const e of all(item.effects)) {
      const key = e.flags?.[MODULE_ID]?.runestoneKey, ch = [...(e.changes ?? e.system?.changes ?? [])];
      if (["fimr:endurance", "fimr:serenity"].includes(key) && ch.length === 1 && /\.bonuses\.save$/.test(ch[0].key)) { await e.update?.({ changes: runestoneChanges(key) }); n++; }
    }
    if (!Object.keys(update).length && !effects.length && !drop.length && !swap) return;
    if (effects.length) await item.createEmbeddedDocuments("ActiveEffect", foundry.utils.deepClone(effects), { keepId: true });
    if (drop.length) await item.deleteEmbeddedDocuments("ActiveEffect", drop);
    if (swap) {
      // Una acción no cambia de tipo: se borra y se pone la nueva.
      const gone = {}; unsetPath(gone, `system.activities.${useKey}`);
      await item.update(gone);
      update[`system.activities.${useKey}`] = foundry.utils.deepClone(swap);
    }
    if (Object.keys(update).length) await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/* ---------- 2.7.57: munición de asedio, silbatos, objetos de Arcanis con su botón y fichas ordenadas ---------- */

/** Objetos de Arcanis que solo tenían texto y ganan sus acciones. */
const MAGIC_57 = new Set([
  ...["azure-lizard", "bird-omens", "glistening-crawlers", "silken-spinner", "blood-wing", "grim-hounds", "iron-eater", "marrow-men"].map(k => `fimr-whistle-${k}`),
  ...["jade-scorpion", "adamantine-spider", "brass-monkey", "sapphire-serpent", "adamantine-ants", "bone-leviathan"].map(k => `fimr-figurine-${k}`),
  ...["headdress-osalian", "horn-war", "horn-saluwes-bounty", "horn-saluwes-plenty", "ring-communication", "ring-subtlety", "imperial-rod-judgment", "bones-divination", "cloak-invincible-warrior",
    "vestment-defender", "hood-cats-meow", "orb-hidden-flame", "phantom-steed-saddle", "pot-simmering", "scarab-bronze-catacombs", "tiara-white-prophetess", "kroneus-hourglass", "larissas-coin",
    "rope-security", "tabard-tenacity", "tapestry-portals", "stone-bridge", "holiday-hat", "lord-khidaths-guard", "harness-carrying", "stone-weightlessness", "veil-silt-sea"].map(k => `fimr-${k}`)
]);
/** Silbatos: el libro los da por poco comunes y raros. */
const WHISTLE_WAS = Object.freeze({ uncommon: ["rare", 2500], rare: ["veryRare", 8000] });
/** Munición de asedio con otro conjuro: el nombre y el daño que traía. */
const SIEGE_WAS = Object.freeze({
  "fimr-siege-crimson": [/\((Muro de fuego|Wall of Fire)\)/, "5d8 fire"],
  "fimr-siege-yellow": [/\((Nube aniquiladora|Cloudkill)\)/, "5d8 poison"],
  "fimr-siege-black-crimson": [/\((Nube incendiaria|Incendiary Cloud)\)/, "10d8 fire"]
});
/** Textos corregidos o reescritos: los demás solo cambian si nadie los ha tocado. */
const TEXT_57 = new Set(`
  cannon fb-aether-rounds fb-ammo-belt fb-bayonet-1h fb-bayonet-2h fb-birdshot fb-ceramic-rounds fb-crank-stand fb-dragons-breath
  fb-flintlock-fire-rifle fb-flintlock-spear-rifle fb-fmj fb-hollow-point fb-inscribed-round fb-slug fb-speedloader fb-stripper-clip fimr-addertongue
  fimr-aegis-crusader fimr-cape-of-glory fimr-crotalus-gauntlet fimr-cutlass-buccaneer fimr-despair fimr-doom-bell-canceri fimr-elixir-deceiver
  fimr-emerald-scale-tail-bracer fimr-fire-gloves fimr-forger-of-chains fimr-gladius-indomitable-gladiator fimr-grand-gladius-coryan
  fimr-icon-spirit-storing fimr-locker-lost-mariner fimr-marines-brigandine fimr-mask-ancient-yahssremore fimr-mask-death fimr-mask-voei-witchdoctor
  fimr-mirror-minions fimr-moon-cauldron fimr-orb-lore fimr-orb-opalescence fimr-ordainer-circlet fimr-pomander-purity fimr-robe-shadowshaping
  fimr-sarishan-seal fimr-scabbard-blessed fimr-scutum-burnished-steel fimr-staff-deadly-wards fimr-staff-oceanwalker fimr-staff-of-dreams
  fimr-tabard-sea fimr-tabard-stealth fimr-tapestry-tomb-guarding fimr-thurible-guarding fimr-titan-bone-altar fimr-wand-of-ice fimr-war-paints-skohir
  fimr-whistle-azure-lizard fimr-wrath gc-concussive-cartridge gc-explosive-cartridge gc-fancy-firearm gc-gunpowder-horn gc-gunpowder-keg
  gc-musketball gc-seers-pistol gc-songfire gc-travellers-rifle gc-winters-breath gh-alch-arrow-acid gh-alch-arrow-fire gh-alch-arrow-holy
  gh-alch-arrow-oil gh-alch-bolt-acid gh-alch-bolt-fire gh-alch-bolt-holy gh-alch-bolt-oil gh-alch-sling-acid gh-alch-sling-fire gh-alch-sling-holy
  gh-alch-sling-oil gh-arrow-ranging gh-arrow-whistling gh-bullet-ranging gh-bullet-whistling gh-spec-arrow-ap gh-spec-arrow-blessed
  gh-spec-arrow-brutal gh-spec-arrow-incendiary gh-spec-arrow-silvered gh-spec-bolt-ap gh-spec-bolt-blessed gh-spec-bolt-brutal
  gh-spec-bolt-incendiary gh-spec-bolt-silvered gh-spec-cart-ap gh-spec-cart-blessed gh-spec-cart-brutal gh-spec-cart-incendiary gh-spec-cart-silvered
  gh-spec-sling-ap gh-spec-sling-blessed gh-spec-sling-brutal gh-spec-sling-incendiary gh-spec-sling-silvered`.trim().split(/\s+/));

/** 2.7.57: lo anterior y los textos, en lo que ya hay en el mundo. Lo que el DJ haya cambiado a mano se queda como está. */
export async function migrateArcanisActs() {
  let n = await migrateMagicItems(MAGIC_57);
  const fix = async (item) => {
    const f = item?.flags?.[MODULE_ID], id = f?.id, entry = CATALOG_BY_ID.get(id) ?? GEAR_BY_ID.get(id);
    if (!entry || f.improvised) return;
    const built = CATALOG_BY_ID.has(id) ? buildItem(entry) : buildGear(entry), update = {}, sys = item.system ?? {};
    if (id.startsWith("fimr-whistle-")) {
      const [rarity, price] = WHISTLE_WAS[entry.rarity];
      if (sys.rarity === rarity) update["system.rarity"] = entry.rarity;
      if (Number(sys.price?.value) === price) update["system.price.value"] = built.system.price.value;
    }
    const [name, dice] = SIEGE_WAS[id.replace(/-bolt$/, "")] ?? [];
    if (name) {
      if (name.test(item.name)) update.name = built.name;
      const [want] = Object.values(built.system.activities), old = listActs(item).find(a => plainParts(a.damage?.parts) === dice);
      if (old) update[`system.activities.${old.id ?? old._id}`] = { ...foundry.utils.deepClone(want), _id: old.id ?? old._id };
    }
    const cur = String(sys.description?.value ?? ""), next = preserveCustomBlocks(built.system.description.value, cur);
    if (next !== cur && (id.startsWith("fimr-siege-") || TEXT_57.has(id) || ourText(cur, next))) update["system.description.value"] = next;
    if (!Object.keys(update).length) return;
    await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/** 2.13.0: siete acciones de la forja se guardaban con la clave del texto por nombre, y la de «Ensangrentada», sin su curación. */
export async function migrateForgeActs() {
  let n = 0;
  const names = forgeActNames(), fix = async (item) => {
    const update = {};
    for (const a of listActs(item)) {
      const id = a.id ?? a._id;
      if (names[id] && /^AA\./.test(a.name ?? "")) update[`system.activities.${id}.name`] = names[id];
      if (id === "aaBloodied000000" && !Number(a.healing?.number)) update[`system.activities.${id}.healing`] = forgeActivity("aaBloodied", item).healing;
      if (id === "aaModBayonet0000" && !a.attack?.ability) update[`system.activities.${id}.attack.ability`] = "dex";
    }
    if (Object.keys(update).length) { await item.update(update); n++; }
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/** 2.8.0: la cadena de combate a dos manos lo decía en su texto, pero no en sus propiedades. */
export async function migrateTwoHandedChain() {
  let n = 0;
  const fix = async (item) => {
    const f = item?.flags?.[MODULE_ID];
    if (f?.id !== "gh-fighting-chain-2h" || f.improvised) return;
    const props = [...(item.system?.properties ?? [])];
    if (props.includes("two")) return;
    const update = { "system.properties": [...props, "two"] };
    const cur = String(item.system.description?.value ?? ""), next = preserveCustomBlocks(buildItem(CATALOG_BY_ID.get(f.id)).system.description.value, cur);
    if (next !== cur && ourText(cur, next)) update["system.description.value"] = next;
    await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

const FB_DICE_WERE = Object.freeze({ pistol: "1d10", rifle: "2d6", blunderbuss: "2d8", handCannon: "2d12", crankGun: "1d10" });
/** Iconos prestados que llevaban las armas de fuego raras. */
const SHARED_GUN_ICONS = new Set(["weapons/polearms/spear-simple-barbed", "commodities/tech/plating-metal-armor-piston-tech-red", "commodities/metal/barstock-broken-steel", "magic/fire/explosion-fireball-medium-orange"].map(p => `icons/${p}.webp`));
/**
 * 2.9.0: rebalanceo de las armas de fuego en lo que ya hay en el mundo: dados, precio, fallo y propiedades nuevas, si siguen como
 * venían. El cerrojo pasa a acción adicional; la palanca y la corredera dejan de accionarse aparte.
 */
export async function migrateFirearms() {
  let n = await migrateWeaponProps(new Set(Object.keys(FIREARM_PATCHES)));
  const fix = async (item) => {
    const f = item?.type === "weapon" ? item.flags?.[MODULE_ID] : null, entry = f && !f.improvised ? CATALOG_BY_ID.get(f.id) : null;
    const sys = item.system ?? {}, base = sys.damage?.base ?? {}, update = {};
    if (item?.type === "consumable" && item.flags?.[MODULE_ID]?.id === "gh-bellows-canister" && sys.type?.subtype === "firearmBullet") { await item.update({ "system.type.subtype": "bellowsCanister" }); n++; return; }
    // Montadas por piezas en la armería: su clase da el dado, la munición y el icono.
    const custom = String(f?.id ?? "").startsWith("fb-custom-") ? f.fbMeta : null;
    if (custom) {
      const [number, die] = FB_CLASSES[custom.cls].dmg.split("d").map(Number);
      if (`${base.number}d${base.denomination}` === FB_DICE_WERE[custom.cls]) Object.assign(update, { "system.damage.base.number": number, "system.damage.base.denomination": die });
      if (GUN_ICONS[f.id] && item.img === "icons/weapons/swords/sword-guard.webp") update.img = GUN_ICONS[f.id];
      if (!sys.ammunition?.type) update["system.ammunition.type"] = fazAmmoOf(custom);
      if (Object.keys(update).length) { await item.update(update); n++; }
      return;
    }
    if (!entry || !isFirearm(entry)) return;
    const now = applyTacticalRebalance(entry), was = FIREARMS_WERE[f.id] ?? {};
    if (!sys.ammunition?.type && ammoTypeOf(f.id)) update["system.ammunition.type"] = ammoTypeOf(f.id);
    if (was.dice && `${base.number}d${base.denomination}` === was.dice) Object.assign(update, { "system.damage.base.number": now.damage.number, "system.damage.base.denomination": now.damage.die });
    // Todas compartían dos iconos: se cambia el que venía de serie, no el que haya puesto alguien.
    if (GUN_ICONS[f.id] && (/^icons\/weapons\/guns\//.test(item.img) || SHARED_GUN_ICONS.has(item.img))) update.img = GUN_ICONS[f.id];
    if (was.gp?.includes(Number(sys.price?.value)) && (sys.price?.denomination ?? "gp") === "gp") update["system.price.value"] = now.cost.value ?? now.cost;
    for (const k of ["aaMisfire", "aaSteady"]) if (was[k] !== undefined && String(f.props?.[k]) === was[k]) update[`flags.${MODULE_ID}.props.${k}`] = now.values[k];
    // La «Carga» que ya no llevan (se recargan como todas).
    const drop = (REBALANCE_PATCHES[f.id]?.dropProps ?? []).filter(p => [...(sys.properties ?? [])].includes(p));
    if (drop.length) update["system.properties"] = [...sys.properties].filter(p => !drop.includes(p));
    const cycle = actIn(item, "aaCycleAction000");
    if (cycle && !cycleKind(item)) unsetPath(update, "system.activities.aaCycleAction000");
    else if (cycle?.activation?.type === "action") update["system.activities.aaCycleAction000.activation.type"] = "bonus";
    if (f.unchambered && !cycleKind(item)) unsetPath(update, `flags.${MODULE_ID}.unchambered`);
    const cur = String(sys.description?.value ?? ""), next = preserveCustomBlocks(buildItem(entry).system.description.value, cur);
    if (cur.includes("aa-item-desc") && next !== cur) update["system.description.value"] = next;
    if (!Object.keys(update).length) return;
    await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

const GEAR_210 = new Set(["gunsmith-oil", "gun-cleaning-kit", "fine-powder-flask", "firearm-repair-kit", "ll-gunsmiths-kit"]);
/** El nombre nuevo de un arma que se llamaba igual que otra, si conserva el de serie (con «(material)» o «+1» detrás, también). */
export function renamedGun(id, name) {
  const old = OLD_NAMES[id], entry = CATALOG_BY_ID.get(id);
  if (!old || !entry) return null;
  for (const [was, now] of [[old[0], entry.es], [old[1], entry.en]]) {
    const rest = name.startsWith(was) ? name.slice(was.length) : null;
    if (rest !== null && was !== now && (rest === "" || /^ [(+[]/.test(rest))) return now + rest;
  }
  return null;
}
/**
 * 2.10.0: todas las armas de fuego fallan (también las mágicas) con el número nuevo, llevan su «Reparar» y dicen quién las
 * fabrica; las que se llamaban igual que otra estrenan nombre. Lo que el DJ haya cambiado a mano se queda como está.
 */
export async function migrateMisfires() {
  let n = 0;
  const fix = async (item) => {
    const f = item?.flags?.[MODULE_ID], id = f?.id, update = {};
    if (!id || f.improvised) return;
    const desc = String(item.system?.description?.value ?? "");
    if (item.type !== "weapon") {
      const gear = GEAR_210.has(id) ? GEAR.find(g => g.id === id) : null, next = gear ? buildGear(gear).system.description.value : desc;
      if (gear && desc.includes("aa-item-desc") && next !== desc) { await item.update({ "system.description.value": next }); n++; }
      return;
    }
    const custom = id.startsWith("fb-custom-") ? f.fbMeta : null, entry = custom ? null : CATALOG_BY_ID.get(id);
    const now = custom ? String(buildFazFirearm({ ...custom }).misfire) : entry?.props?.has("aaMisfire") ? String(entry.values.aaMisfire) : null;
    if (!now || now === "0") return;
    const props = [...(item.system?.properties ?? [])], cur = f.props?.aaMisfire;
    if (!props.includes("aaMisfire") && !String(cur ?? "").startsWith("0")) update["system.properties"] = [...props, "aaMisfire"];
    if ((cur === undefined || (custom ? ["1", "2"] : MISFIRE_WERE[id] ?? []).includes(String(cur))) && String(cur) !== now) update[`flags.${MODULE_ID}.props.aaMisfire`] = now;
    if (!actIn(item, "aaRepair00000000")) update["system.activities.aaRepair00000000"] = foundry.utils.deepClone(buildItem(entry ?? CATALOG_BY_ID.get("fb-flintlock-pistol")).system.activities.aaRepair00000000);
    // El encasquillado de calidad pobre pasa a ser una avería más.
    if (f.llMalfunction) { unsetPath(update, `flags.${MODULE_ID}.llMalfunction`); update[`flags.${MODULE_ID}.broken`] = true; update[`flags.${MODULE_ID}.faults`] = ["jam"]; }
    else if (f.broken) update[`flags.${MODULE_ID}.faults`] = ["jam"];
    if (entry) {
      const name = renamedGun(id, String(item.name ?? ""));
      if (name) update.name = name;
      const next = preserveCustomBlocks(buildItem(entry).system.description.value, desc);
      if (desc.includes("aa-item-desc") && next !== desc) update["system.description.value"] = (desc.match(/^<p class="aa-chult-repair-note">.*?<\/p>/)?.[0] ?? "") + next;
    }
    if (!Object.keys(update).length) return;
    await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/**
 * 2.11.0: las hierbas, drogas, bebidas y remedios que ya están en el mundo reciben sus botones, sus dosis y sus efectos.
 * El nombre y el texto no se tocan; lo que haya añadido el DJ, tampoco.
 */
export async function migrateHerbal() {
  let n = (await refreshHerbalItems({ texts: false })).updated;
  const drugs = new Set(GEAR.filter(g => g.book === "alcoholDrugs" && buildGear(g).effects.length).map(g => g.id));
  const fix = async (item) => {
    const id = item?.flags?.[MODULE_ID]?.id;
    if (!drugs.has(id)) return;
    const now = buildGear(GEAR.find(g => g.id === id)), have = all(item.effects), was = have.map(e => e.id ?? e._id);
    const stale = [stableId(`${id}-stun`)].filter(x => was.includes(x) && !now.effects.some(e => e._id === x));
    const fresh = now.effects.filter(e => !was.includes(e._id)), changed = now.effects.filter(e => was.includes(e._id)).map(e => ({ _id: e._id, changes: e.changes }));
    if (stale.length) await item.deleteEmbeddedDocuments?.("ActiveEffect", stale);
    if (fresh.length) await item.createEmbeddedDocuments?.("ActiveEffect", fresh, { keepId: true });
    if (changed.length) await item.updateEmbeddedDocuments?.("ActiveEffect", changed);
    const update = {};
    for (const [key, act] of Object.entries(now.system.activities)) {
      if (!actIn(item, key)) update[`system.activities.${key}`] = act;
      else update[`system.activities.${key}.effects`] = act.effects ?? [];
    }
    await item.update(update);
    n++;
  };
  for (const item of all(game.items)) await fix(item);
  for (const actor of all(game.actors)) for (const item of all(actor.items)) await fix(item);
  return n;
}

/** Una vez por versión, sólo el DJ. */
export async function runMigrations() {
  if (!game.user?.isGM || getSetting("migrated") === VERSION) return 0;
  const previous = getSetting("migrated");
  // Cada reparto de propiedades se hace una sola vez: si el DJ quita una a mano, no vuelve con la siguiente versión.
  const before = (v) => !/^\d+\.\d+\.\d+$/.test(String(previous ?? "")) || cmpVersion(previous, v) < 0;
  const once = (v, fn, what) => before(v) ? fn().catch(err => { console.warn(`${MODULE_ID} | ${what}`, err); return 0; }) : 0;
  const n = await migrateIcons()
    + await migrateMissingActivities().catch(err => { console.warn(`${MODULE_ID} | acciones`, err); return 0; })
    + await once("2.7.49", migrateMagicArmor, "armaduras mágicas")
    + await once("2.7.50", migrateArmorProps, "armaduras")
    + await once("2.7.51", migrateWeaponProps, "armas")
    + await once("2.7.52", migrateWeaponDice, "daño de armas")
    + await once("2.7.54", migrateMagicItems, "objetos mágicos")
    + await once("2.7.55", migrateRecovered, "textos y acciones recuperados")
    + await once("2.7.56", migrateArcanis, "Arcanis, pociones y textos")
    + await once("2.7.57", migrateArcanisActs, "botones de Arcanis y textos")
    + await once("2.8.0", migrateTwoHandedChain, "cadena a dos manos")
    + await once("2.9.1", migrateFirearms, "armas de fuego")
    + await once("2.10.0", migrateMisfires, "fallos y fabricantes")
    + await once("2.11.0", migrateHerbal, "hierbas, drogas y remedios")
    + await once("2.13.0", migrateForgeActs, "acciones de la forja")
    + await once("2.14.0", migrateBows, "arcos y ballestas")
    + await migrateAttackOnlyAmmo().catch(err => { console.warn(`${MODULE_ID} | attackOnlyAmmo`, err); return 0; })
    + await migrateRollModes((e, parent) => !!(e.flags?.[MODULE_ID] || parent?.flags?.[MODULE_ID])).catch(err => { console.warn(`${MODULE_ID} | ventajas`, err); return 0; });
  await notifyUpdate(VERSION, previous);
  await setSetting("migrated", VERSION);
  return n;
}
