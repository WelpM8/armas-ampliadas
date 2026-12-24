/** Familias del catálogo de compra: en qué apartado sale cada arma dentro de su categoría. */
export const MELEE = [
  ["dagas", "Dagas y cuchillos", "Daggers & knives"],
  ["espadas", "Espadas y sables", "Swords & sabers"],
  ["hachas", "Hachas", "Axes"],
  ["mazas", "Mazas, clavas y martillos", "Maces, clubs & hammers"],
  ["bastones", "Bastones", "Staves"],
  ["lanzas", "Lanzas y tridentes", "Spears & tridents"],
  ["astas", "Armas de asta", "Polearms"],
  ["hoces", "Hoces, guadañas y picos", "Sickles, scythes & picks"],
  ["cadenas", "Mayales, cadenas y látigos", "Flails, chains & whips"],
  ["punos", "Puños, garras y guanteletes", "Fist weapons, claws & gauntlets"],
  ["raras", "Abanicos, aros y otras rarezas", "Fans, rings & oddities"]
];
export const RANGED = [
  ["arcos", "Arcos", "Bows"],
  ["ballestas", "Ballestas", "Crossbows"],
  ["arrojadizas", "Armas arrojadizas", "Thrown weapons"],
  ["lanzadores", "Hondas, cerbatanas y lanzadores", "Slings, blowguns & launchers"],
  ["redes", "Redes, boleadoras y garfios", "Nets, bolas & grapnels"],
  ["pistolas", "Pistolas y revólveres", "Pistols & revolvers"],
  ["fusiles", "Fusiles, rifles y carabinas", "Muskets, rifles & carbines"],
  ["escopetas", "Escopetas y trabucos", "Shotguns & blunderbusses"],
  ["pesadas", "Cañones, fuelles y explosivos", "Cannons, bellows & explosives"]
];
export const FIREARMS = new Set(["pistolas", "fusiles", "escopetas", "pesadas"]);

const BY_ID = {
  dagas: "shiv cleaver bone-knife stone-knife yoroi-toshi goblins-grin-dagger goblin-gouger parrying-dagger hidden-blade gh-parrying-dagger tanto double-dagger spring-blade butterfly-knives toh-wrist-knife toh-joining-dirks kpinga gc-bayonet siangkam jitte sai emei-piercers hidden-knife",
  espadas: "katana wakizashi ninjato dao double-dao double-jiang jian khopesh fimr-khopesh toh-khopesh falcata falchion gladius fimr-gladius kodachi tulwar changdao nodachi nagamaki uchigatana sapara shikomizue kopis flamberge-bastard-sword darn-den tetsu-to bokken zweihander claymore gh-claymore machete parang canesword silver-messer steel-langmesser silver-katzbalger silver-long-sabre estoc rapier gh-elite-rapier cutlass fimr-cutlass scimitar heavy-scimitar double-bladed-scimitar saber gh-sabre spellsaber khanda urumi- toh-shashka toh-shotel toh-elven-dueling-blade fangblade scuttleblade bristleback-blade ring-blade gh-double-blade full-blade shuang-gou pata bagua-broadsword serrated-katana hook-swords chainsword",
  hachas: "orc-cleaver hatchet woodsmans-axe toh-climbing-adze masakari-axe fan-axe longaxe- huitzauhqui- buzz-axe",
  mazas: "mace club greatclub maul warclub pernach macuahuitl cudgel knobbed-club truncheon sap mallet baton zapper jitte- goblins-grasper kanabo akanabo tonfa side-handle-baton gh-side-handle-baton gh-returning-club melon-hammers wolf-teeth-club- frying-pan huitzauhqui godendag morningstar walking-stick kiseru anchor gh-wrath-maul squeakhammer ballistic-hammer shovel thrro-pillow big-rock taiaha hanbo riding-hammer- polehammer-",
  bastones: "quarterstaff splitstaff steel-capped-staff dragon-pole three-section-staff bo-staff jo-stick dragon-long-pole monks-staff gh-sheathed-staff toh-barge-pole lajatang swordstaff bladestaff",
  lanzas: "javelin trident pike awl-pike lance harpoon longspear shortspear yari sang-kauw shakujo-yari ikwa light-horse-lance gh-knightly-lance fishermans-fork uchi-ne pitchfork drakkar spetum- toh-axespear tepoztopilli goblins-grasp uchi- dwarven-urgosh hooked-spear hunting-spear boar-spear gh-double-spear double-headed-spear",
  astas: "glaive elven-glaive halberd bardiche guandao longaxe naginata polehammer ranseur brandistock partisan poleax bec-de-corbin spetum billhook ge-halberd ji-halberd qinglong-ji fangtian-ji podao ngao yue-ya-chen woldo kumade sode-garami wolf-teeth-club man-catcher fimr-man-catcher gh-catchpole gh-guardian-poleaxe gh-military-fork gh-polearm berdysh ravens-beak gythka toh-stone-rake fang-goad hoe",
  hoces: "sickle kama scythe greatscythe warscythe fimr-war-scythe reapers-scythe harvest-scythe jagged-scythe battle-scythe war-pick toh-light-pick toh-pneumatic-war-pick gh-cavalry-pick kusarigama chain-sickle toh-climbing-adze",
  cadenas: "flail heavy-flail quadflail whip whipblade chain-club meteor-hammer scourge cat-o-nine-tails urumi manawhip spiked-chain fimr-spiked-chain ball-and-chain weighted-chain chigiriki manriki-gusari kau-sin-ke kyogetsu-shogi kawanaga dire-flail nine-section-whip rope-dart hook-chain garrote yoyo nunchaku throttlewhip goblin-bone toh-chain-hook toh-bladed-scarf toh-whipsaw toh-wormsilk-whip gh-cavalry-flail gh-fighting-chain gh-fighting-chain-2h gh-fighting-chain-hook gh-fighting-chain-sickle",
  punos: "brass-knuckles cestus spiked-caestus knuckle-duster bladed-knuckle-duster spiked-knuckle-duster hand-wraps padded-gloves leather-gauntlets steel-gauntlets clawed-gauntlet spiked-gauntlet weighted-gauntlet bladed-gauntlet punching-dagger punching-daggers gh-punching-dagger katar tekko tekko-kagi nekode claw-bracer fighting-claws bagh-nakh wristblade iron-claw battlefist warjaw magefist buzz-cutter toh-granite-fist fimr-cestus-myrmex fimr-cestus-sphairai fimr-tail-bracer",
  raras: "large-shuriken steel-fan gunsen bladed-fan madu lantern-shield toh-club-shield chakram serrated-chakram toh-chakram gh-chakram sun-moon-rings sun-moon-spear-swords wind-and-fire-wheels deer-horns deer-antler-blade bladed-wheel chopsticks-weapon net-blade gh-gladiator-net",
  // a distancia
  arcos: "shortbow longbow composite-bow greatbow bowblade guarded-shortbow scoped-longbow hunting-bow horn-bow warbow heavy-draw-bow wrist-bow daikyu hankyu pellet-bow goblin-tooth-bow gh-composite-longbow gh-composite-shortbow",
  arrojadizas: "dart throwing-knife throwing-star card house-card joker-card boomerang throwing-spike throwing-ring sneaks-shiv kunai heavy-javelin pilum heavy-throwing-axe boarding-spear shuriken hira-shuriken chakcha sleeve-darts returning-chakram rope-harpoon gobblerang big-rock",
  lanzadores: "sling slingshot staff-sling goblins-gambit blowgun fukiya dart-blowpipe atlatl dart-gun dart-caster spring-loaded-javelin-thrower toh-hand-trebuchet gh-repeater-needler gh-repeater-slinger pop-gun stunner",
  redes: "net grappling-hook hookshot extraction-claw bolas toh-bolas toh-wormsilk-net net-launcher ratcatchers-net sticky-bomb",
  fusiles: "gond-hand-gonne gond-jezail gond-clockwork-spitter gond-wall-gun gc-sniper-rifle-revolver harpoon-rifle matchlock-musket wheel-lock-musket flintlock-musket arquebus gc-arquebus aa-arquebus toh-dwarven-arquebus musketoon carbine rifled-musket ll-tempest gc-gatling-gun- cane-gun ll-cyclone-",
  escopetas: "blunderbuss gh-blunderbuss gh-hand-blunderbuss aa-dragoon ll-scattergun ll-blockbuster ll-shotbolt ll-war-drummer gc-scattergun goblin-firestick ll-scatter-pistol gh-dragon-rifle- toh-blunderbuss",
  pistolas: "gond-gauntlet-gun gond-tooth-spitter aa-pepperbox gc-pepperbox aa-hand-cannon ll-hand-cannon ll-hammershot ll-signal-gun ll-arclight-gun fb-derringer aa-pistolblade gc-harmonica-gun chain-revolver gh-dragon-pistol",
  pesadas: "cannon hand-ballista- blackpowder-grenade flame-bellows frost-bellows storm-bellows gh-flame-bellows flame-thrower grenade-launcher dwarven-drakegun aa-shoulder-cannon ll-demolisher ll-jet-blaster ll-dragon-maw ll-thunder-cannon ll-cyclone fb-handcannon fb-ship-cannon gc-gatling-gun gh-dragon-rifle",
  ballestas: "hand-ballista wristbow chu-ko-nu cackling-cracklebow ll-recurve-bolter arbalest gh-arbalest"
};
const INDEX = new Map(Object.entries(BY_ID).flatMap(([f, ids]) => ids.split(" ").filter(id => id && !id.endsWith("-")).map(id => [id, f])));
const RULES_M = [[/sword|saber|sabre/i, "espadas"], [/dagger|knife/i, "dagas"], [/axe\b/i, "hachas"], [/hammer|mace|maul/i, "mazas"], [/staff/i, "bastones"], [/spear/i, "lanzas"]];
const RULES_R = [[/crossbow/i, "ballestas"], [/shotgun|blunderbuss/i, "escopetas"], [/pistol|revolver/i, "pistolas"], [/rifle|musket|carbine|nock/i, "fusiles"]];
/** Familia de un arma del catálogo; null si no encaja en ninguna (la prueba de la herramienta lo impide). */
export function familyOf(e) {
  const own = INDEX.get(e.id);
  if (own) return own;
  return (e.category.endsWith("M") ? RULES_M : RULES_R).find(([re]) => re.test(e.en))?.[1] ?? null;
}
