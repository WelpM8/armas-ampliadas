/**
 * Lo que hace en la ficha beberse (o untarse) cada poción que no trae su propia tirada. El texto sigue en `Gear.<id>`.
 *
 * - `secs`: cuánto dura el efecto. `list`: sus cambios, en el formato de `magic-parts.mjs` (["adv", tirada], ["dr", tipo], ["raw", …]).
 * - `status`: condición que da el propio efecto. `claws`: [dado, tipo] de los golpes sin armas mientras dura.
 * - `roll`: tirada que hace falta al usarla (días, años, espacios…).
 * - `mana`: lo que salga son niveles de espacios de conjuro gastados que vuelven; una ventana pregunta cuáles.
 * - `after`: al acabar sale una tarjeta que lo aplica: { exhaustion: n } o { status }.
 * - `cleanse`: condiciones que quita al usarla; `exhaustion: true` quita también todo el cansancio.
 */
const raw = (key, type, value) => ["raw", key, type, String(value)];
const FEAR = "riderStatuses?.frightened";
const INCORPOREAL = "/ghost|spect|wraith|shadow|banshee|phantom|fantasma|espectr|sombra|incorp/i.test(`${opponentActor?.name ?? ''} ${opponentActor?.details?.type?.subtype ?? ''}`)";
const MELEE = (n) => raw("system.rolls.damage.mwak.bonus", "add", `+${n}`);
const HOUR = 3600;
/** Habilidades de Inteligencia y Sabiduría, con el doble de la competencia. */
const MINDFUL = ["arc", "his", "inv", "nat", "rel", "ani", "ins", "med", "prc", "sur"].map(k => raw(`system.skills.${k}.value`, "upgrade", 2));

export const BREWS = Object.freeze({
  /* Forged in Magic */
  "fimr-draught-saddle-born": { secs: 4 * HOUR, list: [["when", "skill:ani", "adv", "/horse|pony|mule|equ|caballo|poni|mula/i.test(opponentActor?.name ?? '')"]] },
  "fimr-elixir-red-fury": { secs: 60, list: [["adv", "check:str"], ["adv", "save:str"], MELEE(2)] },
  "fimr-elixir-skins": { secs: 4 * HOUR, list: [] },
  "fimr-fury-elixir": { secs: 600, list: [["dr", "bludgeoning"], ["dr", "piercing"], ["dr", "slashing"], MELEE("1d4")], after: { exhaustion: 1 } },
  "fimr-ghost-guard-potion": { secs: HOUR, list: [["dr", "necrotic"], ["when", "save:all", "adv", INCORPOREAL]] },
  "fimr-ghoststep-draught": { secs: 60, list: [] },
  "fimr-holy-tiger-draught": { secs: HOUR, list: [], claws: ["1d6", "slashing"] },
  "fimr-mindfire": { secs: HOUR, list: MINDFUL, after: { exhaustion: 1 } },
  "fimr-oil-deflection": { secs: HOUR, list: [raw("system.attributes.ac.bonus", "add", "+1")] },
  "fimr-oil-puissance": { secs: 60, list: [["adv", "save:str"], ["adv", "save:con"]], },
  "fimr-oil-scent-masking": { secs: 3 * HOUR, list: [] },
  "fimr-potion-bloodmastery-greater": { secs: 6, list: [["adv", "attack:msak"], ["adv", "attack:rsak"]] },
  "fimr-potion-mist": { secs: 60, list: [] },
  "fimr-potion-satiety": { roll: "max(1d4 + @abilities.con.mod, 1)" },
  "fimr-potion-steely-nerves": { secs: HOUR, list: [["when", "save:all", "adv", FEAR]] },
  "fimr-potion-uncanny-alertness": { secs: HOUR, list: [["adv", "skill:prc"], raw("system.skills.prc.bonuses.passive", "add", "+5")] },
  "fimr-voei-skin-salve": { secs: HOUR, list: [raw("flags.midi-qol.OverTime", "override", "turn=start,damageRoll=10,damageType=healing,label=Voei")], after: { exhaustion: 1 } },
  "fimr-smelling-salts": { cleanse: { statuses: ["unconscious"] } },
  /* MrRhexx */
  "mana-potion": { roll: "1d4 + 1", mana: true },
  "greater-mana-potion": { roll: "2d4 + 2", mana: true },
  "superior-mana-potion": { roll: "4d4 + 4", mana: true },
  "potion-longevity": { roll: "1d6 + 6" },
  "potion-water-breathing": { secs: HOUR, list: [] },
  "elixir-health": { cleanse: { statuses: ["blinded", "deafened", "paralyzed", "poisoned", "diseased"] } },
  "potion-vitality": { secs: 24 * HOUR, list: [], cleanse: { statuses: ["poisoned", "diseased"], exhaustion: true } },
  /* Tome of Heroes y Amethyst Dragon */
  "toh-potion-of-infinite-possibilities": { secs: HOUR, list: [raw("system.attributes.senses.blindsight", "upgrade", 60)], after: { status: "stunned" } },
  "ad-vendars-purple-mistake": { secs: HOUR, list: [], status: "poisoned" }
});
