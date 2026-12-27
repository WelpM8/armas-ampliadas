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
  { level: 7, en: "Disadvantage on Str, Dex & Con; +1 Exhaustion", es: "Desventaja en Fuerza, Destreza y Constitución; +1 Cansancio" },
  { level: 8, en: "Lose all proficiency bonuses (attacks & spells)", es: "Pierde todos los bonificadores de competencia (ataques y conjuros)" },
  { level: 9, en: "Hard to stand (DC 10 Dex save or Prone); +1 Exhaustion", es: "Difícil mantenerse en pie (DES CD 10 o Derribado); +1 Cansancio" },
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

/** El alcohol como sustancia: lo que se apunta cuando beber se hace costumbre (`engine/drinking.mjs`). Regla de la casa. */
export const ALCOHOL = Object.freeze({ id: "alcohol", es: "Alcohol", en: "Alcohol", source: "house", dc: 11, saveAbility: "con", intoxLevel: 0, addiction: "medium" });
/** Nivel de ebriedad que cuenta como pasarse, y el de la resaca mala; días seguidos hasta la salvación, su CD, y horas de resaca. */
export const DRINKING = Object.freeze({ heavy: 3, veryHeavy: 6, habit: 3, habitDC: 11, hangoverHours: 8 });

const MUG_ALCOHOL = [
  // Beer (p.5) — Jug wholesale -> mug retail approx
  ["bitter-black", "Bitter Black", "Negra amarga", "common", 0.2, 9, "beer", "A very dark, heavy stout traditionally served at room temperature (Intoxication DC 9).", "Cerveza stout muy oscura y densa servida tradicionalmente a temperatura ambiente (Intoxicación CD 9)."],
  ["bleak-stout", "Bleak Stout", "Stout sombría", "common", 0.3, 11, "beer", "A dark brown stout with nearly double the usual alcohol content, a sharply bitter body, and a lingering chocolate aftertaste (Intoxication DC 11).", "Stout marrón oscura con casi el doble de graduación alcohólica habitual, cuerpo muy amargo y un intenso regusto a chocolate (Intoxicación CD 11)."],
  ["dragons-breath-ale", "Dragon's Breath Ale", "Aliento de dragón", "common", 0.1, 9, "beer", "A bitter dark beer notorious across taverns for its foul, sulfurous smell (Intoxication DC 9).", "Cerveza negra amarga famosa en todas las tabernas por su olor fétido y penetrante (Intoxicación CD 9)."],
  ["goblin-boblin", "Goblin Boblin", "Boblin trasgo", "common", 0.05, 8, "beer", "Goblins call this awful brew 'boblin,' while other humanoids call it 'goblin piss.' Only the sheer amount of water in it keeps it from being outright poisonous (Intoxication DC 8).", "Los trasgos llaman «boblin» a este brebaje infame, mientras que otros humanoides lo llaman «meado de trasgo». Solo la enorme proporción de agua evita que resulte venenoso (Intoxicación CD 8)."],
  ["golden-sands-ale", "Golden Sands Ale", "Arenas doradas", "common", 0.12, 9, "beer", "A smooth, popular ale brewed in three distinct varieties—classic, gold, and orange—all sold at the same price (Intoxication DC 9).", "Cerveza suave y apreciada que se elabora en tres variedades —clásica, dorada y naranja— al mismo precio (Intoxicación CD 9)."],
  ["halflings-best", "Halfling's Best", "La mejor del mediano", "common", 0.2, 11, "beer", "An ink-black beer that surprises first-time drinkers with its rich, sweet, and fruity flavor (Intoxication DC 11).", "Cerveza negra como la tinta que sorprende a quien la prueba por su sabor dulce y marcadamente afrutado (Intoxicación CD 11)."],
  ["north-brew", "North Brew", "Brebaje del norte", "common", 0.06, 9, "beer", "A dark amber beer and one of the cheapest brews on the market that won't actually poison you (Intoxication DC 9).", "Cerveza ámbar oscura; una de las bebidas más baratas que puedes comprar sin riesgo de envenenarte (Intoxicación CD 9)."],
  ["old-one-eye", "Old One Eye", "Viejo tuerto", "common", 0.12, 9, "beer", "A fiery red lager rumored to be brewed with hot peppers for an extra kick (Intoxication DC 9).", "Lager de color rojo intenso que, según los rumores, se fermenta con chiles picantes (Intoxicación CD 9)."],
  ["purple-noble", "Purple Noble", "Noble púrpura", "uncommon", 0.4, 9, "beer", "A crystal-clear status-symbol ale infused with hidden flavors that change every year; nobles boast of identifying the vintage by taste alone. Despite its name, it has no purple tint—its origin is told in at least forty contradictory ballads (Intoxication DC 9).", "Cerveza cristalina de prestigio con sabores ocultos que cambian cada año; los nobles presumen de distinguir la añada al probarla. No tiene color púrpura y el origen de su nombre aparece en al menos cuarenta baladas contradictorias (Intoxicación CD 9)."],
  ["shadowdark-ale", "Shadowdark Ale", "Cerveza sombraoscura", "common", 0.14, 9, "beer", "A frothy, brown ale commonly poured in frontier taverns and waystations (Intoxication DC 9).", "Cerveza marrón espumosa habitual en tabernas fronterizas y posadas de camino (Intoxicación CD 9)."],
  ["wizards-choice-ale", "Wizard's Choice Ale", "Elección del mago", "common", 0.12, 11, "beer", "A yeasty red beer favored by apprentice spellcasters and academy scholars (Intoxication DC 11).", "Cerveza roja con abundante levadura, muy popular entre aprendices de magia y eruditos (Intoxicación CD 11)."],

  // Cider (p.6)
  ["hill-cider", "Hill Cider", "Sidra de la colina", "common", 0.24, 12, "cider", "A dark orange cider fermented with apples and a secret blend of orchard fruits, packing as much alcohol as a strong wine (Intoxication DC 12).", "Sidra de color naranja oscuro fermentada con manzanas y una mezcla secreta de frutas, tan alcohólica como un vino fuerte (Intoxicación CD 12)."],
  ["knee-cracker-cider", "Knee Cracker Cider", "Sidra quiebrarrodillas", "common", 0.05, 11, "cider", "The most widely available cider in the realm—cheap, gritty, and wildly inconsistent in flavor from cask to cask (Intoxication DC 11).", "La sidra más fácil de encontrar: barata, áspera y de sabor muy irregular de un tonel a otro (Intoxicación CD 11)."],
  ["troll-pear-cider", "Troll Pear Cider", "Sidra pera de trol", "uncommon", 0.5, 11, "cider", "An exclusive, richly flavored pear cider. Nobody quite explains what pears have to do with trolls, yet the name caught on—and for those who can afford it, it is the finest cider to be found (Intoxication DC 11).", "Sidra de pera tan exclusiva como sabrosa. Nadie explica qué tienen que ver las peras con los troles, pero el reclamo funcionó y, para quien puede pagarla, es la mejor sidra existente (Intoxicación CD 11)."],
  ["vilhoun-cider", "Vilhoun Cider", "Sidra de Vilhoun", "common", 0.3, 11, "cider", "A remarkably smooth cider prized for its bold cherry flavor and traditionally served piping hot (Intoxication DC 11).", "Sidra muy suave famosa por su intenso sabor a cereza, servida tradicionalmente bien caliente (Intoxicación CD 11)."],

  // Wine (p.6-7)
  ["abbey-red", "Abbey Red", "Tinto de abadía", "common", 0.6, 10, "wine", "A red wine produced by various abbeys and monasteries to fund their way of life; each vintage differs slightly, and connoisseurs favor their own preferred abbey (Intoxication DC 10).", "Vino tinto elaborado por distintas abadías y monasterios para sostener sus órdenes; cada casa produce un matiz propio y los entendidos tienen su abadía favorita (Intoxicación CD 10)."],
  ["bloodwine-raisin", "Bloodwine (Raisin)", "Vino de sangre (pasa)", "common", 0.6, 10, "wine", "A hearty, deep-red wine rumored to be pressed from grapes grown over old battlefields—a tale most drinkers hope is untrue (Intoxication DC 10).", "Vino muy robusto de color rojo profundo que, según se dice, procede de viñedos cultivados sobre antiguos campos de batalla; algo que todos esperan que sea falso (Intoxicación CD 10)."],
  ["clarry-wine", "Clarry", "Clarry", "common", 0.3, 9, "wine", "A generic table wine, often watered down and sweetened with honey to make it palatable (Intoxication DC 9).", "Vino de mesa genérico, habitualmente rebajado con agua y endulzado con miel (Intoxicación CD 9)."],
  ["evermead", "Evermead", "Hidromiel eterno (Evermead)", "rare", 30, 15, "wine", "A shimmering golden elven mead brewed in secret and aged for a century. Every cup tastes identical—a flawless balance of sweetness, spice, and smoke—and elves on every plane of existence are rumored to brew it the exact same way (Intoxication DC 15).", "Hidromiel élfico dorado y centelleante, fermentado en secreto y añejado cien años. Cada copa sabe exactamente igual —un equilibrio perfecto de dulzor, especias y humo— y se rumorea que los elfos de todos los planos lo elaboran de idéntica forma (Intoxicación CD 15)."],
  ["far-ridge-red", "Far Ridge Red", "Tinto de Cresta Lejana", "common", 0.36, 10, "wine", "A sweet, rose-tinted dessert wine that boasts of a secret blend of grapes from across the world, though refined palates suspect it is mostly sugar masking watered wine (Intoxication DC 10).", "Vino dulce de postre, más rosado que tinto, que presume de mezclar uvas de todo el mundo, aunque los paladares exigentes sospechan que es azúcar ocultando agua (Intoxicación CD 10)."],
  ["fire-wine", "Fire Wine", "Vino de fuego", "common", 0.3, 12, "wine", "An extremely strong, fiercely spiced wine widely reputed to possess medicinal qualities (Intoxication DC 12).", "Vino extremadamente fuerte y especiado al que se atribuyen propiedades medicinales (Intoxicación CD 12)."],
  ["glowfire-wine", "Glowfire Wine", "Vino luzfuego", "uncommon", 0.42, 10, "wine", "A pale chartreuse wine that emits a faint luminescence in darkness and carries a pronounced pear flavor (Intoxication DC 10).", "Vino verde pálido con una tenue luminiscencia en la oscuridad y un marcado sabor a pera (Intoxicación CD 10)."],
  ["highdusk-dark", "Highdusk Dark", "Oscuro de Ocaso Alto", "uncommon", 3, 12, "wine", "An almost ink-black sweet spiced wine with a remarkably high alcohol content (Intoxication DC 12).", "Vino especiado dulce casi negro y de altísima graduación alcohólica (Intoxicación CD 12)."],
  ["mead-ad", "Mead", "Hidromiel", "common", 0.36, 9, "wine", "Pure honey wine, notoriously temperamental to ferment without spoiling; its price reflects the craft required and its distinct acquired taste (Intoxication DC 9).", "Vino elaborado únicamente con miel, difícil de fermentar sin que se estropee; su precio refleja la dificultad de producción y su sabor adquirido (Intoxicación CD 9)."],
  ["redwood-dry", "Redwood Dry", "Seco de Secuoya", "common", 0.36, 10, "wine", "A very dry fortified red wine with bold, lingering notes of oak wood and wild berries (Intoxication DC 10).", "Vino tinto generoso muy seco con intensas notas de madera y bayas silvestres (Intoxicación CD 10)."],
  ["special-vat", "Special Vat", "Cuba especial", "common", 0.45, 12, "wine", "A pale fortified red wine that leaves the drinker's lips and tongue slightly numb and tingly, tasting of grapes, strawberries, and raspberries (Intoxication DC 12).", "Vino tinto generoso pálido que deja labios y lengua ligeramente entumecidos y con un cosquilleo, con sabor a uva, fresa y frambuesa (Intoxicación CD 12)."],
  ["table-wine", "Table Wine", "Vino de mesa", "common", 0.16, 8, "wine", "Only slightly better than bulk cooking wine, this cheap watered-down vintage is bought purely for intoxication over cost or flavor (Intoxication DC 8).", "Apenas mejor que el vino de cocina a granel, este vino aguado y barato se compra pensando solo en emborracharse al menor coste (Intoxicación CD 8)."],
  ["temple-under-rock", "Temple-Under-Rock Wine", "Vino del Templo Bajo Roca", "rare", 1, 12, "wine", "A rare fortified wine imported from Underdark sources and always kept in opaque ceramic vessels, as light quickly ruins its taste and signature green glow. Rumor claims it is brewed from mushrooms that have never seen daylight (Intoxication DC 12).", "Raro vino generoso importado del Underdark y conservado siempre en vasijas cerámicas opacas, pues la luz apaga su brillo verde y estropea su sabor. Se rumorea que se elabora con hongos que jamás vieron la luz del sol (Intoxicación CD 12)."],
  ["topaz-wine", "Topaz Wine", "Vino topacio", "common", 0.36, 10, "wine", "A yellow-amber wine, slightly dry and well-balanced, distinguished by a warm nutty finish (Intoxication DC 10).", "Vino amarillo ambarino, ligeramente seco y equilibrado, con un característico sabor a nuez (Intoxicación CD 10)."],
  ["spiced-wine", "Spiced Wine", "Vino especiado", "common", 0.3, 10, "wine", "A catch-all name for regional mulled and spiced wines warmed with cloves, cinnamon, and citrus across city-states (Intoxication DC 10).", "Denominación general para la gran variedad de vinos especiados y calientes elaborados en distintas regiones y ciudades-estado (Intoxicación CD 10)."],
  ["westgate-ruby", "Westgate Ruby", "Rubí de Puerta del Oeste", "common", 0.24, 10, "wine", "A bold crimson wine with a slightly bitter edge, widely regarded as the standard vintage respectable enough to serve guests (Intoxication DC 10).", "Vino carmesí intenso de final ligeramente amargo, uno de los caldos más habituales que se consideran dignos de servir a los invitados (Intoxicación CD 10)."],
  ["winter-wine", "Winter Wine", "Vino invernal", "uncommon", 0.54, 12, "wine", "A very strong, very sweet pale purple-blue fortified wine available only in summer when polar trade passes thaw (Intoxication DC 12).", "Vino generoso azul violáceo pálido, muy fuerte y muy dulce, que solo llega en verano al abrirse los pasos comerciales polares (Intoxicación CD 12)."],

  // Champagne (p.7-8)
  ["gladfeet-woods-champagne", "Gladfeet Woods Champagne", "Champán Bosques de Piesalegres", "uncommon", 0.5, 11, "champagne", "The most exclusive halfling champagne from Gladfeet vineyard, favored by nobles and second in rarity only to Ice Ten. Every bottle contains a one-inch wooden cube—how halflings fit a cube wider than the bottleneck inside remains a mystery (Intoxication DC 11).", "El champán mediano más exclusivo del viñedo Piesalegres, predilecto de los nobles y solo superado en rareza por Hielo Diez. Cada botella encierra un cubo de madera de una pulgada más ancho que el cuello; cómo lo introducen sigue siendo un misterio (Intoxicación CD 11)."],
  ["ice-ten-champagne", "Ice Ten Champagne", "Champán Hielo Diez", "rare", 5, 11, "champagne", "A pale blue champagne from the Vonnegut vineyards, hailed as the finest in existence. Its halfling vintners claim the grapes came from 'elsewhere,' refusing to elaborate—yet no known grape yields light blue champagne of such perfect fizz (Intoxication DC 11).", "Champán azul pálido de los viñedos Vonnegut, considerado el mejor del mundo. Los medianos aseguran que sus uvas vinieron de «otra parte» sin dar más detalles, y ninguna uva conocida produce burbujas tan perfectas de ese color (Intoxicación CD 11)."],
  ["lilly-and-boar", "Lilly and Boar Champagne", "Champán Lirio y Jabalí", "common", 0.36, 11, "champagne", "True halfling-crafted sparkling wine from Lilly and Boar, the largest halfling champagne vineyard (Intoxication DC 11).", "Auténtico champán mediano de Lirio y Jabalí, el mayor viñedo productor de espumosos auténticos de la comarca (Intoxicación CD 11)."],
  ["tall-champagne-crock", "Tall Champagne \"Crock\"", "Champán alto «Crock»", "common", 0.24, 12, "champagne", "Any sparkling wine not crafted by halflings—derided by them as 'crock' or called 'shelf champagne' by commoners. Makers boost its alcohol content to mask its slightly off color, fizz, and taste (Intoxication DC 12).", "Todo champán no elaborado por medianos; llamado «crock» por ellos y «espumoso de estantería» por el vulgo. Sus productores aumentan el alcohol para disimular el color, las burbujas y el sabor irregulares (Intoxicación CD 12)."],
  ["zyggies-bubbly", "Zyggies Bubbly", "Burbujeante de Zyggie", "common", 0.3, 11, "champagne", "A gnome-made sparkling wine allegedly fermented without grapes—barely better than 'crock' and carrying a faint odor of flammable oil (Intoxication DC 11).", "Champán elaborado por gnomos que afirman haberlo fermentado sin uvas; apenas supera al «crock» y desprende un ligero olor a aceite inflamable (Intoxicación CD 11)."],

  // Liquor (p.8-9)
  ["cherry-fire", "Cherry Fire", "Fuego de cereza", "common", 0.42, 11, "liquor", "A sweet cherry liquor packed with a sharp, warming spice kick (Intoxication DC 11).", "Licor de cereza con un intenso y picante golpe especiado (Intoxicación CD 11)."],
  ["death-wish", "Death Wish", "Deseo de muerte", "uncommon", 3, 12, "liquor", "A pale yellow liquor always served with a mouse skull inside or beside the glass, smelling distinctly of sunflower oil (Intoxication DC 12).", "Licor amarillo pálido servido siempre con un cráneo de ratón y un marcado aroma a aceite de girasol (Intoxicación CD 12)."],
  ["elquesstria", "Elquesstria", "Elquesstria", "uncommon", 7.6, 10, "liquor", "A generic trade name for weak elven liquors produced for export by non-elven distributors; most are regional gins smelling like a forest after heavy rain (Intoxication DC 10).", "Nombre genérico para licores élficos suaves elaborados para exportación por distribuidores no élficos; casi todos son ginebras con aroma a bosque tras la lluvia (Intoxicación CD 10)."],
  ["elverquisst", "Elverquisst", "Elverquisst", "rare", 100, 13, "liquor", "A rare, costly elven liquor said to be distilled from sunlight and rare berries. Used sparingly in elven rituals, rarely exported, and always stored in glass (Intoxication DC 13).", "Raro y costoso licor élfico que se dice destilado de luz solar y bayas exóticas. Se emplea con mesura en rituales élficos, rara vez se exporta y se guarda siempre en vidrio (Intoxicación CD 13)."],
  ["fireball-liquor", "Fireball", "Bola de fuego (licor)", "common", 3, 11, "liquor", "A fiery cinnamon schnapps originally marketed to spellcasters; though it never quite caught on, it lingers on tavern shelves as a novelty (Intoxication DC 11).", "Aguardiente picante de canela comercializado originalmente para lanzadores de conjuros; hoy ocupa los estantes de las tabernas más como curiosidad que por gusto (Intoxicación CD 11)."],
  ["flindmaker", "Flindmaker", "Forjaflinds", "common", 3, 12, "liquor", "A clear liquor smelling faintly of rotten eggs, originally brewed by gnolls and adopted by barbarian tribes and hill giant clans as a rite of passage—or to start a feast, 'because everything else will taste better' (Intoxication DC 12).", "Licor transparente con ligero olor a huevo podrido, creado por gnolls y adoptado por tribus bárbaras y gigantes de las colinas como rito de paso o para abrir festines, «porque todo lo demás sabrá mejor» (Intoxicación CD 12)."],
  ["hog-piss", "Hog Piss", "Meado de jabalí", "common", 0.66, 10, "liquor", "An eloquently named swill ranked among the cheapest liquors known; it tastes awful, leaves horrendous hangovers, and is often distilled 'out back' (Intoxication DC 10).", "Aguachirri de nombre elocuente y precio ínfimo; sabe fatal, deja resacas atroces y suele destilarse en la trastienda (Intoxicación CD 10)."],
  ["kumiss", "Kumiss", "Kumis", "common", 0.65, 10, "liquor", "Fermented horse-milk liquor rarely sold outside certain steppe regions, notorious for its deeply 'acquired' taste (Intoxication DC 10).", "Licor débil de leche de yegua fermentada, poco común fuera de ciertas regiones esteparias y de sabor decididamente adquirido (Intoxicación CD 10)."],
  ["seawine", "Seawine", "Vino de mar", "uncommon", 5.3, 14, "liquor", "Not wine at all, but a fiercely potent, highly flammable grain alcohol distilled from saltwater-swamp and coastal starches; drunk solely for its kick, never its taste (Intoxication DC 14).", "Pese al nombre, no es vino sino un alcohol de grano fortísimo y muy inflamable destilado de almidones de marisma costera; se bebe por su potencia extrema, jamás por su sabor (Intoxicación CD 14)."],
  ["shasta", "Shasta", "Shasta", "uncommon", 4.3, 13, "liquor", "Cheap brewed sake spiked with grain alcohol and extracts until it is barely sake—drunk by merchants pretending to have refined taste, though undeniably potent (Intoxication DC 13).", "Sake barato fermentado y adulterado con alcohol de grano y extractos; lo beben mercaderes que fingen tener paladar refinado, aunque su potencia es innegable (Intoxicación CD 13)."],
  ["vodka-ad", "Vodka", "Vodka", "common", 5.3, 11, "liquor", "Medium-quality spirit distilled from potatoes, rye, or root starches; top-shelf bottles fetch twenty times the price (Intoxication DC 11).", "Destilado de calidad media elaborado con patata, centeno o almidón de raíz; las mejores botellas llegan a costar veinte veces más (Intoxicación CD 11)."],
  ["white-eye-whiskey", "White Eye Whiskey", "Whisky Ojo Blanco", "uncommon", 8, 12, "liquor", "A perfectly aged, smoky whiskey stamped with a large blind eye and supposedly brewed by the famous pirate White Eye—whom nobody has ever heard of (Intoxication DC 12).", "Whisky ahumado y perfectamente añejado, sellado con un gran ojo ciego y atribuido al famoso pirata Ojo Blanco, de quien nadie ha oído hablar jamás (Intoxicación CD 12)."],
  ["zzar", "Zzar", "Zzar", "uncommon", 4, 12, "liquor", "A heavily fortified sherry wine rumored to taste even better in salty sea air, making it the favored drink of pirates and maritime merchants (Intoxication DC 12).", "Vino de jerez muy fortificado que, según dicen, sabe mejor con la brisa salada del mar; bebida predilecta de piratas y mercaderes marinos (Intoxicación CD 12)."]
].map(([id, en, es, rarity, cost, dc, style, enDesc, esDesc]) => ({
  id, en, es,
  kind: "consumable", subtype: "potion", folder: "potions",
  book: "alcoholDrugs", rarity, cost, weight: 1,
  dc, saveAbility: "con", intoxLevel: dc >= 17 ? 2 : 1, alcoholStyle: style, // grado Extremo: el doble
  enDesc, esDesc
}));

const MAGICAL_ALCOHOL = [
  {
    id: "hanseath-rock-stout", en: "Hanseath Rock Stout", es: "Stout pétrea de Hanseath",
    rarity: "uncommon", cost: 250, dc: 12, intoxLevel: 1,
    use: { type: "utility", range: "self", affects: "self" },
    enDesc: "A potent enchanted stout brewed by dwarven clerics of Hanseath. Acts as a Potion of Stone Giant Strength (Strength becomes 23 for 1 hour) and requires a DC 12 Constitution saving throw against intoxication.",
    esDesc: "Potente stout encantada elaborada por clérigos enanos de Hanseath. Actúa como una Poción de fuerza de gigante de piedra (Fuerza 23 durante 1 hora) y exige una salvación de Constitución CD 12 contra intoxicación."
  },
  {
    id: "glitter-mead", en: "Glitter Mead", es: "Hidromiel reluciente",
    rarity: "uncommon", cost: 150, dc: 11, intoxLevel: 1,
    use: { type: "heal", range: "self", affects: "self", heal: [4, 4, 4] },
    enDesc: "A sparkling enchanted mead crafted by clerics of Garl Glittergold. Acts as a Potion of Greater Healing (restores 4d4 + 4 HP) and requires a DC 11 Constitution saving throw against intoxication.",
    esDesc: "Hidromiel encantado y reluciente elaborado por clérigos de Garl Glittergold. Actúa como una Poción de curación mayor (restaura 4d4 + 4 PG) y exige una salvación de Constitución CD 11 contra intoxicación."
  },
  {
    id: "ambrosia-ad", en: "Ambrosia", es: "Ambrosía",
    rarity: "rare", cost: 1000, dc: 15, intoxLevel: 1,
    extra: { type: "save", ability: "con", dc: 16, range: "self", affects: "self", damage: [[2, 12, "acid"]] },
    enDesc: "Distilled joy from the Plane of Celestia. Evil creatures do not get intoxicated—instead they take 13 (2d12) acid damage (DC 16 Con half), tasting 'sorrow mixed with regret.' Neutral drinkers experience only a fine grain alcohol (DC 15 Con intoxication). Good drinkers gain advantage on their next Charisma saving throw and +1 to their next spell save DC within 10 minutes (DC 15 Con intoxication).",
    esDesc: "Alegría destilada del Plano de Celestia. Las criaturas malvadas no se embriagan, sino que sufren 13 (2d12) de daño de ácido (CON CD 16 mitad) y la describen como «pena mezclada con remordimiento». Las neutrales solo notan un fino alcohol de grano (Intoxicación CON CD 15). Las buenas obtienen ventaja en su próxima salvación de Carisma y +1 a la CD de su siguiente conjuro en 10 minutos (Intoxicación CON CD 15)."
  },
  {
    id: "blood-is-victory", en: "Blood is Victory", es: "La sangre es victoria",
    rarity: "uncommon", cost: 400, dc: 12, intoxLevel: 1, damage: "2d6+6", damageType: "acid",
    enDesc: "An anti-illithid brew created by the gith (DC 12 Con intoxication). For 8 hours, any creature not immune to acid that tastes the drinker's blood takes 13 (2d6 + 6) acid damage and must make a DC 14 Cha save or be stunned until the end of its next turn; illithids consuming a laced brain instead face a DC 17 Con save or are incapacitated for 2d3 rounds (on success, 4 intoxication levels and no psionics for 2d3 rounds). After 8 hours, the drinker makes a DC 14 Con save or is poisoned until a long rest.",
    esDesc: "Brebaje gith contra ilícidos (Intoxicación CON CD 12). Durante 8 horas, toda criatura no inmune al ácido que pruebe la sangre del bebedor sufre 13 (2d6 + 6) de daño de ácido y debe superar CAR CD 14 o quedar aturdida hasta el final de su siguiente turno; los ilícidos que devoren su cerebro deben superar CON CD 17 o quedar incapacitados 2d3 asaltos (con éxito, sufren 4 niveles de intoxicación sin poder usar psiónica 2d3 asaltos). Pasadas 8 horas, el bebedor supera CON CD 14 o queda envenenado hasta un descanso largo."
  },
  {
    id: "fey-wine", en: "Fey Wine", es: "Vino feérico",
    rarity: "veryRare", cost: 1500, dc: 15, intoxLevel: 2,
    enDesc: "Enchanted wine from the Fey Realm designed to befuddle mortals; loses its magic 24 hours after leaving the Feywild. Fey, elves, gnomes, and half-elves are immune. Others face a DC 15 Con save or gain 2 intoxication levels, suffering disadvantage on saves against fey charms, enchantments, and emotional control while intoxicated.",
    esDesc: "Vino encantado del Reino Feérico pensado para embelesar mortales; pierde su magia tras un día fuera del Reino Feérico. Feéricos, elfos, gnomos y semielfos son inmunes. Los demás superan Intoxicación CON CD 15 o ganan 2 niveles y sufren desventaja en salvaciones contra encantamientos y hechizos feéricos mientras estén intoxicados."
  },
  {
    id: "futureen", en: "Futureen", es: "Futureen",
    rarity: "rare", cost: 900, dc: 12, intoxLevel: 1,
    enDesc: "A 1-gallon glass jug of precognitive wine brewed by cloud or storm giants. Must be drunk within 12 seconds: DC 12 Con save or gain 3 intoxication levels and fall unconscious 1d10 rounds; on success, gain 1 level and advantage on all melee, ranged, and spell attacks for 1d4 rounds (or on one 1-action skill check out of combat), followed by DC 14 Con or poisoned 1 hour. Giants only face DC 11 Con with disadvantage (1 intoxication level on failure).",
    esDesc: "Garrafa de vidrio de 1 galón de vino precognitivo elaborado por gigantes de las nubes o de las tormentas. Debe beberse en 12 segundos: Intoxicación CON CD 12 o 3 niveles e inconsciente 1d10 asaltos; con éxito, 1 nivel y ventaja en ataques cuerpo a cuerpo, a distancia o de conjuro durante 1d4 asaltos (o en una prueba de habilidad de 1 acción fuera de combate), seguido de CON CD 14 o envenenado 1 hora. Los gigantes solo tiran CON CD 11 con desventaja (1 nivel si fallan)."
  },
  {
    id: "ice-eight-champagne", en: "Ice Eight Champagne", es: "Champán Hielo Ocho",
    rarity: "veryRare", cost: 2500, dc: 14, intoxLevel: 1, damage: "2d12", damageType: "cold",
    uses: { max: "3", recovery: [], autoDestroy: true },
    extra: { type: "save", ability: "con", dc: 14, range: 60, area: ["radius", 30], affects: "creature", damage: [[4, 12, "cold"]] },
    enDesc: "Coal-black Vonnegut bottle holding 3 doses that glow pink-red when poured. Drinking (DC 14 Con): failure inflicts 1 intoxication level and Slow for 3d12 min; success still intoxicates. For 1 hour, the drinker deals 13 (2d12) cold to worn gear/skin and 2d12 cold on unarmed strikes or grabs, and can freeze 3 cu ft of still liquid per action (+1 cu ft/round, 2d12 cold/round to trapped creatures). Breaking or pouring the bottle violently detonates 39 (4d12 + 12) cold in a 30-ft radius (DC 14 Con half).",
    esDesc: "Botella de cristal negro carbón de los Vonnegut con 3 dosis que brillan en rojo rosado al servirse. Al beber (CON CD 14): si falla sufre 1 nivel de intoxicación y Ralentizar 3d12 min; si supera solo se intoxica. Durante 1 hora inflige 13 (2d12) de frío a su equipo/piel y 2d12 de frío al golpear o agarrar con las manos, y puede congelar 3 pies cúbicos de líquido estancado por acción (+1 pie³/asalto, 2d12 frío/asalto a atrapados). Romper o verter la botella de golpe detona 39 (4d12 + 12) de frío en un radio de 30 pies (CON CD 14 mitad)."
  },
  {
    id: "still-storm", en: "Still Storm", es: "Tormenta quieta",
    rarity: "veryRare", cost: 2000, dc: 13, intoxLevel: 1,
    enDesc: "Distilled from the milky rain that falls on the Upper Planes when a great champion of good dies (DC 13 Con intoxication). Cures all fear, despair, horror, and insanity, frees the drinker from unwilling magical control, and grants 1 hour of immunity to mind-, emotion-, and control-affecting spells or effects.",
    esDesc: "Destilado de la lluvia lechosa que cae en los Planos Superiores al morir un gran campeón del bien (Intoxicación CON CD 13). Cura todo miedo, desesperación, horror y locura, libera de cualquier control mágico involuntario y otorga 1 hora de inmunidad a conjuros y efectos mentales, emocionales o de control."
  },
  {
    id: "wine-of-eternity", en: "Wine of Eternity", es: "Vino de la eternidad",
    rarity: "legendary", cost: 10000, dc: 20, intoxLevel: 0,
    enDesc: "Illithid Underdark wine tasting of fermented cherries and copper (harmless to undead, constructs, and illithids). On contact with blood or taste, roll d100 <= Con mod + Wis mod + Level/CR (advantage if sleep/poison resistant; -1 per year). Success grants permanent immunity; failure induces eternal sleep (broken only by Wish or an annual d100 roll, where 1 always wakes), pausing poisons/diseases and removing needs. Waking after 1+ years via save casts Greater Restoration, Heal, and Regeneration.",
    esDesc: "Vino ilícido del Underdark con sabor a cereza fermentada y cobre (inocuo para no muertos, constructos e ilícidos). Al probarlo o tocar la sangre, tira d100 <= mod. CON + mod. SAB + Nivel/VD (ventaja si resiste sueño/veneno; -1 cada año). El éxito otorga inmunidad permanente; el fallo sume en un sueño eterno (solo roto por Deseo o la tirada anual, donde 1 siempre despierta), pausando venenos/enfermedades y necesidades vitales. Despertar tras 1+ años por salvación aplica Restablecimiento mayor, Curar y Regeneración."
  }
].map(m => ({
  ...m,
  kind: "consumable", subtype: "potion", folder: "potions",
  book: "alcoholDrugs", weight: 1, saveAbility: "con"
}));

export const AD_ALCOHOL = [...MUG_ALCOHOL, ...MAGICAL_ALCOHOL];

export const AD_DRUGS = [
  ["absinthe", "Absinthe", "Ajenjo (Absenta)", "uncommon", 5.4, 10, "wis", "negligible", 1, false,
    "Anise- and wormwood-infused spirit whose addicts take 1 Cha damage instead of 1 Dex (Negligible risk, +1 Intox, Wis DC 10). Initial: disadvantage on Wis checks/saves 2d6 min. Secondary: +1 to Wis (50%) or Cha (50%) checks 30 min. Side: after 1h, DC 12 Cha or -1d4 Dex until short rest. Overdose (>6 doses/12h): DC 10 Con (+2/extra dose) or incapacitated 1d6h.",
    "Licor de anís y ajenjo cuyos adictos sufren 1 daño a CAR en lugar de DES (Riesgo despreciable, +1 Intox., SAB CD 10). Inicial: desventaja en pruebas/salvaciones de SAB 2d6 min. Secundario: +1 a pruebas de SAB (50 %) o CAR (50 %) 30 min. Efecto secundario: tras 1 h, CAR CD 12 o -1d4 DES hasta descanso corto. Sobredosis (>6 dosis/12h): CON CD 10 (+2/dosis extra) o incapacitado 1d6 h."],
  ["agony-liquid-pain", "Agony (Liquid Pain)", "Agonía (dolor líquido)", "legendary", 200, 16, "con", "extreme", 2, false,
    "Thick reddish liquid distilled from tortured essence (Extreme risk, +2 Intox, Con DC 16). Initial: stunned 1d4+1 rounds, then slowed 1d6 min. Secondary: +1d4+1 Cha for 1d10+50 min. Side: intense pleasure for 1d4h. Overdose (>1 dose/24h): DC 14 Con or incapacitated 1d4h.",
    "Espeso líquido rojizo destilado de la esencia del dolor (Riesgo extremo, +2 Intox., CON CD 16). Inicial: aturdido 1d4+1 asaltos y luego ralentizado 1d6 min. Secundario: +1d4+1 CAR durante 1d10+50 min. Efecto secundario: placer intenso 1d4 h. Sobredosis (>1 dosis/24h): CON CD 14 o incapacitado 1d4 h."],
  ["ayahuasca", "Ayahuasca", "Ayahuasca", "uncommon", 7, 14, "str", "low", 1, false,
    "Bitter, salty shamanic vine brew (Low risk, +1 Intox, Str DC 14). Initial: DC 8 Str or incapacitated 2d3h. Secondary (30 min): +1 intoxication and DC 10 Str to do anything beyond sitting/lying/walking slowly (fail = prone) with wild visions 30 min. Side: DC 12 Con or poisoned 1h. Overdose (>1 dose/week): DC 14 Con or 21 (6d6) poison (half on success).",
    "Brebaje chamánico de liana amarga y salada (Riesgo bajo, +1 Intox., FUE CD 14). Inicial: FUE CD 8 o incapacitado 2d3 h. Secundario (30 min): +1 intoxicación y FUE CD 10 para actuar más allá de sentarse/andar despacio (fallo = derribado) con visiones 30 min. Efecto secundario: CON CD 12 o envenenado 1 h. Sobredosis (>1 dosis/semana): CON CD 14 o 21 (6d6) veneno (mitad si supera)."],
  ["baccaran", "Baccaran", "Baccarán", "rare", 18, 12, "wis", "low", 1, false,
    "Rare dried paste or powder (Low risk, +1 Intox, Wis DC 12). Initial: -1d4 Str. Secondary: +1d4+1 Wis for 1d10+15 min. Side: disadvantage on saves vs illusions. Overdose (>2 doses/24h): 13 (2d12) poison and disadvantage on Int, Wis, and Cha saves for 2d6h.",
    "Rara pasta seca o polvo de ingredientes difíciles de hallar (Riesgo bajo, +1 Intox., SAB CD 12). Inicial: -1d4 FUE. Secundario: +1d4+1 SAB durante 1d10+15 min. Efecto secundario: desventaja en salvaciones contra ilusiones. Sobredosis (>2 dosis/24h): 13 (2d12) veneno y desventaja en salvaciones de INT, SAB y CAR durante 2d6 h."],
  ["bee-gee", "Bee Gee", "Bee Gee (BG)", "rare", 10, 11, "str", "low", 1, false,
    "Svirfneblin rust-colored Underdark mineral dust rubbed on the gums; snorting or swallowing causes instant overdose (Low risk, +1 Intox, Str DC 11). Initial (after 1d3 min): advantage on sight Perception 1d3h. Secondary: -1d4 Wis 1d3h. Side: metals smell like flowers while all else is odorless (2d3h); chronic users get bleeding gums. Overdose (>2/24h): DC 10 Cha (auto-fail if >3) or -1 permanent Cha.",
    "Polvo mineral herrumbroso de los svirfneblin aplicado en las encías; esnifarlo o tragarlo provoca sobredosis (Riesgo bajo, +1 Intox., FUE CD 11). Inicial (tras 1d3 min): ventaja en Percepción visual 1d3 h. Secundario: -1d4 SAB 1d3 h. Efecto secundario: los metales huelen a flores y el resto es inodoro (2d3 h); encías sangrantes en adictos. Sobredosis (>2/24h): CAR CD 10 (fallo automático si >3) o -1 CAR permanente."],
  ["black-eye", "Black Eye", "Ojo negro", "uncommon", 3, 13, "str", "medium", 1, false,
    "Orcish blend of lichen, fungus, and dark mud (Medium risk, +1 Intox, Str DC 13). Initial (3h): double darkvision (or gain 30 ft), disadvantage on Int checks/saves. Secondary (after 1h): 1d12+10 temp HP for 1d10+10 min. Side: blurred vision gives disadvantage on initiative and all ranged attacks. Overdose (3% on repeat within 12h): 10-min indiscriminate barbarian rage, then drop to 0 HP.",
    "Mezcla orca de liquen, hongo y barro oscuro (Riesgo medio, +1 Intox., FUE CD 13). Inicial (3 h): duplica visión en la oscuridad (o gana 30 pies), desventaja en pruebas/salvaciones de INT. Secundario (a la 1 h): 1d12+10 PG temporales durante 1d10+10 min. Efecto secundario: visión borrosa con desventaja en iniciativa y todo ataque a distancia. Sobredosis (3 % al repetir en 12 h): furia indiscriminada de 10 min y luego cae a 0 PG."],
  ["cannabis", "Cannabis", "Cannabis", "common", 0.05, 8, "wis", "negligible", 0.5, false,
    "Widespread psychoactive herb; fey and elves are immune (Negligible risk, +0.5 Intox, Wis DC 8). Initial: disadvantage on Int checks/saves 2d12 min. Secondary: -1 initiative 30 min. Side: disadvantage on saves vs frightened and sleep. Overdose (>6 doses/6h): DC 8 Con or incapacitated 1d4h.",
    "Planta psicoactiva muy extendida; feéricos y elfos son inmunes (Riesgo despreciable, +0,5 Intox., SAB CD 8). Inicial: desventaja en pruebas/salvaciones de INT 2d12 min. Secundario: -1 iniciativa 30 min. Efecto secundario: desventaja contra asustado y sueño. Sobredosis (>6 dosis/6h): CON CD 8 o incapacitado 1d4 h."],
  ["coca-leaf", "Coca Leaf", "Hoja de coca", "uncommon", 0.5, 7, "con", "low", 0.5, false,
    "Tropical leaf chewed against fatigue and altitude (Low risk, +0.5 Intox, Con DC 7). Initial (2d20+10 min): ignore 1 exhaustion level; advantage on checks/saves vs pain, fatigue, or exhaustion. Secondary (5d12 min): 2d4 temp HP and advantage vs sleep. Side: lose temp HP, take 1d3 unpreventable crash damage, and -1 to all saves 1h. Overdose (>6/12h): DC 12 Con or poisoned 2d4h, plus DC 12 Wis or no rest benefits 12h.",
    "Hoja tropical masticada contra la fatiga (Riesgo bajo, +0,5 Intox., CON CD 7). Inicial (2d20+10 min): ignora 1 nivel de cansancio y ventaja contra dolor, fatiga o cansancio. Secundario (5d12 min): 2d4 PG temporales y ventaja contra el sueño. Efecto secundario: pierde los PG temp., sufre 1d3 de daño inevitable y -1 a salvaciones 1 h. Sobredosis (>6/12h): CON CD 12 o envenenado 2d4 h, y SAB CD 12 o sin beneficios de descanso 12 h."],
  ["devilweed", "Devilweed", "Hierba del diablo", "common", 0.6, 12, "cha", "low", 1, false,
    "Dried rolled leaves of the wyssin plant, smoked like tobacco (Low risk, +1 Intox, Cha DC 12). Initial: -1 Wis (DC 11 Wis after each long rest to recover). Secondary: +1d3 Str for 1d4h. Side: frightened when combat begins (DC 11 Wis at end of turn to end). Overdose: 3% chance per use of permanent sterility (cured only by Wish).",
    "Hojas secas y liadas de la planta wyssin, fumadas como tabaco (Riesgo bajo, +1 Intox., CAR CD 12). Inicial: -1 SAB (SAB CD 11 tras cada descanso largo para recuperarlo). Secundario: +1d3 FUE durante 1d4 h. Efecto secundario: asustado al empezar combate (SAB CD 11 al final del turno). Sobredosis: 3 % por uso de esterilidad permanente (solo curada por Deseo)."],
  ["dream-herb", "Dream Herb", "Hierba de los sueños", "uncommon", 0.9, 13, "int", "medium", 1, false,
    "Tundra and wilderness botanicals used by shamans and alchemists (Medium risk, +1 Intox, Int DC 13). Initial: DC 12 Wis or fall asleep after 30 min. Secondary: vivid dreams; completing a long rest grants advantage on Wis checks/saves for 3d4h. Side: -2 Con until secondary ends. Overdose (10% per dose or >1/24h): DC 12 Con or -2 Con 24h, plus DC 11 Int or long-term madness 2d6 days.",
    "Plantas usadas por chamanes y alquimistas para potenciar sueños (Riesgo medio, +1 Intox., INT CD 13). Inicial: SAB CD 12 o dormido a los 30 min. Secundario: sueños vívidos; tras descanso largo, ventaja en pruebas/salvaciones de SAB 3d4 h. Efecto secundario: -2 CON mientras dure. Sobredosis (10 % por dosis o >1/24h): CON CD 12 o -2 CON 24 h, e INT CD 11 o locura prolongada 2d6 días."],
  ["fey-food", "Fey Food", "Comida feérica", "common", 0, 18, "dex", "negligible", 2, false,
    "Entrancing Feywild fare that loses all magic if taken out of the Fey Realm (Negligible risk, +2 Intox, Dex DC 18). Initial (3d10 min): DC 14 Dex to move or all terrain is difficult terrain. Secondary: disadvantage vs charms/suggestions, advantage on Cha checks with attracted creatures. Side: ignore intoxication and exhaustion penalties until collapsing at level 10/6. Overdose (8 doses/1h): 1 year & 1 day immunity to fey food.",
    "Manjar feérico que pierde sus propiedades fuera del Reino Feérico (Riesgo despreciable, +2 Intox., DES CD 18). Inicial (3d10 min): DES CD 14 al moverse o todo terreno es difícil. Secundario: desventaja contra hechizos/sugestión y ventaja en CAR con criaturas atrayentes. Efecto secundario: ignora penalizaciones hasta colapsar. Sobredosis (8 dosis/1h): inmunidad a la comida feérica durante un año y un día."],
  ["inebriating-mint", "Inebriating Mint", "Menta embriagadora", "common", 0.3, 13, "dex", "low", 1, false,
    "Chewed mint leaf mimicking heavy drunkenness (Low risk, +1 Intox, Dex DC 13). Initial: -2 Dex for 2d10 min. Secondary: disadvantage on initiative for 2d20 min. Side: slurred speech removes all Cha skill proficiencies until secondary ends. Overdose (>4 doses/8h): DC 12 Con or Dex set to 3 for 2d3h (+1 exhaustion per extra dose).",
    "Variante de menta que se mastica y emula la embriaguez (Riesgo bajo, +1 Intox., DES CD 13). Inicial: -2 DES durante 2d10 min. Secundario: desventaja en iniciativa 2d20 min. Efecto secundario: habla pastosa que anula la competencia en habilidades de CAR mientras dure. Sobredosis (>4 dosis/8h): CON CD 12 o DES fijada en 3 durante 2d3 h (+1 cansancio por dosis extra)."],
  ["ink-drug", "Ink", "Tinta (droga)", "veryRare", 50, 18, "int", "high", 2, true,
    "Blue-black fluid smelling of cooked pork, applied 1 drop to the eye; 10 doses/vial (High risk, +2 Intox, Int DC 18). Initial: DC 18 Int or stunned 1d6 rounds. Secondary: +4 Con (max 26, stacks with non-drug effects). Side (10d10 min): darkvision 90 ft, Con save proficiency, Sunlight Sensitivity, and 5% chance of indefinite madness. Overdose (>2/24h): DC 22 Cha or permanent blindness + 26 (4d12) psychic damage.",
    "Fluido negro azulado con olor a cerdo cocinado aplicado en el ojo; 10 dosis/vial (Riesgo alto, +2 Intox., INT CD 18). Inicial: INT CD 18 o aturdido 1d6 asaltos. Secundario: +4 CON (máx. 26). Efecto secundario (10d10 min): visión en la oscuridad 90 pies, competencia en salv. CON, sensibilidad solar y 5 % de locura indefinida. Sobredosis (>2/24h): CAR CD 22 o ceguera permanente + 26 (4d12) daño psíquico."],
  ["luhix", "Luhix", "Luhix", "rare", 40, 18, "con", "vicious", 2, false,
    "Pink Abyssal powder sprinkled into self-inflicted bleeding wounds (Vicious risk, +2 Intox, Con DC 18). Initial: -1 to all ability scores until long rest. Secondary (after 1d12 rounds, lasts 3d4x10 min): +2 to all ability scores (+2 max). Side: DC 15 Con or stunned by agony (repeat each round; success grants pain immunity 2d3h). Overdose (2 doses/24h): DC 20 Con or gruesome death.",
    "Polvo rosado abisal espolvoreado sobre heridas sangrantes (Riesgo atroz, +2 Intox., CON CD 18). Inicial: -1 a todas las características hasta descanso largo. Secundario (tras 1d12 asaltos, 3d4x10 min): +2 a todas las características (+2 al máximo). Efecto secundario: CON CD 15 o aturdido por el dolor (éxito = inmunidad al dolor 2d3 h). Sobredosis (2 dosis/24h): CON CD 20 o muerte agónica."],
  ["mandrake-root", "Mandrake Root", "Raíz de mandrágora", "veryRare", 45, 16, "cha", "high", 2, false,
    "Treated poisonous root; eating raw causes instant overdose (High risk, +2 Intox, Cha DC 16). Initial (2d12 min): disadvantage on all checks/saves, immune to illusions, see invisible (DC 14 Cha to trust sight). Secondary: +2 Cha 2h. Side: DC 16 Con or -4 Con until long rest. Overdose (>1/24h or raw): 26 (4d12) poison (DC 14 Con half) and paralyzed 2d4 rounds.",
    "Raíz tóxica tratada por alquimistas; comerla cruda causa sobredosis inmediata (Riesgo alto, +2 Intox., CAR CD 16). Inicial (2d12 min): desventaja en pruebas/salvaciones, inmune a ilusiones y ve lo invisible (CAR CD 14 para fiarse). Secundario: +2 CAR 2 h. Efecto secundario: CON CD 16 o -4 CON hasta descanso largo. Sobredosis (>1/24h o cruda): 26 (4d12) veneno (CON CD 14 mitad) y paralizado 2d4 asaltos."],
  ["mordayn-vapor", "Mordayn Vapor (Dreammist)", "Vapor de mordayn (Niebla de ensueño)", "rare", 20, 10, "int", "high", 1, false,
    "Dried brown leaf fragments steeped to inhale the vapors; eating/snorting or drinking the water causes overdose (High risk, +1 Intox, Int DC 10). Initial (1d20+10 min): 50% chance to lose action each round to visions. Secondary: 1d4-1 Con & Wis damage (recovers 1/long rest without drugs). Side: DC 10 Wis or compelled (Suggestion) to get more for 3d20 min. Overdose (>1/24h): DC 16 Con or 29 (5d12) poison + poisoned 1d3 days.",
    "Hojas secas cuyos vapores se inhalan tras infusionarlas; ingerirlas o beber el agua provoca sobredosis (Riesgo alto, +1 Intox., INT CD 10). Inicial (1d20+10 min): 50 % de perder la acción cada asalto por visiones. Secundario: 1d4-1 daño a CON y SAB. Efecto secundario: SAB CD 10 o compulsión (Sugestión) por conseguir más 3d20 min. Sobredosis (>1/24h): CON CD 16 o 29 (5d12) veneno + envenenado 1d3 días."],
  ["mushroom-powder", "Mushroom Powder", "Polvo de hongo azul", "rare", 10, 12, "con", "medium", 1, false,
    "Powdered vibrant blue Underdark mushroom (Medium risk, +1 Intox, Con DC 12). Initial (1h): +2 Int & Wis (+2 max). Secondary: -2 Str (DC 10 Str after long rest). Side (1d4h): hallucinations, -2 Wis & Cha. Overdose (2nd in 12h): 2d10 poison; (3rd in 12h): 4d10 poison and DC 12 Str or drop to 0 HP.",
    "Polvo de un raro hongo azul brillante del Underdark (Riesgo medio, +1 Intox., CON CD 12). Inicial (1 h): +2 INT y SAB (+2 al máximo). Secundario: -2 FUE (FUE CD 10 tras descanso largo). Efecto secundario (1d4 h): alucinaciones, -2 SAB y CAR. Sobredosis (2.ª en 12 h): 2d10 veneno; (3.ª en 12 h): 4d10 veneno y FUE CD 12 o caer a 0 PG."],
  ["poppy", "Poppy", "Amapola (opio)", "uncommon", 5, 15, "cha", "extreme", 2, false,
    "White flower latex distilled or smoked; extremely addictive (Extreme risk, +2 Intox, Cha DC 15). Initial: pain penalties subside 2d6 min. Secondary: immune to horror 2d6 min. Side: disadvantage on initiative; DC 10 Con or incapacitated 2d12 min after secondary ends. Overdose (>2 doses/6h): +1 exhaustion per dose (7 doses = death).",
    "Látex blanco de amapola destilado o fumado, sumamente adictivo (Riesgo extremo, +2 Intox., CAR CD 15). Inicial: alivia los efectos del dolor 2d6 min. Secundario: inmune al horror 2d6 min. Efecto secundario: desventaja en iniciativa y CON CD 10 o incapacitado 2d12 min al terminar. Sobredosis (>2/6h): +1 cansancio por dosis (7 dosis = muerte)."],
  ["psilocybe", "Psilocybe", "Psilocibe", "uncommon", 3, 12, "str", "medium", 1, false,
    "Psychedelic mushrooms eaten raw or cooked (Medium risk, +1 Intox, Str DC 12). Initial (10 min): euphoric and easy to manipulate. Secondary (2d20 min): hallucinations, disadvantage on Dex checks/saves. Side: DC 8 Con or fall asleep 2d4h. Overdose (>4 doses/12h): DC 12 Con or poisoned 2d4h + 6 (2d6-1) poison.",
    "Hongos psicodélicos comestibles crudos o cocinados (Riesgo medio, +1 Intox., FUE CD 12). Inicial (10 min): euforia y fácil manipulación. Secundario (2d20 min): alucinaciones y desventaja en pruebas/salvaciones de DES. Efecto secundario: CON CD 8 o sueño de 2d4 h. Sobredosis (>4/12h): CON CD 12 o envenenado 2d4 h + 6 (2d6-1) veneno."],
  ["redflower-leaf", "Redflower Leaf", "Hoja de flor roja", "uncommon", 0.2, 8, "int", "low", 1, false,
    "Crushed saltwater-swamp flowers eaten or baked (Low risk, +1 Intox, Int DC 8). Initial: none. Secondary (after 1d3 rounds): as an action, gain advantage on attacks, saves, and contests vs one visible target within 90 ft (disadvantage vs all others). Side: 33% chance of miscarriage if pregnant. Overdose (while active): DC 18 Dex or incapacitated 1d4 rounds vomiting.",
    "Flores secas de pantano salado que potencian la coordinación (Riesgo bajo, +1 Intox., INT CD 8). Inicial: ninguno. Secundario (tras 1d3 asaltos): como acción, ventaja en ataques, salvaciones y pruebas enfrentadas contra 1 objetivo visible a 90 pies (desventaja frente al resto). Efecto secundario: 33 % de aborto si está embarazada. Sobredosis (estando activo): DES CD 18 o incapacitado 1d4 asaltos vomitando."],
  ["slannish", "Slannish", "Slannish", "uncommon", 3, 8, "con", "medium", 2, false,
    "Bluish liquid distilled from wolf milk and desert plants; leaves permanent blue lips on addicts (Medium risk, +2 Intox, Con DC 8). Initial: -1 Wis (DC 10 Wis after long rest). Secondary (1d4h): 1d10 temp HP and immunity to pain. Side: euphoria gives disadvantage on initiative. Overdose (while active): DC 13 Wis or stunned & prone 2d4 rounds.",
    "Líquido azulado destilado de leche de loba y plantas desérticas; tiñe de azul permanente los labios de los adictos (Riesgo medio, +2 Intox., CON CD 8). Inicial: -1 SAB (SAB CD 10 tras descanso largo). Secundario (1d4 h): 1d10 PG temporales e inmunidad al dolor. Efecto secundario: desventaja en iniciativa por euforia. Sobredosis (estando activo): SAB CD 13 o aturdido y derribado 2d4 asaltos."],
  ["terran-brandy", "Terran Brandy", "Brandy terrano", "legendary", 100, 17, "cha", "low", 2, false,
    "Thick bright-green liquor made from tortured fey blood; drinking knowingly is an evil act (Low risk, +2 Intox, Cha DC 17). Initial (1d20+20 min): +1 Spell DC and +1 Spell Attacks (non-casters: DC 10 Cha or confused 2d4 rounds). Secondary: -1 Con (DC 10 Cha at end or permanent; else restored after short rest). Overdose (>1/long rest): -1 permanent Con.",
    "Brandy verde brillante y viscoso elaborado con sangre de feéricos torturados; beberlo a sabiendas es un acto malvado (Riesgo bajo, +2 Intox., CAR CD 17). Inicial (1d20+20 min): +1 CD y +1 ataque de conjuros (sin conjuros: CAR CD 10 o Confusión 2d4 asaltos). Secundario: -1 CON (CAR CD 10 al acabar o permanente; si supera, se recupera en descanso corto). Sobredosis (>1/descanso largo): -1 CON permanente."],
  ["tobacco", "Tobacco", "Tabaco", "common", 0.1, 7, "con", "low", 0.17, false,
    "Dried leaf smoked as cigars or pipeweed; eating raw forces DC 8 Con or poisoned 2d4h (Low risk, 1/6 Intox, Con DC 7). Initial: +1 initiative 1d6 min. Secondary: DC 7 Con or disadvantage on Con saves 10 min. Side (after 1h): -1 initiative 1h. Overdose (12 doses/1h): DC 10 Con or drop to 0 HP (success = poisoned 2d3h).",
    "Hoja seca fumada en puro o pipa; comerla cruda exige CON CD 8 o envenenado 2d4 h (Riesgo bajo, 1/6 Intox., CON CD 7). Inicial: +1 iniciativa 1d6 min. Secundario: CON CD 7 o desventaja en salv. CON 10 min. Efecto secundario (tras 1 h): -1 iniciativa 1 h. Sobredosis (12 dosis/1h): CON CD 10 o caer a 0 PG (éxito = envenenado 2d3 h)."],
  ["vodare", "Vodare", "Vodare", "rare", 9, 12, "str", "high", 1, false,
    "Extremely bitter brown powder from graveyard flowers, mixed in sweet wine (High risk, +1 Intox, Str DC 12). Initial (1d4h): tight grim grin grants advantage on Intimidation and saves vs fear. Secondary: disadvantage on Persuasion, Deception, and gambling. Side: reckless boasts and difficulty resisting violent dares. Overdose (>1/24h): DC 14 Wis or incapacitated weeping 2d10 min.",
    "Polvo marrón muy amargo de flores de cementerio mezclado con vino dulce (Riesgo alto, +1 Intox., FUE CD 12). Inicial (1d4 h): mueca tensa que da ventaja en Intimidación y salvaciones contra miedo. Secundario: desventaja en Persuasión, Engaño y juegos de azar. Efecto secundario: fanfarronería temeraria. Sobredosis (>1/24h): SAB CD 14 o incapacitado llorando 2d10 min."],
  ["white-magnolia", "White Magnolia", "Magnolia blanca", "rare", 7, 11, "con", "high", 1, false,
    "Addictive sleep-aid tea steeped from bark and leaves, sometimes used by the terminally ill to pass peacefully (High risk, +1 Intox, Con DC 11). Initial: 8h deep sleep (waking early gives disadvantage on all actions until sleeping again). Secondary (2d4h): advantage on Cha checks/saves. Side: DC 13 Wis or -2 Int, Wis, and Cha for 2d4h (recovers on long rest). Overdose (>2/24h): DC 10 Con or drop to 0 HP with a smile.",
    "Infusión adictiva de corteza y hojas usada como somnífero o para morir en paz (Riesgo alto, +1 Intox., CON CD 11). Inicial: sueño profundo de 8 h (despertar antes impone desventaja en toda acción). Secundario (2d4 h): ventaja en pruebas/salvaciones de CAR. Efecto secundario: SAB CD 13 o -2 INT, SAB y CAR 2d4 h (recupera en descanso largo). Sobredosis (>2/24h): CON CD 10 o caer a 0 PG con una sonrisa."]
].map(([id, en, es, rarity, cost, dc, saveAbility, addiction, intoxLevel, stun, enDesc, esDesc]) => ({
  id, en, es,
  kind: "consumable", subtype: "potion", folder: "poisons",
  book: "alcoholDrugs", rarity, cost, weight: 0.25,
  dc, saveAbility, addiction, intoxLevel,
  ...(stun ? { stun: true } : {}),
  // Su salvación contra el dolor es otra, y más baja que la de intoxicarse.
  ...(id === "luhix" ? { extra: { type: "save", ability: "con", dc: 15, range: "self", affects: "self", stun: true } } : {}),
  ...(id === "ink-drug" ? { uses: { max: "10", recovery: [], autoDestroy: true } } : {}),
  enDesc, esDesc
}));

export const AD_GEAR = [...AD_ALCOHOL, ...AD_DRUGS];

const MAGICAL_ALCOHOL_ICONS = {
  "hanseath-rock-stout": "icons/consumables/potions/potion-flask-corked-orange.webp",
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
