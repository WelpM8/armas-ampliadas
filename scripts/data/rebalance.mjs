/**
 * Rebalance Táctico integrado de forma permanente en Armas Ampliadas:
 * - Las 13 armas marciales «peladas» reciben propiedades tácticas coherentes de Armas Ampliadas.
 * - Las armas avanzadas de Grim Hollow con precios inflados (200–1000 po) bajan a rangos razonables.
 * - Las armas pesadas/caras que se sentían por debajo de Greatsword/Longbow reciben cariño real.
 */
export const isTacticalRebalanceEnabled = () => true;

/**
 * Parches puntuales por ID de arma.
 * Campos soportados:
 * - damage: { number, die, types? }
 * - costGp: número entero en piezas de oro
 * - addProps: array de claves de propiedad válidas (ej. ["aaBrutal", "aaGuard"])
 * - values: mapa de valores de propiedad (ej. { aaMomentum: "2d10" })
 */
export const REBALANCE_PATCHES = Object.freeze({
  // --- Grim Hollow: armas cuerpo a cuerpo y a distancia que necesitaban cariño ---
  "gh-wrath-maul":          { damage: { number: 2, die: 8 }, values: { aaMomentum: "2d10" }, costGp: 120 },
  "gh-wrath-axe":           { damage: { number: 2, die: 8 }, values: { aaMomentum: "2d10" }, costGp: 120 },
  "gh-claymore":            { addProps: ["aaGuard", "aaMomentum"], values: { aaMomentum: "2d8" }, costGp: 100 },
  "gh-chakram":             { damage: { number: 1, die: 6 }, costGp: 60 },
  "gh-returning-club":      { damage: { number: 1, die: 6 }, costGp: 45 },
  "gh-sheathed-staff":      { damage: { number: 1, die: 8 }, addProps: ["aaDefending"], values: { ver: "1d10" }, costGp: 75 },
  "gh-side-handle-baton":   { damage: { number: 1, die: 6 }, costGp: 65 },
  "gh-repeater-needler":    { damage: { number: 1, die: 4 }, costGp: 90 },
  "gh-composite-longbow":   { damage: { number: 1, die: 10 }, costGp: 150 },
  "gh-composite-shortbow":  { damage: { number: 1, die: 8 }, costGp: 90 },
  "gh-arbalest":            { damage: { number: 2, die: 8 }, costGp: 200 },
  "gh-gladiator-net":       { costGp: 50 },
  "gh-catchpole":           { costGp: 85 },
  "gh-cavalry-flail":       { costGp: 90 },
  "gh-cavalry-hammer":      { costGp: 100 },
  "gh-cavalry-pick":        { costGp: 100 },
  "gh-double-blade":        { costGp: 95 },
  "gh-double-spear":        { costGp: 90 },
  "gh-elite-rapier":        { costGp: 110 },
  "gh-fighting-chain":      { costGp: 75 },
  "gh-fighting-chain-2h":   { costGp: 120 },
  "gh-fighting-chain-hook": { costGp: 90 },
  "gh-fighting-chain-sickle": { costGp: 90 },
  "gh-guardian-poleaxe":    { costGp: 150 },
  "gh-knightly-lance":      { costGp: 120 },
  "gh-knightly-sword":      { costGp: 140 },
  "gh-military-fork":       { costGp: 95 },
  "gh-parrying-dagger":     { costGp: 55 },
  "gh-polearm":             { costGp: 110 },
  "gh-punching-dagger":     { costGp: 50 },
  "gh-sabre":               { costGp: 95 },
  "gh-blackpowder-pistol":  { costGp: 120 },
  "gh-blackpowder-rifle":   { costGp: 220 },
  "gh-blunderbuss":         { costGp: 250 },
  "gh-hand-blunderbuss":    { costGp: 160 },
  "gh-dragon-pistol":       { costGp: 180 },
  "gh-dragon-rifle":        { costGp: 260 },
  "gh-flame-bellows":       { costGp: 280 },
  "gh-repeater-crossbow":   { costGp: 200 },
  "gh-repeater-crossbow-hand":  { costGp: 150 },
  "gh-repeater-crossbow-heavy": { costGp: 280 },
  "gh-repeater-slinger":    { costGp: 140 },

  // --- Core / Galore: armas pesadas a dos manos flojas ---
  "double-headed-axe":    { damage: { number: 1, die: 8 }, costGp: 65 },
  "double-headed-hammer": { damage: { number: 1, die: 8 }, costGp: 65 },
  "double-bladed-axe":    { damage: { number: 1, die: 8 }, costGp: 50, addProps: ["aaBrutal"] },
  "warbow":               { damage: { number: 1, die: 10 }, costGp: 110 },

  // --- 13 armas marciales «peladas» (sin propiedades tácticas propias) ---
  "bearded-axe":          { addProps: ["aaHook", "aaLacerate"] },
  "falcata":              { addProps: ["aaBrutal"] },
  "gladius":              { addProps: ["aaArmorPiercing", "aaAdaptable"] },
  "tulwar":               { addProps: ["aaLacerate", "aaSwift"] },
  "kodachi":              { addProps: ["aaParry"] },
  "kusarigama":           { addProps: ["aaEntangling", "aaTripping"] },
  "jian":                 { addProps: ["aaParry"] },
  "kopis":                { addProps: ["aaBrutal"] },
  "ikwa":                 { addProps: ["aaArmorPiercing"] },
  "silver-katzbalger":    { addProps: ["aaParry", "aaDisarming"] },
  "fimr-khopesh":         { addProps: ["aaHook", "aaDisarming"] },
  "fimr-spiked-chain":    { addProps: ["aaTripping", "aaLacerate"] },

  // --- Segunda pasada de balance: 20 armas marciales/exóticas sin props tácticas ---
  "greatscythe":           { addProps: ["aaTripping", "aaLacerate"] },
  "longspear":             { addProps: ["aaSet", "aaGuard"] },
  "changdao":              { addProps: ["aaLacerate", "aaMomentum"], values: { aaMomentum: "3d6" } },
  "falchion":              { addProps: ["aaBrutal", "aaLacerate"] },
  "heavy-flail":           { addProps: ["aaArmorPiercing", "aaTripping"] },
  "nodachi":               { addProps: ["aaBrutal", "aaMomentum"], values: { aaMomentum: "3d6" } },
  "scourge":               { addProps: ["aaLacerate", "aaTripping"] },
  "ulfberht-sword":        { addProps: ["aaArmorPiercing", "aaDefending"] },
  "sidesword":             { addProps: ["aaParry", "aaSwift"] },
  "hand-and-a-half-sword": { addProps: ["aaGuard", "aaParry"] },
  "ring-blade":            { addProps: ["aaReturning", "aaLacerate"] },
  "ravens-beak":           { addProps: ["aaArmorPiercing", "aaHook"] },
  "bec-de-corbin":         { addProps: ["aaArmorPiercing", "aaHafted"] },
  "dwarven-waraxe":        { addProps: ["aaBrutal", "aaHook"] },
  "orc-cleaver":           { addProps: ["aaBrutal", "aaLacerate"] },
  "tepoztopilli":          { addProps: ["aaLacerate", "aaSet"] },
  "net-blade":             { addProps: ["aaEntangling", "aaRestraining", "aaLacerate"] },
  "silver-long-sabre":     { addProps: ["aaSwift", "aaParry"] },
  "darn-den":              { addProps: ["aaBrutal", "aaLacerate", "aaMomentum"], values: { aaMomentum: "3d4" } },
  "fimr-war-scythe":       { addProps: ["aaTripping", "aaLacerate"] },

  // --- Segunda pasada de balance: armas a distancia, 2H y 1H flojas ---
  "repeater-crossbow":     { damage: { number: 1, die: 8 }, costGp: 100 },
  "heavy-draw-bow":        { damage: { number: 1, die: 10 }, addProps: ["aaStrongDraw"] },
  "double-crossbow":       { damage: { number: 1, die: 10 }, costGp: 120 },
  "knightly-crossbow":     { addProps: ["aaArmorPiercing"] },
  "woodsmans-axe":         { damage: { number: 1, die: 10 }, addProps: ["aaBrutal"] },
  "hunting-spear":         { addProps: ["aaSet"] },
  "meteor-hammer":         { addProps: ["aaEntangling", "aaTripping"] },
  "reapers-scythe":        { addProps: ["aaLacerate", "aaTripping"] },
  "sai":                   { addProps: ["aaDisarming", "aaParry"] },

  // --- Tercera pasada: identidad táctica para armas simples, exóticas y a distancia ---
  "kukri":                         { addProps: ["aaLacerate"] },
  "macuahuitl":                    { addProps: ["aaBrutal"] },
  "ninjato":                       { addProps: ["aaSwift"] },
  "horn-bow":                      { addProps: ["aaStrongDraw", "aaArmorPiercing"] },
  "pitchfork":                     { addProps: ["aaSet"] },
  "bolas":                         { addProps: ["aaEntangling", "aaTripping"] },
  "machete":                       { addProps: ["aaLacerate"] },
  "stunner":                       { addProps: ["aaRestraining"] },
  "chakcha":                       { addProps: ["aaReturning"] },
  "boar-spear":                    { addProps: ["aaSet"] },
  "studded-mace":                  { addProps: ["aaArmorPiercing", "aaSwift"] },
  "walking-stick":                 { addProps: ["aaDefending"] },
  "truncheon":                     { addProps: ["aaDisarming"] },
  "sap":                           { addProps: ["aaDisarming"] },
  "staff-sling":                   { addProps: ["aaMomentum"], values: { aaMomentum: "1d8" } },
  "arbalest":                      { addProps: ["aaArmorPiercing", "aaStrongDraw"] },
  "windlass-crossbow":             { addProps: ["aaArmorPiercing", "aaDemolish"] },
  "crank-crossbow":                { addProps: ["aaStrongDraw"] },
  "pilum":                         { addProps: ["aaArmorPiercing", "aaBypass"] },
  "heavy-javelin":                 { addProps: ["aaArmorPiercing", "aaMomentum"], values: { aaMomentum: "1d10" } },
  "heavy-throwing-axe":            { addProps: ["aaBrutal"] },
  "atlatl":                        { addProps: ["aaStrongDraw"] },
  "spring-loaded-javelin-thrower": { addProps: ["aaArmorPiercing", "aaSteady"], values: { aaSteady: "1d12" } },

  // --- Cuarta pasada (2.7.51): cada arma tiene su motivo. Ninguna sin propiedad ni superada en todo por otra más barata
  // (tests/weapon-choice.test.mjs). Primero, las clásicas del manual que venían peladas ---
  "javelin":               { addProps: ["aaTrueFlight"] },
  "scythe":                { addProps: ["aaTripping"] },
  "dart":                  { addProps: ["aaVolley"], values: { aaVolley: "2" } },
  "sling":                 { addProps: ["aaSwift"] },
  "shortbow":              { addProps: ["aaPointBlank"] },
  "longbow":               { addProps: ["aaTrueFlight"] },
  "light-crossbow":        { addProps: ["aaSteady"], values: { aaSteady: "1d10" } },
  "hand-crossbow":         { addProps: ["aaPointBlank"] },
  "heavy-crossbow":        { addProps: ["aaArmorPiercing"] },
  "net":                   { addProps: ["aaDrag"] },
  "throwing-knife":        { addProps: ["aaTrueFlight"] },
  "throwing-star":         { addProps: ["aaCovert"] },
  "bowblade":              { addProps: ["aaAdaptable"] },
  "composite-bow":         { costGp: 90, addProps: ["aaCompositeDraw"] },

  // Herramientas y armas de aldea
  "knobbed-club":          { addProps: ["aaBludgeon", "aaBrawler"] },
  "cudgel":                { addProps: ["aaBrawler"] },
  "stone-knife":           { addProps: ["aaLacerate"] },
  "hatchet":               { addProps: ["aaDemolish", "aaNimble"] },
  "mallet":                { addProps: ["aaDemolish"] },
  "masons-hammer":         { addProps: ["aaBludgeon", "aaHafted"] },
  "frying-pan":            { addProps: ["aaDeflect"] },
  "hoe":                   { addProps: ["aaTripping"] },
  "parang":                { addProps: ["aaBrutal"] },
  "hunting-bow":           { addProps: ["aaWhisperString"] },
  "pellet-bow":            { addProps: ["aaPointBlank"] },
  "dart-caster":           { addProps: ["aaCovert"] },
  "net-launcher":          { addProps: ["aaDrag", "aaEntangling"] },
  "gc-bayonet":            { costGp: 3, addProps: ["aaSet"] },
  "thrro-pillow":          { addProps: ["aaNimble"] },
  "card":                  { addProps: ["aaHidden"] },
  "pop-gun":               { addProps: ["aaJunk"], values: { aaJunk: "2d6" } },

  // Gemelas o superadas: lo que las distingue de la otra
  "bardiche":              { addProps: ["aaLacerate"] },
  "guandao":               { addProps: ["aaMomentum"], values: { aaMomentum: "2d8" } },
  "longaxe":               { addProps: ["aaHook"] },
  "dao":                   { addProps: ["aaLacerate"] },
  "tonfa":                 { addProps: ["aaDefending"] },
  "tekko":                 { addProps: ["aaSwift"] },
  "akanabo":               { addProps: ["aaDemolish"] },
  "nine-ring-broadsword":  { addProps: ["aaDisarming"] },
  "hook-chain":            { addProps: ["aaEntangling"] },
  "siangkam":              { addProps: ["aaSwift"] },
  "uchi-ne":               { addProps: ["aaReturning"] },
  "double-jiang":          { costGp: 45, addProps: ["aaParry"] },
  "sun-moon-spear-swords": { addProps: ["aaHook"] },
  "kau-sin-ke":            { damage: { number: 1, die: 6 }, addProps: ["aaTripping"] },
  "qinglong-ji":           { addProps: ["aaDisarm"] },
  "woldo":                 { addProps: ["aaMount"] },
  "daikyu":                { addProps: ["aaMount"] },
  "aa-lever-action-rifle": { addProps: ["aaCloseQuarters"] },
  "burst-rifle":           { costGp: 1200 },

  // Goblin Arsenal: el ajuste goblin solo era una pega para los demás; a cambio, algo bueno para quien pueda usarla
  "fangblade":             { addProps: ["aaBleeding"] },
  "goblin-gouger":         { addProps: ["aaLacerate"] },
  "goblins-grin-dagger":   { addProps: ["aaBleeding"] },
  "snicker-snack-sword":   { addProps: ["aaSwift"] },
  "scuttleblade":          { addProps: ["aaAdaptable"] },
  "bristleback-blade":     { addProps: ["aaMomentum"], values: { aaMomentum: "2d8" } },
  "goblin-bone":           { addProps: ["aaBrutal"] },
  "sneaks-shiv":           { addProps: ["aaCovert"] },
  "goblins-gambit":        { addProps: ["aaPointBlank"] },
  "goblins-grasper":       { addProps: ["aaDrag"] },
  "squeakhammer":          { addProps: ["aaBrutal"] },
  "throttlewhip":          { addProps: ["aaEntangling"] },
  "goblins-grasp":         { addProps: ["aaHook"] },
  "goblin-tooth-bow":      { addProps: ["aaLacerate"] },
  "ratcatchers-net":       { addProps: ["aaDrag"] },
  "big-rock":              { addProps: ["aaSwift"] },
  "cackling-cracklebow":   { addProps: ["aaPointBlank"] },
  "rogueish-crossbow":     { costGp: 60 },
  "gythka":                { costGp: 40 },

  // Solo traían pegas (Exigente, Difícil de manejar, Fallo…): algo a cambio
  "greatbow":              { addProps: ["aaArmorPiercing"] },
  "heavy-scimitar":        { addProps: ["aaBrutal"] },
  "claymore":              { addProps: ["aaMomentum"], values: { aaMomentum: "3d6" } },
  "kanabo":                { addProps: ["aaBludgeon"] },
  "full-blade":            { damage: { number: 2, die: 10 }, addProps: ["aaBrutal", "aaMomentum"], values: { aaMomentum: "3d10" } },
  "iron-claw":             { addProps: ["aaHook"] },
  "tetsu-to":              { addProps: ["aaBludgeon"] },
  "toh-hand-trebuchet":    { addProps: ["aaDemolish"] },
  // Afianzada sin dado no hacía nada: un paso más, como la ballesta ligera.
  "toh-clockwork-crossbow":       { values: { aaSteady: "1d10" } },
  "toh-dwarven-revolving-musket": { values: { aaSteady: "1d10" } },
  "flintlock-musket":      { addProps: ["aaTrueFlight"] },
  "cavalry-pistol":        { addProps: ["aaMount"] },

  // Quinta pasada (2.7.52): daño. Las enormes, a la altura de su tamaño; las de dos manos con 1d4, un dado más
  "ultragreatsword":       { addProps: ["aaDemolish", "aaTripping"] },
  "kyogetsu-shogi":        { damage: { number: 1, die: 6 } },
  "sode-garami":           { damage: { number: 1, die: 6 } },
  "fimr-man-catcher":      { damage: { number: 1, die: 6 }, addProps: ["aaEntangling", "aaRestraining"] },
  "fishermans-fork":       { damage: { number: 1, die: 8 } },
  "goblin-firestick":      { damage: { number: 1, die: 8 } },
  "double-headed-spear":   { costGp: 45 },
  "double-bladed-scimitar": { costGp: 60 },

  // Pólvora: precios de otra época (la misma arma costaba dos o tres veces más que su versión de Grim Hollow)
  "blackpowder-pistol":    { costGp: 150, addProps: ["aaPointBlank"] },
  "blunderbuss":           { costGp: 300, addProps: ["aaHeavyStriking"] },
  "flame-bellows":         { costGp: 300, addProps: ["aaDemolish"] },
  "matchlock-musket":      { costGp: 150, addProps: ["aaArmorPiercing"] },
  "wheel-lock-musket":     { costGp: 200, addProps: ["aaPenetrate"] },
  "cane-gun":              { costGp: 220 },
  "fimr-flintlock-pistol": { costGp: 180, addProps: ["aaPointBlank"] },
});

/**
 * Parches puntuales de armaduras, escudos y ropa táctica por ID.
 * Campos soportados:
 * - ac: CA base (número)
 * - dexMax: máximo de Destreza (número o null)
 * - str: requisito de Fuerza (número)
 * - stealth: booleano (desventaja en Sigilo)
 * - costGp: número entero en piezas de oro
 * - addProps: array de claves de propiedad tácticas mundanas
 * - dropProps: claves que se quitan (solo junto a addProps)
 * - values: mapa de valores de propiedad
 */
export const ARMOR_REBALANCE_PATCHES = Object.freeze({
  // Cada pieza tiene un motivo para comprarla además de su CA, con propiedades que ya existen en la forja. Lo que la forja
  // cobra por ellas es la guía del precio.

  // --- Clásicas del manual ---
  "padded":                 { addProps: ["aaComfortable"] },
  "leather":                { addProps: ["aaNimbleArmor"], values: { aaNimbleArmor: 1 } },
  "studded-leather":        { addProps: ["aaShotproof"] },
  "hide":                   { addProps: ["aaComfortable"] },
  "chain-shirt":            { addProps: ["aaConcealed"] },
  "scale-mail":             { addProps: ["aaReinforcedArmor"] },
  "breastplate":            { addProps: ["aaBreathable", "aaQuickRelease"] },
  "half-plate":             { addProps: ["aaHardened"] },
  "ring-mail":              { addProps: ["aaInsulated", "aaComfortable"] },
  "chain-mail":             { addProps: ["aaDecorated", "aaReinforcedArmor"] },
  "splint":                 { addProps: ["aaHeavyArmorMod"] },
  "plate":                  { addProps: ["aaHardened", "aaReinforcedArmor"] },

  // --- Ligeras ---
  "bark-armor":             { addProps: ["aaCamouflaged", "aaBreathable"] },
  "wicker-armor":           { costGp: 25, addProps: ["aaBreathable", "aaFinned"] },
  "bone-armor":             { costGp: 35, addProps: ["aaFrightening", "aaSkewering"] },
  "cord-armor":             { addProps: ["aaClimbingHarness", "aaComfortable"] },
  "puff-and-slash":         { addProps: ["aaDecorated", "aaPocketed"] },
  "thiefs-armour":          { costGp: 30, addProps: ["aaFingerblades"] },
  "glade-leathers":         { costGp: 20, addProps: ["aaClimbingSpikes"] },
  "tough-studs":            { costGp: 75 },
  "shadoweave":             { costGp: 90, addProps: ["aaShadowsilk"] },
  "drowsilk":               { costGp: 160, addProps: ["aaSlick"] },
  "ad-light-chain-shirt":   { addProps: ["aaNimbleArmor"], values: { aaNimbleArmor: 1 } },
  "fimr-armored-coat":      { costGp: 40, addProps: ["aaPocketed", "aaQuickRelease"] },
  "fimr-ssressen-scale":    { costGp: 40, addProps: ["aaSlick", "aaBreathable"] },
  "brigandine":             { costGp: 350, addProps: ["aaReinforcedArmor", "aaPocketed"] },
  "light-spiked":           { costGp: 600, addProps: ["aaSpikedArmor"] },
  "light-carapace":         { costGp: 1800, addProps: ["aaProofed", "aaReinforcedArmor"] },

  // --- Medias ---
  "coin-armor":             { costGp: 90, stealth: false, addProps: ["aaDecorated", "aaHardened"] },
  "lamellar-armor":         { costGp: 180, addProps: ["aaBalanced", "aaQuickRelease"] },
  "mimic-hide":             { costGp: 60, addProps: ["aaClimbingSpikes"] },
  "wooden-cuirass":         { costGp: 45, addProps: ["aaBreathable", "aaComfortable"] },
  "segmented-plate":        { costGp: 350, addProps: ["aaBalanced", "aaReinforcedArmor"] },
  "wooden-slat":            { addProps: ["aaBreathable"] },
  "metal-cuirass":          { addProps: ["aaBolstered", "aaProofed"] },
  "hunters-short-coat":     { costGp: 75, addProps: ["aaCamouflaged", "aaPocketed", "aaBreathable"] },
  "tough-breastplate":      { addProps: ["aaBreathable"] },
  "spiked-half-plate":      { addProps: ["aaJarring"] },
  "fimr-lorica-segmentata": { addProps: ["aaReinforcedArmor", "aaQuickRelease"] },
  "laminar-plate":          { costGp: 950, addProps: ["aaBalanced", "aaChainLinked"] },
  "medium-spiked":          { costGp: 1200, addProps: ["aaSpikedArmor"] },
  "sentinels-skin":         { costGp: 1600 },
  "medium-carapace":        { costGp: 2800, addProps: ["aaProofed", "aaReinforcedArmor"] },

  // --- Pesadas ---
  "bronze-plate-mail":      { costGp: 120, addProps: ["aaBurnished", "aaDecorated"] },
  "blastweave":             { costGp: 300, addProps: ["aaShotproof"] },
  "tough-chain-mail":       { costGp: 150, addProps: ["aaDecorated"] },
  "chitin-plate":           { costGp: 1700, addProps: ["aaFrightening"] },
  "leathered-plate":        { addProps: ["aaHardened"] },
  "ad-bladed-plate":        { addProps: ["aaHardened"] },
  "lamellan-plate":         { addProps: ["aaMuffled", "aaBalanced"] },
  "plated-chainmail":       { addProps: ["aaReinforcedArmor", "aaBalanced"] },
  "heavy-spiked":           { costGp: 2400, addProps: ["aaSpikedArmor"] },
  // Voluminosa y Engorrosa son propiedades de arma: en una armadura la pega es Aparatosa.
  "toh-stonesteel":         { addProps: ["aaCumbersomeArmor"], dropProps: ["aaBulky", "aaCumbersome"] },
  "shellskin":              { costGp: 3800 },
  "heavy-carapace":         { costGp: 4500, addProps: ["aaProofed", "aaRooted", "aaReinforcedArmor"] },

  // --- Escudos y ropa táctica ---
  "sode-shield":            { costGp: 45, addProps: ["aaArrowCatcher"] },
  "rattan-shield":          { costGp: 15, addProps: ["lgt", "aaDeflect"] },
  "round":                  { addProps: ["aaBashing"] },
  "steel-buckler":          { addProps: ["aaDeflect"] },
  "tower":                  { costGp: 180, addProps: ["aaTowerShield", "aaRooted", "aaBlock"] },
  "tower-shield":           { costGp: 110, addProps: ["aaHardened"] },
  "ad-tower-shield":        { costGp: 90 },
  "spiked-shield":          { addProps: ["aaSpikedArmor", "aaBashing"] },
  "pavise":                 { costGp: 90, addProps: ["aaArrowCatcher"] },
  "heater-shield":          { addProps: ["aaDecorated", "aaBlock"] },
  "aspis":                  { costGp: 60, addProps: ["aaBlock"] },
  "bashing-shield":         { costGp: 60, addProps: ["aaBashing", "aaBlock"] },
  "spiked-clothing":        { addProps: ["aaSpikedArmor", "aaFrightening"] },
});

/**
 * Parches puntuales de precios para munición táctica y alquímica (Grim Hollow y Archers Armory).
 */
export const AMMO_REBALANCE_PATCHES = Object.freeze({
  // --- Grim Hollow: munición alquímica de un disparo ---
  "gh-alchemical-arrow":        { costGp: 35 },
  "gh-alchemical-bolt":         { costGp: 35 },
  "gh-alch-arrow-acid":         { costGp: 35 },
  "gh-alch-arrow-fire":         { costGp: 35 },
  "gh-alch-arrow-holy":         { costGp: 35 },
  "gh-alch-arrow-oil":          { costGp: 35 },
  "gh-alch-bolt-acid":          { costGp: 35 },
  "gh-alch-bolt-fire":          { costGp: 35 },
  "gh-alch-bolt-holy":          { costGp: 35 },
  "gh-alch-bolt-oil":           { costGp: 35 },
  "gh-alchemical-sling-bullet": { costGp: 25 },
  "gh-alch-sling-acid":         { costGp: 25 },
  "gh-alch-sling-fire":         { costGp: 25 },
  "gh-alch-sling-holy":         { costGp: 25 },
  "gh-alch-sling-oil":          { costGp: 25 },

  // --- Grim Hollow: munición especializada (paquetes de 5) ---
  "gh-spec-arrows":             { costGp: 55 },
  "gh-spec-bolts":              { costGp: 55 },
  "gh-spec-sling-bullets":      { costGp: 55 },
  "gh-spec-arrow-ap":           { costGp: 55 },
  "gh-spec-arrow-blessed":      { costGp: 55 },
  "gh-spec-arrow-brutal":       { costGp: 55 },
  "gh-spec-arrow-incendiary":   { costGp: 55 },
  "gh-spec-arrow-silvered":     { costGp: 55 },
  "gh-spec-bolt-ap":            { costGp: 55 },
  "gh-spec-bolt-blessed":       { costGp: 55 },
  "gh-spec-bolt-brutal":        { costGp: 55 },
  "gh-spec-bolt-incendiary":    { costGp: 55 },
  "gh-spec-bolt-silvered":      { costGp: 55 },
  "gh-spec-sling-ap":           { costGp: 55 },
  "gh-spec-sling-blessed":      { costGp: 55 },
  "gh-spec-sling-brutal":       { costGp: 55 },
  "gh-spec-sling-incendiary":   { costGp: 55 },
  "gh-spec-sling-silvered":     { costGp: 55 },
  "gh-spec-paper-cartridges":   { costGp: 125 },
  "gh-spec-cart-ap":            { costGp: 125 },
  "gh-spec-cart-blessed":       { costGp: 125 },
  "gh-spec-cart-brutal":        { costGp: 125 },
  "gh-spec-cart-incendiary":    { costGp: 125 },
  "gh-spec-cart-silvered":      { costGp: 125 },

  // --- Archers Armory: explosivos de un solo uso ---
  "explosive-arrows":           { costGp: 25 },
  "explosive-bolts":            { costGp: 25 },
});

/**
 * Devuelve una copia del `entry` con el Rebalance Táctico aplicado (armas, armaduras, escudos y munición).
 * Nunca muta el objeto original de CATALOG.
 */
export function applyTacticalRebalance(entry) {
  if (!entry) return entry;
  const isWeapon = entry.kind === "weapon";
  const isArmor = entry.kind === "armor" || entry.kind === "shield";
  const isAmmo = entry.kind === "ammo";
  if (!isWeapon && !isArmor && !isAmmo) return entry;
  const patch = isWeapon ? REBALANCE_PATCHES[entry.id]
    : isArmor ? ARMOR_REBALANCE_PATCHES[entry.id]
    : AMMO_REBALANCE_PATCHES[entry.id];
  if (!patch) return entry;

  const out = { ...entry };
  if (isWeapon && patch.damage) {
    out.damage = {
      ...(entry.damage ?? {}),
      number: patch.damage.number ?? entry.damage?.number,
      die: patch.damage.die ?? entry.damage?.die,
      types: patch.damage.types ?? entry.damage?.types
    };
  }
  if (isArmor) {
    if (typeof patch.ac === "number") out.ac = patch.ac;
    if ("dexMax" in patch) out.dexMax = patch.dexMax;
    if (typeof patch.str === "number") out.str = patch.str;
    if (typeof patch.stealth === "boolean") out.stealth = patch.stealth;
  }
  if (typeof patch.costGp === "number") {
    out.cost = { value: patch.costGp, denomination: "gp" };
  }
  if (patch.addProps?.length) {
    const nextProps = new Set([...(entry.props ?? [])].filter(k => !patch.dropProps?.includes(k)));
    for (const k of patch.addProps) nextProps.add(k);
    out.props = nextProps;
  }
  if (patch.values) {
    out.values = { ...(entry.values ?? {}), ...patch.values };
  }
  return out;
}
