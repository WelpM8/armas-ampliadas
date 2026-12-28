import { FB_ATTACHMENTS, FB_BARRELS, FB_BODY_MATERIALS, FB_CLASSES, FB_FEATS, FB_MECHANISMS, FB_STOCKS } from "./data/faz-bindlestick.mjs";
import { LL_BRANDS, LL_MOD_ITEMS, LL_OILS, LL_PROPERTIES } from "./data/locked-loaded.mjs";
/**
 * Manual del módulo (compendio «Manual»): se genera desde el catálogo y las propiedades, así siempre dice lo mismo que
 * los objetos.
 */
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { HAMUND_HERBS } from "./herbolario/data/hamund-herbs.mjs";
import { AMETHYST_FLORA_HERBS } from "./herbolario/data/amethyst-dragon-flora.mjs";
import { CHULT_ZONE_TO_BIOME } from "./herbolario/zones.mjs";
import { AD_HERB_ITEMS } from "./herbolario/data/amethyst-dragon-herbalism.mjs";
import { CATALOG as BASE_CATALOG, SPECIAL } from "./data/catalog.mjs";
import { applyTacticalRebalance } from "./data/rebalance.mjs";
import { FAULTS } from "./data/misfires.mjs";
import { MAKERS } from "./data/firearm-makers.mjs";
import { GEAR } from "./data/gear.mjs";
import { PROPERTIES } from "./data/properties.mjs";
import { SPELLS } from "./data/spells.mjs";
import { ROUNDS } from "./data/rounds.mjs";
import { ROUND_AMMO } from "./rounds.mjs";
import { formatRichBody, propText } from "./build.mjs";
import { ENCHANT_COST } from "./enchant.mjs";
import { UPGRADE_DEFS } from "./upgrades.mjs";
import { MAGIC_RARITIES, isMagicItem, magicItemText, magicRarity } from "./magic-items.mjs";
import { isFirearm } from "./data/weapon-styles.mjs";
import { propOrigin } from "./prop-origin.mjs";
import { ARCANE_ENCHANTS, DISENCHANT_COST } from "./data/arcane.mjs";
import { RUNESTONES } from "./data/runestones.mjs";
import { WEAPON_OILS } from "./data/weapon-oils.mjs";
import { BRANDS } from "./data/brands.mjs";
import { NYBOR_ENCHANTS, NYBOR_WEAPONS, NYBOR_ARMORS, NYBOR_WONDROUS } from "./data/nybor.mjs";
import { GHESH_BOMBS } from "./data/ghesh.mjs";
import { FIMR_MAGIC_WEAPONS, FIMR_ARMORS, FIMR_AMMO } from "./data/fimr-weapons.mjs";
import { FIMR_FETISHES, FIMR_RINGS } from "./data/fimr-gear.mjs";
import { FIMR_SPELLS } from "./data/fimr-spells.mjs";
import { AA_SPELLS } from "./data/arcane-artillery.mjs";
import { PACKS } from "./data/packs.mjs";
import { MOTR_PROPERTIES, MOTR_POISONS, MOTR_GEMS, MOTR_ALCHEMIST, MOTR_INGOTS } from "./data/motr.mjs";
import { INTOXICATION_LEVELS, ADDICTION_RISKS, AD_ALCOHOL, AD_DRUGS } from "./data/alcohol-drugs.mjs";

/** El catálogo como sale en la ficha y en la tienda: con los ajustes de precio, daño y propiedades ya puestos. */
const CATALOG = BASE_CATALOG.map(applyTacticalRebalance);

const P = (t) => `<p>${t}</p>`;
/** Descripción de un objeto en una celda: con sus títulos, listas y negritas si los lleva. */
const RICH = (t) => (/[\n*]/.test(t ?? "") ? `<div class="aa-item-desc">${formatRichBody(t)}</div>` : esc(t ?? ""));
/** Lo primero que dice una descripción, sin formato: para los índices. */
const lead = (t) => {
  const line = String(t ?? "").split("\n").map(x => x.replace(/^[-#\s]+/, "").replace(/\*+/g, "").trim()).find(x => x && !/^\|/.test(x)) ?? "";
  const first = line.match(/^.{20,}?[.!?](?=\s|$)/)?.[0] ?? line;
  return first.length > 170 ? `${first.slice(0, 167).replace(/\s+\S*$/, "")}…` : first;
};
const B = (t) => `<strong>${esc(t)}</strong>`;
const UL = (items) => `<ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
const T = (head, rows) => `<div class="aa-manual-table-wrap"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const BADGE_CLS = { auto: "is-auto", mode: "is-mode", activity: "is-act", effect: "is-fx", info: "is-info" };
const BADGE = (how) => `<span class="aa-manual-badge ${BADGE_CLS[how] ?? ""}">${esc(HOW[how] ?? how)}</span>`;
const H2 = (icon, text) => `<h2><i class="fa-solid ${icon}"></i> ${esc(text)}</h2>`;
const H3 = (icon, text) => `<h3><i class="fa-solid ${icon}"></i> ${esc(text)}</h3>`;
const CALLOUT = (icon, body, cls = "") => `<div class="aa-manual-callout ${cls}"><i class="fa-solid ${icon}"></i><div>${body}</div></div>`;
const CARD = (icon, title, body) => `<div class="aa-manual-card"><h4><i class="fa-solid ${icon}"></i> ${esc(title)}</h4>${body}</div>`;
const GRID = (cards) => `<div class="aa-manual-grid">${cards.join("")}</div>`;
const STAT = (icon, text) => `<span class="aa-manual-stat"><i class="fa-solid ${icon}"></i> ${text}</span>`;
const pageId = (k) => `aaMan${k}`.padEnd(16, "0").slice(0, 16);
const GEAR_DESC_MAP = new Map(GEAR.filter(g => g.esDesc || g.enDesc).map(g => [g.id, (game?.i18n?.lang ?? "es").startsWith("es") ? (g.esDesc || g.enDesc) : (g.enDesc || g.esDesc)]));
const descOf = (id, fb = "—") => { if (GEAR_DESC_MAP.has(id)) return GEAR_DESC_MAP.get(id); for (const ns of ["ItemDesc", "Gear", "Special"]) { const k = `AA.${ns}.${id}`; const v = game?.i18n?.localize?.(k); if (v && v !== k) return v; } return fb; };
const tocLink = (k, label) => `@UUID[.${pageId(k)}]{${label}}`;
const cost = (c) => c.value ? `${c.value} ${c.denomination === "gp" ? "po" : c.denomination === "sp" ? "pp" : c.denomination === "cp" ? "pc" : c.denomination}` : "—";
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const rangeText = (r) => ({ touch: "Toque", self: "Lanzador", spec: "Especial", any: "Ilimitado" }[r?.units] ?? (r?.value ? `${r.value} ${r.units === "mi" ? "millas" : "pies"}` : "—"));
const lb = (w) => w ? `${w} lb` : "—";
const HOW = { auto: "Sola, al tirar", mode: "Modo de ataque al tirar", activity: "Actividad en el objeto", effect: "Efecto en la ficha", info: "Descripción y aviso en la tirada" };
const CAT = { simpleM: "Armas simples cuerpo a cuerpo", martialM: "Armas marciales cuerpo a cuerpo", simpleR: "Armas simples a distancia",
  martialR: "Armas marciales a distancia", advancedM: "Armas avanzadas cuerpo a cuerpo", advancedR: "Armas avanzadas a distancia (de fuego)",
  exoticM: "Armas exóticas cuerpo a cuerpo (Galore y Asinine)", exoticR: "Armas exóticas a distancia (Galore y Asinine)" };
const BOOK = {
  galore: "Galore", asinine: "Asinine", armoury: "Expanded Armoury", armoryGear: "Armory & Gear",
  clockwork: "Clockwork Dragon", exotic: "Heath Harris", fightersManual: "Fighter's Manual",
  tounzen: "Zachary Tounzen", merchant: "Travelling Merchant", monsterHunter: "Monster Hunter's Armory",
  wristsFists: "From Wrists to Fists",
  packs: "40+ Equipment Packs",
  oriental: "Oriental Campaigns", archersArmory: "The Archer's Armory", ghesh: "Ghesh's Guide to Making Things",
  enchantedAmmo: "Enchanted Ammunition 101", legendaryLocker: "The Legendary Locker",
  monsterHunterOils: "Monster Hunter's Weapon Oils", martialUpgrades: "Martial Weapon Upgrades", goblinArsenal: "Goblin Arsenal", arcaneArtillery: "Arcane Artillery", nybor: "Nybor's Tome of Enchantments", fimr: "Forged in Magic: REFORGED", lockedLoaded: "Locked & Loaded", materialsRealms: "Materials of the Realms", alcoholDrugs: "Alcohol & Drugs"
};
const tag = (e) => BOOK[e.book] ? ` · <em>${BOOK[e.book]}</em>${e.adjust ? " (ajustada)" : ""}` : "";
const adjustList = (book) => UL(CATALOG.filter(e => e.adjust && e.book === book).map(e => `${B(e.es)}: ${esc(loc(`Adjust.${e.id}`)).replace(/^Ajuste del módulo: /, "")}`));

const dmgEnrich = (d) => !d ? "—" : (d.number == null && d.bonus != null)
  ? `[[/damage ${d.bonus} ${d.types[0]}]]`
  : d.types.length === 1
    ? `[[/damage ${d.number}d${d.die} ${d.types[0]}]]`
    : `${d.number}d${d.die} ${d.types.map(t => `&Reference[${t}]`).join("/")}`;

function weaponTable(category) {
  return T(["Arma", "Coste", "Daño", "Peso", "Propiedades"], CATALOG.filter(e => e.category === category && !isMagicItem(e)).map(e => [
    `${B(e.es)}${e.proposed ? " *" : ""}<br><small>${esc(e.en)}${tag(e)}</small>`, cost(e.cost),
    dmgEnrich(e.damage), lb(e.weight), esc(propText(e)) || "—"]));
}

function armorTable(category) {
  return T(["Armadura", "Coste", "CA", "Fuerza", "Sigilo", "Daño", "Peso"], CATALOG.filter(e => e.category === category && !isMagicItem(e)).map(e => [
    `${B(e.es)}<br><small>${esc(e.en)}${tag(e)}</small>`, cost(e.cost),
    e.kind === "shield" ? `+${e.ac}` : e.ac === null ? "—" : `${e.ac}${e.dexMax === null ? " + Des" : e.dexMax ? ` + Des (máx. ${e.dexMax})` : ""}`,
    e.str ? `Fue ${e.str}` : "—", e.stealth ? "Desventaja" : "—",
    e.spikes ? `[[/damage ${e.spikes.number}d${e.spikes.die} ${e.spikes.types[0]}]]` : "—", lb(e.weight)]));
}

/** Los ajustes que explica la página «Herramientas» (una prueba comprueba que no falta ninguno). */
const SETTINGS_SHOWN = ["showHud", "hudMode", "bg3BarSize", "handsRule", "smallHeavy", "exoticProficiency", "firearmsCommon", "misfireRules", "firearmRules", "chultCaches", "chultCacheChance", "chultFirearms", "meatgrinder", "meatgrinderDrugs", "meatgrinderGuns", "meatgrinderMerchants"];
const GEAR_BOOK_NAMES = { mrhexx: "What They Don't Tell You About Magic Items", armorer: "The Complete Armorer's Handbook", gunpowderCodex: "The Gunpowder Codex", fazBindlestick: "Faz Bindlestick's Guide to Firearms", tomeOfHeroes: "Tome of Heroes", amethystDragon: "The Amethyst Dragon's Hoard of Everything" };

export function manualPages() {
  const pages = [];
  const page = (key, name, html) => pages.push({ _id: pageId(key), name, type: "text", title: { show: true, level: 1 }, text: { format: 1, content: `<div class="aa-manual">${html}</div>` }, sort: pages.length * 100 });

  const weaponCount = CATALOG.filter(e => e.kind === "weapon").length;
  const armorCount = CATALOG.filter(e => e.kind === "armor" || e.kind === "shield").length;
  const ammoCount = CATALOG.filter(e => e.kind === "ammo").length;
  const matCount = GEAR.filter(g => g.kind === "loot").length;
  const gearCount = GEAR.filter(g => g.kind !== "loot").length;
  const TABLE_IDS = ["smith-kits", "arcanist-runes", "forge-ingots", "adventure-gear", "potions-poisons", "special-ammo", "runestones", "ghesh-bombs", "enchanted-ammo-101", "legendary-locker", "fimr-runes", "fimr-treasures", "motr-materials", "motr-alchemy-poisons", "ad-tavern-drinks"];

  page("intro", "Bienvenida",
    `<div class="aa-manual-hero"><div class="aa-manual-kicker">Foundry VTT · dnd5e 6.1+ · Midi-QOL &amp; AC5e</div>`
    + P(`${B("Armas y Armaduras Ampliadas")} unifica y automatiza en Foundry VTT (<code>dnd5e</code>, Midi-QOL y AC5e) el arsenal completo de ${B("Expanded Weapons & Armor [5E]")}, ${B("Galore")}, ${B("Asinine Armory")}, ${B("Expanded Armoury")}, ${B("Armory & Gear Vol. 1 & 2")}, ${B("Clockwork Dragon")}, ${B("Exotic Weapons")} (Harris / Tounzen / Fighter's Manual), ${B("Travelling Merchant")}, ${B("Monster Hunter's Armory & Weapon Oils")}, ${B("From Wrists to Fists 2.0")}, ${B("The Complete Armorer's Handbook")}, ${B("Oriental Campaigns")}, ${B("The Archer's Armory")}, ${B("Ghesh's Guide to Making Things")}, ${B("Enchanted Ammunition 101 & The Legendary Locker")}, ${B("Martial Weapon Upgrades")}, ${B("Goblin Arsenal")}, ${B("Arcane Artillery")}, ${B("What They Don't Tell You About Magic Items")} (MrRhexx), ${B("Weapon Brands")}, ${B("Nybor's Tome of Enchantments")}, ${B("Forged in Magic: REFORGED (Arcanis 5E)")}, ${B("Locked &amp; Loaded: A Guide to Firearms &amp; The Gunslinger")}, ${B("Materials of the Realms")} y ${B("Alcohol &amp; Drugs")}. Todo se muestra automáticamente en español si Foundry está en español, o en inglés en caso contrario.`)
    + `<div class="aa-manual-stats">${[
        STAT("fa-khanda", `${weaponCount} armas`),
        STAT("fa-shield-halved", `${armorCount} armaduras y escudos`),
        STAT("fa-bullseye", `${ammoCount} municiones`),
        STAT("fa-suitcase", `${gearCount} objetos y consumibles`),
        STAT("fa-gem", `${matCount} materiales, kits y runas`),
        STAT("fa-tags", `${PROPERTIES.length} propiedades nuevas`),
        STAT("fa-wand-magic-sparkles", `${SPELLS.length} conjuros revisados`),
        STAT("fa-fire-flame-curved", `${BRANDS.length} marcas de arma`),
        STAT("fa-industry", `${LL_BRANDS.length} marcas de fuego`),
        STAT("fa-flask", `${LL_OILS.length} aceites de fuego`),
        STAT("fa-flask-vial", `${MOTR_POISONS.length} venenos nuevos`),
        STAT("fa-gem", `${MOTR_GEMS.length} gemas alquímicas`),
        STAT("fa-wine-glass", `${AD_ALCOHOL.length + AD_DRUGS.length} bebidas y drogas`),
        STAT("fa-dice", `${TABLE_IDS.length} tablas aleatorias`)
      ].join("")}</div>`
    + `</div>`
    + GRID([
        CARD("fa-user-shield", "Guía rápida para Jugadores", UL([
          `${B("Panel de armas")}: al seleccionar tu token aparece sobre la barra de macros con modos de ataque, acciones y estado (pólvora mojada, carga, luz).`,
          `${B("La Forja")}: pulsa el icono del martillo en tu ficha o en el panel para aplicar materiales, mejoras, encantamientos, runas, marcas o munición especial.`,
          `${B("Aceites y consumibles")}: usa cualquier aceite o bomba desde tu inventario; las plantillas, salvaciones interactivas en chat y efectos se aplican solos.`,
          `${B("Hierbas")}: ${B("Shift + B")} abre el Herbolario. Si llevas alguna sin identificar, el panel de armas te lo dice con un botón.`,
          `${B("Armas avanzadas y exóticas")}: si eres competente con todas las armas marciales, lo eres con las avanzadas.`
        ])),
        CARD("fa-crown", "Guía rápida para el DJ", UL([
          `${B("Actualizar fichas")}: en Ajustes del módulo (o botón en La Forja), convierte armas existentes de los PJs a su versión ampliada conservando bonificadores mágicos.`,
          `${B("Mercaderes y Tiendas")}: genera herrerías, arcanistas, alquimistas, joyeros y tabernas por tamaño de asentamiento con stock diario editable, carrito y venta/recompra.`,
          `${B("Creador de Botín")}: genera tesoros por grado de encuentro (1–4), afinidad temática y filtro por suplemento con equipo, materiales, monedas y armas con Marcas + Lore.`,
          `${B("Tablas aleatorias")}: ${TABLE_IDS.length} tablas listas en el compendio correspondiente para botín, bebidas, bombas, aceites y munición.`,
          `${B("Pruebas del módulo")}: en los ajustes, comprueban en tu mundo que todo funciona, sin cambiar nada.`
        ]))
      ])
    + CALLOUT("fa-dice-d20", P(`Este manual usa ${B("enrichers interactivos de dnd5e")}: pasa el cursor sobre estados, tipos de daño, habilidades o coberturas para ver su regla y pulsa cualquier tirada de daño, curación, salvación, prueba o herramienta para lanzarla directamente desde el diario.`), "is-tip")
    + H2("fa-compass", "Índice rápido del manual")
    + `<div class="aa-manual-toc">
        <div class="aa-manual-toc-item"><strong>Combate e Interfaz</strong>${UL([tocLink("hud", "Panel de armas (HUD)"), tocLink("props", "Propiedades"), tocLink("modes", "Modos de ataque"), tocLink("spells", "Conjuros revisados")])}</div>
        <div class="aa-manual-toc-item"><strong>Forja y Sistemas</strong>${UL([tocLink("forja", "La Forja y Precios"), tocLink("armorer", "Piedras rúnicas"), tocLink("brands", "Marcas de Arma"), tocLink("nybor", "Nybor"), tocLink("oils", "Aceites de arma")])}</div>
        <div class="aa-manual-toc-item"><strong>Catálogo Base</strong>${UL([tocLink("weaponsSimp", "Armas: Simples"), tocLink("weaponsMart", "Armas: Marciales"), tocLink("weaponsAdv", "Armas: Avanzadas"), tocLink("weaponsExot", "Exóticas y Especiales"), tocLink("armor", "Armaduras y escudos"), tocLink("ammo", "Munición y pólvora"), tocLink("magic", "Objetos mágicos (recompensas)"), tocLink("gearIndex", "Equipo y materiales por libro")])}</div>
        <div class="aa-manual-toc-item"><strong>Libros</strong>${UL([tocLink("galore", "Galore"), tocLink("asinine", "Asinine"), tocLink("armoury", "Expanded Armoury"), tocLink("oriental", "Oriental Campaigns"), tocLink("archers", "The Archer's Armory"), tocLink("enchantedAmmo", "Munición encantada 101"), tocLink("firearms", "Armas de fuego y Talleres de Gond"), tocLink("fazBindlestick", "Faz Bindlestick"), tocLink("grimHollow", "Grim Hollow"), tocLink("tomeOfHeroes", "Tome of Heroes")])}</div>
        <div class="aa-manual-toc-item"><strong>Herbolario y taberna</strong>${UL([`@UUID[.aaManHerbolario1]{Herbolario, Flora y Chult}`, tocLink("alcoholDrugs", "Alcohol & Drugs"), `@UUID[.aaManAlcohol0001]{Alcoholes, Toxicidad y Drogas}`])}</div>
        <div class="aa-manual-toc-item"><strong>Suplementos y DJ</strong>${UL([tocLink("lockedLoaded", "Locked & Loaded"), tocLink("fimr", "Forged in Magic (Arcanis)"), tocLink("ghesh", "Ghesh y Azurita"), tocLink("materialsRealms", "Materials of the Realms"), tocLink("goblinArtillery", "Goblin y Arcane Artillery"), tocLink("packsTables", "Paquetes y Tablas"), tocLink("combatGuide", "Combate, Economía e Integraciones"), tocLink("tools", "Herramientas y API")])}</div>
      </div>`
    + H2("fa-book", "Compendios incluidos")
    + UL([
      `${B("Armas")}: ordenadas por competencia y alcance (<em>Simples</em>, <em>Marciales</em>, <em>Avanzadas</em> y <em>Exóticas</em>, cuerpo a cuerpo y a distancia).`,
      `${B("Armaduras y escudos")}: Ropa, Armaduras ligeras, medias, pesadas y Escudos.`,
      `${B("Munición")}: 13 carpetas por tipo (Flechas, Virotes, Balas de honda, Agujas, Cartuchos de pólvora, Balas de metal, Fusil/Escopeta, Granadas, Cañón, Balista, Arpones, Bombonas).`,
      `${B("Equipo")}: Bombas y granadas, Trampas, Pociones, Aceites de arma, Venenos y Equipo maravilloso/de aventura (incluidos los objetos maravillosos de Nybor).`,
      `${B("Materiales y runas")}: Lingotes y maderas especiales, Kits de mejora de Forja, Polvo de gemas (Nybor), Runas de encantamiento y Piedras rúnicas.`,
      `${B("Paquetes de equipo y Conjuros revisados")}: Paquetes iniciales, de clase, raciales y conjuros de armadura/protección revisados.`,
      `${B("Tablas aleatorias y Manual")}: ${TABLE_IDS.length} tablas de botín/taberna/munición/aceites/runas/tesoros y este manual interactivo.`
    ])

    + H2("fa-scale-balanced", "Vocabulario oficial y atribución")
    + P(`Los términos de reglas usan el vocabulario oficial del SRD 5.1 en español y en inglés (<em>útiles de herborista</em>, <em>suministros de alquimista</em>, <em>cansancio</em>, <em>tirada de salvación</em>, <em>acción adicional</em>…).`)
    + CALLOUT("fa-scroll", P(`Esta obra incluye materiales extraídos del Documento de referencia del sistema 5.1 («SRD 5.1») de Wizards of the Coast LLC, disponible en <a href="https://dnd.wizards.com/resources/systems-reference-document">https://dnd.wizards.com/resources/systems-reference-document</a>. El SRD 5.1 tiene la licencia Creative Commons Atribución 4.0 Internacional, disponible en <a href="https://creativecommons.org/licenses/by/4.0/legalcode.es">https://creativecommons.org/licenses/by/4.0/legalcode.es</a>.`) + P(`<em>This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at <a href="https://dnd.wizards.com/resources/systems-reference-document">https://dnd.wizards.com/resources/systems-reference-document</a>. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at <a href="https://creativecommons.org/licenses/by/4.0/legalcode">https://creativecommons.org/licenses/by/4.0/legalcode</a>.</em>`))
  );

  page("hud", "Panel de armas del token",
    CALLOUT("fa-crosshairs", P(`Al seleccionar un token tuyo aparece, ${B("encima de la barra de macros")}, el ${B("Panel de armas")}: todas tus armas, escudos y armaduras equipadas (con su CA y habilidades activables de Nybor o piedras rúnicas) listas para usar sin abrir la ficha. Puedes arrastrarlo desde la cabecera, plegarlo en una píldora compacta o desactivarlo por jugador en Ajustes del módulo. Si usas ${B("BG3 Inspired HUD")} en modo ${B("Automático")}, un botón propio con estilo BG3 al lado de la barra de BG3 te permite ${B("reemplazarla en su mismo sitio")} por una barra idéntica en estética BG3 con casillas cuadradas para todas tus armas, modos, acciones y La Forja, sin nada suelto (y volver con ${B("← BG3")} o ${B("Esc")}).`))
    + GRID([
      CARD("fa-id-badge", "Cabecera y preferencias", UL([
        `${B("Retrato, CA y Guardia")}: identifica al actor activo, muestra tu CA actual y resalta en verde el +1/+2 de Guardia si está activo.`,
        `${B("Controles rápidos")}: ${B("Modo compacto")} (oculta píldoras secundarias), ${B("Escala")} (${B("0.85× / 1× / 1.15×")}) y ${B("Bloquear posición")} (candado). Todas tus preferencias se guardan automáticamente entre sesiones.`,
        `${B("Objetivo, Intoxicación, Adicciones, Venenos, Arsenal, Forja y Manual")}: indica el token marcado, muestra la píldora <code>Intox X/10</code> y las adicciones activas (clic para ajustar/superar), el estado de venenos o aceites aplicados (con botón para limpiarlos) y abre el Arsenal, La Forja o este Manual.`,
        `${B("Fijar favorita (★)")}: pulsa la estrella de cualquier arma equipada para mantenerla fijada en lo más alto del HUD.`
      ])),
      CARD("fa-khanda", "Ataque, munición y cargas", UL([
        `${B("Bono de ataque y crítico en vivo")}: cada arma muestra su modificador real (${B("+X")}) incluyendo habilidad, competencia, magia, Arquería, ${B("Precisa")}, ${B("Obra maestra")}, ${B("Runa de precisión")} y bonificadores globales, además de su rango de crítico (${B("Crit 19–20")}).`,
        `${B("Selector rápido de munición")}: en armas con munición compatible, cambia la munición activa en ${B("1 clic")} desde el desplegable sin abrir diálogos.`,
        `${B("Modos y actividades")}: modos tácticos (${B("Con impulso")}, Montado, Ráfaga, Ki, Separada, Doble carga…), actividades secundarias (bayoneta, lanza oculta, lanzallamas/escopeta acoplados, desviar, extremo doble, ráfaga mecánica) y ${B("cargas restantes (N/M)")}.`,
        `${B("Recubrir")}: en cada arma que se puede untar, un botón con todo lo que llevas para ella: aceites, hierbas identificadas y venenos. Lo que lleva puesto sale en su casilla, con lo que le queda (minutos, horas o golpes), y se limpia desde ahí.`,
        `${B("Estado")}: pólvora mojada, encasquillada, luz, material y las ${B("cargas propias")} del arma, en rojo cuando no queda ninguna.`
      ])),
      CARD("fa-wrench", "Mejoras, Arsenal y BG3 HUD", UL([
        `${B("Nombres siempre limpios")}: aplicar mejoras, materiales, runas, arcanos, Nybor o marcas no ensucia el nombre del arma; puedes renombrarla con ${B("Renombrar (✏️)")}.`,
        `${B("Arsenal filtrable y dos manos (2M/2H)")}: el cajón de ${B("Arsenal")} incluye buscador por texto y filtros (${B("Todas / C/C / Distancia / Escudo")}). Al equipar un arma a dos manos guarda automáticamente el escudo u otras armas incompatibles.`,
        `${B("Botón de Mejoras y Mantenimiento")}: despliega la ficha completa de mejoras, mods, runas, marcas (activas o latentes), cargador, fiabilidad, calidad, alcance audible y regla activa de fiabilidad.`,
        `${B("Modo BG3 HUD profesional")}: muestra el bono ${B("+X")} en cada casilla de ataque, una franja superior interactiva (recargar, mantener, desencasquillar) y una casilla de ${B("Detalles / Mejoras")} para inspeccionar, equipar o renombrar.`
      ])),
      CARD("fa-hands", "Manos, reserva y conjuntos", UL([
        `${B("Manos")}: dos manos 2, una mano o escudo 1; el golpe desarmado, los ataques naturales y lo marcado ${B("No ocupa mano")} cuentan 0. El contador del HUD avisa en rojo si no cabe.`,
        `${B("De reserva")}: un arma a distancia que no cabe (el arco largo con espada y escudo) queda a la espalda o al cinto, con nota azul; para usarla, guarda o suelta lo que llevas (interacción con objeto).`,
        `${B("Conjuntos I / II")}: el botón ${B("⇄")} junto a la CA guarda en el conjunto activo lo que llevas en la mano y equipa el otro. La primera vez el II está vacío: equipa lo que quieras y quedará guardado.`,
        `${B("Barra que se desplaza")}: si las armas no caben en la barra de BG3, se mueve a lo ancho con la barrita, arrastrando o con la rueda del ratón.`
      ]))
    ])
    + CALLOUT("fa-seedling", P(`${B("Identificar hierbas")}: si el personaje lleva hierbas sin identificar, sale un botón con cuántas son. Al pasar el ratón dice cuántos intentos quedan hasta el próximo descanso, y al pulsarlo abre el Herbolario en ${B("Usar / Tinturas")}. Ahí llega también lo que se forrajea con Expedición por Chult.`), "is-tip")
  );

  const fmtCost = (u) => {
    if (u.tierCosts?.length) return u.tierCosts.map((c, i) => `R${i + 1}: ${c.toLocaleString("es-ES")} po`).join(" · ");
    const base = `${u.cost.toLocaleString("es-ES")} po${u.perUnit ? "/pieza" : ""}`;
    if (u.maxLevel > 1) return `${base} × rango (máx. R${u.maxLevel})`;
    return base;
  };
  const tierCostText = (a) => a.tiers
    ? a.tiers.map((t, i) => `R${i + 1} (${t.label}): ${t.cost.toLocaleString("es-ES")} po`).join(" · ")
    : `${a.cost.toLocaleString("es-ES")} po`;

  page("forja", "La Forja: reglas, rangos y precios",
    CALLOUT("fa-hammer", P(`La ${B("Forja")} (botón del martillo en la cabecera de la ficha, en el Panel de armas o mediante <code>ArmasAmpliadas.openForge(actor)</code>) centraliza todo el sistema de mejora y fabricación en ${B("9 pestañas")}: ${B("Mejoras")}, ${B("Encantar (E)")}, ${B("Arcanos")}, ${B("Nybor")}, ${B("Runas")}, ${B("Marcas")}, ${B("Materiales")}, ${B("Munición especial")} y ${B("Tienda")} (más accesos directos a ${B("Mercaderes")} y ${B("Botín")} para el DJ).`)
      + P(`${B("Buscadores, filtros y reversión")}: todas las pestañas de mejora y Tienda incluyen buscador por texto y filtro ${B("«Solo lo que puedo pagar»")}; además puedes ${B("retirar mejoras físicas, materiales, obra maestra, piedras rúnicas, encantamientos de Nybor o desencantar arcanos")} individualmente si los aplicaste por error.`)
      + P(`${B("Consumo de materiales del inventario")}: si llevas el lingote, kit de mejora, runa, piedra rúnica o polvo de gemas correspondiente del compendio ${B("Materiales y runas")}, La Forja lo detecta (${B("×N")}) y lo consume para descontar su valor o aplicarlo gratis.`)
      + P(`${B("Vista previa de impacto")}: antes de confirmar cualquier mejora, runa, encantamiento o material, La Forja calcula el saldo restante, la diferencia de peso y los bonificadores de ataque, daño o CA.`)
      + P(`${B("Memoria")}: La Forja vuelve a abrirse en la última pestaña y con el último objeto que elegiste en cada pestaña. Las pestañas en las que el personaje no tiene nada que trabajar salen atenuadas. Con un PNJ en modo ${B("Encargo con plazo")}, los trabajos se quedan en su taller unos días (ver ${tocLink("combatGuide", "Encargos a PNJ")}).`))
    + H2("fa-layer-group", "Compatibilidad y flujo paso a paso")
    + T(["Capa / Sistema", "Límite por objeto", "Compatibilidad y requisitos", "Coste / Materiales"], [
      [B("1. Material especial"), "1 por objeto", "Compatible con todo (armas, armaduras, escudos, munición cada 10 piezas).", "Precio fijo (descuenta lingote del inventario)."],
      [B("2. Obra maestra"), "1 por arma", "Compatible con material y cualquier capa mágica; repite los 1 en daño.", "4× precio base del arma."],
      [B("3. Mejoras de Forja"), "Sin conflicto", "No mezcla Reforzada + Aligerada/Sutil, ni más de 1 Senda marcial.", "Oro + días (descuenta kit de forja)."],
      [B("4. Mods arma de fuego"), "1 por ranura (5)", "Ranuras: Cañón, Armazón, Equipo, Receptor, Mira (Armazón ligero bloquea miras).", "Coste del mod + marca (25% coste)."],
      [B("5. Encantamientos (E)"), "1 por objeto / 5 mun.", "Incompatible con Marcas de Arma. Fabricar pide Herrero + lanzador.", "2.000 po arma / 100 po lote de 5 (gratis con runa)."],
      [B("6. Arcanos (MrRhexx)"), "2 men. ó 1 men.+1 may.", "Incompatible con Marcas de Arma. Subir rango paga solo la diferencia.", "Fabricar: 100–300 po/día; desencantar 3.000 po."],
      [B("7. Piedras rúnicas"), "1 por objeto", "Armorer's Handbook pide mejora Rúnico; las de Arcanis no la exigen.", "Fabricar 50% / Comprar 100% (gratis con piedra)."],
      [B("8. Nybor"), "3 princ. + 2 com.", "Compatible con capas físicas; admite maldición y sentiencia (DJ).", "Polvo de gemas descuenta su valor en oro."],
      [B("9. Marcas de Arma"), "Hitos 1, 5, 11, 17", "Sistema propio: incompatible con Encantamientos (E) y Arcanos.", "Despierta por nivel; crónica de Faerûn opcional."],
      [B("10. Aceites de arma"), "1 activo (2 Oil Tank)", "Temporal (1 h en armas/munición; 24 h en armas de fuego).", "Consumible desde inventario o HUD."]
    ])
    + H2("fa-layer-group", "Resumen rápido: qué admite cada objeto")
    + GRID([
      CARD("fa-gem", "Base física y Mejoras", UL([
        `${B("1 Material especial")} (Plata, Hierro frío, Adamantina, Mithral, Azurita, etc.) + ${B("Obra maestra")} en cualquier arma.`,
        `${B("Mejoras de Forja")} no conflictivas entre sí, incluyendo ${B("Templado marcial R1–R3")} y ${B("1 Senda marcial")} excluyente.`,
        `${B("1 Aceite de arma")} temporal activo a la vez (1 hora, armas o munición cortante/perforante).`
      ])),
      CARD("fa-sparkles", "Magia, Runas y Marcas", UL([
        `${B("1 Encantamiento (E)")} por arma o lote de 5 municiones (añade <code>mgc</code>).`,
        `${B("Hasta 2 Arcanos menores")} o ${B("1 menor y 1 mayor")} (MrRhexx).`,
        `${B("1 Piedra rúnica")} si el objeto tiene la mejora ${B("Rúnico")} (sintonizable y extraíble).`,
        `${B("Marcas de Arma")}: sistema independiente por hitos (1, 5, 11, 17). No se combina con Encantamientos (E) ni Arcanos.`,
        `${B("Encantamientos de Nybor")}: hasta 3 principales (Infrecuente/Raro) + 2 comunes + sentiencia/maldición opcional.`
      ]))
    ])
    + H2("fa-hammer", "1. Materiales especiales y Obra maestra")
    + P(`Cada objeto admite ${B("1 material especial")} (más la mejora de ${B("Obra maestra")} en cualquier arma, que cuesta 4 veces su precio base para dejar el valor final en 5×). En munición, el coste del material se aplica por cada 10 piezas o fracción. Además de los materiales clásicos listados abajo, La Forja integra los ${B("52 materiales")} de ${tocLink("materialsRealms", "Materials of the Realms")}.`)
    + T(["Material", "Aplica a", "Regla principal", "Coste"], [
      [B("Plata"), "Armas cuerpo a cuerpo y munición", "Supera inmunidad y resistencia al daño no mágico de armas no plateadas.", "100 po"],
      [B("Hierro frío"), "Armas cuerpo a cuerpo y munición", "+[[/damage 1d4]] adicional contra feéricos; aviso en tirada contra feéricos e infernales.", "200 po"],
      [B("Tamahagane"), "Armas cortantes y perforantes", "Amplía el rango de golpe crítico a 19–20.", "400 po"],
      [B("Madera oscura"), "Arcos, ballestas y escudos de madera", "Reduce el peso a la mitad y elimina la propiedad Pesada.", "500 po"],
      [B("Seda sombría"), "Armaduras ligeras y ropa", "Tejido ligero pensado para sigilo y movilidad.", "600 po"],
      [B("Maderaférrea"), "Armas, armaduras y escudos de madera", "Dureza y resistencia equivalentes al acero.", "800 po"],
      [B("Mithral"), "Armaduras ligeras, medias, pesadas y ropa", "Elimina desventaja en &Reference[stealth] y requisito de Fuerza (y habilita Tejida con mithral).", "1.000 po"],
      [B("Cristal profundo"), "Cualquier arma", "Canaliza energía psiónica o cristalina.", "1.000 po"],
      [B("Acero oscuro"), "Armaduras", "Otorga resistencia al daño de &Reference[lightning] mientras se lleva equipada.", "1.500 po"],
      [B("Piel de dragón"), "Armaduras ligeras y medias", "Otorga resistencia al tipo elemental elegido (&Reference[acid], &Reference[cold], &Reference[fire], &Reference[lightning] o &Reference[poison]).", "2.000 po"],
      [B("Azurita"), "Armas y armaduras", "Armaduras: ventaja en salvaciones contra conjuros (AC5e). Armas: penetra Armadura de mago y Escudo.", "3.000 po"],
      [B("Adamantina"), "Armas cuerpo a cuerpo, munición y armaduras", "Armas y munición: críticos automáticos contra objetos. Armaduras: convierte los críticos recibidos en golpes normales.", "500 po (arma) / 10.000 po (armadura)"],
      [B("Fervidita (Arcanis)"), "Armas y armaduras", "Armas: cuentan como adamantina y plata. Armaduras: sin desventaja en &Reference[stealth] ni requisito de Fuerza.", "1.000 po (arma) / 2.000 po (armadura)"],
      [B("Acero vítreo (Arcanis)"), "Armas y escudos", "Reduce el peso a la mitad (escudos 3 lb) y funciona como foco arcano (+1 a salvaciones de Concentración).", "1.000 po"],
      [B("Acero sarishano (Arcanis)"), "Armas, armaduras y escudos", "Armas: mágicas contra infernales. Armaduras: −1 al daño de infernales. Escudos: +CA a salvaciones contra infernales.", "200 po (arma) / 1.000 po (armadura/escudo)"],
      [B("Acero sarishano templado"), "Armas", "Inflige +[[/damage 1d6 radiant]] adicional contra infernales (+[[/damage 1d10 radiant]] al usar Castigo).", "2.000 po"],
      [B("Obra maestra"), "Cualquier arma (compatible con material)", "Los dados de daño del arma repiten los resultados de 1 una vez.", "4× precio base del arma"]
    ])
    + H2("fa-wrench", "2. Mejoras de Forja, rangos y precios")
    + UL([
      `${B("Rangos progresivos (R1–R4)")}: las mejoras escalables se aplican de forma progresiva desde R1 hasta su rango máximo: ${B("R1–R2")} en <em>Detectora</em>, <em>Filo elemental</em>, <em>Mejorada</em>, <em>Afinidad elemental</em> y <em>Escudo protector</em>; ${B("R1–R3")} en <em>Reforzada</em>, <em>Aligerada</em>, <em>Protegida</em>, <em>Tejida con mithral</em>, <em>Ágil</em>, <em>Escudada</em>, <em>Precisa</em> y <em>Templado marcial</em> (Mayor 250 po, Superior 500 po, Maestro marcial 1.000 po); y ${B("R1–R4")} en <em>Vengativa</em>. En <em>Protegida</em>, el máximo depende de la armadura: ${B("R1")} ligera, ${B("R2")} media y ${B("R3")} pesada.`,
      `${B("Incompatibilidades")}: no se pueden combinar <em>Reforzada</em> con <em>Aligerada</em> ni con <em>Conversión sutil</em>; <em>Transpirable</em> con <em>Aislante</em>; <em>Doble</em> con <em>Cuchilla oculta</em> o <em>Lanza oculta</em> (incompatibles entre sí); ni las tres <em>Sendas marciales</em> (<em>Senda arcana</em>, <em>Senda brutal</em> y <em>Senda veloz</em>, 250 po, 1 día) entre sí.`,
      `${B("Se disparan solas")}: ${B("Ensangrentada")} te cura 2d6 cuando el daño que hiciste deja a alguien a 0; ${B("Afortunada")} ofrece una tarjeta para repetir un ataque fallado (una vez por descanso; la flecha o la bala del fallo vuelve); ${B("Sagrada")}, ${B("Desafiante")} y ${B("Repetidora")} avisan cuando tocan.`,
      `${B("Armaduras estropeadas")}: ${B("Con rebordes")} baja 1 la CA de una armadura intermedia o pesada (no se acumula) y ${B("Destrozadora")} baja 1 por impacto hasta romperla. La armadura dañada gana la acción ${B("Reparar armadura")}: 1 hora con herramientas de herrero (de peletero si es ligera), CD 10 + los puntos perdidos. Si la usa el DJ, queda reparada sin tirada: sirve para los PNJ o para cobrar el trabajo de un herrero. ${B("Irrompible (armadura)")} evita las dos cosas.`,
      `${B("Selectores")}: mejoras como <em>Camuflada</em> (terreno), <em>Aptitud rúnica</em> (habilidad), <em>Resistente</em> (tipo de daño), <em>Filo/Afinidad elemental</em> (ácido, frío, fuego o relámpago) y <em>Detectora/Atrayente/Vengativa/Maravillosa</em> (tipo de criatura) guardan tu elección al forjarse.`
    ])
    + T(["Mejora", "Oficio", "Tiempo", "Rangos / Coste"], UPGRADE_DEFS.map(u => [
      `${B(loc(`Prop.${u.key}`))}<br><small>${RICH(loc(`PropDesc.${u.key}`))}</small>`,
      esc(loc(`Upgrade.Craft.${u.craft}`)),
      esc(loc(`Upgrade.Time.${u.time}`)),
      esc(fmtCost(u))
    ]))
    + H3("fa-route", "Sendas marciales (Martial Weapon Upgrades)")
    + P(`Además del ${B("Templado marcial")} (${B("R1 Mayor")} 250 po: +1 daño crítico · ${B("R2 Superior")} 500 po: +1 daño · ${B("R3 Maestro marcial")} 1.000 po: +1 ataque; 1 día por rango), puedes forjar ${B("1 Senda marcial")} excluyente (250 po, 1 día). Sus rasgos se desbloquean según el arquetipo del arma y el rango de Templado marcial:`)
    + T(["Senda y arquetipo", "Base (250 po)", "Mayor (R1)", "Superior (R2)", "Maestro (R3)"], [
      [B("Arcana · Sutil (c/c)"), "Cuenta como mágica.", "&Reference[invisible] hasta tu sig. turno / atacar / conjurar (1/d, acción adicional).", "Teletransporte de regreso a 60 pies (1/d).", "Al lanzar un conjuro de nivel 1+, ganas [[/heal 1d4 temp]] PG temporales."],
      [B("Brutal · Sutil (c/c)"), "+1 al daño.", "Crítico inflige 1 nivel de &Reference[exhaustion].", "Al reducir a 0 PG, ataque adicional con acción adicional.", "+[[/damage 2d4]] al daño contra una criatura a la que ya hayas dañado con esta arma."],
      [B("Veloz · Sutil (c/c)"), "Desenvaine/envaine gratis.", "+15 pies de velocidad al impactar hasta fin de turno.", "+[[/r 1d4]] a las tiradas de Iniciativa (automático).", "Ataques de oportunidad contra ti tienen desventaja hasta tu sig. turno tras impactar."],
      [B("Arcana · A distancia"), "Cuenta como mágica.", "Proyectil ígneo: +[[/damage 1d4 fire]] (1/d).", "Proyectil gélido: −10 pies velocidad (1/d).", "Proyectil eléctrico: sin reacciones hasta tu sig. turno (1/d)."],
      [B("Brutal · A distancia"), "+1 al daño.", "Crítico da desventaja en la sig. tirada de ataque del objetivo.", "Línea de 15 pies tras el objetivo: +[[/damage 1d4 piercing]] si impacta.", "Objetivo sangra [[/damage 1d4]] al inicio de su turno ([[/save con 12]])."],
      [B("Veloz · A distancia"), "Desenvaine/envaine gratis.", "Ignora bonificadores de reacción a la CA (Escudo, Parada).", "Reacción: −[[/r 1d4]] al daño de un ataque a distancia recibido.", "Ataque de oportunidad si un enemigo sale de tu línea de visión."],
      [B("Arcana · No sutil (c/c)"), "Cuenta como mágica.", "Aura de luz brillante 15 pies / tenue +15 pies.", "Reacción: +[[/r 1d4]] a tu CA contra un conjuro.", "Reacción: +[[/r 1d4]] a una tirada de salvación contra magia."],
      [B("Brutal · No sutil (c/c)"), "+1 al daño.", "+[[/damage 1d4]] al daño en golpes críticos (automático).", "Reacción: al recibir golpe c/c, infliges [[/damage 1d4]] al atacante.", "Puedes aceptar −[[/r 1d4]] al ataque para sumar +[[/damage 1d4]] al daño."],
      [B("Veloz · No sutil (c/c)"), "Desenvaine/envaine gratis.", "+[[/damage 1d4]] al daño en ataques de oportunidad (automático).", "Reacción: +[[/r 1d4]] a tu CA contra un ataque c/c.", "Sustituye un ataque por Destrabarse o Correr."]
    ])
    + H3("fa-city", "Disponibilidad recomendada por asentamiento (Martial Weapon Upgrades)")
    + T(["Mejora / Senda", "Aldea (100 hab.)", "Villa (1.000 hab.)", "Pueblo (5.000 hab.)", "Ciudad (25.000 hab.)", "Metrópolis (100.000 hab.)"], [
      [B("Senda arcana"), "No", "No", "Tal vez", "Sí", "Sí"],
      [B("Senda brutal"), "No", "Tal vez", "Sí", "Sí", "Sí"],
      [B("Senda veloz"), "No", "Tal vez", "Sí", "Sí", "Sí"],
      [B("Mayor (R1)"), "No", "Tal vez", "Sí", "Sí", "Sí"],
      [B("Superior (R2)"), "No", "No", "Tal vez", "Sí", "Sí"],
      [B("Maestro marcial (R3)"), "No", "No", "No", "Tal vez", "Sí"]
    ])
    + H2("fa-wand-magic-sparkles", "3. Encantamientos (E) y Encantamientos Arcanos")
    + UL([
      `${B("Encantamientos (E)")}: cada objeto admite ${B("1 encantamiento (E)")} y pasa a contar como mágico (<code>mgc</code>). Cuesta ${B(`${ENCHANT_COST.weapon.toLocaleString("es-ES")} po`)} en un arma (cuerpo a cuerpo, o cualquier arma para <em>Voltaica</em> y <em>Buscadora</em>) o ${B(`${ENCHANT_COST.ammo} po`)} por lote de ${B("5 piezas de munición")} (si el montón es mayor, se separa automáticamente un lote de 5). En modo ${B("Comprar")} no pide requisitos; en modo ${B("Fabricar")} requiere competencia con [[/tool smith]] y capacidad de lanzar conjuros (10 minutos, realizable en descanso corto o largo). Con su runa en inventario se aplica gratis. Los daños adicionales fijos (<em>Elemental</em> +[[/damage 2d4]], <em>Exótica</em> +[[/damage 1d8]], <em>Voltaica</em> +[[/damage 1d4 lightning]]) se graban directamente en las actividades de ataque del arma para funcionar de forma nativa con <code>dnd5e</code> y <code>Midi-QOL</code>; <em>Matadora</em> añade +[[/damage 2d6]] contra el tipo de criatura elegido; <em>Luminosa</em> añade una actividad para encender y apagar la luz.`,
      `${B("Encantamientos Arcanos (MrRhexx)")}: cada arma, armadura, escudo o munición admite ${B("hasta 2 encantamientos menores")} o ${B("1 menor y 1 mayor")}. En los encantamientos por rangos (+1/+2/+3, 2d6/4d8/6d10, 1d4/2d6/3d8, RD 3/4/5) puedes subir a un rango superior más adelante pagando ${B("únicamente la diferencia de oro")}. Ritmo al fabricar: 100 po/día sin competencia en [[/skill arc]], 200 po/día con competencia y 300 po/día con pericia (o al comprar). ${B("Desencantar")} un objeto cuesta ${B(`${DISENCHANT_COST.toLocaleString("es-ES")} po`)}.`
    ])
    + T(["Encantamiento arcano", "Objeto", "Ranura", "Sintonización", "Rangos y precios"], ARCANE_ENCHANTS.map(a => [
      `${B(loc(`Arcane.Name.${a.key}`))}<br><small>${RICH(loc(`Arcane.Desc.${a.key}`))}</small>`,
      esc(a.target === "weapon" ? "Arma" : a.target === "armor" ? "Armadura" : a.target === "shield" ? "Escudo" : "Munición"),
      a.slot === "major" ? "Mayor" : "Menor",
      a.attunement ? "Sí" : "No",
      esc(tierCostText(a))
    ]))
    + H2("fa-gem", "4. Piedras rúnicas y Munición especial")
    + UL([
      `${B("Piedras rúnicas (The Complete Armorer's Handbook)")}: primero debes grabar la mejora ${B("Rúnico")} (${B("400 po")}, 5 días) en el arma, armadura o escudo. Cada objeto rúnico admite ${B("1 piedra rúnica")} (requiere sintonización y se puede extraer libremente en cualquier momento). En modo ${B("Fabricar")} cuesta la mitad de su precio (o gratis si llevas la piedra en el inventario); en modo ${B("Comprar")} cuesta el precio completo: ${B("Común 100 po")} · ${B("Poco común 400 po")} · ${B("Rara 1.500 po")} · ${B("Muy rara 5.000 po")} · ${B("Legendaria 15.000 po")} (${RUNESTONES.length} piedras disponibles).`,
      `${B("Munición especial (Asinine)")}: convierte lotes completos o parciales de munición compatible (${ROUND_AMMO.map(k => esc(loc(`Folder.municion.${k}`)).toLowerCase()).join(", ")}) al tipo de daño elegido (&Reference[acid], &Reference[cold], &Reference[fire], &Reference[lightning], &Reference[poison], &Reference[thunder], &Reference[force], &Reference[necrotic], &Reference[psychic] o &Reference[radiant]). El coste se cobra ${B("por caja empezada")} según la tabla de la página «Asinine»; si conviertes parte de un montón, se separa automáticamente. Las bombonas de lanzallamas solo admiten los tipos marcados como compatibles con él.`
    ])
  );

  const howCounts = ["auto", "mode", "activity", "effect", "info"].map(k => STAT("fa-circle-check", `${HOW[k]}: ${PROPERTIES.filter(p => p.how === k).length}`)).join("");
  const ORIGIN_SECTIONS = [
    ["property", "fa-khanda", "Propiedades de armas, armaduras y escudos", "Las trae el objeto de serie (o se las da el DJ a una arma improvisada)."],
    ["enchant", "fa-wand-magic-sparkles", "Encantamientos de munición (E)", "Encantamientos de flechas, virotes y balas (Enchanted Ammunition 101 y The Archer's Armory)."],
    ["material", "fa-gem", "Materiales", "No son propiedades del arma: las da el material del que está hecha (se elige en la Forja, pestaña Materiales)."],
    ["upgrade", "fa-hammer", "Mejoras de la Forja", "No son propiedades de serie: se forjan sobre el objeto (precio y días en «La Forja»)."],
    ["mod", "fa-gun", "Mods de armas de fuego", "Piezas que se montan en una ranura del arma de fuego (Locked & Loaded)."]
  ];
  const propRow = (p) => {
    const o = propOrigin(p.key);
    const sub = [esc(p.en), o.alsoUpgrade ? "también se puede forjar como mejora" : ""].filter(Boolean).join(" · ");
    return [`${B(loc(`Prop.${p.key}`))}<br><small>${sub}</small>`, RICH(loc(`PropDesc.${p.key}`)), BADGE(p.how)];
  };
  const bySection = (origin) => PROPERTIES.filter(p => propOrigin(p.key).origin === origin)
    .sort((a, b) => loc(`Prop.${a.key}`).localeCompare(loc(`Prop.${b.key}`), "es"));
  page("props", "Propiedades",
    CALLOUT("fa-tags", P(`Las propiedades base del manual (munición, sutil, ligera, carga, alcance, especial, arrojadiza, a dos manos y versátil) siguen funcionando como en <code>dnd5e</code>, y ${B("Pesada")} añade la regla de las criaturas pequeñas. Aquí tienes las ${B(`${PROPERTIES.length} propiedades ampliadas`)} y cómo las automatiza el módulo:`) + `<div class="aa-manual-stats">${howCounts}</div>`)
    + CALLOUT("fa-circle-info", P(`En la ficha todo sale como «propiedad», pero no todo es del arma: van separadas por ${B("de dónde salen")}. Las propiedades de serie son del arma; los materiales, las mejoras de la Forja y los mods se añaden después.`), "is-tip")
    + ORIGIN_SECTIONS.map(([origin, icon, title, note]) => {
      const list = bySection(origin);
      return list.length ? `<h2 id="aa-props-${origin}"><i class="fa-solid ${icon}"></i> ${esc(title)} (${list.length})</h2>` + P(esc(note))
        + T(["Propiedad", "Qué hace", "En el módulo"], list.map(propRow)) : "";
    }).join("")
    + CALLOUT("fa-weight-hanging", P(`${B(loc("SysProp.hvy"))}: ${esc(loc("PropDesc.hvy"))} El ajuste «Armas pesadas y criaturas pequeñas» la apaga; un arma con la marca «versión pequeña» no la sufre.`), "is-tip")
  );

  page("modes", "Modos de ataque",
    CALLOUT("fa-crosshairs", P("Lo que <code>dnd5e</code> no puede adivinar por sí solo (si cargaste 20 pies en línea recta, si vas montado o si lanzas varias armas a la vez) se elige al atacar —tanto en la ficha como desde el Panel de armas— igual que «a una mano» o «a dos manos» en las armas versátiles:"))
    + T(["Modo", "Armas", "Qué cambia"], [
      [B("Con impulso"), "Impulso (Gran hacha, Mandoble, Mazo, Pica, Ultramandoble, Zweihänder)", "El daño usa los dados entre paréntesis."],
      [B("Montado"), "Montada (Lanza de caballería, Martillo de jinete, Sable)", "Un dado de daño más."],
      [B("Ataque de oportunidad"), "Adaptable (Espada corta)", "Ventaja en la tirada de ataque."],
      [B("Bajo el agua"), "Liquidadora (Arpón, Tridente)", "En crítico, un dado de daño más."],
      [B("Lanzar varias (ráfaga)"), "Ráfaga (Kunai, Shuriken)", "Un dado de daño más por cada arma de más que lanzas a la vez."],
      [B("Afianzado"), "Afianzada (Arco de guerra)", "El daño usa los dados entre paréntesis (con la acción adicional de afianzarte, sin moverte)."],
      [B("A dos manos con ki"), "Ki (Bastón del dragón)", "A dos manos y un dado de daño más (gasta el punto de ki en la hoja)."],
      [B("Separada"), "Desmontable (Hacha abanico, Cadena con pinchos)", "El daño usa los dados entre paréntesis, sin alcance; incluye la actividad adicional Mano torpe (separada) para combatir con dos armas (suma el modificador con Lucha con dos armas o Diestra)."],
      [B("Con chatarra"), "Chatarra (Tirachinas, Cañón)", "Con munición improvisada, el daño usa los dados entre paréntesis y el objeto se destruye."],
      [B("Doble carga"), "Doble carga (Ballesta de mano doble)", "Dispara 2 municiones a la vez con −2 al ataque (gasta 2 proyectiles si tiene capacidad)."]
    ])
    + UL([
      `${B("Ágil")}: deja elegir Fuerza o Destreza; si atacas a una mano con Destreza, el módulo usa Fuerza (la regla sólo vale a dos manos).`,
      `${B("Engorrosa")}: siempre Fuerza. ${B("Sutil a una mano")}: lo contrario que Ágil, Destreza a una mano y Fuerza a dos.`,
      `${B("Exigente")}: con menos Fuerza de la que pide (Claymore 15, Kanabō 17, Cimitarra pesada 13), desventaja.`,
      "Los motivos (ventaja por Perforadora, desventaja por Voluminosa, +2 por Sortea escudos…) y los avisos (Pendenciera, Sigilosa, el estampido de la pólvora) salen al pie de la tarjeta de la tirada."
    ]));

  const countCat = (c) => CATALOG.filter(e => e.category === c && !isMagicItem(e)).length;
  const MAGIC = CATALOG.filter(isMagicItem);
  const magicOf = (kinds) => MAGIC.filter(e => kinds.includes(e.kind));
  const magicNote = (what, n) => CALLOUT("fa-wand-magic-sparkles", P(`${B(`${n} ${what}`)} con nombre propio (Forged in Magic, Nybor, The Archer's Armory, munición encantada…) no salen en esta lista: son ${B("objetos mágicos")}, tesoro para dar como recompensa, no equipo de tienda. Están en ${tocLink("magic", "Objetos mágicos")}.`), "is-brand");
  page("weaponsSimp", "Armas: Simples",
    H2("fa-scale-balanced", "Cuál comprar")
    + P("Ninguna arma es peor en todo que otra más barata: cada una tiene algo suyo. En la Tienda, bajo cada arma salen sus ventajas y sus pegas, y al abrirla, lo que ganas y lo que pierdes frente a la mejor que llevas.")
    + UL([
      `${B("Disparar lejos")}: Arco largo o Jabalina (Vuelo certero: sin desventaja a largo alcance).`,
      `${B("Disparar con el enemigo encima")}: Arco corto o Ballesta de mano (A quemarropa).`,
      `${B("Contra armaduras muy duras")}: Ballesta pesada o Gran arco (Perforadora: ventaja contra CA 20 o más).`,
      `${B("Pegar más si te preparas")}: Ballesta ligera (Afianzada: 1d10 si no te mueves) o Dardos (Ráfaga: dos de una vez).`,
      `${B("Derribar")}: Guadaña o Azada (Zancadilla). ${B("Agarrar")}: Cadena con gancho (Enredadora). ${B("Arrastrar")}: Red (Arrastrar).`,
      `${B("Defenderte")}: Tonfa (Defensiva), Sartén de hierro (Desviar) o Jian doble (Parada).`,
      `${B("Romper puertas y muros")}: Hachuela, Mazo de madera o Akanabo (Demoledora).`,
      `${B("Que no te delate el ruido")}: Arco de caza (Cuerda silenciosa).`
    ])
    + CALLOUT("fa-khanda", P(`Armas de uso general para cualquier aventurero, divididas en cuerpo a cuerpo y a distancia.`)
      + `<div class="aa-manual-stats">${STAT("fa-hand-fist", `Cuerpo a cuerpo: ${countCat("simpleM")}`)}${STAT("fa-bullseye", `A distancia: ${countCat("simpleR")}`)}</div>`)
    + magicNote("armas mágicas", magicOf(["weapon"]).length)
    + H2("fa-hand-fist", CAT.simpleM) + weaponTable("simpleM")
    + H2("fa-bullseye", CAT.simpleR) + weaponTable("simpleR")
  );

  page("weaponsMart", "Armas: Marciales",
    CALLOUT("fa-khanda", P(`Armamento estándar de combatientes entrenados, con mayor variedad de alcances, dados de daño y propiedades tácticas.`)
      + `<div class="aa-manual-stats">${STAT("fa-khanda", `Cuerpo a cuerpo: ${countCat("martialM")}`)}${STAT("fa-bullseye", `A distancia: ${countCat("martialR")}`)}</div>`)
    + magicNote("armas mágicas", magicOf(["weapon"]).length)
    + H2("fa-khanda", CAT.martialM) + weaponTable("martialM")
    + H2("fa-bullseye", CAT.martialR) + weaponTable("martialR")
  );

  page("weaponsAdv", "Armas: Avanzadas",
    CALLOUT("fa-gun", P(`Armamento complejo y armas de fuego. ${B("Regla de competencia")}: si eres competente con todas las armas marciales, lo eres también con las avanzadas (y la dote ${B("Artillero")} / Gunner otorga competencia con armas avanzadas a distancia).`)
      + `<div class="aa-manual-stats">${STAT("fa-khanda", `Cuerpo a cuerpo: ${countCat("advancedM")}`)}${STAT("fa-gun", `A distancia (de fuego): ${countCat("advancedR")}`)}</div>`, "is-tip")
    + magicNote("armas mágicas", magicOf(["weapon"]).length)
    + H2("fa-khanda", CAT.advancedM) + weaponTable("advancedM")
    + H2("fa-gun", CAT.advancedR) + weaponTable("advancedR")
  );

  page("weaponsExot", "Armas: Exóticas y Especiales",
    CALLOUT("fa-dragon", P(`Variantes únicas con nombre propio de ${B("Galore")} y ${B("Asinine")}, además de reglas para armas especiales e improvisadas. Piden la competencia ${B("Armas exóticas")} (o marciales si activas el ajuste del mundo).`)
      + `<div class="aa-manual-stats">${STAT("fa-dragon", `Exóticas c/c: ${countCat("exoticM")}`)}${STAT("fa-crosshairs", `Exóticas a distancia: ${countCat("exoticR")}`)}</div>`, "is-brand")
    + magicNote("armas mágicas", magicOf(["weapon"]).length)
    + H2("fa-dragon", CAT.exoticM) + weaponTable("exoticM")
    + H2("fa-crosshairs", CAT.exoticR) + weaponTable("exoticR")
    + CALLOUT("fa-star", P("* Zweihänder: el PDF lo nombra en sus novedades pero no da sus datos; las estadísticas son una propuesta para que las ajustes."))
    + GRID([
      CARD("fa-star", "Armas especiales", UL(SPECIAL.map(id => CATALOG.find(e => e.id === id)).filter(e => e?.kind === "weapon").map(e => `${B(e.es)}: ${RICH(loc(`Special.${e.id}`))}`))),
      CARD("fa-chair", "Armas improvisadas", P("Un objeto que se parece a un arma puede tratarse como ella (una pata de mesa es una clava). Si no se parece a ninguna, hace [[/damage 1d4]] (tipo a elección del DJ). Usar un arma a distancia cuerpo a cuerpo, o arrojar un arma sin la propiedad arrojadiza, también hace [[/damage 1d4]]. Alcance al arrojarla: 20/60.") + P(`En el compendio ${B("Armas")} está el ${B("Arma improvisada")}: ponla en la ficha y, al atacar, una ventana pregunta qué objeto es, su dado (de 1d4 a 1d12), el tipo de daño, si se arroja, si eres competente (marcado con Camorrista de taberna) y las propiedades que te conceda el DJ, que funcionan en ese ataque como en cualquier arma. El DJ recibe en privado lo que elijas. Con «No volver a preguntar» atacas directo; la actividad ${B("Cambiar objeto improvisado")} vuelve a abrir la ventana.`) + P(`${B("Lucha improvisada")} (Improvised Fighting, dote con requisito Fuerza 11): si el personaje la tiene (por su nombre en inglés o español), es competente con todas las improvisadas y puede destrozar una improvisada no mágica para hacer el daño máximo con su dado, una vez por turno. Con ${B("Automated Conditions 5e")} activo, la improvisada lleva un efecto y al tirar el daño (ya impactado, como dice la dote) sale la casilla opcional ${B("Destrozar (daño máximo)")} en la ventana del daño; con Midi-QOL, la ventana del daño tiene que mostrarse para poder marcarla. Sin ese módulo, es el modo de ataque ${B("Destrozar (daño máximo)")}, que se elige al atacar y sólo cuenta si el golpe entra. Si el daño sale con el dado al máximo, el objeto se rompe y la improvisada vuelve a preguntar qué coges la próxima vez.`))
    ])
  );

  page("armor", "Armaduras y escudos",
    CALLOUT("fa-shield-halved", P(`Las ${B(`${armorCount - magicOf(["armor", "shield"]).length} armaduras, ropas y escudos`)} de equipo, con sus bonificadores de CA, límites de Destreza, requisitos de Fuerza, penalizadores de Sigilo y daño de pinchos.`))
    + magicNote("armaduras y escudos mágicos", magicOf(["armor", "shield"]).length)
    + H2("fa-scale-balanced", "Cuál comprar")
    + UL([
      `${B("Actuar primero")}: Cuero (Articulada) o Armadura de asesino (Aligerada).`,
      `${B("Aguantar el calor de Chult")}: Coraza, Coraza de madera, Corteza, Mimbre o Láminas de madera. Son ${B("Transpirables")}: con Expedición por Chult no hacen la salvación por ir acorazado con calor.`,
      `${B("Que no te hundan los críticos")}: Semiplacas, Placas o Armadura de monedas. Son ${B("Endurecidas")}: el primer impacto crítico de cada descanso largo pasa a ser un impacto normal, sin hacer nada.`,
      `${B("Recuperarte mejor")}: Acolchada, Pieles, Cuerda o Cota de anillas. Las ${B("Acolchadas")} devuelven un Dado de Golpe más en cada descanso largo.`,
      `${B("Parar flechas")}: Cuero tachonado (Antibalas), Pavés o Sode (Atrapa-flechas).`,
      `${B("Pasar inadvertido")}: Camisote de mallas (Ocultable), Tejido sombrío (Seda sombría) o Piel de medianoche.`,
      `${B("Trepar y nadar")}: Cuerda, Cueros de claro o Piel mimética para trepar; Mimbre para nadar.`
    ])
    + P("En la Tienda, bajo cada armadura salen sus ventajas y sus pegas, y al abrirla se ve lo que ganas y lo que pierdes frente a la que llevas puesta.")
    + H2("fa-shirt", "Ropa") + armorTable("clothing")
    + H2("fa-shield", "Armaduras ligeras") + armorTable("light")
    + H2("fa-shield-halved", "Armaduras medias") + armorTable("medium")
    + H2("fa-shield", "Armaduras pesadas") + armorTable("heavy")
    + H2("fa-shield-halved", "Escudos") + armorTable("shield")
    + GRID([
      CARD("fa-book-open", "Reglas básicas y Guardia", UL([
        "CA base sin armadura: 10 + Des; Bárbaro: + Con; Monje: + Sab.",
        `${B("Pinchos y escudos")}: con una acción adicional, un ataque cuerpo a cuerpo con los pinchos o el escudo (actividad en el objeto, con Fuerza). Con armadura de pinchos, al empezar cada turno puedes hacer ese daño a quien tengas &Reference[grappled].`,
        `${B("Competencia")}: sin competencia con la armadura, desventaja en pruebas, salvaciones y ataques de Fuerza o Destreza, y no puedes lanzar conjuros. No te pueden desarmar de tu armadura.`,
        `${B("Fuerza y Sigilo")}: si tu Fuerza es menor que la de la tabla, la armadura te quita 10 pies de velocidad (lo lleva dnd5e); &Reference[stealth] aplica desventaja.`,
        `${B("Guardia y Furia del Batallador")}: Defensiva (+1 CA sin escudo torre) y Parada (+1 CA con otra arma sutil a una mano) se gestionan solas con el efecto «Guardia».`
      ])),
      CARD("fa-star", "Piezas y escudos especiales", UL([
        `${B("Escudos")}: sólo cuenta un escudo a la vez. Un personaje que empieza con escudo lleva un Escudo redondo.`,
        ...["plated-chainmail", "spiked-shield", "steel-buckler", "pavise", "aspis"].map(id => `${B(CATALOG.find(e => e.id === id).es)}: ${RICH(loc(`Special.${id}`))}`),
        `${B("Placas de acero")} (compendio Equipo): +1 a la CA sin armadura o con ligera, y sin escudo; también con un efecto del módulo.`
      ]))
    ])
  );

  page("ammo", "Munición y armas de fuego",
    CALLOUT("fa-bullseye", P(`Resumen de las ${B(`${ammoCount - magicOf(["ammo"]).length} municiones`)} de equipo del módulo, sus reglas de recuperación, pólvora mojada, capacidad de cargador, encasquillado y armas de fuego.`))
    + magicNote("municiones mágicas", magicOf(["ammo"]).length)
    + T(["Munición", "Coste", "Peso"], CATALOG.filter(e => e.kind === "ammo" && !isMagicItem(e)).map(e => [`${B(e.es)}<br><small>${esc(e.en)}</small>`, cost(e.cost), lb(e.weight)]))
    + CARD("fa-gun", "Reglas de munición y pólvora", UL([
      "Al final del combate puedes recuperar la mitad de la munición gastada buscando un minuto. Las balas y granadas de pólvora se destruyen al usarse.",
      `${B("Pólvora")}: el estampido se oye a 300 pies (aviso en la tirada). Mojada (lluvia fuerte, sumergida o empapada) no dispara hasta un descanso corto en seco: el módulo la bloquea y la seca sola al descansar. Con ${B("Expedición por Chult")}, cuando llueve fuerte o hay tormenta el DJ recibe la lista de armas de pólvora del grupo con un botón para mojarlas (si iban a cubierto, no lo pulses).`,
      `${B("Dispersión")}: al impactar, actividad «Dispersión» con su plantilla (línea, cono o cuadrado) desde el objetivo: [[/save dex]] contra 8 + competencia + el modificador del daño, [[/damage 2d6]] del tipo del arma.`,
      `${B("Armas de fuego de Galore")} (arcabuz, carabina, mosquete estriado, pistolas de chispa, mosquetón, cañón dracónico) y ballestas de repetición (Chu-ko-nu, ballesta de mano de repetición): ${B("Capacidad")} — disparos cargados; el panel enseña «Cargada 2/3» y vacía no dispara hasta «Recargar» (actividad del arma, en la ficha o en el panel; sustituye a un ataque o una acción). ${B("Fallo")} — con ese número o menos en el d20 falla y se avería, como todas las armas de fuego (página ${B("Armas de fuego")}). Usan ${B("Balas de metal")} (el cañón dracónico, bombonas de fuelle; al dispararlo tira el d20 del fallo). También son de pólvora: se mojan.`,
      `${B("Recarga")} (ballestas y cerbatanas): un disparo por acción. Con Ataque adicional, ese disparo suma un dado del arma y el modificador por cada ataque al que se renuncia; lo pone el módulo. La acción que da Acelerar es de un solo ataque y no suma: en combate, el módulo cuenta como tal el segundo ataque del turno. Con la dote Experto en ballestas se dispara todas las veces y no suma nada.`,
      `${B("Virote de draconita")}: al impactar un objeto, su actividad cura [[/heal 2d4]] a los aliados a 30 pies del objetivo.`,
      `${B("Armas de fuego de Asinine")} (pistolas hidra y armónica, revólveres, lanzagranadas, fusiles, escopeta hidra, lanzallamas, cañón): igual. Usan cartuchos de pólvora, de fusil o de escopeta, granadas de lanzador, balas de cañón, arpones o bombonas de fuelle (el lanzallamas). Las que tienen «Munición especial» admiten la ${B("munición especial")} (página «Asinine»); los fusiles no.`,
      `${B("Regla opcional: armas de fuego comunes")} (ajuste): cuestan 1/100 de su precio (al crearlas desde el compendio) y hacen un dado de daño más en vez de sumar el modificador. Con la dote ${B("Artillero")} (Gunner) eres competente con las armas avanzadas a distancia y, al atacar con un arma a una mano, puedes usar una acción adicional para disparar una pistola de pólvora.`
    ]))
  );

  {
    const RARITY_ICON = { common: "fa-circle", uncommon: "fa-circle-half-stroke", rare: "fa-gem", veryRare: "fa-star", legendary: "fa-crown", artifact: "fa-sun" };
    const base = (e) => e.kind === "weapon" ? (CAT[e.category] ?? "") : e.kind === "shield" ? "Escudo" : e.kind === "armor" ? ({ clothing: "Ropa", light: "Armadura ligera", medium: "Armadura media", heavy: "Armadura pesada" }[e.category] ?? "Armadura") : "Munición";
    const section = (title, icon, list) => list.length ? H2(icon, `${title} (${list.length})`) + MAGIC_RARITIES.map(r => {
      const rows = list.filter(e => magicRarity(e) === r).sort((a, b) => a.es.localeCompare(b.es, "es"));
      return rows.length ? H3(RARITY_ICON[r], `${loc(`Rarity.${r}`)} (${rows.length})`) + T(["Objeto", "Tipo", "Valor", "Efecto"], rows.map(e => [
        `${B(e.es)}<br><small>${esc(e.en)}${tag(e)}${e.attunement ? " · requiere sintonía" : ""}</small>`,
        esc(base(e)), cost(e.cost), RICH(magicItemText(e)) || "—"])) : "";
    }).join("") : "";
    page("magic", "Objetos mágicos (recompensas)",
      CALLOUT("fa-wand-magic-sparkles", P(`Estas ${B(`${MAGIC.length} armas, armaduras, escudos y municiones`)} son ${B("objetos mágicos")} con nombre propio, como los de la Guía del Dungeon Master: se encuentran en tesoros o se dan como ${B("recompensa")}, no se compran en cualquier tienda. Por eso no salen en las listas de armas, armaduras y munición.`)
        + `<div class="aa-manual-stats">${[STAT("fa-khanda", `Armas: ${magicOf(["weapon"]).length}`), STAT("fa-shield-halved", `Armaduras y escudos: ${magicOf(["armor", "shield"]).length}`), STAT("fa-bullseye", `Munición: ${magicOf(["ammo"]).length}`)].join("")}</div>`, "is-brand")
      + CALLOUT("fa-coins", P(`El ${B("valor")} es el de su libro (o el de su rareza): sirve al DJ para repartir tesoro o fijar una recompensa. Un mercader de nivel alto o un arcanista puede tener alguno a la venta si el DJ quiere (según el nivel de la tienda, que limita la rareza). En los compendios están en la carpeta ${B("Objetos mágicos")} de armas, armaduras y munición, por rareza.`), "is-tip")
      + P(`${B("Armas mágicas")}: lo que suman contra cierto tipo de criatura (muertos vivientes, infernales, troles…), al lanzarlas o con un 20 se calcula solo si tienes marcado al objetivo; sin objetivo, la tirada lo avisa. Cuando un golpe permite algo más (un veneno, un destello, una maldición), sale una ${B("tarjeta con un botón")} que usa esa acción contra quien has golpeado. Los efectos sin salvación, como perder velocidad o no poder curarse, se ponen solos.`)
      + P(`${B("Objetos maravillosos")} (anillos, capas, bastones, varitas…): sus resistencias, ventajas y bonificadores valen al equiparlos y sintonizarlos si lo piden; sus conjuros y cargas están entre sus acciones. Lo que da ventaja solo en ciertas situaciones («al trepar», «en el mar») aparece como aviso en esa tirada. Los que cambian un rasgo de clase o dependen de la historia siguen en la ficha para que los lleve el DJ.`)
      + section("Armas mágicas", "fa-khanda", magicOf(["weapon"]))
      + P(`${B("Reacciones con Midi-QOL")}: cada una se ofrece sola y solo cuando toca (Parada, si te aciertan cuerpo a cuerpo; Dlarun, si te dan con fuego). Las que dependen de otro, como proteger a un aliado o golpear a quien entra en tu alcance, se usan desde el HUD o la ficha.`)
      + P(`${B("Armaduras y escudos mágicos")}: sus resistencias y ventajas se aplican solas al llevarlos puestos (y sintonizados, si lo piden). Sus conjuros, reacciones y cargas están entre las acciones del objeto. Lo que depende de decidir en la mesa, como reflejar un ataque o elegir la característica de una maldición, se usa desde su acción y lo resuelve el DJ con el texto de la ficha.`)
      + section("Armaduras y escudos mágicos", "fa-shield-halved", magicOf(["armor", "shield"]))
      + P(`${B("Munición mágica")}: su daño y sus efectos al impactar se aplican al elegirla en la ventana de ataque. Dos ${B("Perseguidoras")} contra el mismo objetivo dan ventaja a la segunda.`)
      + section("Munición mágica", "fa-bullseye", magicOf(["ammo"]))
    );
  }

  page("galore", "Galore: exóticas, monje, asta y equipo",
    CALLOUT("fa-dragon", P(`De ${B("Armour, Items, and Weapons Galore")} vienen 60 armas, 4 armaduras, 3 escudos, 2 municiones y el equipo de aventura, pasados sobre la base de Expanded: sus propiedades son de Expanded y las 16 nuevas de Galore (página «Propiedades»). Cada objeto dice en la descripción su nombre original y el libro.`))
    + GRID([
      CARD("fa-dragon", "Armas exóticas", P(`Galore repite armas que ya trae Expanded (katana, jopesh, espada bastarda, arco compuesto…). En vez de duplicarlas, entran como ${B("Armas exóticas")}: variantes únicas con nombre propio (Espada ropera, Uchigatana, Sapara, Arco de guerra, Chu-ko-nu, Mosquetón…) y las propiedades de Galore. Piden su propia competencia, «Armas exóticas», que se marca en los rasgos del personaje; con el ajuste del mundo ${B("Competencia con armas exóticas")} pueden contar como marciales.`)),
      CARD("fa-sliders", "Ajustes del módulo", adjustList("galore") + P("Cada uno lo dice su descripción («Ajuste del módulo: …»)."))
    ])
    + H2("fa-gears", "Lo que hace el módulo solo") + UL([
      `${B("Arma de monje")}: el monje es competente con ella, elige Fuerza o Destreza y, si su dado de ${B("Artes marciales")} es mayor que el del arma, lo usa.`,
      `${B("Asta")}: con la dote ${B("Maestro de armas de asta")}, el golpe con el otro extremo ([[/damage 1d4 bludgeoning]], acción adicional) sale como actividad y en el panel. También en la Guja, la Alabarda, el Bastón y la Lanza corta de Expanded.`,
      `${B("Doble")}, ${B("Trampa")}, ${B("Bloqueo")}, ${B("Volteo")}: actividades del arma. Bloquear pone +bonificador por competencia a la CA hasta el siguiente ataque (con DAE) o el inicio de tu turno.`,
      `${B("Afianzado")}, ${B("Ráfaga")}, ${B("Ki")} y ${B("Separada")}: modos de ataque (página «Modos de ataque»).`,
      `${B("Obra maestra")}: en la Forja; los dados del arma repiten los 1.`
    ])
    + H2("fa-suitcase", "Equipo, bombas y pociones") + T(["Objeto", "Precio propuesto", "Qué hace"], GEAR.filter(g => !g.book && g.kind !== "loot").map(g => [`${B(g.es)}<br><small>${esc(g.en)}</small>`, `${g.cost} po`, RICH(loc(`Gear.${g.id}`))]))
    + P("Galore deja el precio y la rareza al DJ: los de la tabla son una propuesta. Las bombas y trampas traen su salvación, su plantilla y su segunda actividad (las llamas que quedan, el daño necrótico, la curación del limpiador)."));

  // Los libros sin página propia con sus objetos: un índice (la ficha entera está en el compendio).
  const GEAR_BOOKS = ["", "armoryGear", "merchant", "monsterHunter", "mrhexx", "clockwork", "packs", "oriental", "armorer", "martialUpgrades", "gunpowderCodex", "fazBindlestick", "tomeOfHeroes", "amethystDragon"];
  const gearIndex = GEAR_BOOKS.map(book => [book, GEAR.filter(g => (book ? g.book === book : !g.book && g.kind === "loot"))]).filter(([, list]) => list.length);
  page("gearIndex", "Equipo y materiales por libro",
    CALLOUT("fa-suitcase", P(`Índice de ${B(`${gearIndex.reduce((n, [, l]) => n + l.length, 0)} objetos`)} que no tienen página propia: herramientas, bombas, venenos, aceites, minerales y materiales de forja. Aquí va lo justo para encontrarlos; la ficha entera, con sus actividades, está en los compendios ${B("Equipo")} y ${B("Materiales y runas")}.`))
    + gearIndex.map(([book, list]) => H2(book ? "fa-book" : "fa-hammer", `${book ? BOOK[book] ?? GEAR_BOOK_NAMES[book] ?? book : "Forja: lingotes, maderas y kits de mejora"} (${list.length})`)
      + T(["Objeto", "Precio", "Resumen"], [...list].sort((a, b) => a.es.localeCompare(b.es, "es")).map(g => [`${B(g.es)}<br><small>${esc(g.en)}</small>`, `${Number(g.cost).toLocaleString("es-ES")} po`, esc(lead(descOf(g.id)))]))).join("")
  );

  const asinine = CATALOG.filter(e => e.book === "asinine");
  page("asinine", "Asinine: armas de fuego, palabras clave y munición especial",
    CALLOUT("fa-gun", P(`De ${B("The Asinine Armory")} vienen ${asinine.filter(e => e.kind === "weapon").length} armas y ${asinine.filter(e => e.kind === "ammo").length} municiones, pasadas sobre la base de Expanded igual que las de Galore: sus palabras clave son ${PROPERTIES.filter(p => p.book === "asinine").length} propiedades nuevas (página «Propiedades») y reutiliza las que ya había (Fallo, Capacidad y Recarga, Arma de monje, Bloqueo, Trampa, Doble, Oculta, Guante). Cada objeto dice en la descripción su nombre original y el libro.`))
    + CARD("fa-dragon", "Armas exóticas", P(`Las que ya estaban en Expanded o en Galore entran como ${B("Armas exóticas")} con nombre propio: ${asinine.filter(e => e.category?.startsWith("exotic")).map(e => `${B(e.es)}${e.original ? ` (${esc(e.original)})` : ""}`).join(", ")}.`))
    + H2("fa-gears", "Lo que hace el módulo solo") + UL([
      `${B("A medida")}: el arma sale con un tipo de daño; la actividad ${B("Reconfigurar")} (descanso largo, [[/tool smith]]) pregunta contundente, perforante o cortante y lo cambia.`,
      `${B("Acorralar")}: actividad (acción adicional) con el objetivo marcado, Mediano o más pequeño: tira tu [[/check ath]] y sale la tarjeta enfrentada para que el objetivo tire [[/check acr]] o [[/check ath]].`,
      `${B("Sujeta")}: mientras la llevas equipada, un efecto del módulo te da desventaja en &Reference[slt]; si intentan desarmarte, la tarjeta recuerda que no te la pueden quitar.`,
      `${B("Escudo")} (n): +n a la CA con el arma equipada, con un efecto del módulo (no si llevas un escudo de verdad; con varias, cuenta la mayor).`,
      `${B("Explosiva")}, ${B("Gancho")}, ${B("Elevar")} y ${B("Retorno")}: actividades del arma — [[/save dex]] con plantilla de 5 pies y [[/damage 1d8 fire]]; prueba de [[/check acr]] o [[/check ath]] contra 8 + competencia + Fuerza; [[/save str]] que deja &Reference[grappled]; y el daño del arma otra vez al volver.`,
      `${B("Chatarra")}: modo de ataque ${B("Con chatarra")} con los dados del paréntesis. ${B("Retroceso")}: aviso en la tirada con los pies que te desplazas.`,
      `${B("Armas de fuego")} (${asinine.filter(e => e.props.has("aaMisfire")).map(e => esc(e.es)).join(", ")}): como las de Galore: Capacidad, Recarga, Fallo y averías.`,
      `${B("Munición viva")}: actividad «Cargar con una criatura» con el objetivo marcado (Mediano o más pequeño, a 5 pies). Pregunta si quiere; si no, sale la tarjeta enfrentada y, en su turno, otra para que intente salir. El siguiente disparo no gasta bala y saca la tarjeta del aterrizaje: daño y [[/check ath]] o [[/check acr]] CD 10.`,
      `${B("Subacuática")}: va en la descripción (el DJ decide).`
    ])
    + H2("fa-bullseye", "Munición especial") + P(`Las armas con ${B("Munición especial")} hacen el daño del tipo de la munición cargada. Se hace en la ${B("Forja")} sobre un montón de la munición que usan esas armas (${ROUND_AMMO.map(k => esc(loc(`Folder.municion.${k}`)).toLowerCase()).join(", ")}): eliges el tipo y cuántas piezas; se paga por caja empezada y, si conviertes parte del montón, se separa. Al tirar el daño con esa munición, el tipo cambia solo y lo dice la tarjeta. Las marcadas «No» no valen para el lanzallamas: con ellas hace su daño de fuego de siempre.`)
    + T(["Munición", "Daño", "Precio", "Lanzallamas"], ROUNDS.map(r => [B(cap(loc("Rounds.Name", { name: "", round: loc(`Round.${r.key}`) }).replace(/^\s*\(|\)\s*$/g, ""))), esc(loc(`DamageType.${r.type}`)), `+${r.cost} po por caja de ${r.box}`, r.flame ? "Sí" : "No"]))
    + H2("fa-sliders", "Ajustes del módulo") + P("El libro es muy desigual (nudilleras simples de 2d6, espada ligera de 1d12). Lo que rompe la escala del manual y de Expanded se ajusta y lo dice su descripción («Ajuste del módulo: …»); las armas de fuego quedan como el libro (su precio, la carga y el fallo son el contrapeso).") + adjustList("asinine")
    + P(`Fuera del módulo: la dote ${B("Firearm Proficiency")} y la subclase de explorador ${B("Linebreaker")}, que no son armas.`));

  const armoury = CATALOG.filter(e => e.source === "Armoury");
  page("armoury", "Expanded Armoury: armas, armaduras y propiedades",
    CALLOUT("fa-shield-halved", P(`De ${B("Expanded Armoury")} vienen ${B(`${armoury.filter(e => e.kind === "weapon").length} armas`)} adaptadas (incluyendo variantes únicas y exóticas/avanzadas) y ${B(`${armoury.filter(e => e.kind === "armor").length} armaduras especiales`)}, junto con ${B(`${PROPERTIES.filter(p => p.book === "armoury").length} propiedades nuevas`)} y sus mejoras de forja.`))
    + GRID([
      CARD("fa-gears", "Propiedades de armadura automatizadas", UL([
        `${B("Equilibrada")}: usa Destreza en ataque y daño cuerpo a cuerpo si |FUE − DES| ≤ 4 (incluso con armas estándar).`,
        `${B("Liberación rápida")}: añade una actividad para desequipar la armadura en 1 acción.`,
        `${B("Decorada")}: convierte la armadura en canalizador mágico (<code>foc</code>).`,
        `${B("Palas curvas")}: +1/+3 adicional a la CA en &Reference[Half Cover] / &Reference[Three-Quarters Cover].`,
        `${B("Reforzada / Aligerada / Enchapada / Eslabonada / Encuerada / Arraigada")}: efectos de CA, iniciativa, resistencias y salvaciones gestionados en tiempo real.`
      ])),
      CARD("fa-eye-slash", "Avisos y habilidades en tirada", UL([
        `${B("Sigilosa")}: avisa al fallar por ≤ 5 para ocultar tu ataque.`,
        `${B("Arnés de escalada")}: aviso automático en tiradas de [[/check ath]] al trepar.`,
        `${B("Con bolsillos")}: aviso automático en tiradas de [[/check slt]].`,
        `${B("Transpirable y Aislada")}: aviso en salvaciones de [[/save con]] frente a calor o frío extremo.`
      ]))
    ])
  );

  page("armorer", "The Complete Armorer's Handbook y Piedras rúnicas",
    CALLOUT("fa-scroll", P(`De ${B("The Complete Armorer's Handbook")} llegan dos escudos nuevos (${B("Escudo cometa")} y ${B("Escudo muralla")}), las ${B("Herramientas de herrero rúnico")}, ${B("5 materiales especiales")}, ${B("12 mejoras de Forja")} y el sistema completo de ${B(`${RUNESTONES.length} Piedras rúnicas`)}.`), "is-magic")
    + GRID([
      CARD("fa-gem", "Engarce y extracción", UL([
        `Graba primero la mejora ${B("Rúnico")} (400 po, 5 días) en la pestaña ${B("Mejoras")} de La Forja.`,
        `Abre ${B("Runas")} para engarzar hasta ${B("1 piedra rúnica")} (requiere sintonización).`,
        `Puedes extraer la piedra en cualquier momento desde La Forja y usar sus cargas directamente desde el ${B("Panel de armas")}.`
      ])),
      CARD("fa-bolt", "Automatización y materiales", UL([
        `${B("Materiales")}: Madera oscura, Cristal profundo (canalizador), Piel de dragón, Maderaférrea y Seda sombría (ventaja en &Reference[stealth] en penumbra/oscuridad vía AC5e).`,
        `${B("Runas activas y reactivas")}: <em>Bastión</em>, <em>Fénix</em>, <em>Sacudetierras</em>, <em>Azote de magos</em>, <em>Mago de guerra</em>, <em>Atrapaalmas</em>, <em>Superconductor</em>, <em>Arma sangrienta</em>, <em>Caos</em>, <em>Muerte</em>, <em>Serpiente</em>, <em>Sobreescudo</em> y <em>Retribución</em> crean actividades automáticas con sus cargas y salvaciones.`,
        `${B("Runas de combate y Bane")}: <em>Matadragones</em>, <em>Matagigantes</em>, <em>Matalobos</em> y <em>Tempestad</em> automatizan su daño adicional y se sincronizan automáticamente con ${B("bane-weapons-5e")} y Midi-QOL.`
      ]))
    ])
    + H2("fa-gem", `Catálogo completo de Piedras rúnicas (${RUNESTONES.length})`)
    + T(["Piedra rúnica", "Ranura", "Rareza y Coste", "Efecto"], RUNESTONES.map(r => [
      `${B(r.es)}<br><small>${esc(r.en)}</small>`,
      esc(r.slot === "weapon" ? "Arma" : r.slot === "armor" ? "Armadura" : r.slot === "shield" ? "Escudo" : "Armadura / Escudo"),
      `${esc(loc(`Rarity.${r.rarity}`) || r.rarity)} · ${r.cost.toLocaleString("es-ES")} po`,
      RICH(loc(`Rune.Desc.${r.key}`))
    ]))
  );

  page("oriental", "Oriental Campaigns: armas orientales, tamahagane y equipo",
    CALLOUT("fa-fan", P(`De ${B("Arms and Equipment Guide for Oriental Campaigns")} llegan armas tradicionales y exóticas orientales (katana, wakizashi, naginata, kusari-gama, tetsubo, shuriken…), propiedades combinadas y el acero ${B("Tamahagane")}.`))
    + CARD("fa-hammer", "Forja y acero oriental", UL([
      `${B("Tamahagane")}: material especial en La Forja para armas cortantes y perforantes (+400 po) que amplía el rango de crítico a 19–20.`,
      `${B("Modificaciones ocultas")}: ${B("Cuchilla oculta")}, ${B("Lanza oculta")} y ${B("Compartimento secreto")} aplicables desde la pestaña ${B("Mejoras")} de La Forja con sus propias actividades en la ficha.`
    ]))
    + H2("fa-khanda", "Armas y equipo de Oriental Campaigns")
    + T(["Arma", "Daño", "Coste", "Propiedades"], CATALOG.filter(e => e.book === "oriental").map(e => [
      `${B(e.es)}<br><small>${esc(e.en)}</small>`,
      dmgEnrich(e.damage),
      cost(e.cost ?? {}),
      esc(propText(e)) || "—"
    ]))
  );

  page("archers", "The Archer's Armory: arcos, munición especial y runas",
    CALLOUT("fa-bullseye", P(`De ${B("The Archer's Armory")} se integran arcos y ballestas especializados (como el ${B("Arco boomerang")} o la ${B("Ballesta de mano balista")}), decenas de flechas y virotes especiales automatizados y la tabla aleatoria ${B("AA · Munición especial")} (54 resultados).`), "is-tip")
    + CARD("fa-bullseye", "Mejoras, runas y efectos de arquería", UL([
      `${B("Mejoras y runas")}: ${B("Cuerda silenciosa")} y ${B("Palas curvas")} en ${B("Mejoras")}, más las runas ${B("Voltaica")} (+[[/damage 1d4 lightning]]) y ${B("Buscadora")} (+1 ataque y crítico 19-20) en ${B("Encantamientos")}.`,
      `${B("Flechas especiales")}: <em>Beso de ghast</em>, <em>Colmillo de veneno</em>, <em>Supresoras</em>, <em>Cegadoras</em>, <em>Humo</em>, <em>Cobardía</em> y <em>Explosivas</em> con sus salvaciones y efectos.`,
      `${B("Automatización")}: dispersión en cono de 15 pies (${B("Dispersión")}), ${B("Demolición")} y daño adicional contra dragones ([[/damage 2d10 piercing]] en la ballesta matadragones).`
    ]))
    + H2("fa-bullseye", "Catálogo de The Archer's Armory")
    + T(["Objeto", "Tipo", "Daño / Coste", "Propiedades"], CATALOG.filter(e => e.book === "archersArmory").map(e => [
      `${B(e.es)}<br><small>${esc(e.en)}</small>`,
      e.kind === "ammo" ? "Munición" : "Arma",
      `${e.damage ? dmgEnrich(e.damage) : "—"} · ${cost(e.cost ?? {})}`,
      esc(propText(e)) || "—"
    ]))
  );

  page("ghesh", "Ghesh's Guide to Making Things: azurita, forja y bombas",
    CALLOUT("fa-hammer", P(`De ${B("Ghesh's Guide to Making Things")} llegan el material ${B("Azurita")}, ${B("69 modificaciones permanentes")} de Forja con sus kits en ${B("Materiales y runas")} y ${B("20 bombas y granadas")} con su tabla aleatoria ${B("AA · Bombas y granadas (Ghesh)")}.`))
    + GRID([
      CARD("fa-gem", "Azurita y mejoras escalables", UL([
        `${B("Azurita (3.000 po)")}: en armaduras otorga ventaja en salvaciones contra conjuros (AC5e); en armas penetra <em>Armadura de mago</em> y <em>Escudo</em>.`,
        `${B("Rangos y selectores")}: mejoras escalables (${B("Ágil")}, ${B("Escudada")}, ${B("Tejida con mithral")}, ${B("Precisa")}, ${B("Vengativa")}, ${B("Mejorada")}, ${B("Filo elemental")}, ${B("Afinidad elemental")}, ${B("Detectora")}, ${B("Escudo protector")}) y selectores de habilidad, daño o criatura.`
      ])),
      CARD("fa-bomb", "Bombas y granadas", UL([
        `${B("CD de granadero")}: calculada automáticamente como <code>8 + competencia + máx(INT, SAB)</code>.`,
        `${B("Plantillas y estados")}: área de efecto, daño simultáneo (como la <em>Mina de tropiezo</em>) y aplicación directa de estados.`
      ]))
    ])
    + H2("fa-bomb", `Bombas y granadas de Ghesh (${GHESH_BOMBS.length})`)
    + T(["Bomba / Granada", "Rareza y Coste", "Alcance", "Efecto"], GHESH_BOMBS.map(b => [
      `${B(b.es)}<br><small>${esc(b.en)}</small>`,
      `${esc(loc(`Rarity.${b.rarity ?? "common"}`))} · ${b.cost} po`,
      b.use?.range ? `${b.use.range} pies` : "—",
      RICH(loc(`Gear.${b.id}`))
    ]))
  );

  page("enchantedAmmo", "Munición encantada 101 y Casillero legendario",
    CALLOUT("fa-wand-magic-sparkles", P(`De ${B("Thieves' Cant Games")} se integran ${B("Enchanted Ammunition: 101 Alchemical Arrows and Booming Bolts")} (114 variantes) y ${B("The Legendary Locker")} (24 municiones legendarias), junto con las tablas ${B("AA · Munición encantada 101")} y ${B("AA · El casillero legendario")}.`), "is-magic")
    + GRID([
      CARD("fa-tags", "Propiedades de munición", UL([
        `${B("Alquímica")}: fabricable sin lanzador de conjuros.`,
        `${B("Pesada")}: −20 % al alcance normal y largo.`,
        `${B("Impacto")}: detona también contra terreno a CA 10.`,
        `${B("Desequilibrada")}: −2 a la tirada de ataque.`
      ])),
      CARD("fa-bolt", "Automatización en combate", UL([
        `Bonificadores mágicos (+1/+2/+3) y sustitución de daño base (<em>Bulbo ácido</em>, <em>Pólvora negra</em>, <em>Auxilio</em>, <em>Niebla sanadora</em>).`,
        `Paso de dado (<em>Espina de druida</em>), crítico 19–20 (<em>Hemorragia</em>), ventaja contra armadura metálica (<em>Descarga</em>) y daño adicional por tipo de criatura.`
      ]))
    ])
    + H2("fa-star", "Munición de The Legendary Locker (24 legendarias)")
    + T(["Munición legendaria", "Rareza y Coste", "Regla"], CATALOG.filter(e => e.book === "legendaryLocker").map(e => [
      `${B(e.es)}<br><small>${esc(e.en)}</small>`,
      `${esc(loc(`Rarity.${e.rarity ?? "legendary"}`))} · ${cost(e.cost ?? {})}`,
      RICH(descOf(e.id, propText(e) || "—"))
    ]))
  );

  const OIL_TARGET_EXTRA = {
    shapechanger: "cambiaformas",
    incorporeal: "criaturas incorpóreas",
    wolf: "lobos y licántropos",
    spellcaster: "lanzadores de conjuros"
  };
  const oilTarget = (c) => {
    if (!c) return "Genérico";
    const s = OIL_TARGET_EXTRA[c] ?? loc(`Creature.${c}`);
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const baseOils = WEAPON_OILS.filter(o => o.tier === 1);
  page("oils", "Aceites de arma (Monster Hunter)",
    CALLOUT("fa-flask", P(`De ${B("Monster Hunter's Weapon Oils")} (Jani Hietikko) llegan ${B(`${WEAPON_OILS.length} aceites de arma`)} (${B(`${baseOils.length} tipos`)} en 3 grados: ${B("Base 50 po")} · ${B("Mejorado 200 po")} · ${B("Perfeccionado 800 po")}), guardados en el compendio ${B("Equipo")} → ${B("Aceites de arma (Monster Hunter)")} y en la tabla aleatoria ${B("AA · Aceites de arma (Monster Hunter)")}.`), "is-tip")
    + UL([
      `${B("Aplicación")}: 1 minuto sobre 1 arma cortante o perforante (o hasta 5 municiones cortantes/perforantes). Dura ${B("1 hora")}, hace que el arma cuente como ${B("mágica")} y sólo puede haber ${B("1 aceite activo a la vez")} por arma. Al usar el objeto en Foundry, se abre el selector de arma y el motor aplica automáticamente sus bonificadores al ataque, crítico y daño.`,
      `${B("Fabricación y recolección")}: en un descanso corto (1 aceite) o largo (varios) con [[/tool alchemist]], [[/tool herbalism]] o [[/tool poisoner]], usando ${B("1 pieza de monstruo")} (VD 2+ Base, 6+ Mejorado, 12+ Perfeccionado) + ${B("1 material recolectado")} (CD 10/15/20, valor 10/25/50 po). Coste de fabricación: ${B("25 po")} (Base), ${B("100 po")} (Mejorado) o ${B("400 po")} (Perfeccionado; requiere pericia o CD 20).`,
      `${B("Preparaciones especiales")}: ${B("Aceite condensado")} (dura 10 min, CD +4), ${B("Aceite de enjambre")} (Núcleo de cieno; ignora resistencia a cortante/perforante de enjambres) y ${B("Aceite látigo")} (Esencia de elemental de agua; ataques especiales a 15 pies aplicando sólo el daño y efecto del aceite).`
    ])
    + T(["Aceite", "Objetivo", "Efecto (Base / Mejorado / Perfeccionado)"], baseOils.map(b => {
      const imp = WEAPON_OILS.find(o => o.baseKey === b.baseKey && o.tier === 2);
      const perf = WEAPON_OILS.find(o => o.baseKey === b.baseKey && o.tier === 3);
      return [
        `${B(b.es)}<br><small>${esc(b.en)}</small>`,
        esc(oilTarget(b.creature)),
        `<strong>Base</strong>${RICH(b.esDesc)}<strong>Mejorado</strong>${RICH(imp.esDesc)}<strong>Perfeccionado</strong>${RICH(perf.esDesc)}`
      ];
    }))
  );


  const styleLabel = (s) => ({ beer: "Cerveza", cider: "Sidra", wine: "Vino", champagne: "Champán", liquor: "Licor" }[s] ?? "Mágico");
  const riskLabel = (r) => ({ negligible: "Insignificante", low: "Bajo", medium: "Medio", high: "Alto", extreme: "Extremo", vicious: "Atroz" }[r] ?? r);

  page("alcoholDrugs", "Alcohol & Drugs",
    CALLOUT("fa-wine-glass", P(`${B("Alcohol & Drugs (Daniel Chivers / Laws of Chaos)")}: sistema completo de niveles de intoxicación (1–10), adicción, 59 bebidas alcohólicas y licores mágicos, y 25 drogas naturales o maravillosas integradas en La Taberna, Alquimistas, Botín y compendios.`)
      + `<div class="aa-manual-stats">${[
          STAT("fa-beer-mug-empty", `${AD_ALCOHOL.length} bebidas alcohólicas`),
          STAT("fa-pills", `${AD_DRUGS.length} drogas y sustancias`),
          STAT("fa-triangle-exclamation", `${INTOXICATION_LEVELS.length} niveles de intoxicación`),
          STAT("fa-heart-crack", `${Object.keys(ADDICTION_RISKS).length} grados de adicción`)
        ].join("")}</div>`)
    + H2("fa-triangle-exclamation", "Niveles de Intoxicación (acumulativos)")
    + P("La resistencia al veneno otorga ventaja en salvaciones de Intoxicación; la inmunidad al veneno vuelve inmune a la embriaguez alcohólica. Al consumir bebidas o drogas se publica una tarjeta con tirada <code>[[/save]]</code>, botones para ajustar Intoxicación y botones para registrar/superar Adicciones (con recordatorio automático en descansos largos). Se recupera 1 nivel tras cada descanso corto y todos al completar un descanso largo.")
    + T(["Nivel", "Penalización acumulada"], INTOXICATION_LEVELS.map(l => [B(String(l.level)), `${esc(l.es)} <small>(${esc(l.en)})</small>`]))
    + H2("fa-heart-crack", "Tabla de Riesgo de Adicción")
    + T(["Riesgo", "Salvación CON", "Saciedad", "Penalización por abstinencia"], Object.entries(ADDICTION_RISKS).map(([k, v]) => [
        B(riskLabel(k)),
        `[[/save con ${v.dc}]]`,
        `${v.satiationDays} días`,
        esc(v.esPenalty)
      ]))
    + H2("fa-beer-mug-empty", `Bebidas alcohólicas y brebajes mágicos (${AD_ALCOHOL.length})`)
    + T(["Bebida", "Tipo · Coste", "Salvación", "Descripción"], AD_ALCOHOL.map(a => [
        `${B(a.es)}<br><small>${esc(a.en)}</small>`,
        `${styleLabel(a.alcoholStyle)} · ${a.cost} po`,
        `[[/save con ${a.dc}]]`,
        RICH(a.esDesc)
      ]))
    + H2("fa-pills", `Drogas naturales y maravillosas (${AD_DRUGS.length})`)
    + T(["Droga", "Rareza · Coste", "Salvación / Adicción", "Efectos y sobredosis"], AD_DRUGS.map(d => [
        `${B(d.es)}<br><small>${esc(d.en)}</small>`,
        `${esc(loc(`Rarity.${d.rarity ?? "common"}`))} · ${d.cost} po`,
        `[[/save ${d.saveAbility} ${d.dc}]] · ${riskLabel(d.addiction)} (+${d.intoxLevel} intox.)`,
        RICH(d.esDesc)
      ]))
  );

  page("goblinArtillery", "Arsenal Goblin y Arcane Artillery",
    CALLOUT("fa-gun", P(`Dos suplementos dedicados a la pólvora y al caos: ${B("20 armas goblin")} de ${B("Goblin Arsenal")} y ${B("30 armas de fuego, 6 municiones, 18 conjuros balísticos y 23 accesorios")} de ${B("Arcane Artillery: Grit N' Glory Edition")}.`))
    + GRID([
      CARD("fa-skull-crossbones", "Arsenal Goblin", P(`Armas diseñadas específicamente para manos goblin (${B("Ajuste goblin")}: cualquier criatura no goblin ataca con desventaja), incluyendo la ${B("Escopeta chatarra goblin")} ([[/damage 2d8 piercing]], explota al sacar 1 natural), la ${B("Red cazarratas")} (apresa) y la ${B("Bomba pegajosa")} (salvación de Destreza CD 12 o apresado; se suelta con Atletismo CD 12).`)),
      CARD("fa-bullseye", "Reglas de Arcane Artillery", UL([
        `${B("Apuntar")} (acción adicional): +1 al siguiente disparo, +2 si apuntas otra vez; se pierde al moverte, al hacer otra acción o al disparar. No con dos armas ligeras.`,
        `${B("Ráfaga")}: en línea, hasta 3 tiradas (las siguientes con desventaja), o a un objetivo con desventaja y ⌈1d6/2⌉ tiradas de daño; dos ataques por ronda. ${B("Automática")}: salva de hasta 6, o a un objetivo con 1d6 tiradas de daño y el modificador dos veces; un ataque por ronda.`,
        `${B("Multidisparo")}: −1 acumulado por disparo tras el primero. ${B("Destrozadora")}: −1 CA a la armadura hasta que se repare (se rompe a −3/−5/−8). ${B("Culatazo")}: salvación de CON o derribado.`,
        `${B("Cerrojo")}: accionarlo tras cada disparo cuesta la acción adicional, salvo con Cerrojo recto. La palanca y la corredera se accionan solas. ${B("Carga lenta")}: una bala por recarga.`
      ])),
      CARD("fa-crosshairs", "Accesorios de Arcane Artillery (La Forja)", UL([
        `${B("Miras y rieles")}: Riel de accesorios (100 po; los accesorios lo necesitan), Mira de punto luminoso (+1 al apuntar y ventaja en alcance normal, 450 po), Mira telescópica (+1 al apuntar y hay que apuntar, 500 po), Mira de largo alcance (+2 al apuntar, Pesada, 700 po), Culata (+1 al apuntar, 250 po) y Empuñadura de pistola (+1 al apuntar, 250 po).`,
        `${B("Cañón y mecanismos")}: Bípode, Empuñaduras, Freno de boca (+2 daño), Cañón estriado (+30/+10 pies), Cañón pesado/ligero, Choke cerrado/abierto, Cargador ampliado (máx. ×3), Cerrojo recto, Compensador de retroceso, Ráfaga/Automático y Armazón ligero.`,
        `${B("Acoples bajo cañón")}: Escopeta acoplada (línea 15 pies, 1d8, 800 po) y Lanzallamas acoplado (cono 15 pies, [[/damage 6d6 fire]] 1/DL, 900 po).`
      ]))
    ])
    + H2("fa-gun", `Armas de fuego de Arcane Artillery (${CATALOG.filter(e => e.book === "arcaneArtillery" && e.kind === "weapon").length})`)
    + T(["Arma de fuego", "Daño", "Alcance", "Coste", "Propiedades"], CATALOG.filter(e => e.book === "arcaneArtillery" && e.kind === "weapon").map(w => [
      `${B(w.es)}<br><small>${esc(w.en)}</small>`,
      dmgEnrich(w.damage),
      w.range?.value ? `${w.range.value}/${w.range.long ?? w.range.value} pies` : "—",
      cost(w.cost ?? {}),
      esc(propText(w)) || "—"
    ]))
    + H2("fa-wand-magic-sparkles", `Conjuros balísticos de Arcane Artillery (${AA_SPELLS.length})`)
    + T(["Conjuro", "Nivel", "Alcance", "Efecto"], AA_SPELLS.map(s => [
      `${B(s.es)}<br><small>${esc(s.en)}</small>`,
      s.level === 0 ? "Truco" : `Nv. ${s.level}`,
      rangeText(s.range),
      RICH(s.descEs || s.descEn)
    ]))
    + H2("fa-skull-crossbones", "Armas del Arsenal Goblin")
    + T(["Arma goblin", "Daño", "Coste", "Propiedades"], CATALOG.filter(e => e.book === "goblinArsenal").map(w => [
      `${B(w.es)}<br><small>${esc(w.en)}</small>`,
      dmgEnrich(w.damage),
      cost(w.cost ?? {}),
      esc(propText(w)) || "—"
    ]))
  );

  const guns = CATALOG.filter(e => e.kind === "weapon" && isFirearm(e) && !isMagicItem(e)).map(applyTacticalRebalance);
  const gunShots = (w) => Number(w.values?.aaLLReload ?? w.values?.aaCapacity ?? w.values?.aaReload ?? w.values?.aaLongLoad ?? w.values?.aaMagazine) || (w.props.has("aaRepeater") ? 6 : 1);
  const gunRow = (w) => [`${B(w.es)}<br><small>${esc(w.en)}</small>`, dmgEnrich(w.damage), String(gunShots(w)), w.range?.value ? `${w.range.value}/${w.range.long ?? w.range.value} pies` : "—", cost(w.cost ?? {}), esc(propText(w)) || "—"];
  const GUN_HEAD = ["Arma", "Daño", "Tiros", "Alcance", "Coste", "Propiedades"], byPrice = (a, b) => (a.cost?.value ?? 0) - (b.cost?.value ?? 0);
  page("firearms", "Armas de fuego: guía y Talleres de Gond",
    CALLOUT("fa-gun", P(`Una regla para las de todos los libros: pegan más que un arco o una ballesta, y a cambio cuestan dinero, hacen ruido, se mojan y hay que recargarlas y cuidarlas. El precio sube con lo que hace cada una, no con el libro del que sale.`)
      + UL([
        `${B("De un tiro")}: recargar cuesta una acción o uno de tus ataques, así que ese disparo pega como dos (pistola 2d6 a 2d10; mosquete 2d10 a 3d10).`,
        `${B("De tambor, palanca o cargador")}: disparas con todos tus ataques. A una mano, 2d6 o 2d8; a dos, lo mismo con más alcance. La palanca y la corredera se accionan solas.`,
        `${B("De cerrojo")}: accionarlo gasta la acción adicional. Un disparo por turno, de 3d8 a 4d10.`,
        `${B("Perdigones")}: poco alcance y salpican a quien esté al lado.`,
        `${B("Fiabilidad")}: baja un punto cada seis balas recargadas, o en cada recarga si el cargador es de seis o más. Con 2 o menos hay desventaja; una hora con kit de armero y aceite la devuelve al máximo.`
      ]))
    + H2("fa-explosion", "Fallos y averías")
    + P(`Todas las armas de fuego fallan alguna vez, también las mágicas. Si el d20 del ataque sale igual o menor que su ${B("número de fallo")}, el disparo no da, el arma tira en esta tabla ${B("1d12 + lo que ya haya subido el número")} y el número sube en 1, hasta 5. La tarjeta del chat aplica la avería y trae los botones que hagan falta.`)
    + T(["1d12", "Avería", "Qué pasa"], FAULTS.map((x, i) => [i === FAULTS.length - 1 ? `${i + 1}+` : String(i + 1), B(loc(`Misfire.Fault.${x.key}.Name`)), esc(loc(`Misfire.Fault.${x.key}.Text`))]))
    + UL([
      `${B("Número de fallo")}: 1 los revólveres y rifles modernos, 2 las de avancarga, mecha y chispa, y 3 las automáticas, los cañones y los inventos. Sube 1 si es de calidad pobre; baja 1 (mínimo 1) si es superior o llevas el ${B("Frasco de pólvora de precisión")}.`,
      `${B("Reparar")}: una acción y una prueba, CD 10 + el número de fallo (+5 si ha reventado), desde el arma, el panel, la tarjeta o el banco de armero. Con ${B("Kit de armero de fuego")} tienes ventaja, y si superas la CD por 5 o más, el número baja en 1. Con herramientas de hojalatero, de herrero o el kit de reparación, tirada normal; a golpes, desventaja. Fallar por 5 o más sube el número en 1.`,
      `${B("Bayoneta y culata")}: golpear con el arma no es disparar. No gasta bala, no falla y se puede hacer aunque esté encasquillada.`,
      `${B("Aceite de armero")}: se gasta solo al reparar, baja la CD en 5 y deja el arma limpia del todo.`,
      `${B("Limpiarla")}: el descanso largo la deja como nueva. El corto baja el número en 1, o del todo con el ${B("Kit de limpieza")}; con el kit de armero, además, quita las averías. También puedes gastar una acción en «Reparar» un arma sucia para bajar el número en 1 (2 con kit de armero). El mantenimiento de una hora lo arregla todo.`,
      `${B("Las que no fallan")}: <em>El Viejo Confiable de Garl</em>, las de cobre de Mechanus y las que lleven el cañón resbaladizo. En una <em>Irrompible</em> el disparo falla, pero no se avería.`,
      `${B("Ajuste")} «${esc(loc("Settings.misfireRules.Name"))}»: tabla de averías, solo encasquillarse o sin fallos.`
    ])
    + H2("fa-industry", "Fabricantes") + P("Dos armas del mismo tipo son modelos distintos de casas distintas. El fabricante es solo nombre e historia; las marcas de Locked & Loaded, que sí dan beneficios, se ponen aparte en la Forja.")
    + T(["Fabricante", "Historia", "Armas"], MAKERS.map(m => [B(loc(`Maker.${m}.Name`)), esc(loc(`Maker.${m}.Story`)), esc(guns.filter(w => w.maker === m).map(w => w.es).sort((a, b) => a.localeCompare(b, "es")).join(", "))]))
    + H2("fa-bullseye", "¿Qué revólver?") + T(GUN_HEAD, guns.filter(w => /revolver/.test(w.id) && !/rifle|musket|sniper/.test(w.id)).sort(byPrice).map(gunRow))
    + H2("fa-hammer", "Talleres de Gond (creación propia)") + P("Gond es el dios de los inventos y de la pólvora de los Reinos; en los talleres de sus sacerdotes, en Lantan, y en los de los gnomos que lo veneran nacen estas piezas. Las que tienen nombre propio están en <em>Objetos mágicos</em>.")
    + T(GUN_HEAD, guns.filter(w => w.book === "gond").map(gunRow))
  );

  page("fazBindlestick", "Faz Bindlestick's Guide to Firearms",
    `<p>Sistema modular de armas de fuego, materiales exclusivos (compatibles también con <strong>arcos y ballestas</strong> en la Forja), munición táctica, equipo y dotes.</p>`
    + `<h3>Clases y mecanismos</h3>`
    + `<table><thead><tr><th>Clase</th><th>Daño</th><th>Munición</th></tr></thead><tbody>`
    + Object.values(FB_CLASSES).map(c => `<tr><td><strong>${esc(c.es)}</strong> (${esc(c.en)})</td><td>${esc(c.dmg)}</td><td>${esc(c.ammo)}</td></tr>`).join("")
    + `</tbody></table>`
    + `<table><thead><tr><th>Mecanismo</th><th>Cargador</th><th>Recarga</th><th>Fiab / Fallo</th></tr></thead><tbody>`
    + Object.values(FB_MECHANISMS).map(m => `<tr><td><strong>${esc(m.es)}</strong></td><td>${m.mag}</td><td>${esc(m.reload)}</td><td>${m.reliability} / ${m.misfire}</td></tr>`).join("")
    + `</tbody></table>`
    + H2("fa-layer-group", "Materiales exclusivos (armas de fuego, arcos y ballestas)")
    + CALLOUT("fa-hammer", P(`En <strong>armas de fuego</strong>, el material determina el <strong>peso del armazón</strong>, su <strong>límite máximo de carga</strong> (clase × 10 lb) y si el arma resultante gana <em>Ligera</em> (≤ 5 lb) o <em>Pesada</em> (≥ 30 lb, con requisito de FUE 13 + 1 por cada 10 lb extra). El <strong>Cobre forjado de Mechanus</strong> otorga inmunidad total al encasquillamiento. En <strong>arcos y ballestas</strong> (maderas y metales mágicos), aplican bonificadores directos de peso, alcance, ataque, daño o asedio.`))
    + T(["Material", "Tipo", "Peso / Límite", "Coste", "Efecto en armas de fuego", "Efecto en arcos y ballestas"], Object.values(FB_BODY_MATERIALS).map(b => {
        const kind = b.kind === "wood" ? "Madera" : "Metal";
        const lim = b.weightClass === Infinity ? "∞" : `${b.weightClass * 10} lb (clase ${b.weightClass})`;
        const gunFx = b.key === "mechanusCopper"
          ? "Soporte ilimitado · inmune a encasquillamiento"
          : `Armazón ${b.weight} lb · máx. ${b.weightClass * 10} lb`;
        let bowFx = "— (solo armas de fuego)";
        if (b.bow) {
          const parts = [];
          if (b.bow.weightMult) parts.push(`peso ×${b.bow.weightMult}`);
          else if (b.bow.weightDelta) parts.push(`${b.bow.weightDelta > 0 ? "+" : ""}${b.bow.weightDelta} lb`);
          if (b.bow.rangeDelta) parts.push(`alcance +${b.bow.rangeDelta}/+${b.bow.rangeDelta * 2} ft`);
          if (b.bow.atk) parts.push(`+${b.bow.atk} ataque`);
          if (b.bow.dmg) parts.push(`+${b.bow.dmg} daño`);
          if (b.bow.siege) parts.push("Asedio");
          if (b.bow.noJam) parts.push("sin encasquillamiento");
          bowFx = parts.join(" · ") || "Estándar";
        }
        return [B(esc(b.es)), kind, `${b.weight} lb / ${lim}`, `${b.cost.toLocaleString("es")} po`, gunFx, bowFx];
      }))
    + `<h3>Accesorios</h3>` + P("Se montan en la pestaña <em>Modular</em> del banco de armero, también en armas de otros libros: uno por sitio.")
    + T(["Accesorio", "Precio", "Qué hace"], Object.entries(FB_ATTACHMENTS).map(([k, a]) => [B(loc(`Gunsmith.Att.${k}.Name`)), a.costMultBarrel ? "×3 el cañón" : `${(a.cost ?? 0).toLocaleString("es-ES")} po`, esc(loc(`Gunsmith.Att.${k}.Desc`))]))
    + P(`${B("Cargador rápido")} (tambor o basculante) y ${B("Peine cargador")} (cerrojo o palanca): si llevas uno lleno, el panel ofrece recargar con la interacción con un objeto. Se rellenan al descansar.`)
    + `<h3>Cañones, culatas y dotes</h3>`
    + `<p><strong>Cañones:</strong> ${Object.values(FB_BARRELS).map(b => `${esc(b.es)} (${b.range[0]}/${b.range[1]} ft)`).join(" · ")}</p>`
    + `<p><strong>Culatas:</strong> ${Object.values(FB_STOCKS).map(s => esc(s.es)).join(" · ")}</p>`
    + `<p><strong>Dotes (compendio Equipo):</strong> ${FB_FEATS.map(f => esc(f.es)).join(", ")}.</p>`
  );

  page("grimHollow", "Grim Hollow: Armas Avanzadas",
    `<p>Contenido integrado del capítulo 10 de <strong>Grim Hollow: Player's Guide</strong> (pp. 128–131): <strong>27 armas avanzadas cuerpo a cuerpo</strong>, <strong>15 a distancia</strong>, munición especial, alquímica y especializada, y <strong>11 propiedades tácticas</strong>.</p>`
    + H2("fa-shield-halved", "11 propiedades tácticas nuevas")
    + T(["Propiedad", "Uso", "Regla resumida"], [
        [B("Defensiva (Defending)"), "Reacción", "Al recibir un impacto cuerpo a cuerpo, suma +1d4 a tu CA contra ese ataque."],
        [B("Desarmadora (Disarming)"), "Reacción", "Si un rival falla un ataque cuerpo a cuerpo, tirada de ataque enfrentada; el perdedor suelta el arma a 5 pies (crítico: hasta 15 pies o la atrapas)."],
        [B("Enredadora (Entangling)"), "Acción adicional", "Al impactar a un objetivo hasta 1 tamaño mayor, intenta apresarlo (el arma cuenta como mano libre). Escapar sin sujeción: CD 10."],
        [B("Guardia (Guard)"), "Reacción", "Si no te moviste en tu último turno y un hostil entra en tu alcance, atácalo: 0 daño, pero su velocidad baja a 0."],
        [B("Con asta (Hafted)"), "Acción adicional", "Si atacas sólo con un arma con asta, golpea con el extremo por 1d4 contundente + mod. característica (1d8 con dote)."],
        [B("Cargador (Magazine)"), "Ficha", "Alberga X municiones; quitar o poner un cargador es interacción con objeto (ambas = acción). Recargar uno vacío lleva 1 min."],
        [B("Apresadora (Restraining)"), "Pasiva", "Sólo en armas enredadoras: una segunda presa exitosa con la misma arma deja al objetivo Apresado (Restrained)."],
        [B("Retornante (Returning)"), "Automática", "Al arrojarla, si el d20 natural es par regresa al final del turno (se avisa en el chat); si es impar, no."],
        [B("Afianzada (Set)"), "Adicional / Reacción", "Afianza el arma; cuando un enemigo entra en tu alcance, reacciona con ataque (+1 dado de daño si se movió 20+ pies hacia ti)."],
        [B("Tiro fuerte (Strong-Draw)"), "Automática", "Exige FUE 13+ (si no, desventaja). Añade DES + 1 + ⌊mod FUE / 2⌋ al daño."],
        [B("Zancadilla (Tripping)"), "Acción adicional", "Al impactar a un objetivo hasta 1 tamaño mayor, salvación de FUE (CD 8 + comp. + FUE/DES) o queda Tumbado."]
      ])
    + H2("fa-bullseye", "Munición de Grim Hollow")
    + P(`Incluye variantes listas para usar de <strong>munición alquímica</strong> (<em>Ácido, Fuego de alquimista, Agua bendita, Aceite de guerra</em> para flecha, virote y bala de honda) y <strong>munición especializada</strong> en paquetes de 5 (<em>Perforadora, Bendita, Brutal, Incendiaria, Plateada</em> para flechas, virotes, cartuchos de papel y balas de honda).`)
    + CALLOUT("fa-circle-info", P(`Las 11 armas cuyo nombre en inglés coincidía con armas previas llevan el sufijo <strong>(GH)</strong> para evitar colisiones y distinguir sus estadísticas avanzadas. Las 7 armas de fuego negras (<em>Blackpowder pistol/rifle, Blunderbuss, Dragon pistol/rifle, Flame bellows</em>) heredan <code>aaBlackpowder</code> y aparecen en armeros y filtros de pólvora. Las armas <em>Cavalry hammer</em>, <em>Cavalry pick</em> y <em>Punching dagger (GH)</em> llevan <strong>Perforadora (E)</strong> (<code>aaArmorPiercing</code>) de serie por su diseño avanzado y obtienen ventaja automática contra CA 20+.`))
  );


  page("tomeOfHeroes", "Tome of Heroes: Equipo y Materiales",
    `<p>Contenido integrado del capítulo 4 y capítulo 7 de <strong>Tome of Heroes</strong> (Kobold Press, 2022): <strong>31 armas</strong> sencillas y marciales con rebalanceo táctico, <strong>4 armaduras y escudos</strong>, <strong>4 materiales especiales</strong>, <strong>8 armas mágicas</strong>, munición, herramientas, bombas de pólvora, botellas elementales, 10 venenos, creaciones y mejoras de relojería, vehículos y objetos maravillosos.</p>`
    + H2("fa-burst", "Propiedades nuevas")
    + T(["Propiedad", "Uso", "Regla resumida"], [
        [B("Doble cabeza (Double-Headed)"), "Acción adicional", "Permite luchar con dos armas usando sólo esta arma aunque no sea ligera; la cabeza opuesta inflige el daño entre paréntesis."],
        [B("Pólvora explosiva (ToH)"), "Automática", "Al sacar el máximo en un dado de daño, tira un dado extra y súmalo (encadena) hasta tu bonificador por competencia por ataque."],
        [B("Cargador (Magazine)"), "Reutilizada", "Usa la propiedad de Grim Hollow para albergar virotes o balas (ballesta de relojería: 6, mosquete giratorio enano: 8)."]
      ])
    + H2("fa-gem", "Materiales especiales (La Forja)")
    + T(["Material", "Coste", "Efecto"], [
        [B("Madera de melocotonero"), "100 po", "Inflige 1d4 contundente normalmente; contra no muertos cuenta como mágica e inflige su daño completo."],
        [B("Acero ligado al alma"), "+500 po", "Reacción (1/descanso largo en total) para ventaja en una salvación de Int, Sab o Car."],
        [B("Acero lavado por las olas"), "+250 po", "En armas metálicas: los críticos reducen la CA del objetivo en 1 acumulativo (mín. 10) hasta reparar o descanso largo."],
        [B("Acero forjado por el viento"), "+25 %", "Un 25 % más ligero, doble de PG, inmune al óxido y ventaja en salvaciones contra daño o destrucción."]
      ])
    + CALLOUT("fa-circle-info", P(`Todas las armas y armaduras de <em>Tome of Heroes</em> usan las propiedades del módulo, y sus 8 armas mágicas y 2 flechas mágicas traen sus reglas propias.`))
  );

  page("brands", "Marcas de Arma y Lore",
    CALLOUT("fa-fire-flame-curved", P(`De ${B("Weapon Brands")} (Owl Preservation Society) llega un sistema ${B("totalmente independiente")} de las mejoras y encantamientos: las ${B("Marcas de Arma")} se graban en la pestaña ${B("Marcas")} de La Forja y despiertan progresivamente según el nivel de personaje del portador en los hitos de ${B("nivel 1, 5, 11 y 17")}.`), "is-brand")
    + UL([
      `${B("Despertar por hitos")}: el hito de nivel 1 siempre es ${B("Mágica +1")}. Si un arma posee una marca de un hito superior al nivel actual del portador, permanece ${B("latente")} hasta alcanzar ese nivel (aviso automático en la tirada).`,
      `${B("Tirada aleatoria o elección")}: puedes elegir una marca elegible o tirar directamente en las tablas del libro (${B("1d8 / 2d8 / 1d20")} cuerpo a cuerpo · ${B("1d10 / 2d8 / 1d20")} a distancia).`,
      `${B("Crónica de los Reinos Olvidados")}: cada arma marcada puede recibir automáticamente una crónica única ambientada en Faerûn (forjas históricas, eras, facciones como los Arpistas o la Orden del Guantelete y presagios vinculados a sus marcas).`,
      `${B("Compatibilidad")}: las armas con Marcas de Arma admiten mejoras físicas de forja, materiales especiales y aceites, pero no pueden recibir Encantamientos (E) ni Encantamientos arcanos (y viceversa).`
    ])
    + T(["Marca", "Hitos", "Tipo de arma", "Efecto"], BRANDS.map(b => [
      `${B(loc(`Brand.Name.${b.key}`))}<br><small>${esc(b.en)}</small>`,
      b.levels.join(", "),
      b.mode === "melee" ? "Cuerpo a cuerpo" : b.mode === "ranged" ? "A distancia" : "Cualquier arma",
      RICH(loc(`Brand.Desc.${b.key}`))
    ]))
  );

  page("nybor", "Encantamientos y Objetos de Nybor",
    CALLOUT("fa-book-open", P(`De ${B("Nybor's Tome of Enchantments")} (J. A. Valeur) se integran ${B("99 objetos mágicos únicos")} (33 armaduras y escudos en ${B("Armaduras")}, 33 armas en ${B("Armas")} y 33 objetos maravillosos en ${B("Equipo")}), los 3 grados de ${B("Polvo de gemas")} (10 po, 100 po y 1.000 po en ${B("Materiales y runas")}) y el sistema completo de ${B("Encantamientos de Nybor")} en la pestaña ${B("Nybor")} de La Forja.`), "is-magic")
    + GRID([
      CARD("fa-gem", "Ranuras, Polvo y Requisitos", UL([
        `${B("Ranuras por objeto")}: hasta ${B("3 encantamientos principales")} (prefijos, sufijos o de clase, en grado ${B("Infrecuente")} o ${B("Mayor/Raro")}), hasta ${B("2 encantamientos comunes")} y maldiciones o sentiencia opcionales (DJ).`,
        `${B("Polvo de gemas")}: llevar <em>Polvo común</em> (10 po), <em>Polvo fino</em> (100 po) o <em>Polvo arcano</em> (1.000 po) descuenta automáticamente su valor al forjar en la pestaña Nybor.`,
        `${B("Fabricación")}: requiere competencia en [[/skill arc]]; también disponible en mercaderes ${B("Arcanistas")} o ${B("Generales")}.`
      ])),
      CARD("fa-bolt", "Automatización en combate", UL([
        `${B("Ataque, crítico y clase")}: <em>Afilada</em> (19–20), <em>Del bárbaro</em> y <em>Del berserker</em> (+daño cuerpo a cuerpo en furia), <em>Del monje</em> (desarmado mágico de fuerza), <em>Del explorador</em> (+[[/damage 1d4]] a presa marcada y ventaja en &Reference[survival]) y <em>Del cazador</em>.`,
        `${B("Daño elemental y especial")}: <em>Llameante</em>, <em>Gélida</em>, <em>Electrizante</em>, <em>Corrosiva</em>, <em>Atronadora</em>, <em>Sagrada</em>, <em>Profana</em>, <em>Vampírica</em>, <em>Del verdugo</em> y <em>Matadora de enemigos</em>.`,
        `${B("Defensas, habilidades y maldiciones")}: <em>Del djinn</em>, <em>Del efreet</em>, <em>Del marid</em>, <em>Del ilícido</em>, <em>Escamas de dragón</em> (ventaja vs aliento), <em>Cima sombría</em> (Sigilo), <em>Del trol</em> (regeneración/tarjeta), <em>De suerte</em>, <em>De vuelo</em>, <em>De velocidad</em>, <em>Atrapaflechas</em>, <em>Desplazadora</em> y maldiciones interactivas (<em>De torpeza</em>, <em>Furia berserker</em>).`
      ]))
    ])
    + T(["Ranura / Grado", "Comprar", "Fabricar", "Días de trabajo"], [
      ["Común (Baliza, Etéreo, Templada, Leal...)", "75 po", "60 po", "5 días"],
      ["1.er encantamiento Infrecuente", "250 po", "200 po", "10 días"],
      ["1.er encantamiento Mayor (Raro)", "2.500 po", "2.000 po", "50 días"],
      ["2.º encantamiento Infrecuente", "1.500 po", "1.200 po", "25 días"],
      ["2.º encantamiento Mayor (Raro)", "5.000 po", "4.000 po", "75 días"],
      ["3.er encantamiento Infrecuente", "5.000 po", "4.000 po", "50 días"],
      ["3.er encantamiento Mayor (Raro)", "10.000 po", "8.000 po", "100 días"]
    ])
    + H2("fa-wand-magic-sparkles", `Catálogo de Encantamientos de Nybor (${NYBOR_ENCHANTS.length})`)
    + T(["Encantamiento", "Tipo", "Aplica a", "Efecto"], NYBOR_ENCHANTS.map(e => {
      const kLbl = ({ prefix: "Prefijo", suffix: "Sufijo", common: "Común", curse: "Maldición", class: "De clase", sentient: "Sentiencia" })[e.kind] ?? e.kind;
      const tgt = (e.targets ?? []).map(t => t === "weapon" ? "Armas" : t === "armor" ? "Armaduras" : t === "shield" ? "Escudos" : t).join(", ");
      return [
        B(loc(`Nybor.Name.${e.key}`)),
        esc(kLbl + (e.hasGreater ? " (+Mayor)" : "")),
        esc(tgt || "Cualquiera"),
        RICH(loc(`Nybor.Desc.${e.key}`))
      ];
    }))
    + H2("fa-crown", `Objetos únicos de Nybor (${NYBOR_WEAPONS.length + NYBOR_ARMORS.length + NYBOR_WONDROUS.length})`)
    + T(["Objeto", "Categoría", "Rareza y Coste", "Descripción"], [...NYBOR_WEAPONS.map(i => ({ ...i, _cat: "Arma" })), ...NYBOR_ARMORS.map(i => ({ ...i, _cat: "Armadura / Escudo" })), ...NYBOR_WONDROUS.map(i => ({ ...i, _cat: "Maravilloso" }))].map(i => [
      `${B(i.es)}<br><small>${esc(i.en)}</small>`,
      esc(i._cat),
      `${esc(loc(`Rarity.${i.rarity ?? "uncommon"}`))} · ${(i.cost ?? 0).toLocaleString("es-ES")} po`,
      RICH(descOf(i.id))
    ]))
  );

  const fimrCatCount = CATALOG.filter(e => e.book === "fimr").length;
  const fimrGearCount = GEAR.filter(g => g.book === "fimr").length;
  const fimrSpellsCount = SPELLS.filter(s => s.book === "fimr").length;
  const fimrTotal = fimrCatCount + fimrGearCount + fimrSpellsCount;
  const fimrRunes = GEAR.filter(g => g.book === "fimr" && g.forRunestone?.startsWith("fimr:"));
  page("fimr", "Forged in Magic: REFORGED (Arcanis 5E)",
    CALLOUT("fa-dragon", P(`De ${B("Forged in Magic: REFORGED")} (Paradigm Concepts / Arcanis 5E) se integran ${B(`${fimrTotal} entradas oficiales`)}, 100% traducidas al español e integradas en La Forja, Mercaderes y Botín:`)
      + `<div class="aa-manual-stats">${[
          STAT("fa-khanda", `${fimrCatCount} armas, armaduras y municiones`),
          STAT("fa-suitcase", `${fimrGearCount} objetos, fetiches, anillos y runas`),
          STAT("fa-wand-magic-sparkles", `${fimrSpellsCount} conjuros de Arcanis`),
          STAT("fa-gem", `${fimrRunes.length} runas de Arcanis`)
        ].join("")}</div>`, "is-magic")
    + GRID([
      CARD("fa-hammer", "Materiales Especiales de Arcanis", UL([
        `${B("Fervidita")} (+1.000 po arma / +2.000 po armadura): las armas cuentan como adamantina y plata; las armaduras eliminan la desventaja en &Reference[stealth] y el requisito de Fuerza.`,
        `${B("Acero vítreo (Glass Steel)")} (+1.000 po arma/escudo): peso reducido a la mitad (escudos 3 lb) y sirve como foco arcano (+1 a salvaciones de Concentración).`,
        `${B("Acero sarishano")} (+200 po arma / +1.000 po armadura/escudo): arma mágica contra infernales; la armadura reduce en 1 el daño de infernales; el escudo añade su CA a salvaciones contra conjuros/rasgos infernales.`,
        `${B("Acero sarishano templado")} (+2.000 po arma): inflige +[[/damage 1d6 radiant]] adicional contra infernales (+[[/damage 1d10 radiant]] al usar Castigo).`
      ])),
      CARD("fa-tags", "Nuevas Cualidades y Automatizaciones", UL([
        `${B("Penetrante (Penetrating)")}: ventaja en ataques contra oponentes con armadura a 15 pies o menos.`,
        `${B("Empuñadura de cesta / Uso cuerpo a cuerpo / Daño versátil")}: actividades y modos de ataque nativos.`,
        `${B("Armaduras, anillos y fetiches")}: resistencias nativas (<em>Loriga del Sol Negro</em>, <em>Armadura de esquirlas de hielo</em>, <em>Cazador de sombras</em>), velocidad de nado (<em>Escamas de Yarris</em>), inmunidad a hechizado/aturdido (<em>Anillos de lucidez</em>), bonificadores de fetiches y actividades de <em>Basilisco</em>, <em>Behir</em> y <em>Remorhaz</em>.`,
        `${B("Armas únicas y munición de asedio")}: daño radiante de <em>Beso de Beltine</em> (+[[/damage 2d6 radiant]] vs no muertos), avisos de crítico de <em>La Hoja de Natüs</em> y <em>Rompetierras</em>, y las 10 municiones de asedio con sus áreas, salvaciones y conjuros reales.`
      ]))
    ])
    + H2("fa-gem", "Runas de Arcanis y Tablas Aleatorias")
    + P(`Las 25 ${B("Runas de Arcanis")} están disponibles en la pestaña ${B("Piedras rúnicas")} de La Forja (con filtro ${B("REFORGE")}, sin exigir la mejora Rúnico), así como sus propiedades (${B("Emboscada")}, ${B("Empuñadura de cesta")}, ${B("Uso cuerpo a cuerpo")}, ${B("Penetrante")}, ${B("Vestida")}) en ${B("Mejoras")}. Si usas ${B("bane-weapons-5e")}, los bonos de daño contra tipos de criatura se sincronizan automáticamente con Midi-QOL:`)
    + T(["Runa de Arcanis", "Rareza", "Efecto"], fimrRunes.map(r => [
      `${B(r.es)}<br><small>${esc(r.en)}</small>`,
      esc(loc(`Rarity.${r.rarity}`) || r.rarity),
      RICH(loc(`Rune.Desc.${r.forRunestone}`))
    ]))
    + H2("fa-khanda", `Armas y Armaduras Mágicas de Arcanis (${FIMR_MAGIC_WEAPONS.length + FIMR_ARMORS.length})`)
    + T(["Objeto", "Tipo", "Rareza y Coste", "Descripción"], [...FIMR_MAGIC_WEAPONS.map(i => ({ ...i, _cat: "Arma" })), ...FIMR_ARMORS.map(i => ({ ...i, _cat: "Armadura / Escudo" }))].map(i => [
      `${B(i.es)}<br><small>${esc(i.en)}</small>`,
      esc(i._cat),
      `${esc(loc(`Rarity.${i.rarity ?? "uncommon"}`))} · ${(i.cost ?? 0).toLocaleString("es-ES")} po`,
      RICH(descOf(i.id))
    ]))
    + H2("fa-ring", `Fetiches y Anillos de Arcanis (${FIMR_FETISHES.length + FIMR_RINGS.length})`)
    + T(["Objeto", "Tipo", "Rareza y Coste", "Descripción"], [...FIMR_FETISHES.map(i => ({ ...i, _cat: "Fetiche" })), ...FIMR_RINGS.map(i => ({ ...i, _cat: "Anillo" }))].map(i => [
      `${B(i.es)}<br><small>${esc(i.en)}</small>`,
      esc(i._cat),
      `${esc(loc(`Rarity.${i.rarity ?? "uncommon"}`))} · ${(i.cost ?? 0).toLocaleString("es-ES")} po`,
      RICH(descOf(i.id))
    ]))
    + H2("fa-bullseye", `Munición de asedio de Arcanis (${FIMR_AMMO.length})`)
    + T(["Munición", "Coste", "Descripción"], FIMR_AMMO.map(a => [
      `${B(a.es)}<br><small>${esc(a.en)}</small>`,
      cost(a.cost ?? {}),
      RICH(descOf(a.id))
    ]))
    + H2("fa-wand-magic-sparkles", `Conjuros de Arcanis (${FIMR_SPELLS.length})`)
    + T(["Conjuro", "Nivel", "Alcance", "Descripción"], FIMR_SPELLS.map(s => [
      `${B(s.es)}<br><small>${esc(s.en)}</small>`,
      s.level === 0 ? "Truco" : `Nv. ${s.level}`,
      rangeText(s.range),
      RICH(s.descEs || s.descEn)
    ]))
  )


  const llCatCount = CATALOG.filter(e => e.book === "lockedLoaded").length;
  const llGearCount = GEAR.filter(g => g.book === "lockedLoaded").length;
  const llModsCount = GEAR.filter(g => g.book === "lockedLoaded" && g.forUpgrade).length;
  page("lockedLoaded", "Locked & Loaded: Armas de Fuego",
    CALLOUT("fa-crosshairs", P(`De ${B("Locked & Loaded: A Guide to Firearms & The Gunslinger")} (Drev) se integran ${B(`${llCatCount + llGearCount} entradas`)}, con recarga numérica, dado de fiabilidad, mantenimiento con aceite de armero, 11 marcas, 26 mods en 5 ranuras y 21 aceites de arma de fuego:`)
      + `<div class="aa-manual-stats">${[
          STAT("fa-crosshairs", `${llCatCount} armas de fuego y munición`),
          STAT("fa-industry", `${LL_BRANDS.length} marcas`),
          STAT("fa-wrench", `${llModsCount} mods en 5 ranuras`),
          STAT("fa-flask", `${LL_OILS.length} aceites de arma de fuego`)
        ].join("")}</div>`, "is-tip")
    + GRID([
      CARD("fa-rotate", "Recarga, Fiabilidad y Mantenimiento", UL([
        `${B("Recarga (N)")}: cada arma lleva su contador de munición cargada (${B("Reload")}); al llegar a 0 requiere usar la actividad ${B("Recargar")}.`,
        `${B("Fiabilidad (d4/d6/d8/d10)")}: comienza al máximo y baja 1 punto con cada recarga. Con ${B("2 o menos")}, falla automáticamente más allá del alcance normal y sufre desventaja; con ${B("1")} no se puede recargar (salvo ${B("The Young Junker")}).`,
        `${B("Mantenimiento")}: actividad ligera de ${B("1 hora")} con un ${B("Kit de armero de fuego")} y ${B("aceite de arma")} (1 po). Mantienes tantas armas de fuego como tu modificador de Destreza (mínimo 1), gastas 1 aceite por arma y recuperan la fiabilidad al máximo. En esa hora también puedes acoplar o quitar mods y aplicar aceites. El módulo pide el kit y el aceite en el inventario.`,
        `${B("Ajuste del mundo")}: en Ajustes del módulo puedes elegir si estas reglas se aplican a ${B("todas las armas de fuego")} (por defecto, asignando recarga y fiabilidad d4/d6/d8 automáticas a las clásicas), ${B("solo a las de Locked & Loaded")} o en ${B("modo clásico")}.`
      ])),
      CARD("fa-wrench", "5 Ranuras de Mods y Aceites", UL([
        `${B("Ranuras exclusivas")}: ${B("Cañón (Barrel)")}, ${B("Armazón (Frame)")}, ${B("Equipo (Gear)")}, ${B("Receptor (Receiver)")} y ${B("Mira (Sight)")} (máximo 1 por ranura en La Forja; ${B("Armazón ligero")} bloquea miras).`,
        `${B("Acoplar y quitar")}: en ${B("1 minuto")} (tantos mods como tu modificador de Destreza) o cualquier número durante el mantenimiento. Un mod suelto pesa 1 lb. ${B("Fabricar")} un mod requiere herramientas de herrero (cuenta como consumible).`,
        `${B("Sintonía")}: un arma con al menos un mod mágico raro o mejor requiere sintonía (una sola, tenga los mods que tenga).`,
        `${B("Aceites de arma de fuego")}: se aplican durante el mantenimiento o en ${B("10 minutos")} con el kit; el arma sólo lleva ${B("un aceite")} a la vez (el ${B("Depósito de aceite")}, Oil Tank, permite 2). Duran ${B("24 horas")} o hasta que el dado de fiabilidad llegue a ${B("1")}. Prepararlos requiere suministros de alquimista.`
      ]))
    ])
    + GRID([
      CARD("fa-award", "Calidad y Distancia Audible", UL([
        `${B("Calidad")}: ${B("Rota")} (¼ valor, inutilizable), ${B("Pobre")} (½ valor, +1 al número de fallo), ${B("Estándar")} (×1) y ${B("Superior")} (×2, −1 al número de fallo y −2 a la tirada de avería).`,
        `${B("Ruido (Loud)")}: se oye a ${B("daño máximo × 100 pies")} (p. ej. 2d6 → 1.200 pies). El ${B("Supresor")} lo reduce a ${B("30 pies")} y el ${B("Aceite de silencio")} a ${B("0 pies")}.`
      ])),
      CARD("fa-toolbox", "Kit de armero de fuego (25 po, 6 lb)", UL([
        `${B("Banco de armero")}: con el kit en el inventario, el panel de armas muestra el botón <i class="fa-solid fa-screwdriver-wrench"></i>. Desde ahí se mantienen varias armas a la vez, se reparan las rotas o saboteadas con su tirada, se acoplan y quitan mods por ranura (y vuelven al inventario) y se sabotea el arma de una criatura marcada como objetivo. El número del botón: armas que piden atención.`,
        `${B("Reparar")} un arma rota o saboteada: CD ${B("10")} arma simple, ${B("15")} marcial, ${B("20")} pieza de artillería. Un arma de calidad ${B("Rota")} se repara en 1 hora con una prueba de Destreza (kit de armero): con éxito queda de calidad Pobre; si fallas, se rompe para siempre.`,
        `${B("Sabotear")}: con 1 minuto y el kit, un arma de fuego o similar (un cañón) queda saboteada: no se nota sin examinarla y no puede hacer ataques a distancia hasta que se mantenga o se arregle.`,
        `${B("Competencia")}: es una herramienta de dnd5e más. En la ficha del personaje, ${B("Herramientas")} → ${B("Kit de armero de fuego")} (Destreza): ahí se da la competencia o la pericia, y el kit la toma solo. Ayuda en Arcanos e Historia (identificar armas de fuego y mods mágicos), Investigación (la escena de un tiroteo) y Medicina (heridas de bala).`,
        `${B("Equipo de pistolero")} (45 po): bandolera, kit de armero, farol con capucha, espejo de acero, 40 disparos, 4 saquitos, 2 frascos de aceite, 5 aceites de arma, 5 días de raciones, yesquero y odre.`
      ])),
      CARD("fa-hammer", "Servicios de Armería y Ballestas", UL([
        `${B("Mantenimiento por un armero")}: ${B("10 po")} y 10 minutos con su kit; la fiabilidad vuelve al máximo y puede acoplar o quitar mods en ese rato.`,
        `${B("Armadura antibalas (100 po, 1 jornada)")}: mejora de La Forja para armadura ligera; inmunidad al daño perforante y cortante de proyectiles, salvo que un proyectil haga 5 o más.`,
        `${B("Ballestas de repetición (+50% coste)")}: mejora de La Forja que elimina Carga lenta y añade Recarga (8/6/4) y Repetición.`,
        `${B("Grabado de marca (25% del coste, 1 jornada)")}: aplica o cambia la marca desde La Forja.`
      ]))
    ])
    + H2("fa-industry", "Marcas (Firearm Brands)")
    + T(["Marca", "Coste", "Lema y Beneficios"], LL_BRANDS.map(b => [
      `${B(b.en)}<br><small><em>"${esc(b.motto)}"</em></small>`,
      `×${b.costMult}`,
      RICH(loc(`LLBrand.Desc.${b.key}`))
    ]))
    + H2("fa-wrench", `Modificaciones de Armas de Fuego (${LL_MOD_ITEMS.length} Mods)`)
    + T(["Modificación", "Ranura", "Rareza y Coste", "Efecto"], LL_MOD_ITEMS.map(m => {
      const pDef = LL_PROPERTIES.find(x => x.key === m.forUpgrade);
      return [
        `${B(m.es)}<br><small>${esc(m.en)}</small>`,
        esc(pDef?.modSlot ? loc(`ModSlot.${pDef.modSlot}`) : "—"),
        `${esc(loc(`Rarity.${m.rarity ?? "common"}`))} · ${m.cost} po`,
        RICH(loc(`PropDesc.${m.forUpgrade}`))
      ];
    }))
    + H2("fa-crosshairs", "Armas de Fuego y Munición (Locked & Loaded)")
    + T(["Nombre", "Tipo", "Daño / Munición", "Alcance", "Recarga / Fiab.", "Coste"], CATALOG.filter(e => e.book === "lockedLoaded").map(e => [
      `${B(e.es)}<br><small>${esc(e.en)}</small>`,
      e.kind === "ammo" ? "Munición" : esc(e.category === "simpleR" ? "Simple a distancia" : "Marcial a distancia"),
      e.damage ? dmgEnrich(e.damage) : (e.quantity ? `×${e.quantity}` : "—"),
      e.range?.value ? `${e.range.value}/${e.range.long ?? e.range.value} pies` : "—",
      e.values?.aaLLReload ? `Rec. ${e.values.aaLLReload}${e.values.aaLLReliability ? ` · Fiab. d${e.values.aaLLReliability}` : ""}` : "—",
      cost(e.cost ?? {})
    ]))
    + H2("fa-flask", `Aceites de Armas de Fuego (${LL_OILS.length} Aceites)`)
    + T(["Aceite", "Rareza y Coste", "Efecto (24 h o Fiabilidad 1)"], LL_OILS.map(o => [
      `${B(o.es)}<br><small>${esc(o.en)}</small>`,
      `${esc(loc(`Rarity.${o.rarity ?? "common"}`))} · ${o.cost} po`,
      RICH(o.esDesc)
    ]))
  );

  page("spells", "Conjuros revisados",
    CALLOUT("fa-wand-magic-sparkles", P(esc(loc("Spell.Desc"))), "is-magic")
    + T(["Conjuro", "Clases", "Nivel", "Alcance", "Material"], SPELLS.map(s => [
      `${B(s.es)}<br><small>${esc(s.en)}</small>`, s.classes.map(c => loc(`Class.${c}`)).join(", "), s.level,
      s.range.units === "self" ? (typeof s.target === "object" ? "Personal (radio de 10 pies)" : "Personal") : s.range.units === "touch" ? "Toque" : `${s.range.value} pies`, esc(s.material)]))
    + CALLOUT("fa-shield", P("Al lanzarlos, el módulo pone a cada objetivo marcado (o a ti) el efecto de CA durante 8 horas con tu modificador de lanzamiento, salvo que lleve armadura o ya tenga la CA base más alta. Se quita automáticamente al ponerse armadura."), "is-tip")
  );

  page("packsTables", "Paquetes de equipo y Tablas aleatorias",
    CALLOUT("fa-box-open", P(`El módulo incluye ${B(`${PACKS.length} paquetes de equipo`)} completos (con ${B("557 entradas")} listas en el compendio ${B("Paquetes")}) y ${B(`${TABLE_IDS.length} tablas aleatorias`)} para generar recompensas, munición y materiales en un clic.`))
    + H2("fa-suitcase", "Paquetes de equipo por categoría")
    + T(["Paquete", "Categoría", "Coste"], PACKS.map(p => [
      `${B(p.es)}<br><small>${esc(p.en)}</small>`,
      esc(loc(`Folder.paquetes.${p.folder ?? "starter"}`)),
      `${p.cost ?? 0} po`
    ]))
    + H2("fa-dice", `Tablas aleatorias incluidas (${TABLE_IDS.length})`)
    + T(["Tabla aleatoria", "Para qué sirve"], TABLE_IDS.map(id => [
      B(loc(`Table.${id}.Name`)),
      RICH(loc(`Table.${id}.Desc`))
    ]))
  );

  page("combatGuide", "Flujo de combate, Economía e Integraciones",
    CALLOUT("fa-gears", P(`Guía práctica para entender qué automatiza el módulo sin intervención, qué se activa desde el HUD y cómo configurar ${B("Mercaderes")}, ${B("Botín")} e integraciones con otros módulos.`))
    + H2("fa-bolt", "Cómo funciona la automatización en combate")
    + GRID([
      CARD("fa-wand-magic-sparkles", "Automático al tirar (dnd5e / AC5e / Midi-QOL)", UL([
        `${B("Modificadores y ventaja/desventaja")}: <em>Perforadora</em>, <em>Voluminosa</em>, <em>Sortea escudos</em>, <em>Exigente</em>, <em>Penetrante</em>, <em>Sigilosa</em>, <em>Seda sombría</em>, <em>Azurita</em> y <em>Fiabilidad baja</em> actúan solos al tirar. Cambian el dado también en las tiradas rápidas, y salen marcadas en la ventana.`,
        `${B("Daños adicionales y tipos")}: <em>Hierro frío</em> (+1d4 feéricos), <em>Acero sarishano templado</em>, <em>Encantamientos (E)</em>, <em>Arcanos</em>, <em>Marcas</em>, <em>Aceites</em> y <em>Munición especial</em> aplican o cambian el daño al impactar. Si Midi-QOL, AC5e o la ventana de daño rehacen la tirada, todo se aplica una sola vez.`,
        `${B("Bono de ataque y crítico en HUD")}: el panel calcula en vivo Arquería, <em>Precisa</em>, <em>Obra maestra</em>, <em>Runa de precisión</em> y <em>Crítico 19–20</em>.`
      ])),
      CARD("fa-hand-pointer", "Actividades del HUD y tarjetas en chat", UL([
        `${B("Botones secundarios")}: <em>Cuchilla/Lanza oculta</em>, <em>Acoples bajo cañón</em> (Escopeta y Lanzallamas), <em>Ráfaga mecánica</em> (cubo 10 pies), <em>Desviar</em> (reacción [[/r 1d4]] + comp.), <em>Extremo doble</em> ([[/damage 1d4 bludgeoning]]) y <em>Dispersión</em>.`,
        `${B("Tarjetas de salvación interactivas")}: <em>Explosiva</em> ([[/save dex]] [[/damage 1d8 fire]]), bombas de Ghesh/Galore, <em>Acorralar</em>, <em>Elevar</em>, <em>Gancho</em> y <em>Maldición berserker</em> lanzan tarjetas clicables en el chat.`,
        `${B("Pólvora y recarga")}: el HUD bloquea armas descargadas o mojadas y ofrece recarga, secado o reparación en 1 clic.`
      ]))
    ])
    + H2("fa-magnifying-glass", "Encontrar arma y armar a los rivales")
    + GRID([
      CARD("fa-magnifying-glass", "¿Qué arma busco?", P(`Para los jugadores. En el menú de la cabecera de su ficha o en la ${B("Tienda")} (${B("Buscar por estilo")}): escribe lo que quieres, como «algo a una mano, con alcance y que derribe», o márcalo a la izquierda. Salen las tres armas que mejor lo cumplen, según la Fuerza y la Destreza del personaje, con lo que le falta a cada una.`) + UL([
        `${B("Límites")}: solo las que sabe usar, solo las que puede pagar y, si la mesa las usa, también las de pólvora.`,
        `${B("En una tienda")} busca entre lo que hay ese día y lo añade al carrito.`,
        `${B("El DJ")} puede incluir las mágicas, dársela al personaje o arrastrarla a una ficha.`
      ])),
      CARD("fa-people-group", "Equipar rivales", P(`Solo DJ. Selecciona los tokens de los PNJ y pulsa el botón de la barra de tokens, o ábrelo desde el menú de su ficha. ${B("Según quién sea")} deduce el papel por el nombre; si no, elige tú entre 14.`) + UL([
        `${B("Corriente, veterano o jefe")}: armas normales, un arma principal de material especial, o una con Marca y leyenda propias.`,
        `${B("CA")}: conserva la de su perfil y la armadura va solo como botín, salvo que marques ${B("Que cambie su CA")}.`,
        `${B("Lo suyo no se pierde")}: sus armas corrientes se guardan y ${B("Devolverle lo suyo")} las repone. Las naturales y las mágicas no se tocan.`,
        `${B("Al caer")}: si no hay combate, sale en el momento una tarjeta para el DJ; si lo hay, una sola al terminar con todos los caídos. ${B("Recoger lo que llevaban")} lo pasa al Creador de Botín para repartirlo.`
      ]))
    ])
    + H2("fa-coins", "Economía del DJ: Mercaderes y Botín")
    + GRID([
      CARD("fa-store", "Mercaderes y Tienda", UL([
        `${B("Asentamientos")}: Aldea (stock reducido), Villa, Pueblo, Ciudad y Metrópolis controlan rareza máxima y cantidad disponible.`,
        `${B("Especialidades")}: Herrería, Arcanista, Alquimista, Joyero, Taberna, Armero de pólvora, Cazamonstruos, Mercado negro, Herbolario y Boticario, Mercader de Chult y Forja completa (con categoría <em>Hierbas e ingredientes</em> y etiquetas de origen).`,
        `${B("Equipo de aventura")}: ropa, herramientas, repuestos y objetos de uso. Lo que cuesta menos de 1 po se cobra en plata y cobre, y nadie paga por un objeto más de lo que pide por él.`,
        `${B("Stock y recompra")}: puedes fijar multiplicador de precios, refrescar stock diario, vender equipo del PJ y enviar ofertas al chat.`,
        `${B("Lo que ve el jugador")}: cada fila resume el objeto (dado y tipo de daño o CA, peso…) y, si lleva algo equipado del mismo tipo, una pastilla verde o roja con la diferencia (${B("+2 CA")}, ${B("Daño medio −2,5")}); la CA cuenta su Destreza según el tope de cada armadura. El carrito queda fijo al pie con el total, lo que le queda y ${B("Pagar")}.`
      ])),
      CARD("fa-treasure-chest", "Creador de Botín (Grados 1–4)", UL([
        `${B("Tesoros escalados")}: combina monedas repartibles al grupo, materiales/lingotes, aceites, bombas, objetos de Nybor y armas con Marcas + Lore.`,
        `${B("Temática Chult y Herbolario")}: sin pólvora ni armadura media o pesada, con maderas, ámbar, obsidiana y escamas de dinosaurio, venenos y aceites; las Marcas llevan historia de Chult (Puerto Nyanzaru, Mezro, Omu, Kir Sabal…). La temática ${B("Herbolario y Botánica")} prioriza hierbas, ingredientes, remedios y pociones.`,
        `${B("Rápido")}: las plantillas y ${B("Generar botín")} están arriba; cantidades, casillas, multiplicador de monedas y Marcas van en ${B("Más opciones")}. La configuración se recuerda entre sesiones (salvo el nombre del encuentro).`,
        `${B("Repartir")}: elige en cada objeto ${B("Para…")} qué personaje se lo lleva y pulsa ${B("Repartir (n)")}; lo asignado entra en su ficha, sale del botín y queda una tarjeta en el chat. Lo que no asignes sigue en el botín.`,
        `${B("Plantillas")}: por grado, por especialidad y por tema. Las tuyas se guardan, se renombran y se exportan o importan entre mundos. ${B("Evitar duplicados")} viene activado.`,
        `${B("Historial y tablas")}: los diez últimos botines se recuperan con un clic, y cualquiera se convierte en una tabla aleatoria de Foundry.`,
        `${B("Recogida en chat")}: los jugadores reclaman piezas o monedas directamente desde la tarjeta del chat sin editar inventario a mano.`
      ]))
    ])
    + H2("fa-hourglass-half", "Encargos a PNJ: el herrero se queda el arma unos días")
    + P(`Cuando un mercader con ${B("Forja permitida")} hace una mejora, encantamiento, arcano, Nybor, piedra rúnica o material, el ${B("Trabajo")} de ese mercader (en el Creador de mercaderes) decide qué pasa:`)
    + UL([
      `${B("Encargo con plazo")} (por defecto): se cobra al momento y el objeto ${B("se queda en el taller")}: desaparece de la ficha y vuelve, ya mejorado y sin equipar, cuando el calendario del mundo llega a la fecha de entrega. La vista previa avisa del plazo (${B("Encargo: lista en 10 días")}) antes de confirmar.`,
      `${B("Al momento")}: el PNJ hace el trabajo en el acto, como la Forja normal.`,
      `${B("Plazos")}: las mejoras de Forja tardan lo que indica su regla (p. ej. 1 día por rango de Templado marcial); Nybor y arcanos, los días de su tabla; el resto, 1 día por cada 100 po (de 1 a 30 días).`,
      `${B("Encargos en curso")}: en la Forja de ese PNJ cada personaje ve los suyos con el tiempo que falta; el DJ los ve todos en el Creador de mercaderes. El DJ puede ${B("Entregar ya")} (lo devuelve en el acto) o ${B("Cancelar y devolver")} (objeto original y oro pagado; los materiales consumidos no se reembolsan y la tarjeta lo dice).`,
      `${B("Sin DJ conectado")}: si el tiempo avanzó sin DJ, al entrar el DJ se entregan solos los encargos vencidos. Si el PNJ ya no existe, el encargo se entrega igual con el nombre guardado.`
    ])
    + H2("fa-hat-wizard", "La Tienda Patentada de Volo")
    + P(`Plantilla ${B("Volo's Emporium")} del Creador de mercaderes. Vende lo que un viajero con mucha labia vendería: caro, curioso y con la patente en trámite.`)
    + UL([
      `${B("Lo suyo")}: doce curiosidades que no salen en ninguna otra tienda ni en el botín. Cada día tiene nueve.`,
      `${B("El escaparate")}: siete rarezas de otros libros, distintas cada vez.`,
      `${B("Con Heridas Graves")}: sus seis libros, el Inator, el mortero, el alambique y su kit de cirugía. Siempre están, de uno en uno.`,
      `${B("Con Expedición por Chult")}: mapas a sitios pequeños de la selva, cuatro al día. Bajan la CD para llegar, y cada uno tiene un error que solo conoce el DJ.`,
      `${B("Para que lo vea un jugador")}: abre la tienda para todos, o ponla a un PNJ, como cualquier otro mercader. El DJ ve todo con ${B("Ver todo el catálogo (DJ)")}.`
    ])
    + H2("fa-campground", "La Bota Seca, la tienda de expedición")
    + P(`Plantilla ${B("Outfitter")} del Creador de mercaderes (${B("The Dry Boot")}). Vende lo que hace falta para meterse en la selva y volver.`)
    + UL([
      `${B("Con Expedición por Chult 1.86.0")}: todo lo que trae para el viaje. Agua, raciones, repelente, recolectores, canoas, machetes, botas, sales, platos, remedios y pociones.`,
      `${B("De este módulo")}: cuerdas, garfios, faroles, máscaras, capas y alguna rareza. Sin Expedición solo vende eso.`,
      `${B("Lo de hoy")}: las provisiones están siempre; lo demás cambia cada 3 días. Los días se eligen en ${B("Restocks")}, y vale para cualquier tienda. Lo muy raro pide una ciudad y lo legendario, una metrópolis.`,
      `${B("Con la Picadora de carne")}: menos cosas y la mitad de unidades. Se quita con la casilla ${B("Scarcity with the Meat Grinder")}.`,
      `${B("Los precios")} se cambian en Expedición por Chult, en su ventana ${B("Expedition Prices")}, y valen para todas las tiendas.`
    ])
    + H2("fa-puzzle-piece", "Configuración recomendada por módulo")
    + UL([
      `${B("Midi-QOL + AC5e + DAE")}: las salvaciones de bombas, propiedades y runas se resuelven en el flujo de Midi-QOL. Las ventajas y desventajas usan los campos de dnd5e 6, que leen los tres; las que dependen de una condición (luz tenue, contra veneno…) necesitan AC5e.`,
      `${B("BG3 Inspired HUD")}: deja el ajuste del Panel de armas en modo ${B("Automático")} para integrarlo dentro de su barra con casilla de ataque, mejoras y franja de fiabilidad.`,
      `${B("bane-weapons-5e")}: sin configuración extra; los bonos contra tipos de criatura de Runas, Encantamientos, Mejoras, Materiales y Aceites van solos a ese módulo. Con la 1.1 van todos los del arma a la vez y el bane que pongas tú a mano no se toca.`,
      `${B("Expedición por Chult")}, el clima: la lluvia intensa y las tormentas mojan solas la pólvora al amanecer; si algún arma sigue seca, el DJ recibe un aviso para mojarla.`,
      `${B("Expedición por Chult")}, los alijos: al abrir uno puede aparecer algo del arsenal, en una tarjeta solo para el DJ con 1 hallazgo (2 con la picadora de carne): un arma con Marca o de material especial, armadura ligera o escudo, maderas y materiales de la selva, aceites, venenos o munición. Tiene ${B("Entregar a…")}, ${B("Abrir en el Generador")} y ${B("Descartar")}. La rareza sigue el nivel medio del grupo y sube un escalón con 18–20 en el alijo. Se activa, y se ajusta su probabilidad, en los ajustes.`,
      `${B("Expedición por Chult")}, las hierbas: todas las suyas salen de este Herbolario (desde su versión 1.56.0 no lleva otras). Lo que se forrajea y lo de los alijos llega sin identificar.`,
      `${B("Herbolario en botín y tiendas")}: las hierbas, los ingredientes, los remedios y las pociones salen en el Creador de Botín y en las Tiendas, con su temática propia y la de ${B("Barovia")}.`
    ])
  );

  const rarLabel = (r) => loc(`Rarity.${r ?? "common"}`);
  const poisonEnrich = (p) => {
    const bits = [`[[/save con ${p.dc}]]`];
    if (p.damage) bits.push(`[[/damage ${p.damage} ${p.damageType ?? "poison"}]]`);
    return bits.join(" · ");
  };

  page("materialsRealms", "Materials of the Realms",
    CALLOUT("fa-gem", P(`${B("Materials of the Realms (Bryan Holmes)")}: expansión completa de materiales especiales, venenos, gemas arcanas y alquimia integrada en La Forja, Mercaderes, Botín y compendios.`)
      + `<div class="aa-manual-stats">${[
          STAT("fa-hammer", `${MOTR_PROPERTIES.length} materiales de forja`),
          STAT("fa-flask-vial", `${MOTR_POISONS.length} venenos nuevos`),
          STAT("fa-gem", `${MOTR_GEMS.length} gemas`),
          STAT("fa-mortar-pestle", `${MOTR_ALCHEMIST.length} objetos de laboratorio`),
          STAT("fa-cubes", `${MOTR_INGOTS.length} lingotes y núcleos`)
        ].join("")}</div>`)
    + H2("fa-hammer", `Materiales de forja y propiedades (${MOTR_PROPERTIES.length})`)
    + T(["Material", "Uso", "Regla y automatización"], MOTR_PROPERTIES.map(p => [
        `${B(loc(`Prop.${p.key}`))} <small>(${esc(p.en)})</small>`,
        p.on?.includes("equipment") && !p.on?.includes("weapon") ? "Armadura / Escudo" : p.on?.includes("equipment") ? "Arma / Armadura" : "Arma / Munición",
        `${RICH(loc(`PropDesc.${p.key}`))} ${BADGE(p.how)}`
      ]))
    + H2("fa-cubes", `Lingotes y núcleos de materia prima (${MOTR_INGOTS.length})`)
    + P(`Cualquier lingote o núcleo en el inventario del personaje se detecta automáticamente en ${tocLink("forja", "La Forja")} y reduce en su valor el coste de forjar el material correspondiente.`)
    + T(["Materia prima", "Rareza · Valor", "Material compatible"], MOTR_INGOTS.map(i => [
        `${B(i.es)}<br><small>${esc(i.en)}</small>`,
        `${esc(rarLabel(i.rarity))} · ${i.cost.toLocaleString("es-ES")} po`,
        esc(loc(`Material.${i.forMaterial}`))
      ]))
    + H2("fa-flask-vial", `The Poisoners Table (${MOTR_POISONS.length} venenos nuevos)`)
    + P(`${B("Automatización de venenos")}: al usar cualquier veneno de hoja, contacto o herida (tanto de <em>MrRhexx</em> como de <em>Materials of the Realms</em>), se abre un selector para recubrir un arma (<code>1</code> impacto) o munición (<code>3</code> impactos). Al atacar, el módulo recuerda automáticamente la tirada <code>[[/save]]</code> y <code>[[/damage]]</code> en el chat, descuenta usos y permite limpiar el veneno desde el HUD.`)
    + T(["Veneno", "Tirada y Daño", "Rareza · Coste", "Efecto"], MOTR_POISONS.map(p => [
        `${B(p.es)}<br><small>${esc(p.en)}</small>`,
        poisonEnrich(p),
        `${esc(rarLabel(p.rarity))} · ${p.cost.toLocaleString("es-ES")} po`,
        RICH(p.esDesc)
      ]))
    + H2("fa-gem", `The Gemcutters Workshop (${MOTR_GEMS.length} gemas)`)
    + T(["Gema", "Rareza · Coste", "Efecto"], MOTR_GEMS.map(g => [
        `${B(g.es)}<br><small>${esc(g.en)}</small>`,
        `${esc(rarLabel(g.rarity))} · ${g.cost.toLocaleString("es-ES")} po`,
        RICH(g.esDesc)
      ]))
    + H2("fa-mortar-pestle", `The Alchemist Laboratory (${MOTR_ALCHEMIST.length} objetos)`)
    + T(["Objeto", "Rareza · Coste", "Efecto"], MOTR_ALCHEMIST.map(a => [
        `${B(a.es)}<br><small>${esc(a.en)}</small>`,
        `${esc(rarLabel(a.rarity))} · ${a.cost.toLocaleString("es-ES")} po`,
        RICH(a.esDesc)
      ]))
    + H2("fa-compass", "Apéndice A: Dónde encontrar estos materiales")
    + T(["Región / Bioma", "Materiales, lingotes y gemas habituales"], [
        [`${B("Costa de la Espada, Cormyr y el Norte")}`, "Plata pandémica, acero verdadero solariano, madera azul, madera densa, cuarzo azul, espatoflúor, aceite luzsombría."],
        [`${B("Infraoscuridad (Underdark)")}`, "Byeshk, arandur, hizagkuur, materia sombría, madera crepuscular, quitina, piedra pícara, obsidiana arcoíris, polvo de sepulcro."],
        [`${B("Espina del Mundo y Tierras Heladas")}`, "Hielo azul, hielo escarchafuego, hielo estigio, cristalina fría, obsidiana nevada, espuma aislante de armadura."],
        [`${B("Planos Exteriores y Extraplanares")}`, "Hierro sangriento abisal (Abismo), acero verde baatoriano y carbón sangriento (Baator), morghuth (Gehena), plata gith y metal astral (Plano Astral), metal estelar verde (espacio salvaje/cráteres), riberina (Plano del Agua), thinaun (Carceri), hilocorazón ysgardiano (Ysgard)."],
        [`${B("Selvas, Desiertos y Océanos")}`, "Coral profundo, acero perlado, arcilla elukiana, madera viva, hoja oscura, kheferu, oricalco, firita, zardazik, ámbar matadragones."]
      ])
  );

  page("tools", "Herramientas, ajustes y compatibilidad",
    GRID([
      CARD("fa-arrows-rotate", "Actualizar armas de las fichas", P(`En Ajustes del módulo → Abrir, o mediante <code>ArmasAmpliadas.openUpdate()</code>. Lista por personaje todo lo que tiene versión ampliada con el resumen de cambios («1d4 → 1d6 · +Sutil»). Reconoce objetos del sistema, de Plutonium y en inglés o español, conservando bonificadores mágicos, rareza, imagen, equipamiento, cantidad y actividades no ofensivas.`) + P(`En la misma ventana, ${B("Refrescar descripciones e iconos")} y ${B("Refrescar fichas del Herbolario")} ponen al día lo que ya llevan los personajes: textos, acciones y efectos.`)),
      CARD("fa-vial-circle-check", "Pruebas del módulo", P(`En Ajustes del módulo, o con un botón en la ventana anterior. Comprueban dentro de tu mundo versiones, datos, propiedades, Forja, recubrimientos e intoxicación, con un personaje temporal que se borra al terminar. No cambian nada, y ${B("Copiar informe")} deja el resultado listo para enviarlo.`)),
      CARD("fa-store", "Creador de Mercaderes y Tienda", P(`Sólo DJ (Ajustes del módulo o botón <em>Mercaderes</em> de La Forja). Genera herrerías, arcanistas, alquimistas, joyeros/gemólogos, tabernas o forjas completas por tamaño de asentamiento (<em>Aldea</em> a <em>Metrópolis</em>), con editor colapsable de stock diario, verificación previa al cobro, carrito, venta/recompra y envío al chat.`)),
      CARD("fa-coins", "Creador de Botín (Loot)", P(`Sólo DJ (Ajustes del módulo o botón <em>Botín</em> de La Forja). Genera botín para encuentros (grados 1–4), afinidad temática, rareza máxima y filtro por suplemento (<code>MotR</code>, <code>AyD</code>, <code>L&amp;L</code>, <code>FiMR</code>, <code>Nybor</code>) combinando armas, armaduras, objetos maravillosos, materiales/lingotes/runas, aceites/bombas/bebidas y reparto de monedas al grupo, con botón de <em>Recoger botín</em> en el chat.`)),
      CARD("fa-puzzle-piece", "Ajustes y compatibilidad", UL([
        `${B("Heridas Graves")}: puente automático para listar y tratar adicciones activas de <em>Alcohol y drogas</em> en la Clínica (sin duplicar el +2 de Picadora de carne).`,
        `${B("Foundry v14 · dnd5e 6.1+ · Midi-QOL y AC5e")}: trabaja sobre las tiradas nativas de <code>dnd5e</code>, genera tarjetas interactivas de salvación en el chat y aplica efectos vía socket del DJ y DAE.`,
        `${B("BG3 Inspired HUD y Tidy 5e")}: en Tidy 5e el botón de La Forja aparece en la cabecera; con BG3 HUD el Panel de armas se integra en su barra con bono de ataque, casilla de mejoras, marcas y mantenimiento.`,
        `${B("bane-weapons-5e")}: recibe todos los bonos contra tipos de criatura del arma (Runas, Encantamientos, Mejoras, Materiales y Aceites), cada uno con su nombre, sin tocar el que ponga el DJ (desde la 1.1; con la 1.0 solo cabe uno). Los compendios bloqueados no se tocan.`
      ]))
    ])
    + H2("fa-gear", "Ajustes")
    + T(["Ajuste", "Qué hace"], SETTINGS_SHOWN.map(k => [B(loc(`Settings.${k}.Name`)), esc(loc(`Settings.${k}.Hint`))]))
    + P("Los del Herbolario están en su propio manual, página «Guía rápida».")
    + H2("fa-code", "API de macros y objetos propios")
    + UL([
      `${B("Funciones de")} <code>ArmasAmpliadas</code>: <code>isMeatgrinder(part?)</code>, <code>openForge(actor, merchant?)</code>, <code>openMerchants()</code>, <code>merchants()</code>, <code>openMerchant(id, actor?)</code>, <code>merchantPresets()</code>, <code>addMerchant(plantilla)</code>, <code>openLoot()</code>, <code>openManual()</code>, <code>openUpdate()</code>, <code>openDiagnostics()</code>, <code>herbolario.openHerbalism(actorId, { tab })</code>, <code>enchant(actor, objeto, propiedad, tipo)</code>, <code>applyMaterial(objeto, material)</code>, <code>applyBrand(objeto, marca)</code>, <code>removeBrand(objeto, marca)</code>, <code>inscribeLore(objeto)</code>, <code>syncWeaponBane(objeto)</code>, <code>setWet(objeto, true|false)</code>, <code>tendFirearms(actor)</code>, <code>toggleGlow(objeto)</code>, <code>syncPacks({force: true})</code>, <code>renderHud()</code>, <code>reload(objeto)</code>, <code>repair(actor, objeto)</code>, <code>applyFirearmQuality(objeto, calidad)</code>, <code>llFixMalfunction(objeto)</code>, <code>llHummingbirdReload(objeto)</code>, <code>llUseHexBreaker(objeto)</code>, <code>setIntoxicationLevel(actor, nivel)</code>, <code>adjustIntoxication(actor, delta)</code>, <code>recoverIntoxication(actor, niveles)</code>, <code>refreshImportedItems({dryRun})</code>.`,
      `${B("Para tus propias armas")}: marca en la hoja del arma las propiedades del módulo (Impulso, Ejecutora…) y funcionarán automáticamente. Las que llevan valor entre paréntesis (Flexible, Impulso, Dispersión, Elemental…) lo guardan en <code>flags.${MODULE_ID}.props</code>.`
    ])
  );
  // Página unificada de Herbolario, Botica, Flora (Cap. 13) y Chult (v2.1.0)
  const floraRows = AMETHYST_FLORA_HERBS.map(h => [
    `<strong>${esc(h.name)}</strong><br><small>${esc(h.en)}</small>`,
    esc(h.env),
    esc(h.rarity === "rare" ? "Rara" : "Común"),
    `${h.price} po`,
    h.toxDC ? `${esc(h.toxicity)} (CD ${h.toxDC})` : esc(h.toxicity),
    esc(h.summary)
  ]);
  const zoneRows = Object.entries(CHULT_ZONE_TO_BIOME).map(([z, b]) => [esc(z), esc(b)]);
  const herbHtml = [
    `<div class="aa-manual-hero"><h2>Herbolario, Flora y Alcohol</h2><p>Se abre con <strong>Shift+B</strong>, con el botón de la hoja en la barra de controles o desde el panel de armas. Reúne <strong>${HAMUND_HERBS.length + AMETHYST_FLORA_HERBS.length} hierbas, plantas y hongos</strong> (${HAMUND_HERBS.length} de Hamund y sus ampliaciones, y ${AMETHYST_FLORA_HERBS.length} del Capítulo 13 de Amethyst Dragon), <em>Herbal Medicine</em>, <em>Medica Plantarum</em>, las bebidas y el motor de <strong>Alcohol &amp; Drugs</strong>. Su manual completo es <strong>Manual de Herbolario y Botica</strong>, en este mismo compendio.</p></div>`,
    `<div class="aa-manual-callout"><i class="fa-solid fa-magnifying-glass"></i><div><p><strong>Sin identificar:</strong> lo que se forrajea o se halla llega como «Hierba sin identificar», las iguales en un montón. Se identifican en la pestaña <em>Usar / Tinturas</em> con Naturaleza o Supervivencia: un intento por descanso corto y tres por descanso largo. Hasta entonces no se pueden usar, untar ni gastar en recetas.</p></div></div>`,
    `<div class="aa-manual-callout"><i class="fa-solid fa-puzzle-piece"></i><div><p><strong>Con los demás módulos:</strong> Expedición por Chult entrega aquí lo que se forrajea y dice en qué bioma están. Heridas Graves lee las hierbas curativas, el botiquín de antídotos y la intoxicación.</p></div></div>`,
    `<h3>Flora y hongos del Capítulo 13 (Amethyst Dragon · formato Hamund)</h3>`,
    `<div class="aa-manual-table-wrap"><table><thead><tr><th>Planta / Hongo</th><th>Bioma</th><th>Rareza</th><th>Precio</th><th>Toxicidad</th><th>Efecto</th></tr></thead><tbody>${floraRows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    `<h3>Mapeo automático: zonas de Chult → biomas de Hamund</h3>`,
    `<div class="aa-manual-table-wrap"><table><thead><tr><th>Zona de hexágono (ToA)</th><th>Bioma de Hamund</th></tr></thead><tbody>${zoneRows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
  ].join("");
  pages.push({
    _id: "aaManHerbolario1",
    name: "Herbolario, Flora y Chult",
    type: "text",
    title: { show: false, level: 1 },
    text: { format: 1, content: `<div class="aa-manual">${herbHtml}</div>` },
    sort: (pages.length + 1) * 100
  });


  // Página de Alcoholes, Toxicidad y Drogas (v2.2.0)
  const alcItems = AD_HERB_ITEMS.filter(i => i.alcoholDC != null).sort((a, b) => a.alcoholDC - b.alcoholDC);
  const alcRows = alcItems.map(b => [
    `<strong>${esc(b.name)}</strong><br><small>${esc(b.en || "")}</small>`,
    `CD ${b.alcoholDC}`,
    esc(b.toxicity || "—"),
    `${b.cost} po`,
    esc(b.desc || "")
  ]);
  const intoxRows = INTOXICATION_LEVELS.map(lv => [`Nivel ${lv.level}`, esc(lv.es)]);
  const addRows = Object.entries(ADDICTION_RISKS).map(([k, v]) => [esc(k), `CD ${v.dc}`, `${v.satiationDays} días`, esc(v.esPenalty)]);
  const alcHtml = [
    `<div class="aa-manual-hero"><h2>Alcoholes, Toxicidad y Drogas</h2><p>Referencia unificada de las <strong>${alcItems.length} bebidas con alcoholDC y toxicidad</strong> (Amethyst Dragon) junto con los <strong>10 niveles de Intoxicación</strong> y la <strong>Tabla de Adicción</strong> de <em>Alcohol &amp; Drugs</em>.</p></div>`,
    `<h3>Bebidas alcohólicas (Amethyst Dragon)</h3>`,
    `<div class="aa-manual-table-wrap"><table><thead><tr><th>Bebida</th><th>Alcohol CD</th><th>Toxicidad</th><th>Precio</th><th>Descripción</th></tr></thead><tbody>${alcRows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    `<h3>Niveles de Intoxicación (1–10)</h3>`,
    `<div class="aa-manual-table-wrap"><table><thead><tr><th>Nivel</th><th>Efecto</th></tr></thead><tbody>${intoxRows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    `<h3>Riesgos de Adicción</h3>`,
    `<div class="aa-manual-table-wrap"><table><thead><tr><th>Riesgo</th><th>CD</th><th>Saciedad</th><th>Penalizador abstinencia</th></tr></thead><tbody>${addRows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
  ].join("");
  pages.push({
    _id: "aaManAlcohol0001",
    name: "Alcoholes, Toxicidad y Drogas",
    type: "text",
    title: { show: false, level: 1 },
    text: { format: 1, content: `<div class="aa-manual">${alcHtml}</div>` },
    sort: (pages.length + 1) * 100
  });

  const introId = pages[0]?._id;
  for (let i = 0; i < pages.length; i++) {
    const prev = i > 0 ? pages[i - 1] : null;
    const next = i < pages.length - 1 ? pages[i + 1] : null;
    const nav = `<nav class="aa-manual-nav">`
      + `<span>${prev ? `@UUID[.${prev._id}]{← ${esc(prev.name)}}` : ""}</span>`
      + `<span class="aa-manual-nav-center">${i > 0 && introId ? `@UUID[.${introId}]{Índice}` : ""}</span>`
      + `<span>${next ? `@UUID[.${next._id}]{${esc(next.name)} →}` : ""}</span>`
      + `</nav>`;
    pages[i].text.content = pages[i].text.content.replace(/<\/div>$/, `${nav}</div>`);
  }

  return pages;
}


function enhanceManualDom(html) {
  const root = html?.[0] ?? html;
  if (!root?.querySelectorAll) return;
  for (const container of root.querySelectorAll(".aa-manual")) {
    if (container.dataset.aaManualEnhanced) continue;
    container.dataset.aaManualEnhanced = "1";

    const headings = [...container.querySelectorAll("h2")];
    if (headings.length >= 2) {
      const jump = document.createElement("div");
      jump.className = "aa-manual-jump";
      headings.forEach((h, idx) => {
        if (!h.id) h.id = `aa-man-h2-${idx}`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "aa-manual-jump-btn";
        btn.textContent = h.textContent.trim();
        btn.addEventListener("click", () => h.scrollIntoView({ behavior: "smooth", block: "start" }));
        jump.appendChild(btn);
      });
      const firstNav = container.querySelector(".aa-manual-hero, .aa-manual-callout");
      if (firstNav?.nextSibling) container.insertBefore(jump, firstNav.nextSibling);
      else container.prepend(jump);
    }

    for (const wrap of container.querySelectorAll(".aa-manual-table-wrap")) {
      // Solo las filas de la tabla del manual, no las de una tabla dentro de una descripción.
      const rows = [...wrap.querySelectorAll(":scope > table > tbody > tr")];
      if (rows.length < 8) continue;
      const bar = document.createElement("div");
      bar.className = "aa-manual-search";
      const icon = document.createElement("i");
      icon.className = "fa-solid fa-magnifying-glass";
      const input = document.createElement("input");
      input.type = "search";
      input.placeholder = loc("Manual.FilterPlaceholder");
      const count = document.createElement("span");
      count.className = "aa-manual-search-count";
      count.textContent = `${rows.length}/${rows.length}`;
      input.addEventListener("input", () => {
        const q = input.value.trim().toLowerCase();
        let shown = 0;
        for (const tr of rows) {
          const hit = !q || tr.textContent.toLowerCase().includes(q);
          tr.style.display = hit ? "" : "none";
          if (hit) shown++;
        }
        count.textContent = `${shown}/${rows.length}`;
      });
      bar.append(icon, input, count);
      wrap.parentNode.insertBefore(bar, wrap);
    }
  }
}

export function registerManual() {
  for (const hook of ["renderJournalEntrySheet", "renderJournalEntryPageSheet", "renderJournalTextPageSheet", "renderJournalSheet"]) {
    Hooks.on(hook, (_app, html) => enhanceManualDom(html));
  }
}

export function manualDoc() {
  return { _id: "aaManual00000000", name: "Armería y Botica Ampliadas — Manual", pages: manualPages(), flags: { [MODULE_ID]: { manual: true } } };
}
