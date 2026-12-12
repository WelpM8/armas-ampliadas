/**
 * Motor de aplicación de Aceites de arma (*Monster Hunter's Weapon Oils*).
 * Al usar un aceite, recubre un arma cortante/perforante (o 5 municiones) durante 1 hora
 * y la hace contar como mágica mientras dure el aceite (sólo un aceite activo a la vez).
 */
import { chatCard } from "../chat-card.mjs";
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { WEAPON_OIL_BY_ID } from "../data/weapon-oils.mjs";
import { LL_OIL_BY_ID } from "../data/locked-loaded.mjs";
import { isLLFirearm, llMaintainWeapon, llRelOf } from "./guns.mjs";
import { hasProp } from "../registry.mjs";
import { creatureTypesOf, unsetPath } from "./util.mjs";
import { syncWeaponBane } from "../bane-bridge.mjs";

const { DialogV2 } = globalThis.foundry?.applications?.api ?? {};

const SLAYING_CREATURES = [
  "aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey",
  "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"
];

const isSlashingOrPiercing = (item) => {
  if (!item) return false;
  if (item.type === "weapon" || (item.type === "consumable" && item.system?.type?.value === "ammo")) {
    const types = item.system?.damage?.base?.types;
    return types?.has?.("slashing") || types?.has?.("piercing") || types?.includes?.("slashing") || types?.includes?.("piercing");
  }
  return false;
};

export const oilCandidates = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])]).filter(isSlashingOrPiercing).sort((a, b) => (b.system?.equipped ? 1 : 0) - (a.system?.equipped ? 1 : 0));


const MH_OIL_SAVES = {
  nerve: { ability: "con", icon: "fa-solid fa-bolt", minTier: 1, statusOnFail: t => (t >= 3 ? "prone" : null) },
  gut: { ability: "con", icon: "fa-solid fa-biohazard", minTier: 1, statusOnFail: () => "poisoned" },
  king: { ability: "cha", icon: "fa-solid fa-crown", minTier: 1, match: (_a, allT) => allT.some(t => ["aberration", "fiend", "celestial", "elemental", "fey", "extraplanar"].includes(t)), statusOnFail: t => (t === 2 ? "restrained" : null) },
  dismantling: { ability: "dex", icon: "fa-solid fa-gears", minTier: 2, match: (_a, allT) => allT.includes("construct"), statusOnFail: t => (t >= 3 ? "incapacitated" : null) },
  underdog: { ability: "con", icon: "fa-solid fa-shoe-prints", minTier: 1, match: (_a, allT) => allT.includes("giant") },
  sacred: { ability: "cha", icon: "fa-solid fa-sun", minTier: 1, match: (a, allT) => allT.includes("fiend") || /evil|malv/i.test(String(a?.system?.details?.alignment ?? "")) },
  inquisitorial: { ability: "con", icon: "fa-solid fa-eye", minTier: 1, match: (a, allT) => allT.includes("shapechanger") || /shapechang|cambiaform/i.test(String(a?.name ?? "")) },
  "cold-iron": { ability: "con", icon: "fa-solid fa-leaf", minTier: 1, match: (_a, allT) => allT.includes("fey") },
  dragonslayer: { ability: "con", icon: "fa-solid fa-dragon", minTier: 1, match: (_a, allT) => allT.includes("dragon") },
  fallen: { ability: "con", icon: "fa-solid fa-feather-pointed", minTier: 1, match: (_a, allT) => allT.includes("celestial"), statusOnFail: t => (t >= 2 ? "deafened" : null) },
  physicality: { ability: "cha", icon: "fa-solid fa-ghost", minTier: 1, match: (a, allT) => allT.includes("incorporeal") || /ghost|specter|wraith|banshee|shadow|phantom|espectro|fantasma/i.test((a?.name ?? "") + " " + allT.join(" ")) },
  wolfsbane: { ability: "con", icon: "fa-solid fa-paw", minTier: 1, match: (a, allT) => allT.includes("wolf") || /wolf|lobo|were|lycan|lican/i.test((a?.name ?? "") + " " + allT.join(" ")), statusOnFail: () => "paralyzed" },
  chimera: { ability: "con", icon: "fa-solid fa-skull-crossbones", minTier: 1, match: (_a, allT) => allT.includes("monstrosity") }
};

export function mhOilSaveSpec(coatedOil, tActor = null) {
  if (!coatedOil || !isOilActive(coatedOil)) return null;
  const spec = MH_OIL_SAVES[coatedOil.baseKey];
  if (!spec) return null;
  const tier = Math.max(1, Math.min(3, Number(coatedOil.tier) || 1));
  if (tier < spec.minTier) return null;
  if (spec.match && tActor) {
    const allT = creatureTypesOf(tActor);
    if (!spec.match(tActor, allT)) return null;
  }
  const dc = Number(coatedOil.dc) || (tier === 3 ? 18 : tier === 2 ? 14 : 10);
  const status = spec.statusOnFail?.(tier) ?? null;
  const effectTier = (coatedOil.baseKey === "dismantling" && tier < 2) ? 2 : tier;
  return {
    baseKey: coatedOil.baseKey,
    tier,
    dc,
    ability: spec.ability,
    icon: spec.icon,
    status,
    effectKey: `Engine.MHOilEffect.${coatedOil.baseKey}.t${effectTier}`
  };
}

export const isOilActive = (oil) => {
  if (!oil) return false;
  const dur = oil.prep === "condensed" ? 600 : 3600;
  if (oil.appliedWorldTime != null && game.time?.worldTime != null) {
    return (game.time.worldTime - oil.appliedWorldTime) < dur;
  }
  return true;
};

export async function coatWeaponWithOil(actor, oilItem, targetItem, chosenCreature = null, prep = "normal") {
  const def = WEAPON_OIL_BY_ID[oilItem?.flags?.[MODULE_ID]?.id];
  if (!def || !targetItem) return null;
  const props = new Set(targetItem.system?.properties ?? []);
  const hadMgc = props.has("mgc");
  props.add("mgc");
  const creature = def.baseKey === "slaying" ? (chosenCreature || SLAYING_CREATURES[0]) : def.creature;
  const prepMode = ["normal", "condensed", "swarm", "whipping"].includes(prep) ? prep : "normal";
  const dc = (prepMode === "condensed" && def.dc) ? Number(def.dc) + 4 : def.dc;
  await targetItem.update({
    "system.properties": [...props],
    [`flags.${MODULE_ID}.coatedOil`]: {
      id: def.id,
      baseKey: def.baseKey,
      tier: def.tier,
      name: oilItem.name,
      creature,
      prep: prepMode,
      dmg: def.dmg,
      slayBonus: def.slayBonus,
      critBonus: def.critBonus,
      dc,
      addedMgc: !hadMgc,
      appliedAt: Date.now(),
      appliedWorldTime: game.time?.worldTime ?? null
    }
  });
  const warnMoon = def.baseKey === "moon" && !hasProp(targetItem, "sil")
    ? `<p class="aa-bad">${esc(loc("Oil.MoonSteelWarn"))}</p>` : "";
  const slayNote = def.baseKey === "slaying" && creature
    ? ` (${esc(loc(`Creature.${creature}`))})` : "";
  const prepNote = prepMode !== "normal"
    ? `<p class="aa-note"><strong>${esc(loc("Oil.PrepLabel"))}:</strong> ${esc(loc(`Oil.Prep${prepMode.charAt(0).toUpperCase() + prepMode.slice(1)}`))}</p>` : "";
  await ChatMessage.create?.({
    content: chatCard({
      img: oilItem.img,
      title: loc("Oil.AppliedTitle"),
      subtitle: `${targetItem.name}${slayNote}`,
      body: `<p>${esc(loc("Oil.AppliedCard", { actor: actor.name, oil: oilItem.name, item: targetItem.name }))}</p>${prepNote}${warnMoon}<p class="aa-muted">${esc(game.i18n.lang === "es" ? def.esDesc : def.enDesc)}</p>`
    }),
    speaker: { alias: actor.name },
    flags: { [MODULE_ID]: { kind: "weaponOil" } }
  });
  await syncWeaponBane(targetItem).catch(() => {});
  return targetItem;
}


const LL_ELEMENTS = ["acid", "cold", "fire", "lightning", "poison"];
const isFirearmCandidate = (i) => i?.type === "weapon" && (isLLFirearm(i) || hasProp(i, "aaBlackpowder") || i.system?.ammunition?.type === "firearmBullet");

export const llOilCandidates = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])]).filter(isFirearmCandidate).sort((a, b) => (b.system?.equipped ? 1 : 0) - (a.system?.equipped ? 1 : 0));

export const isLLOilActive = (oil, item = null) => {
  if (!oil) return false;
  if (item && llRelOf(item) === 1) return false;
  if (oil.appliedWorldTime != null && game.time?.worldTime != null) {
    return (game.time.worldTime - oil.appliedWorldTime) < 86400;
  }
  return true;
};

export const llOilsOf = (item) => {
  const arr = item?.flags?.[MODULE_ID]?.llOils;
  if (!Array.isArray(arr)) return [];
  return arr.filter(o => isLLOilActive(o, item));
};

export async function coatFirearmWithLLOil(actor, oilItem, targetItem, choice = null) {
  const def = LL_OIL_BY_ID[oilItem?.flags?.[MODULE_ID]?.id];
  if (!def || !targetItem) return null;
  const maxOils = hasProp(targetItem, "aaModOilTank") ? 2 : 1;
  const existing = llOilsOf(targetItem).filter(o => o.id !== def.id);
  const next = maxOils === 2 ? [...existing.slice(-(maxOils - 1))] : [];
  const entry = {
    id: def.id,
    baseKey: def.baseKey,
    name: oilItem.name,
    magical: !!def.magical,
    bonus: def.bonus ?? 0,
    dmg: def.dmg ?? null,
    dmgType: def.baseKey === "elemental" ? (LL_ELEMENTS.includes(choice) ? choice : "fire") : (def.dmgType ?? null),
    creature: def.baseKey === "slaying" ? (choice || SLAYING_CREATURES[0]) : (def.creature ?? null),
    dc: def.dc ?? null,
    slayDmg: def.slayDmg ?? null,
    critDmg: def.critDmg ?? 0,
    appliedAt: Date.now(),
    appliedWorldTime: game.time?.worldTime ?? null
  };
  next.push(entry);
  await targetItem.update({ [`flags.${MODULE_ID}.llOils`]: next });
  const extraLabel = entry.baseKey === "elemental"
    ? ` (${esc(loc(`Damage.${entry.dmgType}`))})`
    : (entry.baseKey === "slaying" && entry.creature ? ` (${esc(loc(`Creature.${entry.creature}`))})` : "");
  await ChatMessage.create?.({
    content: chatCard({
      img: oilItem.img,
      title: loc("Oil.AppliedTitle"),
      subtitle: `${targetItem.name}${extraLabel}`,
      body: `<p>${esc(loc("Oil.LLAppliedCard", { actor: actor.name, oil: oilItem.name, item: targetItem.name }))}</p><p class="aa-muted">${esc(game.i18n.lang === "es" ? def.esDesc : def.enDesc)}</p>`
    }),
    speaker: { alias: actor.name },
    flags: { [MODULE_ID]: { kind: "llFirearmOil" } }
  });
  return targetItem;
}


export async function expireOilsForActor(actor, { notify = true, forceLongRest = false } = {}) {
  if (!actor) return 0;
  let expired = 0;
  const items = actor.items?.contents ?? [...(actor.items ?? [])];
  for (const item of items) {
    const oil = item.flags?.[MODULE_ID]?.coatedOil;
    if (oil && (forceLongRest || !isOilActive(oil))) {
      const upd = unsetPath({}, `flags.${MODULE_ID}.coatedOil`);
      const f = item.flags?.[MODULE_ID] ?? {};
      const hasOtherMagic = f.enchant || f.arcane?.length || f.nybor?.length || f.brands?.length || f.runestone;
      if (oil.addedMgc && !hasOtherMagic) {
        const props = new Set(item.system?.properties ?? []);
        if (props.delete("mgc")) upd["system.properties"] = [...props];
      }
      await item.update(upd);
      await syncWeaponBane(item).catch(() => {});
      expired++;
      if (notify && globalThis.ChatMessage?.create) {
        await ChatMessage.create({
          speaker: ChatMessage.getSpeaker({ actor }),
          content: chatCard({
            icon: "fa-flask",
            title: loc("Oil.ExpiredTitle"),
            subtitle: item.name,
            body: `<p>${esc(loc("Oil.ExpiredBody", { oil: oil.name, item: item.name }))}</p>`
          }),
          flags: { [MODULE_ID]: { kind: "weaponOilExpired" } }
        });
      }
    }
    const rawLLOils = item.flags?.[MODULE_ID]?.llOils;
    if (Array.isArray(rawLLOils) && rawLLOils.length) {
      const activeLLOils = rawLLOils.filter(o => isLLOilActive(o, item));
      const expiredLLOils = rawLLOils.filter(o => !isLLOilActive(o, item));
      if (activeLLOils.length !== rawLLOils.length) {
        await item.update(activeLLOils.length ? { [`flags.${MODULE_ID}.llOils`]: activeLLOils } : unsetPath({}, `flags.${MODULE_ID}.llOils`));
        expired += expiredLLOils.length;
        if (notify && globalThis.ChatMessage?.create) {
          for (const eo of expiredLLOils) {
            await ChatMessage.create({
              speaker: ChatMessage.getSpeaker({ actor }),
              content: chatCard({
                icon: "fa-flask",
                title: loc("Oil.ExpiredTitle"),
                subtitle: item.name,
                body: `<p>${esc(loc("Oil.ExpiredBody", { oil: eo.name, item: item.name }))}</p>`
              }),
              flags: { [MODULE_ID]: { kind: "llFirearmOilExpired" } }
            });
          }
        }
      }
    }
  }
  return expired;
}

export function registerOils() {
  Hooks.on("dnd5e.postUseActivity", async (activity) => {
    const oilItem = activity?.item;
    const itemId = oilItem?.flags?.[MODULE_ID]?.id;
    if (itemId === "ll-gun-oil") {
      const actor = activity?.actor ?? oilItem.actor;
      const guns = llOilCandidates(actor);
      if (!guns.length) { ui.notifications?.warn?.(loc("Oil.NoFirearm")); return; }
      if (DialogV2?.prompt && guns.length > 1) {
        const opts = guns.map(i => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join("");
        await DialogV2.prompt({
          window: { title: loc("Guns.MaintainTitle") },
          content: `<p>${esc(loc("Guns.MaintainPrompt"))}</p><select name="target">${opts}</select>`,
          ok: { label: loc("Guns.MaintainBtn"), callback: async (_ev, btn) => {
            const chosen = guns.find(g => g.id === btn.form?.elements?.target?.value) ?? guns[0];
            await llMaintainWeapon(actor, chosen);
          } }
        });
      } else {
        await llMaintainWeapon(actor, guns[0]);
      }
      return;
    }
    const llDef = LL_OIL_BY_ID[itemId];
    if (llDef) {
      const actor = activity?.actor ?? oilItem.actor;
      if (!actor) return;
      const targets = llOilCandidates(actor);
      if (!targets.length) { ui.notifications?.warn?.(loc("Oil.NoFirearm")); return; }
      const opts = targets.map(i => `<option value="${esc(i.id)}">${esc(i.name)}${i.system?.equipped ? ` (${esc(loc("Forge.EquippedTag"))})` : ""}</option>`).join("");
      const choiceField = llDef.baseKey === "slaying"
        ? `<div class="form-group" style="margin-top:8px;"><label>${esc(loc("Oil.CreatureLabel"))}</label><select name="choice">${SLAYING_CREATURES.map(c => `<option value="${esc(c)}">${esc(loc(`Creature.${c}`))}</option>`).join("")}</select></div>`
        : llDef.baseKey === "elemental"
          ? `<div class="form-group" style="margin-top:8px;"><label>${esc(loc("Forge.ElemLabel"))}</label><select name="choice">${LL_ELEMENTS.map(e => `<option value="${esc(e)}">${esc(loc(`Damage.${e}`))}</option>`).join("")}</select></div>`
          : "";
      if (DialogV2?.prompt) {
        await DialogV2.prompt({
          window: { title: loc("Oil.SelectTitle") },
          content: `<p>${esc(loc("Oil.SelectPrompt", { oil: oilItem.name }))}</p><select name="target">${opts}</select>${choiceField}`,
          ok: {
            label: loc("Oil.ApplyBtn"),
            callback: async (_ev, btn) => {
              const chosen = targets.find(t => t.id === btn.form?.elements?.target?.value) ?? targets[0];
              const ch = btn.form?.elements?.choice?.value ?? null;
              await coatFirearmWithLLOil(actor, oilItem, chosen, ch);
            }
          }
        });
      } else {
        await coatFirearmWithLLOil(actor, oilItem, targets[0], null);
      }
      return;
    }
    const def = WEAPON_OIL_BY_ID[oilItem?.flags?.[MODULE_ID]?.id];
    if (!def) return;
    const actor = activity?.actor ?? oilItem.actor;
    if (!actor) return;
    const targets = oilCandidates(actor);
    if (!targets.length) {
      ui.notifications?.warn?.(loc("Oil.NoTarget"));
      return;
    }
    const opts = targets.map(i => `<option value="${esc(i.id)}">${esc(i.name)}${i.system?.equipped ? ` (${esc(loc("Forge.EquippedTag"))})` : ""}</option>`).join("");
    const creatureField = def.baseKey === "slaying"
      ? `<div class="form-group" style="margin-top:8px;"><label>${esc(loc("Oil.CreatureLabel"))}</label><select name="creature">${SLAYING_CREATURES.map(c => `<option value="${esc(c)}">${esc(loc(`Creature.${c}`))}</option>`).join("")}</select></div>`
      : "";
    const prepField = `<div class="form-group" style="margin-top:8px;"><label>${esc(loc("Oil.PrepLabel"))}</label><select name="prep"><option value="normal">${esc(loc("Oil.PrepNormal"))}</option><option value="condensed">${esc(loc("Oil.PrepCondensed"))}</option><option value="swarm">${esc(loc("Oil.PrepSwarm"))}</option><option value="whipping">${esc(loc("Oil.PrepWhipping"))}</option></select></div>`;
    if (DialogV2?.prompt) {
      await DialogV2.prompt({
        window: { title: loc("Oil.SelectTitle") },
        content: `<p>${esc(loc("Oil.SelectPrompt", { oil: oilItem.name }))}</p><select name="target">${opts}</select>${creatureField}${prepField}`,
        ok: {
          label: loc("Oil.ApplyBtn"),
          callback: async (_ev, btn) => {
            const id = btn.form?.elements?.target?.value;
            const cr = btn.form?.elements?.creature?.value ?? null;
            const prep = btn.form?.elements?.prep?.value ?? "normal";
            const chosen = targets.find(t => t.id === id) ?? targets[0];
            await coatWeaponWithOil(actor, oilItem, chosen, cr, prep);
          }
        }
      });
    } else {
      await coatWeaponWithOil(actor, oilItem, targets[0], SLAYING_CREATURES[0], "normal");
    }
  });

  Hooks.on("dnd5e.restCompleted", async (actor, result) => {
    await expireOilsForActor(actor, { notify: false, forceLongRest: Boolean(result?.longRest) });
  });

  Hooks.on("updateWorldTime", async () => {
    try {
      const isActiveGM = game.users?.activeGM ? game.users.activeGM.isSelf : game.user?.isGM;
      if (!isActiveGM) return;
      for (const actor of game.actors ?? []) {
        await expireOilsForActor(actor, { notify: true });
      }
    } catch (err) {
      console.error(`${MODULE_ID} | oils updateWorldTime`, err);
    }
  });
}
