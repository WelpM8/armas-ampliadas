/**
 * Rivales bien armados: equipa a un PNJ según su papel con armas del módulo, lo deshace si hace falta y, cuando cae, deja
 * recoger lo que llevaba.
 *
 * Lo cambiado se guarda en `flags.rival` del PNJ: { role, quality, stowed: [armas que llevaba], ac: { override, calcs } | null }.
 * Cada objeto repartido lleva `flags.rivalGear`.
 */
import { MODULE_ID, esc, loc } from "../constants.mjs";
import { buildGear, buildItem, ammoTypeOf } from "../build.mjs";
import { chatCard } from "../chat-card.mjs";
import { CATALOG } from "../data/catalog.mjs";
import { GEAR } from "../data/gear.mjs";
import { applyTacticalRebalance } from "../data/rebalance.mjs";
import { RIVAL_AMMO, RIVAL_KITS, RIVAL_QUALITY } from "../data/rival-kits.mjs";
import { abilityFor } from "../data/weapon-styles.mjs";
import { imbueRandomMaterial, imbueWeaponWithBrands, lootEntryFromItem, rollMilestone } from "../loot.mjs";
import { getSetting } from "../settings.mjs";
import { isAuthority } from "../socket.mjs";
import { actorFromUuid } from "./onhit.mjs";

const flags = (doc) => doc?.flags?.[MODULE_ID] ?? {};
const byId = (id) => { const e = CATALOG.find(x => x.id === id); return e ? applyTacticalRebalance(e) : null; };
const itemsOf = (actor) => actor?.items?.contents ?? [...(actor?.items ?? [])];
const SMALL = new Set(["tiny", "sm"]);

/** Lo que importa de la ficha para elegirle el arma. */
export function rivalTraits(actor) {
  const ab = actor?.system?.abilities ?? {};
  return { str: Number(ab.str?.mod) || 0, dex: Number(ab.dex?.mod) || 0, strScore: Number(ab.str?.value) || 10, small: SMALL.has(actor?.system?.traits?.size) };
}

const pick = (list, rng) => list[Math.floor(rng() * list.length)] ?? null;
/** Una de las que mejor le van (la mitad de arriba), para que dos guardias iguales no salgan calcados. */
function suited(ids, traits, rng) {
  const rated = ids.map(byId).filter(w => w && !(traits.small && w.props.has("hvy")))
    .map(w => ({ w, n: (w.damage ? w.damage.number * (w.damage.die + 1) / 2 : 2) + abilityFor(w, traits).mod * 2 }))
    .sort((a, b) => b.n - a.n);
  return pick(rated.slice(0, Math.max(2, Math.ceil(rated.length / 2))), rng)?.w ?? null;
}
const roll = (n, d, rng) => Array.from({ length: n }, () => 1 + Math.floor(rng() * d)).reduce((a, b) => a + b, 0);
const powder = () => { try { return getSetting("chultFirearms") === true; } catch { return false; } };

/**
 * Lo que va a llevar un rival: datos de objetos listos para crear, con `slot` (main, second, armor, shield, ammo, extra).
 * @param {string} role
 * @param {{ traits?: object, quality?: string, armor?: boolean, extras?: boolean, rng?: () => number }} [o]
 */
export async function planRival(role, { traits = {}, quality = "plain", armor = true, extras = true, rng = Math.random } = {}) {
  const kit = RIVAL_KITS[role], q = RIVAL_QUALITY[quality] ?? RIVAL_QUALITY.plain;
  if (!kit) return [];
  const out = [], put = (slot, data) => { delete data._id; out.push({ slot, data }); return data; };
  const main = suited(kit.main, traits, rng);
  if (main) {
    let data = buildItem(main);
    if (q.material && rng() < q.material) data = await imbueRandomMaterial(data, q.maxRarity);
    if (q.brand) imbueWeaponWithBrands(data, rollMilestone(q.brand, q.maxRarity, rng), {});
    put("main", data);
  }
  const far = [...kit.ranged, ...(powder() ? kit.guns ?? [] : [])];
  const second = (far.length ? suited(far, traits, rng) : null) ?? (kit.side?.length ? suited(kit.side, traits, rng) : null);
  if (second && second.id !== main?.id) {
    const data = put("second", buildItem(second)), ammo = RIVAL_AMMO[ammoTypeOf(second.id)];
    if (ammo) { const shots = put("ammo", buildItem(byId(ammo))); shots.system.quantity = 8 + roll(2, 6, rng); }
    else if (second.props.has("thr") && (second.cost?.value ?? 0) <= 10 && !kit.side?.includes(second.id)) data.system.quantity = 2 + roll(1, 4, rng);
  }
  if (armor) {
    const suit = pick(kit.armor.map(byId).filter(a => a && (Number(buildItem(a).system.strength) || 0) <= (traits.strScore ?? 10)), rng) ?? (kit.armor.length ? byId(kit.armor[0]) : null);
    if (suit) {
      let data = buildItem(suit);
      if (rng() < q.armorMaterial) data = await imbueRandomMaterial(data, q.maxRarity);
      put("armor", data);
    }
    if (kit.shield?.length && !main?.props.has("two") && rng() < kit.shieldChance) put("shield", buildItem(byId(pick(kit.shield, rng))));
  }
  if (extras && rng() < q.extra) { const g = GEAR.find(x => x.id === pick(kit.extras, rng)); if (g) put("extra", buildGear(g)); }
  return out;
}

/** ¿Se le guarda al equiparlo? Sus armas y armaduras corrientes: ni las naturales ni las mágicas. */
const isMundane = (i) => !i.system?.properties?.has?.("mgc") && ["", "common", undefined, null].includes(i.system?.rarity);
const isOwnWeapon = (i) => i.type === "weapon" && i.system?.type?.value !== "natural" && isMundane(i);
const isOwnArmor = (i) => i.type === "equipment" && ["light", "medium", "heavy", "shield"].includes(i.system?.type?.value) && isMundane(i);

/**
 * Equipa a un PNJ. `useArmor`: su CA pasa a ser la de lo que lleva puesto; si no, conserva la del perfil y la armadura va
 * solo como botín. Si ya estaba equipado, primero se deshace.
 */
export async function armRival(actor, role, { quality = "plain", useArmor = false, armor = true, extras = true, coins = true, rng = Math.random } = {}) {
  if (!actor || actor.type !== "npc" || !RIVAL_KITS[role]) return null;
  if (flags(actor).rival) await disarmRival(actor);
  const plan = await planRival(role, { traits: rivalTraits(actor), quality, armor, extras, rng });
  if (!plan.length) return null;
  const old = itemsOf(actor).filter(i => isOwnWeapon(i) || (useArmor && isOwnArmor(i)));
  const stowed = old.map(i => i.toObject()), ac = actor._source?.system?.attributes?.ac ?? {};
  const update = { [`flags.${MODULE_ID}.rival`]: { role, quality, stowed, ac: useArmor ? { override: ac.override ?? null, calcs: ac.calcs ? [...ac.calcs] : null } : null, coins: 0 } };
  if (useArmor && plan.some(p => p.slot === "armor")) { update["system.attributes.ac.override"] = null; update["system.attributes.ac.calcs"] = ["unarmored", "armored"]; }
  if (coins) {
    const [n, d, mult] = (RIVAL_QUALITY[quality] ?? RIVAL_QUALITY.plain).coins, gp = roll(n, d, rng) * mult;
    update["system.currency.gp"] = (Number(actor.system?.currency?.gp) || 0) + gp;
    update[`flags.${MODULE_ID}.rival`].coins = gp;
  }
  const docs = plan.map(({ slot, data }) => {
    data.flags = { ...data.flags, [MODULE_ID]: { ...data.flags?.[MODULE_ID], rivalGear: true } };
    if (slot === "armor" || slot === "shield") data.system.equipped = useArmor;
    if (slot === "main" || slot === "second") { data.system.equipped = true; data.system.proficient = 1; }
    if (data.system.attunement === "required") data.system.attuned = true;
    return data;
  });
  // Primero lo nuevo: si algo falla, el PNJ conserva sus armas.
  const made = await actor.createEmbeddedDocuments("Item", docs);
  await actor.update(update);
  if (old.length) await actor.deleteEmbeddedDocuments("Item", old.map(i => i.id));
  return made;
}

/** Deshace el reparto: quita lo que quede de lo repartido y devuelve al PNJ lo suyo. */
export async function disarmRival(actor) {
  const rival = flags(actor).rival;
  if (!rival) return false;
  const gear = itemsOf(actor).filter(i => flags(i).rivalGear).map(i => i.id);
  if (gear.length) await actor.deleteEmbeddedDocuments("Item", gear);
  const back = (rival.stowed ?? []).filter(d => !itemsOf(actor).some(i => i.id === d._id));
  if (back.length) await actor.createEmbeddedDocuments("Item", back, { keepId: true });
  const update = {};
  if (rival.ac) { update["system.attributes.ac.override"] = rival.ac.override; if (rival.ac.calcs) update["system.attributes.ac.calcs"] = rival.ac.calcs; }
  if (rival.coins) update["system.currency.gp"] = Math.max(0, (Number(actor.system?.currency?.gp) || 0) - rival.coins);
  if (Object.keys(update).length) await actor.update(update);
  await actor.unsetFlag(MODULE_ID, "rival");
  return true;
}

/* ---------- saqueo ---------- */

const LOOTABLE = new Set(["weapon", "equipment", "consumable", "tool", "loot"]);
const lootable = (i) => LOOTABLE.has(i.type) && i.system?.type?.value !== "natural" && Number(i.system?.quantity ?? 1) > 0;
const isDown = (actor) => Number(actor?.system?.attributes?.hp?.value) <= 0;
const COINS = ["pp", "gp", "ep", "sp", "cp"];

/** Junta lo que llevan encima los rivales caídos, con la forma del botín del Generador, y se lo quita. */
export async function lootRivals(actors) {
  const items = [], coins = { pp: 0, gp: 0, sp: 0, cp: 0 }, names = [];
  for (const actor of actors.filter(a => flags(a).rival && !flags(a).rival.looted)) {
    const mine = itemsOf(actor).filter(lootable);
    for (const i of mine) {
      const same = i.type === "consumable" ? items.find(x => x.itemData.flags?.[MODULE_ID]?.id && x.itemData.flags[MODULE_ID].id === flags(i).id && x.name === i.name) : null;
      const entry = lootEntryFromItem(i);
      if (same) { same.quantity += entry.quantity; same.itemData.system.quantity = same.quantity; } else items.push(entry);
    }
    for (const k of COINS) { const n = Number(actor.system?.currency?.[k]) || 0; if (k === "ep") coins.sp += n * 5; else coins[k] += n; }
    if (mine.length) await actor.deleteEmbeddedDocuments("Item", mine.map(i => i.id));
    await actor.update({ ...Object.fromEntries(COINS.map(k => [`system.currency.${k}`, 0])), [`flags.${MODULE_ID}.rival.looted`]: true });
    names.push(actor.name);
  }
  if (!names.length) return null;
  return { id: foundry?.utils?.randomID?.() ?? `rival${Date.now().toString(36)}`, tier: "t1", maxRarity: "rare", theme: "any", scale: 1, coins, items,
    sourceName: loc("Rival.LootOf", { names: [...new Set(names)].slice(0, 4).join(", ") }) };
}

const gmIds = () => (game.users?.filter?.(u => u.isGM) ?? []).map(u => u.id);
/** Tarjeta para el DJ con los rivales caídos y el botón para recoger lo suyo. */
async function fallenCard(actors) {
  const rows = actors.map(a => `<li><strong>${esc(a.name)}</strong>: ${esc(itemsOf(a).filter(i => flags(i).rivalGear).map(i => (Number(i.system?.quantity) > 1 ? `${i.name} ×${i.system.quantity}` : i.name)).join(", ") || loc("Rival.NothingLeft"))}</li>`).join("");
  return ChatMessage.create({ whisper: gmIds(), content: chatCard({ icon: "fa-solid fa-sack", title: loc("Rival.FallenTitle"), subtitle: loc(actors.length === 1 ? "Rival.FallenOne" : "Rival.FallenMany", { n: actors.length }),
    body: `<ul>${rows}</ul>`, buttons: [{ action: "aa-rival-loot", icon: "fa-solid fa-hand-holding", label: loc("Rival.LootBtn"), data: { actors: actors.map(a => a.uuid).join(",") } }] }),
  flags: { [MODULE_ID]: { kind: "rivalFallen" } } });
}

const waiting = (a) => flags(a).rival && !flags(a).rival.looted && isDown(a);
/** Cae un rival fuera de combate: la tarjeta sale en el momento. En combate se espera al final, con todos juntos. */
export async function onRivalHurt(actor) {
  if (!isAuthority() || !waiting(actor)) return null;
  const fighting = [...(game.combats ?? [])].some(c => c.started && [...(c.combatants ?? [])].some(x => x.actor?.uuid === actor.uuid));
  return fighting ? null : fallenCard([actor]);
}
export async function onCombatOver(combat) {
  if (!isAuthority()) return null;
  const seen = new Set(), down = [...(combat?.combatants ?? [])].map(c => c.actor).filter(a => a && waiting(a) && !seen.has(a.uuid) && seen.add(a.uuid));
  return down.length ? fallenCard(down) : null;
}

/** Botón de la tarjeta: abre el Generador de botín con lo que llevaban. */
export async function rivalLootAction(message, data) {
  if (!game.user?.isGM) throw new Error(loc("Merchant.GmOnly"));
  const loot = await lootRivals(String(data.actors ?? "").split(",").map(actorFromUuid).filter(Boolean));
  if (!loot) { ui.notifications?.warn?.(loc("Rival.AlreadyLooted")); return null; }
  const { openLootWith } = await import("../apps/loot-app.mjs");
  openLootWith(loot, { sourceName: loot.sourceName });
  return loot;
}

export function registerRivals() {
  const quiet = (p) => p.catch(err => console.warn(`${MODULE_ID} | rivales`, err));
  Hooks.on("dnd5e.damageActor", (actor, changes) => { if (Number(changes?.hp) < 0) quiet(onRivalHurt(actor)); });
  Hooks.on("deleteCombat", (combat) => { quiet(onCombatOver(combat)); });
}
