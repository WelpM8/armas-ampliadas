/**
 * Motor de aplicación automática de Venenos (*Basic Poison*, MrRhexx y *Materials of the Realms*).
 * Al usar un veneno de hoja/contacto/herida, permite recubrir un arma cortante o perforante o 3 municiones, muestra
 * el estado en el HUD y, al impactar (no al atacar), pide la salvación a la víctima con su botón y gasta un uso.
 */
import { chatCard } from "../chat-card.mjs";
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { GEAR } from "../data/gear.mjs";
import { unsetPath } from "./util.mjs";
import { coatTargets } from "./coatings.mjs";

const { DialogV2 } = globalThis.foundry?.applications?.api ?? {};

export const POISON_BY_ID = Object.freeze(
  Object.fromEntries(GEAR.filter(g => g.subtype === "poison").map(g => [g.id, g]))
);

export function isCoatablePoison(item) {
  if (!item || item.type !== "consumable") return false;
  if (item.system?.type?.value !== "poison") return false;
  const def = POISON_BY_ID[item.flags?.[MODULE_ID]?.id];
  // En un arma solo va el veneno de herida (lo dice cada ficha; `delivery` en los datos). Los de contacto, ingeridos o
  // inhalados se usan con su propia acción. Un veneno sin datos del módulo (el Basic Poison del SRD) se puede untar.
  if (Array.isArray(def?.delivery)) return def.delivery.includes("injury");
  if (def?.area || def?.use?.area) return false;
  return true;
}

/** Armas cortantes o perforantes y munición que quede (equipadas primero). */
export function poisonCandidates(actor) {
  return coatTargets(actor, { damageTypes: ["slashing", "piercing"] });
}

export function poisonSpecOf(poisonItem) {
  const id = poisonItem?.flags?.[MODULE_ID]?.id;
  const def = id ? POISON_BY_ID[id] : null;
  if (def) {
    const u = def.use ?? {};
    const firstDmg = Array.isArray(u.damage?.[0]) ? u.damage[0] : null;
    const rawDmg = def.damage ?? (firstDmg ? `${firstDmg[0]}d${firstDmg[1]}` : "");
    const dmgType = def.damageType ?? (firstDmg?.[2] || "poison");
    const status = (def.paralyze || u.paralyze) ? "paralyzed"
      : (def.unconscious || u.unconscious) ? "unconscious"
      : (def.blind || u.blind) ? "blinded"
      : (def.incapacitated || u.incapacitated) ? "incapacitated"
      : (def.restrain || u.restrain) ? "restrained"
      : (def.poison || u.poison) ? "poisoned"
      : null; // venenos que solo hacen daño (serpiente, guiverno, gusano púrpura…)
    return {
      id: def.id,
      dc: Number(def.dc ?? u.dc) || 10,
      ability: def.saveAbility ?? u.ability ?? "con",
      damage: rawDmg || "",
      damageType: dmgType || "poison",
      status
    };
  }
  const rawActs = poisonItem?.system?.activities;
  const acts = rawActs?.contents ?? (typeof rawActs?.values === "function" && rawActs?.constructor !== Object ? [...rawActs.values()] : Object.values(rawActs ?? {}));
  const saveAct = acts.find(a => a?.type === "save");
  const dmgPart = saveAct?.damage?.parts?.[0];
  const dmg = dmgPart?.number && dmgPart?.denomination ? `${dmgPart.number}d${dmgPart.denomination}` : "";
  return {
    id: id ?? poisonItem?.system?.identifier ?? poisonItem?.id,
    dc: Number(saveAct?.save?.dc?.formula) || 10,
    ability: saveAct?.save?.ability?.[0] ?? "con",
    damage: dmg,
    damageType: dmgPart?.types?.[0] ?? "poison",
    status: null
  };
}

export async function coatWeaponWithPoison(actor, poisonItem, targetItem) {
  if (!actor || !poisonItem || !targetItem) return null;
  const spec = poisonSpecOf(poisonItem);
  const hits = targetItem.type === "consumable" ? 3 : 1;
  const payload = {
    id: spec.id,
    name: poisonItem.name,
    dc: spec.dc,
    ability: spec.ability,
    damage: spec.damage,
    damageType: spec.damageType,
    status: spec.status,
    hitsRemaining: hits,
    appliedAt: Date.now(),
    appliedWorldTime: game.time?.worldTime ?? null
  };
  await targetItem.update({ [`flags.${MODULE_ID}.coatedPoison`]: payload });
  const dmgTxt = payload.damage ? ` · ${payload.damage} ${loc(`Damage.${payload.damageType}`)}` : "";
  await ChatMessage.create?.({
    content: chatCard({
      img: poisonItem.img,
      title: loc("Poison.AppliedTitle"),
      subtitle: `${targetItem.name} (×${hits})`,
      body: `<p>${esc(loc("Poison.AppliedCard", { actor: actor.name, poison: poisonItem.name, item: targetItem.name, hits }))}</p>`
        + `<p class="aa-muted">${esc(payload.ability.toUpperCase())} ${esc(loc("Poison.DC"))} ${esc(payload.dc)}${esc(dmgTxt)}</p>`
    }),
    speaker: { alias: actor.name },
    flags: { [MODULE_ID]: { kind: "weaponPoison" } }
  });
  return targetItem;
}

/** Veneno del arma o de su munición: { p, holder } o null. */
export function coatedPoisonOf(item, ammo) {
  for (const holder of [item, ammo]) {
    const p = holder?.flags?.[MODULE_ID]?.coatedPoison;
    if (p) return { p, holder };
  }
  return null;
}

/** Nombre del estado (en dnd5e 6 `conditionTypes.x` es un objeto con `name`; antes, `label` o el texto). */
const statusLabel = (s) => { const c = globalThis.CONFIG?.DND5E?.conditionTypes?.[s]; const k = typeof c === "string" ? c : (c?.name ?? c?.label); return k ? (game.i18n?.localize?.(k) ?? s) : s; };

/** Lo que le pasa a la víctima si falla: daño y estado, en texto. */
export function poisonEffectText(p) {
  return [p.damage ? `${p.damage} ${loc(`Damage.${p.damageType || "poison"}`)}` : "", p.status ? statusLabel(p.status) : ""].filter(Boolean).join(", ") || p.name;
}

/** Tarjeta de salvación para la víctima al impactar (la crea onDamageRolled), con el daño para tirarlo. Sin objetivo,
 * habla de «la criatura impactada» y el botón tira para el token seleccionado al pulsarlo. */
export function poisonSaveCard(item, ammo, tActor) {
  const c = coatedPoisonOf(item, ammo);
  if (!c) return null;
  const { p } = c;
  const who = tActor?.name ?? loc("Coat.HitCreature");
  const ab = loc(`Ability.${p.ability || "con"}`);
  const dmg = p.damage ? `<p>[[/damage ${p.damage} ${p.damageType || "poison"}]]</p>` : "";
  return {
    holder: c.holder,
    data: {
      speaker: { alias: who },
      content: chatCard({
        icon: "fa-solid fa-skull-crossbones",
        title: `${p.name} — ${c.holder.name}`,
        subtitle: who,
        body: `<p>${esc(loc("Coat.SaveCard", { target: who, ab, dc: p.dc, effect: poisonEffectText(p) }))}</p>${dmg}`,
        buttons: [{ action: "aa-poison-save", icon: "fa-solid fa-dice-d20", label: loc("Coat.SaveBtn", { ab, dc: p.dc }), data: { target: tActor?.uuid ?? "", ability: p.ability || "con", dc: p.dc, status: p.status || "", effect: poisonEffectText(p) } }]
      }),
      flags: { [MODULE_ID]: { kind: "poisonSave", target: tActor?.uuid ?? null } }
    }
  };
}

export async function consumePoisonHit(item) {
  const p = item?.flags?.[MODULE_ID]?.coatedPoison;
  if (!p) return null;
  const nextHits = (Number(p.hitsRemaining) || 1) - 1;
  if (nextHits <= 0) {
    await item.update(unsetPath({}, `flags.${MODULE_ID}.coatedPoison`));
    return null;
  }
  await item.update({ [`flags.${MODULE_ID}.coatedPoison.hitsRemaining`]: nextHits });
  return nextHits;
}

export async function cleanWeaponPoison(item) {
  if (!item?.flags?.[MODULE_ID]?.coatedPoison || !item?.update) return null;
  return item.update(unsetPath({}, `flags.${MODULE_ID}.coatedPoison`));
}

export function registerPoisons() {
  Hooks.on("dnd5e.postUseActivity", async (activity) => {
    try {
      const item = activity?.item;
      const actor = activity?.actor ?? item?.actor;
      if (!item || !actor) return;

      // 1. Si se usa un veneno aplicable en arma/munición
      if (isCoatablePoison(item)) {
        const targets = poisonCandidates(actor);
        if (!targets.length) {
          ui.notifications?.warn?.(loc("Poison.NoTarget"));
          return;
        }
        if (DialogV2?.prompt && targets.length > 1) {
          const opts = targets.map(t => `<option value="${esc(t.id)}">${esc(t.name)}${t.system?.equipped ? ` (${esc(loc("Forge.EquippedTag"))})` : ""}</option>`).join("");
          await DialogV2.prompt({
            window: { title: loc("Poison.SelectTitle") },
            content: `<p>${esc(loc("Poison.SelectPrompt", { poison: item.name }))}</p><select name="target">${opts}</select>`,
            ok: {
              label: loc("Poison.ApplyBtn"),
              callback: async (_ev, btn) => {
                const chosen = targets.find(t => t.id === btn.form?.elements?.target?.value) ?? targets[0];
                await coatWeaponWithPoison(actor, item, chosen);
              }
            }
          });
        } else {
          await coatWeaponWithPoison(actor, item, targets[0]);
        }
        return;
      }

      // El veneno se gasta y pide la salvación al impactar: lo hace onDamageRolled (damage.mjs) con poisonSaveCard.
    } catch (err) {
      console.error(`${MODULE_ID} | poisons postUseActivity`, err);
    }
  });

  Hooks.on("dnd5e.restCompleted", async (actor) => {
    const activeGM = game.users?.activeGM;
    const runHere = activeGM ? activeGM.isSelf : (game.user?.isGM || actor?.isOwner);
    if (!runHere) return;
    for (const item of actor?.items ?? []) {
      if (item.flags?.[MODULE_ID]?.coatedPoison) {
        await cleanWeaponPoison(item).catch(() => {});
      }
    }
  });
}
