# Armería y Botica Ampliadas (Armas y Armaduras Ampliadas)

Módulo de Foundry VTT (v13–14) para **dnd5e 6.1** (reglas 2014) que trae todas las armas, armaduras, escudos,
munición y propiedades de **Expanded Weapons & Armor [5E]** (GM Binder), también las armas del manual con sus
propiedades nuevas, y las de **Armour, Items, and Weapons Galore** (Michael Williams) y **The Asinine Armory**
(Christopher Zito) adaptadas sobre esa base, con sus reglas funcionando solas. Suma además *Locked & Loaded*, *Arcane
Artillery: Grit N' Glory*, *Goblin Arsenal*, *Forged in Magic: REFORGED*, *Materials of the Realms*, *Nybor's Tome of
Enchantments*, *Enchanted Ammunition*, *Legendary Locker*, *The Gunpowder Codex*, *Faz Bindlestick's Guide to Firearms* y otros suplementos. Los objetos se llaman en español si
Foundry está en español, y en inglés si no.

## Instalación

1. Descomprime `armas-ampliadas.zip` en `Data/modules/` (tiene que quedar `Data/modules/armas-ampliadas/module.json`).
2. Activa el módulo en el mundo. Al entrar el DJ, los compendios se llenan solos (carpeta «Armas y Armaduras Ampliadas»).
3. Abre **Ajustes del módulo → Actualizar armas de las fichas** para pasar las armas que ya llevan los personajes
   (una casilla por objeto, con lo que cambia en reglas), o usa **Actualizar armas (Armas Ampliadas)** en el menú de la
   cabecera de una ficha para hacerlo al momento con esa sola ficha (DJ).

## Qué trae

- **Compendios completos**: **746 armas** (simples, marciales, avanzadas y exóticas), **146 armaduras y escudos**, **481 municiones**, **887 objetos y consumibles**, **343 materiales, kits y runas**, **557 paquetes de equipo**, **43 conjuros**, **15 tablas aleatorias** y un **Manual interactivo** con páginas divididas por categoría y un manual aparte del Herbolario y *enrichers* nativos de `dnd5e` (`&Reference[...]`, `[[/damage]]`, `[[/save]]`, `[[/check]]`, `[[/tool]]`, `[[/heal]]`). Incluye *Forged in Magic: REFORGED (Arcanis 5E)*.
- **Arma improvisada**: para lo que se coja del entorno. Al atacar se elige el objeto, el dado (1d4–1d12), el tipo de daño, si se arroja y las propiedades que conceda el DJ —cualquiera de las del módulo, y funcionan—; el DJ lo ve en privado en el chat.
- **La Forja, Mercaderes y Botín**: taller de **9 pestañas** (Mejoras, Encantar, Arcanos, Nybor, Piedras rúnicas, Marcas de Arma, Materiales, Munición especial y Tienda) con buscadores, filtros «Solo lo que puedo pagar» y reversión individual; además de generadores de **Mercaderes** y **Botín** por grado de encuentro.
- **Barra integrada estilo BG3**: con *BG3 Inspired HUD* activo, el botón «Armas» de su columna derecha cambia su barra central por la de armas, en el mismo sitio y con la misma altura, casillas, colores y contadores que BG3 (sigue el tema que tengas puesto). Cada arma es un bloque de casillas: el ataque con la imagen del arma (bonificador arriba a la izquierda, munición o carga arriba a la derecha), sus acciones con su propio icono (dorado acción, verde adicional, morado reacción) y la munición elegida. Los bordes avisan: ámbar fiabilidad baja, rojo sin carga o encasquillada. Con − y + (en la esquina, al pasar el ratón) eliges el tamaño de las casillas: Como BG3, Grande (por defecto, 2 filas en la misma altura), Muy grande o Enorme. Al pasar el ratón, la ficha del arma como las de BG3 (ataque, daño, propiedades, Mejoras y Marcas, estado del arma de fuego). Clic derecho en una casilla: detalles del arma (mejoras, carga, fiabilidad, renombrar, guardar). A la izquierda, la CA, las manos ocupadas, los avisos (intoxicación, adicción) y las herramientas; el arsenal se abre en una bandeja encima de la barra. Sin BG3, el panel propio flota sobre la barra de macros.
- **Manos**: cada arma o escudo ocupa sus manos (dos manos 2, una mano o escudo 1, ajustado al cuerpo 0). Un personaje tiene 2, o 4 si tiene un rasgo de brazos de más («Brazos secundarios», «Secondary Arms»…), y se puede fijar a mano con un clic en el contador de manos del HUD. Al equipar solo se guarda lo que no cabe, y el arsenal te dice antes qué se guardaría. El golpe desarmado, los ataques naturales (Mordisco, Garras, Bite, Claws…) y lo marcado «No ocupa mano» cuentan 0; un arma a distancia que no cabe (el arco con la espada en la mano) queda **de reserva** en vez de dar conflicto.
- **Conjuntos de armas I / II**, como en BG3: un botón junto a la CA guarda lo que llevas en la mano y equipa el otro conjunto (por ejemplo, espada y escudo ↔ arco largo).
- **Galore**: 60 armas más (14 **exóticas**, variantes con nombre propio de las que ya traía Expanded), 4 armaduras,
  3 escudos, Balas de metal y el Virote de draconita, y un compendio **Equipo** con bombas, trampas, el silbato de la
  muerte y las placas de acero (con sus salvaciones y plantillas).
- **Asinine**: 56 armas más (11 exóticas, 13 armas de fuego, el cañón, la balista de mano, naipes, bumerán, ancla…),
  6 municiones nuevas (cartuchos de fusil y de escopeta, granadas de lanzador, balas de cañón, virotes de balista,
  arpones) y la **munición especial** (12 tipos que cambian el tipo de daño, hecha en la Forja).
- **362 propiedades** registradas en dnd5e (casi todas las de arma actúan solas: efectos en la tirada, modos de
  ataque, actividades o efectos; salen en la hoja y en las tarjetas como las oficiales), la **categoría Avanzada** (la competencia marcial la incluye) y la **categoría Exótica** (competencia
  propia «Armas exóticas», o la marcial con un ajuste).
- **Armas de fuego de Galore y Asinine**: capacidad (disparos cargados), fallo (la pifia la encasquilla y saca una
  tarjeta con Reparar; las de Asinine se arreglan sin prueba), Recargar y Reparar desde la ficha, el panel o el chat.
- **Locked & Loaded**: cargador, fiabilidad, calidad, marcas, aceites, mods y modos de fuego (Automática repite dados
  gastando balas; Ráfaga reparte el daño entre varios objetivos; Dispersión salpica a la criatura de al lado).
- **Faz Bindlestick's Guide to Firearms (v1.77.0)**: sistema modular completo (`buildFazFirearm`) con 5 clases, 6 mecanismos, 12 materiales de cuerpo (7 maderas + 5 metales, incluido *Cobre forjado de Mechanus*, compatibles también con **arcos y ballestas** en la Forja), 5 cañones, 5 culatas, 21 accesorios, 20 armas de muestra, 14 municiones (con conos nativos en *Cerámico* y *Aliento de dragón*), 6 objetos tácticos, 9 dotes jugables en el compendio de equipo y constructor modular integrado en el Banco de Armero.
- **Arcane Artillery** (Definitive Edition): acción **Apuntar** (+1/+2) con sus accesorios (culata, empuñaduras, miras,
  freno de boca, cañones), Ráfaga y Automática en línea o a un objetivo con su límite por ronda, Multidisparo,
  Desgarradora, Culatazo, Carga lenta (una bala por recarga), cerrojo/palanca/corredera tras cada disparo y el riel como
  requisito de los accesorios.
- **Palabras clave de Asinine** automatizadas: A medida (Reconfigurar pregunta el tipo de daño), Acorralar (tirada
  enfrentada), Sujeta (desventaja en Juego de manos, no te desarman), Escudo (+n CA), Explosiva, Gancho, Elevar y
  Retorno como actividades, Chatarra como modo de ataque y Retroceso como aviso.
- **Arma de monje** (competencia, Destreza y dado de Artes marciales), **Asta** (golpe con el otro extremo con
  Maestro de armas de asta), **Obra maestra** en la Forja, Exigente, Bloquear, Ráfaga, Afianzado, Ki y Separada.
- **Motor de propiedades** enganchado a las tiradas de dnd5e (vale con Midi-QOL y AC5e):
  - Modos de ataque nuevos, como «a dos manos»: **Con impulso** (dados de Impulso), **Montado**, **Ataque de
    oportunidad** (Adaptable) y **Bajo el agua** (Liquidadora).
  - Ventajas y desventajas (Perforadora, Voluminosa, Veloz, pesadas en manos pequeñas), Sortea escudos, Ágil,
    Engorrosa, Difícil de manejar (un ataque por turno), pólvora mojada.
  - Dados extra (Ejecutora, Montada, y en crítico Brutal, Aplastante, Desgarradora, Penetrante, Liquidadora), Diestra,
    Demoledora, daño de Elemental/Exótica/Matadora, mayal cuádruple, armadura de adamantina contra críticos.
  - Efectos al impactar (Bendita, Cegadora, Entorpecedora, Distractora), Defensiva y Parada (efecto «Guardia»),
    tirada enfrentada de Desarmar y Arrastrar, Luminosa en el token.
  - Motivos y avisos al pie de cada tirada.
- **Panel de armas del token**, encima de la barra de macros: las armas equipadas del token seleccionado con su daño,
  sus propiedades (icono y regla al pasar el ratón), un botón por modo de ataque (una mano, dos manos, **Con
  impulso**, Montado…), sus acciones (flexible, desarmar, desviar…) y su estado (mojada, luz, ventaja de Veloz, ya
  usada este turno, material). La cabecera lleva la CA con la Guardia y la Forja. Se puede ocultar (ajuste de cada
  jugador).
- **Icono propio** para cada arma, armadura, escudo, munición y conjuro, y **propiedades con icono y regla** en las
  descripciones, en la hoja del objeto y en las tarjetas.
- **Tarjetas de chat al estilo dnd5e** (Desarmar y Arrastrar con la imagen del arma, lluvia, encantamiento) y los
  avisos de las tiradas como suplementos.
- **Forja** (martillo en la cabecera de la hoja y en los controles de la escena, entre las herramientas de los tokens): encantamientos (E), versiones de adamantina, plata, mithral y obra
  maestra, y munición especial; enseña la bolsa, el coste y cómo quedará el objeto antes de pulsar.
- **Recubrir armas**: aceites, 19 hierbas y venenos de herida desde un solo botón del panel, con lo que les queda a la vista y su salvación en el chat al impactar.
- **Herbolario y Botica** (**Shift + B**): 293 hierbas, plantas y hongos (Hamund y sus ampliaciones, y Amethyst Dragon), Herbal Medicine, Medica Plantarum, bebidas, toxicidad y adicciones. Lo que se forrajea o se halla llega **sin identificar**: se reconoce en un descanso, con Naturaleza o Supervivencia (1 intento en el corto, 3 en el largo), y el panel de armas avisa de cuántas quedan.
- **Pruebas del módulo** (ajustes): comprueban en tu mundo, con un personaje temporal, que todo funciona, y dan un informe para copiar.
- **Conjuros revisados**: Piel de corteza, Armadura de mago, Semblante inspirador y Favor de otro mundo.
- **Regla opcional** de armas de fuego comunes (ajuste).
- Con **Expedición por Chult**: la lluvia intensa moja la pólvora, los alijos pueden traer algo del arsenal, y lo que se forrajea (desde su 1.53.0) llega a este Herbolario.
- Con **Midi-QOL, DAE y AC5e**: las ventajas y desventajas usan los campos de dnd5e 6. Las que dependen de una condición (luz tenue, contra veneno…) necesitan AC5e.

## API

`ArmasAmpliadas.openForge(actor)`, `openStyleFinder(actor, mercader)`, `openRivals(actor)`, `openUpdate()`, `openDiagnostics()`, `herbolario.openHerbalism(actorId, { tab })`, `enchant(actor, objeto, propiedad, tipo)`,
`applyMaterial(objeto, material)`, `setWet(objeto, true|false)`, `toggleGlow(objeto)`, `syncPacks({ force: true })`,
`renderHud()`, `reload(objeto)`, `repair(actor, objeto)`.

## Créditos

Contenido de *Expanded Weapons & Armor [5E]* (GM Binder) de u/haimurashoichi, con arte de portada de Kyle van Wyk y
créditos a Ghostfire Gaming; el autor permite usarlo en homebrew propio. *Armour, Items, and Weapons Galore* de Michael
Williams y *The Asinine Armory* de Christopher Zito, adaptados sobre esa base. Traducción y automatización para esta mesa.
Módulo para uso privado de la mesa.

## Vocabulario oficial y atribución

Los textos usan el vocabulario de reglas oficial del SRD 5.1 en español y en inglés (ver [`docs/glosario-srd.md`](docs/glosario-srd.md)).

Esta obra incluye materiales extraídos del Documento de referencia del sistema 5.1 («SRD 5.1») de Wizards of the Coast LLC, disponible en https://dnd.wizards.com/resources/systems-reference-document. El SRD 5.1 tiene la licencia Creative Commons Atribución 4.0 Internacional, disponible en https://creativecommons.org/licenses/by/4.0/legalcode.es.

*This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.*
