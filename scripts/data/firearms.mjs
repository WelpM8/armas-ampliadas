/**
 * Armas de fuego: rebalanceo de las de todos los libros y las de los **Talleres de Gond** (propias del módulo).
 *
 * Criterio (se compara con arco largo 1d8, ballesta pesada 1d10 y mandoble 2d6):
 * - De un tiro: hay que recargar tras cada disparo, así que ese disparo pega como dos. Pistola 2d6–2d10; larga 2d10–3d10.
 * - De tambor, palanca o cargador: atacan todas las veces que pueda quien las lleva. Una mano 2d6–2d8; dos manos 2d6–2d8.
 * - De cerrojo: accionarlo gasta la acción adicional, o sea, un tiro por turno. 3d8–3d12.
 * - De perdigones: poco alcance, 2d6–3d6, y salpican.
 * - El precio sube con lo que hacen, no con el libro del que salen.
 *
 * `FIREARM_PATCHES` tiene la forma de `REBALANCE_PATCHES` (se funde con él).
 */
const d = (dice) => { const [number, die] = dice.split("d").map(Number); return { number, die }; };
/** dados, precio, propiedades que gana y sus valores. */
const gun = (dice, costGp, addProps = null, values = null) => ({ ...(dice ? { damage: d(dice) } : {}), ...(costGp ? { costGp } : {}), ...(addProps ? { addProps } : {}), ...(values ? { values } : {}) });

const TUNED = {
  /* ---------- pistolas de un tiro ---------- */
  "blackpowder-pistol": gun("2d8", 150, ["aaPointBlank"]),
  "gh-blackpowder-pistol": gun("2d6", 90, ["aaDualWielder"]),
  "aa-flintlock-pistol": gun("2d8", 160),
  "gc-flintlock-pistol": gun("2d6", 85, ["aaBrutal"]),
  "flintlock-pistol": gun("2d8", 220, ["aaKeenBalance"]),
  "fimr-althares-gift": gun("2d8"),
  "fimr-flintlock-pistol": gun("2d8", 220, ["aaPointBlank"]),
  "toh-pistol": gun("1d10", 40),
  "gc-pocket-pistol": gun("1d12", 100, ["aaHidden"]),
  "palm-pistol": gun("2d8", 140, ["aaHidden"]),
  "cane-gun": gun("2d8", 260, ["aaHidden", "aaMeleeUse"], { aaMeleeUse: "club" }),
  "cavalry-pistol": gun("2d10", 300, ["aaMount"]),
  "duckfoot-pistol": gun("3d4", 260, ["aaCloseQuarters"]),
  "gh-hand-blunderbuss": gun("2d6", 160),
  "gh-dragon-pistol": gun("2d6", 180),
  "aa-dragoon": gun("2d6", 200, ["aaMount"], { aaMisfire: "3" }),
  "aa-break-action-pistol": gun("2d10", 320, null, { aaMisfire: "2" }),
  "gc-howdah-pistol": gun("2d12", 900, ["aaPenetrate"]),
  "hydra-pistol": gun("3d6", 240),
  "harmonica-pistol": gun("6d4", 420),
  "chain-revolver": gun("6d8", 1200),
  "gyro-pistol": gun("2d10", 480),

  /* ---------- pistolas de varios cañones ---------- */
  "four-barrelled-pistol": gun("2d6", 380),
  "fb-derringer": gun("2d6", 230, ["aaHidden"]),
  "gc-pistol": gun("2d8", 300),
  "aa-pepperbox": gun("2d6", 420, null, { aaMisfire: "2" }),
  "gc-pepperbox": gun("2d6", 480, ["aaSwift"]),

  /* ---------- revólveres y pistolas de cargador: cada uno, para una cosa ---------- */
  "fb-revolver": gun("2d6", 520, ["aaPointBlank"]),
  "aa-revolver": gun("2d8", 900, ["aaBrutal"], { aaMisfire: "2" }),
  "gc-revolver": gun("2d8", 1500, ["aaLethal"]),
  "percussion-revolver": gun("2d8", 700),
  "aa-repeater-pistol": gun("2d6", 800, ["aaSwift"], { aaMisfire: "2" }),
  "aa-hand-cannon": gun("2d10", 1900, ["aaStrength"], { aaStrength: "13", aaMisfire: "3" }),
  "aa-pistolblade": gun("2d6", 1300, null, { aaMisfire: "3" }),
  "aa-automatic-pistol": gun("1d8", 2000, null, { aaMisfire: "3" }),
  "gc-harmonica-gun": gun("2d8", 1300),

  /* ---------- largas de un tiro ---------- */
  "blackpowder-rifle": gun("2d12", 380, ["aaTrueFlight"]),
  "gh-blackpowder-rifle": gun("2d10", 220, ["aaSteady"], { aaSteady: "2d12" }),
  "aa-musket": gun("2d12", 280),
  "gc-musket": gun("2d12", 300, ["aaBrutal"]),
  "toh-musket": gun("2d10", 160),
  "matchlock-musket": gun("2d12", 180, ["aaArmorPiercing"]),
  "wheel-lock-musket": gun("2d10", 240, ["aaPenetrate"]),
  "flintlock-musket": gun("2d12", 420, ["aaTrueFlight", "aaMeleeUse"], { aaMeleeUse: "greatclub" }),
  "fimr-flintlock-rifle": gun("2d12", 460),
  "arquebus": gun("3d10", 480, ["aaCoverBreaking"]),
  "aa-arquebus": gun("3d8", 340, null, { aaMisfire: "4" }),
  "gc-arquebus": gun("2d10", 130),
  "toh-dwarven-arquebus": gun("2d12", 260),
  "musketoon": gun("2d10", 220, ["aaPointBlank"]),
  "aa-carbine": gun("2d10", 330),
  "aa-break-action-rifle": gun("2d12", 520, null, { aaMisfire: "2" }),
  "gc-hunting-rifle": gun("3d8", 900),
  "gc-sniper-rifle": gun("3d10", 2200, ["aaExecute"]),
  "nock-rifle": gun("2d20", 700),
  "harpoon-rifle": gun("2d10", 260, ["aaHook"]),
  "goblin-firestick": gun("2d8", 45),

  /* ---------- largas de varios tiros ---------- */
  "blackpowder-repeater-rifle": gun("2d6", 750),
  "carbine": gun("2d8", 420, ["aaMount"]),
  "rifled-musket": gun("2d10", 460, ["aaTrueFlight"]),
  "gc-double-hunting-rifle": gun("3d8", 2400),
  "gc-sniper-rifle-revolver": gun("2d12", 3000),
  "crank-rifle": gun("2d6", 500),
  "turret-rifle": gun("2d6", 750),
  "aa-lever-action-rifle": gun("2d8", 1100, ["aaCloseQuarters"], { aaMisfire: "2" }),
  "gc-lever-action-rifle": gun("2d8", 1900, ["aaSwift"]),
  "aa-repeating-rifle": gun("2d8", 1200, null, { aaMisfire: "2" }),
  "aa-repeating-carbine": gun("2d6", 700, null, { aaMisfire: "1" }),
  "toh-dwarven-revolving-musket": gun("2d6", 600, null, { aaSteady: "2d8" }),
  "aa-bolt-action-rifle": gun("3d8", 1500, null, { aaMisfire: "2" }),
  "aa-heavy-bolt-action-rifle": gun("3d10", 2200, null, { aaMisfire: "3" }),
  "aa-anti-material-rifle": gun("4d10", 4500, null, { aaMisfire: "4" }),
  "aa-rifleblade": gun("2d8", 1700, null, { aaMisfire: "3" }),
  "aa-automatic-rifle": gun("1d10", 3200, null, { aaMisfire: "4" }),
  "aa-burst-rifle": gun("2d6", 2600, null, { aaMisfire: "3" }),
  "aa-nock-gun": gun("1d12", 3000, null, { aaMisfire: "7" }),
  "aa-shoulder-cannon": gun("4d10", 3500, null, { aaMisfire: "5" }),
  "burst-rifle": gun("5d6", 3200),
  "gc-gatling-gun": gun("2d10", 5000),

  /* ---------- trabucos y escopetas ---------- */
  "blunderbuss": gun("3d6", 300, ["aaHeavyStriking"]),
  "gh-blunderbuss": gun("2d8", 200),
  "aa-blunderbuss": gun("3d6", 320, null, { aaMisfire: "3" }),
  "gc-scattergun": gun("2d8", 200),
  "gh-dragon-rifle": gun("2d8", 260),
  "aa-shotgun": gun("2d8", 380, null, { aaMisfire: "3" }),
  "aa-double-barrel-shotgun": gun("2d6", 750, null, { aaMisfire: "3" }),
  "aa-lever-action-shotgun": gun("2d8", 950, ["aaPointBlank"], { aaMisfire: "3" }),
  "aa-pump-action-shotgun": gun("2d8", 1400, null, { aaMisfire: "3" }),
  "aa-drum-fed-shotgun": gun("2d6", 1600, null, { aaMisfire: "4" }),
  "gc-shotgun": gun("2d10", 700),
  "hydra-shotgun": gun("4d6", 650),
  "sawed-off-shotgun": gun("4d6", 550),

  /* ---------- pesadas y raras ---------- */
  "grenade-launcher": gun("2d10", 1100),
  "flame-thrower": gun("2d8", 800),
  "cannon": gun("3d12", 1200),

  /* ---------- Locked & Loaded: menos daño que las demás, pero recargan poco y casi no fallan ---------- */
  "ll-demolisher": gun("2d6"),
  "ll-dart-rifle": gun("1d8"),
  "ll-hunters-rifle": gun("2d8", 140),
  "ll-light-carbine": gun("1d10"),
  "ll-blockbuster": gun("3d6"),
  "ll-scattergun": gun("2d6", 140),
  "ll-hammershot": gun("1d10", 140),
  "ll-messenger-pistol": gun("1d6"),
  "ll-signal-gun": gun("1d6"),
  "ll-dragon-maw": gun("4d6"),
  "ll-thunder-cannon": gun("3d6"),
  "ll-combat-rifle": gun("2d8", 800),
  "ll-mariners-carbine": gun("2d6", 220),
  "ll-overcharge-rifle": gun("3d10", 650, ["aaArmorPiercing"]),
  "ll-repeating-carbine": gun("1d12", 700),
  "ll-scatter-pistol": gun("2d6", 190),
  "ll-war-drummer": gun("2d8", 700),
  "ll-arclight-gun": gun("2d6", 180),
  "ll-hand-cannon": gun("2d8", 600),
  "ll-rapid-pistol": gun("2d6", 480),
  "ll-tempest": gun("2d6", 1100),
  "ll-shotbolt": gun("2d8", 1000),

  /* ---------- Faz Bindlestick: el dado es el de su clase (`FB_CLASSES`), también en las que montáis en la armería ---------- */
  "fb-matchlock-pistol": gun("2d6", null, ["aaHeavyStriking"]), "fb-flintlock-pistol": gun("2d6"),
  "fb-matchlock-rifle": gun("2d8", null, ["aaHeavyStriking"]), "fb-flintlock-rifle": gun("2d8"), "fb-flintlock-spear-rifle": gun("2d8"), "fb-flintlock-fire-rifle": gun("2d8"),
  "fb-bolt-rifle": gun("2d8", 305, ["aaTrueFlight"]), "fb-lever-rifle": gun("2d8", 555), "fb-bolt-sniper": gun("2d8", 1685),
  "fb-matchlock-blunderbuss": gun("2d10", null, ["aaHeavyStriking"]), "fb-flintlock-blunderbuss": gun("2d10"), "fb-dwarven-blunderbuss": gun("2d10"),
  "fb-double-shotgun": gun("2d10", 375), "fb-sawed-off-shotgun": gun("2d10", 320, ["aaHidden", "aaPointBlank"]), "fb-lever-shotgun": gun("2d10", 755),
  "fb-handcannon": gun("3d10"), "fb-ship-cannon": gun("3d10", null, ["aaDemolish"]),
  "fb-crank-gun": gun("2d6", 2155),

  /* ---------- mágicas: el arma de la que parten ha mejorado y ellas también ---------- */
  "gc-cowboys-sidearm": gun(null, 2200),
  "gc-songfire": gun("2d8"), "gc-fancy-firearm": gun("2d8"), "gc-seers-pistol": gun("2d8"),
  "gc-fiercebane-rifle": gun("3d8"), "gc-travellers-rifle": gun("3d10"),
  "gc-winters-breath": gun("2d10"), "gc-wellspring-cannon": gun("2d12", 3000)
};

/**
 * «Carga» limita a un disparo por acción. En un arma que ya se recarga sobra, y en un revólver no tiene sentido: fuera. Las de un
 * tiro que solo tenían esa regla llevan en su lugar Capacidad 1 y Recargar, como las demás.
 */
const MANY_SHOTS = "hydra-pistol harmonica-pistol chain-revolver grenade-launcher harpoon-rifle hydra-shotgun gyro-pistol nock-rifle crank-rifle percussion-revolver turret-rifle flame-thrower cannon gc-arquebus gc-flintlock-pistol gc-musket gc-pocket-pistol gc-pistol fb-bolt-rifle fb-bolt-sniper gc-fancy-firearm gc-seers-pistol gc-songfire".split(" ");
const ONE_SHOT = "blackpowder-pistol blackpowder-rifle blunderbuss cane-gun palm-pistol matchlock-musket wheel-lock-musket flintlock-musket duckfoot-pistol cavalry-pistol fimr-flintlock-pistol fimr-flintlock-rifle gh-blackpowder-pistol gh-blackpowder-rifle gh-blunderbuss gh-hand-blunderbuss gh-dragon-pistol gh-dragon-rifle toh-pistol toh-blunderbuss toh-dwarven-arquebus toh-musket".split(" ");
const unloaded = (id, one) => {
  const p = TUNED[id] ?? {};
  return [id, { ...p, dropProps: ["lod"], ...(one ? { addProps: [...(p.addProps ?? []), "aaCapacity", "aaReload"], values: { ...p.values, aaCapacity: "1" } } : {}) }];
};
export const FIREARM_PATCHES = Object.freeze({ ...TUNED, ...Object.fromEntries([...MANY_SHOTS.map(id => unloaded(id, false)), ...ONE_SHOT.map(id => unloaded(id, true))]) });

/* -------------------------------------------- */
/*  Talleres de Gond                            */
/* -------------------------------------------- */
const POWDER = ["amm", "aaBlackpowder", "aaCapacity", "aaLLReload", "aaLLReliability", "aaMisfire"];
/** [id, inglés, español, categoría, precio, daño, peso, alcance, tiros, fiabilidad, fallo, propiedades, valores, extra] */
const row = ([id, en, es, category, cost, dmg, weight, range, shots, rel, misfire, props, values = {}, extra = {}]) => {
  const [dice, type] = dmg.split(" "), all = [...POWDER, ...props].filter(p => !(extra.dry ?? []).includes(p) && !(p === "aaMisfire" && !misfire));
  const { dry: _dry, ...rest } = extra;
  return {
    id, en, es, kind: "weapon", category, cost, weight, damage: { ...d(dice), types: [type] }, range: { value: range[0], long: range[1] }, props: all, ammo: "firearmBullet", book: "gond",
    values: { aaCapacity: String(shots), aaLLReload: String(shots), aaLLReliability: String(rel), ...(misfire ? { aaMisfire: String(misfire) } : {}), ...values }, ...rest
  };
};

export const GOND_WEAPONS = Object.freeze([
  /* ---------- revólveres ---------- */
  ["gond-double-action-revolver", "Double-Action Revolver", "Revólver de doble acción", "martialR", 1100, "1d10 piercing", 3, [30, 90], 5, 8, 1, ["lgt", "aaLLRepeating"]],
  ["gond-navy-revolver", "Navy Revolver", "Revólver de marina", "martialR", 600, "2d6 piercing", 3, [60, 240], 6, 8, 1, ["aaTrueFlight"]],
  ["gond-snub-revolver", "Snub-Nosed Revolver", "Revólver corto", "martialR", 480, "2d6 piercing", 2, [15, 45], 5, 8, 1, ["lgt", "aaCovert", "aaHidden", "aaPointBlank"]],
  ["gond-long-revolver", "Long-Barreled Revolver", "Revólver de cañón largo", "advancedR", 1500, "2d8 piercing", 4, [80, 320], 6, 8, 1, ["aaAiming"]],
  ["gond-giantslayer-revolver", "Giantslayer Revolver", "Revólver matagigantes", "advancedR", 2100, "2d10 piercing", 6, [40, 160], 5, 8, 2, ["aaStrength", "aaPenetrate", "aaKnockback"], { aaStrength: "13", aaKnockback: "1" }],
  ["gond-grapeshot-revolver", "Grapeshot Revolver", "Revólver de metralla", "advancedR", 1300, "2d6 piercing", 4, [40, 120], 9, 6, 2, ["aaScatter"], { aaScatter: { shape: "cone", size: 10 } }],
  ["gond-knuckle-revolver", "Knuckleduster Revolver", "Revólver de nudillera", "martialR", 280, "1d8 piercing", 1, [10, 30], 6, 6, 2, ["lgt", "aaHidden", "aaMeleeUse"], { aaMeleeUse: "brass-knuckles" }],
  ["gond-saber-revolver", "Saber Revolver", "Revólver con sable", "advancedR", 1200, "2d6 piercing", 5, [30, 90], 6, 8, 2, ["aaBayonetted"]],

  /* ---------- pistolas ---------- */
  ["gond-dueling-pistol", "Dueling Pistol", "Pistola de duelo", "martialR", 320, "2d10 piercing", 3, [40, 120], 1, 8, 1, ["aaKeenBalance"]],
  ["gond-axe-pistol", "Boarding Axe Pistol", "Pistola-hacha de abordaje", "martialR", 150, "2d6 piercing", 4, [15, 45], 1, 6, 2, ["aaMeleeUse", "aaDemolish"], { aaMeleeUse: "handaxe" }],
  ["gond-lever-pistol", "Lever Pistol", "Pistola de palanca", "martialR", 520, "1d10 piercing", 3, [30, 90], 10, 6, 2, ["aaSwift"]],
  ["gond-harpoon-pistol", "Harpoon Pistol", "Pistola arponera", "martialR", 180, "2d6 piercing", 4, [20, 60], 1, 8, 1, ["aaHook", "aaWatertravel"], {}, { dry: ["aaBlackpowder"] }],
  ["gond-gauntlet-gun", "Gauntlet Gun", "Guantelete de pólvora", "advancedR", 280, "2d8 piercing", 4, [10, 30], 1, 6, 2, ["aaGlove", "aaPointBlank"]],
  ["gond-tooth-spitter", "Goblin Tooth-Spitter", "Escupemuelas goblin", "simpleR", 40, "2d6 piercing", 4, [15, 30], 1, 4, 3, ["aaGoblinFit", "aaJunk", "aaScatter"], { aaJunk: "2d4", aaScatter: { shape: "cone", size: 10 } }],

  /* ---------- largas ---------- */
  ["gond-hand-gonne", "Hand Gonne", "Culebrina de mano", "simpleR", 45, "2d8 piercing", 10, [20, 60], 1, 4, 3, ["two", "aaMeleeUse"], { aaMeleeUse: "greatclub" }],
  ["gond-jezail", "Jezail", "Jezail", "martialR", 320, "2d10 piercing", 13, [120, 480], 1, 6, 1, ["hvy", "two", "aaSteady"], { aaSteady: "3d8" }],
  ["gond-expedition-carbine", "Expedition Carbine", "Carabina de expedición", "martialR", 1300, "2d8 piercing", 7, [60, 240], 6, 8, 1, ["two", "aaMount"], {}, { dry: ["aaBlackpowder"] }],
  ["gond-sawed-carbine", "Sawed-Off Carbine", "Carabina recortada", "martialR", 540, "2d6 piercing", 5, [25, 75], 5, 6, 2, ["aaExecute"]],
  ["gond-swivel-rifle", "Swivel Rifle", "Rifle de cañones giratorios", "martialR", 560, "2d10 piercing", 11, [70, 280], 2, 6, 2, ["two", "aaDoubleDecked"]],
  ["gond-storm-shotgun", "Storm Shotgun", "Escopeta de asalto", "martialR", 1300, "2d8 bludgeoning", 9, [20, 40], 5, 8, 2, ["two", "aaBayonetted", "aaCloseQuarters", "aaScatter"], { aaScatter: { shape: "cone", size: 15 } }],
  ["gond-air-rifle", "Air Rifle", "Rifle de aire comprimido", "advancedR", 1400, "2d6 piercing", 9, [60, 180], 20, 6, 1, ["two", "aaCovert", "aaWhisperString"], {}, { dry: ["aaBlackpowder"] }],
  ["gond-clockwork-spitter", "Clockwork Spitter", "Escupebalas de cuerda", "advancedR", 1800, "2d4 piercing", 8, [40, 120], 20, 6, 3, ["two", "aaLLAuto", "aaLLRepeating"], { aaLLAuto: "2" }],
  ["gond-dinosaur-rifle", "Dinosaur Rifle", "Rifle matadinosaurios", "advancedR", 2400, "3d10 piercing", 16, [80, 320], 2, 8, 2, ["hvy", "two", "aaPenetrate", "aaStrength", "aaKnockback"], { aaStrength: "15", aaKnockback: "2" }],
  ["gond-wall-gun", "Wall Gun", "Mosquete de muralla", "advancedR", 1100, "3d12 piercing", 30, [200, 800], 1, 6, 3, ["hvy", "two", "aaPunting", "aaCoverBreaking", "aaStrength"], { aaStrength: "15" }],

  /* ---------- con nombre ---------- */
  ["gond-old-reliable", "Garl's Old Reliable", "El Viejo Confiable de Garl", "advancedR", 14000, "2d8 piercing", 3, [60, 240], 6, 8, 0, ["mgc", "lgt", "aaModMasterworkBuild", "aaLethal", "aaTrueFlight"], {}, { rarity: "veryRare", magicalBonus: 2, attunement: "required" }],
  ["gond-last-word", "Gond's Last Word", "La Última Palabra de Gond", "advancedR", 12000, "2d10 thunder", 10, [30, 60], 4, 8, 0, ["mgc", "two", "aaDemolish", "aaLLExplosive", "aaCloseQuarters"], { aaLLExplosive: "1d8 thunder" }, { rarity: "veryRare", magicalBonus: 1, attunement: "required" }],
  ["gond-mezro-requiem", "Mezro's Requiem", "Réquiem de Mezro", "advancedR", 5000, "2d8 piercing", 4, [50, 200], 6, 8, 1, ["mgc", "sil"], {}, { rarity: "rare", magicalBonus: 1, attunement: "required" }],
  ["gond-lady-patience", "Lady Patience", "Doña Paciencia", "advancedR", 6000, "3d10 piercing", 13, [200, 800], 1, 8, 1, ["mgc", "two", "hvy", "aaTrueFlight", "aaWhisperString", "aaExecute"], {}, { rarity: "rare", magicalBonus: 1, attunement: "required" }],
  ["gond-nyanzaru-twins", "Twin of Port Nyanzaru", "Gemela de Puerto Nyanzaru", "martialR", 900, "2d6 piercing", 2, [30, 90], 2, 8, 1, ["mgc", "lgt", "aaDualWielder", "aaSwift"], {}, { rarity: "uncommon" }],
  ["gond-dendars-tongue", "Dendar's Tongue", "Lengua de Dendar", "advancedR", 4500, "2d6 piercing", 3, [30, 90], 4, 8, 1, ["mgc", "aaCovert", "aaHidden"], {}, { rarity: "rare", magicalBonus: 1, attunement: "required" }],
  ["gond-flame-peak", "Heart of the Flame Peaks", "Corazón de los Picos Llameantes", "advancedR", 11000, "2d10 fire", 12, [40, 120], 3, 8, 1, ["mgc", "two", "aaScatter"], { aaScatter: { shape: "cone", size: 15 } }, { rarity: "veryRare", magicalBonus: 1, attunement: "required" }]
].map(row));
