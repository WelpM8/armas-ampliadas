/**
 * Alcohol & Drugs (Daniel Chivers / Laws of Chaos):
 * - Reglas de Intoxicación (niveles 1–10) y Tabla de Adicción
 * - 51 bebidas alcohólicas (Cervezas, Sidras, Vinos, Champanes, Licores) + 9 Alcoholes mágicos
 * - 25 drogas naturales y maravillosas con salvación, adicción, intoxicación y efectos
 */

export const INTOXICATION_LEVELS = [
  { level: 1, en: "Cha skills lose proficiency bonus", es: "Habilidades de Carisma sin bonificador de competencia" },
  { level: 2, en: "Int & Wis skills lose proficiency bonus", es: "Habilidades de Inteligencia y Sabiduría sin competencia" },
  { level: 3, en: "-5 ft speed; disadvantage on Cha checks/saves", es: "-5 pies a velocidad; desventaja en pruebas/salvaciones de Carisma" },
  { level: 4, en: "Disadvantage on Int & Wis checks/saves", es: "Desventaja en pruebas y salvaciones de Inteligencia y Sabiduría" },
  { level: 5, en: "Str, Dex & Con skills lose proficiency bonus", es: "Habilidades de Fuerza, Destreza y Constitución sin competencia" },
  { level: 6, en: "Hit Point maximum reduced by 1 per level/HD", es: "PG máximos reducidos en 1 por nivel o Dado de Golpe" },
  { level: 7, en: "Disadvantage on Str, Dex & Con; +1 Exhaustion", es: "Desventaja en Fuerza, Destreza y Constitución; +1 Agotamiento" },
  { level: 8, en: "Lose all proficiency bonuses (attacks & spells)", es: "Pierde todos los bonificadores de competencia (ataques y conjuros)" },
  { level: 9, en: "Hard to stand (DC 10 Dex save or Prone); +1 Exhaustion", es: "Difícil mantenerse en pie (DES CD 10 o Derribado); +1 Agotamiento" },
  { level: 10, en: "Unconscious without saving throw", es: "Inconsciente sin tirada de salvación" }
];

export const ADDICTION_RISKS = {
  negligible: { dc: 6, satiationDays: 1, enPenalty: "1 Dex", esPenalty: "1 DES" },
  low: { dc: 8, satiationDays: 10, enPenalty: "1d3 Dex", esPenalty: "1d3 DES" },
  medium: { dc: 11, satiationDays: 5, enPenalty: "1d4 Dex, 1d4 Wis", esPenalty: "1d4 DES, 1d4 SAB" },
  high: { dc: 14, satiationDays: 2, enPenalty: "1d6 Dex, 1d6 Wis, 1d2 Con", esPenalty: "1d6 DES, 1d6 SAB, 1d2 CON" },
  extreme: { dc: 18, satiationDays: 1, enPenalty: "1d6 to all ability scores", esPenalty: "1d6 a todas las características" },
  vicious: { dc: 20, satiationDays: 1, enPenalty: "1d6 to all ability scores", esPenalty: "1d6 a todas las características" }
};

const MUG_ALCOHOL = [
  // Beer (p.5) — Jug wholesale -> mug retail approx
  ["bitter-black", "Bitter Black", "Negra amarga", "common", 0.2, 9, "beer", "Very dark stout served at room temperature (Intoxication DC 9).", "Cerveza negra muy oscura servida a temperatura ambiente (Intoxicación CD 9)."],
  ["bleak-stout", "Bleak Stout", "Stout sombría", "common", 0.3, 11, "beer", "Dark brown stout with nearly double alcohol and strong chocolate aftertaste (Intoxication DC 11).", "Stout marrón oscuro con casi el doble de alcohol y regusto a chocolate (Intoxicación CD 11)."],
  ["dragons-breath-ale", "Dragon's Breath Ale", "Aliento de dragón", "common", 0.1, 9, "beer", "Bitter dark beer known for its foul smell (Intoxication DC 9).", "Cerveza negra amarga famosa por su olor fétido (Intoxicación CD 9)."],
  ["goblin-boblin", "Goblin Boblin", "Boblin trasgo", "common", 0.05, 7, "beer", "Terrible watered-down goblin brew, barely non-poisonous (Intoxication DC 7).", "Pésimo brebaje aguado trasgo, apenas no venenoso por la cantidad de agua (Intoxicación CD 7)."],
  ["golden-sands-ale", "Golden Sands Ale", "Arenas doradas", "common", 0.12, 9, "beer", "Smooth ale brewed in basic, gold, and orange varieties (Intoxication DC 9).", "Cerveza suave elaborada en variedades clásica, dorada y naranja (Intoxicación CD 9)."],
  ["halflings-best", "Halfling's Best", "La mejor del mediano", "common", 0.2, 11, "beer", "Ink-black beer that tastes unexpectedly sweet and fruity (Intoxication DC 11).", "Cerveza negra como la tinta pero dulce y afrutada (Intoxicación CD 11)."],
  ["north-brew", "North Brew", "Brebaje del norte", "common", 0.06, 9, "beer", "Cheap dark amber beer that won't poison you (Intoxication DC 9).", "Cerveza ámbar oscura barata que al menos no te envenena (Intoxicación CD 9)."],
  ["old-one-eye", "Old One Eye", "Viejo tuerto", "common", 0.12, 9, "beer", "Red lager rumored to be brewed with hot peppers (Intoxication DC 9).", "Lager roja que se rumorea fermentada con pimientos picantes (Intoxicación CD 9)."],
  ["purple-noble", "Purple Noble", "Noble púrpura", "uncommon", 0.4, 9, "beer", "Crystal-clear status-symbol ale whose hidden flavors change annually (Intoxication DC 9).", "Cerveza cristalina de prestigio cuyos sabores ocultos cambian cada año (Intoxicación CD 9)."],
  ["shadowdark-ale", "Shadowdark Ale", "Cerveza sombraoscura", "common", 0.14, 9, "beer", "Frothy brown ale popular in frontier taverns (Intoxication DC 9).", "Cerveza marrón espumosa popular en tabernas fronterizas (Intoxicación CD 9)."],
  ["wizards-choice-ale", "Wizard's Choice Ale", "Elección del mago", "common", 0.12, 11, "beer", "Yeasty red beer favored by apprentice spellcasters (Intoxication DC 11).", "Cerveza roja con poso de levadura popular entre aprendices de magia (Intoxicación CD 11)."],

  // Cider (p.6)
  ["hill-cider", "Hill Cider", "Sidra de la colina", "common", 0.24, 12, "cider", "Dark orange cider fermented with a secret mix of fruits and apples, strong as fortified wine (Intoxication DC 12).", "Sidra naranja oscura fermentada con frutas secretas, tan fuerte como un vino generoso (Intoxicación CD 12)."],
  ["knee-cracker-cider", "Knee Cracker Cider", "Sidra quiebrarrodillas", "common", 0.05, 11, "cider", "Cheap, gritty, inconsistent cider found in every roadside inn (Intoxication DC 11).", "Sidra barata, áspera e inconsistente presente en cualquier posada (Intoxicación CD 11)."],
  ["troll-pear-cider", "Troll Pear Cider", "Sidra pera de trol", "uncommon", 0.5, 11, "cider", "Exclusive and flavorful pear cider; the finest cider money can buy (Intoxication DC 11).", "Sidra de pera exclusiva y sabrosa, la más fina que puede comprarse (Intoxicación CD 11)."],
  ["vilhoun-cider", "Vilhoun Cider", "Sidra de Vilhoun", "common", 0.3, 11, "cider", "Smooth cherry-flavored cider usually served piping hot (Intoxication DC 11).", "Sidra suave con intenso sabor a cereza que suele servirse muy caliente (Intoxicación CD 11)."],

  // Wine (p.6-7)
  ["abbey-red", "Abbey Red", "Tinto de abadía", "common", 0.6, 10, "wine", "Monastic red wine crafted to support abbeys across the realm (Intoxication DC 10).", "Vino tinto monástico elaborado para sostener abadías y monasterios (Intoxicación CD 10)."],
  ["bloodwine-raisin", "Bloodwine (Raisin)", "Vino de sangre (pasa)", "common", 0.6, 10, "wine", "Hearty deep-red wine rumored to grow on old battlefields (Intoxication DC 10).", "Vino tinto intenso de color sangre, supuestamente cultivado sobre campos de batalla (Intoxicación CD 10)."],
  ["clarry-wine", "Clarry", "Clarry", "common", 0.3, 9, "wine", "Generic watered-down table wine sweetened with honey (Intoxication DC 9).", "Vino de mesa genérico aguado y endulzado con miel (Intoxicación CD 9)."],
  ["evermead", "Evermead", "Hidromiel eterno (Evermead)", "rare", 30, 15, "wine", "Elven shimmering gold mead aged 100 years with exact sweetness, spice, and smoke (Intoxication DC 15).", "Hidromiel élfico dorado añejado cien años con mezcla secreta de dulzor, especias y humo (Intoxicación CD 15)."],
  ["far-ridge-red", "Far Ridge Red", "Tinto de Cresta Lejana", "common", 0.36, 10, "wine", "Sweet rose-tinted dessert wine claiming an exotic grape blend (Intoxication DC 10).", "Vino dulce de postre rosado que presume de uvas exóticas (Intoxicación CD 10)."],
  ["fire-wine", "Fire Wine", "Vino de fuego", "common", 0.3, 12, "wine", "Extremely strong, spicy wine reputed to have medicinal qualities (Intoxication DC 12).", "Vino extremadamente fuerte y picante con supuestas propiedades medicinales (Intoxicación CD 12)."],
  ["glowfire-wine", "Glowfire Wine", "Vino luzfuego", "uncommon", 0.42, 10, "wine", "Pale chartreuse wine with faint luminescence in darkness and strong pear taste (Intoxication DC 10).", "Vino verde pálido con tenue luminiscencia en la oscuridad y sabor a pera (Intoxicación CD 10)."],
  ["highdusk-dark", "Highdusk Dark", "Oscuro de Ocaso Alto", "uncommon", 3, 12, "wine", "Almost black sweet spiced wine with very high alcohol content (Intoxication DC 12).", "Vino especiado dulce casi negro con altísima graduación alcohólica (Intoxicación CD 12)."],
  ["mead-ad", "Mead", "Hidromiel", "common", 0.36, 9, "wine", "Honey wine, difficult to brew cleanly and definitely an acquired taste (Intoxication DC 9).", "Vino de miel puro, difícil de elaborar y de sabor adquirido (Intoxicación CD 9)."],
  ["redwood-dry", "Redwood Dry", "Seco de Secuoya", "common", 0.36, 10, "wine", "Very dry fortified red wine with strong wood and berry notes (Intoxication DC 10).", "Vino tinto generoso muy seco con intensas notas de madera y bayas (Intoxicación CD 10)."],
  ["special-vat", "Special Vat", "Cuba especial", "common", 0.45, 12, "wine", "Pale fortified red wine that leaves lips and tongue numb and tingly (Intoxication DC 12).", "Vino tinto generoso pálido que adormece ligeramente labios y lengua (Intoxicación CD 12)."],
  ["table-wine", "Table Wine", "Vino de mesa", "common", 0.16, 7, "wine", "Cheap bulk wine drunk purely for intoxication over taste (Intoxication DC 7).", "Vino barato a granel pensado únicamente para embriagarse (Intoxicación CD 7)."],
  ["temple-under-rock", "Temple-Under-Rock Wine", "Vino del Templo Bajo Roca", "rare", 1, 12, "wine", "Underdark mushroom wine stored in opaque ceramic to preserve its green glow (Intoxication DC 12).", "Vino fortificado del Underdark fermentado con hongos que brilla en verde si no le da la luz (Intoxicación CD 12)."],
  ["topaz-wine", "Topaz Wine", "Vino topacio", "common", 0.36, 10, "wine", "Yellow-amber balanced dry wine with a nutty flavor (Intoxication DC 10).", "Vino amarillo ambarino seco y equilibrado con sabor a nuez (Intoxicación CD 10)."],
  ["spiced-wine", "Spiced Wine", "Vino especiado", "common", 0.3, 10, "wine", "Mulled regional wine infused with winter spices (Intoxication DC 10).", "Vino caliente especiado típico de posadas invernales (Intoxicación CD 10)."],
  ["westgate-ruby", "Westgate Ruby", "Rubí de Puerta del Oeste", "common", 0.24, 10, "wine", "Bold crimson wine with a slightly bitter finish (Intoxication DC 10).", "Vino carmesí intenso con un final ligeramente amargo (Intoxication CD 10)."],
  ["winter-wine", "Winter Wine", "Vino invernal", "uncommon", 0.54, 12, "wine", "Strong, very sweet pale purple-blue fortified wine from polar passes (Intoxication DC 12).", "Vino generoso azul violáceo muy fuerte y dulce de los pasos polares (Intoxicación CD 12)."],

  // Champagne (p.7-8)
  ["gladfeet-woods-champagne", "Gladfeet Woods Champagne", "Champán Bosques de Piesalegres", "uncommon", 0.5, 11, "champagne", "Exclusive halfling champagne bottled around a one-inch cube of wood (Intoxication DC 11).", "Champán mediano exclusivo embotellado con un cubo de madera en su interior (Intoxicación CD 11)."],
  ["ice-ten-champagne", "Ice Ten Champagne", "Champán Hielo Diez", "rare", 5, 11, "champagne", "Pale blue halfling champagne of unmatched fizz from 'elsewhere' grapes (Intoxication DC 11).", "Champán azul pálido de burbuja perfecta elaborado con uvas traídas de 'otra parte' (Intoxicación CD 11)."],
  ["lilly-and-boar", "Lilly and Boar Champagne", "Champán Lirio y Jabalí", "common", 0.36, 11, "champagne", "True halfling sparkling wine from the largest halfling vineyard (Intoxication DC 11).", "Auténtico vino espumoso mediano del mayor viñedo de la comarca (Intoxicación CD 11)."],
  ["tall-champagne-crock", "Tall Champagne \"Crock\"", "Champán alto «Crock»", "common", 0.24, 12, "champagne", "Non-halfling sparkling wine spiked with extra alcohol to mask the taste (Intoxication DC 12).", "Espumoso común reforzado con alcohol extra para compensar su sabor (Intoxicación CD 12)."],
  ["zyggies-bubbly", "Zyggies Bubbly", "Burbujeante de Zyggie", "common", 0.3, 11, "champagne", "Gnome-crafted grapeless champagne smelling faintly of flammable oil (Intoxication DC 11).", "Champán gnómico sin uvas con un ligero aroma a aceite inflamable (Intoxicación CD 11)."],

  // Liquor (p.8-9)
  ["cherry-fire", "Cherry Fire", "Fuego de cereza", "common", 0.42, 11, "liquor", "Cherry liquor with a strong, warming spice kick (Intoxication DC 11).", "Licor de cereza con un intenso golpe especiado (Intoxicación CD 11)."],
  ["death-wish", "Death Wish", "Deseo de muerte", "uncommon", 3, 12, "liquor", "Pale yellow liquor served with a mouse skull, smelling of sunflower oil (Intoxication DC 12).", "Licor amarillo pálido servido siempre con un cráneo de ratón y olor a girasol (Intoxicación CD 12)."],
  ["elquesstria", "Elquesstria", "Elquesstria", "uncommon", 7.6, 10, "liquor", "Exported elven gin smelling like a forest after heavy rain (Intoxication DC 10).", "Ginebra élfica de exportación con aroma a bosque tras la lluvia (Intoxicación CD 10)."],
  ["elverquisst", "Elverquisst", "Elverquisst", "rare", 100, 13, "liquor", "Rare elven liquor distilled from sunlight and rare berries, stored only in glass (Intoxication DC 13).", "Raro licor élfico destilado con luz solar y bayas exóticas, siempre en vidrio (Intoxicación CD 13)."],
  ["fireball-liquor", "Fireball", "Bola de fuego (licor)", "common", 3, 11, "liquor", "Cinnamon schnapps originally marketed to spellcasters (Intoxication DC 11).", "Aguardiente de canela comercializado originalmente para lanzadores de conjuros (Intoxicación CD 11)."],
  ["flindmaker", "Flindmaker", "Forjaflinds", "common", 3, 12, "liquor", "Clear gnoll/giant liquor smelling vaguely of rotten eggs (Intoxication DC 12).", "Licor transparente gnoll con ligero olor a huevo podrido usado en ritos de paso (Intoxicación CD 12)."],
  ["hog-piss", "Hog Piss", "Meado de jabalí", "common", 0.66, 10, "liquor", "Infamously cheap swill that causes horrendous hangovers (Intoxication DC 10).", "Aguachirri baratísimo famoso por provocar resacas atroces (Intoxicación CD 10)."],
  ["kumiss", "Kumiss", "Kumis", "common", 0.65, 10, "liquor", "Fermented horse milk liquor with an acquired taste (Intoxication DC 10).", "Licor débil de leche de yegua fermentada de sabor peculiar (Intoxicación CD 10)."],
  ["seawine", "Seawine", "Vino de mar", "uncommon", 5.3, 14, "liquor", "Highly flammable grain alcohol distilled from coastal swamp starches (Intoxication DC 14).", "Alcohol de grano costero muy inflamable y de potencia extrema (Intoxicación CD 14)."],
  ["shasta", "Shasta", "Shasta", "uncommon", 4.3, 13, "liquor", "Cheap brewed sake fortified with potent grain alcohol (Intoxication DC 13).", "Sake barato reforzado con alcohol de grano muy potente (Intoxicación CD 13)."],
  ["vodka-ad", "Vodka", "Vodka", "common", 5.3, 11, "liquor", "Medium-quality potato, rye, or root-starch spirit (Intoxication DC 11).", "Destilado estándar de patata, centeno o almidón de raíz (Intoxicación CD 11)."],
  ["white-eye-whiskey", "White Eye Whiskey", "Whisky Ojo Blanco", "uncommon", 8, 12, "liquor", "Aged smoky whiskey stamped with a blind eye (Intoxication DC 12).", "Whisky ahumado añejo sellado con la marca de un ojo ciego (Intoxication CD 12)."],
  ["zzar", "Zzar", "Zzar", "uncommon", 4, 12, "liquor", "Heavily fortified sherry favored by pirates and sea merchants (Intoxication DC 12).", "Jerez muy fortificado favorito de piratas y mercaderes marinos (Intoxication CD 12)."]
].map(([id, en, es, rarity, cost, dc, style, enDesc, esDesc]) => ({
  id, en, es,
  kind: "consumable", subtype: "potion", folder: "potions",
  book: "alcoholDrugs", rarity, cost, weight: 1,
  dc, saveAbility: "con", intoxLevel: 1, alcoholStyle: style,
  enDesc, esDesc
}));

const MAGICAL_ALCOHOL = [
  {
    id: "hanseath-rock-stout", en: "Hanseath Rock Stout", es: "Stout pétrea de Hanseath",
    rarity: "uncommon", cost: 250, dc: 12, intoxLevel: 1,
    use: { type: "utility", range: "self", affects: "self" },
    enDesc: "Alcoholic Potion of Stone Giant Strength (STR 23 for 1 hour). Intoxication DC 12 Con save.",
    esDesc: "Poción alcohólica de fuerza de gigante de piedra (FUE 23 durante 1 hora). Intoxicación CON CD 12."
  },
  {
    id: "glitter-mead", en: "Glitter Mead", es: "Hidromiel reluciente",
    rarity: "uncommon", cost: 150, dc: 11, intoxLevel: 1,
    use: { type: "heal", range: "self", affects: "self", heal: [4, 4, 4] },
    enDesc: "Alcoholic Potion of Greater Healing (restores 4d4+4 HP). Intoxication DC 11 Con save.",
    esDesc: "Poción alcohólica de curación mayor (restaura 4d4+4 PG). Intoxicación CON CD 11."
  },
  {
    id: "ambrosia-ad", en: "Ambrosia", es: "Ambrosía",
    rarity: "rare", cost: 1000, dc: 15, intoxLevel: 1,
    extra: { type: "save", ability: "con", dc: 16, range: "self", affects: "self", damage: [[2, 12, "acid"]] },
    enDesc: "Celestia's distilled joy. Evil drinkers take 2d12 acid (DC 16 Con half). Good drinkers gain advantage on next Cha save and +1 spell DC for 10 min. Intoxication DC 15.",
    esDesc: "Alegría destilada de Celestia. Malvados: 2d12 ácido (CON CD 16 mitad). Buenos: ventaja en siguiente salvación de CAR y +1 a CD de conjuros 10 min. Intoxicación CD 15."
  },
  {
    id: "blood-is-victory", en: "Blood is Victory", es: "La sangre es victoria",
    rarity: "uncommon", cost: 400, dc: 12, intoxLevel: 1, damage: "2d6+6", damageType: "acid",
    enDesc: "Gith anti-illithid brew (Intoxication DC 12). Any creature tasting drinker's blood within 8h takes 13 (2d6+6) acid and DC 14 Cha save or stunned (illithids DC 17 Con or incapacitated 2d3 rounds). After 8h, DC 14 Con or poisoned until long rest.",
    esDesc: "Brebaje gith anti-ilícidos (Intoxicación CD 12). Quien pruebe su sangre en 8 h sufre 13 (2d6+6) ácido y aturdimiento (ilícidos CON CD 17 o incapacitados 2d3 asaltos). A las 8 h, CON CD 14 o envenenado."
  },
  {
    id: "fey-wine", en: "Fey Wine", es: "Vino feérico",
    rarity: "veryRare", cost: 1500, dc: 15, intoxLevel: 2,
    enDesc: "No effect on fey, elves, gnomes, or half-elves. Others: DC 15 Intoxication save or gain 2 levels of intoxication and disadvantage vs fey enchantments/charms.",
    esDesc: "Sin efecto en feéricos, elfos, gnomos o semielfos. Otros: Intoxicación CD 15 o ganan 2 niveles y desventaja contra encantamientos y hechizos feéricos."
  },
  {
    id: "futureen", en: "Futureen", es: "Futureen",
    rarity: "rare", cost: 900, dc: 12, intoxLevel: 1,
    enDesc: "Giant precognitive wine (1 gallon). DC 12 Intoxication or 3 levels + unconscious 1d10 rounds; on success, 1 level + advantage on all attacks 1d4 rounds, then DC 14 Con or poisoned 1h.",
    esDesc: "Vino precognitivo de gigantes (1 galón). Intoxicación CD 12 o 3 niveles + inconsciente 1d10 asaltos; con éxito, 1 nivel + ventaja en ataques 1d4 asaltos, luego CON CD 14 o envenenado 1 h."
  },
  {
    id: "ice-eight-champagne", en: "Ice Eight Champagne", es: "Champán Hielo Ocho",
    rarity: "veryRare", cost: 2500, dc: 14, intoxLevel: 1, damage: "2d12", damageType: "cold",
    uses: { max: "3", recovery: [], autoDestroy: true },
    extra: { type: "save", ability: "con", dc: 14, range: 60, area: ["radius", 30], affects: "creature", damage: [[4, 12, "cold"]] },
    enDesc: "3 doses. Drinker: DC 14 Con or slowed 3d12 min + 2d12 cold on skin/unarmed; freeze 3 cu ft water/round for 1h. Smashing the bottle deals 39 (4d12+12) cold in 30-ft radius (DC 14 Con half).",
    esDesc: "3 dosis. Al beber: CON CD 14 o ralentizado 3d12 min + 2d12 frío al tacto/desarmado; congela agua 1 h. Romper la botella inflige 39 (4d12+12) de frío en radio de 30 pies (CON CD 14 mitad)."
  },
  {
    id: "still-storm", en: "Still Storm", es: "Tormenta quieta",
    rarity: "veryRare", cost: 2000, dc: 13, intoxLevel: 1,
    enDesc: "Upper Planes rain. Cures despair, fear, horror, insanity, and magical control; grants 1 hour immunity to mind/emotion/control effects. Intoxication DC 13.",
    esDesc: "Lluvia de los Planos Superiores. Cura miedo, desesperación, horror, locura y control mágico; otorga 1 hora de inmunidad a efectos mentales o emocionales. Intoxicación CD 13."
  },
  {
    id: "wine-of-eternity", en: "Wine of Eternity", es: "Vino de la eternidad",
    rarity: "legendary", cost: 10000, dc: 20, intoxLevel: 0,
    enDesc: "Illithid Underdark wine. Living non-illithids roll d100 <= Con+Wis+Level/CR or sleep eternally (save once/year at -1; waking after >=1 yr casts Greater Restoration, Heal & Regeneration).",
    esDesc: "Vino ilícido del Underdark. No ilícidos vivos tiran d100 <= CON+SAB+Nivel/VD o duermen eternamente (salvación anual con -1; despertar tras >=1 año aplica Restablecimiento mayor, Curar y Regeneración)."
  }
].map(m => ({
  ...m,
  kind: "consumable", subtype: "potion", folder: "potions",
  book: "alcoholDrugs", weight: 1, saveAbility: "con"
}));

export const AD_ALCOHOL = [...MUG_ALCOHOL, ...MAGICAL_ALCOHOL];

export const AD_DRUGS = [
  ["absinthe", "Absinthe", "Ajenjo (Absenta)", "uncommon", 5.4, 10, "wis", "negligible", 1, false,
    "Initial: disadvantage on Wis checks/saves 2d6 min. Secondary: +1 Wis or Cha checks 30 min. Side: after 1h DC 12 Cha or -1d4 Dex until short rest. Overdose (>6 in 12h): DC 10 Con (+2/dose) or incapacitated 1d6h.",
    "Inicial: desventaja en SAB 2d6 min. Secundario: +1 a SAB o CAR 30 min. Efecto secundario: tras 1 h, CAR CD 12 o -1d4 DES hasta descanso corto. Sobredosis (>6/12h): CON CD 10 o incapacitado 1d6 h."],
  ["agony-liquid-pain", "Agony (Liquid Pain)", "Agonía (dolor líquido)", "legendary", 200, 16, "con", "extreme", 2, true,
    "Initial: stunned 1d4+1 rounds, then slowed 1d6 min. Secondary: +1d4+1 Cha for 1d10+50 min. Overdose (>1/24h): DC 14 Con or incapacitated 1d4h.",
    "Inicial: aturdido 1d4+1 asaltos, luego ralentizado 1d6 min. Secundario: +1d4+1 CAR durante 1d10+50 min. Sobredosis (>1/24h): CON CD 14 o incapacitado 1d4 h."],
  ["ayahuasca", "Ayahuasca", "Ayahuasca", "uncommon", 7, 14, "str", "low", 1, false,
    "Initial: DC 8 Str or incapacitated 2d3h. Secondary: +1 intoxication & DC 10 Str to move/act. Side: DC 12 Con or poisoned 1h. Overdose (>1/week): DC 14 Con or 6d6 poison.",
    "Inicial: FUE CD 8 o incapacitado 2d3 h. Secundario: +1 intoxicación y FUE CD 10 para actuar. Efecto secundario: CON CD 12 o envenenado 1 h. Sobredosis (>1/sem): CON CD 14 o 6d6 veneno."],
  ["baccaran", "Baccaran", "Baccarán", "rare", 18, 12, "wis", "low", 1, false,
    "Initial: -1d4 Str. Secondary: +1d4+1 Wis for 1d10+15 min. Side: disadvantage on saves vs illusions. Overdose (>2/24h): 2d12 poison & disadvantage on Int/Wis/Cha saves 2d6h.",
    "Inicial: -1d4 FUE. Secundario: +1d4+1 SAB durante 1d10+15 min. Efecto secundario: desventaja contra ilusiones. Sobredosis (>2/24h): 2d12 veneno y desventaja en salvaciones mentales 2d6 h."],
  ["bee-gee", "Bee Gee", "Bee Gee (BG)", "rare", 10, 11, "str", "low", 1, false,
    "Initial: advantage on sight Perception checks 1d3h. Secondary: -1d4 Wis 1d3h. Side: smell metals/minerals as flowers. Overdose (>2/24h): DC 10 Cha or -1 permanent Cha.",
    "Inicial: ventaja en Percepción visual 1d3 h. Secundario: -1d4 SAB 1d3 h. Efecto secundario: huele metales como flores. Sobredosis (>2/24h): CAR CD 10 o -1 CAR permanente."],
  ["black-eye", "Black Eye", "Ojo negro", "uncommon", 3, 13, "str", "medium", 1, false,
    "Initial: double darkvision (or 30 ft) & Int disadvantage 3h. Secondary (after 1h): 1d12+10 temp HP for 1d10+10 min. Side: disadvantage on initiative & ranged attacks. Overdose (3%): 10-min berserk rage, then 0 HP.",
    "Inicial: duplica visión en la oscuridad (o 30 pies) y desventaja en INT 3 h. Secundario (a la 1 h): 1d12+10 PG temp. 1d10+10 min. Efecto secundario: desventaja en iniciativa y ataques a distancia. Sobredosis: furia 10 min y luego 0 PG."],
  ["cannabis", "Cannabis", "Cannabis", "common", 0.05, 8, "wis", "negligible", 0.5, false,
    "Fey/elves immune. Initial: disadvantage on Int checks/saves 2d12 min. Secondary: -1 initiative 30 min. Side: disadvantage vs fear & sleep. Overdose (>6/6h): DC 8 Con or incapacitated 1d4h.",
    "Inmunes feéricos y elfos. Inicial: desventaja en INT 2d12 min. Secundario: -1 iniciativa 30 min. Efecto secundario: desventaja contra miedo y sueño. Sobredosis (>6/6h): CON CD 8 o incapacitado 1d4 h."],
  ["coca-leaf", "Coca Leaf", "Hoja de coca", "uncommon", 0.5, 7, "con", "low", 0.5, false,
    "Initial: ignore 1 exhaustion & advantage vs fatigue 2d20+10 min. Secondary: 2d4 temp HP & advantage vs sleep 5d12 min. Side: 1d3 crash damage & -1 saves 1h. Overdose (>6/12h): DC 12 Con poisoned 2d4h.",
    "Inicial: ignora 1 nivel de agotamiento y ventaja contra fatiga 2d20+10 min. Secundario: 2d4 PG temp. y ventaja contra sueño. Efecto secundario: 1d3 daño y -1 a salvaciones 1 h. Sobredosis (>6/12h): CON CD 12 envenenado 2d4 h."],
  ["devilweed", "Devilweed", "Hierba del diablo", "common", 0.6, 12, "cha", "low", 1, false,
    "Initial: -1 Wis (DC 11 Wis after long rest to recover). Secondary: +1d3 Str 1d4h. Side: frightened when combat starts (DC 11 Wis to end). Overdose: 3% permanent sterility.",
    "Inicial: -1 SAB (recupera tras descanso largo con SAB CD 11). Secundario: +1d3 FUE 1d4 h. Efecto secundario: asustado al iniciar combate (SAB CD 11). Sobredosis: 3 % de esterilidad permanente."],
  ["dream-herb", "Dream Herb", "Hierba de los sueños", "uncommon", 0.9, 13, "int", "medium", 1, false,
    "Initial: DC 12 Wis or sleep after 30 min. Secondary: after long rest, advantage on Wis checks/saves 3d4h. Side: -2 Con while active. Overdose: DC 12 Con (-2 Con 24h) & DC 11 Int (madness 2d6 days).",
    "Inicial: SAB CD 12 o dormido en 30 min. Secundario: tras descanso largo, ventaja en SAB 3d4 h. Efecto secundario: -2 CON. Sobredosis: CON CD 12 (-2 CON 24 h) e INT CD 11 (locura 2d6 días)."],
  ["fey-food", "Fey Food", "Comida feérica", "common", 0, 18, "dex", "negligible", 2, false,
    "Initial: DC 14 Dex to move normally (else difficult terrain 3d10 min). Secondary: disadvantage vs charm/suggestion, advantage on Cha checks. Side: ignore intoxication/exhaustion until collapse.",
    "Inicial: DES CD 14 para moverse normal (si falla, terreno difícil 3d10 min). Secundario: desventaja contra hechizos/sugestión, ventaja en CAR. Efecto secundario: ignora penalizaciones hasta colapsar."],
  ["inebriating-mint", "Inebriating Mint", "Menta embriagadora", "common", 0.3, 13, "dex", "low", 1, false,
    "Initial: -2 Dex for 2d10 min. Secondary: disadvantage on initiative 2d20 min. Side: lose Cha skill proficiencies. Overdose (>4/8h): DC 12 Con or Dex becomes 3 for 2d3h.",
    "Inicial: -2 DES durante 2d10 min. Secundario: desventaja en iniciativa 2d20 min. Efecto secundario: pierde competencia en habilidades de CAR. Sobredosis (>4/8h): CON CD 12 o DES 3 durante 2d3 h."],
  ["ink-drug", "Ink", "Tinta (droga)", "veryRare", 50, 18, "int", "high", 2, true,
    "10 doses/vial. Initial: DC 18 Int or stunned 1d6 rounds. Secondary: +4 Con (max 26). Side: 10d10 min darkvision 90 ft, Con save prof, Sunlight Sensitivity (5% madness). Overdose (>2/24h): DC 22 Cha or permanent blindness + 4d12 psychic.",
    "10 dosis/vial. Inicial: INT CD 18 o aturdido 1d6 asaltos. Secundario: +4 CON (máx. 26). Efecto secundario: visión en la oscuridad 90 pies, competencia en salv. CON y sensibilidad solar. Sobredosis: CAR CD 22 o ceguera permanente + 4d12 psíquico."],
  ["luhix", "Luhix", "Luhix", "rare", 40, 18, "con", "vicious", 2, true,
    "Initial: -1 to all ability scores until long rest. Secondary (after 1d12 rounds): +2 to all ability scores (+2 max) for 3d4x10 min. Side: DC 15 Con or stunned by pain (success = pain immune 2d3h). Overdose (>1/24h): DC 20 Con or die.",
    "Inicial: -1 a todas las características hasta descanso largo. Secundario: +2 a todas las características (+2 máx.) durante 3d4x10 min. Efecto secundario: CON CD 15 o aturdido (éxito = inmune al dolor 2d3 h). Sobredosis (>1/24h): CON CD 20 o muerte."],
  ["mandrake-root", "Mandrake Root", "Raíz de mandrágora", "veryRare", 45, 16, "cha", "high", 2, true,
    "Initial (2d12 min): disadvantage on checks/saves, immune to illusions, see invisible (DC 14 Cha). Secondary: +2 Cha 2h. Side: DC 16 Con or -4 Con until long rest. Overdose (raw or >1/24h): 4d12 poison (DC 14 Con half) & paralyzed 2d4 rounds.",
    "Inicial (2d12 min): desventaja en tiradas, inmune a ilusiones y ve lo invisible (CAR CD 14). Secundario: +2 CAR 2 h. Efecto secundario: CON CD 16 o -4 CON hasta descanso largo. Sobredosis: 4d12 veneno (CON CD 14 mitad) y paralizado 2d4 asaltos."],
  ["mordayn-vapor", "Mordayn Vapor (Dreammist)", "Vapor de mordayn (Niebla de ensueño)", "rare", 20, 10, "int", "high", 1, false,
    "Inhaled. Initial (1d20+10 min): 50% chance to lose action each round. Secondary: 1d4-1 Con & Wis damage. Side: DC 10 Wis or compelled to seek more. Overdose (>1/24h or ingested): DC 16 Con or 5d12 poison + poisoned 1d3 days.",
    "Inhalada. Inicial (1d20+10 min): 50 % de perder acción cada asalto. Secundario: 1d4-1 daño a CON y SAB. Efecto secundario: SAB CD 10 o compulsión por conseguir más. Sobredosis: CON CD 16 o 5d12 veneno + envenenado 1d3 días."],
  ["mushroom-powder", "Mushroom Powder", "Polvo de hongo azul", "rare", 10, 12, "con", "medium", 1, false,
    "Initial: +2 Int & Wis (+2 max) 1h. Secondary: -2 Str (DC 10 Str after long rest). Side: -2 Wis & Cha 1d4h. Overdose (2nd in 12h): 2d10 poison; (3rd): 4d10 poison & DC 12 Str or 0 HP.",
    "Inicial: +2 INT y SAB (+2 máx.) 1 h. Secundario: -2 FUE (FUE CD 10 tras descanso largo). Efecto secundario: -2 SAB y CAR 1d4 h. Sobredosis (2.ª en 12 h): 2d10 veneno; (3.ª): 4d10 veneno y FUE CD 12 o 0 PG."],
  ["poppy", "Poppy", "Amapola (opio)", "uncommon", 5, 15, "cha", "extreme", 2, false,
    "Initial: pain effects subside 2d6 min. Secondary: immune to horror 2d6 min. Side: disadvantage on initiative; DC 10 Con or incapacitated 2d12 min. Overdose (>2/6h): +1 exhaustion.",
    "Inicial: reduce drásticamente el dolor 2d6 min. Secundario: inmune al horror 2d6 min. Efecto secundario: desventaja en iniciativa y CON CD 10 o incapacitado 2d12 min. Sobredosis (>2/6h): +1 agotamiento."],
  ["psilocybe", "Psilocybe", "Psilocibe", "uncommon", 3, 12, "str", "medium", 1, false,
    "Initial: euphoric & easy to manipulate 10 min. Secondary: disadvantage on Dex checks/saves 2d20 min. Side: DC 8 Con or sleep 2d4h. Overdose (>4/12h): DC 12 Con or poisoned 2d4h + 2d6-1 poison.",
    "Inicial: euforia y fácil de manipular 10 min. Secundario: desventaja en DES 2d20 min. Efecto secundario: CON CD 8 o dormido 2d4 h. Sobredosis (>4/12h): CON CD 12 o envenenado 2d4 h + 2d6-1 veneno."],
  ["redflower-leaf", "Redflower Leaf", "Hoja de flor roja", "uncommon", 0.2, 8, "int", "low", 1, false,
    "Secondary (after 1d3 rounds): action for advantage on attacks/saves/contests vs 1 target within 90 ft (disadvantage vs others). Overdose (while active): DC 18 Dex or incapacitated 1d4 rounds vomiting.",
    "Secundario (tras 1d3 asaltos): acción para ventaja en ataques, salvaciones y pruebas contra 1 objetivo a 90 pies (desventaja frente a otros). Sobredosis: DES CD 18 o incapacitado 1d4 asaltos."],
  ["slannish", "Slannish", "Slannish", "uncommon", 3, 8, "con", "medium", 2, false,
    "Permanent blue lips on addicts. Initial: -1 Wis (DC 10 Wis after long rest). Secondary: 1d10 temp HP & pain immunity 1d4h. Side: disadvantage on initiative. Overdose: DC 13 Wis or stunned & prone 2d4 rounds.",
    "Tiñe los labios de azul en adictos. Inicial: -1 SAB (SAB CD 10 tras descanso largo). Secundario: 1d10 PG temp. e inmunidad al dolor 1d4 h. Efecto secundario: desventaja en iniciativa. Sobredosis: SAB CD 13 o aturdido y derribado 2d4 asaltos."],
  ["terran-brandy", "Terran Brandy", "Brandy terrano", "legendary", 100, 17, "cha", "low", 2, false,
    "Initial: +1 Spell DC & +1 Spell Attacks 1d20+20 min (non-casters DC 10 Cha or Confused 2d4 rounds). Secondary: -1 Con (DC 10 Cha or permanent). Overdose (>1/long rest): -1 permanent Con.",
    "Inicial: +1 CD y +1 ataque de conjuros 1d20+20 min (sin conjuros: CAR CD 10 o Confusión 2d4 asaltos). Secundario: -1 CON (CAR CD 10 o permanente). Sobredosis (>1/descanso largo): -1 CON permanente."],
  ["tobacco", "Tobacco", "Tabaco", "common", 0.1, 7, "con", "low", 0.17, false,
    "Raw tobacco poisons (DC 8 Con 2d4h). Smoked: Initial +1 initiative 1d6 min. Secondary: DC 7 Con or disadvantage on Con saves 10 min. Side (after 1h): -1 initiative 1h. Overdose (12/1h): DC 10 Con or 0 HP.",
    "Crudo envenena (CON CD 8, 2d4 h). Fumado: Inicial +1 iniciativa 1d6 min. Secundario: CON CD 7 o desventaja en salv. CON 10 min. Efecto secundario: -1 iniciativa 1 h. Sobredosis (12/1h): CON CD 10 o 0 PG."],
  ["vodare", "Vodare", "Vodare", "rare", 9, 12, "str", "high", 1, false,
    "Initial (1d4h): advantage on Intimidation & saves vs fear. Secondary: disadvantage on Persuasion, Deception & gambling. Side: reckless boasts. Overdose (>1/24h): DC 14 Wis or incapacitated weeping 2d10 min.",
    "Inicial (1d4 h): ventaja en Intimidación y salvaciones contra miedo. Secundario: desventaja en Persuasión, Engaño y juegos. Efecto secundario: temeridad. Sobredosis (>1/24h): SAB CD 14 o incapacitado 2d10 min."],
  ["white-magnolia", "White Magnolia", "Magnolia blanca", "rare", 7, 11, "con", "high", 1, false,
    "Initial: deep sleep 8h (waking early gives disadvantage on all actions). Secondary: +advantage on Cha checks/saves 2d4h. Side: DC 13 Wis or -2 Int, Wis & Cha 2d4h. Overdose (>2/24h): DC 10 Con or 0 HP.",
    "Inicial: sueño profundo 8 h (despertar antes impone desventaja). Secundario: ventaja en CAR 2d4 h. Efecto secundario: SAB CD 13 o -2 INT, SAB y CAR 2d4 h. Sobredosis (>2/24h): CON CD 10 o 0 PG."]
].map(([id, en, es, rarity, cost, dc, saveAbility, addiction, intoxLevel, stun, enDesc, esDesc]) => ({
  id, en, es,
  kind: "consumable", subtype: "potion", folder: "poisons",
  book: "alcoholDrugs", rarity, cost, weight: 0.25,
  dc, saveAbility, addiction, intoxLevel,
  ...(stun ? { stun: true } : {}),
  ...(id === "ink-drug" ? { uses: { max: "10", recovery: [], autoDestroy: true } } : {}),
  enDesc, esDesc
}));

export const AD_GEAR = [...AD_ALCOHOL, ...AD_DRUGS];

const MAGICAL_ALCOHOL_ICONS = {
  "hanseath-rock-stout": "icons/magic/earth/construct-stone-golem.webp",
  "glitter-mead": "icons/magic/life/heart-cross-green.webp",
  "ambrosia-ad": "icons/magic/holy/prayer-hands-glowing-yellow.webp",
  "blood-is-victory": "icons/skills/wounds/blood-drip-droplet-red.webp",
  "fey-wine": "icons/magic/life/heart-cross-green.webp",
  "futureen": "icons/magic/lightning/orb-ball-blue.webp",
  "ice-eight-champagne": "icons/magic/water/snowflake-ice-blue.webp",
  "still-storm": "icons/magic/air/wind-vortex-swirl-purple.webp",
  "wine-of-eternity": "icons/magic/unholy/silhouette-robe-evil-power.webp"
};

const DRUG_ICONS = {
  "absinthe": "icons/consumables/potions/bottle-round-corked-green.webp",
  "agony-liquid-pain": "icons/skills/wounds/blood-drip-droplet-red.webp",
  "ayahuasca": "icons/magic/life/heart-cross-green.webp",
  "baccaran": "icons/magic/light/projectiles-star-purple.webp",
  "bee-gee": "icons/magic/light/explosion-star-glow-orange.webp",
  "black-eye": "icons/magic/unholy/silhouette-robe-evil-power.webp",
  "cannabis": "icons/commodities/tech/smoke-bomb-purple.webp",
  "coca-leaf": "icons/magic/life/heart-cross-green.webp",
  "devilweed": "icons/magic/fire/flame-burning-embers-orange.webp",
  "dream-herb": "icons/magic/light/explosion-star-glow-blue-purple.webp",
  "fey-food": "icons/magic/holy/prayer-hands-glowing-yellow.webp",
  "inebriating-mint": "icons/magic/acid/dissolve-pool-bubbles.webp",
  "ink-drug": "icons/magic/unholy/silhouette-robe-evil-power.webp",
  "luhix": "icons/magic/fire/explosion-fireball-small-orange.webp",
  "mandrake-root": "icons/magic/life/heart-cross-purple-orange.webp",
  "mordayn-vapor": "icons/commodities/tech/smoke-bomb-purple.webp",
  "mushroom-powder": "icons/magic/lightning/orb-ball-blue.webp",
  "poppy": "icons/magic/life/heart-area-circle-red-green.webp",
  "psilocybe": "icons/magic/light/explosion-star-glow-blue-purple.webp",
  "redflower-leaf": "icons/magic/fire/flame-burning-campfire-orange.webp",
  "slannish": "icons/consumables/potions/potion-flask-corked-blue.webp",
  "terran-brandy": "icons/magic/light/beam-rays-yellow-blue.webp",
  "tobacco": "icons/commodities/tech/smoke-bomb-purple.webp",
  "vodare": "icons/magic/fire/flame-burning-embers-orange.webp",
  "white-magnolia": "icons/magic/light/explosion-star-glow-blue-purple.webp"
};

const STYLE_ICONS = {
  beer: "icons/consumables/potions/potion-flask-corked-orange.webp",
  cider: "icons/consumables/potions/potion-flask-corked-orange.webp",
  wine: "icons/consumables/potions/potion-flask-corked-blue.webp",
  champagne: "icons/magic/light/explosion-star-glow-blue-purple.webp",
  liquor: "icons/commodities/materials/liquid-orange.webp"
};

export const AD_ICONS = Object.freeze(
  Object.fromEntries(
    AD_GEAR.map(item => [
      item.id,
      MAGICAL_ALCOHOL_ICONS[item.id]
        ?? DRUG_ICONS[item.id]
        ?? (item.id === "goblin-boblin" ? "icons/consumables/potions/bottle-round-corked-green.webp"
          : item.id === "evermead" ? "icons/magic/light/explosion-star-glow-orange.webp"
          : item.id === "fireball-liquor" ? "icons/magic/fire/flame-burning-embers-orange.webp"
          : item.id === "elverquisst" ? "icons/magic/light/beam-rays-yellow-blue.webp"
          : STYLE_ICONS[item.alcoholStyle] ?? "icons/consumables/potions/potion-flask-corked-orange.webp")
    ])
  )
);
