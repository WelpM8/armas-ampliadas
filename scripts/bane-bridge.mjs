/**
 * Puente opcional con el módulo `bane-weapons-5e` (Midi-QOL DamageBonus).
 * Cuando `bane-weapons-5e` está activo, sincroniza automáticamente sus flags sobre
 * armas con bonos de daño por tipo de criatura (aceites, mejoras, runas, marcas, etc.)
 * y evita duplicar esos dados en `engine/damage.mjs`.
 */
import { MODULE_ID } from "./constants.mjs";
import { hasProp, propValue } from "./registry.mjs";
import { asGM, register } from "./socket.mjs";
import { isOilActive } from "./engine/oils.mjs";

const BANE_ID = "bane-weapons-5e";
const VALID_FACES = new Set([4, 6, 8, 10, 12, 20]);

export function hasBaneWeapons() {
  return Boolean(
    game?.modules?.get?.(BANE_ID)?.active
    && game?.modules?.get?.("midi-qol")?.active
    && globalThis.BaneWeapons?.CreateBaneWeapon
  );
}

function baseDamageType(item) {
  const types = item?.system?.damage?.base?.types;
  if (types instanceof Set) return [...types][0] || "slashing";
  if (Array.isArray(types)) return types[0] || "slashing";
  return "slashing";
}

function parseDice(formula) {
  const m = /^(\d+)d(\d+)$/i.exec(String(formula ?? "").trim());
  if (!m) return null;
  const dieCount = Number(m[1]), dieFaces = Number(m[2]);
  if (!Number.isInteger(dieCount) || dieCount < 1 || !VALID_FACES.has(dieFaces)) return null;
  return { dieCount, dieFaces };
}

function isValidCreature(type) {
  const k = String(type ?? "").trim().toLowerCase();
  if (!k) return false;
  const known = globalThis.CONFIG?.DND5E?.creatureTypes;
  return known ? (k in known) : true;
}

/**
 * Devuelve la especificación prioritaria para `bane-weapons-5e` de un arma, o `null`.
 */
export function baneSpecOf(item) {
  if (!item || item.type !== "weapon") return null;
  const baseType = baseDamageType(item);
  const f = item.flags?.[MODULE_ID] ?? {};

  // 1. Aceite Monster Hunter activo con daño contra criatura
  const oil = f.coatedOil;
  if (oil && isOilActive(oil) && oil.dmg && oil.creature && isValidCreature(oil.creature)) {
    const d = parseDice(oil.dmg);
    if (d) {
      return {
        source: `oil:${oil.id ?? oil.baseKey}`,
        creatureTypes: [String(oil.creature).toLowerCase()],
        ...d,
        damageType: baseType,
        durationHours: oil.prep === "condensed" ? 0.25 : 1
      };
    }
  }

  // 2. Mejoras de arma (Matadora, Vengativa, Bendita)
  if (hasProp(item, "aaSlaying")) {
    const types = [propValue(item, "aaSlaying")].flat().map(t => String(t ?? "").toLowerCase()).filter(isValidCreature);
    if (types.length) {
      const isDragonbane = (f.id ?? item.system?.identifier) === "dragonbane-crossbow" && types.includes("dragon");
      return { source: "prop:aaSlaying", creatureTypes: types, dieCount: 2, dieFaces: isDragonbane ? 10 : 6, damageType: isDragonbane ? "piercing" : baseType, durationHours: 0 };
    }
  }
  if (hasProp(item, "aaVengeful") && isValidCreature(f.vengefulCreature)) {
    const faces = { 1: 4, 2: 6, 3: 8, 4: 12 }[Number(propValue(item, "aaVengeful")) || 1] ?? 4;
    return { source: "prop:aaVengeful", creatureTypes: [String(f.vengefulCreature).toLowerCase()], dieCount: 1, dieFaces: faces, damageType: baseType, durationHours: 0 };
  }
  if (hasProp(item, "aaBlessedMod")) {
    return { source: "prop:aaBlessedMod", creatureTypes: ["fiend", "undead"], dieCount: 2, dieFaces: 10, damageType: "radiant", durationHours: 0 };
  }

  // 3. Piedras rúnicas y Runas FIMR
  const rk = f.runestone?.key;
  if (rk === "dragonbane") return { source: "rune:dragonbane", creatureTypes: ["dragon"], dieCount: 2, dieFaces: 6, damageType: baseType, durationHours: 0 };
  if (rk === "giantSlayer") return { source: "rune:giantSlayer", creatureTypes: ["giant"], dieCount: 2, dieFaces: 6, damageType: baseType, durationHours: 0 };
  if (rk === "fimr:sanctified") return { source: "rune:fimr:sanctified", creatureTypes: ["undead", "fiend"], dieCount: 1, dieFaces: 6, damageType: "radiant", durationHours: 0 };
  if (rk === "fimr:hatred" && isValidCreature(f.runestone?.choice)) {
    return { source: "rune:fimr:hatred", creatureTypes: [String(f.runestone.choice).toLowerCase()], dieCount: 1, dieFaces: 6, damageType: baseType, durationHours: 0 };
  }

  // 4. Encantamiento arcano Creature Slaying
  const arcSlay = Array.isArray(f.arcane) ? f.arcane.find(e => e.key === "creatureSlaying" && isValidCreature(e.choice)) : null;
  if (arcSlay) {
    return { source: "arcane:creatureSlaying", creatureTypes: [String(arcSlay.choice).toLowerCase()], dieCount: 3, dieFaces: 8, damageType: baseType, durationHours: 0 };
  }

  // 5. Nybor (Foe Slayer + armas únicas)
  const nybFoe = Array.isArray(f.nybor) ? f.nybor.find(e => e.key === "foeSlayer" && isValidCreature(e.choice)) : null;
  if (nybFoe) {
    const isRare = nybFoe.tier === "rare" || f.nyborTier === "rare";
    return { source: "nybor:foeSlayer", creatureTypes: [String(nybFoe.choice).toLowerCase()], dieCount: isRare ? 2 : 1, dieFaces: 6, damageType: baseType, durationHours: 0 };
  }
  const nybSacred = Array.isArray(f.nybor) ? f.nybor.find(e => e.key === "sacred") : null;
  if (nybSacred) {
    const isRare = nybSacred.tier === "rare" || f.nyborTier === "rare";
    return { source: "nybor:sacred", creatureTypes: ["fiend", "undead"], dieCount: isRare ? 2 : 1, dieFaces: 6, damageType: "radiant", durationHours: 0 };
  }
  if (f.id === "nyb-godsend") return { source: "item:nyb-godsend", creatureTypes: ["fiend"], dieCount: 1, dieFaces: 6, damageType: "piercing", durationHours: 0 };
  if (f.id === "nyb-sacred-mace") return { source: "item:nyb-sacred-mace", creatureTypes: ["fiend", "undead"], dieCount: 1, dieFaces: 6, damageType: "radiant", durationHours: 0 };

  // 6. Marcas de arma (Slaying)
  const brandSlay = Array.isArray(f.brands) ? f.brands.find(b => b.key === "slaying" && isValidCreature(b.choice)) : null;
  if (brandSlay) {
    const dieFaces = brandSlay.level >= 15 ? 10 : brandSlay.level >= 9 ? 8 : 6;
    return { source: "brand:slaying", creatureTypes: [String(brandSlay.choice).toLowerCase()], dieCount: 1, dieFaces, damageType: baseType, durationHours: 0 };
  }

  // 7. Armas FIMR con daño contra tipo de criatura
  if (f.id === "fimr-beltines-kiss") {
    return { source: "item:fimr-beltines-kiss", creatureTypes: ["undead"], dieCount: 2, dieFaces: 6, damageType: "radiant", durationHours: 0 };
  }

  // 8. Material Hierro frío (+1d4 contra Fey)
  if (hasProp(item, "aaColdIron")) {
    return { source: "material:aaColdIron", creatureTypes: ["fey"], dieCount: 1, dieFaces: 4, damageType: baseType, durationHours: 0 };
  }

  return null;
}

export function isBaneHandled(item, source) {
  if (!hasBaneWeapons() || !item || !source) return false;
  if (item.flags?.[MODULE_ID]?.baneSyncedSource !== source) return false;
  const raw = globalThis.BaneWeapons?.getBane?.(item);
  const bane = (raw && typeof raw.then !== "function" ? raw : null) ?? item.flags?.[BANE_ID]?.bane;
  if (!bane || !Array.isArray(bane.creatureTypes) || !bane.creatureTypes.length) return false;
  if (Number.isFinite(bane.expiresAt) && (globalThis.game?.time?.worldTime ?? 0) >= bane.expiresAt) return false;
  return true;
}

async function syncWeaponBaneImpl({ itemUuid }) {
  if (!hasBaneWeapons() || !itemUuid || String(itemUuid).startsWith("Compendium.")) return false;
  const item = await fromUuid(itemUuid).catch(() => null);
  if (!item || item.type !== "weapon" || item.pack || item.compendium?.locked) return false;
  const spec = baneSpecOf(item);
  const curSource = item.flags?.[MODULE_ID]?.baneSyncedSource ?? null;
  const curBane = item.flags?.[BANE_ID]?.bane ?? null;

  if (!spec) {
    if (curSource && curBane) {
      await globalThis.BaneWeapons.RemoveBaneWeapon(item.uuid);
      await item.unsetFlag?.(MODULE_ID, "baneSyncedSource");
    }
    return false;
  }

  const same = curSource === spec.source && curBane
    && curBane.dieCount === spec.dieCount
    && curBane.dieFaces === spec.dieFaces
    && curBane.damageType === spec.damageType
    && JSON.stringify([...(curBane.creatureTypes ?? [])].sort()) === JSON.stringify([...spec.creatureTypes].sort());

  if (same) return true;

  const res = await globalThis.BaneWeapons.CreateBaneWeapon(
    item.uuid,
    spec.creatureTypes,
    spec.dieFaces,
    spec.dieCount,
    spec.damageType,
    spec.durationHours
  );
  if (res?.ok) {
    await item.setFlag?.(MODULE_ID, "baneSyncedSource", spec.source);
    return true;
  }
  return false;
}

export async function syncWeaponBane(item) {
  if (!hasBaneWeapons() || !item?.uuid || item.type !== "weapon" || item.pack || item.compendium?.locked || String(item.uuid).startsWith("Compendium.")) return false;
  if (game?.user?.isGM) return syncWeaponBaneImpl({ itemUuid: item.uuid });
  return asGM("syncWeaponBane", { itemUuid: item.uuid });
}

export function registerBaneBridge() {
  register("syncWeaponBane", syncWeaponBaneImpl);
  if (hasBaneWeapons() && game?.user?.isGM) {
    Promise.resolve().then(async () => {
      for (const actor of game.actors ?? []) {
        for (const item of actor.items ?? []) {
          if (item?.type === "weapon" && baneSpecOf(item)) {
            await syncWeaponBane(item).catch(() => {});
          }
        }
      }
    }).catch(() => {});
  }
  Hooks.on("createItem", (item) => {
    if (hasBaneWeapons() && item?.type === "weapon" && !item.pack && !item.compendium?.locked && !String(item?.uuid ?? "").startsWith("Compendium.") && game?.user?.isGM && baneSpecOf(item)) {
      syncWeaponBane(item).catch(err => console.warn(`${MODULE_ID} | bane sync`, err));
    }
  });
  Hooks.on("updateItem", (item, changed) => {
    if (!hasBaneWeapons() || item?.type !== "weapon" || item.pack || item.compendium?.locked || String(item?.uuid ?? "").startsWith("Compendium.") || !game?.user?.isGM) return;
    if (changed?.flags?.[MODULE_ID] !== undefined || changed?.system?.properties !== undefined) {
      syncWeaponBane(item).catch(err => console.warn(`${MODULE_ID} | bane sync`, err));
    }
  });
}
