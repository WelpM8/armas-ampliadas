/**
 * De `data/magic-armor-fx.mjs` a efectos y actividades de dnd5e: lo que añade cada armadura o escudo mágico con nombre
 * propio al objeto que construye `build.mjs`. Las cargas salen de los usos del objeto; lo que se usa «una vez al
 * amanecer» lleva su propia cuenta cuando la pieza tiene más de una cosa así.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { MAGIC_ARMOR_FX, SRD_FORMS, SRD_SPELLS } from "./data/magic-armor-fx.mjs";
import { aeChange } from "./engine/util.mjs";
import { rollMode, rollWhen } from "./roll-modes.mjs";

const TRAITS = { dr: "system.traits.dr.value", di: "system.traits.di.value", dv: "system.traits.dv.value", ci: "system.traits.ci.value" };
const DAWN = [{ period: "dawn", type: "recoverAll" }];

/** Los cambios de efecto de una lista de la tabla. */
export function fxChanges(list = []) {
  return list.flatMap(([kind, a, b, c]) => TRAITS[kind] ? [aeChange(TRAITS[kind], "add", a)]
    : kind === "adv" || kind === "dis" ? rollMode(a, kind)
      : kind === "when" ? [rollWhen(a, b, c)]
        : [aeChange(a, b, c)]);
}

const effectOf = (fx) => [
  ...fxChanges(fx.list), ...fxChanges((fx.adv ?? []).map(t => ["adv", t])), ...fxChanges((fx.dis ?? []).map(t => ["dis", t])),
  ...(fx.raw ?? []).map(([key, type, value]) => aeChange(key, type, value))
];

/**
 * Lo que añade la tabla a un objeto. `tools` trae las piezas de `build.mjs` (esqueleto de actividad, parte de daño e id
 * estable) para no depender de él en círculo.
 */
export function magicArmorParts(entry, img, name, { activity, damagePart, stableId }) {
  const def = MAGIC_ARMOR_FX[entry.id];
  if (!def) return null;
  const activities = {}, effects = [];
  const daily = [...(def.cast ?? []).filter(c => c[1] === "day"), ...(def.acts ?? []).filter(a => a.day)].length;
  // Una sola cosa «al amanecer» y un objeto de un uso: la cuenta la lleva el propio objeto.
  const single = daily === 1 && entry.uses?.max === "1";
  const spend = (act, cost, day) => {
    if (cost || (day && single)) act.consumption.targets = [{ type: "itemUses", target: "", value: String(cost || 1), scaling: { mode: "", formula: "" } }];
    else if (day) {
      act.uses = { spent: 0, max: String(day), recovery: DAWN };
      act.consumption.targets = [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
    }
  };
  const put = (key, act) => { act._id = stableId(`${entry.id}:${key}`); act.sort = (Object.keys(activities).length + 1) * 100000; activities[act._id] = act; return act; };

  if (def.passive) effects.push({
    _id: stableId(`${entry.id}:passive`), name, img, transfer: true, disabled: false, statuses: [],
    changes: fxChanges(def.passive), flags: { [MODULE_ID]: { magicArmor: entry.id } }
  });

  for (const [key, cost, opt = {}] of def.cast ?? []) {
    const [id, base, pack = "spells"] = SRD_SPELLS[key];
    const act = activity("", "cast", { activation: opt.on ?? "action" });
    delete act.effects;
    act.activation.override = !!opt.on;
    act.spell = {
      uuid: `Compendium.dnd5e.${pack}.Item.${id}`, ability: opt.ability ?? "", level: base ? (opt.level ?? base) : null,
      challenge: { override: !!opt.dc, save: opt.dc ? String(opt.dc) : "", attack: "" },
      properties: ["vocal", "somatic", "material"], spellbook: !opt.hide
    };
    if (opt.self) { act.target.affects = { count: "", type: "self", choice: false, special: "" }; act.target.override = true; act.range = { value: null, units: "self", special: "", override: true }; }
    spend(act, cost === "day" ? 0 : cost, cost === "day" ? 1 : 0);
    if (opt.scale) {
      act.consumption.scaling = { allowed: true, max: "@item.uses.value" };
      act.consumption.targets[0].scaling = { mode: "amount", formula: "" };
    }
    put(`cast:${key}`, act);
  }

  for (const a of def.acts ?? []) {
    const [shape, size] = a.area ?? [];
    const self = a.fx && !a.fx.target;
    const target = { template: { count: shape ? "1" : "", contiguous: false, type: shape ?? "", size: size ? String(size) : "", width: "", height: "", units: "ft" },
      affects: { count: !shape && !self && a.range ? "1" : "", type: self ? "self" : a.range || shape ? "creature" : "", choice: false, special: "" }, prompt: !!shape };
    const range = a.range ? { value: a.range, units: "ft" } : { value: null, units: "self" };
    const extra = {};
    const parts = a.dmg ? [damagePart({ number: a.dmg[0], denomination: a.dmg[1], types: [a.dmg[2]] })] : [];
    if (a.type === "save") Object.assign(extra, { save: { ability: [a.save[0]], dc: { calculation: "", formula: String(a.save[1]) } }, damage: { onSave: a.onSave ?? "none", parts } });
    if (a.type === "damage") extra.damage = { critical: { allow: false, bonus: "" }, parts };
    if (a.type === "check") extra.check = { ability: "", associated: [a.check[0]], bonus: "", dc: { calculation: "", formula: String(a.check[1]) }, visible: true };
    if (a.type === "heal") extra.healing = a.temp ? { ...damagePart({ number: null, denomination: null, types: ["temphp"] }), custom: { enabled: true, formula: a.temp } }
      : damagePart({ number: a.heal[0], denomination: a.heal[1], types: ["healing"] });
    if (a.type === "transform") Object.assign(extra, {
      profiles: a.forms.map(f => ({ _id: stableId(`${entry.id}:form:${f}`), cr: "", level: { min: null, max: null }, movement: [], name: "", sizes: [], types: [], uuid: `Compendium.dnd5e.monsters.Actor.${SRD_FORMS[f]}` })),
      settings: null, transform: { customize: false, formless: false, mode: "", preset: "polymorph" }
    });
    const act = activity("", a.type, { name: loc(`MagicArmor.Act.${a.k}`), activation: a.on, range, target, extra });
    if (a.rest) {
      act.uses = { spent: 0, max: String(a.rest), recovery: [{ period: "lr", type: "recoverAll" }] };
      act.consumption.targets = [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
    } else if (a.slot) {
      act.consumption.targets = [{ type: "spellSlots", target: "1", value: "1", scaling: { mode: "level", formula: "" } }];
      act.consumption.scaling = { allowed: true, max: "9" };
    } else spend(act, a.cost, a.day);
    if (a.fx) {
      const _id = stableId(`${entry.id}:fx:${a.k}`);
      effects.push({
        _id, name: loc(`MagicArmor.Act.${a.k}`), img, transfer: false, disabled: false, statuses: a.fx.statuses ?? [], changes: effectOf(a.fx),
        ...(a.fx.secs ? { duration: { seconds: a.fx.secs } } : a.fx.rounds ? { duration: { rounds: a.fx.rounds } } : {}),
        flags: { [MODULE_ID]: { magicArmor: entry.id }, ...(a.fx.until ? { dae: { specialDuration: a.fx.until } } : {}) }
      });
      act.effects = [{ _id }];
    }
    put(`act:${a.k}`, act);
  }

  const uses = def.pool === false || (daily > 1 && entry.uses?.max === "1") ? null
    : def.recharge && entry.uses ? { ...entry.uses, recovery: [{ period: "dawn", type: "formula", formula: def.recharge }] } : entry.uses;
  return { activities, effects, uses, proficient: def.proficient ?? null };
}
