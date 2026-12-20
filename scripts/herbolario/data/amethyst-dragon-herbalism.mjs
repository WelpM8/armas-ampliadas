/**
 * Amethyst Dragon — Herboristería, Alquimia de taller, Alcohol y Toxicidad para Herbolario y Alquimia
 * Total: 81 ítems (conviven con todas las plantas de Hamund, Herbal Medicine y Medica Plantarum).
 */
import { expCard, rarityPill } from "./item-card.mjs";
import { AD_HERB_EN } from "./amethyst-dragon-herbalism.en.mjs";
import { L, herbLang, herbName } from "../i18n.mjs";

const makeId = (seed) => {
  let h1 = 0xdeadbeef ^ seed.length, h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const hex = (n) => (n >>> 0).toString(16).padStart(8, "0");
  return (hex(h1) + hex(h2)).slice(0, 16);
};

export const AD_HERB_ITEMS = Object.freeze([
  {
    "id": "ad-alchemist-kit",
    "name": "Suministros de alquimista (AD)",
    "en": "Alchemist's Supplies (AD)",
    "cost": 25,
    "weight": 6,
    "kind": "tool",
    "subtype": "art",
    "rarity": "common",
    "img": "icons/tools/alchemy/alembic-glass-blue.webp",
    "desc": "Juego portátil de frascos, pipetas y quemador para preparar fórmulas sencillas en ruta."
  },
  {
    "id": "ad-lab-common",
    "name": "Laboratorio alquímico (Común)",
    "en": "Alchemical Laboratory (Common)",
    "cost": 150,
    "weight": 40,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/tools/alchemy/mortar-pestle-stone.webp",
    "desc": "Mesa de trabajo básica equipada para destilaciones y consumibles alquímicos comunes."
  },
  {
    "id": "ad-lab-uncommon",
    "name": "Laboratorio alquímico (Poco común)",
    "en": "Alchemical Laboratory (Uncommon)",
    "cost": 500,
    "weight": 60,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "uncommon",
    "img": "icons/tools/alchemy/alembic-glass-green.webp",
    "desc": "Instalación con serpentines de cobre y cristalería calibrada para fórmulas poco comunes."
  },
  {
    "id": "ad-lab-rare",
    "name": "Laboratorio alquímico (Raro)",
    "en": "Alchemical Laboratory (Rare)",
    "cost": 2000,
    "weight": 80,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "rare",
    "img": "icons/tools/alchemy/alembic-glass-purple.webp",
    "desc": "Estación de precisión con hornos regulables para alquimia avanzada y compuestos volátiles."
  },
  {
    "id": "ad-lab-very-rare",
    "name": "Laboratorio alquímico (Muy raro)",
    "en": "Alchemical Laboratory (Very Rare)",
    "cost": 8000,
    "weight": 100,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "veryRare",
    "img": "icons/tools/alchemy/alembic-glass-red.webp",
    "desc": "Laboratorio magistral con cámaras selladas y catalizadores exóticos para reactivos muy raros."
  },
  {
    "id": "ad-lab-legendary",
    "name": "Laboratorio alquímico (Legendario)",
    "en": "Alchemical Laboratory (Legendary)",
    "cost": 30000,
    "weight": 120,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "legendary",
    "img": "icons/tools/alchemy/alembic-glass-gold.webp",
    "desc": "Complejo alquímico digno de archimagos, capaz de sintetizar sustancias legendarias y transmutaciones."
  },
  {
    "id": "ad-alchemist-supplies-pack",
    "name": "Surtido de reactivos alquímicos (AD)",
    "en": "Alchemist's Supplies Pack (AD)",
    "cost": 50,
    "weight": 8,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/containers/bags/pouch-leather-brown-green.webp",
    "desc": "Reservas de ácidos suaves, sales, disolventes y frascos suficientes para abastecer varias elaboraciones."
  },
  {
    "id": "ad-berserker-juice",
    "name": "Jugo de berserker",
    "en": "Berserker Juice",
    "cost": 75,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/bottle-round-corked-red.webp",
    "desc": "Tónico amargo: durante 1 minuto otorga +2 a tiradas de daño cuerpo a cuerpo y desventaja en pruebas de Inteligencia."
  },
  {
    "id": "ad-blue-life-elixir",
    "name": "Elixir azul de vida",
    "en": "Blue Life Elixir",
    "cost": 100,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/bottle-round-corked-blue.webp",
    "desc": "Brebaje azulado que restaura 2d6 + 2 puntos de golpe y alivia un efecto menor de cansancio físico."
  },
  {
    "id": "ad-buttery-lure",
    "name": "Cebo mantecoso",
    "en": "Buttery Lure",
    "cost": 15,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/consumables/food/butter-block-yellow.webp",
    "desc": "Ungüento de aroma intenso que atrae bestias hambrientas desde 100 pies y distrae olfatos agudos."
  },
  {
    "id": "ad-cooked-rust-saliva",
    "name": "Saliva cocida de monstruo óxido",
    "en": "Cooked Rust Monster Saliva",
    "cost": 120,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "rare",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "Ácido espeso que corroe cerraduras, bisagras y metal no mágico (inflige 3d6 de daño a objetos metálicos)."
  },
  {
    "id": "ad-superior-ink",
    "name": "Tinta superior",
    "en": "Superior Ink",
    "cost": 25,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/sundries/writing/inkwell-black.webp",
    "desc": "Tinta alquímica resistente al agua y al paso del tiempo; otorga +1 en pruebas de caligrafía y pergaminos."
  },
  {
    "id": "ad-jolt-juice",
    "name": "Jugo chispeante",
    "en": "Jolt Juice",
    "cost": 40,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/bottle-round-corked-cyan.webp",
    "desc": "Estimulante eléctrico: +10 pies de velocidad y ventaja en Iniciativa durante 10 minutos."
  },
  {
    "id": "ad-luminous-ink",
    "name": "Tinta luminosa",
    "en": "Luminous Ink",
    "cost": 30,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/sundries/writing/inkwell-blue.webp",
    "desc": "Tinta que brilla suavemente en la oscuridad (luz tenue en 5 pies), muy usada por cartógrafos subterráneos."
  },
  {
    "id": "ad-water-bead",
    "name": "Cuenta de agua",
    "en": "Water Bead",
    "cost": 15,
    "weight": 0.1,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/commodities/gems/pearl-white.webp",
    "desc": "Pequeña cápsula que al romperse genera 2 galones de agua pura, perfecta para apagar llamas o sobrevivir en desiertos."
  },
  {
    "id": "ad-distillation-setup",
    "name": "Equipo de destilación",
    "en": "Distillation Setup",
    "cost": 120,
    "weight": 35,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/tools/alchemy/alembic-glass-orange.webp",
    "desc": "Alambique completo de cobre y vidrio para destilar licores fuertes y alcohol de limpieza."
  },
  {
    "id": "ad-fermentation-setup",
    "name": "Equipo de fermentación",
    "en": "Fermentation Setup",
    "cost": 60,
    "weight": 40,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/containers/barrels/barrel-wooden-brown.webp",
    "desc": "Barricas, cierres hidráulicos y prensas diseñadas para elaborar cerveza, vino, hidromiel y sidra."
  },
  {
    "id": "ad-alc-ale",
    "name": "Cerveza rubia (AD)",
    "en": "Ale (AD)",
    "cost": 0.2,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-beer-yellow.webp",
    "desc": "Alcohol CD 10. Cerveza cotidiana de taberna, nutritiva y refrescante.",
    "alcoholDC": 10,
    "toxicity": "baja"
  },
  {
    "id": "ad-alc-blackroot-ale",
    "name": "Cerveza de raíz negra",
    "en": "Blackroot Ale",
    "cost": 1,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-beer-dark.webp",
    "desc": "Alcohol CD 13. Cerveza oscura y terrosa apreciada por enanos y mineros.",
    "alcoholDC": 13,
    "toxicity": "media"
  },
  {
    "id": "ad-alc-brandy",
    "name": "Brandy (AD)",
    "en": "Brandy (AD)",
    "cost": 3,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 14. Destilado cálido de fruta madura, habitual en sobremesas.",
    "alcoholDC": 14,
    "toxicity": "media"
  },
  {
    "id": "ad-alc-chicha",
    "name": "Chicha",
    "en": "Chicha",
    "cost": 0.5,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/cup-wooden-brown.webp",
    "desc": "Alcohol CD 10. Bebida fermentada de maíz dulce y especias ligeras.",
    "alcoholDC": 10,
    "toxicity": "baja"
  },
  {
    "id": "ad-alc-cider",
    "name": "Sidra (AD)",
    "en": "Cider (AD)",
    "cost": 0.3,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-beer-amber.webp",
    "desc": "Alcohol CD 10. Sidra fresca de manzana fermentada, dulce y burbujeante.",
    "alcoholDC": 10,
    "toxicity": "baja"
  },
  {
    "id": "ad-alc-cleaning",
    "name": "Alcohol de limpieza",
    "en": "Cleaning Alcohol",
    "cost": 2,
    "weight": 1,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "No potable (CD 16). Solvente fuerte ideal para desengrasar equipo o encender lámparas.",
    "alcoholDC": 16,
    "toxicity": "alta"
  },
  {
    "id": "ad-alc-disinfectant",
    "name": "Alcohol desinfectante",
    "en": "Disinfectant Alcohol",
    "cost": 5,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "Uso médico: desinfecta heridas otorgando +2 en pruebas de Medicina para estabilizar o prevenir infección."
  },
  {
    "id": "ad-alc-gnomish-tonic",
    "name": "Tónico gnómico de seta",
    "en": "Gnomish Toadstool Tonic",
    "cost": 12,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 15. Licor burbujeante de hongos dulces que provoca breves risas e ilusiones de color.",
    "alcoholDC": 15,
    "toxicity": "alta"
  },
  {
    "id": "ad-alc-grog",
    "name": "Grog",
    "en": "Grog",
    "cost": 0.2,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-wooden-brown.webp",
    "desc": "Alcohol CD 11. Ron rebajado con agua y lima, clásico de marineros.",
    "alcoholDC": 11,
    "toxicity": "baja"
  },
  {
    "id": "ad-alc-halfling-bourbon",
    "name": "Bourbon ámbar mediano",
    "en": "Halfling Amber Bourbon",
    "cost": 6,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 14. Destilado suave y acaramelado envejecido en barricas tostadas.",
    "alcoholDC": 14,
    "toxicity": "media"
  },
  {
    "id": "ad-alc-kasani-sake",
    "name": "Sake de Kasani",
    "en": "Kasani Sake",
    "cost": 4,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/bottle-ceramic-white.webp",
    "desc": "Alcohol CD 12. Licor claro de arroz fermentado, servido tibio o frío.",
    "alcoholDC": 12,
    "toxicity": "media"
  },
  {
    "id": "ad-alc-kumis",
    "name": "Kumis (AD)",
    "en": "Kumis",
    "cost": 0.5,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/cup-ceramic-white.webp",
    "desc": "Alcohol CD 10. Leche fermentada de las estepas, ligeramente ácida.",
    "alcoholDC": 10,
    "toxicity": "baja"
  },
  {
    "id": "ad-alc-mead",
    "name": "Hidromiel (AD)",
    "en": "Mead (AD)",
    "cost": 0.5,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-gold-honey.webp",
    "desc": "Alcohol CD 11. Vino de miel dorada y flores silvestres.",
    "alcoholDC": 11,
    "toxicity": "baja"
  },
  {
    "id": "ad-alc-moonshine",
    "name": "Aguardiente clandestino",
    "en": "Moonshine",
    "cost": 1,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 16. Destilado casero de pureza dudosa pero golpe demoledor.",
    "alcoholDC": 16,
    "toxicity": "alta"
  },
  {
    "id": "ad-alc-orcish-rotgut",
    "name": "Matarratas orco",
    "en": "Orcish Rotgut",
    "cost": 2,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 17. Brebaje abrasivo capaz de arrancar óxido; solo apto para estómagos de hierro.",
    "alcoholDC": 17,
    "toxicity": "alta"
  },
  {
    "id": "ad-alc-rum",
    "name": "Ron (AD)",
    "en": "Rum (AD)",
    "cost": 2,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 13. Ron especiado de caña de azúcar.",
    "alcoholDC": 13,
    "toxicity": "media"
  },
  {
    "id": "ad-alc-sapphiriate",
    "name": "Zafiriato",
    "en": "Sapphiriate",
    "cost": 25,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "rare",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 14. Licor azul zafiro de destilerías refinadas con notas de baya helada.",
    "alcoholDC": 14,
    "toxicity": "media"
  },
  {
    "id": "ad-alc-shadowkarst-vodka",
    "name": "Vodka de Karst sombrío",
    "en": "Shadowkarst Vodka",
    "cost": 10,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 16. Destilado cristalino y gélido de la Infraoscuridad.",
    "alcoholDC": 16,
    "toxicity": "alta"
  },
  {
    "id": "ad-alc-small-beer",
    "name": "Cerveza floja",
    "en": "Small Beer",
    "cost": 0.1,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-beer-light.webp",
    "desc": "Alcohol CD 8. Cerveza muy suave consumida a diario en lugar de agua insegura.",
    "alcoholDC": 8,
    "toxicity": "baja"
  },
  {
    "id": "ad-alc-sylvan-wine",
    "name": "Vino silvano de bayas de cristal",
    "en": "Sylvan Crystal Berry Wine",
    "cost": 30,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "rare",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 13. Vino élfico chispeante que deja un regusto floral durante horas.",
    "alcoholDC": 13,
    "toxicity": "media"
  },
  {
    "id": "ad-alc-whisky",
    "name": "Whisky (AD)",
    "en": "Whisky (AD)",
    "cost": 4,
    "weight": 1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Alcohol CD 14. Aguardiente de cereal ahumado y envejecido.",
    "alcoholDC": 14,
    "toxicity": "media"
  },
  {
    "id": "ad-alc-wine-common",
    "name": "Vino común (AD)",
    "en": "Wine, Common (AD)",
    "cost": 0.2,
    "weight": 1.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/bottle-wine-red.webp",
    "desc": "Alcohol CD 11. Vino tinto o blanco de mesa.",
    "alcoholDC": 11,
    "toxicity": "baja"
  },
  {
    "id": "ad-alc-wine-fine",
    "name": "Vino fino (AD)",
    "en": "Wine, Fine (AD)",
    "cost": 10,
    "weight": 1.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/drinks/bottle-wine-purple.webp",
    "desc": "Alcohol CD 12. Cosecha selecta digna de banquetes nobles.",
    "alcoholDC": 12,
    "toxicity": "media"
  },
  {
    "id": "ad-herbalist-kit",
    "name": "Útiles de herborista (AD)",
    "en": "Herbalism Kit (AD)",
    "cost": 10,
    "weight": 4,
    "kind": "tool",
    "subtype": "art",
    "rarity": "common",
    "img": "icons/tools/herbalism/herbs-pouch-green.webp",
    "desc": "Bolsa con tijeras, frascos, mortero pequeño y vendajes para recolectar y preparar remedios."
  },
  {
    "id": "ad-apothecary-common",
    "name": "Botica (Común)",
    "en": "Apothecary Setup (Common)",
    "cost": 120,
    "weight": 35,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/magic/life/heart-cross-green.webp",
    "desc": "Estantería básica de secado e infusiones para remedios comunes."
  },
  {
    "id": "ad-apothecary-uncommon",
    "name": "Botica (Poco común)",
    "en": "Apothecary Setup (Uncommon)",
    "cost": 400,
    "weight": 50,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "uncommon",
    "img": "icons/magic/life/heart-cross-green.webp",
    "desc": "Botica equipada con destiladores suaves y frascos herméticos."
  },
  {
    "id": "ad-apothecary-rare",
    "name": "Botica (Rara)",
    "en": "Apothecary Setup (Rare)",
    "cost": 1500,
    "weight": 70,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "rare",
    "img": "icons/magic/life/heart-cross-green.webp",
    "desc": "Taller botánico avanzado con control de humedad para extractos raros."
  },
  {
    "id": "ad-apothecary-very-rare",
    "name": "Botica (Muy rara)",
    "en": "Apothecary Setup (Very Rare)",
    "cost": 6000,
    "weight": 90,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "veryRare",
    "img": "icons/magic/life/heart-cross-green.webp",
    "desc": "Botica magistral con cámaras de conservación para flora exótica."
  },
  {
    "id": "ad-apothecary-legendary",
    "name": "Botica (Legendaria)",
    "en": "Apothecary Setup (Legendary)",
    "cost": 25000,
    "weight": 110,
    "kind": "equipment",
    "subtype": "trinket",
    "rarity": "legendary",
    "img": "icons/magic/holy/prayer-hands-glowing-yellow.webp",
    "desc": "Conservatorio botánico de élite para elixires y panaceas legendarias."
  },
  {
    "id": "ad-herb-antitoxin",
    "name": "Antitoxina (AD)",
    "en": "Antitoxin (AD)",
    "cost": 50,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/magic/life/heart-cross-green.webp",
    "desc": "Ventaja en salvaciones contra veneno durante 1 hora."
  },
  {
    "id": "ad-herb-awakening-bundle",
    "name": "Manojo del despertar",
    "en": "Awakening Bundle",
    "cost": 15,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/consumables/plants/herb-bundle-yellow.webp",
    "desc": "Hierbas aromáticas que despiertan al instante a un objetivo dormido de forma natural."
  },
  {
    "id": "ad-herb-bloodlust-mist",
    "name": "Bruma sedienta de sangre",
    "en": "Bloodlust Mist",
    "cost": 60,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "Niebla rojiza en 10 pies que exalta los ánimos (+1 al daño cuerpo a cuerpo, -1 CA por 1 minuto)."
  },
  {
    "id": "ad-herb-burn-salve",
    "name": "Ungüento contra quemaduras",
    "en": "Burn Salve",
    "cost": 20,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/potions/salve-jar-orange.webp",
    "desc": "Calma quemaduras y restaura 1d4 + 1 puntos de golpe tras daño por fuego."
  },
  {
    "id": "ad-herb-castar-remedy",
    "name": "Remedio de baya Castar",
    "en": "Castar Barry Remedy",
    "cost": 30,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/plants/berries-red.webp",
    "desc": "Alivia fiebres y otorga ventaja contra enfermedades comunes durante 24 horas."
  },
  {
    "id": "ad-herb-cheese-burn",
    "name": "Queso protector contra el fuego",
    "en": "Cheese of Burning Protection",
    "cost": 40,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/food/cheese-wheel-orange.webp",
    "desc": "Reduce en 3 el daño por fuego recibido durante 10 minutos tras comerlo."
  },
  {
    "id": "ad-herb-coughstop",
    "name": "Decocción antitusiva",
    "en": "Coughstop Decoction",
    "cost": 10,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Detiene la tos e irritación de garganta durante 8 horas (útil para el sigilo)."
  },
  {
    "id": "ad-herb-courage-extract",
    "name": "Extracto de valor",
    "en": "Courage Extract",
    "cost": 45,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "Otorga ventaja en salvaciones contra el estado asustado durante 1 hora."
  },
  {
    "id": "ad-herb-enlightenment-drops",
    "name": "Gotas de iluminación",
    "en": "Drops of Enlightenment",
    "cost": 75,
    "weight": 0.1,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "rare",
    "img": "icons/consumables/potions/dropper-blue.webp",
    "desc": "Agudizan la mente: +2 en pruebas de Investigación o Perspicacia durante 10 minutos."
  },
  {
    "id": "ad-herb-expulsion-drops",
    "name": "Gotas de expulsión",
    "en": "Expulsion Drops",
    "cost": 25,
    "weight": 0.1,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/potions/dropper-green.webp",
    "desc": "Fuerza una nueva salvación con ventaja contra venenos ingeridos."
  },
  {
    "id": "ad-herb-eyebright",
    "name": "Pomada de eufrasia",
    "en": "Eyebright Ointment",
    "cost": 35,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "uncommon",
    "img": "icons/magic/water/snowflake-ice-blue.webp",
    "desc": "Alivia la vista cansada y da ventaja en salvaciones contra ceguera durante 1 hora."
  },
  {
    "id": "ad-herb-fortifying-powder",
    "name": "Polvo fortificante",
    "en": "Fortifying Powder",
    "cost": 30,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/consumables/plants/powder-pouch-tan.webp",
    "desc": "Mezclado en agua otorga 1d6 puntos de golpe temporales durante 1 hora."
  },
  {
    "id": "ad-herb-garlic-oil",
    "name": "Aceite de esencia de ajo",
    "en": "Garlic Essence Oil",
    "cost": 15,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "Repele insectos y vampiros menores; su olor es penetrante."
  },
  {
    "id": "ad-herb-glow-dust",
    "name": "Polvo luminiscente (AD)",
    "en": "Glow Dust (AD)",
    "cost": 20,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/consumables/plants/powder-pouch-yellow.webp",
    "desc": "Espolvoreado sobre una criatura u objeto emite luz tenue en 5 pies durante 10 minutos."
  },
  {
    "id": "ad-herb-hungers-bane",
    "name": "Azote del hambre",
    "en": "Hunger's Bane",
    "cost": 15,
    "weight": 0.1,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/svg/mystery-man.svg",
    "desc": "Una sola raíz sustituye por completo la comida necesaria para un día."
  },
  {
    "id": "ad-herb-iron-lung",
    "name": "Manojo pulmón de hierro",
    "en": "Iron Lung Bundle",
    "cost": 35,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "uncommon",
    "img": "icons/consumables/plants/herb-bundle-blue.webp",
    "desc": "Permite aguantar la respiración el doble de tiempo y da ventaja contra gases irritantes por 1 hora."
  },
  {
    "id": "ad-herb-jade-pillow-tea",
    "name": "Té almohada de jade",
    "en": "Jade Pillow Tea",
    "cost": 12,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/cup-tea-green.webp",
    "desc": "Infusión calmante que favorece el descanso profundo y alivia pesadillas leves."
  },
  {
    "id": "ad-herb-loaf-in-mug",
    "name": "Pan en taza",
    "en": "Loaf in a Mug",
    "cost": 5,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-brown.webp",
    "desc": "Pasta herbal caliente y nutritiva para campamentos fríos."
  },
  {
    "id": "ad-herb-love-potion",
    "name": "Poción de amor (AD)",
    "en": "Love Potion (AD)",
    "cost": 90,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/bottle-heart-pink.webp",
    "desc": "Hechiza ligeramente durante 1 hora (Sabiduría CD 12 niega el efecto)."
  },
  {
    "id": "ad-herb-luminous-paste",
    "name": "Pasta luminosa",
    "en": "Luminous Paste",
    "cost": 20,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "common",
    "img": "icons/consumables/potions/salve-jar-yellow.webp",
    "desc": "Se aplica en paredes o equipo para marcar rutas subterráneas durante 4 horas."
  },
  {
    "id": "ad-herb-meat-juice",
    "name": "Jugo de carne",
    "en": "Meat Juice",
    "cost": 8,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Concentrado proteico salado ideal para recuperarse tras largas marchas."
  },
  {
    "id": "ad-herb-mindcleansing",
    "name": "Extracto purificador de mente",
    "en": "Mindcleansing Extract",
    "cost": 55,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "Otorga ventaja para repetir una salvación contra hechizo o confusión leve."
  },
  {
    "id": "ad-herb-moonlight-cheese",
    "name": "Queso de luz de luna",
    "en": "Moonlight Cheese",
    "cost": 45,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "uncommon",
    "img": "icons/consumables/food/cheese-wheel-white.webp",
    "desc": "Su consumo confiere visión en la penumbra ligera durante 30 minutos."
  },
  {
    "id": "ad-herb-poison-smoke",
    "name": "Humo venenoso",
    "en": "Poison Smoke",
    "cost": 50,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "uncommon",
    "img": "icons/magic/life/heart-cross-green.webp",
    "desc": "Nube tóxica de 10 pies (Constitución CD 12 o 1d6 veneno y tos)."
  },
  {
    "id": "ad-herb-puzzler-powder",
    "name": "Polvo desconcertante",
    "en": "Puzzler Powder",
    "cost": 30,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "uncommon",
    "img": "icons/consumables/plants/powder-pouch-purple.webp",
    "desc": "Irrita nariz y ojos en 5 pies (Constitución CD 11 o desventaja en Percepción 1 turno)."
  },
  {
    "id": "ad-herb-sea-leg-rum",
    "name": "Ron mareo de Sam el Patafirme",
    "en": "Sea Leg Sam's OK Rum",
    "cost": 15,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-bottle-corked-red.webp",
    "desc": "Quita el mareo en barco y da ventaja contra náuseas durante 4 horas."
  },
  {
    "id": "ad-herb-snakeroot",
    "name": "Cataplasma de raíz de serpiente",
    "en": "Snakeroot Poultice",
    "cost": 25,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/plants/herb-poultice-green.webp",
    "desc": "Aplicada en una mordedura venenosa otorga ventaja en la siguiente salvación contra ese veneno."
  },
  {
    "id": "ad-herb-softscale-lotion",
    "name": "Loción de escama suave",
    "en": "Softscale Lotion",
    "cost": 18,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/potions/salve-jar-green.webp",
    "desc": "Hidrata piel, escamas y cuero contra climas extremadamente secos."
  },
  {
    "id": "ad-herb-soothing-balm",
    "name": "Bálsamo calmante",
    "en": "Soothing Balm",
    "cost": 20,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/magic/water/snowflake-ice-blue.webp",
    "desc": "Alivia escozores, rozaduras y recupera 1d4 PG tras un descanso corto."
  },
  {
    "id": "ad-herb-soothing-mist",
    "name": "Bruma calmante",
    "en": "Soothing Mist",
    "cost": 30,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/potions/bottle-spray-blue.webp",
    "desc": "Vapor herbal que calma a bestias nerviosas y reduce la tensión emocional."
  },
  {
    "id": "ad-herb-soothing-tea",
    "name": "Té calmante",
    "en": "Soothing Tea",
    "cost": 5,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/cup-tea-green.webp",
    "desc": "Bebida tibia que alivia dolores de cabeza y fatiga leve."
  },
  {
    "id": "ad-herb-thrice-mulled-cider",
    "name": "Sidra tres veces especiada",
    "en": "Thrice-Mulled Cider",
    "cost": 10,
    "weight": 0.5,
    "kind": "consumable",
    "subtype": "food",
    "rarity": "common",
    "img": "icons/consumables/drinks/mug-amber-spice.webp",
    "desc": "Calienta el cuerpo y protege contra tiritonas durante 2 horas en climas fríos."
  },
  {
    "id": "ad-herb-pure-stomach",
    "name": "Tintura del estómago puro",
    "en": "Tincture of the Pure Stomach",
    "cost": 25,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "common",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "Neutraliza comida o agua ligeramente en mal estado antes de enfermar."
  },
  {
    "id": "ad-herb-wakefulness",
    "name": "Tintura de vigilia",
    "en": "Tincture of Wakefulness",
    "cost": 35,
    "weight": 0.2,
    "kind": "consumable",
    "subtype": "potion",
    "rarity": "uncommon",
    "img": "icons/consumables/potions/potion-flask-corked-orange.webp",
    "desc": "Mantiene despierto 8 horas ignorando el cansancio por falta de sueño (no sustituye descanso largo)."
  },
  {
    "id": "ad-herb-unburning-smoke",
    "name": "Humo no ardiente de quemar",
    "en": "Unburning Smoke of Burning",
    "cost": 40,
    "weight": 0.25,
    "kind": "consumable",
    "subtype": "trinket",
    "rarity": "uncommon",
    "img": "icons/consumables/plants/powder-pouch-grey.webp",
    "desc": "Genera humo denso de olor a incendio sin producir fuego real ni calor peligroso."
  }
]);


const HG_SUPPORT = Object.freeze({
  "ad-alc-disinfectant": { bonus: 2, tag: "desinfeccion", note: "Compatible con Heridas Graves: +2 en pruebas de Medicina para estabilizar heridas o prevenir infección.", noteI18n: { es: "+2 en pruebas de Medicina para estabilizar heridas o prevenir infección.", en: "+2 to Medicine checks to stabilize wounds or prevent infection." } },
  "ad-herb-burn-salve": { bonus: 1, tag: "quemadura", note: "Compatible con Heridas Graves: alivia quemaduras y apoya el tratamiento de heridas ígneas.", noteI18n: { es: "alivia quemaduras y apoya el tratamiento de heridas ígneas.", en: "Soothes burns and supports the treatment of fire wounds." } },
  "ad-herb-snakeroot": { bonus: 2, tag: "veneno", note: "Compatible con Heridas Graves: ventaja contra veneno de mordedura en tratamiento.", noteI18n: { es: "ventaja contra veneno de mordedura en tratamiento.", en: "Advantage against snakebite venom during treatment." } },
  "ad-herb-soothing-balm": { bonus: 1, tag: "cuidado", note: "Compatible con Heridas Graves: favorece la recuperación en descanso corto.", noteI18n: { es: "favorece la recuperación en descanso corto.", en: "Helps recovery during a short rest." } },
  "ad-herb-castar-remedy": { bonus: 2, tag: "enfermedad", note: "Compatible con Heridas Graves: ventaja contra enfermedades comunes durante 24 h.", noteI18n: { es: "ventaja contra enfermedades comunes durante 24 h.", en: "Advantage against common diseases for 24 hours." } },
  "ad-herb-antitoxin": { bonus: 2, tag: "veneno", note: "Compatible con Heridas Graves: apoyo médico contra intoxicaciones.", noteI18n: { es: "apoyo médico contra intoxicaciones.", en: "Medical support against poisoning." } },
  "ad-herb-expulsion-drops": { bonus: 2, tag: "veneno", note: "Compatible con Heridas Graves: nueva salvación con ventaja vs. veneno ingerido.", noteI18n: { es: "nueva salvación con ventaja vs. veneno ingerido.", en: "A new saving throw with advantage against an ingested poison." } },
  "ad-herb-eyebright": { bonus: 1, tag: "ceguera", note: "Compatible con Heridas Graves: apoyo ocular contra ceguera.", noteI18n: { es: "apoyo ocular contra ceguera.", en: "Eye care against blindness." } },
  "ad-blue-life-elixir": { bonus: 1, tag: "curacion", note: "Compatible con Heridas Graves: restaura 2d6+2 PG y alivia fatiga.", noteI18n: { es: "restaura 2d6+2 PG y alivia fatiga.", en: "Restores 2d6 + 2 hit points and eases fatigue." } }
});

export function ad_herbItemData(entry, moduleId) {
  const meta = [];
  const hg = HG_SUPPORT[entry.id] ?? null;
  const en = herbLang() === "en" ? (AD_HERB_EN[entry.id] ?? {}) : {};
  const TOX = { baja: { es: "baja", en: "low" }, media: { es: "media", en: "moderate" }, alta: { es: "alta", en: "high" } };
  if (entry.alcoholDC) meta.push(`<strong>${L({ es: "Toxicidad / Alcohol CD", en: "Toxicity / Alcohol DC" })}:</strong> ${entry.alcoholDC} (${L(TOX[entry.toxicity]) ?? entry.toxicity})`);
  meta.push(`<strong>${L({ es: "Origen", en: "Source" })}:</strong> The Amethyst Dragon's Hoard of Everything`);
  const body = `<p>${en.desc ?? entry.desc}</p><p>${meta.join(" · ")}</p>`;
  // expCard recibe un objeto; con argumentos sueltos la tarjeta salía vacía.
  const card = expCard({
    pills: [rarityPill(entry.rarity === "veryRare" ? "veryRare" : (entry.rarity || "common"))],
    body,
    rule: hg ? `<strong>Heridas Graves:</strong> ${L(hg.noteI18n) ?? hg.note.replace(/^Compatible con Heridas Graves:\s*/, "")}` : "",
    source: "The Amethyst Dragon's Hoard of Everything"
  });
  const sys = {
    description: { value: card },
    source: { custom: "The Amethyst Dragon's Hoard of Everything" },
    price: { value: Number(entry.cost) || 0, denomination: "gp" },
    weight: { value: Number(entry.weight) || 0, units: "lb" },
    rarity: entry.rarity === "veryRare" ? "veryRare" : (entry.rarity || "common"),
    identified: true
  };
  if (entry.kind === "consumable") {
    sys.type = { value: entry.subtype === "food" ? "food" : entry.subtype === "potion" ? "potion" : "trinket" };
  } else if (entry.kind === "equipment") {
    sys.type = { value: entry.subtype === "clothing" ? "clothing" : "trinket" };
  } else if (entry.kind === "tool") {
    sys.type = { value: "art" };
  }
  return {
    _id: makeId(`${moduleId}:${entry.id}`),
    name: herbName(entry),
    type: entry.kind === "tool" ? "tool" : entry.kind === "equipment" ? "equipment" : "consumable",
    img: entry.img,
    system: sys,
    flags: {
      [moduleId]: {
        amethystDragon: true,
        adId: entry.id,
        ...(entry.alcoholDC ? { alcoholDC: entry.alcoholDC, toxicity: entry.toxicity } : {}),
        ...(hg ? { hgCare: true, hgTag: hg.tag, hgMedicineBonus: hg.bonus } : {})
      }
    }
  };
}
