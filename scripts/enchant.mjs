/**
 * Encantamientos (E): se compran o se fabrican para un arma cuerpo a cuerpo (1000 po) o para cinco piezas de munición
 * (250 po). Para fabricarlos hay que ser competente con herramientas de herrero y saber lanzar al menos un conjuro
 * (10 minutos, que pueden ir en un descanso corto o largo). Un objeto sólo admite un encantamiento.
 */
import { chatCard } from "./chat-card.mjs";
import { propBadge } from "./badges.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { ELEMENTAL_TYPES, EXOTIC_TYPES, PROP } from "./data/properties.mjs";
import { hasProp } from "./registry.mjs";
import { payGold, purseCp } from "./money.mjs";
import { consumeOne } from "./upgrades.mjs";
import { buildActivityPartPatch } from "./engine/util.mjs";
import { syncWeaponBane } from "./bane-bridge.mjs";
import { magicUpdate } from "./magic-sources.mjs";

export const ENCHANT_COST = Object.freeze({ weapon: 1000, ammo: 250 });
const AMMO_BATCH = 5;
const CHOICE = { aaElemental: ELEMENTAL_TYPES, aaExotic: EXOTIC_TYPES };

/** ¿Puede fabricarlos? (Comprarlos no pide nada.) */
export function canEnchant(actor, mode = "craft") {
  if (mode === "buy") return true;
  const smith = Number(actor?.system?.tools?.smith?.value) >= 1;
  const caster = !!actor?.system?.attributes?.spellcasting
    || !!actor?.items?.some?.(i => i.type === "spell")
    || Object.values(actor?.system?.spells ?? {}).some(s => Number(s?.max) > 0);
  return smith && caster;
}

const isAmmo = (item) => item?.type === "consumable" && item.system?.type?.value === "ammo";
const isMelee = (item) => item?.type === "weapon" && (CONFIG.DND5E.weaponTypeMap?.[item.system?.type?.value] === "melee");
const isWeapon = (item) => item?.type === "weapon";
const ARCHER_ENCHANTS = new Set(["aaVoltaic", "aaSeeker"]);

/** Lo que se puede encantar de esta ficha. */
export const enchantable = (actor) => (actor?.items?.contents ?? [...(actor?.items ?? [])])
  .filter(i => (isWeapon(i) || (isAmmo(i) && Number(i.system?.quantity) >= AMMO_BATCH)) && !i.flags?.[MODULE_ID]?.enchanted && !(i.flags?.[MODULE_ID]?.brands?.length));

/** Etiqueta de la elección (tipo de daño o de criatura). */
export const choiceLabel = (prop, choice) => {
  if (!choice) return "";
  if (prop === "aaSlaying") return [choice].flat().map(c => loc(`Creature.${c}`) === `AA.Creature.${c}` ? c : loc(`Creature.${c}`)).join(" y ");
  return loc(`Damage.${choice}`);
};

const enchantLabel = (prop, choice) => `${loc(`Prop.${prop}`).replace(/\s*\(E\)$/, "")}${choice ? `: ${choiceLabel(prop, choice)}` : ""}`;
const baseName = (name) => String(name ?? "").trim();

/**
 * Lo que costaría encantar y cómo quedaría, sin tocar nada (para la forja y para `enchant`).
 * @returns {{cost: number, name: string, error: string|null, batch: number}}
 */
export function findEnchantRune(actor, prop) {
  return (actor?.items?.contents ?? [...(actor?.items ?? [])])
    .find(i => i.flags?.[MODULE_ID]?.forEnchant === prop && Number(i.system?.quantity) > 0) ?? null;
}

export function enchantPlan(actor, item, prop, choice = null, mode = "craft", pay = true) {
  const ammo = isAmmo(item);
  const runeItem = findEnchantRune(actor, prop);
  const cost = runeItem ? 0 : (ammo ? ENCHANT_COST.ammo : ENCHANT_COST.weapon);
  const plan = { cost, runeItem, kitName: runeItem?.name ?? null, name: item ? `${baseName(item.name)} (${enchantLabel(prop, choice)})` : "", error: null, batch: ammo ? AMMO_BATCH : 1 };
  const fail = (key, data) => ({ ...plan, error: loc(`Enchant.Err.${key}`, data) });
  if (PROP[prop]?.kind !== "enchant") return fail("prop");
  if (!item) return fail("kind");
  if (item.flags?.[MODULE_ID]?.enchanted) return fail("already", { name: item.name });
  if (item.flags?.[MODULE_ID]?.brands?.length) return fail("branded", { name: item.name });
  if (!ammo && !(ARCHER_ENCHANTS.has(prop) ? isWeapon(item) : isMelee(item))) return fail("kind");
  if (ammo && Number(item.system?.quantity) < AMMO_BATCH) return fail("ammo");
  if (CHOICE[prop] && !CHOICE[prop].includes(choice)) return fail("choice");
  if (prop === "aaSlaying" && ![choice].flat().filter(Boolean).length) return fail("choice");
  if (pay && !runeItem && !canEnchant(actor, mode)) return fail("craft");
  if (pay && !runeItem && purseCp(actor) < cost * 100) return fail("gold", { cost });
  return plan;
}

/**
 * Encanta un arma o cinco municiones.
 * @param {Actor} actor  Quien paga (y fabrica, si `mode` es «craft»).
 * @param {Item} item
 * @param {string} prop  Propiedad (E).
 * @param {string|string[]|null} choice  Tipo de daño (Elemental, Exótica) o de criatura (Matadora).
 * @param {{mode?: "craft"|"buy"}} [options]
 * @returns {Promise<Item>} el objeto encantado (en la munición, el lote nuevo de 5).
 */
export async function enchant(actor, item, prop, choice = null, { mode = "craft", pay = true } = {}) {
  const plan = enchantPlan(actor, item, prop, choice, mode, pay);
  if (plan.error) throw new Error(plan.error);
  const ammo = isAmmo(item), cost = pay ? plan.cost : 0;
  if (pay) {
    if (plan.runeItem) await consumeOne(plan.runeItem);
    else if (!(await payGold(actor, cost))) throw new Error(loc("Enchant.Err.gold", { cost }));
  }
  const extra = {
    [`flags.${MODULE_ID}.enchanted`]: prop,
    ...(choice ? { [`flags.${MODULE_ID}.props.${prop}`]: choice } : {})
  };
  const glow = prop === "aaGlowing" ? glowActivity() : null;
  let target = item;
  if (ammo) {
    const data = item.toObject();
    delete data._id;
    foundry.utils.setProperty(data, "system.quantity", AMMO_BATCH);
    const left = Number(item.system.quantity) - AMMO_BATCH;
    if (left > 0) await item.update({ "system.quantity": left }); else await item.delete();
    [target] = await actor.createEmbeddedDocuments("Item", [data]);
  }
  const props = [...new Set([...(target.system.properties ?? []), prop])];
  const bakedPart = !ammo && prop === "aaElemental" && choice ? { number: 2, denomination: 4, type: choice }
    : !ammo && prop === "aaExotic" && choice ? { number: 1, denomination: 8, type: choice }
    : !ammo && prop === "aaVoltaic" ? { number: 1, denomination: 4, type: "lightning" }
    : null;
  const partPatch = bakedPart ? buildActivityPartPatch(target, prop, bakedPart) : {};
  const critPatch = {};
  if (!ammo && prop === "aaSeeker") {
    for (const act of target.system?.activities ?? []) {
      if (act?.type === "attack" && act.id) {
        const curThr = Number(act.attack?.critical?.threshold);
        if (!Number.isFinite(curThr) || curThr > 19) critPatch[`system.activities.${act.id}.attack.critical.threshold`] = 19;
      }
    }
  }
  await target.update(magicUpdate(target, {
    "system.properties": props,
    ...(glow ? { "system.activities.aaGlow0000000000": glow } : {}),
    ...partPatch,
    ...critPatch,
    ...extra
  }, { add: true }));
  const text = loc("Enchant.Card", { name: actor.name, item: target.name, cost, how: loc(`Enchant.Mode.${mode}`) });
  const body = `<p>${esc(text)}</p><p>${propBadge(prop, choice ? choiceLabel(prop, choice) : undefined)}</p><p class="aa-muted">${esc(loc(`PropDesc.${prop}`))}</p>`;
  await ChatMessage.create({ content: chatCard({ img: target.img, title: loc("Enchant.Title"), subtitle: target.name, body }),
    speaker: { alias: actor.name }, flags: { [MODULE_ID]: { kind: "enchant" } } });
  await syncWeaponBane(target).catch(() => {});
  return target;
}

function glowActivity() {
  return { _id: "aaGlow0000000000", type: "utility", name: loc("Enchant.Glow"), sort: 0,
    activation: { type: "bonus", value: 1, condition: "", override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: loc("PropDesc.aaGlowing") }, duration: { units: "inst", concentration: false, override: false },
    effects: [], range: { override: false, units: "self" }, target: { prompt: false, override: false, affects: { type: "self" } },
    roll: { formula: "", name: "", prompt: false, visible: false }, uses: { spent: 0, recovery: [] } };
}

export const hasEnchant = (item) => Object.keys(PROP).some(k => PROP[k].kind === "enchant" && hasProp(item, k));
