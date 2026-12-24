/**
 * Icono de cada arma de fuego. El núcleo de Foundry solo trae un trabuco y una pistola, así que el módulo lleva los suyos
 * (dibujo propio: `tools/icons/guns.py` → `assets/guns/`).
 */
import { MODULE_ID } from "../constants.mjs";

const USED = Object.freeze({
  "pistola-chispa": "blackpowder-pistol aa-flintlock-pistol flintlock-pistol fb-flintlock-pistol fimr-flintlock-pistol toh-pistol gc-pistol ll-signal-gun",
  "pistola-duelo": "gond-dueling-pistol gc-fancy-firearm gc-seers-pistol gc-songfire fimr-althares-gift",
  "pistola-caballeria": "cavalry-pistol gc-howdah-pistol aa-break-action-pistol gc-wellspring-cannon",
  "pistola-corta": "gh-blackpowder-pistol gc-flintlock-pistol",
  "pistola-mecha": "fb-matchlock-pistol",
  "pistola-hacha": "gond-axe-pistol",
  "pistola-trabuco": "gh-hand-blunderbuss gh-dragon-pistol aa-dragoon ll-scatter-pistol",
  "pistola-palanca": "gond-lever-pistol harmonica-pistol gc-harmonica-gun ll-messenger-pistol",
  "pistola-cargador": "aa-repeater-pistol aa-automatic-pistol ll-rapid-pistol",
  "pistola-bayoneta": "aa-pistolblade",
  "canon-de-mano": "aa-hand-cannon gyro-pistol ll-hand-cannon ll-arclight-gun",
  "derringer": "fb-derringer",
  "pistola-bolsillo": "gc-pocket-pistol palm-pistol ll-coat-pistol",
  "pimentero": "aa-pepperbox gc-pepperbox four-barrelled-pistol duckfoot-pistol hydra-pistol",
  "guantelete-polvora": "gond-gauntlet-gun",
  "pistola-arponera": "gond-harpoon-pistol",
  "revolver": "aa-revolver ll-hammershot gc-cowboys-sidearm",
  "revolver-ligero": "fb-revolver gond-double-action-revolver",
  "revolver-duelista": "gc-revolver",
  "revolver-marina": "gond-navy-revolver",
  "revolver-corto": "gond-snub-revolver",
  "revolver-largo": "gond-long-revolver",
  "revolver-pesado": "gond-giantslayer-revolver chain-revolver gc-reapers-hand gc-smoking-gun",
  "revolver-metralla": "gond-grapeshot-revolver",
  "revolver-nudillera": "gond-knuckle-revolver",
  "revolver-sable": "gond-saber-revolver",
  "mosquete": "blackpowder-rifle aa-musket gc-musket toh-musket wheel-lock-musket fb-flintlock-rifle fimr-flintlock-rifle",
  "mosquete-bayoneta": "flintlock-musket fb-flintlock-spear-rifle",
  "arcabuz": "arquebus aa-arquebus gc-arquebus toh-dwarven-arquebus matchlock-musket fb-matchlock-rifle",
  "jezail": "gond-jezail",
  "carabina-chispa": "carbine rifled-musket gh-blackpowder-rifle musketoon",
  "rifle": "gc-hunting-rifle aa-break-action-rifle ll-hunters-rifle ll-dart-rifle gc-fiercebane-rifle gond-swivel-rifle",
  "rifle-palanca": "aa-lever-action-rifle gc-lever-action-rifle fb-lever-rifle aa-repeating-rifle blackpowder-repeater-rifle ll-repeating-carbine crank-rifle",
  "carabina": "gond-expedition-carbine aa-carbine aa-repeating-carbine ll-light-carbine ll-mariners-carbine percussion-revolver",
  "carabina-recortada": "gond-sawed-carbine",
  "rifle-cerrojo": "aa-bolt-action-rifle fb-bolt-rifle ll-combat-rifle",
  "rifle-mira": "gc-sniper-rifle gc-sniper-rifle-revolver aa-heavy-bolt-action-rifle fb-bolt-sniper ll-overcharge-rifle gc-travellers-rifle",
  "rifle-doble": "gc-double-hunting-rifle gond-dinosaur-rifle nock-rifle aa-nock-gun",
  "rifle-cargador": "aa-automatic-rifle aa-burst-rifle aa-rifleblade burst-rifle ll-tempest",
  "rifle-pesado": "aa-anti-material-rifle gond-wall-gun",
  "rifle-aire": "gond-air-rifle",
  "arponero": "harpoon-rifle",
  "escopeta": "aa-shotgun aa-double-barrel-shotgun gc-shotgun fb-double-shotgun ll-scattergun hydra-shotgun gc-winters-breath",
  "escopeta-corredera": "aa-pump-action-shotgun aa-lever-action-shotgun fb-lever-shotgun gond-storm-shotgun ll-shotbolt",
  "escopeta-recortada": "fb-sawed-off-shotgun sawed-off-shotgun",
  "escopeta-tambor": "aa-drum-fed-shotgun turret-rifle toh-dwarven-revolving-musket gond-clockwork-spitter ll-war-drummer",
  "trabuco": "blunderbuss aa-blunderbuss gc-scattergun toh-blunderbuss gh-blunderbuss gh-dragon-rifle",
  "trabuco-hierro": "fb-matchlock-blunderbuss fb-flintlock-blunderbuss fb-dwarven-blunderbuss",
  "canon-hombro": "aa-shoulder-cannon cannon fb-handcannon fb-ship-cannon grenade-launcher ll-blockbuster ll-demolisher ll-thunder-cannon",
  "ametralladora": "gc-gatling-gun fb-crank-gun ll-cyclone",
  "chatarra-goblin": "goblin-firestick gond-tooth-spitter",
  "culebrina": "gond-hand-gonne",
  "viejo-confiable": "gond-old-reliable",
  "palabra-de-gond": "gond-last-word",
  "requiem-mezro": "gond-mezro-requiem",
  "dona-paciencia": "gond-lady-patience",
  "gemela-nyanzaru": "gond-nyanzaru-twins",
  "lengua-dendar": "gond-dendars-tongue",
  "corazon-picos": "gond-flame-peak"
});
const icon = (name) => `modules/${MODULE_ID}/assets/guns/${name}.webp`;
/** Las de Faz Bindlestick que se montan por piezas en la armería: `fb-custom-<clase>-<mecanismo>`. */
const CUSTOM = {
  pistol: { matchlock: "pistola-mecha", flintlock: "pistola-chispa", breakAction: "derringer", boltAction: "pistola-cargador", leverAction: "pistola-palanca", cylinderAction: "revolver-ligero" },
  rifle: { matchlock: "arcabuz", flintlock: "mosquete", breakAction: "rifle", boltAction: "rifle-cerrojo", leverAction: "rifle-palanca", cylinderAction: "carabina" },
  blunderbuss: { matchlock: "trabuco-hierro", flintlock: "trabuco", breakAction: "escopeta", boltAction: "escopeta-corredera", leverAction: "escopeta-corredera", cylinderAction: "escopeta-tambor" },
  handCannon: { matchlock: "canon-hombro" }, crankGun: { cylinderAction: "ametralladora" }
};
export const GUN_ICONS = Object.freeze({
  ...Object.fromEntries(Object.entries(USED).flatMap(([name, ids]) => ids.split(" ").map(id => [id, icon(name)]))),
  ...Object.fromEntries(Object.entries(CUSTOM).flatMap(([cls, mechs]) => Object.entries(mechs).map(([mech, name]) => [`fb-custom-${cls}-${mech}`, icon(name)])))
});
