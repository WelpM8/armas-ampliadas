/**
 * Motor de Intoxicación y Adicción (*Alcohol & Drugs*, Daniel Chivers / Laws of Chaos).
 * - Acumula puntos/niveles de intoxicación (0–10) con ActiveEffect automático (Midi-QOL + AC5e).
 * - Anula competencia en habilidades/ataques según nivel y aplica Cansancio en niveles 7 y 9.
 * - Registra adicciones por droga y recupera niveles en descansos.
 * - Emite tarjetas de chat interactivas al consumir bebidas alcohólicas o drogas.
 */
import { chatCard } from "../chat-card.mjs";
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { AD_GEAR, AD_ICONS, ADDICTION_RISKS, ALCOHOL, INTOXICATION_LEVELS } from "../data/alcohol-drugs.mjs";
import { AD_HERB_ITEMS } from "../herbolario/data/amethyst-dragon-herbalism.mjs";
import { AD_HERB_EN } from "../herbolario/data/amethyst-dragon-herbalism.en.mjs";
import { AMETHYST_FLORA_BY_ID } from "../herbolario/data/amethyst-dragon-flora.mjs";
import { HERBS_BY_ID } from "../herbolario/data/hamund-herbs.mjs";
import { HAMUND_DESCRIPTIONS } from "../herbolario/data/hamund-descriptions.mjs";
import { HAMUND_DESCRIPTIONS_EN } from "../herbolario/data/hamund-descriptions.en.mjs";
import { AMETHYST_FLORA_EN } from "../herbolario/data/amethyst-dragon-flora.en.mjs";
import { isMeatgrinder } from "../settings.mjs";
import { actorLevel as resolveActorLevel } from "../brands.mjs";
import { aeChange, moveKey } from "./util.mjs";
import { rollMode } from "../roll-modes.mjs";

export const AD_GEAR_BY_ID = Object.freeze(Object.fromEntries(AD_GEAR.map(g => [g.id, g])));
const AD_HERB_BY_ID = Object.freeze(Object.fromEntries(AD_HERB_ITEMS.map(g => [g.id, g])));

/**
 * Resuelve la entrada de intoxicación/ebriedad/adicción para un ítem de Foundry:
 * - Alcohol & Drugs (Daniel Chivers): AD_GEAR_BY_ID
 * - Amethyst Dragon's Hoard of Everything (Ch. 5): bebidas alcohólicas, alcoholes no potables y adictivos
 * - Amethyst Dragon's Hoard of Everything (Ch. 13): flora intoxicante/adictiva
 */
export function resolveIntoxEntry(item) {
  const f = item?.flags?.[MODULE_ID] ?? {};
  if (f.id && AD_GEAR_BY_ID[f.id]) return AD_GEAR_BY_ID[f.id];
  if (f.adId && AD_HERB_BY_ID[f.adId]) {
    const e = AD_HERB_BY_ID[f.adId];
    if (!e.alcoholDC && !e.poisonDC && !e.addictionRisk && !e.curesHangover) return null;
    return {
      id: e.id,
      es: e.name,
      en: e.en,
      source: "adhoe",
      dc: e.alcoholDC ?? e.poisonDC ?? 12,
      saveAbility: "con",
      intoxLevel: e.nonPotable ? 0 : (e.alcoholDC ? (e.intoxLevel ?? 1) : 0),
      nonPotable: Boolean(e.nonPotable),
      poisonDC: e.poisonDC ?? null,
      curesHangover: Boolean(e.curesHangover),
      orcishRotgut: Boolean(e.orcishRotgut),
      orcDC: e.orcishRotgut ? (e.orcDC ?? (e.alcoholDC ?? 12) - 2) : null,
      addiction: e.addictionRisk ?? null,
      esDesc: e.desc,
      enDesc: AD_HERB_EN[e.id]?.desc ?? e.desc
    };
  }
  if (f.hamundHerb && HERBS_BY_ID[f.hamundHerb]) {
    const h = HERBS_BY_ID[f.hamundHerb];
    if (h.intoxLevel || h.addictionRisk || h.alcoholDC) {
      return {
        id: h.id,
        es: h.name,
        en: h.en,
        source: "hamund-pfr",
        dc: h.alcoholDC ?? h.saveDC ?? 10,
        saveAbility: h.saveAbility ?? "con",
        intoxLevel: h.intoxLevel ?? 0,
        addiction: h.addictionRisk ?? null,
        esDesc: HAMUND_DESCRIPTIONS[h.id]?.effect ?? h.summary,
        enDesc: HAMUND_DESCRIPTIONS_EN[h.id]?.effect ?? h.summary
      };
    }
  }
  if (f.hamundHerb && AMETHYST_FLORA_BY_ID[f.hamundHerb]) {
    const h = AMETHYST_FLORA_BY_ID[f.hamundHerb];
    if (!h.intoxLevel && !h.addictionRisk) return null;
    return {
      id: h.id,
      es: h.name,
      en: h.en,
      source: "adhoe-flora",
      dc: h.saveDC ?? h.toxDC ?? 12,
      saveAbility: h.saveAbility ?? "con",
      intoxLevel: h.intoxLevel ?? 0,
      addiction: h.addictionRisk ?? null,
      esDesc: h.summary,
      enDesc: AMETHYST_FLORA_EN[h.id]?.summary ?? h.summary
    };
  }
  return null;
}
/** La sustancia de una adicción o tarjeta por su clave, sea de *Alcohol & Drugs*, de Amethyst Dragon o una hierba. */
export const substanceOf = (id) => id === ALCOHOL.id ? ALCOHOL : id ? resolveIntoxEntry({ flags: { [MODULE_ID]: { id } } }) ?? resolveIntoxEntry({ flags: { [MODULE_ID]: { adId: id } } }) ?? resolveIntoxEntry({ flags: { [MODULE_ID]: { hamundHerb: id } } }) : null;
/** Nombre de una sustancia por su clave, en el idioma de la interfaz (lo usa la clínica de Heridas Graves), o null. */
export const drugName = (id) => { const e = substanceOf(id); return e ? (game?.i18n?.lang === "en" ? e.en ?? e.es : e.es ?? e.en) : null; };
export const SECONDS_PER_DAY = 86400;

const WITHDRAWAL_PENALTY_DEFAULTS = {
  negligible: { dex: -1 },
  low: { dex: -2 },
  medium: { dex: -2, wis: -2 },
  high: { dex: -3, wis: -3, con: -1 },
  extreme: { str: -3, dex: -3, con: -3, int: -3, wis: -3, cha: -3 },
  vicious: { str: -3, dex: -3, con: -3, int: -3, wis: -3, cha: -3 }
};

const CHA_SKILLS = new Set(["dec", "itm", "prf", "per"]);
const INT_WIS_SKILLS = new Set(["arc", "his", "inv", "nat", "rel", "ani", "ins", "med", "prc", "sur"]);
const PHY_SKILLS = new Set(["ath", "acr", "slt", "ste"]);

export function hasPoisonTrait(actor, traitKey = "dr") {
  const raw = actor?.system?.traits?.[traitKey]?.value;
  if (!raw) return false;
  if (typeof raw.has === "function") return raw.has("poison");
  if (Array.isArray(raw)) return raw.includes("poison");
  return false;
}

export function isFeyOrElf(actor, includeGnome = false) {
  const typeVal = String(actor?.system?.details?.type?.value ?? "").toLowerCase();
  const raceVal = String(actor?.system?.details?.race?.name ?? actor?.system?.details?.race ?? "").toLowerCase();
  const hay = `${typeVal} ${raceVal}`;
  if (/\b(fey|elf|elven|half-elf|drow|feéric[oa]|elf[oa]|semielf[oa])(?![a-záéíóúñ])/i.test(hay)) return true;
  if (includeGnome && /\b(gnome|gnomo)\b/i.test(hay)) return true;
  return false;
}

export function intoxicationPenaltiesFor(level) {
  const lvl = Math.max(0, Math.min(10, Math.floor(Number(level) || 0)));
  return INTOXICATION_LEVELS.filter(p => p.level <= lvl);
}

export function addictionRiskSpec(riskKey) {
  return ADDICTION_RISKS[riskKey] ?? null;
}

export function intoxicationEffectChanges(level, actor = null) {
  const lvl = Math.max(0, Math.min(10, Math.floor(Number(level) || 0)));
  if (lvl <= 0) return [];
  const changes = [];
  const actorLevel = Math.max(1, resolveActorLevel(actor));

  if (lvl >= 3) {
    changes.push(aeChange(moveKey("walk"), "add", "-5"));
    changes.push(...rollMode("check:cha", "dis"), ...rollMode("save:cha", "dis"));
  }
  if (lvl >= 4) {
    for (const ab of ["int", "wis"]) {
      changes.push(...rollMode(`check:${ab}`, "dis"), ...rollMode(`save:${ab}`, "dis"));
    }
  }
  if (lvl >= 6) {
    changes.push(aeChange("system.attributes.hp.tempmax", "add", String(-actorLevel)));
  }
  if (lvl >= 7) {
    for (const ab of ["str", "dex", "con"]) {
      changes.push(...rollMode(`check:${ab}`, "dis"), ...rollMode(`save:${ab}`, "dis"));
    }
  }
  if (lvl >= 8) {
    changes.push(aeChange("system.attributes.prof", "override", "0"));
  }
  return changes;
}

export function getIntoxicationState(actor) {
  const raw = actor?.getFlag?.(MODULE_ID, "intoxication") ?? actor?.flags?.[MODULE_ID]?.intoxication ?? {};
  const points = Math.max(0, Math.min(10, Number(raw.points) || 0));
  const level = Math.max(0, Math.min(10, Math.floor(points + 1e-6)));
  const addictions = raw.addictions && typeof raw.addictions === "object" ? { ...raw.addictions } : {};
  return { points, level, addictions };
}

export function computeIntoxicationGain(entry, saved = false) {
  if (!entry) return 0;
  const gain = Number(entry.intoxLevel) || 0;
  if (gain <= 0) return 0;
  // Alcohol grants 0 intoxication on a successful save; drugs still apply their listed intoxication unless immune.
  if (saved && !entry.addiction) return 0;
  return gain;
}

async function syncIntoxicationEffect(actor, level) {
  if (!actor?.effects) return;
  const existing = actor.effects.find(e => e.flags?.[MODULE_ID]?.intoxicationEffect);
  if (level <= 0) {
    if (existing) await existing.delete();
    return;
  }
  const lang = game?.i18n?.lang === "en" ? "en" : "es";
  const summary = intoxicationPenaltiesFor(level)
    .map(p => `${p.level}. ${lang === "en" ? p.en : p.es}`)
    .join(" | ");
  const changes = intoxicationEffectChanges(level, actor);
  const statuses = level >= 10 ? ["unconscious"] : [];
  const data = {
    name: loc("Engine.IntoxEffectName", { level }),
    img: "icons/consumables/potions/potion-flask-corked-orange.webp",
    description: summary,
    changes,
    statuses,
    disabled: false,
    flags: { [MODULE_ID]: { intoxicationEffect: true, level } }
  };
  if (existing) {
    await existing.update(data);
  } else {
    await actor.createEmbeddedDocuments("ActiveEffect", [data]);
  }
}

export async function setIntoxicationLevel(actor, pointsInput) {
  if (!actor) return null;
  const current = getIntoxicationState(actor);
  const prevLevel = current.level;
  const points = Math.max(0, Math.min(10, Math.round((Number(pointsInput) || 0) * 100) / 100));
  const level = Math.max(0, Math.min(10, Math.floor(points + 1e-6)));
  // Lo más alto del día: al dormir dice si se pasó, aunque antes de acostarse se le haya bajado (`drinking.mjs`).
  const peak = Number(actor.flags?.[MODULE_ID]?.intoxication?.peak) || 0;
  await actor.setFlag?.(MODULE_ID, "intoxication", { ...current, points, level, ...(level > peak ? { peak: level } : {}) });
  await syncIntoxicationEffect(actor, level);

  // Automatic Exhaustion milestones at level 7 and level 9
  const exhGain = (prevLevel < 7 && level >= 7 ? 1 : 0) + (prevLevel < 9 && level >= 9 ? 1 : 0);
  if (exhGain > 0 && actor.update) {
    const curExh = Number(actor.system?.attributes?.exhaustion) || 0;
    const nextExh = Math.min(6, curExh + exhGain);
    if (nextExh > curExh) await actor.update({ "system.attributes.exhaustion": nextExh });
  }
  if (prevLevel < 9 && level >= 9 && globalThis.ChatMessage?.create) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: chatCard({
        icon: "fa-person-falling",
        title: `${actor.name} — ${loc("Engine.IntoxEffectName", { level })}`,
        body: `<p>${esc(loc("Engine.IntoxLevel9Warn"))} [[/save dex 10]]</p>`
      })
    });
  }
  return { points, level };
}

export async function adjustIntoxication(actor, delta) {
  if (!actor) return null;
  const current = getIntoxicationState(actor);
  return setIntoxicationLevel(actor, current.points + (Number(delta) || 0));
}

export async function recoverIntoxication(actor, levels = 1) {
  return adjustIntoxication(actor, -Math.abs(Number(levels) || 1));
}

async function removeWithdrawalEffect(actor, drugId) {
  const existing = actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.withdrawalEffect && e.flags?.[MODULE_ID]?.drugId === drugId);
  if (existing?.delete) await existing.delete();
}

export function withdrawalEffectChanges(riskKey) {
  const map = WITHDRAWAL_PENALTY_DEFAULTS[riskKey] ?? {};
  return Object.entries(map).map(([ab, val]) => aeChange(`system.abilities.${ab}.value`, "add", String(val)));
}

const mgSatiationDays = (days) => isMeatgrinder("drugs") ? Math.max(1, Math.ceil(Number(days) / 2)) : Number(days);
const mgDC = (dc) => Number(dc) + (isMeatgrinder("drugs") ? 2 : 0);

/** Lo que pide una adicción en esta mesa (la Picadora de carne la endurece): { dc, days }. */
export const addictionTerms = (a) => ({ dc: mgDC(a?.dc), days: mgSatiationDays(a?.satiationDays) });

export function expiredAddictions(actor, worldTime = game?.time?.worldTime) {
  if (worldTime == null) return [];
  const wt = Number(worldTime);
  if (!Number.isFinite(wt)) return [];
  const state = getIntoxicationState(actor);
  return Object.values(state.addictions ?? {}).filter(a => {
    if (!a?.addicted || !(Number(a.satiationDays) > 0)) return false;
    const elapsed = wt - Number(a.updatedAt ?? 0);
    return elapsed >= mgSatiationDays(a.satiationDays) * SECONDS_PER_DAY;
  });
}

export async function applyWithdrawalEffect(actor, drugId) {
  if (!actor || !drugId) return null;
  const state = getIntoxicationState(actor);
  const add = state.addictions?.[drugId];
  const entry = substanceOf(drugId);
  const risk = add?.risk ?? entry?.addiction;
  const spec = addictionRiskSpec(risk);
  if (!spec) return null;
  const isEs = game?.i18n?.lang !== "en";
  const changes = withdrawalEffectChanges(risk);
  const data = {
    name: loc("Engine.IntoxWithdrawalName", { drug: drugName(drugId) ?? drugId }),
    img: "icons/magic/unholy/silhouette-robe-evil-power.webp",
    description: isEs ? spec.esPenalty : spec.enPenalty,
    changes,
    disabled: false,
    flags: { [MODULE_ID]: { withdrawalEffect: true, drugId, risk } }
  };
  const existing = actor?.effects?.find?.(e => e.flags?.[MODULE_ID]?.withdrawalEffect && e.flags?.[MODULE_ID]?.drugId === drugId);
  if (existing?.update) {
    await existing.update(data);
    return existing;
  }
  if (actor?.createEmbeddedDocuments) {
    const created = await actor.createEmbeddedDocuments("ActiveEffect", [data]);
    return created?.[0] ?? null;
  }
  return null;
}

export async function recordAddictionState(actor, entry, addicted = true) {
  if (!actor || !entry?.addiction) return null;
  const spec = addictionRiskSpec(entry.addiction);
  if (!spec) return null;
  const state = getIntoxicationState(actor);
  const addictions = { ...state.addictions };
  addictions[entry.id] = {
    id: entry.id,
    risk: entry.addiction,
    dc: spec.dc,
    satiationDays: spec.satiationDays,
    addicted: Boolean(addicted),
    updatedAt: game?.time?.worldTime ?? 0,
    warnedAt: null
  };
  await actor.setFlag?.(MODULE_ID, "intoxication", { ...state, addictions });
  if (addicted) await removeWithdrawalEffect(actor, entry.id);
  return addictions[entry.id];
}

export async function clearAddictionState(actor, drugId) {
  if (!actor || !drugId) return null;
  const state = getIntoxicationState(actor);
  const addictions = { ...state.addictions };
  delete addictions[drugId];
  // `setFlag` mezcla lo nuevo con lo guardado: guardar la lista sin ella no la quita. Se borra su clave.
  if (typeof actor.unsetFlag === "function") await actor.unsetFlag(MODULE_ID, `intoxication.addictions.${drugId}`);
  else await actor.setFlag?.(MODULE_ID, "intoxication", { ...state, addictions });
  await removeWithdrawalEffect(actor, drugId);
  return addictions;
}

export async function checkAddictionWithdrawals(actor, { worldTime = game?.time?.worldTime, notify = true } = {}) {
  if (!actor || worldTime == null) return [];
  const due = expiredAddictions(actor, worldTime).filter(a => !(a.warnedAt != null && Number(a.warnedAt) >= Number(a.updatedAt ?? 0)));
  if (!due.length) return [];
  const state = getIntoxicationState(actor);
  const addictions = { ...state.addictions };
  for (const a of due) {
    addictions[a.id] = { ...addictions[a.id], warnedAt: Number(worldTime) };
  }
  await actor.setFlag?.(MODULE_ID, "intoxication", { ...state, addictions });

  if (notify && globalThis.ChatMessage?.create) {
    const isEs = game?.i18n?.lang !== "en";
    for (const a of due) {
      const spec = addictionRiskSpec(a.risk ?? substanceOf(a.id)?.addiction);
      const penalty = spec ? (isEs ? spec.esPenalty : spec.enPenalty) : "";
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: chatCard({
          icon: "fa-pills",
          title: `${actor.name} — ${loc("Engine.IntoxWithdrawalTitle")}`,
          body: `<p>${esc(loc("Engine.IntoxWithdrawalBody", { days: mgSatiationDays(a.satiationDays), drug: drugName(a.id) ?? a.id, dc: mgDC(a.dc), penalty }))} [[/save con ${esc(mgDC(a.dc))}]]</p>`
            + `<div class="aa-chat-actions" style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">`
            + `<button type="button" data-aa-intox-act="withdrawal" data-actor-uuid="${esc(actor.uuid)}" data-drug-id="${esc(a.id)}" style="flex:1;padding:3px 6px;font-size:12px">${esc(loc("Engine.IntoxWithdrawalBtn"))}</button>`
            + `<button type="button" data-aa-intox-act="clearAddict" data-actor-uuid="${esc(actor.uuid)}" data-drug-id="${esc(a.id)}" style="flex:1;padding:3px 6px;font-size:12px">${esc(loc("Engine.IntoxClearAddictBtn"))}</button>`
            + `</div>`
        })
      });
    }
  }
  return due;
}

/** Tarjeta de chat al consumir una bebida o droga (exportada para las pruebas). */
/** `asked`: la tarjeta de dnd5e ya pide esa misma salvación, así que esta no la repite. */
export function buildConsumptionCard(actor, item, entry, { asked = false } = {}) {
  const isEs = game?.i18n?.lang !== "en";
  const immunePoison = hasPoisonTrait(actor, "di");
  const resistPoison = hasPoisonTrait(actor, "dr");
  const feyImmune = (entry.id === "fey-wine" && isFeyOrElf(actor, true)) || (entry.id === "cannabis" && isFeyOrElf(actor, false));
  const abl = String(entry.saveAbility || "con").toUpperCase();
  const dc = mgDC(Number(entry.dc) || 10);
  const lines = [];

  if (entry.nonPotable) {
    lines.push(`<p><strong>${isEs ? "No potable (veneno):" : "Non-potable (poison):"}</strong> ${isEs ? "Ingerir más de 1 oz exige salvación" : "Ingesting more than 1 oz requires a save"} [[/save con ${esc(entry.poisonDC ?? dc)}]] — [[/damage 3d4 poison]]</p>`);
  } else if (feyImmune) {
    lines.push(`<p>${esc(loc("Engine.IntoxFeyImmune"))}</p>`);
  } else if (immunePoison && !entry.addiction) {
    lines.push(`<p>${esc(loc("Engine.IntoxImmune"))}</p>`);
  } else {
    const orcDC = entry.orcishRotgut ? mgDC(Number(entry.orcDC) || Number(entry.dc) - 2) : null;
    const orcNote = orcDC
      ? (isEs ? ` (CD ${orcDC} para orcos/semiorcos)` : ` (DC ${orcDC} for orcs/half-orcs)`)
      : "";
    const saveNote = (resistPoison
      ? loc("Engine.IntoxSaveResist", { abl, dc })
      : loc("Engine.IntoxSave", { abl, dc })) + orcNote;
    lines.push(`<p>${esc(saveNote)}${asked && dc === Number(entry.dc) ? "" : ` [[/save ${esc(entry.saveAbility || "con")} ${esc(dc)}]]`}</p>`);
  }
  if (entry.curesHangover) {
    lines.push(`<p><strong>${isEs ? "Antiresaca:" : "Hangover cure:"}</strong> ${isEs ? "Al intoxicarte elimina cualquier resaca y no deja resaca al terminar." : "On intoxication, ends any current hangover and causes no hangover when it fades."}</p>`);
  }

  if (!feyImmune && entry.intoxLevel > 0) {
    lines.push(`<p>${esc(loc("Engine.IntoxGain", { gain: entry.intoxLevel }))}</p>`);
  }
  if (!feyImmune && entry.addiction) {
    const spec = addictionRiskSpec(entry.addiction);
    const riskLabel = loc(`Engine.AddictionRisk.${entry.addiction}`);
    const pen = isEs ? spec.esPenalty : spec.enPenalty;
    const addDc = mgDC(spec.dc);
    const addDays = mgSatiationDays(spec.satiationDays);
    lines.push(`<p>${esc(loc("Engine.IntoxAddiction", { risk: riskLabel, dc: addDc, days: addDays, penalty: pen }))} [[/save con ${esc(addDc)}]]</p>`);
  }

  const effectSummary = isEs ? entry.esDesc : entry.enDesc;
  if (effectSummary && !feyImmune) {
    lines.push(`<p class="aa-muted" style="font-size:11.5px;margin-top:4px">${esc(effectSummary)}</p>`);
  }

  // Con alcohol, un solo botón tira y apunta lo que salga; los otros quedan para corregir a mano.
  const orc = entry.orcishRotgut && /\b(orc|orco|half-orc|semiorco)\b/i.test(String(actor?.system?.details?.race?.name ?? actor?.system?.details?.race ?? ""));
  const drinkBtn = !feyImmune && !immunePoison && !entry.addiction && !entry.nonPotable && entry.intoxLevel > 0
    ? `<button type="button" data-aa-drink data-actor-uuid="${esc(actor.uuid)}" data-dc="${esc(orc ? mgDC(Number(entry.orcDC) || dc) : dc)}" data-level="${esc(entry.intoxLevel)}"${entry.curesHangover ? ' data-cures="1"' : ""} style="flex:1 1 100%;padding:3px 6px;font-size:12px"><i class="fa-solid fa-dice-d20"></i> ${esc(loc("Engine.DrinkBtn"))}</button>`
    : "";
  const intoxBtns = !feyImmune && (!immunePoison || entry.addiction) && entry.intoxLevel > 0
    ? `<button type="button" data-aa-intox-act="add" data-actor-uuid="${esc(actor.uuid)}" data-delta="${esc(entry.intoxLevel)}" style="flex:1;padding:3px 6px;font-size:12px">+${esc(entry.intoxLevel)} ${esc(loc("Engine.IntoxLevelShort"))}</button>
       <button type="button" data-aa-intox-act="recover" data-actor-uuid="${esc(actor.uuid)}" data-delta="1" style="flex:1;padding:3px 6px;font-size:12px">-1 ${esc(loc("Engine.IntoxLevelShort"))}</button>`
    : "";
  const addictBtns = !feyImmune && entry.addiction
    ? `<button type="button" data-aa-intox-act="addict" data-actor-uuid="${esc(actor.uuid)}" data-drug-id="${esc(entry.id)}" style="flex:1;padding:3px 6px;font-size:12px">${esc(loc("Engine.IntoxAddictBtn"))}</button>
       <button type="button" data-aa-intox-act="clearAddict" data-actor-uuid="${esc(actor.uuid)}" data-drug-id="${esc(entry.id)}" style="flex:1;padding:3px 6px;font-size:12px">${esc(loc("Engine.IntoxClearAddictBtn"))}</button>`
    : "";
  const extraDrugBtns = (!feyImmune && entry.id === "coca-leaf")
    ? `<button type="button" data-aa-intox-act="cocaTempHp" data-actor-uuid="${esc(actor.uuid)}" style="flex:1;padding:3px 6px;font-size:12px">${esc(loc("Engine.CocaTempHpBtn"))}</button>
       <button type="button" data-aa-intox-act="cocaCrash" data-actor-uuid="${esc(actor.uuid)}" style="flex:1;padding:3px 6px;font-size:12px">${esc(loc("Engine.CocaCrashBtn"))}</button>`
    : "";
  const actions = (drinkBtn || intoxBtns || addictBtns || extraDrugBtns)
    ? `<div class="aa-chat-actions" style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">${drinkBtn}${intoxBtns}${addictBtns}${extraDrugBtns}</div>`
    : "";

  return chatCard({
    icon: "fa-wine-glass",
    title: `${item.name} — ${actor.name}`,
    body: `${lines.join("")}${actions}`
  });
}

function bindCardButtons(html) {
  const root = html?.[0] ?? html;
  if (!root?.querySelectorAll) return;
  for (const btn of root.querySelectorAll("[data-aa-intox-act]")) {
    if (btn.dataset.aaBound) continue;
    btn.dataset.aaBound = "1";
    btn.addEventListener("click", async (ev) => {
      ev.preventDefault();
      const act = btn.dataset.aaIntoxAct;
      const uuid = btn.dataset.actorUuid;
      const delta = Number(btn.dataset.delta) || 1;
      const doc = uuid ? await fromUuid(uuid).catch(() => null) : null;
      const actor = doc?.actor ?? doc;
      if (!actor) return;
      if (!actor.isOwner && !game.user?.isGM) {
        ui.notifications?.error?.(loc("Errors.notOwner"));
        return;
      }
      const drugId = btn.dataset.drugId;
      const drug = drugName(drugId) ?? drugId;
      if (act === "addict" && substanceOf(drugId)) {
        await recordAddictionState(actor, substanceOf(drugId), true);
        ui.notifications?.info?.(loc("Engine.IntoxAddictedToast", { name: actor.name, drug }));
        return;
      }
      if (act === "clearAddict" && drugId) {
        await clearAddictionState(actor, drugId);
        ui.notifications?.info?.(loc("Engine.IntoxClearedAddictToast", { name: actor.name, drug }));
        return;
      }
      if (act === "withdrawal" && drugId) {
        await applyWithdrawalEffect(actor, drugId);
        ui.notifications?.warn?.(loc("Engine.IntoxWithdrawalApplied", { name: actor.name, drug }));
        return;
      }
      if (act === "cocaTempHp") {
        const roll = await new Roll("2d4").evaluate();
        const curTemp = Number(actor.system?.attributes?.hp?.temp) || 0;
        const gained = Math.max(curTemp, roll.total);
        if (actor.update) await actor.update({ "system.attributes.hp.temp": gained });
        ui.notifications?.info?.(loc("Engine.CocaTempHp", { name: actor.name, n: roll.total, now: gained }));
        return;
      }
      if (act === "cocaCrash") {
        const roll = await new Roll("1d3").evaluate();
        const curHp = Number(actor.system?.attributes?.hp?.value) || 0;
        if (actor.update) {
          await actor.update({
            "system.attributes.hp.temp": 0,
            "system.attributes.hp.value": Math.max(0, curHp - roll.total)
          });
        }
        if (actor.createEmbeddedDocuments) {
          await actor.createEmbeddedDocuments("ActiveEffect", [{
            name: loc("Engine.CocaCrashEffect"),
            img: "icons/magic/unholy/silhouette-robe-evil-power.webp",
            duration: { seconds: 3600 },
            disabled: false,
            changes: [aeChange("system.bonuses.abilities.save", "add", "-1")],
            flags: { [MODULE_ID]: { cocaCrash: true } }
          }]);
        }
        ui.notifications?.warn?.(loc("Engine.CocaCrash", { name: actor.name, n: roll.total }));
        return;
      }
      const next = act === "recover"
        ? await recoverIntoxication(actor, delta)
        : await adjustIntoxication(actor, delta);
      if (next) {
        ui.notifications?.info?.(loc("Engine.IntoxUpdated", { name: actor.name, level: next.level }));
      }
    });
  }
}

export function registerIntoxication() {
  Hooks.on("dnd5e.postUseActivity", async (activity) => {
    try {
      const item = activity?.item;
      const actor = item?.actor;
      if (!item || !actor) return;
      const entry = resolveIntoxEntry(item);
      if (!entry) return;
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: buildConsumptionCard(actor, item, entry, { asked: activity.type === "save" })
      });
    } catch (err) {
      console.error(`${MODULE_ID} | intoxication postUseActivity`, err);
    }
  });

  Hooks.on("dnd5e.preRollSkill", (config) => {
    try {
      const actor = config?.subject;
      const skill = config?.skill;
      if (!actor || !skill) return;
      const { level } = getIntoxicationState(actor);
      if (level <= 0) return;
      const loseProf = (level >= 1 && CHA_SKILLS.has(skill))
        || (level >= 2 && INT_WIS_SKILLS.has(skill))
        || (level >= 5 && PHY_SKILLS.has(skill))
        || level >= 8;
      // dnd5e 6 monta los datos de la tirada después y respeta los que ya traiga: «@prof» queda en 0.
      if (loseProf && config.rolls?.[0]) config.rolls[0].data = { ...(config.rolls[0].data ?? {}), prof: 0 };
    } catch (err) { console.warn(`${MODULE_ID} | intoxicación`, err); }
  });

  Hooks.on("dnd5e.restCompleted", async (actor, result) => {
    try {
      // dnd5e avisa del descanso solo en el cliente que lo hace: esperar al del DJ dejaba a los jugadores borrachos.
      if (!actor?.isOwner) return;
      const state = getIntoxicationState(actor);
      if (state.points > 0) {
        if (result?.longRest) {
          await setIntoxicationLevel(actor, 0);
        } else {
          await recoverIntoxication(actor, 1);
        }
      }
      if (result?.longRest) await checkAddictionWithdrawals(actor);
      const activeAdd = Object.values(state.addictions ?? {}).filter(a => a?.addicted);
      if (result?.longRest && activeAdd.length && globalThis.ChatMessage?.create) {
        const list = activeAdd.map(a => {
          return `${esc(drugName(a.id) ?? a.id)} ([[/save con ${mgDC(a.dc)}]], ${mgSatiationDays(a.satiationDays)}d)`;
        }).join(", ");
        await ChatMessage.create({
          speaker: ChatMessage.getSpeaker({ actor }),
          content: chatCard({
            icon: "fa-pills",
            title: `${actor.name} — ${loc("Engine.IntoxAddictRestTitle")}`,
            body: `<p>${loc("Engine.IntoxAddictRestBody", { list })}</p>`
          })
        });
      }
    } catch (err) {
      console.error(`${MODULE_ID} | intoxication restCompleted`, err);
    }
  });

  Hooks.on("updateWorldTime", async (worldTime) => {
    try {
      const isActiveGM = game.users?.activeGM ? game.users.activeGM.isSelf : game.user?.isGM;
      if (!isActiveGM) return;
      for (const actor of game.actors ?? []) {
        if (actor?.flags?.[MODULE_ID]?.intoxication?.addictions) {
          await checkAddictionWithdrawals(actor, { worldTime });
        }
      }
    } catch (err) {
      console.error(`${MODULE_ID} | intoxication updateWorldTime`, err);
    }
  });

  Hooks.on("renderChatMessageHTML", (_msg, html) => bindCardButtons(html));
  registerHeridasGravesAddictions();
}

/** Registra las adicciones activas de Armas Ampliadas como afecciones tratables en Heridas Graves (si está activo). */
export function registerHeridasGravesAddictions() {
  const hg = globalThis.game?.modules?.get?.("heridas-graves");
  const affApi = hg?.active ? hg.api?.afflictions : null;
  if (typeof affApi?.register !== "function") return false;
  const currentDay = () => Math.floor((Number(globalThis.game?.time?.worldTime) || 0) / SECONDS_PER_DAY);
  affApi.register({
    id: MODULE_ID,
    label: loc("Engine.HgAddictionProvider"),
    list: (actor) => {
      const state = getIntoxicationState(actor);
      const day = currentDay();
      return Object.entries(state.addictions ?? {})
        .filter(([, a]) => Boolean(a?.addicted))
        .map(([drugId, a]) => {
          const entry = substanceOf(drugId);
          const risk = a.risk ?? entry?.addiction ?? "medium";
          const effs = Array.isArray(actor?.effects) ? actor.effects : (actor?.effects?.list ?? [...(actor?.effects ?? [])]);
          const hasWithdrawal = effs.some(e => Boolean(e?.flags?.[MODULE_ID]?.withdrawalEffect) && e?.flags?.[MODULE_ID]?.drugId === drugId);
          const name = drugName(drugId) ?? drugId;
          const hgMg = Boolean(affApi?.isMeatgrinder?.() || globalThis.game?.modules?.get("heridas-graves")?.api?.isMeatgrinder?.());
          const baseDc = Number(a.dc) || Number(entry?.dc) || 12;
          return {
            key: drugId,
            name,
            dc: (isMeatgrinder("drugs") && !hgMg) ? baseDc + 2 : baseDc,
            stage: hasWithdrawal ? 2 : 1,
            maxStage: 2,
            icon: "fa-solid fa-pills",
            img: AD_ICONS[drugId] ?? "icons/consumables/potions/potion-bottle-corked-red.webp",
            // Sin `since`: la clínica lo enseña como un día y aquí solo hay segundos del reloj del mundo.
            addiction: true,
            summary: loc(hasWithdrawal ? "Engine.HgAddictionWithdrawal" : "Engine.HgAddictionSatiated", {
              risk: loc(`Engine.IntoxRisk.${risk}`),
              days: mgSatiationDays(a.satiationDays ?? 0)
            }),
            treated: a.treatedDay === day
          };
        });
    },
    treat: async (patient, key, { result } = {}) => {
      const state = getIntoxicationState(patient);
      const add = state.addictions?.[key];
      if (!add?.addicted) return;
      const name = drugName(key) ?? key;
      const day = currentDay();
      if (result === "improve") {
        await clearAddictionState(patient, key);
        await affApi.log?.(patient, loc("Engine.HgAddictionCured", { name }), { tone: "good" });
      } else if (result === "advantage") {
        await removeWithdrawalEffect(patient, key);
        const now = Number(globalThis.game?.time?.worldTime) || 0;
        const addictions = { ...state.addictions, [key]: { ...add, updatedAt: now, lastDoseTime: now, warnedAt: null, treatedDay: day } };
        await patient.setFlag?.(MODULE_ID, "intoxication", { ...state, addictions });
        await affApi.log?.(patient, loc("Engine.HgAddictionStabilized", { name }), { tone: "good" });
      } else if (result === "botch") {
        await applyWithdrawalEffect(patient, key);
        const addictions = { ...state.addictions, [key]: { ...add, treatedDay: day } };
        await patient.setFlag?.(MODULE_ID, "intoxication", { ...state, addictions });
        await affApi.log?.(patient, loc("Engine.HgAddictionWorsened", { name }), { tone: "bad" });
      } else {
        const addictions = { ...state.addictions, [key]: { ...add, treatedDay: day } };
        await patient.setFlag?.(MODULE_ID, "intoxication", { ...state, addictions });
      }
    }
  });
  return true;
}

