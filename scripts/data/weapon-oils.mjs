/**
 * 25 Aceites de arma × 3 niveles (Base, Mejorado, Perfeccionado) = 75 aceites
 * de *Monster Hunter's Weapon Oils* (Jani Hietikko).
 */

const TIERS = [
  { key: "base", tier: 1, cost: 50, rarity: "uncommon", enPre: "", esPost: "", dc: 10, d4: "1d4", d6: "1d6", d8: "1d8", slay: 3, crit: 1, bleedTurns: 2 },
  { key: "improved", tier: 2, cost: 200, rarity: "rare", enPre: "Improved ", esPost: " mejorado", dc: 14, d4: "2d4", d6: "2d6", d8: "2d8", slay: 6, crit: 2, bleedTurns: 4 },
  { key: "perfected", tier: 3, cost: 800, rarity: "veryRare", enPre: "Perfected ", esPost: " perfeccionado", dc: 18, d4: "4d4", d6: "4d6", d8: "4d8", slay: 9, crit: 4, bleedTurns: 6 }
];

const BASE_OILS = [
  // 4 genéricos
  { key: "moon", en: "Moon Oil", es: "Aceite lunar", die: "d4", creature: null,
    enDesc: (t) => `Silvered weapon deals +${t.d4} silvered damage (steel weapons suffer permanent -1 damage per oil).`,
    esDesc: (t) => `Arma plateada inflige +${t.d4} de daño plateado (armas de acero sufren -1 permanente al daño por aplicación).` },
  { key: "vein", en: "Vein Oil", es: "Aceite de vena", die: "bleed", creature: null,
    enDesc: (t) => `Corporeal living creature bleeds for ${t.tier === 1 ? "1d4" : t.tier === 2 ? "1d6" : "1d8"} necrotic damage at start of turn (stacks up to ${t.bleedTurns} turns; healing ends).`,
    esDesc: (t) => `Criatura viva corpórea sangra ${t.tier === 1 ? "1d4" : t.tier === 2 ? "1d6" : "1d8"} necrótico al inicio de su turno (hasta ${t.bleedTurns} turnos; la curación lo detiene).` },
  { key: "nerve", en: "Nerve Oil", es: "Aceite nervioso", die: null, creature: null,
    enDesc: (t) => `Hit creature makes DC ${t.dc} CON save or ${t.tier === 1 ? "cannot use Reactions" : t.tier === 2 ? "cannot use Reactions or Bonus Actions" : "cannot use Reactions/Bonus Actions, falls Prone and speed 0"} until end of next turn.`,
    esDesc: (t) => `Salvación de CON CD ${t.dc} o ${t.tier === 1 ? "no puede usar reacciones" : t.tier === 2 ? "pierde reacciones y acciones adicionales" : "pierde reacciones/adicionales, cae derribada y velocidad 0"} hasta el final de su siguiente turno.` },
  { key: "gut", en: "Gut Oil", es: "Aceite visceral", die: null, creature: null,
    enDesc: (t) => `Hit creature makes DC ${t.dc} CON save or is Poisoned (regurgitates swallowed creatures${t.tier === 2 ? ", speed halved" : t.tier === 3 ? ", speed halved and disadvantage on saves" : ""}).`,
    esDesc: (t) => `Salvación de CON CD ${t.dc} o queda Envenenada (regurgita criaturas tragadas${t.tier === 2 ? ", velocidad a la mitad" : t.tier === 3 ? ", velocidad a la mitad y desventaja en salvaciones" : ""}).` },

  // 21 de criatura
  { key: "slaying", en: "Oil of Slaying", es: "Aceite matador", die: "slay", creature: null,
    enDesc: (t) => `+${t.slay} bonus to attack and damage rolls against one chosen creature type.`,
    esDesc: (t) => `Bonificador de +${t.slay} al ataque y al daño contra un tipo de criatura elegido.` },
  { key: "hunter", en: "Hunter's Oil", es: "Aceite de cazador", die: "d6", creature: "beast",
    enDesc: (t) => `+${t.d6} weapon damage vs Beasts; reduces Natural Armor AC by ${t.tier === 3 ? "2 (max -6)" : t.tier === 2 ? "1 (max -3)" : "1 (max -1)"}.`,
    esDesc: (t) => `+${t.d6} de daño contra Bestias; reduce la CA de armadura natural en ${t.tier === 3 ? "2 (máx. -6)" : t.tier === 2 ? "1 (máx. -3)" : "1 (máx. -1)"}.` },
  { key: "eradicator", en: "Eradicator's Oil", es: "Aceite erradicador", die: "d8", creature: "monstrosity",
    enDesc: (t) => `+${t.d8} weapon damage vs Insectoids; Burrow/Climb speed ${t.tier === 1 ? "halved" : t.tier === 2 ? "reduced to 0" : "0, plus Blinded and Deafened"}.`,
    esDesc: (t) => `+${t.d8} de daño contra Insectoides; velocidad de excavar/trepar ${t.tier === 1 ? "a la mitad" : t.tier === 2 ? "a 0" : "a 0, además de Cegado y Ensordecido"}.` },
  { key: "fisher", en: "Fisher Oil", es: "Aceite de pescador", die: "d6", creature: "beast",
    enDesc: (t) => `Works underwater; +${t.d6} weapon damage vs Marine creatures; Swim speed ${t.tier === 1 ? "halved" : t.tier === 2 ? "0" : "0 and loses water breathing"}.`,
    esDesc: (t) => `No se lava bajo el agua; +${t.d6} de daño contra criaturas marinas; velocidad de nado ${t.tier === 1 ? "a la mitad" : t.tier === 2 ? "0" : "0 y pierde respiración acuática"}.` },
  { key: "harvest", en: "Harvest Oil", es: "Aceite de cosecha", die: "d6", creature: "plant",
    enDesc: (t) => `+${t.d6} weapon damage vs Plants; fire-vulnerable targets ${t.tier === 1 ? "fail fire saves & fire attacks have advantage" : t.tier === 2 ? "burn for 2d6 fire/turn" : "take automatic criticals from fire"}.`,
    esDesc: (t) => `+${t.d6} de daño contra Plantas; objetivos vulnerables al fuego ${t.tier === 1 ? "fallan salvaciones de fuego y sufren ventaja" : t.tier === 2 ? "arden 2d6 fuego/turno" : "reciben críticos automáticos de fuego"}.` },
  { key: "king", en: "King's Oil", es: "Aceite del rey", die: "d6", creature: "aberration",
    enDesc: (t) => `+${t.d6} weapon damage vs Aberrations; extraplanar targets make DC ${t.dc} CHA save or ${t.tier === 1 ? "speed 0" : t.tier === 2 ? "Restrained" : "banished (CR<=4 permanent)"}.`,
    esDesc: (t) => `+${t.d6} de daño contra Aberraciones; criaturas de otro plano hacen salvación de CAR CD ${t.dc} o ${t.tier === 1 ? "velocidad 0" : t.tier === 2 ? "Apresadas" : "desterradas (VD<=4 permanente)"}.` },
  { key: "dissolving", en: "Dissolving Oil", es: "Aceite disolvente", die: "d8", creature: "ooze",
    enDesc: (t) => `+${t.d8} weapon damage vs Oozes; Amorphous targets ${t.tier === 1 ? "lose Amorphous" : t.tier === 2 ? "cannot split" : "gain vulnerability to B/P/S"} until end of next turn.`,
    esDesc: (t) => `+${t.d8} de daño contra Cienos; criaturas amorfas ${t.tier === 1 ? "pierden Amorfo" : t.tier === 2 ? "no pueden dividirse" : "sufren vulnerabilidad a C/P/Co"} hasta su siguiente turno.` },
  { key: "dismantling", en: "Dismantling Oil", es: "Aceite desmantelador", die: "d8", creature: "construct",
    enDesc: (t) => `+${t.d8} weapon damage vs Constructs; reduces B/P/S immunity to resistance${t.tier >= 2 ? ` (DC ${t.dc} DEX or ${t.tier === 2 ? "speed halved" : "Incapacitated"})` : ""}.`,
    esDesc: (t) => `+${t.d8} de daño contra Constructos; reduce inmunidad a C/P/Co a resistencia${t.tier >= 2 ? ` (DES CD ${t.dc} o ${t.tier === 2 ? "velocidad a la mitad" : "Incapacitado"})` : ""}.` },
  { key: "entropic", en: "Entropic Oil", es: "Aceite entrópico", die: "d6", creature: "elemental",
    enDesc: (t) => `+${t.d6} weapon damage vs Elementals (doubled if target has Sunlight Sensitivity, Water Susceptibility, or Freeze).`,
    esDesc: (t) => `+${t.d6} de daño contra Elementales (se duplica si tiene debilidad ambiental como Sensibilidad solar o Congelación).` },
  { key: "embalmer", en: "Embalmer's Oil", es: "Aceite de embalsamador", die: "d6", creature: "undead",
    enDesc: (t) => `+${t.d6} weapon damage vs Undead; disables Undead Fortitude${t.tier >= 2 ? " and blocks healing" : ""}${t.tier === 3 ? " (1 min, repeat save)" : ""}.`,
    esDesc: (t) => `+${t.d6} de daño contra Muertos vivientes; anula Fortaleza de muerto viviente${t.tier >= 2 ? " e impide recuperar PG" : ""}${t.tier === 3 ? " (1 min, repite salvación)" : ""}.` },
  { key: "underdog", en: "Underdog's Oil", es: "Aceite del desvalido", die: "d6", creature: "giant",
    enDesc: (t) => `+${t.d6} weapon damage vs Giants; DC ${t.dc} CON save or disadvantage on attacks${t.tier >= 2 ? " and saves" : ""} vs smaller creatures.`,
    esDesc: (t) => `+${t.d6} de daño contra Gigantes; salvación de CON CD ${t.dc} o desventaja en ataques${t.tier >= 2 ? " y salvaciones" : ""} contra criaturas más pequeñas.` },
  { key: "sacred", en: "Sacred Oil", es: "Aceite sagrado", die: "d6", creature: "fiend",
    enDesc: (t) => `+${t.d6} weapon damage vs Fiends; evil creatures make DC ${t.dc} CHA save or lose ${t.tier} Charisma for 1 minute (0 CHA banishes).`,
    esDesc: (t) => `+${t.d6} de daño contra Infernales; criaturas malignas hacen salvación de CAR CD ${t.dc} o pierden ${t.tier} de Carisma 1 min (0 CAR destierra).` },
  { key: "executioner", en: "Executioner's Oil", es: "Aceite de verdugo", die: "crit", creature: "humanoid",
    enDesc: (t) => `Your critical hit range against Humanoids is increased by ${t.crit}.`,
    esDesc: (t) => `Amplía tu rango de golpe crítico contra Humanoides en +${t.crit}.` },
  { key: "inquisitorial", en: "Inquisitorial Oil", es: "Aceite inquisitorial", die: "d8", creature: "shapechanger",
    enDesc: (t) => `+${t.d8} weapon damage vs Shapechangers; DC ${t.dc} CON save or revert to true form${t.tier >= 2 ? ` and block illusion/invisibility (${t.tier === 3 ? "1 h" : "1 turn"})` : ""}.`,
    esDesc: (t) => `+${t.d8} de daño contra Cambiaformas; salvación de CON CD ${t.dc} o vuelve a su forma real${t.tier >= 2 ? ` y bloquea ilusiones/invisibilidad (${t.tier === 3 ? "1 h" : "1 turno"})` : ""}.` },
  { key: "cold-iron", en: "Cold Iron Oil", es: "Aceite de hierro frío", die: "d6", creature: "fey",
    enDesc: (t) => `+${t.d6} weapon damage vs Fey; DC ${t.dc} CON save or cannot teleport${t.tier >= 2 ? " or charm" : ""}${t.tier === 3 ? " (1 min)" : ""}.`,
    esDesc: (t) => `+${t.d6} de daño contra Feéricos; salvación de CON CD ${t.dc} o no puede teletransportarse${t.tier >= 2 ? " ni hechizar" : ""}${t.tier === 3 ? " (1 min)" : ""}.` },
  { key: "dragonslayer", en: "Dragonslayer's Oil", es: "Aceite matadragones", die: "d6", creature: "dragon",
    enDesc: (t) => `+${t.d6} weapon damage vs Dragons; DC ${t.dc} CON save or cannot use Breath Weapons or innate magic${t.tier >= 2 ? " and fly speed halved" : ""}.`,
    esDesc: (t) => `+${t.d6} de daño contra Dragones; salvación de CON CD ${t.dc} o pierde arma de aliento y magia innata${t.tier >= 2 ? " (vuelo a la mitad)" : ""}.` },
  { key: "fallen", en: "Oil of the Fallen", es: "Aceite de los caídos", die: "d6", creature: "celestial",
    enDesc: (t) => `+${t.d6} weapon damage vs Celestials; telepathic targets make DC ${t.dc} CON save or disadvantage on all saves${t.tier >= 2 ? " and Deafened" : ""}.`,
    esDesc: (t) => `+${t.d6} de daño contra Celestiales; criaturas con telepatía hacen salvación de CON CD ${t.dc} o desventaja en salvaciones${t.tier >= 2 ? " y Ensordecidas" : ""}.` },
  { key: "physicality", en: "Oil of Physicality", es: "Aceite de fisicalidad", die: "d8", creature: "incorporeal",
    enDesc: (t) => `+${t.d8} weapon damage vs Incorporeal creatures; DC ${t.dc} CHA save or lose Incorporeal Movement/Etherealness${t.tier === 2 ? " (attacks gain Advantage)" : t.tier === 3 ? " (loses Grappled/Paralyzed/Petrified/Restrained immunity)" : ""}.`,
    esDesc: (t) => `+${t.d8} de daño contra criaturas Incorpóreas; salvación de CAR CD ${t.dc} o pierde Movimiento incorpóreo${t.tier === 2 ? " (ataques con ventaja)" : t.tier === 3 ? " (pierde inmunidad a estados físicos)" : ""}.` },
  { key: "wolfsbane", en: "Wolfsbane", es: "Acónito", die: "d8", creature: "wolf",
    enDesc: (t) => `+${t.d8} weapon damage vs wolf-like creatures/werewolves; disables Keen Hearing/Smell and reduces speed by ${t.tier === 1 ? "5" : "10"} ft/hit (0 speed: DC ${t.dc} CON or Paralyzed).`,
    esDesc: (t) => `+${t.d8} de daño contra lobos/hombres lobo; anula Oído/Olfato agudos y reduce velocidad ${t.tier === 1 ? "5" : "10"} pies/golpe (0 pies: CON CD ${t.dc} o Paralizado).` },
  { key: "chimera", en: "Chimera Oil", es: "Aceite de quimera", die: "d8", creature: "monstrosity",
    enDesc: (t) => `+${t.d8} weapon damage vs Monstrosities; DC ${t.dc} CON save or disable ${t.tier === 1 ? "1 attack type" : t.tier === 2 ? "1 attack or trait" : "up to 3 attacks/traits"}.`,
    esDesc: (t) => `+${t.d8} de daño contra Monstruosidades; salvación de CON CD ${t.dc} o desactiva ${t.tier === 1 ? "1 ataque" : t.tier === 2 ? "1 ataque o rasgo" : "hasta 3 ataques/rasgos"}.` },
  { key: "witch", en: "Witch Oil", es: "Aceite de bruja", die: "d8", creature: "spellcaster",
    enDesc: (t) => `+${t.d8} weapon damage vs Spellcasters; Concentration saves have disadvantage (DC ${t.dc}+) and failure burns a level ${t.tier === 1 ? "1" : t.tier === 2 ? "3" : "5"} spell slot.`,
    esDesc: (t) => `+${t.d8} de daño contra Lanzadores de conjuros; Concentración con desventaja (CD ${t.dc}+) y al fallar pierde un espacio de conjuro de nivel ${t.tier === 1 ? "1" : t.tier === 2 ? "3" : "5"}.` }
];

export const WEAPON_OILS = Object.freeze(
  BASE_OILS.flatMap((o) =>
    TIERS.map((t) => ({
      id: `oil-${o.key}-${t.key}`,
      baseKey: o.key,
      tier: t.tier,
      tierKey: t.key,
      en: `${t.enPre}${o.en}`,
      es: `${o.es}${t.esPost}`,
      cost: t.cost,
      weight: 0.5,
      rarity: t.rarity,
      kind: "consumable",
      subtype: "potion",
      folder: "weaponOils",
      book: "monsterHunterOils",
      creature: o.creature,
      dmg: o.die === "d4" ? t.d4 : o.die === "d6" ? t.d6 : o.die === "d8" ? t.d8 : null,
      slayBonus: o.die === "slay" ? t.slay : 0,
      critBonus: o.die === "crit" ? t.crit : 0,
      dc: t.dc,
      enDesc: o.enDesc(t),
      esDesc: o.esDesc(t),
      use: { type: "utility", activation: "minute", cost: 1 }
    }))
  )
);

export const WEAPON_OIL_BY_ID = Object.freeze(Object.fromEntries(WEAPON_OILS.map(o => [o.id, o])));
