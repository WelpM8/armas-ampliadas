/**
 * Fallo de las armas de fuego: el número de cada una y la tabla de averías.
 *
 * Todas fallan (1 si no salen aquí). Cuanto más tosca o más balas escupe por turno, peor: 2 las de avancarga, mecha y chispa;
 * 3 las automáticas, los cañones y los inventos. Cada fallo sube el número en 1 hasta `MISFIRE_CAP`, y se limpia descansando.
 */
export const MISFIRE_CAP = 5;

const list = (s) => s.trim().split(/\s+/);
const THREE = new Set(list(`
  hydra-pistol hydra-shotgun harmonica-pistol chain-revolver gyro-pistol nock-rifle grenade-launcher flame-thrower cannon dwarven-drakegun
  goblin-firestick burst-rifle aa-automatic-pistol aa-automatic-rifle aa-burst-rifle aa-drum-fed-shotgun aa-anti-material-rifle aa-shoulder-cannon aa-nock-gun
  ll-cyclone ll-dragon-maw ll-thunder-cannon ll-war-drummer ll-tempest gc-gatling-gun fb-crank-gun fb-handcannon fb-ship-cannon
  gond-tooth-spitter gond-hand-gonne gond-clockwork-spitter gond-wall-gun`));
/** De un libro sin reglas de fuego propias: hay que nombrarlas. */
const ONE = new Set(["fimr-althares-gift"]);
const TWO = new Set(list(`
  blackpowder-pistol blackpowder-repeater-rifle blackpowder-rifle blunderbuss arquebus four-barrelled-pistol carbine rifled-musket musketoon flintlock-pistol
  harpoon-rifle crank-rifle percussion-revolver turret-rifle cane-gun palm-pistol sawed-off-shotgun matchlock-musket flintlock-musket duckfoot-pistol cavalry-pistol
  fimr-flintlock-pistol fimr-flintlock-rifle aa-flintlock-pistol aa-dragoon aa-musket aa-blunderbuss aa-arquebus aa-carbine aa-break-action-pistol aa-break-action-rifle
  aa-pepperbox aa-revolver aa-hand-cannon aa-repeater-pistol aa-pistolblade aa-rifleblade aa-double-barrel-shotgun aa-lever-action-shotgun
  ll-demolisher ll-blockbuster ll-combat-rifle ll-overcharge-rifle ll-shotbolt ll-hand-cannon ll-rapid-pistol
  gc-arquebus gc-flintlock-pistol gc-musket gc-pocket-pistol gc-scattergun gc-pepperbox gc-harmonica-gun gc-howdah-pistol gc-double-hunting-rifle
  fb-matchlock-pistol fb-matchlock-rifle fb-matchlock-blunderbuss fb-flintlock-pistol fb-flintlock-rifle fb-flintlock-spear-rifle fb-flintlock-blunderbuss
  fb-flintlock-fire-rifle fb-dwarven-blunderbuss
  gh-blackpowder-pistol gh-blackpowder-rifle gh-blunderbuss gh-hand-blunderbuss gh-dragon-pistol gh-dragon-rifle
  toh-pistol toh-blunderbuss toh-musket toh-dwarven-arquebus toh-dwarven-revolving-musket
  gond-giantslayer-revolver gond-grapeshot-revolver gond-knuckle-revolver gond-saber-revolver gond-axe-pistol gond-lever-pistol gond-harpoon-pistol gond-gauntlet-gun
  gond-jezail gond-sawed-carbine gond-swivel-rifle gond-storm-shotgun gond-dinosaur-rifle`));
/** La que no falla nunca: es su gracia. */
export const NEVER_MISFIRES = new Set(["gond-old-reliable"]);

const FIREARM_AMMO = /^(firearmBullet|metalShot|rifleRound|shotgunShell|cannonball)$/;
const GUN_BOOKS = new Set(["lockedLoaded", "gunpowderCodex", "fazBindlestick", "gond", "arcaneArtillery"]);
/** ¿Es un arma de fuego que falla? (Las granadas y los arcos del mismo libro, no.) */
const misfires = (e) => e?.kind === "weapon" && !NEVER_MISFIRES.has(e.id) && !e.props.has("thr") && /R$/.test(e.category ?? "")
  && (THREE.has(e.id) || TWO.has(e.id) || ONE.has(e.id) || e.props.has("aaMisfire") || e.props.has("aaBlackpowder") || e.props.has("aaLLReload") || FIREARM_AMMO.test(e.ammo ?? "")
    || (GUN_BOOKS.has(e.book) && e.props.has("amm")));

export const misfireNumber = (id) => THREE.has(id) ? 3 : TWO.has(id) ? 2 : 1;
/** La entrada del catálogo con su número de fallo. */
export const withMisfire = (e) => misfires(e) ? { ...e, props: new Set([...e.props, "aaMisfire"]), values: { ...e.values, aaMisfire: String(misfireNumber(e.id)) } } : e;

/**
 * Averías, de menor a mayor: 1d12 + lo que haya subido ya el número de fallo (12 o más, revienta).
 * - `jams`: no dispara hasta repararla. `stays`: sigue disparando, pero con el fallo encima hasta repararla.
 * - `save`: salvación de quien dispara (CD 10 + fallo) y estado si no la supera.
 */
export const FAULTS = Object.freeze([
  { key: "spark", icon: "fa-solid fa-wind" },
  { key: "jam", icon: "fa-solid fa-ban", jams: true },
  { key: "feed", icon: "fa-solid fa-grip-lines-vertical", jams: true },
  { key: "sights", icon: "fa-solid fa-crosshairs", stays: true },
  { key: "barrel", icon: "fa-solid fa-smog", stays: true },
  { key: "slip", icon: "fa-solid fa-hand" },
  { key: "kick", icon: "fa-solid fa-person-falling", save: { ability: "str", status: "prone" } },
  { key: "bang", icon: "fa-solid fa-ear-deaf", save: { ability: "con", status: "deafened", rounds: 10 } },
  { key: "flash", icon: "fa-solid fa-eye-slash", jams: true, save: { ability: "con", status: "blinded", rounds: 1 } },
  { key: "burn", icon: "fa-solid fa-hand-holding-droplet", jams: true, damage: "1d6" },
  { key: "stray", icon: "fa-solid fa-person-rays" },
  { key: "burst", icon: "fa-solid fa-explosion", jams: true, save: { ability: "dex" } }
]);
export const FAULT = Object.freeze(Object.fromEntries(FAULTS.map((f, i) => [f.key, { ...f, n: i + 1 }])));
/** Puntos que suman a la tirada de avería las que se construyen con prisas. */
export const ROUGH = Object.freeze({ "goblin-firestick": 3, "gond-tooth-spitter": 2, "gond-hand-gonne": 2, "chain-revolver": 1 });
