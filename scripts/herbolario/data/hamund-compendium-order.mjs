/**
 * Orden FIJO de los ids del compendio de hierbas de Hamund (expHamHrb0000001…). No es el orden visible: ese lo marca
 * HAMUND_HERBS y puede cambiar. Aquí solo se AÑADE AL FINAL: si se inserta o se quita algo en medio, cambian los ids
 * de todas las hierbas de detrás y los enlaces del compendio (y los objetos copiados de él) apuntan a otra hierba.
 * Lo vigila tests/herb-compendium-ids.test.mjs (con los ids de la 2.6.4 en tests/fixtures).
 */
export const HAMUND_COMPENDIUM_ORDER = Object.freeze([
  // 2.6.4 (247)
  "nofallLeaves", "iceVine", "coldBrush", "iceMint", "thawBud", "jingleBerries", "icestoneTrunk", "magicMistletoe",
  "icicleMoss", "goldenPine", "glacierBranch", "aurilsHair", "blubberBulb", "yetiBrush", "rimemoss", "ashfreeBirch",
  "frozenFuel", "crystalFruit", "winterlightBloom", "pineconeOfCold", "everfrostRoot", "basilisksAppetiser", "soopaMushroom", "glowmoss",
  "compassRose", "mendersMold", "gargoylesLichen", "titansField", "hamundsHair", "sungi", "creepersFolly", "lolthsThorn",
  "silverRoot", "brighteyeCarrots", "flumphFungi", "buriedMoonlight", "sporecaster", "umbraTongue", "rustfern", "gloomsCloak",
  "stonecapMushrooms", "purpleWormBulb", "marinersFriend", "seaSeeds", "liftwood", "pearvoyance", "parrotPoppy", "breezeNuts",
  "sigilsMark", "abolethStalk", "jellyfishVine", "scholarsBrush", "krakenKelp", "glideWeed", "merrowTrap", "squirtwort",
  "finMoss", "drownersReach", "bubblemelon", "maridsTail", "seaSoap", "sailorsOmen", "barrierCoral", "mirageMelon",
  "nomadsTreasure", "fumbleweed", "yellPepper", "morticiansCactus", "snakeskinRoot", "firemelon", "fireplumeFennel", "fireFlower",
  "stickyFig", "tlincalliThorn", "needlecloudCactus", "hoppingBean", "sandtrapPalm", "voloTree", "clericsCane", "rageroot",
  "interrogatorsBaton", "embergrass", "foolsCharm", "sandrainFlower", "candleRose", "crackerNut", "tailorsGamble", "deadwood",
  "fabricLeaf", "knockWood", "treantSeed", "keepsakeDaisy", "goldenTruffle", "sharpeyeTwig", "dryadsSecret", "soldiersDuty",
  "elvenLeaf", "sylvanBandage", "nightflameSeed", "toadSkinShrub", "speedApple", "mordenkainensMint", "peacekeepersLily", "feysFear",
  "steelwoodSap", "shunflower", "musicalFruit", "soapGrass", "birdSeed", "courtersPerfume", "shepherdsSoap", "spectrumRose",
  "blightedPollen", "crackleBark", "wizardsFriend", "heartstopperWeed", "numbingBush", "boomMaize", "brambleRice", "trackersLeaf",
  "stencblossom", "whisperPuff", "touchGrass", "grounderSeed", "twiceBlessedClover", "peonyOfPower", "fiendsChili", "killerTomato",
  "dwarfsBane", "repellentLemon", "sentryBush", "aloyleaf", "heavensChance", "rushChili", "echoWood", "platinumStar",
  "basiliskTongue", "vampiresFang", "mountainHeartGinseng", "giantsSilk", "fiendsgateWisteria", "everwortRoot", "ironleafThicket", "oraclesLeaf",
  "rumbleCotton", "kiRinsBounty", "shiftersJasmine", "odourBegonia", "huntersMud", "sillypad", "fanana", "chefsTrick",
  "trollsSnot", "mudBane", "lotusOfTheRavenQueen", "corpseHands", "maidenMoss", "lucidityLavender", "bansheeVine", "fairybedReed",
  "sorkRoot", "hagsHair", "lichLichen", "gluebell", "prepyrus", "graveRoot", "ghostLeaf", "naturesCurse",
  "silverleaf", "specterflower", "bloodrootRealms", "grimFlowers", "gravefist", "darkberry", "twilightBirch", "darmanzarStalk",
  "corpsebomb", "fleshwort", "spiritMoss", "crimsonLadies", "rubyBlushrose", "weepingTrees", "mallowTea", "fairyBells",
  "bloodstaunch", "dathlilPetals", "devaTears", "goldenweb", "redrootPaste", "allathorneTea", "calithilWine", "stonewortPaste",
  "spellbane", "aadarna", "guklullaPaste", "blackrootPoison", "dragonSand", "jalapPoultice", "fangLeafedPine", "darkMirrorweed",
  "coarseSplintervine", "clericsFreshgrass", "wareratWeed", "widowSpruce", "dudikova", "zarovichGrass", "wolftail", "underbridgeCrista",
  "heatberryBush", "mageTea", "sunkenMaple", "roeyenWort", "witchButton", "vayaGrass", "barovulas", "daylightEmpathus",
  "dragonsBreathBarovia", "gravelsCompanion", "vespertilioAmare", "apparativeBlossom", "blisteringMistwhip", "faeRingMushroom", "bonebriarBush", "foolsMoss",
  "klob", "maidensTears", "screamvine", "shadowgrass", "sunblotterThicket", "woodcress", "fangleafWeed", "tinderpetals",
  "candlegrass", "ghostOrchid", "grubbon", "wolfsbaneBg", "aivless", "ammaronna", "barovianHeartwood", "blackthistleVines",
  "burnblister", "daydreamerPeony", "janusTree", "morcantBurl", "bluemoon", "blushingDamsels", "eabrenkya",
  // 2.6.5–2.7.4
  "polypad", "pfr_azureLeaves", "pfr_butterspiceWeed", "pfr_blackcornWhiskey", "pfr_angelWine", "pfr_helmthornWine", "pfr_sunberryWine", "pfr_bloodspinePoison",
  "pfr_calacazaPoison", "pfr_chokingCinderFungus", "pfr_devilsCrownOil", "pfr_dragonsBreathPoison", "pfr_firethornPoison", "pfr_greenSleepingDust", "pfr_itchingPowder", "pfr_maragaPoison",
  "pfr_roseOfForgetfulness", "pfr_scarletHeartMushroom", "pfr_serpentSweatPoison", "pfr_spellslayerWine", "pfr_tormentToadstool", "pfr_violetSlime"
]);
