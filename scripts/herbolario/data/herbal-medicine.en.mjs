/**
 * English texts for herbal-medicine (same ids). Written in the module's own words from its Spanish text, with the
 * official SRD 5.1 rules vocabulary (docs/glosario-srd.md). Missing entries fall back to Spanish.
 */
export const HERBAL_MEDICINE_EN = {
  hmAllnight: {
    summary: "Ignore the effects of exhaustion for 8 hours; disadvantage on ability checks; +1 exhaustion when it ends.",
    lore: "This treated wafer dissolves into a chalky paste under the tongue and gives a jolt of restless energy.",
    effect: "It takes 1 minute to take effect; for the next 8 hours you ignore all the effects of exhaustion, but you have disadvantage on all ability checks. When the effect ends, you gain 1 level of exhaustion."
  },
  hmAmbrosia: {
    ingredient: "1 flask of holy water (25 gp)",
    summary: "1 hour: resistance to necrotic damage, halves ability score reductions and advantage against death effects.",
    lore: "A celestial elixir distilled from holy water and consecrated herbs.",
    effect: "As an action, you drink the flask. For 1 hour you have resistance to necrotic damage, any reduction to your ability scores is halved, and you have advantage on saving throws against death effects. It affects fiends and undead like holy water."
  },
  hmAntidoteKit: {
    summary: "10 uses. Action: a Wisdom (Medicine) check against the poison's DC to end the poisoned condition.",
    lore: "A small box of remedies, purgatives and treatments against many poisons and routes of exposure.",
    effect: "As an action, you expend 1 use to make a Wisdom (Medicine) check with a DC equal to the DC of the poison affecting a creature. On a success, the poisoned condition ends."
  },
  hmAntiplague: {
    summary: "1 hour: advantage on saving throws against disease (no effect on undead or constructs).",
    lore: "A milky, foul-tasting tonic made from cleansing herbs.",
    effect: "Whoever drinks this vial has advantage on saving throws against disease for 1 hour. It grants no benefit to undead or constructs."
  },
  hmBarbarianChew: {
    ingredient: "Leaves of crimson gallroot (hot desert or grassland)",
    summary: "5 portions. Action: you enter a rage for 1 minute (advantage on Strength and +2 melee damage).",
    lore: "A mix of lime, crimson gallroot leaves and animal blood that stains the teeth red and kindles the fighting spirit.",
    effect: "As an action, you chew 1 portion to enter a rage for 1 minute. If you have the Rage feature, you gain its benefits without expending a daily use; if not, you have advantage on Strength checks and saving throws and +2 to melee damage with Strength (you can't cast spells or concentrate)."
  },
  hmBeastScent: {
    ingredient: "Animal scent glands",
    summary: "1 hour: advantage on Animal Handling; disadvantage to track your original scent (+10 if they follow the scent itself).",
    lore: "A blend of gland extracts and fragrant herbs that works as both a lure and scent camouflage.",
    effect: "As an action, you apply it to a Medium or smaller creature (the amount doubles for each larger size). It grants advantage on Wisdom (Animal Handling) checks and imposes disadvantage on attempts to track you by your original scent for 1 hour."
  },
  hmBlackAmaranth: {
    ingredient: "Black amaranth (forest or grassland)",
    summary: "1 hour applying it to a corpse: prevents decay and rising as undead (Medicine/5 days).",
    lore: "Black amaranth grows beside ancient graves; its flowers and stalks are carefully ground into a thick paste.",
    effect: "1 dose is enough for a Tiny corpse (×4 per size category: 16 for Medium). After 1 hour of application, make a Wisdom (Medicine) check: it protects against decay and against becoming undead for a number of days equal to the result/5 (minimum 1), pausing the time limit for raising the dead."
  },
  hmBloodblock: {
    summary: "Advantage on Medicine to stabilize (0 hit points) or treat bleeding; on a success, the creature regains 1 hit point.",
    lore: "A thick, pinkish substance that seals bleeding instantly.",
    effect: "When you make a Wisdom (Medicine) check to stabilize a creature at 0 hit points or treat a bleeding wound, you expend a dose to have advantage. If you succeed, the creature regains 1 hit point."
  },
  hmClearEar: {
    summary: "After 2 hours, lasts 6 hours: advantage on Intelligence checks and Perception; disadvantage on Charisma checks.",
    lore: "A green gel poured into the ear that sharpens memory and the senses at the cost of irritability.",
    effect: "It takes 2 hours to take effect. For 6 hours, the creature has advantage on all Intelligence checks and Wisdom (Perception) checks, but disadvantage on all Charisma checks."
  },
  hmDragonRose: {
    ingredient: "Dragon rose flowers (forest or mountain)",
    summary: "Action: coat a melee weapon; it counts as magical for 1 hour.",
    lore: "A thorny rose whose hardened petals are steeped in its own sap.",
    effect: "As an action, you crush the prepared petals and smear them on a melee weapon. For 1 hour, the weapon counts as magical for overcoming resistance and immunity to nonmagical attacks and damage."
  },
  hmDreamersStar: {
    ingredient: "Dreamer's star leaves (forest or grassland)",
    summary: "Serves 6. Lets you gain another long rest before 24 hours have passed.",
    lore: "Its cured orange petals make a fragrant tea that brings deep, restorative sleep.",
    effect: "A tea bag serves 6 creatures. Taken before sleeping, it lets them benefit from a long rest even if they already finished another in the last 24 hours."
  },
  hmFlayleaf: {
    ingredient: "Flayleaf (warm forest or grassland)",
    summary: "10 uses. 1 hour: advantage against charmed/frightened, disadvantage on other Wisdom rolls; DC 11 Constitution or addiction; +1 exhaustion when it ends.",
    lore: "Narrow, rust-colored leaves whose mildly hallucinogenic smoke acts as a powerful sedative.",
    effect: "Lasts 1 hour: advantage on saving throws against being charmed or frightened, but disadvantage on other Wisdom saving throws and checks; when it ends you gain 1 level of exhaustion. DC 11 Constitution saving throw or you become addicted (your hit point maximum drops by your maximum number of Hit Dice until cured with a DC 11 Constitution saving throw at the end of a long rest)."
  },
  hmGarlic: {
    summary: "Vampires have disadvantage on ability checks in areas filled with its smell.",
    lore: "Pungent white cloves used in cooking, medicine and purification rites.",
    effect: "A vampire has disadvantage on its ability checks while it is in an area filled with the smell of garlic."
  },
  hmHealyMyrrh: {
    ingredient: "Sap of the Commiphora myrrha tree (hot desert)",
    summary: "Burns for 8 hours (8000 cubic feet): during a long rest in the smoke, you regain all your spent Hit Dice.",
    lore: "A powerful aromatic resin whose burning fills the camp with lingering balsamic smoke.",
    effect: "It burns for 8 hours, filling 8000 cubic feet. Any creature that finishes a long rest inside the smoke regains all its spent Hit Dice instead of half."
  },
  hmHobgoblinDraught: {
    ingredient: "Skunk cabbage stalks (temperate swamp)",
    summary: "Ignore exhaustion and immune to frightened (10 minutes for goblinoids / 1 minute for others after DC 15 Constitution); then risk of poisoning.",
    lore: "A foul herbal brew of raw alcohol, crushed grubs and medicinal mushrooms.",
    effect: "No effect on creatures immune to being poisoned. A goblinoid ignores exhaustion and is immune to being frightened for 10 minutes (then DC 15 Constitution or poisoned for 1 hour). Others must succeed on a DC 15 Constitution saving throw or be poisoned for 1 hour; on a success, they gain the benefit for 1 minute and are then poisoned for 10 minutes."
  },
  hmHoundsBlood: {
    ingredient: "Milkvetch (temperate grassland)",
    summary: "10 uses. Action: 1 hour of advantage on Perception by smell (gnomes see scent trails for 5 minutes).",
    lore: "A thick red herbal paste applied under the nose to sharpen the sense of smell to the extreme.",
    effect: "For 1 hour you have advantage on Wisdom (Perception) checks that rely on smell. In gnomes, it also lets them see smells as colored trails and track by scent for 5 minutes."
  },
  hmIncense: {
    summary: "10 sticks. Each stick burns for 1 hour in ceremonies or meditation.",
    lore: "Aromatic resin soaked in fragrant oils and shaped into sticks.",
    effect: "Each stick of incense burns steadily for 1 hour."
  },
  hmLeechwort: {
    ingredient: "Leechwort bark (warm forest or swamp)",
    summary: "30 minutes with an herbalism kit: fully refills an empty healer's kit.",
    lore: "Mottled red-and-gray bark, dried and ground into a powder much prized by healers.",
    effect: "With 30 minutes of work using an herbalism kit, 1 pound of leechwort bark fully refills a used-up healer's kit."
  },
  hmCamouflageLichen: {
    ingredient: "Camouflage lichen spores (warm forest or underground)",
    summary: "On stony or earthy skin: advantage on Stealth in surroundings matching the lichen's color for 3 days.",
    lore: "A strain of moss and lichen bred by firbolg herbalists to grow on earth elementals.",
    effect: "It is applied in 1 minute to stony or earthy skin and sprouts at dawn. For 3 days it grants advantage on Dexterity (Stealth) checks in surroundings that match its color."
  },
  hmMellowroot: {
    ingredient: "Fresh mellowroot (forest or grassland)",
    summary: "1 hour: advantage against frightened; DC 15 Wisdom to be able to leave the reach of a visible enemy.",
    lore: "An orange paste that goblin bosses give their warriors before reckless raids.",
    effect: "For 1 hour you have advantage on saving throws against being frightened, but each time you try to leave the reach of a hostile creature you can see, you must succeed on a DC 15 Wisdom saving throw or you can't move away."
  },
  hmNightsage: {
    ingredient: "Fresh nightsage leaves (jungle) + 1 flask of holy water (25 gp)",
    summary: "Burns for 10 minutes (in 1-minute stretches): corporeal undead within 10 feet have advantage against Turn Undead.",
    lore: "A bundle of purple, almost black flowers sprinkled with holy water and dried in the sun.",
    effect: "When lit, it gives off smoke in a 10-foot radius, 10 feet high, for 10 minutes (spent in 1-minute increments). Corporeal undead inside have advantage against Turn Undead."
  },
  hmPoppyTears: {
    ingredient: "Poppy pods (hot desert or grassland)",
    summary: "1 hour: advantage on Strength attacks and checks; disadvantage against illusions/charmed/frightened; DC 17 Constitution or addiction; +1 exhaustion.",
    lore: "Cactus milk mixed with resins that sets into sticky black lumps with a sour taste.",
    effect: "Lasts 1 hour: advantage on attacks and Strength checks, disadvantage against illusions and against being charmed or frightened; when it ends you gain 1 level of exhaustion. DC 17 Constitution saving throw or addiction (it lowers your hit point maximum and gives disadvantage on Strength)."
  },
  hmItchingPowder: {
    ingredient: "Maple samaras and rose hips (forest or grassland)",
    summary: "Thrown 20/60 feet (5-foot radius, DC 12 Dexterity): disadvantage on attacks and checks for 1 minute (DC 12 Constitution at the end of each turn).",
    lore: "A packet of very fine white powder that bursts on impact and seeps around corners.",
    effect: "An improvised ranged attack, 20/60 feet, against a target or a point (AC 5). Creatures within 5 feet make a DC 12 Dexterity saving throw or have disadvantage on attacks and ability checks for 1 minute (DC 12 Constitution saving throw at the end of each turn to end it)."
  },
  hmSneezingPowder: {
    ingredient: "Sneezewort (forest or grassland)",
    summary: "Thrown 20/60 feet (5-foot radius, DC 12 Dexterity): 1d6 rounds, DC 12 Constitution at the start of each turn or incapacitated.",
    lore: "A packet of coarse reddish-yellow powder that causes uncontrollable fits of sneezing.",
    effect: "An improvised ranged attack, 20/60 feet. Creatures within 5 feet make a DC 12 Dexterity saving throw or are affected for 1d6 rounds: at the start of their turn they must succeed on a DC 12 Constitution saving throw or be incapacitated until the start of their next turn."
  },
  hmVerminRepellent: {
    ingredient: "Wild onion (grassland)",
    summary: "4 hours: Tiny beasts avoid you; swarms of Tiny beasts must succeed on a DC 15 Constitution saving throw to enter your space.",
    lore: "A nauseating white paste that keeps insects and vermin away.",
    effect: "Applying it takes 1 minute. For 4 hours (or until washed off in 1 minute), Tiny beasts avoid you and swarms of Tiny beasts must succeed on a DC 15 Constitution saving throw to enter your space."
  },
  hmScentCloak: {
    summary: "1 hour: prevents creatures from gaining advantage on smell-based Perception against you.",
    lore: "A blend of ground spices, seeds and herbal fragrances that masks your body odor.",
    effect: "Applying it takes 1 minute. For 1 hour (or until you are submerged or wash it off), it cancels your scent so that no creature gains advantage on Wisdom (Perception) checks that rely on smell."
  },
  hmSeeingSlime: {
    ingredient: "Violet slime mold (underground)",
    summary: "Action: grants darkvision out to 30 feet (it slightly irritates the eyelids).",
    lore: "A slimy substance taken from underground mold and applied under the eyes.",
    effect: "As an action, it is applied to a creature's eyelids and under its eyes, granting it darkvision out to 30 feet."
  },
  hmMeditationTea: {
    ingredient: "Lemon balm leaves (tropical lands: jungles and rainforests)",
    summary: "10 minutes: advantage against charmed and frightened; if you already are, you repeat the saving throw with advantage (1/long rest).",
    lore: "A cloudy, calming tea that clears the mind after 5 minutes of brewing.",
    effect: "For 10 minutes after drinking it, you have advantage on saving throws against being charmed or frightened. If you drink it while suffering one of those conditions, you immediately repeat the saving throw with advantage (one time per long rest)."
  },
  hmNightTea: {
    ingredient: "Night tea leaves (forest or grassland)",
    summary: "A traditional herbal tea brewed in 10 minutes.",
    lore: "A frothy tea made from the white, triangular leaves of the night tea plant.",
    effect: "It is made by boiling the leaves for 10 minutes. It has a herbal contraceptive effect if drunk daily for 3 months."
  },
  hmTerrapSap: {
    ingredient: "Terrap tree sap (cold forest) · Extra tool: brewer's supplies",
    summary: "1d6+4 rounds (20 feet): +5 to saving throws against stench/smell attacks; automatic failure on smell-based Perception.",
    lore: "A sealed jar that releases an overwhelming antiseptic smell when opened.",
    effect: "For 1d6+4 rounds, creatures within 20 feet of the jar gain +5 to saving throws against attacks and traits based on smell (such as a troglodyte's stench), but automatically fail Perception checks that rely on smell."
  },
  hmTwitchTonic: {
    ingredient: "Purple lotus (swamp or freshwater lake)",
    summary: "1 hour: advantage against paralyzed and sleep; it can be given to unconscious/paralyzed creatures to repeat the saving throw with advantage.",
    lore: "A thick syrup taken from bitter herbs that jolts the nervous system.",
    effect: "For 1 hour it grants advantage against being paralyzed or put to sleep. If it is drunk or given as a potion to someone already under those effects, they immediately repeat the saving throw with advantage (1/long rest)."
  },
  hmTrollOil: {
    ingredient: "1 pint of troll blood",
    summary: "1 hour: you automatically stabilize when you drop to 0 hit points (suspended for 1 minute if you take fire or acid damage).",
    lore: "A thick, crimson, foul-tasting liquid distilled from troll blood.",
    effect: "For 1 hour after drinking it, you automatically stabilize if you drop to 0 hit points (except instant death). If you take fire or acid damage, the benefit is suspended for 1 minute."
  },
  hmTrollStyptic: {
    ingredient: "8 oz of troll blood",
    summary: "2d4+2 rounds: regain 2 hit points at the start of each turn; DC 15 Constitution or poisoned for the duration.",
    lore: "A rough mix of troll blood, powdered extracts and clotting agents for grievous wounds in the field.",
    effect: "Applied directly to wounds, the creature regains 2 hit points at the start of each turn for 2d4+2 rounds. It is a painful cure: it must succeed on a DC 15 Constitution saving throw or be poisoned for that time."
  },
  hmWinterbite: {
    ingredient: "Fresh winterbite leaves (cold lands)",
    summary: "Action: 1 hour of advantage on smell-based Perception.",
    lore: "A minty sprig of white-veined leaves with a sweet, sharp scent.",
    effect: "As an action, you crush the leaves and breathe in their scent to clear your senses and gain advantage on Wisdom (Perception) checks that rely on smell for 1 hour."
  }
};
