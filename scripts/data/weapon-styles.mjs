/**
 * Buscador por estilo: qué se le puede pedir a un arma, con qué palabras y qué armas lo cumplen.
 *
 * `test(w)` recibe la entrada del catálogo ya rebalanceada, con `props` como Set. `words` reconoce la petición escrita en
 * español o en inglés («algo a una mano, con alcance y que derribe»). Los nombres están en `AA.Style.Want.<id>`.
 */
import { applyTacticalRebalance } from "./rebalance.mjs";
import { CATALOG } from "./catalog.mjs";

const any = (...keys) => (w) => keys.some(k => w.props.has(k));
const FIREARM_AMMO = new Set(["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "cannonball", "grenadeRound"]);
/** Las de *Clockwork Armory* llevan pólvora pero ninguna propiedad que lo diga. */
const CLOCKWORK_GUNS = new Set(["cane-gun", "palm-pistol", "burst-rifle", "sawed-off-shotgun"]);
export const isFirearm = (w) => w.group === "firearm" || CLOCKWORK_GUNS.has(w.id) || any("aaBlackpowder", "aaLLReload", "aaMisfire", "aaGunpowder")(w) || /^fimr-(flintlock|althares-gift)/.test(w.id) || FIREARM_AMMO.has(w.ammo) || FIREARM_AMMO.has(w.ammoType);
export const isRangedWeapon = (w) => /R$/.test(w.category ?? "");
const dealt = (type) => (w) => (w.damage?.types ?? []).includes(type) || w.props.has("aaVariable") || w.props.has("aaKitted");

/** Clase de arma, por su nombre en inglés: es lo que la gente pide primero («un hacha», «algo tipo lanza»). */
const KIND = {
  dagger: /(?<!-and-)dagger(?!-axe)|knife(?!r)|dirk|shiv|\bsai\b|tanto|kukri|stiletto|punching|athame|yoroi/i,
  sword: /sword|sab(er|re)|katana|rapier|gladius|falchion|falcata|cutlass|scimitar|khopesh|messer|katzbalger|claymore|zweihander|flamberge|wakizashi|kodachi|uchigatana|ninjato|\bjian\b|\bdao\b|kopis|tulwar|khanda|estoc|shashka|shotel|machete|parang|nagamaki|nodachi|changdao|drakkar|sapara|whipblade/i,
  axe: /axe|hatchet|tomahawk|cleaver|bardiche|berdysh|adze|kpinga/i,
  blunt: /mace|club|hammer|maul|morningstar|flail|baton|truncheon|cudgel|mallet|kanabo|pernach|tonfa|nunchaku|\bsap\b|goblin bone|frying|\bpick\b|bec[- ]de/i,
  polearm: /spear|\blance|glaive|halberd|\bpike|polearm|poleax|ranseur|partisan|trident|naginata|guandao|guan|billhook|spetum|yari|fork|swordstaff|\bge\b|\bji\b|podao|ngao|woldo|voulge|brandistock|javelin|harpoon|pilum|bladestaff|scythe|catcher/i,
  staff: /staff(?! sling)|\bstick\b|chopstick|\bbo\b|\bpole\b|hanbo|taiaha|lajatang/i,
  chain: /whip|chain|kusari|scourge|cat-o|urumi|rope|scarf|meteor|yoyo/i,
  fist: /knuckle|gauntlet|cestus|claw|glove|tekko|fist|katar|pata|bagh|nekode|myrmex|sphairai|wristblade/i,
  bow: /(?<!cross)bow\b(?!blade)|daikyu|hankyu|bowblade/i,
  crossbow: /crossbow|arbalest|chu-ko|bolter|needler/i
};
const plainName = (w) => String(w.en ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const ofKind = (k) => (w) => KIND[k].test(plainName(w)) && !(k === "polearm" && KIND.axe.test(plainName(w)) && !/pole|halberd/i.test(plainName(w)));
const others = (k) => Object.keys(KIND).filter(x => x !== k);

export const STYLE_GROUPS = Object.freeze([
  { id: "kind", wants: [
    { id: "sword", icon: "fa-solid fa-khanda", words: /espad|sable|katana|estoque|cimitarra|alfanje|machete|\bsword|sab(er|re)|rapier/i },
    { id: "axe", icon: "fa-solid fa-axe-battle", words: /hacha|\baxe/i },
    { id: "blunt", icon: "fa-solid fa-hammer-war", words: /maza|martillo|garrote|porra|mangual|\bmace|hammer|\bclub|flail/i },
    { id: "polearm", icon: "fa-solid fa-location-arrow", words: /lanza(?!r|b)|alabarda|pica\b|guja|tridente|arma de asta|guada[ñn]a|spear|halberd|glaive|polearm|pike|scythe/i },
    { id: "staff", icon: "fa-solid fa-staff", words: /bast[oó]n|\bstaff|quarterstaff/i },
    { id: "dagger", icon: "fa-solid fa-dagger", words: /daga|cuchillo|pu[ñn]al|dagger|knife/i },
    { id: "chain", icon: "fa-solid fa-link", words: /l[aá]tigo|cadena|\bwhip|chain/i },
    { id: "fist", icon: "fa-solid fa-hand-fist", words: /pu[ñn]o|guantelete|garra|\bfist|gauntlet|claw|knuckle/i },
    { id: "bow", icon: "fa-solid fa-bow-arrow", words: /\barcos?\b|\bbow\b|longbow/i },
    { id: "crossbow", icon: "fa-solid fa-crosshairs", words: /ballesta|crossbow/i }
  ].map(w => ({ ...w, test: ofKind(w.id), not: others(w.id) })) },
  { id: "grip", wants: [
    { id: "oneHand", icon: "fa-solid fa-hand-fist", test: (w) => !w.props.has("two"), words: /una (sola )?mano|one[- ]hand|single hand/i, not: ["twoHands"] },
    { id: "twoHands", icon: "fa-solid fa-hands", test: any("two", "ver"), words: /dos manos|two[- ]hand|ambas manos|both hands/i, not: ["oneHand"] },
    { id: "light", icon: "fa-solid fa-feather", test: any("lgt"), words: /\bliger[ao]|\blight\b|dos armas|two weapons|dual[- ]wield|mano torpe|off[- ]?hand/i },
    { id: "finesse", icon: "fa-solid fa-wand-sparkles", test: any("fin", "aaAgile", "aaOneHandFinesse"), words: /\bsutil|destreza|finesse|dexterity|\b[aá]gil/i }
  ] },
  { id: "range", wants: [
    { id: "melee", icon: "fa-solid fa-khanda", test: (w) => !isRangedWeapon(w), words: /cuerpo a cuerpo|\bmelee/i, not: ["ranged"] },
    { id: "reach", icon: "fa-solid fa-ruler", test: any("rch"), words: /(con|de|tenga) (m[aá]s )?alcance|\breach\b|10 pies|10 f(ee|oo)?t/i },
    { id: "thrown", icon: "fa-solid fa-person-walking-arrow-right", test: any("thr"), words: /arroj|lanzar|lance\b|lanzable|thrown|\bthrow/i },
    { id: "ranged", icon: "fa-solid fa-bullseye", test: isRangedWeapon, words: /a distancia|dispar|ranged|shoot/i, not: ["melee"] },
    { id: "firearm", icon: "fa-solid fa-gun", test: isFirearm, words: /de fuego|p[oó]lvora|pistola|rifle|mosquete|escopeta|firearm|gunpowder|\bgun|pistol|musket|shotgun/i }
  ] },
  { id: "does", wants: [
    { id: "trip", icon: "fa-solid fa-person-falling", test: any("aaTripping", "aaLift", "aaPunting"), words: /derrib|tumb|zancadill|\btrip|prone|knock/i },
    { id: "disarm", icon: "fa-solid fa-hand", test: any("aaDisarm", "aaDisarming"), words: /desarm|disarm/i },
    { id: "grab", icon: "fa-solid fa-link", test: any("aaDrag", "aaEntangling", "aaCorral", "aaRestraining", "aaHook", "aaTrap", "aaBrawler", "aaLift"), words: /agarr|apres|arrastr|enganch|gancho|atrap|sujet|grab|grappl|hook|drag|entangl|restrain/i },
    { id: "protect", icon: "fa-solid fa-shield-halved", test: any("aaDefensive", "aaParry", "aaBlock", "aaDefending", "aaDeflect", "aaShield", "aaDualWielder", "aaParrying"), words: /proteg|proteja|defen|parar|parada|bloque|protect|defen[cs]|parry|block/i },
    { id: "extra", icon: "fa-solid fa-bolt", test: any("aaDouble", "aaFlexible", "aaHafted", "aaPolearm", "aaRepeater", "aaLLRepeating", "aaDoubleHeaded", "aaDoubleEnded", "aaSplit", "aaMultiShot", "aaDoubleDecked"), words: /ataque extra|m[aá]s ataques|acci[oó]n adicional|otro ataque|extra attack|bonus action|more attacks|r[aá]pid[ao]|\bfast/i },
    { id: "many", icon: "fa-solid fa-burst", test: any("aaScatter", "aaLLScatter", "aaBurstFire", "aaAutomatic", "aaLLBurst", "aaExplosive", "aaLLExplosive"), words: /varios|muchos|[aá]rea|a la vez|grupo|several|many|crowd|area/i },
    { id: "armor", icon: "fa-solid fa-hammer", test: any("aaArmorPiercing", "aaBludgeon", "aaPenetrating", "aaBypass", "aaPenetrate", "aaShredding"), words: /armadura|escudos|perfor|acorazad|armou?r|shields?\b|pierc(e|ing) armor/i },
    { id: "bleed", icon: "fa-solid fa-droplet", test: any("aaBleeding"), words: /sangr|bleed/i },
    { id: "crit", icon: "fa-solid fa-crosshairs", test: any("aaBrutal", "aaLacerate", "aaLethal", "aaBludgeon", "aaPenetrate"), words: /cr[ií]tic|brutal|critical|\bcrit/i },
    { id: "charge", icon: "fa-solid fa-person-running", test: any("aaMomentum", "aaSet", "aaChargeBreaker"), words: /a la carga|\bcarga(r|ndo)\b|corriendo|carrerilla|\bcharg/i },
    { id: "mounted", icon: "fa-solid fa-horse", test: any("aaMount"), words: /montad|montar|a caballo|montura|jinete|mounted|horse|\brid(e|ing)/i },
    { id: "hide", icon: "fa-solid fa-user-secret", test: any("aaHidden", "aaCovert", "aaWhisperString"), words: /esconder|ocult|sigil|silencios|discret|conceal|hidden|hide|stealth|silent|quiet/i },
    { id: "monk", icon: "fa-solid fa-yin-yang", test: any("aaMonk"), words: /monje|artes marciales|monk|martial arts/i }
  ] },
  { id: "damage", wants: [
    { id: "slashing", icon: "fa-solid fa-scissors", test: dealt("slashing"), words: /cortante|que corte|slash/i },
    { id: "piercing", icon: "fa-solid fa-location-pin", test: dealt("piercing"), words: /perforante|que pinche|piercing/i },
    { id: "bludgeoning", icon: "fa-solid fa-gavel", test: dealt("bludgeoning"), words: /contundente|que aplaste|bludgeon|blunt/i }
  ] }
]);
export const WANTS = Object.freeze(STYLE_GROUPS.flatMap(g => g.wants));
export const WANT_BY_ID = Object.freeze(Object.fromEntries(WANTS.map(w => [w.id, w])));

/** Lo que se reconoce en una frase, en el orden de la lista. */
export function wantsFromText(text) {
  const found = WANTS.filter(w => w.words.test(String(text ?? ""))).map(w => w.id);
  // «Derribe a varios jinetes» puede pedir cosas contrarias; se queda la primera.
  return found.filter((id, i) => !found.slice(0, i).some(o => WANT_BY_ID[o].not?.includes(id)));
}

/** Pegas que bajan una recomendación (y cuánto). */
const DRAWBACKS = { aaMisfire: 1, aaLongLoad: 1, aaReload: 0.5, lod: 0.7, aaUnwieldy: 1.2, aaCumbersome: 0.4, aaBulky: 0.8, aaKnockback: 0.6, aaLLReload: 0.4, aaLLBulky: 0.5 };
const DENOM = { pp: 10, gp: 1, ep: 0.5, sp: 0.1, cp: 0.01 };
const NOT_FOR_SALE = new Set(["improvised-weapon", "unarmed-strike"]);
export const priceOf = (w) => (Number(w.cost?.value) || 0) * (DENOM[w.cost?.denomination] ?? 1);
const rarityOf = (w) => w.rarity ?? "common";
const isMagic = (w) => rarityOf(w) !== "common" || w.props.has("mgc");

/** Todas las armas del catálogo (sin las improvisadas) tal como están en la mesa. */
let _weapons = null;
export const allWeapons = () => (_weapons ??= CATALOG.filter(e => e.kind === "weapon" && !NOT_FOR_SALE.has(e.id)).map(applyTacticalRebalance));

const dice = (d) => { const m = String(d ?? "").match(/^(\d+)d(\d+)$/); return m ? Number(m[1]) * (Number(m[2]) + 1) / 2 : 0; };
const average = (w, wants) => {
  const base = w.damage ? w.damage.number * (w.damage.die + 1) / 2 : 0;
  return w.props.has("ver") && !wants.includes("oneHand") ? Math.max(base, dice(w.values?.ver)) : base;
};

/** Con qué característica pega mejor y cuánto suma. */
export function abilityFor(w, mods = {}) {
  const str = Number(mods.str) || 0, dex = Number(mods.dex) || 0;
  if (w.props.has("aaCumbersome") || w.props.has("aaLLBulky")) return { key: "str", mod: str };
  if (["fin", "aaAgile", "aaOneHandFinesse"].some(k => w.props.has(k)) || (mods.monk && w.props.has("aaMonk"))) return dex > str ? { key: "dex", mod: dex } : { key: "str", mod: str };
  return isRangedWeapon(w) && !(w.props.has("thr") && !w.ammo) ? { key: "dex", mod: dex } : { key: "str", mod: str };
}

/**
 * Las armas que mejor cumplen lo pedido, de mejor a peor.
 * @param {object} o
 * @param {string[]} o.wants     lo que se pide (ids de WANTS)
 * @param {object[]} [o.weapons] de dónde elegir (por defecto, todo el catálogo)
 * @param {number|null} [o.budget] precio máximo en po
 * @param {boolean} [o.magic]    también las mágicas
 * @param {boolean} [o.firearms] también las de fuego aunque no se pidan
 * @param {object} [o.mods]      { str, dex, monk, small, goblin } de quien la va a llevar
 * @param {(w: object) => boolean} [o.canUse] si es competente con ella
 * @returns {{ weapon: object, has: string[], lacks: string[], average: number, ability: string, price: number, score: number }[]}
 */
export function rankWeapons({ wants = [], weapons = allWeapons(), budget = null, magic = false, firearms = true, mods = {}, canUse = null, price = priceOf } = {}) {
  const out = [];
  for (const w of weapons) {
    if (!magic && isMagic(w)) continue;
    if (!firearms && !wants.includes("firearm") && isFirearm(w)) continue;
    const cost = price(w);
    if (budget !== null && cost > budget) continue;
    if (canUse && !canUse(w)) continue;
    if (w.props.has("aaGoblinFit") && !mods.goblin) continue;
    if (mods.small && w.props.has("hvy")) continue;
    const has = wants.filter(id => WANT_BY_ID[id]?.test(w)), lacks = wants.filter(id => !has.includes(id));
    if (wants.length && !has.length) continue;
    const ability = abilityFor(w, mods), avg = average(w, wants);
    const perks = [...w.props].filter(p => p.startsWith("aa") && !(p in DRAWBACKS)).length;
    const bad = [...w.props].reduce((n, p) => n + (DRAWBACKS[p] ?? 0), 0);
    const strong = w.props.has("aaStrength") && (Number(mods.strScore) || 10) < (Number(w.values?.aaStrength) || 13) ? 3 : 0;
    // El modificador cuenta dos veces: para acertar y para el daño.
    const score = has.length * 100 + avg + ability.mod * 2 + Math.min(4, perks) * 0.6 - bad - strong - Math.log10(1 + cost) * 0.5;
    out.push({ weapon: w, has, lacks, average: avg, ability: ability.key, mod: ability.mod, price: cost, score });
  }
  return out.sort((a, b) => b.score - a.score || a.price - b.price || a.weapon.id.localeCompare(b.weapon.id));
}

/** Cuánto se parecen dos armas: mismas propiedades, mismo dado y misma mano. */
function alike(a, b) {
  if ((a.damage?.die ?? 0) !== (b.damage?.die ?? 0) || (a.damage?.number ?? 0) !== (b.damage?.number ?? 0)) return false;
  const both = [...a.props].filter(p => b.props.has(p)).length, all = new Set([...a.props, ...b.props]).size;
  return !all || both / all >= 0.6;
}

/** Tres (o `n`) recomendaciones distintas entre sí, sin bajar de aciertos solo por variar. */
export function pickStyles(ranked, n = 3, skip = []) {
  const rest = ranked.filter(r => !skip.includes(r.weapon.id)), out = [];
  while (out.length < n && rest.length) {
    const top = rest[0].has.length;
    let i = rest.findIndex(r => r.has.length === top && !out.some(o => alike(o.weapon, r.weapon)));
    if (i < 0) i = 0;
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}
