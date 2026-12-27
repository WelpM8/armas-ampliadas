/**
 * Panel de armas del token: encima de la barra de macros, las armas que lleva equipadas el token seleccionado, con su
 * daño, sus propiedades (icono y regla al pasar el ratón), un botón por modo de ataque (una mano, dos manos, impulso,
 * montado…), sus acciones (flexible, desarmar, desviar…) y su estado (mojada, luz, ventaja de Veloz, ya usada este
 * turno, material). La cabecera lleva la CA con la Guardia y la Forja.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { chatCard } from "../chat-card.mjs";
import { PROP, PROP_ICONS } from "../data/properties.mjs";
import { damageTypeLabel, propIcon, propName, propTooltip, propValueText } from "../badges.mjs";
import { hasProp, propValue } from "../registry.mjs";
import { getSetting, setSetting } from "../settings.mjs";
import { guardBonus } from "../engine/ac.mjs";
import { setWet, unwieldyUsed } from "../engine/attack.mjs";
import { canUse } from "../engine/magic-items.mjs";
import { activeBrands, brandsOf } from "../brands.mjs";
import { WEAPON_OIL_BY_ID } from "../data/weapon-oils.mjs";
import { isOilActive, llOilsOf } from "../engine/oils.mjs";
import { syncWeaponBane } from "../bane-bridge.mjs";
import { cleanWeaponPoison, isCoatablePoison } from "../engine/poisons.mjs";
import { LL_BRAND_BY_KEY, LL_OIL_BY_ID, LL_PROPERTIES } from "../data/locked-loaded.mjs";
import { appliedUpgrades } from "../upgrades.mjs";
import { capacityOf, isBroken, isFirearmWeapon, isLLFirearm, isLLMalfunctioned, loadedOf, llBrandOf, llFixMalfunction, llHummingbirdReload, llUseHexBreaker, llLoudDistance, llMaxRel, llMaxReload, llQualityOf, llRelOf, llReloadOf, quickLoad, readyLoader, weatherWearOf } from "../engine/guns.mjs";
import { faultEffect, faultsOf, hasFault, misfireInfo, misfireShown, needsCare, repairPlan, repairText } from "../engine/misfire.mjs";
import { FAULT } from "../data/misfires.mjs";
import { FB_ATTACHMENTS } from "../data/faz-bindlestick.mjs";
import { toggleGlow } from "../engine/cards.mjs";
import { SECONDS_PER_DAY, addictionTerms, clearAddictionState, drugName, getIntoxicationState, intoxicationPenaltiesFor, recoverIntoxication } from "../engine/intoxication.mjs";
import { targetsOf, unsetPath } from "../engine/util.mjs";
import { getMerchants } from "../merchants.mjs";
import { openForge, openForgeManual } from "./forge-app.mjs";
import { openGunsmith } from "./gunsmith-app.mjs";
import { FB_ELEMENTS, gunsmithFirearms, gunsmithKitOf, isRuined } from "../engine/gunsmith.mjs";
import { openLoot } from "./loot-app.mjs";
import { coatingHudInfo, coatingOf, coatingTimeText, herbCoatingRemoval } from "../engine/herb-coatings.mjs";
import { coatingMagicUpdate } from "../engine/coatings.mjs";
import { isHerbCoating } from "../herbolario/data/herb-coatings.mjs";
import { herbIdentifyBudget, unidentifiedHerbs } from "../herbolario/hamund.mjs";

const SHOWN_SYS = ["amm", "fin", "hvy", "lgt", "lod", "rch", "spc", "thr", "two", "ver", "ret", "mgc", "sil", "ada"];
const SMALL = ["tiny", "sm"];
const SECONDARY_ACTS = new Set([
  "aaSplitOffhand00", "aaDouble00000000", "aaDoubleEnded000", "aaBayonet0000000", "aaModBayonet0000",
  "aaPopOutKnife000", "aaPopOutSpear000", "aaUnderFlamer000", "aaUnderShotgun00", "aaBurstFire00000",
  "aaDeflect0000000", "aaParrying000000", "aaPolearm0000000", "aaTrapSpike00000", "aaSwing000000000"
]);
const MODE_ICONS = {
  oneHanded: "fa-solid fa-hand", twoHanded: "fa-solid fa-hands", offhand: "fa-solid fa-hand-back-fist",
  thrown: "fa-solid fa-share", "thrown-offhand": "fa-solid fa-share-from-square", ranged: "fa-solid fa-bullseye",
  aaShatter: "fa-solid fa-burst", aaMomentum: PROP_ICONS.aaMomentum, aaMounted: PROP_ICONS.aaMount, aaOpportunity: PROP_ICONS.aaAdaptable, aaUnderwater: PROP_ICONS.aaLiquidate,
  aaVolley: PROP_ICONS.aaVolley, aaSteady: PROP_ICONS.aaSteady, aaKi: PROP_ICONS.aaKi, aaSplit: PROP_ICONS.aaSplit, aaJunk: PROP_ICONS.aaJunk, aaDoubleDecked: PROP_ICONS.aaDoubleDecked, aaBurstSpray: "fa-solid fa-grip-lines", aaBurstFocus: "fa-solid fa-bullseye", aaAutoSpray: "fa-solid fa-bars-staggered", aaAutoFocus: "fa-solid fa-crosshairs", twinNock: "fa-solid fa-angles-right"
};
const ACTION_ICONS = {
  aaFlexible000000: PROP_ICONS.aaFlexible, aaRepeater000000: PROP_ICONS.aaRepeater, aaDisarm00000000: PROP_ICONS.aaDisarm,
  aaDrag0000000000: PROP_ICONS.aaDrag, aaDeflect0000000: PROP_ICONS.aaDeflect, aaScatter0000000: PROP_ICONS.aaScatter,
  aaBowblade000000: "fa-solid fa-khanda", aaSpikes00000000: "fa-solid fa-burst", aaSpikesGrab0000: "fa-solid fa-hand-back-fist",
  aaCast0000000000: "fa-solid fa-wand-sparkles",
  // Galore
  aaSplitOffhand00: PROP_ICONS.aaSplit, aaDouble00000000: PROP_ICONS.aaDouble, aaTrapSpike00000: PROP_ICONS.aaTrap, aaBlock000000000: PROP_ICONS.aaBlock, aaSwing000000000: PROP_ICONS.aaSwing,
  aaPolearm0000000: PROP_ICONS.aaPolearm, aaReload00000000: PROP_ICONS.aaReload, aaRepair00000000: "fa-solid fa-screwdriver-wrench", aaMaintain000000: "fa-solid fa-oil-can", aaModBayonet0000: "fa-solid fa-khanda",
  aaUnarmed0000000: "fa-solid fa-hand-fist", aaScabbard000000: "fa-solid fa-grip-lines", aaDrakeCone00000: "fa-solid fa-fire-flame-curved",
  aaDrakeLine00000: "fa-solid fa-arrows-left-right-to-line", aaPavise00000000: "fa-solid fa-shield", aaAspis000000000: "fa-solid fa-shield-halved", aaThrowShield000: "fa-solid fa-shield-halved",
  // Asinine
  aaKitted00000000: PROP_ICONS.aaKitted, aaCorral00000000: PROP_ICONS.aaCorral, aaLiveAmmo000000: PROP_ICONS.aaLiveAmmo, aaExplode0000000: PROP_ICONS.aaExplosive,
  aaHook0000000000: PROP_ICONS.aaHook, aaLift0000000000: PROP_ICONS.aaLift, aaReturn00000000: PROP_ICONS.aaReturn,
  aaDoubleEnded000: PROP_ICONS.aaDoubleEnded, aaBayonet0000000: PROP_ICONS.aaBayonetted, aaParrying000000: PROP_ICONS.aaParrying, aaLockable000000: PROP_ICONS.aaLockable, aaSpiked00000000: PROP_ICONS.aaSpikedArmor,
  aaPopOutKnife000: PROP_ICONS.aaPopOutKnife, aaPopOutSpear000: PROP_ICONS.aaPopOutSpear, aaUnderFlamer000: PROP_ICONS.aaUnderslungFlamer, aaUnderShotgun00: PROP_ICONS.aaUnderslungShotgun,
  aaImprovise00000: "fa-solid fa-chair", aaAim00000000000: "fa-solid fa-crosshairs", aaCycleAction000: "fa-solid fa-arrows-rotate", aaBurstFire00000: PROP_ICONS.aaBurstFire, aaLucky000000000: "fa-solid fa-clover", aaBloodied000000: "fa-solid fa-droplet",
  aaQuickRel000000: PROP_ICONS.aaQuickRelease,
  // Runas y Nybor
  aaRuneAct0000000: "fa-solid fa-scroll",
  aaNybGlam0000000: "fa-solid fa-mask", aaNybBeacon00000: "fa-solid fa-sun", aaNybLuck0000000: "fa-solid fa-clover",
  aaNybHaste000000: "fa-solid fa-bolt", aaNybThunder0000: "fa-solid fa-cloud-bolt", aaNybShadow00000: "fa-solid fa-moon",
  aaNybBashing0000: "fa-solid fa-shield", aaNybProtect0000: "fa-solid fa-shield-halved", aaNybVeng0000000: "fa-solid fa-burst",
  aaNybTroll000000: "fa-solid fa-heart-pulse", aaNybSentient000: "fa-solid fa-comments"
};
/** Icono de una acción sin uno propio (las de los objetos mágicos), por lo que hace. */
const TYPE_ICONS = { cast: "fa-solid fa-wand-sparkles", save: "fa-solid fa-burst", damage: "fa-solid fa-burst", attack: "fa-solid fa-khanda", heal: "fa-solid fa-heart-pulse", summon: "fa-solid fa-paw", transform: "fa-solid fa-shuffle", check: "fa-solid fa-dice-d20" };
const actionIcon = (a) => { const id = actId(a); return ACTION_ICONS[id] ?? (id?.startsWith("aaNyb") ? "fa-solid fa-wand-sparkles" : id?.startsWith("aaRune") ? "fa-solid fa-scroll" : TYPE_ICONS[a?.type] ?? "fa-solid fa-circle-play"); };
const POLEARM_MASTER = /polearm master|maestr[oa] (de|en|con) (las )?armas de asta/i;
/** ¿Tiene la dote Maestro de armas de asta? */
export const hasPolearmMaster = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .some(i => i.type === "feat" && (POLEARM_MASTER.test(i.name ?? "") || i.system?.identifier === "polearm-master"));
const ACTIVATION = { bonus: "Hud.Bonus", reaction: "Hud.Reaction" };

/* ---------------- modelo ---------------- */

const activitiesOf = (item) => {
  const a = item?.system?.activities;
  if (!a) return [];
  if (Array.isArray(a.contents)) return a.contents;
  if (typeof a.values === "function" && !(a.constructor === Object)) return [...a.values()];
  return Object.values(a);
};
const actId = (act) => act?.id ?? act?._id;
const findActivity = (item, id) => item?.system?.activities?.get?.(id) ?? item?.system?.activities?.[id] ?? activitiesOf(item).find(a => actId(a) === id) ?? null;
/** Fórmula de daño legible: «1d8», «2d6 + 1», daño fijo («2», pistola de bolsillo), «1» para 1d1 (cerbatana) o la fórmula propia. */
export function damageFormula(d) {
  if (!d) return "";
  if (d.custom?.enabled && d.custom.formula) return String(d.custom.formula);
  const bonus = String(d.bonus ?? "").trim();
  const n = Number(d.number) || 0, den = Number(d.denomination) || 0;
  if (n && den === 1) return /^[+-]?\d+$/.test(bonus) ? String(n + Number(bonus)) : bonus ? `${n} + ${bonus}` : String(n);
  if (n && den) return `${n}d${den}${bonus ? ` + ${bonus}` : ""}`;
  return bonus;
}
const dice = damageFormula;
/** Alcance «20/60 pies»: los pies en el idioma del módulo; otras unidades, con la abreviatura del sistema o tal cual. */
export function rangeText(r) {
  if (!r?.value) return "";
  const u = r.units || "ft";
  const abbr = u === "ft" ? loc("Hud.UnitFt") : u === "m" ? "m"
    : (CONFIG.DND5E?.movementUnits?.[u]?.abbreviation ? game.i18n.localize(CONFIG.DND5E.movementUnits[u].abbreviation) : u);
  return `${r.value}${r.long ? `/${r.long}` : ""} ${abbr}`;
}

function armorText(item) {
  const v = Number(item.system?.armor?.value);
  const mb = Number(item.system?.armor?.magicalBonus) || 0;
  if (!Number.isFinite(v)) return "";
  const isSh = item.system?.type?.value === "shield";
  return loc("Hud.ACShort", { ac: isSh ? `+${v + mb}` : String(v + mb) });
}

function attackSummaryOf(actor, item, activity) {
  if (!actor || item?.type !== "weapon") return null;
  const act = activity ? findActivity(item, activity) : (findActivity(item, "aaAttack00000000") ?? activitiesOf(item).find(a => a?.type === "attack"));
  const wType = item.system?.type?.value ?? "";
  const isRanged = CONFIG.DND5E?.weaponTypeMap?.[wType] === "ranged" || wType.endsWith("R");
  let ab = act?.attack?.ability;
  if (!ab) {
    if (isRanged && !hasProp(item, "thr")) ab = "dex";
    else if (hasProp(item, "fin")) {
      const strM = Number(actor.system?.abilities?.str?.mod) || 0;
      const dexM = Number(actor.system?.abilities?.dex?.mod) || 0;
      ab = dexM > strM ? "dex" : "str";
    } else ab = "str";
  }
  const abMod = Number(actor.system?.abilities?.[ab]?.mod) || 0;
  const prof = (item.system?.proficient !== 0 && item.system?.proficient !== false) ? (Number(actor.system?.attributes?.prof) || 0) : 0;
  const magic = Number(item.system?.magicalBonus) || Number(item.flags?.[MODULE_ID]?.attackOnlyBonus) || 0;
  const rawActBonus = Number(act?.attack?.bonus);
  const actBonus = Number.isFinite(rawActBonus) ? rawActBonus : 0;
  const rsKey = item.flags?.[MODULE_ID]?.runestone?.key;
  const runeBonus = rsKey === "fimr:precision" ? 1 : 0;
  const upgBonus = (hasProp(item, "aaKeenBalance") ? 1 : 0) - (hasFault(item, "sights") ? 2 : 0) - weatherWearOf(actor, item);
  const itemsList = actor.items?.contents ?? [...(actor.items ?? [])];
  const hasArchery = isRanged && itemsList.some(i => i.type === "feat" && /archery|arquer[ií]a/i.test(i.name ?? ""));
  const styleBonus = hasArchery ? 2 : 0;
  const atkCat = isRanged ? "rwak" : "mwak";
  const rollsAtk = actor.system?.rolls?.attack?.[atkCat];
  const rawSysBonus = Number(rollsAtk !== undefined ? (rollsAtk?.bonus ?? 0) : (actor.system?.bonuses?.[atkCat]?.attack ?? 0));
  const sysBonus = Number.isFinite(rawSysBonus) ? rawSysBonus : 0;
  const actB = activeBrands(item, actor);
  const brandBonus = actB.some(b => b.key === "magicalPlus1") ? 1 : 0;
  const total = abMod + prof + magic + actBonus + runeBonus + upgBonus + styleBonus + sysBonus + brandBonus;
  const bonusText = total >= 0 ? `+${total}` : String(total);
  let crit = Number(act?.attack?.critical?.threshold) || 20;
  const hasImpCrit = Array.isArray(item.flags?.[MODULE_ID]?.arcane) && item.flags[MODULE_ID].arcane.some(e => e.key === "improvedCritical");
  if (hasProp(item, "aaKeen") || hasImpCrit) crit = Math.min(crit, 19);
  if (actB.some(b => b.key === "keen")) crit = Math.min(crit, 18);
  const critRange = crit < 20 ? `${crit}–20` : null;
  const critText = critRange ? loc("Hud.CritRange", { range: critRange }) : null;
  return { bonusText, critText, critRange };
}

/** Partes del daño de un arma para la ficha: daño («1d8 cortante»), alcance y maestría, por separado. */
function damageParts(item) {
  const base = item.system?.damage?.base;
  const types = [...(base?.types ?? [])].map(damageTypeLabel).join("/");
  const dmg = [dice(base), types].filter(Boolean).join(" ");
  const mast = item.system?.mastery ? (CONFIG.DND5E?.weaponMasteries?.[item.system.mastery]?.label ?? item.system.mastery) : "";
  return { dmg, rng: rangeText(item.system?.range), mast: mast ? game.i18n.localize(mast) : "" };
}

function damageText(item) {
  const { dmg, rng, mast } = damageParts(item);
  return [dmg, rng, mast].filter(Boolean).join(" · ");
}

/** Manos que pide el arma, para la ficha: «1», «2» o «1 · 2 a dos manos» (versátil); nada si no ocupa las manos. */
function handsText(item) {
  const n = handCost(item);
  if (!n) return "";
  if (item.type === "weapon" && hasProp(item, "ver") && !hasProp(item, "two")) return loc("Hud.HandsVer");
  return String(n);
}

/** Lo que enseña la ficha de BG3 además del nombre: daño, alcance, manos, crítico y maestría. */
function cardFacts(actor, item, activity) {
  if (item.type !== "weapon") return { dmg: armorText(item), rng: "", hands: handsText(item), mast: "", crit: "" };
  const { dmg, rng, mast } = damageParts(item);
  const atk = attackSummaryOf(actor, item, activity);
  return { dmg, rng, mast, hands: handsText(item), crit: atk?.critRange ?? "" };
}

function propsOf(item) {
  return [...(item.system?.properties ?? [])].filter(k => PROP[k] || SHOWN_SYS.includes(k))
    .map(key => ({ key, value: propValue(item, key) ?? (key === "ver" ? dice(item.system?.damage?.versatile) || null : key === "aaMomentum" && item.system?.damage?.base?.denomination ? `${(Number(item.system.damage.base.number) || 1) + 1}d${item.system.damage.base.denomination}` : null) }))
    .sort((a, b) => Number(!PROP[a.key]) - Number(!PROP[b.key]));
}

function modesOf(item) {
  const attack = findActivity(item, "aaAttack00000000") ?? activitiesOf(item).find(a => a?.type === "attack");
  if (!attack) return [];
  const id = actId(attack);
  let list = (item.system?.attackModes ?? []).filter(m => m?.value);
  if (hasProp(item, "two") && !hasProp(item, "aaSplit")) {
    list = list.filter(m => m.value !== "oneHanded" && m.value !== "offhand");
  }
  if (!list.length) return [{ activity: id, mode: "", label: loc("Hud.Attack"), icon: "fa-solid fa-khanda" }];
  return list.map(m => ({ activity: id, mode: m.value, label: game.i18n.localize(m.label ?? CONFIG.DND5E.attackModes?.[m.value]?.label ?? m.value),
    icon: MODE_ICONS[m.value] ?? "fa-solid fa-khanda" }));
}

function actionsOf(item, mainId, actor = item.actor ?? item.parent) {
  return activitiesOf(item).filter(a => actId(a) !== mainId && actId(a) !== "aaGlow0000000000")
    // Reparar, sólo si está averiada o sucia; el golpe con el asta, sólo con la dote.
    .filter(a => actId(a) !== "aaRepair00000000" || needsCare(item))
    .filter(a => actId(a) !== "aaMaintain000000" || llMaxRel(item) > 0)
    .filter(a => actId(a) !== "aaReload00000000" || capacityOf(item) > 0 || llMaxReload(item) > 0 || hasProp(item, "aaReload"))
    .filter(a => actId(a) !== "aaPolearm0000000" || hasPolearmMaster(actor))
    .map(a => {
      const id = actId(a);
      const cost = ACTIVATION[a.activation?.type] ? loc(ACTIVATION[a.activation.type]) : "";
      const locked = id === "aaLockable000000" && actor?.effects?.some?.(e => e.flags?.[MODULE_ID]?.armorLocked);
      const urgent = (id === "aaReload00000000" && ((capacityOf(item) && loadedOf(item) === 0) || (llMaxReload(item) && llReloadOf(item) === 0)))
        || (id === "aaMaintain000000" && llMaxRel(item) && llRelOf(item) <= 2)
        || (id === "aaRepair00000000" && isBroken(item));
      const gunOilQty = id === "aaMaintain000000"
        ? (actor?.items?.contents ?? [...(actor?.items ?? [])]).filter(i => i.flags?.[MODULE_ID]?.id === "ll-gun-oil").reduce((s, i) => s + (Number(i.system?.quantity) || 0), 0)
        : null;
      const isRepair = id === "aaRepair00000000";
      const tip = id === "aaMaintain000000" && llMaxRel(item)
        ? loc("Hud.MaintainTip", { r: llRelOf(item), max: llMaxRel(item), oils: gunOilQty ?? 0 })
        : isRepair ? repairText(actor, item) : "";
      const maxU = Number(a.uses?.max);
      const remU = Number.isFinite(maxU) && maxU > 0 ? Math.max(0, maxU - (Number(a.uses?.spent) || 0)) : null;
      return {
        activity: id,
        label: locked ? loc("Hud.UnlockArmor") : isRepair && !repairPlan(actor, item).stuck ? loc("Misfire.CleanBtn") : withoutCost(a.name || loc("Hud.Use"), cost),
        icon: locked ? "fa-solid fa-lock-open" : actionIcon(a),
        cost,
        costType: a.activation?.type || "",
        usesText: remU !== null ? `${remU}/${maxU}` : "",
        remU,
        maxU: Number.isFinite(maxU) && maxU > 0 ? maxU : null,
        spent: remU === 0 || !canUse(item, a),
        secondary: SECONDARY_ACTS.has(id),
        urgent,
        tip
      };
    });
}

/** «Acorralar (acción adicional)» con coste «acción adicional» → «Acorralar»: el panel ya enseña el coste aparte. */
function withoutCost(label, cost) {
  if (!cost) return label;
  const tail = ` (${cost})`;
  return label.toLowerCase().endsWith(tail.toLowerCase()) ? label.slice(0, -tail.length) : label;
}

/** Tiempo que queda, corto: «45m», «3h». */
const shortLeft = (sec) => { const min = Math.max(1, Math.ceil(sec / 60)); return min < 60 ? `${min}m` : `${Math.round(min / 60)}h`; };
const ammoOf = (actor, item, test) => {
  const type = item.system?.ammunition?.type;
  if (!type || item.type !== "weapon") return null;
  return (actor?.items?.contents ?? [...(actor?.items ?? [])]).find(i => i.type === "consumable" && i.system?.type?.value === "ammo"
    && i.system?.type?.subtype === type && (Number(i.system?.quantity) || 0) > 0 && test(i)) ?? null;
};

/**
 * Recubrimientos activos del arma (o, si es a distancia, de su munición): aceite, hierba y veneno, con lo que les
 * queda en corto («30m», «3h», «×2», «∞»), la fracción que queda (0–1; null si no se mide por tiempo) y el texto
 * completo para el tooltip. El que antes se acaba va primero.
 */
export function coatingsOf(actor, item) {
  const out = [], now = game.time?.worldTime;
  const flags = (i) => i?.flags?.[MODULE_ID] ?? {};
  // Aceite
  const oilHolder = isOilActive(flags(item).coatedOil) && flags(item).coatedOil?.name ? item : ammoOf(actor, item, i => flags(i).coatedOil?.name && isOilActive(flags(i).coatedOil));
  if (oilHolder) {
    const o = flags(oilHolder).coatedOil, dur = o.prep === "condensed" ? 600 : 3600;
    let rem = null;
    if (o.appliedWorldTime != null && now != null) rem = Math.max(0, dur - (now - o.appliedWorldTime));
    else if (o.expiresAt) rem = Math.max(0, (o.expiresAt - Date.now()) / 1000);
    const mins = rem != null ? Math.max(1, Math.ceil(rem / 60)) : null;
    out.push({ kind: "oil", icon: "fa-solid fa-flask", name: o.name, left: rem != null ? shortLeft(rem) : "", frac: rem != null && o.appliedWorldTime != null ? Math.round(rem / dur * 100) / 100 : null,
      tip: [loc("Hud.CoatOil"), o.name, oilHolder !== item ? oilHolder.name : "", mins ? loc("Hud.OilRemaining", { min: mins }) : ""].filter(Boolean).join(" · ") });
  }
  // Hierba (Hamund)
  const herbHolder = coatingHudInfo(item) ? item : ammoOf(actor, item, i => coatingHudInfo(i));
  if (herbHolder) {
    const info = coatingHudInfo(herbHolder), c = coatingOf(herbHolder);
    const rem = c.seconds != null && c.appliedWorldTime != null && now != null ? Math.max(0, c.seconds - (now - c.appliedWorldTime)) : null;
    out.push({ kind: "herb", icon: "fa-solid fa-seedling", name: info.name, left: info.permanent ? "∞" : info.untilRest ? loc("Hud.CoatRestShort") : rem != null ? shortLeft(rem) : "",
      frac: rem != null && c.seconds ? Math.round(rem / c.seconds * 100) / 100 : null,
      tip: [loc("Hud.CoatHerb"), info.name, herbHolder !== item ? herbHolder.name : "", info.note, coatingTimeText(info)].filter(Boolean).join(" · ") });
  }
  // Veneno (por golpes)
  const poisonHolder = flags(item).coatedPoison?.name ? item : ammoOf(actor, item, i => flags(i).coatedPoison?.name);
  if (poisonHolder) {
    const p = flags(poisonHolder).coatedPoison, hits = p.hitsRemaining ?? 1;
    out.push({ kind: "poison", icon: "fa-solid fa-skull-crossbones", name: p.name, left: `×${hits}`, frac: null,
      tip: [loc("Hud.CoatPoison"), p.name, poisonHolder !== item ? poisonHolder.name : "", `${String(p.ability || "con").toUpperCase()} ${loc("Poison.DC")} ${p.dc}`,
        p.damage ? `${p.damage} ${loc(`Damage.${p.damageType || "poison"}`)}` : "", loc("Hud.CoatHits", { n: hits })].filter(Boolean).join(" · ") });
  }
  return out.sort((a, b) => (a.frac ?? 2) - (b.frac ?? 2));
}

/** Cargas propias del objeto (system.uses de dnd5e): { rem, max } o null. */
export function itemChargesOf(item) {
  const u = item?.system?.uses;
  const max = Number(u?.max);
  if (!Number.isFinite(max) || max <= 0) return null;
  const rem = Number.isFinite(Number(u?.value)) && u?.value !== null && u?.value !== undefined ? Number(u.value) : Math.max(0, max - (Number(u?.spent) || 0));
  return { rem: Math.max(0, Math.min(max, rem)), max };
}

export function statesOf(actor, item) {
  const out = [], f = item.flags?.[MODULE_ID] ?? {};
  for (const a of activitiesOf(item)) {
    const id = actId(a);
    if (id === "aaReload00000000" || id === "aaMaintain000000" || id === "aaRepair00000000" || id === "aaGlow0000000000") continue;
    const maxU = Number(a.uses?.max);
    if (!Number.isFinite(maxU) || maxU <= 0) continue;
    const remU = Math.max(0, maxU - (Number(a.uses?.spent) || 0));
    const icon = actionIcon(a);
    out.push({ key: `charges-${id}`, icon, label: loc("Hud.ChargesState", { name: a.name || loc("Hud.Use"), rem: remU, max: maxU }), css: remU > 0 ? "good" : "bad" });
  }
  const ch = itemChargesOf(item);
  if (ch) out.push({ key: "itemCharges", icon: "fa-solid fa-battery-half", label: loc("Hud.ItemCharges", { rem: ch.rem, max: ch.max }), css: ch.rem > 0 ? "" : "bad", rem: ch.rem, max: ch.max });
  if (hasProp(item, "aaBlackpowder") && f.wet) out.push({ key: "wet", icon: "fa-solid fa-droplet", label: loc("Hud.Wet"), css: "bad" });
  const tgt = targetsOf()[0]?.actor;
  const swift = actor.getFlag?.(MODULE_ID, "swift");
  if (hasProp(item, "aaSwift") && tgt && swift?.item === item.id && swift?.target === tgt.uuid)
    out.push({ key: "swift", icon: PROP_ICONS.aaSwift, label: loc("Hud.Swift", { target: tgt.name }), css: "good" });
  if (hasProp(item, "aaUnwieldy") && unwieldyUsed(item)) out.push({ key: "unwieldy", icon: PROP_ICONS.aaUnwieldy, label: loc("Hud.Unwieldy"), css: "bad" });
  if (hasProp(item, "hvy") && getSetting("smallHeavy") && SMALL.includes(actor.system?.traits?.size) && !f.small)
    out.push({ key: "small", icon: PROP_ICONS.hvy, label: loc("Hud.SmallHeavy"), css: "bad" });
  if (capacityOf(item)) { const n = loadedOf(item), max = capacityOf(item); out.push({ key: "loaded", icon: PROP_ICONS.aaCapacity, label: loc("Hud.Loaded", { n, max }), css: n > 0 ? "" : "bad" }); }
  const wear = weatherWearOf(actor, item);
  if (wear) out.push({ key: "weatherWear", icon: "fa-solid fa-cloud-showers-heavy", label: loc("Hud.WeatherWear", { n: wear }), css: wear >= 4 ? "bad" : "warn", tip: loc("Hud.WeatherWearTip", { n: wear }) });
  if (isRuined(item)) out.push({ key: "ruined", icon: "fa-solid fa-skull", label: loc("Gunsmith.ChipRuined"), css: "bad", tip: loc("Gunsmith.Ruined", { name: item.name }) });
  const repairTip = () => repairText(actor, item);
  for (const k of faultsOf(item)) out.push({ key: `fault-${k}`, icon: FAULT[k].icon, label: loc(`Misfire.Fault.${k}.Short`), css: FAULT[k].jams ? "bad" : "warn", tip: `${faultEffect(k)} ${repairTip()}` });
  if (isBroken(item) && !faultsOf(item).some(k => FAULT[k].jams)) out.push({ key: "broken", icon: PROP_ICONS.aaMisfire, label: loc("Hud.Broken"), css: "bad", tip: repairTip() });
  const mis = misfireShown(item, actor, loadedAmmo(actor, item));
  if (mis.n) out.push({ key: "misfire", icon: PROP_ICONS.aaMisfire, label: loc(mis.foul ? "Hud.MisfireUp" : "Hud.Misfire", mis), css: mis.n >= 4 ? "bad" : mis.foul ? "warn" : "",
    tip: loc(mis.foul ? "Hud.MisfireUpTip" : "Hud.MisfireTip", mis) });
  for (const k of Array.isArray(f.fbAttachments) ? f.fbAttachments : []) if (FB_ATTACHMENTS[k]) out.push({ key: `fb-${k}`, icon: "fa-solid fa-puzzle-piece", label: loc(`Gunsmith.Att.${k}.Name`), css: "", tip: loc(`Gunsmith.Att.${k}.Desc`) });
  if (llMaxReload(item)) {
    const n = llReloadOf(item), max = llMaxReload(item);
    out.push({ key: "llLoaded", icon: PROP_ICONS.aaLLReload, label: loc("Hud.Loaded", { n, max }), css: n > 0 ? "" : "bad" });
  }
  if (llMaxRel(item)) {
    const r = llRelOf(item), rmax = llMaxRel(item);
    out.push({ key: "llRel", icon: PROP_ICONS.aaLLReliability, label: loc("Hud.LLRel", { n: r, max: rmax }), css: r <= 1 ? "bad" : (r === 2 ? "warn" : "") });
  }
  if (isLLFirearm(item)) {
    const q = llQualityOf(item);
    if (q !== "average") {
      out.push({ key: "llQuality", icon: "fa-solid fa-award", label: loc(`LLQuality.${q}`), css: q === "broken" ? "bad" : q === "poor" ? "warn" : "good", tip: loc(`LLQuality.Desc.${q}`) });
    }
    if (isLLMalfunctioned(item)) {
      out.push({ key: "llMalfunction", icon: "fa-solid fa-triangle-exclamation", label: loc("Hud.LLMalfunction"), css: "bad" });
    }
  }
  const llBr = llBrandOf(item);
  if (llBr && LL_BRAND_BY_KEY[llBr]) {
    out.push({ key: "llBrand", icon: "fa-solid fa-industry", label: LL_BRAND_BY_KEY[llBr].en, css: "good", tip: loc(`LLBrand.Desc.${llBr}`) });
    if (llBr === "hummingbird") {
      out.push({ key: "hummingbird", icon: "fa-solid fa-bolt", label: loc(f.hummingbirdUsed ? "Hud.HummingbirdUsed" : "Hud.HummingbirdReady"), css: f.hummingbirdUsed ? "warn" : "good" });
    }
  }
  for (const lo of llOilsOf(item)) {
    const now = Number(game?.time?.worldTime ?? 0);
    const remH = lo.expiresAt && now ? Math.max(1, Math.ceil((lo.expiresAt - now) / 3600)) : 24;
    const oilDef = LL_OIL_BY_ID[lo.id];
    const oilDesc = oilDef ? loc(oilDef.descKey) : "";
    const tip = [loc("Hud.LLOilRemaining", { h: remH }), oilDesc].filter(Boolean).join(" · ");
    out.push({ key: "llOil", icon: "fa-solid fa-flask", label: lo.name, css: "good", tip });
  }
  if (hasProp(item, "aaModHexBreakerRifling")) {
    out.push({ key: "hexBreaker", icon: "fa-solid fa-ban", label: loc(f.hexBreakerUsed ? "Hud.HexBreakerUsed" : "Hud.HexBreakerReady"), css: f.hexBreakerUsed ? "warn" : "good" });
  }
  if (hasProp(item, "aaModIlluminator") && f.illuminatorOn) {
    out.push({ key: "illuminator", icon: "fa-solid fa-lightbulb", label: loc("Hud.IlluminatorOn"), css: "good" });
  }
  if (hasProp(item, "aaModPrismaticFocuser") && f.prismaticType) {
    out.push({ key: "prismatic", icon: "fa-solid fa-gem", label: `${loc("Hud.PrismaticShort")}: ${loc(`Damage.${f.prismaticType}`)}`, css: "good" });
  }
  if (isLLFirearm(item)) {
    const mods = [...(item.system?.properties ?? [])].filter(k => k.startsWith("aaMod"));
    if (mods.length) {
      const loud = llLoudDistance(item);
      const modNames = mods.map(k => loc(`Prop.${k}`)).join(", ");
      const tip = `${modNames} · ${loc("Hud.LoudFt", { ft: loud })}`;
      out.push({ key: "llMods", icon: "fa-solid fa-gears", label: loc("Hud.LLModsCount", { n: mods.length }), css: "", tip });
    }
  }

  if (f.material) {
    const matTip = loc(`MaterialDesc.${f.material}`);
    out.push({ key: "material", icon: "fa-solid fa-gem", label: loc(`Material.${f.material}`), css: "", tip: matTip !== `AA.MaterialDesc.${f.material}` ? matTip : "" });
  }
  if (f.glow) out.push({ key: "glow", icon: PROP_ICONS.aaGlowing, label: loc("Hud.GlowOn"), css: "good" });
  if (hasProp(item, "aaLockable") && actor.effects?.some?.(e => e.flags?.[MODULE_ID]?.armorLocked))
    out.push({ key: "locked", icon: "fa-solid fa-lock", label: loc("Hud.ArmorLocked"), css: "good" });
  if (f.id === "aspis" && actor.effects?.some?.(e => e.flags?.[MODULE_ID]?.aspisCover))
    out.push({ key: "aspisCover", icon: "fa-solid fa-shield-halved", label: loc("Hud.AspisCover"), css: "good" });
  if (hasProp(item, "aaBalanced")) {
    const str = Number(actor.system?.abilities?.str?.value) || 0;
    const dex = Number(actor.system?.abilities?.dex?.value) || 0;
    if (Math.abs(str - dex) > 4) out.push({ key: "balancedOff", icon: PROP_ICONS.aaBalanced, label: loc("Hud.BalancedOff"), css: "bad" });
  }
  const ammoType = item.system?.ammunition?.type;
  if (ammoType && item.type === "weapon") {
    const compat = (actor.items?.contents ?? [...(actor.items ?? [])]).filter(i => i.type === "consumable" && i.system?.type?.value === "ammo" && i.system?.type?.subtype === ammoType && (Number(i.system?.quantity) || 0) > 0);
    const totalAmmo = compat.reduce((s, i) => s + (Number(i.system?.quantity) || 0), 0);
    const tip = compat.map(i => `${i.name} ×${i.system.quantity}`).join(" · ");
    const ammoCss = totalAmmo === 0 ? "bad" : (totalAmmo <= 5 ? "warn" : "");
    out.push({ key: "ammoCount", icon: "fa-solid fa-bullseye", label: loc("Hud.AmmoCount", { n: totalAmmo }), css: ammoCss, tip });
  }
  const allB = brandsOf(item), actB = activeBrands(item, actor);
  if (actB.length) {
    const tip = actB.map(b => `${loc(`Brand.Name.${b.key}`)}: ${loc(`Brand.Desc.${b.key}`)}`).join(" | ");
    out.push({ key: "brands", icon: "fa-solid fa-fire-flame-curved", label: loc("Hud.Brands", { list: actB.map(b => loc(`Brand.Name.${b.key}`)).join(", ") }), css: "good", tip });
  }
  if (allB.length > actB.length) out.push({ key: "brandsDormant", icon: "fa-solid fa-hourglass-half", label: loc("Hud.BrandsDormant", { n: allB.length - actB.length }), css: "" });
  if (Array.isArray(f.arcane) && f.arcane.length) {
    const tip = f.arcane.map(e => `${loc(`Arcane.Name.${e.key}`)}: ${loc(`Arcane.Desc.${e.key}`)}`).join(" | ");
    out.push({ key: "arcane", icon: "fa-solid fa-hat-wizard", label: loc("Hud.Arcane", { list: f.arcane.map(e => loc(`Arcane.Name.${e.key}`)).join(", ") }), css: "good", tip });
  }
  if (Array.isArray(f.nybor) && f.nybor.length) {
    const tip = f.nybor.map(e => `${loc(`Nybor.Name.${e.key}`)}: ${loc(`Nybor.Desc.${e.key}`)}`).join(" | ");
    out.push({ key: "nybor", icon: "fa-solid fa-wand-sparkles", label: loc("Hud.Nybor", { list: f.nybor.map(e => loc(`Nybor.Name.${e.key}`)).join(", ") }), css: "good", tip });
  }
  const oilRemMin = (oil) => {
    if (oil.appliedWorldTime != null && game.time?.worldTime != null) {
      const dur = oil.prep === "condensed" ? 600 : 3600;
      const remSec = Math.max(0, dur - (game.time.worldTime - oil.appliedWorldTime));
      return Math.max(1, Math.ceil(remSec / 60));
    }
    return oil.expiresAt ? Math.max(1, Math.ceil((oil.expiresAt - Date.now()) / 60000)) : null;
  };
  if (f.coatedOil?.name && isOilActive(f.coatedOil)) {
    const remMin = oilRemMin(f.coatedOil);
    const oilTip = remMin ? loc("Hud.OilRemaining", { min: remMin }) : "";
    out.push({ key: "oil", icon: "fa-solid fa-flask", label: f.coatedOil.name, css: "good", tip: oilTip });
  } else if (ammoType && item.type === "weapon") {
    const oiledAmmo = (actor.items?.contents ?? [...(actor.items ?? [])]).find(i => i.type === "consumable" && i.system?.type?.value === "ammo" && i.system?.type?.subtype === ammoType && (Number(i.system?.quantity) || 0) > 0 && isOilActive(i.flags?.[MODULE_ID]?.coatedOil));
    if (oiledAmmo) {
      const ao = oiledAmmo.flags[MODULE_ID].coatedOil;
      const remMin = oilRemMin(ao);
      const oilTip = `${oiledAmmo.name}${remMin ? ` · ${loc("Hud.OilRemaining", { min: remMin })}` : ""}`;
      out.push({ key: "oil", icon: "fa-solid fa-flask", label: ao.name, css: "good", tip: oilTip });
    }
  }
  // Recubrimiento de hierba (Hamund) en el arma o, para armas a distancia, en su munición.
  const hc = coatingHudInfo(item);
  if (hc) {
    out.push({ key: "herbCoat", icon: "fa-solid fa-seedling", label: hc.name, css: "good", tip: [hc.note, coatingTimeText(hc)].filter(Boolean).join(" · ") });
  } else if (ammoType && item.type === "weapon") {
    const coatedAmmo = (actor.items?.contents ?? [...(actor.items ?? [])]).find(i => i.type === "consumable" && i.system?.type?.value === "ammo" && i.system?.type?.subtype === ammoType && (Number(i.system?.quantity) || 0) > 0 && coatingHudInfo(i));
    const ac = coatedAmmo ? coatingHudInfo(coatedAmmo) : null;
    if (ac) out.push({ key: "herbCoat", icon: "fa-solid fa-seedling", label: ac.name, css: "good", tip: [coatedAmmo.name, ac.note, coatingTimeText(ac)].filter(Boolean).join(" · ") });
  }
  if (f.coatedPoison?.name) {
    const cp = f.coatedPoison;
    const pTip = `${String(cp.ability || "con").toUpperCase()} ${loc("Poison.DC")} ${cp.dc}${cp.damage ? ` · ${cp.damage} ${loc(`Damage.${cp.damageType || "poison"}`)}` : ""} (×${cp.hitsRemaining ?? 1})`;
    out.push({ key: "poison", icon: "fa-solid fa-skull-crossbones", label: `${cp.name} (×${cp.hitsRemaining ?? 1})`, css: "good", tip: pTip });
  } else if (ammoType && item.type === "weapon" && actor) {
    const poisonedAmmo = (actor.items?.contents ?? [...(actor.items ?? [])]).find(i => i.type === "consumable" && i.system?.type?.value === "ammo" && i.system?.type?.subtype === ammoType && (Number(i.system?.quantity) || 0) > 0 && i.flags?.[MODULE_ID]?.coatedPoison?.name);
    if (poisonedAmmo) {
      const ap = poisonedAmmo.flags[MODULE_ID].coatedPoison;
      const pTip = `${poisonedAmmo.name} · ${String(ap.ability || "con").toUpperCase()} ${loc("Poison.DC")} ${ap.dc}${ap.damage ? ` · ${ap.damage}` : ""} (×${ap.hitsRemaining ?? 1})`;
      out.push({ key: "poison", icon: "fa-solid fa-skull-crossbones", label: `${ap.name} (×${ap.hitsRemaining ?? 1})`, css: "good", tip: pTip });
    }
  }
  return out;
}

export function toolsOf(item) {
  const out = [], f = item.flags?.[MODULE_ID] ?? {};
  if (isLLMalfunctioned(item)) out.push({ action: "fixMalfunction", icon: "fa-solid fa-wrench", label: loc("Hud.FixMalfunction"), on: true });
  if (llBrandOf(item) === "hummingbird" && !f.hummingbirdUsed && llMaxReload(item) && llReloadOf(item) < llMaxReload(item)) {
    out.push({ action: "hummingbirdReload", icon: "fa-solid fa-bolt", label: loc("Hud.HummingbirdReload") });
  }
  if (hasProp(item, "aaModHexBreakerRifling") && !f.hexBreakerUsed) {
    out.push({ action: "hexBreakerUse", icon: "fa-solid fa-ban", label: loc("Hud.HexBreakerBtn") });
  }
  if (hasProp(item, "aaModDoubleBarrel") && llReloadOf(item) > 0) {
    out.push({ action: "doubleBarrel", icon: "fa-solid fa-equals", label: loc("Hud.DoubleBarrelBtn") });
  }
  const actorHere = item.actor ?? item.parent, magMax = llMaxReload(item) || capacityOf(item);
  if (magMax && (llMaxReload(item) ? llReloadOf(item) : loadedOf(item)) < magMax && readyLoader(actorHere, item)) out.push({ action: "quickLoad", icon: "fa-solid fa-bolt", label: loc("Hud.QuickLoad") });
  if (f.fbAttachments?.includes?.("fbAdjElemEnhancer")) out.push({ action: "fbElement", icon: "fa-solid fa-gem", label: loc("Hud.FbElement", { type: loc(`Damage.${f.fbElemType || "fire"}`) }), on: true });
  if (f.fbAttachments?.includes?.("fbEtherealEntangler")) out.push({ action: "fbEthereal", icon: "fa-solid fa-ghost", label: loc("Hud.FbEthereal"), on: !!f.fbEthereal });
  if (hasProp(item, "aaModIlluminator")) {
    out.push({ action: "illuminator", icon: "fa-solid fa-lightbulb", label: loc("Hud.IlluminatorBtn"), on: !!f.illuminatorOn });
  }
  if (hasProp(item, "aaModPrismaticFocuser")) {
    out.push({ action: "prismaticType", icon: "fa-solid fa-gem", label: f.prismaticType ? loc(`Damage.${f.prismaticType}`) : loc("Hud.PrismaticBtn"), on: !!f.prismaticType });
  }
  if (hasProp(item, "aaBlackpowder") && f.wet) out.push({ action: "dry", icon: "fa-solid fa-sun", label: loc("Hud.Dry") });
  if (hasProp(item, "aaGlowing")) out.push({ action: "glow", icon: PROP_ICONS.aaGlowing, label: loc(f.glow ? "Hud.GlowOff" : "Hud.GlowOnAction"), on: !!f.glow });
  const hasActiveOil = (f.coatedOil?.name && isOilActive(f.coatedOil)) || llOilsOf(item).length > 0;
  if (f.coatedPoison?.name) out.push({ action: "cleanPoison", icon: "fa-solid fa-skull-crossbones", label: loc("Hud.CleanPoison") });
  if (hasActiveOil) out.push({ action: "cleanOil", icon: "fa-solid fa-droplet-slash", label: loc("Hud.CleanOil") });
  if (coatingHudInfo(item)) out.push({ action: "cleanHerb", icon: "fa-solid fa-seedling", label: loc("Hud.CleanHerb") });
  if (!hasActiveOil && !coatingHudInfo(item) && !f.coatedPoison?.name && item.type === "weapon" && (item.actor ?? item.parent) && inventoryCoatingsOf(item.actor ?? item.parent).length > 0) {
    out.push({ action: "applyOilWeapon", icon: "fa-solid fa-flask", label: loc("Hud.ApplyOilWeapon") });
  }
  const actor = item.actor ?? item.parent;
  if (actor && activeBrands(item, actor).some(b => b.key === "instantSwitch") && unequippedArmaments(actor).length > 0) {
    out.push({ action: "instantSwitch", icon: "fa-solid fa-shuffle", label: loc("Hud.InstantSwitch"), on: instantSwitchAvailable(actor) });
  }
  return out;
}

const instantSwitchTurnKey = () => game?.combat ? `${game.combat.id}:${game.combat.round}:${game.combat.turn}` : null;
const instantSwitchAvailable = (actor) => {
  const k = instantSwitchTurnKey();
  return !k || actor?.getFlag?.(MODULE_ID, "instantSwitchTurn") !== k;
};

async function performInstantSwitch(actor, item) {
  if (!actor || !item) return null;
  if (!instantSwitchAvailable(actor)) {
    ui.notifications?.warn?.(loc("Hud.InstantSwitchUsed"));
    return null;
  }
  const candidates = item.system?.equipped ? unequippedArmaments(actor) : equippedWeapons(actor);
  if (!candidates.length) {
    ui.notifications?.warn?.(loc("Hud.InstantSwitchNone"));
    return null;
  }
  let target = candidates[0];
  if (candidates.length > 1 && foundry?.applications?.api?.DialogV2?.wait) {
    const opts = candidates.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
    const picked = await foundry.applications.api.DialogV2.wait({
      window: { title: loc("Hud.InstantSwitch"), icon: "fa-solid fa-shuffle" },
      content: `<div class="aa-dialog-body"><p>${esc(loc("Hud.InstantSwitchPick", { name: item.name }))}</p><select name="targetId" style="width:100%">${opts}</select></div>`,
      buttons: [{
        action: "ok", label: loc("Hud.InstantSwitch"), icon: "fa-solid fa-shuffle", default: true,
        callback: (_ev, btn) => btn.form?.elements?.targetId?.value ?? null
      }, { action: "cancel", label: game.i18n.localize("Cancel") }]
    });
    if (!picked || picked === "cancel") return null;
    target = candidates.find(c => c.id === picked) ?? target;
  }
  const toEquip = item.system?.equipped ? target : item;
  const toStow = item.system?.equipped ? item : target;
  if (actor.updateEmbeddedDocuments) {
    await actor.updateEmbeddedDocuments("Item", [
      { _id: toStow.id, "system.equipped": false },
      { _id: toEquip.id, "system.equipped": true }
    ]);
  } else {
    await toStow.update?.({ "system.equipped": false });
    await toEquip.update?.({ "system.equipped": true });
  }
  const turnKey = instantSwitchTurnKey();
  if (turnKey) await actor.setFlag?.(MODULE_ID, "instantSwitchTurn", turnKey)?.catch?.(() => {});
  ChatMessage.create?.({
    speaker: { alias: actor.name },
    content: chatCard({
      icon: "fa-solid fa-shuffle",
      title: loc("Hud.InstantSwitch"),
      subtitle: actor.name,
      body: `<p>${esc(loc("Engine.InstantSwitchChat", { name: actor.name, from: toStow.name, to: toEquip.name }))}</p>`
    }),
    flags: { [MODULE_ID]: { kind: "brand", brand: "instantSwitch" } }
  });
  return { stowed: toStow.id, equipped: toEquip.id };
}

const isShieldItem = (i) => i?.type === "equipment" && i.system?.type?.value === "shield";
const isTwoHandedItem = (i) => i?.type === "weapon" && hasProp(i, "two");
const isEquipableArmament = (i) => i?.type === "weapon" || isShieldItem(i);

/* ---------------- manos ---------------- */

/** Armas que no se empuñan: naturales (garras, mordiscos, coletazos) y de asedio (arietes, balistas). */
const NOT_HELD = new Set(["natural", "siege"]);

/** Golpe desarmado: puñetazo, patada, cabezazo… no hace falta tener la mano libre. */
const UNARMED_KEYS = new Set(["unarmed-strike", "unarmed", "unarmedstrike"]);
const UNARMED_NAME = /^(?:unarmed\s+strike|golpe\s+desarmado|ataque\s+desarmado)$/i;
/**
 * Ataques naturales que vienen como arma normal (importados de Plutonium o de compendios viejos): sólo si el nombre
 * es exactamente el del ataque (fuera paréntesis, «Multiattack» delante), para no confundir «Longsword of Biting»,
 * «Clawed Gauntlet» o una daga llamada «Colmillo de víbora».
 */
const NATURAL_NAME = new RegExp("^(?:multiattack\\s+)?(?:"
  + "bites?|claws?|tail(?:\\s+(?:attack|swipe|slap|whip|lash|sweep))?|slam|gore|horns?|tentacles?|stingers?|stings?|talons?|hooves|hoof|tusks?|beak|wings?|wing\\s+(?:attack|buffet)"
  + "|rake|pincers?|constrict|crush|ram|headbutt|kick|stomp|trunk"
  + "|mordiscos?|garras?|zarpazos?|coletazos?|cola|cornadas?|cuernos?|tent[aá]culos?|aguij[oó]n|picotazos?|pezu[ñn]as?|colmillos?|embestida|pinzas?|patada|cabezazo|pisot[oó]n|aletazo|alas?"
  + ")$", "i");
const strippedName = (n) => String(n ?? "").replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
/** ¿Ataque que no ocupa mano? Desarmado (por identificador, arma base, nombre o el del catálogo) o natural por su nombre. */
export function isHandless(i) {
  if (i?.type !== "weapon") return false;
  const id = i.flags?.[MODULE_ID]?.id;
  if (id) return id === "unarmed-strike";
  if (UNARMED_KEYS.has(i.system?.identifier) || UNARMED_KEYS.has(i.system?.type?.baseItem)) return true;
  const n = strippedName(i.name);
  return UNARMED_NAME.test(n) || NATURAL_NAME.test(n);
}

/**
 * Manos que ocupa un arma o escudo equipado: a dos manos 2, ajustada al cuerpo (aaWorn), natural, de asedio o golpe
 * desarmado / ataque natural (Mordisco, Garras…) 0, el resto 1.
 */
export const handCost = (i) => (!isEquipableArmament(i) || hasProp(i, "aaWorn") || (i.type === "weapon" && NOT_HELD.has(i.system?.type?.value)) || hasProp(i, "aaHandless") || isHandless(i)
  ? 0 : isTwoHandedItem(i) ? 2 : 1);

/** Rasgos que dan brazos de más (Thri-kreen «Secondary Arms», criaturas de cuatro brazos…). */
const EXTRA_ARMS = /\b(secondary|extra|additional|multiple|four)\s+arms\b|brazos\s+(secundarios|adicionales|extra)|cuatro\s+brazos|\bthri-?kreen\b/i;
const MAX_HANDS = 8;

/**
 * Manos del personaje: las fijadas a mano (bandera `hands`) o, si no, 4 con un rasgo de brazos de más y 2 si no.
 * @returns {{total: number, used: number, auto: number, source: string|null, manual: boolean}}
 */
export function handsOf(actor) {
  const items = actor?.items?.contents ?? [...(actor?.items ?? [])];
  const feat = items.find(i => ["feat", "race"].includes(i.type) && EXTRA_ARMS.test(i.name ?? ""));
  const auto = feat ? 4 : 2;
  const fixed = Number(actor?.getFlag?.(MODULE_ID, "hands") ?? actor?.flags?.[MODULE_ID]?.hands);
  const manual = Number.isInteger(fixed) && fixed >= 1;
  const used = items.filter(i => i.system?.equipped).reduce((n, i) => n + handCost(i), 0);
  return { total: manual ? Math.min(MAX_HANDS, fixed) : auto, used, auto, source: feat?.name ?? null, manual };
}

/* ---------------- conjuntos de armas (como en BG3) ---------------- */

/** ¿Entra en un conjunto? Armas y escudos que se empuñan: no los ataques naturales ni lo que no ocupa mano. */
const inWeaponSet = (i) => isEquipableArmament(i) && !(i.type === "weapon" && (NOT_HELD.has(i.system?.type?.value) || isHandless(i) || hasProp(i, "aaHandless")));
const allItems = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];

/** Conjuntos del personaje: cuál está activo («a» = I, «b» = II) y los ids de cada uno (sólo los que siguen en la ficha). */
export function weaponSetsOf(actor) {
  const raw = actor?.getFlag?.(MODULE_ID, "weaponSets") ?? actor?.flags?.[MODULE_ID]?.weaponSets ?? {};
  const ids = new Set(allItems(actor).filter(inWeaponSet).map(i => i.id));
  const clean = (l) => (Array.isArray(l) ? l : []).filter(id => ids.has(id));
  return { active: raw.active === "b" ? "b" : "a", a: clean(raw.a), b: clean(raw.b) };
}

/**
 * Cambia al otro conjunto: guarda en el actual lo que llevas equipado y equipa lo del otro (lo demás del conjunto se
 * guarda). Armadura, ataques naturales y lo que no ocupa mano no se tocan. Si el otro está vacío, te quedas con las
 * manos libres y lo que equipes quedará en él.
 */
export async function swapWeaponSet(actor) {
  if (!actor) return null;
  const sets = weaponSetsOf(actor);
  const cur = sets.active, next = cur === "a" ? "b" : "a";
  const armament = allItems(actor).filter(inWeaponSet);
  const nowIds = armament.filter(i => i.system?.equipped).map(i => i.id);
  const target = new Set(sets[next]);
  const updates = armament.filter(i => Boolean(i.system?.equipped) !== target.has(i.id)).map(i => ({ _id: i.id, "system.equipped": target.has(i.id) }));
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
  await actor.setFlag(MODULE_ID, "weaponSets", { active: next, [cur]: nowIds, [next]: [...target] });
  const label = loc(next === "a" ? "Hud.SetI" : "Hud.SetII");
  const names = armament.filter(i => target.has(i.id)).map(i => i.name);
  ui.notifications?.info?.(names.length ? loc("Hud.SetSwapped", { set: label, names: names.join(", ") }) : loc("Hud.SetEmpty", { set: label }));
  renderHud();
  return next;
}

/** ¿Puede ir «de reserva» (a la espalda, al cinto)? Las armas a distancia que no se arrojan: arcos, ballestas, pistolas… */
const isReserveCandidate = (i) => i?.type === "weapon" && handCost(i) > 0 && !hasProp(i, "thr")
  && (CONFIG.DND5E?.weaponTypeMap?.[i.system?.type?.value] === "ranged" || String(i.system?.type?.value ?? "").endsWith("R"));

/**
 * Manos con las armas de reserva: llevar espada y arco equipados a la vez es lo normal (el arco a la espalda). Si lo
 * que sobra se arregla dejando armas a distancia de reserva —primero la que más manos ocupa; a igual, la última—, no hay
 * conflicto: `used` cuenta lo que va en la mano y `reserve` lo que queda de reserva. Si ni así cabe, se cuenta todo.
 * @returns {{total: number, used: number, auto: number, source: string|null, manual: boolean, reserve: Item[]}}
 */
export function handsLoad(actor) {
  const h = handsOf(actor);
  if (h.used <= h.total) return { ...h, reserve: [] };
  const items = (actor?.items?.contents ?? [...(actor?.items ?? [])]).filter(i => i.system?.equipped && handCost(i) > 0);
  const cands = items.map((i, idx) => ({ i, idx })).filter(x => isReserveCandidate(x.i))
    .sort((x, y) => (handCost(y.i) - handCost(x.i)) || (y.idx - x.idx));
  let used = h.used;
  const reserve = [];
  for (const { i } of cands) {
    if (used <= h.total) break;
    reserve.push(i);
    used -= handCost(i);
  }
  return used <= h.total ? { ...h, used, reserve } : { ...h, reserve: [] };
}

/**
 * ¿Se cuentan las manos de este actor? Ajuste de mundo «Control de manos»: «pcs» (por defecto) los personajes y los
 * monstruos a los que el DJ fije las manos (las fichas de monstruo traen todas sus armas equipadas); «all» todos;
 * «off» nadie (sin contador, sin avisos y equipar no guarda nada).
 */
export function handsTracked(actor) {
  if (!actor) return false;
  const rule = getSetting("handsRule");
  if (rule === "off") return false;
  if (rule === "all") return true;
  const fixed = Number(actor.getFlag?.(MODULE_ID, "hands") ?? actor.flags?.[MODULE_ID]?.hands);
  return actor.type !== "npc" || (Number.isInteger(fixed) && fixed >= 1);
}

/** Fija cuántas manos usa un personaje (1–8), o vuelve a automático con `null`. */
export async function setActorHands(actor, n) {
  if (!actor) return null;
  const v = Number(n);
  if (n === null || n === undefined || n === "" || !Number.isInteger(v) || v < 1) return actor.unsetFlag?.(MODULE_ID, "hands");
  return actor.setFlag?.(MODULE_ID, "hands", Math.min(MAX_HANDS, v));
}

/** Lo que lleva en las manos, con lo que ocupa cada cosa (para el contador y el diálogo). */
const heldItems = (actor, reserve = []) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .filter(i => i.system?.equipped && handCost(i) > 0 && !reserve.some(r => r.id === i.id))
  .map(i => ({ id: i.id, name: i.name, img: i.img, cost: handCost(i) }));

/** Texto de las manos para tooltips: «Manos ocupadas: 3 de 4 · Espada (1) · Escudo (1)… · por «Brazos secundarios» · clic: cambiar». */
function handsTip(h) {
  return [
    loc("Hud.HandsTip", { used: h.used, total: h.total }),
    (h.items ?? []).map(i => `${i.name} (${i.cost})`).join(", "),
    h.reserve?.length ? loc("Hud.HandsReserve", { names: h.reserve.map(i => i.name).join(", ") }) : "",
    h.manual ? loc("Hud.HandsManual") : h.source ? loc("Hud.HandsSource", { source: h.source }) : "",
    h.used > h.total ? loc("Hud.HandsOver", { used: h.used, total: h.total }) : "",
    loc("Hud.HandsClick")
  ].filter(Boolean).join(" · ");
}

/** Marcas del contador, una por mano: llenas las ocupadas, vacías las libres y en rojo las que pasan de la cuenta. */
function handsPips(h) {
  if (!h || h.total > 6) return "";
  const n = Math.max(h.total, h.used);
  return `<span class="aa-hands-pips" aria-hidden="true">${Array.from({ length: n }, (_, k) =>
    `<span class="aa-hands-pip${k >= h.total ? " is-over" : k < h.used ? " is-used" : ""}"></span>`).join("")}</span>`;
}

/** Contador de manos (barra de BG3 o panel). Sin `h` y para el DJ, un contador apagado para fijarle las manos a un monstruo. */
function handsCounter(h, cls, setup = false) {
  if (!h) {
    if (!setup) return "";
    const tip = esc(`${loc("Hud.HandsUntracked")} · ${loc("Hud.HandsClick")}`);
    return `<button type="button" class="${cls} is-off" data-aa-hud="hands" data-tooltip="${tip}" aria-label="${tip}"><i class="fa-solid fa-hand" inert></i><span class="aa-hands-num">–</span></button>`;
  }
  const tip = esc(handsTip(h));
  return `<button type="button" class="${cls}${h.used > h.total ? " is-bad" : ""}" data-aa-hud="hands" data-tooltip="${tip}" aria-label="${tip}">`
    + `<i class="fa-solid fa-hand" inert></i>${handsPips(h)}<span class="aa-hands-num">${h.used}/${h.total}</span></button>`;
}

/**
 * Qué habría que guardar para equipar `item` (sin tocar nada). Cabe si las manos ocupadas más las que pide no pasan
 * de las que tiene; si no, se guarda lo justo: primero lo de dos manos, luego lo de su misma clase (escudo por escudo,
 * arma por arma) y lo favorito lo último; a igual rango, la mano secundaria antes que la principal. `fits` dice si al final cabe (con 1 mano, un arma a dos manos no cabe nunca).
 * @returns {{need: number, fits: boolean, stow: Item[]}|null} null si ya está equipado.
 */
export function stowPlan(actor, item) {
  if (!actor || !item || item.system?.equipped) return null;
  const items = actor.items?.contents ?? [...(actor.items ?? [])];
  const need = handCost(item);
  if (!handsTracked(actor)) return { need, fits: true, stow: [] };
  const { total } = handsOf(actor);
  const others = items.filter(i => i.id !== item.id && i.system?.equipped && handCost(i) > 0);
  let used = others.reduce((n, i) => n + handCost(i), 0);
  const stow = [];
  if (need > 0 && used + need > total) {
    const rank = (i) => (i.flags?.[MODULE_ID]?.hudPinned ? 10 : 0) + (isTwoHandedItem(i) ? 0 : isShieldItem(i) === isShieldItem(item) ? 1 : 2);
    // A igual rango, primero la última (la mano secundaria): la principal se queda, como hasta la 1.59.1.
    const ordered = others.map((i, idx) => ({ i, idx })).sort((x, y) => (rank(x.i) - rank(y.i)) || (y.idx - x.idx)).map(x => x.i);
    for (const i of ordered) {
      if (used + need <= total) break;
      stow.push(i);
      used -= handCost(i);
    }
  }
  return { need, fits: used + need <= total, stow };
}

/** Diálogo de manos: lo que lleva en cada mano y cuántas tiene (automático o fijo). */
export function handsDialogHTML(actor) {
  const h = handsOf(actor);
  const held = heldItems(actor);
  const autoLabel = h.source ? loc("Hud.HandsAutoFrom", { n: h.auto, source: h.source }) : loc("Hud.HandsAutoN", { n: h.auto });
  const list = held.length
    ? `<div class="aa-wb-list aa-hands-list">${held.map(i => `<div class="aa-wb-row aa-hands-row"><span class="aa-wb-icon"><img src="${esc(i.img ?? "")}" alt="" width="32" height="32"></span><div class="aa-wb-name"><strong>${esc(i.name)}</strong></div><span class="aa-wb-tag aa-hands-cost"><i class="fa-solid ${i.cost === 2 ? "fa-hands" : "fa-hand"}" inert></i> ${esc(loc(i.cost === 2 ? "Hud.HandsTwo" : "Hud.HandsOne"))}</span></div>`).join("")}</div>`
    : `<div class="aa-wb-empty aa-hands-empty"><i class="fa-regular fa-hand" inert></i><p>${esc(loc("Hud.HandsNone"))}</p></div>`;
  const opt = (value, label, checked, cls = "") => `<label class="aa-hands-opt${cls}"><input type="radio" name="hands" value="${value}"${checked ? " checked" : ""}><span>${esc(label)}</span></label>`;
  const pips = Array.from({ length: Math.max(h.total, h.used) }, (_, i) => `<span class="aa-hands-gauge-pip${i < Math.min(h.used, h.total) ? " is-used" : i >= h.total ? " is-over" : ""}" aria-hidden="true"><i class="fa-solid fa-hand" inert></i></span>`).join("");
  const over = h.used > h.total;
  return `<div class="aa-wb aa-wd aa-hands-dialog">`
    + `<header class="aa-wd-head aa-hands-head"><div class="aa-hands-gauge">${pips}</div><div class="aa-wd-meta"><div class="aa-wd-title">${esc(loc("Hud.HandsUsedTitle", { used: h.used, total: h.total }))}</div><div class="aa-wd-sub aa-hands-summary${over ? " is-bad" : ""}">${esc(over ? loc("Hud.HandsOverShort", { n: h.used - h.total }) : h.manual ? loc("Hud.HandsFixed", { n: h.total }) : autoLabel)}</div></div></header>`
    + `<div class="aa-wd-body">`
    + `<section class="aa-wd-sec"><h4>${esc(loc("Hud.HandsHeld"))}</h4>${list}</section>`
    + `<section class="aa-wd-sec aa-hands-pick"><h4>${esc(loc("Hud.HandsPrompt"))}</h4>`
    + `<div class="aa-wb-seg aa-hands-seg">${opt("auto", autoLabel, !h.manual, " is-auto")}${[1, 2, 3, 4, 5, 6].map(n => opt(n, String(n), h.manual && h.total === n)).join("")}</div>`
    + `<p class="aa-hint">${esc(loc("Hud.HandsRule"))}</p></section></div></div>`;
}

/** Elegir cuántas manos usa el personaje (o automático). */
async function pickHands(actor) {
  const DialogV2 = foundry?.applications?.api?.DialogV2;
  if (!DialogV2 || !actor) return null;
  const value = await DialogV2.prompt({
    window: { title: loc("Hud.HandsTitle", { name: actor.name }), icon: "fa-solid fa-hand" },
    classes: ["armas-ampliadas", "aa-wb-dialog"],
    position: { width: 440 },
    content: handsDialogHTML(actor),
    ok: { label: loc("Hud.HandsSave"), icon: "fa-solid fa-check", callback: (ev, button) => button.form.elements.hands.value },
    rejectClose: false
  }).catch(() => null);
  if (value === null || value === undefined || value === "") return null;
  await setActorHands(actor, value === "auto" ? null : Number(value));
  renderHud();
  return value;
}

/**
 * Aviso al equipar algo fuera del HUD (desde la ficha, otro módulo…) que no cabe en las manos: no lo impide,
 * solo lo dice a quien lo equipó. El HUD ya guarda lo que sobra.
 */
export function warnHandsOverflow(item, changed, userId) {
  if (userId !== game.user?.id) return;
  const eq = changed?.system?.equipped ?? changed?.["system.equipped"];
  if (eq !== true || !isEquipableArmament(item)) return;
  const actor = item.actor ?? item.parent;
  if (!actor || !handsTracked(actor)) return;
  const h = handsLoad(actor);
  if (h.used > h.total) ui.notifications?.warn?.(loc("Hud.HandsOverSheet", { name: item.name, used: h.used, total: h.total }));
}

const equippedWeapons = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .filter(i => i.system?.equipped && (i.type === "weapon" || (i.type === "equipment" && (activitiesOf(i).some(a => ACTION_ICONS[actId(a)] || actId(a)?.startsWith("aaNyb") || actId(a)?.startsWith("aaRune")) || isOilActive(i.flags?.[MODULE_ID]?.coatedOil)))))
  .sort((a, b) => (Number(Boolean(b.flags?.[MODULE_ID]?.hudPinned)) - Number(Boolean(a.flags?.[MODULE_ID]?.hudPinned))) || ((a.sort ?? 0) - (b.sort ?? 0)));

const unequippedArmaments = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .filter(i => !i.system?.equipped && isEquipableArmament(i))
  .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

export async function toggleEquipItem(actor, item) {
  if (!actor || !item) return false;
  if (item.system?.equipped) {
    await item.update?.({ "system.equipped": false });
    renderHud();
    return false;
  }
  const toUnequip = stowPlan(actor, item)?.stow ?? [];
  if (actor.updateEmbeddedDocuments && toUnequip.length) {
    // Primero lo que se guarda y luego lo que se equipa: así el aviso de manos (updateItem) nunca ve las dos cosas a la vez.
    await actor.updateEmbeddedDocuments("Item", [
      ...toUnequip.map(i => ({ _id: i.id, "system.equipped": false })),
      { _id: item.id, "system.equipped": true }
    ]);
  } else {
    for (const u of toUnequip) await u.update?.({ "system.equipped": false });
    await item.update?.({ "system.equipped": true });
  }
  if (toUnequip.length) {
    ui.notifications?.info?.(loc("Hud.EquippedStowedNotice", { name: item.name, stowed: toUnequip.map(i => i.name).join(", ") }));
  } else {
    ui.notifications?.info?.(loc("Hud.EquippedNotice", { name: item.name }));
  }
  renderHud();
  return true;
}

/** La munición elegida para el próximo disparo (la volátil sube el número de fallo). */
const loadedAmmo = (actor, item) => { const id = compatAmmoOf(actor, item, modesOf(item)[0]?.activity).find(a => a.selected)?.id; return id ? actor.items?.get?.(id) ?? null : null; };

function compatAmmoOf(actor, item, attackId) {
  const ammoType = item.system?.ammunition?.type;
  if (!ammoType || item.type !== "weapon") return [];
  const chosenId = (attackId && item.getFlag?.("dnd5e", `last.${attackId}.ammunition`)) || item.system?.ammunition?.value || null;
  return (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .filter(i => i.type === "consumable" && i.system?.type?.value === "ammo" && i.system?.type?.subtype === ammoType && (Number(i.system?.quantity) || 0) > 0)
    .map(i => ({ id: i.id, name: i.name, img: i.img, qty: Number(i.system.quantity) || 0, selected: i.id === chosenId }));
}

function inventoryOilsOf(actor) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .filter(i => i.type === "consumable" && (WEAPON_OIL_BY_ID[i.flags?.[MODULE_ID]?.id] || LL_OIL_BY_ID[i.flags?.[MODULE_ID]?.id]) && (Number(i.system?.quantity) || 0) > 0)
    .map(i => ({ id: i.id, name: i.name, img: i.img, qty: Number(i.system.quantity) || 0 }));
}

/** Todo lo que se unta en un arma: aceites, hierbas de recubrimiento (identificadas) y venenos de herida. */
export function inventoryCoatingsOf(actor) {
  const items = actor?.items?.contents ?? [...(actor?.items ?? [])];
  const herbs = items.filter(i => isHerbCoating(i.flags?.[MODULE_ID]?.hamundHerb) && i.system?.identified !== false && (Number(i.system?.quantity) || 0) > 0);
  const poisons = items.filter(i => isCoatablePoison(i) && (Number(i.system?.quantity) || 0) > 0);
  return [...inventoryOilsOf(actor), ...[...herbs, ...poisons].map(i => ({ id: i.id, name: i.name, img: i.img, qty: Number(i.system.quantity) || 0 }))];
}


const LL_PROP_BY_KEY = Object.fromEntries(LL_PROPERTIES.map(p => [p.key, p]));
const expandedUpgrades = new Set();
const expandedFirearms = new Set();
const cleanTip = (key) => { const v = loc(key); return v !== `AA.${key}` ? v : ""; };

export function upgradesOf(actor, item) {
  const out = [], f = item.flags?.[MODULE_ID] ?? {};
  const seenUpgrades = new Set();
  for (const k of appliedUpgrades(item)) {
    seenUpgrades.add(k);
    const rk = Number(f.props?.[k]);
    const label = `${loc(`Prop.${k}`)}${rk > 1 ? ` +${rk}` : ""}`;
    const slot = LL_PROP_BY_KEY[k]?.modSlot ?? "";
    const desc = cleanTip(`PropDesc.${k}`);
    out.push({
      kind: slot ? "mod" : "upgrade",
      icon: PROP_ICONS[k] ?? "fa-solid fa-wrench",
      label,
      slot: slot ? loc(`ModSlot.${slot}`) : "",
      badge: slot ? loc(`ModSlot.${slot}`) : loc("Hud.UpgKindUpgrade"),
      desc,
      tip: desc
    });
  }
  if (f.enchanted && !seenUpgrades.has(f.enchanted)) {
    const desc = cleanTip(`PropDesc.${f.enchanted}`);
    out.push({
      kind: "magic",
      icon: PROP_ICONS[f.enchanted] ?? "fa-solid fa-wand-magic-sparkles",
      label: loc(`Prop.${f.enchanted}`),
      slot: "",
      badge: loc("Hud.UpgKindEnchant"),
      desc,
      tip: desc
    });
  }
  if (f.masterwork && !seenUpgrades.has("aaMasterwork")) {
    const desc = cleanTip("PropDesc.aaMasterwork");
    out.push({
      kind: "material",
      icon: PROP_ICONS.aaMasterwork ?? "fa-solid fa-hammer",
      label: loc("Material.masterwork"),
      slot: "",
      badge: loc("Hud.UpgKindMaterial"),
      desc,
      tip: desc
    });
  }
  if (f.material) {
    const desc = cleanTip(`MaterialDesc.${f.material}`);
    out.push({
      kind: "material",
      icon: "fa-solid fa-gem",
      label: loc(`Material.${f.material}`),
      slot: "",
      badge: loc("Hud.UpgKindMaterial"),
      desc,
      tip: desc
    });
  }
  if (f.runestone?.key) {
    const desc = cleanTip(`Rune.Desc.${f.runestone.key}`);
    out.push({
      kind: "magic",
      icon: "fa-solid fa-scroll",
      label: loc(`Rune.Name.${f.runestone.key}`),
      slot: "",
      badge: loc("Hud.UpgKindMagic"),
      desc,
      tip: desc
    });
  }
  for (const e of (Array.isArray(f.arcane) ? f.arcane : [])) {
    const desc = cleanTip(`Arcane.Desc.${e.key}`);
    out.push({
      kind: "magic",
      icon: "fa-solid fa-hat-wizard",
      label: loc(`Arcane.Name.${e.key}`),
      slot: "",
      badge: loc("Hud.UpgKindMagic"),
      desc,
      tip: desc
    });
  }
  for (const e of (Array.isArray(f.nybor) ? f.nybor : [])) {
    const desc = cleanTip(`Nybor.Desc.${e.key}`);
    out.push({
      kind: "magic",
      icon: "fa-solid fa-wand-sparkles",
      label: loc(`Nybor.Name.${e.key}`),
      slot: "",
      badge: loc("Hud.UpgKindMagic"),
      desc,
      tip: desc
    });
  }
  const activeBrandKeys = new Set(activeBrands(item, actor).map(b => `${b.key}:${b.level}`));
  for (const b of brandsOf(item)) {
    const isAct = activeBrandKeys.has(`${b.key}:${b.level}`);
    const desc = cleanTip(`Brand.Desc.${b.key}`);
    out.push({
      kind: isAct ? "brand" : "brand-dormant",
      icon: isAct ? "fa-solid fa-fire-flame-curved" : "fa-solid fa-hourglass-half",
      label: `${loc(`Brand.Name.${b.key}`)} (${b.level})`,
      slot: "",
      badge: loc(isAct ? "Hud.UpgKindBrand" : "Hud.UpgKindDormant"),
      desc,
      tip: desc
    });
  }
  const llBr = llBrandOf(item);
  if (llBr && LL_BRAND_BY_KEY[llBr]) {
    const desc = cleanTip(`LLBrand.Desc.${llBr}`);
    out.push({
      kind: "brand",
      icon: "fa-solid fa-industry",
      label: LL_BRAND_BY_KEY[llBr].en,
      slot: "",
      badge: loc("Hud.UpgKindMaker"),
      desc,
      tip: desc
    });
  }
  if (isLLFirearm(item)) {
    const q = llQualityOf(item);
    if (q !== "average") {
      const desc = cleanTip(`LLQuality.Desc.${q}`);
      out.push({
        kind: q === "broken" ? "bad" : q === "poor" ? "warn" : "upgrade",
        icon: "fa-solid fa-award",
        label: loc(`LLQuality.${q}`),
        slot: "",
        badge: loc("Hud.UpgKindQuality"),
        desc,
        tip: desc
      });
    }
  }
  if (f.coatedPoison?.name) {
    const cp = f.coatedPoison;
    const pDesc = `${String(cp.ability || "con").toUpperCase()} ${loc("Poison.DC")} ${cp.dc}${cp.damage ? ` · ${cp.damage} ${loc(`Damage.${cp.damageType || "poison"}`)}` : ""} · ×${cp.hitsRemaining ?? 1}`;
    out.push({
      kind: "oil",
      icon: "fa-solid fa-skull-crossbones",
      label: cp.name,
      slot: "",
      badge: loc("Hud.UpgKindPoison"),
      desc: pDesc,
      tip: pDesc
    });
  }
  if (f.coatedOil?.name && isOilActive(f.coatedOil)) {
    let remMin = null;
    if (f.coatedOil.appliedWorldTime != null && game.time?.worldTime != null) {
      const dur = f.coatedOil.prep === "condensed" ? 600 : 3600;
      remMin = Math.max(1, Math.ceil(Math.max(0, dur - (game.time.worldTime - f.coatedOil.appliedWorldTime)) / 60));
    } else if (f.coatedOil.expiresAt) {
      remMin = Math.max(1, Math.ceil((f.coatedOil.expiresAt - Date.now()) / 60000));
    }
    const desc = remMin ? loc("Hud.OilRemaining", { min: remMin }) : "";
    out.push({
      kind: "oil",
      icon: "fa-solid fa-flask",
      label: f.coatedOil.name,
      slot: "",
      badge: loc("Hud.UpgKindOil"),
      desc,
      tip: desc
    });
  }
  const hcUp = coatingHudInfo(item);
  if (hcUp) {
    const desc = [hcUp.note, coatingTimeText(hcUp)].filter(Boolean).join(" · ");
    out.push({ kind: "herbCoat", icon: "fa-solid fa-seedling", label: hcUp.name, slot: "", badge: loc("Hud.UpgKindHerb"), desc, tip: desc });
  }
  for (const lo of llOilsOf(item)) {
    const now = Number(game?.time?.worldTime ?? 0);
    const remH = lo.expiresAt && now ? Math.max(1, Math.ceil((lo.expiresAt - now) / 3600)) : 24;
    const oilDef = LL_OIL_BY_ID[lo.id];
    const oilDesc = oilDef ? cleanTip(oilDef.descKey) : "";
    const desc = [loc("Hud.LLOilRemaining", { h: remH }), oilDesc].filter(Boolean).join(" · ");
    out.push({
      kind: "oil",
      icon: "fa-solid fa-flask",
      label: lo.name,
      slot: "",
      badge: loc("Hud.UpgKindOil"),
      desc,
      tip: desc
    });
  }
  return out;
}

function firearmInfoOf(actor, item) {
  const isLL = isLLFirearm(item);
  const galCap = capacityOf(item);
  if (!isLL && !galCap && !misfireInfo(item, actor).total) return null;
  const reloadMax = isLL ? llMaxReload(item) : galCap;
  const reloadCur = isLL ? llReloadOf(item) : loadedOf(item);
  const relMax = isLL ? llMaxRel(item) : 0;
  const relCur = isLL ? llRelOf(item) : 0;
  const quality = isLL ? llQualityOf(item) : "average";
  const llBr = llBrandOf(item);
  const gunOilsQty = (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .filter(i => i.flags?.[MODULE_ID]?.id === "ll-gun-oil")
    .reduce((s, i) => s + (Number(i.system?.quantity) || 0), 0);
  const oils = llOilsOf(item).map(lo => {
    const now = Number(game?.time?.worldTime ?? 0);
    const remH = lo.expiresAt && now ? Math.max(1, Math.ceil((lo.expiresAt - now) / 3600)) : 24;
    const oilDef = LL_OIL_BY_ID[lo.id];
    const oilDesc = oilDef ? loc(oilDef.descKey) : "";
    return { name: lo.name, tip: [loc("Hud.LLOilRemaining", { h: remH }), oilDesc].filter(Boolean).join(" · ") };
  });
  const relExempt = llBr === "shootersStock" || hasProp(item, "aaModMasterworkBuild");
  const relRule = relMax ? {
    css: relCur <= 1 ? "bad" : relCur === 2 ? (relExempt ? "good" : "warn") : "good",
    text: relCur <= 2 && relExempt
      ? loc("Hud.RelRuleExempt")
      : relCur <= 1 ? loc("Hud.RelRuleCrit")
      : relCur === 2 ? loc("Hud.RelRuleWarn")
      : loc("Hud.RelRuleOk"),
    short: relCur <= 2 && relExempt
      ? loc("Hud.LLRel", { n: relCur, max: relMax })
      : relCur <= 1 ? loc("Hud.RelBadgeCrit", { n: relCur, max: relMax })
      : relCur === 2 ? loc("Hud.RelBadgeWarn", { n: relCur, max: relMax })
      : loc("Hud.LLRel", { n: relCur, max: relMax })
  } : null;
  return {
    isLL,
    jammed: isBroken(item) || isRuined(item) || quality === "broken" || isLLMalfunctioned(item),
    reload: reloadMax ? { n: reloadCur, max: reloadMax, css: reloadCur > 0 ? "good" : "bad" } : null,
    rel: relMax ? { n: relCur, max: relMax, css: relCur <= 1 ? "bad" : relCur === 2 ? (relExempt ? "good" : "warn") : "good" } : null,
    relRule,
    quality: quality !== "average" ? { key: quality, label: loc(`LLQuality.${quality}`), css: quality === "broken" ? "bad" : quality === "poor" ? "warn" : "good", tip: loc(`LLQuality.Desc.${quality}`) } : null,
    malfunctioned: isLLMalfunctioned(item),
    loudFt: isLL ? llLoudDistance(item) : null,
    brand: llBr && LL_BRAND_BY_KEY[llBr] ? { key: llBr, label: LL_BRAND_BY_KEY[llBr].en, tip: loc(`LLBrand.Desc.${llBr}`) } : null,
    oils,
    gunOilsQty,
    maintainUrgent: relMax > 0 && relCur <= 2,
    reloadUrgent: reloadMax > 0 && reloadCur === 0
  };
}

/** Lo que enseña el panel para un personaje (o null). */
const HUD_PREFS_KEY = "aa-hud-prefs";
function loadHudPrefs() {
  try {
    const raw = globalThis.localStorage?.getItem?.(HUD_PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}
function saveHudPrefs() {
  try {
    globalThis.localStorage?.setItem?.(HUD_PREFS_KEY, JSON.stringify({ compactMode, hudScale, hudLocked }));
  } catch { /* sin localStorage */ }
}
const _initPrefs = loadHudPrefs();
let arsenalOpen = false;
/** Fila de preferencias de la cabecera (Manual, Compacto, Tamaño, Fijar), plegada por defecto. */
let prefsOpen = false;
let compactMode = Boolean(_initPrefs.compactMode);
let hudScale = [0.85, 1, 1.15].includes(Number(_initPrefs.hudScale)) ? Number(_initPrefs.hudScale) : 1;
let hudLocked = Boolean(_initPrefs.hudLocked);
let arsenalSearch = "";
let arsenalCat = "all";
let arsenalProp = "all";

export function hudModel(actor) {
  if (!actor) return null;
  const items = actor.items?.contents ?? [...(actor.items ?? [])];
  const equippedArmor = items
    .filter(i => i.system?.equipped && i.type === "equipment" && ["light", "medium", "heavy", "shield"].includes(i.system?.type?.value))
    .map(i => i.name);
  return {
    id: actor.id, name: actor.name, img: actor.img,
    ac: actor.system?.attributes?.ac?.value ?? null, guard: guardBonus(actor) || 0,
    acTip: equippedArmor.length ? loc("Hud.ArmorTip", { ac: actor.system?.attributes?.ac?.value ?? "—", list: equippedArmor.join(", ") }) : loc("Hud.AC"),
    target: targetsOf()[0]?.actor?.name ?? null,
    retribution: actor.getFlag?.(MODULE_ID, "retribution")?.type ?? null,
    intoxication: (() => {
      const st = getIntoxicationState(actor);
      if (!st.level) return null;
      const isEs = (game.i18n?.lang ?? "es").startsWith("es");
      const summary = intoxicationPenaltiesFor(st.level).map(p => `${p.level}. ${isEs ? p.es : p.en}`).join(" | ");
      return { level: st.level, summary };
    })(),
    addictions: (() => {
      const st = getIntoxicationState(actor);
      const active = Object.values(st.addictions ?? {}).filter(a => a?.addicted);
      if (!active.length) return null;
      const list = active.map(a => { const t = addictionTerms(a); return `${drugName(a.id) ?? a.id} (${loc("Herbal.NextDc", { dc: t.dc })}, ${t.days}d)`; }).join(", ");
      return { count: active.length, firstId: active[0].id, list };
    })(),
    oils: inventoryCoatingsOf(actor),
    // Hierbas sin identificar: cuántas clases y los intentos que quedan hasta el próximo descanso.
    herbs: (() => { const n = unidentifiedHerbs(actor).length; return n ? { n, left: herbIdentifyBudget(actor) } : null; })(),
    // Banco de armero: sólo con kit de armero. El número: armas de fuego que piden atención (averiadas, sucias, rotas o con
    // la fiabilidad en 2 o menos). El sabotaje no cuenta: no se nota sin examinarla en el banco.
    gunsmith: gunsmithKitOf(actor) ? {
      attention: gunsmithFirearms(actor).filter(i => !isRuined(i) && (needsCare(i) || llQualityOf(i) === "broken" || (llMaxRel(i) && llRelOf(i) <= 2))).length
    } : null,
    hands: handsTracked(actor) ? (() => {
      const h = handsLoad(actor);
      return { ...h, reserve: h.reserve.map(i => ({ id: i.id, name: i.name, cost: handCost(i) })), items: heldItems(actor, h.reserve) };
    })() : null,
    handsSetup: !handsTracked(actor) && getSetting("handsRule") !== "off" && Boolean(game.user?.isGM),
    sets: (() => {
      const st = weaponSetsOf(actor);
      const byId = new Map(allItems(actor).map(i => [i.id, i.name]));
      return { active: st.active, other: st[st.active === "a" ? "b" : "a"].map(id => byId.get(id)) };
    })(),
    handConflict: (() => { if (!handsTracked(actor)) return false; const h = handsLoad(actor); return h.used > h.total; })(),
    unequipped: unequippedArmaments(actor).map(item => ({
      id: item.id,
      hands: handCost(item),
      stow: (stowPlan(actor, item)?.stow ?? []).map(i => i.name),
      rarity: item.system?.rarity || "", typeLabel: typeLabelOf(item),
      allProps: propsOf(item),
      attackSummary: attackSummaryOf(actor, item), facts: cardFacts(actor, item),
      name: item.name,
      img: item.img,
      damage: item.type === "weapon" ? damageText(item) : armorText(item),
      twoHanded: isTwoHandedItem(item),
      versatile: item.type === "weapon" && hasProp(item, "ver"),
      shield: isShieldItem(item),
      cat: isShieldItem(item) ? "shield" : (CONFIG.DND5E?.weaponTypeMap?.[item.system?.type?.value] === "ranged" ? "ranged" : "melee"),
      props: ["mgc", "fin", "thr", "rch"].filter(k => hasProp(item, k)),
      isFirearm: isFirearmWeapon(item),
      instantSwitch: activeBrands(item, actor).some(b => b.key === "instantSwitch"),
      firearm: item.type === "weapon" ? firearmInfoOf(actor, item) : null
    })),
    weapons: equippedWeapons(actor).map(item => {
      const modes = item.type === "weapon" ? modesOf(item) : [];
      const compatAmmo = compatAmmoOf(actor, item, modes[0]?.activity);
      const baseDice = item.type === "weapon" ? dice(item.system?.damage?.base) : "";
      return { id: item.id, name: item.name, img: item.img, pinned: Boolean(item.flags?.[MODULE_ID]?.hudPinned), baseDice,
        rarity: item.system?.rarity || "", typeLabel: typeLabelOf(item), attackSummary: attackSummaryOf(actor, item, modes[0]?.activity), facts: cardFacts(actor, item, modes[0]?.activity), damage: item.type === "weapon" ? damageText(item) : armorText(item),
        twoHanded: isTwoHandedItem(item), versatile: item.type === "weapon" && hasProp(item, "ver"),
        props: propsOf(item), upgrades: item.type === "weapon" || item.type === "equipment" ? upgradesOf(actor, item) : [],
        firearm: item.type === "weapon" ? firearmInfoOf(actor, item) : null,
        modes, actions: actionsOf(item, modes[0]?.activity, actor), states: statesOf(actor, item), tools: toolsOf(item), compatAmmo,
        coatings: item.type === "weapon" || item.type === "consumable" ? coatingsOf(actor, item) : [] };
    })
  };
}

/* ---------------- HTML ---------------- */

const btn = (action, data, icon, label, extra = "") => `<button type="button" data-aa-hud="${action}"`
  + Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("")
  + `${extra}><i class="${esc(icon)}" inert></i><span>${esc(label)}</span></button>`;

function weaponHTML(w, hands = null) {
  const stuck = w.firearm?.jammed ? loc("Hud.JammedNote") : "";
  const modes = w.modes.map(m => stuck || needsFreeHand(m, w, hands)
    ? btn("attack", { item: w.id, activity: m.activity, mode: m.mode }, m.icon, m.label, ` class="aa-hud-mode is-blocked" data-tooltip="${esc(stuck || loc("Hud.NeedFreeHand"))}"`)
    : btn("attack", { item: w.id, activity: m.activity, mode: m.mode }, m.icon, m.label, ' class="aa-hud-mode"')).join("");
  const actions = w.actions.map(a => {
    const usesPill = a.usesText ? `<em class="aa-hud-uses-pill${a.spent ? " is-spent" : ""}">${esc(a.usesText)}</em>` : "";
    const costSpan = a.cost ? `<em class="aa-hud-cost-tag">${esc(a.cost)}</em>` : "";
    return `<button type="button" data-aa-hud="use" data-item="${esc(w.id)}" data-activity="${esc(a.activity)}" class="aa-hud-action${a.secondary ? " is-secondary" : ""}${a.urgent ? " aa-hud-urgent" : ""}${a.spent ? " aa-hud-spent" : ""}${a.costType === "bonus" ? " is-bonus" : a.costType === "reaction" ? " is-reaction" : ""}"${a.tip ? ` data-tooltip="${esc(a.tip)}"` : ""}><i class="${esc(a.icon)}" inert></i><span>${esc(a.label)}</span>${usesPill}${costSpan}</button>`;
  }).join("");
  const tools = w.tools.map(t => btn(t.action, { item: w.id }, t.icon, t.label, ` class="aa-hud-tool${t.on ? " active" : ""}"`)).join("");
  const skipInStates = new Set([...(w.firearm ? ["llLoaded", "llRel", "llBrand", "llOil", "llQuality", "llMalfunction", "llMods"] : []), ...(w.coatings?.length ? ["oil", "herbCoat", "poison"] : [])]);
  // Recubrimientos: cada uno con su icono, nombre, lo que le queda y una barra que se vacía.
  const coatsRow = w.coatings?.length ? `<div class="aa-hud-coats">${w.coatings.map(c => `<span class="aa-hud-coat is-${esc(c.kind)}" data-tooltip="${esc(c.tip)}" aria-label="${esc(c.tip)}">`
    + `<i class="${esc(c.icon)}" inert></i><b>${esc(c.name)}</b>${c.left ? `<em>${esc(c.left)}</em>` : ""}`
    + (c.frac != null ? `<span class="aa-hud-coat-bar" style="--v: ${c.frac}"></span>` : "") + `</span>`).join("")}</div>` : "";
  const states = w.states.filter(s => !skipInStates.has(s.key)).map(s => s.key === "ammoCount" && w.compatAmmo?.length ? `<button type="button" class="aa-hud-state aa-hud-ammo-btn ${s.css}" data-aa-hud="pickAmmo" data-item="${esc(w.id)}" data-tooltip="${esc(loc("Hud.AmmoSelectTip", { weapon: w.name }))}"><i class="${esc(s.icon)}" inert></i> ${esc(s.label)}</button>` : `<span class="aa-hud-state ${s.css}"${s.tip ? ` data-tooltip="${esc(s.tip)}"` : ""}><i class="${esc(s.icon)}" inert></i> ${esc(s.label)}</span>`).join("");
  const hasGood = w.states.some(s => s.css === "good") || w.upgrades.length > 0;
  const upgOpen = expandedUpgrades.has(w.id);
  const fwOpen = expandedFirearms.has(w.id);
  const hasBrand = w.upgrades.some(u => u.kind === "brand" || u.kind === "brand-dormant");
  const upgBtnLabel = loc(hasBrand ? "Hud.UpgradesBrandsBtn" : "Hud.UpgradesBtn", { n: w.upgrades.length });
  const upgToggle = w.upgrades.length
    ? `<button type="button" class="aa-hud-upg-toggle${upgOpen ? " active" : ""}" data-aa-hud="toggleUpgrades" data-item="${esc(w.id)}" data-tooltip="${esc(loc("Hud.UpgradesToggleTip"))}"><i class="fa-solid fa-wrench" inert></i><span>${esc(upgBtnLabel)}</span></button>`
    : "";
  const fwUrgent = Boolean(w.firearm && (w.firearm.malfunctioned || w.firearm.maintainUrgent || w.firearm.reloadUrgent));
  const fwToggle = w.firearm
    ? `<button type="button" class="aa-hud-upg-toggle aa-hud-fw-toggle${fwOpen ? " active" : ""}${fwUrgent ? " aa-hud-urgent" : ""}" data-aa-hud="toggleFirearm" data-item="${esc(w.id)}" data-tooltip="${esc(loc("Hud.FirearmHudTip"))}"><i class="fa-solid fa-oil-can" inert></i><span>${esc(loc("Hud.FirearmHudBtn"))}</span></button>`
    : "";
  const reserve = hands?.reserve?.some(r => r.id === w.id);
  const handBadge = (w.twoHanded ? `<span class="aa-hud-hand-tag" data-tooltip="${esc(loc("Hud.TwoHandedTip"))}">${esc(loc("Hud.TwoHandedTag"))}</span>` : "")
    + (reserve ? `<span class="aa-hud-hand-tag is-reserve" data-tooltip="${esc(loc("Hud.ReserveNote"))}">${esc(loc("Hud.ReserveTag"))}</span>` : "");
  const inlineTags = w.upgrades
    .filter(u => u.kind === "runestone" || u.kind === "brand")
    .slice(0, 2)
    .map(u => `<span class="aa-hud-inline-tag is-${esc(u.kind)}" data-tooltip="${esc(u.desc || u.label)}"><i class="${esc(u.icon)}" inert></i> ${esc(u.label)}</span>`)
    .join("");
  // Favorita, renombrar y guardar: se ven al pasar el ratón por la tarjeta (la estrella siempre, si está fijada).
  const quickBtns = `<span class="aa-hud-quick">`
    + `<button type="button" class="aa-hud-rename-btn${w.pinned ? " is-pinned" : ""}" data-aa-hud="pinWeapon" data-item="${esc(w.id)}" data-tooltip="${esc(loc("Hud.PinTip"))}" aria-label="${esc(loc("Hud.PinTip"))}"><i class="fa-${w.pinned ? "solid" : "regular"} fa-star" inert></i></button>`
    + `<button type="button" class="aa-hud-rename-btn" data-aa-hud="rename" data-item="${esc(w.id)}" data-tooltip="${esc(loc("Hud.RenameTip"))}" aria-label="${esc(loc("Hud.RenameTip"))}"><i class="fa-solid fa-pen" inert></i></button>`
    + `<button type="button" class="aa-hud-rename-btn" data-aa-hud="toggleEquip" data-item="${esc(w.id)}" data-tooltip="${esc(loc("Hud.UnequipBtn"))}" aria-label="${esc(loc("Hud.UnequipBtn"))}"><i class="fa-solid fa-box-archive" inert></i></button>`
    + `</span>`;
  // Ataque, crítico y daño, alineados a la derecha del nombre.
  const stats = [
    w.attackSummary ? `<span class="aa-hud-atk-badge" data-tooltip="${esc(loc("Hud.AtkTip"))}">${esc(w.attackSummary.bonusText)}</span>` : "",
    w.attackSummary?.critText ? `<span class="aa-hud-crit-badge">${esc(w.attackSummary.critText)}</span>` : "",
    w.damage ? `<span class="aa-hud-dmg">${esc(w.damage)}</span>` : ""
  ].join("");
  const upgSection = w.upgrades.length && upgOpen
    ? `<div class="aa-hud-upgrades">${w.upgrades.map(u => `<div class="aa-hud-upg-row is-${esc(u.kind)}"><div class="aa-hud-upg-head"><i class="${esc(u.icon)}" inert></i><strong>${esc(u.label)}</strong>${u.badge ? `<em class="aa-hud-slot-tag">${esc(u.badge)}</em>` : ""}</div>${u.desc ? `<p class="aa-hud-upg-desc">${esc(u.desc)}</p>` : ""}</div>`).join("")}</div>`
    : "";
  let firearmSection = "";
  if (w.firearm) {
    const fw = w.firearm;
    const fStats = [];
    // Carga y fiabilidad como medidores (como en la ficha de detalles), con el texto completo en el tooltip.
    const gauge = (icon, n, max, css, label) => `<span class="aa-hud-gauge is-${esc(css || "good")}" style="--v: ${Math.max(0, Math.min(1, n / (max || 1)))}" data-tooltip="${esc(label)}" aria-label="${esc(label)}"><i class="${icon}" inert></i><b></b><em>${n}/${max}</em></span>`;
    const gauges = [
      fw.reload ? gauge("fa-solid fa-rotate", fw.reload.n, fw.reload.max, fw.reload.n === 0 ? "bad" : fw.reload.css, loc("Hud.Loaded", { n: fw.reload.n, max: fw.reload.max })) : "",
      fw.rel ? gauge("fa-solid fa-wrench", fw.rel.n, fw.rel.max, fw.rel.css, loc("Hud.LLRel", { n: fw.rel.n, max: fw.rel.max })) : ""
    ].join("");
    if (fw.quality) fStats.push(`<span class="aa-hud-firearm-stat ${fw.quality.css}" data-tooltip="${esc(fw.quality.tip)}"><i class="fa-solid fa-award" inert></i> ${esc(fw.quality.label)}</span>`);
    if (fw.malfunctioned) fStats.push(`<span class="aa-hud-firearm-stat bad"><i class="fa-solid fa-triangle-exclamation" inert></i> ${esc(loc("Hud.LLMalfunction"))}</span>`);
    if (fw.loudFt !== null) fStats.push(`<span class="aa-hud-firearm-stat"><i class="fa-solid fa-volume-high" inert></i> ${esc(loc("Hud.LoudFt", { ft: fw.loudFt }))}</span>`);
    if (fw.isLL) fStats.push(`<span class="aa-hud-firearm-stat ${fw.gunOilsQty === 0 && fw.maintainUrgent ? "warn" : ""}"><i class="fa-solid fa-oil-can" inert></i> ${esc(loc("Hud.GunOilsBag", { n: fw.gunOilsQty }))}</span>`);
    for (const lo of fw.oils) fStats.push(`<span class="aa-hud-firearm-stat good" data-tooltip="${esc(lo.tip)}"><i class="fa-solid fa-flask" inert></i> ${esc(lo.name)}</span>`);
    let fwDrawer = "";
    if (fwOpen) {
      const notes = [];
      if (fw.brand) notes.push(`<div class="aa-hud-upg-row is-brand"><div class="aa-hud-upg-head"><i class="fa-solid fa-industry" inert></i><strong>${esc(fw.brand.label)}</strong><em class="aa-hud-slot-tag">${esc(loc("Hud.UpgKindMaker"))}</em></div>${fw.brand.tip ? `<p class="aa-hud-upg-desc">${esc(fw.brand.tip)}</p>` : ""}</div>`);
      if (fw.quality) notes.push(`<div class="aa-hud-upg-row"><div class="aa-hud-upg-head"><i class="fa-solid fa-award" inert></i><strong>${esc(fw.quality.label)}</strong><em class="aa-hud-slot-tag">${esc(loc("Hud.UpgKindQuality"))}</em></div>${fw.quality.tip ? `<p class="aa-hud-upg-desc">${esc(fw.quality.tip)}</p>` : ""}</div>`);
      for (const lo of fw.oils) notes.push(`<div class="aa-hud-upg-row is-oil"><div class="aa-hud-upg-head"><i class="fa-solid fa-flask" inert></i><strong>${esc(lo.name)}</strong><em class="aa-hud-slot-tag">${esc(loc("Hud.UpgKindOil"))}</em></div>${lo.tip ? `<p class="aa-hud-upg-desc">${esc(lo.tip)}</p>` : ""}</div>`);
      const ruleBox = fw.relRule ? `<div class="aa-fw-rule-callout ${fw.relRule.css}"><i class="fa-solid ${fw.relRule.css === "good" ? "fa-circle-check" : "fa-triangle-exclamation"}" inert></i><span>${esc(fw.relRule.text)}</span></div>` : "";
      const oilApplyBtn = fw.isLL ? `<button type="button" class="aa-hud-tool" data-aa-hud="useGunOil"><i class="fa-solid fa-flask" inert></i><span>${esc(loc("Hud.OilBtn"))}</span></button>` : "";
      fwDrawer = `<div class="aa-hud-firearm-drawer">${ruleBox}${notes.join("")}${oilApplyBtn ? `<div class="aa-hud-buttons">${oilApplyBtn}</div>` : ""}</div>`;
    }
    firearmSection = `<div class="aa-hud-firearm">${gauges ? `<div class="aa-hud-gauges">${gauges}</div>` : ""}${fStats.length ? `<div class="aa-hud-firearm-row">${fStats.join("")}</div>` : ""}${fwDrawer}</div>`;
  }
  return `<article class="aa-hud-weapon r-${esc(w.rarity || "common")}${hasGood ? " is-buffed" : ""}" data-item="${esc(w.id)}">`
    // Ficha del arma al pasar el ratón (la misma que en la barra de BG3, con el tooltip HTML de Foundry y su estilo).
    + `<span class="aa-wb-icon aa-hud-icon"><img class="aa-hud-img" src="${esc(w.img ?? "")}" alt="" width="40" height="40" data-aa-hud="inspect" data-item="${esc(w.id)}" data-tooltip-class="aa-tt-tooltip"`
    + ` data-tooltip-html="${esc(weaponCardHTML(w, { core: true, hint: loc("Hud.PanelCardHint"), note: hands?.reserve?.some(r => r.id === w.id) ? loc("Hud.ReserveNote") : "" }))}"></span>`
    + `<div class="aa-hud-body"><div class="aa-hud-title"><span class="aa-hud-wname" data-aa-hud="inspect" data-item="${esc(w.id)}" data-tooltip="${esc(loc("Forge.InspectItem"))}">${esc(w.name)}</span>${handBadge}${quickBtns}${inlineTags}<span class="aa-hud-stats">${stats}</span></div>`
    + (w.props.length ? `<div class="aa-hud-props">${w.props.map(p => propPill(p.key, p.value)).join("")}</div>` : "")
    + upgSection
    + firearmSection
    + coatsRow
    + (modes || actions || tools ? `<div class="aa-hud-buttons">${[modes, actions, tools].filter(Boolean).join('<span class="aa-hud-btn-sep" aria-hidden="true"></span>')}</div>` : "")
    + (() => {
      const ammoSel = w.compatAmmo?.length
        ? `<select class="aa-hud-ammo-select" data-aa-hud-select="setAmmo" data-item="${esc(w.id)}" data-tooltip="${esc(loc("Hud.AmmoSelectTip", { weapon: w.name }))}">${w.compatAmmo.map(a => `<option value="${esc(a.id)}"${a.selected ? " selected" : ""}>${esc(a.name)} (×${a.qty})</option>`).join("")}</select>`
        : "";
      // Los desplegables de mejoras y de arma de fuego van al final de la fila de estados.
      const toggles = upgToggle || fwToggle ? `<span class="aa-hud-title-actions">${upgToggle}${fwToggle}</span>` : "";
      return (states || ammoSel || toggles) ? `<div class="aa-hud-states">${ammoSel}${states}${toggles}</div>` : "";
    })()
    + `</div></article>`;
}

/** Propiedad del panel: icono y nombre corto (con su valor); la regla, en el tooltip. En modo compacto, sólo el icono. */
function propPill(key, value) {
  const v = propValueText(key, value);
  const name = `${propName(key)}${v ? ` ${v}` : ""}`;
  const tip = propTooltip(key) || name;
  return `<span class="aa-hud-prop" data-aa-prop="${esc(key)}" data-tooltip="${esc(tip)}" data-tooltip-direction="UP">${propIcon(key)}<span>${esc(name)}</span></span>`;
}

/* ---------------- barra dentro de BG3 Inspired HUD ---------------- */

/** Texto del tooltip de una casilla: líneas unidas con « · ». */
const tipOf = (...parts) => parts.flat().filter(Boolean).join(" · ");

/** Lo que se sabe de un arma, para el tooltip de su casilla de ataque. */
function weaponTipLines(w) {
  const props = w.props.map(p => propName(p.key) + (p.value ? ` ${propValueText(p.key, p.value)}` : "")).join(", ");
  const states = w.states.filter(s => !["llLoaded", "llRel"].includes(s.key)).map(s => s.label).join(", ");
  const fw = w.firearm;
  return [
    props,
    states,
    fw?.relRule?.text ?? "",
    fw?.malfunctioned ? loc("Hud.LLMalfunction") : "",
    fw?.quality ? fw.quality.label : "",
    fw?.brand ? fw.brand.label : "",
    w.upgrades.length ? loc(w.upgrades.some(u => u.kind === "brand" || u.kind === "brand-dormant") ? "Hud.UpgradesBrandsBtn" : "Hud.UpgradesBtn", { n: w.upgrades.length }) : ""
  ];
}

/**
 * Una casilla de la barra, con la misma estructura que las de BG3: imagen o icono, contador arriba a la derecha,
 * bonificador arriba a la izquierda y un icono pequeño abajo a la izquierda. `tone`: good | warn | bad | urgent.
 */
function deckCell({ action, data = {}, img = "", icon = "", cost = "", tl = "", tr = "", trTone = "", bl = "", br = "", tone = "", spent = false, active = false, tip = "", label = "", name = "", cls: extra = "", coat = null }) {
  const attrs = Object.entries({ item: data.item, activity: data.activity, mode: data.mode }).filter(([, v]) => v)
    .map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
  const cls = ["aa-bg3-slot", extra, img ? "has-img" : "is-icon", cost ? `cost-${cost}` : "", tone ? `is-${tone}` : "", spent ? "is-spent" : "", active ? "is-active" : ""].filter(Boolean).join(" ");
  return `<button type="button" class="${cls}" data-aa-hud="${esc(action)}"${attrs} data-tooltip="${esc(tip)}" aria-label="${esc(label || tip)}">`
    + (img ? `<img src="${esc(img)}" alt="">` : `<i class="aa-bg3-slot-icon ${esc(icon)}" inert></i>`)
    + (tl ? `<span class="aa-bg3-slot-tl">${esc(tl)}</span>` : "")
    + (tr ? `<span class="aa-bg3-slot-tr${trTone ? ` is-${trTone}` : ""}">${esc(tr)}</span>` : "")
    + (bl ? `<span class="aa-bg3-slot-bl"><i class="${esc(bl)}" inert></i></span>` : "")
    + (br ? `<span class="aa-bg3-slot-br"><i class="${esc(br)}" inert></i></span>` : "")
    // Recubrimiento (el que antes se acaba): icono, lo que queda y su barra; «+N» si lleva más.
    + (coat ? `<span class="aa-bg3-slot-coat is-${esc(coat.kind)}" style="--v: ${coat.frac ?? 1}"><i class="${esc(coat.icon)}" inert></i>${coat.left ? `<em>${esc(coat.left)}</em>` : ""}`
      + `${coat.more ? `<span class="aa-bg3-slot-coat-more">+${coat.more}</span>` : ""}</span>` : "")
    // Nombre al pie, como las casillas de BG3: sólo se ve con su ajuste «Mostrar nombres» (data-item-name="true").
    + (name ? `<span class="aa-bg3-slot-name${String(name).length > 12 ? " is-long" : ""}">${esc(name)}</span>` : "")
    + `</button>`;
}

/** Tipo del objeto para la cabecera de la ficha: «Marcial cuerpo a cuerpo», «Escudo»… */
function typeLabelOf(item) {
  if (isShieldItem(item)) return game.i18n.localize(CONFIG.DND5E?.equipmentTypes?.shield ?? "DND5E.EquipmentShield");
  const t = CONFIG.DND5E?.weaponTypes?.[item.system?.type?.value];
  return t ? game.i18n.localize(typeof t === "string" ? t : t.label ?? "") : "";
}

const UPG_ICON = { upgrade: "fa-solid fa-hammer", mod: "fa-solid fa-screwdriver-wrench", magic: "fa-solid fa-wand-magic-sparkles", material: "fa-solid fa-cube", brand: "fa-solid fa-fire-flame-curved", "brand-dormant": "fa-solid fa-fire-flame-curved" };

/**
 * Ficha del arma al pasar el ratón, con las clases de la ficha de objeto de BG3 (bg3-tt-*) para que se vea igual que la
 * suya, más lo del módulo: propiedades, Mejoras y Marcas, arma de fuego y estados. BG3 pinta el data-tooltip como HTML.
 */
function weaponCardHTML(w, { mode = null, note = "", hint = loc("Hud.Bg3CardHint"), core = false } = {}) {
  const rar = w.rarity ? `aa-rar-${esc(w.rarity)}` : "";
  const sub = [w.typeLabel, w.rarity ? loc(`Rarity.${w.rarity}`) : ""].filter(Boolean).join(" · ");
  const stat = (k, v) => (v ? `<li><strong>${esc(k)}:</strong> <span class="bg3-tt-stat-value">${esc(v)}</span></li>` : "");
  const fw = w.firearm;
  const f = w.facts ?? {};
  const props = (w.props ?? []).map(p => `<li class="bg3-tt-pill"><span>${esc(propName(p.key) + (p.value ? ` ${propValueText(p.key, p.value)}` : ""))}</span></li>`).join("");
  const upg = (w.upgrades ?? []).map(u => `<li class="aa-tt-upg${u.kind === "brand" ? " is-brand" : u.kind === "brand-dormant" ? " is-brand is-dormant" : ""}"><i class="${UPG_ICON[u.kind] ?? "fa-solid fa-star"}" inert></i> ${esc(u.label)}</li>`).join("");
  const fwBits = fw ? [
    fw.reload ? `${loc("Hud.CardLoad")} ${fw.reload.n}/${fw.reload.max}` : "",
    fw.rel ? `${loc("Hud.CardRel")} ${fw.rel.n}/${fw.rel.max}` : "",
    fw.quality?.label ?? "", fw.brand?.label ?? "", ...(fw.oils ?? []).map(o => o.name),
    fw.malfunctioned ? loc("Hud.LLMalfunction") : ""
  ].filter(Boolean) : [];
  const states = (w.states ?? []).filter(s => !["llLoaded", "llRel", "loaded", "ammoCount"].includes(s.key))
    .map(s => `<li class="aa-tt-state is-${esc(s.css || "info")}">${esc(s.label)}</li>`).join("");
  return `<section class="dnd5e2 bg3-tt-card aa-tt${core ? " aa-tt-core" : ""}">`
    + `<section class="bg3-tt-header"><div class="bg3-tt-top"><img class="bg3-tt-portrait" src="${esc(w.img ?? "")}" alt="">`
    + `<div class="bg3-tt-name"><span class="bg3-tt-title ${rar}">${esc(w.name)}</span>${sub ? `<span class="bg3-tt-subtitle">${esc(sub)}</span>` : ""}</div></div></section>`
    + `<ul class="bg3-tt-stats">${stat(loc("Hud.CardAttack"), w.attackSummary?.bonusText)}${stat(loc("Hud.CardDamage"), f.dmg ?? w.damage)}`
    + `${stat(loc("Hud.CardRange"), f.rng)}${stat(loc("Hud.CardHands"), f.hands)}${stat(loc("Hud.CardCrit"), f.crit)}${stat(loc("Hud.CardMastery"), f.mast)}`
    + `${mode && (w.modes?.length ?? 0) > 1 ? stat(loc("Hud.CardMode"), mode.label) : ""}</ul>`
    + (note ? `<p class="aa-tt-note">${esc(note)}</p>` : "")
    + (props ? `<ul class="bg3-tt-pills aa-tt-props">${props}</ul>` : "")
    + (upg ? `<div class="aa-tt-sec"><h4>${esc(loc((w.upgrades ?? []).some(u => String(u.kind).startsWith("brand")) ? "Hud.CardUpgBrands" : "Hud.CardUpg"))}</h4><ul class="aa-tt-list">${upg}</ul></div>` : "")
    + (fwBits.length ? `<div class="aa-tt-sec"><h4>${esc(loc("Hud.CardFirearm"))}</h4><p class="aa-tt-line">${fwBits.map(esc).join(" · ")}</p></div>` : "")
    + (states ? `<ul class="aa-tt-states">${states}</ul>` : "")
    + (hint ? `<div class="bg3-tt-hint">${esc(hint)}</div>` : "")
    + `</section>`;
}

/** Ficha de una acción del arma (Parada, Recargar, Mantener, runas…), con el mismo estilo que la del arma. */
function actionCardHTML(w, act, { count = "", countLabel = "", rule = "" } = {}) {
  const costCls = act.costType === "bonus" ? "bonus" : act.costType === "reaction" ? "reaction" : "action";
  const stat = (k, v) => (v ? `<li><strong>${esc(k)}:</strong> <span class="bg3-tt-stat-value">${esc(v)}</span></li>` : "");
  const desc = act.tip && act.tip !== act.label ? act.tip : "";
  return `<section class="dnd5e2 bg3-tt-card aa-tt aa-tt-act">`
    + `<section class="bg3-tt-header"><div class="bg3-tt-top"><div class="aa-tt-icon cost-${costCls}"><i class="${esc(act.icon)}" inert></i></div>`
    + `<div class="bg3-tt-name"><span class="bg3-tt-title">${esc(act.label)}</span><span class="bg3-tt-subtitle">${esc(w.name)}</span></div></div></section>`
    + `<ul class="bg3-tt-stats">${stat(loc("Hud.CardCost"), act.cost)}${stat(countLabel || loc("Hud.CardUses"), count || act.usesText)}</ul>`
    + (act.spent ? `<p class="aa-tt-note">${esc(loc("Hud.CardSpent"))}</p>` : "")
    + (desc ? `<p class="aa-tt-desc">${esc(desc)}</p>` : "")
    + (rule ? `<p class="aa-tt-line">${esc(rule)}</p>` : "")
    + `<div class="bg3-tt-hint">${esc(loc("Hud.CardUseHint"))}</div></section>`;
}

/** ¿Le falta una mano libre para usar este modo? (versátil a dos manos: el arma ya ocupa una, necesita otra). */
const needsFreeHand = (mode, w, hands) => mode.mode === "twoHanded" && !w.twoHanded && hands && hands.used >= hands.total;

/** Tamaños de la barra de BG3, de menor a mayor (ajuste de cliente «bg3BarSize», botones − y +). */
export const BAR_SIZES = ["bg3", "big", "bigger", "huge"];
const barSize = () => (BAR_SIZES.includes(getSetting("bg3BarSize")) ? getSetting("bg3BarSize") : "big");
/** «Como BG3» usa sus 3 filas; los demás, 2 filas de casillas más grandes. */
const barRows = (size = barSize()) => (size === "bg3" ? 3 : 2);
async function stepBarSize(dir) {
  const i = BAR_SIZES.indexOf(barSize());
  const next = BAR_SIZES[Math.max(0, Math.min(BAR_SIZES.length - 1, i + dir))];
  if (next !== barSize()) await setSetting("bg3BarSize", next);
  renderHud();
  return next;
}

/** Casillas de un arma: ataques, acciones, herramientas, munición y limpiar recubrimientos. */
export function weaponCells(w, hands = null) {
  const cells = [];
  const fw = w.firearm;
  const ammoState = w.states.find(s => s.key === "loaded" || s.key === "ammoCount");
  const fwBad = Boolean(fw && (fw.jammed || fw.reload?.n === 0));
  const fwWarn = Boolean(fw && (w.states.some(s => s.css === "warn" && (s.key === "misfire" || s.key.startsWith("fault-"))) || fw.maintainUrgent || fw.reloadUrgent || fw.rel?.css === "warn"));
  const buffed = w.states.some(s => s.css === "good");
  // Recubrimientos temporales (aceite o hierba): la casilla brilla mientras duren; el icono dice qué lleva el arma.
  const herbCoated = w.states.some(s => s.key === "herbCoat");
  const oiled = w.states.some(s => s.key === "oil");
  const coats = w.coatings ?? [];
  const coat = coats.length ? { ...coats[0], more: coats.length - 1 } : null;
  const upgIcon = coat ? "" : herbCoated ? "fa-solid fa-seedling" : oiled ? "fa-solid fa-flask" : buffed ? "fa-solid fa-wand-sparkles" : "";
  const charges = w.states.find(s => s.key === "itemCharges");
  const lines = weaponTipLines(w);
  const reserve = Boolean(hands?.reserve?.some(r => r.id === w.id));
  for (const mode of w.modes) {
    const noHand = needsFreeHand(mode, w, hands), blocked = noHand || Boolean(fw?.jammed);
    const why = noHand ? loc("Hud.NeedFreeHand") : fw?.jammed ? loc("Hud.JammedNote") : reserve ? loc("Hud.ReserveNote") : "";
    const count = fw?.reload ? `${fw.reload.n}/${fw.reload.max}` : ammoState ? ammoState.label.replace(/^[^0-9×]*/, "") : charges ? `${charges.rem}/${charges.max}` : "";
    cells.push(deckCell({
      action: "attack", data: { item: w.id, activity: mode.activity, mode: mode.mode }, img: w.img,
      tl: w.attackSummary?.bonusText ?? "", tr: count, trTone: fw?.reload?.n === 0 || /^×?0$/.test(count) || (charges && !ammoState && !fw?.reload && charges.rem === 0) ? "bad" : "",
      bl: w.modes.length > 1 ? mode.icon : "", br: upgIcon,
      tone: fwBad ? "bad" : fwWarn ? "warn" : buffed ? "good" : "", spent: blocked,
      name: w.modes.length > 1 ? mode.label : w.name, cls: `r-${w.rarity || "common"}${reserve ? " is-reserve" : ""}${coat || herbCoated || oiled ? " is-coated" : ""}`, coat,
      tip: weaponCardHTML(w, { mode, note: why }),
      label: tipOf(`${w.name}: ${mode.label}`, why, [w.attackSummary?.bonusText, w.damage].filter(Boolean).join(" "), lines, loc("Hud.Bg3RightClick"))
    }));
  }  // Mejoras y Marcas (y calidad, fabricante, aceites y cargas de las armas de fuego): su casilla, con el número y la lista.
  const actCharges = w.states.filter(s => s.key.startsWith("charges-"));
  const extras = [fw?.quality?.label, fw?.brand?.label, ...(fw?.oils ?? []).map(o => o.name), ...actCharges.map(c => c.label)].filter(Boolean);
  if (w.upgrades.length || extras.length) {
    const hasBrand = w.upgrades.some(u => u.kind === "brand" || u.kind === "brand-dormant");
    cells.push(deckCell({
      action: "weaponDetails", data: { item: w.id }, icon: "fa-solid fa-sparkles", cls: "aa-bg3-upg", name: loc(hasBrand ? "Hud.CardUpgBrands" : "Hud.CardUpg"),
      tr: w.upgrades.length ? String(w.upgrades.length) : "", tone: hasBrand ? "brand" : "",
      tip: weaponCardHTML(w, { hint: loc("Hud.Bg3CardHintDetails") }),
      label: tipOf(`${w.name}: ${loc(hasBrand ? "Hud.UpgradesBrandsBtn" : "Hud.UpgradesBtn", { n: w.upgrades.length })}`,
        w.upgrades.map(u => u.label).join(", "), extras.join(", "), loc("Hud.Bg3RightClick"))
    }));
  }

  for (const act of w.actions) {
    const isReload = act.activity === "aaReload00000000" && fw?.reload;
    const isMaint = act.activity === "aaMaintain000000" && fw?.rel;
    const count = isReload ? `${fw.reload.n}/${fw.reload.max}` : isMaint ? `${fw.rel.n}/${fw.rel.max}` : (act.usesText ?? "");
    const trTone = isReload && fw.reload.n === 0 ? "bad" : isMaint ? fw.rel.css : act.spent ? "bad" : "";
    cells.push(deckCell({
      action: "use", data: { item: w.id, activity: act.activity }, icon: act.icon,
      cost: act.costType === "bonus" ? "bonus" : act.costType === "reaction" ? "reaction" : "action",
      tr: count, trTone, spent: act.spent, name: act.label, tone: act.urgent ? "urgent" : (isMaint && fw.rel.css === "warn" ? "warn" : ""),
      tip: actionCardHTML(w, act, { count, countLabel: isReload ? loc("Hud.CardLoad") : isMaint ? loc("Hud.CardRel") : "", rule: isMaint ? fw.relRule?.text : "" }),
      label: tipOf(`${w.name}: ${act.label}`, count ? `(${count})` : "", act.cost, isMaint ? fw.relRule?.text : "", act.tip && act.tip !== act.label ? act.tip : "")
    }));
  }
  for (const tool of w.tools) {
    cells.push(deckCell({ action: tool.action, data: { item: w.id }, icon: tool.icon, active: tool.on, name: tool.label, tip: tipOf(`${w.name}: ${tool.label}`) }));
  }
  if (fw?.malfunctioned) {
    cells.push(deckCell({ action: "fixMalfunction", data: { item: w.id }, icon: "fa-solid fa-triangle-exclamation", tone: "urgent", name: loc("Hud.LLMalfunction"), tip: tipOf(w.name, loc("Hud.LLMalfunction")) }));
  }
  if (w.compatAmmo?.length) {
    const sel = w.compatAmmo.find(a => a.selected) ?? w.compatAmmo[0];
    cells.push(deckCell({
      action: "pickAmmo", data: { item: w.id }, img: sel.img ?? w.img, tr: `×${sel.qty}`, trTone: sel.qty ? "" : "bad",
      bl: "fa-solid fa-bullseye", name: sel.name, tip: tipOf(loc("Hud.AmmoSelectTip", { weapon: w.name }), `${sel.name} (×${sel.qty})`)
    }));
  }
  // Escudos y armaduras sin acciones: una casilla para ver sus detalles.
  if (!cells.length) cells.push(deckCell({ action: "weaponDetails", data: { item: w.id }, img: w.img, br: upgIcon, name: w.name, cls: reserve ? "is-reserve" : "",
    tip: weaponCardHTML(w, { note: reserve ? loc("Hud.ReserveNote") : "", hint: loc("Hud.Bg3CardHintDetails") }), label: tipOf(w.name, w.damage, lines, reserve ? loc("Hud.ReserveNote") : "") }));
  return cells;
}

/** Bandeja flotante de la barra (encima de ella): armas sin equipar, para equiparlas con un clic. */
function deckArsenalHTML(m) {
  const cells = m.unequipped.map(u => {
    const tag = u.twoHanded ? loc("Hud.TwoHandedTag") : u.versatile ? loc("Hud.VersatileTag") : u.shield ? loc("Hud.ShieldTag") : "";
    const swap = u.stow?.length > 0;
    return deckCell({
      action: "toggleEquip", data: { item: u.id }, img: u.img, tl: tag,
      tr: u.firearm?.reload ? `${u.firearm.reload.n}/${u.firearm.reload.max}` : "",
      br: swap ? "fa-solid fa-right-left" : "", tone: swap ? "swap" : "", name: u.name,
      tip: weaponCardHTML({ ...u, props: u.allProps ?? [], upgrades: [], states: [] },
        { note: swap ? loc("Hud.EquipWillStow", { names: u.stow.join(", ") }) : "", hint: loc("Hud.Bg3EquipHint") }),
      label: tipOf(u.name, u.damage, u.twoHanded ? loc("Hud.TwoHandedTip") : "",
        swap ? loc("Hud.EquipWillStow", { names: u.stow.join(", ") }) : loc("Hud.EquipBtn"))
    });
  });
  return `<div class="aa-bg3-pop" data-rows="${barRows()}" data-size="${barSize()}" role="dialog" aria-label="${esc(loc("Hud.ArsenalTip"))}">`
    + `<div class="aa-bg3-pop-title"><i class="fa-solid fa-suitcase" inert></i> ${esc(loc("Hud.ArsenalBtn", { n: m.unequipped.length }))}<span>${esc(loc("Hud.Bg3EquipHint"))}</span></div>`
    + `<div class="aa-bg3-pop-grid">${cells.join("")}</div></div>`;
}

/**
 * Botón de conjunto de armas (I / II, como en BG3): enseña el activo y, en su ayuda, lo que equipa el otro.
 * @param {"bg3"|"panel"} where
 */
function setButton(m, where) {
  if (!m?.sets) return "";
  const cur = m.sets.active === "b" ? "II" : "I", next = m.sets.active === "b" ? "I" : "II";
  const tip = loc("Hud.SetSwapTip", { cur, next, names: m.sets.other?.length ? m.sets.other.join(", ") : loc("Hud.SetNone") });
  const cls = where === "bg3" ? "aa-bg3-set" : "aa-hud-icon aa-hud-set";
  const badge = where === "bg3" ? "aa-bg3-set-badge" : "aa-hud-icon-badge aa-hud-set-badge";
  return `<button type="button" class="${cls}" data-aa-hud="swapSet" data-tooltip="${esc(tip)}" aria-label="${esc(tip)}">`
    + `<i class="fa-solid fa-arrow-right-arrow-left" inert></i><span class="${badge}">${cur}</span></button>`;
}

/**
 * Barra de armas dentro de BG3 Inspired HUD (sustituye a su barra central mientras está abierta): la misma altura,
 * casillas y colores del tema de BG3. A la izquierda, la CA, los avisos y las herramientas; luego un bloque de
 * casillas por arma, y el resto, casillas vacías. Clic derecho en una casilla: detalles del arma.
 */
export function bg3BarHTML(m) {
  if (!m) return "";
  const rb = (action, icon, label, { tone = "", badge = 0, active = false } = {}) => `<button type="button" class="aa-bg3-mini-btn${tone ? ` is-${tone}` : ""}${active ? " is-active" : ""}" data-aa-hud="${action}" data-tooltip="${esc(label)}" aria-label="${esc(label)}"><i class="${icon}" inert></i>${badge ? `<span class="aa-bg3-mini-badge">${badge}</span>` : ""}</button>`;
  const alerts = [
    m.intoxication?.level ? rb("recoverIntox", "fa-solid fa-wine-glass", loc("Hud.IntoxTip", { level: m.intoxication.level, summary: m.intoxication.summary }), { tone: "bad", badge: m.intoxication.level }) : "",
    m.addictions?.count ? rb("clearAddiction", "fa-solid fa-pills", loc("Hud.AddictTip", { list: m.addictions.list }), { tone: "warn", badge: m.addictions.count }) : "",
    m.retribution ? `<span class="aa-bg3-mini-btn is-good is-static" data-tooltip="${esc(`${loc("Hud.RetributionChip", { type: m.retribution })}: ${loc("Rune.Desc.retribution")}`)}"><i class="fa-solid fa-crosshairs" inert></i></span>` : ""
  ].join("");
  const tools = [
    rb("forge", "fa-solid fa-hammer", loc("Forge.Title")),
    m.unequipped?.length ? rb("toggleArsenal", "fa-solid fa-suitcase", `${loc("Hud.ArsenalBtn", { n: m.unequipped.length })} · ${loc("Hud.ArsenalTip")}`, { active: arsenalOpen, badge: m.unequipped.length }) : "",
    m.oils?.length ? rb("useOil", "fa-solid fa-flask", loc("Hud.CoatBtn"), { badge: m.oils.length }) : "",
    m.herbs ? rb("identifyHerbs", "fa-solid fa-seedling", loc("Hud.HerbsTip", m.herbs), { badge: m.herbs.n, tone: m.herbs.left ? "warn" : "" }) : "",
    m.gunsmith ? rb("gunsmith", "fa-solid fa-screwdriver-wrench", loc("Gunsmith.HudTip"), { badge: m.gunsmith.attention, tone: m.gunsmith.attention ? "warn" : "" }) : "",
    getMerchants().length ? rb("shop", "fa-solid fa-store", loc("Merchant.OpenStoreBtn")) : "",
    game.user?.isGM ? rb("loot", "fa-solid fa-treasure-chest", loc("Hud.LootBtn")) : "",
    rb("manual", "fa-solid fa-book-open", loc("Hud.ManualBtn"))
  ].join("");
  const guard = m.guard ? `<em>+${m.guard}</em>` : "";
  const nRail = (alerts + tools).split('class="aa-bg3-mini-btn').length - 1;
  const railCols = nRail <= 6 ? 2 : Math.ceil(nRail / 2);
  const rail = `<div class="aa-bg3-rail" data-size="${barSize()}">`
    // Arriba, la CA y el conjunto de armas (I / II), como los dos botones de conjunto de BG3.
    + `<div class="aa-bg3-rail-top"><span class="aa-bg3-rail-ac" data-tooltip="${esc(m.acTip || loc("Hud.AC"))}"><i class="fa-solid fa-shield-halved" inert></i>${esc(String(m.ac ?? "—"))}${guard}</span>${setButton(m, "bg3")}</div>`
    + handsCounter(m.hands, "aa-bg3-rail-hands", m.handsSetup)
    // Hasta 6 botones, 2 columnas; con más (muchos avisos a la vez), dos filas parejas para no pasar de la altura de la
    // barra ni dejar un botón suelto abajo.
    + `<div class="aa-bg3-rail-btns"${railCols > 2 ? ` style="--aa-rail-cols:${railCols}"` : ""}>${alerts}${tools}</div></div>`;
  // Un bloque por arma (2 o 3 filas según el tamaño, tantas columnas como haga falta) y separadores como los de BG3.
  const size = barSize(), rows = barRows(size), at = BAR_SIZES.indexOf(size);
  const groups = m.weapons.map(w => {
    const cells = weaponCells(w, m.hands);
    const pad = (rows - (cells.length % rows)) % rows;
    return `<div class="aa-bg3-group" data-item="${esc(w.id)}" style="--aa-cols:${Math.ceil(cells.length / rows)}">${cells.join("")}${`<span class="aa-bg3-slot-empty" aria-hidden="true"></span>`.repeat(pad)}</div>`;
  });
  const sizeTip = (k) => esc(`${loc(k)} · ${loc(`Hud.BarSize.${size}`)}`);
  const zoom = `<div class="aa-bg3-zoom">`
    + `<button type="button" data-aa-hud="barSmaller" data-tooltip="${sizeTip("Hud.BarSmaller")}" aria-label="${esc(loc("Hud.BarSmaller"))}"${at <= 0 ? " disabled" : ""}><i class="fa-solid fa-minus" inert></i></button>`
    + `<button type="button" data-aa-hud="barBigger" data-tooltip="${sizeTip("Hud.BarBigger")}" aria-label="${esc(loc("Hud.BarBigger"))}"${at >= BAR_SIZES.length - 1 ? " disabled" : ""}><i class="fa-solid fa-plus" inert></i></button>`
    + `</div>`;
  const sep = `<span class="aa-bg3-sep" aria-hidden="true"></span>`;
  const fill = `<div class="aa-bg3-fill" aria-hidden="true">${`<span class="aa-bg3-slot-empty"></span>`.repeat(60)}</div>`;
  const empty = m.weapons.length ? "" : `<span class="aa-bg3-empty-msg">${esc(loc("Hud.Empty"))}</span>`;
  const showPop = Boolean(m.unequipped?.length && (arsenalOpen || !m.weapons.length));
  // Las armas van en una franja que se desplaza a lo ancho cuando no caben (barra, arrastre o rueda del ratón).
  const scroll = groups.length ? `<div class="aa-bg3-scroll" id="aa-bg3-scroll" tabindex="-1">${groups.join(sep)}${sep}</div>` : "";
  // Barra propia, siempre visible cuando las armas no caben (la nativa puede ser invisible en Windows/Electron).
  const hbar = groups.length
    ? `<div class="aa-bg3-hbar" role="scrollbar" aria-controls="aa-bg3-scroll" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${esc(loc("Hud.ScrollWeapons"))}" hidden><div class="aa-bg3-hbar-thumb"></div></div>`
    : "";
  return `${showPop ? deckArsenalHTML(m) : ""}${rail}<div class="aa-bg3-grid" data-rows="${rows}" data-size="${size}">${scroll}${fill}${empty}${zoom}${hbar}</div>`;
}

/** HTML del panel. */
/** Ancho mínimo del asa de la barra de armas, para poder agarrarla aunque haya muchas armas. */
const HBAR_MIN_THUMB = 24;

/** Coloca la barra de desplazamiento propia según la franja de armas: visible sólo si no caben. */
export function syncDeckBar(root) {
  const grid = root?.querySelector?.(".aa-bg3-grid");
  const sc = grid?.querySelector?.(".aa-bg3-scroll");
  const hbar = grid?.querySelector?.(".aa-bg3-hbar");
  if (!sc || !hbar) return;
  const max = sc.scrollWidth - sc.clientWidth;
  const over = max > 1;
  grid.classList.toggle("is-overflow", over);
  hbar.hidden = !over;
  if (!over) return;
  const track = sc.clientWidth;
  const tw = Math.max(HBAR_MIN_THUMB, Math.round(track * sc.clientWidth / sc.scrollWidth));
  const frac = Math.min(1, Math.max(0, sc.scrollLeft / max));
  hbar.style.left = `${sc.offsetLeft}px`;
  hbar.style.width = `${track}px`;
  const thumb = hbar.querySelector(".aa-bg3-hbar-thumb");
  if (thumb) {
    thumb.style.width = `${tw}px`;
    thumb.style.transform = `translateX(${Math.round((track - tw) * frac)}px)`;
  }
  hbar.setAttribute("aria-valuenow", String(Math.round(frac * 100)));
}

/** Lleva el centro del asa a la posición x de la barra (pulsación o arrastre). */
export function deckBarScrollTo(sc, x, track) {
  const max = sc.scrollWidth - sc.clientWidth;
  if (max <= 0 || track <= 0) return;
  const tw = Math.max(HBAR_MIN_THUMB, track * sc.clientWidth / sc.scrollWidth);
  const span = Math.max(1, track - tw);
  const frac = Math.min(1, Math.max(0, (x - tw / 2) / span));
  sc.scrollLeft = Math.round(frac * max);
}

export function hudHTML(m, { collapsed = false, bg3Deck = false } = {}) {
  if (!m) return "";
  const guard = m.guard ? ` <span class="aa-hud-guard" data-tooltip="${esc(loc("Hud.GuardTip", { n: m.guard }))}">+${m.guard}</span>` : "";
  const alerts = m.weapons.reduce((n, w) => n + w.states.filter(s => s.css === "bad").length + (w.firearm?.malfunctioned ? 1 : 0) + (w.firearm?.reloadUrgent ? 1 : 0) + (w.firearm?.maintainUrgent ? 1 : 0), 0);
  const compactInfo = collapsed && m.weapons.length
    ? `<span class="aa-hud-count">${m.weapons.length} ⚔️${alerts ? ` <strong class="aa-hud-alert">!${alerts}</strong>` : ""}</span>`
    : "";
  const toggleBtn = bg3Deck
    ? `<button type="button" class="aa-bg3-back-btn" data-aa-hud="bg3Back" data-tooltip="${esc(loc("Hud.Bg3BackTip"))}" aria-label="${esc(loc("Hud.Bg3BackTip"))}"><i class="fa-solid fa-arrow-left" inert></i><span>${esc(loc("Hud.Bg3Back"))}</span></button>`
    : `<button type="button" data-aa-hud="collapse" data-tooltip="${esc(loc(collapsed ? "Hud.Expand" : "Hud.Collapse"))}" aria-label="${esc(loc(collapsed ? "Hud.Expand" : "Hud.Collapse"))}"><i class="fa-solid fa-chevron-${collapsed ? "up" : "down"}" inert></i></button>`;
  const icon = (action, ic, label, { active = false, badge = null } = {}) => `<button type="button" class="aa-hud-icon${active ? " active" : ""}" data-aa-hud="${action}" data-tooltip="${esc(label)}" aria-label="${esc(label)}"><i class="${ic}" inert></i>${badge ? `<span class="aa-hud-icon-badge">${esc(badge)}</span>` : ""}</button>`;
  // Botones de uso frecuente; las preferencias van en la fila «⋯».
  const tools = collapsed
    ? setButton(m, "panel") + icon("forge", "fa-solid fa-hammer", loc("Forge.Title"))
    : [
      setButton(m, "panel"),
      icon("forge", "fa-solid fa-hammer", loc("Forge.Title")),
      m.unequipped?.length ? icon("toggleArsenal", "fa-solid fa-suitcase", `${loc("Hud.ArsenalBtn", { n: m.unequipped.length })} · ${loc("Hud.ArsenalTip")}`, { active: arsenalOpen, badge: m.unequipped.length }) : "",
      getMerchants().length ? icon("shop", "fa-solid fa-store", loc("Merchant.OpenStoreBtn")) : "",
      game.user?.isGM ? icon("loot", "fa-solid fa-treasure-chest", loc("Hud.LootBtn")) : "",
      m.oils?.length ? icon("useOil", "fa-solid fa-flask", loc("Hud.CoatBtn"), { badge: m.oils.length }) : "",
      m.herbs ? icon("identifyHerbs", "fa-solid fa-seedling", loc("Hud.HerbsTip", m.herbs), { badge: m.herbs.n }) : "",
      m.gunsmith ? icon("gunsmith", "fa-solid fa-screwdriver-wrench", loc("Gunsmith.HudTip"), { badge: m.gunsmith.attention || null }) : "",
      icon("togglePrefs", "fa-solid fa-ellipsis", loc("Hud.MoreTip"), { active: prefsOpen })
    ].join("");
  const head = `<header class="aa-hud-head"${bg3Deck ? "" : ` data-tooltip="${esc(loc("Hud.DragTip"))}"`}><img src="${esc(m.img ?? "")}" alt="" width="24" height="24"><span class="aa-hud-name">${esc(m.name)}</span>`
    + `<span class="aa-hud-ac" data-tooltip="${esc(m.acTip || loc("Hud.AC"))}" aria-label="${esc(loc("Hud.ACShort", { ac: m.ac ?? "—" }))}"><i class="fa-solid fa-shield" inert></i><b>${esc(String(m.ac ?? "—"))}</b>${guard}</span>`
    + handsCounter(m.hands, "aa-hud-hands", m.handsSetup)
    + compactInfo
    + (m.target && !collapsed ? `<span class="aa-hud-target"><i class="fa-solid fa-crosshairs" inert></i> ${esc(m.target)}</span>` : "")
    + (m.retribution && !collapsed ? `<span class="aa-hud-retribution" data-tooltip="${esc(loc("Rune.Desc.retribution"))}"><i class="fa-solid fa-bolt" inert></i> ${esc(loc("Hud.RetributionChip", { type: m.retribution }))}</span>` : "")
    + (m.intoxication?.level ? `<button type="button" class="aa-hud-retribution aa-hud-intox" data-aa-hud="recoverIntox" data-tooltip="${esc(loc("Hud.IntoxTip", { level: m.intoxication.level, summary: m.intoxication.summary }))}"><i class="fa-solid fa-wine-glass" inert></i> ${esc(loc("Hud.IntoxChip", { level: m.intoxication.level }))}</button>` : "")
    + (m.addictions?.count ? `<button type="button" class="aa-hud-retribution aa-hud-addict" data-aa-hud="clearAddiction" data-tooltip="${esc(loc("Hud.AddictTip", { list: m.addictions.list }))}"><i class="fa-solid fa-pills" inert></i> ${esc(loc("Hud.AddictChip", { n: m.addictions.count }))}</button>` : "")
    + `<span class="aa-hud-spacer"></span><span class="aa-hud-tools">${tools}${toggleBtn}</span></header>`;
  // Preferencias, con texto: manual, modo compacto, tamaño y fijar la posición (las tres últimas, no dentro de BG3).
  const prefBtn = (action, ic, label, active = false) => `<button type="button" class="aa-hud-pref${active ? " active" : ""}" data-aa-hud="${action}"><i class="${ic}" inert></i><span>${esc(label)}</span></button>`;
  const prefs = prefsOpen && !collapsed
    ? `<div class="aa-hud-prefs">${prefBtn("manual", "fa-solid fa-book-open", loc("Hud.PrefManual"))}`
      + (bg3Deck ? "" : prefBtn("toggleCompact", `fa-solid fa-${compactMode ? "expand" : "compress"}`, loc("Hud.PrefCompact"), compactMode)
        + prefBtn("cycleScale", "fa-solid fa-magnifying-glass-plus", loc("Hud.PrefScale", { pct: Math.round(hudScale * 100) }))
        + prefBtn("toggleLock", `fa-solid fa-${hudLocked ? "lock" : "lock-open"}`, loc("Hud.PrefLock"), hudLocked))
      + `</div>`
    : "";
  const conflictWarn = m.handConflict ? `<div class="aa-fw-rule-callout bad" style="margin:4px 6px 0;"><i class="fa-solid fa-hands" inert></i><span>${esc(loc("Hud.HandsOver", { used: m.hands.used, total: m.hands.total }))}</span></div>` : "";
  const reserveNote = !m.handConflict && m.hands?.reserve?.length
    ? `<div class="aa-hud-reserve"><i class="fa-solid fa-person-walking-arrow-loop-left" inert></i><span>${esc(loc("Hud.ReserveBanner", { names: m.hands.reserve.map(r => r.name).join(", ") }))}</span></div>` : "";
  const showArsenal = Boolean(m.unequipped?.length && (arsenalOpen || !m.weapons.length));
  const arsFiltered = showArsenal ? m.unequipped.filter(u => {
    if (arsenalCat !== "all" && u.cat !== arsenalCat) return false;
    if (arsenalProp !== "all" && !u.props?.includes(arsenalProp)) return false;
    if (arsenalSearch && !u.name.toLowerCase().includes(arsenalSearch.toLowerCase())) return false;
    return true;
  }) : [];
  const hasActiveFilter = arsenalCat !== "all" || arsenalProp !== "all" || Boolean(arsenalSearch);
  const arsFilterBar = showArsenal && (m.unequipped.length > 2 || hasActiveFilter)
    ? `<div class="aa-hud-arsenal-filter"><input type="search" class="aa-hud-arsenal-search" data-aa-hud-search value="${esc(arsenalSearch)}" placeholder="${esc(loc("Hud.ArsenalSearch"))}">${[["all", "Hud.ArsenalAll"], ["melee", "Hud.ArsenalMelee"], ["ranged", "Hud.ArsenalRanged"], ["shield", "Hud.ArsenalShield"]].map(([k, lk]) => `<button type="button" class="aa-hud-tool${arsenalCat === k ? " active" : ""}" data-aa-hud="arsenalCat" data-cat="${k}"><span>${esc(loc(lk))}</span></button>`).join("")}<span class="aa-hud-btn-sep" aria-hidden="true"></span>${[["all", "Hud.ArsenalPropAll"], ["mgc", "Hud.ArsenalPropMagic"], ["fin", "Hud.ArsenalPropFinesse"], ["thr", "Hud.ArsenalPropThrown"], ["rch", "Hud.ArsenalPropReach"]].map(([k, lk]) => `<button type="button" class="aa-hud-tool${arsenalProp === k ? " active" : ""}" data-aa-hud="arsenalProp" data-prop="${k}"><span>${esc(loc(lk))}</span></button>`).join("")}</div>`
    : "";
  const arsEmptyRow = arsFiltered.length ? "" : `<div class="aa-hud-arsenal-row"><span class="aa-hud-arsenal-name aa-muted">${esc(loc("Hud.ArsenalNoMatch"))}</span><button type="button" class="aa-hud-tool" data-aa-hud="arsenalReset"><i class="fa-solid fa-rotate-left" inert></i><span>${esc(loc("Hud.ArsenalReset"))}</span></button></div>`;
  const arsenalDrawer = showArsenal
    ? `<div class="aa-hud-arsenal">${arsFilterBar}${arsEmptyRow}${arsFiltered.map(u => {
      const tag = u.twoHanded ? loc("Hud.TwoHandedTag") : u.versatile ? loc("Hud.VersatileTag") : u.shield ? loc("Hud.ShieldTag") : "";
      const fwBadge = u.firearm?.reload ? `<span class="aa-hud-state ${u.firearm.reload.css}"><i class="fa-solid fa-rotate" inert></i> ${u.firearm.reload.n}/${u.firearm.reload.max}</span>` : "";
      const swBtn = u.instantSwitch ? `<button type="button" class="aa-hud-tool active" data-aa-hud="instantSwitch" data-item="${esc(u.id)}" data-tooltip="${esc(loc("Hud.InstantSwitchTip"))}"><i class="fa-solid fa-shuffle" inert></i><span>${esc(loc("Hud.InstantSwitch"))}</span></button>` : "";
      const card = weaponCardHTML({ ...u, props: u.allProps ?? [], upgrades: [], states: [] }, { core: true, hint: loc("Hud.PanelArsenalHint"),
        note: u.stow?.length ? loc("Hud.EquipWillStow", { names: u.stow.join(", ") }) : "" });
      return `<div class="aa-hud-arsenal-row"><img src="${esc(u.img ?? "")}" alt="" width="24" height="24" data-aa-hud="inspect" data-item="${esc(u.id)}" data-tooltip-class="aa-tt-tooltip" data-tooltip-html="${esc(card)}"><span class="aa-hud-arsenal-name">${esc(u.name)}</span>${tag ? `<span class="aa-hud-hand-tag">${esc(tag)}</span>` : ""}${fwBadge}${u.damage ? `<span class="aa-hud-dmg">${esc(u.damage)}</span>` : ""}${swBtn}${u.stow?.length
        ? `<button type="button" class="aa-hud-tool is-swap" data-aa-hud="toggleEquip" data-item="${esc(u.id)}" data-tooltip="${esc(loc("Hud.EquipWillStow", { names: u.stow.join(", ") }))}"><i class="fa-solid fa-right-left" inert></i><span>${esc(loc("Hud.SwapBtn"))}</span></button>`
        : `<button type="button" class="aa-hud-tool" data-aa-hud="toggleEquip" data-item="${esc(u.id)}"><i class="fa-solid fa-hand" inert></i><span>${esc(loc("Hud.EquipBtn"))}</span></button>`}</div>`;
    }).join("")}</div>`
    : "";
  const body = m.weapons.length ? m.weapons.map(w => weaponHTML(w, m.hands)).join("") : `<p class="aa-hud-empty"><i class="fa-solid fa-hand" inert></i> ${esc(loc("Hud.Empty"))}</p>`;
  return `${head}${collapsed ? "" : `${prefs}${conflictWarn}${reserveNote}${arsenalDrawer}<div class="aa-hud-weapons">${body}</div>`}`;
}

/* ---------------- acciones ---------------- */

/** Ataca con el modo elegido: lo deja como «último modo» de la actividad (así sale elegido en el diálogo) y la usa. */
export async function attackWith(item, activityId, mode, event = null, extra = {}) {
  const act = findActivity(item, activityId);
  if (!act) throw new Error(loc("Hud.NoActivity"));
  if (mode) await item.setFlag("dnd5e", `last.${activityId}.attackMode`, mode);
  const ammoId = item.getFlag?.("dnd5e", `last.${activityId}.ammunition`);
  const ammoItem = ammoId ? (item.actor?.items?.get?.(ammoId) ?? (item.actor?.items?.contents ?? [...(item.actor?.items ?? [])]).find(i => i.id === ammoId)) : null;
  const hasAmmo = (Number(ammoItem?.system?.quantity) || 0) > 0;
  const cfg = { event };
  if (mode) cfg.attackMode = mode;
  if (hasAmmo) cfg.ammunition = ammoId;
  if (extra.disadvantage) cfg.disadvantage = true;
  return act.use?.(cfg);
}


async function pickFromList(DialogV2, title, promptText, entries, confirmLabel) {
  if (entries.length <= 4) {
    return DialogV2.wait({
      window: { title },
      content: `<p>${esc(promptText)}</p>`,
      buttons: entries.map((e, i) => ({
        action: e.id,
        label: e.label,
        default: e.selected ?? i === 0,
        callback: () => e.id
      })),
      rejectClose: false
    });
  }
  const opts = entries.map(e => `<option value="${esc(e.id)}"${e.selected ? " selected" : ""}>${esc(e.label)}</option>`).join("");
  return DialogV2.wait({
    window: { title },
    content: `<form class="aa-picker-form"><p>${esc(promptText)}</p><select name="pick" style="width:100%;">${opts}</select></form>`,
    buttons: [{
      action: "ok",
      label: confirmLabel,
      default: true,
      callback: (_ev, button) => button.form?.elements?.pick?.value ?? null
    }],
    rejectClose: false
  });
}

async function pickWeaponAmmo(actor, weapon) {
  if (!actor || !weapon) return null;
  const attacks = activitiesOf(weapon).filter(a => a?.type === "attack");
  const ammoList = compatAmmoOf(actor, weapon, actId(attacks[0]));
  if (!ammoList.length) return null;
  const DialogV2 = foundry?.applications?.api?.DialogV2;
  if (!DialogV2) {
    for (const a of attacks) await weapon.setFlag?.("dnd5e", `last.${actId(a)}.ammunition`, ammoList[0].id);
    return ammoList[0].id;
  }
  const chosenId = await pickFromList(
    DialogV2,
    loc("Hud.PickAmmoTitle", { weapon: weapon.name }),
    loc("Hud.AmmoSelectTip", { weapon: weapon.name }),
    ammoList.map(a => ({ id: a.id, label: `${a.name} (×${a.qty})${a.selected ? " ✓" : ""}`, selected: a.selected })),
    loc("Hud.Use")
  );
  if (!chosenId) return null;
  for (const a of attacks) await weapon.setFlag?.("dnd5e", `last.${actId(a)}.ammunition`, chosenId);
  renderHud();
  return chosenId;
}

async function pickAndUseOil(actor, event = null, { oilsOnly = false } = {}) {
  const oils = oilsOnly ? inventoryOilsOf(actor) : inventoryCoatingsOf(actor);
  if (!oils.length) return null;
  if (oils.length === 1) return actor.items.get(oils[0].id)?.use?.({ event });
  const DialogV2 = foundry?.applications?.api?.DialogV2;
  if (!DialogV2) return actor.items.get(oils[0].id)?.use?.({ event });
  const chosenId = await pickFromList(
    DialogV2,
    loc(oilsOnly ? "Hud.PickOilTitle" : "Hud.PickCoatTitle"),
    loc(oilsOnly ? "Hud.OilBtn" : "Hud.CoatBtn"),
    oils.map((o, i) => ({ id: o.id, label: `${o.name} (×${o.qty})`, selected: i === 0 })),
    loc("Hud.Use")
  );
  if (!chosenId) return null;
  return actor.items.get(chosenId)?.use?.({ event });
}

/** Lo que hace cada botón del panel. */
export async function hudAction(actor, action, data = {}, event = null) {
  const item = data.item ? (actor?.items?.get?.(data.item) ?? (actor?.items?.contents ?? [...(actor?.items ?? [])]).find(i => i.id === data.item) ?? null) : null;
  switch (action) {
    case "attack": return attackWith(item, data.activity, data.mode, event);
    case "use": return findActivity(item, data.activity)?.use?.({ event });
    case "dry": return setWet(item, false);
    case "glow": return toggleGlow(item);
    case "recoverIntox": return recoverIntoxication(actor, 1);
    case "clearAddiction": {
      const st = getIntoxicationState(actor);
      const active = Object.values(st.addictions ?? {}).filter(a => a?.addicted);
      if (!active.length) return null;
      const DialogV2 = foundry?.applications?.api?.DialogV2;
      if (!DialogV2?.prompt) return clearAddictionState(actor, active[0].id);
      // Con una sola también pregunta: un clic suelto no debe curar a nadie.
      const wt = game?.time?.worldTime;
      const opts = active.map(a => {
        const t = addictionTerms(a);
        const due = wt != null && t.days > 0 && (Number(wt) - Number(a.updatedAt ?? 0)) >= t.days * SECONDS_PER_DAY;
        return `<option value="${esc(a.id)}">${esc(drugName(a.id) ?? a.id)} (${esc(loc("Herbal.NextDc", { dc: t.dc }))}, ${esc(t.days)}d${due ? ` — ${esc(loc("Hud.AddictDueTag"))}` : ""})</option>`;
      }).join("");
      return DialogV2.prompt({
        window: { title: loc("Hud.AddictSelectTitle") },
        content: `<p>${esc(loc("Hud.AddictSelectPrompt"))}</p><select name="drugId" style="width:100%;">${opts}</select>`,
        ok: {
          label: loc("Hud.AddictClearBtn"),
          callback: async (_ev, button) => {
            const chosen = button.form?.elements?.drugId?.value ?? active[0].id;
            return clearAddictionState(actor, chosen);
          }
        },
        rejectClose: false
      });
    }
    case "cleanPoison": return cleanWeaponPoison(item);
    case "cleanHerb": return coatingOf(item) && item?.update ? item.update(herbCoatingRemoval(item)) : null;
    case "cleanOil": {
      if (!item?.update) return null;
      const p = {};
      unsetPath(p, `flags.${MODULE_ID}.coatedOil`);
      unsetPath(p, `flags.${MODULE_ID}.llOils`);
      await item.update(coatingMagicUpdate(item, { remove: ["oil"] }, p));
      await syncWeaponBane(item).catch(() => {});
      return item;
    }
    case "fixMalfunction": return llFixMalfunction(item);
    case "hummingbirdReload": return llHummingbirdReload(item);
    case "hexBreakerUse": return llUseHexBreaker(item);
    case "doubleBarrel": { const m = modesOf(item)[0]; return m ? attackWith(item, m.activity, m.mode, event, { disadvantage: true }) : null; }
    case "quickLoad": return quickLoad(actor, item);
    case "fbEthereal": return item.setFlag(MODULE_ID, "fbEthereal", !item.flags?.[MODULE_ID]?.fbEthereal);
    case "fbElement": { const cur = item.flags?.[MODULE_ID]?.fbElemType || "fire", next = FB_ELEMENTS[(FB_ELEMENTS.indexOf(cur) + 1) % FB_ELEMENTS.length]; return item.setFlag(MODULE_ID, "fbElemType", next); }
    case "illuminator": return toggleIlluminator(actor, item);
    case "prismaticType": return pickPrismaticType(item);
    case "inspect": return item?.sheet?.render?.({ force: true });
    case "shop": { const m = getMerchants()[0]; return m ? openForge(actor, m) : openForge(actor); }
    case "forge": return openForge(actor);
    case "gunsmith": return openGunsmith(actor);
    case "loot": return openLoot();
    case "manual": return openForgeManual();
    case "useOil": return pickAndUseOil(actor, event);
    case "identifyHerbs": return globalThis.HerbolarioAlquimia?.openHerbalism?.(actor.id, { tab: "use" });
    case "useGunOil": return pickAndUseOil(actor, event, { oilsOnly: true });
    case "pickAmmo": return pickWeaponAmmo(actor, item);
    case "rename": return renameWeapon(item);
    case "weaponDetails": return showWeaponDetailsDialog(actor, item);
    case "instantSwitch": return performInstantSwitch(actor, item);
    case "toggleEquip": return toggleEquipItem(actor, item);
    case "setAmmo": {
      if (!item || !data.ammoId) return null;
      const actIdMain = modesOf(item)[0]?.activity;
      if (actIdMain) await item.setFlag?.("dnd5e", `last.${actIdMain}.ammunition`, data.ammoId);
      renderHud();
      return data.ammoId;
    }
    case "toggleCompact": { compactMode = !compactMode; saveHudPrefs(); renderHud(); return false; }
    case "cycleScale": { hudScale = hudScale === 1 ? 1.15 : hudScale === 1.15 ? 0.85 : 1; saveHudPrefs(); renderHud(); return false; }
    case "toggleLock": { hudLocked = !hudLocked; saveHudPrefs(); renderHud(); return false; }
    case "togglePrefs": { prefsOpen = !prefsOpen; renderHud(); return false; }
    case "hands": return pickHands(actor);
    case "swapSet": return swapWeaponSet(actor);
    case "barBigger": return stepBarSize(1);
    case "barSmaller": return stepBarSize(-1);
    case "pinWeapon": {
      if (!item) return null;
      await item.setFlag?.(MODULE_ID, "hudPinned", !item.flags?.[MODULE_ID]?.hudPinned);
      renderHud();
      return item.id;
    }
    case "applyOilWeapon": return pickAndUseOil(actor, event);
    case "arsenalCat": { arsenalCat = data.cat || "all"; renderHud(); return false; }
    case "arsenalProp": { arsenalProp = data.prop || "all"; renderHud(); return false; }
    case "arsenalReset": { arsenalCat = "all"; arsenalProp = "all"; arsenalSearch = ""; renderHud(); return false; }
    case "toggleArsenal": {
      arsenalOpen = !arsenalOpen;
      renderHud();
      return false;
    }
    case "toggleUpgrades": {
      if (item?.id) {
        if (expandedUpgrades.has(item.id)) expandedUpgrades.delete(item.id);
        else expandedUpgrades.add(item.id);
        renderHud();
      }
      return false;
    }
    case "toggleFirearm": {
      if (item?.id) {
        if (expandedFirearms.has(item.id)) expandedFirearms.delete(item.id);
        else expandedFirearms.add(item.id);
        renderHud();
      }
      return false;
    }
    case "collapse": {
      const cur = elCollapsedState();
      return setSetting("hudCollapsed", !cur);
    }
    case "bg3Back": {
      bg3DeckOpen = false;
      renderHud();
      return false;
    }
  }
  return null;
}

/** ¿Se enseña el panel para este personaje? */
export const shouldShow = (actor) => !!actor && !!actor.isOwner && getSetting("showHud") !== false;

/* ---------------- montaje ---------------- */

const HUD_ID = "aa-weapon-hud";
const BG3_TAB_ID = "aa-bg3-tab";
let bg3DeckOpen = false;
const currentActor = () => globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? null;

function isBg3HudActive() {
  try {
    return Boolean(game.modules?.get("bg3-hud-core")?.active && game.settings.get("bg3-hud-core", "uiEnabled"));
  } catch {
    return false;
  }
}

function getBg3Regions() {
  if (!isBg3HudActive()) return null;
  const bg3 = document.getElementById("bg3-hotbar-container");
  const center = bg3?.querySelector?.(".bg3-hud-region-center");
  const restCol = bg3?.querySelector?.(".bg3-restturn-container");
  if (!bg3 || !center || !restCol) return null;
  const cr = center.getBoundingClientRect?.();
  if (!cr || cr.width <= 0 || cr.height <= 0) return null;
  return { bg3, center, restCol, cr };
}

function restoreBg3Center() {
  const center = document.querySelector("#bg3-hotbar-container .bg3-hud-region-center");
  if (!center) return;
  delete center.dataset.aaOrigWidth;
  for (const child of center.children) {
    if (child.id !== HUD_ID && child.dataset.aaHiddenByDeck === "1") {
      child.style.display = "";
      delete child.dataset.aaHiddenByDeck;
    }
  }
}

function elCollapsedState() {
  const stored = getSetting("hudCollapsed");
  const mode = getSetting("hudMode") || "auto";
  if (mode === "compact") return stored !== false;
  if (mode === "full") return stored === true;
  // Modo auto: con BG3 HUD activo arranca compacto hasta que el jugador lo despliegue
  if (isBg3HudActive() && stored === false && !document.getElementById(HUD_ID)?.dataset.userToggled) {
    return true;
  }
  return !!stored;
}

function setBottomAnchored(el, left, bottom, maxWidth) {
  const z = el.classList.contains("aa-bg3-deck") ? 1 : (hudScale || 1);
  const safeBottom = Math.max(8, Math.min(window.innerHeight - 44, Math.round(bottom)));
  const safeLeft = Math.max(8, Math.min(window.innerWidth - Math.round(220 * z), Math.round(left)));
  el.style.left = `${Math.round(safeLeft / z)}px`;
  el.style.top = "auto";
  el.style.bottom = `${Math.round(safeBottom / z)}px`;
  if (maxWidth) el.style.maxWidth = maxWidth;
  el.style.maxHeight = `min(${Math.round(46 / z)}vh, ${Math.max(140, Math.round((window.innerHeight - safeBottom - 12) / z))}px)`;
}

function enableDrag(el) {
  let drag = null;
  el.addEventListener("pointerdown", (ev) => {
    if (hudLocked || el.classList.contains("aa-bg3-deck")) return;
    const head = ev.target.closest?.(".aa-hud-head");
    if (!head || ev.target.closest?.("button")) return;
    const rect = el.getBoundingClientRect();
    drag = { dx: ev.clientX - rect.left, startClientY: ev.clientY, startBottom: window.innerHeight - rect.bottom, moved: false };
    el.setPointerCapture?.(ev.pointerId);
  });
  el.addEventListener("pointermove", (ev) => {
    if (!drag) return;
    drag.moved = true;
    const left = ev.clientX - drag.dx;
    const bottom = drag.startBottom + (drag.startClientY - ev.clientY);
    setBottomAnchored(el, left, bottom);
  });
  el.addEventListener("pointerup", async () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (moved) {
      const rect = el.getBoundingClientRect();
      await setSetting("hudPos", { left: Math.round(rect.left), bottom: Math.max(8, Math.round(window.innerHeight - rect.bottom)) });
    }
  });
  el.addEventListener("dblclick", async (ev) => {
    if (el.classList.contains("aa-bg3-deck")) return;
    if (!ev.target.closest?.(".aa-hud-head") || ev.target.closest?.("button")) return;
    await setSetting("hudPos", null);
    place(el);
  });
}

function place(el) {
  const saved = getSetting("hudPos");
  if (saved && Number.isFinite(saved.left) && (Number.isFinite(saved.bottom) || Number.isFinite(saved.top))) {
    const rawBottom = Number.isFinite(saved.bottom)
      ? saved.bottom
      : Math.max(8, Math.round(window.innerHeight - saved.top - 36));
    setBottomAnchored(el, saved.left, rawBottom, "520px");
    return;
  }

  if (isBg3HudActive()) {
    const bg3 = document.getElementById("bg3-hotbar-container") ?? document.getElementById("bg3-hotbar");
    const br = bg3?.getBoundingClientRect?.();
    if (br && br.width > 0 && br.height > 0) {
      setBottomAnchored(el, Math.max(12, br.left), Math.max(12, window.innerHeight - br.top + 8), `${Math.min(540, Math.max(280, Math.round(br.width)))}px`);
      return;
    }
  }

  const bar = document.getElementById("hotbar");
  const r = bar?.getBoundingClientRect?.();
  if (r && r.width) {
    setBottomAnchored(el, r.left, window.innerHeight - r.top + 6, `${Math.max(320, Math.round(r.width))}px`);
  } else {
    setBottomAnchored(el, 120, 80);
  }
}

function renderBg3RestButton(m, restCol) {
  let btnEl = document.getElementById(BG3_TAB_ID);
  if (!btnEl) {
    btnEl = document.createElement("div");
    btnEl.id = BG3_TAB_ID;
    btnEl.className = "rest-turn-button aa-bg3-rest-btn-wrap";
    btnEl.dataset.bg3Ui = "true";
    btnEl.dataset.key = "aa-weapons";
    btnEl.dataset.tooltipDirection = "LEFT";
    btnEl.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      bg3DeckOpen = !bg3DeckOpen;
      renderHud();
    });
  }
  const alerts = m.weapons.reduce((n, w) => n + w.states.filter(s => s.css === "bad").length, 0);
  btnEl.classList.toggle("active", bg3DeckOpen);
  btnEl.dataset.tooltip = loc(bg3DeckOpen ? "Hud.Bg3BackTip" : "Hud.Bg3SwitchTip");
  btnEl.innerHTML = `<span class="rest-turn-label">${esc(loc(bg3DeckOpen ? "Hud.Bg3Back" : "Hud.Bg3Switch"))}</span>`
    + `<i class="fas ${bg3DeckOpen ? "fa-rotate-left" : "fa-swords"}" inert></i>`
    + (alerts && !bg3DeckOpen ? `<strong class="aa-hud-alert aa-bg3-rest-alert">!${alerts}</strong>` : "");
  const caret = restCol.querySelector(":scope > .btn-toggle");
  if (btnEl.parentElement !== restCol) {
    if (caret) restCol.insertBefore(btnEl, caret);
    else restCol.appendChild(btnEl);
  }
}

/** Lo último que se pintó en cada panel. */
const painted = new WeakMap();
/** Cambia el contenido solo si es otro: el HUD se refresca a menudo y casi siempre queda igual. Devuelve si lo cambió. */
export function paint(el, html) {
  if (painted.get(el) === html && el.firstElementChild) return false;
  el.innerHTML = html;
  painted.set(el, html);
  return true;
}
/** Mover o girar el token no cambia nada del panel (y al andar llegan decenas de avisos). */
const MOVES = new Set(["_id", "x", "y", "rotation", "sort", "_movementHistory", "_regions", "movementAction"]);
export const onlyMoved = (changes) => Object.keys(changes ?? {}).every(k => MOVES.has(k));

/** Dibuja (o quita) el panel para el token seleccionado. */
export function renderHud() {
  if (typeof document === "undefined") return;
  const actor = currentActor();
  let el = document.getElementById(HUD_ID);
  const bg3Tab = document.getElementById(BG3_TAB_ID);
  if (!shouldShow(actor)) {
    el?.remove();
    bg3Tab?.remove();
    restoreBg3Center();
    return;
  }

  const mode = getSetting("hudMode") || "auto";
  const bg3Reg = mode === "auto" ? getBg3Regions() : null;
  if (bg3Reg) {
    const model = hudModel(actor);
    renderBg3RestButton(model, bg3Reg.restCol);
    if (!bg3DeckOpen) {
      el?.remove();
      restoreBg3Center();
      return;
    }
    const { center, cr } = bg3Reg;
    if (!center.dataset.aaOrigWidth && cr.width > 360) {
      center.dataset.aaOrigWidth = String(Math.round(cr.width));
    }
    for (const child of center.children) {
      if (child.id !== HUD_ID && child.style.display !== "none") {
        if (!center.dataset.aaOrigWidth) {
          const cw = child.getBoundingClientRect?.().width;
          if (cw > 360) center.dataset.aaOrigWidth = String(Math.round(cw));
        }
        child.dataset.aaHiddenByDeck = "1";
        child.style.display = "none";
      }
    }
    if (!el) {
      el = document.createElement("section");
      el.id = HUD_ID;
      el.className = "aa-hud";
      el.addEventListener("click", async (ev) => {
        const b = ev.target.closest?.("[data-aa-hud]");
        if (!b) return;
        ev.preventDefault();
        try { await hudAction(currentActor(), b.dataset.aaHud, { ...b.dataset }, ev); } catch (err) { ui.notifications?.error?.(err.message); }
      });
      // Rueda del ratón sobre la franja de armas: desplaza a lo ancho si no caben.
      el.addEventListener("wheel", (ev) => {
        const sc = ev.target.closest?.(".aa-bg3-scroll");
        if (!sc || sc.scrollWidth <= sc.clientWidth + 1 || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
        ev.preventDefault();
        sc.scrollLeft += ev.deltaY;
      }, { passive: false });
      // La barra propia sigue a la franja (el evento «scroll» no burbujea: se escucha en captura).
      el.addEventListener("scroll", (ev) => { if (ev.target?.classList?.contains("aa-bg3-scroll")) syncDeckBar(el); }, true);
      // Pulsar o arrastrar en la barra lleva las armas a esa posición.
      el.addEventListener("pointerdown", (ev) => {
        const hbar = ev.target.closest?.(".aa-bg3-hbar");
        const sc = el.querySelector(".aa-bg3-scroll");
        if (!hbar || !sc || ev.button !== 0) return;
        ev.preventDefault();
        ev.stopPropagation();
        // Si se agarra el asa, se arrastra desde donde se cogió (sin saltar a centrarla en el puntero).
        const tr = hbar.querySelector(".aa-bg3-hbar-thumb")?.getBoundingClientRect?.();
        const grab = tr && ev.clientX >= tr.left && ev.clientX <= tr.right ? ev.clientX - (tr.left + tr.width / 2) : 0;
        const go = (e) => { const r = hbar.getBoundingClientRect(); deckBarScrollTo(sc, e.clientX - grab - r.left, r.width); };
        go(ev);
        hbar.classList.add("is-dragging");
        hbar.setPointerCapture?.(ev.pointerId);
        const move = (e) => go(e);
        const up = () => {
          hbar.classList.remove("is-dragging");
          hbar.removeEventListener("pointermove", move);
          hbar.removeEventListener("pointerup", up);
          hbar.removeEventListener("pointercancel", up);
        };
        hbar.addEventListener("pointermove", move);
        hbar.addEventListener("pointerup", up);
        hbar.addEventListener("pointercancel", up);
      });
      el.addEventListener("contextmenu", async (ev) => {
        const slot = ev.target.closest?.(".aa-bg3-slot[data-item]");
        if (!slot) return;
        ev.preventDefault();
        // En la bandeja del arsenal, la ficha del objeto; en la barra, los detalles del arma (mejoras, carga, fiabilidad…).
        const action = slot.closest(".aa-bg3-pop") ? "inspect" : "weaponDetails";
        try { await hudAction(currentActor(), action, { item: slot.dataset.item }, ev); } catch (err) { ui.notifications?.error?.(err.message); }
      });
      enableDrag(el);
    }
    if (el.parentElement !== center) center.appendChild(el);
    el.classList.remove("collapsed", "aa-bg3-compact");
    el.classList.add("aa-bg3-deck");
    el.dataset.actor = actor.id;
    // Conservar el desplazamiento de la franja de armas al volver a pintar (el HUD se repinta a menudo).
    const prevScroll = el.querySelector?.(".aa-bg3-scroll")?.scrollLeft ?? 0;
    paint(el, bg3BarHTML(model));
    const sc = el.querySelector?.(".aa-bg3-scroll");
    if (sc && prevScroll) sc.scrollLeft = prevScroll;
    el.style.position = "static";
    el.style.left = "";
    el.style.top = "";
    el.style.bottom = "";
    const origW = Number(center.dataset.aaOrigWidth) || Math.round(cr.width);
    const targetW = Math.min(window.innerWidth - 380, Math.max(580, origW));
    el.style.width = `${targetW}px`;
    el.style.maxWidth = "100%";
    el.style.minHeight = "";
    el.style.maxHeight = "";
    syncDeckBar(el);
    // Tras el reparto del ancho (y si cargan las fuentes o cambia la ventana), volver a medir.
    globalThis.requestAnimationFrame?.(() => syncDeckBar(el));
    return;
  }

  bg3DeckOpen = false;
  bg3Tab?.remove();
  restoreBg3Center();

  if (!el) {
    el = document.createElement("section");
    el.id = HUD_ID; el.className = "aa-hud";
    el.addEventListener("click", async (ev) => {
      const b = ev.target.closest?.("[data-aa-hud]");
      if (!b) return;
      ev.preventDefault();
      if (b.dataset.aaHud === "collapse") el.dataset.userToggled = "1";
      try { await hudAction(currentActor(), b.dataset.aaHud, { ...b.dataset }, ev); } catch (err) { ui.notifications?.error?.(err.message); }
    });
    // Clic derecho en la imagen o el nombre de un arma equipada: sus detalles (como en la barra de BG3).
    el.addEventListener("contextmenu", async (ev) => {
      const t = ev.target.closest?.('.aa-hud-weapon [data-aa-hud="inspect"][data-item]');
      if (!t) return;
      ev.preventDefault();
      try { await hudAction(currentActor(), "weaponDetails", { item: t.dataset.item }, ev); } catch (err) { ui.notifications?.error?.(err.message); }
    });
    el.addEventListener("change", async (ev) => {
      const sel = ev.target.closest?.("[data-aa-hud-select]");
      if (!sel) return;
      try { await hudAction(currentActor(), sel.dataset.aaHudSelect, { item: sel.dataset.item, ammoId: sel.value }, ev); } catch (err) { ui.notifications?.error?.(err.message); }
    });
    el.addEventListener("input", (ev) => {
      const inp = ev.target.closest?.("[data-aa-hud-search]");
      if (!inp) return;
      const pos = inp.selectionStart ?? inp.value.length;
      arsenalSearch = inp.value;
      renderHud();
      const next = document.getElementById(HUD_ID)?.querySelector?.("[data-aa-hud-search]");
      if (next) { next.focus(); next.setSelectionRange?.(pos, pos); }
    });
    enableDrag(el);
  }
  if (el.parentElement !== document.body) document.body.append(el);
  el.classList.remove("aa-bg3-deck");
  el.style.position = "";
  el.style.width = "";
  el.style.minHeight = "";
  el.style.zoom = hudScale === 1 ? "" : String(hudScale);
  const collapsed = elCollapsedState();
  el.classList.toggle("collapsed", collapsed);
  el.classList.toggle("is-compact", compactMode && !collapsed);
  el.classList.toggle("is-locked", hudLocked);
  el.classList.toggle("aa-bg3-compact", isBg3HudActive());
  el.dataset.actor = actor.id;
  paint(el, hudHTML(hudModel(actor), { collapsed }));
  place(el);
}

export function registerHud() {
  const refresh = foundry.utils.debounce(renderHud, 60);
  const mine = (doc) => { const a = currentActor(); return !!a && (doc === a || doc?.parent === a || doc?.actor === a || doc?.parent?.parent === a); };
  Hooks.on("controlToken", refresh);
  Hooks.on("canvasReady", refresh);
  Hooks.on("targetToken", refresh);
  Hooks.on("updateCombat", refresh);
  Hooks.on("renderHotbar", refresh);
  Hooks.on("bg3HudReady", refresh);
  Hooks.on("bg3HudRegistrationComplete", refresh);
  Hooks.on("renderBG3Hotbar", refresh);
  for (const h of ["createItem", "updateItem", "deleteItem", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect", "updateActor"])
    Hooks.on(h, (doc) => { if (mine(doc)) refresh(); });
  Hooks.on("updateToken", (doc, changes) => { if (!onlyMoved(changes) && doc?.actor && doc.actor === currentActor()) refresh(); });
  Hooks.on("updateItem", (item, changed, _opts, userId) => warnHandsOverflow(item, changed, userId));
  // Al pasar el tiempo, la cuenta atrás de los recubrimientos (solo si el personaje lleva alguno que caduca).
  Hooks.on("updateWorldTime", () => {
    const a = currentActor();
    if (a && (a.items?.contents ?? [...(a.items ?? [])]).some(i => i.flags?.[MODULE_ID]?.coatedOil || i.flags?.[MODULE_ID]?.herbCoating?.seconds)) refresh();
  });
  globalThis.addEventListener?.("resize", refresh);
  globalThis.addEventListener?.("keydown", (ev) => {
    if (ev.key === "Escape" && bg3DeckOpen) { bg3DeckOpen = false; renderHud(); }
  });
  refresh();
}

async function pickPrismaticType(item) {
  if (!item) return;
  const types = ["", "acid", "cold", "fire", "lightning", "necrotic", "poison", "radiant"];
  const cur = item.flags?.[MODULE_ID]?.prismaticType ?? "";
  const opts = types.map(t => `<option value="${t}"${t === cur ? " selected" : ""}>${esc(t ? loc(`Damage.${t}`) : loc("Hud.PrismaticOriginal"))}</option>`).join("");
  const content = `<form class="aa-dialog-form"><p>${esc(loc("PropDesc.aaModPrismaticFocuser"))}</p><div class="form-group"><label>${esc(loc("Forge.Damage"))}</label><select name="ptype">${opts}</select></div></form>`;
  const picked = await foundry.applications.api.DialogV2.prompt({
    window: { title: `${item.name} — ${loc("Prop.aaModPrismaticFocuser")}` },
    content,
    ok: { label: loc("Hud.PrismaticBtn"), callback: (_ev, btn) => btn.form?.elements?.ptype?.value ?? "" }
  }).catch(() => null);
  if (picked === null) return;
  if (!picked) return item.update(unsetPath({}, `flags.${MODULE_ID}.prismaticType`));
  return item.update({ [`flags.${MODULE_ID}.prismaticType`]: picked });
}

const ILLUMINATOR_LIGHT = Object.freeze({ bright: 60, dim: 120, angle: 60 });
const SAVED_LIGHT = `flags.${MODULE_ID}.illuminatorLight`;

/**
 * Enciende o apaga el Iluminador. Al encenderlo guarda en el token la luz que tenía (antorcha, farol…) y al apagarlo
 * se la devuelve; si se encendió con una versión anterior y no hay luz guardada, lo deja a oscuras como antes.
 */
export async function toggleIlluminator(actor, item) {
  if (!item) return;
  const next = !item.flags?.[MODULE_ID]?.illuminatorOn;
  await item.setFlag(MODULE_ID, "illuminatorOn", next);
  const tok = actor?.getActiveTokens?.()?.[0] ?? globalThis.canvas?.tokens?.controlled?.find?.(t => t.actor?.id === actor?.id);
  const doc = tok?.document;
  if (!doc?.update) return;
  const saved = doc.flags?.[MODULE_ID]?.illuminatorLight;
  if (next) {
    const light = saved ?? foundry.utils.deepClone(doc._source?.light ?? doc.toObject?.()?.light ?? doc.light ?? {});
    await doc.update({ light: { ...ILLUMINATOR_LIGHT }, [SAVED_LIGHT]: light });
  } else {
    await doc.update(unsetPath({ light: saved ? foundry.utils.deepClone(saved) : { bright: 0, dim: 0, angle: 360 } }, SAVED_LIGHT));
  }
}


async function renameWeapon(item) {
  if (!item) return null;
  const DialogV2 = foundry?.applications?.api?.DialogV2;
  if (!DialogV2) return null;
  const content = `<form class="aa-dialog-form"><div class="form-group"><label>${esc(loc("Hud.RenamePrompt", { weapon: item.name }))}</label><input type="text" name="wname" value="${esc(item.name)}" autofocus style="width:100%;"></div></form>`;
  const next = await DialogV2.prompt({
    window: { title: `${item.name} — ${loc("Hud.RenameBtn")}` },
    content,
    ok: { label: loc("Hud.RenameBtn"), callback: (_ev, btn) => btn.form?.elements?.wname?.value?.trim() ?? "" }
  }).catch(() => null);
  if (!next || next === item.name) return null;
  await item.update({ name: next });
  renderHud();
  return next;
}

/** Contenido del diálogo de detalles del arma (clic derecho en la barra de BG3, o el botón del panel). */
export function weaponDetailsHTML(actor, item) {
  const upgs = upgradesOf(actor, item);
  const fw = item.type === "weapon" ? firearmInfoOf(actor, item) : null;
  const props = propsOf(item);
  const rarity = item.system?.rarity || "";
  const sub = `${esc(typeLabelOf(item) ?? "")}${rarity ? ` <span class="aa-rarity aa-rarity-${esc(rarity)}">${esc(loc(`Rarity.${rarity}`))}</span>` : ""}`;
  const atk = item.type === "weapon" ? attackSummaryOf(actor, item) : null;
  const fact = (label, value, cls = "") => (value ? `<div class="aa-wd-fact${cls}"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>` : "");
  const base = item.system?.damage?.base;
  const dmg = item.type === "weapon" ? [dice(base), [...(base?.types ?? [])].map(damageTypeLabel).join("/")].filter(Boolean).join(" ") : armorText(item);
  const rng = item.type === "weapon" ? rangeText(item.system?.range) : "";
  const sec = (cls, title, body) => `<section class="aa-wd-sec ${cls}"><h4>${esc(title)}</h4>${body}</section>`;
  const head = `<div class="aa-wd-head"><span class="aa-wb-icon aa-wd-icon"><img class="aa-wd-img" src="${esc(item.img ?? "")}" alt="" width="56" height="56"></span>`
    + `<div class="aa-wd-meta"><div class="aa-wd-title${rarity ? ` aa-rar-${esc(rarity)}` : ""}">${esc(item.name)}</div>${sub ? `<div class="aa-wd-sub">${sub}</div>` : ""}</div>`
    + `<div class="aa-wd-facts">${fact(loc("Hud.CardAttack"), atk?.bonusText)}${fact(loc("Hud.CardDamage"), dmg)}${fact(loc("Hud.CardRange"), rng)}${fact(loc("Hud.CardHands"), item.type === "weapon" ? handsText(item) : "")}${atk?.critRange ? fact(loc("Hud.CardCrit"), atk.critRange) : ""}</div></div>`;
  const propsSec = props.length ? sec("aa-wd-props", loc("Hud.CardProps"), `<div class="aa-hud-props">${props.map(p => propPill(p.key, p.value)).join("")}</div>`) : "";
  const hasBrand = upgs.some(u => String(u.kind).startsWith("brand"));
  const upgSec = sec("aa-wd-upg", loc(hasBrand ? "Hud.CardUpgBrands" : "Hud.CardUpg"), upgs.length
    ? `<div class="aa-hud-upgrades">${upgs.map(u => `<div class="aa-hud-upg-row is-${esc(u.kind)}"><div class="aa-hud-upg-head"><i class="${esc(u.icon)}" inert></i><strong>${esc(u.label)}</strong>${u.badge ? `<em class="aa-hud-slot-tag">${esc(u.badge)}</em>` : ""}</div>${u.desc ? `<p class="aa-hud-upg-desc">${esc(u.desc)}</p>` : ""}</div>`).join("")}</div>`
    : `<p class="aa-dlg-empty">${esc(loc("Hud.NoUpgrades"))}</p>`);
  let fwSec = "";
  if (fw) {
    const meter = (label, icon, n, max, css) => `<div class="aa-wd-meter is-${esc(css || "good")}"><div class="aa-wd-meter-top"><span><i class="${icon}" inert></i> ${esc(label)}</span><strong>${n}/${max}</strong></div><div class="aa-wd-meter-bar" role="meter" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}" aria-label="${esc(label)}"><span style="width:${Math.round(100 * Math.max(0, Math.min(n, max)) / (max || 1))}%"></span></div></div>`;
    const meters = [
      fw.reload ? meter(loc("Hud.CardLoad"), "fa-solid fa-rotate", fw.reload.n, fw.reload.max, fw.reload.n === 0 ? "bad" : fw.reload.css) : "",
      fw.rel ? meter(loc("Hud.CardRel"), "fa-solid fa-wrench", fw.rel.n, fw.rel.max, fw.rel.css) : ""
    ].join("");
    const chips = [];
    if (fw.quality) chips.push(`<span class="aa-hud-firearm-stat ${fw.quality.css}" data-tooltip="${esc(fw.quality.tip)}"><i class="fa-solid fa-award" inert></i> ${esc(fw.quality.label)}</span>`);
    for (const s of statesOf(actor, item).filter(x => x.key === "misfire" || x.key === "broken" || x.key === "ruined" || x.key.startsWith("fault-"))) chips.push(`<span class="aa-hud-firearm-stat ${s.css}" data-tooltip="${esc(s.tip ?? "")}"><i class="${esc(s.icon)}" inert></i> ${esc(s.label)}</span>`);
    if (fw.malfunctioned) chips.push(`<span class="aa-hud-firearm-stat bad"><i class="fa-solid fa-triangle-exclamation" inert></i> ${esc(loc("Hud.LLMalfunction"))}</span>`);
    if (fw.brand) chips.push(`<span class="aa-hud-firearm-stat" data-tooltip="${esc(fw.brand.tip)}"><i class="fa-solid fa-industry" inert></i> ${esc(fw.brand.label)}</span>`);
    if (fw.loudFt !== null) chips.push(`<span class="aa-hud-firearm-stat"><i class="fa-solid fa-volume-high" inert></i> ${esc(loc("Hud.LoudFt", { ft: fw.loudFt }))}</span>`);
    if (fw.isLL) chips.push(`<span class="aa-hud-firearm-stat ${fw.gunOilsQty === 0 && fw.maintainUrgent ? "warn" : ""}"><i class="fa-solid fa-oil-can" inert></i> ${esc(loc("Hud.GunOilsBag", { n: fw.gunOilsQty }))}</span>`);
    for (const lo of fw.oils) chips.push(`<span class="aa-hud-firearm-stat good" data-tooltip="${esc(lo.tip)}"><i class="fa-solid fa-flask" inert></i> ${esc(lo.name)}</span>`);
    const ruleCallout = fw.relRule ? `<div class="aa-fw-rule-callout ${fw.relRule.css}"><i class="fa-solid ${fw.relRule.css === "good" ? "fa-circle-check" : "fa-triangle-exclamation"}" inert></i><span>${esc(fw.relRule.text)}</span></div>` : "";
    fwSec = sec("aa-wd-fw", loc("Hud.CardFirearm"), `${meters ? `<div class="aa-wd-meters">${meters}</div>` : ""}${chips.length ? `<div class="aa-hud-firearm-row">${chips.join("")}</div>` : ""}${ruleCallout}`);
  }
  return `<div class="aa-wb aa-wd r-${esc(rarity || "common")}">${head}<div class="aa-wd-body">${propsSec}${upgSec}${fwSec}</div></div>`;
}

async function showWeaponDetailsDialog(actor, item) {
  if (!actor || !item) return null;
  const DialogV2 = foundry?.applications?.api?.DialogV2;
  if (!DialogV2) return null;
  const fw = item.type === "weapon" ? firearmInfoOf(actor, item) : null;
  const dlgBtns = [];
  const reloadAct = findActivity(item, "aaReload00000000");
  if (fw?.reload && fw.reload.n < fw.reload.max && reloadAct) {
    dlgBtns.push({ action: "reload", label: reloadAct.name || loc("Prop.aaReload"), icon: "fa-solid fa-rotate", callback: () => "reload" });
  }
  const maintAct = findActivity(item, "aaMaintain000000");
  if (fw?.rel && fw.rel.n < fw.rel.max && maintAct) {
    dlgBtns.push({ action: "maintain", label: maintAct.name || loc("Hud.FirearmHudBtn"), icon: "fa-solid fa-oil-can", callback: () => "maintain" });
  }
  if (isEquipableArmament(item)) {
    const plan = stowPlan(actor ?? item.actor ?? item.parent, item);
    dlgBtns.push({
      action: "equip",
      label: item.system?.equipped ? loc("Hud.UnequipBtn")
        : plan?.stow?.length ? `${loc("Hud.SwapBtn")} (${loc("Hud.StowShort", { names: plan.stow.map(i => i.name).join(", ") })})` : loc("Hud.EquipBtn"),
      icon: item.system?.equipped ? "fa-solid fa-box-archive" : "fa-solid fa-hand",
      callback: () => "equip"
    });
  }
  dlgBtns.push(
    { action: "rename", label: loc("Hud.RenameBtn"), icon: "fa-solid fa-pen", callback: () => "rename" },
    { action: "inspect", label: loc("Forge.InspectItem"), icon: "fa-solid fa-up-right-from-square", callback: () => "inspect" }
  );
  const res = await DialogV2.wait({
    window: { title: loc("Hud.WeaponDetailsTitle", { weapon: item.name }), icon: "fa-solid fa-scroll" },
    classes: ["armas-ampliadas", "aa-wb-dialog"],
    position: { width: 560 },
    content: weaponDetailsHTML(actor, item),
    buttons: dlgBtns,
    rejectClose: false
  }).catch(() => null);
  if (res === "reload" && reloadAct) { await reloadAct.use?.({}); renderHud(); return "reload"; }
  if (res === "maintain" && maintAct) { await maintAct.use?.({}); renderHud(); return "maintain"; }
  if (res === "equip") return toggleEquipItem(actor, item);
  if (res === "rename") return renameWeapon(item);
  if (res === "inspect") return item.sheet?.render?.({ force: true });
  return null;
}
