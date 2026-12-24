/**
 * Motor de piedras rúnicas (*The Complete Armorer's Handbook*).
 * Un arma, armadura o escudo con la mejora «Rúnico» (aaRunic) puede recibir 1 piedra rúnica.
 */
import { chatCard } from "./chat-card.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { RUNESTONES, RUNESTONE_BY_KEY, RUNESTONE_CREATURES, RUNESTONE_ELEMENTS } from "./data/runestones.mjs";
import { aeChange, buildActivityPartPatch, unsetPath } from "./engine/util.mjs";
import { payGold, purseCp } from "./money.mjs";
import { hasProp } from "./registry.mjs";
import { WHEN, rollWhen } from "./roll-modes.mjs";
import { consumeOne } from "./upgrades.mjs";
import { syncWeaponBane } from "./bane-bridge.mjs";
import { magicUpdate } from "./magic-sources.mjs";

const ARMOR_TYPES = new Set(["light", "medium", "heavy", "shield"]);
/** La sintonización con la que viene una pieza del catálogo. */
const factoryAttunement = (item) => {
  const a = CATALOG.find(e => e.id === item?.flags?.[MODULE_ID]?.id)?.attunement;
  return !a ? "" : a === "optional" ? "optional" : "required";
};

export function runestoneTargetOf(item) {
  if (!item) return null;
  if (item.type === "weapon") return "weapon";
  if (item.type === "equipment" && ARMOR_TYPES.has(item.system?.type?.value)) return "armor";
  return null;
}

export const runestoneable = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .filter(i => !!runestoneTargetOf(i));

export const affixedRunestone = (item) => {
  const r = item?.flags?.[MODULE_ID]?.runestone;
  return r && r.key && RUNESTONE_BY_KEY[r.key] ? r : null;
};

export function runestoneMatchesItem(def, item) {
  const tgt = runestoneTargetOf(item);
  if (!def || !tgt) return false;
  if (def.slot !== "both" && def.slot !== tgt) return false;
  const f = def.filter;
  if (!f) return true;
  if (tgt === "weapon") {
    const isMelee = CONFIG.DND5E.weaponTypeMap?.[item.system?.type?.value] === "melee";
    if (f === "melee") return isMelee;
    if (f === "heavyMelee") return isMelee && hasProp(item, "hvy");
    if (f === "martialWeapon") return ["martialM", "martialR"].includes(item.system?.type?.value);
    if (f === "ammoWeapon") return hasProp(item, "amm");
    return true;
  }
  const cat = item.system?.type?.value;
  if (f === "armorOnly") return ["light", "medium", "heavy"].includes(cat);
  if (f === "heavyArmor") return cat === "heavy";
  if (f === "lightMediumArmor") return ["light", "medium"].includes(cat);
  if (f === "shieldOnly") return cat === "shield";
  return true;
}

export function runestoneOptions(item) {
  if (!runestoneTargetOf(item)) return [];
  return RUNESTONES.filter(r => runestoneMatchesItem(r, item));
}

export function findRunestoneItem(actor, key) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .find(i => i.flags?.[MODULE_ID]?.forRunestone === key && Number(i.system?.quantity) > 0) ?? null;
}

const baseNameOf = (item) => item?.flags?.[MODULE_ID]?.runestoneBaseName ?? item?.name ?? "";

export function runestonePlan(actor, item, key, choice = null, mode = "craft", pay = true) {
  const def = RUNESTONE_BY_KEY[key];
  const stoneItem = def ? findRunestoneItem(actor, key) : null;
  const rawCost = def ? (mode === "craft" ? Math.round(def.cost / 2) : def.cost) : 0;
  const cost = stoneItem ? 0 : rawCost;
  const choiceLabel = def?.choice === "element" && choice ? `: ${loc(`Damage.${choice}`)}` : (def?.choice === "creature" && choice ? `: ${loc(`Creature.${choice}`)}` : "");
  const label = def ? `${loc(`Rune.Name.${key}`)}${choiceLabel}` : "";
  const name = item ? `${baseNameOf(item)} [${label}]` : "";
  const plan = { cost, rawCost, stoneItem, kitName: stoneItem?.name ?? null, label, name, def, error: null };
  const fail = (err, data) => ({ ...plan, error: loc(`Rune.Err.${err}`, data) });

  if (!def || !item || !runestoneMatchesItem(def, item)) return fail("target");
  if (def.book !== "fimr" && !hasProp(item, "aaRunic")) return fail("notRunic");
  if (affixedRunestone(item)) return fail("already");
  if (def.choice === "element" && !RUNESTONE_ELEMENTS.includes(choice)) return fail("choice");
  if (def.choice === "creature" && !RUNESTONE_CREATURES.includes(choice)) return fail("choice");
  if (pay && !stoneItem && purseCp(actor) < cost * 100) return fail("gold", { cost });
  return plan;
}

/** Los cambios que pone una runa que no depende de quien la lleva. */
export const runestoneChanges = (key) => buildRunestoneEffects({ key }, null)[0]?.changes ?? [];

function buildRunestoneEffects(def, actor) {
  const mk = (changes) => [{
    name: loc(`Rune.Name.${def.key}`),
    img: "icons/magic/symbols/runes-star-pentagon-orange-purple.webp",
    transfer: true,
    disabled: false,
    changes,
    flags: { [MODULE_ID]: { runestoneEffect: true, runestoneKey: def.key } }
  }];

  if (def.key === "journey") return mk([aeChange("system.attributes.movement.walk", "add", "10")]);
  if (def.key === "volant") {
    const walk = Number(actor?.system?.attributes?.movement?.walk) || 30;
    return mk([aeChange("system.attributes.movement.fly", "upgrade", String(Math.max(60, walk * 2)))]);
  }
  if (def.key === "fimr:defense") return mk([aeChange("system.attributes.ac.bonus", "add", "1")]);
  if (def.key === "fimr:endurance") return mk([rollWhen("save:con", "adv", `${WHEN.poison} || riderStatuses?.exhaustion`)]);
  if (def.key === "fimr:serenity") return mk([rollWhen("save:all", "adv", `riderStatuses?.charmed || ${WHEN.frightened}`)]);
  if (def.key === "fimr:stone") return mk([
    aeChange("system.traits.dm.amount.bludgeoning", "add", "2"),
    aeChange("system.traits.dm.amount.piercing", "add", "2"),
    aeChange("system.traits.dm.amount.slashing", "add", "2")
  ]);
  if (def.key === "fimr:shadow") return mk([aeChange("system.skills.ste.bonuses.check", "add", "2")]);
  if (def.key === "fimr:sorcery") return mk([
    aeChange("system.bonuses.spell.dc", "add", "1"),
    aeChange("system.rolls.attack.msak.bonus", "add", "1"),
    aeChange("system.rolls.attack.rsak.bonus", "add", "1")
  ]);
  return [];
}

function buildRunestoneActivity(def, choice) {
  const _id = "aaRuneAct0000000";
  const base = (type, activation, extra = {}) => ({
    _id, type, name: loc(`Rune.Name.${def.key}`), sort: 25,
    activation: { type: activation, value: 1, condition: "", override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc(`Rune.Desc.${def.key}`) },
    duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: false, units: "self" },
    target: { prompt: false, override: false, affects: { type: "self" } },
    uses: { spent: 0, recovery: [] },
    ...extra
  });
  const onceDawn = (type, activation, extra = {}) => base(type, activation, {
    uses: { spent: 0, max: "1", recovery: [{ period: "day", type: "recoverAll" }] },
    consumption: { targets: [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
    ...extra
  });
  const charges = (max, period, type, activation, extra = {}) => base(type, activation, {
    uses: { spent: 0, max: String(max), recovery: period ? [{ period, type: "formula", formula: "1d3" }] : [] },
    consumption: { targets: [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
    ...extra
  });

  if (def.key === "boundWeapon" || def.key === "boundArmor") return base("utility", "bonus");
  if (def.key === "cat") return onceDawn("utility", "bonus", { duration: { units: "hour", value: "1", concentration: false, override: false } });
  if (def.key === "serpent") return onceDawn("save", "special", {
    save: { ability: ["con"], dc: { calculation: "", formula: "15" } },
    damage: { onSave: "none", parts: [] },
    range: { override: false, units: "touch" },
    target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }
  });
  if (def.key === "berserker") return onceDawn("utility", "special");
  if (def.key === "hunt") return onceDawn("utility", "action", { range: { override: false, value: "90", units: "ft" }, duration: { units: "hour", value: "1", concentration: false, override: false } });
  if (def.key === "magebane") return charges(3, "day", "utility", "special");
  if (def.key === "soultrap") return onceDawn("utility", "special");
  if (def.key === "superconductor") return base("damage", "special", {
    damage: { critical: { allow: false, bonus: "" }, parts: [{ number: 1, denomination: 6, bonus: "", types: ["force"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    target: { prompt: true, override: false, affects: { type: "creature", count: "1" } }
  });
  if (def.key === "earthshaker") return onceDawn("save", "action", {
    save: { ability: ["dex"], dc: { calculation: "", formula: "15" } },
    damage: { onSave: "none", parts: [] },
    range: { override: false, value: "60", units: "ft" },
    target: { prompt: true, override: false, template: { count: "1", contiguous: false, type: "radius", size: "100", units: "ft" }, affects: { type: "creature", count: "" } }
  });
  if (def.key === "tempest") return base("damage", "special", {
    damage: { critical: { allow: false, bonus: "" }, parts: [{ number: 1, denomination: 10, bonus: "", types: ["lightning"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }] },
    range: { override: false, value: "30", units: "ft" },
    target: { prompt: true, override: false, affects: { type: "creature", count: "3" } }
  });
  if (def.key === "thief") return onceDawn("utility", "special");
  if (def.key === "arrowCatcher") return charges(3, "day", "utility", "reaction", { range: { override: false, value: "10", units: "ft" } });
  if (def.key === "knock") return onceDawn("utility", "action", { range: { override: false, units: "touch" } });
  if (def.key === "bastion") return onceDawn("utility", "bonus", {
    duration: { units: "minute", value: "1", concentration: false, override: false },
    target: { prompt: false, override: false, template: { count: "1", contiguous: false, type: "radius", size: "10", units: "ft" }, affects: { type: "self" } }
  });
  if (def.key === "elementalShield") return base("utility", "reaction", {
    description: { chatFlavor: `${loc(`Rune.Desc.${def.key}`)}${choice ? ` (${loc(`Damage.${choice}`)})` : ""}` }
  });
  if (def.key === "warmage") return charges(3, null, "utility", "reaction");
  if (def.key === "displacement") return base("utility", "reaction");
  if (def.key === "markRecall") return onceDawn("utility", "action");
  if (["fimr:air", "fimr:artifice", "fimr:avalanche", "fimr:titan"].includes(def.key)) return onceDawn("utility", "bonus");
  if (["fimr:life", "fimr:perseverance", "fimr:reflection", "fimr:unassailable"].includes(def.key)) return onceDawn("utility", "reaction");
  if (def.key === "fimr:spell") return onceDawn("utility", "action");
  if (def.key === "phoenix") return onceDawn("heal", "special", {
    healing: { number: 1, denomination: 6, bonus: "", types: ["healing"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: 1, formula: "" } }
  });
  return null;
}

export async function applyRunestone(actor, item, key, choice = null, { mode = "craft", pay = true } = {}) {
  const plan = runestonePlan(actor, item, key, choice, mode, pay);
  if (plan.error) throw new Error(plan.error);
  if (pay) {
    if (plan.stoneItem) await consumeOne(plan.stoneItem);
    else if (plan.cost > 0 && !(await payGold(actor, plan.cost))) throw new Error(loc("Enchant.Err.gold", { cost: plan.cost }));
  }

  const baseName = baseNameOf(item);
  const props = new Set(item.system?.properties ?? []);

  const rsPartPatch = key === "tempest" ? buildActivityPartPatch(item, "tempest", { number: 1, denomination: 10, type: "lightning" }) : {};
  const update = {
    "system.properties": [...props],
    ...(plan.def.book === "fimr" ? {} : { "system.attunement": "required" }),
    [`flags.${MODULE_ID}.runestoneBaseName`]: baseName,
    [`flags.${MODULE_ID}.runestoneAttune`]: item.system?.attunement ?? "",
    [`flags.${MODULE_ID}.runestone`]: { key, ...(choice ? { choice } : {}) },
    ...rsPartPatch
  };

  const act = buildRunestoneActivity(plan.def, choice);
  if (act) update["system.activities.aaRuneAct0000000"] = act;
  magicUpdate(item, update, { add: true });

  await item.update(update);

  const effects = buildRunestoneEffects(plan.def, actor);
  if (effects.length && item.createEmbeddedDocuments) {
    await item.createEmbeddedDocuments("ActiveEffect", effects);
  }

  await ChatMessage.create?.({
    content: chatCard({
      img: item.img,
      title: loc("Rune.Title"),
      subtitle: item.name,
      body: `<p>${esc(loc("Rune.Card", { name: actor.name, item: baseName, rune: plan.label }))}</p><p class="aa-muted">${esc(loc(`Rune.Desc.${key}`))}</p>`
    }),
    speaker: { alias: actor.name },
    flags: { [MODULE_ID]: { kind: "runestone" } }
  });
  await syncWeaponBane(item).catch(() => {});
  return item;
}

export async function removeRunestone(actor, item) {
  const cur = affixedRunestone(item);
  if (!cur) throw new Error(loc("Rune.Err.none"));
  const baseName = baseNameOf(item);
  const update = {
    ...(String(item.name ?? "").includes(" [") ? { name: baseName } : {})
  };
  unsetPath(update, `flags.${MODULE_ID}.runestone`);
  const itemProps = item.system?.properties;
  const hasModAttune = ["aaModArcaneReceiver1", "aaModArcaneReceiver2", "aaModArcaneReceiver3"]
    .some(k => itemProps?.has?.(k) || (Array.isArray(itemProps) && itemProps.includes(k)));
  const hasOtherAttune = Boolean(
    item.flags?.[MODULE_ID]?.arcane?.length
    || item.flags?.[MODULE_ID]?.nybor?.length
    || hasModAttune
  );
  // Un arma que ya pedía sintonización la sigue pidiendo (las grabadas antes de 2.8.0 no lo guardaban: se mira su ficha).
  const own = item.flags?.[MODULE_ID]?.runestoneAttune ?? factoryAttunement(item);
  if (!hasOtherAttune) update["system.attunement"] = own;
  unsetPath(update, `flags.${MODULE_ID}.runestoneAttune`);
  const hasRuneAct = Boolean(item.system?.activities?.get?.("aaRuneAct0000000") ?? item.system?.activities?.aaRuneAct0000000);
  if (hasRuneAct) {
    unsetPath(update, "system.activities.aaRuneAct0000000");
  }
  Object.assign(update, buildActivityPartPatch(item, "tempest", null));
  magicUpdate(item, update, { remove: ["runestone"] });
  await item.update(update);
  const toDel = (item.effects?.contents ?? [...(item.effects ?? [])])
    .filter(e => e.flags?.[MODULE_ID]?.runestoneEffect)
    .map(e => e.id);
  if (toDel.length && item.deleteEmbeddedDocuments) {
    await item.deleteEmbeddedDocuments("ActiveEffect", toDel);
  }
  await ChatMessage.create?.({
    content: chatCard({
      img: item.img,
      title: loc("Rune.RemoveTitle"),
      subtitle: item.name,
      body: `<p>${esc(loc("Rune.RemoveCard", { name: actor.name, item: item.name, rune: loc(`Rune.Name.${cur.key}`) }))}</p>`
    }),
    speaker: { alias: actor.name },
    flags: { [MODULE_ID]: { kind: "runestone" } }
  });
  await syncWeaponBane(item).catch(() => {});
  return item;
}
