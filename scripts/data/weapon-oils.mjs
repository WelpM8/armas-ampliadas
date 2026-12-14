/**
 * 25 Aceites de arma × 3 niveles (Base, Mejorado, Perfeccionado) = 75 aceites
 * de *Monster Hunter's Weapon Oils* (Jani Hietikko).
 */

const TIERS = [
  { key: "base", tier: 1, cost: 50, rarity: "uncommon", enPre: "", esPost: "", dc: 10, d4: "1d4", d6: "1d6", d8: "1d8", slay: 3, crit: 1, bleedTurns: 2 },
  { key: "improved", tier: 2, cost: 200, rarity: "rare", enPre: "Improved ", esPost: " mejorado", dc: 14, d4: "2d4", d6: "2d6", d8: "2d8", slay: 6, crit: 2, bleedTurns: 4 },
  { key: "perfected", tier: 3, cost: 800, rarity: "veryRare", enPre: "Perfected ", esPost: " perfeccionado", dc: 18, d4: "4d4", d6: "4d6", d8: "4d8", slay: 9, crit: 4, bleedTurns: 6 }
];

const APPLY_EN = "\n\n### Application\n- **Usage:** Coats **1 slashing or piercing weapon** (or up to **5 pieces** of slashing/piercing ammunition) in **1 minute**.\n- **Duration:** Lasts **1 hour**. The coated item counts as **magical**, and only **one oil** can be active on a weapon at a time (applying a new oil ends the previous one).";
const APPLY_ES = "\n\n### Aplicación\n- **Uso:** Recubre **1 arma cortante o perforante** (o hasta **5 piezas** de munición cortante/perforante) en **1 minuto**.\n- **Duración:** Dura **1 hora**. El objeto recubierto cuenta como **mágico**, y solo puede haber **un aceite activo** a la vez (aplicar otro termina el anterior).";

const fmtOil = (flavor, ing, effect, apply) => `${flavor}\n\n*Ingrediente opcional: ${ing}*\n\n### Efecto\n${effect}${apply}`;
const fmtOilEn = (flavor, ing, effect, apply) => `${flavor}\n\n*Optional Ingredient: ${ing}*\n\n### Effect\n${effect}${apply}`;

const BASE_OILS = [
  // 4 genéricos
  { key: "moon", en: "Moon Oil", es: "Aceite lunar", die: "d4", creature: null,
    enDesc: (t) => fmtOilEn(
      "Oil that causes the blade to shimmer with moonlight, dealing havoc upon monstrous things.",
      "Moondust",
      `- **Moonlight Edge:** A silvered weapon deals an additional **${t.d4} silvered damage**.\n- **Material Warning:** Must be used on a silvered weapon; a steel weapon suffers a permanent **-1 penalty to damage** per Moon Oil applied.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que hace que la hoja destelle con luz lunar, causando estragos entre las criaturas monstruosas.",
      "Polvo de luna",
      `- **Filo lunar:** Un arma plateada inflige **+${t.d4} de daño plateado adicional**.\n- **Advertencia:** Debe usarse sobre un arma plateada; un arma de acero sufre un **-1 permanente al daño** por cada aplicación de este aceite.`,
      APPLY_ES
    )
  },
  { key: "vein", en: "Vein Oil", es: "Aceite de vena", die: "bleed", creature: null,
    enDesc: (t) => fmtOilEn(
      "Oil that prevents blood coagulation.",
      "Vampiric Saliva",
      `- **Hemorrhage:** A corporeal living creature begins to bleed, taking **${t.tier === 1 ? "1d4" : t.tier === 2 ? "1d6" : "1d8"} necrotic damage** at the start of its turn.\n- **Stacking & Cure:** Each subsequent hit extends the bleeding by **1 turn** (up to **${t.bleedTurns} turns** maximum). Receiving healing ends the bleeding.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite alquímico que impide la coagulación de la sangre.",
      "Saliva vampírica",
      `- **Hemorragia:** Una criatura viva corpórea comienza a sangrar y sufre **${t.tier === 1 ? "1d4" : t.tier === 2 ? "1d6" : "1d8"} de daño necrótico** al inicio de su turno.\n- **Duración:** Cada nuevo impacto prolonga el sangrado en **1 turno** (hasta un máximo de **${t.bleedTurns} turnos**). Recibir curación detiene el sangrado.`,
      APPLY_ES
    )
  },
  { key: "nerve", en: "Nerve Oil", es: "Aceite nervioso", die: null, creature: null,
    enDesc: (t) => fmtOilEn(
      "Oil that causes shock-like damage throughout the target creature's nervous system.",
      "Aberration Sinew",
      `- **Neural Shock:** A corporeal living creature hit must succeed on a **DC ${t.dc} Constitution** saving throw or ${t.tier === 1 ? "be unable to use **Reactions**" : t.tier === 2 ? "be unable to use **Reactions or Bonus Actions**" : "be unable to use **Reactions or Bonus Actions**, fall **prone**, and have its **movement reduced to 0**"} until the end of its next turn.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que provoca descargas paralizantes a través del sistema nervioso del objetivo.",
      "Tendón de aberración",
      `- **Choque nervioso:** Una criatura viva corpórea impactada debe superar una salvación de **Constitución CD ${t.dc}** o ${t.tier === 1 ? "no poder usar **reacciones**" : t.tier === 2 ? "no poder usar **reacciones ni acciones adicionales**" : "no poder usar **reacciones ni acciones adicionales**, caer **derribada** y ver su **velocidad reducida a 0**"} hasta el final de su siguiente turno.`,
      APPLY_ES
    )
  },
  { key: "gut", en: "Gut Oil", es: "Aceite visceral", die: null, creature: null,
    enDesc: (t) => fmtOilEn(
      "Oil that causes a creature to immediately evacuate its bowels.",
      "Ghoul Tongue",
      `- **Visceral Distress:** A corporeal living creature hit must succeed on a **DC ${t.dc} Constitution** saving throw or become **poisoned** until the end of its next turn (regurgitating any swallowed creature on a failure)${t.tier === 2 ? "; while poisoned, its **movement speed is halved**" : t.tier === 3 ? "; while poisoned, its **movement speed is halved** and it suffers **disadvantage on saving throws**" : ""}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite cáustico que provoca violentos espasmos viscerales en la víctima.",
      "Lengua de gul",
      `- **Colapso visceral:** Una criatura viva corpórea impactada debe superar una salvación de **Constitución CD ${t.dc}** o quedar **envenenada** hasta el final de su siguiente turno (si había tragado a una criatura, la regurgita al fallar)${t.tier === 2 ? "; además, su **velocidad se reduce a la mitad**" : t.tier === 3 ? "; además, su **velocidad se reduce a la mitad** y sufre **desventaja en sus tiradas de salvación**" : ""}.`,
      APPLY_ES
    )
  },

  // 21 de criatura
  { key: "slaying", en: "Oil of Slaying", es: "Aceite matador", die: "slay", creature: null,
    enDesc: (t) => `*Specialized Hunter's Oil*\n\n### Effect\n- **Focused Lethality:** Grants a **+${t.slay} bonus to attack and damage rolls** against **one creature type**, determined by the monster piece used in its crafting.${APPLY_EN}`,
    esDesc: (t) => `*Aceite especializado de cazador*\n\n### Efecto\n- **Letalidad focalizada:** Otorga un bonificador de **+${t.slay} a las tiradas de ataque y de daño** contra **un tipo de criatura**, determinado por la pieza de monstruo empleada en su fabricación.${APPLY_ES}`
  },
  { key: "hunter", en: "Hunter's Oil", es: "Aceite de cazador", die: "d6", creature: "beast",
    enDesc: (t) => fmtOilEn(
      "Oil that inflicts sluggishness in the target.",
      "Beast Liver",
      `- **Bonus Damage:** **Beasts** take an additional **${t.d6} weapon damage**.\n- **Armor Erosion:** On a hit, a creature with **Natural Armor** has its AC reduced by **${t.tier === 3 ? "2 per hit (maximum -6)" : `1 until the end of its next turn (maximum -${t.tier === 2 ? "3" : "1"})`}**.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que induce torpeza y pesadez en las presas salvajes.",
      "Hígado de bestia",
      `- **Daño adicional:** Las **Bestias** sufren **+${t.d6} de daño de arma adicional**.\n- **Erosión de coraza:** Al impactar, una criatura con **Armadura natural** ve su CA reducida en **${t.tier === 3 ? "2 por impacto (máximo -6)" : `1 hasta el final de su siguiente turno (máximo -${t.tier === 2 ? "3" : "1"})`}**.`,
      APPLY_ES
    )
  },
  { key: "eradicator", en: "Eradicator's Oil", es: "Aceite erradicador", die: "d8", creature: "monstrosity",
    enDesc: (t) => fmtOilEn(
      "Oil that causes confusion in pheromone receptors and causes the moving parts of a carapace to lock up.",
      "Insectoid Pheromone Gland",
      `- **Bonus Damage:** **Insectoids** take an additional **${t.d8} weapon damage**.\n- **Locked Carapace:** A creature with a **Burrow or Climb speed** ${t.tier === 1 ? "has that speed **halved**" : t.tier === 2 ? "has that speed **reduced to 0**" : "has that speed **reduced to 0** and becomes **blinded and deafened**"} until the end of its next turn.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que altera los receptores de feromonas y bloquea las articulaciones del caparazón.",
      "Glándula de feromonas insectoide",
      `- **Daño adicional:** Los **Insectoides** sufren **+${t.d8} de daño de arma adicional**.\n- **Caparazón trabado:** Una criatura con velocidad de **excavar o trepar** ${t.tier === 1 ? "ve esa velocidad **reducida a la mitad**" : t.tier === 2 ? "ve esa velocidad **reducida a 0**" : "ve esa velocidad **reducida a 0** y queda **cegada y ensordecida**"} hasta el final de su siguiente turno.`,
      APPLY_ES
    )
  },
  { key: "fisher", en: "Fisher Oil", es: "Aceite de pescador", die: "d6", creature: "beast",
    enDesc: (t) => fmtOilEn(
      "Oil that survives underwater and causes gill malfunctions.",
      "Amphibian's Slime",
      `- **Waterproof & Bonus Damage:** Will not wash away underwater while fresh, and deals an additional **${t.d6} weapon damage** to **Marine creatures**.\n- **Suffocating Strike:** A creature with a **Swim speed** ${t.tier === 1 ? "has its Swim speed **halved**" : t.tier === 2 ? "has its Swim speed **reduced to 0**" : "has its Swim speed **reduced to 0**, loses the ability to **breathe underwater**, and begins to **drown immediately**"} until the end of its next turn.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite hidrófugo que resiste bajo el agua y colapsa las branquias de las criaturas acuáticas.",
      "Baba de anfibio",
      `- **Resistente al agua:** No se lava bajo el agua mientras esté fresco e inflige **+${t.d6} de daño de arma adicional** a **criaturas marinas**.\n- **Asfixia:** Una criatura con **velocidad de nado** ${t.tier === 1 ? "ve esa velocidad **reducida a la mitad**" : t.tier === 2 ? "ve esa velocidad **reducida a 0**" : "ve esa velocidad **reducida a 0**, pierde su capacidad de **respirar bajo el agua** y comienza a **ahogarse de inmediato**"} hasta el final de su siguiente turno.`,
      APPLY_ES
    )
  },
  { key: "harvest", en: "Harvest Oil", es: "Aceite de cosecha", die: "d6", creature: "plant",
    enDesc: (t) => fmtOilEn(
      "Shimmering hot oil that burns through plant material.",
      "Fire Elemental Essence",
      `- **Bonus Damage:** **Plants** take an additional **${t.d6} weapon damage**.\n- **Combustible:** Until the end of its next turn, a creature with **vulnerability to fire** automatically fails saving throws against fire effects and fire attacks have **advantage** against it${t.tier === 2 ? "; when it takes fire damage, it is set ablaze (**2d6 fire damage** at turn start until extinguished with an Action)" : t.tier === 3 ? ", and fire attacks against it are **automatic critical hits**" : ""}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite ardiente y centelleante que abrasa la materia vegetal.",
      "Esencia de elemental de fuego",
      `- **Daño adicional:** Las **Plantas** sufren **+${t.d6} de daño de arma adicional**.\n- **Combustión:** Hasta el final de su siguiente turno, una criatura **vulnerable al fuego** falla automáticamente las salvaciones contra efectos de fuego y los ataques de fuego tienen **ventaja** contra ella${t.tier === 2 ? "; además, al recibir daño de fuego arde (**2d6 de fuego** al inicio de su turno hasta apagarlo con una acción)" : t.tier === 3 ? ", y los ataques de fuego contra ella son **críticos automáticos**" : ""}.`,
      APPLY_ES
    )
  },
  { key: "king", en: "King's Oil", es: "Aceite del rey", die: "d6", creature: "aberration",
    enDesc: (t) => fmtOilEn(
      "Gold glimmering oil enchanted with ancient scriptures, pushing for cosmic balance.",
      "Gold Dust",
      `- **Bonus Damage:** **Aberrations** take an additional **${t.d6} weapon damage**.\n- **Planar Anchor:** A creature from another plane must succeed on a **DC ${t.dc} Charisma** saving throw or ${t.tier === 1 ? "have its **movement speed reduced to 0** until the end of its next turn" : t.tier === 2 ? "become **restrained** until the end of its next turn" : "be **permanently sent back to its native plane** if CR 4 or lower (otherwise banished to the Ethereal Plane until the end of its next turn)"}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite de brillo dorado encantado con escrituras antiguas para restaurar el equilibrio cósmico.",
      "Polvo de oro",
      `- **Daño adicional:** Las **Aberraciones** sufren **+${t.d6} de daño de arma adicional**.\n- **Ancla planar:** Una criatura de otro plano debe superar una salvación de **Carisma CD ${t.dc}** o ${t.tier === 1 ? "ver su **velocidad reducida a 0** hasta el final de su siguiente turno" : t.tier === 2 ? "quedar **apresada** hasta el final de su siguiente turno" : "ser **devuelta permanentemente a su plano natal** si tiene VD 4 o inferior (de lo contrario queda desterrada al Plano Etéreo hasta el final de su siguiente turno)"}.`,
      APPLY_ES
    )
  },
  { key: "dissolving", en: "Dissolving Oil", es: "Aceite disolvente", die: "d8", creature: "ooze",
    enDesc: (t) => fmtOilEn(
      "Pressured watery oil, which solidifies on impact, and disrupts the liquids in the body.",
      "Water Elemental Essence",
      `- **Bonus Damage:** **Oozes** take an additional **${t.d8} weapon damage**.\n- **Coagulation:** An **Amorphous** creature ${t.tier === 1 ? "loses its **Amorphous** nature" : t.tier === 2 ? "loses **Amorphous** and any creatures that would split off from it **dissolve immediately**" : "loses **Amorphous** and suffers **vulnerability to bludgeoning, piercing, and slashing damage**"} until the end of its next turn.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite acuoso presurizado que se solidifica al impactar y altera los fluidos internos.",
      "Esencia de elemental de agua",
      `- **Daño adicional:** Los **Cienos** sufren **+${t.d8} de daño de arma adicional**.\n- **Coagulación:** Una criatura **Amorfa** ${t.tier === 1 ? "pierde su rasgo **Amorfo**" : t.tier === 2 ? "pierde **Amorfo** y cualquier criatura adicional que naciera al dividirse **se disuelve al instante**" : "pierde **Amorfo** y sufre **vulnerabilidad al daño contundente, perforante y cortante**"} hasta el final de su siguiente turno.`,
      APPLY_ES
    )
  },
  { key: "dismantling", en: "Dismantling Oil", es: "Aceite desmantelador", die: "d8", creature: "construct",
    enDesc: (t) => fmtOilEn(
      "Heavy oil that allows cutting of hard materials, and disrupts the magical flow of construct energies.",
      "Adamantine Dust",
      `- **Bonus Damage:** **Constructs** take an additional **${t.d8} weapon damage**.\n- **Armor Bypass:** A creature with **Immunity** to slashing, piercing, or bludgeoning has its immunity reduced to **Resistance** against this attack${t.tier >= 2 ? `, and must succeed on a **DC ${t.dc} Dexterity** saving throw or ${t.tier === 2 ? "have its **movement speed halved**" : "become **incapacitated**"} until the end of its next turn` : ""}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite denso capaz de mellar materiales duros y perturbar el flujo mágico de los constructos.",
      "Polvo de adamantina",
      `- **Daño adicional:** Los **Constructos** sufren **+${t.d8} de daño de arma adicional**.\n- **Ruptura:** Una criatura con **Inmunidad** a daño cortante, perforante o contundente ve reducida esa inmunidad a **Resistencia** frente a este ataque${t.tier >= 2 ? `, y debe superar una salvación de **Destreza CD ${t.dc}** o ${t.tier === 2 ? "ver su **velocidad reducida a la mitad**" : "quedar **incapacitada**"} hasta el final de su siguiente turno` : ""}.`,
      APPLY_ES
    )
  },
  { key: "entropic", en: "Entropic Oil", es: "Aceite entrópico", die: "d6", creature: "elemental",
    enDesc: (t) => fmtOilEn(
      "Oil that dismantles the invisible bindings of primordial elements.",
      "Aberration's Essence",
      `- **Bonus Damage:** **Elementals** take an additional **${t.d6} weapon damage**.\n- **Elemental Exploitation:** If the target has a trait that harms it under a specific condition (such as *Sunlight Sensitivity*, *Water Susceptibility*, or *Freeze*), this bonus damage is **doubled (${t.tier === 1 ? "2d6" : t.tier === 2 ? "4d6" : "8d6"})**.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que deshace las ataduras invisibles de los elementos primordiales.",
      "Esencia de aberración",
      `- **Daño adicional:** Los **Elementales** sufren **+${t.d6} de daño de arma adicional**.\n- **Debilidad primordial:** Si el objetivo posee algún rasgo que lo dañe bajo condiciones específicas (como *Sensibilidad a la luz solar*, *Susceptibilidad al agua* o *Congelación*), este daño adicional se **duplica (${t.tier === 1 ? "2d6" : t.tier === 2 ? "4d6" : "8d6"})**.`,
      APPLY_ES
    )
  },
  { key: "embalmer", en: "Embalmer's Oil", es: "Aceite de embalsamador", die: "d6", creature: "undead",
    enDesc: (t) => fmtOilEn(
      "Oil that directly interacts with living energies of a creature, allowing them to escape from the body with ease.",
      "Fibre of a Holy Tree",
      `- **Bonus Damage:** **Undead** take an additional **${t.d6} weapon damage**.\n- **Sever Unlife:** Disables *Undead Fortitude* or similar death-preventing traits until the end of its next turn${t.tier >= 2 ? " and prevents the target from **regaining hit points**" : ""}${t.tier === 3 ? " (effects last **1 minute**, repeating save at end of turn)" : ""}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite consagrado que interrumpe las energías animadoras de los muertos vivientes.",
      "Fibra de árbol sagrado",
      `- **Daño adicional:** Los **Muertos vivientes** sufren **+${t.d6} de daño de arma adicional**.\n- **Anulación:** Anula *Fortaleza de muerto viviente* u otro rasgo que evite morir al llegar a 0 PG hasta el final de su siguiente turno${t.tier >= 2 ? " e **impide recuperar puntos de golpe**" : ""}${t.tier === 3 ? " (los efectos duran **1 minuto**, repitiendo salvación al final de su turno)" : ""}.`,
      APPLY_ES
    )
  },
  { key: "underdog", en: "Underdog's Oil", es: "Aceite del desvalido", die: "d6", creature: "giant",
    enDesc: (t) => fmtOilEn(
      "Oil that causes flickers of electricity when quickly swung, resulting in disorientation and confusion in the target.",
      "Air Elemental Essence",
      `- **Bonus Damage:** **Giants** take an additional **${t.d6} weapon damage**.\n- **Giant-Toppler:** Target must succeed on a **DC ${t.dc} Constitution** saving throw or suffer **disadvantage on attack rolls**${t.tier >= 2 ? " and **saving throws**" : ""} against creatures at least one size smaller than it ${t.tier === 3 ? "for **1 minute** (repeat save at end of turn)" : "until the end of its next turn"}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que genera chispas eléctricas al blandirse rápido, desorientando a los colosos.",
      "Esencia de elemental de aire",
      `- **Daño adicional:** Los **Gigantes** sufren **+${t.d6} de daño de arma adicional**.\n- **Desorientación:** El objetivo debe superar una salvación de **Constitución CD ${t.dc}** o sufrir **desventaja en sus tiradas de ataque**${t.tier >= 2 ? " y **tiradas de salvación**" : ""} contra criaturas al menos un tamaño menores que él ${t.tier === 3 ? "durante **1 minuto** (repite salvación al final de su turno)" : "hasta el final de su siguiente turno"}.`,
      APPLY_ES
    )
  },
  { key: "sacred", en: "Sacred Oil", es: "Aceite sagrado", die: "d6", creature: "fiend",
    enDesc: (t) => fmtOilEn(
      "Silvery oil prepared with incantations for benevolent deities.",
      "Silver Dust",
      `- **Bonus Damage:** **Fiends** take an additional **${t.d6} weapon damage**.\n- **Divine Rebuke:** Evil creatures must succeed on a **DC ${t.dc} Charisma** saving throw or have their **Charisma score reduced by ${t.tier}** for **1 minute** (reaching 0 Charisma banishes the creature to its native plane or appropriate afterlife).`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite plateado preparado con letanías dedicadas a deidades benévolas.",
      "Polvo de plata",
      `- **Daño adicional:** Los **Infernales** sufren **+${t.d6} de daño de arma adicional**.\n- **Castigo sagrado:** Una criatura maligna debe superar una salvación de **Carisma CD ${t.dc}** o ver su puntuación de **Carisma reducida en ${t.tier}** durante **1 minuto** (si llega a 0, es desterrada a su plano natal o al más allá correspondiente).`,
      APPLY_ES
    )
  },
  { key: "executioner", en: "Executioner's Oil", es: "Aceite de verdugo", die: "crit", creature: "humanoid",
    enDesc: (t) => fmtOilEn(
      "Acidic oil that eats away at target armor and flesh, allowing the blade to penetrate with ease.",
      "Acid",
      `- **Lethal Precision:** Your **critical hit chance** against **Humanoids** is increased by **+${t.crit}**.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite ácido que corroe armadura y carne para permitir que la hoja penetre con facilidad.",
      "Ácido",
      `- **Precisión letal:** Tu **rango de golpe crítico** contra **Humanoides** aumenta en **+${t.crit}**.`,
      APPLY_ES
    )
  },
  { key: "inquisitorial", en: "Inquisitorial Oil", es: "Aceite inquisitorial", die: "d8", creature: "shapechanger",
    enDesc: (t) => fmtOilEn(
      "Oil that expels magical effects of a body, forcing it to its natural state.",
      "Meteorite Dust",
      `- **Bonus Damage:** **Shapechangers** take an additional **${t.d8} weapon damage**.\n- **True Form:** A target that is shapechanged or hidden by magic must succeed on a **DC ${t.dc} Constitution** saving throw or revert to its true form${t.tier >= 2 ? ` and lose the ability to shapechange or alter its appearance/visibility ${t.tier === 3 ? "for **1 hour** (repeat save at end of turn)" : "until the end of its next turn"}` : ""}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que purga las alteraciones mágicas del cuerpo, forzando su forma natural.",
      "Polvo de meteorito",
      `- **Daño adicional:** Los **Cambiaformas** sufren **+${t.d8} de daño de arma adicional**.\n- **Forma verdadera:** Si el objetivo está transformado u oculto por magia o rasgo, debe superar una salvación de **Constitución CD ${t.dc}** o volver a su forma real${t.tier >= 2 ? ` y perder su capacidad de cambiar de forma o alterar su apariencia/visibilidad ${t.tier === 3 ? "durante **1 hora** (repite salvación al final de su turno)" : "hasta el final de su siguiente turno"}` : ""}.`,
      APPLY_ES
    )
  },
  { key: "cold-iron", en: "Cold Iron Oil", es: "Aceite de hierro frío", die: "d6", creature: "fey",
    enDesc: (t) => fmtOilEn(
      "Oil that assaults other-worldly senses of location.",
      "Cold Iron Dust",
      `- **Bonus Damage:** **Fey** take an additional **${t.d6} weapon damage**.\n- **Dimensional Anchor:** Target must succeed on a **DC ${t.dc} Constitution** saving throw or be unable to use abilities that **teleport or move it**${t.tier >= 2 ? " or **charm** creatures" : ""} ${t.tier === 3 ? "for **1 minute** (repeat save at end of turn)" : "until the end of its next turn"}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que perturba el sentido espacial ultramundano de las criaturas feéricas.",
      "Polvo de hierro frío",
      `- **Daño adicional:** Los **Feéricos** sufren **+${t.d6} de daño de arma adicional**.\n- **Anclaje feérico:** El objetivo debe superar una salvación de **Constitución CD ${t.dc}** o no poder usar habilidades para **teletransportarse o desplazarse**${t.tier >= 2 ? " ni para **hechizar**" : ""} ${t.tier === 3 ? "durante **1 minuto** (repite salvación al final de su turno)" : "hasta el final de su siguiente turno"}.`,
      APPLY_ES
    )
  },
  { key: "dragonslayer", en: "Dragonslayer's Oil", es: "Aceite matadragones", die: "d6", creature: "dragon",
    enDesc: (t) => fmtOilEn(
      "Oil that infiltrates the bloodstream and disrupts the natural flow of magic in a creature.",
      "Lead Dust",
      `- **Bonus Damage:** **Dragons** take an additional **${t.d6} weapon damage**.\n- **Breath Suppression:** Target must succeed on a **DC ${t.dc} Constitution** saving throw or be unable to use its **Breath Weapons or innate magic**${t.tier >= 2 ? " and have its **flight speed halved**" : ""} ${t.tier === 3 ? "for **1 minute** (repeat save at end of turn)" : "until the end of its next turn"}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que se infiltra en el torrente sanguíneo e interrumpe el flujo arcano interno.",
      "Polvo de plomo",
      `- **Daño adicional:** Los **Dragones** sufren **+${t.d6} de daño de arma adicional**.\n- **Supresión de aliento:** El objetivo debe superar una salvación de **Constitución CD ${t.dc}** o no poder usar sus **armas de aliento ni su magia innata**${t.tier >= 2 ? " (además de reducir su **velocidad de vuelo a la mitad**)" : ""} ${t.tier === 3 ? "durante **1 minuto** (repite salvación al final de su turno)" : "hasta el final de su siguiente turno"}.`,
      APPLY_ES
    )
  },
  { key: "fallen", en: "Oil of the Fallen", es: "Aceite de los caídos", die: "d6", creature: "celestial",
    enDesc: (t) => fmtOilEn(
      "Dark oil that emanates with evil and suffering, assaulting the senses of the telepathically inclined.",
      "Fiend's Blood",
      `- **Bonus Damage:** **Celestials** take an additional **${t.d6} weapon damage**.\n- **Telepathic Assault:** A creature with **Telepathy** must succeed on a **DC ${t.dc} Constitution** saving throw or suffer **disadvantage on all saving throws**${t.tier >= 2 ? " and become **deafened**" : ""} ${t.tier === 3 ? "for **1 minute** (repeat save at end of turn)" : "until the end of its next turn"}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite oscuro que emana malicia y sufrimiento, asaltando la mente de seres telepáticos.",
      "Sangre de infernal",
      `- **Daño adicional:** Los **Celestiales** sufren **+${t.d6} de daño de arma adicional**.\n- **Asalto telepático:** Una criatura con **Telepatía** debe superar una salvación de **Constitución CD ${t.dc}** o sufrir **desventaja en todas sus salvaciones**${t.tier >= 2 ? " y quedar **ensordecida**" : ""} ${t.tier === 3 ? "durante **1 minuto** (repite salvación al final de su turno)" : "hasta el final de su siguiente turno"}.`,
      APPLY_ES
    )
  },
  { key: "physicality", en: "Oil of Physicality", es: "Aceite de fisicalidad", die: "d8", creature: "incorporeal",
    enDesc: (t) => fmtOilEn(
      "Oil that exerts the essence of earth onto an ethereal creature, grounding them to this reality.",
      "Earth Elemental Essence",
      `- **Bonus Damage:** **Incorporeal creatures** take an additional **${t.d8} weapon damage**.\n- **Grounding:** A creature with *Incorporeal Movement* or ethereal phasing must succeed on a **DC ${t.dc} Charisma** saving throw or lose access to that ability${t.tier === 2 ? "; weapon attacks against it have **advantage** until the end of its next turn" : t.tier === 3 ? ", and it loses **condition immunities** against being **grappled, paralyzed, petrified, or restrained**" : ""}.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que imprime la densidad de la tierra sobre criaturas etéreas, anclándolas a esta realidad.",
      "Esencia de elemental de tierra",
      `- **Daño adicional:** Las criaturas **Incorpóreas** sufren **+${t.d8} de daño de arma adicional**.\n- **Anclaje material:** Una criatura con *Movimiento incorpóreo* o cambio etéreo debe superar una salvación de **Carisma CD ${t.dc}** o perder esa capacidad${t.tier === 2 ? "; además, los ataques con arma contra ella tienen **ventaja** hasta el final de su siguiente turno" : t.tier === 3 ? " y perder sus **inmunidades a estados** frente a **agarrado, paralizado, petrificado o apresado**" : ""}.`,
      APPLY_ES
    )
  },
  { key: "wolfsbane", en: "Wolfsbane", es: "Acónito", die: "d8", creature: "wolf",
    enDesc: (t) => fmtOilEn(
      "Potentially lethal paralyzing poison which wreaks havoc on the respiratory system and causes mystical harm upon wolf-like creatures.",
      "Wolfsbane Extract",
      `- **Bonus Damage:** **Wolf-like creatures** (werewolves, wolves, worgs) take an additional **${t.d8} weapon damage**.\n- **Paralytic Toxin:** Disables *Keen Hearing or Smell* and reduces movement speed by **${t.tier === 1 ? "5" : "10"} ft per hit** until the end of its next turn${t.tier === 3 ? " (regaining only 10 ft at the end of its turn)" : ""}. If speed reaches 0, it must pass a **DC ${t.dc} Constitution** save or be **paralyzed for 1 minute** (repeat save at end of turn).`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Veneno paralizante que colapsa el sistema respiratorio y causa daño místico a criaturas lupinas.",
      "Extracto de acónito",
      `- **Daño adicional:** Las **criaturas lupinas** (hombres lobo, lobos, huargos) sufren **+${t.d8} de daño de arma adicional**.\n- **Toxina paralizante:** Anula *Oído u Olfato agudos* y reduce la velocidad en **${t.tier === 1 ? "5" : "10"} pies por impacto** hasta el final de su siguiente turno${t.tier === 3 ? " (recuperando solo 10 pies al final de su turno)" : ""}. Si la velocidad llega a 0, debe superar **Constitución CD ${t.dc}** o quedar **paralizada 1 minuto** (repite salvación al final de su turno).`,
      APPLY_ES
    )
  },
  { key: "chimera", en: "Chimera Oil", es: "Aceite de quimera", die: "d8", creature: "monstrosity",
    enDesc: (t) => fmtOilEn(
      "This oil causes temporary rejection in the different types of material a creature is made of, proving primarily effective against chimeras.",
      "Diamond Dust",
      `- **Bonus Damage:** **Monstrosities** take an additional **${t.d8} weapon damage**.\n- **Organ Rejection:** If the creature has multiple attack types you know of, it must succeed on a **DC ${t.dc} Constitution** saving throw or have ${t.tier === 1 ? "**one attack type** disabled" : t.tier === 2 ? "**one attack or trait** (such as a Minotaur's Charge) disabled (max 1 attack and 1 trait at a time)" : "up to **three attacks or traits** disabled (cannot disable all attacks; max 1 disabled per hit)"} until the end of its next turn.`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite que provoca un rechazo temporal entre los distintos tejidos híbridos de una criatura.",
      "Polvo de diamante",
      `- **Daño adicional:** Las **Monstruosidades** sufren **+${t.d8} de daño de arma adicional**.\n- **Rechazo biológico:** Si la criatura posee más de un tipo de ataque que conozcas, debe superar una salvación de **Constitución CD ${t.dc}** o ver desactivado ${t.tier === 1 ? "**un tipo de ataque** a tu elección (máx. 1 a la vez)" : t.tier === 2 ? "**un ataque o rasgo** (como la Carga de un minotauro; máx. 1 ataque y 1 rasgo a la vez)" : "hasta **tres ataques o rasgos** (1 por impacto, sin poder desactivar todos sus ataques)"} hasta el final de su siguiente turno.`,
      APPLY_ES
    )
  },
  { key: "witch", en: "Witch Oil", es: "Aceite de bruja", die: "d8", creature: "spellcaster",
    enDesc: (t) => fmtOilEn(
      "Oil specially prepared against traditional sorcery; while wizards rarely make traditional prey, they are often the prime cause of unnatural beasts.",
      "Cold Iron Dust",
      `- **Bonus Damage:** **Spellcasters** take an additional **${t.d8} weapon damage**.\n- **Mana Drain:** Concentration saves triggered by this oil have **disadvantage**${t.tier >= 2 ? ` (**DC ${t.dc}** or half damage, whichever is higher)` : ""}, and on a failure the target also loses an unspent **level ${t.tier === 1 ? "1" : t.tier === 2 ? "3" : "5"} spell slot** (or **${t.tier === 1 ? "2" : t.tier === 2 ? "5" : "7"} spell points**).`,
      APPLY_EN
    ),
    esDesc: (t) => fmtOil(
      "Aceite especialmente formulado contra la hechicería tradicional y los conjuradores arcanos.",
      "Polvo de hierro frío",
      `- **Daño adicional:** Los **Lanzadores de conjuros** sufren **+${t.d8} de daño de arma adicional**.\n- **Drenaje arcano:** La salvación de Concentración provocada por este aceite se hace con **desventaja**${t.tier >= 2 ? ` (**CD ${t.dc}** o la mitad del daño recibido, lo que sea mayor)` : ""}, y al fallar el objetivo pierde además un **espacio de conjuro de nivel ${t.tier === 1 ? "1" : t.tier === 2 ? "3" : "5"}** (o **${t.tier === 1 ? "2" : t.tier === 2 ? "5" : "7"} puntos de conjuro**).`,
      APPLY_ES
    )
  }
];

export const WEAPON_OILS = Object.freeze(
  BASE_OILS.flatMap((o) =>
    TIERS.map((t) => ({
      id: `oil-${o.key}-${t.key}`,
      baseKey: o.key,
      tier: t.tier,
      tierKey: t.key,
      en: `${t.enPre}${o.en}`,
      es: `${o.es}${t.esPost}`,
      cost: t.cost,
      weight: 0.5,
      rarity: t.rarity,
      kind: "consumable",
      subtype: "potion",
      folder: "weaponOils",
      book: "monsterHunterOils",
      creature: o.creature,
      dmg: o.die === "d4" ? t.d4 : o.die === "d6" ? t.d6 : o.die === "d8" ? t.d8 : null,
      slayBonus: o.die === "slay" ? t.slay : 0,
      critBonus: o.die === "crit" ? t.crit : 0,
      dc: t.dc,
      enDesc: o.enDesc(t),
      esDesc: o.esDesc(t),
      use: { type: "utility", activation: "minute", cost: 1 }
    }))
  )
);

export const WEAPON_OIL_BY_ID = Object.freeze(Object.fromEntries(WEAPON_OILS.map(o => [o.id, o])));
