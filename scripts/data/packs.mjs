/**
 * Paquetes de equipo de *40+ Equipment Packs* (B.A. Morrier - Dungeon Masters Guild).
 * Cada paquete se construye en el compendio `paquetes` como un contenedor (`type: "container"`)
 * con sus objetos reales dentro (`system.container`), reemplazando armas, armaduras, escudos,
 * munición y equipo táctico por las versiones ampliadas del módulo cuando encajan temáticamente.
 */

export const PACK_EXTRA_GEAR = Object.freeze([
  { id: "moonrod", en: "Moonrod", es: "Vara lunar", cost: 10, weight: 1, kind: "consumable", subtype: "trinket", folder: "gear", book: "packs",
    use: { type: "utility", range: "self" } },
  { id: "winter-clothing", en: "Winter clothing", es: "Ropa de invierno", cost: 5, weight: 10, kind: "equipment", folder: "gear", book: "packs" },
  { id: "horse-kit", en: "Horse kit", es: "Equipo de monta completo", cost: 85, weight: 75, kind: "equipment", folder: "gear", book: "packs" },
  { id: "rope-kit", en: "Rope kit", es: "Kit de cuerdas", cost: 15, weight: 10, kind: "equipment", folder: "gear", book: "packs" }
]);

const I = {
  bag: "icons/commodities/cloth/cloth-roll-worn-blue.webp",
  pouch: "icons/containers/bags/pouch-leather-green.webp",
  chest: "icons/containers/bags/pouch-leather-green.webp",
  book: "icons/sundries/books/book-red-exclamation.webp",
  fire: "icons/sundries/lights/torch-brown-lit.webp",
  light: "icons/sundries/lights/torch-brown-lit.webp",
  scroll: "icons/sundries/books/book-red-exclamation.webp",
  coins: "icons/commodities/tech/cog-bronze.webp",
  shield: "icons/equipment/shield/round-wooden-boss-steel-brown.webp",
  sword: "icons/weapons/swords/sword-guard-brown.webp",
  net: "icons/magic/control/debuff-chains-ropes-net-white.webp",
  trap: "icons/commodities/tech/metal-jaws.webp",
  skull: "icons/commodities/bones/skull-hollow-brown-red.webp",
  tankard: "icons/commodities/materials/liquid-orange.webp",
  anchor: "icons/sundries/survival/climbing-anchor-steel-grey.webp",
  compass: "icons/magic/perception/eye-ringed-glow-angry-teal.webp",
  clock: "icons/commodities/tech/cog-steel.webp",
  paw: "icons/sundries/survival/leather-strap-brown.webp",
  sun: "icons/magic/holy/prayer-hands-glowing-yellow.webp",
  chains: "icons/magic/control/debuff-chains-shackles-movement-blue.webp",
  quiver: "icons/weapons/ammunition/arrows-war-quivers.webp",
  rope: "icons/commodities/metal/clasp-steel-braid.webp",
  cloth: "icons/commodities/cloth/cloth-roll-worn-blue.webp",
  leather: "icons/sundries/survival/leather-strap-brown.webp",
  oil: "icons/commodities/materials/liquid-orange.webp",
  spike: "icons/commodities/metal/fragments-steel-barbed.webp",
  hammer: "icons/weapons/hammers/hammer-double-sledge-engraved.webp",
  shovel: "icons/tools/hand/shovel-spade-steel-grey.webp",
  cards: "icons/sundries/gaming/playing-cards.webp",
  dice: "icons/sundries/gaming/playing-cards-grey.webp",
  wood: "icons/commodities/wood/kindling-stick-brown.webp",
  pole: "icons/commodities/wood/wood-pole.webp",
  cog: "icons/commodities/tech/cog-steel.webp",
  hook: "icons/sundries/survival/climbing-anchor-steel-grey.webp",
  potion: "icons/magic/life/heart-area-circle-red-green.webp",
  wand: "icons/magic/symbols/star-yellow.webp",
  cloak: "icons/equipment/back/cloak-collared-purple-gold.webp",
  clothes: "icons/equipment/chest/shirt-collared-brown.webp",
  vestments: "icons/equipment/chest/breastplate-quilted-brown.webp"
};


export const STD_DESC = Object.freeze({
  backpack: {
    es: "Mochila de cuero resistente con capacidad para 1 pie cúbico o hasta 30 lb de equipo. También puedes atar objetos como sacos de dormir o cuerdas en el exterior.",
    en: "A sturdy leather pack capable of holding 1 cubic foot or up to 30 pounds of gear. You can also strap items such as a bedroll or rope to the outside."
  },
  sack: {
    es: "Saco de lona capaz de albergar 1 pie cúbico o hasta 30 lb de objetos o víveres.",
    en: "A canvas sack that can hold 1 cubic foot or 30 pounds of gear."
  },
  "waterproof-sack": {
    es: "Saco tratado con cera y brea para mantener secos mapas, pergaminos o pólvora bajo la lluvia o al cruzar ríos.",
    en: "A waxed and pitched sack designed to keep maps, parchment, or powder dry in heavy rain or river crossings."
  },
  pouch: {
    es: "Bolsa de tela o cuero que se sujeta al cinturón y puede contener hasta 1/5 de pie cúbico o 6 lb de equipo (hasta 300 monedas).",
    en: "A cloth or leather pouch that fastens to a belt and holds up to 1/5 cubic foot or 6 pounds of gear (up to 300 coins)."
  },
  bedroll: {
    es: "Manta acolchada enrollable con correas de cuero para dormir al raso con un mínimo de abrigo.",
    en: "A padded roll with leather straps for sleeping outdoors with basic warmth."
  },
  blanket: {
    es: "Manta gruesa de lana para resguardarse del frío nocturno en campamentos o viajes.",
    en: "A thick wool blanket for warmth while resting or traveling in cold weather."
  },
  tent: {
    es: "Tienda de campaña sencilla de lona con varillas y estacas que proporciona cobijo a dos criaturas Medianas.",
    en: "A simple canvas shelter with poles and stakes that sleeps two Medium creatures."
  },
  rations: {
    es: "Alimentos secos listos para viajar —cecina, frutos secos, galleta dura y fruta deshidratada— suficientes para sustentar a una persona durante un día.",
    en: "Compact dry foods suitable for extended travel, including jerky, dried fruit, hardtack, and nuts, enough for one person for a day."
  },
  waterskin: {
    es: "Odre de cuero impermeable con capacidad para 4 pintas de líquido, equivalente al suministro básico diario de agua.",
    en: "A leather flask capable of holding 4 pints of liquid."
  },
  tinderbox: {
    es: "Pequeño recipiente con pedernal, eslabón y yesca seca. Encender una antorcha, vela o linterna cuesta 1 acción; encender una hoguera lleva 1 minuto.",
    en: "A small container holding flint, fire steel, and dry tinder. Lighting a torch, candle, or lantern takes an action; lighting any other fire takes 1 minute."
  },
  torch: {
    es: "Arde durante 1 hora proyectando luz brillante en un radio de 20 pies y luz tenue 20 pies más. Si atacas con una antorcha encendida, inflige 1 punto de daño por fuego al impactar.",
    en: "Burns for 1 hour, shedding bright light in a 20-foot radius and dim light for an additional 20 feet. If you make a melee attack with a burning torch and hit, it deals 1 fire damage."
  },
  candle: {
    es: "Arde durante 1 hora emitiendo luz brillante en un radio de 5 pies y luz tenue 5 pies adicionales.",
    en: "Burns for 1 hour, shedding bright light in a 5-foot radius and dim light for an additional 5 feet."
  },
  "hooded-lantern": {
    es: "Emite luz brillante en un radio de 30 pies y luz tenue 30 pies más durante 6 horas por cada pinta de aceite. Como acción puedes bajar la capucha para reducir la luz a 5 pies de luz tenue.",
    en: "Casts bright light in a 30-foot radius and dim light for an additional 30 feet, burning for 6 hours on 1 pint of oil. As an action, you can lower the hood, reducing the light to dim light in a 5-foot radius."
  },
  "oil-flask": {
    es: "Como acción puedes arrojar el frasco hasta 20 pies (improvisado); al prenderlo inflige 5 de daño por fuego a la criatura cubierta o en un área de 5 pies durante 2 asaltos. También sirve como combustible de linterna para 6 horas.",
    en: "As an action, you can splash or throw the oil up to 20 feet. If lit, a covered creature takes 5 fire damage, or a 5-foot area burns for 2 rounds dealing 5 fire damage. Also fuels a lantern for 6 hours."
  },
  "hempen-rope": {
    es: "Cuerda de cáñamo de 50 pies resistente (CA 11, 2 PG; CD 17 de Fuerza para romperla).",
    en: "50 feet of sturdy hempen rope (AC 11, 2 hit points; DC 17 Strength check to burst)."
  },
  "hempen-rope-25": {
    es: "Tramo corto de 25 pies de cuerda de cáñamo, práctico para amarres rápidos o descensos breves (2 PG; CD 17 de Fuerza para romperla).",
    en: "A compact 25-foot length of hempen rope for quick rigging or short descents (2 hit points; DC 17 Strength check to burst)."
  },
  "silk-rope": {
    es: "Cuerda de seda trenzada de 50 pies, ligera y manejable (2 PG; CD 17 de Fuerza para romperla).",
    en: "50 feet of lightweight braided silk rope (2 hit points; DC 17 Strength check to burst)."
  },
  string: {
    es: "Cordel fino de 10 pies ideal para tender trampas de aviso, atar campanillas o asegurar paquetes ligeros.",
    en: "10 feet of thin string useful for tripwires, alarm bells, or tying light bundles."
  },
  "measuring-cord": {
    es: "Cordel de 20 pies anudado cada pie para medir distancias, profundidades o dimensiones de salas sin hacer ruido.",
    en: "20 feet of cord knotted at 1-foot intervals for quietly measuring distances, depths, or room dimensions."
  },
  "ball-bearings": {
    es: "Como acción puedes esparcir estas 1.000 bolas metálicas cubriendo un cuadrado de 10 pies de lado. Quien cruce el área debe superar una salvación de Destreza CD 10 o caer derribado (puede moverse a mitad de velocidad sin riesgo).",
    en: "As an action, you can spill these tiny metal balls to cover a level 10-foot-square area. A creature moving across the covered area must succeed on a DC 10 Dexterity saving throw or fall prone (moving at half speed avoids the check)."
  },
  bell: {
    es: "Pequeña campanilla metálica que puede atarse a un cordel como alarma improvisada o usarse para hacer señales.",
    en: "A small metal bell that can be tied to string as an improvised alarm or used for signaling."
  },
  crowbar: {
    es: "Palanca de hierro que otorga ventaja en las pruebas de Fuerza en las que el apalancamiento resulte útil (como forzar puertas o abrir cofres).",
    en: "Using a crowbar grants advantage on Strength checks where the crowbar's leverage can be applied."
  },
  hammer: {
    es: "Martillo utilitario para clavar pitones, estacas o realizar reparaciones de campaña (no es un arma marcial).",
    en: "A utility hammer for driving pitons, stakes, or performing field repairs."
  },
  piton: {
    es: "Clavo metálico con argolla que se hinca en piedra o madera para asegurar cuerdas durante una escalada.",
    en: "A metal spike with an eye loop driven into stone or wood to anchor climbing ropes."
  },
  "iron-spike": {
    es: "Clavo grueso de hierro útil para trabar puertas, sujetar cuerdas o improvisar cuñas en mazmorras.",
    en: "A heavy iron spike useful for wedging doors shut or anchoring ropes in dungeons."
  },
  "wooden-spike": {
    es: "Estaca de madera afilada para fijar tiendas, marcar senderos o combatir criaturas vulnerables como vampiros.",
    en: "A sharpened wooden stake used to secure tents, mark trails, or ward off undead such as vampires."
  },
  manacles: {
    es: "Grilletes metálicos ajustables para criaturas Pequeñas o Medianas. Escapar requiere una prueba de Destreza CD 20; romperlos exige Fuerza CD 20 y abrirlos con herramientas de ladrón CD 15. Incluyen una llave.",
    en: "Metal restraints that bind a Small or Medium creature. Escaping requires a DC 20 Dexterity check, breaking them takes a DC 20 Strength check, and picking the lock takes a DC 15 check with thieves' tools. Comes with one key."
  },
  lock: {
    es: "Cerradura mecánica con llave. Sin llave, abrirla requiere superar una prueba de Destreza CD 15 usando herramientas de ladrón.",
    en: "A mechanical lock with a key. Without the key, picking it requires a successful DC 15 Dexterity check using thieves' tools."
  },
  "mess-kit": {
    es: "Caja metálica compacta con taza, plato hondo, cubiertos y una pequeña sartén que sirve también de tapa.",
    en: "A compact tin box containing a cup, plate, simple cutlery, and a small pan that doubles as a lid."
  },
  soap: {
    es: "Pastilla de jabón para higiene personal o limpiar aceite, sangre y hollín del equipo.",
    en: "A bar of soap for personal hygiene or cleaning oil, blood, and soot off gear."
  },
  "iron-pot": {
    es: "Olla de hierro fundido con capacidad para 1 galón, apta para cocinar sobre fuego abierto.",
    en: "A sturdy cast-iron pot that holds 1 gallon and can be used directly over an open campfire."
  },
  "grappling-hook-std": {
    es: "Garfio metálico de múltiples púas para anudarlo al extremo de una cuerda y engancharlo en cornisas, almenas o ramas.",
    en: "A multi-pronged iron hook tied to a rope for catching onto ledges, battlements, or branches."
  },
  shovel: {
    es: "Pala resistente con mango de madera para excavar trincheras, tumbas, hoyos de fogata o desenterrar tesoros.",
    en: "A sturdy spade with a wooden handle for digging trenches, camp pits, or buried caches."
  },
  "signal-whistle": {
    es: "Silbato metálico agudo cuyo sonido se distingue con claridad a varios cientos de pies de distancia.",
    en: "A shrill metal whistle whose piercing note can be heard clearly across hundreds of feet."
  },
  chalk: {
    es: "Barra de tiza blanca para marcar paredes, señalar bifurcaciones en mazmorras o dejar mensajes rápidos.",
    en: "A stick of white chalk for marking stone walls, dungeon intersections, or leaving quick signs."
  },
  mirror: {
    es: "Pequeño espejo de acero pulido, irrompible, útil para atisbar esquinas, hacer señales con el sol o evitar miradas petrificantes.",
    en: "A small polished steel mirror useful for peeking around corners, signaling with sunlight, or avoiding gaze attacks."
  },
  whetstone: {
    es: "Piedra abrasiva de grano fino para mantener afilados los filos de espadas, hachas y dagas.",
    en: "A fine-grained stone used to hone and maintain the edges of bladed weapons."
  },
  hourglass: {
    es: "Reloj de arena calibrado con precisión para medir intervalos fijos de tiempo (normalmente una hora).",
    en: "A calibrated sandglass used to measure fixed intervals of time accurately."
  },
  "magnifying-glass": {
    es: "Lente de aumento que otorga ventaja en pruebas de Inteligencia (Investigación) para examinar objetos diminutos o falsificaciones. También puede enfocar luz solar para encender fuego.",
    en: "A magnifying lens that grants advantage on ability checks made to appraise or inspect small or detailed items, and can focus sunlight to start a fire."
  },
  ink: {
    es: "Frasco de tinta negra de 1 onza, suficiente para escribir varias decenas de páginas o copiar pergaminos.",
    en: "A 1-ounce bottle of black ink, enough for dozens of pages of writing or scribing."
  },
  "ink-pen": {
    es: "Pluma de ave tallada para escribir con tinta sobre papel o pergamino.",
    en: "A shaped quill pen used with ink to write on paper or parchment."
  },
  parchment: {
    es: "Hoja de piel tratada, duradera y resistente al paso del tiempo, ideal para mapas, contratos o pergaminos.",
    en: "A durable sheet of prepared animal hide suited for maps, contracts, or spell scrolls."
  },
  paper: {
    es: "Hoja fina de papel fabricada con fibra vegetal, ligera y económica para notas y cartas.",
    en: "A thin sheet of plant-fiber paper, light and convenient for notes and letters."
  },
  "blank-journal": {
    es: "Cuaderno encuadernado en cuero con páginas en blanco para anotar diarios de viaje, pistas o bocetos.",
    en: "A leather-bound notebook with blank pages for travel logs, clues, or sketches."
  },
  "lore-book": {
    es: "Tomo encuadernado con crónicas, mitos, genealogías o tratados académicos de un campo del saber.",
    en: "A bound tome containing histories, legends, genealogies, or scholarly treatises on a field of lore."
  },
  "prayer-book": {
    es: "Devocionario portátil con oraciones, salmos y ritos cotidianos de una fe o templo.",
    en: "A portable book of prayers, hymns, and daily devotions for a faith or temple."
  },
  "holy-book": {
    es: "Texto sagrado fundamental que recoge los dogmas, parábolas y preceptos de una deidad.",
    en: "A sacred volume recording the core tenets, parables, and commandments of a deity."
  },
  spellbook: {
    es: "Tomo esencial para magos con 100 páginas de vitela encuadernadas en cuero donde anotar sus conjuros.",
    en: "An essential leather-bound tome with 100 vellum pages used by wizards to record their spells."
  },
  "map-case": {
    es: "Tubo cilíndrico de cuero con tapón que protege hasta diez hojas enrolladas de papel o pergamino frente a la humedad.",
    en: "A cylindrical leather case that protects up to ten rolled sheets of paper or parchment from moisture and damage."
  },
  "sand-bag": {
    es: "Pequeño saquito de arena fina usado por eruditos para secar tinta fresca o como contrapeso improvisado en mecanismos.",
    en: "A small bag of fine sand used to blot wet ink or as a quick counterweight for triggers and scales."
  },
  "drying-powder": {
    es: "Polvo absorbente fino para secar rápidamente tinta, humedad en documentos o restos de alquimia.",
    en: "Fine absorbent powder used to blot ink quickly or dry damp documents and equipment."
  },
  "alms-box": {
    es: "Pequeña caja con ranura superior para recoger donativos y limosnas destinadas al templo o los necesitados.",
    en: "A small slotted box used to collect charitable donations and offerings for a temple."
  },
  incense: {
    es: "Bloque compacto de resinas aromáticas y especias que al arder perfuma una estancia durante ceremonias y plegarias.",
    en: "A compressed block of aromatic resins burned during rituals, meditations, and prayers."
  },
  censer: {
    es: "Recipiente metálico suspendido de cadenas en el que se quema incienso durante procesiones y oficios religiosos.",
    en: "A chained metal vessel in which incense is burned during religious rites and processions."
  },
  vestments: {
    es: "Túnicas y estolas ceremoniales propias de sacerdotes y acólitos durante oficios religiosos.",
    en: "Ceremonial robes and stoles worn by priests and acolytes during religious services."
  },
  robes: {
    es: "Túnica amplia de tela cómoda, habitual entre eruditos, magos y viajeros en entornos templados.",
    en: "Loose-fitting cloth robes favored by scholars, spellcasters, and sages."
  },
  "common-clothes": {
    es: "Camisa, calzas y calzado sencillos y resistentes propios del día a día de artesanos y aldeanos.",
    en: "Simple, sturdy shirt, breeches, and shoes worn by everyday folk."
  },
  "traveler-clothes": {
    es: "Conjunto robusto de botas altas, pantalones reforzados, camisa y capa pensado para soportar largas jornadas de camino.",
    en: "Sturdy boots, reinforced trousers, shirt, and cloak built to withstand long journeys."
  },
  "fine-clothes": {
    es: "Atuendo de telas nobles, bordados cuidados y corte elegante adecuado para cortes, bailes o reuniones diplomáticas.",
    en: "Tailored garments of fine cloth and embroidery suited for noble courts and formal gatherings."
  },
  "poor-clothes": {
    es: "Prendas gastadas y remendadas que permiten pasar desapercibido en barrios bajos o entre mendigos.",
    en: "Worn, patched garments ideal for blending in among beggars or crowded slums."
  },
  cloak: {
    es: "Capa gruesa con capucha que protege del viento, la lluvia ligera y el polvo del camino.",
    en: "A heavy hooded cloak that shields the wearer from wind, light rain, and road dust."
  },
  helm: {
    es: "Casco de acero forjado que protege el cráneo y las sienes en combate o maniobras de asalto.",
    en: "A forged steel helmet that protects the skull and temples in battle."
  },
  "holy-symbol": {
    es: "Amuleto metálico con el emblema de una deidad. Un clérigo o paladín puede usarlo como foco de lanzamiento de conjuros llevándolo visible o sujeto en la mano.",
    en: "A metal amulet bearing a deity's emblem. A cleric or paladin can use it as a spellcasting focus while wearing it visibly or holding it."
  },
  "wooden-holy-symbol": {
    es: "Emblema sagrado tallado en madera que sirve como foco de lanzamiento de conjuros para clérigos y paladines.",
    en: "A carved wooden emblem of a deity usable as a spellcasting focus by clerics and paladins."
  },
  "holy-water": {
    es: "Como acción puedes arrojar el frasco hasta 20 pies (ataque a distancia improvisado con competencia). Inflige 2d6 de daño radiante a infernales y muertos vivientes.",
    en: "As an action, you can splash or throw the flask up to 20 feet as an improvised ranged weapon (you have proficiency). It deals 2d6 radiant damage to fiends and undead."
  },
  wine: {
    es: "Botella de vidrio sellada con corcho llena de vino común de taberna.",
    en: "A corked glass bottle filled with standard tavern wine."
  },
  rum: {
    es: "Botella de ron fuerte habitual entre marineros, corsarios y posadas portuarias.",
    en: "A bottle of strong rum favored by sailors, privateers, and dockside taverns."
  },
  "hip-flask": {
    es: "Petaca metálica curvada que cabe en un bolsillo o bota y contiene hasta medio litro de licor o agua.",
    en: "A curved metal flask sized for a pocket or boot, holding up to a pint of spirits or water."
  },
  "glass-bottle": {
    es: "Botella de vidrio grueso con tapón de corcho capaz de contener hasta 1,5 pintas de líquido.",
    en: "A thick glass bottle with a cork stopper holding up to 1.5 pints of liquid."
  },
  "empty-jug": {
    es: "Jarra de barro o cerámica vacía con capacidad para 1 galón de líquido.",
    en: "An empty clay or ceramic jug capable of holding 1 gallon of liquid."
  },
  perfume: {
    es: "Pequeño vial de esencia aromática para ocasiones formales o para disimular olores desagradables.",
    en: "A small vial of fragrant essence used for formal occasions or masking foul odors."
  },
  "healer-kit": {
    es: "Estuche con vendajes, tablillas y ungüentos (10 usos). Como acción puedes gastar un uso para estabilizar a una criatura con 0 puntos de golpe sin necesidad de prueba de Medicina.",
    en: "A leather pouch containing bandages, salves, and splints (10 uses). As an action, you can expend one use to stabilize a creature at 0 hit points without a Medicine check."
  },
  "climber-kit": {
    es: "Incluye pitones especiales, punteras metálicas, guantes y arnés. Como acción puedes anclarte; mientras estés anclado no puedes caer más de 25 pies ni subir a más de 25 pies del punto de anclaje.",
    en: "Includes special pitons, boot tips, gloves, and a harness. As an action, you can anchor yourself so you cannot fall more than 25 feet from the anchor point."
  },
  "fishing-tackle": {
    es: "Caña de madera desmontable, sedal de seda, anzuelos, plomos, flotadores y señuelos para pescar en ríos o costas.",
    en: "Includes a collapsible wooden rod, silk line, hooks, sinkers, bobbers, and lures for catching fish."
  },
  "thieves-tools": {
    es: "Lima pequeña, ganzúas, espejito con mango, tijeras finas y alicates. La competencia permite sumar el bonificador al abrir cerraduras o desarmar trampas.",
    en: "Includes a small file, lock picks, a small mirror on a handle, narrow-bladed scissors, and pliers. Proficiency lets you add your proficiency bonus to picking locks or disarming traps."
  },
  "woodcarver-tools": {
    es: "Cuchillos de tallar, gubias y escofina para trabajar madera, reparar astiles o fabricar flechas en campaña.",
    en: "Includes carving knives, gouges, and a small saw for shaping wood or crafting arrows in the field."
  },
  "forgery-kit": {
    es: "Tintas especiales, plumas, lacre, sellos y hojas variadas para imitar escrituras y falsificar documentos.",
    en: "Includes assorted inks, quills, sealing wax, stamps, and papers for replicating handwriting and documents."
  },
  "herbalism-kit": {
    es: "Tijeras, mortero, bolsitas y viales necesarios para identificar plantas y elaborar antídotos o pociones de curación.",
    en: "Includes clippers, a mortar and pestle, pouches, and vials needed to identify herbs and brew antitoxins or healing potions."
  },
  "calligrapher-supplies": {
    es: "Tintas de colores, plumillas finas y pergamino preparados para rotular mapas, cartas formales y manuscritos.",
    en: "Includes inks, fine nibs, and parchment for ornate lettering, formal letters, and cartography."
  },
  "gaming-set": {
    es: "Baraja ilustrada y dados equilibrados para pasar el rato en tabernas o guardias de campamento.",
    en: "A deck of illustrated cards and balanced dice for tavern games and camp downtime."
  },
  "dice-set": {
    es: "Juego de dados tallados en hueso o madera para apuestas y pasatiempos.",
    en: "A set of carved bone or wooden dice for wagers and games of chance."
  },
  flute: {
    es: "Instrumento musical de viento tallado en madera, ligero y fácil de transportar en una mochila.",
    en: "A lightweight wooden wind instrument easy to carry in a pack."
  },
  "arcane-focus": {
    es: "Varita, bastón o cristal preparado para canalizar energía arcana como foco de lanzamiento de conjuros de mago, hechicero o brujo.",
    en: "A wand, staff, or crystal crafted to channel arcane power as a spellcasting focus for sorcerers, warlocks, and wizards."
  },
  "animal-feed": {
    es: "Saco con heno y grano suficiente para alimentar a una montura o bestia de carga durante un día.",
    en: "A sack of oats and hay sufficient to feed one mount or pack animal for a day."
  },
  "bit-bridle": {
    es: "Arnés de cuero con bocado metálico y riendas para dirigir a una montura con seguridad.",
    en: "Leather headgear with a metal bit and reins for guiding a mount."
  },
  "riding-saddle": {
    es: "Silla de montar de cuero resistente que ayuda a mantener el equilibrio sobre una montura en combate o galope.",
    en: "A sturdy leather riding saddle that helps keep a rider seated during travel or combat."
  },
  saddlebags: {
    es: "Par de alforjas dobles de cuero que se colocan tras la silla de montar para transportar equipo adicional.",
    en: "Twin leather bags draped behind a saddle to carry extra provisions and gear."
  },
  "draft-horse": {
    es: "Documento sellado de establo que acredita la propiedad o alquiler pagado de un caballo de tiro.",
    en: "A stamped stable voucher representing paid ownership or hire of a draft horse."
  },
  donkey: {
    es: "Documento sellado de establo que acredita la propiedad o alquiler pagado de un asno o mula de carga.",
    en: "A stamped stable voucher representing paid ownership or hire of a donkey or mule."
  },
  "trade-goods": {
    es: "Fardo de mercancías comerciales —especias, tejidos o lingotes menores— valorado en 10 po para trueque o venta.",
    en: "A bundle of trade goods —such as spices, bolts of cloth, or minor ingots— valued at 10 gp."
  },
  basket: {
    es: "Cesta tejida de mimbre con asa capaz de contener 2 pies cúbicos o hasta 40 lb de carga ligera.",
    en: "A woven wicker basket holding up to 2 cubic feet or 40 pounds of light goods."
  },
  chain: {
    es: "Cadena de hierro de 10 pies muy resistente (10 PG; requiere una prueba de Fuerza CD 20 para romperla).",
    en: "10 feet of heavy iron chain (10 hit points; requires a DC 20 Strength check to burst)."
  },
  net: {
    es: "Red trenzada con plomos en los bordes, útil para pescar o atrapar presas pequeñas en combate.",
    en: "A weighted woven net suitable for fishing or entangling foes."
  },
  scabbard: {
    es: "Vaina de cuero y madera forrada que protege la hoja de una espada o daga y la sujeta al cinturón.",
    en: "A leather-wrapped sheath that protects a blade and secures it at the hip."
  },
  quiver: {
    es: "Carcaj cilíndrico de cuero con correa capaz de albergar hasta 20 flechas o virotes listos para disparar.",
    en: "A leather quiver with strap capable of holding up to 20 arrows or crossbow bolts."
  },
  trinket: {
    es: "Pequeño objeto curioso o recuerdo sin función práctica evidente pero con potencial valor sentimental o narrativo.",
    en: "A curious small keepsake or oddity with personal or story value."
  },
  "war-trophy": {
    es: "Recuerdo tomado de un enemigo vencido —un brazalete grabado, un collar o una insignia— como muestra de valor.",
    en: "A trophy taken from a fallen foe, such as an engraved bracelet, necklace, or crest."
  },
  "recognition-letter": {
    es: "Carta lacrada emitida por un oficial, gremio o noble que acredita los servicios prestados por el portador.",
    en: "A sealed letter issued by an officer, guild, or noble recognizing the bearer's deeds."
  },
  "throwing-rock": {
    es: "Piedra densa y redondeada seleccionada para arrojarla con fuerza o usarla como contrapeso.",
    en: "A dense, fist-sized stone selected for throwing or acting as a counterweight."
  }
});

export const STD_GEAR = Object.freeze({
  backpack: { en: "Backpack", es: "Mochila", type: "equipment", weight: 5, cost: 2, img: I.bag },
  sack: { en: "Canvas sack", es: "Saco de lona", type: "equipment", weight: 0.5, cost: 0.01, img: I.bag },
  "waterproof-sack": { en: "Waterproof sack", es: "Saco impermeable", type: "equipment", weight: 0.5, cost: 0.5, img: I.bag },
  pouch: { en: "Belt pouch", es: "Bolsa de cinturón", type: "equipment", weight: 1, cost: 0.5, img: I.pouch },
  bedroll: { en: "Bedroll", es: "Saco de dormir", type: "equipment", weight: 7, cost: 1, img: I.cloth },
  blanket: { en: "Blanket", es: "Manta", type: "equipment", weight: 3, cost: 0.5, img: I.cloth },
  tent: { en: "Two-person tent", es: "Tienda de campaña", type: "equipment", weight: 20, cost: 2, img: I.cloth },
  rations: { en: "Rations (1 day)", es: "Raciones (1 día)", type: "consumable", subtype: "food", weight: 2, cost: 0.5, img: I.tankard },
  waterskin: { en: "Waterskin", es: "Odre", type: "consumable", subtype: "food", weight: 5, cost: 0.2, img: I.leather },
  tinderbox: { en: "Tinderbox", es: "Yesquero", type: "equipment", weight: 1, cost: 0.5, img: I.fire },
  torch: { en: "Torch", es: "Antorcha", type: "consumable", subtype: "trinket", weight: 1, cost: 0.01, img: I.fire },
  candle: { en: "Candle", es: "Vela", type: "consumable", subtype: "trinket", weight: 0, cost: 0.01, img: I.light },
  "hooded-lantern": { en: "Hooded lantern", es: "Linterna sorda", type: "equipment", weight: 2, cost: 5, img: I.light },
  "oil-flask": { en: "Oil flask", es: "Frasco de aceite", type: "consumable", subtype: "trinket", weight: 1, cost: 0.1, img: I.oil },
  "hempen-rope": { en: "Hempen rope (50 ft)", es: "Cuerda de cáñamo (50 pies)", type: "equipment", weight: 10, cost: 1, img: I.rope },
  "hempen-rope-25": { en: "Hempen rope (25 ft)", es: "Cuerda de cáñamo (25 pies)", type: "equipment", weight: 5, cost: 0.5, img: I.rope },
  "silk-rope": { en: "Silk rope (50 ft)", es: "Cuerda de seda (50 pies)", type: "equipment", weight: 5, cost: 10, img: I.rope },
  string: { en: "String (10 ft)", es: "Cordel (10 pies)", type: "equipment", weight: 0, cost: 0.05, img: I.rope },
  "measuring-cord": { en: "Measuring cord (20 ft)", es: "Cordel de medir (20 pies)", type: "equipment", weight: 0.5, cost: 0.2, img: I.rope },
  "ball-bearings": { en: "Ball bearings (bag of 1,000)", es: "Bolas metálicas (bolsa de 1.000)", type: "consumable", subtype: "trinket", weight: 2, cost: 1, img: I.cog },
  bell: { en: "Bell", es: "Campanilla", type: "equipment", weight: 0, cost: 1, img: I.coins },
  crowbar: { en: "Crowbar", es: "Palanca", type: "equipment", weight: 5, cost: 2, img: I.spike },
  hammer: { en: "Hammer", es: "Martillo", type: "equipment", weight: 3, cost: 1, img: I.hammer },
  piton: { en: "Piton", es: "Pitón", type: "equipment", weight: 0.25, cost: 0.05, img: I.spike },
  "iron-spike": { en: "Iron spike", es: "Estaca de hierro", type: "equipment", weight: 0.5, cost: 0.1, img: I.spike },
  "wooden-spike": { en: "Wooden stake", es: "Estaca de madera", type: "equipment", weight: 0.5, cost: 0.05, img: I.wood },
  manacles: { en: "Manacles", es: "Grilletes", type: "equipment", weight: 6, cost: 2, img: I.chains },
  lock: { en: "Lock", es: "Cerradura", type: "equipment", weight: 1, cost: 10, img: I.chest },
  "mess-kit": { en: "Mess kit", es: "Útiles de cocina", type: "equipment", weight: 1, cost: 0.2, img: I.tankard },
  soap: { en: "Soap", es: "Jabón", type: "consumable", subtype: "trinket", weight: 0, cost: 0.02, img: I.cloth },
  "iron-pot": { en: "Iron pot", es: "Olla de hierro", type: "equipment", weight: 10, cost: 2, img: I.chest },
  "grappling-hook-std": { en: "Grappling hook", es: "Garfio de escalada", type: "equipment", weight: 4, cost: 2, img: I.hook },
  shovel: { en: "Shovel", es: "Pala", type: "equipment", weight: 5, cost: 2, img: I.shovel },
  "signal-whistle": { en: "Signal whistle", es: "Silbato de señal", type: "equipment", weight: 0, cost: 0.05, img: I.coins },
  chalk: { en: "Chalk (1 piece)", es: "Tiza (1 pieza)", type: "consumable", subtype: "trinket", weight: 0, cost: 0.01, img: I.scroll },
  mirror: { en: "Steel mirror", es: "Espejo de acero", type: "equipment", weight: 0.5, cost: 5, img: I.shield },
  whetstone: { en: "Whetstone", es: "Piedra de afilar", type: "equipment", weight: 1, cost: 0.01, img: I.spike },
  hourglass: { en: "Hourglass", es: "Reloj de arena", type: "equipment", weight: 1, cost: 25, img: I.clock },
  "magnifying-glass": { en: "Magnifying glass", es: "Lupa", type: "equipment", weight: 0, cost: 100, img: I.compass },
  ink: { en: "Ink (1 oz bottle)", es: "Tinta (frasco)", type: "consumable", subtype: "trinket", weight: 0, cost: 10, img: I.oil },
  "ink-pen": { en: "Ink pen", es: "Pluma de escribir", type: "equipment", weight: 0, cost: 0.02, img: I.scroll },
  parchment: { en: "Parchment (1 sheet)", es: "Pergamino (1 hoja)", type: "consumable", subtype: "trinket", weight: 0, cost: 0.1, img: I.scroll },
  paper: { en: "Paper (1 sheet)", es: "Papel (1 hoja)", type: "consumable", subtype: "trinket", weight: 0, cost: 0.2, img: I.scroll },
  "blank-journal": { en: "Blank journal", es: "Diario en blanco", type: "equipment", weight: 1, cost: 5, img: I.book },
  "lore-book": { en: "Book of lore", es: "Libro de saber", type: "equipment", weight: 5, cost: 25, img: I.book },
  "prayer-book": { en: "Prayer book", es: "Libro de plegarias", type: "equipment", weight: 5, cost: 25, img: I.book },
  "holy-book": { en: "Holy book", es: "Libro sagrado", type: "equipment", weight: 5, cost: 25, img: I.book },
  spellbook: { en: "Spellbook", es: "Libro de conjuros", type: "equipment", weight: 3, cost: 50, img: I.book },
  "map-case": { en: "Map or scroll case", es: "Estuche para mapas o pergaminos", type: "equipment", weight: 1, cost: 1, img: I.scroll },
  "sand-bag": { en: "Little bag of sand", es: "Saquito de arena", type: "equipment", weight: 0.5, cost: 0.01, img: I.bag },
  "drying-powder": { en: "Fine drying powder (1 lb)", es: "Polvo secante fino (1 lb)", type: "consumable", subtype: "trinket", weight: 1, cost: 1, img: I.scroll },
  "alms-box": { en: "Alms box", es: "Caja de limosnas", type: "equipment", weight: 1, cost: 5, img: I.chest },
  incense: { en: "Block of incense", es: "Bloque de incienso", type: "consumable", subtype: "trinket", weight: 0, cost: 1, img: I.fire },
  censer: { en: "Censer", es: "Incensario", type: "equipment", weight: 1, cost: 5, img: I.fire },
  vestments: { en: "Religious vestments", es: "Vestiduras religiosas", type: "equipment", weight: 4, cost: 5, img: I.vestments },
  robes: { en: "Robes", es: "Túnica", type: "equipment", weight: 4, cost: 1, img: I.vestments },
  "common-clothes": { en: "Common clothes", es: "Ropa común", type: "equipment", weight: 3, cost: 0.5, img: I.clothes },
  "traveler-clothes": { en: "Traveler's clothes", es: "Ropa de viajero", type: "equipment", weight: 4, cost: 2, img: I.clothes },
  "fine-clothes": { en: "Fine clothes", es: "Ropa elegante", type: "equipment", weight: 6, cost: 15, img: I.clothes },
  "poor-clothes": { en: "Poor clothes", es: "Ropa humilde", type: "equipment", weight: 3, cost: 0.1, img: I.cloth },
  cloak: { en: "Traveler's cloak", es: "Capa de viaje", type: "equipment", weight: 2, cost: 1, img: I.cloak },
  helm: { en: "Steel helm", es: "Yelmo de acero", type: "equipment", weight: 3, cost: 10, img: I.shield },
  "holy-symbol": { en: "Holy symbol (amulet)", es: "Símbolo sagrado (amuleto)", type: "equipment", weight: 1, cost: 5, img: I.sun },
  "wooden-holy-symbol": { en: "Wooden holy symbol", es: "Símbolo sagrado de madera", type: "equipment", weight: 0.5, cost: 1, img: I.sun },
  "holy-water": { en: "Holy water (flask)", es: "Agua bendita (frasco)", type: "consumable", subtype: "potion", weight: 1, cost: 25, img: I.sun },
  wine: { en: "Bottle of wine", es: "Botella de vino", type: "consumable", subtype: "food", weight: 1.5, cost: 1, img: I.tankard },
  rum: { en: "Bottle of rum", es: "Botella de ron", type: "consumable", subtype: "food", weight: 1.5, cost: 1, img: I.tankard },
  "hip-flask": { en: "Hip flask", es: "Petaca", type: "equipment", weight: 0.5, cost: 0.5, img: I.tankard },
  "glass-bottle": { en: "Glass bottle", es: "Botella de vidrio", type: "equipment", weight: 2, cost: 2, img: I.tankard },
  "empty-jug": { en: "Empty jug", es: "Jarra vacía", type: "equipment", weight: 4, cost: 0.02, img: I.tankard },
  perfume: { en: "Perfume (vial)", es: "Perfume (vial)", type: "consumable", subtype: "trinket", weight: 0, cost: 5, img: I.oil },
  "healer-kit": { en: "Healer's kit", es: "Útiles de sanador", type: "consumable", subtype: "trinket", uses: 10, autoDestroy: false, weight: 3, cost: 5, img: I.potion },
  "climber-kit": { en: "Climber's kit", es: "Kit de escalada", type: "equipment", weight: 12, cost: 25, img: I.hook },
  "fishing-tackle": { en: "Fishing tackle", es: "Aparejo de pesca", type: "equipment", weight: 4, cost: 1, img: I.anchor },
  "thieves-tools": { en: "Thieves' tools", es: "Herramientas de ladrón", type: "tool", subtype: "", weight: 1, cost: 25, img: I.cog },
  "woodcarver-tools": { en: "Woodcarver's tools", es: "Herramientas de tallista", type: "tool", weight: 5, cost: 1, img: I.wood },
  "forgery-kit": { en: "Forgery kit", es: "Kit de falsificación", type: "tool", subtype: "", weight: 5, cost: 15, img: I.scroll },
  "herbalism-kit": { en: "Herbalism kit", es: "Kit de herboristería", type: "tool", subtype: "", weight: 3, cost: 5, img: I.potion },
  "calligrapher-supplies": { en: "Calligrapher's supplies", es: "Suministros de calígrafo", type: "tool", weight: 5, cost: 10, img: I.scroll },
  "gaming-set": { en: "Gaming set (cards/dice)", es: "Juego de azar (naipes/dados)", type: "tool", subtype: "game", weight: 0.5, cost: 0.5, img: I.cards },
  "dice-set": { en: "Dice set", es: "Juego de dados", type: "tool", subtype: "game", weight: 0, cost: 0.1, img: I.dice },
  flute: { en: "Flute", es: "Flauta", type: "tool", weight: 1, cost: 2, img: I.pole },
  "arcane-focus": { en: "Arcane focus (wand/crystal)", es: "Foco arcano (varita/cristal)", type: "equipment", weight: 1, cost: 10, img: I.wand },
  "animal-feed": { en: "Animal feed (1 day)", es: "Forraje para montura (1 día)", type: "consumable", subtype: "food", weight: 10, cost: 0.05, img: I.paw },
  "bit-bridle": { en: "Bit and bridle", es: "Bocado y brida", type: "equipment", weight: 1, cost: 2, img: I.leather },
  "riding-saddle": { en: "Riding saddle", es: "Silla de montar", type: "equipment", weight: 25, cost: 10, img: I.leather },
  saddlebags: { en: "Saddlebags", es: "Alforjas", type: "equipment", weight: 8, cost: 4, img: I.bag },
  "draft-horse": { en: "Draft horse (voucher)", es: "Caballo de tiro (vale de establo)", type: "loot", weight: 0, cost: 50, img: I.paw },
  donkey: { en: "Donkey or mule (voucher)", es: "Asno o mula (vale de establo)", type: "loot", weight: 0, cost: 8, img: I.paw },
  "trade-goods": { en: "Trade goods (10 gp)", es: "Mercancías comerciales (10 po)", type: "loot", weight: 5, cost: 10, img: I.coins },
  basket: { en: "Basket", es: "Cesta", type: "equipment", weight: 2, cost: 0.4, img: I.bag },
  chain: { en: "Iron chain (10 ft)", es: "Cadena de hierro (10 pies)", type: "equipment", weight: 10, cost: 5, img: I.chains },
  net: { en: "Fishing / gladiator net", es: "Red de gladiador", type: "equipment", weight: 3, cost: 1, img: I.net },
  scabbard: { en: "Weapon scabbard", es: "Vaina para arma", type: "equipment", weight: 1, cost: 1, img: I.sword },
  quiver: { en: "Quiver", es: "Carcaj", type: "equipment", weight: 1, cost: 1, img: I.quiver },
  trinket: { en: "Curious trinket", es: "Baratija curiosa", type: "loot", weight: 0.2, cost: 1, img: I.coins },
  "war-trophy": { en: "War trophy (necklace/bracelet)", es: "Trofeo de guerra (collar/brazalete)", type: "loot", weight: 0.5, cost: 2, img: I.skull },
  "recognition-letter": { en: "Letter of recognition", es: "Carta de reconocimiento", type: "loot", weight: 0, cost: 0, img: I.scroll },
  "throwing-rock": { en: "Heavy throwing rock", es: "Piedra arrojadiza pesada", type: "consumable", subtype: "trinket", weight: 2, cost: 0, img: I.spike }
});

export const PACKS = Object.freeze([
  // ---------------- Paquetes iniciales alternativos (5) ----------------
  {
    id: "pack-burglar", folder: "starter", cost: 30, weight: 45, img: I.bag,
    en: "Burglar's Pack (Alternate)", es: "Paquete de ladrón (alternativo)",
    descEn: "Expanded burglar's kit with a backpack, 1,000 ball bearings, barbed caltrops, 10 ft of string, a bell, 5 candles, crowbar, hammer, 10 pitons, hooded lantern, 2 oil flasks, manacles, lock, 5 days of rations, tinderbox, waterskin, and 50 ft of hempen rope. Optional: add thieves' tools (+25 gp).",
    descEs: "Equipo ampliado de ladrón con mochila, 1.000 bolas metálicas, abrojos dentados del módulo, 10 pies de cordel, campanilla, 5 velas, palanca, martillo, 10 pitones, linterna sorda, 2 frascos de aceite, grilletes, cerradura, 5 días de raciones, yesquero, odre y 50 pies de cuerda de cáñamo. Opción: añade herramientas de ladrón (+25 po).",
    items: [
      { std: "backpack" }, { std: "ball-bearings" }, { gear: "barbed-caltrops" }, { std: "string" },
      { std: "bell" }, { std: "candle", qty: 5 }, { std: "crowbar" }, { std: "hammer" }, { std: "piton", qty: 10 },
      { std: "hooded-lantern" }, { std: "oil-flask", qty: 2 }, { std: "manacles" }, { std: "lock" },
      { std: "rations", qty: 5 }, { std: "tinderbox" }, { std: "waterskin" }, { std: "hempen-rope" }
    ]
  },
  {
    id: "pack-dungeoneer", folder: "starter", cost: 22, weight: 50, img: I.bag,
    en: "Dungeoneer's Pack (Alternate)", es: "Paquete de explorador de mazmorras (alternativo)",
    descEn: "Includes a backpack, crowbar, hammer, 10 pitons, 10 torches, tinderbox, 10 days of rations, 2 waterskins, and 50 ft of silk rope strapped to the side.",
    descEs: "Incluye mochila, palanca, martillo, 10 pitones, 10 antorchas, yesquero, 10 días de raciones, 2 odres y 50 pies de cuerda de seda atada al costado.",
    items: [
      { std: "backpack" }, { std: "crowbar" }, { std: "hammer" }, { std: "piton", qty: 10 },
      { std: "torch", qty: 10 }, { std: "tinderbox" }, { std: "rations", qty: 10 }, { std: "waterskin", qty: 2 },
      { std: "silk-rope" }
    ]
  },
  {
    id: "pack-explorer", folder: "starter", cost: 20, weight: 55, img: I.bag,
    en: "Explorer's Pack (Alternate)", es: "Paquete de explorador (alternativo)",
    descEn: "Includes a backpack, bedroll, mess kit, tinderbox, hooded lantern, 3 oil flasks, 10 iron spikes, 10 days of rations, 2 waterskins, and 50 ft of silk rope.",
    descEs: "Incluye mochila, saco de dormir, útiles de cocina, yesquero, linterna sorda, 3 frascos de aceite, 10 estacas de hierro, 10 días de raciones, 2 odres y 50 pies de cuerda de seda.",
    items: [
      { std: "backpack" }, { std: "bedroll" }, { std: "mess-kit" }, { std: "tinderbox" },
      { std: "hooded-lantern" }, { std: "oil-flask", qty: 3 }, { std: "iron-spike", qty: 10 },
      { std: "rations", qty: 10 }, { std: "waterskin", qty: 2 }, { std: "silk-rope" }
    ]
  },
  {
    id: "pack-priest", folder: "starter", cost: 50, weight: 25, img: I.sun,
    en: "Priest's Pack (Alternate)", es: "Paquete de sacerdote (alternativo)",
    descEn: "Includes a backpack, blanket, 10 candles, tinderbox, alms box, 2 blocks of incense, censer, clerical vestments, 2 days of rations, holy symbol, flask of holy water, bottle of wine (1 gp), and waterskin.",
    descEs: "Incluye mochila, manta, 10 velas, yesquero, caja de limosnas, 2 bloques de incienso, incensario, vestiduras religiosas, 2 días de raciones, símbolo sagrado, frasco de agua bendita, botella de vino (1 po) y odre.",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "candle", qty: 10 }, { std: "tinderbox" },
      { std: "alms-box" }, { std: "incense", qty: 2 }, { std: "censer" }, { std: "vestments" },
      { std: "rations", qty: 2 }, { std: "holy-symbol" }, { std: "holy-water" }, { std: "wine" }, { std: "waterskin" }
    ]
  },
  {
    id: "pack-scholar", folder: "starter", cost: 150, weight: 10, img: I.book,
    en: "Scholar's Pack (Alternate)", es: "Paquete de erudito (alternativo)",
    descEn: "Includes a backpack, book of lore, bottle of ink, ink pen, 10 sheets of parchment, little bag of sand, small knife (dagger), hourglass, and magnifying glass.",
    descEs: "Incluye mochila, libro de saber, frasco de tinta, pluma, 10 hojas de pergamino, saquito de arena, daga pequeña, reloj de arena y lupa.",
    items: [
      { std: "backpack" }, { std: "lore-book" }, { std: "ink" }, { std: "ink-pen" },
      { std: "parchment", qty: 10 }, { std: "sand-bag" }, { cat: "dagger" }, { std: "hourglass" }, { std: "magnifying-glass" }
    ]
  },

  // ---------------- Paquetes de clase y trasfondo (23) ----------------
  {
    id: "pack-acolyte", folder: "class", cost: 40, weight: 20, img: I.sun,
    en: "Acolyte's Pack", es: "Paquete de acólito",
    descEn: "Includes a backpack, blanket, holy symbol (amulet), prayer book, 10 candles, tinderbox, religious vestments, ink, ink pen, 5 sheets of parchment, belt pouch, 5 days of rations, and waterskin. Optional: add holy water (+20 gp).",
    descEs: "Incluye mochila, manta, símbolo sagrado, libro de plegarias, 10 velas, yesquero, vestiduras religiosas, tinta, pluma, 5 hojas de pergamino, bolsa de cinturón, 5 días de raciones y odre. Opción: añade agua bendita (+20 po).",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "holy-symbol" }, { std: "prayer-book" },
      { std: "candle", qty: 10 }, { std: "tinderbox" }, { std: "vestments" }, { std: "ink" },
      { std: "ink-pen" }, { std: "parchment", qty: 5 }, { std: "pouch" }, { std: "rations", qty: 5 }, { std: "waterskin" }
    ]
  },
  {
    id: "pack-artificer", folder: "class", cost: 50, weight: 35, img: I.cog,
    en: "Artificer's Pack", es: "Paquete de artífice",
    descEn: "Includes a backpack, blanket, hammer, 10 pitons, a moonrod, waterskin, 5 days of rations, woodcarver's tools, thieves' tools, tinker's field repair kit, and 2 curious trinkets. Optional: add alchemist's supplies (+50 gp) or smith's tools (+25 gp).",
    descEs: "Incluye mochila, manta, martillo, 10 pitones, vara lunar, odre, 5 días de raciones, herramientas de tallista, herramientas de ladrón, kit de reparación de armero del módulo y 2 baratijas curiosas.",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "hammer" }, { std: "piton", qty: 10 },
      { gear: "moonrod" }, { std: "waterskin" }, { std: "rations", qty: 5 },
      { std: "woodcarver-tools" }, { std: "thieves-tools" }, { gear: "firearm-repair-kit" }, { std: "trinket", qty: 2 }
    ]
  },
  {
    id: "pack-barbarian", folder: "class", cost: 10, weight: 40, img: I.bag,
    en: "Barbarian's Pack", es: "Paquete de bárbaro",
    descEn: "Includes a backpack, belt pouch, blanket, tinderbox, mess kit, soap, 10 torches, 5 days of rations, waterskin, and 50 ft of hempen rope.",
    descEs: "Incluye mochila, bolsa de cinturón, manta, yesquero, útiles de cocina, jabón, 10 antorchas, 5 días de raciones, odre y 50 pies de cuerda de cáñamo.",
    items: [
      { std: "backpack" }, { std: "pouch" }, { std: "blanket" }, { std: "tinderbox" },
      { std: "mess-kit" }, { std: "soap" }, { std: "torch", qty: 10 }, { std: "rations", qty: 5 },
      { std: "waterskin" }, { std: "hempen-rope" }
    ]
  },
  {
    id: "pack-beastrider", folder: "class", cost: 25, weight: 110, img: I.paw,
    en: "Beastrider's Pack", es: "Paquete de jinete de bestias",
    descEn: "Includes 5 days of animal feed, backpack, bedroll, belt pouch, bit and bridle, tinderbox, iron pot, mess kit, riding saddle, 50 ft of hempen rope, saddlebags, soap, 10 torches, 5 days of rations, and waterskin.",
    descEs: "Incluye 5 días de forraje, mochila, saco de dormir, bolsa de cinturón, bocado y brida, yesquero, olla de hierro, útiles de cocina, silla de montar, 50 pies de cuerda de cáñamo, alforjas, jabón, 10 antorchas, 5 días de raciones y odre.",
    items: [
      { std: "animal-feed", qty: 5 }, { std: "backpack" }, { std: "bedroll" }, { std: "pouch" },
      { std: "bit-bridle" }, { std: "tinderbox" }, { std: "iron-pot" }, { std: "mess-kit" },
      { std: "riding-saddle" }, { std: "hempen-rope" }, { std: "saddlebags" }, { std: "soap" },
      { std: "torch", qty: 10 }, { std: "rations", qty: 5 }, { std: "waterskin" }
    ]
  },
  {
    id: "pack-charlatan", folder: "class", cost: 40, weight: 25, img: I.cards,
    en: "Charlatan's Pack", es: "Paquete de charlatán",
    descEn: "Includes a backpack, blanket, gaming set, forgery kit, vial of perfume, hooded lantern, 2 flasks of oil, fine clothes, 2 days of rations, hip flask, and 2 trinkets.",
    descEs: "Incluye mochila, manta, juego de azar, kit de falsificación, vial de perfume, linterna sorda, 2 frascos de aceite, ropa elegante, 2 días de raciones, petaca y 2 baratijas.",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "gaming-set" }, { std: "forgery-kit" },
      { std: "perfume" }, { std: "hooded-lantern" }, { std: "oil-flask", qty: 2 }, { std: "fine-clothes" },
      { std: "rations", qty: 2 }, { std: "hip-flask" }, { std: "trinket", qty: 2 }
    ]
  },
  {
    id: "pack-chronicler", folder: "class", cost: 45, weight: 15, img: I.book,
    en: "Chronicler's Pack", es: "Paquete de cronista",
    descEn: "Includes a backpack, bedroll, map case, 2 vials of ink, 2 ink pens, 10 sheets of paper, 2 blank journals, 1 lb of drying powder, 20 ft of measuring cord, 5 days of rations, and waterskin.",
    descEs: "Incluye mochila, saco de dormir, estuche para mapas, 2 frascos de tinta, 2 plumas, 10 hojas de papel, 2 diarios en blanco, 1 lb de polvo secante, 20 pies de cordel de medir, 5 días de raciones y odre.",
    items: [
      { std: "backpack" }, { std: "bedroll" }, { std: "map-case" }, { std: "ink", qty: 2 },
      { std: "ink-pen", qty: 2 }, { std: "paper", qty: 10 }, { std: "blank-journal", qty: 2 },
      { std: "drying-powder" }, { std: "measuring-cord" }, { std: "rations", qty: 5 }, { std: "waterskin" }
    ]
  },
  {
    id: "pack-climber", folder: "class", cost: 45, weight: 65, img: I.hook,
    en: "Climber's Pack", es: "Paquete de escalador",
    descEn: "Includes a backpack, bedroll, grappling hook, climber's kit, rope kit, mess kit, 10 days of rations, 5 torches, tinderbox, waterskin, and traveler's clothes.",
    descEs: "Incluye mochila, saco de dormir, garfio de escalada, kit de escalada, kit de cuerdas, útiles de cocina, 10 días de raciones, 5 antorchas, yesquero, odre y ropa de viajero.",
    items: [
      { std: "backpack" }, { std: "bedroll" }, { std: "grappling-hook-std" }, { std: "climber-kit" },
      { gear: "rope-kit" }, { std: "mess-kit" }, { std: "rations", qty: 10 }, { std: "torch", qty: 5 },
      { std: "tinderbox" }, { std: "waterskin" }, { std: "traveler-clothes" }
    ]
  },
  {
    id: "pack-gladiator", folder: "class", cost: 16, weight: 45, img: I.net,
    en: "Gladiator's Pack", es: "Paquete de gladiador",
    descEn: "Includes a backpack, blanket, 10 ft chain, mess kit, 5 torches, tinderbox, gladiator net, trident (from the module catalog), 5 days of rations, and waterskin. Optional: replace the trident with a flail or shortsword (+4 gp).",
    descEs: "Incluye mochila, manta, cadena de 10 pies, útiles de cocina, 5 antorchas, yesquero, red de gladiador, tridente del catálogo del módulo, 5 días de raciones y odre. Opción: sustituye el tridente por un mayal o espada corta (+4 po).",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "chain" }, { std: "mess-kit" },
      { std: "torch", qty: 5 }, { std: "tinderbox" }, { std: "net" }, { cat: "trident" },
      { std: "rations", qty: 5 }, { std: "waterskin" }
    ]
  },
  {
    id: "pack-halfling", folder: "class", cost: 10, weight: 30, img: I.tankard,
    en: "Halfling's Pack", es: "Paquete de mediano",
    descEn: "Includes a backpack, blanket, mess kit, bottle of wine, pouch, signal whistle, soap, barbed caltrops, 4 pitons, 5 torches, 4 curious trinkets, 10 ft of string, 5 days of rations, and waterskin.",
    descEs: "Incluye mochila, manta, útiles de cocina, botella de vino, bolsa de cinturón, silbato de señal, jabón, abrojos dentados del módulo, 4 pitones, 5 antorchas, 4 baratijas curiosas, 10 pies de cordel, 5 días de raciones y odre.",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "mess-kit" }, { std: "wine" },
      { std: "pouch" }, { std: "signal-whistle" }, { std: "soap" }, { gear: "barbed-caltrops" },
      { std: "piton", qty: 4 }, { std: "torch", qty: 5 }, { std: "trinket", qty: 4 },
      { std: "string" }, { std: "rations", qty: 5 }, { std: "waterskin" }
    ]
  },
  {
    id: "pack-healer", folder: "class", cost: 22, weight: 50, img: I.potion,
    en: "Healer's Pack", es: "Paquete de sanador",
    descEn: "Includes a backpack, bedroll, traveler's clothes, healer's kit, herbalism kit, 2 blankets, hooded lantern, 2 flasks of oil, mess kit, 5 days of rations, and 2 waterskins. Optional: add a Potion of Healing (+48 gp).",
    descEs: "Incluye mochila, saco de dormir, ropa de viajero, útiles de sanador, kit de herboristería, 2 mantas, linterna sorda, 2 frascos de aceite, útiles de cocina, 5 días de raciones y 2 odres. Opción: añade una poción de curación (+48 po).",
    items: [
      { std: "backpack" }, { std: "bedroll" }, { std: "traveler-clothes" }, { std: "healer-kit" },
      { std: "herbalism-kit" }, { std: "blanket", qty: 2 }, { std: "hooded-lantern" },
      { std: "oil-flask", qty: 2 }, { std: "mess-kit" }, { std: "rations", qty: 5 }, { std: "waterskin", qty: 2 }
    ]
  },
  {
    id: "pack-hermit", folder: "class", cost: 44, weight: 40, img: I.book,
    en: "Hermit's Pack", es: "Paquete de ermitaño",
    descEn: "Includes a backpack, blanket, mess kit, herbalism kit, calligrapher's supplies, book of lore, hooded lantern, 2 flasks of oil, 10 days of rations, waterskin, and 2 curious trinkets.",
    descEs: "Incluye mochila, manta, útiles de cocina, kit de herboristería, suministros de calígrafo, libro de saber, linterna sorda, 2 frascos de aceite, 10 días de raciones, odre y 2 baratijas curiosas.",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "mess-kit" }, { std: "herbalism-kit" },
      { std: "calligrapher-supplies" }, { std: "lore-book" }, { std: "hooded-lantern" },
      { std: "oil-flask", qty: 2 }, { std: "rations", qty: 10 }, { std: "waterskin" }, { std: "trinket", qty: 2 }
    ]
  },
  {
    id: "pack-hero", folder: "class", cost: 15, weight: 60, img: I.sword,
    en: "Hero's Pack", es: "Paquete de héroe",
    descEn: "Includes a tent, backpack, bedroll, mess kit, letter of recognition, 10 torches, tinderbox, woodcarver's tools, flute, belt pouch, 5 days of rations, waterskin, 50 ft of hempen rope, and 2 curious trinkets.",
    descEs: "Incluye tienda de campaña, mochila, saco de dormir, útiles de cocina, carta de reconocimiento, 10 antorchas, yesquero, herramientas de tallista, flauta, bolsa de cinturón, 5 días de raciones, odre, 50 pies de cuerda de cáñamo y 2 baratijas.",
    items: [
      { std: "tent" }, { std: "backpack" }, { std: "bedroll" }, { std: "mess-kit" },
      { std: "recognition-letter" }, { std: "torch", qty: 10 }, { std: "tinderbox" },
      { std: "woodcarver-tools" }, { std: "flute" }, { std: "pouch" }, { std: "rations", qty: 5 },
      { std: "waterskin" }, { std: "hempen-rope" }, { std: "trinket", qty: 2 }
    ]
  },
  {
    id: "pack-merchant", folder: "class", cost: 50, weight: 90, img: I.coins,
    en: "Merchant's Pack", es: "Paquete de mercader",
    descEn: "Includes a donkey/mule voucher, saddlebags, 10 gp in trade goods, 2 canvas sacks, 5 days of animal feed, basket, iron pot, glass bottle, hooded lantern, 2 flasks of oil, ink, ink pen, 5 sheets of parchment, common clothes, blanket, belt pouch, 5 days of rations, waterskin, and dagger.",
    descEs: "Incluye vale de asno o mula, alforjas, 10 po en mercancías, 2 sacos de lona, 5 días de forraje, cesta, olla de hierro, botella de vidrio, linterna sorda, 2 frascos de aceite, tinta, pluma, 5 hojas de pergamino, ropa común, manta, bolsa de cinturón, 5 días de raciones, odre y daga.",
    items: [
      { std: "donkey" }, { std: "saddlebags" }, { std: "trade-goods" }, { std: "sack", qty: 2 },
      { std: "animal-feed", qty: 5 }, { std: "basket" }, { std: "iron-pot" }, { std: "glass-bottle" },
      { std: "hooded-lantern" }, { std: "oil-flask", qty: 2 }, { std: "ink" }, { std: "ink-pen" },
      { std: "parchment", qty: 5 }, { std: "common-clothes" }, { std: "blanket" }, { std: "pouch" },
      { std: "rations", qty: 5 }, { std: "waterskin" }, { cat: "dagger" }
    ]
  },
  {
    id: "pack-monk", folder: "class", cost: 20, weight: 30, img: I.pole,
    en: "Monk's Pack", es: "Paquete de monje",
    descEn: "Includes a backpack, blanket, robes, belt pouch, sacred text (parchment), soap, 10 torches, tinderbox, 5 days of rations, waterskin, and a steel-capped staff from the module. Optional: add 25 ft of hempen rope (+5 gp).",
    descEs: "Incluye mochila, manta, túnica, bolsa de cinturón, texto sagrado, jabón, 10 antorchas, yesquero, 5 días de raciones, odre y un bastón herrado del módulo (arma de monje). Opción: añade 25 pies de cuerda (+5 po).",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "robes" }, { std: "pouch" },
      { std: "parchment" }, { std: "soap" }, { std: "torch", qty: 10 }, { std: "tinderbox" },
      { std: "rations", qty: 5 }, { std: "waterskin" }, { cat: "steel-capped-staff" }
    ]
  },
  {
    id: "pack-pilgrim", folder: "class", cost: 40, weight: 65, img: I.sun,
    en: "Pilgrim's Pack", es: "Paquete de peregrino",
    descEn: "Includes a tent, backpack, bedroll, holy book, traveler's clothes, healer's kit, 5 torches, 5 candles, soap, tinderbox, belt pouch, 10 days of rations, and waterskin. Optional: add holy water (+20 gp).",
    descEs: "Incluye tienda de campaña, mochila, saco de dormir, libro sagrado, ropa de viajero, útiles de sanador, 5 antorchas, 5 velas, jabón, yesquero, bolsa de cinturón, 10 días de raciones y odre. Opción: añade agua bendita (+20 po).",
    items: [
      { std: "tent" }, { std: "backpack" }, { std: "bedroll" }, { std: "holy-book" },
      { std: "traveler-clothes" }, { std: "healer-kit" }, { std: "torch", qty: 5 }, { std: "candle", qty: 5 },
      { std: "soap" }, { std: "tinderbox" }, { std: "pouch" }, { std: "rations", qty: 10 }, { std: "waterskin" }
    ]
  },
  {
    id: "pack-pirate", folder: "class", cost: 40, weight: 40, img: I.anchor,
    en: "Pirate's Pack", es: "Paquete de pirata",
    descEn: "Includes a backpack, blanket, scimitar (from the module), bottle of rum, 5 torches, tinderbox, grappling hook, shovel, 5 days of rations, soap, hip flask, dagger, and 50 ft of hempen rope. Optional: add a parrot (+15 gp).",
    descEs: "Incluye mochila, manta, cimitarra del catálogo del módulo, botella de ron, 5 antorchas, yesquero, garfio de escalada, pala, 5 días de raciones, jabón, petaca, daga y 50 pies de cuerda de cáñamo. Opción: añade un loro (+15 po).",
    items: [
      { std: "backpack" }, { std: "blanket" }, { cat: "scimitar" }, { std: "rum" },
      { std: "torch", qty: 5 }, { std: "tinderbox" }, { std: "grappling-hook-std" }, { std: "shovel" },
      { std: "rations", qty: 5 }, { std: "soap" }, { std: "hip-flask" }, { cat: "dagger" }, { std: "hempen-rope" }
    ]
  },
  {
    id: "pack-rider", folder: "class", cost: 70, weight: 115, img: I.paw,
    en: "Rider's Pack", es: "Paquete de jinete",
    descEn: "Includes a draft horse voucher, bit and bridle, riding saddle, saddlebags, 5 days of animal feed, blanket, mess kit, 5 torches, tinderbox, 5 days of rations, waterskin, and 25 ft of hempen rope.",
    descEs: "Incluye vale de caballo de tiro, bocado y brida, silla de montar, alforjas, 5 días de forraje, manta, útiles de cocina, 5 antorchas, yesquero, 5 días de raciones, odre y 25 pies de cuerda de cáñamo.",
    items: [
      { std: "draft-horse" }, { std: "bit-bridle" }, { std: "riding-saddle" }, { std: "saddlebags" },
      { std: "animal-feed", qty: 5 }, { std: "blanket" }, { std: "mess-kit" }, { std: "torch", qty: 5 },
      { std: "tinderbox" }, { std: "rations", qty: 5 }, { std: "waterskin" }, { std: "hempen-rope-25" }
    ]
  },
  {
    id: "pack-squire", folder: "class", cost: 28, weight: 65, img: I.shield,
    en: "Squire's Pack", es: "Paquete de escudero",
    descEn: "Includes a tent, backpack, bedroll, fine clothes, traveler's clothes, scroll case, 5 sheets of parchment, 5 torches, tinderbox, whetstone, honing oil (from the module), soap, 10 days of rations, and waterskin.",
    descEs: "Incluye tienda de campaña, mochila, saco de dormir, ropa elegante, ropa de viajero, estuche de pergaminos, 5 hojas de pergamino, 5 antorchas, yesquero, piedra de afilar, aceite de piedra de afilar del módulo, jabón, 10 días de raciones y odre.",
    items: [
      { std: "tent" }, { std: "backpack" }, { std: "bedroll" }, { std: "fine-clothes" },
      { std: "traveler-clothes" }, { std: "map-case" }, { std: "parchment", qty: 5 },
      { std: "torch", qty: 5 }, { std: "tinderbox" }, { std: "whetstone" }, { gear: "whetstone-oil" },
      { std: "soap" }, { std: "rations", qty: 10 }, { std: "waterskin" }
    ]
  },
  {
    id: "pack-strongman", folder: "class", cost: 25, weight: 95, img: I.hammer,
    en: "Strongman's Pack", es: "Paquete de forzudo",
    descEn: "Includes a tent, backpack, bedroll, crowbar, hammer, 10 pitons, 5 torches, tinderbox, mess kit, healer's kit, iron bear trap (from the module), 5 days of rations, 2 waterskins, and 50 ft of hempen rope.",
    descEs: "Incluye tienda de campaña, mochila, saco de dormir, palanca, martillo, 10 pitones, 5 antorchas, yesquero, útiles de cocina, útiles de sanador, cepo de hierro del módulo, 5 días de raciones, 2 odres y 50 pies de cuerda de cáñamo.",
    items: [
      { std: "tent" }, { std: "backpack" }, { std: "bedroll" }, { std: "crowbar" },
      { std: "hammer" }, { std: "piton", qty: 10 }, { std: "torch", qty: 5 }, { std: "tinderbox" },
      { std: "mess-kit" }, { std: "healer-kit" }, { gear: "bear-trap" }, { std: "rations", qty: 5 },
      { std: "waterskin", qty: 2 }, { std: "hempen-rope" }
    ]
  },
  {
    id: "pack-trapper", folder: "class", cost: 40, weight: 85, img: I.trap,
    en: "Trapper's Pack", es: "Paquete de trampero",
    descEn: "Includes a tent, backpack, bedroll, mess kit, iron bear trap (from the module), fishing tackle, 5 torches, tinderbox, 5 days of rations, waterskin, hunting bow (module catalog), and 20 arrows. Optional: replace with a longbow (+20 gp).",
    descEs: "Incluye tienda de campaña, mochila, saco de dormir, útiles de cocina, cepo de hierro del módulo, aparejo de pesca, 5 antorchas, yesquero, 5 días de raciones, odre, arco de caza del módulo y 20 flechas. Opción: sustituye por arco largo (+20 po).",
    items: [
      { std: "tent" }, { std: "backpack" }, { std: "bedroll" }, { std: "mess-kit" },
      { gear: "bear-trap" }, { std: "fishing-tackle" }, { std: "torch", qty: 5 }, { std: "tinderbox" },
      { std: "rations", qty: 5 }, { std: "waterskin" }, { cat: "hunting-bow" }, { cat: "arrows", qty: 20 }
    ]
  },
  {
    id: "pack-urchin", folder: "class", cost: 5, weight: 25, img: I.bag,
    en: "Urchin's Pack", es: "Paquete de pilluelo",
    descEn: "Includes a canvas sack, blanket, mess kit, chalk, poor clothes, crowbar, empty jug, dice set, 2 torches, string, tinderbox, signal whistle, soap, barbed caltrops, 2 days of rations, hip flask, dagger, and 3 trinkets. Optional: add a pet rat/cat/dog (+2 gp).",
    descEs: "Incluye saco de lona, manta, útiles de cocina, tiza, ropa humilde, palanca, jarra vacía, dados, 2 antorchas, cordel, yesquero, silbato de señal, jabón, abrojos dentados del módulo, 2 días de raciones, petaca, daga y 3 baratijas.",
    items: [
      { std: "sack" }, { std: "blanket" }, { std: "mess-kit" }, { std: "chalk" },
      { std: "poor-clothes" }, { std: "crowbar" }, { std: "empty-jug" }, { std: "dice-set" },
      { std: "torch", qty: 2 }, { std: "string" }, { std: "tinderbox" }, { std: "signal-whistle" },
      { std: "soap" }, { gear: "barbed-caltrops" }, { std: "rations", qty: 2 }, { std: "hip-flask" },
      { cat: "dagger" }, { std: "trinket", qty: 3 }
    ]
  },
  {
    id: "pack-vampire-hunter", folder: "class", cost: 110, weight: 35, img: I.skull,
    en: "Vampire Hunter's Pack", es: "Paquete de cazador de vampiros",
    descEn: "Includes a backpack, blanket, 10 candles, tinderbox, crowbar, shovel, 4 torches, 2 flasks of oil, 2 wooden stakes, wooden holy symbol, steel mirror, rogueish crossbow (module catalog), 20 bolts, silver-sheen oil (module), waterskin, and holy water.",
    descEs: "Incluye mochila, manta, 10 velas, yesquero, palanca, pala, 4 antorchas, 2 frascos de aceite, 2 estacas de madera, símbolo sagrado de madera, espejo de acero, ballesta picaresca del módulo, 20 virotes, aceite de brillo argénteo del módulo, odre y agua bendita.",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "candle", qty: 10 }, { std: "tinderbox" },
      { std: "crowbar" }, { std: "shovel" }, { std: "torch", qty: 4 }, { std: "oil-flask", qty: 2 },
      { std: "wooden-spike", qty: 2 }, { std: "wooden-holy-symbol" }, { std: "mirror" },
      { cat: "rogueish-crossbow" }, { cat: "crossbow-bolts", qty: 20 }, { gear: "silver-sheen-oil" },
      { std: "waterskin" }, { std: "holy-water" }
    ]
  },
  {
    id: "pack-wizard", folder: "class", cost: 60, weight: 30, img: I.wand,
    en: "Wizard's Pack", es: "Paquete de mago",
    descEn: "Includes a backpack, blanket, arcane focus, quarterstaff, robes, herbalism kit, ink, ink pen, scroll case, 2 sheets of parchment, mess kit, mirror, moonrod, spellbook, soap, belt pouch, 2 days of rations, waterskin, and ceremonial dagger.",
    descEs: "Incluye mochila, manta, foco arcano, bastón, túnica, kit de herboristería, tinta, pluma, estuche de pergaminos, 2 hojas de pergamino, útiles de cocina, espejo, vara lunar, libro de conjuros, jabón, bolsa de cinturón, 2 días de raciones, odre y daga ceremonial del módulo.",
    items: [
      { std: "backpack" }, { std: "blanket" }, { std: "arcane-focus" }, { cat: "quarterstaff" },
      { std: "robes" }, { std: "herbalism-kit" }, { std: "ink" }, { std: "ink-pen" },
      { std: "map-case" }, { std: "parchment", qty: 2 }, { std: "mess-kit" }, { std: "mirror" },
      { gear: "moonrod" }, { std: "spellbook" }, { std: "soap" }, { std: "pouch" },
      { std: "rations", qty: 2 }, { std: "waterskin" }, { cat: "ceremonial-dagger" }
    ]
  },

  // ---------------- Lotes de armas y armaduras (8) ----------------
  {
    id: "bundle-archer", folder: "bundles", cost: 75, weight: 20, img: I.sword,
    en: "Archer's Bundle", es: "Lote de arquero",
    descEn: "Includes leather armor, longbow, quiver with 20 arrows, longsword, scabbard, and dagger (using module catalog weapons/armor). Optional: swap for shortbow & shortsword (-30 gp).",
    descEs: "Incluye armadura de cuero, arco largo, carcaj con 20 flechas, espada larga, vaina y daga del catálogo del módulo. Opción: cambia por arco corto y espada corta (-30 po).",
    items: [
      { cat: "leather" }, { cat: "longbow" }, { std: "quiver" }, { cat: "arrows", qty: 20 },
      { cat: "longsword" }, { std: "scabbard" }, { cat: "dagger" }
    ]
  },
  {
    id: "bundle-swashbuckler", folder: "bundles", cost: 45, weight: 25, img: I.sword,
    en: "Swashbuckler's Bundle", es: "Lote de espadachín",
    descEn: "Includes leather armor, rapier, scabbard, buckler shield (+1 AC from the module), fencing cloak, and 3 daggers.",
    descEs: "Incluye armadura de cuero, estoque, vaina, rodela del módulo (+1 CA), capa de esgrima y 3 dagas.",
    items: [
      { cat: "leather" }, { cat: "rapier" }, { std: "scabbard" }, { cat: "buckler" },
      { std: "cloak" }, { cat: "dagger", qty: 3 }
    ]
  },
  {
    id: "bundle-dual-wielder", folder: "bundles", cost: 125, weight: 30, img: I.sword,
    en: "Dual Wielder's Bundle", es: "Lote de combatiente con dos armas",
    descEn: "Includes studded leather armor, cloak, 2 scimitars, 2 scabbards, shortbow, quiver with 20 arrows, and dagger. Optional: swap scimitars for shortswords (-30 gp).",
    descEs: "Incluye cuero tachonado, capa, 2 cimitarras, 2 vainas, arco corto, carcaj con 20 flechas y daga. Opción: cambia las cimitarras por espadas cortas (-30 po).",
    items: [
      { cat: "studded-leather" }, { std: "cloak" }, { cat: "scimitar", qty: 2 },
      { std: "scabbard", qty: 2 }, { cat: "shortbow" }, { std: "quiver" }, { cat: "arrows", qty: 20 }, { cat: "dagger" }
    ]
  },
  {
    id: "bundle-shield-master", folder: "bundles", cost: 100, weight: 70, img: I.shield,
    en: "Shield Master's Bundle", es: "Lote de maestro del escudo",
    descEn: "Includes chain mail, leather gauntlets (module), cloak, bashing shield (module), battleaxe, and dagger. Optional: add shortbow + 20 arrows (+25 gp) or swap chain mail for studded leather (-30 gp).",
    descEs: "Incluye cota de mallas, guanteletes de cuero del módulo, capa, escudo de embestida del módulo, hacha de batalla y daga. Opción: añade arco corto + 20 flechas (+25 po) o cambia por cuero tachonado (-30 po).",
    items: [
      { cat: "chain-mail" }, { cat: "leather-gauntlets" }, { std: "cloak" }, { cat: "bashing-shield" },
      { cat: "battleaxe" }, { cat: "dagger" }
    ]
  },
  {
    id: "bundle-champion", folder: "bundles", cost: 250, weight: 70, img: I.shield,
    en: "Champion's Bundle", es: "Lote de campeón",
    descEn: "Includes plated chainmail (AC 17 heavy armor from the module), steel helm, cloak, greatsword, and 2 handaxes. Optional: swap greatsword for greataxe (-20 gp) or armor for chain mail (-125 gp).",
    descEs: "Incluye malla con placas (armadura pesada CA 17 del módulo), yelmo de acero, capa, mandoble y 2 hachas de mano. Opción: cambia el mandoble por gran hacha (-20 po) o la armadura por cota de mallas (-125 po).",
    items: [
      { cat: "plated-chainmail" }, { std: "helm" }, { std: "cloak" }, { cat: "greatsword" }, { cat: "handaxe", qty: 2 }
    ]
  },
  {
    id: "bundle-war-cleric", folder: "bundles", cost: 100, weight: 60, img: I.sun,
    en: "War Cleric Bundle", es: "Lote de clérigo de la guerra",
    descEn: "Includes scale mail, cloak, steel buckler / shield with holy emblem, warhammer (or flail/morningstar), light crossbow, and 20 bolts. Optional: upgrade armor to chain mail (+25 gp).",
    descEs: "Incluye cota de escamas, capa, rodela de acero con emblema sagrado, martillo de guerra, ballesta ligera y 20 virotes. Opción: mejora la armadura a cota de mallas (+25 po).",
    items: [
      { cat: "scale-mail" }, { std: "cloak" }, { cat: "steel-buckler" }, { cat: "warhammer" },
      { cat: "light-crossbow" }, { cat: "crossbow-bolts", qty: 20 }
    ]
  },
  {
    id: "bundle-rogue", folder: "bundles", cost: 60, weight: 20, img: I.sword,
    en: "Rogue's Bundle", es: "Lote de pícaro",
    descEn: "Includes leather armor, rapier, shortbow, quiver with 20 arrows, parrying dagger, and dagger. Optional: add thieves' tools (+25 gp) or swap rapier for shortsword (-15 gp).",
    descEs: "Incluye armadura de cuero, estoque, arco corto, carcaj con 20 flechas, daga de parada del módulo y daga. Opción: añade herramientas de ladrón (+25 po) o cambia el estoque por espada corta (-15 po).",
    items: [
      { cat: "leather" }, { cat: "rapier" }, { cat: "shortbow" }, { std: "quiver" },
      { cat: "arrows", qty: 20 }, { cat: "parrying-dagger" }, { cat: "dagger" }
    ]
  },
  {
    id: "bundle-warlock", folder: "bundles", cost: 45, weight: 20, img: I.wand,
    en: "Warlock's Bundle", es: "Lote de brujo",
    descEn: "Includes leather armor, light crossbow, 20 bolts, arcane wand focus, 10 darts, and 2 daggers.",
    descEs: "Incluye armadura de cuero, ballesta ligera, 20 virotes, varita arcana, 10 dardos y 2 dagas.",
    items: [
      { cat: "leather" }, { cat: "light-crossbow" }, { cat: "crossbow-bolts", qty: 20 },
      { std: "arcane-focus" }, { cat: "dart", qty: 10 }, { cat: "dagger", qty: 2 }
    ]
  },

  // ---------------- Lotes raciales (7) ----------------
  {
    id: "bundle-kenku", folder: "racial", cost: 40, weight: 30, img: I.bag,
    en: "Kenku's Bundle", es: "Lote de kenku",
    descEn: "Includes robes, shortsword, shortbow, quiver with 20 arrows, backpack, blanket, chalk, 2 torches, tinderbox, 2 days of rations, belt pouch, waterskin, and 3 trinkets.",
    descEs: "Incluye túnica, espada corta, arco corto, carcaj con 20 flechas, mochila, manta, tiza, 2 antorchas, yesquero, 2 días de raciones, bolsa de cinturón, odre y 3 baratijas.",
    items: [
      { std: "robes" }, { cat: "shortsword" }, { cat: "shortbow" }, { std: "quiver" },
      { cat: "arrows", qty: 20 }, { std: "backpack" }, { std: "blanket" }, { std: "chalk" },
      { std: "torch", qty: 2 }, { std: "tinderbox" }, { std: "rations", qty: 2 },
      { std: "pouch" }, { std: "waterskin" }, { std: "trinket", qty: 3 }
    ]
  },
  {
    id: "bundle-lizardfolk", folder: "racial", cost: 30, weight: 50, img: I.shield,
    en: "Lizardfolk's Bundle", es: "Lote de hombre lagarto",
    descEn: "Includes a spiked shield (1d6 piercing from the module), greatclub, javelin, blowgun, 50 needles, backpack, blanket, belt pouch, mess kit, 5 torches, 5 days of rations, waterskin, 25 ft of hempen rope, and 2 trinkets.",
    descEs: "Incluye escudo con pinchos (1d6 perforante del módulo), gran clava, jabalina, cerbatana, 50 agujas, mochila, manta, bolsa de cinturón, útiles de cocina, 5 antorchas, 5 días de raciones, odre, 25 pies de cuerda y 2 baratijas.",
    items: [
      { cat: "spiked-shield" }, { cat: "greatclub" }, { cat: "javelin" }, { cat: "blowgun" },
      { cat: "blowgun-needles", qty: 50 }, { std: "backpack" }, { std: "blanket" }, { std: "pouch" },
      { std: "mess-kit" }, { std: "torch", qty: 5 }, { std: "rations", qty: 5 }, { std: "waterskin" },
      { std: "hempen-rope-25" }, { std: "trinket", qty: 2 }
    ]
  },
  {
    id: "bundle-triton", folder: "racial", cost: 30, weight: 35, img: I.anchor,
    en: "Triton's Bundle", es: "Lote de tritón",
    descEn: "Includes leather armor, trident, gladiator net, waterproof sack, belt pouch, scroll case, parchment, ink, ink pen, 2 torches, tinderbox, 5 days of rations, and waterskin.",
    descEs: "Incluye armadura de cuero, tridente, red, saco impermeable, bolsa de cinturón, estuche de pergaminos, pergamino, tinta, pluma, 2 antorchas, yesquero, 5 días de raciones y odre.",
    items: [
      { cat: "leather" }, { cat: "trident" }, { std: "net" }, { std: "waterproof-sack" },
      { std: "pouch" }, { std: "map-case" }, { std: "parchment" }, { std: "ink" }, { std: "ink-pen" },
      { std: "torch", qty: 2 }, { std: "tinderbox" }, { std: "rations", qty: 5 }, { std: "waterskin" }
    ]
  },
  {
    id: "bundle-bugbear", folder: "racial", cost: 45, weight: 90, img: I.chest,
    en: "Bugbear's Bundle", es: "Lote de osgo",
    descEn: "Includes glade leathers (hide-equivalent armor from the module), shield (steel buckler), morningstar, javelin, backpack, 5 torches, tinderbox, mess kit, iron bear trap (module), 5 days of rations, waterskin, and 50 ft of hempen rope.",
    descEs: "Incluye cueros de claro del módulo, rodela de acero, lucero del alba, jabalina, mochila, 5 antorchas, yesquero, útiles de cocina, cepo de hierro del módulo, 5 días de raciones, odre y 50 pies de cuerda de cáñamo.",
    items: [
      { cat: "glade-leathers" }, { cat: "steel-buckler" }, { cat: "morningstar" }, { cat: "javelin" },
      { std: "backpack" }, { std: "torch", qty: 5 }, { std: "tinderbox" }, { std: "mess-kit" },
      { gear: "bear-trap" }, { std: "rations", qty: 5 }, { std: "waterskin" }, { std: "hempen-rope" }
    ]
  },
  {
    id: "bundle-goblin", folder: "racial", cost: 75, weight: 30, img: I.skull,
    en: "Goblin's Bundle", es: "Lote de trasgo",
    descEn: "Includes leather armor, steel buckler, scimitar, shortbow, quiver with 20 arrows, canvas sack, blanket, mess kit, empty jug, dice set, 2 torches, tinderbox, 2 days of rations, waterskin, war trophy, dagger, and 2 trinkets.",
    descEs: "Incluye armadura de cuero, rodela de acero, cimitarra, arco corto, carcaj con 20 flechas, saco de lona, manta, útiles de cocina, jarra vacía, dados, 2 antorchas, yesquero, 2 días de raciones, odre, trofeo de guerra, daga y 2 baratijas.",
    items: [
      { cat: "leather" }, { cat: "steel-buckler" }, { cat: "scimitar" }, { cat: "shortbow" },
      { std: "quiver" }, { cat: "arrows", qty: 20 }, { std: "sack" }, { std: "blanket" },
      { std: "mess-kit" }, { std: "empty-jug" }, { std: "dice-set" }, { std: "torch", qty: 2 },
      { std: "tinderbox" }, { std: "rations", qty: 2 }, { std: "waterskin" }, { std: "war-trophy" },
      { cat: "dagger" }, { std: "trinket", qty: 2 }
    ]
  },
  {
    id: "bundle-hobgoblin", folder: "racial", cost: 150, weight: 120, img: I.shield,
    en: "Hobgoblin's Bundle", es: "Lote de hobgoblin",
    descEn: "Includes chain mail, bashing shield (module), longsword, longbow, quiver with 20 arrows, backpack, bedroll, mess kit, tinderbox, 5 torches, 10 iron spikes, 10 days of rations, waterskin, and 50 ft of hempen rope. Optional: replace longsword with greatsword (+30 gp).",
    descEs: "Incluye cota de mallas, escudo de embestida del módulo, espada larga, arco largo, carcaj con 20 flechas, mochila, saco de dormir, útiles de cocina, yesquero, 5 antorchas, 10 estacas de hierro, 10 días de raciones, odre y 50 pies de cuerda. Opción: cambia por mandoble (+30 po).",
    items: [
      { cat: "chain-mail" }, { cat: "bashing-shield" }, { cat: "longsword" }, { cat: "longbow" },
      { std: "quiver" }, { cat: "arrows", qty: 20 }, { std: "backpack" }, { std: "bedroll" },
      { std: "mess-kit" }, { std: "tinderbox" }, { std: "torch", qty: 5 }, { std: "iron-spike", qty: 10 },
      { std: "rations", qty: 10 }, { std: "waterskin" }, { std: "hempen-rope" }
    ]
  },
  {
    id: "bundle-kobold", folder: "racial", cost: 20, weight: 55, img: I.trap,
    en: "Kobold's Bundle", es: "Lote de kóbold",
    descEn: "Includes leather armor, dagger, sling, 20 sling bullets, heavy throwing rock, iron bear trap (module), backpack, blanket, 2 days of rations, 2 torches, tinderbox, cheap wine, mess kit, dice set, waterskin, and 2 trinkets.",
    descEs: "Incluye armadura de cuero, daga, honda, 20 balas de honda, piedra arrojadiza, cepo de hierro del módulo, mochila, manta, 2 días de raciones, 2 antorchas, yesquero, vino barato, útiles de cocina, dados, odre y 2 baratijas.",
    items: [
      { cat: "leather" }, { cat: "dagger" }, { cat: "sling" }, { cat: "sling-bullets", qty: 20 },
      { std: "throwing-rock" }, { gear: "bear-trap" }, { std: "backpack" }, { std: "blanket" },
      { std: "rations", qty: 2 }, { std: "torch", qty: 2 }, { std: "tinderbox" }, { std: "wine" },
      { std: "mess-kit" }, { std: "dice-set" }, { std: "waterskin" }, { std: "trinket", qty: 2 }
    ]
  }
]);
