/**
 * Munición mágica: lo que hace al impactar además del daño extra (que ya va en `extraDamage`). Las variantes en virote usan
 * la entrada de su flecha (`baseId`). Formato común en `magic-parts.mjs`; `hit`, `offer` y `riders`, como en las armas.
 * - `advIf`: ventaja contra un objetivo que ya tenga ese efecto. `ignoreCover`: ignora la cobertura media y la de tres cuartos.
 */
export const MAGIC_AMMO_FX = Object.freeze({
  "chasers-ammo": { advIf: "chased", riders: [{ k: "chased", on: "hit", fx: { mark: true, secs: 600 } }] },
  "chilling-ammo": {
    riders: [
      { k: "graveChill", on: "hit", fx: { list: [["di", "healing"]], until: ["turnStartSource"], rounds: 1 } },
      { k: "graveDread", on: "hit", vs: ["undead"], fx: { dis: ["attack:all"], until: ["turnEndSource"], rounds: 1 } }
    ]
  },
  "cooker-ammo": { riders: [{ k: "redHot", on: "hit", metal: true, fx: { dis: ["attack:all", "check:all"], rounds: "{1d4}" } }] },
  "gatecrasher": { acts: [{ k: "breakGate", type: "utility", on: "special", range: 150 }] },
  "green-flame-ammo": { acts: [{ k: "leapingFlame", type: "damage", on: "special", range: 5, dmg: [null, null, "fire", "@abilities.dex.mod"] }], offer: [{ on: "hit", act: "leapingFlame", keepTarget: false }] },
  "guiding-ammo": { riders: [{ k: "guidingLight", on: "hit", fx: { raw: [["flags.automated-conditions-5e.grants.attack.advantage", "override", "true"]], until: ["isAttacked", "turnEndSource"], rounds: 1 } }] },
  "sapper": { riders: [{ k: "sapped", on: "hit", fx: { raw: [["system.abilities.str.value", "add", "-{1d4}"]] } }] },
  "sovereign-stickler": { riders: [{ k: "glued", on: "hit", fx: { mark: true, secs: 3600 } }] },
  "spellbreaker-ammo": { riders: [{ k: "brokenFocus", on: "hit", fx: { dis: ["concentration"], until: ["turnEndSource"], rounds: 1 } }] },
  "stickysparkler": { riders: [{ k: "sparkling", on: "hit", fx: { mark: true, secs: 60 } }], acts: [{ k: "pullSparkler", type: "check", on: "action", check: ["", 12, "str"] }] },
  "mabaran-nightbolt": { acts: [{ k: "raiseSlain", type: "summon", on: "special", range: 150, creatures: [["zombie"]] }], offer: [{ on: "kill", act: "raiseSlain", keepTarget: false }] },
  "fimr-burrowing-arrow": {
    acts: [{ k: "burrow", type: "save", on: "special", range: 150, save: ["con", 15], fx: { raw: [["flags.midi-qol.OverTime", "override", "turn=start, damageRoll=1d10, damageType=piercing, label=Burrowing"]], rounds: 1, target: true } }],
    offer: [{ on: "hit", act: "burrow", alive: true }]
  },
  "fimr-maggot-arrows": { acts: [{ k: "sightRot", type: "save", on: "special", range: 150, save: ["con", 15], fx: { statuses: ["diseased"], target: true } }], offer: [{ on: "hit", act: "sightRot", alive: true }] },
  "toh-phase-arrow": { ignoreCover: true },
  "toh-shattershot-arrow": { hit: [{ dice: "3d6", type: "thunder" }], acts: [{ k: "shatterRing", type: "save", on: "special", range: 150, area: ["sphere", 10], save: ["con", 13], dmg: [3, 6, "thunder"], onSave: "half" }] }
});
