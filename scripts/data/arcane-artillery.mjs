/**
 * Arcane Artillery: Grit N' Glory Edition:
 * 30 armas de fuego (Primitivas, Acción, Repetición y Especiales), 6 municiones mundanas y 18 conjuros.
 */
const W = (s) => `icons/weapons/${s}.webp`;
const M = (s) => `icons/magic/${s}.webp`;

const AA = { book: "arcaneArtillery", group: "firearm" };

export const AA_FIREARMS_R = [
  // Primitive Firearms (6)
  ["aa-flintlock-pistol", "Flintlock Pistol (AA)", "Pistola de chispa (AA)", "250 gp", "1d10 piercing", "3 lb.", "ammunition (30/90), light, reload (1), close quarters, misfire (2), blackpowder", null, AA],
  ["aa-dragoon", "Dragoon", "Pistola dragón", "300 gp", "1d6 bludgeoning", "4 lb.", "ammunition (10/30), long load (1), scatter (cone 10), misfire (4), blackpowder", null, AA],
  ["aa-musket", "Musket (AA)", "Mosquete (AA)", "500 gp", "1d12 piercing", "10 lb.", "ammunition (70/200), two-handed, reload (1), misfire (2), blackpowder", null, AA],
  ["aa-blunderbuss", "Blunderbuss (AA)", "Trabuco (AA)", "900 gp", "1d8 bludgeoning", "7 lb.", "ammunition (15/35), two-handed, long load (1), scatter (cone 15), misfire (4), blackpowder", null, AA],
  ["aa-arquebus", "Arquebus (AA)", "Arcabuz (AA)", "200 gp", "1d12 bludgeoning", "12 lb.", "ammunition (50/150), two-handed, long load (1), heavy, punting, misfire (5), blackpowder", null, AA],
  ["aa-carbine", "Carbine (AA)", "Carabina (AA)", "900 gp", "1d10 piercing", "6 lb.", "ammunition (40/120), two-handed, reload (1), close quarters, rifling, misfire (2), blackpowder", null, AA],

  // Action-Loaded Firearms (9)
  ["aa-break-action-pistol", "Break-Action Pistol", "Pistola basculante", "1000 gp", "1d10 piercing", "3 lb.", "ammunition (40/130), light, reload (1), close quarters, misfire (3), blackpowder", null, AA],
  ["aa-break-action-rifle", "Break-Action Rifle", "Rifle basculante", "1200 gp", "1d12 piercing", "10 lb.", "ammunition (90/300), two-handed, reload (1), rifling, misfire (3), blackpowder", null, AA],
  ["aa-shotgun", "Shotgun", "Escopeta", "1250 gp", "2d4 bludgeoning", "7 lb.", "ammunition (20/40), two-handed, reload (1), scatter (cone 20), misfire (4), blackpowder", null, AA],
  ["aa-double-barrel-shotgun", "Double Barrel Shotgun", "Escopeta de dos cañones", "1500 gp", "1d10 bludgeoning", "11 lb.", "ammunition (20/40), two-handed, long load (2), scatter (cone 20), multi-shot, misfire (5), blackpowder", null, AA],
  ["aa-lever-action-rifle", "Lever-Action Rifle", "Rifle de palanca", "1750 gp", "1d12 piercing", "10 lb.", "ammunition (90/300), two-handed, reload (6), rifling, misfire (4), blackpowder", null, AA],
  ["aa-lever-action-shotgun", "Lever-Action Shotgun", "Escopeta de palanca", "1950 gp", "1d12 bludgeoning", "7 lb.", "ammunition (20/40), two-handed, long load (4), scatter (line 20), misfire (5), blackpowder", null, AA],
  ["aa-pump-action-shotgun", "Pump-Action Shotgun", "Escopeta de corredera", "2350 gp", "2d6 bludgeoning", "7 lb.", "ammunition (30/60), two-handed, reload (6), scatter (line 30), misfire (5), blackpowder", null, AA],
  ["aa-bolt-action-rifle", "Bolt-Action Rifle", "Rifle de cerrojo", "3000 gp", "2d8 piercing", "13 lb.", "ammunition (150/800), two-handed, long load (4), rifling, misfire (4), blackpowder", null, AA],
  ["aa-heavy-bolt-action-rifle", "Heavy Bolt-Action Rifle", "Rifle de cerrojo pesado", "3500 gp", "2d10 piercing", "17 lb.", "ammunition (200/1000), two-handed, long load (4), heavy, rifling, misfire (5), blackpowder", null, AA],

  // Repeating Firearms (5)
  ["aa-repeater-pistol", "Repeater Pistol", "Pistola de repetición", "1250 gp", "1d8 piercing", "2 lb.", "ammunition (30/90), light, reload (8), close quarters, misfire (3), blackpowder", null, AA],
  ["aa-pepperbox", "Pepperbox", "Pimentero", "800 gp", "1d8 piercing", "4 lb.", "ammunition (40/150), long load (4), light, close quarters, misfire (4), blackpowder", null, AA],
  ["aa-repeating-rifle", "Repeating Rifle", "Rifle de repetición", "1500 gp", "2d6 piercing", "8 lb.", "ammunition (90/300), two-handed, reload (8), rifling, misfire (4), blackpowder", null, AA],
  ["aa-repeating-carbine", "Repeating Carbine", "Carabina de repetición", "1100 gp", "1d10 piercing", "6 lb.", "ammunition (40/160), two-handed, reload (6), close quarters, rifling, misfire (2), blackpowder", null, AA],
  ["aa-drum-fed-shotgun", "Drum-Fed Shotgun", "Escopeta de tambor", "1750 gp", "1d10 bludgeoning", "12 lb.", "ammunition (25/50), two-handed, reload (10), scatter (cone 25), misfire (5), blackpowder", null, AA],

  // Special Firearms (10)
  ["aa-automatic-pistol", "Automatic Pistol", "Pistola automática", "2000 gp", "1d4 piercing", "3 lb.", "ammunition (30/90), light, reload (30), automatic, close quarters, rifling, misfire (4), blackpowder", null, AA],
  ["aa-revolver", "Revolver", "Revólver", "1800 gp", "1d10 piercing", "2 lb.", "ammunition (50/150), light, reload (6), close quarters, misfire (5), blackpowder", null, AA],
  ["aa-hand-cannon", "Hand Cannon", "Cañón de mano", "1800 gp", "2d6 piercing", "4 lb.", "ammunition (60/180), reload (8), close quarters, rifling, misfire (6), blackpowder", null, AA],
  ["aa-automatic-rifle", "Automatic Rifle", "Rifle automático", "3500 gp", "1d8 piercing", "8 lb.", "ammunition (90/300), two-handed, reload (24), automatic, rifling, misfire (6), blackpowder", null, AA],
  ["aa-pistolblade", "Pistolblade", "Pistola con bayoneta", "4500 gp", "1d10 piercing", "6 lb.", "ammunition (30/90), light, reload (8), close quarters, bayonetted, rifling, misfire (4), blackpowder", null, AA],
  ["aa-burst-rifle", "Burst Rifle (AA)", "Rifle de ráfagas (AA)", "3500 gp", "1d10 piercing", "8 lb.", "ammunition (90/300), two-handed, reload (24), burst fire, rifling, misfire (5), blackpowder", null, AA],
  ["aa-anti-material-rifle", "Anti-Material Rifle", "Rifle antimaterial", "4500 gp", "2d12 piercing", "20 lb.", "ammunition (300/1800), two-handed, long load (4), heavy, punting, rifling, misfire (6), blackpowder", null, AA],
  ["aa-shoulder-cannon", "Shoulder Cannon", "Cañón de hombro", "4000 gp", "3d10 bludgeoning", "40 lb.", "ammunition (60/200), two-handed, long load (1), heavy, punting, misfire (7), blackpowder", null, AA],
  ["aa-rifleblade", "Rifleblade", "Rifle con bayoneta", "5000 gp", "2d6 piercing", "10 lb.", "ammunition (90/300), two-handed, reload (8), bayonetted, rifling, misfire (5), blackpowder", null, AA],
  ["aa-nock-gun", "Nock Gun", "Fusil de andanada Nock", "4750 gp", "1d12 piercing", "20 lb.", "ammunition (70/210), two-handed, long load (7), heavy, multi-shot, special, misfire (10), blackpowder", null, AA]
];

export const AA_FIREARM_AMMO = [
  ["aa-round-bullet", "Round Bullet (10)", "Bala esférica (10)", "3 gp", "2 lb.", "firearmBullet", 10, null, { book: "arcaneArtillery" }],
  ["aa-rifled-bullet", "Rifled Bullet (5)", "Bala rayada (5)", "3 gp", "1 lb.", "firearmBullet", 5, null, { book: "arcaneArtillery" }],
  ["aa-scatter-shell", "Scatter Shell (5)", "Cartucho de perdigones (5)", "5 gp", "1.5 lb.", "firearmBullet", 5, null, { book: "arcaneArtillery" }],
  ["aa-slug", "Slug (1)", "Posta pesada (1)", "10 gp", "0.25 lb.", "firearmBullet", 1, null, { book: "arcaneArtillery" }],
  ["aa-mini-bullet", "Mini Bullet (20)", "Minibala (20)", "3 gp", "0.5 lb.", "firearmBullet", 20, null, { book: "arcaneArtillery" }],
  ["aa-flechette", "Flechette (5)", "Flechete (5)", "3 gp", "1 lb.", "firearmBullet", 5, null, { book: "arcaneArtillery", props: ["aaShredding", "aaCoverBreaking"] }]
];

export const AA_SPELLS = [
  { id: "aa-black-bullet", en: "Black Bullet", es: "Bala negra", level: 0, school: "trs", activation: "bonus", range: { units: "touch" }, duration: { value: "1", units: "minute" }, damage: [[1, 4, "necrotic"]], material: "A nonmagical firearm", classes: ["wizard", "sorcerer", "warlock"], descEs: "Imbuye tu arma de fuego; el siguiente impacto con munición no mágica inflige +1d4 necrótico (escala a 2d4/3d4/4d4) y da desventaja en pruebas de característica hasta tu siguiente turno.", descEn: "Imbue a nonmagical firearm; next hit deals +1d4 necrotic damage and imposes disadvantage on ability checks until your next turn." },
  { id: "aa-chromatic-bullet", en: "Chromatic Bullet", es: "Bala cromática", level: 0, school: "trs", activation: "bonus", range: { units: "touch" }, duration: { value: "1", units: "minute" }, damage: [[1, 6, "fire"]], material: "A nonmagical firearm", classes: ["wizard", "sorcerer"], descEs: "Imbuye tu arma de fuego con ácido, frío, fuego, relámpago, veneno o trueno; el siguiente impacto inflige +1d6 elemental (escala a 2d6/3d6/4d6).", descEn: "Imbue your firearm with acid, cold, fire, lightning, poison, or thunder; next hit deals +1d6 damage of that type." },
  { id: "aa-forceful-bullet", en: "Forceful Bullet", es: "Bala de fuerza", level: 0, school: "trs", activation: "bonus", range: { units: "touch" }, duration: { value: "1", units: "minute" }, damage: [[1, 4, "force"]], material: "A nonmagical firearm", classes: ["wizard", "sorcerer"], descEs: "El siguiente impacto con munición no mágica inflige +1d4 de fuerza (escala a 2d4/3d4/4d4) e impone desventaja al siguiente ataque del objetivo.", descEn: "Next hit with nonmagical ammo deals +1d4 force damage and imposes disadvantage on the target's next attack." },
  { id: "aa-mindrending-bullet", en: "Mindrending Bullet", es: "Bala desgarramentes", level: 0, school: "trs", activation: "bonus", range: { units: "touch" }, duration: { value: "1", units: "minute" }, damage: [[1, 4, "psychic"]], material: "A nonmagical firearm", classes: ["wizard", "sorcerer", "warlock"], descEs: "El siguiente impacto inflige +1d4 psíquico (escala a 2d4/3d4/4d4) y el objetivo no puede usar reacciones hasta el final de tu siguiente turno.", descEn: "Next hit deals +1d4 psychic damage and prevents the target from taking reactions until the end of your next turn." },
  { id: "aa-heavenly-bullet", en: "Heavenly Bullet", es: "Bala celestial", level: 0, school: "trs", activation: "bonus", range: { units: "touch" }, duration: { value: "1", units: "minute" }, damage: [[1, 6, "radiant"]], material: "A nonmagical firearm", classes: ["wizard", "cleric"], descEs: "El siguiente impacto inflige +1d6 radiante (escala a 2d4/3d4/4d4) y marca al objetivo con luz, dándole desventaja en su siguiente salvación.", descEn: "Next hit deals +1d6 radiant damage and marks the target, imposing disadvantage on saving throws until the end of your next turn." },
  { id: "aa-delayed-chromatic-blast", en: "Delayed Chromatic Blast", es: "Explosión cromática retardada", level: 1, school: "evo", activation: "action", range: { value: 90, units: "ft" }, duration: { value: "1", units: "round" }, area: ["sphere", 30], save: "dex", damage: [[4, 8, "fire"]], material: "A 50gp gem", classes: ["wizard", "sorcerer"], descEs: "Lanzas una esfera que estalla al inicio de tu siguiente turno en un radio de 30 pies (salv. DES o 4d8 de ácido, frío, fuego, relámpago, veneno o trueno; mitad si supera).", descEn: "Hurl a sphere that explodes at the start of your next turn in a 30-ft radius (DEX save or 4d8 elemental damage, half on success)." },
  { id: "aa-flamewave", en: "Flamewave", es: "Ola de llamas", level: 1, school: "evo", activation: "action", range: { value: 60, units: "ft" }, duration: { units: "inst" }, area: ["square", 25], save: "dex", damage: [[3, 6, "fire"]], material: "", classes: ["wizard", "sorcerer"], descEs: "Enciende un cuadrado de 25 pies: salv. DES o 3d6 fuego (mitad si supera). Quien empiece su turno dentro sufre 1d6 fuego.", descEn: "Ignites a 25-ft square: DEX save or 3d6 fire damage (half on success), plus 1d6 fire when starting a turn inside." },
  { id: "aa-ice-bayonet", en: "Ice Bayonet", es: "Bayoneta de hielo", level: 1, school: "con", activation: "action", range: { units: "touch" }, duration: { value: "1", units: "minute" }, damage: [[1, 6, "piercing"], [2, 6, "cold"]], material: "A piece of ice and a two-handed firearm", classes: ["wizard"], descEs: "Crea un fragmento de hielo en el cañón de tu arma de fuego a dos manos, usándola como arma c/c sutil con alcance (1d6 perforante + 2d6 frío).", descEn: "Creates an ice shard on your two-handed firearm, treating it as a finesse reach melee weapon dealing 1d6 piercing + 2d6 cold." },
  { id: "aa-decrepit-gas", en: "Decrepit Gas", es: "Gas decrépito", level: 1, school: "nec", activation: "action", range: { value: 90, units: "ft" }, duration: { value: "1", units: "minute" }, area: ["square", 10], save: "con", damage: [[1, 6, "poison"]], material: "Nightshade", classes: ["wizard", "warlock"], descEs: "Nube tóxica de 10 pies (crece 10 pies/asalto hasta 30): salv. CON o Envenenado 1 min (1d6 veneno al inicio del turno).", descEn: "Toxic cloud (10-ft square expanding up to 30 ft): CON save or poisoned for 1 minute, taking 1d6 poison damage at turn start." },
  { id: "aa-cryostasis", en: "Cryostasis", es: "Criostasis", level: 2, school: "evo", activation: "action", range: { value: 90, units: "ft" }, duration: { units: "inst" }, save: "con", damage: [[3, 8, "cold"]], material: "A drop of water and fine dust", classes: ["wizard", "sorcerer"], descEs: "Congela el aire alrededor de un objetivo: salv. CON o 3d8 frío y Paralizado hasta el inicio de tu siguiente turno (mitad si supera).", descEn: "Flash-freeze air around one creature: CON save or 3d8 cold damage and paralyzed until your next turn." },
  { id: "aa-soften-the-sword", en: "Soften The Sword", es: "Ablandar la espada", level: 2, school: "trs", activation: "action", range: { value: 30, units: "ft" }, duration: { value: "1", units: "minute" }, material: "A crushed mealworm, iron, and 100gp gold block (consumed)", classes: ["wizard"], descEs: "Un arma metálica no mágica pierde filo: al lanzar y como acción adicional tiras 1d4 y lo restas a su siguiente tirada de daño.", descEn: "Blunts one nonmagical metal weapon: roll 1d4 on cast and each bonus action to subtract from its next damage roll." },
  { id: "aa-hydro-beam", en: "Hydro Beam", es: "Rayo hidráulico", level: 3, school: "evo", activation: "action", range: { value: 30, units: "ft" }, duration: { units: "inst" }, save: "dex", damage: [[8, 6, "bludgeoning"]], material: "A drop of water", classes: ["wizard", "sorcerer"], descEs: "Chorro de agua a presión hasta 60 pies: salv. DES o 8d6 contundente y Derribado (mitad si supera).", descEn: "High-pressure water beam: DEX save or 8d6 bludgeoning damage and knocked prone (half on success)." },
  { id: "aa-elemental-bullets", en: "Elemental Bullets", es: "Balas elementales", level: 3, school: "evo", activation: "action", range: { units: "self" }, duration: { units: "inst" }, damage: [[6, 8, "fire"]], material: "Pieces of nonmagical ammunition", classes: ["wizard"], descEs: "Imbuye tantas balas mundanas como tu mod. de lanzamiento con fuego, frío, relámpago, ácido, veneno o trueno (+6d8 de daño al impactar).", descEn: "Infuse mundane ammo equal to your spellcasting modifier with an element, dealing +6d8 extra damage on a hit." },
  { id: "aa-searing-smoke", en: "Searing Smoke", es: "Humo abrasador", level: 3, school: "trs", activation: "action", range: { value: 40, units: "ft" }, duration: { value: "1", units: "minute" }, area: ["sphere", 10], save: "con", damage: [[2, 8, "poison"], [2, 8, "fire"]], material: "A container of sulfur", classes: ["wizard", "sorcerer"], descEs: "Esfera móvil de 10 pies de humo sulfuroso (20 pies/turno como acción adicional): salv. CON o 2d8 veneno + 2d8 fuego (mitad si supera).", descEn: "Moving 10-ft sphere of sulfurous smoke: CON save or 2d8 poison + 2d8 fire damage (half on success)." },
  { id: "aa-rotting-shot", en: "Rotting Shot", es: "Disparo putrefacto", level: 3, school: "nec", activation: "bonus", range: { units: "self" }, duration: { units: "inst" }, save: "con", damage: [[4, 8, "necrotic"]], material: "A piece of mundane ammunition", classes: ["wizard", "warlock"], descEs: "Tu siguiente bala inflige +4d8 necrótico y fuerza salv. CON: si falla, +2d8 necrótico y desventaja en pruebas de FUE, DES y CON durante 1 minuto.", descEn: "Next bullet deals +4d8 necrotic and forces a CON save (+2d8 necrotic and disadvantage on STR/DEX/CON checks for 1 min on fail)." },
  { id: "aa-ghost-bullets", en: "Ghost Bullets", es: "Balas fantasma", level: 4, school: "trs", activation: "action", range: { units: "self" }, duration: { value: "1", units: "hour" }, material: "Pieces of nonmagical ammunition", classes: ["wizard"], descEs: "4 balas mundanas atraviesan materia inorgánica durante 1 hora, ignoran cobertura, atacan contra CA sin armadura e infligen doble daño a espíritus (no afectan a constructos).", descEn: "4 mundane bullets pass through inorganic matter for 1 hour, ignore cover, target unarmored AC, and deal double damage to spirits." },
  { id: "aa-vortex", en: "Arcane Vortex", es: "Vórtice arcano", level: 4, school: "con", activation: "action", range: { value: 90, units: "ft" }, duration: { units: "inst" }, area: ["sphere", 20], save: "str", damage: [[2, 10, "force"]], material: "A 200gp amethyst, iron ball, magnet, glow worm powder", classes: ["wizard", "sorcerer"], descEs: "Vórtice de 20 pies de radio durante 3 asaltos (2d10 fuerza, mitad de velocidad, salv. FUE para salir) que implota al final por 4d10 fuerza (salv. DES) y derriba.", descEn: "20-ft radius vortex lasting 3 rounds (2d10 force, half speed, STR save to leave) before imploding for 4d10 force (DEX save) and prone." },
  { id: "aa-bubble-shield", en: "Bubble Shield", es: "Escudo burbuja", level: 4, school: "evo", activation: "action", range: { units: "self" }, duration: { value: "1", units: "minute" }, area: ["sphere", 10], material: "An iron bowl and a leather strap from a shield", classes: ["wizard"], descEs: "Cúpula estática impenetrable de 10 pies de radio alrededor tuyo (hasta 1 min, concentración): bloquea todo daño de ataques y conjuros que entren o salgan.", descEn: "Static 10-ft impenetrable sphere around you (conc., 1 min): blocks all damage from attacks and spells passing through it." }
];

export const AA_ARTILLERY_ICONS = {
  // Weapons
  "aa-flintlock-pistol": W("guns/gun-purple"),
  "aa-dragoon": W("guns/gun-purple"),
  "aa-musket": W("guns/gun-blunderbuss-gold"),
  "aa-blunderbuss": W("guns/gun-blunderbuss-gold"),
  "aa-arquebus": W("guns/gun-blunderbuss-gold"),
  "aa-carbine": W("guns/gun-blunderbuss-gold"),
  "aa-break-action-pistol": W("guns/gun-purple"),
  "aa-break-action-rifle": W("guns/gun-blunderbuss-gold"),
  "aa-shotgun": W("guns/gun-blunderbuss-gold"),
  "aa-double-barrel-shotgun": W("guns/gun-blunderbuss-gold"),
  "aa-lever-action-rifle": W("guns/gun-blunderbuss-gold"),
  "aa-lever-action-shotgun": W("guns/gun-blunderbuss-gold"),
  "aa-pump-action-shotgun": W("guns/gun-blunderbuss-gold"),
  "aa-bolt-action-rifle": W("guns/gun-blunderbuss-gold"),
  "aa-heavy-bolt-action-rifle": W("guns/gun-blunderbuss-gold"),
  "aa-repeater-pistol": W("guns/gun-purple"),
  "aa-pepperbox": W("guns/gun-purple"),
  "aa-repeating-rifle": W("guns/gun-blunderbuss-gold"),
  "aa-repeating-carbine": W("guns/gun-blunderbuss-gold"),
  "aa-drum-fed-shotgun": W("guns/gun-blunderbuss-gold"),
  "aa-automatic-pistol": W("guns/gun-purple"),
  "aa-revolver": W("guns/gun-purple"),
  "aa-hand-cannon": W("guns/gun-purple"),
  "aa-automatic-rifle": W("guns/gun-blunderbuss-gold"),
  "aa-pistolblade": W("guns/gun-purple"),
  "aa-burst-rifle": W("guns/gun-blunderbuss-gold"),
  "aa-anti-material-rifle": W("guns/gun-blunderbuss-gold"),
  "aa-shoulder-cannon": W("guns/gun-blunderbuss-gold"),
  "aa-rifleblade": W("guns/gun-blunderbuss-gold"),
  "aa-nock-gun": W("guns/gun-blunderbuss-gold"),
  // Ammo
  "aa-round-bullet": W("ammunition/shot-round-lead"),
  "aa-rifled-bullet": W("ammunition/bullets-cartridge-shell-gray"),
  "aa-scatter-shell": W("ammunition/bullets-cartridge-shell-gray"),
  "aa-slug": W("ammunition/shot-round-lead"),
  "aa-mini-bullet": W("ammunition/shot-round-lead"),
  "aa-flechette": W("ammunition/bullets-cartridge-shell-gray"),
  // Spells
  "aa-black-bullet": M("unholy/silhouette-robe-evil-power"),
  "aa-chromatic-bullet": M("fire/projectile-fireball-red-yellow"),
  "aa-forceful-bullet": M("lightning/bolt-beam-strike-blue"),
  "aa-mindrending-bullet": M("light/projectiles-star-purple"),
  "aa-heavenly-bullet": M("holy/prayer-hands-glowing-yellow"),
  "aa-delayed-chromatic-blast": M("fire/explosion-fireball-medium-orange"),
  "aa-flamewave": M("fire/blast-jet-stream-embers-red"),
  "aa-ice-bayonet": M("water/snowflake-ice-blue"),
  "aa-decrepit-gas": M("acid/dissolve-pool-bubbles"),
  "aa-cryostasis": M("water/snowflake-ice-blue"),
  "aa-soften-the-sword": M("earth/strike-fist-stone-gray"),
  "aa-hydro-beam": M("air/wind-weather-snow-gusts"),
  "aa-elemental-bullets": M("lightning/bolt-beam-strike-blue"),
  "aa-searing-smoke": M("fire/explosion-fireball-medium-orange"),
  "aa-rotting-shot": M("unholy/silhouette-robe-evil-power"),
  "aa-ghost-bullets": M("lightning/bolt-beam-strike-blue"),
  "aa-vortex": M("control/hypnosis-mesmerism-swirl"),
  "aa-bubble-shield": M("defensive/shield-barrier-blue")
};

export const AA_ARTILLERY_SPECIAL = [
  "aa-shoulder-cannon",
  "aa-nock-gun",
  "aa-flechette",
  "aa-mini-bullet",
  "aa-slug"
];
