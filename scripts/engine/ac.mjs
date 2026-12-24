/**
 * Defensiva y Parada: +1 a la CA mientras se empuña el arma (equipada). Defensiva, sin escudo torre; Parada, con otra
 * arma sutil a una mano. Cada una cuenta una vez. Se lleva con un efecto «Guardia» que el módulo mantiene al día.
 * Igual, con sus propios efectos: Placas de acero, Malla con placas, Escudo (n), Sujeta y las propiedades de armadura
 * de Expanded Armoury (Reforzada, Aligerada, Enchapada, Eslabonada, Encuerada, Camuflada, Con bolsillos, Equilibrada,
 * Con pinchos, Bloqueable y Arraigada).
 */
import { MODULE_ID, loc } from "../constants.mjs";
import { aeChange, aeTypeOf, isMagicArmor } from "./util.mjs";
import { hasProp, propValue } from "../registry.mjs";
import { WHEN, rollMode, rollWhen } from "../roll-modes.mjs";
import { fxChanges } from "../magic-parts.mjs";
import { bareItems } from "./magic-items.mjs";

const ARMOR_CATS = new Set(["light", "medium", "heavy"]);
const isTower = (i) => i.type === "equipment" && i.system?.type?.value === "shield"
  && (i.flags?.[MODULE_ID]?.id === "tower" || i.system?.identifier === "tower" || /(torre|tower)/i.test(i.name ?? ""));
const equipped = (actor) => actor.items?.filter?.(i => i.system?.equipped) ?? [];
/** Armadura del cuerpo o escudo que se lleva puesto con esa propiedad. */
const wornWith = (actor, key) => equipped(actor).find(i => i.type === "equipment" && (ARMOR_CATS.has(i.system?.type?.value) || i.system?.type?.value === "shield") && hasProp(i, key)) ?? null;
const equippedArmor = (actor) => equipped(actor).find(i => i.type === "equipment" && ARMOR_CATS.has(i.system?.type?.value)) ?? null;

/** El bonificador de guardia que le toca ahora. */
export function guardBonus(actor) {
  const eq = equipped(actor);
  const weapons = eq.filter(i => i.type === "weapon");
  let n = 0;
  if (weapons.some(w => hasProp(w, "aaDefensive")) && !eq.some(isTower)) n++;
  const parry = weapons.find(w => hasProp(w, "aaParry"));
  if (parry && weapons.some(w => w !== parry && hasProp(w, "fin") && !hasProp(w, "two"))) n++;
  if (weapons.some(w => hasProp(w, "aaDualWielder")) && weapons.filter(w => !hasProp(w, "two")).length >= 2) n++;
  return n;
}

const isShield = (i) => i.type === "equipment" && i.system?.type?.value === "shield";
const idOf = (i) => i?.flags?.[MODULE_ID]?.id ?? i?.system?.identifier;

/** Placas de acero: +1 sin armadura o con ligera, y sin escudo. */
export function steelBonus(actor) {
  const eq = equipped(actor);
  if (!eq.some(i => idOf(i) === "steel-plates") || eq.some(isShield)) return 0;
  const armor = eq.find(i => i.type === "equipment" && ARMOR_CATS.has(i.system?.type?.value));
  return !armor || armor.system.type.value === "light" ? 1 : 0;
}

/** Malla con placas: pesada, pero suma la Destreza hasta +1 (también si es negativa). */
export function platedBonus(actor) {
  const armor = equipped(actor).find(i => idOf(i) === "plated-chainmail");
  if (!armor) return 0;
  return Math.min(Number(actor.system?.abilities?.dex?.mod) || 0, 1);
}

/** Armadura de escamas ss'ressen: +1 a la CA si el portador tiene Armadura natural. */
export function ssressenBonus(actor) {
  const armor = equipped(actor).find(i => idOf(i) === "fimr-ssressen-scale");
  if (!armor) return 0;
  if (actor.system?.attributes?.ac?.calc === "natural") return 1;
  const hasNat = (actor.items ?? []).some(i =>
    (i.type === "feat" || i.type === "race") && /natural\s*armor|armadura\s*natural/i.test(`${i.name ?? ""} ${i.system?.identifier ?? ""}`)
  );
  return hasNat ? 1 : 0;
}

/** Acero vítreo: +1 a las salvaciones de Concentración mientras empuñas un arma o escudo de acero vítreo. */
export function glassSteelBonus(actor) {
  return equipped(actor).some(i => (i.type === "weapon" || isShield(i)) && hasProp(i, "aaGlassSteel")) ? 1 : 0;
}

/** Escudo de acero de Sarish: reacción para añadir su CA a salvaciones contra conjuros/rasgos infernales. */
export function sarishanShieldBonus(actor) {
  return equipped(actor).some(i => isShield(i) && hasProp(i, "aaSarishanSteel")) ? 1 : 0;
}

/** Escudo (n) de un arma equipada: la mayor (no se suman), y nada si llevas un escudo de verdad. */
export function weaponShieldBonus(actor) {
  const eq = equipped(actor);
  if (eq.some(isShield)) return 0;
  return Math.max(0, ...eq.filter(i => i.type === "weapon" && hasProp(i, "aaShield")).map(i => Number(propValue(i, "aaShield")) || 1));
}

/** Las armas Sujeta que lleva equipadas. */
export const grippedWeapons = (actor) => equipped(actor).filter(i => i.type === "weapon" && hasProp(i, "aaGripped"));

/** Nivel (1..3) de una propiedad acumulable en armadura. */
export function armorPropTier(armor, key) {
  if (!armor || !hasProp(armor, key)) return 0;
  const v = Number(propValue(armor, key));
  return Number.isFinite(v) && v >= 1 ? Math.min(3, Math.floor(v)) : 1;
}

/** ¿Cumple el requisito de Armadura equilibrada (|FUE - DES| <= 4)? */
export function isBalancedActive(actor) {
  const armor = equippedArmor(actor);
  if (!armor || !hasProp(armor, "aaBalanced")) return false;
  const str = Number(actor?.system?.abilities?.str?.value) || 0;
  const dex = Number(actor?.system?.abilities?.dex?.value) || 0;
  return Math.abs(str - dex) <= 4;
}

const signed = (n) => `${n >= 0 ? "+" : ""}${n}`;
/** Firma de unos cambios (clave, modo y valor), sin depender del orden en que Foundry guarda sus campos. */
const sig = (changes) => (changes ?? []).map(c => `${c.key}|${aeTypeOf(c)}|${String(c.value)}`).join(";");
const acChanges = (n) => [aeChange("system.attributes.ac.bonus", "add", signed(n))];
/** Pone, cambia o quita un efecto del módulo (por defecto, de CA). */
async function syncEffect(actor, key, n, { name, img, description }, changes = acChanges(n)) {
  const ef = actor.effects?.find?.(e => e.flags?.[MODULE_ID]?.[key]);
  if (!n) { if (ef) await actor.deleteEmbeddedDocuments("ActiveEffect", [ef.id]); return; }
  if (ef) {
    const update = {};
    if (sig(ef.changes) !== sig(changes)) update.changes = changes;
    if (ef.name !== name) update.name = name;
    if (ef.description !== description) update.description = description;
    if (Object.keys(update).length) await ef.update(update);
    return;
  }
  await actor.createEmbeddedDocuments("ActiveEffect", [{ name, img, description, disabled: false, transfer: false, changes, flags: { [MODULE_ID]: { [key]: true } } }]);
}

/** Pone al día los efectos del módulo: Guardia, Placas de acero, Malla con placas, Escudo (n), Sujeta y propiedades de armadura. */
export async function syncGuard(actor) {
  if (!actor?.isOwner) return;
  await syncEffect(actor, "guard", guardBonus(actor), { name: loc("Guard.Name"), img: "icons/equipment/shield/buckler-wooden-boss-steel.webp", description: loc("Guard.Hint") });
  await syncEffect(actor, "steel", steelBonus(actor), { name: loc("Guard.Steel"), img: "icons/equipment/feet/boots-armored-steel-purple.webp", description: loc("Guard.SteelHint") });
  await syncEffect(actor, "plated", platedBonus(actor), { name: loc("Guard.Plated"), img: "icons/equipment/chest/breastplate-banded-steel.webp", description: loc("Guard.PlatedHint") });
  await syncEffect(actor, "ssressenScale", ssressenBonus(actor), { name: loc("Engine.SsressenScale"), img: "icons/equipment/chest/breastplate-layered-leather-green.webp", description: loc("ItemDesc.fimr-ssressen-scale") });
  await syncEffect(actor, "glassSteel", glassSteelBonus(actor), {
    name: loc("Prop.aaGlassSteel"), img: "icons/commodities/gems/gem-faceted-radiant-teal.webp", description: loc("PropDesc.aaGlassSteel")
  }, glassSteelBonus(actor) ? [aeChange("system.attributes.concentration.bonuses.save", "add", "+1")] : []);
  await syncEffect(actor, "sarishanShield", sarishanShieldBonus(actor), {
    name: loc("Prop.aaSarishanSteel"), img: "icons/equipment/shield/pavise-wooden-wings-blue-white.webp", description: loc("PropDesc.aaSarishanSteel")
  }, []);
  await syncEffect(actor, "weaponShield", weaponShieldBonus(actor), { name: loc("Prop.aaShield"), img: "icons/equipment/shield/round-wooden-boss-gold-brown.webp", description: loc("PropDesc.aaShield") });
  await syncEffect(actor, "gripped", grippedWeapons(actor).length ? 1 : 0, { name: loc("Prop.aaGripped"), img: "icons/equipment/hand/gauntlet-armored-steel-grey.webp", description: loc("PropDesc.aaGripped") },
    [aeChange("system.skills.slt.roll.mode", "add", "-1")]);

  const armor = equippedArmor(actor);

  // Reforzada (Bolstered): -3 / -6 / -10 iniciativa, 0 / -5 / -10 velocidad
  const bolTier = armorPropTier(armor, "aaBolstered");
  const bolInit = [0, -3, -6, -10][bolTier];
  const bolSpeed = [0, 0, -5, -10][bolTier];
  const bolChanges = bolTier ? [
    aeChange("system.attributes.init.bonus", "add", signed(bolInit)),
    ...(bolSpeed ? [aeChange("system.attributes.movement.walk", "add", signed(bolSpeed))] : [])
  ] : [];
  await syncEffect(actor, "armorBolstered", bolTier, {
    name: bolTier ? `${loc("Prop.aaBolstered")} (+${bolTier})` : loc("Prop.aaBolstered"),
    img: "icons/equipment/chest/breastplate-banded-steel-gold.webp",
    description: loc("PropDesc.aaBolstered")
  }, bolChanges);

  // Aligerada en armadura (Lightened): +3 / +6 / +10 iniciativa
  const ligTier = Math.max(armorPropTier(armor, "aaLightened"), armorPropTier(equipped(actor).find(isShield), "aaLightened"));
  const ligInit = [0, 3, 6, 10][ligTier];
  await syncEffect(actor, "armorLightened", ligTier, {
    name: ligTier ? `${loc("Prop.aaLightened")} (-${ligTier})` : loc("Prop.aaLightened"),
    img: "icons/equipment/chest/leather-jacket-brown.webp",
    description: loc("PropDesc.aaLightened")
  }, ligTier ? [aeChange("system.attributes.init.bonus", "add", signed(ligInit))] : []);

  // Enchapada / Eslabonada / Encuerada: resistencia no mágica y vulnerabilidad
  const platedOn = armor && hasProp(armor, "aaPlated");
  await syncEffect(actor, "armorPlated", platedOn ? 1 : 0, {
    name: loc("Prop.aaPlated"), img: "icons/equipment/chest/breastplate-scale-grey.webp", description: loc("PropDesc.aaPlated")
  }, platedOn ? [
    aeChange("system.traits.dr.value", "add", "piercing"),
    aeChange("system.traits.dr.bypasses", "add", "mgc"),
    aeChange("system.traits.dv.value", "add", "bludgeoning")
  ] : []);

  const chainOn = armor && hasProp(armor, "aaChainLinked");
  await syncEffect(actor, "armorChainLinked", chainOn ? 1 : 0, {
    name: loc("Prop.aaChainLinked"), img: "icons/equipment/chest/shirt-chainmail-grey.webp", description: loc("PropDesc.aaChainLinked")
  }, chainOn ? [
    aeChange("system.traits.dr.value", "add", "slashing"),
    aeChange("system.traits.dr.bypasses", "add", "mgc"),
    aeChange("system.traits.dv.value", "add", "piercing")
  ] : []);

  const leathOn = armor && hasProp(armor, "aaLeathered");
  await syncEffect(actor, "armorLeathered", leathOn ? 1 : 0, {
    name: loc("Prop.aaLeathered"), img: "icons/equipment/chest/breastplate-collared-leather-brown.webp", description: loc("PropDesc.aaLeathered")
  }, leathOn ? [
    aeChange("system.traits.dr.value", "add", "bludgeoning"),
    aeChange("system.traits.dr.bypasses", "add", "mgc"),
    aeChange("system.traits.dv.value", "add", "slashing")
  ] : []);

  // Camuflada: desventaja en Persuasión y Engaño + etiqueta de terreno
  const camOn = armor && hasProp(armor, "aaCamouflaged");
  const camTerrain = camOn ? propValue(armor, "aaCamouflaged") : null;
  const camLabel = camTerrain ? `${loc("Prop.aaCamouflaged")} (${loc(`Terrain.${camTerrain}`)})` : loc("Prop.aaCamouflaged");
  await syncEffect(actor, "armorCamouflaged", camOn ? 1 : 0, {
    name: camLabel, img: "icons/equipment/back/cloak-collared-purple-gold.webp", description: loc("PropDesc.aaCamouflaged")
  }, camOn ? [
    aeChange("system.skills.per.roll.mode", "add", "-1"),
    aeChange("system.skills.dec.roll.mode", "add", "-1")
  ] : []);

  // Con bolsillos (Pocketed)
  const pocketOn = armor && hasProp(armor, "aaPocketed");
  await syncEffect(actor, "armorPocketed", pocketOn ? 1 : 0, {
    name: loc("Prop.aaPocketed"), img: "icons/commodities/cloth/cloth-roll-worn-blue.webp", description: loc("PropDesc.aaPocketed")
  }, []);

  // Equilibrada (Balanced): aviso en ficha cuando está activa
  const balOn = isBalancedActive(actor);
  await syncEffect(actor, "armorBalanced", balOn ? 1 : 0, {
    name: loc("Prop.aaBalanced"), img: "icons/equipment/chest/shirt-chainmail-steel.webp", description: loc("PropDesc.aaBalanced")
  }, []);

  // Armadura con pinchos (Spiked): ventaja Intimidación, desventaja Persuasión y Engaño
  const spkOn = !!wornWith(actor, "aaSpikedArmor");
  await syncEffect(actor, "armorSpiked", spkOn ? 1 : 0, {
    name: loc("Prop.aaSpikedArmor"), img: "icons/equipment/chest/breastplate-layered-gilded-black.webp", description: loc("PropDesc.aaSpikedArmor")
  }, spkOn ? [
    aeChange("system.skills.itm.roll.mode", "add", "1"),
    aeChange("system.skills.per.roll.mode", "add", "-1"),
    aeChange("system.skills.dec.roll.mode", "add", "-1")
  ] : []);

  // Si se desequipó o quitó la armadura Bloqueable, limpiar el estado bloqueado.
  if (!(armor && hasProp(armor, "aaLockable"))) {
    const lockedIds = (actor.effects?.filter?.(e => e.flags?.[MODULE_ID]?.armorLocked) ?? []).map(e => e.id);
    if (lockedIds.length) await actor.deleteEmbeddedDocuments("ActiveEffect", lockedIds);
  }

  // Seda sombría (Shadowsilk): ventaja en Sigilo en luz tenue u oscuridad (AC5e)
  const shdOn = armor && hasProp(armor, "aaShadowsilk");
  await syncEffect(actor, "armorShadowsilk", shdOn ? 1 : 0, {
    name: loc("Prop.aaShadowsilk"), img: "icons/equipment/chest/shirt-simple-black.webp", description: loc("PropDesc.aaShadowsilk")
  }, shdOn ? [rollWhen("skill:ste", "adv", WHEN.dark)] : []);

  // Arraigada (Rooted): desventaja en pruebas y salvaciones de Destreza
  const rootOn = !!wornWith(actor, "aaRooted");
  await syncEffect(actor, "armorRooted", rootOn ? 1 : 0, {
    name: loc("Prop.aaRooted"), img: "icons/equipment/feet/boots-armored-iron.webp", description: loc("PropDesc.aaRooted")
  }, rootOn ? [
    aeChange("system.abilities.dex.check.roll.mode", "add", "-1"),
    aeChange("system.abilities.dex.save.roll.mode", "add", "-1")
  ] : []);

  // Aterradora (Frightening): ventaja en pruebas de Intimidación
  const frOn = armor && hasProp(armor, "aaFrightening");
  await syncEffect(actor, "armorFrightening", frOn ? 1 : 0, {
    name: loc("Prop.aaFrightening"), img: "icons/equipment/head/helm-barbute-horned-steel.webp", description: loc("PropDesc.aaFrightening")
  }, frOn ? [aeChange("system.skills.itm.roll.mode", "add", "1")] : []);

  // Envuelta en sombras (Shadow Wreathed): ventaja en Sigilo en luz tenue u oscuridad (AC5e)
  const swOn = armor && hasProp(armor, "aaShadowWreathed");
  await syncEffect(actor, "armorShadowWreathed", swOn ? 1 : 0, {
    name: loc("Prop.aaShadowWreathed"), img: "icons/equipment/chest/shirt-simple-black.webp", description: loc("PropDesc.aaShadowWreathed")
  }, swOn ? [rollWhen("skill:ste", "adv", WHEN.dark)] : []);

  // Quitina (Chitin): permite usar 1/2 competencia en lugar de DES para la CA si es mayor
  let chitinBonus = 0;
  if (armor && hasProp(armor, "aaChitin") && armor.system?.type?.value !== "heavy") {
    const dexMod = Number(actor.system?.abilities?.dex?.mod) || 0;
    const halfProf = Math.floor((Number(actor.system?.attributes?.prof) || 2) / 2);
    const maxDex = armor.system?.armor?.dex ?? (armor.system?.type?.value === "medium" ? 2 : 99);
    const effDex = Math.min(maxDex, dexMod);
    const effProf = Math.min(maxDex, halfProf);
    if (effProf > effDex) chitinBonus = effProf - effDex;
  }
  await syncMagicArmor(actor);
  // Brazales, túnicas y anillos que solo protegen sin armadura (o sin armadura ni escudo).
  const bare = bareItems(actor);
  await syncEffect(actor, "magicBare", bare.length, { name: bare.map(b => b.item.name).join(", "), img: bare[0]?.item.img ?? "", description: loc("MagicItem.Note.bare") }, bare.flatMap(b => fxChanges(b.changes)));
  await syncEffect(actor, "motrChitin", chitinBonus, {
    name: loc("Engine.ChitinAC"), img: "icons/equipment/chest/breastplate-chitin-purple.webp", description: loc("PropDesc.aaChitin")
  });
}

const BLOODIED = ["nyb-plate-savior", "nyb-rearguards-chain"];
const wearsMagic = (actor, id) => equipped(actor).find(i => isMagicArmor(i, id)) ?? null;
/** ¿Lleva una armadura mágica que cambia al quedar ensangrentado (a la mitad de sus PG o menos)? */
const wearsBloodied = (actor) => BLOODIED.some(id => wearsMagic(actor, id));

/** Armaduras mágicas cuyo efecto depende del estado del portador: a media vida, o si lanza conjuros divinos. */
async function syncMagicArmor(actor) {
  const hp = actor.system?.attributes?.hp ?? {};
  const half = Number(hp.max) > 0 && Number(hp.value) <= Number(hp.max) / 2;
  const sync = (key, item, changes) => syncEffect(actor, key, item ? 1 : 0, {
    name: item?.name ?? "", img: item?.img ?? "", description: item ? loc(`MagicArmor.Note.${key}`) : ""
  }, item ? changes : []);
  await sync("bloodiedSavior", half ? wearsMagic(actor, "nyb-plate-savior") : null, [
    ...["bludgeoning", "piercing", "slashing"].map(t => aeChange("system.traits.dr.value", "add", t)), aeChange("system.traits.dr.bypasses", "add", "mgc")
  ]);
  await sync("bloodiedRearguard", half ? wearsMagic(actor, "nyb-rearguards-chain") : null, ["str", "dex"].flatMap(a => [...rollMode(`check:${a}`, "adv"), ...rollMode(`attack:${a}`, "adv")]));
  const divine = [...(actor.items ?? [])].some(i => i.type === "class" && ["cleric", "druid", "paladin", "ranger"].includes(i.system?.identifier) && i.system?.spellcasting?.progression !== "none");
  await sync("divineAegis", divine ? wearsMagic(actor, "fimr-aegis-crusader") : null, acChanges(1));
}

/** Bloquear (reacción): +bonificador por competencia a la CA hasta el siguiente ataque o el inicio de su turno. */
export async function applyBlock(actor, item) {
  if (!actor) return null;
  const old = actor.effects?.filter?.(e => e.flags?.[MODULE_ID]?.block) ?? [];
  if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old.map(e => e.id));
  const prof = Number(actor.system?.attributes?.prof) || 0;
  const [ef] = await actor.createEmbeddedDocuments("ActiveEffect", [{ name: loc("Prop.aaBlock"), img: item?.img ?? "icons/equipment/shield/buckler-iron-cross-gray.webp",
    description: loc("PropDesc.aaBlock"), disabled: false, transfer: false, origin: item?.uuid,
    duration: { rounds: 1, startRound: game.combat?.round ?? null, startTurn: game.combat?.turn ?? null },
    changes: [aeChange("system.attributes.ac.bonus", "add", `+${prof}`)],
    flags: { [MODULE_ID]: { block: true }, dae: { specialDuration: ["isAttacked", "turnStart"] } } }]);
  return ef ?? null;
}

/** Bloqueable (acción): alterna el bloqueo de la armadura (+5 CA, velocidad 0 e incapacitado). */
export async function toggleLockable(actor, item) {
  if (!actor) return null;
  const old = actor.effects?.filter?.(e => e.flags?.[MODULE_ID]?.armorLocked) ?? [];
  if (old.length) {
    await actor.deleteEmbeddedDocuments("ActiveEffect", old.map(e => e.id));
    ui.notifications?.info?.(loc("ArmorFx.Unlocked"));
    return null;
  }
  const [ef] = await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc("ArmorFx.LockedName"),
    img: item?.img ?? "icons/equipment/chest/breastplate-plate-steel-blue.webp",
    description: loc("PropDesc.aaLockable"),
    disabled: false, transfer: false, origin: item?.uuid,
    statuses: ["incapacitated"],
    changes: [
      aeChange("system.attributes.ac.bonus", "add", "+5"),
      aeChange("system.attributes.movement.walk", "override", "0")
    ],
    flags: { [MODULE_ID]: { armorLocked: true } }
  }]);
  ui.notifications?.info?.(loc("ArmorFx.Locked"));
  return ef ?? null;
}

/** Parada reactiva (reacción): +2 a la CA hasta el inicio de su próximo turno. */
export async function applyParrying(actor, item) {
  if (!actor) return null;
  const old = actor.effects?.filter?.(e => e.flags?.[MODULE_ID]?.parrying) ?? [];
  if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old.map(e => e.id));
  const [ef] = await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc("ArmorFx.ParryingName"),
    img: item?.img ?? "icons/weapons/swords/sword-guard.webp",
    description: loc("PropDesc.aaParrying"),
    disabled: false, transfer: false, origin: item?.uuid,
    duration: { rounds: 1, startRound: game.combat?.round ?? null, startTurn: game.combat?.turn ?? null },
    changes: [aeChange("system.attributes.ac.bonus", "add", "+2")],
    flags: { [MODULE_ID]: { parrying: true }, dae: { specialDuration: ["turnStart"] } }
  }]);
  return ef ?? null;
}

/** De precisión (Mira): -1 a la CA hasta el final de su próximo turno tras disparar. */
export async function applyAimingPenalty(actor, item) {
  if (!actor) return null;
  const old = actor.effects?.filter?.(e => e.flags?.[MODULE_ID]?.aimingPenalty) ?? [];
  if (old.length) await actor.deleteEmbeddedDocuments("ActiveEffect", old.map(e => e.id));
  const [ef] = await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: loc("ArmorFx.AimingName"),
    img: item?.img ?? "icons/weapons/bows/longbow-recurve.webp",
    description: loc("PropDesc.aaAiming"),
    disabled: false, transfer: false, origin: item?.uuid,
    duration: { rounds: 1, startRound: game.combat?.round ?? null, startTurn: game.combat?.turn ?? null },
    changes: [aeChange("system.attributes.ac.bonus", "add", "-1")],
    flags: { [MODULE_ID]: { aimingPenalty: true }, dae: { specialDuration: ["turnEnd"] } }
  }]);
  return ef ?? null;
}

export function registerGuard() {
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    const actor = activity?.actor ?? activity?.item?.actor;
    if (activity?.id === "aaBlock000000000") applyBlock(actor, activity.item).catch(err => console.warn(`${MODULE_ID} | bloqueo`, err));
    if (activity?.id === "aaLockable000000") toggleLockable(actor, activity.item).catch(err => console.warn(`${MODULE_ID} | bloqueo-armadura`, err));
    if (activity?.id === "aaQuickRel000000" && activity.item?.system?.equipped) {
      activity.item.update({ "system.equipped": false }).then(() => {
        ui.notifications?.info?.(loc("Engine.QuickReleaseDone", { actor: actor?.name ?? "", item: activity.item.name }));
      }).catch(err => console.warn(`${MODULE_ID} | liberación`, err));
    }
    if (activity?.id === "aaParrying000000") applyParrying(actor, activity.item).catch(err => console.warn(`${MODULE_ID} | parada`, err));
  });
  const run = (item, userId) => { if (userId === game.user.id && item?.actor) syncGuard(item.actor).catch(err => console.warn(`${MODULE_ID} | guardia`, err)); };
  Hooks.on("createItem", (item, _o, userId) => run(item, userId));
  Hooks.on("updateItem", (item, _c, _o, userId) => run(item, userId));
  Hooks.on("deleteItem", (item, _o, userId) => run(item, userId));
  // La Malla con placas y Armadura equilibrada dependen de las características.
  Hooks.on("updateActor", (actor, changes, _o, userId) => {
    if (userId === game.user.id && (changes?.system?.abilities?.dex || changes?.system?.abilities?.str || (changes?.system?.attributes?.hp && wearsBloodied(actor)))) {
      syncGuard(actor).catch(err => console.warn(`${MODULE_ID} | guardia`, err));
    }
  });
}
