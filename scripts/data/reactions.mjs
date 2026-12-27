/**
 * Cuándo ofrece Midi-QOL cada reacción del módulo (`useConditionText` de su actividad). Sin condición, Midi-QOL las ofrece todas
 * cada vez que aciertan a quien las lleva. En la condición, `workflow` es lo que hace el atacante; no hay globales (`Object`…).
 * `HAND`: la usa el jugador cuando toque, porque depende de otro (un aliado, quien entra en tu alcance) o de algo que Midi-QOL
 * no sabe. Lo que hacen las que no traen efecto propio está en `engine/reactions.mjs`.
 */
const KIND = (...types) => `[${types.map(t => `"${t}"`).join(", ")}].includes(workflow?.activity?.actionType)`;
const MELEE = KIND("mwak", "msak"), MWAK = KIND("mwak"), RWAK = KIND("rwak"), WEAPON = KIND("mwak", "rwak"), SPELL = 'workflow?.item?.type === "spell"';
const on = (...when) => (...more) => [when.length > 1 ? `(${when.map(w => `reaction === "${w}"`).join(" || ")})` : `reaction === "${when[0]}"`, ...more].join(" && ");
const hit = on("isHit"), missed = on("isMissed"), hurt = on("isDamaged"), saving = on("isSave"), aimed = on("isAttacked");
const dealt = (...types) => `(${types.map(t => `damageTypes?.${t}`).join(" || ")})`, saves = (...list) => `(${list.map(a => `workflow?.activity?.save?.ability?.has?.("${a}")`).join(" || ")})`;
export const HAND = "false";
/** Los elementos de «desviar» y del escudo protector. */
export const ELEMENTS = Object.freeze(["acid", "cold", "fire", "lightning", "thunder"]);

/** Por id de actividad: propiedades, forja, materiales, encantamientos y mejoras. */
export const BY_ID = Object.freeze({
  aaBlock000000000: hit(MELEE), aaParrying000000: hit(MELEE), aaDefending00000: hit(MWAK), aaDeflect0000000: hurt("workflow?.activity?.attack", MELEE), aaDisarming00000: missed(MWAK),
  aaGuard000000000: HAND, aaPavise00000000: saving(saves("dex")), aaVenomous000000: HAND, aaPathBrutal0000: HAND, aaPathSwift00000: HAND, aaHalting0000000: saving(saves("str")), aaDefiant0000000: HAND,
  aaBracing0000000: hurt(dealt("acid", "cold", "fire", "lightning")), aaDlarunRes00000: hurt(dealt("fire")), aaFeverRes000000: hurt(dealt("cold")), aaSoulboundRes00: saving(saves("int", "wis", "cha")),
  aaArcAnswer00000: hurt(MELEE), aaArcReact000000: hurt("workflow?.activity?.attack"), aaArcDefAtk00000: hurt("workflow?.activity?.attack"), aaArcDefElm00000: hurt(dealt(...ELEMENTS)), aaArcRedir000000: HAND,
  aaNybProtect0000: HAND, aaNybVeng0000000: missed(),
  // Beber la poción de niebla no se ofrece; el fetiche de remorhaz (el mismo id) va en BY_ITEM.
  aaGearUse0000000: HAND
});
/** Por runa: todas comparten el mismo id de actividad. */
export const BY_RUNE = Object.freeze({
  arrowCatcher: on("preAttack")(RWAK), elementalShield: (choice) => hurt(dealt(...(choice ? [choice] : ELEMENTS))), warmage: HAND, displacement: hurt(WEAPON),
  "fimr:life": HAND, "fimr:perseverance": on("isSaveFail")(), "fimr:reflection": hurt(`(${SPELL} || ${RWAK})`), "fimr:unassailable": hit("workflow?.isCritical")
});
/** Por objeto, si su actividad es la genérica de «usar». */
export const BY_ITEM = Object.freeze({ "fimr-fetish-remorhaz": hit(MELEE) });
/** Por la clave de la acción (`acts`) de los objetos mágicos con nombre propio. */
export const BY_ACT = Object.freeze({
  glaiveGuard: hit(MELEE), interposeBlade: saving(SPELL), luckyBlessing: saving(), fireWard: hurt(dealt("fire")), commandAttack: HAND, deflectShot: hurt(RWAK), inevitableEnd: HAND, indomitable: hit(), riposte: hurt(MELEE),
  burnArrows: aimed(RWAK), stealMind: HAND, steelMind: saving(SPELL), raiseSpell: HAND, absorbSpell: `${on("isAttacked", "isSave")(SPELL)}`, stormBlessing: hurt(dealt("lightning", "thunder")), deflectSpell: hurt(KIND("rsak")),
  absorbBlow: hurt(MELEE), chargeBracers: hurt(dealt("lightning", "thunder")), turnBlade: hurt(MELEE, dealt("slashing")), graveShiver: hit(MELEE), clearMind: saving(SPELL, '["enc", "ill"].includes(workflow?.item?.system?.school)'),
  spellInsistence: HAND, mimicGrip: hit('(workflow?.activity?.attack?.type?.classification === "unarmed" || workflow?.item?.system?.type?.value === "natural")'), rustMetal: aimed(MELEE), seizeSpell: saving(SPELL, "workflow?.targets?.size === 1"),
  breakFall: HAND, steelHeart: saving("riderStatuses?.frightened"), glibTongue: HAND, deathWave: HAND, distraction: HAND, scorn: missed(), shrugCrit: hit("workflow?.isCritical"),
  magnet: missed(MWAK), swap: HAND, drawAttack: HAND, protect: HAND, parry: hit(MWAK), shieldAlly: HAND, stormRetort: hit('workflow?.actor?.system?.details?.type?.value !== "humanoid"')
});
/** Por conjuro que se lanza como reacción. */
export const BY_SPELL = Object.freeze({ hellishRebuke: hurt(), shield: hit(), featherFall: HAND });
