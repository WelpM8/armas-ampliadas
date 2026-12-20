/**
 * Pruebas del módulo dentro de Foundry (2.7.9). Comprueban, con el mundo de verdad, que lo importante funciona:
 * entorno, datos, propiedades de armas por el motor de combate, recubrimientos (aceites, hierbas, venenos),
 * intoxicación y Herbolario. Las pruebas de motor usan un personaje temporal que se borra al terminar, y las tarjetas
 * que generan no llegan al chat. No cambian nada del mundo (ni la hora, ni otros personajes).
 */
import { MODULE_ID, VERSION, loc } from "./constants.mjs";
import { CATALOG } from "./data/catalog.mjs";
import { PROPERTIES } from "./data/properties.mjs";
import { WEAPON_OIL_BY_ID } from "./data/weapon-oils.mjs";
import { buildItem } from "./build.mjs";
import { HERB_COATINGS } from "./herbolario/data/herb-coatings.mjs";
import { HAMUND_HERBS, HERBS_BY_ID } from "./herbolario/data/hamund-herbs.mjs";
import { ITEMS_PACK, herbalCompendiumId } from "./herbolario/items-pack.mjs";
import { onBuildAttack } from "./engine/attack.mjs";
import { onBuildDamage, onDamageRolled, onPreDamage } from "./engine/damage.mjs";
import { coatWeaponWithOil, expireOilsForActor } from "./engine/oils.mjs";
import { applyHerbCoating, expireHerbCoatings } from "./engine/herb-coatings.mjs";
import { POISON_BY_ID, coatWeaponWithPoison, isCoatablePoison } from "./engine/poisons.mjs";
import { adjustIntoxication, getIntoxicationState, recoverIntoxication } from "./engine/intoxication.mjs";
import { touched } from "./engine/util.mjs";
import { statesOf, toolsOf } from "./apps/hud.mjs";

export const DIAG_GROUPS = ["env", "data", "props", "coat", "intox", "herb"];
const PACKS = ["armas", "armaduras", "municion", "conjuros", "equipo", "materiales", "paquetes", "tablas", "manual", ITEMS_PACK];
const TABLE_MODULES = ["midi-qol", "dae", "automated-conditions-5e", "flash-rolls-5e", "bg3-hud-core", "bg3-hud-dnd5e", "elkan5e", "tidy5e-sheet", "item-piles", "expedicion-chult", "heridas-graves"];

const pass = (detail = "") => ({ status: "pass", detail });
const fail = (detail = "") => ({ status: "fail", detail });
const warn = (detail = "") => ({ status: "warn", detail });
const skip = (detail = "") => ({ status: "skip", detail });
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const errText = (err) => String(err?.message ?? err).split("\n")[0].slice(0, 200);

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

    /* ---------- Intoxicación ---------- */
    await check("intox", "cycle", async () => {
      await adjustIntoxication(actor, 2);
      const up = getIntoxicationState(actor).level;
      await recoverIntoxication(actor, 2);
      const down = getIntoxicationState(actor).level;
      return up === 2 && down === 0 ? pass() : fail(`${up} → ${down}`);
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
