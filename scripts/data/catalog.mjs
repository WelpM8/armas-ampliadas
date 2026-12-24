/**
 * Catálogo de *Expanded Weapons & Armor*: las filas de las tablas del PDF tal cual (nombre inglés, coste, daño, peso,
 * propiedades) con su nombre en español, y un intérprete que las convierte en entradas con datos.
 *
 * `base`: el `baseItem` de dnd5e del arma o armadura del manual que sustituye (para reconocer las de las fichas).
 */

import { ORIENTAL_SIMPLE_M, ORIENTAL_SIMPLE_R, ORIENTAL_MARTIAL_M, ORIENTAL_MARTIAL_R, ORIENTAL_AMMO, ORIENTAL_ARMOR, ORIENTAL_SPECIAL } from "./oriental.mjs";
import { ARCHERS_WEAPONS, ARCHERS_AMMO, ARCHERS_SPECIAL } from "./archers.mjs";
import { NYBOR_ITEMS } from "./nybor.mjs";
import { FIMR_CATALOG_ITEMS } from "./fimr-weapons.mjs";
import { ENCHANTED_AMMO, EA_SPECIAL } from "./enchanted-ammo.mjs";
import { GOBLIN_SIMPLE_M, GOBLIN_MARTIAL_M, GOBLIN_SIMPLE_R, GOBLIN_MARTIAL_R, GOBLIN_EXOTIC_R, GOBLIN_SPECIAL } from "./goblin.mjs";
import { AA_FIREARMS_R, AA_FIREARM_AMMO, AA_ARTILLERY_SPECIAL } from "./arcane-artillery.mjs";
import { LL_FIREARMS_SIMPLE_R, LL_FIREARMS_MARTIAL_R, LL_AMMO, LL_SPECIAL } from "./locked-loaded.mjs";
import { GC_SIMPLE_M, GC_MARTIAL_R, GC_ADVANCED_R, GC_AMMO, GC_ENCHANTED_WEAPONS, GC_SPECIAL } from "./gunpowder-codex.mjs";
import { FB_SIMPLE_R, FB_MARTIAL_R, FB_AMMO, FB_SPECIAL } from "./faz-bindlestick.mjs";
import { GOND_WEAPONS } from "./firearms.mjs";
import { withMisfire } from "./misfires.mjs";
import { withMaker } from "./firearm-makers.mjs";
import { GH_ADVANCED_M, GH_ADVANCED_R, GH_AMMO, GH_SPECIAL } from "./grim-hollow.mjs";
import { TOH_SIMPLE_M, TOH_SIMPLE_R, TOH_MARTIAL_M, TOH_MARTIAL_R, TOH_ARMOR, TOH_AMMO, TOH_MAGIC_WEAPONS, TOH_SPECIAL } from "./tome-of-heroes.mjs";
import { AD_ARMOR } from "./amethyst-dragon.mjs";

// [id, inglés, español, coste, daño, peso, propiedades, base?]
const SIMPLE_M = [
  // Lo que se coge del entorno: el dado, el tipo y las propiedades se eligen antes de atacar (scripts/improvised.mjs).
  ["improvised-weapon", "Improvised Weapon", "Arma improvisada", "0 gp", "1d4 bludgeoning", "1 lb.", ""],
  ["arming-sword", "Arming sword", "Espada de armas", "1 gp", "1d6 slashing", "3 lb.", "Flexible (1d4), light"],
  ["brass-knuckles", "Brass knuckles", "Nudilleras de latón", "5 gp", "1d4 bludgeoning", "1 lb.", "Glove, light, nimble"],
  ["club", "Club", "Clava", "1 sp", "1d4 bludgeoning", "2 lb.", "Brawler, light, versatile (1d6)", "club"],
  ["dagger", "Dagger", "Daga", "2 gp", "1d4 piercing", "1 lb.", "Execute, finesse, light, thrown (range 20/60)", "dagger"],
  ["greatclub", "Greatclub", "Gran clava", "2 sp", "2d4 bludgeoning", "10 lb.", "Brawler, heavy, two-handed", "greatclub"],
  ["handaxe", "Handaxe", "Hacha de mano", "5 gp", "1d6 slashing", "2 lb.", "Light, nimble, thrown (range 20/60)", "handaxe"],
  ["hidden-knife", "Hidden knife", "Cuchillo oculto", "25 gp", "1d4 piercing", "1 lb.", "Execute, finesse, glove, hidden, light"],
  ["javelin", "Javelin", "Jabalina", "5 sp", "1d6 piercing", "2 lb.", "Thrown (range 30/120), versatile (1d8)", "javelin"],
  ["light-hammer", "Light hammer", "Martillo ligero", "2 gp", "1d4 bludgeoning", "2 lb.", "Bludgeon, light, thrown (20/60)", "lighthammer"],
  ["mace", "Mace", "Maza", "5 gp", "1d6 bludgeoning", "4 lb.", "Demolish, versatile (1d8)", "mace"],
  ["quarterstaff", "Quarterstaff", "Bastón", "2 sp", "1d6 bludgeoning", "4 lb.", "Agile, versatile (1d8)", "quarterstaff"],
  ["scythe", "Scythe", "Guadaña", "5 gp", "2d4 slashing", "5 lb.", "Heavy, reach, two-handed"],
  ["sickle", "Sickle", "Hoz", "1 gp", "1d4 slashing", "2 lb.", "Disarm, light, finesse", "sickle"],
  ["shortspear", "Shortspear", "Lanza corta", "1 gp", "1d6 piercing", "3 lb.", "Finesse, thrown (range 20/60), versatile (1d8)", "spear"],
  ["unarmed-strike", "Unarmed Strike", "Ataque sin armas", "---", "1d1 bludgeoning", "---", "Light, nimble"]
];
const MARTIAL_M = [
  ["bastard-sword", "Bastard sword", "Espada bastarda", "30 gp", "1d10 slashing", "6 lb.", "Heavy, variable, versatile (1d12)"],
  ["battleaxe", "Battleaxe", "Hacha de batalla", "10 gp", "1d8 slashing", "4 lb.", "Lacerate, versatile (1d10)", "battleaxe"],
  ["broadsword", "Broadsword", "Espada ancha", "30 gp", "2d4 slashing", "4 lb.", "Defensive, flexible (1d4)"],
  ["chain-sickle", "Chain sickle", "Hoz de cadena", "5 gp", "1d6 slashing", "4 lb.", "Finesse, flexible (1d6), reach, two-handed, variable"],
  ["chain-club", "Chain club", "Clava de cadena", "5 gp", "1d6 bludgeoning", "4 lb.", "Bludgeon, finesse, flexible (1d6), two-handed"],
  ["cutlass", "Cutlass", "Sable de abordaje", "25 gp", "1d8 slashing", "2 lb.", "Finesse, swift"],
  ["double-bladed-scimitar", "Double-bladed scimitar", "Cimitarra de doble hoja", "100 gp", "2d4 slashing", "6 lb.", "Deflect, finesse, flexible (1d4), two-handed"],
  ["double-headed-axe", "Double-headed axe", "Hacha de dos cabezas", "100 gp", "1d6 slashing", "10 lb.", "Flexible (1d6), heavy, lacerate, two-handed"],
  ["double-headed-hammer", "Double-headed hammer", "Martillo de dos cabezas", "100 gp", "1d6 bludgeoning", "10 lb.", "Bludgeon, flexible (1d6), heavy, two-handed"],
  ["double-headed-spear", "Double-headed spear", "Lanza de dos puntas", "100 gp", "1d6 piercing", "6 lb.", "Finesse, flexible (1d6), reach, two-handed"],
  ["estoc", "Estoc", "Estoc", "25 gp", "1d8 piercing", "2 lb.", "Finesse, penetrate"],
  ["flail", "Flail", "Mayal", "10 gp", "1d8 bludgeoning", "2 lb.", "Bypass, versatile (1d10)", "flail"],
  ["clawed-gauntlet", "Gauntlet, clawed", "Guantelete con garras", "5 gp", "1d6 slashing", "2 lb.", "Finesse, glove, lacerate, light"],
  ["spiked-gauntlet", "Gauntlet, spiked", "Guantelete con pinchos", "5 gp", "1d6 piercing", "1 lb.", "Finesse, glove, light, penetrate"],
  ["weighted-gauntlet", "Gauntlet, weighted", "Guantelete lastrado", "5 gp", "1d6 bludgeoning", "2 lb.", "Finesse, bludgeon, glove, light"],
  ["glaive", "Glaive", "Guja", "20 gp", "1d10 slashing", "6 lb.", "Finesse, heavy, reach, two-handed", "glaive"],
  ["greataxe", "Greataxe", "Gran hacha", "30 gp", "1d12 slashing", "7 lb.", "Heavy, momentum (2d12), two-handed", "greataxe"],
  ["greatsword", "Greatsword", "Mandoble", "50 gp", "2d6 slashing", "6 lb.", "Heavy, momentum (3d6), two-handed", "greatsword"],
  ["greatscythe", "Greatscythe", "Gran guadaña", "40 gp", "3d4 slashing", "10 lb.", "Heavy, reach, two-handed"],
  ["halberd", "Halberd", "Alabarda", "20 gp", "2d6 slashing", "6 lb.", "Heavy, reach, two-handed, variable", "halberd"],
  ["harpoon", "Harpoon", "Arpón", "1 gp", "1d6 piercing", "3 lb.", "Liquidate, special, thrown (range 15/30)"],
  ["hidden-blade", "Hidden blade", "Hoja oculta", "25 gp", "1d6 piercing", "2 lb.", "Execute, finesse, hidden, light"],
  ["katana", "Katana", "Katana", "25 gp", "1d8 slashing", "3 lb.", "Deflect, finesse, versatile (1d10)"],
  ["khopesh", "Khopesh", "Jopesh", "25 gp", "1d6 slashing", "3 lb.", "Disarm, finesse, light"],
  ["lance", "Lance", "Lanza de caballería", "20 gp", "1d8 piercing", "6 lb.", "Mount, reach", "lance"],
  ["longspear", "Longspear", "Lanza larga", "25 gp", "1d8 piercing", "9 lb.", "Heavy, reach, thrown (range 20/60), versatile (1d10)"],
  ["longsword", "Longsword", "Espada larga", "15 gp", "1d8 slashing", "3 lb.", "Flexible (1d4), versatile (1d10)", "longsword"],
  ["maul", "Maul", "Mazo", "10 gp", "1d12 bludgeoning", "10 lb.", "Bludgeon, heavy, momentum (2d12), two-handed", "maul"],
  ["morningstar", "Morningstar", "Lucero del alba", "15 gp", "1d8 piercing", "4 lb.", "Penetrate, versatile (1d10)", "morningstar"],
  ["parrying-dagger", "Parrying dagger", "Daga de parada", "15 gp", "1d4 piercing", "1 lb.", "Disarm, finesse, light, parry"],
  ["pike", "Pike", "Pica", "5 gp", "1d10 piercing", "18 lb.", "Heavy, momentum (2d10), reach, two-handed", "pike"],
  ["polehammer", "Polehammer", "Martillo de asta", "5 gp", "2d6 bludgeoning", "18 lb.", "Bludgeon, heavy, reach, two-handed"],
  ["rapier", "Rapier", "Estoque", "25 gp", "1d8 piercing", "2 lb.", "Defensive, finesse", "rapier"],
  ["riding-hammer", "Riding hammer", "Martillo de jinete", "20 gp", "1d8 bludgeoning", "5 lb.", "Mount, versatile (1d10)"],
  ["saber", "Saber", "Sable", "50 gp", "1d8 slashing", "4 lb.", "Finesse, mount"],
  ["scimitar", "Scimitar", "Cimitarra", "25 gp", "1d6 slashing", "3 lb.", "Finesse, light, nimble", "scimitar"],
  ["shortsword", "Shortsword", "Espada corta", "10 gp", "1d6 piercing", "2 lb.", "Adaptable, finesse, light", "shortsword"],
  ["splitstaff", "Splitstaff", "Bastón partido", "25 gp", "1d8 bludgeoning", "8 lb.", "Agile, heavy, reach, versatile (1d10)"],
  ["trident", "Trident", "Tridente", "5 gp", "1d8 piercing", "4 lb.", "Liquidate, thrown (range 20/60), versatile (1d10)", "trident"],
  ["war-pick", "War pick", "Pico de guerra", "5 gp", "1d8 piercing", "2 lb.", "Demolish, versatile (1d10)", "warpick"],
  ["warhammer", "Warhammer", "Martillo de guerra", "15 gp", "1d8 bludgeoning", "2 lb.", "Bludgeon, versatile (1d10)", "warhammer"],
  ["warclub", "Warclub", "Clava de guerra", "15 gp", "3d4 bludgeoning", "15 lb.", "Brawler, heavy, two-handed"],
  ["whip", "Whip", "Látigo", "2 gp", "1d4 piercing", "3 lb.", "Disarm, finesse, light, reach", "whip"],
  ["whipblade", "Whipblade", "Espada látigo", "25 gp", "1d4 slashing", "3 lb.", "Drag, finesse, light, thrown (range 20/60), special"]
];
const SIMPLE_R = [
  ["light-crossbow", "Crossbow, light", "Ballesta ligera", "25 gp", "1d8 piercing", "5 lb.", "Ammunition (range 80/320), loading, two-handed", "lightcrossbow"],
  ["dart", "Dart", "Dardo", "5 cp", "1d4 piercing", "1/4 lb.", "Finesse, thrown (range 20/60)", "dart"],
  ["shortbow", "Shortbow", "Arco corto", "25 gp", "1d6 piercing", "2 lb.", "Ammunition (range 80/320), two-handed", "shortbow"],
  ["sling", "Sling", "Honda", "1 sp", "1d4 bludgeoning", "---", "Ammunition (range 30/120)", "sling"],
  ["throwing-knife", "Throwing knife", "Cuchillo arrojadizo", "5 gp", "1d6 piercing", "1 lb.", "Finesse, thrown (range 20/60)"],
  ["throwing-star", "Throwing star", "Estrella arrojadiza", "5 sp", "1d4 slashing", "1/2 lb.", "Finesse, thrown (range 30/120)"]
];
const MARTIAL_R = [
  ["blowgun", "Blowgun", "Cerbatana", "10 gp", "1d1 piercing", "1 lb.", "Ammunition (range 25/100), covert, loading", "blowgun"],
  ["bowblade", "Bowblade", "Arco-espada", "50 gp", "1d6 piercing", "4 lb.", "Ammunition (range 80/320), finesse, special, two-handed"],
  ["composite-bow", "Composite bow", "Arco compuesto", "50 gp", "1d8 piercing", "2 lb.", "Ammunition (range 100/400), finesse, heavy, two-handed"],
  ["hand-crossbow", "Crossbow, hand", "Ballesta de mano", "75 gp", "1d6 piercing", "3 lb.", "Ammunition (range 30/120), light, loading", "handcrossbow"],
  ["heavy-crossbow", "Crossbow, heavy", "Ballesta pesada", "50 gp", "1d10 piercing", "18 lb.", "Ammunition (range 100/400), heavy, loading, two-handed", "heavycrossbow"],
  ["repeater-crossbow", "Crossbow, repeater", "Ballesta de repetición", "150 gp", "1d6 piercing", "7 lb.", "Ammunition (range 50/200), repeater, two-handed"],
  ["greatbow", "Greatbow", "Gran arco", "65 gp", "1d10 piercing", "5 lb.", "Ammunition (range 200/800), bulky, cumbersome, heavy, two-handed"],
  ["longbow", "Longbow", "Arco largo", "50 gp", "1d8 piercing", "2 lb.", "Ammunition (range 150/600), heavy, two-handed", "longbow"],
  ["net", "Net", "Red", "25 gp", "---", "25 lb.", "Special, thrown (range 5/20)", "net"],
  ["wristbow", "Wristbow", "Ballesta de muñeca", "100 gp", "1d4 piercing", "3 lb.", "Ammunition (range 30/120), glove, hidden, light, loading"]
];
const ADVANCED_M = [
  ["quadflail", "Quadflail", "Mayal cuádruple", "500 gp", "1d4 bludgeoning", "8 lb.", "Bypass, heavy, special, unwieldy"],
  ["ranseur", "Ranseur", "Ronca", "500 gp", "3d6 piercing", "20 lb.", "Brutal, drag, heavy, reach, two-handed, variable"],
  ["ultragreatsword", "Ultragreatsword", "Ultramandoble", "500 gp", "3d8 slashing", "50 lb.", "Brutal, momentum (4d8), heavy, two-handed, unwieldy"],
  ["warscythe", "Warscythe", "Guadaña de guerra", "500 gp", "4d4 slashing", "15 lb.", "Brutal, finesse, heavy, reach, two-handed"],
  // No viene en las tablas del PDF (sólo en la lista de novedades): estadísticas propuestas, a ajustar por el DM.
  ["zweihander", "Zweihänder", "Zweihänder", "500 gp", "2d8 slashing", "12 lb.", "Brutal, heavy, momentum (3d8), reach, two-handed", null, { proposed: true }]
];
const ADVANCED_R = [
  ["blackpowder-grenade", "Blackpowder grenade", "Granada de pólvora", "125 gp", "4d6 fire", "1 lb.", "Blackpowder, finesse, thrown (range 20/60), scatter (square 15)"],
  ["blackpowder-pistol", "Blackpowder pistol", "Pistola de pólvora", "250 gp", "2d4 piercing", "4 lb.", "Ammunition (range 25/100), blackpowder, loading, light"],
  ["blackpowder-repeater-rifle", "Blackpowder repeater rifle", "Fusil de repetición de pólvora", "500 gp", "2d4 piercing", "8 lb.", "Ammunition (range 50/200), blackpowder, repeater, two-handed"],
  ["blackpowder-rifle", "Blackpowder rifle", "Fusil de pólvora", "500 gp", "2d6 piercing", "10 lb.", "Ammunition (range 100/400), blackpowder, loading, two-handed"],
  ["blunderbuss", "Blunderbuss", "Trabuco", "750 gp", "2d6 piercing", "10 lb.", "Ammunition (range 20/30), blackpowder, cumbersome, loading, scatter (line 10), two-handed"],
  ["flame-bellows", "Flame bellows", "Fuelle de llamas", "750 gp", "2d6 fire", "11 lb.", "Ammunition (range 15), cumbersome, loading, scatter (cone 15), two-handed"],
  ["frost-bellows", "Frost bellows", "Fuelle de escarcha", "750 gp", "2d6 cold", "11 lb.", "Ammunition (range 15), cumbersome, loading, scatter (cone 15), two-handed"],
  ["storm-bellows", "Storm bellows", "Fuelle de tormenta", "750 gp", "2d6 lightning", "11 lb.", "Ammunition (range 15), cumbersome, loading, scatter (cone 15), two-handed"]
];
/* -------------------------------------------- */
/*  Armour, Items, and Weapons Galore           */
/* -------------------------------------------- */
// Las filas de Galore, con su vocabulario pasado al del módulo («monk weapon» → monk, «capacity 6» → capacity (6)…).
// Las que ya trae Expanded entran como **exóticas**: variantes con nombre propio (`original`: el nombre en Galore).
// `adjust`: el módulo cambia algo (texto en `AA.Adjust.<id>`).
const G = { book: "galore" };
const GA = { book: "galore", adjust: true };
const SIMPLE_M_G = [
  ["cestus", "Cestus", "Cesto", "1 gp", "1d4 bludgeoning", "1 lb.", "Glove, hidden, light, special", null, G],
  ["kukri", "Kukri knife", "Kukri", "3 gp", "1d4 slashing", "1 lb.", "Finesse, light, thrown (range 20/60)", null, G],
  ["macuahuitl", "Macuahuitl", "Macuahuitl", "3 gp", "1d4 bludgeoning", "3 lb.", "Special", null, G],
  ["ninjato", "Ninjatō", "Ninjatō", "10 gp", "1d6 piercing", "2 lb.", "Finesse, light", null, G]
];
const MARTIAL_M_G = [
  ["bardiche", "Bardiche", "Bardiche", "55 gp", "1d10 slashing", "5 lb.", "Heavy, polearm, reach, two-handed", null, G],
  ["bearded-axe", "Bearded axe", "Hacha barbada", "60 gp", "1d8 slashing", "7 lb.", "Heavy, versatile (1d12)", null, G],
  ["changdao", "Changdao", "Changdao", "75 gp", "3d4 slashing", "5 lb.", "Heavy, two-handed", null, G],
  ["dao", "Dao", "Dao", "25 gp", "1d6 slashing", "3 lb.", "Finesse, light, monk", null, G],
  ["dragon-pole", "Dragon pole", "Bastón del dragón", "65 gp", "1d6 bludgeoning", "4 lb.", "Ki, monk, polearm, versatile (1d8)", null, G],
  ["elven-glaive", "Elven glaive", "Guja élfica", "50 gp", "1d8 slashing", "5 lb.", "Finesse, polearm, reach, two-handed", null, G],
  ["falcata", "Falcata", "Falcata", "30 gp", "1d8 slashing", "3 lb.", "Finesse", null, G],
  ["falchion", "Falchion", "Bracamarte", "20 gp", "2d4 slashing", "4 lb.", "", null, G],
  ["flamberge-bastard-sword", "Flamberge bastard sword", "Espada bastarda flamígera", "100 gp", "2d4 slashing", "6 lb.", "Block, heavy, special, versatile (2d6)", null, G],
  ["gladius", "Gladius", "Gladius", "30 gp", "1d8 piercing", "3 lb.", "Special", null, G],
  ["guandao", "Guandao", "Guandao", "75 gp", "1d10 slashing", "5 lb.", "Heavy, polearm, reach, two-handed", null, G],
  ["heavy-flail", "Heavy flail", "Mayal pesado", "20 gp", "1d12 bludgeoning", "7 lb.", "Heavy, two-handed", null, G],
  ["heavy-scimitar", "Heavy scimitar", "Cimitarra pesada", "95 gp", "1d10 slashing", "7 lb.", "Heavy, special, strength (13), versatile (2d6)", null, G],
  ["hooked-sword", "Hooked sword", "Espada de gancho", "30 gp", "1d6 slashing", "3 lb.", "Finesse, light, trap", null, G],
  ["kodachi", "Kodachi", "Kodachi", "15 gp", "1d6 slashing", "2 lb.", "Finesse, thrown (range 20/60)", null, G],
  ["kusarigama", "Kusarigama", "Kusarigama", "50 gp", "1d6 slashing", "3 lb.", "Finesse, light, returning, thrown (range 20/60)", null, G],
  ["longaxe", "Longaxe", "Hacha larga", "35 gp", "1d10 slashing", "5 lb.", "Heavy, polearm, reach, two-handed", null, G],
  // Ajuste: 1d8 (el PDF, 1d6).
  ["meteor-hammer", "Meteor hammer", "Martillo meteoro", "30 gp", "1d8 bludgeoning", "5 lb.", "Swing, two-handed", null, GA],
  // Ajuste: 6 lb (el PDF, 2 lb).
  ["naginata", "Naginata", "Naginata", "45 gp", "1d10 slashing", "6 lb.", "Monk, polearm, reach, two-handed", null, GA],
  ["nodachi", "Nodachi", "Nodachi", "75 gp", "3d4 slashing", "5 lb.", "Heavy, two-handed", null, G],
  ["nunchaku", "Nunchaku", "Nunchaku", "5 gp", "1d4 bludgeoning", "2 lb.", "Double, light, monk", null, G],
  ["sai", "Sai", "Sai", "2 gp", "1d4 bludgeoning", "1 lb.", "Finesse, light, monk, thrown (range 20/60)", null, G],
  ["scourge", "Scourge", "Flagelo", "20 gp", "2d4 slashing", "3 lb.", "", null, G],
  ["shikomizue", "Shikomizue", "Shikomizue", "60 gp", "1d8 slashing", "3 lb.", "Hidden, special", null, G],
  ["steel-capped-staff", "Steel-capped staff", "Bastón herrado", "40 gp", "1d6 bludgeoning", "2 lb.", "Monk, polearm, versatile (1d8)", null, G],
  ["tekko-kagi", "Tekkō-kagi", "Tekkō-kagi", "5 gp", "1d6 slashing", "1 lb.", "Finesse, glove, light, monk", null, G],
  ["three-section-staff", "Three-section staff", "Bastón de tres secciones", "35 gp", "1d6 bludgeoning", "5 lb.", "Double, monk, two-handed", null, G],
  ["tonfa", "Tonfa", "Tonfa", "5 gp", "1d6 bludgeoning", "2 lb.", "Light, monk", null, G],
  ["tulwar", "Tulwar", "Talwar", "30 gp", "1d8 slashing", "3 lb.", "Finesse", null, G],
  ["ulfberht-sword", "Ulfberht sword", "Espada Ulfberht", "20 gp", "2d4 piercing", "3 lb.", "", null, G]
];
const ADVANCED_M_G = [
  ["claymore", "Claymore", "Claymore", "90 gp", "3d4 slashing", "7 lb.", "Heavy, reach, strength (15), two-handed", null, G],
  ["fan-axe", "Fan axe", "Hacha abanico", "75 gp", "1d10 slashing", "6 lb.", "Heavy, reach, special, split (1d6), two-handed", null, G],
  ["kanabo", "Kanabō", "Kanabō", "85 gp", "2d8 bludgeoning", "8 lb.", "Heavy, strength (17), two-handed", null, G],
  ["masakari-axe", "Masakari axe", "Hacha masakari", "85 gp", "1d12 slashing", "5 lb.", "Double (1d8), heavy, two-handed", null, G],
  ["spiked-chain", "Spiked chain", "Cadena con pinchos", "50 gp", "1d8 piercing", "10 lb.", "Finesse, heavy, reach, special, split (1d6), two-handed", null, G]
];
const MARTIAL_R_G = [
  // Ajuste: 3 lb (el PDF, 10 lb).
  ["repeating-hand-crossbow", "Crossbow, repeating hand", "Ballesta de mano de repetición", "300 gp", "1d6 piercing", "3 lb.", "Ammunition (range 30/120), capacity (3), light, reload", null, GA],
  ["kunai", "Kunai", "Kunai", "8 sp", "1d4 piercing", "1/2 lb.", "Finesse, light, monk, thrown (range 20/60), volley (2)", null, G]
];
const ADVANCED_R_G = [
  ["arquebus", "Arquebus", "Arcabuz", "750 gp", "2d12 piercing", "12 lb.", "Ammunition (range 80/240), blackpowder, capacity (1), heavy, misfire (3), reload, two-handed", null, G],
  ["dwarven-drakegun", "Dwarven drakegun", "Cañón dracónico enano", "2600 gp", "2d6 acid", "15 lb.", "Ammunition (range 60), blackpowder, capacity (1), misfire (3), reload, special, two-handed", null, G],
  ["four-barrelled-pistol", "Four-barrelled flintlock pistol", "Pistola de chispa de cuatro cañones", "550 gp", "1d10 piercing", "5 lb.", "Ammunition (range 30/90), blackpowder, capacity (4), misfire (3), reload", null, G],
  ["carbine", "Musket, carbine", "Carabina", "275 gp", "1d12 piercing", "7 lb.", "Ammunition (range 30/90), blackpowder, capacity (3), misfire (3), reload, two-handed", null, G],
  ["rifled-musket", "Musket, rifled", "Mosquete estriado", "325 gp", "2d6 piercing", "9 lb.", "Ammunition (range 60/180), blackpowder, capacity (2), misfire (3), reload, two-handed", null, G]
];
// Exóticas: las de Galore que ya estaban en Expanded, con nombre propio. Las marcadas «GA» ganan una propiedad de
// Galore para no quedar igual que la de Expanded.
const EXOTIC_M = [
  ["knuckle-duster", "Knuckle-duster", "Puño americano", "5 sp", "1d4 bludgeoning", "1 lb.", "Hidden, light, monk", null, { ...GA, original: "Brass Knuckles" }],
  ["reapers-scythe", "Reaper's scythe", "Guadaña de segador", "5 gp", "2d4 slashing", "4 lb.", "Swing, two-handed", null, { ...GA, original: "Scythe" }],
  ["sidesword", "Sidesword", "Espada ropera", "30 gp", "1d6 piercing", "3 lb.", "Finesse, light, versatile (1d8)", null, { ...G, original: "Arming Sword" }],
  ["hand-and-a-half-sword", "Hand-and-a-half sword", "Espada de mano y media", "75 gp", "2d4 slashing", "6 lb.", "Heavy, versatile (2d6)", null, { ...G, original: "Bastard Sword" }],
  ["basket-hilted-sword", "Basket-hilted sword", "Espada de cazoleta", "20 gp", "2d4 slashing", "3 lb.", "Block", null, { ...GA, original: "Broadsword" }],
  ["uchigatana", "Uchigatana", "Uchigatana", "30 gp", "1d8 slashing", "3 lb.", "One-hand-finesse, versatile (1d10)", null, { ...G, original: "Katana" }],
  ["sapara", "Sapara", "Sapara", "35 gp", "2d4 slashing", "3 lb.", "Finesse, trap", null, { ...GA, original: "Khopesh" }],
  ["double-bladed-axe", "Double-bladed axe", "Hacha de doble hoja", "50 gp", "1d6 slashing", "9 lb.", "Double, heavy, two-handed", null, G]
];
const EXOTIC_R = [
  ["horn-bow", "Horn bow", "Arco de cuerno", "90 gp", "2d4 piercing", "4 lb.", "Ammunition (range 150/600), heavy, two-handed", null, { ...G, original: "Composite Bow" }],
  ["warbow", "Warbow", "Arco de guerra", "140 gp", "1d8 piercing", "10 lb.", "Ammunition (range 200/800), heavy, steady (2d6), two-handed", null, { ...G, original: "Great Bow" }],
  ["chu-ko-nu", "Chu-ko-nu", "Chu-ko-nu", "100 gp", "1d8 piercing", "10 lb.", "Ammunition (range 80/320), capacity (6), reload, two-handed", null, { ...G, original: "Crossbow, Repeating" }],
  ["musketoon", "Musketoon", "Mosquetón", "450 gp", "2d6 piercing", "10 lb.", "Ammunition (range 20/60), blackpowder, capacity (1), misfire (3), reload, two-handed", null, { ...G, original: "Blunderbuss" }],
  ["flintlock-pistol", "Flintlock pistol", "Pistola de chispa", "250 gp", "1d10 piercing", "4 lb.", "Ammunition (range 30/90), blackpowder, capacity (1), misfire (3), reload", null, G],
  ["shuriken", "Shuriken", "Shuriken", "4 sp", "1d4 slashing", "1/4 lb.", "Finesse, light, monk, thrown (range 20/60), volley (3)", null, G]
];
// [id, inglés, español, categoría, coste, CA, máx. Des, Fuerza, sigilo, pinchos, propiedades, peso, base, extra]
const ARMOR_G = [
  ["wooden-cuirass", "Wooden cuirass", "Coraza de madera", "medium", "100 gp", 14, 2, 0, true, null, "", "30 lb.", null, G],
  ["segmented-plate", "Segmented plate", "Placas segmentadas", "medium", "500 gp", 14, 3, 13, true, null, "", "55 lb.", null, G],
  ["metal-cuirass", "Metal cuirass", "Coraza de metal", "medium", "550 gp", 15, 2, 13, true, null, "", "50 lb.", null, G],
  // Pesada con Des (máx. 1): dnd5e no suma Des en las pesadas, así que el módulo la añade con un efecto.
  ["plated-chainmail", "Plated chainmail", "Malla con placas", "heavy", "135 gp", 16, 1, 13, true, null, "", "60 lb.", null, G],
  ["spiked-shield", "Spiked shield", "Escudo con pinchos", "shield", "35 gp", 2, null, 0, false, "1d4 piercing", "", "7 lb.", null, { ...G, spikesNoMod: true }],
  ["steel-buckler", "Steel buckler", "Rodela de acero", "shield", "20 gp", 1, null, 0, false, null, "Block", "3 lb.", null, { ...G, original: "Buckler" }],
  ["pavise", "Pavise", "Pavés", "shield", "50 gp", 2, null, 15, false, null, "", "12 lb.", null, { ...G, original: "Tower Shield" }],
  ["heater-shield", "Heater shield", "Escudo cometa", "shield", "20 gp", 2, null, 13, false, null, "", "8 lb.", null, { book: "armorer" }],
  ["tower-shield", "Tower shield", "Escudo muralla", "shield", "75 gp", 3, null, 15, false, null, "Tower Shield", "15 lb.", null, { book: "armorer" }]
];

/* -------------------------------------------- */
/*  The Asinine Armory                          */
/* -------------------------------------------- */
// El libro es muy desigual: lo que rompe la escala del manual y de Expanded se ajusta («AJ», texto en
// `AA.Adjust.<id>` con lo que decía el PDF). Las armas de fuego quedan como el PDF: su carga y su fallo las compensan.
// «Reload N» es Capacidad (N) + Recarga. Las armas de monje son las de la lista de sugeridas del libro.
const A = { book: "asinine" };
const AJ = { book: "asinine", adjust: true };
const SIMPLE_M_A = [
  ["thrro-pillow", "Thrro pillow", "Almohada thrro", "2 gp", "1d4 bludgeoning", "5 lb.", "Finesse, light, thrown (range 5/30)", null, AJ],
  ["ceremonial-dagger", "Ceremonial dagger", "Daga ceremonial", "3 gp", "1d4 piercing", "1 lb.", "Finesse, light, monk, versatile (1d6)", null, A],
  ["shovel", "Shovel", "Pala", "3 gp", "1d6 bludgeoning", "5 lb.", "Kitted, versatile (1d8)", null, AJ],
  ["pitchfork", "Pitchfork", "Bieldo", "4 gp", "1d6 piercing", "4 lb.", "Finesse, thrown (range 20/60), versatile (1d8)", null, A],
  ["padded-gloves", "Padded gloves", "Guantes acolchados", "4 gp", "1d4 bludgeoning", "1 lb.", "Finesse, glove, light, monk", null, AJ],
  ["punching-daggers", "Punching daggers", "Dagas de puño", "4 gp", "1d4 piercing", "1 lb.", "Finesse, gripped, light, monk", null, AJ],
  ["cat-o-nine-tails", "Cat o' nine tails", "Gato de nueve colas", "5 gp", "1d4 slashing", "3 lb.", "Finesse, kitted, light", null, AJ],
  ["leather-gauntlets", "Leather gauntlets", "Guanteletes de cuero", "10 gp", "1d6 bludgeoning", "4 lb.", "Finesse, glove, monk", null, AJ]
];
const MARTIAL_M_A = [
  ["madu", "Madu", "Madu", "5 gp", "1d6 slashing", "6 lb.", "Finesse, light, monk, shield (1)", null, AJ],
  ["steel-gauntlets", "Steel gauntlets", "Guanteletes de acero", "10 gp", "1d8 bludgeoning", "8 lb.", "Glove", null, AJ],
  ["brandistock", "Brandistock", "Brandistoque", "15 gp", "1d10 piercing", "12 lb.", "Hidden, reach, two-handed", null, AJ],
  ["katar", "Katar", "Katar", "8 gp", "1d6 piercing", "4 lb.", "Finesse, gripped, light, monk", null, AJ],
  ["bladed-fan", "Bladed fan", "Abanico de cuchillas", "10 gp", "1d6 slashing", "2 lb.", "Block, finesse, light, monk, thrown (range 10/30)", null, AJ],
  ["chakram", "Chakram", "Chakram", "10 gp", "1d6 slashing", "4 lb.", "Finesse, light, monk, thrown (range 20/60)", null, AJ],
  ["pata", "Pata", "Pata", "10 gp", "1d8 piercing", "4 lb.", "Finesse, gripped, monk", null, AJ],
  ["khanda", "Khanda", "Khanda", "15 gp", "1d6 slashing", "6 lb.", "Finesse, gripped, light, monk", null, A],
  ["lantern-shield", "Lantern shield", "Escudo linterna", "15 gp", "1d6 piercing", "6 lb.", "Gripped, shield (1)", null, AJ],
  ["man-catcher", "Man catcher", "Atrapahombres", "15 gp", "1d8 piercing", "12 lb.", "Corral, reach, two-handed", null, A],
  ["anchor", "Anchor", "Ancla", "50 gp", "1d12 piercing", "30 lb.", "Corral, heavy, kitted, two-handed", null, AJ],
  ["double-sided-sword", "Double-sided sword", "Espada de dos hojas", "50 gp", "1d6 slashing", "8 lb.", "Double, finesse, monk, two-handed", null, AJ]
];
const ADVANCED_M_A = [
  ["ball-and-chain", "Ball and chain", "Bola y cadena", "50 gp", "1d12 bludgeoning", "30 lb.", "Heavy, hook, return, thrown (range 10/30), two-handed", null, AJ],
  ["bladed-wheel", "Bladed wheel", "Rueda de cuchillas", "50 gp", "1d12 slashing", "20 lb.", "Gripped, heavy, shield (2), two-handed", null, AJ]
];
const SIMPLE_R_A = [
  ["card", "Card", "Naipe", "1 gp", "1d4 slashing", "---", "Finesse, light, special, thrown (range 10/60)", null, A],
  ["house-card", "House card", "Naipe de la casa", "3 gp", "1d4 slashing", "1 lb.", "Finesse, kitted, light, special, thrown (range 10/60)", null, A],
  ["boomerang", "Boomerang", "Bumerán", "5 gp", "1d4 bludgeoning", "2 lb.", "Finesse, light, return, thrown (range 10/80)", null, A],
  ["joker-card", "Joker card", "Comodín", "5 gp", "1d4 slashing", "1 lb.", "Finesse, light, return, thrown (range 10/60)", null, AJ],
  ["slingshot", "Slingshot", "Tirachinas", "30 gp", "1d6 piercing", "1 lb.", "Ammunition (range 30/90), junk (1d4), light, rounds", null, A]
];
const MARTIAL_R_A = [
  ["hookshot", "Hookshot", "Lanzagarfios", "50 gp", "1d8 piercing", "6 lb.", "Glove, hook, range (10/100), return", null, AJ],
  ["dart-gun", "Dart gun", "Pistola de dardos", "10 gp", "1d4 piercing", "4 lb.", "Ammunition (range 30/90), capacity (3), reload", null, AJ],
  ["extraction-claw", "Extraction claw", "Garra extractora", "10 gp", "---", "5 lb.", "Lift, special, thrown (range 10/60)", null, A],
  ["pop-gun", "Pop gun", "Pistola de corcho", "20 gp", "2d8 force", "8 lb.", "Loading, range (10/30), two-handed", null, AJ]
];
const ADVANCED_R_A = [
  ["hand-ballista", "Hand ballista", "Balista de mano", "300 gp", "2d10 piercing", "50 lb.", "Ammunition (range 30/90), heavy, knockback (1), loading, rounds, two-handed", null, AJ],
  ["hydra-pistol", "Hydra pistol", "Pistola hidra", "150 gp", "3d6 piercing", "4 lb.", "Ammunition (range 20/40), blackpowder, capacity (1), loading, misfire (3), reload, rounds", null, A],
  ["harmonica-pistol", "Harmonica pistol", "Pistola armónica", "150 gp", "6d4 piercing", "4 lb.", "Ammunition (range 20/60), blackpowder, capacity (1), loading, misfire (8), reload", null, A],
  ["chain-revolver", "Chain revolver", "Revólver de cadena", "150 gp", "6d8 piercing", "5 lb.", "Ammunition (range 20/60), blackpowder, capacity (1), loading, misfire (10), reload", null, A],
  ["grenade-launcher", "Grenade launcher", "Lanzagranadas", "200 gp", "2d10 fire", "10 lb.", "Ammunition (range 30/120), blackpowder, capacity (3), explosive, loading, misfire (3), reload, rounds, two-handed", null, A],
  ["harpoon-rifle", "Harpoon rifle", "Fusil arponero", "200 gp", "2d6 piercing", "10 lb.", "Ammunition (range 20/60), blackpowder, capacity (1), loading, misfire (2), reload, two-handed, watertravel", null, A],
  ["hydra-shotgun", "Hydra shotgun", "Escopeta hidra", "200 gp", "4d6 piercing", "10 lb.", "Ammunition (range 10/60), blackpowder, capacity (2), loading, misfire (3), reload, rounds, two-handed", null, A],
  ["gyro-pistol", "Gyro pistol", "Pistola giro", "250 gp", "2d8 piercing", "4 lb.", "Ammunition (range 30/90), blackpowder, capacity (1), explosive, loading, misfire (8), reload, rounds", null, A],
  ["nock-rifle", "Nock rifle", "Fusil Nock", "250 gp", "1d20 piercing", "8 lb.", "Ammunition (range 30/120), blackpowder, capacity (1), knockback (1), loading, misfire (5), reload", null, A],
  ["crank-rifle", "Crank rifle", "Fusil de manivela", "300 gp", "1d10 piercing", "10 lb.", "Ammunition (range 30/90), blackpowder, capacity (6), loading, misfire (1), reload, two-handed", null, A],
  ["percussion-revolver", "Percussion revolver", "Revólver de percusión", "300 gp", "2d6 piercing", "10 lb.", "Ammunition (range 20/60), blackpowder, capacity (6), loading, misfire (2), reload, rounds, two-handed", null, A],
  ["turret-rifle", "Turret rifle", "Fusil de torreta", "350 gp", "1d10 piercing", "10 lb.", "Ammunition (range 30/90), blackpowder, capacity (12), loading, misfire (2), reload, two-handed", null, A],
  ["flame-thrower", "Flame thrower", "Lanzallamas", "400 gp", "1d12 fire", "20 lb.", "Ammunition (range 30/90), capacity (10), heavy, loading, misfire (2), reload, rounds, two-handed", null, A],
  ["cannon", "Cannon", "Cañón", "1000 gp", "2d12 piercing", "100 lb.", "Ammunition (range 30/120), blackpowder, capacity (1), explosive, heavy, junk (2d6), knockback (2), live-ammo, loading, misfire (3), reload, rounds, two-handed", null, A]
];
// Exóticas: las de Asinine que ya estaban (en Expanded o en Galore), con nombre propio.
const EXOTIC_M_A = [
  ["harvest-scythe", "Harvest scythe", "Guadaña de mies", "4 gp", "1d8 slashing", "4 lb.", "Hook, reach, two-handed", null, { ...AJ, original: "Scythe" }],
  ["side-handle-baton", "Side-handle baton", "Porra de mango lateral", "5 gp", "1d6 bludgeoning", "5 lb.", "Block, finesse, gripped, light, monk", null, { ...AJ, original: "Tonfa" }],
  ["tekko", "Tekko", "Tekko", "6 gp", "1d6 bludgeoning", "1 lb.", "Finesse, gripped, light, monk", null, { ...AJ, original: "Brass Knuckles" }],
  ["wristblade", "Wristblade", "Cuchilla de muñeca", "4 gp", "1d6 piercing", "4 lb.", "Finesse, gripped, hidden, light, monk", null, AJ],
  ["battle-scythe", "Battle scythe", "Guadaña de batalla", "10 gp", "2d6 slashing", "4 lb.", "Corral, heavy, monk, reach, two-handed", null, { ...AJ, original: "War Scythe" }],
  ["shuang-gou", "Shuang gou", "Shuang gou", "10 gp", "1d6 slashing", "4 lb.", "Corral, finesse, light, monk, trap", null, { ...AJ, original: "Hook Sword" }],
  ["wakizashi", "Wakizashi", "Wakizashi", "10 gp", "1d6 slashing", "6 lb.", "Finesse, light, monk, versatile (1d8)", null, { ...A, original: "Katana" }],
  ["berdysh", "Berdysh", "Berdysh", "30 gp", "1d12 slashing", "6 lb.", "Heavy, polearm, reach, two-handed", null, { ...AJ, original: "Bardiche" }],
  ["huitzauhqui", "Huitzauhqui", "Huitzauhqui", "30 gp", "1d10 slashing", "15 lb.", "Heavy, kitted, versatile (1d12)", null, { ...A, original: "Machuahuitl" }]
];
const EXOTIC_R_A = [
  ["hira-shuriken", "Hira-shuriken", "Hira-shuriken", "2 gp", "1d4 slashing", "1 lb.", "Covert, finesse, hidden, light, thrown (range 30/90)", null, { ...AJ, original: "Shuriken" }],
  ["fukiya", "Fukiya", "Fukiya", "10 gp", "1d4 piercing", "4 lb.", "Ammunition (range 30/90), covert, loading, monk, rounds", null, { ...AJ, original: "Blow Dart" }]
];


// Armas y armaduras de Expanded Armoury (Benjamin Campbell), adaptadas a las reglas de Expanded Weapons & Armor.
const EA = { source: "Armoury" }, EAJ = { source: "Armoury", exotic: true };
const SIMPLE_M_EA = [
  ["shiv", "Shiv", "Facón", "1 cp", "1d4 piercing", "1 lb.", "Covert, finesse, hidden, light, thrown (range 20/60)", null, EA],
  ["pernach", "Pernach", "Pernach", "5 gp", "1d6 bludgeoning", "4 lb.", "Demolish, heavy, strengthened", null, EA],
  ["awl-pike", "Awl pike", "Pica de lezna", "5 gp", "1d6 piercing", "4 lb.", "Defensive, reach", null, EA],
  ["serrated-chakram", "Serrated chakram", "Chakram dentado", "4 gp", "1d4 slashing", "1 lb.", "Bleeding, finesse, return, thrown (range 20/60)", null, EA]
];
const SIMPLE_R_EA = [
  ["guarded-shortbow", "Guarded shortbow", "Arco corto protegido", "30 gp", "1d6 piercing", "2 lb.", "Ammunition (range 80/320), defensive, two-handed", null, EA],
  ["bayonetted-light-crossbow", "Bayonetted light crossbow", "Ballesta ligera con bayoneta", "30 gp", "1d6 piercing", "6 lb.", "Ammunition (range 80/320), bayonetted, loading, two-handed", null, EA]
];
const MARTIAL_M_EA = [
  ["swordstaff", "Swordstaff", "Bastón espada", "20 gp", "1d8 slashing", "7 lb.", "Double-ended (1d6), heavy, two-handed", null, EA],
  ["partisan", "Partisan", "Partesana", "15 gp", "1d8 piercing", "6 lb.", "Parrying, polearm, reach, two-handed", null, EA],
  ["parrying-sword", "Parrying sword", "Espada de parada", "20 gp", "1d6 piercing", "2 lb.", "Finesse, light, parrying", null, EA]
];
const MARTIAL_R_EA = [
  ["scoped-longbow", "Scoped longbow", "Arco largo con mira", "60 gp", "1d8 piercing", "3 lb.", "Aiming, ammunition (range 150/600), heavy, two-handed", null, EA],
  ["mounted-heavy-crossbow", "Mounted heavy crossbow", "Ballesta pesada con bípode", "60 gp", "1d10 piercing", "18 lb.", "Aiming, ammunition (range 100/400), heavy, loading, two-handed", null, EA]
];
const ADVANCED_R_EA = [
  ["two-shot-hand-crossbow", "Two-shot hand crossbow", "Ballesta de mano doble", "100 gp", "1d6 piercing", "4 lb.", "Ammunition (range 30/120), double-decked, light, loading", null, EA]
];
const EXOTIC_M_EA = [
  ["tanto", "Tantō", "Tantō", "5 gp", "1d4 slashing", "1 lb.", "Bleeding, finesse, hidden, light", null, { ...EAJ, original: "Wakizashi" }],
  ["serrated-katana", "Serrated katana", "Katana dentada", "35 gp", "1d8 slashing", "3 lb.", "Bleeding, finesse, versatile (1d10)", null, { ...EAJ, original: "Katana" }],
  ["knightly-arming-sword", "Knightly arming sword", "Espada de caballero", "25 gp", "1d8 slashing", "3 lb.", "Defensive, versatile (1d10)", null, { ...EAJ, original: "Arming sword" }],
  ["jagged-scythe", "Jagged scythe", "Guadaña dentada", "10 gp", "1d6 slashing", "6 lb.", "Bleeding, heavy, reach, two-handed", null, { ...EAJ, original: "Scythe" }]
];
const EXOTIC_R_EA = [
  ["dart-blowpipe", "Dart blowpipe", "Cerbatana de dardos", "10 gp", "1d4 piercing", "1 lb.", "Ammunition (range 30/90), covert, finesse, loading", null, { ...EAJ, original: "Blowdart" }]
];

// [id, inglés, español, coste, peso, para (tipo de munición de dnd5e), cantidad, base?]

/* --- Expanded Armory and Gear Vol. 1 & 2 (Jason Mendell / Juan Marcano) --- */
const AG = { book: "armoryGear" };
const CD = { book: "clockwork" };

const FM = { book: "fightersManual" };
const ZT = { book: "tounzen" };
const TM = { book: "merchant" };
const MH = { book: "monsterHunter" };
const WF = { book: "wristsFists" };

const MARTIAL_M_MH = [
  ["silver-messer", "Knightly silver messer", "Messer de plata caballeresco", "115 gp", "1d6 slashing", "2 lb.", "Crippling, versatile (1d8), sil", null, MH],
  ["steel-langmesser", "Knightly steel langmesser", "Langmesser de acero caballeresco", "15 gp", "1d10 slashing", "4 lb.", "Crippling, heavy, two-handed", null, MH],
  ["silver-katzbalger", "Rogueish silver katzbalger", "Katzbalger de plata picaresco", "110 gp", "1d8 slashing", "2 lb.", "Finesse, sil", null, MH],
  ["silver-long-sabre", "Sorcerous silver long sabre", "Sable largo de plata hechicero", "150 gp", "1d10 slashing", "3 lb.", "Finesse, two-handed, sil", null, MH]
];
const MARTIAL_R_MH = [
  ["knightly-crossbow", "Knightly crossbow", "Ballesta caballeresca", "100 gp", "1d8 piercing", "4 lb.", "Ammunition (range 30/120), light, loading, point-blank, special", null, MH],
  ["rogueish-crossbow", "Rogueish crossbow", "Ballesta picaresca", "100 gp", "1d6 piercing", "2 lb.", "Ammunition (range 15/60), light, loading, point-blank, covert, special", null, MH],
  ["assassins-crossbow", "Assassin's crossbow", "Ballesta de asesino", "100 gp", "1d6 piercing", "3 lb.", "Ammunition (range 30/120), light, loading, point-blank, covert, special", null, MH]
];
const SIMPLE_M_WF = [
  ["bladed-knuckle-duster", "Bladed knuckle duster", "Puño americano con hoja", "5 sp", "1d4 slashing", "0.5 lb.", "Light, finesse, gripped", null, WF],
  ["spiked-knuckle-duster", "Spiked knuckle duster", "Puño americano con púas", "5 sp", "1d4 piercing", "0.5 lb.", "Light, finesse, gripped", null, WF],
  ["hand-wraps", "Hand wraps", "Vendas de combate", "1 sp", "1d4 bludgeoning", "0.25 lb.", "Light, finesse, monk, gripped", null, WF],
  ["spiked-caestus", "Spiked caestus", "Cesto con púas", "1 gp", "1d6 piercing", "0.5 lb.", "Light, brawler", null, WF],
  ["steel-fan", "Steel fan", "Abanico de acero", "5 sp", "1d4 slashing", "1 lb.", "Light, finesse, monk", null, WF]
];
const ARMOR_MH = [
  ["hunters-short-coat", "Hunter's short coat", "Casaca corta de cazador", "medium", "50 gp", 13, 2, 0, false, null, "", "20 lb.", null, MH],
  ["puff-and-slash", "Rogueish puff and slash", "Jubón acuchillado picaresco", "light", "10 gp", 11, null, 0, false, null, "", "10 lb.", null, MH]
];

const EXOTIC_M_FM = [
  ["dire-flail", "Dire flail", "Mayal funesto", "110 gp", "1d8 bludgeoning", "10 lb.", "disarm, double (1d8), two-handed", null, FM],
  ["drakkar", "Drakkar", "Drakkar", "50 gp", "1d8 piercing", "9 lb.", "disarm, versatile (1d10), polearm", null, FM],
  ["two-bladed-sword", "Two-bladed sword", "Espada de doble filo", "100 gp", "1d8 slashing", "10 lb.", "double (1d8), two-handed", null, FM]
];

const EXOTIC_M_ZT = [
  ["bladed-gauntlet", "Bladed gauntlet", "Guantelete con hoja", "10 gp", "1d6 slashing", "3 lb.", "gripped, disarm, special", null, ZT],
  ["godendag", "Godendag", "Godendag", "10 gp", "1d6 piercing", "10 lb.", "two-handed, double (1d6)", null, ZT],
  ["gythka", "Gythka", "Gythka", "5 gp", "1d8 slashing", "6 lb.", "double (1d6), heavy, two-handed", null, ZT],
  ["ravens-beak", "Raven's beak", "Pico de cuervo", "5 gp", "1d10 bludgeoning", "6 lb.", "heavy, two-handed, reach, special", null, { ...ZT, damageTypes: ["bludgeoning", "piercing"] }],
  ["spring-blade", "Spring blade", "Hoja de resorte", "3 gp", "1d4 slashing", "0.5 lb.", "light, finesse, covert", null, ZT]
];
const EXOTIC_R_ZT = [
  ["chakcha", "Chakcha", "Chakcha", "5 sp", "1d6 slashing", "1 lb.", "light, thrown (range 30/120)", null, ZT],
  ["heavy-draw-bow", "Heavy draw bow", "Arco de gran tensión", "100 gp", "1d8 piercing", "2 lb.", "ammunition (range 200/600), heavy, two-handed, special", null, ZT]
];

const SIMPLE_M_TM = [
  ["knobbed-club", "Knobbed club", "Clava nudosa", "2 sp", "1d6 bludgeoning", "3 lb.", "", null, TM],
  ["cudgel", "Cudgel", "Garrote corto", "5 sp", "1d6 bludgeoning", "4 lb.", "versatile (1d8)", null, TM],
  ["walking-stick", "Walking stick", "Bastón de paseo", "5 sp", "1d4 bludgeoning", "1 lb.", "finesse", null, TM],
  ["bone-knife", "Bone knife", "Cuchillo de hueso", "1 gp", "1d4 piercing", "1 lb.", "light, bleeding", null, TM],
  ["stone-knife", "Stone knife", "Cuchillo de piedra", "5 sp", "1d4 slashing", "1 lb.", "light", null, TM],
  ["hatchet", "Hatchet", "Hachuela", "2 gp", "1d6 slashing", "2 lb.", "light", null, TM],
  ["woodsmans-axe", "Woodsman's axe", "Hacha de leñador", "6 gp", "1d8 slashing", "5 lb.", "two-handed", null, TM],
  ["mallet", "Mallet", "Mazo de madera", "8 sp", "1d6 bludgeoning", "3 lb.", "", null, TM],
  ["masons-hammer", "Mason's hammer", "Martillo de cantero", "1 gp", "1d6 bludgeoning", "4 lb.", "versatile (1d8)", null, TM],
  ["studded-mace", "Studded mace", "Maza tachonada", "7 gp", "1d6 bludgeoning", "4 lb.", "", null, TM],
  ["billhook", "Billhook", "Podadera de guerra", "2 gp", "1d6 slashing", "4 lb.", "drag", null, TM],
  ["hunting-spear", "Hunting spear", "Lanza de caza", "3 gp", "1d8 piercing", "5 lb.", "two-handed", null, TM],
  ["boar-spear", "Boar spear", "Venablo de jabalí", "4 gp", "1d8 piercing", "6 lb.", "versatile (1d10)", null, TM],
  ["truncheon", "Truncheon", "Cachiporra", "8 sp", "1d4 bludgeoning", "1 lb.", "light", null, TM],
  ["sap", "Sap", "Porra de cuero", "1 gp", "1d4 bludgeoning", "2 lb.", "finesse", null, TM],
  ["frying-pan", "Frying pan", "Sartén de hierro", "5 cp", "1d4 bludgeoning", "3 lb.", "light", null, TM],
  ["hoe", "Hoe", "Azada", "1 gp", "1d6 slashing", "4 lb.", "", null, TM],
  ["weighted-chain", "Weighted chain", "Cadena lastrada", "5 gp", "1d4 bludgeoning", "3 lb.", "finesse, drag", null, TM]
];
const MARTIAL_M_TM = [
  ["bec-de-corbin", "Bec de corbin", "Bec de corbin", "30 gp", "1d10 piercing", "6 lb.", "reach", null, TM],
  ["spetum", "Spetum", "Espetón", "12 gp", "1d8 piercing", "5 lb.", "reach, versatile (1d10), hook", null, TM],
  ["dwarven-waraxe", "Dwarven waraxe", "Hacha de guerra enana", "30 gp", "1d10 slashing", "5 lb.", "versatile (1d12)", null, TM],
  ["orc-cleaver", "Orc cleaver", "Cuchilla orca", "18 gp", "1d12 slashing", "7 lb.", "heavy", null, TM],
  ["executioner-axe", "Executioner axe", "Hacha de verdugo", "40 gp", "2d6 slashing", "10 lb.", "heavy, two-handed, bleeding, lethal", null, TM]
];
const EXOTIC_M_TM = [
  ["crescent-axe", "Crescent axe", "Hacha creciente", "40 gp", "1d10 slashing", "7 lb.", "heavy, bleeding", null, TM],
  ["tepoztopilli", "Tepoztopilli", "Tepoztopilli", "30 gp", "1d10 piercing", "7 lb.", "reach", null, TM],
  ["bagh-nakh", "Bagh nakh", "Bagh nakh", "25 gp", "1d6 slashing", "0.5 lb.", "finesse, light, bleeding, covert", null, TM],
  ["hooked-spear", "Hooked spear", "Lanza con garfio", "35 gp", "1d10 piercing", "6 lb.", "reach, drag", null, TM],
  ["net-blade", "Net-blade", "Red con cuchillas", "30 gp", "1d4 slashing", "4 lb.", "special", null, TM],
  ["hook-chain", "Hook chain", "Cadena con gancho", "45 gp", "1d8 piercing", "7 lb.", "reach, drag", null, TM]
];
const SIMPLE_R_TM = [
  ["throwing-spike", "Throwing spike", "Púa arrojadiza", "1 sp", "1d4 piercing", "0.5 lb.", "thrown (range 15/45), covert", null, TM],
  ["staff-sling", "Staff sling", "Honda de bastón", "5 sp", "1d6 bludgeoning", "2 lb.", "ammunition (range 50/200), two-handed", null, TM],
  ["hunting-bow", "Hunting bow", "Arco de caza", "15 gp", "1d6 piercing", "2 lb.", "ammunition (range 60/240), two-handed", null, TM],
  ["throwing-ring", "Throwing ring", "Anillo arrojadizo", "1 gp", "1d4 slashing", "0.5 lb.", "finesse, thrown (range 20/60), bleeding", null, TM]
];
const MARTIAL_R_TM = [
  ["arbalest", "Arbalest", "Arbalesta", "120 gp", "1d12 piercing", "20 lb.", "ammunition (range 90/360), heavy, loading, two-handed", null, TM],
  ["windlass-crossbow", "Windlass crossbow", "Ballesta de torno", "200 gp", "2d6 piercing", "22 lb.", "ammunition (range 80/320), loading, two-handed", null, TM],
  ["double-crossbow", "Double crossbow", "Ballesta doble", "160 gp", "1d8 piercing", "12 lb.", "ammunition (range 80/320), heavy, loading, two-handed, double-decked", null, TM],
  ["crank-crossbow", "Crank crossbow", "Ballesta de manivela", "100 gp", "1d10 piercing", "14 lb.", "ammunition (range 100/400), loading, two-handed", null, TM],
  ["heavy-javelin", "Heavy javelin", "Jabalina pesada", "1 gp", "1d8 piercing", "3 lb.", "thrown (range 40/120)", null, TM],
  ["pilum", "Pilum", "Pilum", "2 gp", "1d8 piercing", "4 lb.", "thrown (range 30/90)", null, TM],
  ["heavy-throwing-axe", "Heavy throwing axe", "Hacha arrojadiza pesada", "10 gp", "1d10 slashing", "5 lb.", "thrown (range 20/60)", null, TM],
  ["boarding-spear", "Boarding spear", "Lanza de abordaje", "5 gp", "1d8 piercing", "5 lb.", "thrown (range 20/60), hook", null, TM],
  ["atlatl", "Atlatl", "Átlatl", "15 gp", "1d8 piercing", "2 lb.", "ammunition (range 60/240)", null, TM]
];
const EXOTIC_R_TM = [
  ["wrist-bow", "Wrist bow", "Arco de muñeca", "50 gp", "1d4 piercing", "1 lb.", "light, range (30/120), covert", null, TM],
  ["sleeve-darts", "Sleeve darts", "Dardos de manga", "35 gp", "1d4 piercing", "0.5 lb.", "finesse, thrown (range 20/60), covert", null, TM],
  ["spring-loaded-javelin-thrower", "Spring-loaded javelin thrower", "Lanzador de jabalinas de resorte", "120 gp", "1d10 piercing", "8 lb.", "ammunition (range 60/240)", null, TM],
  ["returning-chakram", "Returning chakram", "Chakram retornable", "60 gp", "1d8 slashing", "2 lb.", "finesse, thrown (range 40/120), return, bleeding", null, TM],
  ["rope-harpoon", "Rope harpoon", "Arpón con cuerda", "35 gp", "1d10 piercing", "7 lb.", "thrown (range 40/120), drag", null, TM],
  ["dart-caster", "Dart caster", "Lanzadardos", "25 gp", "1d4 piercing", "4 lb.", "ammunition (range 30/90), light", null, TM],
  ["net-launcher", "Net launcher", "Lanzarredes", "75 gp", "—", "12 lb.", "range (20/60), special", null, TM]
];
const ADVANCED_R_TM = [
  ["matchlock-musket", "Matchlock musket", "Mosquete de mecha", "350 gp", "1d12 piercing", "14 lb.", "ammunition (range 40/120), heavy, two-handed, loading, misfire (1)", null, TM],
  ["wheel-lock-musket", "Wheel-lock musket", "Mosquete de rueda", "600 gp", "1d10 piercing", "12 lb.", "ammunition (range 40/120), two-handed, loading, misfire (1)", null, TM],
  ["flintlock-musket", "Flintlock musket", "Mosquete de chispa", "800 gp", "2d8 piercing", "11 lb.", "ammunition (range 50/150), two-handed, loading, misfire (1)", null, TM],
  ["duckfoot-pistol", "Duckfoot pistol", "Pistola pata de pato", "400 gp", "1d10 piercing", "5 lb.", "ammunition (range 15/45), loading, misfire (1), scatter (cone 15)", null, TM],
  ["cavalry-pistol", "Cavalry pistol", "Pistola de caballería", "350 gp", "2d8 piercing", "4 lb.", "ammunition (range 30/90), loading, misfire (1)", null, TM]
];
const HH = { book: "exotic" };

const SIMPLE_M_CD = [
  ["cleaver", "Cleaver", "Cuchilla de carnicero", "1 gp", "1d4 slashing", "1 lb.", "brutal, covert", null, CD],
  ["fighting-claws", "Fighting claws", "Garras de combate", "3 gp", "1d4 slashing", "2 lb.", "finesse, bleeding, light, gripped", null, CD],
  ["machete", "Machete", "Machete", "5 gp", "1d6 slashing", "2 lb.", "special", null, CD],
  ["punching-dagger", "Punching dagger", "Daga de puño", "2 gp", "1d6 piercing", "2 lb.", "finesse, light, gripped", null, CD]
];
const SIMPLE_R_CD = [
  ["grappling-hook", "Grappling hook", "Garfio de escalada", "2 gp", "1d4 piercing", "4 lb.", "thrown (range 15/30), finesse, drag", null, CD]
];
const MARTIAL_M_CD = [
  ["baton", "Baton", "Porra", "5 gp", "1d6 bludgeoning", "2 lb.", "light, defensive, brawler", null, CD],
  ["bladestaff", "Bladestaff", "Bastón-hoja", "50 gp", "2d6 slashing", "15 lb.", "defensive, heavy, two-handed", null, CD],
  ["canesword", "Canesword", "Bastón-espada", "25 gp", "1d8 slashing", "3 lb.", "covert, finesse, special", null, { ...CD, damageTypes: ["slashing", "bludgeoning"] }],
  ["kpinga", "Kpinga", "Kpinga", "25 gp", "1d6 slashing", "5 lb.", "brutal, disarm, defensive, thrown (range 20/60)", null, CD],
  ["garrote", "Garrote", "Garrote", "3 gp", "1d4 slashing", "1/4 lb.", "finesse, covert, two-handed, hidden, corral", null, CD],
  ["urumi", "Urumi", "Urumi", "15 gp", "3d4 slashing", "2 lb.", "finesse, bleeding, reach, unwieldy", null, CD],
  ["yoyo", "Combat yo-yo", "Yo-yo de combate", "15 gp", "1d6 slashing", "1 lb.", "disarm, reach, light", null, CD]
];
const ADVANCED_M_CD = [
  ["battlefist", "Battlefist", "Puño de batalla", "520 gp", "2d6 bludgeoning", "12 lb.", "brutal, thrown (range 10/20), return, gripped", null, CD],
  ["buzz-axe", "Buzz-axe", "Hacha sierra", "360 gp", "2d6 slashing", "9 lb.", "brutal, bleeding, heavy, versatile (2d8)", null, CD],
  ["buzz-cutter", "Buzz-cutter", "Cortadora rotatoria", "280 gp", "2d6 slashing", "4 lb.", "bleeding, finesse, light, gripped", null, CD],
  ["chainsword", "Chainsword", "Espada sierra", "520 gp", "3d6 slashing", "18 lb.", "brutal, bleeding, heavy, two-handed, unwieldy", null, CD],
  ["ballistic-hammer", "Ballistic hammer", "Martillo balístico", "420 gp", "2d10 bludgeoning", "10 lb.", "loading, brutal, two-handed", null, CD],
  ["warjaw", "Warjaw", "Mandíbula mecánica", "440 gp", "2d6 piercing", "7 lb.", "light, gripped, corral", null, CD],
  ["zapper", "Zapper", "Porra eléctrica", "80 gp", "1d8 lightning", "3 lb.", "light, brawler, special", null, CD],
  ["magefist", "Magefist", "Puño arcano", "680 gp", "2d6 bludgeoning", "7 lb.", "brutal, variable, gripped", null, CD],
  ["manawhip", "Manawhip", "Látigo de maná", "750 gp", "2d6 slashing", "3 lb.", "reach, variable", null, CD],
  ["spellsaber", "Spellsaber", "Sable de conjuros", "680 gp", "2d6 piercing", "3 lb.", "finesse, light, variable, gripped", null, CD]
];
const ADVANCED_R_CD = [
  ["cane-gun", "Cane-gun", "Bastón-pistola", "55 gp", "2d6 piercing", "5 lb.", "ammunition (range 60/180), covert, loading", null, CD],
  ["palm-pistol", "Palm-pistol", "Pistola de palma", "40 gp", "2d8 piercing", "1 lb.", "ammunition (range 15/30), covert, light, loading", null, CD],
  ["burst-rifle", "Burst rifle", "Rifle de ráfaga", "240 gp", "5d6 piercing", "9 lb.", "ammunition (range 80/320), reload, capacity (6), scatter (cone 15)", null, CD],
  ["sawed-off-shotgun", "Sawed-off shotgun", "Escopeta recortada", "70 gp", "4d6 piercing", "4 lb.", "ammunition (range 15/30), bleeding, reload, capacity (2), scatter (cone 15)", null, CD],
  ["stunner", "Stunner", "Aturdidor eléctrico", "150 gp", "1d8 lightning", "2 lb.", "loading, range (15/30), special", null, CD]
];
const ARMOR_CD = [
  ["shadoweave", "Shadoweave", "Tejido sombrío", "light", "60 gp", 11, null, 0, false, null, "camouflaged", "3 lb.", null, CD],
  ["drowsilk", "Drowsilk", "Seda drow", "light", "120 gp", 12, null, 0, false, null, "plated", "5 lb.", null, CD],
  ["mimic-hide", "Mimic hide", "Piel mimética", "medium", "40 gp", 12, 2, 0, false, null, "camouflaged", "12 lb.", null, CD],
  ["wooden-slat", "Wooden slat", "Láminas de madera", "medium", "400 gp", 15, 2, 13, true, null, "plated", "35 lb.", null, CD],
  ["blastweave", "Blastweave", "Tejido explosivo", "heavy", "240 gp", 14, 0, 13, false, null, "plated, leathered", "40 lb.", null, CD],
  ["chitin-plate", "Chitin plate", "Placas de quitina", "heavy", "500 gp", 18, 0, 15, true, null, "plated, leathered", "75 lb.", null, CD],
  ["bashing-shield", "Bashing shield", "Escudo de embestida", "shield", "10 gp", 2, null, 0, false, "1d6 bludgeoning", "", "10 lb.", null, CD],
  ["collapsible-shield", "Collapsible shield", "Escudo plegable", "shield", "120 gp", 2, null, 0, false, null, "covert, light, gripped", "18 lb.", null, CD],
  ["throwing-shield", "Throwing shield", "Escudo arrojadizo", "shield", "35 gp", 2, null, 0, false, "1d6 slashing", "light, thrown (range 20/60), return", "2 lb.", null, CD]
];

const EXOTIC_M_HH = [
  ["akanabo", "Akanabo", "Akanabo", "75 gp", "3d6 bludgeoning", "30 lb.", "unwieldy, heavy, two-handed", null, HH],
  ["double-dagger", "Double dagger", "Daga doble", "5 gp", "1d4 piercing", "2 lb.", "double (1d4), finesse, light", null, HH],
  ["dwarven-urgosh", "Dwarven urgosh", "Urgosh enano", "15 gp", "1d8 slashing", "5 lb.", "double (1d6), two-handed, special", null, HH],
  ["hook-swords", "Hook swords", "Espadas gancho", "15 gp", "1d6 slashing", "2 lb.", "light, defensive, special", null, HH],
  ["iron-claw", "Iron claw", "Garra de hierro", "50 gp", "3d6 bludgeoning", "30 lb.", "unwieldy, reach, two-handed", null, HH],
  ["nine-section-whip", "Nine-section whip", "Látigo de nueve secciones", "10 gp", "1d8 bludgeoning", "5 lb.", "unwieldy, double (1d8)", null, HH],
  ["rope-dart", "Rope dart", "Dardo con cuerda", "5 gp", "1d6 bludgeoning", "2 lb.", "reach, two-handed, double (1d6)", null, HH],
  ["taiaha", "Taiaha", "Taiaha", "5 gp", "1d10 bludgeoning", "10 lb.", "double (1d6), two-handed", null, HH]
];
const MARTIAL_M_HH = [
  ["deer-antler-blade", "Deer antler blade", "Hojas asta de ciervo", "5 gp", "1d6 slashing", "1 lb.", "light, defensive", null, HH],
  ["emei-piercers", "Emei piercers", "Punzones Emei", "2 gp", "1d4 piercing", "0.5 lb.", "light, finesse, gripped", null, HH],
  ["ikwa", "Ikwa", "Ikwa", "10 gp", "1d8 piercing", "3 lb.", "finesse", null, HH],
  ["nine-ring-broadsword", "Nine-ring broadsword", "Espada ancha de nueve anillos", "50 gp", "2d6 slashing", "7 lb.", "unwieldy, heavy", null, HH],
  ["poleax", "Poleax", "Hacha de petos", "20 gp", "1d10 piercing", "6 lb.", "two-handed, variable", null, HH],
  ["wind-and-fire-wheels", "Wind and fire wheels", "Ruedas de viento y fuego", "10 gp", "1d6 slashing", "2 lb.", "light, thrown (range 10/20), defensive", null, HH]
];

const MARTIAL_M_AG = [
  ["claw-bracer", "Claw bracer", "Brazalete con garras", "30 gp", "1d6 piercing", "2 lb.", "finesse, light, gripped, disarm", null, { ...AG, damageTypes: ["piercing", "slashing"] }],
  ["full-blade", "Full blade", "Mandoble colosal", "1500 gp", "2d8 slashing", "20 lb.", "heavy, two-handed, strength (20)", null, AG],
  ["jitte", "Jitte", "Jitte", "5 sp", "1d4 bludgeoning", "2 lb.", "finesse, light, monk, disarm", null, AG],
  ["kama", "Kama", "Kama", "2 gp", "1d4 slashing", "2 lb.", "finesse, light, monk, disarm", null, AG],
  ["nekode", "Nekode", "Nekode", "5 gp", "1d4 piercing", "2 lb.", "light, gripped, disarm", null, AG],
  ["jian", "Jian", "Jian", "20 gp", "1d8 piercing", "2 lb.", "finesse, light", null, { ...AG, damageTypes: ["piercing", "slashing"] }],
  ["kopis", "Kopis", "Kopis", "10 gp", "1d6 slashing", "3 lb.", "finesse, light", null, AG],
  ["orc-double-axe", "Orc double axe", "Hacha doble orca", "60 gp", "1d8 slashing", "15 lb.", "heavy, two-handed, double", null, AG],
  ["ring-blade", "Ring blade", "Hoja anular", "100 gp", "1d10 slashing", "8 lb.", "finesse, thrown (range 10/30), two-handed", null, AG]
];
const MARTIAL_R_AG = [
  ["bolas", "Bolas", "Boleadoras", "1 gp", "1d4 bludgeoning", "2 lb.", "finesse, light, thrown (range 10/30)", null, AG]
];
const ARMOR_AG = [
  ["aspis", "Aspis", "Aspis", "shield", "20 gp", 3, null, 15, true, null, "heavy", "15 lb.", null, AG]
];

const AMMO = [
  ["arrows", "Arrows (20)", "Flechas (20)", "1 gp", "1 lb.", "arrow", 20, "arrow"],
  ["blowgun-needles", "Blowgun needles (50)", "Agujas de cerbatana (50)", "1 gp", "1 lb.", "blowgunNeedle", 50, "blowgunneedle"],
  ["crossbow-bolts", "Crossbow bolts (20)", "Virotes de ballesta (20)", "1 gp", "1.5 lb.", "crossbowBolt", 20, "crossbowbolt"],
  ["sling-bullets", "Sling bullets (20)", "Balas de honda (20)", "4 cp", "1.5 lb.", "slingBullet", 20, "slingbullet"],
  ["paper-cartridges", "Paper Cartridge Bullets (20)", "Cartuchos de papel (20)", "3 gp", "2 lb.", "firearmBullet", 20],
  ["bellows-canisters", "Bellows Canister (20)", "Bombonas de fuelle (20)", "5 gp", "4 lb.", "bellowsCanister", 20],
  // Galore: munición de sus armas de fuego (subtipo nuevo) y el virote de draconita (precio propuesto).
  ["metal-shot", "Metal shot (10)", "Balas de metal (10)", "3 gp", "2 lb.", "metalShot", 10, null, G],
  ["draconite-bolt", "Draconite bolt", "Virote de draconita", "25 gp", "0.075 lb.", "crossbowBolt", 1, null, G],
  // Asinine: munición de sus armas (precios del PDF; pesos propuestos).
  ["rifle-cartridges", "Rifle cartridges (5)", "Cartuchos de fusil (5)", "10 gp", "1 lb.", "rifleRound", 5, null, A],
  ["shotgun-shells", "Shotgun shells (5)", "Cartuchos de escopeta (5)", "5 gp", "1 lb.", "shotgunShell", 5, null, A],
  ["launcher-grenade", "Launcher grenade", "Granada de lanzador", "10 gp", "1 lb.", "grenadeRound", 1, null, A],
  ["cannonballs", "Cannonballs (5)", "Balas de cañón (5)", "20 gp", "20 lb.", "cannonball", 5, null, A],
  ["ballista-bolts", "Ballista bolts (10)", "Virotes de balista (10)", "20 gp", "10 lb.", "ballistaBolt", 10, null, A],
  ["harpoons", "Harpoons (5)", "Arpones (5)", "2.5 gp", "10 lb.", "harpoonRound", 5, null, A],
  ["blunt-arrows", "Blunt arrows (20)", "Flechas romas (20)", "2 gp", "1 lb.", "arrow", 20, null],
  ["fire-arrows", "Fire arrows (10)", "Flechas incendiarias (10)", "15 gp", "1 lb.", "arrow", 10, null],
  ["grappling-bolts", "Grappling bolts (5)", "Virotes de agarre (5)", "15 gp", "2 lb.", "crossbowBolt", 5, null],
  // Travelling Merchant: munición especializada
  ["shaped-lead-bullets", "Shaped lead bullets (20)", "Balas de plomo perfiladas (20)", "1 sp", "1 lb.", "slingBullet", 20, null, TM],
  ["bodkin-arrows", "Bodkin arrows (20)", "Flechas bodkin (20)", "3 gp", "1 lb.", "arrow", 20, null, TM],
  ["whistling-arrows", "Whistling arrows (10)", "Flechas silbadoras (10)", "1 gp", "0.5 lb.", "arrow", 10, null, TM],
  ["signal-arrows", "Signal arrows (5)", "Flechas de señal (5)", "1 gp", "0.5 lb.", "arrow", 5, null, TM],
  ["flight-arrows", "Flight arrows (20)", "Flechas de largo alcance (20)", "2 gp", "1 lb.", "arrow", 20, null, TM],
  // The Complete Armorer's Handbook: munición especial
  ["firecracker-ammo", "Firecracker arrows (5)", "Flechas petardo (5)", "20 gp", "0.25 lb.", "arrow", 5, null, { book: "armorer" }],
  ["shadow-ammo", "Shadow arrows (5)", "Flechas sombrías (5)", "100 gp", "0.25 lb.", "arrow", 5, null, { book: "armorer" }],
  ["broadhead-arrows", "Broadhead arrows (10)", "Flechas de punta ancha (10)", "50 gp", "0.5 lb.", "arrow", 10, null, { book: "armorer" }],
  ["berserk-dart", "Berserk darts (5)", "Dardos frenéticos (5)", "200 gp", "0.25 lb.", "blowgunNeedle", 5, null, { book: "armorer" }],
  ["sleep-dart", "Sleep darts (5)", "Dardos soporíferos (5)", "150 gp", "0.25 lb.", "blowgunNeedle", 5, null, { book: "armorer" }],
  ["broadhead-war-arrows", "Broadhead war arrows (20)", "Flechas de guerra dentadas (20)", "3 gp", "1 lb.", "arrow", 20, null, TM],
  ["bodkin-bolts", "Bodkin bolts (20)", "Virotes bodkin (20)", "4 gp", "1.5 lb.", "crossbowBolt", 20, null, TM],
  ["barbed-bolts", "Barbed bolts (20)", "Virotes dentados (20)", "4 gp", "1.5 lb.", "crossbowBolt", 20, null, TM],
  ["needle-cluster", "Needle cluster (10)", "Racimo de agujas (10)", "6 gp", "0.5 lb.", "blowgunNeedle", 10, null, TM],
  ["silvered-shot", "Silvered shot (10)", "Balas plateadas (10)", "5 gp", "2 lb.", "firearmBullet", 10, null, TM],
  ["incendiary-shot", "Incendiary shot (10)", "Balas incendiarias (10)", "4 gp", "2 lb.", "firearmBullet", 10, null, TM],
  // Monster Hunter's Armory: virotes especializados
  ["bait-bolt", "Bait bolt (10)", "Virote de cebo (10)", "80 gp", "0.5 lb.", "crossbowBolt", 10, null, MH],
  ["broadhead-bolt", "Broadhead bolt (10)", "Virote de punta ancha (10)", "80 gp", "0.5 lb.", "crossbowBolt", 10, null, MH],
  ["exploding-bolt", "Exploding bolt (10)", "Virote explosivo (10)", "130 gp", "0.5 lb.", "crossbowBolt", 10, null, MH],
  ["piercing-bolt", "Piercing bolt (10)", "Virote perforante (10)", "70 gp", "0.5 lb.", "crossbowBolt", 10, null, MH],
  ["precision-bolt", "Precision bolt (10)", "Virote de precisión (10)", "100 gp", "0.5 lb.", "crossbowBolt", 10, null, MH],
  ["shrapnel-bolt", "Shrapnel bolt (10)", "Virote de metralla (10)", "100 gp", "0.5 lb.", "crossbowBolt", 10, null, MH],
  ["bleeding-bolt", "Bleeding bolt (10)", "Virote sangrante (10)", "80 gp", "0.5 lb.", "crossbowBolt", 10, null, MH]
];
// [id, inglés, español, categoría, coste, CA, máx. Des (null sin límite, 0 nada), Fuerza, sigilo, daño de pinchos, propiedades, peso, base?]
const ARMOR = [
  ["spiked-clothing", "Spiked Clothing", "Ropa con pinchos", "clothing", "20 gp", null, null, 0, false, "1d4 piercing", "", "3 lb."],
  ["padded", "Padded", "Acolchada", "light", "5 gp", 11, null, 0, true, null, "", "8 lb.", "padded"],
  ["leather", "Leather", "Cuero", "light", "10 gp", 11, null, 0, false, null, "", "10 lb.", "leather"],
  ["studded-leather", "Studded Leather", "Cuero tachonado", "light", "45 gp", 12, null, 0, false, null, "", "13 lb.", "studded"],
  ["brigandine", "Brigandine", "Brigantina", "light", "1500 gp", 13, null, 0, false, null, "", "15 lb."],
  ["light-spiked", "Light Spiked", "Armadura ligera con pinchos", "light", "2000 gp", 14, null, 11, false, "1d6 piercing", "", "18 lb."],
  ["light-carapace", "Light Carapace", "Caparazón ligero", "light", "10000 gp", 15, null, 11, false, null, "", "20 lb."],
  ["hide", "Hide", "Pieles", "medium", "10 gp", 12, 2, 0, false, null, "cold-weather", "12 lb.", "hide"],
  ["chain-shirt", "Chain shirt", "Camisote de mallas", "medium", "50 gp", 13, 2, 0, false, null, "", "20 lb.", "chainshirt"],
  ["scale-mail", "Scale mail", "Cota de escamas", "medium", "50 gp", 14, 2, 0, true, null, "", "45 lb.", "scalemail"],
  ["breastplate", "Breastplate", "Coraza", "medium", "400 gp", 14, 2, 0, false, null, "", "20 lb.", "breastplate"],
  ["half-plate", "Half plate", "Semiplacas", "medium", "750 gp", 15, 2, 0, true, null, "", "40 lb.", "halfplate"],
  ["laminar-plate", "Laminar plate", "Placas laminares", "medium", "1500 gp", 15, 2, 0, false, null, "", "35 lb."],
  ["medium-spiked", "Medium Spiked", "Armadura media con pinchos", "medium", "4000 gp", 16, 2, 13, true, "1d8 piercing", "", "45 lb."],
  ["medium-carapace", "Medium Carapace", "Caparazón medio", "medium", "15000 gp", 17, 2, 13, true, null, "", "50 lb."],
  ["ring-mail", "Ring Mail", "Cota de anillas", "heavy", "30 gp", 14, 0, 0, true, null, "", "40 lb.", "ringmail"],
  ["chain-mail", "Chain mail", "Cota de mallas", "heavy", "50 gp", 16, 0, 13, true, null, "", "55 lb.", "chainmail"],
  ["splint", "Splint", "Bandas", "heavy", "200 gp", 17, 0, 15, true, null, "", "60 lb.", "splint"],
  ["plate", "Plate", "Placas", "heavy", "1500 gp", 18, 0, 15, true, null, "", "65 lb.", "plate"],
  ["lamellan-plate", "Lamellan plate", "Placas lamelares", "heavy", "2000 gp", 18, 0, 15, false, null, "", "60 lb."],
  ["heavy-spiked", "Heavy Spiked", "Armadura pesada con pinchos", "heavy", "6000 gp", 19, 0, 17, true, "1d10 piercing", "Heavy", "70 lb."],
  ["heavy-carapace", "Heavy Carapace", "Caparazón pesado", "heavy", "20000 gp", 20, 0, 17, true, null, "", "75 lb."],
  ["buckler", "Buckler", "Rodela", "shield", "5 gp", 1, null, 0, false, "1d4 bludgeoning", "Deflect", "2 lb."],
  ["round", "Round", "Escudo redondo", "shield", "10 gp", 2, null, 0, false, "1d6 bludgeoning", "", "6 lb.", "shield"],
  ["tower", "Tower", "Escudo torre", "shield", "1500 gp", 3, null, 17, false, "1d8 bludgeoning", "Heavy", "45 lb."]  ,
  // Expanded Armoury: armaduras ligeras, medias, pesadas y especiales
  ["thiefs-armour", "Thief's armour", "Armadura de ladrón", "light", "20 gp", 11, null, 0, false, null, "Pocketed", "10 lb.", null, EA],
  ["glade-leathers", "Glade leathers", "Cueros de claro", "light", "15 gp", 11, null, 0, false, null, "Camouflaged", "10 lb.", null, EA],
  ["assassins-armour", "Assassin's armour", "Armadura de asesino", "light", "45 gp", 10, null, 0, false, null, "Camouflaged, lightened", "8 lb.", null, EA],
  ["tough-studs", "Tough studs", "Tachones recios", "light", "25 gp", 13, null, 0, false, null, "Bolstered", "16 lb.", null, EA],
  ["plated-scale", "Plated scale", "Escamas enchapadas", "medium", "75 gp", 14, 2, 0, true, null, "Plated", "45 lb.", null, EA],
  ["tough-breastplate", "Tough breastplate", "Coraza recia", "medium", "500 gp", 15, 2, 0, false, null, "Bolstered", "25 lb.", null, EA],
  ["fine-tuned-chain-shirt", "Fine-tuned chain shirt", "Camisote equilibrado", "medium", "100 gp", 13, 2, 0, false, null, "Balanced", "20 lb.", null, EA],
  ["spiked-half-plate", "Spiked half plate", "Semiplacas con pinchos", "medium", "1000 gp", 15, 2, 0, true, "1d4 piercing", "Spiked", "45 lb.", null, EA],
  ["lighter-splint", "Lighter splint", "Bandas aligeradas", "heavy", "200 gp", 16, 0, 15, true, null, "Lightened", "50 lb.", null, EA],
  ["rooted-ring-mail", "Rooted ring mail", "Anillas arraigadas", "heavy", "50 gp", 14, 0, 0, true, null, "Rooted", "45 lb.", null, EA],
  ["leathered-plate", "Leathered plate", "Placas encueradas", "heavy", "2000 gp", 18, 0, 15, true, null, "Leathered", "65 lb.", null, EA],
  ["tough-chain-mail", "Tough chain mail", "Mallas recias", "heavy", "100 gp", 17, 0, 13, true, null, "Bolstered", "60 lb.", null, EA],
  ["midnights-skin", "Midnight's Skin", "Piel de medianoche", "light", "200 gp", 10, null, 0, false, null, "Camouflaged, lightened, pocketed", "10 lb.", null, EA],
  ["sentinels-skin", "Sentinel's Skin", "Piel de centinela", "medium", "850 gp", 16, 2, 0, false, "1d4 piercing", "Balanced, bolstered, spiked", "30 lb.", null, EA],
  ["shellskin", "Shellskin", "Caparazón blindado", "heavy", "2800 gp", 20, 0, 15, true, null, "Bolstered (2), lockable, rooted", "75 lb.", null, EA],
  ...AD_ARMOR
];

/* -------------------------------------------- */
/*  Intérprete                                  */
/* -------------------------------------------- */

const NAMES = {
  adaptable: "aaAdaptable", agile: "aaAgile", ammunition: "amm", blackpowder: "aaBlackpowder", bludgeon: "aaBludgeon",
  brawler: "aaBrawler", brutal: "aaBrutal", bulky: "aaBulky", bypass: "aaBypass", covert: "aaCovert", cumbersome: "aaCumbersome",
  defensive: "aaDefensive", deflect: "aaDeflect", demolish: "aaDemolish", disarm: "aaDisarm", drag: "aaDrag", execute: "aaExecute",
  finesse: "fin", flexible: "aaFlexible", glove: "aaGlove", heavy: "hvy", hidden: "aaHidden", lacerate: "aaLacerate", light: "lgt",
  liquidate: "aaLiquidate", loading: "lod", momentum: "aaMomentum", mount: "aaMount", nimble: "aaNimble", parry: "aaParry",
  penetrate: "aaPenetrate", reach: "rch", repeater: "aaRepeater", scatter: "aaScatter", special: "spc", swift: "aaSwift",
  thrown: "thr", "two-handed": "two", unwieldy: "aaUnwieldy", variable: "aaVariable", versatile: "ver",
  // Armour, Items, and Weapons Galore
  block: "aaBlock", capacity: "aaCapacity", double: "aaDouble", ki: "aaKi", masterwork: "aaMasterwork", misfire: "aaMisfire",
  monk: "aaMonk", "one-hand-finesse": "aaOneHandFinesse", polearm: "aaPolearm", reload: "aaReload", returning: "ret",
  split: "aaSplit", steady: "aaSteady", strength: "aaStrength", swing: "aaSwing", trap: "aaTrap", volley: "aaVolley",
  // The Asinine Armory («range» sólo da el alcance de un arma que no es arrojadiza ni de munición)
  corral: "aaCorral", explosive: "aaExplosive", gripped: "aaGripped", hook: "aaHook", junk: "aaJunk", kitted: "aaKitted",
  knockback: "aaKnockback", lift: "aaLift", "live-ammo": "aaLiveAmmo", range: "range", return: "aaReturn", rounds: "aaRounds",
  shield: "aaShield", watertravel: "aaWatertravel",
  // Expanded Armoury
  bleeding: "aaBleeding",
  "goblin fit": "aaGoblinFit", "close quarters": "aaCloseQuarters", "punting": "aaPunting",
  "long load": "aaLongLoad", "rifling": "aaRifling", "burst fire": "aaBurstFire",
  "automatic": "aaAutomatic", "multi-shot": "aaMultiShot", "shredding": "aaShredding",
  "cover breaking": "aaCoverBreaking", strengthened: "aaStrengthened", lightened: "aaLightened", parrying: "aaParrying",
  heated: "aaHeated", frozen: "aaFrozen", "double-ended": "aaDoubleEnded", aiming: "aaAiming",
  bayonetted: "aaBayonetted", "double-decked": "aaDoubleDecked",
  bolstered: "aaBolstered", plated: "aaPlated", "chain-linked": "aaChainLinked", leathered: "aaLeathered",
  camouflaged: "aaCamouflaged", pocketed: "aaPocketed", balanced: "aaBalanced", spiked: "aaSpikedArmor",
  lockable: "aaLockable", rooted: "aaRooted", lethal: "aaLethal",
  // Monster Hunter's Armory
  crippling: "aaCrippling", "point-blank": "aaPointBlank", sil: "sil", silvered: "sil",
  // Oriental Campaigns
  "charge-breaker": "aaChargeBreaker", "dual-wielder": "aaDualWielder", tamahagane: "aaTamahagane",
  "tower shield": "aaTowerShield",
  concealed: "aaConcealed", noisy: "aaNoisy", "cumbersome-armor": "aaCumbersomeArmor",
  "cold-weather": "aaColdWeather", masterforged: "aaMasterforged", "wooden-armor": "aaWoodenArmor",
  "pop-out-knife": "aaPopOutKnife", "pop-out-spear": "aaPopOutSpear", "secret-compartment": "aaSecretCompartment",
  // Locked & Loaded
  "ll-auto": "aaLLAuto", "ll-bulky": "aaLLBulky", "ll-burst": "aaLLBurst", "ll-explosive": "aaLLExplosive",
  "ll-reliability": "aaLLReliability", "ll-reload": "aaLLReload", "ll-repeating": "aaLLRepeating", "ll-scatter": "aaLLScatter", "ll-siege": "aaLLSiege",
  // Grim Hollow: Player's Guide (Ch. 10 Advanced Weapons)
  "armor piercing": "aaArmorPiercing", precise: "aaPrecise",
  defending: "aaDefending", disarming: "aaDisarming", entangling: "aaEntangling", guard: "aaGuard",
  hafted: "aaHafted", magazine: "aaMagazine", restraining: "aaRestraining", "gh-returning": "aaReturning",
  set: "aaSet", "strong-draw": "aaStrongDraw", tripping: "aaTripping",
  // Tome of Heroes
  "double-headed": "aaDoubleHeaded", gunpowder: "aaGunpowder",
};
const DMG = { slashing: "slashing", piercing: "piercing", bludgeoning: "bludgeoning", bludgeon: "bludgeoning", fire: "fire", cold: "cold", lightning: "lightning", acid: "acid", force: "force" };

/** «1 gp» → {value: 1, denomination: "gp"}; «---» → 0 po. */
export function parseCost(s) {
  const m = String(s).match(/([\d.]+)\s*(cp|sp|ep|gp|pp)/);
  return m ? { value: Number(m[1]), denomination: m[2] } : { value: 0, denomination: "gp" };
}
/** «1/4 lb.» → 0.25. */
export function parseWeight(s) {
  const m = String(s).match(/(\d+)(?:\/(\d+))?(\.\d+)?/);
  if (!m) return 0;
  return m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1] + (m[3] ?? ""));
}
/** «2d6 slashing» → {number, die, types}; «---» → null. */
export function parseDamage(s) {
  const m = String(s).match(/(\d+)d(\d+)\s+([a-z]+)/i);
  if (m) return { number: Number(m[1]), die: Number(m[2]), types: [DMG[m[3].toLowerCase()] ?? m[3].toLowerCase()] };
  const flat = String(s).match(/^(\d+)\s+([a-z]+)$/i);
  return flat ? { number: null, die: 0, bonus: Number(flat[1]), types: [DMG[flat[2].toLowerCase()] ?? flat[2].toLowerCase()] } : null;
}
/** «Flexible (1d4), thrown (range 20/60), scatter (cone 15)» → {props, values, range}. */
export function parseProps(s) {
  const props = new Set(), values = {};
  let range = null;
  for (const raw of String(s).split(/,(?![^(]*\))/).map(x => x.trim()).filter(Boolean)) {
    const m = raw.match(/^([a-z -]+?)\s*(?:\(([^)]*)\))?$/i);
    if (!m) continue;
    const key = NAMES[m[1].toLowerCase()];
    if (!key) throw new Error(`Propiedad desconocida: ${raw}`);
    if (key !== "range") props.add(key);
    const arg = m[2]?.trim();
    if (!arg) continue;
    const r = arg.match(/(?:range\s+)?(\d+)(?:\/(\d+))?$/);
    if ((key === "thr" || key === "amm" || key === "range") && r) range = { value: Number(r[1]), long: r[2] ? Number(r[2]) : null };
    else if (key === "aaScatter") { const sc = arg.match(/(line|cone|square)\s+(\d+)/); values[key] = { shape: sc[1], size: Number(sc[2]) }; }
    else values[key] = arg;
  }
  return { props, values, range };
}

// Las de asta del manual (Guja, Alabarda, Bastón, Lanza) también valen con Maestro de armas de asta.
const POLEARM_EWA = ["glaive", "halberd", "quarterstaff", "shortspear"];
const weaponEntry = (category) => ([id, en, es, cost, damage, weight, props, base, extra = {}]) => {
  const p = parseProps(props);
  if (POLEARM_EWA.includes(id)) p.props.add("aaPolearm");
  const dmg = parseDamage(damage);
  if (dmg && p.props.has("aaVariable")) dmg.types = ["bludgeoning", "piercing", "slashing"];
  if (dmg && extra.damageTypes) dmg.types = extra.damageTypes;
  return { id, en, es, kind: "weapon", category, cost: parseCost(cost), damage: dmg, weight: parseWeight(weight),
    props: p.props, values: p.values, range: p.range, base: base ?? null, ...extra };
};
const armorEntry = ([id, en, es, category, cost, ac, dexMax, str, stealth, spikes, props, weight, base, extra = {}]) => {
  const p = parseProps(props);
  return { id, en, es, kind: category === "shield" ? "shield" : "armor", category, cost: parseCost(cost), ac, dexMax, str, stealth,
    spikes: spikes ? parseDamage(spikes) : null, props: p.props, values: p.values, range: p.range, weight: parseWeight(weight), base: base ?? null, ...extra };
};
const ammoEntry = ([id, en, es, cost, weight, ammoType, quantity, base, extra = {}]) =>
  ({ id, en, es, kind: "ammo", category: "ammo", cost: parseCost(cost), weight: parseWeight(weight), ammoType, quantity,
    values: {}, base: base ?? null, ...extra, props: new Set(extra.props ?? []) });


const SKIP_BOLT_IDS = new Set(["arrows", "bodkin-arrows", "broadhead-war-arrows", "broadhead-arrows"]);
const boltIdFor = (id) => id.endsWith("-arrows") ? id.replace(/-arrows$/, "-bolts")
  : id.endsWith("-arrow") ? id.replace(/-arrow$/, "-bolt")
  : id.endsWith("-ammo") ? id.replace(/-ammo$/, "-bolts")
  : `${id}-bolt`;
const boltNameEn = (en) => /\bArrows\b/i.test(en) ? en.replace(/\bArrows\b/g, "Bolts").replace(/\barrows\b/g, "bolts")
  : /\bArrow\b/i.test(en) ? en.replace(/\bArrow\b/g, "Bolt").replace(/\barrow\b/g, "bolt")
  : /\bAmmunition\b/i.test(en) ? en.replace(/\bAmmunition\b/g, "Bolt")
  : `${en} (Bolt)`;
const ES_FEM_ADJ = {
  romas: "romos", incendiarias: "incendiarios", silbadoras: "silbadores", sombrías: "sombríos",
  supresoras: "supresores", sagradas: "sagrados", dentadas: "dentados", explosivas: "explosivos",
  disruptoras: "disruptores", buscadoras: "buscadores",
  seductora: "seductor", explosiva: "explosivo", curva: "curvo", drenadora: "drenador",
  cegadora: "cegador", apresadora: "apresador", guiadora: "guiador", apresurada: "apresurado",
  silenciadora: "silenciador", elevadora: "elevador", marcadora: "marcador", reductora: "reductor",
  somnífera: "somnífero", ralentizadora: "ralentizador", castigadora: "castigador", ligada: "ligado",
  enredadera: "enredadero", vampírica: "vampírico"
};
const fixEsMasc = (s) => s.replace(/\b([a-záéíóúñ]+)\b/gi, m => ES_FEM_ADJ[m.toLowerCase()] ?? m);
const boltNameEs = (es) => /\bFlechas\b/i.test(es) ? fixEsMasc(es.replace(/\bFlechas\b/g, "Virotes").replace(/\bflechas\b/g, "virotes"))
  : /\bFlecha\b/i.test(es) ? fixEsMasc(es.replace(/\bFlecha\b/g, "Virote").replace(/\bflecha\b/g, "virote"))
  : /\bMunici[oó]n\b/i.test(es) ? fixEsMasc(es.replace(/\bMunici[oó]n\b/g, "Virote"))
  : `${es} (Virote)`;

function makeBoltVariants(baseList) {
  const existing = new Set(baseList.map(e => e.id));
  const out = [];
  for (const e of baseList) {
    if (e.kind !== "ammo" || e.ammoType !== "arrow" || e.book === "grimHollow" || SKIP_BOLT_IDS.has(e.id)) continue;
    const bid = boltIdFor(e.id);
    if (existing.has(bid)) continue;
    existing.add(bid);
    out.push({
      ...e,
      id: bid,
      baseId: e.id,
      ammoType: "crossbowBolt",
      en: boltNameEn(e.en),
      es: boltNameEs(e.es),
      props: new Set(e.props ?? [])
    });
  }
  return out;
}

/** Armas de fuego: número de fallo para todas y fabricante (con nombre propio las que se llamaban igual que otra). */
const BASE_CATALOG = [
  ...SIMPLE_M.map(weaponEntry("simpleM")), ...MARTIAL_M.map(weaponEntry("martialM")),
  ...SIMPLE_R.map(weaponEntry("simpleR")), ...MARTIAL_R.map(weaponEntry("martialR")),
  ...ADVANCED_M.map(weaponEntry("advancedM")), ...ADVANCED_R.map(weaponEntry("advancedR")),
  ...SIMPLE_M_G.map(weaponEntry("simpleM")), ...MARTIAL_M_G.map(weaponEntry("martialM")),
  ...MARTIAL_R_G.map(weaponEntry("martialR")), ...ADVANCED_M_G.map(weaponEntry("advancedM")), ...ADVANCED_R_G.map(weaponEntry("advancedR")),
  ...EXOTIC_M.map(weaponEntry("exoticM")), ...EXOTIC_R.map(weaponEntry("exoticR")),
  ...SIMPLE_M_A.map(weaponEntry("simpleM")), ...MARTIAL_M_A.map(weaponEntry("martialM")), ...ADVANCED_M_A.map(weaponEntry("advancedM")),
  ...SIMPLE_R_A.map(weaponEntry("simpleR")), ...MARTIAL_R_A.map(weaponEntry("martialR")), ...ADVANCED_R_A.map(weaponEntry("advancedR")),
  ...EXOTIC_M_A.map(weaponEntry("exoticM")), ...EXOTIC_R_A.map(weaponEntry("exoticR")),
  ...SIMPLE_M_EA.map(weaponEntry("simpleM")), ...SIMPLE_R_EA.map(weaponEntry("simpleR")), ...MARTIAL_M_EA.map(weaponEntry("martialM")), ...MARTIAL_R_EA.map(weaponEntry("martialR")), ...ADVANCED_R_EA.map(weaponEntry("advancedR")), ...EXOTIC_M_EA.map(weaponEntry("exoticM")), ...EXOTIC_R_EA.map(weaponEntry("exoticR")),
  ...MARTIAL_M_AG.map(weaponEntry("martialM")), ...MARTIAL_R_AG.map(weaponEntry("martialR")),
  ...SIMPLE_M_CD.map(weaponEntry("simpleM")), ...SIMPLE_R_CD.map(weaponEntry("simpleR")), ...MARTIAL_M_CD.map(weaponEntry("martialM")),
  ...ADVANCED_M_CD.map(weaponEntry("advancedM")), ...ADVANCED_R_CD.map(weaponEntry("advancedR")),
  ...EXOTIC_M_HH.map(weaponEntry("exoticM")), ...MARTIAL_M_HH.map(weaponEntry("martialM")),
  ...EXOTIC_M_FM.map(weaponEntry("exoticM")),
  ...EXOTIC_M_ZT.map(weaponEntry("exoticM")), ...EXOTIC_R_ZT.map(weaponEntry("exoticR")),
  ...SIMPLE_M_TM.map(weaponEntry("simpleM")), ...MARTIAL_M_TM.map(weaponEntry("martialM")), ...EXOTIC_M_TM.map(weaponEntry("exoticM")),
  ...SIMPLE_R_TM.map(weaponEntry("simpleR")), ...MARTIAL_R_TM.map(weaponEntry("martialR")), ...EXOTIC_R_TM.map(weaponEntry("exoticR")), ...ADVANCED_R_TM.map(weaponEntry("advancedR")),
  ...MARTIAL_M_MH.map(weaponEntry("martialM")), ...MARTIAL_R_MH.map(weaponEntry("martialR")),
  ...SIMPLE_M_WF.map(weaponEntry("simpleM")),
  ...ORIENTAL_SIMPLE_M.map(weaponEntry("simpleM")), ...ORIENTAL_SIMPLE_R.map(weaponEntry("simpleR")),
  ...ORIENTAL_MARTIAL_M.map(weaponEntry("martialM")), ...ORIENTAL_MARTIAL_R.map(weaponEntry("martialR")),
  ...ORIENTAL_ARMOR.map(armorEntry), ...ORIENTAL_AMMO.map(ammoEntry),
  ...ARMOR.map(armorEntry), ...ARMOR_G.map(armorEntry), ...ARMOR_AG.map(armorEntry), ...ARMOR_CD.map(armorEntry), ...ARMOR_MH.map(armorEntry), ...AMMO.map(ammoEntry),
  ...ARCHERS_WEAPONS.map(w => ({ values: {}, ...w, props: new Set(w.props ?? []), cost: typeof w.cost === "number" ? { value: w.cost, denomination: "gp" } : w.cost })),
  ...NYBOR_ITEMS.map(item => ({ values: {}, ...item, props: new Set(item.props ?? []), cost: typeof item.cost === "number" ? { value: item.cost, denomination: "gp" } : item.cost })),
  ...FIMR_CATALOG_ITEMS.map(item => ({ values: {}, ...item, props: new Set(item.props ?? []), cost: typeof item.cost === "number" ? { value: item.cost, denomination: "gp" } : item.cost })),
  ...ARCHERS_AMMO.map(a => ({ values: {}, ...a, props: new Set(a.props ?? []) })),
  ...ENCHANTED_AMMO.map(a => ({ values: {}, ...a, props: new Set(a.props ?? []) })),
  ...GOBLIN_SIMPLE_M.map(weaponEntry("simpleM")), ...GOBLIN_MARTIAL_M.map(weaponEntry("martialM")),
  ...GOBLIN_SIMPLE_R.map(weaponEntry("simpleR")), ...GOBLIN_MARTIAL_R.map(weaponEntry("martialR")),
  ...GOBLIN_EXOTIC_R.map(weaponEntry("exoticR")),
  ...AA_FIREARMS_R.map(weaponEntry("martialR")), ...AA_FIREARM_AMMO.map(ammoEntry),
  ...LL_FIREARMS_SIMPLE_R.map(weaponEntry("simpleR")), ...LL_FIREARMS_MARTIAL_R.map(weaponEntry("martialR")), ...LL_AMMO.map(ammoEntry)
  ,...GC_SIMPLE_M.map(weaponEntry("simpleM")), ...GC_MARTIAL_R.map(weaponEntry("martialR")), ...GC_ADVANCED_R.map(weaponEntry("advancedR")), ...GC_AMMO.map(ammoEntry),
  ...FB_SIMPLE_R.map(weaponEntry("simpleR")), ...FB_MARTIAL_R.map(weaponEntry("martialR")), ...FB_AMMO.map(ammoEntry),
  ...GH_ADVANCED_M.map(weaponEntry("advancedM")), ...GH_ADVANCED_R.map(weaponEntry("advancedR")), ...GH_AMMO.map(ammoEntry),
  ...GOND_WEAPONS.map(w => ({ ...w, props: new Set(w.props), cost: { value: w.cost, denomination: "gp" } })),
  ...GC_ENCHANTED_WEAPONS.map(w => ({ values: {}, ...w, props: new Set(w.props ?? []), cost: typeof w.cost === "number" ? { value: w.cost, denomination: "gp" } : w.cost })),
  ...TOH_SIMPLE_M.map(weaponEntry("simpleM")), ...TOH_SIMPLE_R.map(weaponEntry("simpleR")),
  ...TOH_MARTIAL_M.map(weaponEntry("martialM")), ...TOH_MARTIAL_R.map(weaponEntry("martialR")),
  ...TOH_ARMOR.map(armorEntry), ...TOH_AMMO.map(ammoEntry),
  ...TOH_MAGIC_WEAPONS.map(w => ({ values: {}, ...w, props: new Set(w.props ?? []), cost: typeof w.cost === "number" ? { value: w.cost, denomination: "gp" } : w.cost }))
].map(e => withMaker(withMisfire(e)));
const CATALOG_WITH_BOLTS = Object.freeze([...BASE_CATALOG, ...makeBoltVariants(BASE_CATALOG)]);
export { CATALOG_WITH_BOLTS as CATALOG };

const BY_ID = new Map(CATALOG_WITH_BOLTS.map(e => [e.id, e]));
export const byId = (id) => BY_ID.get(id) ?? null;

/** Reglas especiales del PDF (texto en `AA.Special.<id>`). */
export const SPECIAL = Object.freeze(["bowblade", "harpoon", "net", "quadflail", "whipblade",
  // Galore
  "cestus", "macuahuitl", "flamberge-bastard-sword", "gladius", "heavy-scimitar", "fan-axe", "spiked-chain", "shikomizue",
  "dwarven-drakegun", "plated-chainmail", "spiked-shield", "steel-buckler", "pavise", "draconite-bolt",
  // Asinine
  "card", "house-card", "extraction-claw", "blunt-arrows", "fire-arrows", "grappling-bolts",
  // Expanded Armory and Gear
  "claw-bracer", "nekode", "jian", "ring-blade", "bolas", "aspis",
  // Clockwork Dragon & Heath Harris
  "machete", "canesword", "zapper", "stunner", "chitin-plate", "collapsible-shield", "throwing-shield", "dwarven-urgosh", "hook-swords", "double-dagger",
  "bladed-gauntlet", "ravens-beak", "heavy-draw-bow", "net-blade", "net-launcher",
  "knightly-crossbow", "rogueish-crossbow", "assassins-crossbow",
  "bait-bolt", "broadhead-bolt", "exploding-bolt", "piercing-bolt", "precision-bolt", "shrapnel-bolt", "bleeding-bolt",
  ...ORIENTAL_SPECIAL,
  ...ARCHERS_SPECIAL,
  ...EA_SPECIAL,
  ...GOBLIN_SPECIAL,
  ...AA_ARTILLERY_SPECIAL,
  ...LL_SPECIAL,
  ...GC_SPECIAL,
  ...GOND_WEAPONS.filter(w => w.rarity).map(w => w.id),
  ...FB_SPECIAL,
  ...GH_SPECIAL,
  ...TOH_SPECIAL]);
