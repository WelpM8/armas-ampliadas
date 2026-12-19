/**
 * Nybor's Tome of Enchantments (J. A. Valeur / Eventyr Games).
 * 33 armaduras/escudos mágicos únicos (Cap. 2), 33 armas mágicas únicas (Cap. 3)
 * y catálogo de encantamientos por prefijos, sufijos, comunes y maldiciones (Cap. 1 y 5).
 */

export const NYBOR_ARMORS = Object.freeze([
  {
    id: "nyb-abyssal-plate", en: "Abyssal Plate", es: "Armadura de placas abisal",
    kind: "armor", category: "heavy", base: "plate", ac: 18, dexMax: 0, str: 15,
    props: ["stealthDisadvantage", "mgc"], cost: 3500, weight: 65, rarity: "rare", attunement: "required",
    book: "nybor", cursed: true
  },
  {
    id: "nyb-any-armor", en: "Any Armor", es: "Armadura camaleónica (Any Armor)",
    kind: "armor", category: "medium", base: "breastplate", ac: 14, dexMax: 2, str: 0,
    props: ["mgc"], cost: 2800, weight: 20, rarity: "rare", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-battlemages-armor", en: "Battlemage's Armor", es: "Armadura del mago de batalla",
    kind: "armor", category: "light", base: "studded", ac: 12, dexMax: null, str: 0,
    props: ["mgc"], cost: 14000, weight: 13, rarity: "veryRare", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-birds-cage", en: "Bird's Cage", es: "Jaula del ave",
    kind: "armor", category: "medium", base: "breastplate", ac: 14, dexMax: 2, str: 0,
    props: ["mgc"], cost: 800, weight: 20, rarity: "uncommon", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor", cursed: true
  },
  {
    id: "nyb-bulls-eye", en: "Bull's Eye", es: "Escudo diana (Bull's Eye)",
    kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0,
    props: ["mgc"], cost: 2600, weight: 6, rarity: "rare", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-constructs-armor", en: "Construct's Armor", es: "Armadura del constructo",
    kind: "armor", category: "medium", base: "halfplate", ac: 15, dexMax: 2, str: 0,
    props: ["stealthDisadvantage", "mgc"], cost: 16000, weight: 40, rarity: "veryRare", attunement: "required",
    book: "nybor"
  },
  {
    id: "nyb-darksteel-ring-mail", en: "Darksteel Ring Mail", es: "Cota de anillas de acero oscuro",
    kind: "armor", category: "heavy", base: "ringmail", ac: 14, dexMax: 0, str: 0,
    props: ["stealthDisadvantage", "mgc"], cost: 450, weight: 40, rarity: "uncommon", attunement: "",
    book: "nybor"
  },
  {
    id: "nyb-djinnis-plate", en: "Djinni's Plate", es: "Armadura de placas del djinn",
    kind: "armor", category: "heavy", base: "plate", ac: 18, dexMax: 0, str: 15,
    props: ["stealthDisadvantage", "mgc"], cost: 3800, weight: 65, rarity: "rare", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-doppelganger-leather", en: "Doppelganger Leather", es: "Cuero de doppelganger",
    kind: "armor", category: "light", base: "leather", ac: 11, dexMax: null, str: 0,
    props: ["mgc"], cost: 500, weight: 10, rarity: "uncommon", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-dragonscale-plate", en: "Dragonscale Plate", es: "Placas de escamas de dragón",
    kind: "armor", category: "heavy", base: "plate", ac: 18, dexMax: 0, str: 15,
    props: ["stealthDisadvantage", "mgc"], cost: 18000, weight: 65, rarity: "veryRare", attunement: "required",
    uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-elusive-armor", en: "Elusive Armor", es: "Armadura elusiva",
    kind: "armor", category: "light", base: "studded", ac: 12, dexMax: null, str: 0,
    props: ["mgc"], cost: 14000, weight: 13, rarity: "veryRare", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-half-plate-empathy", en: "Half Plate of Empathy", es: "Semiplacas de empatía",
    kind: "armor", category: "medium", base: "halfplate", ac: 15, dexMax: 2, str: 0,
    props: ["stealthDisadvantage", "mgc"], cost: 1100, weight: 40, rarity: "uncommon", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor", cursed: true
  },
  {
    id: "nyb-feyguard", en: "Feyguard", es: "Guardia feérica (Feyguard)",
    kind: "armor", category: "light", base: "leather", ac: 11, dexMax: null, str: 0, magicalBonus: 2,
    props: ["mgc"], cost: 45000, weight: 10, rarity: "legendary", attunement: "required",
    uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-ghostscale", en: "Ghostscale", es: "Escamas espectrales (Ghostscale)",
    kind: "armor", category: "medium", base: "scalemail", ac: 14, dexMax: 2, str: 0, magicalBonus: 2,
    props: ["stealthDisadvantage", "mgc"], cost: 48000, weight: 4.5, rarity: "legendary", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-gnomish-chain", en: "Gnomish Chain", es: "Camisote gnómico",
    kind: "armor", category: "medium", base: "chainshirt", ac: 13, dexMax: 2, str: 0,
    props: ["mgc"], cost: 13500, weight: 20, rarity: "veryRare", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor", cursed: true
  },
  {
    id: "nyb-golems-stone-splint", en: "Golem's Stone Splint", es: "Armadura de bandas pétrea del gólem",
    kind: "armor", category: "heavy", base: "splint", ac: 17, dexMax: 0, str: 15, magicalBonus: 1,
    props: ["stealthDisadvantage", "mgc"], cost: 15000, weight: 60, rarity: "veryRare", attunement: "required",
    book: "nybor", cursed: true
  },
  {
    id: "nyb-illithids-crest", en: "Illithid's Crest", es: "Blasón del ilícido",
    kind: "armor", category: "medium", base: "breastplate", ac: 14, dexMax: 2, str: 0,
    props: ["mgc"], cost: 14500, weight: 20, rarity: "veryRare", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-leather-invisibility", en: "Leather of Invisibility", es: "Cuero de invisibilidad",
    kind: "armor", category: "light", base: "leather", ac: 11, dexMax: null, str: 0,
    props: ["mgc"], cost: 500, weight: 10, rarity: "uncommon", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-legion-steady-shield", en: "Legion Steady Shield", es: "Escudo firme de la legión",
    kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0,
    props: ["mgc"], cost: 2500, weight: 6, rarity: "rare", attunement: "",
    book: "nybor"
  },
  {
    id: "nyb-magnetic-chain-mail", en: "Magnetic Chain Mail", es: "Cota de mallas magnética",
    kind: "armor", category: "heavy", base: "chainmail", ac: 16, dexMax: 0, str: 13,
    props: ["stealthDisadvantage", "mgc"], cost: 480, weight: 55, rarity: "uncommon", attunement: "",
    book: "nybor"
  },
  {
    id: "nyb-mirror-shield", en: "Mirror Shield", es: "Escudo espejo",
    kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0,
    props: ["mgc"], cost: 3000, weight: 6, rarity: "rare", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-plate-savior", en: "Plate of the Savior", es: "Placas del salvador",
    kind: "armor", category: "heavy", base: "plate", ac: 18, dexMax: 0, str: 15, magicalBonus: 2,
    props: ["stealthDisadvantage", "mgc"], cost: 50000, weight: 65, rarity: "legendary", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-protective-shield", en: "Protective Shield", es: "Escudo protector",
    kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0,
    props: ["mgc"], cost: 420, weight: 6, rarity: "uncommon", attunement: "",
    book: "nybor"
  },
  {
    id: "nyb-quicksilver-cuirass", en: "Quicksilver Cuirass", es: "Coraza de azogue",
    kind: "armor", category: "medium", base: "breastplate", ac: 14, dexMax: 2, str: 0,
    props: ["mgc"], cost: 16500, weight: 10, rarity: "veryRare", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-rearguards-chain", en: "Rearguard's Chain", es: "Cota de la retaguardia",
    kind: "armor", category: "heavy", base: "chainmail", ac: 16, dexMax: 0, str: 13, magicalBonus: 1,
    props: ["stealthDisadvantage", "mgc"], cost: 15000, weight: 55, rarity: "veryRare", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-scale-mail-gorgon", en: "Scale Mail of the Gorgon", es: "Cota de escamas de la gorgona",
    kind: "armor", category: "medium", base: "scalemail", ac: 14, dexMax: 2, str: 0,
    props: ["stealthDisadvantage", "mgc"], cost: 2800, weight: 45, rarity: "rare", attunement: "required",
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor", cursed: true
  },
  {
    id: "nyb-scorn", en: "Scorn", es: "Desdén (Scorn)",
    kind: "armor", category: "medium", base: "chainshirt", ac: 13, dexMax: 2, str: 0,
    props: ["mgc"], cost: 2700, weight: 20, rarity: "rare", attunement: "required",
    book: "nybor"
  },
  {
    id: "nyb-shadowtop-leather", en: "Shadowtop Leather", es: "Cuero de copasombría",
    kind: "armor", category: "light", base: "leather", ac: 11, dexMax: null, str: 0,
    props: ["mgc"], cost: 450, weight: 10, rarity: "uncommon", attunement: "",
    book: "nybor"
  },
  {
    id: "nyb-solars-half-plate", en: "Solar's Half Plate", es: "Semiplacas del solar",
    kind: "armor", category: "medium", base: "halfplate", ac: 15, dexMax: 2, str: 0, magicalBonus: 1,
    props: ["stealthDisadvantage", "mgc"], cost: 16000, weight: 40, rarity: "veryRare", attunement: "required",
    uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-spellplate", en: "Spellplate", es: "Placas hechizadas (Spellplate)",
    kind: "armor", category: "heavy", base: "plate", ac: 18, dexMax: 0, str: 15,
    props: ["stealthDisadvantage", "mgc"], cost: 3600, weight: 65, rarity: "rare", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-splint-shark", en: "Splint of the Shark", es: "Bandas del tiburón",
    kind: "armor", category: "heavy", base: "splint", ac: 17, dexMax: 0, str: 15,
    props: ["stealthDisadvantage", "mgc"], cost: 2800, weight: 60, rarity: "rare", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-third-eye-shield", en: "Third Eye Shield", es: "Escudo del tercer ojo",
    kind: "shield", category: "shield", base: "shield", ac: 2, dexMax: null, str: 0,
    props: ["mgc"], cost: 2800, weight: 6, rarity: "rare", attunement: "required",
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-trolls-hide", en: "Troll's Hide", es: "Piel de trol",
    kind: "armor", category: "medium", base: "hide", ac: 12, dexMax: 2, str: 0,
    props: ["mgc"], cost: 500, weight: 12, rarity: "uncommon", attunement: "required",
    book: "nybor"
  }
]);

export const NYBOR_WEAPONS = Object.freeze([
  {
    id: "nyb-brightcheer", en: "Brightcheer", es: "Brilloalegre (Brightcheer)",
    kind: "weapon", category: "martialM", base: "longsword", weight: 3, cost: 16000, rarity: "veryRare", attunement: "required", magicalBonus: 1,
    damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" },
    uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-damnation", en: "Damnation", es: "Condenación (Damnation)",
    kind: "weapon", category: "martialM", base: "greatsword", weight: 6, cost: 15500, rarity: "veryRare", attunement: "required",
    damage: { number: 2, die: 6, types: ["slashing"] }, props: ["hvy", "two", "mgc"],
    uses: { max: "5", recovery: [] }, book: "nybor"
  },
  {
    id: "nyb-deflecting-club", en: "Deflecting Club", es: "Clava deflectora",
    kind: "weapon", category: "simpleM", base: "club", weight: 2, cost: 400, rarity: "uncommon", attunement: "",
    damage: { number: 1, die: 4, types: ["bludgeoning"] }, props: ["lgt", "mgc"], book: "nybor"
  },
  {
    id: "nyb-devils-night", en: "Devil's Night", es: "Noche del diablo",
    kind: "weapon", category: "martialM", base: "morningstar", weight: 4, cost: 14500, rarity: "veryRare", attunement: "required",
    damage: { number: 1, die: 8, types: ["piercing"] }, props: ["mgc"],
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-duergars-war-pick", en: "Duergar's War Pick", es: "Pico de guerra del duergar",
    kind: "weapon", category: "martialM", base: "warpick", weight: 2, cost: 2600, rarity: "rare", attunement: "required",
    damage: { number: 1, die: 8, types: ["piercing"] }, props: ["mgc"],
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-executioners-axe", en: "Executioner's Axe", es: "Hacha del verdugo",
    kind: "weapon", category: "martialM", base: "greataxe", weight: 7, cost: 480, rarity: "uncommon", attunement: "required",
    damage: { number: 1, die: 12, types: ["slashing"] }, props: ["hvy", "two", "mgc"], book: "nybor"
  },
  {
    id: "nyb-false-shot", en: "False Shot", es: "Tiro falso (False Shot)",
    kind: "weapon", category: "simpleR", base: "lightcrossbow", weight: 5, cost: 15000, rarity: "veryRare", attunement: "required",
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 80, long: 320 }, props: ["amm", "lod", "two", "mgc"], book: "nybor"
  },
  {
    id: "nyb-generals-bow", en: "General's Bow", es: "Arco del general",
    kind: "weapon", category: "martialR", base: "longbow", weight: 2, cost: 2800, rarity: "rare", attunement: "required",
    damage: { number: 1, die: 8, types: ["piercing"] }, range: { value: 150, long: 600 }, props: ["amm", "hvy", "two", "mgc"],
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-godsend", en: "Godsend", es: "Dádiva divina (Godsend)",
    kind: "weapon", category: "simpleR", base: "shortbow", weight: 2, cost: 2700, rarity: "rare", attunement: "",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 80, long: 320 }, props: ["amm", "two", "mgc"], book: "nybor"
  },
  {
    id: "nyb-grudgebearer", en: "Grudgebearer", es: "Portarrencores (Grudgebearer)",
    kind: "weapon", category: "martialM", base: "halberd", weight: 6, cost: 48000, rarity: "legendary", attunement: "required", magicalBonus: 2,
    damage: { number: 1, die: 10, types: ["slashing"] }, props: ["hvy", "rch", "two", "mgc"], book: "nybor"
  },
  {
    id: "nyb-haunt", en: "Haunt", es: "Espectro (Haunt)",
    kind: "weapon", category: "simpleR", base: "dart", weight: 0.25, cost: 450, rarity: "uncommon", attunement: "required",
    damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "thr", "mgc"],
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-imp-sting", en: "Imp Sting", es: "Aguijón de diablillo",
    kind: "weapon", category: "martialM", base: "shortsword", weight: 2, cost: 3200, rarity: "rare", attunement: "required",
    damage: { number: 1, die: 6, types: ["piercing"] }, props: ["fin", "lgt", "mgc"],
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-keen-flail-luck", en: "Keen Flail of Luck", es: "Mayal afilado de la suerte",
    kind: "weapon", category: "martialM", base: "flail", weight: 0.2, cost: 2900, rarity: "rare", attunement: "required",
    damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["mgc"],
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-longsword-hope", en: "Longsword of Hope", es: "Espada larga de esperanza",
    kind: "weapon", category: "martialM", base: "longsword", weight: 3, cost: 480, rarity: "uncommon", attunement: "required",
    damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" },
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-mindshear", en: "Mindshear", es: "Cizallamentes (Mindshear)",
    kind: "weapon", category: "martialM", base: "morningstar", weight: 4, cost: 16500, rarity: "veryRare", attunement: "required",
    damage: { number: 1, die: 8, types: ["piercing"] }, props: ["mgc"],
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-nullify", en: "Nullify", es: "Anulador (Nullify)",
    kind: "weapon", category: "simpleM", base: "quarterstaff", weight: 4, cost: 16000, rarity: "veryRare", attunement: "required",
    damage: { number: 1, die: 6, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d8" },
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-nybor", en: "Nybor", es: "Nybor (Daga consciente)",
    kind: "weapon", category: "simpleM", base: "dagger", weight: 1, cost: 50000, rarity: "legendary", attunement: "required", magicalBonus: 2,
    damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc"],
    book: "nybor"
  },
  {
    id: "nyb-nycaloth-claw", en: "Nycaloth Claw", es: "Garra de nycaloth",
    kind: "weapon", category: "simpleM", base: "dagger", weight: 1, cost: 2800, rarity: "rare", attunement: "required", magicalBonus: 1,
    damage: { number: 1, die: 4, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["fin", "lgt", "thr", "mgc"],
    book: "nybor"
  },
  {
    id: "nyb-petrifying-whip", en: "Petrifying Whip", es: "Látigo petrificante",
    kind: "weapon", category: "martialM", base: "whip", weight: 3, cost: 450, rarity: "uncommon", attunement: "",
    damage: { number: 1, die: 4, types: ["slashing"] }, props: ["fin", "rch", "mgc"], book: "nybor"
  },
  {
    id: "nyb-phaseblade", en: "Phaseblade", es: "Hoja de fase (Phaseblade)",
    kind: "weapon", category: "martialM", base: "longsword", weight: 3, cost: 50000, rarity: "legendary", attunement: "required", magicalBonus: 2,
    damage: { number: 1, die: 8, types: ["slashing"] }, props: ["ver", "mgc"], values: { ver: "1d10" },
    uses: { max: "5", recovery: [] }, book: "nybor"
  },
  {
    id: "nyb-polymorph-greatclub", en: "Polymorph Greatclub", es: "Gran clava polimorfadora",
    kind: "weapon", category: "simpleM", base: "greatclub", weight: 10, cost: 450, rarity: "uncommon", attunement: "",
    damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["two", "mgc"], book: "nybor"
  },
  {
    id: "nyb-rapier-haste", en: "Rapier of Haste", es: "Estoque de celeridad",
    kind: "weapon", category: "martialM", base: "rapier", weight: 2, cost: 16500, rarity: "veryRare", attunement: "required", magicalBonus: 1,
    damage: { number: 1, die: 8, types: ["piercing"] }, props: ["fin", "mgc"],
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-sacred-mace", en: "Sacred Mace", es: "Maza sagrada",
    kind: "weapon", category: "simpleM", base: "mace", weight: 4, cost: 2600, rarity: "rare", attunement: "required",
    damage: { number: 1, die: 6, types: ["bludgeoning"] }, props: ["mgc"],
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-scourge-phlegethos", en: "Scourge of Phlegethos", es: "Azote de Flegetos",
    kind: "weapon", category: "martialM", base: "warhammer", weight: 4, cost: 2800, rarity: "rare", attunement: "required",
    damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d10" },
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-siegebreaker", en: "Siegebreaker", es: "Rompeasedios (Siegebreaker)",
    kind: "weapon", category: "martialM", base: "maul", weight: 10, cost: 480, rarity: "uncommon", attunement: "",
    damage: { number: 2, die: 6, types: ["bludgeoning"] }, props: ["hvy", "two", "mgc"], book: "nybor"
  },
  {
    id: "nyb-snowstorm", en: "Snowstorm", es: "Tormenta de nieve",
    kind: "weapon", category: "simpleR", base: "shortbow", weight: 2, cost: 2800, rarity: "rare", attunement: "required",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 80, long: 320 }, props: ["amm", "two", "mgc"],
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-soldiers-rest", en: "Soldier's Rest", es: "Descanso del soldado",
    kind: "weapon", category: "simpleM", base: "spear", weight: 3, cost: 14500, rarity: "veryRare", attunement: "required",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["thr", "ver", "mgc"], values: { ver: "1d8" },
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-strife", en: "Strife", es: "Discordia (Strife)",
    kind: "weapon", category: "simpleM", base: "sickle", weight: 2, cost: 2800, rarity: "rare", attunement: "required",
    damage: { number: 1, die: 4, types: ["slashing"] }, props: ["lgt", "foc", "mgc"],
    uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-rising-sun", en: "The Rising Sun", es: "El Sol Naciente",
    kind: "weapon", category: "martialM", base: "warhammer", weight: 2, cost: 500, rarity: "uncommon", attunement: "required",
    damage: { number: 1, die: 8, types: ["bludgeoning"] }, props: ["ver", "mgc"], values: { ver: "1d10" },
    uses: { max: "3", recovery: [] }, book: "nybor"
  },
  {
    id: "nyb-thunderous-maul", en: "Thunderous Maul", es: "Mazo atronador",
    kind: "weapon", category: "martialM", base: "maul", weight: 10, cost: 15000, rarity: "veryRare", attunement: "required",
    damage: { number: 2, die: 6, types: ["bludgeoning"] }, props: ["hvy", "two", "mgc"],
    uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  },
  {
    id: "nyb-war-mages-blade", en: "War Mage's Blade", es: "Hoja del mago de guerra",
    kind: "weapon", category: "martialM", base: "greatsword", weight: 6, cost: 480, rarity: "uncommon", attunement: "required",
    damage: { number: 2, die: 6, types: ["slashing"] }, props: ["hvy", "two", "foc", "mgc"], book: "nybor"
  },
  {
    id: "nyb-watchers-trident", en: "Watcher's Trident", es: "Tridente del vigía",
    kind: "weapon", category: "martialM", base: "trident", weight: 4, cost: 450, rarity: "uncommon", attunement: "required",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 20, long: 60 }, props: ["thr", "ver", "mgc"], values: { ver: "1d8" },
    book: "nybor"
  },
  {
    id: "nyb-whisper", en: "Whisper", es: "Susurro (Whisper)",
    kind: "weapon", category: "martialR", base: "handcrossbow", weight: 3, cost: 14500, rarity: "veryRare", attunement: "required",
    damage: { number: 1, die: 6, types: ["piercing"] }, range: { value: 30, long: 120 }, props: ["amm", "lgt", "lod", "mgc"],
    uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor"
  }
]);


export const NYBOR_WONDROUS = Object.freeze([
  { id: "nyb-adepts-ring", en: "Adept's Ring", es: "Anillo del adepto", kind: "equipment", folder: "gear", weight: 0.1, cost: 450, rarity: "uncommon", attunement: "required", props: ["mgc"], uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-archfeys-amulet", en: "Archfey's Amulet", es: "Amuleto de la archihada", kind: "equipment", folder: "gear", weight: 0.2, cost: 48000, rarity: "legendary", attunement: "required", props: ["mgc"], uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-ascetics-bracers", en: "Ascetic's Bracers", es: "Brazales del asceta", kind: "equipment", folder: "gear", weight: 1, cost: 15000, rarity: "veryRare", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-bards-cap-charm", en: "Bard's Cap of Charm", es: "Gorro de encanto del bardo", kind: "equipment", folder: "gear", weight: 0.5, cost: 2600, rarity: "rare", attunement: "required", props: ["mgc"], uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-battle-masters-boots", en: "Battle Master's Boots of Haste", es: "Botas de celeridad del maestro de batalla", kind: "equipment", folder: "gear", weight: 2, cost: 16000, rarity: "veryRare", attunement: "required", props: ["mgc"], uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-chieftains-headdress", en: "Chieftain's Headdress", es: "Tocado del caudillo", kind: "equipment", folder: "gear", weight: 3, cost: 2800, rarity: "rare", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-cloak-command", en: "Cloak of Command", es: "Capa del mando", kind: "equipment", folder: "gear", weight: 2, cost: 480, rarity: "uncommon", attunement: "required", props: ["mgc"], uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-constructs-helm", en: "Construct's Helm of Nullification", es: "Yelmo de anulación del constructo", kind: "equipment", folder: "gear", weight: 4, cost: 15500, rarity: "veryRare", attunement: "required", props: ["mgc"], uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-empowering-rod", en: "Empowering Rod", es: "Vara potenciadora", kind: "equipment", folder: "gear", weight: 2, cost: 450, rarity: "uncommon", attunement: "", props: ["mgc", "foc"], book: "nybor" },
  { id: "nyb-fleet-foot-boots", en: "Fleet-Foot Boots", es: "Botas pies ligeros", kind: "equipment", folder: "gear", weight: 1, cost: 14500, rarity: "veryRare", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-fighters-belt", en: "Fighter's Belt", es: "Cinturón del guerrero", kind: "equipment", folder: "gear", weight: 1, cost: 450, rarity: "uncommon", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-gloves-yellow-rose", en: "Gloves of the Yellow Rose", es: "Guantes de la rosa amarilla", kind: "equipment", folder: "gear", weight: 0.5, cost: 450, rarity: "uncommon", attunement: "", props: ["mgc"], uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-healthy-ring-restoration", en: "Healthy Ring of Restoration", es: "Anillo saludable de restauración", kind: "equipment", folder: "gear", weight: 0.1, cost: 14500, rarity: "veryRare", attunement: "required", props: ["mgc"], uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-heart-agathys", en: "Heart of Agathys", es: "Corazón de Agathys", kind: "equipment", folder: "gear", weight: 0.2, cost: 2800, rarity: "rare", attunement: "required", props: ["mgc"], uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-hunters-cloak", en: "Hunter's Cloak", es: "Capa del cazador", kind: "equipment", folder: "gear", weight: 2, cost: 15000, rarity: "veryRare", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-lathanders-light", en: "Lathander's Light", es: "Luz de Lathander", kind: "equipment", folder: "gear", weight: 0.2, cost: 2600, rarity: "rare", attunement: "required", props: ["mgc", "foc"], book: "nybor" },
  { id: "nyb-life-clerics-bracelet", en: "Life Cleric's Bracelet", es: "Brazalete del clérigo de la vida", kind: "equipment", folder: "gear", weight: 0.2, cost: 450, rarity: "uncommon", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-lore-bards-violin", en: "Lore Bard's Scornful Violin", es: "Violín desdeñoso del bardo del conocimiento", kind: "equipment", folder: "gear", weight: 1, cost: 2700, rarity: "rare", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-magejacket", en: "Magejacket", es: "Chaqueta de mago (Magejacket)", kind: "equipment", folder: "gear", weight: 3, cost: 15500, rarity: "veryRare", attunement: "required", props: ["mgc"], uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-mask-shadows", en: "Mask of Shadows", es: "Máscara de las sombras", kind: "equipment", folder: "gear", weight: 0.5, cost: 48000, rarity: "legendary", attunement: "required", props: ["mgc"], uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-masters-staff", en: "Master's Staff", es: "Bastón del maestro", kind: "equipment", folder: "gear", weight: 4, cost: 50000, rarity: "legendary", attunement: "required", props: ["mgc", "foc"], uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-moonstone-pendant", en: "Moonstone Pendant", es: "Colgante de piedra lunar", kind: "equipment", folder: "gear", weight: 0.2, cost: 2800, rarity: "rare", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-phantasmal-pendant", en: "Phantasmal Pendant", es: "Colgante fantasmal", kind: "equipment", folder: "gear", weight: 0.2, cost: 450, rarity: "uncommon", attunement: "required", props: ["mgc"], uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor", cursed: true },
  { id: "nyb-ring-asmodeus", en: "Ring of Asmodeus", es: "Anillo de Asmodeo", kind: "equipment", folder: "gear", weight: 0.1, cost: 450, rarity: "uncommon", attunement: "required", props: ["mgc"], book: "nybor", cursed: true },
  { id: "nyb-ring-feather", en: "Ring of the Feather", es: "Anillo de la pluma", kind: "equipment", folder: "gear", weight: 0.1, cost: 2800, rarity: "rare", attunement: "required", props: ["mgc"], uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-rogues-ring", en: "Rogue's Ring", es: "Anillo del pícaro", kind: "equipment", folder: "gear", weight: 0.1, cost: 480, rarity: "uncommon", attunement: "required", props: ["mgc"], uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-shirt-undying", en: "Shirt of the Undying", es: "Camisa del imperecedero", kind: "equipment", folder: "gear", weight: 1, cost: 480, rarity: "uncommon", attunement: "required", props: ["mgc"], uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-spell-duelists-rod", en: "Spell Duelist's Rod of Shielding", es: "Vara de escudo del duelista de conjuros", kind: "equipment", folder: "gear", weight: 2, cost: 16000, rarity: "veryRare", attunement: "required", props: ["mgc", "foc"], uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-staff-dragon-magus", en: "Staff of the Dragon Magus", es: "Bastón del mago dragón", kind: "equipment", folder: "gear", weight: 4, cost: 16000, rarity: "veryRare", attunement: "required", props: ["mgc", "foc"], uses: { max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" },
  { id: "nyb-torms-gauntlet", en: "Torm's Gauntlet", es: "Guantelete de Torm", kind: "equipment", folder: "gear", weight: 2, cost: 2700, rarity: "rare", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-valor-bards-bracers", en: "Valor Bard's Bracers", es: "Brazales del bardo del valor", kind: "equipment", folder: "gear", weight: 1, cost: 450, rarity: "uncommon", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-war-casters-circlet", en: "War Caster's Blueleaf Circlet", es: "Diadema de corteza azul del lanzador bélico", kind: "equipment", folder: "gear", weight: 0.5, cost: 16500, rarity: "veryRare", attunement: "required", props: ["mgc"], book: "nybor" },
  { id: "nyb-worms-boots-far-step", en: "Worm's Boots of the Far Step", es: "Botas del gusano de paso lejano", kind: "equipment", folder: "gear", weight: 2, cost: 2800, rarity: "rare", attunement: "required", props: ["mgc"], uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }, book: "nybor" }
]);

export const NYBOR_GEMDUST = Object.freeze([
  { id: "nyb-gemdust-common", en: "Common Gemdust (Common)", es: "Polvo de gemas común (Común)", cost: 10, weight: 0.1, kind: "loot", folder: "materials", rarity: "common", book: "nybor", forNybor: "common" },
  { id: "nyb-gemdust-uncommon", en: "Fine Gemdust (Uncommon)", es: "Polvo de gemas fino (Infrecuente)", cost: 100, weight: 0.1, kind: "loot", folder: "materials", rarity: "uncommon", book: "nybor", forNybor: "uncommon" },
  { id: "nyb-gemdust-rare", en: "Arcane Gemdust (Rare)", es: "Polvo de gemas arcano (Raro)", cost: 1000, weight: 0.1, kind: "loot", folder: "materials", rarity: "rare", book: "nybor", forNybor: "rare" }
]);

export const NYBOR_ITEMS = Object.freeze([...NYBOR_ARMORS, ...NYBOR_WEAPONS]);

/**
 * Escala de costes de Nybor (Cap. 1):
 * - Común: 75 po (fabricar: 60 po, 5 días)
 * - 1.er encantamiento: Infrecuente 250 po (fabricar 200 po, 10 días) | Raro (Mayor) 2.500 po (fabricar 2.000 po, 50 días)
 * - 2.º encantamiento: Infrecuente 1.500 po (fabricar 1.200 po, 25 días) | Raro (Mayor) 5.000 po (fabricar 4.000 po, 75 días)
 * - 3.er encantamiento: Infrecuente 5.000 po (fabricar 4.000 po, 50 días) | Raro (Mayor) 10.000 po (fabricar 8.000 po, 100 días)
 */
export const NYBOR_COST_TABLE = Object.freeze({
  common: { buy: 75, craft: 60, days: 5 },
  uncommon: [
    { buy: 250, craft: 200, days: 10 },
    { buy: 1500, craft: 1200, days: 25 },
    { buy: 5000, craft: 4000, days: 50 }
  ],
  rare: [
    { buy: 2500, craft: 2000, days: 50 },
    { buy: 5000, craft: 4000, days: 75 },
    { buy: 10000, craft: 8000, days: 100 }
  ],
  curse: { buy: 0, craft: 0, days: 1 }
});

export const NYBOR_CREATURE_TYPES = Object.freeze([
  "aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey",
  "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"
]);

export const NYBOR_ENCHANTS = Object.freeze([
  // --- Prefijos de Armas (Infrecuente + Mayor/Raro) ---
  { key: "keen", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "vicious", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "flaming", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "freezing", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "shocking", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "corrosive", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "booming", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "sacred", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "profane", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "executioner", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "foeSlayer", kind: "prefix", targets: ["weapon"], hasGreater: true, choice: "creature" },
  { key: "ambushing", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "avenger", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "momentous", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "berserker", kind: "prefix", targets: ["weapon"], hasGreater: true, meleeOnly: true },
  { key: "blinding", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "petrifying", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "disruptive", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "mageSlayer", kind: "prefix", targets: ["weapon"], hasGreater: true },
  { key: "thrower", kind: "prefix", targets: ["weapon"], hasGreater: true, meleeOnly: true },
  { key: "answering", kind: "prefix", targets: ["weapon"], hasGreater: true, meleeOnly: true },
  { key: "warMage", kind: "prefix", targets: ["weapon"], hasGreater: true },

  // --- Prefijos de Armaduras y Escudos ---
  { key: "adamantine", kind: "prefix", targets: ["armor"], hasGreater: true },
  { key: "mithral", kind: "prefix", targets: ["armor"], hasGreater: false },
  { key: "arrowCatching", kind: "prefix", targets: ["shield"], hasGreater: true },
  { key: "foeGuard", kind: "prefix", targets: ["armor", "shield"], hasGreater: true, choice: "creature" },
  { key: "djinni", kind: "prefix", targets: ["armor", "shield"], hasGreater: true },
  { key: "efreeti", kind: "prefix", targets: ["armor", "shield"], hasGreater: true },
  { key: "marid", kind: "prefix", targets: ["armor", "shield"], hasGreater: true },
  { key: "illithid", kind: "prefix", targets: ["armor", "shield"], hasGreater: true },
  { key: "troll", kind: "prefix", targets: ["armor"], hasGreater: true },
  { key: "watcher", kind: "prefix", targets: ["weapon", "armor", "shield"], hasGreater: true },
  { key: "skirmisher", kind: "prefix", targets: ["armor"], hasGreater: true },
  { key: "protective", kind: "prefix", targets: ["shield"], hasGreater: true },
  { key: "darksteel", kind: "prefix", targets: ["armor"], hasGreater: true },
  { key: "dragonscale", kind: "prefix", targets: ["armor"], hasGreater: true },
  { key: "displacer", kind: "prefix", targets: ["armor"], hasGreater: true },
  { key: "glamoured", kind: "prefix", targets: ["armor"], hasGreater: true },
  { key: "shadowtop", kind: "prefix", targets: ["armor"], hasGreater: true },
  { key: "bashing", kind: "prefix", targets: ["shield"], hasGreater: true },
  { key: "healthy", kind: "prefix", targets: ["armor"], hasGreater: true },

  // --- Sufijos ---
  { key: "ofPower", kind: "suffix", targets: ["weapon"], hasGreater: true },
  { key: "ofDefense", kind: "suffix", targets: ["armor", "shield"], hasGreater: true },
  { key: "ofVengeance", kind: "suffix", targets: ["armor", "shield"], hasGreater: true },
  { key: "ofLuck", kind: "suffix", targets: ["weapon", "armor", "shield"], hasGreater: true },
  { key: "ofHaste", kind: "suffix", targets: ["weapon", "armor"], hasGreater: false, forceRare: true },
  { key: "ofThunder", kind: "suffix", targets: ["weapon", "armor", "shield"], hasGreater: true },
  { key: "ofShadows", kind: "suffix", targets: ["armor"], hasGreater: true },
  { key: "vampiric", kind: "suffix", targets: ["weapon"], hasGreater: true },

  // --- Comunes (75 po / 60 po fabricar) ---
  { key: "beacon", kind: "common", targets: ["weapon", "armor", "shield"] },
  { key: "airy", kind: "common", targets: ["weapon", "armor", "shield"] },
  { key: "delver", kind: "common", targets: ["weapon", "armor", "shield"] },
  { key: "temperate", kind: "common", targets: ["armor"] },
  { key: "unbreakable", kind: "common", targets: ["weapon", "armor", "shield"] },
  { key: "loyal", kind: "common", targets: ["weapon"] },

  // --- Maldiciones (Opcional / DJ) ---
  { key: "cursedBerserk", kind: "curse", targets: ["weapon", "armor"] },
  { key: "cursedVulnerability", kind: "curse", targets: ["armor", "shield"] },
  { key: "cursedMagnet", kind: "curse", targets: ["armor", "shield"] },
  { key: "cursedSluggish", kind: "curse", targets: ["armor"] },
  // --- Encantamientos de Clase (Cap. 5) ---
  { key: "barbarian", kind: "class", targets: ["weapon", "armor"], hasGreater: true },
  { key: "bard", kind: "class", targets: ["weapon", "armor"], hasGreater: true },
  { key: "cleric", kind: "class", targets: ["weapon", "armor", "shield"], hasGreater: true },
  { key: "druid", kind: "class", targets: ["weapon", "armor", "shield"], hasGreater: true },
  { key: "fighter", kind: "class", targets: ["weapon", "armor"], hasGreater: true },
  { key: "monk", kind: "class", targets: ["weapon", "armor"], hasGreater: true },
  { key: "paladin", kind: "class", targets: ["weapon", "armor", "shield"], hasGreater: true },
  { key: "ranger", kind: "class", targets: ["weapon", "armor"], hasGreater: true },
  { key: "rogue", kind: "class", targets: ["weapon", "armor"], hasGreater: true },
  { key: "sorcerer", kind: "class", targets: ["weapon", "armor"], hasGreater: true },
  { key: "warlock", kind: "class", targets: ["weapon", "armor"], hasGreater: true },
  { key: "wizard", kind: "class", targets: ["weapon", "armor"], hasGreater: true },

  // --- Sentiencia (Cap. 5) ---
  { key: "sentientEnchanter", kind: "sentient", targets: ["weapon", "armor", "shield"], forceRare: true },
  { key: "sentientAncient", kind: "sentient", targets: ["weapon", "armor", "shield"], forceRare: true },
  { key: "sentientFiend", kind: "sentient", targets: ["weapon", "armor", "shield"], forceRare: true },
  { key: "sentientElder", kind: "sentient", targets: ["weapon", "armor", "shield"], forceRare: true }
]);

export const NYBOR_BY_KEY = Object.freeze(Object.fromEntries(NYBOR_ENCHANTS.map(e => [e.key, e])));

const W = (s) => `icons/weapons/${s}.webp`;
const A = (s) => `icons/equipment/chest/${s}.webp`;
const S = (s) => `icons/equipment/shield/${s}.webp`;

export const NYBOR_ICONS = Object.freeze({
  // 33 Armaduras y Escudos
  "nyb-abyssal-plate": A("breastplate-rivited-red"),
  "nyb-any-armor": A("breastplate-banded-steel"),
  "nyb-battlemages-armor": A("breastplate-collared-leather-brown"),
  "nyb-birds-cage": A("breastplate-collared-steel"),
  "nyb-bulls-eye": S("buckler-wooden-boss-steel"),
  "nyb-constructs-armor": A("breastplate-banded-steel-gold"),
  "nyb-darksteel-ring-mail": A("breastplate-scale-grey"),
  "nyb-djinnis-plate": A("breastplate-banded-blue"),
  "nyb-doppelganger-leather": A("breastplate-quilted-brown"),
  "nyb-dragonscale-plate": A("breastplate-layered-leather-green"),
  "nyb-elusive-armor": A("breastplate-collared-leather-brown"),
  "nyb-half-plate-empathy": A("breastplate-banded-steel-gold"),
  "nyb-feyguard": A("breastplate-collared-leather-brown"),
  "nyb-ghostscale": A("breastplate-scale-grey"),
  "nyb-gnomish-chain": A("breastplate-banded-blue"),
  "nyb-golems-stone-splint": A("breastplate-banded-steel"),
  "nyb-illithids-crest": A("breastplate-collared-steel"),
  "nyb-leather-invisibility": A("breastplate-quilted-brown"),
  "nyb-legion-steady-shield": S("pavise-wooden-wings-blue-white"),
  "nyb-magnetic-chain-mail": A("breastplate-banded-steel"),
  "nyb-mirror-shield": S("round-wooden-boss-steel-brown"),
  "nyb-plate-savior": A("breastplate-banded-steel-gold"),
  "nyb-protective-shield": S("round-wooden-boss-gold-brown"),
  "nyb-quicksilver-cuirass": A("breastplate-collared-steel"),
  "nyb-rearguards-chain": A("breastplate-banded-steel"),
  "nyb-scale-mail-gorgon": A("breastplate-scale-grey"),
  "nyb-scorn": A("breastplate-banded-steel"),
  "nyb-shadowtop-leather": A("breastplate-collared-leather-brown"),
  "nyb-solars-half-plate": A("breastplate-banded-steel-gold"),
  "nyb-spellplate": A("breastplate-banded-blue"),
  "nyb-splint-shark": A("breastplate-scale-grey"),
  "nyb-third-eye-shield": S("pavise-wooden-wings-blue-white"),
  "nyb-trolls-hide": A("breastplate-quilted-brown"),

  // 33 Armas
  "nyb-brightcheer": W("swords/sword-guard-gold-red"),
  "nyb-damnation": W("swords/greatsword-crossguard-steel"),
  "nyb-deflecting-club": W("clubs/club-banded-steel"),
  "nyb-devils-night": W("maces/mace-morningstar-steel"),
  "nyb-duergars-war-pick": W("axes/pickaxe-iron-green"),
  "nyb-executioners-axe": W("axes/axe-battle-heavy-jagged"),
  "nyb-false-shot": W("crossbows/crossbow-simple-brown"),
  "nyb-generals-bow": W("bows/longbow-recurve"),
  "nyb-godsend": W("bows/shortbow-recurve"),
  "nyb-grudgebearer": W("polearms/halberd-engraved-black"),
  "nyb-haunt": W("thrown/dart-feathered"),
  "nyb-imp-sting": W("swords/sword-short-green"),
  "nyb-keen-flail-luck": W("maces/flail-spiked-steel"),
  "nyb-longsword-hope": W("swords/sword-broad-steel"),
  "nyb-mindshear": W("maces/mace-morningstar-crystal"),
  "nyb-nullify": W("staves/staff-simple-brown"),
  "nyb-nybor": W("daggers/dagger-jeweled-purple"),
  "nyb-nycaloth-claw": W("daggers/dagger-curved-black"),
  "nyb-petrifying-whip": W("misc/whip-leather-brown"),
  "nyb-phaseblade": W("swords/sword-broad-blue"),
  "nyb-polymorph-greatclub": W("clubs/club-heavy-wood"),
  "nyb-rapier-haste": W("swords/rapier-silver"),
  "nyb-sacred-mace": W("maces/mace-flanged-gold"),
  "nyb-scourge-phlegethos": W("hammers/hammer-war-fire"),
  "nyb-siegebreaker": W("hammers/hammer-double-sledge-engraved"),
  "nyb-snowstorm": W("bows/shortbow-white"),
  "nyb-soldiers-rest": W("polearms/spear-bronze"),
  "nyb-strife": W("sickles/sickle-curved-rust"),
  "nyb-rising-sun": W("hammers/hammer-war-gold"),
  "nyb-thunderous-maul": W("hammers/hammer-maul-lightning"),
  "nyb-war-mages-blade": W("swords/greatsword-crossguard-steel"),
  "nyb-watchers-trident": W("polearms/trident-steel-blue"),
  "nyb-whisper": W("crossbows/crossbow-hand-black"),
  // 33 Objetos Maravillosos y 2 Polvos de Gemas
  "nyb-adepts-ring": "icons/equipment/finger/ring-band-gold.webp",
  "nyb-archfeys-amulet": "icons/equipment/neck/pendant-gem-white.webp",
  "nyb-ascetics-bracers": "icons/equipment/hand/gauntlet-simple-leather-brown-gold.webp",
  "nyb-bards-cap-charm": "icons/equipment/chest/vest-cloth-tattered-tan.webp",
  "nyb-battle-masters-boots": "icons/equipment/feet/boots-leather-red.webp",
  "nyb-chieftains-headdress": "icons/equipment/head/helm-barbute-steel.webp",
  "nyb-cloak-command": "icons/equipment/back/cloak-collared-purple-gold.webp",
  "nyb-constructs-helm": "icons/equipment/head/helm-barbute-steel.webp",
  "nyb-empowering-rod": "icons/weapons/staves/staff-ornate-blue.webp",
  "nyb-fleet-foot-boots": "icons/equipment/feet/boots-armored-iron.webp",
  "nyb-fighters-belt": "icons/equipment/hand/gauntlet-simple-leather-brown-gold.webp",
  "nyb-gloves-yellow-rose": "icons/equipment/hand/gloves-leather-tan.webp",
  "nyb-healthy-ring-restoration": "icons/equipment/finger/ring-silver-feather.webp",
  "nyb-heart-agathys": "icons/equipment/neck/amulet-crystal-blue.webp",
  "nyb-hunters-cloak": "icons/equipment/back/cloak-collared-purple-gold.webp",
  "nyb-lathanders-light": "icons/equipment/neck/pendant-gem-white.webp",
  "nyb-life-clerics-bracelet": "icons/equipment/wrist/bracelet-gold-red.webp",
  "nyb-lore-bards-violin": "icons/tools/instruments/lute-brown.webp",
  "nyb-magejacket": "icons/equipment/chest/coat-leather-blue.webp",
  "nyb-mask-shadows": "icons/equipment/head/mask-dark-black.webp",
  "nyb-masters-staff": "icons/weapons/staves/staff-simple.webp",
  "nyb-moonstone-pendant": "icons/equipment/neck/amulet-crystal-blue.webp",
  "nyb-phantasmal-pendant": "icons/equipment/neck/pendant-gem-white.webp",
  "nyb-ring-asmodeus": "icons/equipment/finger/ring-band-silver.webp",
  "nyb-ring-feather": "icons/equipment/finger/ring-silver-feather.webp",
  "nyb-rogues-ring": "icons/equipment/finger/ring-band-gold.webp",
  "nyb-shirt-undying": "icons/equipment/chest/shirt-collared-brown.webp",
  "nyb-spell-duelists-rod": "icons/weapons/staves/staff-simple-blue.webp",
  "nyb-staff-dragon-magus": "icons/weapons/staves/staff-ornate-red.webp",
  "nyb-torms-gauntlet": "icons/equipment/hand/gloves-leather-tan.webp",
  "nyb-valor-bards-bracers": "icons/equipment/hand/glove-tooled-leather-red.webp",
  "nyb-war-casters-circlet": "icons/equipment/chest/vest-cloth-tattered-tan.webp",
  "nyb-worms-boots-far-step": "icons/equipment/feet/boots-leather-purple.webp",
  "nyb-gemdust-common": "icons/commodities/gems/gem-faceted-blue.webp",
  "nyb-gemdust-uncommon": "icons/commodities/gems/gem-faceted-blue.webp",
  "nyb-gemdust-rare": "icons/commodities/gems/gem-faceted-diamond-white.webp"
});
