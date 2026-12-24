/**
 * Motor de encantamiento arcano permanente (*What They Don't Tell You About Magic Items*, MrRhexx Games).
 * Cada objeto admite hasta 2 encantamientos menores, o 1 menor y 1 mayor. Los encantamientos por niveles
 * pueden mejorarse pagando únicamente la diferencia de oro entre el nivel actual y el deseado.
 */
import { chatCard } from "./chat-card.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { ARCANE_BY_KEY, ARCANE_CREATURE_TYPES, ARCANE_DAMAGE_TYPES, ARCANE_ENCHANTS, DISENCHANT_COST } from "./data/arcane.mjs";
import { aeChange, bonusValue, buildActivityPartPatch, unsetPath } from "./engine/util.mjs";
import { syncWeaponBane } from "./bane-bridge.mjs";
import { payGold, purseCp } from "./money.mjs";
import { hasProp } from "./registry.mjs";
import { magicUpdate } from "./magic-sources.mjs";

const ARMOR_TYPES = new Set(["light", "medium", "heavy"]);
const isAmmo = (i) => i?.type === "consumable" && i.system?.type?.value === "ammo";
const isShield = (i) => i?.type === "equipment" && i.system?.type?.value === "shield";
const isArmor = (i) => i?.type === "equipment" && ARMOR_TYPES.has(i.system?.type?.value);
const isWeapon = (i) => i?.type === "weapon";
const isMelee = (i) => isWeapon(i) && CONFIG.DND5E.weaponTypeMap?.[i.system?.type?.value] === "melee";
const activityIds = (acts) => !acts ? [] : typeof acts.keys === "function" && !Array.isArray(acts) ? [...acts.keys()] : Object.keys(acts);

export function arcaneTargetOf(item) {
  if (isWeapon(item)) return "weapon";
  if (isArmor(item)) return "armor";
  if (isShield(item)) return "shield";
  if (isAmmo(item)) return "ammo";
  return null;
}

export const arcaneable = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .filter(i => !!arcaneTargetOf(i) && !(i.flags?.[MODULE_ID]?.brands?.length));

export const arcaneListOf = (item) => {
  const raw = item?.flags?.[MODULE_ID]?.arcane;
  return Array.isArray(raw) ? raw : [];
};

export function arcaneSlots(item) {
  let minor = 0, major = 0;
  for (const e of arcaneListOf(item)) {
    const def = ARCANE_BY_KEY[e.key];
    if (!def) continue;
    if (def.slot === "major") major++; else minor++;
  }
  return { minor, major };
}

export function canAddSlot(item, def) {
  if (!def) return false;
  const list = arcaneListOf(item);
  const existing = list.find(e => e.key === def.key);
  if (existing && !def.stackable) {
    // Sólo es válido si tiene niveles superiores disponibles.
    return Array.isArray(def.tiers) && (existing.tier ?? 0) < def.tiers.length - 1;
  }
  const { minor, major } = arcaneSlots(item);
  if (def.slot === "major") return major === 0 && minor <= 1;
  return (major === 0 && minor < 2) || (major === 1 && minor === 0);
}

export function arcaneOptions(item) {
  const tgt = arcaneTargetOf(item);
  if (!tgt) return [];
  const melee = isMelee(item);
  return ARCANE_ENCHANTS.filter(d => d.target === tgt && (!d.meleeOnly || melee) && canAddSlot(item, d));
}

function dailyRate(actor, mode) {
  if (mode === "buy") return 300;
  const prof = Number(actor?.system?.skills?.arc?.proficient) || 0;
  if (prof >= 2) return 300;
  if (prof >= 1) return 200;
  return 100;
}

const baseNameOf = (item) => item?.flags?.[MODULE_ID]?.arcaneBaseName ?? item?.name ?? "";

function choiceText(def, choice) {
  if (!def?.choice || !choice) return "";
  return def.choice === "damage" ? loc(`Damage.${choice}`) : loc(`Creature.${choice}`);
}

export function arcanePlan(actor, item, key, tierIndex = 0, choice = null, mode = "craft", pay = true) {
  const def = ARCANE_BY_KEY[key];
  const tgt = arcaneTargetOf(item);
  const list = arcaneListOf(item);
  const existing = list.find(e => e.key === key && !def?.stackable);
  const tierIdx = def?.tiers ? Math.max(0, Math.min(def.tiers.length - 1, Number(tierIndex) || 0)) : 0;
  const newCost = def?.tiers ? def.tiers[tierIdx].cost : (def?.cost ?? 0);
  const prevCost = existing ? (def?.tiers ? def.tiers[existing.tier ?? 0].cost : def?.cost ?? 0) : 0;
  const cost = Math.max(0, newCost - prevCost);
  const days = Math.max(1, Math.ceil(cost / dailyRate(actor, mode)));
  const time = loc("Arcane.Days", { n: days });
  const tierLabel = def?.tiers ? def.tiers[tierIdx].label : "";
  const label = def ? `${loc(`Arcane.Name.${key}`)}${tierLabel ? ` ${tierLabel}` : ""}${choice ? ` (${choiceText(def, choice)})` : ""}` : "";
  const previewList = existing
    ? list.map(e => e.key === key ? { key, tier: tierIdx, choice: e.choice ?? choice } : e)
    : [...list, { key, tier: tierIdx, choice }];
  const tags = previewList.map(e => {
    const d = ARCANE_BY_KEY[e.key];
    const tl = d?.tiers ? ` ${d.tiers[e.tier ?? 0].label}` : "";
    const cl = e.choice ? `: ${choiceText(d, e.choice)}` : "";
    return `${loc(`Arcane.Name.${e.key}`)}${tl}${cl}`;
  });
  const name = item ? `${baseNameOf(item)} [${tags.join(" · ")}]` : "";
  const plan = { cost, days, time, tierIdx, label, name, isUpgrade: !!existing, error: null };
  const fail = (err, data) => ({ ...plan, error: loc(`Arcane.Err.${err}`, data) });

  if (!def || !item || def.target !== tgt || (def.meleeOnly && !isMelee(item))) return fail("target");
  if (item.flags?.[MODULE_ID]?.brands?.length) return fail("branded", { name: item.name });
  if (existing && (!def.tiers || tierIdx <= (existing.tier ?? 0))) return fail("tier");
  if (!existing && !canAddSlot(item, def)) return fail("slots");
  if (def.choice === "damage" && !ARCANE_DAMAGE_TYPES.includes(choice)) return fail("choice");
  if (def.choice === "creature" && !ARCANE_CREATURE_TYPES.includes(choice)) return fail("choice");
  if (pay && purseCp(actor) < cost * 100) return fail("gold", { cost });
  return plan;
}

const mkAct = (_id, type, name, activation, extra = {}) => ({
  _id, type, name, sort: 0,
  activation: { type: activation, value: 1, condition: "", override: false },
  consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
  description: { chatFlavor: "" },
  duration: { concentration: false, value: "", units: "inst", special: "", override: false },
  effects: [], range: { value: null, units: "self", special: "", override: false },
  target: { template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
    affects: { count: "", type: "", choice: false, special: "" }, prompt: false, override: false },
  uses: { spent: 0, recovery: [] },
  ...extra
});

function buildArcaneArtifacts(item, list) {
  const activities = {};
  const effects = [];
  const propsAdd = new Set(["mgc"]);
  let weaponBonus = null, shieldBonus = null, reachAdd = 0, needsAttune = false;

  for (const entry of list) {
    const def = ARCANE_BY_KEY[entry.key];
    if (!def) continue;
    if (def.attunement) needsAttune = true;
    const tVal = def.tiers ? def.tiers[entry.tier ?? 0].value : null;
    const name = loc(`Arcane.Name.${entry.key}`);

    if (entry.key === "weaponEnhancement" || entry.key === "ammoEnhancement") weaponBonus = Math.max(weaponBonus ?? 0, Number(tVal) || 0);
    if (entry.key === "shieldEnhancement") shieldBonus = Math.max(shieldBonus ?? 0, Number(tVal) || 0);
    if (entry.key === "weaponBond") {
      propsAdd.add("ret");
      activities.aaArcBond0000000 = mkAct("aaArcBond0000000", "utility", loc("Arcane.Act.weaponBond"), "special");
    }
    if (entry.key === "weaponFocus") propsAdd.add("foc");
    if (entry.key === "extend") reachAdd += 5;
    if (entry.key === "drawVitality") activities.aaArcVital000000 = mkAct("aaArcVital000000", "heal", loc("Arcane.Act.drawVitality"), "special");
    if (entry.key === "answering") activities.aaArcAnswer00000 = mkAct("aaArcAnswer00000", "attack", loc("Arcane.Act.answering"), "reaction", {
      attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } },
      damage: { critical: { bonus: "" }, includeBase: true, parts: [] }
    });
    if (entry.key === "elementalSmite") activities.aaArcSmite000000 = mkAct("aaArcSmite000000", "damage", loc("Arcane.Act.elementalSmite"), "special", {
      damage: { critical: { allow: true, bonus: "" }, parts: [{ number: 1, denomination: 8, bonus: "", types: [entry.choice ?? "fire"], custom: { enabled: false, formula: "" }, scaling: { mode: "whole", number: 1, formula: "" } }] }
    });
    if (entry.key === "markProtector") activities.aaArcMark0000000 = mkAct("aaArcMark0000000", "utility", loc("Arcane.Act.markProtector"), "special");
    if (entry.key === "speed") activities.aaArcSpeed000000 = mkAct("aaArcSpeed000000", "attack", loc("Arcane.Act.speed"), "bonus", {
      attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value: isMelee(item) ? "melee" : "ranged", classification: "weapon" } },
      damage: { critical: { bonus: "" }, includeBase: true, parts: [] }
    });
    if (entry.key === "armorBond") activities.aaArcArmBond0000 = mkAct("aaArcArmBond0000", "utility", loc("Arcane.Act.armorBond"), "bonus");
    if (entry.key === "reactiveArmor") activities.aaArcReact000000 = mkAct("aaArcReact000000", "utility", loc("Arcane.Act.reactiveArmor"), "reaction");
    if (entry.key === "damageReduction") effects.push({
      _id: "aaArcDR000000000", name: `${name} (${tVal})`, img: "icons/magic/defensive/shield-barrier-blue.webp",
      transfer: true, disabled: false, statuses: [],
      changes: [aeChange("system.traits.dm.amount.ALL", "add", String(-Number(tVal)))],
      description: loc("Arcane.Desc.damageReduction"), flags: { [MODULE_ID]: { arcaneEffect: entry.key } }
    });
    if (entry.key === "invulnerability") {
      activities.aaArcInvuln00000 = mkAct("aaArcInvuln00000", "utility", loc("Arcane.Act.invulnerability"), "action", {
        uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll" }] }
      });
      effects.push({
        _id: "aaArcInvulnEff00", name, img: "icons/magic/defensive/armor-shield-barrier-steel.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [
          aeChange("system.traits.dr.value", "add", "bludgeoning"),
          aeChange("system.traits.dr.value", "add", "piercing"),
          aeChange("system.traits.dr.value", "add", "slashing")
        ],
        description: loc("Arcane.Desc.invulnerability"), flags: { [MODULE_ID]: { arcaneEffect: entry.key } }
      });
    }
    if (entry.key === "deflectAttacks") activities.aaArcDefAtk00000 = mkAct("aaArcDefAtk00000", "utility", loc("Arcane.Act.deflectAttacks"), "reaction");
    if (entry.key === "deflectElements") activities.aaArcDefElm00000 = mkAct("aaArcDefElm00000", "utility", loc("Arcane.Act.deflectElements"), "reaction");
    if (entry.key === "redirectDamage") activities.aaArcRedir000000 = mkAct("aaArcRedir000000", "utility", loc("Arcane.Act.redirectDamage"), "reaction");
    if (entry.key === "shieldAnimation") activities.aaArcAnim0000000 = mkAct("aaArcAnim0000000", "utility", loc("Arcane.Act.shieldAnimation"), "bonus");
    if (entry.key === "slayingAmmo") activities.aaArcSlayAmmo000 = mkAct("aaArcSlayAmmo000", "save", loc("Arcane.Act.slayingAmmo"), "special", {
      save: { ability: ["con"], dc: { calculation: "", formula: "17" } },
      damage: { onSave: "half", parts: [{ number: 6, denomination: 12, bonus: "", types: ["piercing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" } }] }
    });
  }
  return { activities, effects, propsAdd, weaponBonus, shieldBonus, reachAdd, needsAttune };
}

export async function applyArcane(actor, item, key, tierIndex = 0, choice = null, { mode = "craft", pay = true } = {}) {
  const plan = arcanePlan(actor, item, key, tierIndex, choice, mode, pay);
  if (plan.error) throw new Error(plan.error);
  if (pay && plan.cost > 0 && !(await payGold(actor, plan.cost))) throw new Error(loc("Arcane.Err.gold", { cost: plan.cost }));

  const baseName = baseNameOf(item);
  const prevList = arcaneListOf(item);
  const nextList = plan.isUpgrade
    ? prevList.map(e => e.key === key ? { key, tier: plan.tierIdx, choice: e.choice ?? choice } : e)
    : [...prevList, { key, tier: plan.tierIdx, choice }];

  const built = buildArcaneArtifacts(item, nextList);
  const prevArcaneActs = activityIds(item.system?.activities).filter(id => id.startsWith("aaArc"));
  const actPatch = {};
  for (const id of prevArcaneActs) if (!built.activities[id]) unsetPath(actPatch, `system.activities.${id}`);
  for (const [id, act] of Object.entries(built.activities)) actPatch[`system.activities.${id}`] = act;

  const props = new Set([...(item.system?.properties ?? []), ...built.propsAdd]);
  const prevReach = Number(item.flags?.[MODULE_ID]?.arcaneReachAdded) || 0;
  const curReach = Number(item.system?.range?.reach) || (props.has("rch") ? 10 : 5);
  const nextReach = isMelee(item) ? curReach - prevReach + built.reachAdd : item.system?.range?.reach;

  const mpEntry = nextList.find(e => e.key === "magicalPower");
  let mpPart = null;
  if (mpEntry && isWeapon(item)) {
    const formula = ARCANE_BY_KEY.magicalPower?.tiers?.[mpEntry.tier ?? 0]?.value ?? "1d4";
    const m = String(formula).match(/^(\d+)d(\d+)$/);
    if (m) mpPart = { number: Number(m[1]), denomination: Number(m[2]), type: mpEntry.choice ?? "fire" };
  }
  const mpPatch = isWeapon(item) ? buildActivityPartPatch(item, "magicalPower", mpPart) : {};
  const arcaneOrig = item.flags?.[MODULE_ID]?.arcaneOrig ?? {
    hadRet: hasProp(item, "ret"), hadFoc: hasProp(item, "foc"), reach: item.system?.range?.reach ?? null,
    attunement: item.system?.attunement ?? "", magicalBonus: item.system?.magicalBonus ?? null, armorMagicalBonus: item.system?.armor?.magicalBonus ?? null
  };
  // Si ya era mágica de antes, que `magicUpdate` lo vea: así no la pierde al desencantarla.
  if (!hasProp(item, "mgc")) props.delete("mgc");
  const updateData = {
    "system.properties": [...props],
    [`flags.${MODULE_ID}.arcaneOrig`]: arcaneOrig,
    [`flags.${MODULE_ID}.arcane`]: nextList,
    [`flags.${MODULE_ID}.arcaneBaseName`]: baseName,
    [`flags.${MODULE_ID}.arcaneReachAdded`]: built.reachAdd,
    ...mpPatch,
    ...actPatch
  };
  if (built.weaponBonus !== null && (isWeapon(item) || isAmmo(item))) updateData["system.magicalBonus"] = built.weaponBonus;
  if (built.shieldBonus !== null && isShield(item)) updateData["system.armor.magicalBonus"] = built.shieldBonus;
  if (isMelee(item) && (built.reachAdd > 0 || prevReach > 0)) updateData["system.range.reach"] = nextReach;
  if (built.needsAttune && !item.system?.attunement) updateData["system.attunement"] = "required";
  if (built.propsAdd.has("mgc")) magicUpdate(item, updateData, { add: true });
  if (isWeapon(item) && nextList.some(e => e.key === "improvedCritical")) {
    // Con qué crítico atacaba antes, para devolvérselo al desencantarla.
    arcaneOrig.crit ??= Object.fromEntries([...(item.system?.activities ?? [])].filter(a => a?.type === "attack" && a.id).map(a => [a.id, a.attack?.critical?.threshold ?? null]));
    for (const act of item.system?.activities ?? []) {
      if (act?.type === "attack" && act.id) {
        const curThr = Number(act.attack?.critical?.threshold);
        if (!Number.isFinite(curThr) || curThr > 19) updateData[`system.activities.${act.id}.attack.critical.threshold`] = 19;
      }
    }
  }

  await item.update(updateData);

  // Actualizar efectos transferidos de MrRhexx en el objeto
  const oldEffIds = (item.effects?.contents ?? [...(item.effects ?? [])])
    .filter(e => e.flags?.[MODULE_ID]?.arcaneEffect)
    .map(e => e.id);
  if (oldEffIds.length) await item.deleteEmbeddedDocuments("ActiveEffect", oldEffIds);
  if (built.effects.length) await item.createEmbeddedDocuments("ActiveEffect", built.effects);

  const body = `<p>${esc(loc("Arcane.Card", { name: actor.name, item: item.name, cost: pay ? plan.cost : 0, time: plan.time }))}</p>`
    + `<p><strong>${esc(plan.label)}</strong></p>`
    + `<p class="aa-muted">${esc(loc(`Arcane.Desc.${key}`))}</p>`;
  await ChatMessage.create({
    content: chatCard({ img: item.img, title: loc("Arcane.Title"), subtitle: item.name, body }),
    speaker: { alias: actor.name }, flags: { [MODULE_ID]: { kind: "arcane" } }
  });
  await syncWeaponBane(item).catch(() => {});
  return item;
}

export function disenchantPlan(actor, item, pay = true) {
  const list = arcaneListOf(item);
  const baseName = baseNameOf(item);
  const plan = { cost: DISENCHANT_COST, name: baseName, count: list.length, error: null };
  if (!item || !list.length) return { ...plan, error: loc("Arcane.Err.noArcane") };
  if (pay && purseCp(actor) < DISENCHANT_COST * 100) return { ...plan, error: loc("Arcane.Err.gold", { cost: DISENCHANT_COST }) };
  return plan;
}

export async function disenchant(actor, item, { pay = true } = {}) {
  const plan = disenchantPlan(actor, item, pay);
  if (plan.error) throw new Error(plan.error);
  if (pay && !(await payGold(actor, DISENCHANT_COST))) throw new Error(loc("Arcane.Err.gold", { cost: DISENCHANT_COST }));

  const actPatch = {};
  for (const id of activityIds(item.system?.activities)) {
    if (id.startsWith("aaArc")) unsetPath(actPatch, `system.activities.${id}`);
  }
  const prevReach = Number(item.flags?.[MODULE_ID]?.arcaneReachAdded) || 0;
  const props = new Set([...(item.system?.properties ?? [])]);
  const orig = item.flags?.[MODULE_ID]?.arcaneOrig ?? null;
  if (orig) {
    if (!orig.hadRet) props.delete("ret");
    if (!orig.hadFoc && !props.has("aaDecorated") && !["deepCrystal", "flametouchedIron", "glassSteel"].includes(item.flags?.[MODULE_ID]?.material)) props.delete("foc");
  }
  const mpPatch = isWeapon(item) ? buildActivityPartPatch(item, "magicalPower", null) : {};

  const updateData = {
    ...(String(item.name ?? "").includes(" [") ? { name: plan.name } : {}),
    "system.properties": [...props],
    ...mpPatch,
    ...actPatch
  };
  unsetPath(updateData, `flags.${MODULE_ID}.arcane`);
  unsetPath(updateData, `flags.${MODULE_ID}.arcaneBaseName`);
  unsetPath(updateData, `flags.${MODULE_ID}.arcaneReachAdded`);
  unsetPath(updateData, `flags.${MODULE_ID}.arcaneOrig`);
  if (isWeapon(item) || isAmmo(item)) updateData["system.magicalBonus"] = bonusValue(orig?.magicalBonus);
  if (isShield(item)) updateData["system.armor.magicalBonus"] = bonusValue(orig?.armorMagicalBonus);
  if (isWeapon(item) && arcaneListOf(item).some(e => e.key === "improvedCritical")) for (const act of item.system?.activities ?? []) {
    if (act?.type === "attack" && act.id && Number(act.attack?.critical?.threshold) === 19) updateData[`system.activities.${act.id}.attack.critical.threshold`] = orig?.crit?.[act.id] ?? null;
  }
  if (isMelee(item) && prevReach > 0) updateData["system.range.reach"] = orig ? orig.reach : Math.max(5, (Number(item.system?.range?.reach) || 5) - prevReach);
  // La sintonización vuelve a como estaba si nada más la pide (Nybor, piedra rúnica, módulos de arma de fuego).
  const otherAttune = item.flags?.[MODULE_ID]?.nybor?.length || item.flags?.[MODULE_ID]?.runestone || [...props].some(p => /^aaMod(ArcaneReceiver[1-3]|HexBreakerRifling|OilTank|SeekerScope|SpellSink|DevilScope|PrismaticFocuser|VolcanicRifling)$/.test(p));
  if (orig && !otherAttune) updateData["system.attunement"] = orig.attunement ?? "";
  magicUpdate(item, updateData, { remove: ["arcane"], legacyNotMagic: !orig && !item.flags?.[MODULE_ID]?.enchanted && !item.flags?.[MODULE_ID]?.runestone && !props.has("aaPathArcane") });

  await item.update(updateData);
  const oldEffIds = (item.effects?.contents ?? [...(item.effects ?? [])])
    .filter(e => e.flags?.[MODULE_ID]?.arcaneEffect)
    .map(e => e.id);
  if (oldEffIds.length) await item.deleteEmbeddedDocuments("ActiveEffect", oldEffIds);

  const body = `<p>${esc(loc("Arcane.DisenchantCard", { name: actor.name, item: item.name, cost: pay ? DISENCHANT_COST : 0 }))}</p>`;
  await ChatMessage.create({
    content: chatCard({ img: item.img, title: loc("Arcane.DisenchantTitle"), subtitle: item.name, body }),
    speaker: { alias: actor.name }, flags: { [MODULE_ID]: { kind: "disenchant" } }
  });
  await syncWeaponBane(item).catch(() => {});
  return item;
}
