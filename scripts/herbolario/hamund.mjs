import { AMETHYST_FLORA_BY_ID, AMETHYST_FLORA_HERBS, adFloraItemData } from "./data/amethyst-dragon-flora.mjs";
import { MP_ING_BY_ID, mpIngredientItemData } from "./data/medica-plantarum.mjs";
/**
 * Motor de herbolaria de Hamund's Herbalism Handbook en Herbolario y Alquimia:
 * forrajeo por bioma, recolección dirigida (Picking CD 25), uso, toxicidad opcional,
 * elaboración de tinturas y reparto en alijos/botín.
 */
import { HT, L, herbName, rarityLabel } from "./i18n.mjs";
export { herbName };
import { MODULE_ID } from "./constants.mjs";
import { aeChange } from "./compat.mjs";
import { HAMUND_HERBS, HAMUND_TABLES, HERBS_BY_ID, HERB_BIOMES, herbItemData, isAimedHerb, zoneToHerbBiomes } from "./data/hamund-herbs.mjs";
import { HERB_EFFECT_SPECS, buildHerbEffectData, isVictimEffect } from "./data/hamund-effects.mjs";
import { isHerbCoating } from "./data/herb-coatings.mjs";
import { HAMUND_DESCRIPTIONS } from "./data/hamund-descriptions.mjs";
import { AD_HERB_ITEMS } from "./data/amethyst-dragon-herbalism.mjs";
import { adReliefEffect } from "./data/amethyst-dragon-uses.mjs";
import { HERBAL_MEDICINE_ITEMS, HM_BY_ID, hmCoreExtraDocs, hmItemData } from "./data/herbal-medicine.mjs";
import { getDCMod, getRules, getToxicityBaseDC } from "./settings.mjs";
import { getSetting } from "./settings.mjs";
import { currentZone } from "./zones.mjs";
import { rollMode } from "../roll-modes.mjs";
import { payGold, purseCp } from "../money.mjs";
import { card, postCard } from "./chat.mjs";

export const hamundActive = (rules = null) => { try { return (rules ?? getRules())?.extras?.hamundHerbs !== false; } catch { return true; } };

/** Evalúa una fórmula sencilla de dados (`1d4`, `1d8+4`, `2d6`, `4`) sin depender de Foundry. */
export function evalDiceFormula(formula, { max = false, rand = Math.random } = {}) {
  if (formula == null) return 1;
  if (typeof formula === "number") return Math.max(1, Math.floor(formula));
  const m = String(formula).trim().match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
  if (!m) return Math.max(1, Number(formula) || 1);
  const count = Number(m[1]), sides = Number(m[2]), mod = m[3] ? (m[3] === "-" ? -Number(m[4]) : Number(m[4])) : 0;
  let total = 0;
  for (let i = 0; i < count; i++) total += max ? sides : (Math.floor(rand() * sides) + 1);
  return Math.max(1, total + mod);
}

/** Tira una hierba común o rara del bioma indicado (mantiene 2d8 clásico en tablas de 15 raras y reparto uniforme en tablas ampliadas). */
export function rollBiomeHerb(biome = "forest", rarity = "common", rand = Math.random) {
  const b = HAMUND_TABLES[biome] ? biome : "forest";
  const table = HAMUND_TABLES[b];
  const adPool = AMETHYST_FLORA_HERBS.filter(h => h.env === b && h.rarity === (rarity === "rare" ? "rare" : "common"));
  const baseList = rarity === "rare" ? table.rare : table.common;
  const combined = [...baseList.map(id => HERBS_BY_ID[id]).filter(Boolean), ...adPool];
  if (!combined.length) return null;
  if (rarity === "rare" && combined.length === 15) {
    const idx = Math.max(0, Math.min(14, (Math.floor(rand() * 8) + 1) + (Math.floor(rand() * 8) + 1) - 2));
    return combined[idx] ?? null;
  }
  return combined[Math.floor(rand() * combined.length)] ?? null;
}

/**
 * Tabla de forrajeo de Hamund (cap. 2):
 *  - 16–20: 1 hierba común del bioma
 *  - 21+:   1 hierba común + 1 hierba rara del bioma
 */
export function herbsFromForage(total, biome = "forest", rand = Math.random) {
  if (total < 16) return [];
  const out = [rollBiomeHerb(biome, "common", rand)].filter(Boolean);
  if (total >= 21) {
    const rare = rollBiomeHerb(biome, "rare", rand);
    if (rare) out.push(rare);
  }
  return out;
}

/** Elige una hierba aleatoria para un alijo o botín según la zona actual (o bosque por defecto). */
export function pickHerbForLoot({ zone = currentZone()?.zone ?? "jungle", rarity = "common", rand = Math.random } = {}) {
  const biomes = zoneToHerbBiomes(zone);
  const biome = biomes[Math.floor(rand() * biomes.length)] ?? "forest";
  return rollBiomeHerb(biome, rarity, rand);
}

/** Hierba de cualquiera de los dos libros (Hamund o la flora de Amethyst Dragon). */
export const herbSpec = (id) => HERBS_BY_ID[id] ?? AMETHYST_FLORA_BY_ID[id] ?? null;
/** Nombre en el idioma de Foundry de lo que se usó (los datos guardan el español en `name` y el inglés en `en` o `enName`). */
const nameOf = (spec) => herbName(spec?.enName ? { name: spec.name, en: spec.enName } : spec);

// Solo dotes, rasgos y trasfondos: unos «Útiles de herbolario» en la mochila no son un rasgo.
const hasFeature = (actor, re) => (actor?.items ?? []).some(i => (["feat", "background"].includes(i.type) && re.test(i.name ?? "")) || re.test(i.flags?.[MODULE_ID]?.hamundExtra ?? ""));
export const hasRipePickings = (actor) => hasFeature(actor, /ripe ?pickings|recolección madura|herbolario|herbalist/i);
export const hasNaturesBounty = (actor) => hasFeature(actor, /nature'?s bounty|generosidad de la naturaleza|naturesBounty/i);
export const hasTinctureMaster = (actor) => hasFeature(actor, /tincture master|maestría en tinturas|tinctureMaster/i);

export const HERB_IDENTIFY_DC = Object.freeze({ common: 10, uncommon: 13, rare: 16, veryRare: 19, legendary: 21 });

/** ¿Es algo del Herbolario que se puede identificar? (hierba, planta medicinal, ingrediente o hierbas a granel). */
export const herbKind = (item) => {
  const f = item?.flags?.[MODULE_ID] ?? {};
  if (f.hamundHerb) return { key: "hamundHerb", id: f.hamundHerb };
  if (f.mpIngredient) return { key: "mpIngredient", id: f.mpIngredient };
  if (f.herbalMed) return { key: "herbalMed", id: f.herbalMed };
  return f.herbalMedExtra === "medicinalHerbs" ? { key: "herbalMedExtra", id: "medicinalHerbs" } : null;
};
/** Lo que lleva sin identificar (lo cuentan el HUD y el Herbolario). */
export const unidentifiedHerbs = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])]).filter(i => herbKind(i) && !isHerbIdentified(i) && (Number(i.system?.quantity ?? 1) || 0) > 0);
const chargesOf = (item) => Number(item?.system?.uses?.max) || 1;

/** Suma a un montón igual aún sin identificar (sin cargas), para no gastar un intento por cada hoja. Null si no hay. */
export async function stackUnidentified(actor, key, id, qty) {
  const same = unidentifiedHerbs(actor).find(i => i.flags[MODULE_ID][key] === id && !i.flags[MODULE_ID].tincture && chargesOf(i) <= 1);
  if (!same) return null;
  await same.update({ "system.quantity": (Number(same.system?.quantity ?? 1) || 0) + qty });
  return same;
}

export const isHerbIdentified = (item) => !(item?.flags?.[MODULE_ID]?.identified === false || item?.system?.identified === false);

export function herbIdentifyDC(herbId, item = null) {
  const spec = HERBS_BY_ID[herbId] ?? AMETHYST_FLORA_BY_ID[herbId] ?? HM_BY_ID[herbId];
  const rarity = item?.flags?.[MODULE_ID]?.rarity ?? spec?.rarity ?? "common";
  const base = HERB_IDENTIFY_DC[rarity] ?? 10;
  return base + getDCMod();
}

export function herbIdentifyBudget(actor) {
  if (!actor) return 0;
  const v = actor.getFlag?.(MODULE_ID, "herbIdentifyBudget");
  return v == null ? 3 : Math.max(0, Number(v) || 0);
}

export async function resetHerbIdentifyBudget(actor, restKind = "short") {
  if (!actor?.setFlag) return 0;
  // Cualquier descanso dura al menos la hora que dura el veneno de las hierbas, aunque la mesa no mueva el reloj.
  const poison = [...(actor.effects ?? [])].filter(e => e.flags?.[MODULE_ID]?.hamundPoisoned).map(e => e.id);
  if (poison.length) await actor.deleteEmbeddedDocuments("ActiveEffect", poison);
  const cur = herbIdentifyBudget(actor);
  const next = restKind === "long" ? 3 : Math.max(cur, 1);
  await actor.setFlag(MODULE_ID, "herbIdentifyBudget", next);
  return next;
}

export const hasHerbalismKit = (actor) => (actor?.items ?? []).some(i =>
  /herbalism kit|(útiles|kit) de herbo(rista|lario)/i.test(i.name ?? "") ||
  /herbalism/i.test(i.system?.type?.baseItem ?? "")
);

/** Deja la ficha como «Hierba sin identificar»: nombre, texto y botones no dicen qué es (el de verdad va en `trueName`). */
export function maskHerb(data, rarity = "common") {
  const label = rarityLabel(rarity), name = HT("UnidentifiedName", { rarity: label }), description = `<p><em>${HT("UnidentifiedDesc", { rarity: label })}</em></p>`;
  const flags = { ...data.flags?.[MODULE_ID], identified: false, trueName: data.name, rarity };
  const activities = Object.fromEntries(Object.entries(data.system?.activities ?? {}).map(([id, act]) => [id, { ...act, name: "" }]));
  // La ficha de dnd5e enseña `unidentified.name`: sin él, la cabecera salía vacía.
  return { ...data, name, flags: { ...data.flags, [MODULE_ID]: flags },
    system: { ...data.system, ...(Object.keys(activities).length ? { activities } : {}), identified: false, description: { ...data.system?.description, value: description }, unidentified: { name, description } } };
}

/** Entrega una hierba de Hamund o Flora AD a un actor, evaluando identificación, cargas iniciales y dotes/rasgos. */
export async function giveHamundHerb(actor, herbId, qty = 1, { rand = Math.random, identified = null } = {}) {
  const adSpec = AMETHYST_FLORA_BY_ID[herbId];
  const spec = HERBS_BY_ID[herbId] ?? adSpec;
  if (!actor || !spec) return [];
  const needId = identified === null ? (getSetting("requireHerbIdentification") !== false) : !identified;
  const maxCharges = hasRipePickings(actor);
  const charges = spec.charges ? evalDiceFormula(spec.charges, { max: maxCharges, rand }) : 1;
  let totalQty = qty;
  // Dote Generosidad de la naturaleza: con 20 en 1d20 gana 1 copia extra.
  if (hasNaturesBounty(actor) && Math.floor(rand() * 20) + 1 === 20) {
    totalQty += 1;
    await postCard(card({ icon: "fa-solid fa-seedling", kind: "hamund", tone: "good", title: HT("BountyTitle"), body: `<p>${HT("BountyBody", { name: foundry.utils.escapeHTML(actor.name) })}</p>` }));
  }

  if (!spec.charges && !needId) {
    const existing = (actor.items ?? []).find(i => i.flags?.[MODULE_ID]?.hamundHerb === herbId && !i.flags?.[MODULE_ID]?.tincture && isHerbIdentified(i));
    if (existing) {
      await existing.update({ "system.quantity": Number(existing.system?.quantity ?? 1) + totalQty });
      return [existing];
    }
  }
  if (!spec.charges && needId) {
    const same = await stackUnidentified(actor, "hamundHerb", herbId, totalQty);
    if (same) return [same];
  }
  const data = adSpec ? adFloraItemData(herbId, totalQty) : herbItemData(herbId, totalQty, { charges });
  if (!data) return [];
  return actor.createEmbeddedDocuments("Item", [needId ? maskHerb(data, spec.rarity ?? "common") : data]);
}

/** Ya reconocida: también las demás iguales que lleve, y todo lo que no tenga cargas, en un solo montón. */
async function gatherKnown(actor, item) {
  const kind = herbKind(item);
  if (!kind) return;
  const same = (actor.items?.contents ?? [...(actor.items ?? [])]).filter(i => i !== item && i.id !== item.id && herbKind(i)?.key === kind.key && herbKind(i)?.id === kind.id && !i.flags[MODULE_ID].tincture);
  for (const i of same.filter(x => !isHerbIdentified(x))) await identifyHamundHerb(actor, i, { force: true, alone: true });
  if (chargesOf(item) > 1) return;
  const pile = same.filter(i => chargesOf(i) <= 1);
  if (!pile.length) return;
  const qty = [item, ...pile].reduce((n, i) => n + (Number(i.system?.quantity ?? 1) || 0), 0);
  await item.update({ "system.quantity": qty });
  for (const i of pile) await i.delete?.();
}

/** Intenta identificar una hierba o ingrediente sin identificar (Hamund, Flora AD, Medica Plantarum o Herbal Medicine). */
export async function identifyHamundHerb(actor, item, { rollFn = null, force = false, alone = false } = {}) {
  const flags = item?.flags?.[MODULE_ID] ?? {};
  const herbId = flags.hamundHerb ?? null;
  const mpId = flags.mpIngredient ?? null;
  const hmId = flags.herbalMed ?? null;
  const adSpec = herbId ? AMETHYST_FLORA_BY_ID[herbId] : null;
  const mpSpec = mpId ? MP_ING_BY_ID[mpId] : null;
  const hmSpec = hmId ? HM_BY_ID[hmId] : null;
  const bulk = flags.herbalMedExtra === "medicinalHerbs" ? medicinalHerbsDoc() : null;
  const spec = (herbId ? (HERBS_BY_ID[herbId] ?? adSpec) : null) ?? mpSpec ?? hmSpec ?? bulk;
  if (!actor || !item || !spec) return { ok: false, reason: "missing" };
  if (isHerbIdentified(item)) return { ok: false, reason: "alreadyIdentified" };

  const reveal = async () => {
    const qty = Number(item.system?.quantity ?? 1);
    const maxUses = Number(item.system?.uses?.max ?? 1);
    let fresh = null;
    if (herbId) fresh = adSpec ? adFloraItemData(herbId, qty) : herbItemData(herbId, qty, { charges: maxUses });
    else if (mpId) {
      fresh = mpIngredientItemData(mpId, qty);
      const seen = new Set(actor.getFlag?.(MODULE_ID, "mpSeen") ?? []);
      if (!seen.has(mpId) && actor.setFlag) {
        seen.add(mpId);
        await actor.setFlag(MODULE_ID, "mpSeen", [...seen]);
      }
      if (globalThis.game?.modules?.get?.("expedicion-chult")?.active && actor.setFlag) {
        const ecSeen = new Set(actor.getFlag?.("expedicion-chult", "mpSeen") ?? []);
        if (!ecSeen.has(mpId)) {
          ecSeen.add(mpId);
          await actor.setFlag("expedicion-chult", "mpSeen", [...ecSeen]);
        }
      }
    } else if (hmId) {
      fresh = hmItemData(hmId, qty, { customDC: apothecaryDC(actor) });
    } else if (bulk) fresh = bulk;
    const trueName = flags.trueName ?? fresh?.name ?? spec.name;
    // Las acciones se dieron sin nombre (y las de versiones viejas, sin gastar dosis): se ponen las de la ficha.
    const activities = fresh?.system?.activities;
    await item.update({
      name: trueName,
      ...(activities && Object.keys(activities).length ? { "system.activities": activities } : {}),
      ...(herbId && !item.system?.uses?.autoDestroy ? { "system.uses.autoDestroy": true, "system.uses.max": String(item.system?.uses?.max || 1) } : {}),
      "system.identified": true,
      "system.description.value": fresh?.system?.description?.value ?? item.system?.description?.value ?? "",
      "system.unidentified.name": "",
      "system.unidentified.description": "",
      [`flags.${MODULE_ID}.identified`]: true
    });
    if (!alone) await gatherKnown(actor, item);
    return trueName;
  };

  if (force) {
    const herb = await reveal();
    return { ok: true, success: true, forced: true, herb, remaining: herbIdentifyBudget(actor) };
  }

  const budget = herbIdentifyBudget(actor);
  if (budget <= 0) return { ok: false, reason: "noBudget", remaining: 0 };

  const dc = herbIdentifyDC(herbId ?? hmId ?? mpId, item);
  const nat = Number(actor.system?.skills?.nat?.total ?? actor.system?.abilities?.int?.mod ?? 0);
  const sur = Number(actor.system?.skills?.sur?.total ?? actor.system?.abilities?.wis?.mod ?? 0);
  const useSkill = HT(sur >= nat ? "SkillSurvival" : "SkillNature");
  const profBonus = Number(actor.system?.attributes?.prof ?? 2);
  const extraProf = (hasHerbalismKit(actor) || hasRipePickings(actor) || hasNaturesBounty(actor)) ? Math.max(0, profBonus) : 0;
  const baseMod = Math.max(nat, sur);
  const mod = baseMod + (actor.system?.skills?.[sur >= nat ? "sur" : "nat"]?.value ? 0 : extraProf);

  let total;
  if (rollFn) {
    total = Number(await rollFn(mod, dc));
  } else if (globalThis.Roll) {
    const r = await new Roll(`1d20 + ${mod}`).evaluate();
    total = Number(r.total);
  } else {
    total = Math.floor(Math.random() * 20) + 1 + mod;
  }

  const remaining = Math.max(0, budget - 1);
  if (actor.setFlag) await actor.setFlag(MODULE_ID, "herbIdentifyBudget", remaining);

  if (total >= dc) {
    const herb = await reveal();
    return { ok: true, success: true, total, dc, skill: useSkill, herb, remaining };
  }
  return { ok: true, success: false, total, dc, skill: useSkill, remaining };
}

/** Elimina cualquier ActiveEffect previo de hierbas de Hamund en el actor. */
export async function clearHerbActiveEffects(actor) {
  if (!actor?.effects) return;
  const ids = [];
  for (const e of actor.effects) {
    if (e.flags?.[MODULE_ID]?.hamundEffect && e.id) ids.push(e.id);
  }
  if (ids.length && actor.deleteEmbeddedDocuments) {
    await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

/** Aplica el ActiveEffect de una hierba de Hamund (reemplazando el anterior). */
export async function applyHerbActiveEffect(actor, spec) {
  await clearHerbActiveEffects(actor);
  const ef = buildHerbEffectData(actor, spec);
  if (ef && actor?.createEmbeddedDocuments) {
    await actor.createEmbeddedDocuments("ActiveEffect", [ef]);
    return true;
  }
  return false;
}


/** Hierba que sigue haciendo efecto, o null. Sin efecto en la ficha cuenta 1 hora de reloj del mundo; un descanso largo la borra. */
export function activeHerb(actor) {
  const a = actor?.getFlag?.(MODULE_ID, "hamundActive") ?? null;
  const now = Number(globalThis.game?.time?.worldTime);
  return a && Number.isFinite(a.until) && Number.isFinite(now) && now >= a.until ? null : a;
}
/** Nombre de la hierba activa en el idioma de Foundry. */
export const activeHerbName = (a) => (a ? nameOf(herbSpec(a.id) ?? HM_BY_ID[a.id]) || a.name : "");
async function setActiveHerb(actor, spec, extra) {
  const now = Number(globalThis.game?.time?.worldTime), secs = HERB_EFFECT_SPECS[spec.id]?.seconds ?? 3600;
  return actor.setFlag?.(MODULE_ID, "hamundActive", { id: spec.id, name: nameOf(spec), ...extra, at: Date.now(), until: Number.isFinite(now) ? now + secs : null });
}

/** Limpia la hierba activa y su ActiveEffect en el actor. */
export async function clearActiveHerb(actor) {
  if (!actor) return;
  await clearHerbActiveEffects(actor);
  await actor.unsetFlag(MODULE_ID, "hamundActive");
}

/**
 * Procesa el uso de una hierba de Hamund cuando se activa directamente desde la hoja del personaje
 * (dnd5e.postUseActivity ya consumió el uso; aquí se aplica toxicidad y ActiveEffect).
 */
async function _rollConSave(actor, dc, rollConSave = null) {
  if (typeof rollConSave === "function") return await rollConSave(actor, dc);
  if (actor?.rollSavingThrow) {
    const ask = (configure) => actor.rollSavingThrow({ ability: "con", target: dc }, { configure });
    // Cerrar la ventana no libra de la salvación ni la da por fallada: se tira sin preguntar.
    let rolls = await ask(true);
    if (!rolls?.length) rolls = await ask(false);
    return rolls?.[0]?.total ?? 0;
  }
  return Math.floor(Math.random() * 20) + 1;
}

/**
 * Envenenado con su duración (por defecto 1 hora de juego, como dice la regla): `expireHerbal` lo quita al cumplirse. Si ya
 * estaba envenenado por otra cosa, aquello sigue con lo suyo. `baseDC`: la que usa la clínica de Heridas Graves.
 */
export async function poisonFor(actor, { baseDC, secs = 3600, by = "" } = {}) {
  await actor.setFlag?.(MODULE_ID, "hamundPoisonBaseDC", baseDC);
  const mine = (actor.effects ?? []).filter(e => e.flags?.[MODULE_ID]?.hamundPoisoned).map(e => e.id);
  if (mine.length) await actor.deleteEmbeddedDocuments("ActiveEffect", mine, { herbalRenew: true });
  const now = Number(globalThis.game?.time?.worldTime), isV14 = (Number(globalThis.game?.release?.generation) || 14) >= 14, cond = globalThis.CONFIG?.DND5E?.conditionTypes?.poisoned;
  await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: by ? `${HT("Poisoned")}: ${by}` : HT("Poisoned"), ...(isV14 ? { type: "base" } : {}), img: cond?.img || "icons/svg/poison.svg", origin: actor.uuid ?? null, disabled: false,
    duration: { seconds: secs }, statuses: ["poisoned"], changes: [], flags: { [MODULE_ID]: { hamundPoisoned: true, until: Number.isFinite(now) ? now + secs : null } }
  }]);
}

/** Lo que pone el Herbolario (hierbas, remedios, drogas, pociones y su veneno) y ya ha durado lo suyo. */
export function herbalExpired(actor, worldTime) {
  return [...(actor?.effects?.contents ?? actor?.effects ?? [])].filter(e => {
    const f = e.flags?.[MODULE_ID];
    if (e.disabled || !f || !(f.hamundEffect || f.hamundVictimEffect || f.adEffect || f.hamundPoisoned || f.hmLuckyCatOnEnd || f.buff || f.cocaCrash)) return false;
    if (Number.isFinite(f.until)) return worldTime >= f.until;
    return e.duration?.expired === true || (Number.isFinite(e.duration?.remaining) && e.duration.remaining <= 0);
  });
}

function _actorHitDiceCount(actor) {
  const lv = Number(actor?.system?.details?.level ?? 0);
  if (lv > 0) return lv;
  const hd = (actor?.items ?? []).filter(i => i.type === "class").reduce((s, c) => s + Number(c.system?.levels ?? 0), 0);
  return Math.max(1, hd || 1);
}

async function _applyHmSideEffects(actor, spec, { rollConSave = null } = {}) {
  const out = { addicted: false, hmPoisoned: false };
  if (!actor || !spec) return out;
  if (spec.id === "hmFlayleaf" || spec.id === "hmPoppyTears") {
    const dc = (spec.id === "hmPoppyTears" ? 17 : 11) + getDCMod();
    const total = await _rollConSave(actor, dc, rollConSave);
    if (total < dc) {
      out.addicted = true;
      const already = (actor.effects ?? []).some(e => !e.disabled && e.flags?.[MODULE_ID]?.hmAddiction?.id === spec.id);
      if (!already && actor.createEmbeddedDocuments) {
        const isV14 = (Number(globalThis.game?.release?.generation) || 14) >= 14;
        const hd = _actorHitDiceCount(actor);
        const changes = [aeChange("system.attributes.hp.tempmax", "add", String(-hd))];
        if (spec.id === "hmPoppyTears") {
          changes.push(
            ...rollMode("attack:mwak", "dis"),
            ...rollMode("check:str", "dis")
          );
        }
        await actor.createEmbeddedDocuments("ActiveEffect", [{
          name: `${HT("Addiction")}: ${nameOf(spec)}`,
          ...(isV14 ? { type: "base" } : {}),
          img: spec.img,
          origin: actor.uuid ?? null,
          disabled: false,
          changes,
          flags: {
            [MODULE_ID]: {
              hmAddiction: { id: spec.id, name: nameOf(spec), dc, successes: 0, needed: spec.id === "hmPoppyTears" ? 2 : 1 },
              roll: spec.id === "hmPoppyTears" ? { dis: ["check:str", "attack:str"] } : null
            }
          }
        }]);
      }
    }
  } else if (spec.id === "hmTrollStyptic" || spec.id === "hmHobgoblinDraught") {
    const dc = 15 + getDCMod();
    const total = await _rollConSave(actor, dc, rollConSave);
    if (total < dc) {
      out.hmPoisoned = true;
      await poisonFor(actor, { baseDC: 15, secs: spec.id === "hmTrollStyptic" ? HERB_EFFECT_SPECS.hmTrollStyptic.seconds : 3600, by: nameOf(spec) });
    }
  }
  return out;
}

export async function handleEffectEnded(actor, effect) {
  if (!actor) return 0;
  if (effect?.flags?.[MODULE_ID]?.hmLuckyCatOnEnd) {
    const roll = Math.floor(Math.random() * 6) + 1;
    if (roll <= 3) {
      await poisonFor(actor, { baseDC: 12, by: effect.name });
    }
  }
  const n = Number(effect?.flags?.[MODULE_ID]?.hmExhaustOnEnd ?? 0);
  if (!n || !actor.update) return 0;
  const cur = Number(actor.system?.attributes?.exhaustion ?? 0);
  const next = Math.min(6, Math.max(0, cur + n));
  if (next !== cur) await actor.update({ "system.attributes.exhaustion": next });
  return next;
}

/** El cansancio que alivian el elixir azul de vida y la tintura de vigilia: baja ahora y vuelve cuando se acaba el efecto. */
export async function relieveExhaustion(actor, item) {
  const entry = AD_HERB_ITEMS.find(e => e.id === item?.flags?.[MODULE_ID]?.adId);
  const ef = entry ? adReliefEffect(actor, entry, herbName(entry)) : null, cur = Number(actor?.system?.attributes?.exhaustion ?? 0);
  if (!ef || cur <= 0) return 0;
  await actor.createEmbeddedDocuments("ActiveEffect", [ef]);
  await actor.update({ "system.attributes.exhaustion": cur - ef.flags[MODULE_ID].hmExhaustOnEnd });
  return ef.flags[MODULE_ID].hmExhaustOnEnd;
}

/** Tablas de efectos aleatorios para hierbas con tirada adicional al usarlas. */
export const RANDOM_TABLE_HERBS = Object.freeze({
  blightedPollen: {
    die: "1d6",
    title: { es: "Reacción alérgica grave (10 min, si falla salv. CON CD 16)", en: "Severe allergic reaction (10 min, on a failed DC 16 Constitution save)" },
    results: [
      { text: { es: "Cegada", en: "Blinded" }, status: "blinded" },
      { text: { es: "Ensordecida", en: "Deafened" }, status: "deafened" },
      { text: { es: "Aturdida por vértigo", en: "Stunned by vertigo" }, status: "stunned" },
      { text: { es: "Paralizada por choque anafiláctico", en: "Paralyzed by anaphylactic shock" }, status: "paralyzed" },
      { text: { es: "Ataques contra ella tienen ventaja (tos y estornudos)", en: "Attacks against it have advantage (coughing and sneezing)" }, status: null },
      { text: { es: "Velocidad reducida a 0", en: "Speed reduced to 0" }, status: null }
    ],
    footer: { es: "Además queda Envenenada y puede repetir la salvación de CON CD 16 al final de cada turno.", en: "It is also poisoned and can repeat the DC 16 Constitution saving throw at the end of each of its turns." }
  },
  tailorsGamble: {
    die: "1d8",
    title: { es: "Color del tinte permanente", en: "Permanent dye color" },
    results: [
      { text: { es: "Rojo", en: "Red" }, status: null },
      { text: { es: "Naranja", en: "Orange" }, status: null },
      { text: { es: "Amarillo", en: "Yellow" }, status: null },
      { text: { es: "Verde", en: "Green" }, status: null },
      { text: { es: "Azul", en: "Blue" }, status: null },
      { text: { es: "Índigo", en: "Indigo" }, status: null },
      { text: { es: "Violeta", en: "Violet" }, status: null },
      { text: { es: "Blanco", en: "White" }, status: null }
    ],
    footer: ""
  },
  sillypad: {
    die: "1d6",
    title: { es: "Transformación cómica (4 horas o Restablecimiento menor)", en: "Comic transformation (4 hours or lesser restoration)" },
    results: [
      { text: { es: "Nariz grande, redonda y roja", en: "Big, round red nose" }, status: null },
      { text: { es: "Mata de pelo rizado verde brillante", en: "Mop of bright green curly hair" }, status: null },
      { text: { es: "Voz muy aguda", en: "Very high-pitched voice" }, status: null },
      { text: { es: "Tus pies chirrían al caminar (salvo en sigilo)", en: "Your feet squeak as you walk (except when sneaking)" }, status: null },
      { text: { es: "Rostro blanco pálido", en: "Pale white face" }, status: null },
      { text: { es: "Euforia y risa inoportuna", en: "Euphoria and untimely laughter" }, status: null }
    ],
    footer: ""
  },
  faeRingMushroom: {
    die: "1d4",
    title: { es: "Bendición del círculo feérico (si supera Naturaleza CD 14)", en: "Fairy ring blessing (on a successful DC 14 Nature check)" },
    results: [
      { text: { es: "Cura una maldición o enfermedad", en: "Cures one curse or disease" }, status: null },
      { text: { es: "Aparece una poción de curación", en: "A potion of healing appears" }, status: null },
      { text: { es: "Puede lanzar Remendar una vez", en: "Can cast mending once" }, status: null },
      { text: { es: "+1 a pruebas y salvaciones de Sabiduría hasta el descanso largo", en: "+1 to Wisdom checks and saving throws until a long rest" }, status: null }
    ],
    footer: ""
  }
});

/**
 * Tira la tabla aleatoria asociada a una hierba (p. ej. Polen marchito 1d6) y publica tarjeta en el chat.
 * @returns {Promise<{herbId:string,die:string,value:number,text:string,status:string|null}|null>}
 */
export async function rollHerbRandomEffect(herbId, { actor = null, postChat = true, rollFn = null } = {}) {
  const table = RANDOM_TABLE_HERBS[herbId];
  if (!table) return null;
  const sides = table.results.length;
  let value;
  if (typeof rollFn === "function") {
    value = Number(await rollFn(table.die));
  } else if (globalThis.Roll) {
    const r = await new globalThis.Roll(table.die).evaluate();
    value = Number(r.total);
  } else {
    value = Math.floor(Math.random() * sides) + 1;
  }
  const idx = Math.max(0, Math.min(sides - 1, value - 1));
  const picked = table.results[idx];
  const spec = HERBS_BY_ID[herbId];
  const out = { herbId, name: spec ? herbName(spec) : herbId, die: table.die, value: idx + 1, text: L(picked.text), status: picked.status };

  if (postChat && globalThis.ChatMessage?.create) {
    const footer = table.footer ? `<p class="notes" style="margin:.35rem 0 0;font-size:.85em;opacity:.85;">${L(table.footer)}</p>` : "";
    const statusHint = picked.status ? ` <span style="opacity:.8;">(${HT("Condition")}: <code>${picked.status}</code>)</span>` : "";
    await globalThis.ChatMessage.create({
      speaker: actor ? globalThis.ChatMessage.getSpeaker?.({ actor }) : undefined,
      content: `<div class="hya-card"><strong>${out.name}</strong> — ${L(table.title)}<br/><strong>${table.die} → ${out.value}:</strong> ${out.text}${statusHint}${footer}</div>`
    });
  }
  return out;
}

export async function handleSheetHerbUse(actor, item, { rollConSave = null } = {}) {
  if (!actor || !item) return { ok: false, reason: "missing" };
  const f = item.flags?.[MODULE_ID] ?? {};
  if (f.herbalMed) {
    const hmSpec = HM_BY_ID[f.herbalMed];
    if (!hmSpec) return { ok: false, reason: "notHerb" };
    return await _processHerbalMedUse(actor, hmSpec, { rollConSave });
  }
  const spec = HERBS_BY_ID[f.hamundHerb] ?? AMETHYST_FLORA_BY_ID[f.hamundHerb];
  if (!spec) return { ok: false, reason: "notHerb" };
  // Venenos y peligros con efecto para la víctima: usarlos no es ingerir una hierba (ni toxicidad ni efecto propio).
  if (isVictimEffect(spec.id)) return { ok: true, poisoned: false, victim: true, effectApplied: false, herb: nameOf(spec) };
  // Lo que se lanza o se pone para otros (con salvación o prueba y sin efecto propio) tampoco: ni toxicidad ni hierba activa.
  if (isAimedHerb(spec.id) && !HERB_EFFECT_SPECS[spec.id]) return { ok: true, poisoned: false, aimed: true, effectApplied: false, herb: nameOf(spec) };
  // Recubrimientos de arma o munición: tampoco se ingieren (se elige el arma después, en register.mjs).
  if (isHerbCoating(spec.id)) return { ok: true, poisoned: false, coating: true, effectApplied: false, herb: nameOf(spec) };

  return takeHerb(actor, spec, { tincture: !!f.tincture, rollConSave });
}

/** Tomar una hierba (ya gastada): toxicidad si aún dura otra, tabla aleatoria, efecto y hierba activa. */
async function takeHerb(actor, spec, { tincture = false, rollConSave = null } = {}) {
  const active = activeHerb(actor), replaced = active ? activeHerbName(active) : null;
  const usedCount = Number(actor.getFlag(MODULE_ID, "hamundHerbsUsed") ?? 0) + 1;
  let saveTotal = null, dc = null;
  if (getRules()?.extras?.hamundToxicity && active) {
    dc = toxicityDC(usedCount);
    saveTotal = await _rollConSave(actor, dc, rollConSave);
  }
  await actor.setFlag(MODULE_ID, "hamundHerbsUsed", usedCount);
  if (dc !== null && saveTotal < dc) {
    await clearActiveHerb(actor);
    await poisonFor(actor, { baseDC: Math.max(1, dc - getDCMod()), by: nameOf(spec) });
    return { ok: false, poisoned: true, replaced, herb: nameOf(spec), dc, saveTotal };
  }
  const own = !!HERBS_BY_ID[spec.id];
  const randomEffect = own ? await rollHerbRandomEffect(spec.id, { actor }) : null;
  const effectApplied = own ? await applyHerbActiveEffect(actor, spec) : false;
  await setActiveHerb(actor, spec, { tincture, effectApplied, randomEffect });
  return { ok: true, poisoned: false, effectApplied, randomEffect, replaced, herb: nameOf(spec), dc, saveTotal };
}

/** Calcula la CD de toxicidad al intentar usar una nueva hierba estando otra activa. */
export function toxicityDC(usedSinceLongRest = 1, { dcMod = getDCMod(), baseDC = getToxicityBaseDC() } = {}) {
  return baseDC + 5 * Math.max(1, Number(usedSinceLongRest) || 1) + dcMod;
}

/**
 * Usa una hierba o tintura de Hamund en un actor, aplicando la regla de 1 hierba activa a la vez
 * y la regla opcional de toxicidad (salvación de CON CD 10 + 5 × hierbas usadas desde el último descanso largo).
 */
export async function useHamundHerb(actor, item, { rollConSave = null } = {}) {
  if (!actor || !item) return { ok: false, reason: "missing" };
  const f = item.flags?.[MODULE_ID] ?? {};
  const spec = HERBS_BY_ID[f.hamundHerb] ?? AMETHYST_FLORA_BY_ID[f.hamundHerb];
  if (!spec) return { ok: false, reason: "notHerb" };
  // Venenos y peligros con efecto para la víctima: se usan con su propia actividad (salvación de la víctima).
  if (isVictimEffect(spec.id)) return { ok: false, reason: "victim", herb: nameOf(spec) };
  // Recubrimientos: se usan con su actividad, que después pide el arma o la munición.
  if (isHerbCoating(spec.id)) return { ok: false, reason: "coating", herb: nameOf(spec) };

  // Consumir 1 uso / cantidad
  const spent = Number(item.system?.uses?.spent ?? 0);
  const max = Number(item.system?.uses?.max ?? 1);
  const qty = Number(item.system?.quantity ?? 1);
  if (spent + 1 < max) {
    await item.update({ "system.uses.spent": spent + 1 });
  } else if (qty > 1) {
    await item.update({ "system.quantity": qty - 1, "system.uses.spent": 0 });
  } else {
    await item.delete();
  }

  return takeHerb(actor, spec, { tincture: !!f.tincture, rollConSave });
}

/** Calcula el coste en po para destilar una tintura de una hierba. */
export function tinctureCost(herbId, { actor = null, mona = false } = {}) {
  const spec = HERBS_BY_ID[herbId];
  if (!spec) return 0;
  let cost = spec.price * 2;
  if (actor && hasTinctureMaster(actor)) cost *= 0.5;
  if (mona) cost *= 1.2;
  return Math.max(1, Math.round(cost * 100) / 100);
}

/** Destila una hierba del inventario del actor en una Tintura (uso en 1 acción). */
export async function brewTincture(actor, item, { mona = false } = {}) {
  if (!actor || !item) return { ok: false, reason: "missing" };
  const herbId = item.flags?.[MODULE_ID]?.hamundHerb;
  const spec = HERBS_BY_ID[herbId];
  if (!spec || item.flags?.[MODULE_ID]?.tincture || !isHerbIdentified(item)) return { ok: false, reason: "invalid" };

  const cost = tinctureCost(herbId, { actor, mona });
  if (!(await payGold(actor, cost))) return { ok: false, reason: "noGold", cost, gp: purseCp(actor) / 100 };
  const qty = Number(item.system?.quantity ?? 1);
  if (qty > 1) await item.update({ "system.quantity": qty - 1 });
  else await item.delete();

  const tData = herbItemData(herbId, 1, { tincture: true });
  await actor.createEmbeddedDocuments("Item", [tData]);
  return { ok: true, name: tData.name, cost, days: mona ? 1 : (hasTinctureMaster(actor) ? 2.5 : 5) };
}


/** Precio de venta en la tienda ambulante de Harry Holderhek (-20 % en raras si mencionan a Hamund). */
export function harryPrice(herbId, { discount = false } = {}) {
  const spec = herbSpec(herbId);
  if (!spec) return 0;
  if (!discount || spec.price <= 1) return spec.price;
  return Math.max(1, Math.round(spec.price * 0.8));
}

/** Compra una hierba de la Bolsa de especias de contención de Harry Holderhek. */
export async function buyFromHarry(actor, herbId, { discount = false } = {}) {
  const spec = herbSpec(herbId);
  if (!actor || !spec) return { ok: false, reason: "missing" };
  const cost = harryPrice(herbId, { discount });
  if (!(await payGold(actor, cost))) return { ok: false, reason: "noGold", cost, gp: purseCp(actor) / 100 };
  await giveHamundHerb(actor, herbId, 1, { identified: true });
  return { ok: true, herb: nameOf(spec), cost };
}

/** Reinicia el contador de toxicidad de Hamund y evalúa recuperación de adicciones tras un descanso largo. */
export async function resetHamundLongRest(actor, { rollConSave = null } = {}) {
  if (!actor) return;
  await actor.unsetFlag(MODULE_ID, "hamundHerbsUsed");
  // Una hierba sin efecto en la ficha no tiene quien la apague: que mañana no cuente para la toxicidad.
  const last = actor.getFlag?.(MODULE_ID, "hamundActive");
  if (last && ![...(actor.effects ?? [])].some(e => !e.disabled && e.flags?.[MODULE_ID]?.hamundEffect === last.id)) await actor.unsetFlag(MODULE_ID, "hamundActive");
  await resetHerbIdentifyBudget(actor, "long");
  const addictions = (actor.effects ?? []).filter(e => !e.disabled && e.flags?.[MODULE_ID]?.hmAddiction);
  for (const ef of addictions) {
    const ad = ef.flags[MODULE_ID].hmAddiction;
    const total = await _rollConSave(actor, ad.dc, rollConSave);
    if (total >= ad.dc) {
      const nextSucc = Number(ad.successes ?? 0) + 1;
      if (nextSucc >= Number(ad.needed ?? 1)) {
        if (actor.deleteEmbeddedDocuments && ef.id) await actor.deleteEmbeddedDocuments("ActiveEffect", [ef.id]);
      } else if (ef.update) {
        const keptChanges = (ef.system?.changes ?? ef.changes ?? []).filter(c => c.key === "system.attributes.hp.tempmax");
        await ef.update({
          "system.changes": keptChanges,
          [`flags.${MODULE_ID}.hmAddiction.successes`]: nextSucc,
          [`flags.${MODULE_ID}.roll`]: null
        });
      }
    }
  }
}

/** Devuelve el estado actual de herbolaria, toxicidad y adicciones de un actor (para HUD y Heridas Graves). */
export function herbStatus(actor) {
  if (!actor) return { active: null, used: 0, nextDC: toxicityDC(1), poisoned: false, poisonBaseDC: null, poisonDC: null, addictions: [], dcMod: getDCMod() };
  const found = activeHerb(actor), active = found ? { ...found, name: activeHerbName(found) } : null;
  const used = Number(actor.getFlag?.(MODULE_ID, "hamundHerbsUsed") ?? 0);
  const poisoned = !!(actor.statuses?.has?.("poisoned") || (actor.effects ?? []).some(e => !e.disabled && (e.statuses?.has?.("poisoned") || e.flags?.[MODULE_ID]?.hamundPoisoned)));
  const rawBase = actor.getFlag?.(MODULE_ID, "hamundPoisonBaseDC");
  const poisonBaseDC = poisoned && rawBase != null ? Number(rawBase) : null;
  const dcMod = getDCMod();
  const poisonDC = poisonBaseDC != null ? poisonBaseDC + dcMod : null;
  const addictions = (actor.effects ?? []).filter(e => !e.disabled && e.flags?.[MODULE_ID]?.hmAddiction).map(e => e.flags[MODULE_ID].hmAddiction);
  return { active, used, nextDC: toxicityDC(used + 1), poisoned, poisonBaseDC, poisonDC, addictions, dcMod };
}

/** ¿Lleva el Códice de Medicina Herbal o la dote Boticario? */
export const hasCodex = (actor) => (actor?.items ?? []).some(i => i.flags?.[MODULE_ID]?.herbalMedExtra === "codex" || /códice de medicina herbal|codex of herbal medicine/i.test(i.name ?? ""));
export const hasApothecary = (actor) => hasCodex(actor) || (actor?.items ?? []).some(i => i.flags?.[MODULE_ID]?.herbalMedExtra === "apothecary" || /^(boticario|apothecary)$/i.test((i.name ?? "").trim()));

/** CD de Boticario: 8 + BC + mod INT (null si no tiene la dote ni el Códice). */
export function apothecaryDC(actor) {
  if (!actor || !hasApothecary(actor)) return null;
  const prof = Number(actor.system?.attributes?.prof ?? 2);
  const intMod = Number(actor.system?.abilities?.int?.mod ?? Math.floor(((Number(actor.system?.abilities?.int?.value ?? 10)) - 10) / 2));
  return 8 + prof + intMod;
}

const medicinalHerbsDoc = () => hmCoreExtraDocs().find(d => d.flags?.[MODULE_ID]?.herbalMedExtra === "medicinalHerbs");
/** Las que ya se sabe qué son: sin identificar no valen para cataplasmas ni para fabricar. */
const findMedHerbsItem = (actor) => (actor?.items ?? []).find(i => isHerbIdentified(i) && (i.flags?.[MODULE_ID]?.herbalMedExtra === "medicinalHerbs" || /hierbas medicinales|medicinal herbs/i.test(i.name ?? "")));
export const medicinalHerbsQty = (actor) => Number(findMedHerbsItem(actor)?.system?.quantity ?? 0);

/** Entrega libras de Hierbas medicinales (5 po/lb) apilando si ya tiene (respeta «Identificar hierbas en descansos»). */
export async function giveMedicinalHerbs(actor, lbs = 1, { identified = null } = {}) {
  if (!actor || lbs <= 0) return null;
  const needId = identified === null ? (getSetting("requireHerbIdentification") !== false) : !identified;
  if (needId) {
    const same = await stackUnidentified(actor, "herbalMedExtra", "medicinalHerbs", lbs);
    if (same) return same;
    const { _id, ...tpl } = medicinalHerbsDoc();
    const [made] = await actor.createEmbeddedDocuments("Item", [maskHerb({ ...tpl, system: { ...tpl.system, quantity: lbs } })]) ?? [];
    return made ?? null;
  }
  const existing = findMedHerbsItem(actor);
  if (existing) {
    await existing.update({ "system.quantity": Number(existing.system?.quantity ?? 0) + lbs });
    return existing;
  }
  const tpl = medicinalHerbsDoc();
  if (!tpl) return null;
  const doc = { ...tpl, system: { ...tpl.system, quantity: lbs } };
  delete doc._id;
  const created = await actor.createEmbeddedDocuments("Item", [doc]);
  return created?.[0] ?? null;
}

/** Recolección de Hierbas medicinales al forrajear (dote Boticario: 1d6 + mod SAB lb). */
export async function forageMedicinalHerbs(actor, { rand = Math.random } = {}) {
  if (!actor || !hasApothecary(actor)) return 0;
  const wisMod = Number(actor.system?.abilities?.wis?.mod ?? Math.floor(((Number(actor.system?.abilities?.wis?.value ?? 10)) - 10) / 2));
  const lbs = Math.max(1, evalDiceFormula("1d6", { rand }) + wisMod);
  await giveMedicinalHerbs(actor, lbs);
  return lbs;
}

/** Convierte 1 lb de Hierbas medicinales en cataplasma (equivale a 1 uso de útiles de sanador). */
export async function makePoultice(actor) {
  if (!actor || !hasApothecary(actor)) return { ok: false, reason: "noApothecary" };
  const item = findMedHerbsItem(actor);
  const qty = Number(item?.system?.quantity ?? 0);
  if (!item || qty < 1) return { ok: false, reason: "noHerbs" };
  if (qty > 1) await item.update({ "system.quantity": qty - 1 });
  else await item.delete();
  return { ok: true, remaining: qty - 1 };
}

/** Fabrica un objeto de Herbal Medicine (soporta lote ×2 de Boticario, -50 % del Códice ≤ 50 po y pago con hierbas medicinales). */
export async function craftHerbalMedicine(actor, itemId, { batch = false, useCodex = false, useHerbs = false } = {}) {
  const spec = HM_BY_ID[itemId];
  if (!actor || !spec) return { ok: false, reason: "missing" };
  const canBatch = batch && hasApothecary(actor);
  const canCodex = useCodex && hasCodex(actor) && spec.price <= 50;
  const qty = canBatch ? 2 : 1;
  const unitCost = canCodex ? Math.round((spec.price * 0.5) * 100) / 100 : spec.price;
  const cost = Math.round((unitCost * qty) * 100) / 100;

  if (useHerbs) {
    const lbsNeeded = Math.max(1, Math.ceil(cost / 5));
    const medItem = findMedHerbsItem(actor);
    const haveLbs = Number(medItem?.system?.quantity ?? 0);
    if (!medItem || haveLbs < lbsNeeded) return { ok: false, reason: "noHerbs", lbsNeeded, haveLbs };
    if (haveLbs > lbsNeeded) await medItem.update({ "system.quantity": haveLbs - lbsNeeded });
    else await medItem.delete();
  } else {
    if (!(await payGold(actor, cost))) return { ok: false, reason: "noGold", cost, gp: purseCp(actor) / 100 };
  }

  const data = hmItemData(itemId, qty, { customDC: apothecaryDC(actor) });
  await actor.createEmbeddedDocuments("Item", [data]);
  return { ok: true, name: nameOf(spec), qty, cost, usedHerbs: !!useHerbs, customDC: apothecaryDC(actor) };
}

async function _processHerbalMedUse(actor, spec, { rollConSave = null } = {}) {
  const rules = getRules();
  const active = activeHerb(actor);
  let poisoned = false, saveTotal = null, dc = null;
  if (spec.ingested) {
    const usedCount = Number(actor.getFlag?.(MODULE_ID, "hamundHerbsUsed") ?? 0) + 1;
    const useToxicity = !!rules?.extras?.hamundToxicity && !!active;
    if (useToxicity) {
      dc = toxicityDC(usedCount);
      saveTotal = await _rollConSave(actor, dc, rollConSave);
      if (saveTotal < dc) poisoned = true;
    }
    await actor.setFlag?.(MODULE_ID, "hamundHerbsUsed", usedCount);
    if (poisoned) {
      await clearActiveHerb(actor);
      await poisonFor(actor, { baseDC: Math.max(1, dc - getDCMod()), by: nameOf(spec) });
      return { ok: false, poisoned: true, herb: nameOf(spec), dc, saveTotal };
    }
  }

  const side = await _applyHmSideEffects(actor, spec, { rollConSave });
  const effectApplied = await applyHerbActiveEffect(actor, spec);
  if (spec.ingested && effectApplied) {
    await setActiveHerb(actor, spec, { tincture: false, effectApplied });
  }
  return { ok: true, herbalMed: spec.id, name: nameOf(spec), effectApplied, ...side };
}

/** Usa un objeto de Herbal Medicine desde el inventario/Herbolario, evalúa toxicidad y aplica su ActiveEffect. */
export async function useHerbalMedicine(actor, item, { rollConSave = null } = {}) {
  if (!actor || !item) return { ok: false, reason: "missing" };
  const id = item.flags?.[MODULE_ID]?.herbalMed;
  const spec = HM_BY_ID[id];
  if (!spec) return { ok: false, reason: "invalid" };

  const usesMax = Number(item.system?.uses?.max ?? 1) || 1;
  const spent = Number(item.system?.uses?.spent ?? 0);
  const qty = Number(item.system?.quantity ?? 1);
  if (usesMax > 1 && spent + 1 < usesMax) {
    await item.update({ "system.uses.spent": spent + 1 });
  } else if (qty > 1) {
    await item.update({ "system.quantity": qty - 1, "system.uses.spent": 0 });
  } else {
    await item.delete();
  }

  return await _processHerbalMedUse(actor, spec, { rollConSave });
}

/** Devuelve 1 planta silvestre de Herbal Medicine compatible con el bioma si se saca 18+ al forrajear (35 % prob.). */
export function wildHerbalMedForage(total, biome = "forest", rand = Math.random) {
  if (total < 18) return null;
  const pool = HERBAL_MEDICINE_ITEMS.filter(x => Array.isArray(x.wildBiomes) && x.wildBiomes.includes(biome));
  if (!pool.length || rand() >= 0.35) return null;
  return pool[Math.floor(rand() * pool.length)] ?? null;
}

/** Entrega 1 planta silvestre de Herbal Medicine (respeta «Identificar hierbas en descansos»). */
export async function giveWildHerbalMed(actor, id, qty = 1, { identified = null } = {}) {
  const spec = HM_BY_ID[id];
  if (!actor || !spec) return null;
  const needId = identified === null ? (getSetting("requireHerbIdentification") !== false) : !identified;
  if (!needId) {
    const existing = (actor.items ?? []).find(i => i.flags?.[MODULE_ID]?.herbalMed === id && isHerbIdentified(i));
    if (existing && (Number(existing.system?.uses?.max ?? 1) <= 1)) {
      await existing.update({ "system.quantity": Number(existing.system?.quantity ?? 1) + qty });
      return existing;
    }
  } else if ((Number(spec.uses ?? 1) || 1) <= 1) {
    const same = await stackUnidentified(actor, "herbalMed", id, qty);
    if (same) return same;
  }
  const data = hmItemData(id, qty, { customDC: apothecaryDC(actor) });
  const created = await actor.createEmbeddedDocuments("Item", [needId ? maskHerb(data, spec.rarity ?? "common") : data]);
  return created?.[0] ?? null;
}

export { HAMUND_DESCRIPTIONS, HAMUND_HERBS, HAMUND_TABLES, HERBS_BY_ID, HERB_BIOMES, HERBAL_MEDICINE_ITEMS, HM_BY_ID, zoneToHerbBiomes };
