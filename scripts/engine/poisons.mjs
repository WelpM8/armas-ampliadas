/**
 * Motor de aplicación automática de Venenos (*Basic Poison*, MrRhexx y *Materials of the Realms*).
 * Al usar un veneno de hoja/contacto/herida, permite recubrir un arma o 3 municiones,
 * muestra el estado en el HUD, recuerda la salvación al impactar y descuenta los usos restantes.
 */
import { chatCard } from "../chat-card.mjs";
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { GEAR } from "../data/gear.mjs";
import { unsetPath } from "./util.mjs";

const { DialogV2 } = globalThis.foundry?.applications?.api ?? {};

export const POISON_BY_ID = Object.freeze(
  Object.fromEntries(GEAR.filter(g => g.subtype === "poison").map(g => [g.id, g]))
);

export function isCoatablePoison(item) {
  if (!item || item.type !== "consumable") return false;
  if (item.system?.type?.value !== "poison") return false;
  const def = POISON_BY_ID[item.flags?.[MODULE_ID]?.id];
  // Los venenos puramente inhalados con área se resuelven con su plantilla al usarlos.
  if (def?.area || def?.use?.area) return false;
  return true;
}

export function poisonCandidates(actor) {
  const items = actor?.items?.contents ?? [...(actor?.items ?? [])];
  return items
    .filter(i => i?.type === "weapon" || (i?.type === "consumable" && i.system?.type?.value === "ammo" && (Number(i.system?.quantity) || 0) > 0))
    .sort((a, b) => (b.system?.equipped ? 1 : 0) - (a.system?.equipped ? 1 : 0));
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
      : "poisoned";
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
    status: "poisoned"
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
  Hooks.on("dnd5e.postUseActivity", async (activity, usageConfig) => {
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

      // 2. Si se ataca con un arma o munición envenenada, recordar salvación y descontar uso
      if (item.type === "weapon" && activity?.type === "attack") {
        const ammoId = usageConfig?.ammunition ?? activity?.ammunition ?? item.system?.ammunition?.id ?? null;
        const ammoSub = item.system?.ammunition?.type ?? null;
        const actorItems = actor?.items?.contents ?? [...(actor?.items ?? [])];
        const ammoItem = (ammoId && actor?.items?.get?.(ammoId))
          ?? (ammoSub ? actorItems.find(i => i.type === "consumable" && i.system?.type?.value === "ammo" && i.system?.type?.subtype === ammoSub && (Number(i.system?.quantity) || 0) > 0 && i.flags?.[MODULE_ID]?.coatedPoison) : null);
        for (const sourceItem of [item, ammoItem]) {
          const p = sourceItem?.flags?.[MODULE_ID]?.coatedPoison;
          if (!p) continue;
          const dmgTag = p.damage ? ` [[/damage ${p.damage} ${p.damageType}]]` : "";
          const statusTag = p.status ? ` · &Reference[condition=${esc(p.status)}]` : "";
          await ChatMessage.create?.({
            speaker: ChatMessage.getSpeaker({ actor }),
            content: chatCard({
              icon: "fa-skull-crossbones",
              title: `${p.name} — ${sourceItem.name}`,
              body: `<p>[[/save ${esc(p.ability)} ${esc(p.dc)}]]${dmgTag}${statusTag}</p>`
            })
          });
          await consumePoisonHit(sourceItem);
        }
      }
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
