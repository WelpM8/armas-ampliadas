/**
 * De las tablas de `data/magic-*-fx.mjs` a efectos y actividades de dnd5e: lo que añade cada objeto mágico con nombre propio
 * (armaduras, armas, munición y objetos maravillosos) al documento que construye `build.mjs`. Las cargas salen de los usos
 * del objeto; lo que se usa «una vez al amanecer» lleva su propia cuenta cuando la pieza tiene más de una cosa así.
 *
 * Formato de cada entrada (lo común a todas las tablas; lo que lee el motor de las armas está en `data/magic-weapon-fx.mjs`):
 * - `uses` + `recharge`: cargas máximas y cuántas vuelven al amanecer (todas si se omite; «none» si no se recuperan).
 *   `destroy`: se destruye al gastar la última. `empty`: empieza sin cargas (las gana golpeando).
 * - `passive`: efecto mientras está puesto y sintonizado. Cada elemento: ["dr"|"di"|"dv"|"ci", tipo], ["adv"|"dis", tirada]
 *   (ver `rollMode`), ["when", tirada, "adv"|"dis", condición de AC5E] o ["raw", clave, modo, valor].
 * - `cast`: conjuros del SRD: [conjuro, cargas (0 = a voluntad; "day", "sr", "lr" o "week" = una vez), { dc, on, scale, ability, hide, self, level }].
 * - `acts`: acciones propias: { k (nombre en <ns>.Act), type, on, cost | day | short | rest | week, save, dmg, onSave, area, range, fx, … }.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { FIMR_SPELLS } from "./data/fimr-spells.mjs";
import { SRD_FORMS, SRD_SPELLS } from "./data/srd-refs.mjs";
import { aeChange } from "./engine/util.mjs";
import { rollMode, rollWhen } from "./roll-modes.mjs";

const TRAITS = { dr: "system.traits.dr.value", di: "system.traits.di.value", dv: "system.traits.dv.value", ci: "system.traits.ci.value" };
/** Cada cuánto vuelve lo que se usa «una vez»: al amanecer, en un descanso o cuando diga el DJ (cada varios días). */
const PERIODS = { day: [{ period: "dawn", type: "recoverAll" }], short: [{ period: "sr", type: "recoverAll" }], rest: [{ period: "lr", type: "recoverAll" }], week: [] };
const CAST_PERIOD = { day: "day", sr: "short", lr: "rest", week: "week" };
/** De dónde sale un conjuro: el SRD, en los compendios de dnd5e; los de Forged in Magic («fimr-…»), en el del módulo. */
function spellRef(key, stableId) {
  const own = key.startsWith("fimr-") ? FIMR_SPELLS.find(s => s.id === key) : null;
  if (own) return { uuid: `Compendium.${MODULE_ID}.conjuros.Item.${stableId(own.id)}`, base: Number(own.level) || 0 };
  const [id, base, pack = "spells"] = SRD_SPELLS[key];
  return { uuid: `Compendium.dnd5e.${pack}.Item.${id}`, base };
}
const itemUse = (n) => ({ type: "itemUses", target: "", value: String(n), scaling: { mode: "", formula: "" } });

/** Los cambios de efecto de una lista de la tabla. */
export function fxChanges(list = []) {
  return list.flatMap(([kind, a, b, c]) => TRAITS[kind] ? [aeChange(TRAITS[kind], "add", a)]
    : kind === "adv" || kind === "dis" ? rollMode(a, kind)
      : kind === "when" ? [rollWhen(a, b, c)]
        : [aeChange(a, b, c)]);
}

/** Todos los cambios del `fx` de una acción. */
export const fxOf = (fx) => [
  ...fxChanges(fx.list), ...fxChanges((fx.adv ?? []).map(t => ["adv", t])), ...fxChanges((fx.dis ?? []).map(t => ["dis", t])),
  ...(fx.raw ?? []).map(([key, type, value]) => aeChange(key, type, value))
];

/** Datos del efecto de una acción o de un golpe. `key` es la bandera que lo identifica (`magicArmor`, `magicItem`…). */
export function fxEffect(entryId, k, fx, { _id, img, name, key = "magicItem" }) {
  return {
    ...(_id ? { _id } : {}), name, img, transfer: false, disabled: false, statuses: fx.statuses ?? [], changes: fxOf(fx),
    ...(fx.about ? { description: loc(fx.about) } : {}), ...(fx.secs ? { duration: { seconds: fx.secs } } : fx.rounds ? { duration: { rounds: fx.rounds } } : {}),
    flags: { [MODULE_ID]: { [key]: entryId, act: k }, ...(fx.until ? { dae: { specialDuration: fx.until } } : {}) }
  };
}

/** La entrada del catálogo con las cargas y la sintonización que dice la tabla (lo ven la ficha y su descripción). */
export function magicEntry(entry, def) {
  const attunement = entry.attunement === true ? "required" : entry.attunement;
  if (!def?.uses && def?.uses !== 0) return attunement === entry.attunement ? entry : { ...entry, attunement };
  if (def.uses === 0) return { ...entry, attunement, uses: undefined };
  const recovery = def.recharge === "none" || def.empty ? [] : def.recharge ? [{ period: "dawn", type: "formula", formula: String(def.recharge) }] : PERIODS.day;
  return { ...entry, attunement, uses: { max: String(def.uses), recovery, autoDestroy: Boolean(def.destroy) } };
}

/**
 * Lo que añade la tabla a un objeto. `tools` trae las piezas de `build.mjs` (esqueleto de actividad, parte de daño e id
 * estable) para no depender de él en círculo; `ns`, dónde están los nombres de las acciones.
 */
export function magicParts(entry, def, img, name, { activity, damagePart, stableId }, { ns = "MagicItem", key = "magicItem" } = {}) {
  if (!def) return null;
  const activities = {}, effects = [];
  const daily = [...(def.cast ?? []).filter(c => c[1] === "day"), ...(def.acts ?? []).filter(a => a.day)].length;
  // Una sola cosa «al amanecer» y un objeto de un uso: la cuenta la lleva el propio objeto.
  const single = daily === 1 && entry.uses?.max === "1";
  const label = (a) => a.name ? loc(a.name) : loc(`${ns}.Act.${a.k}`);
  const part = (p) => {
    if (p.formula) return { ...damagePart({ number: null, denomination: null, types: [p.type].flat() }), custom: { enabled: true, formula: p.formula } };
    const [number, denomination, type, bonus = ""] = p;
    return damagePart({ number, denomination, bonus: String(bonus), types: [type].flat() });
  };
  const partsOf = (dmg) => !dmg ? [] : Array.isArray(dmg[0]) ? dmg.map(part) : [part(dmg)];
  const spend = (act, cost, when, times = 1) => {
    if (cost || (when === "day" && single)) act.consumption.targets = [itemUse(cost || 1)];
    else if (when) {
      act.uses = { spent: 0, max: String(times), recovery: PERIODS[when] };
      act.consumption.targets = [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
    }
  };
  // «Gasta 1 o más cargas»: la ventana de uso deja elegir cuántas.
  const scale = (act) => {
    act.consumption.scaling = { allowed: true, max: "@item.uses.value" };
    act.consumption.targets[0].scaling = { mode: "amount", formula: "" };
  };
  const put = (id, act) => { act._id = stableId(`${entry.id}:${id}`); act.sort = (Object.keys(activities).length + 1) * 100000; activities[act._id] = act; return act; };

  if (def.passive) effects.push({
    _id: stableId(`${entry.id}:passive`), name, img, transfer: true, disabled: false, statuses: [],
    changes: fxChanges(def.passive), flags: { [MODULE_ID]: { [key]: entry.id } }
  });

  for (const [spell, cost, opt = {}] of def.cast ?? []) {
    const { uuid, base } = spellRef(spell, stableId);
    const act = activity("", "cast", { activation: opt.on ?? "action" });
    delete act.effects;
    act.activation.override = !!opt.on;
    act.spell = {
      uuid, ability: opt.ability ?? "", level: base ? (opt.level ?? base) : null,
      challenge: { override: !!(opt.dc || opt.attack), save: opt.dc ? String(opt.dc) : "", attack: opt.attack ? String(opt.attack) : "" },
      properties: ["vocal", "somatic", "material"], spellbook: !opt.hide
    };
    if (opt.self) { act.target.affects = { count: "", type: "self", choice: false, special: "" }; act.target.override = true; act.range = { value: null, units: "self", special: "", override: true }; }
    const when = CAST_PERIOD[cost];
    spend(act, when ? 0 : cost, when, opt.times);
    if (opt.scale) scale(act);
    put(`cast:${spell}`, act);
  }

  for (const a of def.acts ?? []) {
    const [shape, size, width] = a.area ?? [];
    const self = (a.fx && !a.fx.target) || (a.type === "heal" && !a.range);
    const count = a.count ? String(a.count) : !shape && !self && a.range ? "1" : "";
    const target = { template: { count: shape ? "1" : "", contiguous: false, type: shape ?? "", size: size ? String(size) : "", width: width ? String(width) : "", height: "", units: "ft" },
      affects: { count, type: self ? "self" : a.range || shape ? "creature" : "", choice: false, special: "" }, prompt: !!shape };
    const range = a.weapon ? {} : a.range ? { value: a.range, units: "ft", ...(a.long ? { long: a.long } : {}) } : { value: null, units: "self" };
    const extra = {}, parts = partsOf(a.dmg);
    if (a.type === "save") Object.assign(extra, { save: { ability: [a.save[0]].flat(), dc: a.save[1] === "spell" ? { calculation: "spellcasting", formula: "" } : { calculation: "", formula: String(a.save[1]) } },
      damage: { onSave: a.onSave ?? "none", parts } });
    if (a.type === "damage") extra.damage = { critical: { allow: false, bonus: "" }, parts };
    if (a.type === "attack") {
      const { melee = true, ability = "", bonus = "", spell = false, flat = false } = a.atk ?? {};
      extra.attack = { ability, bonus: String(bonus), critical: { threshold: null }, flat, type: { value: melee ? "melee" : "ranged", classification: spell ? "spell" : a.unarmed ? "unarmed" : "weapon" } };
      extra.damage = { critical: { bonus: "" }, includeBase: !!a.weapon, parts };
    }
    if (a.type === "check") extra.check = { ability: a.check[2] ?? "", associated: [a.check[0]].flat().filter(Boolean), bonus: "", dc: { calculation: "", formula: String(a.check[1]) }, visible: true };
    if (a.type === "heal") extra.healing = a.temp ? { ...damagePart({ number: null, denomination: null, types: ["temphp"] }), custom: { enabled: true, formula: a.temp } } : part([a.heal[0], a.heal[1], "healing", a.heal[2]]);
    if (a.type === "transform") Object.assign(extra, {
      profiles: a.forms.map(f => ({ _id: stableId(`${entry.id}:form:${f}`), cr: "", level: { min: null, max: null }, movement: [], name: "", sizes: [], types: [], uuid: `Compendium.dnd5e.monsters.Actor.${SRD_FORMS[f]}` })),
      settings: null, transform: { customize: false, formless: false, mode: "", preset: "polymorph" }
    });
    if (a.type === "summon") Object.assign(extra, {
      bonuses: { ac: "", hd: "", hp: "", attackDamage: "", saveDamage: "", healing: "", ...a.bonuses }, creatureSizes: [], creatureTypes: [],
      match: { ability: "", attacks: false, disposition: true, proficiency: false, saves: false },
      profiles: a.creatures.map(([f, n = 1]) => ({ _id: stableId(`${entry.id}:summon:${f}`), count: String(n), cr: "", level: { min: null, max: null }, name: "", types: [], uuid: `Compendium.dnd5e.monsters.Actor.${SRD_FORMS[f]}` })),
      summon: { mode: "", prompt: true }, tempHP: ""
    });
    if (a.roll) extra.roll = { formula: a.roll, name: label(a), prompt: false, visible: true };
    const act = activity("", a.type, { name: label(a), activation: a.on, range, target, extra });
    if (a.slot) {
      act.consumption.targets = [{ type: "spellSlots", target: "1", value: "1", scaling: { mode: "level", formula: "" } }];
      act.consumption.scaling = { allowed: true, max: "9" };
    } else {
      const when = ["day", "short", "rest", "week"].find(p => a[p]);
      spend(act, a.cost, when, when ? Number(a[when]) : 1);
      if (a.scale) scale(act);
    }
    if (a.fx) {
      const _id = stableId(`${entry.id}:fx:${a.k}`);
      effects.push(fxEffect(entry.id, a.k, a.fx, { _id, img, name: label(a), key }));
      act.effects = [{ _id }];
    }
    put(`act:${a.k}`, act);
  }

  const uses = def.pool === false || (daily > 1 && entry.uses?.max === "1") ? null
    : def.recharge && def.recharge !== "none" && entry.uses ? { ...entry.uses, recovery: [{ period: "dawn", type: "formula", formula: def.recharge }] } : entry.uses;
  return { activities, effects, uses, proficient: def.proficient ?? null };
}
