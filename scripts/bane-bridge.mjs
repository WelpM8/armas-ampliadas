/**
 * Puente opcional con el módulo `bane-weapons-5e` (Midi-QOL DamageBonus).
 * Cuando `bane-weapons-5e` está activo, le entrega los bonos de daño por tipo de criatura de cada arma (aceites,
 * mejoras, runas, marcas, etc.) y evita duplicar esos dados en `engine/damage.mjs`.
 *
 * Desde Bane Weapons 1.1 (`BaneWeapons.linkBanes`) van todos los del arma, cada uno con su origen, sin tocar el que el
 * DJ haya puesto a mano. Con la 1.0, que solo guarda un bane por arma, va el primero, y ninguno si el DJ ya puso el suyo:
 * lo que no se entrega lo tira el motor de este módulo.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { hasProp, propValue } from "./registry.mjs";
import { asGM, register } from "./socket.mjs";
import { isOilActive } from "./engine/oils.mjs";
import { oilSeconds } from "./engine/coatings.mjs";

const BANE_ID = "bane-weapons-5e";
const VALID_FACES = new Set([4, 6, 8, 10, 12, 20]);

export function hasBaneWeapons() {
  return Boolean(
    game?.modules?.get?.(BANE_ID)?.active
    && game?.modules?.get?.("midi-qol")?.active
    && globalThis.BaneWeapons?.CreateBaneWeapon
  );
}

/** ¿Admite Bane Weapons los banes de otros módulos? (desde la 1.1) */
const canLink = () => typeof globalThis.BaneWeapons?.linkBanes === "function";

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

/** Lo primero de la lista (lo único que cabe en Bane Weapons 1.0), o `null`. */
export function baneSpecOf(item) {
  const spec = baneSpecsOf(item)[0];
  if (!spec) return null;
  delete spec.label;
  return spec;
}

/** Los tipos elegidos en varias mejoras iguales, sin repetir. */
const choicesOf = (list, key) => [...new Set((Array.isArray(list) ? list : []).filter(e => e.key === key && isValidCreature(e.choice)).map(e => String(e.choice).toLowerCase()))];

/** Todos los bonos contra tipos de criatura de un arma, con su origen (`source`) y su nombre (`label`). */
export function baneSpecsOf(item) {
  const out = [];
  if (!item || item.type !== "weapon") return out;
  const add = (label, spec) => out.push({ ...spec, label });
  const baseType = baseDamageType(item);
  const f = item.flags?.[MODULE_ID] ?? {};

  // 1. Aceite Monster Hunter activo con daño contra criatura
  const oil = f.coatedOil;
  if (oil && isOilActive(oil) && oil.dmg && oil.creature && isValidCreature(oil.creature)) {
    const d = parseDice(oil.dmg);
    if (d) {
      // Acaba cuando acaba el aceite (el condensado dura 10 minutos), no una hora después de sincronizarlo.
      const seconds = oilSeconds(oil);
      add(oil.name ?? "", {
        source: `oil:${oil.id ?? oil.baseKey}`,
        creatureTypes: [String(oil.creature).toLowerCase()],
        ...d,
        damageType: baseType,
        durationHours: seconds / 3600,
        ...(oil.appliedWorldTime != null ? { expiresAt: Number(oil.appliedWorldTime) + seconds } : {})
      });
    }
  }

  // 2. Mejoras de arma (Matadora, Vengativa, Bendita)
  if (hasProp(item, "aaSlaying")) {
    const types = [propValue(item, "aaSlaying")].flat().map(t => String(t ?? "").toLowerCase()).filter(isValidCreature);
    if (types.length) {
      const isDragonbane = (f.id ?? item.system?.identifier) === "dragonbane-crossbow" && types.includes("dragon");
      add(loc("Prop.aaSlaying"), { source: "prop:aaSlaying", creatureTypes: types, dieCount: 2, dieFaces: isDragonbane ? 10 : 6, damageType: isDragonbane ? "piercing" : baseType, durationHours: 0 });
    }
  }
  if (hasProp(item, "aaVengeful") && isValidCreature(f.vengefulCreature)) {
    const faces = { 1: 4, 2: 6, 3: 8, 4: 12 }[Number(propValue(item, "aaVengeful")) || 1] ?? 4;
    add(loc("Prop.aaVengeful"), { source: "prop:aaVengeful", creatureTypes: [String(f.vengefulCreature).toLowerCase()], dieCount: 1, dieFaces: faces, damageType: baseType, durationHours: 0 });
  }
  if (hasProp(item, "aaBlessedMod")) {
    add(loc("Prop.aaBlessedMod"), { source: "prop:aaBlessedMod", creatureTypes: ["fiend", "undead"], dieCount: 2, dieFaces: 10, damageType: "radiant", durationHours: 0 });
  }

  // 3. Piedras rúnicas y Runas FIMR
  const rk = f.runestone?.key;
  if (rk === "dragonbane") add(loc("Rune.Name.dragonbane"), { source: "rune:dragonbane", creatureTypes: ["dragon"], dieCount: 2, dieFaces: 6, damageType: baseType, durationHours: 0 });
  if (rk === "giantSlayer") add(loc("Rune.Name.giantSlayer"), { source: "rune:giantSlayer", creatureTypes: ["giant"], dieCount: 2, dieFaces: 6, damageType: baseType, durationHours: 0 });
  if (rk === "fimr:sanctified") add(loc("Rune.Name.fimr:sanctified"), { source: "rune:fimr:sanctified", creatureTypes: ["undead", "fiend"], dieCount: 1, dieFaces: 6, damageType: "radiant", durationHours: 0 });
  if (rk === "fimr:hatred" && isValidCreature(f.runestone?.choice)) {
    add(loc("Rune.Name.fimr:hatred"), { source: "rune:fimr:hatred", creatureTypes: [String(f.runestone.choice).toLowerCase()], dieCount: 1, dieFaces: 6, damageType: baseType, durationHours: 0 });
  }

  // 4. Encantamiento arcano Creature Slaying
  const arcSlay = choicesOf(f.arcane, "creatureSlaying");
  if (arcSlay.length) add(loc("Arcane.Name.creatureSlaying"), { source: "arcane:creatureSlaying", creatureTypes: arcSlay, dieCount: 3, dieFaces: 8, damageType: baseType, durationHours: 0 });

  // 5. Nybor (Foe Slayer + armas únicas)
  const nybFoe = Array.isArray(f.nybor) ? f.nybor.find(e => e.key === "foeSlayer" && isValidCreature(e.choice)) : null;
  if (nybFoe) {
    const isRare = nybFoe.tier === "rare" || f.nyborTier === "rare";
    add(loc("Nybor.Name.foeSlayer"), { source: "nybor:foeSlayer", creatureTypes: choicesOf(f.nybor, "foeSlayer"), dieCount: isRare ? 2 : 1, dieFaces: 6, damageType: baseType, durationHours: 0 });
  }
  const nybSacred = Array.isArray(f.nybor) ? f.nybor.find(e => e.key === "sacred") : null;
  if (nybSacred) {
    const isRare = nybSacred.tier === "rare" || f.nyborTier === "rare";
    add(loc("Nybor.Name.sacred"), { source: "nybor:sacred", creatureTypes: ["fiend", "undead"], dieCount: isRare ? 2 : 1, dieFaces: 6, damageType: "radiant", durationHours: 0 });
  }
  if (f.id === "nyb-godsend") add(item.name ?? "", { source: "item:nyb-godsend", creatureTypes: ["fiend"], dieCount: 1, dieFaces: 6, damageType: "piercing", durationHours: 0 });
  if (f.id === "nyb-sacred-mace") add(item.name ?? "", { source: "item:nyb-sacred-mace", creatureTypes: ["fiend", "undead"], dieCount: 1, dieFaces: 6, damageType: "radiant", durationHours: 0 });

  // 6. Marcas de arma (Slaying)
  const brandSlay = Array.isArray(f.brands) ? f.brands.find(b => b.key === "slaying" && isValidCreature(b.choice)) : null;
  if (brandSlay) {
    const dieFaces = brandSlay.level >= 15 ? 10 : brandSlay.level >= 9 ? 8 : 6;
    add(brandSlay.name ?? loc("Prop.aaSlaying"), { source: "brand:slaying", creatureTypes: [String(brandSlay.choice).toLowerCase()], dieCount: 1, dieFaces, damageType: baseType, durationHours: 0 });
  }

  // 7. Armas FIMR con daño contra tipo de criatura
  if (f.id === "fimr-beltines-kiss") {
    add(item.name ?? "", { source: "item:fimr-beltines-kiss", creatureTypes: ["undead"], dieCount: 2, dieFaces: 6, damageType: "radiant", durationHours: 0 });
  }

  // 8. Material Hierro frío (+1d4 contra Fey)
  if (hasProp(item, "aaColdIron")) {
    add(loc("Prop.aaColdIron"), { source: "material:aaColdIron", creatureTypes: ["fey"], dieCount: 1, dieFaces: 4, damageType: baseType, durationHours: 0 });
  }

  return out;
}

export function isBaneHandled(item, source) {
  if (!hasBaneWeapons() || !item || !source) return false;
  if (canLink()) return Boolean(globalThis.BaneWeapons.linkedBane?.(item, `${MODULE_ID}:${source}`));
  if (item.flags?.[MODULE_ID]?.baneSyncedSource !== source) return false;
  const raw = globalThis.BaneWeapons?.getBane?.(item);
  const bane = (raw && typeof raw.then !== "function" ? raw : null) ?? item.flags?.[BANE_ID]?.bane;
  if (!bane || !Array.isArray(bane.creatureTypes) || !bane.creatureTypes.length) return false;
  if (Number.isFinite(bane.expiresAt) && (globalThis.game?.time?.worldTime ?? 0) >= bane.expiresAt) return false;
  return true;
}

/** Entrega a Bane Weapons (1.1) todos los bonos del arma y retira los que ya no tenga. */
async function linkSpecs(item) {
  const specs = baneSpecsOf(item);
  // Lo que la versión anterior guardó en el sitio del DJ era nuestro: se quita de ahí.
  if (item.flags?.[MODULE_ID]?.baneSyncedSource) {
    if (item.flags?.[BANE_ID]?.bane) await globalThis.BaneWeapons.RemoveBaneWeapon(item.uuid, { silent: true });
    await item.unsetFlag?.(MODULE_ID, "baneSyncedSource");
  }
  const had = (item.flags?.[BANE_ID]?.linked ?? []).some(b => String(b?.source ?? "").startsWith(`${MODULE_ID}:`));
  if (!specs.length && !had) return false;
  const res = await globalThis.BaneWeapons.linkBanes(item, MODULE_ID, specs);
  if (!res?.ok) console.warn(`${MODULE_ID} | bane`, item.name, res?.error);
  return Boolean(res?.ok && specs.length);
}

async function syncWeaponBaneImpl({ itemUuid }) {
  if (!hasBaneWeapons() || !itemUuid || String(itemUuid).startsWith("Compendium.")) return false;
  const item = await fromUuid(itemUuid).catch(() => null);
  if (!item || item.type !== "weapon" || item.pack || item.compendium?.locked) return false;
  if (canLink()) return linkSpecs(item);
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

  // El bane lo puso el DJ a mano: no se pisa. El bono de Armería lo tira el motor (isBaneHandled da falso).
  if (curBane && !curSource) return false;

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
          if (item?.type === "weapon" && (baneSpecOf(item) || item.flags?.[MODULE_ID]?.baneSyncedSource)) {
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
