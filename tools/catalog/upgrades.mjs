/**
 * Mejoras que se encargan para un arma ya comprada. Solo las de herrero, armero y arquero: las de arcanista son magia.
 * [clave, para qué armas, texto]; precio, tiempo y oficio salen de `UPGRADE_DEFS`. Sin texto, vale el de la ficha.
 */
export const UPGRADE_GROUPS = [
  ["melee", "Para armas cuerpo a cuerpo", "Melee weapon upgrades", "", "weaponsmith", [
    ["aaLightened", "Cuerpo a cuerpo", "Baja un paso el dado de daño y gana Ligera y Sutil. No se combina con Reforzada."],
    ["aaDefensive", "Cuerpo a cuerpo"],
    ["aaHalting", "Espadas y sables", "Como reacción clavas la hoja en el suelo y tienes ventaja en las salvaciones de Fuerza para que no te muevan."],
    ["aaParrying", "Cuerpo a cuerpo", "Baja un paso el dado de daño. A cambio, cuando te impactan en cuerpo a cuerpo puedes usar tu reacción para sumar +2 a la CA hasta tu próximo turno."],
    ["aaStrengthened", "Cuerpo a cuerpo", "+1 al daño. Gana Pesada y pierde Sutil y Ligera. No se combina con Aligerada ni con Conversión sutil."],
    ["aaBleeding", "Cuerpo a cuerpo"],
    ["aaVaulting", "Bastones, lanzas, gujas y alabardas", "Al apoyarte en ella para saltar, tu salto de longitud llega el doble de lejos."],
    ["aaSecretCompartment", "Cuerpo a cuerpo", "Un hueco escondido en el asta o la vaina guarda hasta 3 lb de objetos pequeños (0,5 lb si va en la empuñadura). Sacarlos cuesta una acción adicional."],
    ["aaFinesseConv", "Ligeras que no sean Sutiles", "Gana la propiedad Sutil. No se combina con Reforzada."],
    ["aaPopOutKnife", "Cuerpo a cuerpo", "Una hoja de resorte en el mango: tras impactar, puedes usar tu acción adicional para un ataque más que hace 1d4 perforante. No se combina con Doble ni con Punta de lanza retráctil."],
    ["aaBrutal", "Cuerpo a cuerpo"],
    ["aaVenomous", "Cortantes o perforantes", "Un depósito de veneno. Una vez por descanso corto o largo, al impactar puedes usar tu reacción: el objetivo hace una salvación de Constitución (CD 10 + tu bonificador por competencia) y sufre 2d6 de veneno, o la mitad si la supera."],
    ["aaBasketHilt", "Cuerpo a cuerpo", "Una guarda que protege la mano y también golpea: un ataque sin armas con ella hace 1d4 + Fuerza contundente."],
    ["aaPopOutSpear", "Cuerpo a cuerpo", "Una punta de lanza escondida en el asta: tras impactar, puedes usar tu acción adicional para un ataque más que hace 1d6 perforante. No se combina con Doble ni con Hoja oculta retráctil."],
    ["aaArmorSetEdge", "Cuerpo a cuerpo", "+2 al daño contra criaturas que lleven armadura."],
    ["aaTripper", "Con Gran alcance", "En lugar de un ataque, intentas derribar a una criatura Grande o menor a 10 pies: lo evita con una salvación de Fuerza (CD 10 + tu bonificador por competencia)."],
    ["aaDoubleEnded", "A dos manos", "El otro extremo también golpea. Con Destreza 12 o más, después de atacar puedes usar tu acción adicional para golpear con él."],
    ["aaDeflect", "Cuerpo a cuerpo"],
    ["aaWideStrike", "Mandobles y grandes hachas", "Haces una sola tirada de ataque contra dos criaturas a tu alcance. Cada impacto hace 1d6 más tu modificador."],
    ["aaUppercut", "Contundentes", "Un golpe que no hace daño: una criatura Grande o menor hace una salvación de Constitución (CD 10 + tu bonificador por competencia) o queda aturdida hasta el inicio de tu siguiente turno."],
    ["aaFlanged", "Contundentes", "Al impactar a quien lleva armadura intermedia o pesada, su CA baja 1 hasta que la repare. No se acumula."],
    ["aaSawToothed", "Ligeras y cortantes", "+1d4 de daño cortante. No afecta a constructos ni a muertos vivientes."]
  ]],
  ["cualquiera", "Para cualquier arma", "Upgrades for any weapon", "", "weaponsmith", [
    ["aaWorn", "Cualquiera", "Se adapta para llevarla puesta en la mano o la muñeca: es muy difícil que te desarmen."],
    ["aaBalancedThrow", "Arrojadizas", "Llega 15 pies más lejos, tanto a alcance normal como a largo."],
    ["aaReturn", "Arrojadizas"],
    ["aaKeenBalance", "Cualquiera", "+1 al ataque."],
    ["aaHeavyStriking", "Cualquiera", "+1 al daño."],
    ["aaAmbush", "Cualquiera", "Fácil de esconder y rápida de sacar: tienes ventaja al atacar durante el primer asalto y contra quien aún no haya actuado."],
    ["aaPenetrating", "Cualquiera"],
    ["aaSuperiorDie", "Con un solo dado de daño, de 1d4 a 1d10", "Sube un paso el dado de daño, hasta 1d12."]
  ]],
  ["tiro", "Para arcos y ballestas", "Bow & crossbow upgrades", "", "bowyer", [
    ["aaBleeding:ammo", "Flechas, virotes y balas", "Al impactar, el objetivo sufre 1d4 − 1 de daño del mismo tipo al inicio de su próximo turno."],
    ["aaLightened:r", "A distancia", "Baja un paso el dado de daño y gana Ligera y Sutil. No se combina con Reforzada."],
    ["aaBayonetted", "Ballestas y armas de fuego", "Una bayoneta fija: puedes atacar cuerpo a cuerpo con el mismo dado de daño."],
    ["aaDefensive:r", "A distancia"],
    ["aaAiming", "A distancia", "+1 al ataque. A cambio, al usarla tienes −1 a la CA hasta el final de tu próximo turno."],
    ["aaStrengthened:r", "A distancia", "+1 al daño. Gana Pesada y pierde Sutil y Ligera. No se combina con Aligerada."],
    ["aaDoubleDecked", "Ballestas", "Dispara dos virotes a la vez contra el mismo objetivo: dos tiradas de ataque, cada una con −2."],
    ["aaCovert", "A distancia"],
    ["aaTrueFlight", "A distancia y arrojadizas", "No sufres desventaja al atacar a alcance largo."],
    ["aaWhisperString", "A distancia", "El disparo no se oye a más de 5 pies de ti."],
    ["aaCompositeDraw", "Arcos", "Una vez por turno sumas tu modificador de Fuerza al daño. Con Fuerza 12 o menos, atacas con desventaja."],
    ["aaMeleeUse", "A distancia", "Reforzada para golpear con ella en cuerpo a cuerpo."],
    ["aaCurvedLimbs", "Arcos", "Tus flechas rodean los obstáculos: la cobertura media y la de tres cuartos dan la mitad de CA (redondeando hacia arriba)."],
    ["aaRepeatingMod", "Ballestas", "Cuando haces un crítico, dispara al momento un segundo virote."],
    ["aaScoped", "Ballestas", "Una mira: llega 30 pies más lejos, tanto a alcance normal como a largo."],
    ["aaTwinNock", "Arcos y ballestas", "Una vez por asalto disparas a dos objetivos que estén a 10 pies uno del otro, con el dado de daño un paso menor (mínimo 1d4)."],
    ["aaLLRepeatingCrossbow", "Ballestas", "La convierte en ballesta de repetición: pierde Recarga, gana Recarga (L&L) con 8 virotes si es de mano, 6 si es ligera o 4 si es pesada, y Repetición (L&L). Pasa a ser marcial."]
  ]],
  ["piezas", "Piezas para armas de fuego", "Firearm parts", "Las miras, las empuñaduras delantera y vertical, el bípode, el freno de boca y la escopeta acoplada van en el riel: primero hay que poner el Riel de accesorios.", "weaponsmith", [
    ["aaRail", "Armas de fuego", "La base donde se montan los demás accesorios."],
    ["aaBipod", "Armas de fuego", "Con una mira de largo alcance, afianzas el arma tumbado o a cubierto con una acción adicional. Mientras apuntas puedes hacer acciones, pero no reacciones."],
    ["aaStock", "Armas de fuego", "+1 al bonificador de apuntar."],
    ["aaPistolGrip", "Pistolas y revólveres", "+1 al bonificador de apuntar."],
    ["aaForegrip", "Armas de fuego", "+1 al ataque cuando disparas sin apuntar."],
    ["aaVerticalGrip", "Armas de fuego", "Tienes ventaja para que no te desarmen, y quien lo intente tiene desventaja."],
    ["aaTelescopicSight", "Armas de fuego", "+1 al bonificador de apuntar. Tienes que apuntar antes de disparar ese turno."],
    ["aaRifledBarrel", "Sin Ánima rayada", "Estría el cañón: +30 pies al alcance normal y +10 al largo."],
    ["aaMuzzleBrake", "Armas de fuego", "+2 al daño y −1 al bonificador de apuntar. En la oscuridad no se ve el fogonazo."],
    ["aaLongshotSight", "Armas de fuego", "+2 al bonificador de apuntar y gana Pesada. Apuntar cuesta una acción, y tienes que hacerlo antes de disparar."],
    ["aaHeavyBarrel", "Todas menos escopetas", "+10 pies al alcance normal, +20 al largo y 1 lb más de peso. Los disparos sin apuntar tienen desventaja. No se combina con Cañón ligero."],
    ["aaLightBarrel", "Todas menos escopetas", "−10 pies al alcance normal, −20 al largo y 1 lb menos de peso. Tienes ventaja dentro del alcance normal. No se combina con Cañón pesado."],
    ["aaUnderslungShotgun", "A dos manos", "Una escopeta corta bajo el cañón: en una línea de 15 pies por 5 de ancho, 1d8 contundente; se evita con una salvación de Destreza (CD 10 + tu bonificador por competencia)."],
    ["aaTightChoke", "Escopetas y trabucos", "El cono de Dispersión pasa a ser una línea de 15 pies de ancho. No se combina con Choke abierto."],
    ["aaWideChoke", "Escopetas y trabucos", "La línea de Dispersión pasa a ser un cono. No se combina con Choke cerrado."],
    ["aaMagCapacity", "Armas de fuego", "Caben 6 disparos más si el arma es a dos manos, u 8 más si no. Se puede poner hasta tres veces."],
    ["aaStraightPull", "Rifles de cerrojo", "No hay que accionar el cerrojo entre disparos (sin ella cuesta una acción adicional)."],
    ["aaRecoilComp", "Armas de fuego", "Con Fuego en ráfaga y Automática no sufres desventaja, ni en los disparos después del primero ni contra un solo objetivo."],
    ["aaBurstMech", "Armas de fuego", "Gana la propiedad Fuego en ráfaga."],
    ["aaAutoMech", "Armas de fuego", "Gana la propiedad Automática."],
    ["aaLightFrame", "Armas de fuego", "Pesa 2 lb menos (mínimo 1 lb) y pierde Pesada sin perder sus ventajas. Máximo, 2 disparos por asalto."]
  ]],
  ["ranuras", "Accesorios por ranura", "Slotted firearm mods", "Cada arma de fuego tiene cuatro ranuras (cañón, armazón, equipo y mira) y admite un solo accesorio en cada una.", "weaponsmith", [
    ["aaModKnockOutBarrel", "Cañón", "Si dejas a una criatura a 0 puntos de golpe a distancia, queda inconsciente y estable."],
    ["aaModDoubleBarrel", "Cañón", "Una vez por turno, al atacar a distancia puedes hacer un ataque más, con desventaja."],
    ["aaModSuppressor", "Cañón", "El disparo se oye solo a 30 pies. Si estás oculto y fallas a más de 30 pies, no te delatas."],
    ["aaModHammerheadChoke", "Cañón (armas con Dispersión)", "La Dispersión alcanza a 1 criatura más a 5 pies."],
    ["aaModLightBuild", "Armazón", "Pierde Pesada o, si no la tenía, gana Ligera. No admite accesorios de mira."],
    ["aaModProofedCasing", "Armazón", "La lluvia, el barro o el polvo no le quitan Fiabilidad."],
    ["aaModExpandedMag", "Armazón", "Caben 2 disparos más."],
    ["aaModMasterworkBuild", "Armazón", "No pierde Fiabilidad por nada, y solo la daña un golpe de 20 o más."],
    ["aaModSling", "Equipo", "Nada puede obligarte a soltar el arma mientras la empuñas."],
    ["aaModBayonet", "Equipo", "El arma cuenta como una daga para atacar cuerpo a cuerpo."],
    ["aaModIlluminator", "Equipo", "Con una acción adicional enciendes o apagas un foco: luz brillante en un cono de 60 pies y tenue otros 60."],
    ["aaModBipodLL", "Equipo", "+2 al ataque a distancia si estás tumbado o apoyado tras una cobertura media."],
    ["aaModEnhancedRail", "Mira", "+10 pies al alcance normal."],
    ["aaModClarifierScope", "Mira", "La penumbra, la niebla ligera y similares no te dan desventaja en Percepción para ver, si no son mágicas."],
    ["aaModTechScope", "Mira", "Ves el doble de lejos y no sufres desventaja a alcance largo."]
  ]]
];
/** Grados y sendas marciales: [senda, tipo de arma, al elegirla, grado mayor, grado superior, maestro]. */
export const PATHS = [
  ["Senda brutal", "Brutal Path", [
    ["Sutiles", "+1 al daño.", "Un crítico da al objetivo 1 nivel de cansancio.", "Si dejas a alguien a 0 puntos de golpe, puedes atacar otra vez con tu acción adicional.", "+2d4 al daño contra quien ya hayas herido con esta arma."],
    ["Cuerpo a cuerpo, no Sutiles", "+1 al daño.", "+1d4 al daño en los críticos.", "Cuando te impactan en cuerpo a cuerpo, puedes usar tu reacción para hacer 1d4 de daño al atacante.", "Puedes restar 1d4 al ataque para sumar 1d4 al daño."],
    ["A distancia", "+1 al daño.", "Un crítico da desventaja al objetivo en su siguiente ataque.", "Si impactas, las criaturas en una línea de 15 pies tras el objetivo sufren 1d4 perforante.", "El objetivo sangra: 1d4 al inicio de su turno, salvo que supere una salvación de Constitución CD 12."]
  ]],
  ["Senda veloz", "Swift Path", [
    ["Sutiles", "Desenvainar y envainar no te cuesta nada.", "Al impactar, tu velocidad sube 15 pies hasta el final del turno.", "+1d4 a la iniciativa.", "Tras impactar, los ataques de oportunidad contra ti tienen desventaja hasta tu siguiente turno."],
    ["Cuerpo a cuerpo, no Sutiles", "Desenvainar y envainar no te cuesta nada.", "+1d4 al daño en los ataques de oportunidad.", "Con tu reacción sumas 1d4 a la CA contra un ataque cuerpo a cuerpo.", "Puedes cambiar un ataque por Destrabarse o Correr."],
    ["A distancia", "Desenfundar y guardar no te cuesta nada.", "Ignoras lo que suma a la CA una reacción, como Escudo o Parada.", "Con tu reacción restas 1d4 al daño de un ataque a distancia que recibas.", "Tienes un ataque de oportunidad contra el enemigo que salga de tu línea de visión."]
  ]]
];
