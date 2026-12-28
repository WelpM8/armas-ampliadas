/**
 * La Tienda Patentada de Volo: las doce curiosidades que fabrica (o firma) él y lo que tiene de otros en el escaparate. Sus
 * reglas, en `AA.Gear.<id>`; lo que hacen solas, en `VOLO_FX`, con el formato de `magic-parts.mjs`. No salen en otras tiendas ni en
 * el botín al azar: solo las vende él. Sus libros y su instrumental son de *Heridas Graves* y sus mapas, de *Expedición por
 * Chult*: llegan por `volo-bridge.mjs` y aquí no se copian.
 */
const V = { book: "volo", folder: "volo" };

export const VOLO_GOODS = Object.freeze([
  { ...V, id: "volo-self-improving-quill", en: "Volo's Self-Improving Quill", es: "La pluma que mejora sola de Volo", cost: 180, weight: 0.1, kind: "equipment", rarity: "uncommon" },
  { ...V, id: "volo-eyewitness-spectacles", en: "Volo's Eyewitness Spectacles", es: "Las gafas de testigo presencial de Volo", cost: 350, weight: 0.2, kind: "equipment", rarity: "uncommon" },
  { ...V, id: "volo-restorative-tonic", en: "Volo's Restorative Tonic", es: "El tónico reconstituyente de Volo", cost: 75, weight: 0.5, kind: "consumable", subtype: "potion", rarity: "common" },
  { ...V, id: "volo-monster-repellent", en: "Volo's Monster Repellent (Works on Most)", es: "El repelente de monstruos de Volo (funciona con casi todos)", cost: 60, weight: 0.5, kind: "consumable", rarity: "common" },
  { ...V, id: "volo-pocket-phrasebook", en: "Volo's Pocket Phrasebook of the Jungle", es: "El librito de frases de la selva de Volo", cost: 40, weight: 0.5, kind: "equipment", rarity: "common" },
  { ...V, id: "volo-unsinkable-umbrella", en: "Volo's Unsinkable Umbrella", es: "El paraguas insumergible de Volo", cost: 300, weight: 3, kind: "equipment", rarity: "uncommon" },
  { ...V, id: "volo-critics-candle", en: "Volo's Kind Critic's Candle", es: "La vela del crítico amable de Volo", cost: 35, weight: 0.5, kind: "consumable", rarity: "common" },
  { ...V, id: "volo-truth-ometer", en: "Volo's Truth-o-Meter", es: "El verdadómetro de Volo", cost: 900, weight: 2, kind: "equipment", rarity: "uncommon" },
  { ...V, id: "volo-withdrawal-boots", en: "Volo's Boots of Strategic Withdrawal", es: "Las botas de retirada estratégica de Volo", cost: 750, weight: 2, kind: "equipment", rarity: "uncommon" },
  { ...V, id: "volo-letter-recommendation", en: "Volo's Letter of Recommendation (Blank)", es: "La carta de recomendación de Volo (en blanco)", cost: 100, weight: 0, kind: "consumable", rarity: "common" },
  { ...V, id: "volo-autobiography", en: "Volo: The Early Years (Volume One of Eleven)", es: "Volo: los primeros años (tomo uno de once)", cost: 25, weight: 6, kind: "equipment", rarity: "common" },
  { ...V, id: "volo-talking-figurine", en: "Talking Volo Figurine", es: "Figurita parlante de Volo", cost: 15, weight: 0.5, kind: "equipment", rarity: "common" }
]);

const roll = (k, opt = {}) => ({ k, type: "utility", on: "action", ...opt });
export const VOLO_FX = Object.freeze({
  "volo-self-improving-quill": { acts: [roll("voloReading", { on: "special", day: 1, fx: { adv: ["skill:prf", "skill:per"], until: ["isSkill"], secs: 600 } })] },
  "volo-eyewitness-spectacles": { passive: [["adv", "skill:inv"], ["dis", "skill:prc"]] },
  "volo-restorative-tonic": { uses: 1, recharge: "none", destroy: true, acts: [{ k: "voloTonic", type: "heal", on: "action", cost: 1, heal: [2, 4, 2] }, roll("voloAftertaste", { on: "special", roll: "1d6" })] },
  "volo-monster-repellent": { uses: 1, recharge: "none", destroy: true, acts: [roll("voloRepel", { cost: 1, roll: "1d6", fx: { mark: true, secs: 3600 } })] },
  "volo-pocket-phrasebook": { acts: [{ k: "voloPhrase", type: "check", on: "action", check: [[], 10, "int"] }] },
  "volo-unsinkable-umbrella": { acts: [roll("voloUmbrella", { on: "special", day: 1, roll: "3d6" })] },
  "volo-critics-candle": { uses: 1, recharge: "none", destroy: true, acts: [roll("voloCandle", { cost: 1, fx: { adv: ["skill:prf"], secs: 3600 } })] },
  "volo-truth-ometer": { uses: 3, recharge: "1d3", acts: [roll("voloTruth", { cost: 1, range: 30 })] },
  "volo-withdrawal-boots": { acts: [roll("voloWithdraw", { on: "bonus", short: 1, fx: { raw: [["system.attributes.movement.walk", "multiply", "2"]], until: ["turnStart"], rounds: 1 } })] },
  "volo-letter-recommendation": { uses: 1, recharge: "none", destroy: true, acts: [roll("voloLetter", { cost: 1, fx: { adv: ["check:cha"], until: ["isCheck", "isSkill"], secs: 600 } })] },
  "volo-autobiography": { acts: [{ k: "voloReadAloud", type: "save", on: "special", rest: 1, area: ["radius", 20], save: ["con", 10], fx: { statuses: ["unconscious"], secs: 600, target: true } }] },
  "volo-talking-figurine": { acts: [roll("voloPhraseSix", { roll: "1d6" }), { k: "voloDecoy", type: "save", on: "action", range: 30, save: ["wis", 11], fx: { dis: ["skill:prc"], until: ["turnEnd"], rounds: 1, target: true } }] }
});

export const VOLO_ICONS = Object.freeze({
  "volo-self-improving-quill": "icons/sundries/writing/inkwell-blue.webp",
  "volo-eyewitness-spectacles": "icons/equipment/head/goggles-leather-yellow.webp",
  "volo-restorative-tonic": "icons/consumables/potions/bottle-round-label-cork-yellow.webp",
  "volo-monster-repellent": "icons/consumables/potions/bottle-spray-blue.webp",
  "volo-pocket-phrasebook": "icons/sundries/books/book-worn-brown.webp",
  "volo-unsinkable-umbrella": "icons/skills/movement/feet-winged-boots-blue.webp",
  "volo-critics-candle": "icons/sundries/lights/candle-unlit-white.webp",
  "volo-truth-ometer": "icons/tools/navigation/compass-brass-blue-red.webp",
  "volo-withdrawal-boots": "icons/equipment/feet/boots-leather-red.webp",
  "volo-letter-recommendation": "icons/skills/social/diplomacy-writing-letter.webp",
  "volo-autobiography": "icons/sundries/books/book-red-exclamation.webp",
  "volo-talking-figurine": "icons/commodities/treasure/token-engraved-blue.webp"
});

/** De otros libros, lo que Volo pondría en el escaparate: rarezas, disfraces y recuerdos de viaje. */
export const VOLO_SHELF = Object.freeze([
  "ad-keth", "ad-mirror-hand", "moonrod", "death-whistle", "tear-away-clothes", "folding-ladder", "kama-ikada", "mizugumo", "hito-washi", "fimr-glow-dust", "fimr-moon-ink", "fimr-shrunken-head",
  "fimr-pengik-memory-beads", "fimr-brigade-bucket", "fimr-aros-unforgettable-mark", "fimr-wand-distraction", "ll-pocket-dragon", "toh-elven-adaptive-leaves", "toh-glidecloak", "toh-heartglow-lantern", "toh-campaign-field-tent"
]);
