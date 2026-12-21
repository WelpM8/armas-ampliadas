/**
 * Motor de encantamientos de Nybor's Tome of Enchantments (Cap. 1 y 5).
 * Admite hasta 3 encantamientos principales (prefijos/sufijos en versión Infrecuente o Mayor/Rara),
 * hasta 2 encantamientos comunes y maldiciones opcionales.
 */
import { chatCard } from "./chat-card.mjs";
import { syncWeaponBane } from "./bane-bridge.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { NYBOR_BY_KEY, NYBOR_COST_TABLE, NYBOR_CREATURE_TYPES, NYBOR_ENCHANTS } from "./data/nybor.mjs";
import { aeChange, bonusValue, unsetPath } from "./engine/util.mjs";
import { payGold, purseCp } from "./money.mjs";
import { magicUpdate } from "./magic-sources.mjs";

const GEMDUST_VALUE = { common: 10, uncommon: 100, rare: 1000 };

export function findNyborGemdust(actor, tier = "uncommon") {
  if (!actor?.items) return null;
  const id = `nyb-gemdust-${tier}`;
  return actor.items.find(i => (i.flags?.[MODULE_ID]?.forNybor === tier || i.flags?.[MODULE_ID]?.id === id || i.system?.identifier === id) && Number(i.system?.quantity) > 0) ?? null;
}

const ARMOR_TYPES = new Set(["light", "medium", "heavy"]);
const isShield = (i) => i?.type === "equipment" && i.system?.type?.value === "shield";
const isArmor = (i) => i?.type === "equipment" && ARMOR_TYPES.has(i.system?.type?.value);
const isWeapon = (i) => i?.type === "weapon";
const isMelee = (i) => isWeapon(i) && CONFIG.DND5E.weaponTypeMap?.[i.system?.type?.value] === "melee";
const activityIds = (acts) => !acts ? [] : typeof acts.keys === "function" && !Array.isArray(acts) ? [...acts.keys()] : Object.keys(acts);

export function nyborTargetOf(item) {
  if (isWeapon(item)) return "weapon";
  if (isArmor(item)) return "armor";
  if (isShield(item)) return "shield";
  return null;
}

export const nyborable = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .filter(i => !!nyborTargetOf(i) && !(i.flags?.[MODULE_ID]?.brands?.length));

export const nyborListOf = (item) => {
  const raw = item?.flags?.[MODULE_ID]?.nybor;
  return Array.isArray(raw) ? raw : [];
};

export function nyborSlots(item) {
  const list = nyborListOf(item);
  let major = 0, common = 0, curse = 0;
  for (const e of list) {
    const def = NYBOR_BY_KEY[e.key];
    if (!def) continue;
    if (def.kind === "common") common++;
    else if (def.kind === "curse") curse++;
    else if (def.kind === "sentient") {}
    else major++;
  }
  return { major, common, curse };
}

export function canAddNybor(item, def) {
  if (!def) return false;
  const list = nyborListOf(item);
  const existing = list.find(e => e.key === def.key);
  if (existing) {
    return !!def.hasGreater && existing.tier !== "rare";
  }
  const { major, common, curse } = nyborSlots(item);
  if (def.kind === "common") return common < 2;
  if (def.kind === "curse") return curse < 2;
  if (def.kind === "sentient") return !list.some(e => NYBOR_BY_KEY[e.key]?.kind === "sentient");
  return major < 3;
}

export function nyborOptions(item) {
  const tgt = nyborTargetOf(item);
  if (!tgt) return [];
  const melee = isMelee(item);
  return NYBOR_ENCHANTS.filter(d => d.targets.includes(tgt) && (!d.meleeOnly || melee) && canAddNybor(item, d));
}

export function canCraftNybor(actor, mode = "craft") {
  if (mode === "buy") return true;
  return Number(actor?.system?.skills?.arc?.proficient) >= 1;
}

const baseNameOf = (item) => item?.flags?.[MODULE_ID]?.nyborBaseName ?? item?.name ?? "";

function slotCost(def, tier, slotIndex, mode) {
  const key = mode === "buy" ? "buy" : "craft";
  if (def.kind === "curse") return NYBOR_COST_TABLE.curse;
  if (def.kind === "common") return NYBOR_COST_TABLE.common;
  const arr = NYBOR_COST_TABLE[tier === "rare" ? "rare" : "uncommon"];
  const row = arr[Math.min(2, Math.max(0, slotIndex))];
  return { cost: row[key], days: row.days };
}

function nyborTag(entry) {
  const def = NYBOR_BY_KEY[entry.key];
  const base = loc(`Nybor.Name.${entry.key}`);
  const greater = def?.hasGreater && entry.tier === "rare" ? ` (${loc("Nybor.Greater")})` : "";
  const cl = entry.choice ? `: ${loc(`Creature.${entry.choice}`)}` : "";
  return `${base}${greater}${cl}`;
}

export function nyborPlan(actor, item, key, tier = "uncommon", choice = null, mode = "craft", pay = true) {
  const def = NYBOR_BY_KEY[key];
  const tgt = nyborTargetOf(item);
  const list = nyborListOf(item);
  const existing = list.find(e => e.key === key);
  const effectiveTier = def?.forceRare ? "rare" : (!def?.hasGreater ? "uncommon" : (tier === "rare" ? "rare" : "uncommon"));

  let cost = 0, days = 1;
  if (def) {
    if (def.kind === "common") {
      const c = NYBOR_COST_TABLE.common;
      cost = mode === "buy" ? c.buy : c.craft;
      days = c.days;
    } else if (def.kind === "curse") {
      cost = 0; days = 1;
    } else {
      const majorList = list.filter(e => {
        const d = NYBOR_BY_KEY[e.key];
        return d && d.kind !== "common" && d.kind !== "curse" && d.kind !== "sentient";
      });
      const idx = existing ? Math.max(0, majorList.findIndex(e => e.key === key)) : majorList.length;
      const nextRow = slotCost(def, effectiveTier, idx, mode);
      const prevRow = existing ? slotCost(def, existing.tier, idx, mode) : { cost: 0, days: 0 };
      cost = Math.max(0, (nextRow.cost ?? nextRow.buy ?? 0) - (prevRow.cost ?? prevRow.buy ?? 0));
      days = Math.max(1, (nextRow.days ?? 10) - (prevRow.days ?? 0));
    }
  }

  let kitItem = null, kitName = null;
  if (mode === "craft" && pay && cost > 0 && def && def.kind !== "curse") {
    const gemTier = def.kind === "common" ? "common" : effectiveTier;
    kitItem = findNyborGemdust(actor, gemTier);
    if (kitItem) {
      kitName = kitItem.name;
      cost = Math.max(0, cost - (GEMDUST_VALUE[gemTier] ?? 0));
    }
  }

  const time = loc("Arcane.Days", { n: days });
  const label = def ? nyborTag({ key, tier: effectiveTier, choice: existing?.choice ?? choice }) : "";
  const previewList = existing
    ? list.map(e => e.key === key ? { key, tier: effectiveTier, choice: e.choice ?? choice } : e)
    : [...list, { key, tier: effectiveTier, choice }];
  const name = item ? `${baseNameOf(item)} [${previewList.map(nyborTag).join(" · ")}]` : "";
  const plan = { cost, days, time, tier: effectiveTier, label, name, kitItem, kitName, isUpgrade: !!existing, error: null };
  const fail = (err, data) => ({ ...plan, error: loc(`Nybor.Err.${err}`, data) });

  if (!def || !item || !def.targets.includes(tgt) || (def.meleeOnly && !isMelee(item))) return fail("target");
  if (item.flags?.[MODULE_ID]?.brands?.length) return fail("branded", { name: item.name });
  if (existing && (!def.hasGreater || effectiveTier === existing.tier || existing.tier === "rare")) return fail("tier");
  if (!existing && !canAddNybor(item, def)) return fail("slots");
  if (def.choice === "creature" && !NYBOR_CREATURE_TYPES.includes(choice)) return fail("choice");
  if (pay && def.kind !== "curse" && !canCraftNybor(actor, mode)) return fail("arcana");
  if (pay && cost > 0 && purseCp(actor) < cost * 100) return fail("gold", { cost });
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

function buildNyborArtifacts(item, list) {
  const activities = {};
  const effects = [];
  const propsAdd = new Set(["mgc"]);
  let weaponBonus = null, armorBonus = null, needsAttune = false;
  let critThreshold = null, throwerTier = null, makeMithral = false, makeAiry = false;

  for (const entry of list) {
    const def = NYBOR_BY_KEY[entry.key];
    if (!def) continue;
    const isRare = entry.tier === "rare";
    if (def.kind !== "common" && def.kind !== "curse") needsAttune = true;
    const name = nyborTag(entry);

    if (entry.key === "ofPower") weaponBonus = Math.max(weaponBonus ?? 0, isRare ? 2 : 1);
    if (entry.key === "ofDefense") armorBonus = Math.max(armorBonus ?? 0, isRare ? 2 : 1);
    if (entry.key === "glamoured") {
      if (isRare) armorBonus = Math.max(armorBonus ?? 0, 1);
      activities.aaNybGlam0000000 = mkAct("aaNybGlam0000000", "utility", loc("Nybor.Act.glamoured"), "bonus");
    }
    if (entry.key === "healthy") {
      effects.push({
        _id: "aaNybHealthEff00", name, img: "icons/magic/life/heart-cross-strong-green.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("system.traits.ci.value", "add", "disease")],
        description: loc("Nybor.Desc.healthy"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "keen") critThreshold = Math.min(critThreshold ?? 20, isRare ? 18 : 19);
    if (entry.key === "thrower") {
      propsAdd.add("thr");
      if (isRare) propsAdd.add("ret");
      throwerTier = isRare ? "rare" : "uncommon";
    }
    if (entry.key === "mithral") makeMithral = true;
    if (entry.key === "airy") makeAiry = true;

    if (entry.key === "beacon") {
      activities.aaNybBeacon00000 = mkAct("aaNybBeacon00000", "utility", loc("Nybor.Act.beacon"), "bonus");
    }
    if (entry.key === "ofLuck") {
      activities.aaNybLuck0000000 = mkAct("aaNybLuck0000000", "utility", loc("Nybor.Act.ofLuck"), "special", {
        uses: { spent: 0, max: isRare ? "2" : "1", recovery: [{ period: "dawn", type: "recoverAll" }] }
      });
    }
    if (entry.key === "ofHaste") {
      activities.aaNybHaste000000 = mkAct("aaNybHaste000000", "utility", loc("Nybor.Act.ofHaste"), "bonus", {
        uses: { spent: 0, max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] }
      });
    }
    if (entry.key === "ofThunder") {
      activities.aaNybThunder0000 = mkAct("aaNybThunder0000", "save", loc("Nybor.Act.ofThunder"), "action", {
        save: { ability: ["con"], dc: { calculation: "", formula: isRare ? "15" : "13" } },
        damage: { onSave: "half", parts: [{ number: isRare ? 3 : 2, denomination: 8, bonus: "", types: ["thunder"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" } }] },
        uses: { spent: 0, max: isRare ? "5" : "3", recovery: [{ period: "dawn", type: "recoverAll" }] }
      });
    }
    if (entry.key === "ofShadows" && isRare) {
      activities.aaNybShadow00000 = mkAct("aaNybShadow00000", "utility", loc("Nybor.Act.ofShadows"), "action", {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }
      });
    }

    if (entry.key === "bashing") {
      activities.aaNybBashing0000 = mkAct("aaNybBashing0000", "attack", loc("Nybor.Act.bashing"), "action", {
        range: { value: 5, units: "ft", special: "", override: false },
        attack: { ability: "str", bonus: "", critical: { threshold: null }, flat: false, type: { value: "melee", classification: "weapon" } },
        damage: { critical: { bonus: "" }, includeBase: false, parts: [{ number: 1, denomination: 6, bonus: "@abilities.str.mod", types: ["bludgeoning"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" } }] }
      });
    }
    if (entry.key === "protective") {
      activities.aaNybProtect0000 = mkAct("aaNybProtect0000", "utility", loc("Nybor.Act.protective"), "reaction", {
        range: { value: 5, units: "ft", special: "", override: false },
        description: { chatFlavor: loc("Nybor.Desc.protective") }
      });
    }
    if (entry.key === "ofVengeance") {
      activities.aaNybVeng0000000 = mkAct("aaNybVeng0000000", "save", loc("Nybor.Act.ofVengeance"), "reaction", {
        range: { value: 5, units: "ft", special: "", override: false },
        save: { ability: ["wis"], dc: { calculation: "", formula: "13" } },
        damage: { onSave: "none", parts: [{ number: 1, denomination: 6, bonus: "", types: ["psychic"], custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" } }] }
      });
    }
    if (entry.key === "troll") {
      activities.aaNybTroll000000 = mkAct("aaNybTroll000000", "heal", loc("Nybor.Act.troll"), "special", {
        healing: { number: null, denomination: null, bonus: "5", types: ["temphp"], custom: { enabled: true, formula: "5" }, scaling: { mode: "", number: null, formula: "" } },
        description: { chatFlavor: loc("Nybor.Desc.troll") }
      });
    }
    if (def.kind === "sentient") {
      activities.aaNybSentient000 = mkAct("aaNybSentient000", "utility", `${loc("Nybor.Act.sentient")}: ${loc(`Nybor.Name.${entry.key}`)}`, "special", {
        description: { chatFlavor: loc(`Nybor.Desc.${entry.key}`) }
      });
    }
    if (entry.key === "dragonscale") {
      effects.push({
        _id: "aaNybDragonScEff", name, img: "icons/equipment/chest/breastplate-scale-grey.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("flags.ac5e.advantage.save.all", "override", "/dragon|breath|aliento|frightful|pavoros/i.test((item?.name ?? '') + ' ' + (opponentActor?.system?.details?.type?.value ?? ''))")],
        description: loc("Nybor.Desc.dragonscale"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "shadowtop") {
      effects.push({
        _id: "aaNybShadowTpEff", name, img: "icons/magic/perception/silhouette-stealth-shadow.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("flags.ac5e.advantage.skill.ste", "override", "dimLight || darkness")],
        description: loc("Nybor.Desc.shadowtop"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "ranger") {
      effects.push({
        _id: "aaNybRangerEff00", name, img: "icons/skills/tracking/footprints-paw-green.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("flags.ac5e.advantage.skill.sur", "override", "1")],
        description: loc("Nybor.Desc.ranger"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "cursedVulnerability") {
      effects.push({
        _id: "aaNybCurseVulEff", name, img: "icons/skills/wounds/bone-broken-marrow-red.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("system.traits.dv.value", "add", "bludgeoning")],
        description: loc("Nybor.Desc.cursedVulnerability"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "cursedSluggish") {
      effects.push({
        _id: "aaNybCurseSlugEf", name, img: "icons/magic/time/hourglass-tilted-gray.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [
          aeChange("flags.ac5e.disadvantage.initiative", "override", "1"),
          aeChange("flags.ac5e.disadvantage.save.dex", "override", "1")
        ],
        description: loc("Nybor.Desc.cursedSluggish"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }

    // ActiveEffects de resistencias y movilidad
    if (entry.key === "djinni") {
      const changes = [aeChange("system.traits.dr.value", "add", "thunder")];
      if (isRare) changes.push(aeChange("system.traits.dr.value", "add", "lightning"));
      effects.push({
        _id: "aaNybDjinniEff00", name, img: "icons/magic/air/wind-weather-snow-gusts.webp",
        transfer: true, disabled: false, statuses: [], changes,
        description: loc("Nybor.Desc.djinni"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "efreeti") {
      effects.push({
        _id: "aaNybEfreetEff00", name, img: "icons/magic/fire/flame-burning-eye.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("system.traits.dr.value", "add", "fire")],
        description: loc("Nybor.Desc.efreeti"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "marid") {
      effects.push({
        _id: "aaNybMaridEff000", name, img: "icons/magic/water/wave-water-blue.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("system.traits.dr.value", "add", "cold")],
        description: loc("Nybor.Desc.marid"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "illithid") {
      effects.push({
        _id: "aaNybIllithEff00", name, img: "icons/magic/control/hypnosis-mesmerism-swirl.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("system.traits.dr.value", "add", "psychic")],
        description: loc("Nybor.Desc.illithid"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "skirmisher" && isRare) {
      effects.push({
        _id: "aaNybSkirmEff000", name, img: "icons/skills/movement/feet-winged-boots-brown.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("system.attributes.movement.walk", "add", "10")],
        description: loc("Nybor.Desc.skirmisher"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
    if (entry.key === "watcher" && isRare) {
      effects.push({
        _id: "aaNybWatchEff000", name, img: "icons/magic/perception/eye-ringed-glow-angry-teal.webp",
        transfer: true, disabled: false, statuses: [],
        changes: [aeChange("system.attributes.init.bonus", "add", "2")],
        description: loc("Nybor.Desc.watcher"), flags: { [MODULE_ID]: { nyborEffect: entry.key } }
      });
    }
  }
  return { activities, effects, propsAdd, weaponBonus, armorBonus, needsAttune, critThreshold, throwerTier, makeMithral, makeAiry };
}

function captureNyborOrig(item) {
  if (item.flags?.[MODULE_ID]?.nyborOrig) return item.flags[MODULE_ID].nyborOrig;
  const props = item.system?.properties ?? [];
  const hasProp = (k) => (typeof props.has === "function" ? props.has(k) : Array.isArray(props) && props.includes(k));
  const critThresholds = {};
  for (const act of item.system?.activities ?? []) {
    if (act?.type === "attack" && act.id) critThresholds[act.id] = act.attack?.critical?.threshold ?? null;
  }
  return {
    weight: item.system?.weight?.value ?? 0,
    strength: item.system?.strength ?? null,
    stealthDis: hasProp("stealthDisadvantage"),
    hadMgc: hasProp("mgc"),
    hadThr: hasProp("thr"),
    hadRet: hasProp("ret"),
    magicalBonus: item.system?.magicalBonus ?? null,
    armorMagicalBonus: item.system?.armor?.magicalBonus ?? null,
    rangeValue: item.system?.range?.value ?? null,
    rangeLong: item.system?.range?.long ?? null,
    rangeUnits: item.system?.range?.units ?? "ft",
    attunement: item.system?.attunement ?? "",
    critThresholds
  };
}

async function syncNyborUpdate(item, baseName, nextList) {
  const orig = captureNyborOrig(item);
  const built = buildNyborArtifacts(item, nextList);
  const prevActs = activityIds(item.system?.activities).filter(id => id.startsWith("aaNyb"));
  const actPatch = {};
  for (const id of prevActs) if (!built.activities[id]) unsetPath(actPatch, `system.activities.${id}`);
  for (const [id, act] of Object.entries(built.activities)) actPatch[`system.activities.${id}`] = act;

  const props = new Set([...(item.system?.properties ?? [])]);
  if (nextList.length) {
    for (const p of built.propsAdd) if (p !== "mgc") props.add(p);
  }
  if (!built.throwerTier) {
    if (!orig.hadThr) props.delete("thr");
    if (!orig.hadRet) props.delete("ret");
  }
  if (built.makeMithral) props.delete("stealthDisadvantage");
  else if (orig.stealthDis) props.add("stealthDisadvantage");

  const updateData = {
    ...(!nextList.length && String(item.name ?? "").includes(" [") ? { name: baseName } : {}),
    "system.properties": [...props],
    ...(nextList.length
      ? { [`flags.${MODULE_ID}.nybor`]: nextList, [`flags.${MODULE_ID}.nyborBaseName`]: baseName, [`flags.${MODULE_ID}.nyborOrig`]: orig }
      : (() => { const d = {}; unsetPath(d, `flags.${MODULE_ID}.nybor`); unsetPath(d, `flags.${MODULE_ID}.nyborBaseName`); unsetPath(d, `flags.${MODULE_ID}.nyborOrig`); return d; })()),
    ...actPatch
  };
  if (nextList.length) magicUpdate(item, updateData, { add: built.propsAdd.has("mgc") });
  else magicUpdate(item, updateData, { remove: ["nybor"], legacyNotMagic: orig.hadMgc === false });

  if (isWeapon(item)) {
    updateData["system.magicalBonus"] = built.weaponBonus !== null ? Math.max(Number(orig.magicalBonus) || 0, built.weaponBonus) : bonusValue(orig.magicalBonus);
  }
  if (isArmor(item) || isShield(item)) {
    updateData["system.armor.magicalBonus"] = built.armorBonus !== null ? Math.max(Number(orig.armorMagicalBonus) || 0, built.armorBonus) : bonusValue(orig.armorMagicalBonus);
  }
  if (isArmor(item)) {
    updateData["system.strength"] = built.makeMithral ? null : orig.strength;
  }
  const baseW = Number(orig.weight) || 0;
  if (baseW > 0) {
    if (built.makeAiry) updateData["system.weight.value"] = Math.max(0.1, Math.round(baseW * 10) / 100);
    else if (built.makeMithral) updateData["system.weight.value"] = Math.max(0.5, Math.round(baseW * 50) / 100);
    else updateData["system.weight.value"] = baseW;
  }
  if (isWeapon(item)) {
    if (built.throwerTier) {
      updateData["system.range.value"] = built.throwerTier === "rare" ? 30 : 20;
      updateData["system.range.long"] = built.throwerTier === "rare" ? 120 : 60;
      updateData["system.range.units"] = "ft";
    } else {
      updateData["system.range.value"] = orig.rangeValue;
      updateData["system.range.long"] = orig.rangeLong;
      updateData["system.range.units"] = orig.rangeUnits;
    }
    for (const act of item.system?.activities ?? []) {
      if (act?.type === "attack" && act.id) {
        if (built.critThreshold !== null) {
          const curThr = Number(act.attack?.critical?.threshold);
          if (!Number.isFinite(curThr) || curThr > built.critThreshold) {
            updateData[`system.activities.${act.id}.attack.critical.threshold`] = built.critThreshold;
          }
        } else if (act.id in (orig.critThresholds ?? {})) {
          updateData[`system.activities.${act.id}.attack.critical.threshold`] = orig.critThresholds[act.id];
        }
      }
    }
  }
  updateData["system.attunement"] = built.needsAttune ? (orig.attunement || "required") : orig.attunement;

  await item.update(updateData);

  const prevEffIds = (item.effects?.contents ?? [...(item.effects ?? [])]).filter(e => e.flags?.[MODULE_ID]?.nyborEffect).map(e => e.id);
  if (prevEffIds.length) await item.deleteEmbeddedDocuments("ActiveEffect", prevEffIds);
  if (built.effects.length) await item.createEmbeddedDocuments("ActiveEffect", built.effects);
}

export async function applyNybor(actor, item, key, tier = "uncommon", choice = null, { mode = "craft", pay = true } = {}) {
  const plan = nyborPlan(actor, item, key, tier, choice, mode, pay);
  if (plan.error) throw new Error(plan.error);
  if (pay && plan.cost > 0 && !(await payGold(actor, plan.cost))) throw new Error(loc("Nybor.Err.gold", { cost: plan.cost }));
  if (pay && plan.kitItem) {
    const qty = Number(plan.kitItem.system?.quantity) || 1;
    if (qty > 1) await plan.kitItem.update({ "system.quantity": qty - 1 });
    else await plan.kitItem.delete();
  }

  const baseName = baseNameOf(item);
  const prevList = nyborListOf(item);
  const nextList = plan.isUpgrade
    ? prevList.map(e => e.key === key ? { key, tier: plan.tier, choice: e.choice ?? choice } : e)
    : [...prevList, { key, tier: plan.tier, choice }];

  await syncNyborUpdate(item, baseName, nextList);

  const def = NYBOR_BY_KEY[key];
  const cost = pay ? plan.cost : 0;
  const text = loc("Nybor.Card", { name: actor.name, item: item.name, enchant: plan.label, cost, days: plan.days });
  const descKey = plan.tier === "rare" && def?.hasGreater ? `Nybor.DescGreater.${key}` : `Nybor.Desc.${key}`;
  const descText = loc(descKey) !== `AA.${descKey}` ? loc(descKey) : loc(`Nybor.Desc.${key}`);
  await ChatMessage.create({
    content: chatCard({
      img: item.img,
      title: loc("Nybor.Title"),
      subtitle: item.name,
      body: `<p>${esc(text)}</p><p class="aa-muted">${esc(descText)}</p>`
    }),
    speaker: { alias: actor.name },
    flags: { [MODULE_ID]: { kind: "nybor" } }
  });
  await syncWeaponBane(item).catch(() => {});
  return item;
}

export async function removeNybor(actor, item, key) {
  const baseName = baseNameOf(item);
  const nextList = nyborListOf(item).filter(e => e.key !== key);
  await syncNyborUpdate(item, baseName, nextList);
  await syncWeaponBane(item).catch(() => {});
  return item;
}
