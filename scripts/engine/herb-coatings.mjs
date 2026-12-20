/**
 * Recubrimientos de hierba (Hamund's Herbalism Handbook) sobre armas y munición, con el mismo camino que los aceites:
 * se guardan en el arma (`flags["armas-ampliadas"].herbCoating`), el motor de daño suma su daño extra, al impactar se
 * pide la salvación con su botón y caducan solas. Los datos de cada hierba están en herbolario/data/herb-coatings.mjs.
 */
import { chatCard } from "../chat-card.mjs";
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { HERB_COATINGS } from "../herbolario/data/herb-coatings.mjs";
import { creatureTypesOf, unsetPath } from "./util.mjs";

const { DialogV2 } = globalThis.foundry?.applications?.api ?? {};
const lang = () => (String(globalThis.game?.i18n?.lang ?? "es").toLowerCase().startsWith("es") ? "es" : "en");
const txt = (o) => (o ? (o[lang()] ?? o.es ?? "") : "");
const herbIdOf = (item) => item?.flags?.[MODULE_ID]?.hamundHerb ?? null;

/** Recubrimiento guardado en un arma o munición (activo o no), o null. */
export const coatingOf = (item) => item?.flags?.[MODULE_ID]?.herbCoating ?? null;

/** ¿Sigue activo? Las permanentes y las de «hasta un descanso largo» no caducan con el tiempo. */
export function isCoatingActive(c, now = globalThis.game?.time?.worldTime) {
  if (!c) return false;
  if (c.permanent || c.seconds == null) return true;
  if (c.appliedWorldTime == null || now == null) return true;
  return now - c.appliedWorldTime < c.seconds;
}

/** Recubrimiento activo del arma o de su munición, con el objeto que lo lleva. */
function active(item, ammo) {
  for (const holder of [item, ammo]) {
    const c = coatingOf(holder);
    if (isCoatingActive(c)) return { c, holder };
  }
  return null;
}

const isMelee = (i) => i?.type === "weapon" && (globalThis.CONFIG?.DND5E?.weaponTypeMap?.[i.system?.type?.value] ?? (String(i.system?.type?.value ?? "").endsWith("M") ? "melee" : "ranged")) === "melee";
const isAmmo = (i) => i?.type === "consumable" && i.system?.type?.value === "ammo";
const damageTypes = (i) => { const t = i?.system?.damage?.base?.types; return t ? [...t] : []; };

/** Armas o munición del actor a las que se puede aplicar la hierba (equipadas primero). */
export function coatingCandidates(actor, herbId) {
  const spec = HERB_COATINGS[herbId];
  if (!spec || !actor) return [];
  const kinds = spec.kinds ?? ["melee", "ammo"];
  const items = actor.items?.contents ?? [...(actor.items ?? [])];
  return items
    .filter(i => (kinds.includes("melee") && isMelee(i)) || (kinds.includes("ammo") && isAmmo(i)))
    .filter(i => !spec.damageTypes || damageTypes(i).some(t => spec.damageTypes.includes(t)))
    .sort((a, b) => (b.system?.equipped ? 1 : 0) - (a.system?.equipped ? 1 : 0));
}

const hasOtherMagic = (item) => {
  const f = item?.flags?.[MODULE_ID] ?? {};
  return Boolean(f.enchant || f.arcane?.length || f.nybor?.length || f.brands?.length || f.runestone || f.coatedOil);
};

/** Propiedades del arma sin lo que puso el recubrimiento anterior. */
function withoutCoatingProps(item, props) {
  const old = coatingOf(item);
  if (!old) return props;
  if (old.addedMgc && !hasOtherMagic(item)) props.delete("mgc");
  if (old.addedSil) props.delete("sil");
  return props;
}

/** Aplica la hierba al arma o munición (reemplaza el recubrimiento anterior) y lo anuncia en el chat. */
export async function applyHerbCoating(actor, herbItem, target) {
  const herbId = herbIdOf(herbItem);
  const spec = HERB_COATINGS[herbId];
  if (!spec || !target) return null;
  const props = withoutCoatingProps(target, new Set(target.system?.properties ?? []));
  const addedMgc = !!spec.magical && !props.has("mgc");
  const addedSil = !!spec.silvered && !props.has("sil");
  if (spec.magical) props.add("mgc");
  if (spec.silvered) props.add("sil");
  const coating = {
    herb: herbId,
    name: herbItem.name,
    appliedWorldTime: globalThis.game?.time?.worldTime ?? null,
    seconds: spec.permanent || spec.minutes == null ? null : spec.minutes * 60,
    permanent: !!spec.permanent,
    untilRest: !spec.permanent && spec.minutes == null,
    addedMgc,
    addedSil
  };
  await target.update({ "system.properties": [...props], [`flags.${MODULE_ID}.herbCoating`]: coating });
  const dur = coating.permanent ? loc("Coat.DurPermanent") : coating.untilRest ? loc("Coat.DurRest") : loc("Coat.DurMinutes", { n: spec.minutes });
  await globalThis.ChatMessage?.create?.({
    speaker: { alias: actor?.name },
    content: chatCard({
      img: herbItem.img,
      title: loc("Coat.AppliedTitle"),
      subtitle: target.name,
      body: `<p>${esc(loc("Coat.AppliedCard", { actor: actor?.name ?? "", herb: herbItem.name, item: target.name }))}</p><p><strong>${esc(txt(spec.note))}</strong> · ${esc(dur)}</p>`
    }),
    flags: { [MODULE_ID]: { kind: "herbCoating" } }
  });
  return coating;
}

/** Elige el arma o munición y aplica la hierba (diálogo si hay más de una). */
export async function openCoatingDialog(actor, herbItem) {
  const herbId = herbIdOf(herbItem);
  const targets = coatingCandidates(actor, herbId);
  if (!targets.length) { globalThis.ui?.notifications?.warn?.(loc("Coat.NoTarget", { herb: herbItem.name })); return null; }
  if (targets.length === 1 || !DialogV2?.prompt) return applyHerbCoating(actor, herbItem, targets[0]);
  const opts = targets.map(i => `<option value="${esc(i.id)}">${esc(i.name)}${i.system?.equipped ? ` (${esc(loc("Forge.EquippedTag"))})` : ""}</option>`).join("");
  let chosen = null;
  await DialogV2.prompt({
    window: { title: loc("Coat.SelectTitle") },
    content: `<p>${esc(loc("Coat.SelectPrompt", { herb: herbItem.name }))}</p><select name="target">${opts}</select>`,
    ok: { label: loc("Coat.ApplyBtn"), callback: (_ev, btn) => { chosen = targets.find(t => t.id === btn.form?.elements?.target?.value) ?? targets[0]; } }
  });
  return chosen ? applyHerbCoating(actor, herbItem, chosen) : null;
}

// «Primer impacto de cada turno»: se recuerda por objeto recubierto y turno del combate (fuera de combate, siempre).
const lastHit = new Map();
const turnKey = () => { const c = globalThis.game?.combat; return c?.started ? `${c.id}:${c.round}:${c.turn}` : null; };

/** Daño extra que toca en esta tirada ({ formula, type, name }) o null. */
export function coatingDamage(item, ammo) {
  const a = active(item, ammo);
  const dmg = a && HERB_COATINGS[a.c.herb]?.damage;
  if (!dmg) return null;
  const key = turnKey();
  if (dmg.firstPerTurn && key && lastHit.get(a.holder?.uuid ?? a.holder?.id) === key) return null;
  return { formula: dmg.formula, type: dmg.type, name: a.c.name };
}

/** Tras tirar el daño: ese objeto ya ha usado su «primer impacto» en este turno. */
export function markCoatingHit(item, ammo) {
  const a = active(item, ammo);
  if (!a || !HERB_COATINGS[a.c.herb]?.damage?.firstPerTurn) return;
  const key = turnKey();
  if (key) lastHit.set(a.holder?.uuid ?? a.holder?.id, key);
}

/** Recordatorio para la tirada de ataque, o null. */
export function coatingNote(item, ammo) {
  const a = active(item, ammo);
  const spec = a && HERB_COATINGS[a.c.herb];
  return spec?.note ? loc("Coat.AttackNote", { herb: a.c.name, note: txt(spec.note) }) : null;
}

const traitHas = (actor, key, type) => { const v = actor?.system?.traits?.[key]?.value; return !!(v?.has?.(type) || (Array.isArray(v) && v.includes(type))); };

/** Salvación que pide el impacto ({ ability, dc, status, herb, name, effect }) o null (no aplica o la supera sola). */
export function coatingSave(item, ammo, tActor) {
  const a = active(item, ammo);
  const spec = a && HERB_COATINGS[a.c.herb];
  const sv = spec?.save;
  if (!sv || !tActor) return null;
  if (sv.vs && !creatureTypesOf(tActor).includes(sv.vs)) return null;
  if (sv.autoPassResist && (traitHas(tActor, "dr", sv.autoPassResist) || traitHas(tActor, "di", sv.autoPassResist))) return null;
  return { ability: sv.ability, dc: sv.dc, status: sv.status ?? "", herb: a.c.herb, name: a.c.name, effect: txt(spec.effect) };
}

/** Tarjeta de salvación para la víctima (la crea onDamageRolled). */
export function coatingSaveCard(item, ammo, tActor) {
  const s = coatingSave(item, ammo, tActor);
  if (!s) return null;
  const ab = loc(`Ability.${s.ability}`);
  return {
    speaker: { alias: tActor.name },
    content: chatCard({
      icon: "fa-solid fa-seedling",
      title: s.name,
      subtitle: tActor.name,
      body: `<p>${esc(loc("Coat.SaveCard", { target: tActor.name, ab, dc: s.dc, effect: s.effect }))}</p>`,
      buttons: [{ action: "aa-herb-coat-save", icon: "fa-solid fa-dice-d20", label: loc("Coat.SaveBtn", { ab, dc: s.dc }), data: { target: tActor.uuid, ability: s.ability, dc: s.dc, status: s.status, herb: s.herb } }]
    }),
    flags: { [MODULE_ID]: { kind: "herbCoatSave", target: tActor.uuid } }
  };
}

/** Lo que enseña el HUD de un recubrimiento activo ({ name, note, remMin, permanent, untilRest }) o null. */
export function coatingHudInfo(item) {
  const c = coatingOf(item);
  if (!isCoatingActive(c)) return null;
  const now = globalThis.game?.time?.worldTime;
  const remMin = c.seconds != null && c.appliedWorldTime != null && now != null ? Math.max(1, Math.ceil((c.seconds - (now - c.appliedWorldTime)) / 60)) : null;
  return { name: c.name, note: txt(HERB_COATINGS[c.herb]?.note), remMin, permanent: !!c.permanent, untilRest: !!c.untilRest };
}

/** «Quedan ~40 min» / «Hasta el próximo descanso largo» / «No caduca». */
export function coatingTimeText(info) {
  if (!info) return "";
  if (info.permanent) return loc("Coat.DurPermanent");
  if (info.untilRest) return loc("Coat.DurRest");
  return info.remMin ? loc("Coat.Remaining", { min: info.remMin }) : "";
}

/** Texto del efecto de una hierba si se falla la salvación (para la tarjeta cerrada). */
export const coatingEffectText = (herbId) => txt(HERB_COATINGS[herbId]?.effect);

/** Quita los recubrimientos caducados (y los de «hasta descansar» tras un descanso largo). */
export async function expireHerbCoatings(actor, { notify = true, longRest = false } = {}) {
  if (!actor) return 0;
  let n = 0;
  for (const item of actor.items?.contents ?? [...(actor.items ?? [])]) {
    const c = coatingOf(item);
    if (!c || c.permanent) continue;
    if (isCoatingActive(c) && !(longRest && c.untilRest)) continue;
    const upd = unsetPath({}, `flags.${MODULE_ID}.herbCoating`);
    const props = new Set(item.system?.properties ?? []);
    const before = props.size;
    if (c.addedMgc && !hasOtherMagic(item)) props.delete("mgc");
    if (c.addedSil) props.delete("sil");
    if (props.size !== before) upd["system.properties"] = [...props];
    await item.update(upd);
    n++;
    if (notify) {
      await globalThis.ChatMessage?.create?.({
        speaker: globalThis.ChatMessage?.getSpeaker?.({ actor }) ?? { alias: actor.name },
        content: chatCard({ icon: "fa-solid fa-seedling", title: loc("Coat.ExpiredTitle"), subtitle: item.name, body: `<p>${esc(loc("Coat.ExpiredBody", { herb: c.name, item: item.name }))}</p>` }),
        flags: { [MODULE_ID]: { kind: "herbCoatingExpired" } }
      });
    }
  }
  return n;
}

export function registerHerbCoatings() {
  Hooks.on("dnd5e.restCompleted", async (actor, result) => {
    await expireHerbCoatings(actor, { notify: false, longRest: Boolean(result?.longRest) });
  });
  Hooks.on("updateWorldTime", async () => {
    try {
      const isActiveGM = game.users?.activeGM ? game.users.activeGM.isSelf : game.user?.isGM;
      if (!isActiveGM) return;
      for (const actor of game.actors ?? []) await expireHerbCoatings(actor, { notify: true });
    } catch (err) {
      console.error(`${MODULE_ID} | herb coatings updateWorldTime`, err);
    }
  });
}
