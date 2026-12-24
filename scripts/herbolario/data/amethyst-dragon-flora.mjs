/**
 * Plantas y hongos del Capítulo 13 (*Flora, Minerals, & More*, pp. 410–417) de
 * *The Amethyst Dragon's Hoard of Everything*, adaptados al formato profesional de
 * reglas de Hamund (9 biomas válidos de HERB_BIOMES, rareza, precio en po, preparación,
 * cargas, toxicidad con CD) e integrados con Actividades dnd5e 6.1+, Midi-QOL y AC5e.
 */
import { LEGACY_HYA_ID, MODULE_ID } from "../constants.mjs";
import { expCard, expList, expSubhead, rarityPill } from "./item-card.mjs";
import { AMETHYST_FLORA_EN } from "./amethyst-dragon-flora.en.mjs";
import { L, LBL, herbLang, herbName } from "../i18n.mjs";

const ICONS = Object.freeze({
  arctic: "icons/svg/ice-aura.svg",
  barovia: "icons/svg/oak.svg",
  cave: "icons/svg/oak.svg",
  coast: "icons/svg/oak.svg",
  desert: "icons/svg/sun.svg",
  forest: "icons/svg/oak.svg",
  grassland: "icons/svg/oak.svg",
  mountain: "icons/svg/oak.svg",
  swamp: "icons/svg/acid.svg"
});

const FLORA_BIOME_ES = Object.freeze({
  arctic: { es: "Ártico", en: "Arctic" }, cave: { es: "Cuevas", en: "Caves" }, coast: { es: "Costa", en: "Coast" },
  desert: { es: "Desierto", en: "Desert" }, forest: { es: "Bosque / Jungla", en: "Forest / Jungle" },
  grassland: { es: "Pradera", en: "Grassland" }, mountain: { es: "Montaña", en: "Mountain" }, swamp: { es: "Pantano", en: "Swamp" },
  barovia: { es: "Barovia", en: "Barovia" }
});

const TOX_LABELS = Object.freeze({
  ninguna: { es: "Sin toxicidad", en: "No toxicity" },
  baja: { es: "Toxicidad baja", en: "Low toxicity" },
  media: { es: "Toxicidad media", en: "Moderate toxicity" },
  alta: { es: "Toxicidad alta", en: "High toxicity" }
});

const f = (id, name, en, env, rarity, price, prep, summary, extra = {}) => ({
  id,
  name,
  en,
  env,
  rarity,
  price,
  prep,
  summary,
  flavor: extra.flavor ?? "",
  charges: extra.charges ?? null,
  tags: extra.tags ?? [],
  toxicity: extra.toxicity ?? "ninguna",
  toxDC: extra.toxDC ?? null,
  saveDC: extra.saveDC ?? null,
  saveAbility: extra.saveAbility ?? null,
  healFormula: extra.healFormula ?? null,
  source: "ADHoE Ch. 13",
  img: extra.img ?? ICONS[env],
  ...(extra.alcoholLink ? { alcoholLink: extra.alcoholLink } : {}),
  ...(extra.forgeLink ? { forgeLink: extra.forgeLink } : {}),
  ...(extra.intoxLevel ? { intoxLevel: extra.intoxLevel } : {}),
  ...(extra.addictionRisk ? { addictionRisk: extra.addictionRisk } : {}),
  ...(extra.ac5eHint ? { ac5eHint: extra.ac5eHint } : {})
});

export const AMETHYST_FLORA_HERBS = Object.freeze([
  // ── Drogas, Intoxicantes y Bebidas ──
  f("ad_blueYew", "Tejo azul", "Blue Yew", "forest", "rare", 150, true,
    "Sus arilos azul zafiro se infusionan en destilerías de élite para elaborar el licor Zafiriato / Sapphiriate (Alcohol CD 12). Al secarse, su albura grisácea azulada resulta ideal para arcos largos exóticos.",
    {
      flavor: "Un tejo silencioso de madera plateada cuyas bayas tiñen las copas nobles de un azul imposible.",
      tags: ["alcohol", "forge", "wood"],
      toxicity: "baja", toxDC: 10,
      alcoholLink: "ad-alc-sapphiriate", forgeLink: "blue-yew-wood",
      img: "icons/svg/oak.svg"
    }),
  f("ad_iceLandPoppy", "Amapola de tierra helada", "Ice Land Poppy", "arctic", "rare", 45, true,
    "Procesada en botica, su savia produce opio invernal (winter opium): provoca intoxicación y una intensa sensación de frío interno (salv. CON CD 13 o envenenado/intoxicado 1 h).",
    {
      flavor: "Cuatro pétalos rojo sangre abriéndose paso entre cinco meses de nieve perpetua.",
      tags: ["drug", "intoxicating", "cold"], intoxLevel: 1,
      toxicity: "media", toxDC: 13, saveDC: 13, saveAbility: "con",
      ac5eHint: "intoxicated",
      img: "icons/svg/ice-aura.svg"
    }),
  f("ad_darkOpalTea", "Planta de té ópalo oscuro", "Dark Opal Tea Plant", "mountain", "rare", 60, true,
    "Infusión amarga que reduce 1 nivel de cansancio durante 4 h. Consumirla 14 días seguidos genera dependencia (abstinencia >12 h: +1 cansancio; 3 días limpios para curarla).",
    {
      flavor: "El elixir preferido de escribas nocturnos y centinelas desesperados, con un precio silencioso.",
      tags: ["drug", "addiction", "rest"], addictionRisk: "medium",
      toxicity: "media", toxDC: 12,
      img: "icons/svg/poison.svg"
    }),
  f("ad_greenFaerieMushroom", "Hongo hada verde", "Green Faerie Mushroom", "swamp", "rare", 35, true,
    "Hongo mentolado empleado para destilar el veneno green faerie mushroom (salv. CON CD 12): induce intoxicación y alucinaciones similares a la absenta.",
    {
      flavor: "Una esfera verde pálido que huele a menta fresca y promete sueños demasiado vívidos.",
      tags: ["drug", "poison", "intoxicating"], intoxLevel: 1,
      toxicity: "alta", toxDC: 12, saveDC: 12, saveAbility: "con",
      ac5eHint: "poisoned",
      img: "icons/svg/acid.svg"
    }),

  // ── Venenos y Peligros Biológicos ──
  f("ad_skullcapMushroom", "Hongo calavera", "Skullcap Mushroom", "cave", "rare", 40, false,
    "Al ingerirlo crudo, 1 h después exige salv. CON CD 12 (+1 por hongo adicional) o la criatura entra en falsa muerte cataléptica por 8 h+ (termina si se elimina el estado Envenenado). Cocinarlo neutraliza el veneno pero lo vuelve amargo.",
    {
      flavor: "Pálido y engañosamente manso, el favorito de quienes fingen su propio funeral.",
      tags: ["poison", "utility"],
      toxicity: "alta", toxDC: 12, saveDC: 12, saveAbility: "con",
      ac5eHint: "unconscious",
      img: "icons/svg/skull.svg"
    }),
  f("ad_gluttonyTree", "Manzana del árbol de la gula", "Gluttony Tree", "forest", "rare", 50, false,
    "Fruto rubí que encoge al cosecharlo. Exige salv. CON CD 14 o quedar Envenenado y dormido 1d4 h. Una hora después recupera su tamaño real en el estómago infligiendo 3d6 de daño de fuerza por manzana.",
    {
      flavor: "De piel brillante y aroma irresistible; jamás muerdas una sin saber cómo fue arrancada.",
      tags: ["poison", "hazard"],
      toxicity: "alta", toxDC: 14, saveDC: 14, saveAbility: "con",
      ac5eHint: "poisoned",
      img: "icons/svg/poison.svg"
    }),
  f("ad_rubyDropFungus", "Hongo gota rubí", "Ruby Drop Fungus", "cave", "rare", 55, true,
    "Hongo cavernícola cuya destilación produce el extracto tóxico ruby drop (salv. CON CD 14).",
    {
      flavor: "Pequeñas lágrimas carmesíes que brotan en la piedra húmeda donde no llega el sol.",
      tags: ["poison", "alchemy"],
      toxicity: "alta", toxDC: 14, saveDC: 14, saveAbility: "con",
      ac5eHint: "poisoned",
      img: "icons/svg/poison.svg"
    }),
  f("ad_silverDragonLeaf", "Hoja de dragón plateado", "Silver Dragon Leaf Plant", "mountain", "rare", 75, true,
    "Se refina en botica o laboratorio para preparar la tintura pálida (pale tincture, veneno ingestible CD 16).",
    {
      flavor: "Follaje metálico de bordes aserrados que conserva el frío incluso bajo el sol de verano.",
      tags: ["poison", "alchemy"],
      toxicity: "alta", toxDC: 16, saveDC: 16, saveAbility: "con",
      ac5eHint: "poisoned",
      img: "icons/svg/poison.svg"
    }),
  f("ad_silverbiteBriar", "Zarza mordisco de plata", "Silverbite Briar", "barovia", "rare", 25, false,
    "Espinas afiladas que infligen 1d4 perforante por cada 5 pies (salv. DES CD 12) y exigen salv. CON CD 12 para evitar la plaga lunar (moonlight plague).",
    {
      flavor: "Zarzales plateados que brillan bajo la luna y cobran peaje en sangre a los descuidados.",
      tags: ["poison", "disease", "hazard"],
      toxicity: "media", toxDC: 12, saveDC: 12, saveAbility: "con",
      img: "icons/svg/blood.svg"
    }),
  f("ad_silverlungPuffball", "Bejín pulmón de plata", "Silverlung Puffball", "cave", "rare", 45, false,
    "Al perturbarlo libera una nube de esporas de 40 pies capaz de provocar la enfermedad fungal lungrot (salv. CON CD 13 recomendada).",
    {
      flavor: "Si oyes un siseo seco en la oscuridad del túnel, deja de respirar y retrocede.",
      tags: ["disease", "hazard"],
      toxicity: "media", toxDC: 13, saveDC: 13, saveAbility: "con",
      img: "icons/svg/acid.svg"
    }),
  f("ad_winterBerryHolly", "Acebo de bayas invernales", "Winter Berry Holly", "arctic", "common", 2, false,
    "Comer 3 o más bayas provoca, 1 h después, salv. CON CD 12 o quedar Envenenado durante 8 h.",
    {
      flavor: "Bayas rojas que destacan sobre la escarcha como advertencia para el viajero hambriento.",
      tags: ["poison", "travel"],
      toxicity: "baja", toxDC: 12, saveDC: 12, saveAbility: "con",
      ac5eHint: "poisoned",
      img: "icons/svg/poison.svg"
    }),
  f("ad_hellPepper", "Chile del infierno", "Hell Pepper", "desert", "rare", 20, false,
    "Tras 10 min de ingerirlo, exige salv. CON CD 18 o la criatura queda Incapacitada por el dolor durante 5d6 min.",
    {
      flavor: "Dicen que una sola semilla basta para hacer llorar a un diablo barbado.",
      tags: ["poison", "food"],
      toxicity: "alta", toxDC: 18, saveDC: 18, saveAbility: "con",
      ac5eHint: "incapacitated",
      img: "icons/svg/fire.svg"
    }),
  f("ad_bugBeGone", "Ahuyentabichos", "Bug-Be-Gone", "forest", "common", 3, false,
    "Repelente natural de insectos. Si su savia toca la piel desnuda, exige salv. CON CD 13 o provoca 2 h de picazón y desventaja en pruebas de INT/SAB/CAR y concentración.",
    {
      flavor: "Olor penetrante y hojas aceitosas que los mosquitos aborrecen tanto como los exploradores.",
      tags: ["utility", "poison"],
      toxicity: "baja", toxDC: 13, saveDC: 13, saveAbility: "con",
      img: "icons/svg/oak.svg"
    }),

  // ── Alquimia, Curación y Descanso ──
  f("ad_pungentOnion", "Cebolla acre", "Pungent Onion", "grassland", "common", 5, true,
    "Raíz con sabor a cebolla dulce y ajo. Fermentada actúa como catalizador alquímico reduciendo el tiempo de fabricación hasta un 25%.",
    {
      flavor: "Cultivada por agricultores gnomos tanto para guisos aromáticos como para agilizar alambiques.",
      tags: ["alchemy", "food"],
      toxicity: "ninguna",
      img: "icons/svg/oak.svg"
    }),
  f("ad_astralAeonium", "Aeonium astral", "Astral Aeonium", "mountain", "rare", 30, true,
    "Su savia ayuda a regenerar quemaduras: durante un descanso restaura 1d4 PG adicionales perdidos por daño de ácido o fuego.",
    {
      flavor: "Rosetas carnosas salpicadas de motas plateadas que beben del rocío de las cumbres.",
      tags: ["healing", "rest"],
      toxicity: "ninguna", healFormula: "1d4",
      img: "icons/svg/regen.svg"
    }),
  f("ad_umbraleaf", "Hoja umbría", "Umbraleaf", "forest", "rare", 65, true,
    "Preparada en pasta curativa, restaura 4d4+4 PG perdidos por daño de fuego o radiante (la hoja fresca dura 8 h; el gel preparado, 4 h).",
    {
      flavor: "Fría al tacto incluso junto a una hoguera, venerada por herbolarios de zonas lúgubres.",
      tags: ["healing", "alchemy"],
      toxicity: "ninguna", healFormula: "4d4 + 4",
      img: "icons/svg/regen.svg"
    }),
  f("ad_forgetMeNot", "Nomeolvides arcana", "Forget-Me-Not", "grassland", "common", 8, true,
    "Tomada en infusión otorga ventaja durante 1 h en pruebas de Historia y en tiradas de salvación contra magia que altere la memoria.",
    {
      flavor: "Flores diminutas de un azul intenso cuyos pétalos parecen brillar cuando se evocan recuerdos antiguos.",
      tags: ["utility", "tea"],
      toxicity: "ninguna",
      img: "icons/svg/aura.svg"
    }),
  f("ad_musepillowMoss", "Musgo almohada de musas", "Musepillow Moss", "forest", "rare", 25, false,
    "Completar un descanso largo a 5 pies o menos otorga +1d6 a pruebas artísticas durante 24 h. El musgo muere 2 h después de cosecharse.",
    {
      flavor: "Un tapiz mullido de verdes, rojos y dorados que regala sueños imposibles de olvidar.",
      tags: ["rest", "utility"],
      toxicity: "ninguna",
      img: "icons/svg/sun.svg"
    }),
  f("ad_verdantFloss", "Seda verdosa", "Verdant Floss", "swamp", "common", 10, true,
    "Durante un descanso completo restaura +1d4 PG y otorga ventaja en la siguiente tirada de salvación de Sabiduría.",
    {
      flavor: "Hebras sedosas y húmedas que los druidas trenzan en cataplasmas de recuperación.",
      tags: ["healing", "rest"],
      toxicity: "ninguna", healFormula: "1d4",
      img: "icons/svg/regen.svg"
    }),
  f("ad_demonberryVine", "Vid de baya demoníaca", "Demonberry Vine", "desert", "rare", 90, false,
    "Durante 24 h elimina hambre y sed, otorga resistencia a fuego y veneno, y visión en la oscuridad de 60 pies. Inconveniente: los infernales a 10 millas perciben tu presencia.",
    {
      flavor: "Bayas oscuras y tibias al tacto que alimentan el cuerpo y llaman la atención del abismo.",
      tags: ["defense", "travel", "hazard"],
      toxicity: "media", toxDC: 13,
      img: "icons/svg/fire.svg"
    }),

  // ── Utilidad, Raciones y Medicina ──
  f("ad_amberCornelian", "Cornalina ámbar", "Amber Cornelian", "grassland", "common", 2, false,
    "Arbusto de frutos amarillos translúcidos. Un puñado equivale a 1 día completo de raciones.",
    {
      flavor: "Un desayuno dorado y dulce que el caminante previsor nunca deja atrás.",
      tags: ["food", "travel"],
      toxicity: "ninguna",
      img: "icons/svg/sun.svg"
    }),
  f("ad_blueconeMushroom", "Hongo cono azul", "Bluecone Mushroom", "forest", "common", 1, false,
    "Al aplastar su sombrero emite una tenue luz azul durante 1d4 horas.",
    {
      flavor: "Pequeñas linternas naturales brotando de troncos caídos tras la lluvia.",
      charges: "1", tags: ["utility", "light"],
      toxicity: "ninguna",
      img: "icons/svg/light.svg"
    }),
  f("ad_greystonePuffball", "Bejín de piedra gris", "Greystone Puffball", "cave", "common", 1, false,
    "Al perturbarlo expulsa una nube de esporas inofensivas (útil como señal visual o distracción).",
    {
      flavor: "El susto clásico de todo novato que baja a una cueva sin antorcha.",
      tags: ["utility"],
      toxicity: "ninguna",
      img: "icons/svg/oak.svg"
    }),
  f("ad_odoIlu", "Odo Ilu", "Odo Ilu", "swamp", "common", 5, true,
    "Planta medicinal de efecto emético inmediato; útil para purgar venenos o sustancias ingeridas antes de que surtan efecto completo.",
    {
      flavor: "De sabor espantoso y acción implacable: ningún boticario la usa por placer, pero salva vidas.",
      tags: ["healing", "medicine"],
      toxicity: "baja", toxDC: 9,
      img: "icons/svg/heal.svg"
    })
]);

export const AMETHYST_FLORA_BY_ID = Object.freeze(
  Object.fromEntries(AMETHYST_FLORA_HERBS.map((herb) => [herb.id, herb]))
);

const SPEND = Object.freeze({ targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true });

function buildFloraActivities(h) {
  const activities = {};
  if (h.saveDC && h.saveAbility) {
    activities.adFloraSave00001 = {
      _id: "adFloraSave00001",
      type: "save",
      name: L({ es: `Usar ${h.name} (Salv. ${h.saveAbility.toUpperCase()} CD ${h.saveDC})`, en: `Use ${herbName(h)} (${h.saveAbility[0].toUpperCase()}${h.saveAbility.slice(1)} save DC ${h.saveDC})` }),
      activation: { type: "action", value: 1 },
      consumption: structuredClone(SPEND),
      save: {
        ability: [h.saveAbility],
        dc: { calculation: "", formula: String(h.saveDC) }
      },
      damage: { onSave: "none", parts: [] },
      flags: {
        "midi-qol": { autoTarget: "target", rollAttackPerTarget: "never" }
      }
    };
  } else if (h.healFormula) {
    activities.adFloraHeal00001 = {
      _id: "adFloraHeal00001",
      type: "heal",
      name: L({ es: `Aplicar ${h.name} (${h.healFormula})`, en: `Apply ${herbName(h)} (${h.healFormula})` }),
      activation: { type: "minute", value: 1 },
      consumption: structuredClone(SPEND),
      healing: {
        number: null,
        denomination: null,
        bonus: "",
        custom: { enabled: true, formula: h.healFormula },
        types: ["healing"]
      }
    };
  } else {
    activities.adFloraUse000001 = {
      _id: "adFloraUse000001",
      type: "utility",
      name: L({ es: `Usar ${h.name}`, en: `Use ${herbName(h)}` }),
      activation: { type: "action", value: 1 },
      consumption: structuredClone(SPEND)
    };
  }
  return activities;
}

export function adFloraItemData(id, qty = 1) {
  const h = AMETHYST_FLORA_BY_ID[id];
  if (!h) return null;
  const q = Math.max(1, Number(qty) || 1);
  const en = herbLang() === "en" ? (AMETHYST_FLORA_EN[id] ?? {}) : {};
  const toxText = h.toxDC ? `${L(TOX_LABELS[h.toxicity])} (${L({ es: "CON CD", en: "Con DC" })} ${h.toxDC})` : L(TOX_LABELS[h.toxicity]);
  const biome = L(FLORA_BIOME_ES[h.env]) ?? h.env;
  const isFungus = /hongo|seta|mushroom|fung/i.test(`${h.name} ${h.en}`);
  // expCard recibe un objeto (pills, lead, body, rule, warn, source); antes se llamaba con argumentos sueltos y la
  // tarjeta salía vacía.
  const desc = expCard({
    pills: [
      { text: L(isFungus ? { es: "Hongo", en: "Fungus" } : { es: "Planta", en: "Plant" }), kind: "type", icon: isFungus ? "fa-solid fa-disease" : "fa-solid fa-seedling" },
      rarityPill(h.rarity),
      { text: biome, kind: "biome", icon: "fa-solid fa-map-pin" }
    ],
    lead: herbLang() === "en" ? "" : h.en,
    body: [
      (en.flavor ?? h.flavor) ? `<p class="exp-flavor"><em>${en.flavor ?? h.flavor}</em></p>` : "",
      `<p>${en.summary ?? h.summary}</p>`,
      expSubhead(L({ es: "Datos de campo", en: "Field notes" })),
      expList([
        `<strong>${L({ es: "Bioma", en: "Biome" })}:</strong> ${biome}`,
        `<strong>${L(LBL.preparation)}:</strong> ${h.prep ? L({ es: "Sí (botica o alquimia)", en: "Yes (apothecary or alchemy)" }) : L({ es: "No, se usa directamente", en: "No, it is used as is" })}`,
        h.charges ? `<strong>${L({ es: "Cargas", en: "Charges" })}:</strong> ${h.charges}` : "",
        h.alcoholLink ? `<strong>${L({ es: "Licor", en: "Liquor" })}:</strong> ${en.alcoholLink ?? h.alcoholLink}` : "",
        h.forgeLink ? `<strong>${L({ es: "Forja", en: "Forge" })}:</strong> ${en.forgeLink ?? h.forgeLink}` : ""
      ])
    ].join(""),
    warn: h.toxicity && h.toxicity !== "ninguna" ? `<strong>${toxText}</strong>` : "",
    source: L({ es: "The Amethyst Dragon's Hoard of Everything, Cap. 13 · Hamund", en: "The Amethyst Dragon's Hoard of Everything, Ch. 13 · Hamund" })
  });
  const flags = {
    hamundHerb: h.id,
    env: h.env,
    rarity: h.rarity,
    toxicity: h.toxicity,
    toxDC: h.toxDC,
    tags: [...(h.tags || [])],
    source: h.source,
    ...(h.alcoholLink ? { alcoholLink: h.alcoholLink } : {}),
    ...(h.forgeLink ? { forgeLink: h.forgeLink } : {})
  };
  const ac5eFlags = h.ac5eHint
    ? {
        "automated-conditions-5e": { riderStatuses: [h.ac5eHint] },
        ac5e: { riderStatuses: [h.ac5eHint] }
      }
    : {};
  return {
    name: herbName(h),
    type: "consumable",
    img: h.img || ICONS[h.env] || "icons/svg/oak.svg",
    system: {
      description: { value: desc },
      quantity: q,
      weight: { value: 0.25, units: "lb" },
      price: { value: h.price, denomination: "gp" },
      rarity: h.rarity === "rare" ? "rare" : "common",
      type: { value: "potion", subtype: "" },
      uses: { max: "1", spent: 0, autoDestroy: true, recovery: [] },
      activities: buildFloraActivities(h)
    },
    flags: {
      [MODULE_ID]: flags,
      [LEGACY_HYA_ID]: flags,
      "midi-qol": {
        useCondition: "true",
        effectActivation: Boolean(h.ac5eHint)
      },
      ...ac5eFlags
    }
  };
}
