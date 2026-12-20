/**
 * Motor y gestión de Marcas de Arma (*Weapon Brands*) + Lore de los Reinos Olvidados.
 * Apartado independiente de mejoras y encantamientos: usa `flags.armas-ampliadas.brands`.
 */
import { chatCard } from "./chat-card.mjs";
import { syncWeaponBane } from "./bane-bridge.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { BRAND_BY_KEY, BRAND_ELEMENTS, BRAND_MILESTONES, BRAND_TABLES, BRANDS } from "./data/brands.mjs";
import { generateWeaponLore } from "./data/fr-lore.mjs";
import { hasProp } from "./registry.mjs";
import { aeChange, unsetPath } from "./engine/util.mjs";
import { magicUpdate } from "./magic-sources.mjs";

const POLEARM_RE = /glaive|halberd|pike|quarterstaff|shortspear|spear|lance|trident|guja|alabarda|pica|bastón|baston|lanza|tridente/i;
const CROSSBOW_RE = /crossbow|ballesta/i;
const FIREARM_RE = /pistol|rifle|musket|shotgun|carbine|revolver|blunderbuss|arquebus|cannon|dragoon|pepperbox|firestick|pistola|mosquete|escopeta|carabina|revólver|trabuco|arcabuz|cañón|fusil/i;

export const isMeleeWeapon = (i) => i?.type === "weapon" && CONFIG.DND5E?.weaponTypeMap?.[i.system?.type?.value] !== "ranged";
export const isRangedWeapon = (i) => i?.type === "weapon" && CONFIG.DND5E?.weaponTypeMap?.[i.system?.type?.value] === "ranged";

export function brandsOf(item) {
  const arr = item?.flags?.[MODULE_ID]?.brands;
  if (!Array.isArray(arr)) return [];
  return [...arr].sort((a, b) => (a.level || 1) - (b.level || 1));
}

export function actorLevel(actor) {
  if (!actor) return 1;
  let lvl = Number(actor.system?.details?.level ?? actor.system?.details?.cr ?? 0);
  if ((!Number.isFinite(lvl) || lvl <= 0) && actor.items) {
    const items = actor.items.contents ?? [...actor.items];
    lvl = items.filter(i => i.type === "class").reduce((s, c) => s + (Number(c.system?.levels) || 0), 0);
  }
  return Number.isFinite(lvl) && lvl >= 1 ? lvl : 1;
}

export function activeBrands(item, actor) {
  const lvl = actorLevel(actor);
  return brandsOf(item).filter(b => (Number(b.level) || 1) <= lvl);
}

export function brandable(actor) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])]).filter(i => i?.type === "weapon" && !i.flags?.[MODULE_ID]?.enchanted && !(Array.isArray(i.flags?.[MODULE_ID]?.arcane) && i.flags[MODULE_ID].arcane.length));
}

export function brandEligible(item, key, milestone) {
  if (!item || item.type !== "weapon") return false;
  const def = BRAND_BY_KEY[key];
  if (!def) return false;
  if (!def.levels.includes(milestone)) return false;

  const melee = isMeleeWeapon(item);
  if (def.mode === "melee" && !melee) return false;
  if (def.mode === "ranged" && melee) return false;
  if (melee && def.meleeMin && milestone < def.meleeMin) return false;

  const nameId = `${item.name ?? ""} ${item.system?.type?.baseItem ?? ""} ${item.flags?.[MODULE_ID]?.id ?? ""}`;
  if (def.noPolearm && (hasProp(item, "aaPolearm") || POLEARM_RE.test(nameId))) return false;
  if (def.crossbowOrFirearm && !(CROSSBOW_RE.test(nameId) || FIREARM_RE.test(nameId) || hasProp(item, "aaBlackpowder") || hasProp(item, "fir"))) return false;

  if (def.dice) {
    const den = Number(item.system?.damage?.base?.denomination) || 0;
    if (!def.dice.includes(den)) return false;
  }

  const existing = brandsOf(item).filter(b => b.level !== milestone);
  if (def.requires && !existing.some(b => b.key === def.requires)) return false;
  if (!def.stackable && existing.some(b => b.key === key)) return false;
  return true;
}

export function eligibleBrands(item, milestone) {
  if (!item || item.type !== "weapon") return [];
  return BRANDS.filter(b => brandEligible(item, b.key, milestone));
}

export function rollBrandForMilestone(item, milestone) {
  if (!item || milestone === 1) return "magicalPlus1";
  const mode = isMeleeWeapon(item) ? "melee" : "ranged";
  const table = BRAND_TABLES[mode]?.[milestone];
  const elig = eligibleBrands(item, milestone);
  if (!elig.length) return null;
  if (table) {
    const [n, d] = table.die.split("d").map(Number);
    for (let t = 0; t < 20; t++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += 1 + Math.floor(Math.random() * d);
      const k = table.entries[sum];
      if (k && brandEligible(item, k, milestone)) return k;
    }
  }
  return elig[Math.floor(Math.random() * elig.length)].key;
}

function stripBlock(html, cls) {
  const re = new RegExp(`<div class="${cls}"[^>]*>[\\s\\S]*?<\\/div>|<blockquote class="${cls}"[^>]*>[\\s\\S]*?<\\/blockquote>`, "gi");
  return String(html ?? "").replace(re, "").trim();
}

export function buildDescriptionWithBrandsAndLore(baseHtml, brands, loreText) {
  let clean = stripBlock(stripBlock(baseHtml, "aa-brands-block"), "aa-lore");
  if (brands?.length) {
    const rows = brands.map(b => {
      const ch = b.choice ? ` (${loc(`Damage.${b.choice}`)})` : "";
      return `<li><strong>${esc(loc("Brand.Milestone", { level: b.level }))}: ${esc(loc(`Brand.Name.${b.key}`))}${esc(ch)}</strong> — ${esc(loc(`Brand.Desc.${b.key}`))}</li>`;
    }).join("");
    clean += `<div class="aa-brands-block"><h4><i class="fa-solid fa-fire-flame-curved"></i> ${esc(loc("Brand.SectionTitle"))}</h4><ul>${rows}</ul></div>`;
  }
  if (loreText) {
    clean += `<blockquote class="aa-lore"><strong>${esc(loc("Brand.LoreTitle"))}:</strong> ${esc(loreText)}</blockquote>`;
  }
  return clean;
}


/** Construye el parche de partes de daño en las actividades de ataque para todas las Marcas activas del arma. */
export function buildBrandPartsPatch(item, actor, list = null) {
  const prevMap = item?.flags?.[MODULE_ID]?.bakedParts ?? {};
  const nextBrandParts = {};

  // Las Marcas activas se aplican dinámicamente en damage.mjs según el nivel actual del actor;
  // aquí solo limpiamos partes heredadas en `bakedParts.brand_*` para evitar duplicados o marcas dormidas activas.

  const prevBrandKeys = Object.keys(prevMap).filter(k => k.startsWith("brand_"));
  const same = prevBrandKeys.length === Object.keys(nextBrandParts).length
    && prevBrandKeys.every(k => {
      const a = prevMap[k], b = nextBrandParts[k];
      return a && b && Number(a.number) === Number(b.number) && Number(a.denomination) === Number(b.denomination) && a.type === b.type;
    });
  if (same) return {};

  const patch = {};
  const rawActs = item?.system?.activities;
  const acts = rawActs ? (typeof rawActs[Symbol.iterator] === "function" ? [...rawActs] : Object.values(rawActs)) : [];
  for (const act of acts) {
    const aid = act?.id ?? act?._id;
    if (act?.type !== "attack" || !aid) continue;
    const rawParts = act.toObject ? (act.toObject().damage?.parts ?? []) : [...(act.damage?.parts ?? [])];
    const parts = rawParts.map(pt => ({ ...pt }));
    for (const pk of prevBrandKeys) {
      const prev = prevMap[pk];
      if (!prev) continue;
      const idx = parts.findIndex(pt =>
        Number(pt.number) === Number(prev.number)
        && Number(pt.denomination) === Number(prev.denomination)
        && (pt.types?.includes?.(prev.type) || pt.types?.has?.(prev.type))
      );
      if (idx >= 0) parts.splice(idx, 1);
    }
    for (const nextPart of Object.values(nextBrandParts)) {
      parts.push({
        number: Number(nextPart.number),
        denomination: Number(nextPart.denomination),
        bonus: "",
        types: [nextPart.type],
        custom: { enabled: false, formula: "" },
        scaling: { mode: "", number: null, formula: "" }
      });
    }
    patch[`system.activities.${aid}.damage.parts`] = parts;
  }
  for (const pk of prevBrandKeys) {
    if (!nextBrandParts[pk]) unsetPath(patch, `flags.${MODULE_ID}.bakedParts.${pk}`);
  }
  for (const [pk, val] of Object.entries(nextBrandParts)) {
    patch[`flags.${MODULE_ID}.bakedParts.${pk}`] = val;
  }
  return patch;
}

export async function applyBrand(actor, item, milestone, key, choice = null) {
  if (!item || item.type !== "weapon") throw new Error(loc("Brand.Err.notWeapon"));
  if (item.flags?.[MODULE_ID]?.enchanted || (Array.isArray(item.flags?.[MODULE_ID]?.arcane) && item.flags[MODULE_ID].arcane.length)) throw new Error(loc("Brand.Err.enchanted"));
  if (!BRAND_MILESTONES.includes(milestone)) throw new Error(loc("Brand.Err.badMilestone"));
  if (!brandEligible(item, key, milestone)) throw new Error(loc("Brand.Err.ineligible"));

  const def = BRAND_BY_KEY[key];
  const resolvedChoice = def.choice === "element"
    ? (BRAND_ELEMENTS.includes(choice) ? choice : BRAND_ELEMENTS[2])
    : null;

  let list = brandsOf(item).filter(b => b.level !== milestone);
  if (milestone !== 1 && !list.some(b => b.level === 1)) {
    list.push({ key: "magicalPlus1", level: 1 });
  }
  list.push({ key, level: milestone, ...(resolvedChoice ? { choice: resolvedChoice } : {}) });
  list.sort((a, b) => a.level - b.level);

  const props = new Set(item.system?.properties ?? []);
  // Cómo era el arma antes de la primera marca, para dejarla igual al quitarlas todas.
  const brandsOrig = item.flags?.[MODULE_ID]?.brandsOrig ?? {
    hadThr: props.has("thr"), hadRet: props.has("ret"), hadRch: props.has("rch"),
    range: { value: item.system?.range?.value ?? null, long: item.system?.range?.long ?? null, units: item.system?.range?.units ?? null, reach: item.system?.range?.reach ?? null }
  };
  if (list.some(b => b.key === "thrown")) props.add("thr");
  if (list.some(b => b.key === "returning")) props.add("ret");
  if (list.some(b => b.key === "forceReach")) props.add("rch");

  const lore = item.flags?.[MODULE_ID]?.lore || generateWeaponLore(item, list, game.i18n?.lang ?? "es");
  const desc = buildDescriptionWithBrandsAndLore(item.system?.description?.value, list, lore);

  const update = {
    [`flags.${MODULE_ID}.brands`]: list,
    [`flags.${MODULE_ID}.brandsOrig`]: brandsOrig,
    [`flags.${MODULE_ID}.lore`]: lore,
    "system.properties": [...props],
    "system.description.value": desc,
    ...buildBrandPartsPatch(item, actor, list)
  };
  if (key === "thrown" && !item.system?.range?.value) {
    update["system.range.value"] = 20;
    update["system.range.long"] = 30;
    update["system.range.units"] = "ft";
  }
  if (key === "forceReach") {
    update["system.range.reach"] = (Number(item.system?.range?.reach) || 5) + 5;
  }
  magicUpdate(item, update, { add: true });

  await item.update(update);

  // Active Effects para Sagrada (radiante) e Impía (necrótico)
  if ((key === "holy" || key === "unholy") && item.createEmbeddedDocuments) {
    const oldEff = item.effects?.find?.(e => e.flags?.[MODULE_ID]?.brandKey === key);
    if (!oldEff) {
      const dmgType = key === "holy" ? "radiant" : "necrotic";
      await item.createEmbeddedDocuments("ActiveEffect", [{
        name: `${loc(`Brand.Name.${key}`)} (${loc("Brand.Milestone", { level: milestone })})`,
        img: item.img, transfer: true, disabled: actor ? actorLevel(actor) < milestone : false,
        changes: [aeChange("system.traits.dr.value", "add", dmgType)],
        flags: { [MODULE_ID]: { brandKey: key, brandLevel: milestone } }
      }]);
    }
  }

  const chLabel = resolvedChoice ? ` (${loc(`Damage.${resolvedChoice}`)})` : "";
  await ChatMessage.create({
    content: chatCard({
      img: item.img,
      title: loc("Brand.CardTitle"),
      subtitle: item.name,
      body: `<p>${esc(loc("Brand.CardBody", { name: actor?.name ?? item.name, item: item.name, brand: `${loc(`Brand.Name.${key}`)}${chLabel}`, level: milestone }))}</p><p class="aa-muted">${esc(loc(`Brand.Desc.${key}`))}</p>`
    }),
    speaker: { alias: actor?.name ?? item.name },
    flags: { [MODULE_ID]: { kind: "brand" } }
  });

  await syncWeaponBane(item).catch(() => {});
  return item;
}

export async function removeBrand(item, milestone) {
  if (!item) return null;
  const removed = brandsOf(item).find(b => b.level === milestone);
  const list = brandsOf(item).filter(b => b.level !== milestone);
  const lore = item.flags?.[MODULE_ID]?.lore ?? "";
  const desc = buildDescriptionWithBrandsAndLore(item.system?.description?.value, list, lore);

  const update = {
    [`flags.${MODULE_ID}.brands`]: list,
    "system.description.value": desc,
    ...buildBrandPartsPatch(item, item.parent ?? null, list)
  };
  // Lo que añadieron las marcas se va con la última (si el arma no lo tenía de antes).
  const orig = item.flags?.[MODULE_ID]?.brandsOrig;
  if (orig) {
    const props = new Set(item.system?.properties ?? []);
    if (!orig.hadThr && !list.some(b => b.key === "thrown")) props.delete("thr");
    if (!orig.hadRet && !list.some(b => b.key === "returning")) props.delete("ret");
    if (!orig.hadRch && !list.some(b => b.key === "forceReach")) props.delete("rch");
    update["system.properties"] = [...props];
    if (removed?.key === "thrown") { update["system.range.value"] = orig.range?.value ?? null; update["system.range.long"] = orig.range?.long ?? null; update["system.range.units"] = orig.range?.units ?? update["system.range.units"]; }
    if (removed?.key === "forceReach") update["system.range.reach"] = orig.range?.reach ?? null;
    if (!list.length) unsetPath(update, `flags.${MODULE_ID}.brandsOrig`);
  }
  if (!list.length) magicUpdate(item, update, { remove: ["brands"] });
  await item.update(update);

  if (removed && (removed.key === "holy" || removed.key === "unholy")) {
    const eff = item.effects?.find?.(e => e.flags?.[MODULE_ID]?.brandKey === removed.key);
    if (eff?.delete) await eff.delete();
  }
  await syncWeaponBane(item).catch(() => {});
  return item;
}

export async function inscribeLore(item, customText = null) {
  if (!item) return null;
  const brands = brandsOf(item);
  const lore = customText ? String(customText).trim() : generateWeaponLore(item, brands, game.i18n?.lang ?? "es");
  const desc = buildDescriptionWithBrandsAndLore(item.system?.description?.value, brands, lore);
  await item.update({
    [`flags.${MODULE_ID}.lore`]: lore,
    "system.description.value": desc
  });
  return item;
}

export async function syncBrandEffects(actor) {
  if (!actor?.items) return;
  const lvl = actorLevel(actor);
  for (const item of (actor.items.contents ?? [...actor.items])) {
    const brands = brandsOf(item);
    if (!brands.length) continue;
    const partPatch = buildBrandPartsPatch(item, actor, brands);
    if (Object.keys(partPatch).length && item.update) {
      await item.update(partPatch).catch(() => {});
    }
    for (const eff of (item.effects?.contents ?? [...(item.effects ?? [])])) {
      const bKey = eff.flags?.[MODULE_ID]?.brandKey;
      const bLvl = Number(eff.flags?.[MODULE_ID]?.brandLevel);
      if (!bKey || !bLvl) continue;
      const shouldDisable = lvl < bLvl;
      if (Boolean(eff.disabled) !== shouldDisable) {
        await eff.update({ disabled: shouldDisable }).catch(() => {});
      }
    }
  }
}

export async function syncAllBrandEffects() {
  for (const actor of (game?.actors?.contents ?? game?.actors ?? [])) {
    if (actor?.isOwner) await syncBrandEffects(actor);
  }
}

export function registerBrands() {
  Hooks.once("ready", () => { syncAllBrandEffects().catch(() => {}); });
  Hooks.on("updateActor", (actor, diff) => {
    if (!actor?.isOwner) return;
    if (diff?.system?.details?.level !== undefined || diff?.system?.details?.cr !== undefined) {
      syncBrandEffects(actor);
    }
  });
  Hooks.on("createItem", (item) => {
    const actor = item?.parent;
    if (actor?.isOwner && brandsOf(item).length) syncBrandEffects(actor);
  });
  Hooks.on("updateItem", (item, diff) => {
    const actor = item?.parent;
    if (item?.type === "class" && actor?.isOwner && diff?.system?.levels !== undefined) {
      syncBrandEffects(actor);
    }
  });
}
