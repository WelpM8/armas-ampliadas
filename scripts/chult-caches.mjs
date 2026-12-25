/**
 * Alijos de Chult: con Expedición por Chult (1.8.1 o posterior), al abrir un alijo —del campamento o del encuentro
 * «Alijo abandonado»— puede aparecer algo del arsenal de este módulo. El DJ recibe una tarjeta sólo para él con los
 * hallazgos y decide: entregarlos a quien se quedó el alijo, pasarlos al Generador de botín o descartarlos.
 *
 * Expedición avisa con `Hooks.callAll("expedicion-chult.cacheOpened", data)` en el cliente del DJ que abrió el alijo.
 */
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { chatCard, closeCard } from "./chat-card.mjs";
import { getSetting, isMeatgrinder } from "./settings.mjs";
import { RARITY_ORDER } from "./merchants.mjs";
import { actorLevel } from "./brands.mjs";
import { LOOT_TIERS, awardLootToActor, buildLootEntry, consumablesPool, contrabandPool, equipmentPool, lootThemeMatches, materialsPool, partyMembers } from "./loot.mjs";

export const CHULT_HOOK = "expedicion-chult.cacheOpened";
const THEME = "chult";
/** Qué sale en cada hallazgo (pesos sobre 100). */
const KINDS = [["weapon", 45], ["consumable", 25], ["material", 20], ["armor", 10]];
const MAX_WEAPON_TRIES = 6;

/** Grado del botín según el nivel: 1–4, 5–10, 11–16, 17+. */
export function tierForLevel(level) {
  const l = Number(level) || 1;
  return l <= 4 ? "t1" : l <= 10 ? "t2" : l <= 16 ? "t3" : "t4";
}

/** Nivel medio del grupo (redondeado; 1 si no hay grupo). */
export function partyLevel() {
  const party = partyMembers();
  if (!party.length) return 1;
  return Math.max(1, Math.round(party.reduce((s, a) => s + actorLevel(a), 0) / party.length));
}

const bump = (rarity) => RARITY_ORDER[Math.min(RARITY_ORDER.length - 1, RARITY_ORDER.indexOf(rarity) + 1)] ?? rarity;
const pickFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const themed = (pool) => pool.filter(x => lootThemeMatches(x?.entry ?? x, THEME));
const isSpecial = (e) => (e.brands?.length ?? 0) > 0 || !!e.itemData?.flags?.[MODULE_ID]?.material || !!e.itemData?.flags?.[MODULE_ID]?.masterwork;

function kindFor(r) {
  let acc = 0;
  for (const [k, w] of KINDS) { acc += w / 100; if (r < acc) return k; }
  return KINDS[0][0];
}

/** Un arma con Marca (con la probabilidad del grado) o, si no, de un material especial; nunca un arma corriente. */
async function weaponFind(maxRarity, tier, rng) {
  const pool = themed(equipmentPool(maxRarity, "weapon"));
  if (!pool.length) return null;
  const branded = rng() < tier.brandChance;
  let last = null;
  for (let i = 0; i < MAX_WEAPON_TRIES; i++) {
    const c = pickFrom(pool);
    last = await (branded
      ? buildLootEntry(c.source, c.entry, { includeBrands: true, brandChance: 1, brandMaxMilestone: tier.brandMilestone, includeMaterials: false, maxRarity, region: THEME })
      : buildLootEntry(c.source, c.entry, { includeBrands: false, includeMaterials: true, materialChance: 1, maxRarity }));
    if (isSpecial(last)) return last;
  }
  return last;
}

async function findOne(kind, maxRarity, tier, rng) {
  if (kind === "weapon") return weaponFind(maxRarity, tier, rng);
  if (kind === "armor") {
    const pool = themed(equipmentPool(maxRarity, "armor"));
    return pool.length ? (c => buildLootEntry(c.source, c.entry, { includeMaterials: true, maxRarity }))(pickFrom(pool)) : null;
  }
  if (kind === "material") {
    const pool = themed(materialsPool(maxRarity));
    return pool.length ? buildLootEntry("gear", pickFrom(pool)) : null;
  }
  const pool = themed(consumablesPool(maxRarity));
  return pool.length ? (c => buildLootEntry(c.source, c.entry))(pickFrom(pool)) : null;
}

/** Marca el objeto como hallado en el alijo (bandera y línea en la descripción). */
function markFound(entry, { day, terrain, terrainLabel }) {
  const d = entry.itemData;
  d.flags ??= {};
  d.flags[MODULE_ID] ??= {};
  d.flags[MODULE_ID].foundIn = { kind: "chultCache", day: day ?? null, terrain: terrain ?? null };
  const line = terrainLabel && day ? loc("Chult.FoundIn", { terrain: terrainLabel, day }) : loc("Chult.FoundInShort");
  d.system ??= {};
  d.system.description ??= {};
  d.system.description.value = `${d.system.description.value ?? ""}<p class="aa-found-in"><em>${esc(line)}</em></p>`;
  return entry;
}

/**
 * Los hallazgos de un alijo, con la forma del botín del Generador.
 * @param {{ total?: number, meatgrinder?: boolean, level?: number, day?: number|null, terrain?: string|null, terrainLabel?: string, rng?: () => number }} o
 */
export async function rollChultFind({ total = 0, meatgrinder = false, level = 1, day = null, terrain = null, terrainLabel = "", rng = Math.random } = {}) {
  const tierKey = tierForLevel(level);
  const tier = LOOT_TIERS[tierKey];
  const maxRarity = Number(total) >= 18 ? bump(tier.maxRarity) : tier.maxRarity;
  const items = [];
  for (let i = 0; i < (meatgrinder ? 2 : 1); i++) {
    const e = await findOne(kindFor(rng()), maxRarity, tier, rng) ?? await findOne("consumable", maxRarity, tier, rng);
    if (e) items.push(markFound(e, { day, terrain, terrainLabel }));
  }
  return {
    id: globalThis.foundry?.utils?.randomID?.() ?? `chult${Date.now().toString(36)}`,
    tier: tierKey, maxRarity, theme: THEME, scale: 1,
    sourceName: terrainLabel ? loc("Chult.SourceName", { terrain: terrainLabel }) : loc("Chult.SourceNameShort"),
    coins: { pp: 0, gp: 0, sp: 0, cp: 0 },
    items
  };
}

/** Los `n` frascos del mercado negro que el guía de Expedición saca de cada alijo. Distintos entre sí. */
export async function contraband(n = 1, level = partyLevel()) {
  const pool = contrabandPool(LOOT_TIERS[tierForLevel(level)].maxRarity), out = [];
  while (out.length < n && pool.length) { const [c] = pool.splice(Math.floor(Math.random() * pool.length), 1), e = await buildLootEntry(c.source, c.entry); if (e) out.push(e); }
  return out;
}

const gmIds = () => (game.users?.filter?.(u => u.isGM) ?? []).map(u => u.id);

function findsHTML(items) {
  return `<ul class="aa-chult-finds">${items.map(x => {
    const brands = (x.brands ?? []).map(b => `<span class="aa-forge-pill is-brand">${esc(loc("Brand.Pill", { name: loc(`Brand.Name.${b.key}`), level: b.level }))}</span>`).join(" ");
    const qty = x.quantity > 1 ? ` ×${x.quantity}` : "";
    return `<li><strong>${esc(x.name)}${esc(qty)}</strong> <span class="aa-muted">· ${esc(loc(`Rarity.${x.rarity}`))}</span>${brands ? ` ${brands}` : ""}</li>`;
  }).join("")}</ul>`;
}

/** Aviso de Expedición por Chult: tira la probabilidad y, si sale, tarjeta para el DJ con los hallazgos. */
export async function onCacheOpened(data = {}) {
  if (!game.user?.isGM) return null;
  // Lo del mercado negro lo trae el guía: sale siempre, aunque los hallazgos estén apagados.
  const extra = Number(data.stash) > 0 ? await contraband(Number(data.stash)) : [];
  const chance = getSetting("chultCaches") ? Math.max(0, Math.min(100, Number(getSetting("chultCacheChance")) || 0)) : 0, hit = Math.random() * 100 < chance;
  if (!hit && !extra.length) return null;
  const loot = await rollChultFind({ total: data.total, meatgrinder: data.meatgrinder ?? isMeatgrinder(), level: partyLevel(), day: data.day, terrain: data.terrain, terrainLabel: data.terrainLabel });
  loot.items = [...(hit ? loot.items : []), ...extra];
  if (!loot.items.length) return null;
  const recipient = data.recipientId ? game.actors?.get?.(data.recipientId) ?? null : null;
  const subtitle = [data.name, data.terrainLabel, data.day ? loc("Chult.Day", { day: data.day }) : ""].filter(Boolean).join(" · ");
  const buttons = [
    ...(recipient ? [{ action: "aa-chult-give", icon: "fa-solid fa-hand-holding-hand", label: loc("Chult.Give", { name: recipient.name }) }] : []),
    { action: "aa-chult-generator", icon: "fa-solid fa-dice-d20", label: loc("Chult.ToGenerator") },
    { action: "aa-chult-discard", icon: "fa-solid fa-xmark", label: loc("Chult.Discard") }
  ];
  const content = chatCard({ icon: "fa-solid fa-box-open", title: loc("Chult.CardTitle"), subtitle,
    body: `<p>${esc(loc(hit ? "Chult.CardIntro" : "Chult.CardStash"))}</p>${hit && extra.length ? `<p>${esc(loc("Chult.CardStashToo", { list: extra.map(x => x.name).join(", ") }))}</p>` : ""}${findsHTML(loot.items)}`, buttons });
  return ChatMessage.create({
    content, whisper: gmIds(), speaker: { alias: loc("Chult.Speaker") },
    flags: { [MODULE_ID]: { kind: "chultCache", chultCache: { loot: JSON.parse(JSON.stringify(loot)), recipientId: recipient?.id ?? null, cacheName: data.name ?? "", done: null } } }
  });
}

const busy = new Set();

/** Cierra la tarjeta del DJ y la marca como resuelta. Devuelve los datos del hallazgo, o null si ya estaba resuelta. */
async function settle(message, done, text) {
  const f = message?.flags?.[MODULE_ID]?.chultCache;
  if (!f || f.done || busy.has(message.id)) return null;
  busy.add(message.id);
  try {
    await message.update({ [`flags.${MODULE_ID}.chultCache.done`]: done, content: closeCard(message.content, text) });
    return f;
  } finally { busy.delete(message.id); }
}

/** «Entregar a …»: los objetos a quien se quedó el alijo y una línea pública. @returns {Promise<number>} cuántos */
export async function giveChultFind(message) {
  const f0 = message?.flags?.[MODULE_ID]?.chultCache;
  const actor = f0?.recipientId ? game.actors?.get?.(f0.recipientId) : null;
  if (!actor || f0.done) return 0;
  const before = message.content;
  const f = await settle(message, "given", loc("Chult.Given", { name: actor.name }));
  if (!f) return 0;
  const items = f.loot?.items ?? [];
  let res;
  try { res = await awardLootToActor(actor, { items, coins: {} }); }
  catch (err) {
    // No se pudo entregar: la tarjeta vuelve a estar abierta para reintentar o pasarlo al Generador.
    await message.update({ [`flags.${MODULE_ID}.chultCache.done`]: null, content: before });
    throw err;
  }
  const names = items.map(x => `<li>${esc(x.name)}${x.quantity > 1 ? ` ×${x.quantity}` : ""}</li>`).join("");
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker?.({ actor }) ?? { alias: actor.name },
    content: chatCard({ icon: "fa-solid fa-box-open", title: loc("Chult.FoundTitle"), subtitle: f.cacheName,
      body: `<p>${esc(loc("Chult.FoundBody", { name: actor.name }))}</p><ul>${names}</ul>` })
  });
  return res.count;
}

/** «Abrir en el Generador»: el botín al Generador para retocarlo o repartirlo. */
export async function chultFindToGenerator(message) {
  const f = await settle(message, "generator", loc("Chult.Generator"));
  if (!f) return null;
  const { openLootWith } = await import("./apps/loot-app.mjs");
  return openLootWith(f.loot, { sourceName: f.loot?.sourceName ?? "", theme: THEME });
}

/** «Descartar». */
export async function discardChultFind(message) {
  return !!(await settle(message, "discarded", loc("Chult.Discarded")));
}

export function registerChultCaches() {
  Hooks.on(CHULT_HOOK, (data) => { onCacheOpened(data).catch(err => console.error(`${MODULE_ID} | alijo de Chult`, err)); });
}
