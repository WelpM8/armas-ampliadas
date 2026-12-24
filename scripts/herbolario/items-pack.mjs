/**
 * Compendio «Herbolario y Alquimia · Objetos y pociones»:
 * Organizado en carpetas por zona/bioma y categoría:
 *  - Pociones y remedios de expedición
 *  - Medicina Herbal (34 preparados)
 *  - Herramientas, dotes, conjuros y extras
 *  - Hamund's Herbalism (247 hierbas y hongos agrupadas en 8 biomas)
 *  - Medica Plantarum (41 pociones y 99 ingredientes agrupados en 10 biomas)
 */
import { L } from "./i18n.mjs";
import { HAMUND_COMPENDIUM_ORDER } from "./data/hamund-compendium-order.mjs";
import { MODULE_ID } from "./constants.mjs";
import { expCard, expList, expSubhead, expTable } from "./data/item-card.mjs";
import { EXPEDITION_POTIONS, potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData } from "./data/remedies.mjs";
import { HAMUND_HERBS, herbItemData } from "./data/hamund-herbs.mjs";
import { hamundExtraDocs } from "./data/hamund-extras.mjs";
import { HERBAL_MEDICINE_ITEMS, hmItemData, hmCoreExtraDocs } from "./data/herbal-medicine.mjs";
import { MP_INGREDIENTS, MP_RECIPES, mpIngredientItemData, mpPotionItemData } from "./data/medica-plantarum.mjs";
import { AD_HERB_ITEMS, ad_herbItemData } from "./data/amethyst-dragon-herbalism.mjs";
import { AMETHYST_FLORA_HERBS, adFloraItemData } from "./data/amethyst-dragon-flora.mjs";
import { isAuthority } from "./socket.mjs";
import { withUnlocked } from "./pack-lock.mjs";

export const ITEMS_PACK = "herbolario";
const HASH_PATH = `flags.${MODULE_ID}.contentHash`;

const POTION_IDS = Object.freeze({
  explorer_1: "expPotExplore001",
  explorer_2: "expPotExplore002",
  explorer_3: "expPotExplore003",
  watcher_1: "expPotWatch00001",
  watcher_2: "expPotWatch00002",
  watcher_3: "expPotWatch00003",
  restorative_1: "expPotRestor0001",
  restorative_2: "expPotRestor0002",
  restorative_3: "expPotRestor0003"
});

const REMEDY_IDS = Object.freeze({
  malaria: "expRemedyMalari1",
  dysentery: "expRemedyDysent1",
  bogRot: "expRemedyBogRot1",
  fungal: "expRemedyFungal1",
  flyPox: "expRemedyFlyPox1",
  blinding: "expRemedyBlind01",
  shivering: "expRemedyShiver1",
  leeches: "expRemedyLeech01",
  mist: "expRemedyMist001",
  bloodRot: "expRemedyBloodR1",
  cackleFever: "expRemedyCackle1",
  boneAche: "expRemedyBoneAc1",
  greenRot: "expRemedyGreenR1",
  dengue: "expRemedyDengue1",
  venomFever: "expRemedyVenomF1",
  jungleScab: "expRemedyJScab01",
  riverBlind: "expRemedyRiverB1",
  ashLung: "expRemedyAshLun1",
  redSlough: "expRemedyRedSlo1",
  swampMadness: "expRemedySwampM1",
  yellowFever: "expRemedyYellowF",
  chikungunya: "expRemedyChikung",
  sandflyUlcer: "expRemedySandfly",
  sleepingSickness: "expRemedySleepin",
  snailFever: "expRemedySnailFe",
  typhoid: "expRemedyTyphoid",
  rabies: "expRemedyRabies0",
  tombPallor: "expRemedyTombPal",
  mazeDream: "expRemedyMazeDre",
  serpentMolt: "expRemedySerMolt",
  orchidFever: "expRemedyOrchidF",
  tyrantBlood: "expRemedyTyrantB"
});

const FOLDER_DEFS = Object.freeze([
  { key: "expedition", id: "expFldExpedit001", name: { es: "Pociones y Remedios de Expedición", en: "Expedition Potions & Remedies" }, color: "#8a5a1e" },
  { key: "herbalMed", id: "expFldHerbalMed1", name: { es: "Medicina Herbal", en: "Herbal Medicine" }, color: "#2d6a4f" },
  { key: "extras", id: "expFldExtras0001", name: { es: "Herramientas, Dotes y Conjuros", en: "Tools, Feats & Spells" }, color: "#5a4a78" },
  { key: "hamund:forest", id: "expFldHamForest1", name: { es: "Hamund · Bosque y Jungla", en: "Hamund · Forest & Jungle" }, color: "#1b4332" },
  { key: "hamund:swamp", id: "expFldHamSwamp01", name: { es: "Hamund · Pantano", en: "Hamund · Swamp" }, color: "#3a5a40" },
  { key: "hamund:coast", id: "expFldHamCoast01", name: { es: "Hamund · Costa, Ríos y Lagos", en: "Hamund · Coast, Rivers & Lakes" }, color: "#1d5c7a" },
  { key: "hamund:mountain", id: "expFldHamMount01", name: { es: "Hamund · Montaña y Colinas", en: "Hamund · Mountains & Hills" }, color: "#5c5552" },
  { key: "hamund:grassland", id: "expFldHamGrass01", name: { es: "Hamund · Praderas", en: "Hamund · Grasslands" }, color: "#588157" },
  { key: "hamund:desert", id: "expFldHamDesert1", name: { es: "Hamund · Desierto y Páramos", en: "Hamund · Desert & Wastes" }, color: "#9c6644" },
  { key: "hamund:cave", id: "expFldHamCave001", name: { es: "Hamund · Cuevas y Suboscura", en: "Hamund · Caves & Underdark" }, color: "#3d3452" },
  { key: "hamund:arctic", id: "expFldHamArctic1", name: { es: "Hamund · Ártico", en: "Hamund · Arctic" }, color: "#4a7c9b" },
  { key: "mpPotions", id: "expFldMpPotions1", name: { es: "Medica Plantarum · Pociones", en: "Medica Plantarum · Potions" }, color: "#7f4f24" },
  { key: "mp:tropicalForest", id: "expFldMpTropFor1", name: { es: "MP · Bosque tropical", en: "MP · Tropical forest" }, color: "#1b4332" },
  { key: "mp:temperateForest", id: "expFldMpTempFor1", name: { es: "MP · Bosque templado", en: "MP · Temperate forest" }, color: "#2d6a4f" },
  { key: "mp:marine", id: "expFldMpBorFor01", name: { es: "MP · Marino", en: "MP · Marine" }, color: "#1d5c7a" },
  { key: "mp:grassland", id: "expFldMpGrass001", name: { es: "MP · Praderas", en: "MP · Grasslands" }, color: "#588157" },
  { key: "mp:freshwater", id: "expFldMpSwamp001", name: { es: "MP · Agua dulce / Pantanos", en: "MP · Freshwater / Swamps" }, color: "#3a5a40" },
  { key: "mp:desert", id: "expFldMpDesert01", name: { es: "MP · Desierto", en: "MP · Desert" }, color: "#9c6644" },
  { key: "mp:tundra", id: "expFldMpTundra01", name: { es: "MP · Tundra", en: "MP · Tundra" }, color: "#4a7c9b" },
  { key: "mp:urban", id: "expFldMpCaverns1", name: { es: "MP · Urbano / Cultivo", en: "MP · Urban / Farmland" }, color: "#5a4a78" },
  { key: "mp:alpine", id: "expFldMpMount001", name: { es: "MP · Alpino / Montañas", en: "MP · Alpine / Mountains" }, color: "#5c5552" },
  { key: "mp:coastal", id: "expFldMpCoastal1", name: { es: "MP · Costero", en: "MP · Coastal" }, color: "#2a6f97" }
]);

const FOLDER_ID_BY_KEY = Object.freeze(Object.fromEntries(FOLDER_DEFS.map(f => [f.key, f.id])));

/** Carpetas del compendio de objetos organizadas por zona/bioma y categoría. */
export function itemFolders() {
  return FOLDER_DEFS.map((f, i) => ({
    _id: f.id,
    name: L(f.name),
    type: "Item",
    color: f.color,
    sorting: "a",
    sort: (i + 1) * 1000
  }));
}

async function ensureFolders(pack, folders) {
  const FolderCls = globalThis.Folder?.implementation;
  if (!pack.folders || typeof FolderCls?.createDocuments !== "function") return false;
  try {
    const existing = new Map((pack.folders.contents ?? [...pack.folders]).map(f => [f.id, f]));
    const create = folders.filter(f => !existing.has(f._id));
    const rename = folders.filter(f => existing.has(f._id) && existing.get(f._id).name !== f.name).map(f => ({ _id: f._id, name: f.name }));
    if (create.length) await FolderCls.createDocuments(create, { pack: pack.collection, keepId: true });
    if (rename.length) await FolderCls.updateDocuments(rename, { pack: pack.collection });
    return true;
  } catch (err) {
    console.warn(`${MODULE_ID} | carpetas del compendio`, err);
    return false;
  }
}

function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

const pad = (n, w) => String(n + 1).padStart(w, "0");
const ID_RULES = {
  herb: (id) => {
    if (String(id).startsWith("ad_")) { const i = AMETHYST_FLORA_HERBS.findIndex(h => h.id === id); return i < 0 ? null : `expAdFlora${pad(i, 6)}`; }
    const i = HAMUND_COMPENDIUM_ORDER.indexOf(id); return i < 0 || !HAMUND_HERBS.some(h => h.id === id) ? null : `expHamHrb${pad(i, 7)}`;
  },
  hm: (id) => { const i = HERBAL_MEDICINE_ITEMS.findIndex(x => x.id === id); return i < 0 ? null : `expHmItem${pad(i, 7)}`; },
  mp: (id) => { const i = MP_RECIPES.findIndex(r => r.id === id); return i < 0 ? null : `expMpPot0${pad(i, 7)}`; },
  mpIng: (id) => { const i = MP_INGREDIENTS.findIndex(x => x.id === id); return i < 0 ? null : `expMpIng0${pad(i, 7)}`; }
};

/**
 * Id del documento en el compendio del Herbolario. `kind`: "herb" (Hamund y flora AD, por su id), "hm" (Herbal
 * Medicine), "mp" (fórmulas de Medica Plantarum) o "mpIng" (sus ingredientes). null si no existe.
 */
export const herbalCompendiumId = (kind, id) => ID_RULES[kind]?.(id) ?? null;

/** Abre la ficha del objeto desde el compendio del Herbolario. Devuelve false si no hay compendio o documento. */
export async function openHerbalSheet(kind, id) {
  const docId = herbalCompendiumId(kind, id);
  const pack = globalThis.game?.packs?.get?.(`${MODULE_ID}.${ITEMS_PACK}`);
  if (!docId || !pack) return false;
  const doc = await pack.getDocument(docId);
  if (!doc?.sheet) return false;
  doc.sheet.render({ force: true });
  return true;
}

/** Los 9 documentos de pociones de expedición para el compendio. */
export function potionDocs() {
  const folder = FOLDER_ID_BY_KEY.expedition;
  return Object.keys(EXPEDITION_POTIONS).map(key => ({
    ...potionItemData(key, 1),
    _id: POTION_IDS[key],
    folder,
    ownership: { default: 2 }
  }));
}

/** Los 9 remedios de la selva para el compendio. */
export function remedyDocs() {
  const folder = FOLDER_ID_BY_KEY.expedition;
  return Object.keys(REMEDIES).map(key => ({
    ...remedyItemData(key, 1),
    _id: REMEDY_IDS[key],
    folder,
    ownership: { default: 2 }
  }));
}

/** Las 247 hierbas y hongos de Hamund organizadas por bioma. */
export function hamundHerbDocs() {
  return HAMUND_HERBS.map((h) => ({
    ...herbItemData(h.id, 1),
    _id: herbalCompendiumId("herb", h.id),
    folder: FOLDER_ID_BY_KEY[`hamund:${h.env}`] ?? FOLDER_ID_BY_KEY["hamund:forest"],
    ownership: { default: 2 }
  }));
}

/** Las 24 plantas y hongos del Cap. 13 de Amethyst Dragon, en la carpeta de Hamund de su bioma. */
export function amethystFloraDocs() {
  return AMETHYST_FLORA_HERBS.map((h) => ({
    ...adFloraItemData(h.id, 1),
    _id: herbalCompendiumId("herb", h.id),
    folder: FOLDER_ID_BY_KEY[`hamund:${h.env}`] ?? FOLDER_ID_BY_KEY["hamund:forest"],
    ownership: { default: 2 }
  }));
}

/** Los 34 preparados de Medicina Herbal. */
export function herbalMedicineDocs() {
  const folder = FOLDER_ID_BY_KEY.herbalMed;
  return HERBAL_MEDICINE_ITEMS.map((x) => ({
    ...hmItemData(x.id, 1),
    _id: herbalCompendiumId("hm", x.id),
    folder,
    ownership: { default: 2 }
  }));
}

/** Los 99 ingredientes de Medica Plantarum organizados por su bioma principal. */
export function mpIngredientDocs() {
  return MP_INGREDIENTS.map((ing) => {
    const firstBiome = Array.isArray(ing.biomes) ? ing.biomes[0] : Object.keys(ing.biomes ?? {})[0];
    return {
      ...mpIngredientItemData(ing.id, 1),
      _id: herbalCompendiumId("mpIng", ing.id),
      folder: FOLDER_ID_BY_KEY[`mp:${firstBiome}`] ?? FOLDER_ID_BY_KEY["mp:tropicalForest"],
      ownership: { default: 2 }
    };
  });
}

/** Las 41 pociones y elixires de Medica Plantarum. */
export function mpPotionDocs() {
  const folder = FOLDER_ID_BY_KEY.mpPotions;
  return MP_RECIPES.map((rec) => ({
    ...mpPotionItemData(rec.id, 1),
    _id: herbalCompendiumId("mp", rec.id),
    folder,
    ownership: { default: 2 }
  }));
}

/** Herramientas oficiales de herbolario y alquimia (`type: "tool"` en dnd5e 6.1+), en el idioma de Foundry. */
export function herbalToolsDocs() {
  const folder = FOLDER_ID_BY_KEY.extras;
  const T = (es, en) => L({ es, en });
  const source = T("Manual del Jugador / Guía de Xanathar · Herbolario y Alquimia", "Player's Handbook / Xanathar's Guide · Herbalism & Apothecary");
  const inModule = T("<strong>En Herbolario y Alquimia:</strong>", "<strong>In Herbalism & Apothecary:</strong>");
  return [
    {
      _id: "expToolHerbal001",
      name: T("Útiles de herborista", "Herbalism Kit"),
      flags: { [MODULE_ID]: { herbalTool: "herbalism" } },
      type: "tool",
      img: "icons/svg/oak.svg",
      folder,
      ownership: { default: 2 },
      system: {
        type: { value: "herb", baseItem: "herbalismkit" },
        quantity: 1,
        weight: { value: 3, units: "lb" },
        price: { value: 5, denomination: "gp" },
        ability: "wis",
        description: {
          value: expCard({
            pills: [
              { text: T("Herramienta · Herbolaria", "Tool · Herbalism"), kind: "type", icon: "fa-solid fa-mortar-pestle" },
              { text: T("Sabiduría", "Wisdom"), kind: "biome", icon: "fa-solid fa-brain" },
              { text: T("5 po · 3 lb", "5 gp · 3 lb"), kind: "craft", icon: "fa-solid fa-coins" }
            ],
            lead: T("Herbalism Kit · Competencia esencial para identificar flora y crear remedios", "The key proficiency for identifying plants and making remedies"),
            body: [
              T("<p>La competencia con los útiles de herborista te permite identificar plantas, extraer sus propiedades curativas o tóxicas y elaborar remedios, <em>antitoxinas</em> y <em>pociones de curación</em>.</p>",
                "<p>Proficiency with an herbalism kit lets you identify plants, draw out their healing or toxic properties and make remedies, <em>antitoxin</em> and <em>potions of healing</em>.</p>"),
              T("<p><strong>Componentes.</strong> Los útiles de herborista incluyen una variedad de instrumentos como tijeras de podar, mortero con mazo, guantes de cuero, bolsitas de lino y viales de vidrio usados para recolectar, almacenar y preparar hierbas y pociones.</p>",
                "<p><strong>Components.</strong> The kit holds pruning shears, a mortar and pestle, leather gloves, linen pouches and glass vials for gathering, storing and preparing herbs and potions.</p>"),
              expSubhead(T("Sinergias con habilidades (XGE)", "Skill synergies (XGE)")),
              expList(L({
                es: [
                  "<strong>Arcano:</strong> Tu conocimiento de la naturaleza y las propiedades ocultas de las plantas te ayuda a interpretar efectos mágicos de origen vegetal o alquímico.",
                  "<strong>Investigación:</strong> Al inspeccionar un área en busca de pistas, te permite identificar restos de plantas, ungüentos o ingredientes poco comunes.",
                  "<strong>Medicina:</strong> Tu dominio de las hierbas mejora tu capacidad para tratar enfermedades y heridas mediante cataplasmas e infusiones.",
                  "<strong>Naturaleza y Supervivencia:</strong> Al viajar por entornos salvajes, facilita identificar qué plantas son comestibles, medicinales o venenosas."
                ],
                en: [
                  "<strong>Arcana:</strong> Your knowledge of plants and their hidden properties helps you make sense of magical effects of plant or alchemical origin.",
                  "<strong>Investigation:</strong> When you search an area for clues, it helps you spot traces of plants, ointments or unusual ingredients.",
                  "<strong>Medicine:</strong> Your mastery of herbs improves your ability to treat diseases and wounds with poultices and teas.",
                  "<strong>Nature and Survival:</strong> When you travel through the wild, it helps you tell which plants are edible, medicinal or poisonous."
                ]
              })),
              expSubhead(T("Actividades y CD orientativas", "Sample activities and DCs")),
              expTable(
                [T("Actividad", "Activity"), T("CD", "DC")],
                [
                  [T("Identificar plantas", "Identify plants"), "10"],
                  [T("Identificar un veneno vegetal", "Identify a plant poison"), "15"],
                  [T("Recolectar hierbas comunes (Hamund)", "Gather common herbs (Hamund)"), "15"],
                  [T("Recolectar hierbas raras o dirigidas (Hamund)", "Gather rare or specific herbs (Hamund)"), "20–25"]
                ]
              )
            ].join(""),
            rule: `${inModule} ${T("Necesario para recolectar hierbas de <em>Hamund's Herbalism</em>, preparar remedios de la jungla y elaborados de <em>Medicina Herbal</em>, usar el <em>Códice de Medicina Herbal</em> durante un descanso largo, destilar tinturas y crear <em>cataplasmas</em> (con la dote <em>Boticario</em>).",
              "Needed to gather herbs from <em>Hamund's Herbalism</em>, prepare jungle remedies and <em>Herbal Medicine</em> preparations, use the <em>Codex of Herbal Medicine</em> during a long rest, distill tinctures and make <em>poultices</em> (with the <em>Apothecary</em> feat).")}`,
            source
          })
        }
      }
    },
    {
      _id: "expToolAlchem001",
      name: T("Suministros de alquimista", "Alchemist's Supplies"),
      flags: { [MODULE_ID]: { herbalTool: "alchemist" } },
      type: "tool",
      img: "icons/svg/regen.svg",
      folder,
      ownership: { default: 2 },
      system: {
        type: { value: "art", baseItem: "alchemist" },
        quantity: 1,
        weight: { value: 8, units: "lb" },
        price: { value: 50, denomination: "gp" },
        ability: "int",
        description: {
          value: expCard({
            pills: [
              { text: T("Herramienta · Artesano", "Tool · Artisan"), kind: "type", icon: "fa-solid fa-flask" },
              { text: T("Inteligencia", "Intelligence"), kind: "biome", icon: "fa-solid fa-brain" },
              { text: T("50 po · 8 lb", "50 gp · 8 lb"), kind: "craft", icon: "fa-solid fa-coins" }
            ],
            lead: T("Alchemist's Supplies · Laboratorio portátil de destilación y reactivos", "A portable lab for distillation and reagents"),
            body: [
              T("<p>Los suministros de alquimista permiten producir brebajes y compuestos útiles, como <em>ácido</em> o <em>fuego de alquimista</em>.</p>",
                "<p>Alchemist's supplies let you produce useful concoctions and compounds, such as <em>acid</em> or <em>alchemist's fire</em>.</p>"),
              T("<p><strong>Componentes.</strong> Incluyen dos vasos de precipitados de vidrio, un soporte metálico para mantener un recipiente sobre una llama abierta, una varilla agitadora de vidrio, un mortero pequeño con mazo y una bolsa de ingredientes alquímicos comunes (sal, hierro en polvo y agua purificada).</p>",
                "<p><strong>Components.</strong> Two glass beakers, a metal frame to hold a vessel over an open flame, a glass stirring rod, a small mortar and pestle and a pouch of common alchemical ingredients (salt, powdered iron and purified water).</p>"),
              expSubhead(T("Sinergias con habilidades (XGE)", "Skill synergies (XGE)")),
              expList(L({
                es: [
                  "<strong>Arcano:</strong> La competencia con estos suministros te permite obtener más información en pruebas de <em>Arcano</em> relacionadas con pociones y materiales similares.",
                  "<strong>Investigación:</strong> Al inspeccionar una zona en busca de pistas, aporta información adicional sobre sustancias químicas u otros compuestos utilizados en el lugar."
                ],
                en: [
                  "<strong>Arcana:</strong> Proficiency with these supplies gives you extra insight on <em>Arcana</em> checks about potions and similar materials.",
                  "<strong>Investigation:</strong> When you search an area for clues, it gives you extra information about chemicals or other compounds used there."
                ]
              })),
              expSubhead(T("Fabricación alquímica", "Alchemical crafting")),
              T("<p>Puedes gastar dinero en materias primas (<strong>1 lb por cada 50 po</strong>). Como parte de un <strong>descanso largo</strong>, puedes usar estos suministros para fabricar una dosis de <em>ácido</em>, <em>fuego de alquimista</em>, <em>antitoxina</em>, <em>aceite</em>, <em>perfume</em> o <em>jabón</em>, restando la mitad de su valor en po de tus materias primas.</p>",
                "<p>You can spend money on raw materials (<strong>1 lb for every 50 gp</strong>). As part of a <strong>long rest</strong>, you can use these supplies to make one dose of <em>acid</em>, <em>alchemist's fire</em>, <em>antitoxin</em>, <em>oil</em>, <em>perfume</em> or <em>soap</em>, subtracting half its value in gp from your raw materials.</p>"),
              expSubhead(T("Actividades y CD orientativas", "Sample activities and DCs")),
              expTable(
                [T("Actividad", "Activity"), T("CD", "DC")],
                [
                  [T("Crear una bocanada de humo espeso", "Create a puff of thick smoke"), "10"],
                  [T("Identificar un veneno", "Identify a poison"), "10"],
                  [T("Identificar una sustancia", "Identify a substance"), "15"],
                  [T("Encender un fuego", "Start a fire"), "15"],
                  [T("Neutralizar ácido", "Neutralize acid"), "20"]
                ]
              )
            ].join(""),
            rule: `${inModule} ${T("Indispensable en la pestaña <em>Medica Plantarum</em> del Herbolario para elaborar sus <strong>41 pociones</strong> (1 h por lote), <strong>deformular</strong> pociones existentes para recuperar ingredientes y destilar tinturas de <em>Hamund</em>.",
              "Essential in the <em>Medica Plantarum</em> tab of the Herbalism window to brew its <strong>41 potions</strong> (1 hour per batch), <strong>break down</strong> existing potions to recover their formula and distill <em>Hamund</em> tinctures.")}`,
            source
          })
        }
      }
    }
  ];
}

/** Todo lo que va en el compendio de objetos, cada uno en su carpeta. */
export const itemDocs = () => [
  ...potionDocs(),
  ...remedyDocs(),
  ...hamundHerbDocs(),
  ...amethystFloraDocs(),
  ...hamundExtraDocs().map(d => ({ ...d, folder: FOLDER_ID_BY_KEY.extras })),
  ...hmCoreExtraDocs().map(d => ({ ...d, folder: FOLDER_ID_BY_KEY.extras })),
  ...AD_HERB_ITEMS.map(d => ({ ...ad_herbItemData(d, MODULE_ID), folder: FOLDER_ID_BY_KEY.extras })),
  ...herbalToolsDocs(),
  ...herbalMedicineDocs(),
  ...mpIngredientDocs(),
  ...mpPotionDocs()
];

let running = null;

/**
 * Pone al día el compendio de objetos y sus carpetas. Devuelve «missing», «current» o «updated».
 * @param {{force?: boolean}} [options]
 */
export async function syncItemsPack({ force = false } = {}) {
  const pack = game.packs?.get?.(`${MODULE_ID}.${ITEMS_PACK}`);
  if (!pack) return "missing";
  if (running) return running;
  running = (async () => {
    const folders = itemFolders();
    const rawDocs = itemDocs();
    const version = game.modules?.get?.(MODULE_ID)?.version ?? "0";
    const hash = `${version}:${hashString(JSON.stringify({ folders, rawDocs })).toString(36)}`;
    const index = await pack.getIndex({ fields: [HASH_PATH, "folder"] });
    const entries = Array.from(index.values?.() ?? index);
    const existingFolderIds = new Set((pack.folders?.contents ?? [...(pack.folders ?? [])]).map(f => f.id));
    const foldersOk = folders.every(f => existingFolderIds.has(f._id));
    const current = foldersOk
      && entries.length === rawDocs.length
      && entries.every(e => e.folder && foundry.utils.getProperty(e, HASH_PATH) === hash);
    if (current && !force) return "current";
    await withUnlocked(pack, async () => {
      const hasFolders = await ensureFolders(pack, folders);
      const docs = rawDocs.map(d => {
        const clone = hasFolders ? { ...d } : (({ folder: _f, ...rest }) => rest)(d);
        foundry.utils.setProperty(clone, HASH_PATH, hash);
        return clone;
      });
      const cls = pack.documentClass;
      const now = await pack.getIndex({ fields: [HASH_PATH] });
      const ids = Array.from(now.values?.() ?? now).map(e => e._id);
      if (ids.length) await cls.deleteDocuments(ids, { pack: pack.collection });
      await cls.createDocuments(docs, { pack: pack.collection, keepId: true, keepEmbeddedIds: true });
    });
    console.log(`${MODULE_ID} | objetos actualizados: ${rawDocs.length} (${folders.length} carpetas)`);
    return "updated";
  })();
  try { return await running; } finally { running = null; }
}

/** Al entrar el DJ responsable, sincroniza el compendio de objetos en cola segura. */
export function registerItemsPack() {
  Hooks.once("ready", () => {
    if (!game.user.isGM || !isAuthority()) return;
    setTimeout(() => syncItemsPack().catch(err => console.error(`${MODULE_ID} | compendio de objetos`, err)), 2000);
  });
}
