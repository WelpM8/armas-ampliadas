/**
 * Pruebas del módulo dentro de Foundry (2.7.9). Comprueban, con el mundo de verdad, que lo importante funciona:
 * entorno, datos, propiedades de armas por el motor de combate, recubrimientos (aceites, hierbas, venenos),
 * intoxicación y Herbolario. Las pruebas de motor usan un personaje temporal que se borra al terminar, y las tarjetas
 * que generan no llegan al chat. No cambian nada del mundo (ni la hora, ni otros personajes).
 */
import { reactNow } from "./engine/reactions.mjs";
import { MODULE_ID, VERSION, loc } from "./constants.mjs";
import { CATALOG, byId } from "./data/catalog.mjs";
import { PROPERTIES } from "./data/properties.mjs";
import { WEAPON_OIL_BY_ID } from "./data/weapon-oils.mjs";
import { buildGear, buildItem } from "./build.mjs";
import { RIVAL_KITS } from "./data/rival-kits.mjs";
import { pickStyles, rankWeapons, wantsFromText } from "./data/weapon-styles.mjs";
import { armRival, disarmRival } from "./engine/rivals.mjs";
import { BREWS } from "./data/brews.mjs";
import { GEAR } from "./data/gear.mjs";
import { FAULTS } from "./data/misfires.mjs";
import { faultsOf, isBroken, mend, misfireInfo, needsCare } from "./engine/misfire.mjs";
import { manaPick, manaSlots, manaUpdate } from "./data/mana.mjs";
import { brewAfter, cleanse, onBrewEnd } from "./engine/brews.mjs";
import { isAuthority } from "./socket.mjs";
import { HERB_COATINGS } from "./herbolario/data/herb-coatings.mjs";
import { HAMUND_HERBS, HERBS_BY_ID } from "./herbolario/data/hamund-herbs.mjs";
import { ITEMS_PACK, herbalCompendiumId } from "./herbolario/items-pack.mjs";
import { AD_HERB_ITEMS, ad_herbItemData } from "./herbolario/data/amethyst-dragon-herbalism.mjs";
import { adUseOf } from "./herbolario/data/amethyst-dragon-uses.mjs";
import { buildHerbEffectData } from "./herbolario/data/hamund-effects.mjs";
import { HM_BY_ID } from "./herbolario/data/herbal-medicine.mjs";
import { giveHamundHerb, identifyHamundHerb, isHerbIdentified } from "./herbolario/hamund.mjs";
import { MEND, dentArmor, restoreArmor, shredArmor } from "./engine/armor-wear.mjs";
import { onBuildAttack } from "./engine/attack.mjs";
import { onBuildDamage, onDamageRolled, onPreDamage } from "./engine/damage.mjs";
import { coatWeaponWithOil, expireOilsForActor } from "./engine/oils.mjs";
import { applyHerbCoating, expireHerbCoatings } from "./engine/herb-coatings.mjs";
import { POISON_BY_ID, coatWeaponWithPoison, isCoatablePoison } from "./engine/poisons.mjs";
import { ALCOHOL } from "./data/alcohol-drugs.mjs";
import { applyHangover, cureHangover, drink, drinkingStatus } from "./engine/drinking.mjs";
import { adjustIntoxication, clearAddictionState, getIntoxicationState, recordAddictionState, recoverIntoxication, setIntoxicationLevel } from "./engine/intoxication.mjs";
import { touched } from "./engine/util.mjs";
import { SRD_FORMS, SRD_SPELLS } from "./data/srd-refs.mjs";
import { statesOf, toolsOf, upgradesOf } from "./apps/hud.mjs";
import { TERRAINS, applyFirearmBrand, applyFirearmQuality, applyUpgrade, removeFirearmBrand, removeUpgrade, upgradeOptions, upgradePlan } from "./upgrades.mjs";
import { applyMaterial, materialOptions, materialPlan, removeMaterial } from "./materials.mjs";
import { enchant, enchantPlan } from "./enchant.mjs";
import { applyArcane, arcaneOptions, arcanePlan, disenchant } from "./arcane.mjs";
import { applyNybor, nyborOptions, nyborPlan, removeNybor } from "./nybor.mjs";
import { applyRunestone, removeRunestone, runestoneOptions, runestonePlan } from "./runestones.mjs";
import { applyBrand, eligibleBrands, removeBrand } from "./brands.mjs";
import { BRAND_MILESTONES } from "./data/brands.mjs";
import { LL_BRANDS } from "./data/locked-loaded.mjs";
import { PROP } from "./data/properties.mjs";

export const DIAG_GROUPS = ["env", "data", "props", "forge", "coat", "brews", "rivals", "intox", "herb"];
const PACKS = ["armas", "armaduras", "municion", "conjuros", "equipo", "materiales", "paquetes", "tablas", "manual", ITEMS_PACK];
const TABLE_MODULES = ["midi-qol", "dae", "automated-conditions-5e", "flash-rolls-5e", "bg3-hud-core", "bg3-hud-dnd5e", "elkan5e", "tidy5e-sheet", "item-piles", "expedicion-chult", "heridas-graves"];

const pass = (detail = "") => ({ status: "pass", detail });
const fail = (detail = "") => ({ status: "fail", detail });
const warn = (detail = "") => ({ status: "warn", detail });
const skip = (detail = "") => ({ status: "skip", detail });
const wait = (ms) => new Promise(r => setTimeout(r, ms));
/** Dónde saltó un error: el primer archivo del módulo en la pila (o el primero que haya), como «engine/poisons.mjs:114». */
export function errWhere(err) {
  const lines = String(err?.stack ?? "").split("\n").slice(1);
  const pick = lines.find(l => /armas-ampliadas\/scripts\//.test(l)) ?? lines.find(l => /\.m?js:\d+/.test(l));
  const m = pick?.match(/(?:armas-ampliadas\/scripts\/)?([\w./-]+\.m?js):(\d+)/);
  return m ? `${m[1].split("/").slice(-2).join("/")}:${m[2]}` : "";
}
const errText = (err) => { const msg = String(err?.message ?? err).split("\n")[0].slice(0, 200); const at = errWhere(err); return at ? `${msg} (${at})` : msg; };


/* ---------- Forja: aplicar cada opción a una pieza limpia, pasarla por el motor y quitarla ---------- */

const actIds = (i) => { const a = i?.system?.activities; if (!a) return []; return (a instanceof Map ? [...a.keys()] : Object.keys(a)).sort(); };
/** Lo que una mejora, material o encantamiento puede cambiar de la pieza (y quitarlo debe dejar como estaba). */
function sigOf(i) {
  const d = i?.system?.damage?.base;
  return {
    name: i?.name ?? "",
    props: [...(i?.system?.properties ?? [])].sort().join(","),
    damage: d ? `${d.number ?? ""}d${d.denomination ?? ""}${d.bonus ? `+${d.bonus}` : ""} ${[...(d.types ?? [])].sort().join("/")}` : "",
    price: String(i?.system?.price?.value ?? ""),
    weight: String(i?.system?.weight?.value ?? i?.system?.weight ?? ""),
    armor: String(i?.system?.armor?.value ?? ""),
    strength: String(i?.system?.strength ?? ""),
    range: `${i?.system?.range?.value ?? ""}/${i?.system?.range?.long ?? ""}/${i?.system?.range?.reach ?? ""}`,
    magicalBonus: `${Number(i?.system?.magicalBonus) || 0}/${Number(i?.system?.armor?.magicalBonus) || 0}`,
    attunement: String(i?.system?.attunement || ""),
    activities: actIds(i).join(","),
    effects: String(i?.effects?.size ?? i?.effects?.length ?? 0)
  };
}
function sigDiff(a, b) {
  const out = [];
  for (const k of Object.keys(a)) {
    if (a[k] === b[k]) continue;
    if (k === "props" || k === "activities") {
      const A = new Set(a[k].split(",").filter(Boolean)), B = new Set(b[k].split(",").filter(Boolean));
      const plus = [...B].filter(x => !A.has(x)), minus = [...A].filter(x => !B.has(x));
      out.push(`${k} ${plus.map(x => `+${x}`).concat(minus.map(x => `−${x}`)).join(" ")}`);
    } else out.push(`${k} «${a[k]}» → «${b[k]}»`);
  }
  return out.join("; ");
}
const flagSet = (v) => Array.isArray(v) ? v.length > 0 : Boolean(v);

/** El motor de combate y el HUD con la pieza tal como está (lanza si algo revienta). */
function engineSmoke(actor, item) {
  if (item.type === "weapon") {
    const acts = item.system?.activities?.contents ?? [...(item.system?.activities?.values?.() ?? [])];
    const subject = acts.find(a => a?.type === "attack") ?? { item, actor, type: "attack" };
    const types = [...(item.system?.damage?.base?.types ?? ["slashing"])];
    onBuildAttack({ subject }, { parts: ["@mod"], options: {}, data: {}, subject });
    onPreDamage({ subject, rolls: [{ parts: ["1d8", "@mod"], options: { type: types[0] ?? "slashing", types, properties: [...(item.system?.properties ?? [])] }, data: {} }] });
    onBuildDamage({ subject }, { parts: ["1d8", "@mod"], options: { type: types[0] ?? "slashing", types }, data: {} }, 0);
    toolsOf(item);
  }
  statesOf(actor, item);
  upgradesOf(actor, item);
}

/**
 * Prueba una lista de casos sobre una pieza: { label, plan()→error|null, apply(item), remove(item)|null, flag, cleared(item)? }.
 * Cada caso: pieza limpia → aplicar → algo cambia → motor → quitar → la pieza queda como estaba y sin la marca.
 * Devuelve { tested, skipped, errors[] }.
 */
async function forgeCases(actor, baseData, makeCases, onCase) {
  const create = async () => (await actor.createEmbeddedDocuments("Item", [baseData]))[0];
  let item = await create();
  const cases = makeCases(item);
  const res = { tested: 0, skipped: 0, errors: [] };
  for (const c of cases) {
    onCase?.(`${baseData.name} · ${c.label}`);
    const planErr = c.plan?.(item);
    if (planErr) { res.skipped++; continue; }
    const before = sigOf(item);
    let dirty = false;
    try {
      dirty = true;
      await c.apply(item);
      item = actor.items?.get?.(item.id) ?? item;
      if (sigDiff(before, sigOf(item)) === "" && !(c.flag && flagSet(item.flags?.[MODULE_ID]?.[c.flag]))) throw new Error(loc("Diag.NoChange"));
      engineSmoke(actor, item);
      if (c.remove) {
        await c.remove(item);
        item = actor.items?.get?.(item.id) ?? item;
        const diff = sigDiff(before, sigOf(item));
        if (diff) throw new Error(loc("Diag.NotRestored", { diff }));
        const left = c.cleared ? !c.cleared(item) : (c.flag && flagSet(item.flags?.[MODULE_ID]?.[c.flag]));
        if (left) throw new Error(loc("Diag.FlagLeft", { flag: c.flag }));
        dirty = false;
      }
      res.tested++;
    } catch (err) {
      res.errors.push(`${baseData.name} · ${c.label}: ${errText(err)}`);
    }
    if (dirty) { await item.delete?.(); item = await create(); }
  }
  await item.delete?.();
  return res;
}

const DMG = "fire", CREATURE = "undead";
const choiceFor = (kind) => (kind === "damage" || kind === "element" ? DMG : kind === "creature" ? CREATURE : null);

/** Piezas base del catálogo para la Forja (las que haya). */
function forgeBases() {
  const build = (pred) => { const e = CATALOG.find(pred); try { return e ? buildItem(e) : null; } catch { return null; } };
  return {
    melee: build(e => e.id === "longsword") ?? build(e => e.kind === "weapon" && /M$/.test(e.type ?? "")),
    ranged: build(e => e.id === "longbow"),
    armor: build(e => e.id === "chain-mail"),
    shield: build(e => e.kind === "shield"),
    ammo: build(e => e.id === "arrows"),
    firearm: build(e => e.kind === "weapon" && e.book === "lockedLoaded")
  };
}

function summarize(res, n) {
  const all = res.reduce((a, r) => ({ tested: a.tested + r.tested, skipped: a.skipped + r.skipped, errors: a.errors.concat(r.errors) }), { tested: 0, skipped: 0, errors: [] });
  if (all.errors.length) return fail(`${all.errors.slice(0, 5).join(" | ")}${all.errors.length > 5 ? ` (+${all.errors.length - 5})` : ""} · ${loc("Diag.ForgeDetail", { n: all.tested, skipped: all.skipped })}`);
  if (!all.tested && !n) return skip();
  return pass(loc("Diag.ForgeDetail", { n: all.tested, skipped: all.skipped }));
}

const defaultCreateActor = (data) => globalThis.Actor?.implementation?.create?.(data) ?? globalThis.Actor?.create?.(data);

/**
 * Ejecuta las pruebas. Devuelve [{ group, key, status: "pass"|"fail"|"warn"|"skip", detail }].
 * `createActor` se puede cambiar (las pruebas del repo lo hacen); `onProgress(n)` avisa de cada prueba hecha.
 */
export async function runDiagnostics({ createActor = defaultCreateActor, onProgress = null } = {}) {
  const out = [];
  const check = async (group, key, fn) => {
    let r;
    try { r = await fn(); } catch (err) { r = fail(errText(err)); }
    out.push({ group, key, ...(r ?? pass()) });
    onProgress?.(out.length);
  };

  // Las tarjetas que generan las pruebas no salen al chat.
  const CM = globalThis.ChatMessage;
  const ownCreate = CM ? Object.getOwnPropertyDescriptor(CM, "create") : null;
  const captured = [];
  if (CM) CM.create = async (data) => { captured.push(data); return data; };

  let actor = null;
  try {
    /* ---------- Entorno ---------- */
    await check("env", "versions", () => {
      const mod = game.modules?.get?.(MODULE_ID)?.version;
      const sys = game.system?.version ?? "?";
      const detail = `Foundry ${game.version ?? "?"} · dnd5e ${sys} · ${loc("Diag.ModuleVersion", { v: mod ?? "?" })}`;
      if (mod && mod !== VERSION) return fail(`${detail} · ${loc("Diag.VersionMismatch", { code: VERSION })}`);
      if (globalThis.foundry?.utils?.isNewerVersion?.("6.0.0", sys)) return warn(`${detail} · ${loc("Diag.OldSystem")}`);
      return pass(detail);
    });
    await check("env", "conflict", () => (game.modules?.get?.("herbolario-y-alquimia")?.active ? fail(loc("Diag.ConflictActive")) : pass()));
    await check("env", "tableModules", () => {
      const on = TABLE_MODULES.map(id => game.modules?.get?.(id)).filter(m => m?.active).map(m => `${m.title ?? m.id} ${m.version ?? ""}`.trim());
      return pass(on.length ? on.join(" · ") : loc("Diag.NoneActive"));
    });
    await check("env", "api", () => {
      const AA = globalThis.ArmasAmpliadas ?? {};
      const HA = globalThis.HerbolarioAlquimia ?? {};
      const need = { "ArmasAmpliadas.recoverIntoxication": AA.recoverIntoxication, "ArmasAmpliadas.setWet": AA.setWet, "HerbolarioAlquimia.openHerbalism": HA.openHerbalism, "HerbolarioAlquimia.hamund.rollBiomeHerb": HA.hamund?.rollBiomeHerb };
      const missing = Object.entries(need).filter(([, f]) => typeof f !== "function").map(([k]) => k);
      return missing.length ? fail(missing.join(", ")) : pass(loc("Diag.ApiOk"));
    });

    /* ---------- Datos ---------- */
    await check("data", "poisons", () => {
      const all = Object.values(POISON_BY_ID);
      const bad = all.filter(p => !Array.isArray(p.delivery) || !p.delivery.length).map(p => p.id);
      const injury = all.filter(p => p.delivery?.includes("injury")).length;
      return bad.length ? fail(bad.join(", ")) : pass(loc("Diag.PoisonsDetail", { n: all.length, injury }));
    });
    await check("data", "oils", () => {
      const all = Object.values(WEAPON_OIL_BY_ID);
      const bad = all.filter(o => !o.baseKey || !o.tier).map(o => o.id);
      return bad.length ? fail(bad.join(", ")) : pass(loc("Diag.Count", { n: all.length }));
    });
    await check("data", "herbCoatings", () => {
      const ids = Object.keys(HERB_COATINGS);
      const bad = ids.filter(id => !HERBS_BY_ID[id]);
      return bad.length ? fail(bad.join(", ")) : pass(loc("Diag.Count", { n: ids.length }));
    });
    await check("data", "packs", () => {
      if (!game.packs?.get) return skip();
      const missing = PACKS.filter(p => !game.packs.get(`${MODULE_ID}.${p}`));
      return missing.length ? fail(missing.join(", ")) : pass(loc("Diag.Count", { n: PACKS.length }));
    });
    // Los objetos mágicos lanzan conjuros e invocan criaturas de los compendios del sistema: que estén donde se espera.
    await check("data", "srd", async () => {
      const want = { spells: [], spells24: [], monsters: Object.entries(SRD_FORMS) };
      for (const [k, [id, , pack = "spells"]] of Object.entries(SRD_SPELLS)) want[pack].push([k, id]);
      const missing = [];
      for (const [name, list] of Object.entries(want)) {
        const pack = game.packs?.get?.(`dnd5e.${name}`);
        if (!pack) { if (list.length) missing.push(`dnd5e.${name}`); continue; }
        const ids = new Set([...(await pack.getIndex?.() ?? [])].map(e => e._id));
        missing.push(...list.filter(([, id]) => !ids.has(id)).map(([k]) => k));
      }
      if (!game.packs?.get?.("dnd5e.spells")) return skip(loc("Diag.NoPack"));
      return missing.length ? fail(missing.join(", ")) : pass(loc("Diag.Count", { n: Object.values(want).flat().length }));
    });
    await check("data", "lang", () => {
      if (!game.i18n?.has) return skip();
      const keys = [...PROPERTIES.map(p => `AA.Prop.${p.key}`), "AA.Coat.SaveCard", "AA.Coat.HitCreature", "AA.Hud.CoatBtn", "AA.Diag.Title"];
      const missing = keys.filter(k => !game.i18n.has(k));
      return missing.length ? fail(`${game.i18n.lang}: ${missing.slice(0, 12).join(", ")}${missing.length > 12 ? "…" : ""}`) : pass(loc("Diag.LangDetail", { lang: game.i18n.lang, n: keys.length }));
    });

    /* ---------- Herbolario ---------- */
    await check("herb", "compendium", async () => {
      const pack = game.packs?.get?.(`${MODULE_ID}.${ITEMS_PACK}`);
      if (!pack) return skip(loc("Diag.NoPack"));
      const index = await pack.getIndex?.();
      const ids = new Set([...(index ?? [])].map(e => e._id));
      if (!ids.size) return warn(loc("Diag.EmptyPack"));
      const missing = HAMUND_HERBS.filter(h => !ids.has(herbalCompendiumId("herb", h.id))).map(h => h.id);
      return missing.length ? fail(loc("Diag.HerbsMissing", { n: missing.length, list: missing.slice(0, 8).join(", ") })) : pass(loc("Diag.HerbsOk", { n: HAMUND_HERBS.length }));
    });

    /* ---------- Propiedades ---------- */
    await check("props", "registered", () => {
      const reg = globalThis.CONFIG?.DND5E?.itemProperties ?? {};
      const missing = PROPERTIES.filter(p => !reg[p.key]).map(p => p.key);
      return missing.length ? fail(missing.join(", ")) : pass(loc("Diag.Count", { n: PROPERTIES.length }));
    });

    // Personaje temporal para las pruebas de motor (se borra al final; si quedó uno de otra vez, se borra antes).
    for (const old of [...(game.actors ?? [])].filter(a => a?.flags?.[MODULE_ID]?.diagnostic)) await old.delete?.();
    actor = await createActor({ name: loc("Diag.ActorName"), type: "character", flags: { [MODULE_ID]: { diagnostic: true } } });
    if (!actor) throw new Error(loc("Diag.NoActor"));

    await check("props", "engine", async () => {
      // Un arma por propiedad (las mínimas para cubrirlas todas), tal como las crea el módulo.
      const seen = new Set(), picked = [];
      for (const entry of CATALOG.filter(e => e.kind === "weapon")) {
        let data;
        try { data = buildItem(entry); } catch { continue; }
        const props = (data.system?.properties ?? []).filter(p => String(p).startsWith("aa") && !seen.has(p));
        if (!props.length) continue;
        props.forEach(p => seen.add(p));
        picked.push(data);
      }
      const weapons = await actor.createEmbeddedDocuments("Item", picked);
      const errors = [];
      for (const item of weapons) {
        const acts = item.system?.activities?.contents ?? [...(item.system?.activities?.values?.() ?? [])];
        const subject = acts.find(a => a?.type === "attack") ?? { item, actor, type: "attack" };
        const types = [...(item.system?.damage?.base?.types ?? ["slashing"])];
        try {
          onBuildAttack({ subject }, { parts: ["@mod"], options: {}, data: {}, subject });
          onPreDamage({ subject, rolls: [{ parts: ["1d8", "@mod"], options: { type: types[0], types, properties: [...(item.system?.properties ?? [])] }, data: {} }] });
          onBuildDamage({ subject }, { parts: ["1d8", "@mod"], options: { type: types[0], types }, data: {} }, 0);
          statesOf(actor, item);
          toolsOf(item);
        } catch (err) {
          errors.push(`${item.name}: ${errText(err)}`);
        }
      }
      return errors.length ? fail(errors.slice(0, 6).join(" | ") + (errors.length > 6 ? ` (+${errors.length - 6})` : ""))
        : pass(loc("Diag.PropsDetail", { n: weapons.length, props: seen.size }));
    });


    /* ---------- Forja ---------- */
    const bases = forgeBases();
    const on = (label) => onProgress?.(out.length, label);
    const runOn = async (keys, makeCases, extraProps = []) => {
      const res = [];
      for (const k of keys) {
        if (!bases[k]) continue;
        const data = extraProps.length ? { ...bases[k], system: { ...bases[k].system, properties: [...new Set([...(bases[k].system?.properties ?? []), ...extraProps])] } } : bases[k];
        res.push(await forgeCases(actor, data, makeCases, on));
      }
      return res;
    };
    // Una reacción de serie: sabe cuándo ofrecerse (con Midi-QOL) y, al usarla, sube la CA.
    await check("props", "reactions", async () => {
      const [blade] = await actor.createEmbeddedDocuments("Item", [buildItem(CATALOG.find(e => [...(e.props ?? [])].includes("aaDefending")))]);
      const act = blade.system.activities?.get?.("aaDefending00000") ?? blade.system.activities?.aaDefending00000;
      const knows = !game.modules?.get?.("midi-qol")?.active || !!act?.useConditionText;
      const effect = await reactNow(actor, blade, "aaDefending00000"), change = (effect?.system?.changes ?? effect?.changes ?? [])[0];
      if (effect) await actor.deleteEmbeddedDocuments("ActiveEffect", [effect.id]);
      await blade.delete?.();
      return !knows ? fail(loc("Diag.NoWhen")) : change?.key === "system.attributes.ac.bonus" && Number(change.value) > 0 ? pass() : fail(loc("Diag.NotApplied"));
    });
    await check("forge", "upgrades", async () => summarize(await runOn(["melee", "ranged", "armor", "shield", "ammo", "firearm"], (item) => {
      const seen = new Set();
      return upgradeOptions(item).filter(d => !seen.has(d.key) && seen.add(d.key)).map(d => {
        const opt = d.optionKind === "terrain" ? TERRAINS[0] : null;
        return { label: d.key, plan: (i) => upgradePlan(actor, i, d.key, opt, false).error, apply: (i) => applyUpgrade(actor, i, d.key, opt, { pay: false }), remove: (i) => removeUpgrade(actor, i, d.key) };
      });
    })));
    // Una armadura abollada y rota baja la CA, y al repararla vuelve a ser la misma.
    await check("forge", "armorWear", async () => {
      const [armor] = await actor.createEmbeddedDocuments("Item", [{ ...bases.armor, system: { ...bases.armor.system, equipped: true, type: { ...bases.armor.system.type, value: "medium" } } }]);
      const ac = () => Number(armor.system.armor.value), start = ac(), name = armor.name;
      await dentArmor(actor); await dentArmor(actor); await shredArmor(actor);
      const worn = ac(), act = Boolean(armor.system.activities?.get?.(MEND) ?? armor.system.activities?.[MEND]);
      await restoreArmor(armor);
      const left = Boolean(armor.system.activities?.get?.(MEND) ?? armor.system.activities?.[MEND]);
      const ok = worn === start - 2 && act && ac() === start && armor.name === name && !left;
      const detail = loc("Diag.ArmorWearDetail", { start, worn, end: ac() });
      await armor.delete?.();
      return ok ? pass(detail) : fail(detail);
    });
    await check("forge", "materials", async () => summarize(await runOn(["melee", "ranged", "armor", "shield", "ammo", "firearm"], (item) =>
      materialOptions(item).map(m => ({
        label: m, flag: m.startsWith("fb_") ? "fbBody" : (m === "masterwork" || m === "masterforged" ? m : "material"),
        plan: (i) => materialPlan(actor, i, m, false, m === "dragonhide" ? DMG : null, false).error,
        apply: (i) => applyMaterial(i, m, m === "dragonhide" ? DMG : null),
        remove: m.startsWith("fb_") ? null : (i) => removeMaterial(i)
      })))));
    await check("forge", "enchants", async () => summarize(await runOn(["melee", "ranged"], () =>
      Object.keys(PROP).filter(k => PROP[k].kind === "enchant").map(k => {
        const ch = k === "aaElemental" || k === "aaExotic" ? (k === "aaExotic" ? "psychic" : DMG) : k === "aaSlaying" ? CREATURE : null;
        return { label: k, flag: "enchanted", plan: (i) => enchantPlan(actor, i, k, ch, "buy", false).error, apply: (i) => enchant(actor, i, k, ch, { mode: "buy", pay: false }), remove: null };
      }))));
    await check("forge", "arcane", async () => summarize(await runOn(["melee", "ranged", "armor", "shield", "ammo"], (item) =>
      arcaneOptions(item).map(d => ({
        label: d.key, flag: "arcane",
        plan: (i) => arcanePlan(actor, i, d.key, 0, choiceFor(d.choice), "buy", false).error,
        apply: (i) => applyArcane(actor, i, d.key, 0, choiceFor(d.choice), { mode: "buy", pay: false }),
        remove: (i) => disenchant(actor, i, { pay: false })
      })))));
    await check("forge", "nybor", async () => summarize(await runOn(["melee", "ranged", "armor", "shield", "ammo"], (item) =>
      nyborOptions(item).map(d => ({
        label: d.key, flag: "nybor",
        plan: (i) => nyborPlan(actor, i, d.key, "uncommon", choiceFor(d.choice), "buy", false).error,
        apply: (i) => applyNybor(actor, i, d.key, "uncommon", choiceFor(d.choice), { mode: "buy", pay: false }),
        remove: (i) => removeNybor(actor, i, d.key)
      })))));
    await check("forge", "runestones", async () => summarize(await runOn(["melee", "ranged", "armor", "shield", "ammo"], (item) =>
      runestoneOptions(item).map(d => ({
        label: d.key, flag: "runestone",
        plan: (i) => runestonePlan(actor, i, d.key, choiceFor(d.choice), "buy", false).error,
        apply: (i) => applyRunestone(actor, i, d.key, choiceFor(d.choice), { mode: "buy", pay: false }),
        remove: (i) => removeRunestone(actor, i)
      })), ["aaRunic"])));
    await check("forge", "brands", async () => summarize(await runOn(["melee", "ranged"], (item) =>
      BRAND_MILESTONES.flatMap(ms => eligibleBrands(item, ms).map(b => ({
        label: `${b.key} (${ms})`, flag: "brands",
        apply: (i) => applyBrand(actor, i, ms, b.key, b.choice ? DMG : null),
        remove: async (i) => { for (const lvl of [...BRAND_MILESTONES].reverse()) { const cur = actor.items?.get?.(i.id) ?? i; if ((cur.flags?.[MODULE_ID]?.brands ?? []).some(x => x.level === lvl)) await removeBrand(cur, lvl); } }
      }))))));
    await check("forge", "firearms", async () => summarize(await runOn(["firearm"], () => [
      ...LL_BRANDS.map(b => ({ label: b.key, flag: "llBrand", apply: (i) => applyFirearmBrand(i, b.key), remove: (i) => removeFirearmBrand(i) })),
      ...["broken", "poor", "premium"].map(q => ({ label: `quality:${q}`, flag: "llQuality", apply: (i) => applyFirearmQuality(i, q), remove: (i) => applyFirearmQuality(i, "average"), cleared: (i) => (i.flags?.[MODULE_ID]?.llQuality ?? "average") === "average" }))
    ]), 1));

    // Fallo: cada avería se aplica, se nota en la tirada, y la reparación, el descanso y la tarjeta la quitan.
    await check("forge", "misfires", async () => {
      const [gun] = await actor.createEmbeddedDocuments("Item", [buildItem(byId("fb-revolver"))]), live = () => actor.items?.get?.(gun.id) ?? gun;
      const bad = [];
      for (const fault of FAULTS) {
        await gun.update({ [`flags.${MODULE_ID}.broken`]: !!fault.jams, [`flags.${MODULE_ID}.faults`]: [fault.key], [`flags.${MODULE_ID}.foul`]: 2 });
        const it = live(), dirty = misfireInfo(it, actor);
        if (!faultsOf(it).includes(fault.key) || isBroken(it) !== !!fault.jams || dirty.total !== dirty.base + 2) bad.push(fault.key);
        await it.update(mend(it));
        if (needsCare(live())) bad.push(`${fault.key} (${loc("Guns.RepairButton")})`);
      }
      const mute = CATALOG.filter(e => e.kind === "weapon" && e.maker && !e.props.has("aaMisfire") && e.id !== "gh-flame-bellows").map(e => e.id);
      return bad.length || mute.length ? fail([...bad, ...mute].join(", ")) : pass(loc("Diag.MisfiresOk", { n: FAULTS.length }));
    });

    /* ---------- Recubrimientos ---------- */
    const [sword, dagger] = await actor.createEmbeddedDocuments("Item", [
      { name: "Longsword (test)", type: "weapon", system: { type: { value: "martialM" }, damage: { base: { number: 1, denomination: 8, types: ["slashing"] } } } },
      { name: "Dagger (test)", type: "weapon", system: { type: { value: "simpleM" }, damage: { base: { number: 1, denomination: 4, types: ["piercing"] } } } }
    ]);
    const mgc = (i) => Boolean(i.system?.properties?.has?.("mgc"));
    const fresh = (i) => actor.items?.get?.(i.id) ?? i;
    const age = (i, path) => i.update({ [`flags.${MODULE_ID}.${path}.appliedWorldTime`]: (game.time?.worldTime ?? 0) - 1e7 });

    await check("coat", "oil", async () => {
      await coatWeaponWithOil(actor, { name: "Hunter's Oil", img: "", flags: { [MODULE_ID]: { id: "oil-hunter-base" } } }, sword);
      const s = fresh(sword);
      if (!s.flags?.[MODULE_ID]?.coatedOil || !mgc(s)) return fail(loc("Diag.NotApplied"));
      if (!touched(s)) return fail(loc("Diag.NotTouched"));
      return pass();
    });
    await check("coat", "herb", async () => {
      await applyHerbCoating(actor, { name: "Icicle Moss", img: "", flags: { [MODULE_ID]: { hamundHerb: "icicleMoss" } } }, fresh(sword));
      const s = fresh(sword);
      if (!s.flags?.[MODULE_ID]?.herbCoating) return fail(loc("Diag.NotApplied"));
      const cfg = { subject: { item: s, actor, type: "attack" }, rolls: [{ parts: ["1d8", "@mod"], options: { type: "slashing", types: ["slashing"], properties: [] }, data: {} }] };
      onPreDamage(cfg);
      const extra = cfg.rolls.some(r => r.options?.type === "cold") || cfg.rolls[0].parts.some(p => /cold/.test(p));
      if (!extra) return fail(loc("Diag.NoExtraDamage"));
      if (!statesOf(actor, s).some(x => x.key === "herbCoat") || !toolsOf(s).some(t => t.action === "cleanHerb")) return fail(loc("Diag.NoHud"));
      return pass();
    });
    await check("coat", "magic", async () => {
      await age(fresh(sword), "coatedOil");
      await expireOilsForActor(actor, { notify: false });
      if (!mgc(fresh(sword))) return fail(loc("Diag.MagicLostEarly"));
      await age(fresh(sword), "herbCoating");
      await expireHerbCoatings(actor, { notify: false });
      const s = fresh(sword);
      if (s.flags?.[MODULE_ID]?.herbCoating || s.flags?.[MODULE_ID]?.coatedOil) return fail(loc("Diag.NotExpired"));
      return mgc(s) ? fail(loc("Diag.MagicStuck")) : pass();
    });
    await check("coat", "poison", async () => {
      const vial = (id) => ({ name: id, img: "", type: "consumable", system: { type: { value: "poison" } }, flags: { [MODULE_ID]: { id } } });
      if (!isCoatablePoison(vial("drow-poison")) || isCoatablePoison(vial("truth-serum"))) return fail(loc("Diag.PoisonKinds"));
      await coatWeaponWithPoison(actor, vial("drow-poison"), dagger);
      if (!fresh(dagger).flags?.[MODULE_ID]?.coatedPoison) return fail(loc("Diag.NotApplied"));
      captured.length = 0;
      onDamageRolled([{ total: 3 }], { subject: { item: fresh(dagger), actor, type: "attack" }, workflow: { targets: new Set() } });
      await wait(300);
      if (!captured.some(c => c?.flags?.[MODULE_ID]?.kind === "poisonSave")) return fail(loc("Diag.NoSaveCard"));
      return fresh(dagger).flags?.[MODULE_ID]?.coatedPoison ? fail(loc("Diag.PoisonNotSpent")) : pass();
    });

    /* ---------- Pociones ---------- */
    const brewed = (id) => buildGear(GEAR.find(g => g.id === id));
    await check("brews", "brewData", () => {
      const bad = Object.entries(BREWS).filter(([id, b]) => {
        const d = brewed(id), use = d.system.activities.aaGearUse0000000;
        return !use || (b.secs && !use.effects?.length) || (b.roll && !use.roll?.formula);
      }).map(([id]) => id);
      return bad.length ? fail(bad.join(", ")) : pass(loc("Diag.BrewDataDetail", { n: Object.keys(BREWS).length }));
    });
    // El elixir de furia de principio a fin: resistencias al beberlo, tarjeta y cansancio al acabar, y la cura.
    await check("brews", "brewCycle", async () => {
      const id = "fimr-fury-elixir", { _id, ...data } = brewed(id).effects[0], tired = () => Number(actor.system.attributes?.exhaustion) || 0;
      const resists = () => ["bludgeoning", "piercing", "slashing"].every(t => [...(actor.system.traits?.dr?.value ?? [])].includes(t));
      const [fx] = await actor.createEmbeddedDocuments("ActiveEffect", [{ ...data, disabled: false }]);
      const drunk = resists();
      captured.length = 0;
      await onBrewEnd(fx);
      const card = !isAuthority() || captured.some(c => c?.flags?.[MODULE_ID]?.kind === "brewAfter");
      await actor.deleteEmbeddedDocuments("ActiveEffect", [fx.id]);
      await wait(50);
      const over = !resists();
      await brewAfter(null, { actor: actor.uuid, brew: id });
      const after = tired();
      await cleanse(actor, BREWS["potion-vitality"].cleanse);
      const wrong = [[drunk, "BrewNoEffect"], [card, "BrewNoCard"], [over, "BrewStuck"], [after === 1, "BrewNoAfter"], [tired() === 0, "BrewNoCure"]].find(([ok]) => !ok);
      return wrong ? fail(loc(`Diag.${wrong[1]}`)) : pass(loc("Diag.BrewCycleDetail"));
    });
    await check("brews", "mana", () => {
      if (!["spell1", "spell5", "pact"].every(k => k in (actor.system.spells ?? {}))) return fail(loc("Diag.ManaNoSlots"));
      const caster = { system: { spells: { spell1: { value: 1, max: 4 }, spell3: { value: 0, max: 2 }, spell6: { value: 0, max: 1 } } } };
      const picked = manaPick(manaSlots(caster), 5), update = manaUpdate(caster, picked, 5);
      return update?.["system.spells.spell3.value"] === 1 && update["system.spells.spell1.value"] === 3 && !("system.spells.spell6.value" in update) ? pass() : fail(JSON.stringify(update));
    });

    // Una hierba de principio a fin: llega tapada, no se deja usar, se reconoce, hace efecto y se acaba.
    await check("herb", "herbCycle", async () => {
      const made = await giveHamundHerb(actor, "ad_umbraleaf", 1, { identified: false }), item = actor.items?.get?.(made?.[0]?.id) ?? made?.[0];
      const hidden = item?.system?.identified === false && !/umbr/i.test(`${item.name} ${item.system.unidentified?.name}`) && !!item.system.unidentified?.name;
      await identifyHamundHerb(actor, item, { force: true });
      const known = isHerbIdentified(item) && Object.values(item.system.activities?.contents ?? item.system.activities ?? {}).every(a => a.name);
      const [fx] = await actor.createEmbeddedDocuments("ActiveEffect", [buildHerbEffectData(actor, HM_BY_ID.hmAmbrosia)]);
      const works = [...(actor.system.traits?.dr?.value ?? [])].includes("necrotic");
      await actor.deleteEmbeddedDocuments("ActiveEffect", [fx.id]);
      await actor.deleteEmbeddedDocuments("Item", [item.id]);
      const mute = AD_HERB_ITEMS.filter(e => adUseOf(e) && !ad_herbItemData(e, MODULE_ID).system.uses?.max).map(e => e.id);
      const wrong = [[hidden, "HerbShown"], [known, "HerbStuck"], [works, "HerbNoEffect"], [!mute.length, "HerbNoUse"]].find(([ok]) => !ok);
      return wrong ? fail(loc(`Diag.${wrong[1]}`)) : pass(loc("Diag.HerbCycleDetail"));
    });

    /* ---------- Buscador y rivales ---------- */
    await check("rivals", "styles", () => {
      const wants = wantsFromText(loc("Style.Placeholder")), best = pickStyles(rankWeapons({ wants }));
      return wants.length === 3 && best.length === 3 && !best[0].lacks.length ? pass() : fail(loc("Diag.StylesWrong", { n: best.length }));
    });
    // Un PNJ temporal con un arma suya: se equipa, conserva el arma guardada y vuelve a quedar como estaba.
    await check("rivals", "rivals", async () => {
      const npc = await createActor({ name: `${loc("Diag.ActorName")} · ${loc("Rival.Title")}`, type: "npc", flags: { [MODULE_ID]: { diagnostic: true } } });
      if (!npc) return fail(loc("Diag.NoActor"));
      try {
        const { _id, ...own } = buildItem(CATALOG.find(e => e.id === "club"));
        const [club] = await npc.createEmbeddedDocuments("Item", [own]), names = () => [...npc.items].map(i => i.name);
        const bad = [];
        for (const role of Object.keys(RIVAL_KITS)) {
          await armRival(npc, role, { useArmor: true });
          if (names().includes(club.name) && [...npc.items].some(i => i.id === club.id)) bad.push(role);
          else if (![...npc.items].some(i => i.type === "weapon" && i.flags?.[MODULE_ID]?.rivalGear)) bad.push(role);
        }
        await disarmRival(npc);
        if (bad.length) return fail(bad.map(r => loc(`Rival.Role.${r}`)).join(", "));
        const left = names();
        return left.length === 1 && left[0] === club.name && !npc.flags?.[MODULE_ID]?.rival ? pass(loc("Diag.RivalsDetail", { n: Object.keys(RIVAL_KITS).length })) : fail(loc("Diag.RivalsStuck", { items: left.join(", ") }));
      } finally { await npc.delete?.(); }
    });

    /* ---------- Intoxicación ---------- */
    await check("intox", "cycle", async () => {
      await adjustIntoxication(actor, 2);
      const up = getIntoxicationState(actor).level;
      await recoverIntoxication(actor, 2);
      const down = getIntoxicationState(actor).level;
      return up === 2 && down === 0 ? pass() : fail(`${up} → ${down}`);
    });
    // Beber de más, la resaca, y que superar la adicción la quite de verdad.
    await check("intox", "drinking", async () => {
      const r = await drink(actor, { dc: 22, level: 3, total: 1 }), up = drinkingStatus(actor).level;
      await applyHangover(actor, 1);
      const bad = drinkingStatus(actor).hangover;
      await cureHangover(actor); await recordAddictionState(actor, ALCOHOL, true);
      const hooked = drinkingStatus(actor).addicted;
      await clearAddictionState(actor, ALCOHOL.id); await setIntoxicationLevel(actor, 0);
      const end = drinkingStatus(actor);
      return r.gained === 3 && up === 3 && bad && hooked && !end.addicted && !end.hangover && end.level === 0 ? pass() : fail(JSON.stringify({ up, bad, hooked, end }));
    });
  } catch (err) {
    out.push({ group: "env", key: "run", status: "fail", detail: errText(err) });
  } finally {
    if (CM) {
      if (ownCreate) Object.defineProperty(CM, "create", ownCreate);
      else delete CM.create;
    }
    if (actor?.delete) await actor.delete().catch(() => {});
  }
  return out;
}

/** Informe en texto para copiarlo y pegarlo. */
export function diagnosticsReport(results) {
  const mark = { pass: "✔", fail: "✘", warn: "!", skip: "–" };
  const head = `${loc("Diag.Title")} · ${MODULE_ID} ${VERSION} · Foundry ${game.version ?? "?"} · dnd5e ${game.system?.version ?? "?"}`;
  const lines = DIAG_GROUPS.flatMap(g => {
    const rows = results.filter(r => r.group === g);
    return rows.length ? [`\n## ${loc(`Diag.Group.${g}`)}`, ...rows.map(r => `${mark[r.status] ?? "?"} ${loc(`Diag.Check.${r.key}`)}${r.detail ? ` — ${r.detail}` : ""}`)] : [];
  });
  return [head, ...lines].join("\n");
}
