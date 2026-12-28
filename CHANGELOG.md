## 2.20.0
- **Peso del carrito** (`cartLb`, `loadAfter` en `merchants.mjs`): libras de lo elegido y carga con la que quedaría el comprador, con los umbrales de *Heridas Graves* (Stroud o variante) o los de dnd5e.

## 2.19.0

### Tiendas
- **Reponer:** `restock` (0, 1, 3 o 7 días) y `stockDay` en cada mercader. `restockShops()` con `updateWorldTime` y `expedicion-chult.newDay`, solo el DJ activo y en una sola escritura. El día sale de `shopDay()`: el de Expedición si está activa, o el del reloj del mundo. De fábrica, 3 en la tienda de expedición y 0 en las demás.
- **Escasez:** `scarce` en cada mercader (casilla en la tienda de expedición; puesta de fábrica).
- El resumen del Creador no habla del taller en quien solo vende, y «Buscar por estilo» solo sale donde hay armas.
- `priceHTML`: por debajo de 1 po, en plata o cobre.

### Corregido
- Comprar a la vez: las existencias se cambian en fila (`inLine`). Antes, dos compras simultáneas leían lo mismo y la segunda en guardar borraba la primera.

## 2.18.0

### Tienda de expedición
- Especialidad `expedition` y plantilla `expeditionShop` (*La Bota Seca* / *The Dry Boot*). Datos en `data/outfitter.mjs`: estanterías, lo que pone este módulo (`OUTFIT_SHELF`) y cuánto rota.
- Lo de *Expedición por Chult* llega por `journeyWares()` (`chult-bridge.mjs`): `supplyCatalog()` y `chultCatalog()`. Sin él, la tienda abre con lo de aquí; con una versión anterior a la 1.86.0, sin provisiones.
- **Balance, a propósito:** con la Picadora de carne, dos tercios de las cosas y la mitad de unidades. Las provisiones nunca faltan del todo.
- Una plantilla puede traer su frase (`Merchant.PresetNote.<clave>`).

### Precios
- `merchantPrice(cost, merchant, { fixed })`: un precio cerrado en Expedición no lleva el 25 % de la Picadora. El ajuste de la tienda y la rebaja del día sí cuentan. Vale en todas las tiendas.
- Al cambiar un precio en Expedición, la tienda abierta se repinta.

## 2.17.0

### Tiendas para otros módulos
- API: `ArmasAmpliadas.merchants()` (id, nombre y especialidad, sin el género), `openMerchant(id, actor?)`, `merchantPresets()` y `addMerchant(plantilla)`, esta solo para el DJ. Las usa *Expedición por Chult* 1.84.0 para poner las tiendas en la tarjeta de Puerto Nyanzaru.
- `MERCHANT_PRESETS` pasa de `apps/merchant-app.mjs` a `merchants.mjs`.
- La rebaja que manda Expedición puede traer su explicación entera (`text`): el guía y lo ganado en la calle.

### Corregido
- Las plantillas de taberna y joyería creaban un mercader llamado `AA.Merchant.PresetName.…`: les faltaba el nombre.

## 2.16.0

### La Tienda Patentada de Volo
- Especialidad `volo` y plantilla `voloShop` (precio ×1,2; compra al 30 %). No mira el tamaño del pueblo.
- `data/volo-goods.mjs`: doce curiosidades propias (libro `volo`, contenido del módulo, precios a propósito) y el escaparate `VOLO_SHELF`. Lo que hacen, en `VOLO_FX`. No salen en otras tiendas ni en el botín al azar (`isWondrous`, `isGearShelf`).
- `volo-bridge.mjs`: pide a *Heridas Graves* y a *Expedición por Chult* `voloCatalog()` y `buildVoloItem(id)`. Sin ellos, vende lo suyo.
- Existencias propias (`voloStock`): libros e instrumental siempre y de uno en uno; mapas, cuatro al día.
- Estanterías nuevas en la tienda: Curiosidades, Libros y Mapas.

### Compendios
- **Equipo:** «Accesorios» tenía 502 objetos. Ahora: equipo de aventura, ropa, herramientas, mochilas, pólvora, munición especial, relojería, fetiches, objetos mágicos por rareza y la tienda de Volo (`gearFolder`). **Conjuros:** por nivel. Los ids no cambian.
- Las etiquetas dicen «Armería y Botica · …», como el módulo.

### Corregido
- `englishName` daba la vuelta a la coma de dentro de un paréntesis: once nombres salían rotos («10) Paper Cartridges (ToH», «AD) Potion Belt (8»). También pone mayúscula tras el paréntesis.
- En la tienda, lo que se gasta de una vez decía «1 cargas/día». Ahora solo lo dice lo que se recupera.

## 2.15.0

### Beber (regla de la casa, `engine/drinking.mjs`)
- `drink(actor, { dc, level, total, curesHangover })`: apunta lo que hace una bebida según la salvación. También `drinkingStatus`, `cureHangover`, `applyHangover` y `wakeUp`, en la API. Las usan las posadas de *Expedición por Chult*.
- **Resaca:** al dormir con ebriedad 3–5 (iniciativa y Percepción con desventaja) o 6+ (todas las pruebas de característica). 8 horas. `wakeUp` la hace empezar al amanecer cuando otro módulo salta la noche entera.
- **Costumbre:** cada día que se llega a 3 suma uno; un día sin beber resta. Con 3, salvación CD 11 (+2 con la Picadora) o adicción a `alcohol` (riesgo medio, `ALCOHOL` en `data/alcohol-drugs.mjs`). Cualquier copa la calma. Las cifras, en `DRINKING`.
- **Grado nuevo en la escala de alcoholes:** *Legendaria*, CD 19–22, `intoxLevel` 3. Hoy solo la usa Sangre de Amn, en las posadas (CD 22, decisión de la mesa).
- La tarjeta de una bebida alcohólica tira la salvación y apunta el resultado con un botón (`data-aa-drink`).

### Corregido
- `clearAddictionState` guardaba la lista sin la adicción, pero `setFlag` mezcla: la adicción seguía. Ahora borra su clave. Las pruebas no lo veían porque su personaje falso sustituía en vez de mezclar.

## 2.14.0

### Arcos y ballestas (balanceo intencional)
- **Recarga (`lod`) con Ataque adicional:** el único disparo de la acción de Atacar suma un dado del arma y el modificador por cada ataque al que se renuncia (`oneShot` y `heldBackAttacks`, `engine/damage.mjs`), igual que *Difícil de manejar*. Con la dote *Experto en ballestas*, no (se disparan todas). Tampoco con *Doble carga*, dispersión, pólvora, ataques de oportunidad ni acción adicional. A nivel 5 la ballesta pesada hacía 6,2 de media por turno contra 11,1 del arco largo; ahora hace 12,3, en un solo tiro y con menos alcance.
- **Acelerar:** la acción que da es de un solo ataque y no suma nada (`trackTurnShots`). Es la primera de estas armas que se dispara habiendo atacado ya en el turno; una tercera, con Oleada de acción, vuelve a sumar. Solo en combate: fuera no hay turnos que contar.
- *Arco de tiro pesado*: su texto ya lo dejaba en un ataque por acción; usa la misma regla.
- *Ballesta de repetición*: + Cargador (6), 150 po (era un disparo de más sin límite). *Chu-ko-nu* y *Ballesta de mano de repetición*: + Repetición; la segunda, 300 → 200 po.
- *Ballesta de torno*: 2d6 → 2d8, 200 → 150 po. *Átlatl*: Impulso (1d10) en lugar de Tiro fuerte; con una mano y 15 po hacía más que un arco largo.
- Precios: Arbalesta 120 → 160, Ballesta doble 120 → 200, Ballesta de mano doble 100 → 150, Ballesta de muñeca 100 → 60.
- `migrateBows`: pone lo nuevo a las que ya estaban; no quita nada (un átlatl con Tiro fuerte lo conserva).
- `tests/bows.test.mjs`: compara el daño medio por turno de los 54 arcos, ballestas y hondas a niveles 4, 5 y 11.

## 2.13.1

- **Rendimiento del HUD:** sin `backdrop-filter` (el fondo ya era opaco al 96 %; el desenfoque se recalculaba con cada fotograma del mapa). `paint` no toca el DOM si el contenido es el mismo, y mover o girar el token ya no lo refresca (`onlyMoved`).

## 2.13.0

- **Reacciones** (`data/reactions.mjs`, `engine/reactions.mjs`): cada reacción del módulo lleva su `useConditionText`, lo que mira Midi-QOL 14 para ofrecerla (sin él, todas a cada impacto). Se escribe en `preCreateItem` y `preUpdateItem` (forja, runas, materiales) y, al entrar el DJ, en lo que ya había (`stampReactions`). No pisa una condición puesta a mano.
- **Lo que hacen** (`DOES`): Defensiva, Desviar, Desviar ataques, Desviar elementos, Armadura reactiva, Escudo protector, Dlarun, Hierro febril, Acero ligado al alma y las runas atrapaflechas y del escudo elemental ponen su efecto. El elemento es el del golpe; si no se sabe, pregunta. Lo que vale «ese turno» se va al pasar el turno.
- **`gheshAct`** no leía `name`, `attack` ni `healing`: siete acciones salían con la clave del texto por nombre y *Ensangrentada* no curaba desde su botón. `migrateForgeActs` arregla las que ya estaban.
- `tests/reactions.test.mjs`.

## 2.12.0

- `bane-bridge.mjs`: `baneSpecsOf` da todos los bonos del arma y, con Bane Weapons 1.1 (`BaneWeapons.linkBanes`), se entregan todos con su origen. `baneSpecOf` sigue dando el primero, para la 1.0.
- No se pisa el bane que ponga el DJ a mano (con ninguna de las dos versiones). Lo que la versión anterior guardó en ese sitio (`baneSyncedSource`) se pasa al suyo al cargar.
- `oilSeconds` en `coatings.mjs`: el bane de un aceite acaba cuando el aceite. El condensado pedía 15 minutos en vez de 10.
- `tests/bane-link.test.mjs` usa el Bane Weapons de verdad (`../bane-weapons-5e` o `AA_BANE_PATH`); si no está, se salta.

## 2.11.9

- `pfr_spellslayerWine`: actividad de salvación (CON CD 15) con efecto de víctima, como los demás venenos de *Plants and Fungi of the Realms*. El dato ya estaba (`saveDC`), pero ni el texto ni la ficha lo usaban. El efecto es solo un recordatorio: no distingue lo arcano de lo divino. `pfr_butterspiceWeed` dice su CD.
- Sin «vosotros» en los textos en español (`tests/ustedes.test.mjs` lo vigila). «that that» en *Shadowsong*.

## 2.11.8

- Rebaja del guía de Expedición por Chult 1.65 (`guideBargain` en `chult-bridge.mjs`, leída de `ExpedicionChult.guideBargain(especialidad)`): entra en `merchantPrice`, en los encargos y en `sellRate` (nadie paga más de lo que cobra). Sale en el letrero de la tienda.
- `ArmasAmpliadas.contraband(n)`: drogas, venenos y licores raros para los alijos con `stash` en `expedicion-chult.cacheOpened`. Salen aunque los hallazgos de Chult estén apagados.
- Encargos: con la Picadora de carne y una tienda sin ajuste de precio se cobraba el precio base y no el de pantalla.

## 2.11.7

- `ArmasAmpliadas.tendFirearms(actor)`: seca, limpia y repara sin tirada las armas de fuego de un personaje y devuelve cuáles lo necesitaban. No toca las saboteadas ni las inservibles. Lo usa Beatrix Flint, de Expedición por Chult 1.63.
- Catálogo: golpear con la bayoneta no es disparar, y el aceite de armero.

## 2.11.6

- Banco: estados *Pólvora mojada* y *Desgastada n/5* (`weatherWearOf`, ahora en `engine/guns.mjs`) y contador de aceite de armero junto al de aceite de arma.
- `migrateRollModes`: la puesta al día de los efectos al cargar va de uno en uno: si uno acaba de borrarse, los demás no se quedan sin arreglar.

## 2.11.5

- `isShot`: los ataques cuerpo a cuerpo de un arma de fuego (bayoneta, sable, culata, *Toque vampírico*) no pasan por las reglas de disparo: ni gastan carga, ni fallan, ni llevan el −2 de *Cañón sucio* o *Mira torcida*, y se pueden hacer con el arma encasquillada o descargada.
- `repairPlan` / `repairText`: una sola cuenta (herramientas, aceite y CD) para la tirada, la tarjeta, el panel y el banco. El banco enseñaba 10/15/20 en todas; esa CD es solo la de las saboteadas y las de calidad rota.
- `misfireShown`: el número que se enseña es el que se usa, con la Picadora de carne y, en el panel, la munición elegida.
- Panel: casilla de ataque en rojo y apagada si no dispara (`firearm.jammed`), en ámbar si está sucia o con averías leves; «Limpiar» cuando no hay nada que reparar; estado *Inservible*; las armas de fuego sin cargador también tienen su apartado en la ficha.
- El sabotaje ya no suma al número del botón del banco: no se nota sin examinarla.
- Banco: clase del arma sin CD, efecto de cada avería, y la lista de fabricación sin «gp» ni «CD» escritos a mano.
- Banco: con varias averías, las etiquetas pasan a otra línea en vez de cortarse, y la clase del arma va debajo del nombre.
- `foulFirearms(actor)` en la API: la arenilla del viaje (Expedición por Chult 1.58.0) sube 1 el número de fallo de las que lleva equipadas.
- Panel: estado *Desgastada n/5* del desgaste del clima, y el ataque lo descuenta.
- Manual: las armas de Asinine se reparan con tirada, como todas.

## 2.11.4

- `chultCatalog`: con Expedición activa, sus pociones y remedios sustituyen a la copia del Herbolario. Las entradas `hya_pot_*` y `hya_rem_*` guardadas en una tienda se siguen pudiendo construir.
- Herbolario: nombres de pociones y remedios en el catálogo (buscaba `.name` en vez de `.Name`), rareza de los remedios según su precio y fichas nuevas de las pociones de expedición.
- Fichas: sin «del módulo» en 21 lotes, sin «en Foundry» en *Flechas* y *Virotes perforacorazas* y *Aceite de mantenimiento*, y sin «vosotros» en tres objetos.

## 2.11.3

- `isTravelGear`: el equipo y los platos de viaje de Expedición por Chult 1.57.0. La tienda general y el mercader de Chult venden los dos; la taberna, los platos.
- `generateLoot`: con `herbsCount`, el equipo de viaje no cuenta como hierba.
- `propName` no falla si falta la configuración de dnd5e.

## 2.11.2

- API del Herbolario: `refreshHerbalItems`, para que Expedición por Chult 1.56.0 ponga al día lo que pasa de su copia antigua.
- `chultCatalog`: el equipo de viaje de Expedición (machetes, botas, mosquiteras…) sale en la tienda general, el mercader de Chult y el botín con temática de Chult. Con el Herbolario dentro de este módulo, su catálogo lo tapaba.
- Identificar un ingrediente de Medica Plantarum ya no lo apunta también en las marcas de Expedición, que no las lee.

## 2.11.1

- `poisonFor`: el veneno de toxicidad, *Estíptico de trol*, *Brebaje de guerra hobgoblin* y *Gato de la suerte* es un efecto propio con duración (`until`), en vez de `toggleStatusEffect` sin fin. Uno a la vez, renovado; un envenenamiento de otra cosa no se toca. Se va también con cualquier descanso, y con él la CD que lee la clínica de Heridas Graves.
- `herbalExpired` y `updateWorldTime`: un solo DJ quita lo del Herbolario, las drogas y las pociones que ya ha durado lo suyo, y así llega lo que viene después.
- *Gato de la suerte*: su 1d6 al acabar no se hacía nunca (el efecto no lleva `hamundEffect`).
- Salvación de toxicidad: pasa la CD con `target` (dnd5e 6) y, si se cierra la ventana, tira sin preguntar en vez de darla por fallada.
- *Generosidad de la naturaleza*: tarjeta cuando sale el 20, sin decir qué hierba es.

## 2.11.0

### Bebidas, remedios y drogas
- `data/amethyst-dragon-uses.mjs` (nuevo): qué hace usar cada consumible de *Amethyst Dragon*. Los 64 que se toman o se aplican no tenían ninguna acción: ni se gastaban ni sacaban la tarjeta de intoxicación. Llevan dosis, curación, PG temporales, salvación, área y efecto; los tres materiales (reactivos y tintas) siguen sin botón. *Jugo de berserker* tiene dos, con y sin armadura pesada.
- *Elixir azul de vida* y *Tintura de vigilia*: bajan 1 de cansancio y lo devuelven al acabar.
- Drogas de *Alcohol & Drugs*: su efecto va con `onSave: true` (con Midi-QOL solo llegaba a quien fallaba). *Raíz de mandrágora* ya no aturde (su texto no lo dice) y separa sus dos efectos: desventaja en pruebas y salvaciones 13 minutos, y +2 de Carisma 2 horas; *Luhix* tiene aparte su salvación contra el dolor (CD 15); *Agonía* aturde siempre; *Ojo negro* duplica la visión en la oscuridad o da 30 pies (daba 60); *Vodare*, ventaja contra el miedo.
- `substanceOf` / `drugName`: adicciones de cualquier libro, en la tarjeta, el panel, el descanso y la clínica de Heridas Graves. La lista usa la CD y los días con la picadora de carne. Curar una adicción desde el panel siempre pregunta.
- La tarjeta de intoxicación no repite la salvación que ya pide la de dnd5e. La hoja de coca, traducida.
- «Feérico», «semielfa» o «drow» no se reconocían al mirar si es inmune.

### Hierbas
- `dnd5e.restCompleted` solo avisa en el cliente que descansa: intoxicación y venenos de arma esperaban al del DJ.
- El fin de un efecto lo atiende solo quien lo borró o apagó (se aplicaba una vez por dueño conectado).
- `maskHerb`: una sola forma de tapar lo que llega sin identificar, con `unidentified.name` y los botones sin nombre; al reconocerla se le ponen las acciones de la ficha.
- `activeHerb`: la hierba activa caduca (lo que dure su efecto, o 1 hora) y el descanso largo la borra.
- Hierbas con salvación, prueba o daño y sin efecto propio: no cuentan como tomadas. Daño en el botón de *Veneno calacaza*, *Aliento de dragón*, *Maraga*, *Hierba de hombre-rata*, *Vid astilla áspera* y *Arena de dragón*; salvación en *Polvo urticante* y *Rosa del olvido*.
- La flora de *Amethyst Dragon* se gasta, se vende, se da y se busca como las demás. Las hierbas con cargas desaparecen al agotarse.
- *Recolección madura* solo por dote, rasgo o trasfondo: unos *Útiles de herbolario* daban siempre el máximo de cargas.
- Se paga con cualquier moneda y con cambio. Nombres en inglés con Foundry en inglés.

### Ventana y panel
- «Usar» llama a la actividad del objeto (antes gastaba a mano y no tiraba nada). Salen también remedios, pociones y bebidas.
- Abierta desde el panel con alguien fuera del grupo, se queda con él. Se refresca sola cuando cambia la mochila. Las listas usan todo el alto y las pestañas no se cortan.
- En el panel, las casas de Locked & Loaded se llaman «Marca», no «Fabricante».
- Diagnóstico: comprobación de una hierba de principio a fin. Migración: dosis, acciones y efectos de lo que ya está en el mundo, sin tocar nombre ni texto.

## 2.10.0

### Fallos y averías (`data/misfires.mjs`, `engine/misfire.mjs`)
- Todas las armas de fuego llevan **Fallo**, también las mágicas y en cualquier modo de reglas: 1, 2 o 3. Antes, con las reglas unificadas, ninguna fallaba. Solo *El Viejo Confiable de Garl* no falla nunca, además del cobre de Mechanus y el cañón resbaladizo.
- Al fallar se tira 1d12 + lo que haya subido el número: doce averías, seis de ellas con salvación, daño o estado que resuelve la tarjeta. Cada fallo suma 1 al número (`flags.foul`), hasta 5.
- Reparar es una acción y una prueba para todas (las de *Asinine* se arreglaban sin tirar). Kit de armero: ventaja, y limpia si se supera por 5. Sin herramientas: desventaja. Fallar por 5 la deja peor.
- El aceite de armero ya no repara sin tirada: baja la CD en 5 y limpia el arma. Kit de limpieza, frasco de precisión y kit de reparación hacen algo y su texto lo dice.
- Los descansos limpian. El mantenimiento también quita averías. Calidad pobre: +1 al número (antes, encasquillarse con un 1); superior: −1 y averías más leves.
- La *Escopeta chatarra goblin* deja su 1d4 propio: suma 3 a la tirada de avería. El revólver de cadena, el escupemuelas y la culebrina también suman.
- Ajuste «Fallo de las armas de fuego»: tabla de averías, solo encasquillarse o sin fallos. Comprobación nueva en el diagnóstico.
- El cañón dracónico no gastaba el tiro con las reglas unificadas.

### Fabricantes (`data/firearm-makers.mjs`)
- Trece casas, solo nombre e historia. 58 armas que repetían nombre estrenan el suyo en los dos idiomas; ninguna desaparece. La migración renombra las del mundo que conservaban el de serie.

### Marcas, mods y piezas
- Las once marcas de Locked & Loaded hacen lo que dicen.
- Mods: la *Mira táctica avanzada* quita la desventaja por alcance largo y la *Mira buscadora* ignora la cobertura (solo salían como aviso). El *Armazón maestro* enseñaba un +1 al ataque que no tiene.
- Accesorios de Faz Bindlestick: funcionan *Cerrojo recto*, *Tambor basculante*, *Silenciador*, *Recámara elemental*, *Enlazador etéreo* y el cambio de elemento del *Potenciador ajustable*; uno por sitio, como en su libro, y con su texto en el banco de armero.
- *Cargador rápido* y *Peine cargador*: recargan con la interacción con un objeto desde el panel.
- Sin culata y *Tirador de primera línea*: quitan de verdad la desventaja a quemarropa.

## 2.9.1

- «Carga» (un disparo por acción) desaparece de 45 armas de fuego: en las de varios tiros anulaba el cargador; en las de un tiro sobraba, porque ya se recargan. Las que solo tenían esa regla ganan Capacidad 1 y Recargar.
- Precios según el daño por turno medido: Faz Bindlestick de dos cañones, cerrojo, palanca y tambor (`costMod`, también en la armería), Locked & Loaded de repetición y *Rifle de caza doble*.
- `applyTacticalRebalance` admite `dropProps` también en armas sin `addProps`.
- La migración de armas de fuego se repite: vale desde la 2.8 y desde la 2.9.0.

## 2.9.0

### Armas de fuego
- `data/firearms.mjs`: todas las de los trece libros, en una sola tabla y con un criterio (arriba del archivo). De un tiro, 2d6 a 3d10; de tambor, palanca o cargador, 2d6 o 2d8; de cerrojo, 3d8 a 4d10. Precio según lo que hacen: `aa-revolver` 1800 → 900 po, `gc-revolver` 3000 → 1500 po, `chain-revolver` 150 → 1200 po, `sawed-off-shotgun` 70 → 550 po.
- El fallo de *Arcane Artillery* baja (el revólver fallaba con un 5 o menos; ahora, con un 2 o menos).
- Las casi iguales se distinguen con propiedades que ya existían: Brutal, Letal, Veloz, A quemarropa, Vuelo certero, Montura, Oculta, Uso cuerpo a cuerpo… No se quita ninguna.
- El dado de las clases de Faz Bindlestick sube también en las que se montan en la armería (`FB_CLASSES`).
- El material para fabricar las de Gunpowder Codex guarda la proporción del precio.

### Talleres de Gond (`book: "gond"`, creación propia)
- 24 armas: ocho revólveres, seis pistolas y diez largas. Siete mágicas: *El Viejo Confiable de Garl*, *La Última Palabra de Gond*, *Réquiem de Mezro*, *Doña Paciencia*, *Gemela de Puerto Nyanzaru*, *Lengua de Dendar* y *Corazón de los Picos Llameantes*.

### Reglas
- **Fiabilidad:** baja 1 cada seis balas recargadas (`flags.llRounds`); con cargadores de seis o más, en cada recarga, como antes.
- **Palanca y corredera:** se accionan con el propio ataque. **Cerrojo:** acción adicional (antes, acción); con Cerrojo recto, gratis.
- **Uso cuerpo a cuerpo:** hace el daño del arma que indica (antes, siempre 1d8).
- 31 armas de fuego de Faz Bindlestick, Grim Hollow y Tome of Heroes no decían qué munición usan, y las de *Tome of Heroes* no se recargaban nunca. Las que se montan por piezas en la armería llevaban el icono de una espada.
- El *Mosquete giratorio enano* cargaba una sola bala: su cargador es de ocho.
- **Cuerda silenciosa** en un arma de fuego: el disparo se oye a 5 pies.

### Otros
- 59 iconos propios (`tools/icons/guns.py`, `assets/guns/`, `data/gun-icons.mjs`).
- Página del manual «Armas de fuego: guía y Talleres de Gond». Filtro del botín por Talleres de Gond.
- Migración `migrateFirearms`: dados, precio, fallo, propiedades, iconos y textos de lo que siga como venía (`data/firearms-were.mjs`).

## 2.8.0

### ¿Qué arma busco? (jugadores)
- `data/weapon-styles.mjs` (qué se puede pedir, palabras que lo activan y puntuación) y `apps/style-app.mjs` (ventana). Se escribe o se marca lo que se quiere y salen las tres armas que mejor lo cumplen, distintas entre sí, con lo que les falta.
- Cuenta la Fuerza, la Destreza, el tamaño y la competencia de quien la va a llevar. Límites: precio, competencia, pólvora y, para el DJ, mágicas.
- Entradas: menú de la cabecera de la ficha, «Buscar por estilo» en la Tienda (solo lo que hay ese día, al carrito) y `ArmasAmpliadas.openStyleFinder(actor, mercader)`.

### Equipar rivales (DJ)
- `data/rival-kits.mjs` (14 papeles, todo armas corrientes del catálogo), `engine/rivals.mjs` y `apps/rivals-app.mjs`. Corriente, veterano (arma de material especial) o jefe (arma con Marca y leyenda).
- Las armas corrientes del PNJ se guardan en `flags.rival` y se devuelven; las naturales y las mágicas no se tocan. Conserva la CA de su perfil salvo que se pida lo contrario.
- Al caer fuera de combate, o al borrar el combate, sale una tarjeta para el DJ. «Recoger lo que llevaban» lo pasa al Generador de botín y a su historial.
- Entradas: barra de tokens, menú de la ficha del PNJ y `ArmasAmpliadas.openRivals(actor)`.

### Forja
- Quitar una mejora de grado vuelve al grado y al efecto de fábrica; quitar una piedra rúnica conserva la sintonización que la pieza ya pedía; desencantar conserva «mágica» y el umbral de crítico.
- La mejora Ballesta de repetición daba un precio imposible (NaN) y al quitarla se llevaba la recarga de fábrica.
- Al quitar un material se recupera el nombre, y la acción de Vínculo del alma desaparece con él.

### Generador de botín
- Los materiales se aplican con `applyMaterial` sobre un borrador en memoria (`draft-item.mjs`): mismo precio, efectos y forma de quitarlos que en la Forja. `buildLootEntry`, `generateLoot`, `addLootEntry`, `addSpecificLootEntry`, `rerollLootEntry` y `rollChultFind` son ahora asíncronas.
- El hito de las Marcas se sortea y respeta la rareza máxima (antes, siempre el más alto). Volver a tirar un objeto da otro de su misma clase.
- Temáticas Barovia e Infraoscuridad revisadas. Entregar todo a un personaje vacía el botín, para no darlo dos veces.

### Tienda
- Categoría nueva «Equipo de aventura»: más de cien objetos que no vendía nadie, repartidos por especialidad.
- Precios de menos de 1 po en plata y cobre, y hasta 10 po con su plata; se redondea hacia arriba. El precio de venta nunca supera al de compra.
- **Cambio de equilibrio:** más género al día (de 6, 10, 14, 18 y 24 a 9, 14, 20, 28 y 38 objetos, de aldea a metrópolis), con más sitio para armas y armaduras. Se nota al renovar el stock.
- Las armas de fuego de relojería cuentan como armas de fuego. Se venden cuatro materiales que nadie ofrecía: armadura de madera, melocotonero, acero lavado por las olas y forja maestra.

### Otros
- La cadena de combate a dos manos lleva la propiedad A dos manos, como decía su texto (`migrateTwoHandedChain`).
- Diagnóstico: grupo «Buscador y rivales». Pruebas nuevas: `rivals.test.mjs` y `forge-loot-shop.test.mjs`.

## 2.7.57

### Pociones de maná
- `data/mana.mjs` (cuentas) y `apps/mana-dialog.mjs` (ventana): al beberlas tiran solas y se eligen los espacios gastados que vuelven, hasta nivel 5, también los de pacto. El resultado se guarda en `flags.mana` hasta el siguiente descanso largo: cerrar la ventana no lo pierde y volver a tirar no lo cambia.
- Sin espacios gastados, o si ya se ha tomado una, avisan antes de gastarse.

### Munición viva
- `engine/live-ammo.mjs` (nuevo): «Cargar con una criatura» en el cañón (`aaLiveAmmo000000`). De buen grado o con tirada enfrentada (`load`); quien está dentro a la fuerza intenta salir al empezar su turno (`escape`). El disparo no gasta bala y saca la tarjeta del aterrizaje (daño del paréntesis, o el del arma si fue a la fuerza, y Atletismo o Acrobacias CD 10).

### Arcanis
- Munición de asedio según la tabla del libro: carmesí, *bola de fuego* de nivel 6 (11d6; era un muro de fuego de 5d8); amarilla, *plaga de insectos* de nivel 6 (5d10 perforante; era nube aniquiladora); negra y carmesí, *oscuridad* y *bola de fuego* de nivel 6 (11d6; era nube incendiaria de 10d8).
- Silbatos de monstruo: cuatro poco comunes (400 po) y cuatro raros (2500 po); eran raros y muy raros.
- 41 objetos que solo tenían texto ganan sus acciones en `magic-gear-fx.mjs`: silbatos, figurillas, cuernos, anillos, capas, tocados, *Reloj de arena de Kroneus*, *Guardia de Lord Khidath*…

### Textos
- Munición corriente, cartuchos especiales, munición de asedio, armas de fuego mágicas y piezas de equipo que se quedaban en una frase.
- 50 fichas en inglés con sus habilidades en lista, como en español. Las viñetas sangradas se pintan dentro de la de arriba (`formatRichBody`).
- Fuera las referencias a capítulos y páginas del libro; los objetos que se sintonizan con un lugar explican cómo.
- «ft» pasa a «pies» en los textos en español.

### Diagnóstico
- Grupo «Pociones»: botón y efecto de cada una, el ciclo completo del elixir de furia y los espacios de las de maná.
- Migración `migrateArcanisActs`.

## 2.7.56

### Forged in Magic, comparado con el libro completo
- Rareza, sintonización y precio de 142 objetos según el libro. `data/fimr-fixes.mjs` guarda lo que decían antes, para corregir en el mundo solo lo que siga igual.
- Catorce objetos de Arcanis tienen una parte que solo funciona sintonizando: sintonización opcional. Diez de *Tome of Heroes* la piden según su texto y no la llevaban en los datos.
- Textos completos (descripción, historia y aptitudes) de *Culdari*, *Rompetierras*, *Espada hoz*, *Hoja de Natüs*, *Beso de Beltine*, *Látigo de la hussuma*, *Daga de los mil cortes*, *Honda buscadora*, *Broche de las ramas doradas*, *Collar y llave de sumisión* y *Horquillas de peinado prensil*. Fuera 44 pies de foto y cabeceras metidos en las fichas inglesas.
- Los objetos con versión menor y mayor cuentan solo lo suyo (*Anillo de lucidez*, *Brida de equitación*, *Botas de serpiente*, *Maestría sanguínea*, *Orbe de visión*, *Espada de las maravillas*).
- Acciones: *Amuleto de los fieles*, *Guantes del diplomático*, *Flautas del juglar loco*, *Collar y llave de sumisión*, *Horquillas*, *Anillo de vida ilusoria*, *Orbe de visión mayor*, *Hoja de Natüs* (sirviente y maldición), *Honda buscadora* (`coverIf`), *Broche* (tenía una ventaja inventada).
- Runas: las 25 fichas llevaban las tablas del libro (tres rarezas), que no son las del módulo; cinco llevaban el texto de otra. Ahora enseñan la regla que se aplica. *Aguante* y *Serenidad*: ventaja con condición en vez de +2.

### Pociones y objetos de un solo uso
- `data/brews.mjs` + `engine/brews.mjs` (nuevos): efecto con duración, garras (`betterFist`), condiciones que se curan y resaca con botón (al borrarse o apagarse el efecto).
- `gearActivity` admite `type: "attack"` y curación de puntos de golpe temporales (`temp`).
- Fetiches de animales y de monstruos, polvos, pinturas de guerra, aceites de deslizamiento y etereidad, brea de zapador, disolventes, esfera de tropiezo y munición de vidrio o dentada: en `magic-gear-fx.mjs`.
- `ad-net`: CD 8 + competencia + Destreza de quien la lanza (era 12 fija).
- Aceites de *Locked & Loaded*: *Vapor argénteo* y *Arcano* marcan el daño como plateado o mágico; *Sellado supremo* protege del agua.

### Textos
- Unas 625 armas, armaduras y escudos corrientes ganan una segunda o tercera frase; las que solo tenían la regla, una descripción (es/en).
- Fuera de las fichas: «Ajuste del módulo», «Estadísticas propuestas», el aviso de precio y otras notas internas. Los ajustes siguen listados en el manual.
- `forgeNote` (en `build.mjs`): kits, runas y lingotes toman su regla de la mejora, el encantamiento o el material; su ficha solo guarda la descripción.
- `MaterialDesc` de fervidita, acero vítreo, aceros de Sarish y azurita describían otras reglas.
- Forja: la vista previa de las runas de Arcanis usaba claves que no existían y anunciaba +1d4 de fuego para la fervidita.
- Migración `migrateArcanis`; `ourText` evita pisar los textos retocados a mano.

## 2.7.55

### Forja
- `engine/armor-wear.mjs` (nuevo; `shredArmor` venía de `artillery.mjs`): Con rebordes baja 1 la CA de la armadura intermedia o pesada, una vez hasta repararla; Destrozadora sigue igual. Irrompible (armadura) evita las dos. La pieza dañada gana la acción «Reparar armadura» y guarda en `acLost` los puntos que hay que devolver. A un PNJ con la CA fija se le baja esa CA.
- `engine/forge-live.mjs` (nuevo): Afortunada saca una tarjeta al fallar que deshace el gasto del tiro (munición, cargador, cerrojo, Veloz, Difícil de manejar) y repite la misma acción. Ensangrentada cura al caer la víctima, por el daño que recibe de verdad (`dnd5e.damageActor`), no por el que se tiró.
- Pruebas del módulo: «Armadura que se estropea y se repara».

### Armas
- Fuera las líneas de «Maestría» (reglas de 2024) de 54 armas y los resúmenes entre paréntesis con dados y precios viejos; también las notas internas del machete y la arbalesta de Grim Hollow.
- Ajuste de equilibrio: `studded-mace` +Veloz, `heavy-javelin` +Impulso 1d10, `windlass-crossbow` +Demoledora, `spring-loaded-javelin-thrower` +Afianzada 1d12, `knobbed-club` +Pendenciera, `masons-hammer` +Con asta, `hatchet` +Diestra, `net-launcher` +Enredadora.
- Bomba pegajosa: salvación de Destreza CD 12 o apresado, sin daño ni explosión (*Goblin Arsenal*: apresa y se suelta con Atletismo CD 12; la salvación en vez del ataque es de la casa). Se gasta al lanzarla. Pierde Demoledora y Ajuste goblin, que solo cuentan al atacar.
- `net-launcher` y `ratcatchers-net` apresan al impactar; cada red lleva en su efecto cómo soltarse (`Build.NetEscape`).

### Forged in Magic (textos cortados o cambiados, comparados con el libro)
- *Culdari*: 3d6 contra dragones y sséthricos (tenía 2d6 necrótico inventado) y dominio de muertos vivientes. *Rompetierras*: 3 cargas, onda de choque y elemental de tierra (llevaba el efecto de *Desesperación*). *Armadura de torneo*: acapara las miradas (tenía ventaja en Interpretación, inventada; el libro no da la CD).
- Texto y acciones nuevos: *Daga de Yig* (crece con el nivel; no pide sintonización), *Cabezas de bronce*, *Bastón de las nubes* (cargas y conjuros), *Cuerno de tormenta*, *Anillo de bilocación*, *Vara del segador* (zombi), *Aceite santificado*, *Espada hoz* (maldición), *Hermandad de la Cicatriz*. *Látigo de la hussuma*: enredar, una vez al amanecer.
- *Amuleto de los fieles* y *Guantes del diplomático*: sus aptitudes están más allá de las páginas legibles; el texto lo dice y las fija el DJ.
- Fichas inglesas: restos de maquetación en siete objetos y siete armas de Arcanis con la frase cortada.
- Migración `migrateRecovered`.

## 2.7.54

- Panel: `actionIcon` da un icono por tipo a las acciones sin uno propio y una acción sin cargas suficientes sale apagada (`canUse`).
- Munición con acciones propias (`acts` en `magic-ammo-fx.mjs`): `autoDestroy: false`, para poder usar la de la última.
- `lookup` en `engine/attack.mjs`: `fromUuidSync` lanza un error con los documentos de un compendio; la salvación sigue y el aura sagrada solo avisa.
- El manual (`manual.mjs`) y `prop-origin.mjs` leen el catálogo con `applyTacticalRebalance`: enseñaban precios, dados y propiedades sin ajustar en unas 170 armas.
- `AMMO_FOR`: doce arcos, ballestas y hondas que no decían qué munición usan (daikyū, hankyū, arcos compuestos de Grim Hollow…) solo ofrecen ya la suya.
- Ajuste de equilibrio: `toh-clockwork-crossbow` y `toh-dwarven-revolving-musket` tenían Afianzada sin dado (no hacía nada); ahora 1d10.
- `fimr-tralian-hammer` tenía la descripción de una versión mágica.
- Las tarjetas `aa-magic-act` y `aa-magic-save` avisan si su objeto ya no está.

## 2.7.53

### Objetos mágicos con nombre propio
- `scripts/magic-parts.mjs` (antes `magic-armor.mjs`) construye las actividades y los efectos de cuatro tablas con el mismo formato: `data/magic-armor-fx.mjs`, `magic-weapon-fx.mjs`, `magic-gear-fx.mjs` y `magic-ammo-fx.mjs`. Conjuros y criaturas del SRD en `data/srd-refs.mjs`; los conjuros de *Forged in Magic* salen del compendio del módulo.
- `engine/magic-items.mjs`: daño y ataque contra ciertas criaturas (`hit`, `bonus`), dados de crítico (`crit`), tarjetas con la acción del objeto (`offer`), efectos que se ponen al impactar (`riders`), cargas que se ganan golpeando (`gain`), golpes sin armas (`fists`) y protección sin armadura (`bare`, `unarmored`).
- Los objetos que se quedan en texto están apuntados, con su motivo, en `WEAPON_TEXT_ONLY` y `GEAR_TEXT_ONLY`; `tests/magic-effects.test.mjs` no deja que haya otros.
- Los fetiches con cargas o que se recargan ya no se destruyen al primer uso.

### Datos corregidos (no coincidían con su texto)
- Daño extra: Ira 2d6 → 2d8 fuego; Madre de las Sombras 2d6 → 1d10 necrótico; Inquebrantable, Martillo de la claridad, Aullaalmas, Látigo de la hussuma y Brazalete de cola esmeralda no lo tenían; Espada aullante, Santos Soldados y Arco atronador no lo llevan; Flamígera Firecrux solo con la hoja encendida (2d6); Látigo del Rey Demonio solo con sangre infernal; Fuego nocturno cambia el tipo a radiante.
- Látigo de la hussuma +2 → +1; Misericordia: +2 solo contra muertos vivientes. Muerte silenciosa: alcance normal 320. Clavas del doble: arrojadizas 20/40. Forjador de cadenas: vestida, no arrojadiza.
- Los ataques aparte «Vs. infernal», «Vs. trol»… desaparecen: lo suma el propio ataque.
- Sintonización de las armas de *Tome of Heroes*, *Locked & Loaded* y arcanas: se guardaba como `true` y dnd5e no la reconocía.
- Textos: *Vara del segador* y *Honda buscadora* estaban cortadas; la ficha inglesa del *Tabardo del guerrero renuente* llevaba pegado otro capítulo del libro. *Culdari* dice sus valores.

### Forja
- `scripts/forge-fx.mjs`: Sagrada, Desafiante, Repetidora, Bolsillo de contención, Irrompible, Frenadora, De salto y Disfrazada hacen algo. Soporífera, Gancho aturdidor, Paralizante e Invulnerable ponen su efecto.

### Estados que no se ponían
- Granadas cáscara de destello y de polvo (la clave estaba mal escrita: `blinded` en vez de `blind`), Red (AD), Bomba antimagia (constructos), Flechas y Virotes de hechizo.
- *Abrasametales* y *Descarga* miran si la armadura es de metal, no solo si hay armadura.

## 2.7.52

### Daño de las armas (balanceo intencional)
- *Difícil de manejar* (9 armas): con Ataque adicional, el único golpe del turno suma un dado del arma y el modificador por cada ataque al que se renuncia (`heldBackAttacks`, `engine/damage.mjs`). Solo en la acción de Atacar del propio turno, ni en ataques de oportunidad ni con Fuerza 24. A nivel 5 el Ultramandoble hacía 17,5 de media por turno contra 22 del Mandoble; ahora hace 26.
- *Ultramandoble*: + Demoledora y Zancadilla. *Mandoble colosal*: 2d10 e Impulso (3d10).
- Un dado más: Kau sin ke, Kyōgetsu-shōge, Sodegarami, Pértiga atrapahombres (1d4 → 1d6) y Tridente de pescador (1d6 → 1d8). Escopeta chatarra goblin 1d4 → 1d8.
- Precios: Lanza de dos puntas 100 → 45, Cimitarra de doble hoja 100 → 60.
- `migrateWeaponDice`: sube el dado de las que ya estaban en el mundo solo si nadie lo había cambiado.

## 2.7.51

### Armas no mágicas: cada una con su motivo (balanceo intencional)
- Cuarta pasada de `REBALANCE_PATCHES`, con propiedades que ya existían: las clásicas que venían peladas (Arco largo y corto, ballestas, Jabalina, Dardo, Honda, Guadaña, Red…), herramientas y armas de aldea, armas gemelas, las de *Goblin Arsenal* (su ajuste solo era una pega) y las que solo traían desventajas.
- `tests/weapon-choice.test.mjs`: ninguna arma sin propiedad ni superada en todo por otra igual o más barata. Excepción razonada: chispa y mecha de *Faz Bindlestick* (la mecha no dispara con lluvia fuerte).
- Precios: Pistola de pólvora 250 → 150, Trabuco y Fuelle de llamas 750 → 300, Mosquete de mecha 350 → 150, de rueda 600 → 200, Pistola de chispa (Altheria) 300 → 180, Ballesta picaresca 100 → 60, Jian doble 60 → 45, Bayoneta 5 → 3; suben Rifle de ráfaga 240 → 1200, Bastón-pistola 55 → 220, Arco compuesto 50 → 90 y Gythka 5 → 40.

### Arreglos
- *Zancadilla (GH)*: la CD usaba la característica de lanzar conjuros; ahora 8 + competencia + la mejor de Fuerza y Destreza, y trae el efecto de derribar.
- *Apresadora* tiene acción y efecto; *Guantelete* y *Vestida* cuentan al desarmar; *Oculta* y *Subacuática* avisan en su tirada.
- Los repartos de propiedades (2.7.49 a 2.7.51) se aplican una sola vez a lo que ya estaba en el mundo: antes, una propiedad quitada a mano habría vuelto con cada versión.

### Tienda
- Rasgos y comparación también en las armas (`itemTraits`, `compareTraits`).

## 2.7.50

### Armaduras y escudos no mágicos: elegir por algo más que la CA (balanceo intencional)
- `ARMOR_REBALANCE_PATCHES` reparte propiedades que ya existían en la forja entre todas las piezas normales, las 12 clásicas incluidas. Ninguna queda sin propiedad ni superada en todo por otra más barata (`tests/armor-choice.test.mjs`). La CA no cambia.
- Precios subidos: Placas de quitina 1700, Caparazón blindado 3800, Piel de centinela 1600, Tejido explosivo 300, Seda drow 160, Mallas recias 150, Escudo muralla 110, Pavés, Monedas, Tejido sombrío y Escudo torre de bastión 90, Tachones recios y Casaca de cazador 75, Piel mimética y Escudo de embestida 60, Sode 45, Abrigo blindado y Escamas ss'ressen 40, Hueso 35, Ladrón 30, Mimbre 25, Cueros de claro 20, Ratán 15.
- El Pavés cambia *Arraigada* por *Atrapa-flechas*; la Coraza de madera, *Aislada* (incompatible con *Transpirable*) por *Acolchada*.

### Propiedades que no hacían nada
- De serie (sin pasar por la forja) no traían su efecto ni su acción: *Liberación rápida*, *Con aletas*, *Articulada*, *Lastre pesado* (`scripts/armor-props.mjs`).
- *Endurecida* para sola el primer crítico de cada descanso largo; *Acolchada* devuelve un Dado de Golpe adicional (texto nuevo); *Empaladora* y *Bruñida* tienen acción; *Decorada* añade la propiedad Canalizador de dnd5e; *Aparatosa* reduce a la mitad trepar y nadar.

### Tienda
- Rasgos a favor, mixtos y en contra bajo cada armadura, y comparación completa con la que llevas puesta.

## 2.7.49

### Armaduras y escudos mágicos automatizados
- 52 piezas de *Nybor* y *Forged in Magic* pasan de texto a efectos y actividades (`scripts/data/magic-armor-fx.mjs`, `scripts/magic-armor.mjs`): resistencias, inmunidades, ventajas, conjuros del SRD con sus cargas y su CD, reacciones, transformaciones y maldiciones. Respetan la sintonización.
- Estado del portador: *Placas del salvador* y *Cota de la retaguardia* al bajar a la mitad de PG, *Égida del cruzado* con lanzadores divinos, *Armadura del mago de batalla* al lanzar conjuros, *Túnica rúnica khitani* al gastar un espacio, *Escudo firme de la legión* según los aliados adyacentes.
- Recargas parciales al amanecer como en su texto (Cradok Morket, Escama del Dragón de Fuego, Escudo del Defensor…).
- `migrateMagicArmor`: añade lo que falta a las que ya estaban en el mundo.

### Arreglos
- Las defensas del objetivo (*Atrapa-flechas*, *Protegida*, adamantina, encantamientos defensivos de Nybor) solo se miraban si el arma del atacante tenía algo del módulo.
- *Arraigada*, *Aligerada* y la Intimidación de *Con pinchos* no hacían nada en escudos.
- Texto cortado en *Armadura de torneo* (efecto propuesto por el módulo: ventaja en Interpretación; el libro no trae el texto entero) y *Hermandad de la Cicatriz*.

## 2.7.48
- **Textos compartidos:** `EXP.Settings.dsnTheme.Hint`, igual que en Expedición por Chult 1.55.0.

## 2.7.47
- **Flash Rolls** (`flash-guard.mjs`): su marca `tempInitiativeConfig` se quedaba en el personaje si la petición de iniciativa no terminaba, y Flash borraba cada tarjeta suya con tiradas; Midi-QOL se quedaba sin dónde escribir el daño. Se quita al usar una actividad o tirar otra cosa, al borrarse el mensaje de la petición, al irse el jugador y al cargar si la petición ya no existe.
- **Prueba nueva** `flash-guard`.

## 2.7.46
- **Adicciones en Heridas Graves:** fuera `since` (eran segundos y la clínica espera un día); llevan `addiction: true` para que se nombren como lo que son.

## 2.7.45
- **API** `drugName(id)`: nombre de una sustancia por su clave, para la clínica de Heridas Graves 3.20.1.

## 2.7.44
- **Botones de opción invisibles**: `position: relative` en `.aa-seg-opt`, `.aa-hands-opt` y las fichas de la Forja, para que no estiren la ventana ni la desplacen al recibir el foco.

## 2.7.43
- **Remedios** (`herbolario/data/remedies.mjs`, `herbolario/items-pack.mjs`): los 12 de las enfermedades nuevas de Expedición por Chult 1.54.0, con los mismos ids y textos (`EXP.Remedy.*`, `EXP.Save.*`).
- **Prueba nueva** `module-load`: el módulo se carga como en Foundry, cuando `game.i18n` aún no existe.

## 2.7.42
- **Manual** (`scripts/manual.mjs`): `RICH` pasa las descripciones por `formatRichBody` (antes salía el formato en crudo); página `gearIndex` con los libros sin página propia, y Galore solo con lo suyo (de 777 KB a 10 KB); índice con todas las páginas; navegación también en las dos del Herbolario; HUD, integraciones, herramientas y ajustes al día; alcance de los conjuros (salía `[object Object]`).
- **Manual del Herbolario** (`herbolario/manual-pack.mjs`): identificar, untar en armas, ajustes con su nombre real, cifras y CD sacadas de los datos, y preguntas frecuentes corregidas.
- **`formatInlineMd`**: la negrita puede llevar cursiva dentro.
- **README**: cifras y novedades.
- **Prueba nueva** `manual-facts`.

## 2.7.41
- **HUD:** botón `identifyHerbs` (barra BG3 y panel) con `unidentifiedHerbs(actor)`; `openHerbalism(actorId, { tab })`.
- **Herbolario:** `herbKind`, `stackUnidentified`; `giveMedicinalHerbs(actor, lbs, { identified })` y las hierbas a granel se identifican; al revelar, se juntan las iguales. Sin identificar no cuentan para cataplasmas ni fabricar.
- **Arreglos:** la botica mostraba «Usar» en plantas sin identificar; `dnd5e.preUseActivity` las para en la ficha; `updateItem` revela las identificadas desde dnd5e; textos fijos en español pasan a `lang`.

## 2.7.40
- **Ventaja y desventaja en efectos (`scripts/roll-modes.mjs`):** campos `….roll.mode` de dnd5e 6 en vez de `flags.midi-qol.(dis)advantage.…` y `flags.ac5e.(dis)advantage.…`. Midi-QOL eliminó `advantage.ability.save/check.X`; AC5E solo mira el tipo de tirada de la clave («save.con» contaba para todas las salvaciones y «all» también para ataques). De 63 efectos con ventaja o desventaja, 36 estaban mal: 11 no hacían nada y 25 tocaban tiradas de más.
- **Condiciones de AC5E 14 (`rollWhen`, `WHEN`):** luz (`rollingActor.lightLevel`), veneno y asustado (`riderStatuses`); `dimLight` y `statuses` ya no existen.
- **Migración:** `migrateRollModes` convierte los efectos ya repartidos en objetos, personajes y fichas de escena.
- **Intoxicación:** la competencia perdida se pone en `rolls[0].data.prof`, que dnd5e 6 respeta.
- **Lentitud (Nybor):** la lleva su efecto; se retira el gancho de iniciativa para no contarla dos veces.
- **Aceite de brillo argénteo** (`traits.weaponBypass` no existe), **reducción de daño arcana** (`dm.amount.ALL`) y **arbusto adormecedor** (`damageType=temphp`).
- **Prueba:** `tests/roll-modes.test.mjs` lee los 367 efectos del módulo como lo hacen dnd5e, Midi-QOL y AC5E.

## 2.7.39
- **Daño que se perdía al rehacer la tirada (`scripts/engine/damage.mjs`):** la foto de `onPreDamage` guarda la tirada entera (partes, modificador, tipo, crítico, propiedades y notas) y `restorePreDamage` la repone lo primero en `onBuildDamage`, sin duplicar. Compara sumandos sueltos, porque AC5E parte la fórmula por cada «+» y Nik's Tweaks etiqueta los modificadores. La foto se borra al empezar la siguiente tirada del arma.
- **Se recuperan:** cambios de tipo de daño, munición que sustituye el daño, `mgc`/`ada`/`sil` añadidas, notas sin daño y lo que da otro objeto equipado. Demolición y Asedio ya no pueden contarse dos veces.
- **AC5E sin Midi-QOL:** el daño extra va en la tirada base con su tipo, porque AC5E recorta las tiradas añadidas.
- **Ventaja y desventaja (`scripts/engine/attack.mjs`):** dnd5e 6 decide el modo antes de `postBuildAttackRollConfig`, así que solo se escribía el motivo. Se calculan en `preRollAttack` (`attackSides`), donde las cuentan dnd5e, Midi-QOL y AC5E; en la ventana se corrige el botón si se cambia de modo o munición.
- **A quemarropa, Combate cercano y Vuelo certero** quitan su desventaja del recuento de Midi-QOL. La de AC5E, si se activan allí sus comprobaciones de alcance, sigue siendo cosa suya.
- **Críticos:** `critical.bonusDamage` en vez de `criticalBonusDamage`, que dnd5e 6 no lee (Mejora marcial, Senda brutal); Cruel se marca por tirada y no por texto; Atronadora y Rifle matador feroz se deciden con el crítico ya elegido; Acero lavado por las olas solo en crítico.
- **Arco corazón de tormenta:** 1d6 de relámpago que faltaba al crearlo.
- **Pruebas:** `tests/damage-rebuild.test.mjs` (12 360 combinaciones por cada forma de rehacer la tirada) y `tests/attack-sides.test.mjs`.

## 2.7.38
- **Textos `EXP.*`** igualados con Expedición por Chult 1.50.73.
- **CD en el idioma de la mesa** en las notas de veneno, las adicciones del HUD y la toxicidad del Herbolario.

## 2.7.37
- **Daño (`scripts/engine/damage.mjs`):** lo que se repone cuando Midi-QOL rehace la tirada es solo de la misma actividad. Antes, otra actividad del arma usada en los 15 s siguientes heredaba el daño extra del ataque.
- **Generador de botín:** importar preajustes aparece aunque no haya ninguno guardado; renombrar y borrar, solo el DJ; las tablas exportadas usan `name` (en v14 `text` está en desuso); sin etiquetas en mayúsculas.
- **Botín de herbolario:** ya no salen machetes, botas ni mosquiteros de Expedición entre las hierbas; en la temática de Chult cuentan como equipo.
- **Textos `EXP.*`** igualados con Expedición por Chult 1.50.72; versión de `package.json` y compendios al día.

## 2.7.36
- **Descripciones ES/EN:** añadida la descripción de *Estuche impermeable para pólvora* (`waterproof-case`) y corregido *Aceite de armero* (`gunsmith-oil`) para aclarar que es exclusivo de armas de fuego (sin ballestas).

## 2.7.35
- **Corrección en tooltip de arma rota (`scripts/apps/hud.mjs`):** importado `misfireOf` desde `../engine/guns.mjs` para mostrar la CD real (`10 + fallo`, `+2` en Meatgrinder) en lugar de `CD 10` fijo.

## 2.7.34
- **Tooltip inteligente de reparación en el HUD:** muestra si el personaje lleva *Aceite de armero* (`gunsmith-oil`, exclusivo de armas de fuego), herramientas de hojalatero (con CD exacta) o si el arma se repara sin prueba (Asinine).
- **Estuche impermeable para pólvora (`waterproof-case`, 5 po, 1 lb):** añadido en equipo; `setWet(item, true)` protege el arma de la lluvia salvo cuando se pasa `{ force: true }`.

## 2.7.33
- **Sincronización bidireccional `mpSeen`:** al identificar un espécimen de *Medica Plantarum* en el Herbolario, se añade también a `expedicion-chult.mpSeen` si el módulo está activo.

## 2.7.27
- **Sincronización de versión:** actualizado `VERSION` en `scripts/constants.mjs` (estaba en `2.7.13`) para coincidir con `module.json` (`2.7.27`), y reemplazadas las llamadas legacy `.render?.(true)` por `.render?.({ force: true })` en `scripts/apps/loot-app.mjs`, pasando `tests/static.test.mjs`.

## 2.7.26
- **Encargos en curso siempre visibles en la Forja (fix DJ):** quitada la condición `st.m ?` en `scripts/apps/forge-app.mjs:1127` que ocultaba la caja **In progress** (y los botones del DJ **Deliver / Cancel**) cuando la Forja se abría de forma directa sin venir de un mercader concreto.

## 2.7.25
- **Iconos 404 corregidos en Foundry v14:** sustituido `icons/commodities/treasure/chest-wooden-gold.webp` (incluido el `onerror` fallback de `loot-app.mjs`) por `icons/svg/chest.svg`, y `shield/buckler-wooden-round-brown` en `tome-of-heroes.mjs` por `icons/svg/shield.svg`.

## 2.7.24
- **Historial reciente (`lootHistory`)**: guarda automáticamente los últimos 10 botines generados en el *Loot Creator* para restaurarlos en un clic o vaciar la lista.
- **Exportar a `RollTable`**: botón en el pie del botín para convertir la tirada actual en una tabla nativa tirabile de Foundry VTT (`1dN`) con nombres, cantidades e iconos.
- **Presets personalizados completos**: ahora se pueden **renombrar** (`✎`) y **exportar/importar por JSON** entre campañas o mundos.

## 2.7.23
- **Presets agrupados y personalizados (`scripts/apps/loot-app.mjs`, `scripts/settings.mjs`, `styles/workbench.css`)**: los 19 presets del *Loot Creator* se muestran ahora en tres grupos (*Grado*, *Especialidades* y *Temáticos y raros*); además el DJ puede **guardar y eliminar sus propios presets** (`customLootPresets`).
- **Opción «Evitar duplicados» (`scripts/loot.mjs`)**: activada por defecto en `generateLoot()` y en *Más opciones*, para que las tiradas de varios materiales, hierbas o drogas no repitan objetos mientras queden opciones únicas.
- **Pruebas (`tests/loot-presets.test.mjs`)**: nuevas verificaciones para los temas `healing` y `blacksmith`, `noDuplicates` y el preset *Herrero*.

## 2.7.20–2.7.22
- Añadidos **9 presets nuevos** (*Herrero / Forja*, *Solo minerales*, *Solo drogas y licores*, *Solo curaciones*, *Solo hierbas*, *Supervivencia en Chult*, *Contrabando exótico*, *Cripta y no muertos* y *Alijo de la Suboscura*) y los temas `healing` y `blacksmith`.
- Los presets temáticos respetan tu `Encounter tier`, `Maximum rarity` y `1×–4×` actuales; solo los presets de grado (*Minion*, *Boss / Elite*, *Legendary Hoard*) cambian Tier y rareza.
- Corregido el resaltado CSS `.aa-wb-chip.is-active` en `styles/workbench.css` y añadidos tooltips distintivos en cada chip.

## 2.7.18–2.7.19
- Sincronización de los **20 remedios herbales** de `expedicion-chult` con sus `_id` fijos de 16 caracteres y paridad ES/EN.

## 2.7.17
- **Pulidora de identificación en la ficha de Foundry (`dnd5e 6.1.2`)**: `giveHamundHerb()`, `giveMpIngredient()` y `giveWildHerbalMed()` ahora también rellenan `system.unidentified.description` al crear el ítem oculto y `identifyHamundHerb()` lo limpia al identificarlo, evitando descripciones vacías o incongruencias al abrir la ficha directamente fuera del panel del Herbolario.
- **Pulidora de *Medica Plantarum***: el resumen de la bolsa (*Pouch*) en la pestaña *Medica Plantarum* ahora separa los ingredientes ya identificados de los pendientes (`+N sin identificar`), y el forrajeo directo (`_doMpForage`) tampoco revela el nombre real en el chat cuando la identificación está activa.

## 2.7.16
- **Identificación unificada de hierbas e ingredientes**: cuando **Identificar hierbas en descansos** está activo, `giveMpIngredient()` (*Medica Plantarum*) y `giveWildHerbalMed()` (*Herbal Medicine* silvestre) ahora también entregan los hallazgos **sin identificar** (sin marcar `mpSeen` ni revelar nombre/efecto en el chat), aparecen en la pestaña **Usar / Tinturas** con los botones **Identificar** y **Revelar (DJ)** usando el mismo presupuesto de descansos, y `identifyHamundHerb()` revela cualquiera de los tres pools.
- **Protección de recetas**: `mpMatchIngredients()` ignora ingredientes de *Medica Plantarum* que sigan sin identificar.

## 2.7.15
- **Compatibilidad dnd5e 6.1.2 (Médica Plantarum)**: actualizadas las 8 claves de ataque en `scripts/herbolario/data/medica-plantarum.mjs` de `system.bonuses.{mwak,rwak,msak,rsak}.attack` a `system.rolls.attack.{mwak,rwak,msak,rsak}.bonus` para eliminar los avisos de depreciación en consola.

## 2.7.14 — Limpieza de claves huérfanas de Flash y compatibilidad dnd5e 6.1.2

- **Traducciones (`lang/es.json`, `lang/en.json`):** eliminadas las 7 claves huérfanas de Flash Token Bar heredadas de *Expedición por Chult* (`EXP.Save.RollAll`, `EXP.Save.RollFlash`, `EXP.Settings.flashAuto.{Name,Hint}`, `EXP.Tip.card.exp-save-all`, `EXP.Tip.flashCamp`, `EXP.Tip.flashMarch`).
- **Compatibilidad (`module.json`):** añadido `"verified": "6.1.2"` para `dnd5e`.

## 2.7.13 — El clima de Expedición en el Herbolario

- `chultHerbBonus()` (`chult-bridge.mjs`): bono del clima de hoy de *Expedición por Chult* al forrajeo (`ExpedicionChult.herbForageBonus()`, 1.42.0+); 0 sin Expedición, con una versión anterior o si falla. El Herbolario (`herbolario/apps/hamund-app.mjs`, `_doForage`) lo suma a la tirada de Supervivencia.
- Texto `EXP.Rules.Extra.weatherEffects` igualado con Expedición 1.42.0.
- Prueba nueva `chult-herb-bonus`.

## 2.7.12 — Recubrimientos y cargas a la vista en el HUD

- **`coatingsOf(actor, item)`** (`apps/hud.mjs`): `[{ kind: "oil"|"herb"|"poison", icon, name, left, frac, tip }]`, ordenados por lo que antes se acaba (`frac` nulo al final). Aceite: 60 min (10 si es condensado) desde `appliedWorldTime`. Hierba: `∞` si es permanente, «hasta descansar» (`Hud.CoatRestShort`) si dura hasta el descanso, y si no por sus segundos. Veneno: `×golpes`. Si el arma no lleva nada, mira su munición. Lo caducado no sale. `shortLeft()` da «45m» / «3h».
- **Barra de BG3:** `deckCell` pinta `.aa-bg3-slot-coat.is-<kind>` en la casilla de ataque (icono, lo que queda, barra al pie con `--v` y `.aa-bg3-slot-coat-more` «+N»); el borde luminoso toma el color del recubrimiento (ámbar aceite, jade hierba, violeta veneno). Con recubrimiento no se pinta la marca de mejoras de la esquina.
- **Panel propio:** fila `.aa-hud-coats` con una ficha `.aa-hud-coat.is-<kind>` por recubrimiento (icono, nombre, lo que queda, `.aa-hud-coat-bar`); los estados `oil` / `herbCoat` / `poison` no se repiten.
- **Cargas propias:** `itemChargesOf(item)` (`system.uses`); estado `itemCharges` (`Hud.ItemCharges`) y, en la barra, el contador de la esquina cae a `quedan/máx` si el arma no tiene munición ni cargas de actividad (en rojo a 0). La variable local de cargas de actividad pasa a `actCharges`.
- `registerHud`: gancho `updateWorldTime` que repinta el HUD si el personaje actual lleva recubrimientos con tiempo.
- Textos `AA.Hud.CoatOil`, `CoatHerb`, `CoatPoison`, `CoatHits`, `CoatRestShort`, `ItemCharges`. Prueba nueva `hud-coatings`.

## 2.7.11 — Lo que encontraron las Pruebas del módulo en Foundry

- **Materiales** (`materials.mjs`): al quitar uno, sus acciones (`aaAurorumMend000`, `aaDlarunRes00000`, `aaFeverRes000000`, `aaMournlode00000`, `aaZardazik000000`) no se borraban: se buscaban con `activities[id]`, y en dnd5e las actividades son una `Collection`. Nuevo `hasActivity()` en `engine/util.mjs`.
- **Arcanos y Nybor** (`arcane.mjs`, `nybor.mjs`): el bonificador mágico se restauraba con `null`, que un `FormulaField` no acepta; Foundry lo quita de la actualización y el +1 se quedaba. Nuevo `bonusValue()` (sin bonificador = `""`). Lo mismo en `migrateAttackOnlyAmmo`.
- **Munición asesina arcana**: el id de su actividad tenía 15 caracteres (`aaArcSlayAmmo00` → `aaArcSlayAmmo000`); Foundry lo rechazaba con «validation errors».
- **Veneno al impactar** (`engine/poisons.mjs`): en dnd5e 6 `CONFIG.DND5E.conditionTypes.x` tiene `name`, no `label`; se pasaba el objeto entero a `localize` («key.split is not a function»).
- **Mundo simulado de `diagnostics.test.mjs`** más fiel a Foundry v14 / dnd5e 6: actividades en `Collection` con ids de 16, `ForcedDeletion`, `null` descartado en campos de texto, estados con `name`, `localize` que revienta con claves que no son texto. Reproduce los cuatro fallos del informe del DJ antes del arreglo.
- `errWhere()`: el informe de las pruebas dice en qué archivo y línea saltó cada error.

## 2.7.10 — La Forja en las pruebas del módulo, y lo que encontraron

- **`scripts/magic-sources.mjs` (nuevo):** `magicSources(item, { props, except })` (encantamiento E, arcanos, Nybor, piedra rúnica, marcas, Progress Co., githsilver/thinaun, mejoras mágicas `MAGIC_UPGRADES`, aceite activo, hierba mágica activa) y `magicUpdate(item, upd, { add, remove, legacyNotMagic })`. `flags.armas-ampliadas.mgcBase` guarda si el arma era mágica antes de la primera fuente; sin el dato (objetos antiguos) se conserva `mgc`. Lo usan `applyRunestone`/`removeRunestone`, `applyBrand`/`removeBrand`, `applyArcane`/`disenchant`, Nybor (`syncNyborUpdate`), `enchant`, `applyUpgrade`/`removeUpgrade` (sin `mgc` en `addedProps`), `applyFirearmBrand`/`removeFirearmBrand` (Progress Co.), `applyMaterial`/`removeMaterial` (githsilver, thinaun) y los recubrimientos (`coatingMagicUpdate` delega; `coatMgc` antiguo se lee como «no era mágica» y se limpia).
- **Arreglos:** `removeRunestone` y `removeBrand` (al quitar la última) no quitaban `mgc`. Marcas: `brandsOrig` (thr, ret, rch, alcance) se restaura al quitarlas. Arcanos: `arcaneOrig` (ret, foc, alcance, sintonización, bonificadores) se restaura en `disenchant`. Mejoras: `upgradeHistory.addedAttune` y `removeUpgrade` quita la sintonización si nada más la pide (`ATTUNE_MODS`, arcanos, Nybor, runa). Materiales: `materialOrig.hadHvy` (la madera oscura ya no deja el arco sin *Pesada*) y `removeMaterial` borra el efecto de *Maestra forjada* (`aaMasterforged`).
- **Pruebas del módulo:** grupo *Forja* con `forgeCases` (pieza limpia → aplicar → algo cambia → motor y HUD → quitar → la pieza vuelve a ser igual en nombre, propiedades, daño, precio, peso, CA, fuerza, alcance, bonificadores, sintonización, actividades y efectos, y sin la marca del sistema). Piezas base del catálogo (espada larga, arco largo, cota de mallas, escudo, flechas, arma de fuego de *Locked & Loaded*); las piedras rúnicas sobre piezas con *Rúnica*. Los encantamientos (E) y los armazones de *Faz Bindlestick* no se quitan (se prueban aplicándolos). Progreso en la ventana (`Diag.ProgressItem`).
- Prueba `diagnostics`: la Forja entera sin fallos en el mundo simulado (efectos con `delete`, actividades como colección), y la magia al mezclar runa con aceite, arma mágica de por sí, objeto antiguo sin dato y marca con senda arcana.

## 2.7.9 — Pruebas del módulo dentro de Foundry

- **`scripts/diagnostics.mjs` (nuevo):** `runDiagnostics({ createActor, onProgress })` devuelve `[{ group, key, status, detail }]` (`pass`/`fail`/`warn`/`skip`) y `diagnosticsReport(results)` el informe en texto. Grupos: entorno (versiones de Foundry, dnd5e y módulo frente a `VERSION`; *Herbolario y Alquimia* inactivo; módulos de la mesa activos; API que usan Expedición y Heridas Graves), datos (venenos con `delivery`, aceites, `HERB_COATINGS`, los 10 compendios, textos del idioma activo), Herbolario (ids del compendio de las hierbas de Hamund), propiedades (las 362 registradas; **una arma de cada propiedad** construida con `buildItem` y pasada por `onBuildAttack`, `onPreDamage`, `onBuildDamage`, `statesOf` y `toolsOf`, con el arma y el error si algo falla), recubrimientos (aceite, hierba con su daño extra y el HUD, `mgc` al caducar, veneno de herida frente a ingerido, tarjeta al impactar y veneno gastado) e intoxicación (subir y bajar). Las pruebas de motor usan un personaje temporal (`flags.armas-ampliadas.diagnostic`) que se borra al terminar (también si algo revienta; uno que quedara de otra vez se borra antes); `ChatMessage.create` se intercepta durante la prueba y se restaura.
- **`scripts/apps/diagnostics-app.mjs` (nuevo):** ventana *Pruebas del módulo* (marco del taller; resultados por grupos; *Copiar informe*), menú de ajustes `diagnostics` (solo DJ), botón en el Actualizador y `ArmasAmpliadas.openDiagnostics()` / `ArmasAmpliadas.runDiagnostics()`. Textos `AA.Diag.*`.
- Prueba `diagnostics`: ejecución completa sin fallos en un mundo simulado, personaje borrado, nada en el chat, `ChatMessage.create` restaurado, y que detecta una propiedad sin registrar, el módulo en conflicto y un error a mitad.

## 2.7.8 — Salvación sin objetivo y venenos de herida

- **Tarjetas de salvación sin objetivo:** `onDamageRolled` crea las tarjetas de hierba (`coatingSaveCard`), veneno (`poisonSaveCard`) y aceite (*Monster Hunter*) aunque no haya objetivo; dicen «la criatura impactada» (`Coat.HitCreature`) y su botón lleva `target` vacío. En `cards.mjs`, `coatSave` tira entonces para los tokens seleccionados (o, si no hay, los marcados) y, sin ninguno, avisa (`Coat.PickToken`) y deja la tarjeta abierta. Sin objetivo, la condición de la hierba (`vs`, `autoPassResist`) va en el texto (`Coat.OnlyVs`, `Coat.NotIfResist`). El veneno se gasta al impactar haya objetivo o no.
- **Tipo de veneno (`delivery`)** en los 53 venenos: `injury`, `contact`, `ingested`, `inhaled`, tal como dice cada ficha (14 de *MrRhexx*, 10 de *Tome of Heroes*; los 29 de *Materials of the Realms* ya lo traían en sus datos y ahora pasa a la entrada). `isCoatablePoison` solo admite los de herida (`toh-poison-maddening-blindness` es de contacto o herida: sí); un veneno sin datos del módulo (*Basic Poison* del SRD) se sigue pudiendo untar. La prueba comprueba que el tipo de cada veneno aparece en su ficha.
- Pruebas: `weapon-coatings` amplía con el tipo de los 53 venenos, *Recubrir arma* sin venenos ingeridos, y las tres tarjetas sin objetivo (veneno que se gasta, botón que tira para el token seleccionado, aviso sin token, condición de *Golden Pine* en el texto).

## 2.7.7 — Recubrimientos de arma unificados (aceites, hierbas, venenos)

- **`scripts/engine/coatings.mjs` (nuevo):** base común. `coatTargets(actor, { weapons, ammo, damageTypes })` (armas y munición recubribles, equipadas primero; la usan `oilCandidates`, `poisonCandidates` y `coatingCandidates`), `isOilActive` e `isCoatingActive` (se reexportan desde `oils.mjs` y `herb-coatings.mjs`), `coatingMagic` / `coatingMagicUpdate` (propiedad `mgc`).
- **Propiedad mágica:** la marca `flags.armas-ampliadas.coatMgc` dice que `mgc` la puso un recubrimiento; se quita solo cuando no queda ningún aceite activo ni hierba mágica activa y el arma no tiene magia propia (encantamiento, arcano, Nybor, marcas, runa, marca *Progress Co.*). Se respetan los `addedMgc` guardados por versiones anteriores. **Corrige:** reponer un aceite sobre otro dejaba `mgc` para siempre (el segundo veía `mgc` y guardaba `addedMgc: false`); con aceite + hierba, caducar uno quitaba `mgc` aunque el otro siguiera, o lo dejaba para siempre.
- **Venenos (`poisons.mjs`):** la tarjeta de salvación y el gasto del uso pasan de `dnd5e.postUseActivity` (al atacar, aunque se fallara) a `onDamageRolled` (al impactar), con `poisonSaveCard` y el botón `aa-poison-save` (tira la salvación, aplica el estado si falla, cierra la tarjeta) más `[[/damage …]]`. `poisonSpecOf` devuelve `status: null` para los venenos que solo hacen daño (antes, «envenenado» por defecto). `poisonCandidates`: armas cortantes o perforantes y munición (regla de *Basic Poison* y venenos de herida). `touched()` incluye `coatedPoison` (la nota del veneno en la tirada de daño).
- **`cards.mjs`:** las salvaciones de aceite, hierba y veneno usan la misma función (`coatSave`).
- **HUD:** `inventoryCoatingsOf` (aceites, hierbas de recubrimiento identificadas, venenos untables) para el botón *Recubrir arma* (`Hud.CoatBtn`, `Hud.PickCoatTitle`) y la herramienta *Recubrir* del arma; el panel de arma de fuego sigue ofreciendo solo aceites (`useGunOil`). Herramienta y acción `cleanHerb` (`herbCoatingRemoval`). `toolsOf` exportada. Se quita un bucle de `weaponCells` que buscaba estados `coatedPoison`/`coatedOil` que no existen (las casillas de limpiar ya salían de las herramientas del arma). La Forja muestra la hierba y el veneno del arma, y el aceite solo si sigue activo.
- Pruebas: `weapon-coatings` (candidatos, `mgc` en las seis combinaciones, estado de los venenos, veneno al impactar y no al atacar, botón de salvación, limpiar hierba, casillas de la barra). `fixes-poisons-brands` deja de buscar el bucle quitado.

## 2.7.6 — Recubrimientos de hierba en el motor de la Armería

- **`scripts/herbolario/data/herb-coatings.mjs` (`HERB_COATINGS`, `isHerbCoating`):** las 19 hierbas que se aplican a un arma o munición, con duración, mágica/plateada, daño extra (`firstPerTurn`), salvación (`status`, `vs`, `autoPassResist`), efecto y nota en es/en. Cifras sacadas de sus fichas.
- **`scripts/engine/herb-coatings.mjs`:** `coatingCandidates`, `applyHerbCoating` (guarda `flags.armas-ampliadas.herbCoating`, añade `mgc`/`sil` y los retira al cambiar o caducar), `openCoatingDialog`, `coatingDamage` / `markCoatingHit` (primer impacto de cada turno por objeto y turno de combate), `coatingSave` / `coatingSaveCard` (botón `aa-herb-coat-save` en `cards.mjs`), `coatingNote`, `expireHerbCoatings` (tiempo, descanso largo para «hasta descansar», nunca las permanentes), `coatingHudInfo` / `coatingTimeText`, `registerHerbCoatings` (en `main.mjs`).
- **Motor:** `touched()` incluye `herbCoating`; `onPreDamage` suma el daño extra (con Midi-QOL siempre etiquetado, `1d8[cold]`, para que nunca se duplique aunque el arma haga daño del mismo tipo); `onBuildDamage` lo repone con Midi-QOL sin duplicar si la configuración se reconstruye; `onDamageRolled` marca el impacto y crea la tarjeta de salvación; `onBuildAttack` añade el recordatorio.
- **Herbolario:** `handleSheetHerbUse` devuelve `coating: true` (sin toxicidad ni hierba activa) y `register.mjs` abre el diálogo; `useHamundHerb` devuelve `reason: "coating"` y «Usar» en la ventana lanza la actividad del objeto.
- **HUD:** etiqueta y fila de mejoras `herbCoat` (con la munición recubierta en armas a distancia); en la barra de BG3, `is-coated` (brillo) e icono según aceite/hierba/otra mejora; nombres de casilla en dos líneas (`-webkit-line-clamp: 2`, `is-long` sube los iconos). `statesOf`, `upgradesOf` y `weaponCells` exportadas para las pruebas.
- **Refrescar fichas del Herbolario:** también `system.activities` (conservando los usos propios de cada acción) y los efectos del objeto (`herbalRefreshEffects`: crea con `keepId` o actualiza); comparación por subconjunto para no reescribir lo que ya está al día.
- **Nombres de efectos según idioma:** `Hierba:`/`Herb:`, etiquetas `OverTime` (*Numbing Bush*, *Troll Styptic*, *Violet Slime*) y `AA.Engine.CocaCrashEffect`.
- Pruebas: `herb-coatings` (de punta a punta: uso, candidatos, daño, turno, Midi, nota, salvación, dragones, resistencia al frío, propiedades, caducidad, HUD, barra), `effect-names-i18n`; `herbal-refresh` ampliada.

## 2.7.5 — Arreglos de la revisión de la 2.7.4

- **Venenos y peligros PFR con efecto para la víctima.** Los 12 `pfr_*` con estado (`paralyzed`, `poisoned`, `unconscious`, `blinded`, `incapacitated`) y `pfr_violetSlime` (`OverTime` ácido) se aplicaban con `buildHerbEffectData()` **a quien usaba el objeto** y sin salvación (`dnd5e.postUseActivity` → `handleSheetHerbUse` → `applyHerbActiveEffect`). Ahora llevan `victim: true` en `HERB_EFFECT_SPECS`: `herbItemData` les da una actividad de salvación (CD y característica de la hierba, alcance de toque) con el efecto `transfer: false` enlazado a la salvación fallida (`victimItemEffect`, id fijo `victimEffectId`); `buildHerbEffectData` devuelve `null` para ellos; `handleSheetHerbUse` los salta (ni efecto propio ni toxicidad) y `useHamundHerb` devuelve `reason: "victim"`, con lo que «Usar» en la ventana lanza la actividad del objeto. `pfr_butterspiceWeed` (se fuma) sigue siendo efecto propio. La prueba `adhoe-integration-v27` exigía el efecto sobre el usuario: ahora comprueba el efecto de la ficha.
- **Ids del compendio de hierbas estables.** `herbalCompendiumId("herb", id)` usa `HAMUND_COMPENDIUM_ORDER` (`data/hamund-compendium-order.mjs`: las 247 de la 2.6.4 y después las 22 nuevas). En la 2.7.4, *Polypad* insertada en la posición 63 de `HAMUND_HERBS` desplazaba los ids `expHamHrb0000064…0000248`. El orden visible no cambia. Prueba `herb-compendium-ids` con los ids de la 2.6.4 en `tests/fixtures/`.
- **Orcish Rotgut:** la nota de la tarjeta de consumo decía «CD 14 para orcos/semiorcos» fijo; ahora `orcDC` (16) desde los datos (`buildConsumptionCard` exportada para la prueba `intox-card`).
- `herbIconFor` y los iconos de hierbas pasan a `data/herb-icons.mjs` para que `hamund-herbs.mjs` y `hamund-effects.mjs` no se importen en círculo (`hamund-herbs` sigue exportando `herbIconFor`).
- `CLAUDE.md`: regla de ids del compendio (solo añadir al final) y efectos de víctima.

## 2.7.4
- **Unificación de CDs de alcohol en los 3 libros (`8–18+` en 4 grados):**
  - *Alcohol & Drugs* (`scripts/data/alcohol-drugs.mjs`): `goblin-boblin` y `table-wine` subidos de CD `7` → **`8`** (suelo de **Baja**). `terran-brandy` (CD `17`) ya aplica `intoxLevel: 2` (**Extrema**).
  - *Plants and Fungi of the Realms* (`hamund-herbs.mjs` + ES/EN): `pfr_angelWine` y `pfr_sunberryWine` subidos de CD `10` → **`12`** (**Media**), `pfr_blackcornWhiskey` subido de CD `14` → **`15`** (**Alta**); `pfr_helmthornWine` se mantiene en CD `10` (**Baja**).
- **Documentación (`CLAUDE.md`):** añadida referencia de unificación de los alcoholes de `AD_GEAR` y `PFR` bajo la escala de 4 grados.

## 2.7.3
- **Curva adaptada de alcoholes restaurada (`8–18`, 4 grados: Baja / Media / Alta / Extrema):** decisión de balanceo restaurada y ampliada para *Alcohol & Drugs*: Baja `8–11` (`Small Beer` 8, `Grog`/`Ale`/`Kumis` 9, `Chicha`/`Cider` 10, `Gnomish Toadstool Tonic`/`Mead`/`Wine, Common` 11), Media `12–14` (`Blackroot Ale`/`Sapphiriate`/`Sylvan Crystal Berry Wine`/`Wine, Fine` 12, `Brandy`/`Kasani Sake`/`Rum` 13, `Halfling Amber Bourbon`/`Whisky` 14), Alta `15–16` (`Moonshine` 15, `Shadowkarst Vodka` 16) y **Extrema `17–18+` (`intoxLevel: 2`)**: `Orcish Rotgut` **18** (**16** orcos/semiorcos). No potables: `Cleaning Alcohol` veneno CD `16`, `Disinfectant Alcohol` veneno CD `9`. `ad_blueYew` actualizado a `Sapphiriate (Alcohol CD 12)` en ES/EN.
- **Automatización en `hamund-effects.mjs` para 13 `pfr_*`:** soporte de `statuses` en `buildHerbEffectData()` y efectos reales para 12 venenos/peligros (`paralyzed`, `poisoned`, `unconscious`, `blinded`, `incapacitated`, `OverTime` `2d6` ácido) más `pfr_butterspiceWeed` (`-2` salvaciones de DES).
- **Documentación (`CLAUDE.md`):** revisado y ampliado con la tabla de la curva `8–17` + grado Extremo, el mapa real de automatización (`hamund.mjs`, `hamund-effects.mjs`, `intoxication.mjs`) y qué mecánicas de PFR se resuelven en mesa.

## 2.7.2
- **Pulido de *Plants and Fungi of the Realms* (ES/EN):** completados `corpsebomb` (penalizador acumulativo `-1` por hora y un éxito detiene el hongo), `rubyBlushrose` (perfume CD 11 dura `1d6` min) y `spiritMoss` (esporas destruidas con calor o *remove disease*).
- **21 nuevas entradas de *Plants and Fungi of the Realms* (total `269` en `HAMUND_HERBS`):** 6 drogas y alcoholes conectados a *Alcohol & Drugs* (`resolveIntoxEntry` ahora lee `HERBS_BY_ID`: `pfr_azureLeaves`, `pfr_butterspiceWeed`, `pfr_blackcornWhiskey`, `pfr_angelWine`, `pfr_helmthornWine`, `pfr_sunberryWine`) y 15 venenos/peligros integrados con la toxicidad de Hamund.
- **Pulido de automatización, SRD y compendios:** descripciones `lore` + `effect` completas en ES/EN para las 21 entradas `pfr_*` y las 3 hierbas pulidas; términos SRD 5.1 corregidos en `amethyst-dragon-herbalism.mjs` (*útiles de sanador*, *útiles de herborista*); `tests/herb-text.test.mjs` actualizado a `293`; `packs/` regenerado (`2.6.4` → `2.7.2`); documentación sincronizada (`CLAUDE.md`, `docs/traduccion.md`, `UPDATE_NOTES`).

## 2.7.1
- **Catálogo ADHoE 81/81 completo y sin resúmenes (ES/EN):** actualizados los `32` consumibles de alquimia/botica y las `15` estaciones/kits restantes de `amethyst-dragon-herbalism.mjs` con las reglas exactas de *The Amethyst Dragon's Hoard of Everything* (Cap. 5, págs. 157–167), manteniendo paridad numérica ES/EN.

## 2.7.0
- **Auditoría completa de *The Amethyst Dragon's Hoard of Everything* (Cap. 5 y 13):** corregidas las CDs oficiales de alcohol en las bebidas `ad-alc-*` (`Ale` CD 8, `Blackroot Ale` CD 12, `Brandy` CD 13, `Cider` CD 11, `Gnomish Toadstool Tonic` CD 11 antiresaca, `Grog` CD 7, `Kasani Sake` CD 13, `Kumis` CD 8, `Moonshine` CD 14, `Orcish Rotgut` CD 16/14, `Sapphiriate` CD 10, `Shadowkarst Vodka` CD 15, `Small Beer` CD 4, `Sylvan Crystal Berry Wine` CD 10, `Wine, Fine` CD 11), separados `Cleaning Alcohol` (veneno CD 15) y `Disinfectant Alcohol` (veneno CD 8) como no potables, y actualizadas las reglas exactas de los ítems de alquimia/botica en ES y EN.
- **Integración con toxicidad de Hamund (`hamund.mjs`):** `useHamundHerb()` ahora reconoce las `24` plantas de `AMETHYST_FLORA_BY_ID`, aplicando el límite de 1 hierba activa y la salvación de toxicidad acumulativa.
- **Integración con ebriedad y adicción de *Alcohol & Drugs* (`intoxication.mjs`):** exportado `resolveIntoxEntry(item)` para conectar las bebidas potables, alcoholes no potables, `Blue Life Elixir` (riesgo de dependencia medio) y flora intoxicante/adictiva del Cap. 13 (`ad_iceLandPoppy`, `ad_greenFaerieMushroom`, `ad_darkOpalTea`) al motor de niveles 0–10.
- **Flora Cap. 13:** corregida la referencia de `ad_blueYew` a `Sapphiriate (Alcohol CD 10)` en ES y EN.

## 2.6.5

- **Herbolario — añadida *Polypad* (*Almohadilla de coral*):** era la única hierba faltante de *Hamund's Herbalism Handbook* (pág. 29 / tabla pág. 48). Costa, rara, `100 po`, requiere preparación; conjura un elemental de agua y un elemental de tierra a 10 pies durante 4 horas. Incluye `lore`, `effect` y resumen en español e inglés (248 hierbas en total en el catálogo).

## 2.6.4 — Fichas desplegables en el Herbolario (como la Tienda de armas)

- **Filas sin resumen.** Catálogo, Tienda de Harry, Botica, Medica Plantarum y «Usar / Tinturas» ya no muestran la línea de resumen ni el desplegable «Leer completo»: el **nombre** es un botón (`inspectHerb`) que despliega bajo la fila la ficha completa, generada por la misma función que el compendio (`herbItemData`, `adFloraItemData`, `hmItemData`, `mpPotionItemData`), en el idioma de Foundry. Una sola abierta a la vez (`this.inspect`). En «Usar» se despliega la descripción del propio objeto del personaje; las hierbas sin identificar no se despliegan.
- **Botón del libro** (`openHerbSheet`): abre el documento del compendio del Herbolario (`openHerbalSheet`); en «Usar», la hoja del objeto del personaje.
- **Ids del compendio en un solo sitio:** `herbalCompendiumId(kind, id)` en `items-pack.mjs`; los constructores del compendio lo usan (mismos ids que antes: no se duplica nada).
- Estilo en `workbench.css` (nombre con flecha, ficha con filete de acento, foco visible, sin animación con movimiento reducido). Textos `AA.Herbal.InspectTip`, `OpenSheetTip`, `SheetMissing`.
- Fichas inglesas: sin el nombre repetido como entradilla; pie «Herbalism & Apothecary» (antes «Herbalism & Alchemy»).
- Prueba `hamund-app-inspect.test.mjs` (ids, apertura, filas, ficha desplegada idéntica a la del compendio en es/en, pestaña «Usar», hierbas sin identificar).

## 2.6.3 — Herbolario en inglés completo y refresco de fichas

- **Gemelos en inglés:** `amethyst-dragon-flora.en.mjs` (24 plantas), `amethyst-dragon-herbalism.en.mjs` (81 objetos; la curva de alcoholes 8–17 intacta), `herbal-medicine.en.mjs` (34 preparados), `medica-plantarum.en.mjs` (99 ingredientes, 41 fórmulas y los rótulos de grupo). Redactados a partir del español del módulo con el vocabulario del SRD 5.1.
- **Fichas bilingües:** actividades (*Use*, *Apply*, *Drink*, *Con save DC 18*…), etiquetas, biomas, afinidades, fuentes; el Códice, la dote Boticario y las hierbas medicinales; dotes, conjuros y trasfondo de Hamund; útiles de herborista y suministros de alquimista; pociones de expedición y remedios. En inglés la ficha lleva solo el nombre inglés.
- **Ventana del Herbolario:** nuevo `herb-text.mjs` (`herbSummary`, `herbFull`, `herbNameHtml`, `hmText`, `gp`, `usesLabel`). Listas, búsqueda, desplegables, tarjetas de chat y avisos usan el idioma actual; en inglés el resumen de una hierba de Hamund es la primera frase de su efecto. Medica Plantarum: `mpIngName`, `mpRecName`, `mpRecEffect`, `mpLabel` (también en los ingredientes que faltan).
- **Actualizador:** botón *Refrescar fichas del Herbolario* (`herbolario/refresh.mjs`, `refreshHerbalItems`). Solo cambia nombre y descripción; el nombre solo si es uno del módulo (español o inglés, con `withLang`); deja intactas las hierbas sin identificar y conserva los bloques `aa-lore` / `aa-brands-block`. La CD de los preparados (Boticario) y de las pociones de Medica Plantarum se conserva.
- Nombres SRD: *Alchemist's Supplies (AD)*, *Herbalism Kit (AD)*; «Alchemist's Kit» → *alchemist's supplies* en *Materials of the Realms* (ámbar).
- **Atribución CC-BY-4.0** del SRD 5.1 (es/en) en el manual del módulo y en una página nueva del manual del Herbolario. Arreglo: la página 9 del manual del Herbolario tenía orden 900 y salía antes de la 1.
- La ventana del Herbolario usaba el título fijo «Herbolario y Alquimia»; ahora `AA.Herbal.WindowTitle` (en inglés, *Herbalism & Apothecary*).
- Pruebas: `ad-flora-en`, `ad-herbalism-en`, `herbal-medicine-en`, `medica-plantarum-en`, `herb-text`, `herbal-docs-en`, `herbal-refresh`, `hamund-app-en` (las seis pestañas en inglés sin restos de español); `srd-terms` comprueba la atribución y el orden del manual.

## 2.6.2 — Hierbas de Hamund en inglés

- **`hamund-descriptions.en.mjs`:** las 247 entradas con historia, efecto y notas en inglés, redactadas a partir del español del módulo y con los términos del SRD 5.1 (*saving throw*, *poisoned*, *prone*, *restrained*, *temporary hit points*, *bonus action*, *herbalism kit*).
- Mismas cifras que el español en efectos y notas (CD, dados, pies, precios, duraciones); «una vez» se escribe con cifra o con otra forma para que la comprobación compare número a número.
- Prueba `hamund-en.test.mjs` (en `run-all`): cada hierba tiene efecto en inglés, historia si el español la tiene, mismas cifras en efecto y notas, y ningún acento español.

## 2.6.1 — Herbolario bilingüe (interfaz y piezas de ficha)

- **`scripts/herbolario/i18n.mjs`:** `herbLang()` (es/en según `game.i18n.lang`), `L({ es, en })` con respaldo al español, `HT(clave)` para `AA.Herbal.*`, `rarityLabel`, `herbName`, rótulos compartidos `LBL`.
- **Interfaz:** avisos y tarjetas de identificación, chips de toxicidad, adicción y envenenamiento, atajo de teclado, botón de la barra, aviso del módulo antiguo y los 11 ajustes con sus biomas pasan a claves `AA.Herbal.*` (es/en).
- **Piezas de ficha bilingües:** rarezas (`item-card`), hierba sin identificar, efecto de adicción, tablas aleatorias (`RANDOM_TABLE_HERBS`), `herbItemData` (nombre, tintura, preparación, cargas, efecto, actividades, etiquetas, fuente), flora y objetos de *Amethyst Dragon* (etiquetas, toxicidad, notas de Heridas Graves), carpetas del compendio.
- **Gemelos en inglés** listos para las descripciones: `hamund-descriptions.en.mjs`, `amethyst-dragon-flora.en.mjs`, `amethyst-dragon-herbalism.en.mjs` (vacíos: si falta una entrada se usa el español).
- El compendio del Herbolario se rehace solo al cambiar el idioma (la huella de contenido cambia); las carpetas se renombran.
- Prueba `herbal-i18n.test.mjs`.

## 2.6.0 — Vocabulario oficial del SRD 5.1

- **Glosario** `docs/glosario-srd.md` (también en Expedición y Heridas Graves): términos de reglas del SRD 5.1 en inglés y en la traducción oficial española de Wizards, con la columna «No usar». Atribución CC-BY-4.0 en el README.
- **Español oficial en los textos visibles** (lang y datos; sin tocar claves ni el historial): *útiles de herborista/envenenador/sanador*, *suministros de alquimista*, *cansancio*; artículos y concordancias ajustados («un kit» → «unos útiles»).
- **Detección de los útiles de herborista** (`hasHerbalismKit`, ahora exportada) acepta el nombre oficial «Útiles de herborista»; antes no lo reconocía.
- **Propiedades:** `lod` *Recarga*, `rch` *Gran alcance*, Arsenal *Gran alcance*; `aaReload` pasa a *Recargar* para no chocar con *Recarga*.
- Pruebas: `srd-terms.test.mjs` (detección + guardia del glosario sobre lang y scripts).

## 2.5.3 — Ganchos de dnd5e 6

- **Cicatriza-heridas (`aaWoundClosing`):** el gancho esperaba la firma antigua `preRollHitDie(actor, config)` con `config.formula`; dnd5e 6 llama `preRollHitDieV2(config, dialog, message)` con `config.subject` y la fórmula en `config.rolls[0].parts`, así que nunca duplicaba la curación. Nueva `woundClosingHitDie(config)` en `engine/damage.mjs`, enganchada a `dnd5e.preRollHitDieV2` (solo a ese, para no duplicar dos veces).
- **Lentitud (`cursedSluggish`, Nybor):** `dnd5e.preRollInitiative` pasa `(actor, D20Roll)`; poner `disadvantage` en la tirada no hacía nada. Nueva `sluggishInitiative(actor, roll)` en `engine/attack.mjs`: cambia `options.advantageMode` (ventaja + desventaja = normal) y llama a `configureModifiers()`.
- Revisadas las firmas de los 43 ganchos que usa el módulo contra dnd5e 6.1.2 y Foundry 14: el resto ya era correcto. Prueba nueva `hooks-dnd5e6.test.mjs` con las llamadas tal como las hace dnd5e 6.

## 2.5.2 — Revisión de las ventanas de taller

- **Desplazamiento conservado:** `wbReplace()` guarda la posición del panel y de la columna lateral al volver a pintar la ventana y la restaura si sigues en la misma sección (Forja, Tienda, Botín, Armero, Mercaderes, Actualizador, Herbolario). Antes, al moverse el desplazamiento al panel, cada acción devolvía la lista arriba; el Herbolario guardaba el de un elemento que ya no se desplazaba.
- **Ventanas estrechas** (consulta de contenedor `wb`, ≤ 660 px): índice plegado a iconos (el nombre va en el tooltip), columna lateral más estrecha, filas de la tienda sin existencias ni cantidad, formularios con etiqueta más corta.
- **Forja:** la barra inferior avisa cuando la acción está bloqueada («Aún no se puede») en lugar de «Elige un objeto…»; sin presupuesto, no muestra texto engañoso. Las pestañas vacías y la Forja sin personaje usan el estado vacío del banco. La venta ya no muestra la flecha de desplegar (abre la ficha) y su pista va en la barra de filtros.
- Pruebas: `wbReplace` (misma sección / otra sección) en `workbench.test.mjs`.

## 2.5.1 — HUD de armas

- **Panel del HUD** con la piel del banco de taller (`styles/hud-skin.css`): placa de cuero con retrato y nombre en Roboto Slab, CA en un escudo de latón dibujado con `clip-path`, herramientas compactas; filas de arma con barra de rareza en el icono, nombre en Roboto Slab, sello de latón para el ataque, propiedades y estados como etiquetas finas, carga y fiabilidad como medidores (`aa-hud-gauge`, con el texto completo en el tooltip) y *Atacar* en latón.
- **Barra dentro de BG3 Inspired HUD:** se mantienen su rejilla y sus variables `--bg3-*`; se añaden los acentos del módulo (CA y botones del riel en latón, barra de rareza bajo cada casilla de ataque, separadores en degradado, contador de bonificador en latón).
- Siempre oscuro (vive sobre el mapa). Sin cambios de reglas ni de acciones.

## 2.5.0 — Ventanas de taller

- **Marco común para las ventanas de trabajo** (`styles/workbench.css` + `scripts/apps/workbench.mjs`): placa de cabecera con retrato, título y monedero de dnd5e; índice lateral de secciones con contadores; filas de objeto (icono con barra de rareza, nombre, datos, existencias, precio a la derecha); barra inferior fija con la acción principal. Temas claro y oscuro; el Herbolario usa acento verde.
- **Forja y Tienda:** índice lateral en lugar de la rejilla de pestañas; rótulo del mercader con iconos; la acción de cada pestaña de taller pasa a la barra inferior con el coste destacado; la Tienda tiene barra de herramientas (comprar/vender, buscador, filtros en fichas), agrupa por categoría al ordenar por nombre y lleva el carrito en la barra inferior (con la lista desplegable encima).
- **Generador de botín:** configuración y plantillas en la columna izquierda con *Generar* fijo abajo; el resultado, en filas con reparto por personaje, cantidad y valor; entregar, repartir y enviar al chat, en la barra inferior. `bookFilter` arranca en «all».
- **Banco de armero:** secciones Mantenimiento, Mods, Sabotaje, Fabricación y Modular en el índice; medidor de fiabilidad por arma; ranuras de mods como placas; constructor modular como formulario con la línea de estadísticas y el coste en la barra.
- **Creador de mercaderes:** tiendas guardadas en la columna izquierda; ficha a la derecha; guardar, abrir y abrir para la mesa en la barra inferior.
- **Actualizador:** placa, grupos por ficha y barra inferior con el recuento.
- **Herbolario y Botica:** mismo marco con acento verde; título traducido (`AA.Herbal.WindowTitle`), selector de herbolista, bioma, modificador de CD, CD de toxicidad y hierbas medicinales en la placa.
- **Mejoras y detalles / Manos (HUD):** ficha con placa del arma, tira de datos (ataque, daño, alcance, manos), secciones, medidores de carga y fiabilidad, y botones del diálogo en la barra inferior; el diálogo de manos enseña las manos como marcas y el selector como control segmentado.
- Sin cambios de reglas, datos ni acciones (`data-action`, `name` y estado se conservan).

## 2.4.19 — Revisión de la 2.4.18

- `migrateAttackOnlyAmmo()` buscaba la munición por `id` antes que por `baseId`, así que las variantes en virote (`hasted-bolts`, `vampiric-bolts`, con `baseId` de la flecha) no se migraban y seguían con `system.magicalBonus` (bono también al daño). Ahora busca primero por `baseId`.
- Prueba `attack-only-ammo.test.mjs` (flecha, virotes, ya migrado, otra munición).

## 2.4.18

- **Migración automática y HUD para `attackOnlyBonus`:** las copias existentes en fichas y en el mundo de *Munición apresurada*, *Munición vampírica*, *Munición de desintegración* y *Virote nocturno de Mabar* pasan automáticamente `system.magicalBonus` a `null` y guardan `flags["armas-ampliadas"].attackOnlyBonus`. Tanto `hud.mjs` como `update-app.mjs` leen también este flag.

## 2.4.17

- **Munición encantada con bonificador solo al ataque:** *Munición apresurada* (+2), *Munición vampírica* (+1), *Munición de desintegración* (+1) y *Virote nocturno de Mabar* (+2) pasan de `magicalBonus` a `attackOnlyBonus` (guardado en `flags["armas-ampliadas"].attackOnlyBonus`), de modo que el motor suma el bonificador únicamente a la tirada de ataque y no al daño.

## 2.4.16 — Estándar visual de tarjetas en `CLAUDE.md`

- Precisada la sección 6 de `CLAUDE.md`: incluso las descripciones cortas deben mantener la maquetación estilizada del módulo (`expCard` con pills, `expSubhead`, `expList`, cajas `warn`/`rule` y `source` en Herbolario; encabezados, negritas y tablas de variantes en Armería).
- **Compatibilidad:** sin cambios de datos ni de API respecto a `2.4.15`.

## 2.4.15 — Política de descripciones en `CLAUDE.md`

- Añadida la sección 6 en `CLAUDE.md` (*Estándar de descripciones*): descripciones cortas y claras para objetos simples; **mecánicas completas** (CDs, daños, estados, duraciones, tablas y excepciones) para objetos complejos.
- **Compatibilidad:** sin cambios de datos ni de API respecto a `2.4.14`.

## 2.4.14 — `CLAUDE.md` y nota de compatibilidad

- Añadido `CLAUDE.md` en la raíz con el registro de balanceos intencionales, adaptaciones mecánicas entre libros (toxicidad de Hamund, identificación en descansos, alcohol/drogas, *Heridas Graves*) y contratos con *Expedición por Chult* y *Heridas Graves*.
- **Compatibilidad:** sin cambios de datos ni de API respecto a `2.4.13`; totalmente compatible con `expedicion-chult` `v1.39.0` y `heridas-graves` `v3.18.2`.

## 2.4.13 — Ajuste de balanceo: Zapatos acolchados

- **Balanceo intencional (`data/amethyst-dragon-gear.mjs`):** *Zapatos acolchados (+2 Sigilo)* (`ad-shoes-padded`) ajustados de **3 po (común)** a **50 po (poco común)** por decisión de mesa, manteniendo el bono pasivo `+2` a Sigilo (`system.skills.ste.bonuses.check`). *Nota para futuras revisiones desde PDF:* el libro original de *Amethyst Dragon* lista `3 po`, pero este precio es un rebalanceo deliberado para evitar que sea compra obligatoria para todo el grupo.

## 2.4.12 — Fichas completas de Amethyst Dragon (Armería)

- `lang` (`AA.Gear.ad-*`, es y en): 99 fichas reescritas desde *The Amethyst Dragon's Hoard of Everything* (pp. 157–168 del libro para alquimia y equipo; Cap. 13 para minerales, materiales y metales). Muchas de las anteriores no eran del libro.
- `data/amethyst-dragon-gear.mjs`: precios y pesos de las tablas del libro; automatización corregida (huevo de dragón CD 15, 4d6 fuego + 4d6 trueno, radio 20; piedra de trueno solo ensordece, radio 15; cristal voltaico y escarcha de bruja como ataque con 2d6; bomba de Limburg sin salvación, radio 30; orbe rebotador CD 15 envenenado; flecha de ácido 1d4; el error de Vendar sin bomba). `Keth (pelota orca)`.
- Prueba `amethyst-dragon-descriptions.test.mjs`.

## 2.4.11 — Fichas completas de Tome of Heroes

- `lang` (`AA.Gear.*`, `AA.Special.*`, `AA.ItemDesc.*`, es y en): 105 fichas de *Tome of Heroes* reescritas desde el PDF (Cap. 4, pp. 194–206; Cap. 7, pp. 309–316). Varias de las anteriores no correspondían al libro: la *jabalina de teletransporte* mueve al objetivo (Sabiduría CD 13), el *hacha de muchos golpes* almacena ataques, los *cestos* son vendas para ataques sin armas, la *linterna de fulgor del corazón* tiene tres variantes con cargas de vitalidad. La *bolsa de piedras rúnicas* trae sus dos tablas d12.
- `data/tome-of-heroes.mjs`: venenos con la CD y el daño del libro (abeja 15; gu 19, 10d10; karaskara 13, 3d6; ceguera enloquecedora 15; acónito 13, 4d6; hacedor de sombras 19 sin daño; dulce venganza 17 sin daño; upas sin daño) y su estado; sueño oscuro se lanza a 20 pies con radio 10; bomba de mano como ataque (`utility`); pesos de manteletes (100/50), deslizador de arena (50) y cilindro de disolvente (1,5).
- Prueba `tome-of-heroes-descriptions.test.mjs`.

## 2.4.10 — Fichas completas de Enchanted Ammunition

- `lang` (`AA.Special.*`, es y en): las 138 municiones de *Enchanted Ammunition: 101 Alchemical Arrows and Booming Bolts* y *The Legendary Locker* reescritas desde los PDF: entradilla con el aspecto de la pieza y después todas las reglas (antes, resúmenes de una línea; 140 de 226 y 14 de 46 objetos por debajo del umbral). Los virotes heredan la ficha de su flecha (`baseId`). Tablas en las variantes (auxilio, pólvora negra, matanubes, elemental, cegadora, control mental, ligada a conjuro), con la fila de la variante en negrita; tablas de tipo de daño en diente de dragón y elemental.
- Prueba `enchanted-ammo-descriptions.test.mjs`: cada ficha tiene entradilla y reglas, y menciona la CD, el bonificador mágico y los dados de daño que usa su automatización, en los dos idiomas; la maldición sólo en la munición de traición.
- *Chispa pegajosa* sigue marcada como propuesta del módulo (el libro la lista sin descripción), ahora con una propuesta completa. *Disparo solar*: el libro no da la CD; la ficha avisa de que el módulo usa CD 17.

## 2.4.9 — Textos compartidos con Expedición por Chult

- `lang`: `EXP.Guide.Act.herbs`, `EXP.Guide.Act.forage`, `EXP.Guide.Day.help`, `EXP.Rules.Extra.navHelp` y `EXP.Remedy.mist.Desc` con el texto de Expedición (su dueña); con los dos módulos activos, el último en cargar pisaba al otro. Prueba en `chult-integration.test.mjs` que compara todos los `EXP.*` con Expedición.
- Con Expedición 1.39, sus botones del Herbolario abren el Herbolario y Botica de este módulo (`HerbolarioAlquimia.openHerbalism`).

## 2.4.8 — Repaso: errores de ejecución, descripciones vacías y pulido

- **Errores que rompían cosas en Foundry** (los encontró el lint, `no-undef`): `hamund-app.mjs` usaba `owned` (no existe; era `items`) al pintar la pestaña de uso de Hamund; `engine/damage.mjs` usaba `actor` en *Tiro fuerte* y lanzaba al calcular el daño (ahora `actorOf(config)`). Prueba `regressions-2-4.test.mjs`.
- **Descripciones vacías**: `adFloraItemData` (24 plantas del Cap. 13) y `ad_herbItemData` (herboristería y alcohol de Amethyst Dragon) llamaban a `expCard` con argumentos sueltos; `expCard` espera un objeto y devolvía la tarjeta vacía. Ahora con insignias (tipo, rareza, bioma), lista de datos, caja de toxicidad o de Heridas Graves y fuente. Prueba `herbolario-descriptions.test.mjs`.
- **Lluvia con Expedición por Chult** (`engine/cards.mjs`): `onExpeditionState` sólo lista armas de pólvora secas; Expedición 1.38 ya las moja al amanecer (`wetBlackpowderParty`), así que normalmente no sale tarjeta redundante. Prueba en `expedition-rain.test.mjs`.
- **Compendio del Herbolario**: `amethystFloraDocs()` añade la flora del Cap. 13 (ids `expAdFlora…`) en la carpeta de Hamund de su bioma; antes sólo salía en tiendas y botín.
- **Pruebas**: `chult-integration` encuentra Expedición al lado (o `AA_EXPEDICION_PATH`) en vez de una ruta fija, y el catálogo de Chult se comprueba sin número fijo (ahora 439); `herbolario-merge` compara la versión con `constants.mjs`.
- **Lint limpio**: fuera importaciones y variables sin usar. `package.json` con la versión del módulo. CHANGELOG con las entradas 1.78.8–2.4.7 (sacadas de las novedades del juego).

## 2.4.7
- **Identificación de hierbas en descansos:** nueva mecánica opcional (ajuste *Identificar hierbas en descansos*, activado por defecto). Las hierbas forrajeadas o halladas llegan como *Hierba sin identificar (rareza)* con `system.identified = false`; desde el HUD de Herbolario puedes intentar identificarlas con **Naturaleza o Supervivencia** (CD 10 común / 13 poco común / 16 rara / 19 muy rara; suma competencia con Kit de Herbolario o rasgos de herbolista). **1 intento** en descanso corto y **3 intentos** en descanso largo (más botón *Revelar* solo para DJ). Comprar a Harry entrega las hierbas ya identificadas.

## 2.4.6
- **Descripciones completas al 100% en `CATALOG`:** añadidas las **72 descripciones faltantes** en español e inglés (`ItemDesc`) para *Grim Hollow* (37 armas, incluida *Arbalesta (GH)*), *Gunpowder Codex* (17 armas de fuego) y *Tome of Heroes* (18 armas y municiones). Ahora las **1.373 entradas** de `CATALOG` tienen descripción propia.

## 2.4.5
- **Generador de Botín ampliado (munición, hierbas, drogas/alcohol y minerales/materiales):** añadidos pools dedicados (`ammoPool`, `herbsPool`, `drugsAlcoholPool`), contadores independientes en *Más opciones*, filtro *Drogas y alcohol*, botón rápido *+ Drogas / Alcohol* y presets enriquecidos (*Botín de jefe*, *Tesoro de dragón*, *Alijo alquímico*, *Bolsa de herbolario*, *Pelea de taberna*, *Alijo de pólvora*, *Expedición a Chult*).
- **Drogas y alcohol integrados en consumibles generales:** ahora `alcoholDrugs` entra en `consumablesPool()` y en el filtro dedicado *Drogas y alcohol*.
- **Hotfix en `lootThemeMatches`:** eliminada una condición duplicada muerta para el tema `barovia` que referenciaba una variable `txt` fuera de ámbito.

## 2.4.4
- **23 variantes de virotes especiales (`crossbowBolt`):** todas las flechas especiales de *Archer's Armory* (hielo, rayo, veneno, ácido, trueno, cuerda, humo, perforacorazas, hechizo, marca del cazador, supresora, destello, sagrada, corrupción, drenavida, cobardía, polimorfia, cuchilla, explosiva, boxeo, teletransporte, disruptora y buscadora) ahora tienen su equivalente en virote con la misma automatización de ataque, daño, actividades y estados.
- **4 virotes pesados exclusivos de arbalesta:** añadidos *Rompecorazas* (+1 ataque, +1d4 perforante, Perforadora), *Asedio* (+1d6 perforante, doble daño a objetos/estructuras), *Choque cinético* (+1d6 fuerza, salvación FUE CD 14 o derribado y empujado 10 pies) y *Silbantes* (+1d4 trueno, ignora cobertura media).
- **Fix elemental de trueno:** añadido `thunder-arrows` / `thunder-bolts` al mapa de conversión elemental en `damage.mjs`.

## 2.4.3
- **Hotfix iconos 404 de armas y etiqueta de `aaStrongDraw`:** reemplazadas las 12 rutas de iconos rotas en *Armas* (16 entradas en `archers`, `grim-hollow`, `gunpowder-codex`, `icons`, `nybor` y `tome-of-heroes`) por iconos nativos válidos de Foundry v14, y actualizada la ficha de *Tiro fuerte* (`aaStrongDraw`) de `info` a `auto` porque ya se automatiza en `attack.mjs` y `damage.mjs`.

## 2.4.2
- **Hotfix validación de página 9 del Manual e iconos 404:** corregida la firma de `page()` en `manual-pack.mjs` (ID alfanumérico válido de 16 caracteres `hyaManualPage009`) y reemplazados los 9 iconos rotos de *Amethyst Dragon Herbalism* por iconos nativos válidos de Foundry v14.

## 2.4.1
- **Hotfix compendio Herbolario y Botica:** añadido `herbolario` a `packFolders` (ahora aparece dentro de la carpeta *Armería y Botica Ampliadas*) y activada la sincronización automática `syncItemsPack()` + `syncManualPack()` al iniciar como DJ para poblarlo con todas las hierbas, flora Cap. 13 y botica.

## 2.4.0
- **Compendio visible «Armas Ampliadas · Herbolario y Botica»:** nuevo compendio propio `armas-ampliadas.herbolario` con todas las hierbas de Hamund, Flora de *Amethyst Dragon Cap. 13*, *Herbal Medicine*, *Medica Plantarum* y botica/alcohol.
- **Manual de Herbolario y Botica renovado (sin pisar el manual principal):** ahora `manual-pack.mjs` gestiona solo su propia entrada dentro de `armas-ampliadas.manual`, actualiza los conteos a la versión fusionada y añade la página 9 con la tabla completa de las 24 plantas/hongos de *Amethyst Dragon*.
- **Correcciones de consola y tienda:** corregido el icono roto `icons/magic/earth/construct-stone-golem.webp` (404, incluida *Hanseath Rock Stout*) y añadida la clave faltante `AA.ChultTag.herbolarioAlquimia`.

## 2.3.1
- **Pulidora de drogas y hoja de coca (`coca-leaf`):** las tarjetas de consumo ahora muestran el resumen de fases (inicial, secundario, bajón y sobredosis) y añaden botones directos para **+2d4 PG temp.** y **Bajón (1d3 inevitable / -1 salvaciones 1 h)**.
- **Sincronización con Heridas Graves:** estabilizar una adicción en la Clínica ahora reinicia `updatedAt` y limpia `warnedAt` para reiniciar correctamente el reloj de abstinencia.

## 2.3.0
- **UI de Herbolario aislada y unificada:** eliminado el bloque `:root` global de `styles/herbolario.css` para evitar conflictos con las variables `--exp-*` de *Expedición por Chult* v1.29.0+, y armonizada la paleta (botica oscura + latón envejecido).
- **Chips de toxicidad y origen:** el catálogo y la tienda muestran etiquetas compactas de toxicidad/CD y fuente (*Amethyst*).

## 2.2.0
- Forrajeo orgánico con Capítulo 13: rollBiomeHerb() en hamund.mjs ahora incluye las 24 plantas/hongos de Amethyst Dragon en el sorteo aleatorio por bioma y rareza (271 hierbas totales en forrajeo).
- Nueva página buscable en el manual: «Alcoholes, Toxicidad y Drogas» con las 22 bebidas (alcoholDC / toxicity), los 10 niveles de Intoxicación y la tabla de Adicción.

## 2.1.0
- Manual unificado actualizado («Armería y Botica Ampliadas — Manual»): añadida nueva página con buscador en vivo para las 24 plantas/hongos del Capítulo 13, tabla de zonas de Chult → biomas de Hamund y guía de integración.
- Iconos de las 24 plantas del Capítulo 13 unificados a SVG nativos de Foundry (0 enlaces rotos garantizados en cualquier instalación).

## 2.0.8
- Protección anti-duplicados en Foundry: añadido herbolario-y-alquimia a relationships.conflicts en module.json para avisar si ambos módulos quedan activos a la vez.
- Añadido aviso amable en consola/notificación si se detecta herbolario-y-alquimia independiente activo junto con Armería y Botica Ampliadas.

## 2.0.7
- Sincronización de biomas con Expedición por Chult: scripts/herbolario/zones.mjs ahora detecta automáticamente la zona del hexágono activo de ToA (coastalJungle, jungle, deepJungle, coast, lake, river, swamp, mountain, hill, grassland, wasteland, ruins) y la traduce al bioma de Hamund correspondiente.
- Verificada paridad exacta 1:1 (247/247) de hierbas de Hamund entre expedicion-chult y Armería y Botica Ampliadas.

## 2.0.6
- Compatibilidad total con Expedición por Chult (v1.26.0): chult-bridge.mjs ahora enruta automáticamente cualquier ID legado ec_* hacia ExpedicionChult.buildCatalogItem() mientras mantiene los IDs hya_* y hya_adflora_* como fuente única sin duplicados en Tienda y Botín.
- Preservado id armas-ampliadas y globalThis.ArmasAmpliadas.setWet() para las mecánicas de lluvia de expedicion-chult.

## 2.0.5
- Panel de Herbolario y Botica (Shift+B): integradas las 24 plantas/hongos del Capítulo 13 de Amethyst Dragon directamente en el catálogo, búsqueda por sabor/descripción y filtros por bioma (271 hierbas visibles: 247 Hamund + 24 Cap. 13).
- giveHamundHerb() ahora soporta entrega directa de las 24 plantas nuevas con sus Actividades dnd5e 6.1+, toxicidad Hamund y flags Midi-QOL/AC5e.
- Verificados los 81 ítems de AD_HERB_ITEMS: 0 descripciones vacías/cortas, 0 iconos faltantes y 0 precios ≤ 0.

## 2.0.4
- Pulido de balance y erratas: corregida 'Ballas rojas' → 'Bayas rojas' en Acebo de bayas invernales y sincronizado el texto de Tejo azul con Zafiriato / Sapphiriate (Alcohol CD 14).
- Auditada la curva de las 22 bebidas alcohólicas (baja CD 8–11, media CD 12–14, alta CD 15–17) y verificados 0 ítems sin precio en los 99 artículos de Amethyst Dragon.

## 2.0.3
- Descripciones profesionales de mesa y adaptación completa a Hamund en las 24 plantas/hongos del Capítulo 13: texto ambientado (flavor), toxicidad (ninguna/baja/media/alta) y CD de Constitución.
- Compatibilidad nativa con dnd5e 6.1+ Activities (save/heal/utility), Midi-QOL (autoTarget y flags) y AC5e (automated-conditions-5e / ac5e riderStatuses).

## 2.0.2
- Implementación completa de flora de Amethyst Dragon Cap. 13: adFloraItemData() genera ítems dnd5e 6.1+ con tarjeta estilizada, bioma/rareza de Hamund, vínculos a licores/forja y flags duales para Heridas Graves.
- Conectadas las 24 plantas/hongos a buildCatalogItem() (aa-bridge.mjs) para creación real desde Botín y Tiendas, y añadidas a itemDocs() (items-pack.mjs).

## 2.0.1
- Pulidora completa v2.0.1: auditados los 6 compendios de ítems (746 armas, 146 armaduras, 477 municiones, 878 equipo, 360 materiales) con 0 duplicados y 0 descripciones vacías.
- Conectadas las 24 plantas y hongos del Capítulo 13 de Amethyst Dragon (formato Hamund) al catálogo de botín y tiendas (aa-bridge.mjs).
- Eliminado scripts/herbolario/main.mjs huérfano (reemplazado por register.mjs) y verificada la ausencia total de imports rotos.

## 2.0.0
- Unificación completa en «Armería y Botica Ampliadas» manteniendo el id técnico armas-ampliadas para cero roturas con mundos activos, macros, Expedición por Chult y Heridas Graves.
- Integrado el pilar completo de herbolario-y-alquimia (v1.9.1): 247 hierbas de Hamund, Herbal Medicine, Medica Plantarum, 81 ítems de botica/alquimia/alcohol de Amethyst Dragon (incluyendo Orcish Rotgut CD 17 / alta) y compatibilidad globalThis.HerbolarioAlquimia.
- Añadidas 24 plantas y hongos del Capítulo 13 de The Amethyst Dragon's Hoard of Everything adaptadas al formato de biomas y rareza de Hamund (Blue Yew, Ice Land Poppy, Dark Opal Tea, Green Faerie Mushroom, Skullcap Mushroom, Umbraleaf, etc.).
- Conservado íntegro el motor de Alcohol & Drugs (niveles 1–10 de intoxicación, tabla de adicción y 84 ítems) junto con todo el sistema de Forja, armas, armaduras y materiales.

## 1.79.2
- **Manual actualizado:** actualizada la sección de integraciones para reflejar la compatibilidad con *Herbolario y Alquimia 1.8.2+* / *Expedición por Chult 1.24.0+* (439 entradas) y la nueva temática **Barovia (nieblas y horror)** del Generador de Botín.

## 1.79.1
- **Pulidora de i18n y manual:** colocada la etiqueta inglesa `AA.Loot.Theme.barovia` en su bloque correcto de `lang/en.json` (eliminando cualquier entrada fuera de lugar) y pulida la redacción del manual sobre las 439 entradas del puente con *Herbolario y Alquimia*.

## 1.79.0
- **Generador de Botín — temática *Barovia* y puente *Herbolario y Alquimia* (439 entradas):** añadida la temática `barovia` en `LOOT_THEMES` para filtrar plantas, venenos, aceites y objetos de horror gótico de Barovia.
- **Compatibilidad completa con `source: &quot;herbolario&quot;`:** corregido `lootThemeMatches()` para reconocer tanto `herbolario` como `chult` en todas las temáticas (Herbolario, Alquimista, Cazador, Taberna, Inframundo y Barovia).

## 1.78.8
- **Puente con *Herbolario y Alquimia*:** `chult-bridge.mjs` ahora prioriza `herbolario-y-alquimia` (con respaldo a *Expedición por Chult*) para incluir sus 360 hierbas, ingredientes, remedios y pociones en el Generador de Botín, Tiendas y Alijos.

## 1.94.0
- **Reorganización entre módulos (Amethyst Dragon)**:
  - Migrados **81 ítems** (Herboristería, Alquimia de taller/brebajes, Alcohol/destilación y etiquetas de toxicidad) a **`herbolario-y-alquimia` v1.9.0**.
  - Migrados **23 ítems** (Comidas, clima, raciones y `Warboar Wagon`) a **`expedicion-chult` v1.26.0**.
  - Mantenidos en **`armas-ampliadas` v1.94.0** solo los ítems de combate, armaduras/escudos, propiedades, munición, bombas tácticas, equipo y los **61 materiales del Cap. 13** (**99 ítems**).

## 1.93.0
- **Automatización y pulido de Amethyst Dragon (Foundry v14 + dnd5e 6 + AC5e)**:
  - **Escudo torre de bastión (`ad-tower-shield`)**: actividad real de acción adicional que aplica el efecto **Cobertura ¾** (+5 CA y +5 salv. de Destreza durante 1 ronda).
  - **Protección de seda interior (`ad-silk-underguard`)**: efecto pasivo transferible (+1 CA y ventaja AC5e contra venenos de contacto/dardos).
  - **Abrigada (`aaColdWeather`)**: ventaja automática AC5e en salvaciones de Constitución contra frío extremo/agotamiento en `hide` y `ad-winter-studded-leather`.
  - **Forja magistral (`aaMasterforged`)**: reducción de daño B/P/S (-1 / -2 / -3 según peso) vía Active Effect tanto al construir ítems como al aplicarla desde la forja (`scripts/materials.mjs`).
  - **Equipo pasivo**: `ad-shoes-padded` (+2 Sigilo), `ad-winter-furs` (ventaja AC5e vs. frío), `ad-desert-robes` (ventaja AC5e vs. calor).
  - **Consumibles con `GEAR_BUFFS`**: `ad-berserker-juice`, `ad-jolt-juice`, `ad-herb-antitoxin`, `ad-herb-bloodlust-mist`, `ad-herb-cheese-burn`, `ad-herb-courage-extract`, `ad-herb-enlightenment-drops`, `ad-herb-eyebright`, `ad-herb-iron-lung` y `ad-herb-coughstop`.

## 1.92.0
- **The Amethyst Dragon's Hoard of Everything — Equipo, Alquimia, Alcohol, Comidas, Herboristería y Materiales (198 ítems)**:
  - **Alquimia (Cap. 5, pp. 157–160)**: kit, 5 laboratorios (común–legendario), surtido de reactivos y 21 consumibles con actividades de daño/salvación/curación en Foundry VTT.
  - **Alcohol (pp. 160–162)**: equipos de destilación/fermentación y 23 bebidas con Alcohol DC (incl. alcohol de limpieza y desinfectante).
  - **Comidas y bebidas (pp. 162–163)**: 15 platos y bebidas de ambientación.
  - **Herboristería (pp. 163–167)**: kit, 5 boticas (común–legendario) y 35 remedios herbales.
  - **Equipo general (pp. 167–168)**: munición dentada/cristal, Saaf Nreth, calzado (Zapatos acolchados +2 Sigilo), ropa climática, herramientas, Red (AD) con salvación de Destreza, portapociones y Warboar Wagon.
  - **Capítulo 13 (pp. 418–424)**: 27 minerales, 17 materiales orgánicos/no metálicos y 17 metales/aleaciones (sin duplicar Adamantine ni Mithral).

## 1.91.0
- **The Amethyst Dragon's Hoard of Everything (Cap. 5: Armaduras, escudos y calidades)**:
  - **Variante de clima frío sin eliminar equipo base**: añade `ad-winter-studded-leather` (*Cuero tachonado polar*, 12 + Des, 55 po, ventaja contra agotamiento por frío extremo) y asigna la propiedad `aaColdWeather` (*Abrigada*) a `hide` (*Pieles*), manteniendo intactos `leather` y `studded-leather`.
  - **Propiedades formalizadas**: `aaConcealed` (*Ocultable*), `aaNoisy` (*Ruidosa*), `aaCumbersomeArmor` (*Aparatosa*, separada de `aaCumbersome` de armas), `aaColdWeather` (*Abrigada*), `aaMasterforged` (*Forja magistral*) y `aaWoodenArmor` (*Madera tratada*).
  - **7 piezas nuevas/adaptadas con rasgos propios**: `ad-light-chain-shirt`, `ad-silk-underguard`, `ad-spiked-half-plate`, `ad-bladed-plate`, `ad-buckler`, `ad-spiked-shield` y `ad-tower-shield` (+3 CA y cobertura 3/4 como acción adicional).
  - **Calidades y materiales de armadura en la forja (`scripts/materials.mjs`)**:
    - **Forja magistral** (`masterforged` / `aaMasterforged`): distinta de *Obra maestra* de armas (`masterwork`). Reduce el daño B/P/S no mágico en 1/2/3 (ligera/media/pesada; +250/+750/+1500 po).
    - **Madera tratada** (`woodenArmor` / `aaWoodenArmor`): ½ precio y ½ peso, -1 CA, sin requisito de Fuerza e inflamable (1d4 fuego/turno y -1 CA; destruida en CA 10).
  - Filtro de libro **Amethyst Dragon** en el generador de botín (`loot-app.mjs`), descripciones bilingües ES/EN y suite de pruebas `tests/amethyst-dragon.test.mjs`.

## 1.90.0 — 2026-12-18
- **Automatizaciones completas de *Tome of Heroes***:
  - **Pólvora explosiva (`aaGunpowder`)**: motor `explodeGunpowderRolls` que encadena dados extra al sacar el máximo hasta tu bonificador por competencia por ataque y publica el desglose en el chat.
  - **Doble cabeza (`aaDoubleHeaded`)**: genera automáticamente la actividad de ataque adicional **`Cabeza opuesta`** con el dado entre paréntesis (perforante para *lanza-hacha*).
  - **Acero ligado al alma (`aaSoulboundSteel`)**: al aplicarlo en La Forja añade automáticamente la actividad de reacción **`Acero ligado al alma (1/DL)`**.
  - **Acero lavado por las olas (`aaWaveWashedSteel`)**: al asestar un crítico, aplica vía socket un efecto acumulativo `-1` a `system.attributes.ac.bonus` en el objetivo con aviso en el chat.
  - **Acero forjado por el viento (`aaWindforgedSteel`)**: reduce automáticamente el peso un `-25 %` reversible en La Forja.
  - **Madera de melocotonero (`aaPeachwood`)**: aviso automático en el chat distinguiendo no muertos (arma mágica daño completo) frente a criaturas vivas (`1d4` contundente).
- **Suite de pruebas dedicada**: añadida `tests/tome-of-heroes.test.mjs` verificando todas las armas, armaduras, materiales y automatizaciones de *Tome of Heroes*.

## 1.89.2 — 2026-12-18
- **Pulido final de *Tome of Heroes***:
  - Añadida la página **Tome of Heroes: Equipo y Materiales** al Manual del módulo (`scripts/manual.mjs`).
  - Las **8 armas mágicas** del Cap. 7 ahora tienen propiedades tácticas `aa*` reales (`aaLacerate`, `aaMomentum`, `aaBrawler`, `aaDemolish`, `aaGlove`, `aaKnockback`, `aaPrecise`, `aaSwift`, `aaExecute`, `aaVolley`, `ret`) y descripciones `AA.Special` completas en ES/EN.
  - Las **2 flechas mágicas** (*flecha de fase* y *flecha fragmentadora*) incluyen ahora sus descripciones `AA.Special` completas en ES/EN.
  - Registrados los 4 materiales especiales de ToH (*Madera de melocotonero*, *Acero ligado al alma*, *Acero lavado por las olas*, *Acero forjado por el viento*) en los filtros de categoría y efecto de **La Forja** (`scripts/apps/forge-app.mjs`).

## 1.89.1 — 2026-12-18
- **Rebalanceo táctico de *Tome of Heroes***: las 31 armas y las 4 armaduras/escudos de ToH ahora cuentan con propiedades tácticas `aa*` reales del módulo (0 entradas simplonas).
- **Buffs y ajustes de precio**:
  - *Puño de granito*: `25→10 po`, `1d4→1d6` contundente, propiedades `bludgeon, brawler, demolish, glove`.
  - *Látigo de seda de gusano*: `50→25 po`, propiedades `disarm, entangling, tripping`.
  - *Khopesh (ToH)*: `25→15 po`, propiedades `bypass, disarm, hook`.
  - *Hoja de duelo élfica*: propiedades `agile, defensive, parry`.
  - *Bufanda con hojas* (`100→75 po`), *Shotel* (`50→35 po`), *Espada de templo* (`35→25 po`, `monk, precise`), *Cuchillo de muñeca* (`covert, execute, glove, hidden`), *Chakram (ToH)* (`lacerate, nimble, returning`), *Mosquete giratorio enano* (`200→350 po`, `steady`), *Red de seda de gusano* (`60→45 po`, `entangling, restraining`).
  - *Cota de monedas en seda*: `2.000→750 po`, propiedades `chain-linked, leathered`.
  - *Armadura de acero pétreo*: `3.000→4.500 po`, propiedades `bolstered, bulky, cumbersome, plated, rooted`.
  - *Escudo cometa (ToH)* (`block, mount`) y *Mánica* (`6→10 po`, `balanced, defensive`).

## 1.89.0 — 2026-12-18
- **Integración de *Tome of Heroes* (Kobold Press, 2022)**:
  - **31 armas nuevas/variantes ToH** (sencillas y marciales, c/c y a distancia: *pértiga de barcaza*, *puño de granito*, *pico ligero*, *rastrillo de piedra*, *ballesta de relojería*, *pistola de pólvora*, *lanza-hacha*, *bufanda con hojas*, *hacha doble*, *gancho de cadena*, *chakram*, *azuela de escalada*, *escudo garrote*, *hacha enana*, *hoja de duelo élfica*, *puñales acoplables*, *khopesh*, *pico de guerra neumático*, *shashka*, *shotel*, *espada de templo*, *sierra látigo*, *látigo de seda de gusano*, *cuchillo de muñeca*, *trabuco*, *bolas*, *arcabuz enano*, *mosquete giratorio enano*, *trabuquete de mano*, *mosquete*, *red de seda de gusano*).
  - **4 armaduras y escudos nuevos**: *Cota de monedas en seda* (CA 14 + Des máx 2, resistencia a perforante no mágico), *Armadura de acero pétreo* (CA 19, Fue 16), *Escudo cometa* (+2 CA aplicable a la montura) y *Mánica* (+1 CA dejando la mano libre).
  - **2 propiedades de arma nuevas** (`aaDoubleHeaded`, `aaGunpowder`; reutiliza `aaMagazine` de Grim Hollow) y **4 materiales especiales nuevos** (`peachwood`, `soulboundSteel`, `waveWashedSteel`, `windforgedSteel`; reutiliza `coldIron`) con sus lingotes/madera en la Forja.
  - **4 municiones** (virotes alquímicos, cartuchos de papel, *flecha de fase* y *flecha fragmentadora*) y **8 armas mágicas** del Cap. 7 (*Hacha de muchos golpes*, *Cestos*, *Jabalina de teletransporte*, *Hoja del instante*, *Daga enjambre óctuple*, *Arco corazón de tormenta*).
  - **Equipo ampliado**: 4 herramientas de artesano, 3 bombas de pólvora, 4 envases de pólvora, 6 botellas elementales, 23 objetos de aventura, 10 venenos, 7 creaciones + 9 mejoras de relojería, 4 vehículos y 19 objetos maravillosos/pociones del Cap. 7.
  - Traducciones completas simétricas ES/EN, filtro de libro **Tome of Heroes** en el generador de botín y compendios reconstruidos.

## 1.88.2 — 2026-12-18
- **León del invierno (`fimr-lion-of-winter`)**: `bonusDamage` actualizado de `1d6 cold` a **`2d8 cold`**.
- **Lantas Dalo (`fimr-lantas-dalo`)**: `2d6 fire` movido a actividad condicional **`Vs. trol (+2d6 fuego)`** (`baneActs`).

## 1.88.1 — 2026-12-18
- **Pulida de armas mágicas FIMR**: corregidos 13 valores de `magicalBonus` desincronizados con la descripción del objeto (incluido **León del invierno** `+2` + `2d8` frío automático y **Muerte silenciosa** `+3`).
- Añadida la propiedad **`ret` (Retornable)** a **Clavas del doble**, **Daga de los mil cortes** y **Heraldo de la perdición**.

## 1.88.0 — 2026-12-18
- **Automatización y propiedades de armas mágicas (FIMR)**: añadido soporte `baneActs` en `scripts/build.mjs` para actividades condicionales contra tipos de criatura.
- **Bandolera de dagas enemigas**: añadida propiedad `ret` (Retornable) y actividad clicable `+1d6` perforante contra sus 8 tipos de criatura (aberraciones, bestias, constructos, goblinoides, gigantes, infernales, monstruosidades y sséthricos).
- **Arco argénteo**: corregido `magicalBonus` de `+2` a `+1` y añadido `1d6` de daño de frío automático en cada impacto.
- **Canción sombría**: añadida propiedad `ret` (Retornable) y actividad de acción adicional (`+3d6` perforante).
- **Mayal de Kihuk-Mak**: añadida propiedad `rch` (Alcance) y actividad `+2d8` necrótico vs infernales.
- **Beso de Beltine**: añadida propiedad `ver` (`1d8`) y actividades `+2d6` radiante vs no muertos + salvación SAB CD 15.
- **Colmillo del corazón**, **Gladio de luz** y **Matademonios**: añadidas actividades dedicadas vs celestial/val (`+3d6`), no muerto/infernal (`+1d10` radiante) e infernal (`+3` total).

## 1.78.7
## 1.87.0 (2026-12-18)
- **Rebalanceo de municiones:** ajustados los precios de 41 municiones tácticas y alquímicas (Grim Hollow alquímicas 75→35 po y honda 55→25 po; especializadas ×5 100→55 po y cartuchos ×5 250→125 po; explosivas de un uso de *Archers Armory* 60→25 po).
- **Descripciones completas (Grim Hollow):** añadidas las 7 descripciones que faltaban (ES/EN) para `gh-arrow-bludgeoning`, `gh-arrow-slashing`, `gh-bullet-piercing`, `gh-bellows-canister`, `gh-dragon-shot`, `gh-magazine` y `gh-paper-cartridge`.

## 1.86.2 (2026-12-18)
- **Pulida de armaduras y escudos:** añadidas las 5 descripciones que faltaban (ES/EN) para `plated-chainmail`, `spiked-shield`, `steel-buckler`, `pavise` y `aspis`.
- **Correcciones de texto:** errata corregida en `fimr-ssressen-scale` (EN) y bloques parentéticos redundantes limpiados en `heater-shield`, `wooden-cuirass`, `segmented-plate` y `metal-cuirass`.

## 1.86.1 (2026-12-18)
- **Textos de armaduras sincronizados:** actualizados los precios antiguos (y retirada la desventaja de Sigilo en `coin-armor`) en las descripciones ES/EN de `coin-armor`, `lamellar-armor`, `wooden-cuirass`, `segmented-plate` y `bronze-plate-mail`.

## 1.86.0 (2026-12-18)
- **Rebalanceo táctico de armaduras y escudos:** 35 armaduras, escudos y ropa táctica reciben propiedades mundanas acordes a su lore y precios corregidos en piezas de gama alta, conectados tanto a compendios como a la tienda.

## 1.85.1 (2026-12-18)
- **Descripciones de armas sincronizadas:** limpiados 42 resúmenes entre paréntesis desactualizados en `lang/es.json` y `lang/en.json` tras el rebalanceo táctico.

## 1.85.0 (2026-12-18)
- **Rebalanceo táctico permanente en 111 armas:** precios coherentes en Grim Hollow, mejoras de daño/momentum en armas pesadas y caras, y propiedades tácticas propias para armas simples, exóticas y marciales.

## 1.82.1 (2026-12-17)
- **Descripciones completas (Grim Hollow):** registradas las 12 municiones alquímicas y las 20 especializadas en `GH_SPECIAL` y `AA.Special.*` (ES/EN) para que cada proyectil muestre su ficha mecánica completa en lugar de una etiqueta genérica.

## 1.82.0 (2026-12-17)
- **Ajuste `chultFirearms`:** opción del mundo (desactivada por defecto) para permitir armas de fuego y munición de pólvora en el botín de Chult.
- **Deterioro automático:** las armas de fuego generadas en botín de Chult llegan marcadas con `broken: true`, `wet: true` (si llevan `aaBlackpowder`), `llQuality: "poor"` (si llevan `aaLLReliability` / `aaLLReload`) y una nota visible indicando que necesitan mantenimiento o reparación.

## 1.81.2 (2026-12-17)
- **Tienda y botín:** incluido `group === "firearm"` en `isFirearmWeapon` (`merchants.mjs`) y en `isGunpowder` / `theme === "gunpowder"` (`loot.mjs`) para que *Flame bellows (GH)* aparezca en el armero de fuego (7/7 armas de fuego GH).

## 1.81.1 (2026-12-17)
- **Pulido Grim Hollow:** copiado el flag `ghSpec` en `build.mjs` y conectado `ghSpec === "brutal"` en `damage.mjs` para que las 4 variantes de munición Brutal den +1 dado en críticos.
- **Documentación:** aclarado en el manual interno que *Cavalry hammer*, *Cavalry pick* y *Punching dagger (GH)* traen `aaArmorPiercing` (Perforadora (E)) de serie con ventaja automática contra CA 20+.

## 1.81.0 (2026-12-17)
- **Grim Hollow: Player's Guide (Cap. 10 — Armas avanzadas)** integrado al completo: 27 armas avanzadas cuerpo a cuerpo, 15 a distancia, munición avanzada/alquímica/especializada y 11 propiedades tácticas nuevas.
- **Automatizaciones del motor:** `aaStrongDraw` (desventaja con FUE < 13 y `+1 + floor(mod FUE / 2)` al daño), `aaReturning` (aviso en chat con d20 par/impar), `aaSet` y `ranging` ammo (+50% de alcance).
- **Actividades en objetos:** `aaDefending`, `aaDisarming`, `aaEntangling`, `aaGuard`, `aaHafted`, `aaSet` y `aaTripping`.
- **Variantes de munición:** 12 alquímicas (Ácido, Fuego de alquimista, Agua bendita, Aceite de guerra) y 20 especializadas (Perforadora, Bendita, Brutal, Incendiaria, Plateada), sin duplicar virotes ni nombres.
- **Manual e integración:** nueva página *Grim Hollow: Armas Avanzadas* en el diario interno y filtro de pólvora en botín actualizado para `aaBlackpowder`.

- **Compatibilidad Foundry v14 (`build.mjs`):** migrados los efectos de armas (`gcFancy`, `gcReaper`, `gcSeer`) de `mode` numérico a `aeChange()` y reconstruidos los 9 compendios.

## 1.78.6
- Corregido el formato de `UPDATE_NOTES` para evitar `[object Object]` en la tarjeta de novedades susurrada al DJ.

## 1.78.5
- Integración completa con **Expedición por Chult (`1.22.4+`)**:
  - **Generador de Botín:** Nueva temática *Herbolario y Botánica*, plantillas *Zurrón de herbolario* y *Expedición por Chult*, filtro *Hierbas*, selector de libro (*Hamund*, *Medicina Herbal*, *Medica Plantarum*, *Expedición Chult*) y búsqueda directa de sus 360 hierbas, ingredientes, remedios y pociones.
  - **Tiendas y Mercaderes:** Nuevas especialidades (*Herbolario y Boticario* y *Mercader de Chult*), categoría de tienda *Hierbas e ingredientes*, nuevas plantillas de tienda y etiquetas de origen en escaparate.

## 1.78.4 — Documentación detallada de materiales en el Manual

- **Manual (`scripts/manual.mjs`, `packs/manual`)**: renovada la tabla de los 12 materiales de *Faz Bindlestick* con pesos, límites de carga, reglas de *Ligera* / *Pesada* / requisito de FUE, inmunidad a encasquillamiento del *Cobre forjado de Mechanus* y sus efectos exactos en arcos y ballestas.

## 1.78.3 — Actualización del Manual

- **Manual (`scripts/manual.mjs`, `packs/manual`)**: documentado el Modo Picadora de carne modular (interruptor maestro y toggles independientes), el puente de adicciones con Heridas Graves y `isMeatgrinder()` en la API pública.

## 1.78.2 — Insignias visuales y API de Picadora de carne

- **Interfaz (`scripts/apps/forge-app.mjs`, `scripts/apps/gunsmith-app.mjs`)**: añadidas insignias de *Picadora de carne* en la tienda/forja (`+25 %`) y en el Banco de Armero (`+1` encasquillamiento / `+2` CD reparación) cuando su respectivo interruptor está activo.
- **API (`scripts/main.mjs`)**: expuesta `isMeatgrinder(part?)` en `globalThis.ArmasAmpliadas` y `game.modules.get("armas-ampliadas").api`.

## 1.78.1 — Interruptores independientes de Picadora de carne

- **Configuración modular (`scripts/settings.mjs`)**: añadidos los ajustes independientes `meatgrinderDrugs` (Alcohol y drogas), `meatgrinderGuns` (Armas de fuego) y `meatgrinderMerchants` (Mercaderes) para activar o desactivar cada subsistema sin afectar a los demás.

## 1.78.0 — Modo Picadora de carne (Meatgrinder)

- **Nuevo ajuste `meatgrinder` (`Desactivado` / `Activado` / `Auto`)**: sincronización automática con **Expedición por Chult**, **Heridas Graves** o **Tomb of Annihilation**.
- **Alcohol y drogas (`scripts/engine/intoxication.mjs`)**: +2 a las CDs de intoxicación/adicción/abstinencia (también en el puente con Heridas Graves sin duplicar) y mitad de días de saciedad.
- **Armas de fuego y Armero (`scripts/engine/guns.mjs`, `scripts/engine/gunsmith.mjs`)**: +1 al umbral de encasquillamiento y +2 a las CDs de reparación.
- **Mercaderes y Forja (`scripts/merchants.mjs`)**: recargo de escasez del +25 % en compras y encargos.

## 1.77.4 — Integración de adicciones con Heridas Graves

- **Puente con la Clínica de Heridas Graves (`scripts/engine/intoxication.mjs`, `lang/*.json`)**:
  - `registerHeridasGravesAddictions()` registra las adicciones activas de *Alcohol & Drugs* en `heridas-graves.api.afflictions` cuando ambos módulos están activos.
  - La Clínica muestra cada adicción con su icono, riesgo, estado (*saciado* o *abstinencia activa*) y CD de salvación, permitiendo tratarla con Medicina y botiquines (`improve` cura la adicción, `advantage` estabiliza la abstinencia y `botch` desencadena síntomas).

## 1.77.3 — Compatibilidad Midi-QOL 14.7+ (`Workflow.workflowFor`)

- **`scripts/engine/damage.mjs` (`midiWorkflowOf`)**: usa `MidiQOL.Workflow.workflowFor(activity)` en lugar de pasar el UUID de la actividad o del arma a `Workflow.getWorkflow()`, eliminando el aviso de deprecación de Midi-QOL 14.6.9+.

## 1.77.2 — Corrección de arranque en hook `ready`

- **`scripts/main.mjs`**: añadida la importación faltante de `buildFazFeat` desde `./build.mjs` para evitar `ReferenceError: buildFazFeat is not defined` al inicializar `globalThis.ArmasAmpliadas`.

## 1.77.1 — Correcciones en constructor de ítems y Banco de Armero

- **`scripts/build.mjs` (`propLabel`)**: acceso seguro a `CONFIG.DND5E.itemProperties` cuando la propiedad aún no está registrada.
- **`scripts/apps/gunsmith-app.mjs`**: corregida la referencia al arma seleccionada (`modGun`) al mostrar el selector de instalación de accesorios de *Faz Bindlestick*.

## 1.77.0 — Faz Bindlestick's Guide to Firearms: armas modulares, materiales exclusivos (armas de fuego, arcos y ballestas) y munición especial

- **Catálogo de *Faz Bindlestick's Guide to Firearms* (`data/faz-bindlestick.mjs`, `data/catalog.mjs`, `data/gear.mjs`)**:
  - Añadidas las **20 armas de fuego de muestra** (11 simples y 9 marciales, incluyendo *Handcannon*, *Repurposed Ship Cannon*, *Bolt-Action Sniper* y *Crank Gun*), **6 municiones base**, **8 variantes de munición** (*Inscribed*, *Aether*, *Ceramic*, *Slug*, *Birdshot*, *Full Metal Jacket*, *Hollow-Point* y *Dragon's Breath*), equipo (*Crank Gun Stand*, *Ammunition Belt*, *Stripper-clip*, *Speedloader*, *Bayonets*) y las **9 dotes**.
  - Constructor modular `buildFazFirearm({ cls, mech, body, barrel, stock, attachments })` expuesto en `ArmasAmpliadas.buildFazFirearm` con cálculo automático de peso máximo por material, coste, alcance, propiedad `light`/`heavy` y requisito de Fuerza.
- **Materiales exclusivos para armas de fuego, arcos y ballestas (`materials.mjs`)**:
  - Añadidos los **12 materiales de armazón** (7 maderas: *Cedro, Pino, Cerezo, Caoba, Nogal, Roble, Nogal americano*; 5 metales: *Hierro, Acero, Mithral, Adamantina, Cobre forjado de Mechanus*) con `ArmasAmpliadas.applyFazBodyMaterial(item, material)`.
  - En **arcos y ballestas**, las maderas exclusivas y metales especiales ajustan peso, alcance, `+1` al ataque (*Mithral* / *Cobre de Mechanus*) o `+1` al daño (*Roble* / *Nogal americano* / *Adamantina*).
- **Motor de combate (`engine/attack.mjs`, `engine/damage.mjs`, `engine/guns.mjs`)**:
  - Desventaja por **Fuerza insuficiente** en armas pesadas (`≥ 30 lb`), bonificadores/penalizadores de **culatas** (*Sin culata*, *Corta*, *Ancha*, *Hidráulica* por ataques consecutivos en el turno) y **miras** (*Tube Sight*, *Scope*), `+2` de **FMJ** contra armadura pesada, `+1d8` de fuerza con **Aether**, dado extra de **Hollow-Point** contra objetivos sin armadura, `+1d6` de **Elemental Enhancer**, e inmunidad a encasquillarse con **Barrel of Slipperiness** o **Cobre de Mechanus**.
- **Pruebas**: nueva suite `tests/faz-bindlestick.test.mjs` (35 suites en total).

## 1.76.1 — Pulido de *The Gunpowder Codex v1.1*: daño extra, armas encantadas, botín y mercaderes

- **Daño elemental en armas encantadas (`build.mjs`)**: `buildWeapon()` procesa ahora `entry.extraParts`, añadiendo el `+1d10` necrótico de *Arma humeante (Smoking Gun)* y el `+1d6` de frío de *Aliento del invierno (Winter's Breath)* directamente a su actividad de ataque base.
- **Automatización de armas encantadas (`engine/guns.mjs`, `engine/damage.mjs`)**:
  - *Revólver del vaquero (Cowboy's Sidearm)*: usar su carga otorga **ventaja** automática en la siguiente tirada de ataque y la consume tras lanzar el d20.
  - *Cantofuego (Songfire)*: usar su actividad suma `@abilities.cha.mod` a la siguiente tirada de ataque y daño.
  - *Arma humeante (Smoking Gun)*: bloquea los ataques del arma hasta el amanecer mientras su sobrecarga diaria esté gastada (`uses.spent >= 1`).
- **Cartuchos alquímicos, botín, mercaderes y UI (`engine/util.mjs`, `loot.mjs`, `merchants.mjs`, `apps/loot-app.mjs`, `styles/armas.css`)**: `touched()` incluye el libro `gunpowderCodex` para aplicar `+2d6` de trueno/fuego incluso en armas sin propiedades `aa*`; los filtros de botín (`gunpowder` y selector de libro) y mercaderes (`gunsmith` y `blackMarket`) integran el catálogo del Codex, y los botones de fabricación del Banco de Armero se ajustan con `flex-wrap`.

## 1.76.0 — The Gunpowder Codex v1.1: armas, recarga con mano libre, munición alquímica, 10 armas encantadas y fabricación

- **Catálogo (`data/gunpowder-codex.mjs`, `data/catalog.mjs`, `data/gear.mjs`, `build.mjs`)**: incorporadas las **17 armas de fuego** (5 marciales y 12 avanzadas) y la **Bayoneta** de *The Gunpowder Codex v1.1*, adaptadas con **Fiabilidad y Recarga de Locked & Loaded** (`aaLLReliability`/`aaLLReload`) y respaldo de **Fallo/Capacidad** (`aaMisfire`/`aaCapacity`) para respetar cualquier modo configurado; incluidas también las 5 municiones (*Musketball*, *Cartridge*, *Buckshot*, *Concussive Cartridge* y *Explosive Cartridge*), *Gunpowder Horn*, *Gunpowder Keg*, *Bomb* y las **10 armas encantadas** (*Cowboy's Sidearm*, *Fancy Firearm*, *Fiercebane Rifle*, *Reaper's Hand*, *Seer's Pistol*, *Smoking Gun*, *Songfire*, *Traveller's Rifle*, *Wellspring Cannon*, *Winter's Breath*).
- **Recarga y mano libre (`engine/guns.mjs`, `build.mjs`)**: recarga configurada como **acción adicional** (o acción) en las armas del Codex y comprobación de **mano libre** (`hasFreeHandForReload`), impidiendo recargar mientras se sostiene un escudo u otra arma en la otra mano; los cartuchos alquímicos suman `+2` al fallo y `+2d6` de trueno o fuego (`engine/damage.mjs`).
- **Fabricación en el Banco de Armero (`engine/gunsmith.mjs`, `apps/gunsmith-app.mjs`)**: nueva sección de **Fabricación** acoplada al kit de armero y suministros de alquimista con modos **Simple** y **Detallado (Gritty)** para balas de mosquete, cartuchos, postas, pólvora (descuento automático de dosis de cuernos/barriles), bombas (con explosión en resultado ≤ 9), cartuchos concusivos/explosivos y fabricación de las 17 armas desde cero (con pérdida de 1/4 del coste y ventaja en el reintento tras un fallo).
- **Pruebas**: nueva suite `tests/gunpowder-codex.test.mjs` (34 suites en total).

## 1.75.8 — Limpieza de actividades arcanas y de Nybor en `ActivityCollection`

- **Encantamientos arcanos y de Nybor (`arcane.mjs`, `nybor.mjs`)**: `applyArcane()`, `disenchant()` y `syncNyborUpdate()` leen los identificadores de `item.system.activities` mediante `.keys()` cuando es `ActivityCollection`/`Map` (formato nativo de dnd5e 6.x), evitando que queden actividades `aaArc*` o `aaNyb*` residuales al actualizar o retirar un encantamiento.

## 1.75.7 — Venenos personalizados (`ActivityCollection`) y armas A medida

- **Venenos personalizados y descansos (`engine/poisons.mjs`)**: `poisonSpecOf()` lee las actividades desde `ActivityCollection`/`Map` (no solo objetos planos) para obtener la CD, característica y daño reales de venenos propios, y `dnd5e.restCompleted` limpia el veneno solo en el cliente autoridad (GM activo o propietario sin GM).
- **Armas A medida (`engine/asinine.mjs`)**: `reconfigure()` lee `system.damage.base.types` como `Set` (formato nativo de dnd5e 6.x) para preseleccionar el tipo de daño actual en el diálogo.

## 1.75.6 — Limpieza de aceite segura en el HUD

- **Limpiar aceite (`apps/hud.mjs`)**: `hudAction("cleanOil")` comprueba `flags["armas-ampliadas"].enchanted` (en lugar de `f.enchant`) para no retirar la propiedad mágica (`mgc`) de armas encantadas al limpiar un aceite.

## 1.75.5 — Blindaje de tarjetas de chat e intoxicación en multijugador

- **Tarjetas de chat (`engine/cards.mjs`)**: `aa-ll-save` normaliza `TokenDocument`/`Actor`, exige propiedad o rol de GM (`Errors.notOwner`) y pasa `target: dc` junto a `targetValue: dc` para dnd5e 6.x; `resolveContest()` y `aa-berserk-save` devuelven `null` sin lanzar error si el jugador cancela la tirada.
- **Intoxicación y adicciones (`engine/intoxication.mjs`)**: los botones de las tarjetas verifican propiedad o GM antes de modificar al actor, y `dnd5e.restCompleted` ejecuta la recuperación y los avisos de abstinencia solo en el cliente autoridad (GM activo, o propietario si no hay GM conectado) para evitar duplicados en mesa multijugador.

## 1.75.4 — Compatibilidad real con Bane Weapons 5e 1.0.0 (`getBane` asíncrono)

- **Evita doble daño con `bane-weapons-5e` (`bane-bridge.mjs`)**: en *Bane Weapons 5e* 1.0.0, `BaneWeapons.getBane(item)` es asíncrono y devuelve una `Promise`. `isBaneHandled()` ahora ignora promesas pendientes y lee directamente `flags["bane-weapons-5e"].bane` (comprobando también `expiresAt` frente a `game.time.worldTime`), evitando que *Armas y Armaduras Ampliadas* vuelva a sumar el dado extra encima del de *Bane Weapons 5e*.
- **Requisito de Midi-QOL en el puente (`bane-bridge.mjs`)**: `hasBaneWeapons()` comprueba también que `midi-qol` esté activo (requisito de *Bane Weapons 5e*) antes de intentar sincronizar armas.

## 1.75.3 — Sincronización de Matadora (Bane), Nybor, Arcanos y Runas

- **Puente con Bane Weapons 5e (`bane-bridge.mjs`)**: `baneSpecOf()` reconoce ahora `nybFoe.tier === "rare"` en el encantamiento de Nybor *Matador de enemigos* (*Foe Slayer* mayor), aplicando `2d6` en lugar de `1d6`.
- **Sincronización de Bane al encantar o retirar (`arcane.mjs`, `nybor.mjs`, `runestones.mjs`)**: `applyArcane()`, `removeNybor()` y `removeRunestone()` llaman a `syncWeaponBane(item)` para registrar o limpiar los flags de `bane-weapons-5e` al instante.
- **Sintonización y efectos al retirar mejoras (`runestones.mjs`, `nybor.mjs`)**: `removeRunestone()` conserva `system.attunement` cuando el arma mantiene encantamientos de Nybor o receptores arcanos (además de arcanos), y detecta `aaRuneAct0000000` tanto en `Map` como en objetos planos; `syncNyborUpdate()` normaliza `item.effects` con `contents` antes de filtrar.

## 1.75.2 — Correcciones en Forja, Tienda, Encantamientos y Marcas de armas de fuego

- **Marca de fabricante L&L (`apps/forge-app.mjs`)**: `submitLLBrand()` ahora cobra con `payGold` + `purseCp` en lugar de importar un `spendGold` inexistente de `upgrades.mjs`.
- **Descuentos y recargos de mercader en Forja (`apps/forge-app.mjs`)**: `_adjPlan()` y `_runWithMerchantPay()` recalculan de forma idempotente el coste final con `priceMult` y validan el oro contra ese importe real (incluidos descuentos donde el precio base superaba la bolsa, recargos y *Desencantar*); `_finishService()` evita volver a multiplicar un plan ya ajustado al registrar encargos con plazo.
- **Compra de paquetes de munición en tienda (`merchants.mjs`, `apps/forge-app.mjs`)**: `buyShopItem()` y `buyCartItems()` multiplican la cantidad base del paquete (por ejemplo, 20 flechas o 50 agujas por paquete) por las unidades compradas en lugar de sobrescribirla con `1`, y las notificaciones muestran la cantidad real recibida.
- **Encantamiento Matadora (`enchant.mjs`)**: `enchant()` sincroniza `syncWeaponBane(target)` al terminar, igual que mejoras, materiales, marcas, arcanos, Nybor y runas.
- **Limpieza segura de efectos (`upgrades.mjs`, `materials.mjs`)**: `removeUpgrade()` y `removeMaterial()` convierten `item.effects` con `[...(item.effects ?? [])]` antes de filtrar.

## 1.75.1 — Blindaje de tiradas con Midi-QOL 14.7, AC5E, Nik's Tweaks y Foundry 14.371

- **Diálogo de daño reconstruido (`engine/damage.mjs`)**: `onBuildDamage` (`dnd5e.postBuildDamageRollConfig`) re-aplica de forma idempotente **Obra maestra** (`aaMasterwork`), **Arma de monje** (`aaMonk`), **Demoledora** (`aaDemolish`), **Pólvora con regla común** (`aaBlackpowder` + `firearmsCommon`), **Munición especial** (`aaRounds`), **Armadura equilibrada** (`aaBalanced` equipada aunque el arma no tenga propiedades del módulo), **Liquidadora** (`aaLiquidate` usando el modo resuelto), **Cruel de Nybor** (`nybVicious` sobre `config.parts`), aceites `vicious` y dados extra de crítico (`critical.bonusDice`) sin duplicar ni perder nada al reconstruir la ventana con Midi-QOL, Automated Conditions 5e o Nik's DnD5e Tweaks.
- **Mano torpe y Diestra (`engine/damage.mjs`)**: `modTerm` resuelve la característica correcta aunque `data.mod` venga a `0` por mano torpe (incluyendo armas cuerpo a cuerpo no sutiles y `abilityOverride` de AC5E) y `aaSplitOffhand00` ya no duplica `@mod` cuando `@abilities.<car>.mod` está presente.
- **Motor de ataque (`engine/attack.mjs`, `engine/util.mjs`)**: corregido `adv(loc("Engine.FimrAmbush"))` en **Emboscada** (`aaAmbush`); **Represalia** (`retribution`) se consume al lanzar el ataque (`onAttackRolled`) y no al abrir o reconstruir el diálogo; los ataques arrojadizos (`thrown` / `thrown-offhand`) no disparan **Vibrante** (`aaJarring`); `note()` deduplica motivos y avisos.
- **Armas de fuego y modos de fuego (`engine/guns.mjs`, `engine/firemodes.mjs`)**: **Doble carga** (`aaDoubleDecked`) gasta 2 balas también con el cargador unificado (`llReload`), y **Cañón aturdidor** (`aaModKnockOutBarrel`) más `onDamageRolled` y `onBuildDamage` usan `damageTargets()` con respaldo en el workflow de Midi-QOL.
- **Foundry 14.371 y Midi-QOL 14.7.4 (`engine/util.mjs`, `engine/cards.mjs`, `match.mjs`)**: `distance()` y `toggleGlow()` priorizan `TokenDocument` sin tocar `.document` ni disparar avisos de compatibilidad; `applyUpdate()` filtra efectos ya presentes antes de usar `keepId: true`.
- **Pruebas**: `nimble-execute.test.mjs` ampliado con regresiones de `onBuildDamage`, `aaLiquidate`, `nybVicious`, armadura equilibrada, `aaAmbush` y `TokenDocument` (33 suites OK).

## 1.75.0 — Descripciones completas, Vendedor de armas y tienda pulida (aportación del usuario)

- **Descripciones y traducciones (ES/EN)**: completado el 100 % del catálogo, equipo, propiedades y 171 variantes de virotes frente a sus libros fuente (`5,398` claves en `lang/es.json` y `lang/en.json`).
- **Propiedades automáticas**: añadidas `aaDisarm` (`kama`, `claw-bracer`, `nekode`, `bladed-gauntlet`), `aaReturn` (`gobblerang`) y `aaCovert` (`bagh-nakh`, `throwing-spike`, `wrist-bow`, `rogueish-crossbow`, `assassins-crossbow`).
- **Tienda y Forja** (`apps/forge-app.mjs`): el carrito no pasa del stock diario real (se ajusta si el mercader cambia), «Mostrar más» de 60 en 60, orden secundario por nombre, sólo las categorías que vende el mercader, «Seleccionar todo» no marca lo equipado ni lo sintonizado (que se señala), y la marca de fabricante de armas de fuego se cobra con el precio del mercader y sólo si se paga.
- **Mercaderes** (`merchants.mjs`, `apps/merchant-app.mjs`): especialidad y plantilla *Vendedor de armas* (armas sin armas de fuego, flechas y virotes; mejoras de armero y arquero), aviso a todos al guardar un mercader, munición común en lotes de 5, botón para entregar todos los encargos listos y el borrador se guarda antes de tocar el stock.

## 1.74.3 — Diestra y Ejecutora sobreviven a la reconstrucción de Midi-QOL

- Diagnóstico en la mesa: en `preRollDamageV2` la tirada llevaba `@mod` y la nota de Diestra, pero la ventana de daño mostraba «1d6 + 1»: Midi-QOL rehace la configuración y se pierde lo añadido.
- `onBuildDamage` (`dnd5e.postBuildDamageRollConfig`) asegura, de forma idempotente, el modificador de Diestra (`modTerm`: `@abilities.<car>.mod`, la característica cuyo modificador coincide con el de dnd5e) y los dados extra del arma (`extraWeaponDice`: Montado, Rompecargas, Ejecutora, machete, ballesta del asesino), con sus notas.
- Pruebas: `nimble-execute.test.mjs` (tirada rehecha, sin duplicados, sólo la tirada base).

## 1.74.2 — Aviso de Lucha improvisada según Automated Conditions 5e

- La ventana de la improvisada usa `Improvised.FightingHintAC5E` con AC5E activo (casilla en la ventana del daño) y `Improvised.FightingHint` sin él (modo de ataque).

## 1.74.1 — Lucha improvisada con Automated Conditions 5e

- `improvised-fighting.mjs`: con AC5E activo, `syncShatterEffect` pone en la improvisada un efecto transferido con `flags.automated-conditions-5e.damage.modifier` = `modifier=minN; addTo=base; optin; oncePerTurn; itemLimited; name=…; description=…` (N = dado elegido; tipo de cambio de AC5E si está registrado, si no `custom`). Se actualiza al cambiar de objeto o de dado y se quita si el objeto es mágico, si falta la dote o si AC5E no está activo. El modo `aaShatter` sólo aparece sin AC5E (`shatterModeAvailable`).
- Rotura unificada (`rolledShatter`): el objeto se rompe si el daño sale con `dNminN` del dado del arma, lo ponga AC5E o el modo Destrozar.
- Pruebas: `improvised-fighting.test.mjs` (efecto, actualización, retirada, tipo de cambio y rotura).

## 1.74.0 — Lucha improvisada, Diestra, Ejecutora y descripciones

- **Lucha improvisada** (`scripts/improvised-fighting.mjs`): la dote se reconoce por nombre (inglés/español) o identificador `improvised-fighting`. Competencia con las improvisadas (`improvisedUpdate`, ventana con la casilla bloqueada y un aviso) y modo de ataque `aaShatter` («Destrozar (daño máximo)») en las improvisadas no mágicas de quien la tiene. Una vez por turno de combate: dados con `minN` (también los del crítico); tras tirar, `breakImprovised` deja la improvisada sin objeto, olvida el último modo y lo cuenta en el chat.
- **Diestra** (`engine/damage.mjs`): si dnd5e dice «mano torpe» en la tirada, manda sobre un modo guardado de un ataque anterior con la misma arma; nota en la tarjeta.
- **Ejecutora**: objetivos del daño con respaldo en el flujo de Midi-QOL (`hitTargets`) si quien tira no tiene objetivos marcados; aturdido y petrificado cuentan.
- **Descripciones** de objetos mágicos, pociones, aceites, alcohol y drogas con barra de tipo, rareza, sintonización, cargas y maldición (`build.mjs`, `styles/armas.css`, datos de MotR, aceites, alcohol y drogas).
- **Kit de armero**: icono `icons/tools/hand/wrench-steel.webp` (el de tenazas no existe); la migración lo cambia en los kits que ya hay.
- Pruebas: `nimble-execute.test.mjs`, `improvised-fighting.test.mjs` (33 suites).

## 1.73.3 — Arranque tras actualizar y consola limpia

- `packs.mjs`: la reescritura de un compendio (sólo cuando cambió: tras actualizar el módulo, o si el idioma de Foundry no es el de los compendios precompilados) borra y crea de 100 en 100 con un respiro entre tandas, en vez de cientos de documentos de una vez; y avisa una vez al DJ («poniendo al día los compendios»).
- Enrichers de dnd5e mal formados que daban avisos en la consola: `[[/check acr/ath]]` en el Manual (ahora `[[/check acr]] o [[/check ath]]`) y ejemplos `[[/save ...]]`, `[[/check ...]]`, `[[/tool ...]]`, `&Reference[...]` en las novedades.
- Pruebas: `packs-sync.test.mjs` (tandas, aviso único, sin enrichers rotos).

## 1.73.2 — Barra de desplazamiento en la barra de armas de BG3

- La franja de armas (`.aa-bg3-scroll`) ya se desplazaba, pero con la barra nativa, que en Foundry (Windows/Electron, barras superpuestas) no se veía: no había forma visible de llegar a las armas de la derecha. Ahora la nativa se oculta y hay una barra propia (`.aa-bg3-hbar`, `role="scrollbar"`) debajo de las casillas, visible sólo cuando no caben: asa proporcional (mínimo 24 px), arrastre desde donde se agarra, pulsación para saltar y la rueda como antes.
- `syncDeckBar` / `deckBarScrollTo` en `apps/hud.mjs`; se recolocan al pintar, al desplazar y en el siguiente fotograma.
- Pruebas: `tests/deck-scrollbar.test.mjs` (31 suites).

## 1.73.1 — Compatibilidad con Expedición por Chult

- **Aviso de lluvia** (`onExpeditionState` en `engine/cards.mjs`): buscaba el día en `state.day` / `state.startDay`, que Expedición ya no guarda (el día vive en el ajuste `day` de `dnd-tomb-annihilation`). Con el día siempre `null`, la marca `rainDay` quedaba en «null:heavy» y el aviso no volvía a salir nunca. Nuevo `expeditionDay`: `state.day`, si no el ajuste de Tomb of Annihilation y, sin él, el día del calendario de Foundry.
- Revisado con Expedición por Chult 1.17.4: el gancho `expedicion-chult.cacheOpened` (los mismos campos), `expedicion-chult.state` (`weather.sky`) y `pack-lock.mjs` (idéntico en los dos módulos). Pruebas de Expedición: todas en verde.
- Pruebas: `tests/expedition-rain.test.mjs` (30 suites).

## 1.73.0 — Banco de armero

- **`scripts/engine/gunsmith.mjs`** (nuevo): `maintainLimit` (modificador de DES, mín. 1), `maintainFirearms`, `sabotageFirearm` (propia o, sin permiso, por el DM con el socket `aaSabotage`; aviso susurrado al DM y a quien sabotea), `repairFirearm` / `gunsmithCheck` (d20 + DES + competencia del propio kit; CD 10 simple / 15 marcial / 20 artillería; calidad rota: éxito → pobre, fallo → `llRuined`), `modSlotsOf`, `attachableMods`, `attachMod` (gasta el mod del inventario vía `applyUpgrade`), `detachMod` (`removeUpgrade` y devuelve el mod al inventario), `modChangeLimit`.
- **`guns.mjs`**: `gunsmithKitOf`; el mantenimiento quita `llSabotaged`; `onGunPreAttack` bloquea las armas inservibles y los ataques a distancia de las saboteadas.
- **`scripts/apps/gunsmith-app.mjs`** (nuevo): ventana «Banco de armero» (armas con su estado y selección hasta el límite, reparar, mods por ranura con contador de cambios y casilla «Durante el mantenimiento», sabotaje de objetivos marcados). Se refresca al cambiar los objetos del actor o los objetivos.
- **HUD**: botón del banco (barra BG3 y panel) cuando el actor lleva el kit, con el número de armas que piden atención.
- **Herramienta «gunsmith» de dnd5e** (`registerTools` en `registry.mjs`): `CONFIG.DND5E.tools.gunsmith = { ability: "dex", id: <kit del compendio Equipo> }`. Sale en Herramientas de la ficha (competencia/pericia). El kit se construye con `type.baseItem: "gunsmith"`, Destreza y `proficient: null` (competencia desde la ficha), y una acción «Banco de armero» que abre la ventana (`registerGunsmithApp`, `dnd5e.postUseActivity`). `migrateMissingActivities` actualiza los kits ya importados. `gunsmithCheck` usa `actor.rollToolCheck({ tool: "gunsmith", ability: "dex", target })` (cancelar no cambia nada) y, fuera de dnd5e, d20 + DES + competencia del kit.
- **Nombres de las acciones de equipo**: `gearActivity` comprobaba `Gear.Act.<id>` sin el prefijo `AA.`, así que las 131 acciones con nombre propio salían como «Usar».
- Tests: sin avisos del linter (importes sin usar, condición constante, `process`/`Buffer` importados de `node:`).
- Manual (Locked & Loaded): cómo se usa el banco y dónde se da la competencia. Pruebas: `tests/gunsmith.test.mjs` (29 suites).

## 1.72.0 — Objetos mágicos aparte

- **`scripts/magic-items.mjs`** (nuevo): `isMagicItem` (propiedad Mágica o rareza de poco común en adelante; la munición alquímica común no cuenta), `magicRarity` y `magicItemText` (texto de efecto `Special`/`ItemDesc`). 469 objetos del catálogo: 129 armas, 61 armaduras y escudos, 279 municiones.
- **Compendios**: `folderKeyOf` los manda a `magic-<rareza>`; carpeta «Objetos mágicos» con subcarpetas por rareza en armas, armaduras y munición. La sincronización del juego los mueve (cambia el hash de los documentos y las carpetas).
- **Manual**: `weaponTable`, `armorTable`, la tabla de munición y los recuentos excluyen los mágicos, con un aviso que enlaza la página nueva `magic` («Objetos mágicos (recompensas)»), por tipo y rareza con valor y efecto. Enlace en el índice del manual.
- **Arma improvisada**: `RESEMBLE_OK` excluye las armas mágicas (eran 95 de 406).
- **Libro de referencia (PDF)**: parte nueva «Objetos mágicos»; las tablas de armas y munición sólo muestran equipo; el índice alfabético marca las mágicas con su rareza y lleva a su fila.
- **Locked & Loaded, contra el libro** (PDF de Drev, v1.0): `llMaintainWeapon` exige un kit de armero (`hasGunsmithKit`: el del módulo o una herramienta «gunsmith»/«kit de armero») además del aceite; aviso `Guns.NoGunsmithKit`. Textos del kit (mantenimiento por modificador de DES, CD 10/15/20 para reparar roto o saboteado, sabotaje en 1 minuto, calidad rota, competencias), del aceite de arma, de los 21 aceites (durante el mantenimiento o 10 minutos con el kit; uno a la vez; hasta que el dado de fiabilidad llegue a 1) y de los 26 mods (1 minuto por modificador de DES o durante el mantenimiento; uno por tipo; fabricarlos pide herramientas de herrero). Equipo de pistolero: contenido del libro y 39 lb (antes 46, con mochila y cuerda que no lleva). Manual: mantenimiento, kit, sintonía de mods, servicios del armero (10 po y 10 minutos) y plazos. Comprobado sin cambios: las 24 armas de fuego, los 26 mods y 21 aceites (precio, rareza, ranura), las 11 marcas y el equipo.
- Pruebas: `tests/magic-items.test.mjs` (28 suites); `locked-loaded` y `descriptions` con los casos del libro.

## 1.71.4 — Descripciones de Locked & Loaded y libro de origen

- **Libro de origen**: `buildGear` (loot) elegía el texto de origen con una cadena de condiciones que no incluía Locked & Loaded ni Oriental, así que 26 mods y 3 kits orientales decían «De Expanded Armoury». Ahora armas y loot comparten `SOURCE_KEYS` (`LOOT_SOURCE_KEYS` añade Martial Upgrades, Ghesh, Materials of the Realms y Alcohol & Drugs).
- **Kit de armero de fuego y aceite de arma**: descripciones completas (es/en) con lo que hace el módulo: mantenimiento con 1 aceite (fiabilidad al máximo y fin del encasquillado, actividad «Mantenimiento»), mods desde La Forja uno por ranura y las CD del kit.
- **Mods**: «con herramientas de manitas o herrero» → «un mod por ranura (trabajo de armero con kit de armero de fuego)».
- `tools/build-packs.mjs`: nombre en castellano de Mágica, Canalizador y Desventaja en Sigilo en los compendios que vienen ya generados (antes salía «mgc» hasta la primera sincronización en el juego).
- Auditoría de las 2364 descripciones de los compendios en español e inglés: ninguna vacía, sin traducir o en el idioma equivocado. Pruebas: `tests/descriptions.test.mjs` (27 suites).

## 1.71.3 — Propiedades de la ficha por origen

- **Ficha del objeto** (`groupSheetProperties` en `badges.mjs`, sustituye a `collapseModuleProperties`): las casillas del módulo van en `<details>` por origen (`propGroup`): propiedades del arma/armadura/munición, encantamientos (E), materiales (incluye Plateada y Adamantina), mejoras de la Forja, mods y «Otras». Contador «n de N activas», abiertos si tienen alguna marcada y recordados por objeto. Sólo se mueven las etiquetas: nombre y valor de cada casilla no cambian. En Tidy 5e usa los mismos selectores que el desplegable anterior (no probado en Tidy).
- **Registro por tipo** (`propItemTypes` / `propTypeEntries` en `prop-origin.mjs`, usado por `registerProperties`): cada propiedad se registra en `weapon`, `equipment` y/o `consumable.ammo` según su tipo, el catálogo y lo que la Forja admite en objetos de muestra (`UPGRADE_DEFS.test`, `materialOptions`). Armas: 81 propiedades menos (las sólo de armadura). Armaduras: + Covert, Gripped, Return (catálogo), Antibalas, Compartimento secreto (Forja). Munición: los 28 materiales que la Forja le pone (plata, adamantina, Hierro frío…).
- **Propiedades sin casilla**: dnd5e (`ItemSheet5e#_processFormData` → `filteredKeys`) guarda sólo las casillas de la ficha, así que una propiedad que el tipo no ofrece se borraba al editar cualquier campo. En la hoja estándar se añade su casilla, marcada, en «Otras».
- **Nombres únicos**: es: Mutiladora (Crippling), Destrozadora (Shredding), Antiarmadura (Penetrating), Rápida (Speedy), Fuego en ráfaga (Burst Fire), Reforzada (armadura), Equilibrada para lanzar, Con rebordes (Flanged), Articulada (Nimble armor). en: Balanced Throw, Explosive (L&L), Repeating (L&L), Nimble (Armor).
- Pruebas: `tests/sheet-props.test.mjs` (26 suites); banco visual de la ficha en Chromium.

## 1.71.2 — Propiedad de serie ≠ mejora

- **`appliedUpgrades`** sólo devuelve las mejoras que pasaron por la Forja (`flags.upgradeHistory`, que escribe `applyUpgrade`) y los mods de arma de fuego con ranura. Antes devolvía cualquier propiedad cuya clave coincidiera con una mejora, así que más de 100 piezas del catálogo (Brutal, Desviar, Defensiva, Desgarradora, Retorno, Encubierta, piezas de Ghesh en armaduras…) y las armas improvisadas listaban sus propiedades como «Mejora» en el panel, y la Forja dejaba «retirarlas» (borraba la propiedad de serie).
- **`scripts/prop-origin.mjs`** (nuevo): `propOrigin(key)` → `property` / `enchant` / `material` / `upgrade` / `mod` (+ `alsoUpgrade` para las de serie que también se forjan). Sale del catálogo, `UPGRADE_DEFS`, `MATERIAL_PROPS` (ahora exportado desde `materials.mjs`) y los mods con ranura de Locked & Loaded. Recuento: 110 de serie (29 también se forjan), 15 encantamientos de munición, 65 materiales, 123 mejoras, 26 mods.
- **Manual, «Propiedades»**: secciones por origen en vez de una sola tabla; antes Acero cristalino, Hierro frío o las miras de Arcane Artillery aparecían como propiedades del arma.
- **Manual, Forged in Magic**: la tabla «Runas de Arcanis» filtraba `forRunestone` por `fimr-` (las claves son `fimr:…`) y salía vacía; ahora lista las 25 con `Rune.Desc`. La tabla de piedras rúnicas usa también `Rune.Desc` (antes, texto genérico de objeto para las de Arcanis).
- Pruebas: `tests/upgrade-provenance.test.mjs` (25 suites).
- Herramienta: `tools/reference/` genera el libro de referencia en PDF desde los datos del módulo (`python3 tools/reference/render-reference.py salida.pdf`); no va en el zip del módulo.

## 1.71.1 — Pulido

- **Apuntar**: `onArtilleryUsed` ya no borra el apuntado al usar una actividad de ataque de la misma arma (cualquier id; la tirada llega después en dnd5e), y sí al atacar con otra. `onArtilleryTokenMove` sólo actúa en el cliente del usuario que movió el token (antes podían escribir varios dueños a la vez).
- **Revisión de todo el catálogo** (617 armas, 93 de fuego de 9 libros): sin propiedades desconocidas, sin armas con dos sistemas de carga a la vez y sin cerrojos sin su acción. Arreglos: `isArtilleryGun` usa `isFirearmWeapon` (7 armas de fuego de Expanded, Galore y FiMR tenían «Apuntar» pero no sumaba); el cerrojo sólo bloquea si el arma tiene la actividad de accionarlo.
- **Manual**: tarjeta «Manos, reserva y conjuntos» en la página del panel; «Reglas de Arcane Artillery» y accesorios con su efecto real en la de Arsenal Goblin y Arcane Artillery.
- **README**: suplementos incluidos, 617 armas, 339 propiedades (224 de arma automatizadas), manos y reserva, conjuntos, Locked & Loaded, Arcane Artillery, Forja en los controles de la escena y «Actualizar armas» en la ficha.

## 1.71.0 — Reglas de Arcane Artillery (Definitive Edition)

Fuente: *Arcane Artillery: Grit N' Glory Edition* (Definitive Edition), la que coincide con las armas y precios del módulo. Motor nuevo en `scripts/engine/artillery.mjs`.

- **Apuntar** (`aaAim00000000000`, acción adicional, en las armas de fuego del catálogo; migración para las de fichas): +1 y +2 con un segundo uso (tope +2). Se gasta al disparar, al moverse (`updateToken`) o al usar otra actividad. No con dos armas ligeras a distancia. Accesorios: culata, empuñadura de pistola, mira telescópica y punto luminoso +1, mira de largo alcance +2, freno de boca −1 (al apuntar); punto luminoso: ventaja en alcance normal apuntando; empuñadura delantera +1 sin apuntar; cañón pesado: desventaja sin apuntar; cañón ligero: ventaja en alcance normal. Telescópica y largo alcance bloquean el disparo sin apuntar (después de apuntar se puede seguir disparando ese turno).
- **Ráfaga / Automática**: modos `aaBurstSpray`, `aaBurstFocus`, `aaAutoSpray`, `aaAutoFocus`. Salva: tiradas 2.ª en adelante con desventaja (hasta 3 / 6) sin contar como ataque nuevo. A un objetivo: desventaja; daño ×⌈1d6/2⌉ (ráfaga, modificador una vez) o ×1d6 (automática, modificador dos veces). Límite por ronda: ráfaga 2, automática 1, Armazón ligero 2. Compensador: sin desventaja. El Mecanismo de ráfaga/automático sigue añadiendo la propiedad.
- **Multidisparo**: −1 acumulado por disparo tras el primero en el turno, hasta los cañones (Carga lenta o Recarga del arma).
- **Desgarradora**: −1 a la CA de la armadura equipada del objetivo (bandera `shred`); a −3/−5/−8 se desequipa y pasa a «(destrozada)». **Rompecoberturas**: aviso de asedio.
- **Culatazo**: sustituye la regla de 1.69 (empujón al fallar por 5, que no era del libro) por la del libro: tarjeta con botón `aa-save-status` (salvación de CON CD 8 + comp. + DES, desventaja con armadura pesada, Derribado al fallar).
- **Cerrojo / palanca / corredera** (`aaCycleAction000`): tras cada disparo el arma queda sin accionar (bandera `unchambered`) y no dispara hasta usar la actividad. Cerrojo recto la pasa a acción adicional.
- **Riel**: `RAIL_ATTACHMENTS` en la Forja exige `aaRail`; el riel no se puede poner en el cañón de hombro ni en el fusil Nock.
- **Textos**: descripciones de 19 propiedades y accesorios reescritas con la regla del libro (antes había resúmenes inventados en Culatazo, miras, empuñadura delantera y compensador). Ánima rayada y Riel pasan a «información».
- Pruebas: `tests/artillery.test.mjs` (24 suites).

## 1.70.0 — Conjuntos de armas, modos de fuego y arreglo de Expanded Armoury

- **Conjuntos de armas I / II** (`weaponSetsOf`, `swapWeaponSet`, acción `swapSet`): botón junto a la CA en la barra de BG3 y en la cabecera del panel. Cambiar guarda en el conjunto activo lo equipado y equipa el otro en una sola actualización; sólo armas y escudos que se empuñan (no armadura, ni naturales, ni «No ocupa mano»). Lo que ya no está en la ficha se olvida. Bandera `weaponSets` por actor.
- **Arreglo (desde 1.57)**: `armouryActivities` existía pero no se llamaba al construir armas. Ahora el bastón espada tiene «Doble extremo» (acción adicional), las armas con bayoneta su ataque, y la partesana y la espada de parada «Parada» (reacción). `migrateMissingActivities` (sustituye a `migrateRepeating`) añade a las armas del mundo y de las fichas las acciones tardías que les faltan: Repetición (L&L), Doble extremo, Bayoneta y Parada; sólo lo que falta, una vez.
- **Modos de fuego L&L** (`scripts/engine/firemodes.mjs`):
  - *Automática (N)*: tarjeta tras el daño con «Repetir 1…N» (hasta las balas que queden y los dados que haya); repite los más bajos, gasta las balas y deja escrito el daño nuevo frente al viejo. Sustituye al aviso de texto.
  - *Ráfaga (área)*: `onGunPreAttack` exige una bala por objetivo; `onGunRolled` las gasta; tarjeta con el reparto del daño entre los alcanzados y los fallados.
- **Carga lenta**: `llReloadWeapon` carga 1 por uso; la fiabilidad se gasta al completar la carga.
- **Propiedades automatizadas**: Palas curvas (+1/+2 contra los estados de cobertura media/tres cuartos de dnd5e), Cuerda silenciosa y Supresor (más de 30 pies) en el aviso de fallo oculto, Cañón aturdidor (el DJ aplica Inconsciente y 3 éxitos de muerte si un objetivo del disparo queda a 0 PG en el minuto siguiente), Estrangulador martillo (ya en la tarjeta de Dispersión).
- **Limpieza**: 0 avisos del linter (antes 18): imports y variables sin uso, y la función vieja de existencias de la tienda.
- Pruebas ampliadas: `hands` (19), `props-auto` (6–11).

## 1.69.3 — Propiedad «No ocupa mano»

- **`aaHandless`** («No ocupa mano» / «Handless», icono de manos atadas): propiedad de arma del módulo que fuerza 0 manos en `handCost`, aunque el arma sea a dos manos. Para lo que el módulo no puede adivinar por el tipo ni por el nombre. Sin ella, nada cambia. Aparece entre las propiedades de la ficha del arma, como las demás del módulo.
- Pruebas: `tests/hands.test.mjs` (apartado 18).

## 1.69.2 — Golpes desarmados y ataques naturales sin manos

- **`isHandless`** (`scripts/apps/hud.mjs`): cuentan 0 manos, además de los de tipo «natural» y de asedio:
  - el golpe desarmado, por identificador (`unarmed-strike`), arma base (`unarmed`), nombre (Unarmed Strike, Golpe desarmado, Ataque desarmado) o el del catálogo del módulo;
  - los ataques naturales que llegan como arma normal, sólo si el nombre (sin lo que va entre paréntesis y con «Multiattack» delante o no) es exactamente el del ataque: Bite, Claw(s), Tail (y Tail Swipe/Slap/Whip…), Slam, Gore, Horn(s), Tentacle(s), Sting(er), Talon(s), Hooves, Tusk(s), Beak, Wing(s), Rake, Pincer(s), Constrict, Crush, Ram, Headbutt, Kick, Stomp, Trunk; y en español Mordisco, Garra(s), Zarpazo, Coletazo, Cola, Cornada, Cuerno(s), Tentáculo(s), Aguijón, Picotazo, Pezuña(s), Colmillo(s), Embestida, Pinza(s), Patada, Cabezazo, Pisotón, Aletazo, Ala(s).
- Las armas del catálogo se juzgan por su ficha, no por el nombre: Clawed Gauntlet, Iron Claw, Fighting Claws o Brass Knuckles siguen ocupando mano. Tampoco cuentan como naturales «Whip», «Hornbow», «Longsword of Biting» ni «Colmillo de víbora».
- Pruebas: `tests/hands.test.mjs` (apartado 17).

## 1.69.1 — Barra desplazable, Forja en la escena y actualizar armas desde la ficha

- **Barra de BG3**: las armas van en una franja (`.aa-bg3-scroll`) que se desplaza a lo ancho cuando no caben, con barra fina del tema de BG3, arrastre y rueda del ratón (la rueda vertical se convierte en horizontal sólo si hay algo que desplazar). La posición se conserva entre repintados. El relleno de casillas vacías queda fuera y se encoge hasta desaparecer. Comprobado en navegador con 6 armas en 640 px.
- **Controles de la escena**: botón «Forja» (martillo) entre las herramientas de los tokens (`getSceneControlButtons`, formato v13+). Abre la Forja del token seleccionado o del personaje del usuario.
- **Cabecera de la ficha (DJ)**: «Actualizar armas (Armas Ampliadas)» (`updateSheetWeapons`) aplica a esa ficha el mismo cambio que la ventana «Actualizar armas de las fichas»: armas, armaduras, escudos y munición a su versión ampliada, conservando bonificador mágico, rareza, precio, actividades y efectos, equipado, cantidad e imagen. Si no hay nada, lo dice.
- Pruebas ampliadas en `apps-polish` y `hud-polish`.

## 1.69.0 — Manos de reserva, panel con fichas, atajos de improvisada y propiedades automáticas

- **Armas de reserva** (`handsLoad` en `scripts/apps/hud.mjs`): si lo que no cabe en las manos se arregla dejando armas a distancia que no se arrojan (arcos, ballestas, pistolas…) «de reserva», no hay conflicto. Primero la que más manos ocupa; a igual, la última. El contador cuenta lo que va en la mano, el tooltip lista la reserva, el panel muestra una nota neutra (azul) y la etiqueta «Reserva», y en la barra de BG3 la casilla va con borde discontinuo y la ficha explica cómo usarla (interacción con objeto). El aviso al equipar desde la ficha tampoco salta en ese caso. Mandoble + escudo, o mandoble + jabalina, siguen siendo conflicto. No cambia lo que el HUD guarda al equipar.
- **Panel sin BG3**: la imagen de cada arma lleva la ficha completa con `data-tooltip-html` (la forma de Foundry v13+ para tooltips HTML) y su propio estilo (`.aa-tt-core`, `aa-tt-tooltip`), sin depender del CSS de BG3. Clic derecho en la imagen o el nombre: detalles del arma. El arsenal del panel muestra también la ficha.
- **Arma improvisada, atajos** (`IMPROVISED_PRESETS`, `presetConfig`, `resembleOptions`, `resembleConfig`): siete objetos típicos y «Se parece a…» con las 406 armas cuerpo a cuerpo del compendio (lista con búsqueda). Copia el dado más cercano (2d4 → 1d8, 2d6 → 1d12), el tipo de daño, si se arroja y las propiedades válidas con sus valores. Comprobado en navegador.
- **Propiedades automatizadas**:
  - *Repetición (L&L)*: actividad «Repetición (acción adicional)», como Repetidora. Migración `migrateRepeating` para las armas ya existentes en el mundo y en fichas.
  - *Culatazo*: tras el ataque, aviso de retroceso de 5 pies si se falla por 5 o más o la Fuerza es menor de 15; con un 1 natural, se aplica Derribado.
  - *Retroceso (N)*: aviso de N × 5 pies, una vez por turno.
  - *Dispersión (L&L)*: al impactar dentro del alcance normal, tarjeta con la mitad del daño tirado para otra criatura a 5 pies (y otra más con Estrangulador martillo).
  - *Empuñadura vertical*: ventaja para resistir Desarmar. *Correa táctica*: aunque pierda la tirada, no suelta el arma.
  - *Emboscada* y *Sigilosa*, que ya actuaban, pasan a figurar como automáticas.
  - Desarmar: la ventaja para resistir (empuñadura de cesta, empuñadura vertical) ahora se anula con la desventaja por tamaño, como manda la regla, en vez de ignorarla.
- Pruebas nuevas: `tests/props-auto.test.mjs`; ampliadas `hands`, `hud-polish` e `improvised` (23 suites).

## 1.68.1 — Arma improvisada: botón «Limpiar»

- **Limpiar** (`scripts/apps/improvised-dialog.mjs`): en la cabecera de Propiedades, junto a «N elegidas». Desmarca todas las propiedades, vacía sus valores y el buscador (vuelven a verse las 245), oculta el resumen y deja el foco en el buscador. Es un botón normal: no cierra la ventana ni ataca. Apagado cuando no hay ninguna elegida; se enciende al marcar una. No toca el objeto, el dado, el tipo de daño ni las casillas de arriba.
- Comprobado en navegador (filtrar, marcar con valor, limpiar, volver a marcar; sin envíos ni errores) y en `tests/improvised.test.mjs`.

## 1.68.0 — HUD: daño, fichas, nombres y riel

- **Daño fijo y 1d1**: la fórmula de daño del HUD (`damageFormula`) ya entiende el daño sin dados (pistola de bolsillo: «2 perforante», antes sólo «perforante») y el 1d1 (cerbatana: «1»), además de la fórmula propia de dnd5e. Se ve bien en el panel, en la barra de BG3, en las fichas y en el diálogo de detalles.
- **Alcance en pies**: los alcances salen como «20/60 pies» (`rangeText`), igual que «Audible: 400 pies»; antes mezclaba «ft».
- **Ficha de BG3 más completa**: Ataque, Daño (sin el alcance pegado), Alcance, Manos (1, 2 o «1 · 2 a dos manos» para las versátiles), Crítico (19–20, 18–20) y Maestría, cada uno en su línea. Las armas del arsenal muestran también su ataque y sus manos. El diálogo de detalles añade Manos y el crítico deja de repetir «Crít».
- **Nombres en las casillas**: con el ajuste de BG3 «Mostrar nombres de objetos», cada casilla del módulo (ataques, Mejoras, acciones, munición, herramientas, arsenal) lleva su nombre al pie, con la franja de BG3; los iconos de abajo suben para no taparse. Sin el ajuste, nada cambia.
- **Riel equilibrado**: con más de 6 botones (avisos de intoxicación, adicción, represalia…), se reparten en dos filas parejas en vez de dejar uno suelto en una tercera fila.
- **Detalles**: «Clic: equipar · Clic derecho: ficha» con mayúscula como el resto de las ayudas; fuera dos restos de código sin uso del HUD.
- Pruebas nuevas: `tests/hud-polish.test.mjs` (22 suites).

## 1.67.1 — Arma improvisada: correcciones

- **Identificador de actividad válido**: «Cambiar objeto improvisado» usaba `aaImprovise000000` (17 caracteres), y Foundry exige 16, así que en la mesa el arma podía no cargarse o perder esa actividad. Ahora es `aaImprovise00000`. Si ya pusiste el arma en una ficha con la 1.67.0, vuelve a arrastrarla desde el compendio. Nueva prueba: todas las actividades de todos los objetos del módulo tienen ids de 16 caracteres alfanuméricos.
- **Borrados en Foundry v14**: al quitar una propiedad del objeto improvisado, su actividad y su valor se borran con `ForcedDeletion` (la función `unsetPath` del módulo), como pide v14, en lugar de con `-=`.
- **Una sola ventana**: si se pulsa atacar otra vez con la ventana abierta, no se abre otra ni se ataca dos veces.
- **Enter en el buscador** de propiedades ya no envía el formulario (no ataca sin querer). Comprobado en navegador: el filtro, el aviso sin resultados, el contador, el resumen y el foco en el campo del valor al marcar una propiedad.
- **Icono**: «Cambiar objeto improvisado» lleva una silla en el HUD en lugar del icono genérico.

## 1.67.0 — Arma improvisada

- **Nueva arma**: «Arma improvisada» (simple, cuerpo a cuerpo, 1d4 contundente, sin coste) en el compendio *Armas*. Representa lo que el personaje coge del entorno: una pata de mesa, una botella, un ancla… No se vende en las tiendas ni sale en los botines.
- **Antes de atacar** (`scripts/improvised.mjs`, gancho `dnd5e.preUseActivity`): al atacar con ella, el ataque se detiene y se abre una ventana (`scripts/apps/improvised-dialog.mjs`):
  - qué objeto es (el arma pasa a llamarse «Pata de mesa (improvisada)»);
  - el dado (1d4, 1d6, 1d8, 1d10 o 1d12) y el tipo de daño;
  - si se arroja (20/60);
  - si eres competente (por defecto, sí con Camorrista de taberna / Tavern Brawler);
  - las propiedades que te conceda el DJ, con buscador: las de D&D arriba (Ligera, Sutil, Pesada, Alcance, A dos manos, Versátil) y las 239 del módulo debajo; las que llevan valor (Flexible, Momentum, Precisa, Capacidad…) tienen su campo, con un valor por defecto si se deja vacío. Arriba, un resumen de las elegidas.
  Al confirmar, el ataque sigue solo, con el mismo modo, munición y opciones.
- **Todas las propiedades funcionan**: la configuración se convierte en una entrada de catálogo y pasa por el mismo constructor que cualquier arma del compendio (`buildItem`), así que se crean también las actividades (Desarmar, Gancho, Derribar…), los modos de ataque (Momentum, Ráfaga…) y los valores. Al cambiar el objeto, lo que ya no toca se borra (las actividades y los valores de las propiedades quitadas).
- **Recuerda lo último**: la ventana sale con lo de la vez anterior. Con «No volver a preguntar con este objeto» se ataca directo; la actividad «Cambiar objeto improvisado» la vuelve a abrir sin atacar.
- **El DJ lo ve**: cuando un jugador configura o cambia su objeto, los DJ reciben una tarjeta privada con quién, qué objeto, el dado y el tipo, si se arroja, la competencia y cada propiedad con su valor.
- **Manual**: la tarjeta «Armas improvisadas» explica cómo usarla.
- **Pruebas**: nueva `improvised.test.mjs`. Cubre el catálogo (fuera del botín), la reconstrucción (las 239 propiedades una a una, borrar lo que sobra, alcance, competencia y nombre), el aviso al DJ (solo de jugadores y solo si cambia), la ventana y el paso previo al ataque (cortar y relanzar con las mismas opciones, cancelar, «no volver a preguntar», modo que ya no existe, arma sin dueño y «Cambiar objeto»).

## 1.66.0 — Fichas de acción y detalles del arma rehechos

- **Fichas de acción** (`actionCardHTML`): las casillas de acción de la barra de BG3 (Parada, Recargar, Mantener, Ataque flexible, runas, Nybor…) enseñan al pasar el ratón una ficha con el estilo de BG3: el icono en un recuadro del color de su coste (dorado acción, verde adicional, morado reacción), el arma a la que pertenece, el coste, los usos (en Recargar, la carga; en Mantener, la fiabilidad), si no quedan usos, la descripción, la regla de fiabilidad y «Clic: usar».
- **Detalles del arma rehechos** (`weaponDetailsHTML`, clic derecho en la barra):
  - cabecera con la imagen, el nombre del color de su rareza, el tipo y la rareza;
  - ataque, daño, alcance y crítico como datos destacados;
  - **propiedades con su nombre escrito** (antes solo iconos redondos que había que pasar con el ratón uno a uno), con la regla al pasar el ratón;
  - secciones con título (Propiedades, Mejoras y Marcas, Arma de fuego);
  - en las armas de fuego, **barras de carga y fiabilidad** (verde, ámbar o rojo), y debajo la calidad, el fabricante, el ruido y los aceites.
- **Pruebas**: `apps-polish.test.mjs` cubre la ficha de acción (coste, usos, descripción, carga y fiabilidad bien nombradas); `hands.test.mjs` cubre los detalles (rareza, datos, propiedades escritas, secciones).

## 1.65.0 — Ficha del arma al pasar el ratón, como las de BG3

- **Tooltip rico en la barra de BG3** (`weaponCardHTML`): al pasar el ratón por la casilla de ataque de un arma, por su casilla ✨ de Mejoras y Marcas o por un arma de la bandeja del arsenal sale una ficha con las mismas clases que la ficha de objeto del HUD de BG3 (`bg3-tt-card`, `bg3-tt-stats`, `bg3-tt-pill`…), así que se ve igual que las suyas y sigue su tema:
  - cabecera con la imagen, el nombre del color de su rareza y debajo el tipo y la rareza;
  - ataque, daño y el modo de la casilla (si el arma tiene varios);
  - **propiedades** como etiquetas de BG3, con su valor (Versátil 1d10, Reforzada +1, Flexible 1d4…);
  - **Mejoras y Marcas** con un icono por tipo (mejora, modificación, encantamiento, material, Marca); las Marcas en dorado y las dormidas atenuadas;
  - **arma de fuego**: carga, fiabilidad, calidad, fabricante, aceites y si está encasquillada;
  - estados como etiquetas de color, y un pie con los clics («Clic: atacar · Clic derecho: detalles del arma»).
  En el arsenal, la ficha dice además qué se guardaría al equiparla.
- Los lectores de pantalla siguen recibiendo el texto plano (la ficha va en el tooltip; el nombre accesible es texto).
- **Pruebas**: `apps-polish.test.mjs` comprueba la ficha (clases de BG3, imagen, rareza, propiedades con valor, Marcas en dorado, pie y nombre accesible en texto). `hands.test.mjs` escapa el HTML como Foundry.

## 1.64.1 — Riel a escala y Mejoras y Marcas a la vista

- **El riel de la barra de BG3 crece con − y +** (`styles/hud.css`, `--aa-rail`): la CA, el contador de manos, los botones de herramientas y avisos y sus números se agrandan con el tamaño elegido (×1,2 en Grande, ×1,4 en Muy grande y ×1,6 en Enorme). En la 1.64.0 solo crecían las casillas.
- **Mejoras y Marcas, otra vez a la vista** (`weaponCells`): hasta la 1.59 iban en una franja de etiquetas encima de la barra («✨ Mejoras y marcas (n)», calidad y fabricante de las armas de fuego, aceites, cargas); al rehacer la barra en la 1.60 se quedaron en una llave pequeña en la esquina del ataque. Ahora cada arma que tenga algo de eso lleva su casilla ✨, con el número de mejoras en la esquina y borde dorado si alguna es una Marca. Al pasar el ratón sale la lista con nombre (mejoras, Marcas, calidad, fabricante, aceites y cargas) y con un clic se abren los detalles del arma.
- **Pruebas**: `apps-polish.test.mjs` comprueba el riel a escala (sin tamaños fijos en el HTML) y la casilla de Mejoras y Marcas (número, dorada con Marca, lista, y sin casilla si no hay nada).

## 1.64.0 — Barra de BG3 más grande, con − y +

- **Casillas más grandes por defecto**: la barra de armas de BG3 pasa a 2 filas de casillas un 50 % mayores en la misma altura que las 3 filas de BG3 (no empuja nada). Con la escala de BG3 de cada uno, las casillas quedaban diminutas y las marcas de las esquinas (+5, ×18, 2/6) apenas se leían; ahora crecen con la casilla.
- **Botones − y +** en la esquina superior derecha de la barra (salen al pasar el ratón): **Como BG3** (3 filas, como hasta ahora), **Grande** (por defecto), **Muy grande** (×1,75) y **Enorme** (×2). Los dos últimos hacen la barra más alta. Cada jugador guarda el suyo (ajuste de cliente «Barra de armas (BG3): tamaño de las casillas», también en la configuración del módulo). La bandeja del arsenal usa el mismo tamaño.
- Los iconos del riel (Forja, Tienda, Manual…) un poco más grandes.
- **Pruebas**: `apps-polish.test.mjs` comprueba los cuatro tamaños, las filas, el relleno de cada bloque, la misma altura de «Grande», los botones (apagados en los extremos) y la bandeja.

## 1.63.4 — Aviso de novedades completo

- **Aviso al entrar tras actualizar** (`scripts/migrate.mjs`): las notas se habían quedado en la 1.57.0, así que de la 1.57.1 a la 1.63.3 el DJ no veía nada. Ahora hay nota para cada versión, y el aviso enseña todas las versiones desde la última que vio el DJ (de la más nueva a la más vieja, como mucho 8), no solo la que se instala. En una instalación nueva, solo la actual.
- **README**: los números reales de los compendios (616 armas, 402 municiones, 733 objetos, 295 materiales, 15 tablas…), en lugar de los de la 1.51.0, y el contador de manos en la descripción de la barra de BG3.
- **Pruebas**: nueva `update-notes.test.mjs`. Cada versión del CHANGELOG desde la 1.57.0 tiene su nota, y comprueba qué versiones salen al saltar de una versión a otra.

## 1.63.3 — Revisión contra la 1.59.1: la mano principal se queda

- **Comprobado que no se rompió nada de lo que ya funcionaba** (de la 1.59.1 a la 1.63.2):
  - Los 2.780 documentos de los compendios (armas, armaduras, munición, conjuros, equipo, materiales, paquetes, tablas, carpetas y manual) salen idénticos campo por campo, con sus actividades, efectos y propiedades.
  - Las 16 pruebas de la 1.59.1 pasan con el código nuevo, salvo las dos comprobaciones del aspecto de la barra vieja de BG3, que se rehízo a propósito.
  - Ninguna acción del HUD se perdió (había 39 y hay 41).
  - Del motor solo cambió el arreglo de daño de la 1.63.1.
- **Corregido (desde la 1.61): al cambiar un arma por otra se guardaba la principal.** Con espada y daga, equipar una espada larga guardaba la espada; hasta la 1.59.1 se quedaba la primera (la mano principal) y se cambiaba la segunda. Vuelve a ser así: a igual rango se guarda antes la mano secundaria.
- Comportamiento que cambia a propósito con las manos (comparado caso a caso, 1.024 combinaciones):
  - Equipar un escudo con dos armas en la mano ya no deja las tres equipadas: se guarda la secundaria.
  - Con espada y escudo, equipar otra arma de una mano cambia el arma y deja el escudo; antes se guardaba el escudo.
- **Pruebas**: `hands.test.mjs` comprueba que la mano principal se queda.

## 1.63.2 — Los nueve compendios vienen llenos y al día

- **Antes**: Materiales, Paquetes y Tablas no venían en el módulo (se creaban vacíos y se llenaban cuando entraba el DJ), y los otros seis traían una copia de la versión 1.4.0, con una parte de su contenido (Equipo: 8 objetos de 733; Munición: 14 de 402; Armas: 204 de 616). Funcionaba porque el módulo los rehace al entrar el DJ, pero hasta entonces se veían vacíos o anticuados.
- **Ahora** los nueve vienen con todo el contenido de esta versión, en castellano: Armas 616, Armaduras 134, Munición 402, Conjuros 43, Equipo 733, Materiales 295, Paquetes 557, Tablas 15 (1.851 resultados) y el Manual (31 páginas), con sus carpetas.
- **Nada cambia en el juego**: llevan la marca «<versión>:prebuilt-es», que nunca coincide con la que calcula el módulo, así que al entrar el DJ los rehace con la API de Foundry igual que siempre (y en el idioma del mundo). La copia incluida solo hace que no se vean vacíos ni anticuados hasta entonces.
- **Herramienta** `tools/build-packs.mjs` (`npm run build:packs`): genera los compendios desde el catálogo, sin dependencias. Escribe bases de LevelDB nuevas (MANIFEST y log, como las deja LevelDB antes de su primera compactación: al abrirlas, LevelDB las compacta él mismo), con los documentos incrustados aparte como los guarda Foundry («!items.effects!…», «!journal.pages!…», «!tables.results!…»). El formato se comprobó leyendo con el mismo código los compendios reales que generó Foundry (CRC incluidos), y lo generado se volvió a leer con un lector independiente.
- **Pruebas**: nueva `packs-prebuilt.test.mjs`. Comprueba que los nueve compendios del manifiesto existen y se leen, que llevan la marca de esta versión y que son idénticos a generarlos de nuevo (si alguien cambia el catálogo y no los regenera, falla).

## 1.63.1 — Revisión: errores del motor de daño y control de manos

- **Corregido: armas de Byeshk y de Metal estelar verde** (`engine/damage.mjs`, `onPreDamage`). Al tirar daño fallaban con «tTypeFimr is not defined», y se cortaba el resto del cálculo (runas, notas…). Ahora Byeshk cuenta como mágica contra infernales y celestiales, y el Metal estelar verde deja su nota, como dice su regla.
- **Corregido: armas de Materiales de los Reinos tras tirar el daño** (`onDamageRolled`). Había una copia del bloque de esos materiales pegada donde no tocaba, después de la tirada, que usaba variables de otra función. Con cualquiera de esos 21 materiales (Madera azul, Oricalco, Acero vítreo, Acero baatoriano…) salía un error en cada golpe, y lo que venía después no se hacía: por ejemplo, la runa vampírica no curaba. Se quita la copia; el bloque bueno, antes de la tirada, sigue sumando el +1 o el +3 y los daños extra como siempre.
- **Nuevo ajuste «Control de manos»** (mundo):
  - **Personajes jugadores** (por defecto): las fichas de monstruo traen todas sus armas equipadas, así que un hobgoblin ya no sale con «3/2» en rojo. El DJ ve un contador apagado («–») en los monstruos para fijarles las manos si quiere.
  - **Todos**: también cuenta las manos de los monstruos.
  - **Desactivado**: sin contador ni avisos, y equipar no guarda nada.
- Limpieza: un icono repetido en la tabla de acciones del HUD.
- **Pruebas**: `motr.test.mjs` cubre Byeshk y Metal estelar verde contra un infernal, y la runa vampírica en un arma de Madera azul; `hands.test.mjs` cubre el ajuste nuevo (monstruos, «todos», «desactivado» y el contador del DJ).

## 1.63.0 — Forja, Tienda, Generador de botín y Creador de tiendas, pulidos

- **Rarezas con color** (`scripts/apps/ui.mjs`, `rarityPill`): común gris, poco común verde, rara azul, muy rara morada y legendaria naranja, en la tienda, el botín y el escaparate del día.
- **Tienda**:
  - Los filtros van en una barra: buscador arriba y categoría, rareza y orden en una sola fila, sin etiquetas que ocupen sitio.
  - Cada artículo cabe en una línea: imagen, nombre, rareza, comparación con lo equipado, precio a la derecha, y cantidad, carrito y «Comprar» juntos.
  - Ya no hay botón del ojo: el nombre abre y cierra los detalles y lleva una flecha que lo indica.
  - Las existencias van como texto discreto, en ámbar cuando queda una.
  - La cabecera de la tienda pone el nombre arriba y los datos debajo.
  - Vender usa la misma barra y las mismas filas.
- **Generador de botín**:
  - «Generar botín» pasa a ser el botón ancho del final de la configuración, y dice «Generar otro botín» cuando ya hay uno.
  - Los filtros solo salen con más de 4 objetos y caben en una fila (categoría en botones, rareza y libro en desplegables), en lugar de 3 filas de botones.
  - En cada tarjeta, el precio va a la derecha del nombre (por la cantidad que hay), con la rareza de color y la leyenda recortada a 2 líneas (entera al abrir los detalles). La cantidad va con su «− n +» y las acciones como iconos.
  - «Añadir:» con un icono por tipo.
  - Las acciones finales van en un pie: enviar al chat, a quién se entrega, entregar y repartir.
  - Corregido el «+ +» doble en «+ Munición» y «+ Arma con Marca».
- **Creador de tiendas**:
  - Las capacidades salen como ficha de dos columnas, y la lista de materiales va plegada («64 materiales: Plata, Hierro frío… y 59 más»), en lugar de un párrafo con todos. Los arcanos ya no tienen «Mayor» en castellano fijo.
  - Acciones ordenadas: Guardar, Abrir tienda y Abrir para la mesa a la izquierda; volver a tirar el día, enviar al chat y duplicar como iconos; Eliminar aparte y en rojo.
- **Forja**: las pestañas van en una cuadrícula uniforme (8 pestañas, 2 filas de 4), en lugar de filas desiguales. Los campos que no tocan se ocultan siempre, aunque otro módulo cambie el estilo de los formularios.
- **Estilos**: nueva `styles/apps.css` para las ventanas, cargada después de `armas.css`.
- **Pruebas**: nueva `apps-polish.test.mjs`, que dibuja las cuatro ventanas y comprueba la barra de filtros, las filas sin ojo, las rarezas, el botón de generar, los filtros solo cuando hacen falta, el pie, los materiales plegados y Eliminar aparte.

## 1.62.0 — Manos, pulido

- **Garras y mordiscos no ocupan manos**: las armas naturales y las de asedio cuentan 0 manos (`handCost`). Antes un monstruo con garras, mordisco y coletazo salía con «conflicto de manos». La especie thri-kreen tiene cuatro brazos sola, aunque no tenga el rasgo «Brazos secundarios».
- **Ves qué se guarda antes de hacer clic** (`stowPlan`): en el arsenal, lo que obliga a guardar otra cosa lleva un borde ámbar y la marca ⇄ en la bandeja de BG3, y el botón «Cambiar» en el panel, con el texto «Equipar y guardar: Espada, Escudo». Lo que cabe sigue diciendo «Equipar». En los detalles del arma, el botón también lo dice («Cambiar (guarda Espada)»).
- **Contador de manos con marcas**: una por mano, doradas las ocupadas, vacías las libres y rojas las que pasan de la cuenta (hasta 6 manos; con más, solo el número). Al pasar el ratón dice qué llevas y cuánto ocupa cada cosa.
- **Diálogo de manos nuevo**: lo que lleva en las manos con lo que ocupa cada cosa, y botones para elegir Automático o de 1 a 6 (en lugar de un desplegable), con la regla explicada debajo.
- **Aviso al equipar desde la ficha**: si equipas algo fuera del HUD (la ficha de dnd5e, otro módulo) y ya no te caben las manos, sale un aviso con las manos ocupadas. No lo impide: el DJ manda.
- **Cambios en un solo paso**: al cambiar de arma, se guarda primero lo que sobra y luego se equipa lo nuevo, en la misma actualización.
- **Pruebas**: `hands.test.mjs` añade armas naturales y de asedio, thri-kreen, el plan de qué se guarda (sin tocar nada), la vista previa en la bandeja y en el panel, las marcas del contador y el aviso de la ficha.

## 1.61.0 — Manos: razas con más brazos y equipar sin quitar lo que cabe

- **Cada cosa ocupa sus manos** (`handCost`): un arma a dos manos 2, un arma de una mano o un escudo 1, lo que va ajustado al cuerpo (`aaWorn`) ninguna.
- **Cada personaje tiene sus manos** (`handsOf`): 2 normalmente; 4 solas si en su ficha hay un rasgo o raza de brazos de más («Brazos secundarios», «Secondary Arms», «Four Arms», «cuatro brazos»…), como los thri-kreen. El DJ o el jugador pueden fijar el número a mano (1–6, o volver a automático) con un clic en el contador de manos.
- **Equipar ya no quita de más** (`toggleEquipItem`): si lo nuevo cabe en las manos libres, no se guarda nada; si no, se guarda solo lo justo para hacer sitio, por este orden: lo de dos manos, luego lo de su misma clase (escudo por escudo, arma por arma) y lo favorito lo último. Con cuatro brazos puedes llevar espada, escudo y un arma a dos manos a la vez.
- **Contador de manos en el HUD**: en el riel de la barra de BG3, bajo la CA, y en la cabecera del panel («3/4»). Se pone en rojo si llevas más de lo que te cabe, y el aviso de «conflicto de dos manos» pasa a contar manos de verdad (un arma a dos manos con un escudo ya no es conflicto si tienes cuatro brazos).
- **Versátil a dos manos**: si no te queda una mano libre, ese modo de ataque sale apagado y dice por qué (se puede usar igual, por si el DJ lo permite).
- **Pruebas**: nueva `hands.test.mjs` (coste de manos, rasgos, fijar a mano, qué se guarda al equipar con 2 y con 4 manos, favoritas, conflicto, contador en barra y panel, versátil sin mano libre).

## 1.60.0 — Barra de armas para BG3 Inspired HUD, rehecha

- **Encaja con BG3** (`bg3BarHTML`, `styles/hud.css`): la barra que sale con el botón «Armas» de la columna de BG3 mide lo mismo que su barra central (3 filas de casillas, sin franjas encima que la estiren) y usa sus variables de tema (`--bg3-hotbar-cell-size`, `--bg3-grid-gap`, `--bg3-cell-*`, `--bg3-border-color`, `--bg3-background-color`…), así que sigue el tema y el tamaño de casilla que tengas en BG3. Casillas pegadas como las suyas, separadores como sus barras de arrastre y el resto vacío hasta llenar el ancho (sin columnas a medias).
- **Un bloque por arma, sin textos cortados**: el ataque con la imagen del arma, el bonificador arriba a la izquierda y la munición o la carga arriba a la derecha (con el triángulo de los contadores de BG3; en rojo si está a 0); las acciones con su propio icono en lugar de repetir la imagen del arma (dorado acción, verde adicional, morado reacción; los usos arriba a la derecha); la munición elegida con su imagen y cantidad; limpiar veneno o aceite y arreglar un arma encasquillada, como casillas cuando hacen falta. Ya no hay nombres de 5 letras dentro de las casillas: todo va en el texto al pasar el ratón, que ahora junta propiedades, estados, fiabilidad, calidad, marca y mejoras.
- **Avisos en la propia casilla**: borde ámbar con fiabilidad baja o mantenimiento pendiente, rojo sin carga o encasquillada (y latiendo si es urgente), verde con aceite o recubrimiento; marca abajo a la derecha si el arma tiene mejoras.
- **Sin casilla «Detalles»**: clic derecho en cualquier casilla del arma abre sus detalles (mejoras, carga, fiabilidad, recargar, mantener, renombrar, guardar y la ficha).
- **Riel izquierdo**: la CA (con la guardia) y, como iconos, el conflicto de dos manos, la intoxicación y las adicciones (con su número; un clic para recuperarse) y Represalia; luego Forja, Arsenal, Aceites, Tienda, Botín y Manual. Ya no repite el botón «Volver», que está en la columna de BG3 (y Esc).
- **Arsenal en bandeja**: las armas sin equipar salen en una bandeja flotante encima de la barra, como los contenedores de BG3 (clic para equipar, clic derecho para la ficha), sin cambiar su altura. Se abre sola si no llevas nada equipado.
- **Panel propio** (sin BG3): cabecera con las herramientas de siempre y un botón «⋯» para Manual, Compacto, Tamaño y Fijar posición; en cada arma, el nombre con el ataque y el daño en la misma línea, los botones de favorita, renombrar y guardar al pasar el ratón y las propiedades con su nombre.
- **Estilos ordenados**: todo el CSS del HUD pasa de `armas.css` a `styles/hud.css` (sin cambiar nada al moverlo, comprobado píxel a píxel) y se quitan las 69 reglas de la barra antigua, que se pisaban entre sí.
- **Pruebas**: `forge-hud.test.mjs` comprueba la barra nueva (un bloque por arma, sin franja ni nombres en las casillas, acciones con su icono, sin «Volver» repetido).

## 1.59.1 — Compendios que no se pisan con otros módulos

- **«Error al sincronizar compendios: armas»** (`scripts/packs.mjs`, `scripts/pack-lock.mjs` nuevo): al cargar, varios módulos (este, Heridas Graves, Expedición por Chult) ponen al día sus compendios a la vez, y para abrirlos y cerrarlos cada uno reescribe entero el mismo ajuste del mundo (`core.compendiumConfiguration`). Una escritura pisaba otra y el compendio «Armas» volvía a quedar bloqueado a mitad del trabajo («You may not delete documents in the locked compendium»), así que se quedaba sin poner al día. Ahora las escrituras van en una cola común (que otros módulos pueden compartir) y, si aun así otro módulo lo vuelve a bloquear, se abre otra vez y se reintenta (hasta 4 veces); al terminar queda bloqueado como estaba. También pasa por la cola la colocación de los compendios en su carpeta.
- **Midi-QOL: «Cannot read properties of undefined (reading 'system')» en `getWeaponBaseTypes`**: Midi pide cada arma base de dnd5e y falla si alguna no está en su compendio, lo que pasaba con «Armas» sin poner al día. Con el compendio al día desaparece; además, tras ponerlo al día se quitan de la lista de armas base las que aún falten, para que nada vuelva a tropezar con ellas.
- **Pruebas**: `tests/packs-sync.test.mjs` reproduce la escritura pisada y el reintento (16 suites en total).

## 1.59.0 — Alijos de Chult con hallazgos del arsenal

- **Expedición por Chult (`scripts/chult-caches.mjs`, nuevo)**: con Expedición por Chult 1.8.1 o posterior, al abrir un alijo —de «Explorar» en el campamento o del encuentro «Alijo abandonado» del día— Armas Ampliadas puede añadir hallazgos de su arsenal. Expedición avisa con `expedicion-chult.cacheOpened` y el DJ recibe una tarjeta sólo para él con 1 hallazgo (2 con la picadora de carne) y tres botones: **Entregar a …** (a quien se quedó el alijo; deja una línea pública en el chat), **Abrir en el Generador** (para volver a tirar o repartir) y **Descartar**. Cada tarjeta se resuelve una vez; si la entrega falla, vuelve a abrirse.
- **Qué sale**: arma 45 %, consumible 25 % (munición, aceites, venenos, pociones), material 20 % (maderas, ámbar, obsidiana, escamas de dinosaurio) y armadura ligera o escudo 10 %. Nunca pólvora ni armadura media o pesada. Las armas siempre son especiales: con la probabilidad de Marca del grado llevan Marcas con historia de Chult; si no, un material especial. La rareza sigue el nivel medio del grupo (grados 1–4, 5–10, 11–16, 17+) y sube un escalón con 18–20 en la tirada del alijo. Cada objeto recuerda dónde se halló (terreno y día) en su descripción.
- **Ajustes**: «Alijos de Chult: hallazgos del arsenal» (activado) y «probabilidad (%)» (50 %).
- **Generador de botín (`scripts/loot.mjs`, `scripts/data/fr-lore.mjs`)**: nueva temática **Chult (selva)** con las mismas reglas, e historias de Chult para las Marcas (Puerto Nyanzaru, Mezro, Omu, Kir Sabal, Orolunga, Fuerte Beluarian, Campamento Venganza, Dedo de Fuego). `lootThemeMatches` y `buildLootEntry` pasan a exportarse.
- **Pruebas**: `tests/chult-caches.test.mjs` (15 suites en total).

## 1.58.0 — Encargos a PNJ, tienda clara, Forja con memoria y botín repartible

- **Encargos a PNJ (`scripts/commissions.mjs`, nuevo)**: un mercader con Forja permitida tiene ahora un **Trabajo**: *Encargo con plazo* (por defecto) o *Al momento*. Con plazo, la mejora, encantamiento, arcano, Nybor, piedra rúnica o material se cobra al momento y el objeto **se queda en el taller**: sale de la ficha y vuelve, ya mejorado y sin equipar, cuando el calendario del mundo (`game.time.worldTime`) llega a la fecha. Plazos: los de la regla de la mejora (p. ej. «10d», o 1 día por rango), los días de la tabla en Nybor y arcanos, y 1 día por cada 100 po en el resto (1–30 días). El encargo vive en una bandera del propio personaje, así que el jugador que encarga en la tienda abierta para todos sólo escribe en su ficha. Si el tiempo avanza sin DJ conectado, al entrar el DJ se entrega lo vencido; si el PNJ se borró, se entrega igual con el nombre guardado; un objeto que estaba en un contenedor que ya no existe vuelve suelto.
- **Control del DJ**: *Entregar ya* y *Cancelar y devolver* (objeto original y oro pagado; los materiales consumidos no se reembolsan y la tarjeta lo indica) en la tarjeta del chat (sólo la ve el DJ), en la Forja de ese PNJ y en el nuevo panel **Encargos pendientes** del Creador de mercaderes. La vista previa de la Forja avisa del plazo antes de confirmar y la cabecera del PNJ muestra su modo de trabajo.
- **Tienda (`scripts/merchants.mjs`, `scripts/apps/forge-app.mjs`)**: cada fila resume el objeto (dado y tipo de daño o CA, peso…) en vez de repetir la rareza, y compara con lo que el personaje lleva equipado: pastilla verde o roja con **±CA** (armadura con armadura, escudo con escudo; la CA suma la Destreza del personaje dentro del tope de cada armadura) o **Daño medio ±n** (con la mejor arma equipada del mismo alcance). El carrito es una **barra fija al pie** con unidades, total, lo que queda (o lo que falta) y **Pagar**, y se despliega para ajustar cantidades. Se acabó el desborde horizontal en ventanas estrechas (los `fieldset` tenían ancho mínimo de contenido) y el doble scroll de la lista; las filas se recolocan si no caben.
- **Forja**: recuerda entre sesiones la última pestaña y el último objeto de cada pestaña (ajuste de cliente oculto `forgeMemory`); las pestañas sin nada que trabajar salen atenuadas con un aviso.
- **Generador de botín (`scripts/loot.mjs`, `scripts/apps/loot-app.mjs`)**: plantillas y **Generar botín** arriba; cantidades, casillas, multiplicador de monedas y Marcas en **Más opciones**. Recuerda la configuración (ajuste de cliente oculto `lootConfig`, salvo el nombre del encuentro). Nuevo **reparto**: en cada objeto eliges *Para…* qué personaje del grupo se lo lleva y **Repartir (n)** lo entrega, lo quita del botín y deja una tarjeta en el chat; lo no asignado se queda. `partyMembers()` (personajes con jugador; si no hay, todos) lo usan también el reparto de monedas.
- **Temas claro y oscuro**: los colores nuevos y el precio de la tienda (antes ilegible en tema claro) salen de variables `--aa-*` definidas por `.theme-light` / `.theme-dark`; la pastilla de Marca se lee en los dos temas.
- **Pruebas**: `tests/commissions.test.mjs`, `tests/commissions-ui.test.mjs` y `tests/shop-forge-loot.test.mjs` (14 suites en total).

## 1.57.1 — Correcciones: runas duplicadas, modos de ataque, chat y Iluminador

- **Compendio Materiales (`scripts/data/gear.mjs`)**: las 25 *Runas de Arcanis* de FiMR entraban dos veces con el mismo id (desde `RUNESTONES` y desde `FIMR_RUNES_LOOT`). El compendio nunca cuadraba con lo esperado y se borraba y recreaba entero cada vez que entraba el DJ; ahora cada runa entra una vez.
- **Modos de ataque en la tarjeta de dnd5e (`scripts/registry.mjs`, `scripts/main.mjs`)**: la tarjeta de ataque nombra el modo con `DND5E.ATTACK.Mode.<Modo>` y con los del módulo salía la clave en crudo («DND5E.ATTACK.Mode.AaMomentum»). Al cargar los idiomas se añaden los 11 nombres («Con impulso», «Montado», «Bajo el agua»…), sin pisar una traducción que ya exista. Faltaba además el nombre del modo «Con daño versátil» en los dos idiomas.
- **Chat (`scripts/engine/intoxication.mjs`)**: fuera el aviso antiguo `renderChatMessage` (obsoleto desde v13, desaparece en v15), que además llenaba la consola de advertencias; queda `renderChatMessageHTML`.
- **Iluminador (`scripts/apps/hud.mjs`)**: al encenderlo guarda en el token la luz que tenía (antorcha, farol…) y al apagarlo se la devuelve; antes la dejaba a cero.
- **Nombres repetidos entre libros**: *Pértiga atrapahombres* / *Catchpole* (FiMR, antes «Atrapahombres» como el de Asinine), *Balista portátil* (Archer's Armory), *Fusil de andanada Nock* (Arcane Artillery), *Escudo muralla* (Armorer's Handbook, antes «Escudo torre» como el de Expanded), *Flechas y Virotes de cuchilla* (antes «dentados» como los del mercader), *Munición y Virote de voladura* y *de perforación* (munición encantada, antes iguales que los virotes de Monster Hunter) y *Aceite termorresistente* (Locked & Loaded, antes «Aceite ignífugo»). Los ids no cambian: los objetos ya puestos en las fichas siguen funcionando.
- **Pruebas (`tests/fixes-1-57-1.test.mjs`)**: ids únicos en todos los compendios y nombres únicos por compendio en español e inglés, nombres de los modos de ataque, ningún `renderChatMessage` y la luz del Iluminador (11 suites en total).

## 1.57.0 — Integración completa de Alcohol & Drugs

- **Alcohol & Drugs (`scripts/data/alcohol-drugs.mjs`, `scripts/data/gear.mjs`, `scripts/data/icons.mjs`, `scripts/build.mjs`)**:
  - **84 nuevos consumibles en el compendio de Equipo y 1 tabla aleatoria (`tablas: 15`)**: 50 bebidas alcohólicas de taberna (cervezas, sidras, vinos, champanes y licores), 9 alcoholes mágicos (*Hanseath Rock Stout*, *Glitter Mead*, *Ambrosía*, *La sangre es victoria*, *Vino feérico*, *Futureen*, *Champán Hielo Ocho*, *Tormenta quieta*, *Vino de la eternidad*) y 25 drogas naturales y maravillosas (*Absenta*, *Ayahuasca*, *Luhix*, *Brandy terrano*, *Raíz de mandrágora*, *Tabaco*, etc.), con actividades de salvación/daño/curación, `ActiveEffect`s de beneficio/penalización y la tabla aleatoria `ad-tavern-drinks`.
- **Motor de Intoxicación y Adicción (`scripts/engine/intoxication.mjs`, `scripts/main.mjs`)**:
  - Seguimiento automático de niveles de intoxicación (0–10) con `ActiveEffect` acumulativo (pérdida de competencia en habilidades, `-5` pies de velocidad, desventajas en características/salvaciones, reducción de PG máximos y pérdida de competencia en ataques/conjuros), recuperación en descansos cortos y largos, soporte de ventaja/inmunidad por resistencia o inmunidad al veneno, registro de adicciones y tarjetas interactivas en chat.
- **Tabernas, Alquimistas, Botín, Manual y Pruebas (`scripts/merchants.mjs`, `scripts/apps/merchant-app.mjs`, `scripts/apps/loot-app.mjs`, `scripts/manual.mjs`, `tests/alcohol-drugs.test.mjs`)**:
  - Nueva especialidad de mercader *Taberna* (`tavern`, preset `tavernShop`) con bebidas alcohólicas, soporte de drogas en *Alquimistas*, filtro `AyD` / `A&D` en el Generador de Botín, capítulo completo de *Alcohol & Drugs* en el Manual y nueva suite unitaria dedicada `tests/alcohol-drugs.test.mjs` (9 suites en total).

## 1.56.0 — Integración completa de Materials of the Realms, mejoras de La Forja y pulido general

- **Materials of the Realms (`scripts/data/motr.mjs`, `scripts/data/properties.mjs`, `scripts/data/gear.mjs`, `scripts/build.mjs`)**:
  - **52 materiales especiales** integrados en La Forja (metales, maderas, cueros/pieles y tejidos/cristales de los Reinos y Planos: *Abyssal Bloodiron*, *Adamantine*, *Aurorum*, *Baatorian Green Steel*, *Bluewood*, *Byeshk*, *Darkleaf*, *Dlarun*, *Duskwood*, *Fever Iron*, *Flametouched Iron*, *Gehennan Morghuth-Iron*, *Githsilver*, *Green Starmetal*, *Hizagkuur*, *Kheferu*, *Mithral*, *Mournlode*, *Pandemonic Silver*, *Serren*, *Shadowsilk*, *Solanian Truesteel*, *Sussur*, *Thinaun*, *Ysgardian Heartwire*, *Zardazik* y más), con sus costes por arma/armadura/escudo/munición y propiedades automáticas.
  - **112 objetos nuevos en el compendio de Equipo y 2 tablas aleatorias (`tablas: 14`)**: 29 venenos (incluidos venenos inhalados en área de 5 pies y estados automáticos), 46 gemas y piedras preciosas (26 de ellas con actividades nativas y buffs como *Piedra azul*, *Piedra verde*, *Irtios*, *Boakhar*, *Euclasa* y *Variscita*), 16/16 objetos alquímicos (*Flashpellet*, *Stonefire*, *Espuma aislante*, *Agarre firme*, *Aguanegra*, *Fuego de embalsamar*, etc. con actividades, áreas y `ActiveEffect`s de duración real) y 21 lingotes/núcleos para forja, además de las tablas `motr-materials` y `motr-alchemy-poisons`.
- **Automatización en La Forja y Motor de Combate (`scripts/materials.mjs`, `scripts/engine/attack.mjs`, `scripts/engine/damage.mjs`, `scripts/engine/ac.mjs`)**:
  - Aplicados automáticamente escalados de peso, eliminación de desventaja en Sigilo, reducción de requisitos de Fuerza, destreza máxima `+1` (*Darkleaf*), canalizador arcano/mágico (`foc`/`mgc`), bonificadores `+1` a CA, resistencias y reducciones de daño (`ac5e` / `midi-qol.DR.all`) y actividades nativas (*Dlarun*, *Fever Iron*, *Mournlode*, *Zardazik*) con limpieza completa al retirar el material.
  - Automatizados en combate bonificadores `+1`/`+3`/`-1` al ataque y daño, críticos en `19–20` (*Abyssal Bloodiron*, *Green Starmetal*, *Kheferu* vs elementales), `+1/dado` necrótico (*Baatorian Green Steel*), `+3d10` psíquico (*Githsilver*), conversión a veneno (*Gehennan Morghuth-Iron*), superación de resistencias de infernales/celestiales (*Byeshk*), ventaja vs etéreos/no muertos (*Serren*) CA `floor(prof/2)` (*Chitin*) en `syncGuard`, actividad *Recomponer piezas* (*Aurorum*), ventaja al nadar (*Soarwood*), protección anti-escudriñamiento (*Urdukar*), repetición de 1s en curación de conjuros (*Frystalline*) y avisos de durabilidad/críticos (*Densewood*, *Bronzewood*, *Pearlsteel*), logrando 52/52 materiales automatizados (`0` de solo nota).
- **Botín, Mercaderes y Manual (`scripts/loot.mjs`, `scripts/merchants.mjs`, `scripts/manual.mjs`)**:
  - Integrados los 52 materiales en `MATERIAL_RARITY`, `MATERIAL_PROP`, `SETTLEMENT_TIERS` y `imbueRandomMaterial`, con soporte temático.
  - Nuevo capítulo dedicado a *Materials of the Realms* en el Manual (52 materiales, 21 lingotes/núcleos, 29 venenos con enrichers `dnd5e`, 46 gemas, 16 objetos alquímicos y Apéndice A de localizaciones), más actualización de índices y contadores (`14 tablas`).
- **Mejoras de UX en La Forja, Mercaderes, Generador de Botín y Actualizador (`scripts/apps/forge-app.mjs`, `scripts/apps/merchant-app.mjs`, `scripts/apps/loot-app.mjs`, `scripts/apps/update-app.mjs`)**:
  - **La Forja**: persistencia de última pestaña (`_lastTab`), filtro por rareza en tienda (`shopRarity`), venta múltiple por lotes, selección rápida (`selectAllSell`), reinicio de filtros, accesos rápidos de GM cuando no hay actor seleccionado, filtros de materiales por tipo/efecto (`mCat`, `mEff`) y casilla opcional para consumir lingote del inventario (`mUseIngot`).
  - **Mercaderes**: nueva especialidad *Joyero / Gemólogo* (`jeweler`, preset `jewelerShop`) con las 46 gemas de MotR, soporte de alquimia MotR en `alchemist` y editor colapsable de stock diario (incrementar/decrementar, eliminar, buscador en catálogo, añadir objeto específico y vaciar stock).
  - **Generador de Botín**: selector de escala de encuentro (`1`–`4`), afinidad temática (`LOOT_THEMES`), filtro por suplemento (`MotR`, `L&L`, `FiMR`, `Nybor`, `Otros`), buscador de catálogo para añadir entradas concretas y reinicio de filtros.
  - **Actualizador y Pulido de Iconos (`scripts/data/icons.mjs`, `lang/es.json`, `lang/en.json`)**: desactivado el botón de actualizar sin selección, mapeados 78 iconos que faltaban (*azurite-ingot*, 20 bombas Ghesh, 57 kits) y los 112 nuevos objetos de *Materials of the Realms*, alcanzando `4.364` claves i18n con paridad 100% ES/EN, más la nueva suite unitaria dedicada `tests/motr.test.mjs` (8 suites en total).

## 1.55.0 — Integración completa de Locked & Loaded (Armas de Fuego, Marcas, Mods y Aceites)

- **Armas de fuego, equipo y Apéndice A (`scripts/data/locked-loaded.mjs`, `scripts/build.mjs`)**: Añadidas las 26 armas de fuego simples y marciales (*Heavy*, *Long*, *Scatter*, *Small*), munición (`ll-firearm-ammo`), equipo y herramientas (*Bandolier*, *Gun Oil*, *Gunsmith's Kit*, *Gunner's Pack*) y los 5 objetos mágicos del Apéndice A (*Duergar Gunner Hat*, *Efficient Bandolier*, *Holster of Holding*, *Pocket Dragon*, *Scabbard of Holding*).
- **Fiabilidad, Recarga y Mantenimiento (`scripts/engine/guns.mjs`, `scripts/apps/hud.mjs`)**: Automatizado el contador numérico de `Reload (N)`, el dado de `Reliability` (baja al recargar, impone desventaja y fallo a larga distancia con 2 o menos, bloquea recarga en 1) y la actividad *Mantener arma* con *Aceite de mantenimiento*.
- **11 Marcas de Fabricante (`scripts/upgrades.mjs`, `scripts/apps/forge-app.mjs`)**: Selector de Marca de Fabricante en La Forja para armas de fuego (*Awe & Sons*, *Big Brain Inc.*, *Bunker Breaker*, *Harrion Arms*, *Hummingbird*, *Hunter-Killer*, *The Progress Company*, *The Shooter's Stock*, *Vortex*, *Whisper* y *The Young Junker*).
- **26 Mods en 5 ranuras y 21 Aceites de arma de fuego (`scripts/upgrades.mjs`, `scripts/engine/oils.mjs`, `scripts/engine/attack.mjs`, `scripts/engine/damage.mjs`)**: Mods exclusivos por ranura (*Barrel*, *Frame*, *Gear*, *Receiver*, *Sight*), aceites de 24 h con soporte doble vía *Depósito de aceite* (*Oil Tank*), nuevo capítulo en el Manual (`scripts/manual.mjs`) y suite `tests/locked-loaded.test.mjs`.
## 1.54.1 — Renovación profesional del Manual del módulo

- **Diseño y tipografía del Manual (`styles/armas.css`, `scripts/manual.mjs`)**: Añadidas cabeceras fijas (`sticky`) en tablas, resaltado al pasar el cursor, kicker editorial en la portada y reemplazo de iconos Pro por iconos FontAwesome 6 Free válidos en todas las páginas.
- **Contenido actualizado (`scripts/manual.mjs`)**: Incorporados los 4 materiales de Arcanis (*Fervidita*, *Acero vítreo*, *Acero sarishano* y *Acero sarishano templado*) en la tabla de La Forja, contadores dinámicos para *Forged in Magic: Reforged*, resumen de automatizaciones v1.54 y tabla completa de las 25 *Runas de Arcanis*.
## 1.54.0 — Automatización integral de objetos, fetiches, armaduras y munición de FiMR

- **Armaduras y escudos FiMR (`scripts/build.mjs`, `scripts/data/fimr-weapons.mjs`)**: Añadido soporte nativo para velocidad de nado (`swim`) y actividades de armadura (`armorAct`), automatizando *Armadura de esquirlas de hielo* (resistencia al frío), *Escamas de Yarris* (velocidad de nado 30 pies), *Cazador de sombras* (resistencia necrótica y aura radiante `4d6` CD 16 Carisma) y *Escudo del Defensor* (`+2` CA).
- **Munición de asedio FiMR (`scripts/data/fimr-weapons.mjs`)**: Añadidas actividades reales de área, salvación, condición y daño a las 10 municiones de asedio (incluyendo *Enredar* CD 13, *Telaraña* CD 14, *Nube apestosa* CD 15, *Bola de fuego* `8d6` CD 15, *Muro de fuego* `5d8` CD 16, *Nube aniquiladora* `5d8` CD 16 y *Nube incendiaria* `10d8` CD 17).
- **Anillos y fetiches FiMR (`scripts/build.mjs`, `scripts/data/fimr-gear.mjs`)**: Añadido soporte genérico de efectos pasivos (`passiveEffects`) en `buildGear()` para *Anillo de lucidez menor/mayor* (inmunidad a `charmed`/`stunned`), fetiches animales (*caballo*, *hiena*, *mono*, *búho*, *pantera*, *rinoceronte*, *lobo*) y fetiches monstruosos (*lobo invernal* resistencia al frío; *basilisco*, *behir* `9d6` rayo y *remorhaz* `3d6` fuego con actividades).
- **Motor de combate y tiradas (`scripts/engine/damage.mjs`, `scripts/engine/attack.mjs`)**: Añadido `+2d6` radiante automático de *Beso de Beltine* contra muertos vivientes, más recordatorios contextuales en críticos, salvaciones y habilidades para *La Hoja de Natüs*, *Rompetierras*, *Brazalete de cola*, *Atavío de los forestales* y *Armadura de esquirlas de hielo*.
## 1.53.0 — Traducción y pulido integral de FiMR al 100% en español

- **Cobertura 100% en español para FiMR (`lang/es.json`, `lang/en.json`)**: Traducidas al español y limpiadas las 327 descripciones restantes de *Forged in Magic: Reforged* (89 `ItemDesc` de armas, armaduras, escudos y munición + 238 `Gear` de equipo, pociones, fetiches, anillos, varas, bastones, varitas, artefactos y objetos maravillosos), eliminando cualquier resto de créditos, tablas o texto en inglés.
- **Bala zumbadora (`scripts/data/fimr-weapons.mjs`)**: Añadido el daño adicional de `2d6` de trueno (`thunder`) en `fimr-humming-shot`.
## 1.52.1 — Pulido de ítems FiMR (descripciones limpias y resistencia de Loriga del Sol Negro)

- **Descripciones FiMR (`lang/es.json`, `lang/en.json`)**: Limpiadas más de 130 entradas de *Forged in Magic: Reforged* que conservaban placeholders (`Objeto raro.`, `Objeto común.`), restos de tablas de botín d100 o marcadores `=== PAGE`, incluidas las 10 municiones de asedio (con su conjuro exacto), armaduras, armas legendarias, objetos alquímicos y maravillosos.
- **Armaduras con resistencia (`scripts/build.mjs`, `scripts/data/fimr-weapons.mjs`)**: Añadido soporte `entry.resist` en `buildArmor()` y resistencia nativa al daño de fuego (`fire`) en `fimr-lorica-black-sun`.
## 1.52.0 — Sincronización automática de Marcas de Arma y Botín FiMR completo

- **Marcas de Arma (`scripts/brands.mjs`, `scripts/engine/damage.mjs`)**:
  - Añadida sincronización automática `syncAllBrandEffects()` en `Hooks.once("ready")` para hornear las `damage.parts` de armas con Marcas de Arma que ya estuvieran en fichas de personaje antes de `v1.51.1` y actualizar sus `ActiveEffect` según el nivel actual.
  - Blindado `onBuildDamage` frente a la reconstrucción de `config.parts` en `Midi-QOL` mediante `_aaBrandTokens`, asegurando que `magicalPlus1` nunca se pierda.
- **Generador de Botín (`scripts/loot.mjs`)**:
  - Integrados los objetos maravillosos y consumibles de *Forged in Magic: Reforged* en `equipmentPool("wondrous")` y `consumablesPool()`.
  - Añadidos los 4 materiales FiMR (`fervidite`, `glassSteel`, `sarishanSteel`, `temperedSarishan`) a `MATERIAL_RARITY` y `MATERIAL_PROP` (con sus ajustes de peso/sigilo/canalizador).
  - `imbueWeaponWithBrands()` ahora hornea directamente las `damage.parts` de las marcas en las actividades del arma generada.
- **Pruebas (`tests/fimr.test.mjs`)**: Añadidas pruebas para pools FiMR en `loot.mjs` y recuperación de `magicalPlus1` en `onBuildDamage`.
## 1.51.2 — Corrección de esquema en Munición de asedio (dnd5e 6.1.1)

- **Munición de asedio (`scripts/data/fimr-weapons.mjs`, `scripts/build.mjs`)**: Añadido `quantity: 1` a las 10 entradas de munición de asedio (y sus 10 variantes de virote) y blindado `buildAmmo()` / `unitPrice()` para garantizar `system.weight.value`, `system.price.value` y `system.quantity` numéricos finitos en Foundry v14 / `dnd5e 6.1.1`, eliminando los 20 `DataModelValidationError` al sincronizar `armas-ampliadas.municion`.
- **Enrichers del Manual (`scripts/manual.mjs`)**: Corregidos `[[/check acr/ath]]` y `&Reference[slt]`.
- **Pruebas (`tests/fimr.test.mjs`)**: Añadida verificación automática de esquema numérico de peso, precio y cantidad para los 1.901 objetos de `CATALOG` y `GEAR`.
## 1.51.1 — Marcas de Arma en Midi-QOL y corrección de icono 404
- **Marcas de Arma (`scripts/brands.mjs`, `scripts/engine/damage.mjs`)**:
  - Horneado automático de dados extra de Marcas activas (*Golpe elemental*, *Dardo de fuerza*, *Herida mental*, *Golpe drenante*, *Potencia de daño*) en las actividades de ataque según el nivel del portador (al equipar/recibir botín o subir de nivel), compatible con **Midi-QOL**, **AC5e** y `dnd5e 6.1.1`.
  - Respaldo en `onBuildDamage` para que `+1` (*Mágica +1*), *Pavorosa* y *Golpe etéreo* se apliquen siempre en Midi-QOL sin duplicarse.
- **Iconos (`scripts/build.mjs`, `scripts/data/ghesh.mjs`, `scripts/data/enchanted-ammo.mjs`, `scripts/migrate.mjs`)**:
  - Sustituido el icono inexistente `fog-envelope-smoke-blue.webp` (404) por `wind-weather-snow-gusts.webp` con migración automática.

## 1.51.0 — Forged in Magic: REFORGED (Arcanis 5E)
- **Nuevo suplemento integrado (`fimr-properties.mjs`, `fimr-weapons.mjs`, `fimr-gear.mjs`, `fimr-spells.mjs`)**:
  - **6 cualidades nuevas de arma**: *Emboscada* (`aaAmbush`), *Empuñadura de cesta* (`aaBasketHilt`, golpe desarmado `1d4 + FUE`), *Uso cuerpo a cuerpo* (`aaMeleeUse`), *Penetrante* (`aaPenetrating`, ventaja vs armadura a ≤ 15 pies), *Daño versátil* (`aaVersatileDamage`, modo alternativo de daño) y *Vestida* (`aaWorn`).
  - **4 materiales especiales de Arcanis** (en La Forja, lingotes y mercaderes): *Fervidita* (arma adamantina + plata; armadura sin desventaja de Sigilo ni requisito de FUE), *Acero vítreo* (mitad de peso, foco arcano +1 Concentración), *Acero de Sarish* (arma mágica vs infernales; armadura −1 daño de infernales; escudo suma su CA a salvaciones vs infernales) y *Acero de Sarish templado* (+1d6 radiante vs infernales, +1d10 con Castigo).
  - **Catálogo completo**: 12 armas base, 3 armaduras base (incluyendo *Armadura de escamas ss'ressen* con +1 CA si tienes Armadura natural), 14 municiones (con 10 tipos de asedio), 21 armaduras y 7 escudos mágicos, 73 armas mágicas, 12 artefactos, 29 fetiches, 30 anillos, 24 varas/bastones/varitas, ~130 objetos maravillosos, 10 objetos alquímicos, 28 elixires/aceites/pociones, 21 conjuros y 25 Runas de Arcanis.
  - **Tablas aleatorias y Manual**: Añadidas *Runas de Arcanis* (`fimr-runes`) y *Tesoros de Arcanis* (`fimr-treasures`), además de sección dedicada en el Manual y suite de pruebas `tests/fimr.test.mjs`.

## 1.50.3 — Acabado visual profesional en HUD y barra BG3
- **HUD y Barra BG3 (`apps/hud.mjs`, `styles/armas.css`)**:
  - Mostrado el dado de daño (incluido el dado de *Impulso* o *Versátil*) en la esquina superior derecha de las casillas BG3 cuerpo a cuerpo.
  - Diferenciación cromática de **Acción adicional** (verde esmeralda) y **Reacción** (violeta) en botones e insignias del HUD y la barra BG3.
  - Resaltado lateral sutil en armas con mejoras temporales activas (`is-buffed`) y relleno de 42 casillas (14×3) en la rejilla BG3.

## 1.50.2 — Anchura completa, columna lateral 2×N y espaciado en barra BG3
- **Barra BG3 (`apps/hud.mjs`, `styles/armas.css`)**:
  - Guardada la anchura original de `.bg3-hud-region-center` (`aaOrigWidth`) antes de ocultar la rejilla de BG3, evitando que el panel se encoja.
  - Convertido `.aa-bg3-rail` en una cuadrícula ordenada de 2 columnas (`28×28 px`) para eliminar solapamientos sobre las primeras casillas de armas.
  - Eliminado el recorte inferior de la 3.ª fila y ajustado el tamaño de icono en `.bg3-restturn-container` cuando hay 3 botones (*Short Rest*, *Long Rest* y *Armas/BG3*).

## 1.50.1 — Rejilla 3×N estilo BG3, tooltips y corrección de armas a dos manos
- **Estilo BG3 real (`apps/hud.mjs`, `styles/armas.css`)**:
  - Rejilla de 3 filas (`grid-template-rows: repeat(3, var(--bg3-hotbar-cell-size))`) con casillas vacías empotradas (`.aa-bg3-slot-empty`), separadores de altura completa (`.aa-bg3-sep`) y variables exactas de `bg3-hud-core`.
- **Correcciones (`apps/hud.mjs`, `engine/damage.mjs`)**:
  - Corregido el tooltip de casillas BG3 para usar `propLabel(p.key)` en propiedades del sistema (`hvy`, `mgc`, `two`, `ver`) en lugar de `AA.Prop.*`.
  - Filtrados `oneHanded` y `offhand` en armas con propiedad `two` (como el Mazo / Maul), y bloqueado el escalado versátil `1d12 → 1d20` cuando el arma es `two`.

## 1.50.0 — Botón nativo en .bg3-restturn-container e intercambio de rejilla central
- **Integración nativa con `bg3-hud-core` (`apps/hud.mjs`, `styles/armas.css`)**:
  - El botón **Armas / BG3** se inyecta directamente dentro de `.bg3-restturn-container` (junto a *Short Rest* y *Long Rest*, usando `rest-turn-button` y sus variables CSS), evitando cualquier colisión con el chat de Foundry.
  - Al activarlo, intercambia únicamente `.bg3-hud-region-center` por la rejilla estilo BG3 de **Armas Ampliadas** (usando `--bg3-hotbar-cell-size` y variables de color de `bg3-hud-core`), conservando el retrato, sets de armas y botones de descanso reales de BG3.

## 1.49.1 — Pulido de munición rápida y selectores del HUD
- **HUD y Barra BG3 (`apps/hud.mjs`, `tests/forge-hud.test.mjs`)**:
  - `attackWith` reenvía ahora la munición seleccionada (`last.<activityId>.ammunition`) directamente a `act.use(...)` para garantizar su uso también en tiradas rápidas (Shift+clic).
  - `pickWeaponAmmo` y `pickAndUseOil` usan botones directos hasta 4 opciones y un selector desplegable limpio cuando hay más de 4.
  - Reinicio automático de `bg3DeckOpen` al cambiar de modo o desactivar `bg3-hud-core`.

## 1.49.0 — Selector de munición, aceites y Manual desde el HUD / barra BG3
- **Panel de armas y barra BG3 (`apps/hud.mjs`, `styles/armas.css`, `lang/*.json`, `tests/forge-hud.test.mjs`)**:
  - **Selector rápido de munición (`pickAmmo`)**: las armas a distancia muestran su munición activa y permiten cambiar entre las municiones compatibles del inventario con un clic (`dnd5e.last.<activityId>.ammunition`).
  - **Aplicar aceites (`useOil`)**: botón rápido en la barra BG3 y en el HUD cuando llevas aceites de arma en el inventario.
  - **Acceso directo al Manual (`manual`)**: botón para abrir el Manual directamente desde la barra BG3 o la cabecera del HUD.

## 1.48.0 — Separadores visuales estilo BG3 y documentación actualizada
- **Barra BG3 (`apps/hud.mjs`, `styles/armas.css`)**:
  - Añadidos separadores verticales de puntos (`aa-bg3-sep`, al estilo de los divisores de *Baldur's Gate 3*) entre los grupos de casillas de cada arma o equipo.
- **Documentación (`README.md`)**:
  - Actualizado el resumen de compendios (502 armas, 103 armaduras/escudos, 375 municiones, 221 objetos, 173 materiales/runas, 10 tablas), La Forja, Mercaderes/Botín, Manual con enrichers de `dnd5e` y barra clonada de BG3.

## 1.47.2 — Pulido fino de la barra BG3 y auditoría general
- **Barra BG3 (`apps/hud.mjs`, `styles/armas.css`)**:
  - Bloqueado el arrastre accidental y doble clic sobre `.aa-bg3-deck` para que la barra de reemplazo nunca se descuadre de su posición.
  - Añadido `box-sizing: border-box`, altura mínima de `96 px`, transiciones suaves y resaltado en rojo de insignias en casillas con alertas (`is-bad`).

## 1.47.1 — Barra clonada con estilo Baldur's Gate 3
- **Estética nativa BG3 (`apps/hud.mjs`, `styles/armas.css`, `tests/forge-hud.test.mjs`)**:
  - Botón lateral con estética BG3 junto a la barra de descanso; al pulsarlo, reemplaza la barra de BG3 por una réplica visual en su mismo lugar con retrato circular con CA, cuadrícula de casillas cuadradas (`aa-bg3-slot`) para ataques, modos, acciones y utilidades (clic derecho para abrir la ficha del objeto) y botones apilados de **La Forja** y **BG3** para volver.

## 1.47.0 — Barra integrada intercambiable con BG3 Inspired HUD
- **Integración nativa con BG3 Inspired HUD (`apps/hud.mjs`, `styles/armas.css`, `lang/*.json`, `scripts/manual.mjs`)**:
  - En modo **Automático** (`hudMode: "auto"`), cuando `bg3-hud-core` está activo, el panel flotante desaparece y se reemplaza por una pestaña acoplada al borde de la barra de BG3 (`Armas (N)` + botón de La Forja).
  - Al pulsarla, la barra de BG3 se intercambia **en su mismo sitio y anchura** por una cuadrícula estilo Baldur's Gate 3 con todas las armas, modos de ataque, acciones de Nybor/runas/armadura, estados y accesos rápidos, pudiendo volver a la barra normal con `← BG3` o `Esc`.

## 1.46.1 — Expansión hacia arriba y pulido visual del HUD
- **Panel de armas (`apps/hud.mjs`, `styles/armas.css`)**:
  - Cambiado el anclaje al arrastrar y posicionar (`hudPos`) de `top` a `bottom`, con límite dinámico de `maxHeight` respecto al borde superior, para que al pulsar la flecha de desplegar se extienda **hacia arriba** sin invadir la barra de macros.
  - Añadida barra de desplazamiento dorada fina en `.aa-hud-weapons` y cabecera fija en `.aa-hud.aa-bg3-compact`.
- **Propiedades (`data/properties.mjs`)**:
  - Diferenciado el icono de *Sutil* (`fa-wind`) del de *Ligera* (`fa-feather-pointed`) para evitar iconos duplicados en dagas y armas sutiles/ligeras.

## 1.46.0 — Manual organizado por categorías y Enrichers de dnd5e
- **Armas en 4 páginas (`scripts/manual.mjs`, `packs/manual`)**:
  - Dividida la página única de *Armas* en **Armas: Simples**, **Armas: Marciales**, **Armas: Avanzadas** (con nota de competencia y dote *Artillero*) y **Armas: Exóticas y Especiales** (incluyendo *Armas especiales* e *Improvisadas*), con contadores de cuerpo a cuerpo y a distancia.
- **Enrichers interactivos de `dnd5e` (`scripts/manual.mjs`)**:
  - Integrados `&Reference[...]` (estados, tipos de daño, habilidades y coberturas), `[[/damage ...]]`, `[[/heal ...]]`, `[[/save ...]]`, `[[/check ...]]` y `[[/tool ...]]` en las tablas de armas, pinchos de armaduras, mejoras, sendas marciales, encantamientos, munición, aceites y suplementos para ofrecer tooltips y tiradas clicables desde el diario.

## 1.45.1 — Limpieza de aceites, Foundry v14 y Manual
- **Aceites (`engine/oils.mjs`)**: Al caducar un aceite en descanso, limpia `mgc` si fue añadido temporalmente por el aceite y no hay otros encantamientos/runas/marcas.
- **API (`main.mjs`)**: `ArmasAmpliadas.openUpdate()` usa `render({ force: true })` (Foundry v14).
- **Manual (`manual.mjs`)**: Unificadas las páginas *Galore* y *Asinine* con `CALLOUT` y `CARD`.

## 1.45.0 — Rediseño y actualización completa del Manual
- **Diseño visual (`styles/armas.css`, `scripts/manual.mjs`)**:
  - Añadidos `.aa-manual-table-wrap` y `.aa-manual-badge` (insignias diferenciadas para `auto`, `mode`, `activity`, `effect`, `info`).
  - Unificadas las páginas de **Propiedades**, **Modos de ataque**, **Armas**, **Armaduras**, **Munición**, **Expanded Armoury**, **Armorer's Handbook**, **Oriental**, **Archer's Armory**, **Ghesh**, **Munición encantada**, **Goblin/Artillery** y **Conjuros** con `CALLOUT`, `GRID`/`CARD` y resúmenes de cifras.
- **Contenido al día (`packs/manual`)**:
  - Documentados los buscadores y filtros «Solo lo que puedo pagar», la reversión individual de mejoras y materiales, las armaduras/escudos con cargas y aceites en el HUD, las nuevas automatizaciones de Nybor y Propiedades, y los *Objetos maravillosos* en Botín y Tienda.

## 1.44.3 — Pulido de filtro en Encantamientos arcanos
- **La Forja (`apps/forge-app.mjs`)**: `aAffordable` descarta correctamente grados arcanos cuyo siguiente escalón supera `maxArcIdx` del mercader.

## 1.44.2 — Buscadores y filtros en Arcanos, Materiales y Marcas
- **La Forja (`apps/forge-app.mjs`, `lang/*.json`)**: Añadidos buscadores por texto (`aSearch`, `mSearch`, `bSearch`) y filtro «Solo lo que puedo pagar» (`aAffordable`, `mAffordable`) en las pestañas **Encantamientos arcanos**, **Materiales** y **Marcas**, conservando foco y cursor al escribir.

## 1.44.1 — Pulido de Tienda y ampliación de cobertura de pruebas
- **Tienda (`apps/forge-app.mjs`)**: Corregido el fallback de descripción en inglés para objetos `gear` usando `Gear.<id>`.
- **Pruebas (`tests/systems-extra.test.mjs`)**: Añadida suite permanente para `ac.mjs` (`guardBonus`, `steelBonus`, `platedBonus`, `weaponShieldBonus`, `isBalancedActive`, `syncGuard`), `runestones.mjs`, `arcane.mjs` y `brands.mjs`.

## 1.44.0 — Suite de pruebas de regresión automatizada (Punto 5)
- **Pruebas integradas (`package.json`, `tests/`)**:
  - Añadido `tests/run-all.mjs` (`npm test`) con 4 suites permanentes: `static.test.mjs` (paridad ES/EN, claves `loc()`, versión y regresiones de UI), `nybor-properties.test.mjs`, `forge-hud.test.mjs` y `loot-merchants.test.mjs`.

## 1.43.1 — Pulido de valor en botín y sincronización de carrito
- **Botín (`loot.mjs`)**: `buildLootEntry` convierte correctamente `price.denomination` (`pp`/`gp`/`ep`/`sp`/`cp`) a `priceGp`.
- **Tienda (`apps/forge-app.mjs`)**: `submitBuyRow` ajusta o retira del carrito el artículo comprado directamente cuando queda menos stock.

## 1.43.0 — Pulido de Botín y Mercaderes (Punto 4)
- **Botín y objetos maravillosos (`loot.mjs`, `apps/loot-app.mjs`)**:
  - `equipmentPool` devuelve `{ source, entry }` para construir correctamente tanto equipo del catálogo (`catalog`) como objetos maravillosos de Nybor (`gear`), y `generateLoot` acepta `equipmentScope: "wondrous"`.
  - `buildLootEntry` y `rerollLootEntry` asignan y respetan la categoría `"wondrous"` al relanzar objetos maravillosos.
  - `splitCoinsToParty` evita vaciar las monedas si el monto repartido por personaje sería `0`, mostrando `Loot.SplitCoinsTooSmall`.
- **Mercaderes y Tienda (`merchants.mjs`, `apps/forge-app.mjs`, `apps/merchant-app.mjs`)**:
  - `buyShopItem` y `buyCartItems` validan existencias antes de cobrar, ejecutan `payGold` antes de `consumeMerchantStock` y reembolsan con `addGold` si el consumo de stock falla.
  - Añadida la categoría `wondrous` (*Objetos maravillosos*) en el desplegable de la pestaña Tienda de `ForgeApp`.
  - Preservado el foco seguro en `priceMult` y `sellMult` en `MerchantCreatorApp` sin llamar `setSelectionRange` sobre inputs numéricos.

## 1.42.1 — Pulido de reversión de mejoras, filtros y HUD
- **Reversión exacta (`upgrades.mjs`)**: `removeUpgrade` restaura con precisión `denBefore`/`vdenBefore`, capacidad de cargador (`aaMagCapacity`) y plantilla de dispersión (`aaTightChoke`/`aaWideChoke`).
- **La Forja y HUD (`apps/forge-app.mjs`, `apps/hud.mjs`)**: `uAffordable` multiplica el coste por unidad en munición; todas las hojas se abren con `render({ force: true })`; y el HUD muestra la CA de armaduras/escudos equipados usando `Hud.ACShort`.

## 1.42.0 — Calidad de vida en La Forja y el HUD (Punto 3)
- **Buscadores y filtros en La Forja (`apps/forge-app.mjs`)**:
  - Añadidos buscadores por texto y filtro «Solo lo que puedo pagar» en las pestañas de **Mejoras**, **Nybor** y **Piedras rúnicas**, conservando el foco y el cursor al escribir.
- **Revertir mejoras y materiales individuales (`upgrades.mjs`, `materials.mjs`, `apps/forge-app.mjs`)**:
  - Implementadas `removeUpgrade` y `removeMaterial` con historial de cambios (`upgradeHistory` / `materialOrig`) para retirar mejoras físicas o materiales/obra maestra concretos limpiando propiedades, precio, CA, alcance, peso, actividades y Active Effects.
- **Vista previa sin abrir navegador (`apps/forge-app.mjs`, `apps/loot-app.mjs`, `styles/armas.css`)**:
  - Sustituidos los `<a href="#">` de inspección rápida en Tienda y Botín por `<button type="button" class="aa-link-btn">`, evitando que la app de escritorio de Foundry abra el navegador del sistema al hacer clic.
- **HUD del token (`apps/hud.mjs`)**:
  - Añadido soporte para armaduras y escudos equipados con actividades de Nybor (`aaNyb*`), piedras rúnicas (`aaRuneAct0000000`) o aceites activos.
  - Los botones de acción ahora muestran cargas restantes `(restantes/máx)` y atenúan acciones agotadas; las armas a distancia también muestran el aceite activo en munición compatible.

## 1.41.2 — Correcciones de estabilidad, armadura equilibrada y tarjetas Nybor
- **Corrección crítica (`engine/damage.mjs`)**:
  - Definido el helper `isMelee(item)` en `damage.mjs` para evitar `ReferenceError` al usar encantamientos Nybor `berserker` o `barbarian`.
- **Armadura equilibrada y mejoras desarmadas (`engine/attack.mjs`, `engine/damage.mjs`)**:
  - `aaBalanced`, `aaFingerblades` y `aaSparkBracers` ahora se detectan en la armadura equipada del atacante aunque ataque con un arma o ataque desarmado estándar.
  - Eliminada la nota duplicada de `aaCurvedLimbs` en `onBuildAttack` y restringido `aaCovert` a `actor?.isOwner`.
- **Nybor, habilidades y tarjetas (`engine/attack.mjs`, `engine/cards.mjs`, `lang/*.json`)**:
  - `originNameOf()` resuelve `origin` por `fromUuidSync` cuando `dnd5e 6.x` / Midi-QOL pasa un UUID como cadena en `dragonscale`.
  - `onBuildSkill` aplica ventaja nativa en Supervivencia para `ranger` (`Engine.NyborRangerSkill`) y aviso en Sigilo para `shadowtop` (`Engine.NyborShadowtop`).
  - Los botones `aa-berserk-save` y `aa-troll-regen` usan `asGM("closeNyborCard", ...)` para que los jugadores puedan cerrar tarjetas creadas por el DJ sin errores de permisos.

## 1.41.1 — Pulido para dnd5e 6.1.1, Midi-QOL y AC5e
- **Tarjetas de salvaciones y habilidades (`engine/attack.mjs`)**:
  - Migradas las notas (`aaNotes`) a `dnd5e.postBuildSavingThrowRollConfig` y `dnd5e.postBuildSkillRollConfig` para garantizar que se muestren en `roll.options.aaNotes` en las tarjetas de chat.
- **AC5e y Midi-QOL (`nybor.mjs`, `engine/damage.mjs`)**:
  - `dragonscale` añade Active Effect de `flags.ac5e.advantage.save.all` condicional frente a dragones, alientos y presencia pavorosa.
  - `monk` reemplaza `[bludgeoning]` por `[force]` en las fórmulas de `base.parts` para compatibilidad con Midi-QOL.

## 1.41.0 — Automatización de propiedades informativas (Punto 2)
- **Actividades y propiedades nativas (`upgrades.mjs`, `materials.mjs`, `engine/ac.mjs`)**:
  - `aaQuickRelease`: genera actividad en armadura para desequiparla al instante con una acción.
  - `aaDecorated` y `aaDeepCrystal`: añaden automáticamente la propiedad nativa `foc` (canalizador) en `dnd5e`.
- **Combate, habilidades y salvaciones (`engine/attack.mjs`, `engine/damage.mjs`)**:
  - `aaBalanced`: permite usar Destreza automáticamente en ataque y daño cuando `|FUE - DES| <= 4` y `DES > FUE`.
  - `aaCurvedLimbs`: recordatorio automático de reducción de cobertura (+1/+3 CA) al atacar.
  - `aaCovert`: aviso en chat al fallar mientras se está oculto/invisible de que no delata posición.
  - `aaClimbingHarness` (Atletismo), `aaPocketed` (Juego de manos), `aaBreathable` y `aaInsulated` (salvaciones de CON).
- **Manual (`data/properties.mjs`)**: actualizado el campo `how` de 24 propiedades para reflejar su automatización real en el módulo (solo 7 quedan como puramente informativas).

## 1.40.1 — Pulido de Nybor y compatibilidad con Midi-QOL / AC5e
- **Correcciones en `engine/damage.mjs`**:
  - `onPreDamage` ya no sale temprano cuando el actor lleva un encantamiento de clase de Nybor equipado en otro objeto (anillo, guantes, armadura) y ataca con un arma estándar o ataque desarmado oficial.
  - `monk` fija tanto `options.type = "force"` como `options.types = ["force"]` para compatibilidad total con `dnd5e` y `Midi-QOL`.
  - Limpieza automática de `trollBurned` al finalizar/eliminar un combate (`deleteCombat`).
- **Mejoras interactivas (`engine/attack.mjs`, `engine/cards.mjs`)**:
  - `dragonscale` otorga ventaja real en `preRollSavingThrowV2` cuando el origen corresponde a un dragón, aliento o presencia pavorosa.
  - Tarjetas interactivas en chat con botones para **Tirar Sabiduría CD 15** (`cursedBerserk`) y **Aplicar +5 PG temporales** (`troll`).

## 1.40.0 — Automatización de encantamientos, maldiciones y sentiencia de Nybor
- **Actividades y Active Effects en `nybor.mjs`**:
  - `shadowtop` (ventaja en Sigilo en penumbra/oscuridad), `ranger` (ventaja en Supervivencia), `cursedVulnerability` (vulnerabilidad a contundente), `cursedSluggish` (desventaja en iniciativa y salvaciones de DES).
  - Actividades en ficha para `bashing` (golpe con escudo 1d6 contundente), `protective` (reacción protectora), `ofVengeance` (reacción 1d6 psíquico, SAB CD 13), `troll` (5 PG temporales) y los 4 encantamientos de sentiencia (`sentient*`).
- **Motor de ataque, salvaciones e iniciativa (`engine/attack.mjs`)**:
  - Avisos de `loyal` y detección de `cursedMagnet` a ≤10 pies ante ataques a distancia.
  - Hooks `preRollSavingThrowV2` / `preRollInitiative` para `cursedSluggish`, `darksteel` y `dragonscale`.
- **Motor de daño y combate (`engine/damage.mjs`)**:
  - `barbarian` (+2 daño cuerpo a cuerpo en Furia), `ranger` (+1d4 vs presa marcada), `monk` (ataques desarmados mágicos de fuerza) y `rogue` (aviso PG temporales en Ataque Furtivo).
  - Seguimiento de daño ácido/fuego para `troll` con aviso al inicio del turno (`updateCombat`), y alerta de salvación SAB CD 15 para `cursedBerserk` al recibir daño.

## 1.39.0 — Pulido de descripciones de materiales/botín y rediseño del Manual
- **Materiales, kits y polvo de gemas (`lang/es.json`, `lang/en.json`, `build.mjs`)**:
  - Añadida la descripción faltante de `nyb-gemdust-common` (*Polvo de gemas común*) en español e inglés.
  - Corregida la atribución de fuente (`Build.SourceNybor`, `Build.SourceGhesh`, `Build.SourceMartialUpgrades`) para los objetos `loot` en `buildGear()`.
  - Enriquecidas las descripciones de los 12 kits de *The Complete Armorer's Handbook*, los 3 kits de *Sendas marciales*, los 3 grados de *Polvo de gemas* (indicando su descuento de 10 / 100 / 1.000 po en La Forja → Nybor) y las piedras rúnicas con su regla mecánica exacta.
- **Manual del módulo (`manual.mjs`, `styles/armas.css`)**:
  - Rediseño visual con estilos `.aa-manual` (cabecera hero con conteos dinámicos, tarjetas para Jugadores y DJ, bloques callout por sistema, iconos y tablas estilizadas).
  - Actualizada la documentación de La Forja (9 pestañas, consumo automático de materiales `×N`), *Nybor's Tome of Enchantments*, *Weapon Brands*, *Panel de armas* y *API / herramientas de DJ*.

## 1.38.1 — Corrección crítica al abrir La Forja desde el HUD
- **Tienda y Venta (`merchants.mjs`)**:
  - Eliminado un bloque duplicado accidental dentro de `sellableItems()` que hacía referencia a `category` (no definida en esa función) y lanzaba `Failed to render Application "armas-ampliadas-forge": category is not defined` al abrir La Forja desde el HUD.

## 1.38.0 — Auditoría de materiales, polvo de gemas y nuevos encantamientos de Nybor
- **Materiales y botín (`data/oriental.mjs`, `data/ghesh.mjs`, `loot.mjs`)**:
  - Corregido `tamahagane-ingot` (`forMaterial: "tamahagane"`) para que `findMaterialIngot` lo detecte y consuma en La Forja.
  - Normalizado el nombre español de `azurite-ingot` (*Piedra marina de Azurita*).
  - `imbueRandomMaterial` en `loot.mjs` ahora aplica también las propiedades físicas de *Mithral* (mitad de peso, sin desventaja en Sigilo ni requisito de Fuerza).
- **Polvo de gemas en La Forja (`nybor.mjs`, `data/nybor.mjs`, `build.mjs`)**:
  - Añadido `nyb-gemdust-common` (10 po) junto a Infrecuente (100 po) y Raro (1.000 po), incluidos en las tablas de arcanista.
  - Al forjar encantamientos de Nybor, si el actor lleva polvo de gemas del rango adecuado, `nyborPlan` muestra el ahorro y `applyNybor` lo consume descontando su valor en oro.
- **6 nuevos encantamientos de Nybor (`data/nybor.mjs`, `nybor.mjs`, `engine/attack.mjs`, `engine/damage.mjs`)**:
  - *De desplazador* (`displacer`, armadura): impone desventaja automática en ataques contra el portador.
  - *Glamurosa* (`glamoured`, armadura): acción adicional ilusoria y +1 a la CA en versión Mayor.
  - *De sombra arbórea* (`shadowtop`, armadura), *Contundente* (`bashing`, escudo) y *Saludable* (`healthy`, armadura, inmunidad a enfermedades).
  - *Vampírica* (`vampiric`, arma): añade automáticamente `+1d4` o `+1d8` de daño necrótico con nota de robo de vida.

## 1.37.1 — Correcciones de combate y limpieza de flags (Nybor)
- **Motor de daño (`engine/damage.mjs`)**:
  - *De adamantina* (Nybor) y *Construct's Armor* ahora anulan mecánicamente `isCritical = false` además de mostrar la nota, y *De adamantina (Mayor)* reduce en `2` el daño de arma físico recibido en `onCalculateDamage`.
  - *Sañuda* (`vicious`) añade automáticamente `+1d6` (o `+2d6` en Mayor) a la tirada de daño cuando el impacto es crítico.
- **Limpieza de flags (`nybor.mjs`)**:
  - Al retirar el último encantamiento de Nybor, se eliminan limpiamente `nybor`, `nyborBaseName` y `nyborOrig` mediante `-=`.

## 1.37.0 — Pulido general: Manual de Nybor, HUD y Creador de Loot
- **Manual de la Forja (`manual.mjs`)**:
  - Añadida la página completa **Encantamientos y Objetos de Nybor** con el resumen de los 99 objetos únicos, tabla de costes/días del Capítulo 1 y automatizaciones de combate.
- **HUD de armas (`apps/hud.mjs`)**:
  - Muestra ahora insignias con tooltip detallado para armas con encantamientos de **Nybor** (`Hud.Nybor`) y **Arcanos** (`Hud.Arcane`).
- **Creador de Loot (`apps/loot-app.mjs`)**:
  - Añadida la opción **Objetos maravillosos** (`wondrous`) al selector de alcance de equipo para generar tesoros centrados en anillos, amuletos, varas, botas y artefactos maravillosos de Nybor.

## 1.36.1 — Pulido de Nybor, Tienda e Inspección
- **Tienda (`merchants.mjs`, `apps/forge-app.mjs`)**:
  - Nueva categoría **Objetos maravillosos** (`wondrous`) en arcanistas y tiendas generales; los arcanistas ahora también venden armas y armaduras mágicas.
  - `inspectShopEntry` muestra sintonización requerida, cargas diarias y bonificador mágico de armadura/escudo.
- **Encantamientos de Nybor (`nybor.mjs`)**:
  - `syncNyborUpdate` guarda los valores originales del objeto (`nyborOrig`) para aplicar correctamente reducciones de peso (*Etéreo* 1/10, *Mithral* 1/2) y restaurar peso, fuerza, alcance, desventaja en Sigilo y umbral crítico al retirar encantamientos.
- **Generador de Loot (`loot.mjs`)**:
  - `equipmentPool` incluye objetos maravillosos de Nybor cuando el botín es de rareza compatible.

## 1.36.0 — Nybor Parte 2: Objetos Maravillosos, Clase, Sentiencia y Polvo de Gemas
- **33 Objetos Maravillosos del Capítulo 4 (`data/nybor.mjs`, `data/gear.mjs`, `build.mjs`)**:
  - Añadidos al compendio `equipo` (con sus ActiveEffects pasivos en *Archfey's Amulet*, *Fleet-Foot Boots* y *Master's Staff*, cargas diarias y traducciones ES/EN).
- **Polvo de Gemas (`data/nybor.mjs`, `data/gear.mjs`)**:
  - Añadidos **Polvo de gemas fino (Infrecuente, 100 po)** y **Polvo de gemas arcano (Raro, 1.000 po)** al compendio `materiales`, tiendas y botín.
- **12 Encantamientos de Clase + 4 de Sentiencia (`nybor.mjs`, `apps/forge-app.mjs`)**:
  - Nuevas categorías **De clase** y **Sentiencia** en la pestaña **Nybor** de la Forja para imbuir rasgos de clase (Bárbaro a Mago) o convertir cualquier arma, armadura o escudo en un objeto consciente.

## 1.35.0 — Gran Expansión: Nybor's Tome of Enchantments
- **66 Objetos Mágicos Únicos (`data/nybor.mjs`, `data/catalog.mjs`, `build.mjs`, `data/icons.mjs`)**:
  - Añadidas las **33 armaduras y escudos mágicos** del Capítulo 2 (*Abyssal Plate*, *Battlemage's Armor*, *Feyguard*, *Ghostscale*, *Plate of the Savior*, *Quicksilver Cuirass*, *Mirror Shield*, etc.) al compendio `armaduras`.
  - Añadidas las **33 armas mágicas únicas** del Capítulo 3 (*Brightcheer*, *Damnation*, *False Shot*, *Grudgebearer*, *Imp Sting*, *Mindshear*, *Nullify*, *Nybor*, *Phaseblade*, *Rapier of Haste*, *Whisper*, etc.) al compendio `armas`.
  - Traducción y descripción completa bilingüe (ES/EN) con bonificadores mágicos de ataque/daño/CA y cargas diarias.
- **Sistema de Encantamientos de Nybor (`nybor.mjs`, `apps/forge-app.mjs`, `merchants.mjs`)**:
  - Nueva pestaña **Nybor** en la Forja para imbuir **prefijos**, **sufijos**, **encantamientos comunes (75 po)** y **maldiciones opcionales** siguiendo la escala de costes exponenciales y días de trabajo del Capítulo 1 (en grado *Infrecuente* y *Mayor/Raro*).
  - Integrado en mercaderes arcanistas y generales según el nivel del asentamiento.
- **Automatización en Combate (`engine/attack.mjs`, `engine/damage.mjs`)**:
  - Soporte automático para *Afilada* (crítico 19–20 / 18–20), *Sañuda*, daños elementales y especiales (*Llameante*, *Gélida*, *Electrizante*, *Corrosiva*, *Atronadora*, *Sagrada*, *Profana*, *Del verdugo*, *Matadora de enemigos*, *Del berserker*), *Atrapaflechas*, *Guardia contra enemigos*, *De adamantina* y las propiedades de armas únicas de Nybor.

## 1.34.0 — Materiales en tienda, filtro de venta, registro en chat y reparto de monedas
- **Tienda (`merchants.mjs`, `apps/forge-app.mjs`)**:
  - Añadida categoría **Materiales de forja** (`materials`) en las tiendas (disponible en herrerías, arcanistas y tiendas generales según el asentamiento).
  - Añadido filtro por tipo (**Todo el equipo**, **Botín y tesoros**, **Armas**, **Armaduras y escudos**, **Consumibles y munición**) en la pestaña **Vender equipo**.
  - Registro automático en susurro de chat (`logShopTransaction`) al comprar o vender en la tienda.
- **Creador de Loot (`loot.mjs`, `apps/loot-app.mjs`)**:
  - Añadido botón **Repartir monedas al grupo** (`splitCoinsToParty`) para dividir equitativamente todas las monedas del botín entre los personajes jugadores y publicarlo en el chat.
- **HUD (`styles/armas.css`)**:
  - Ajuste de línea (`flex-wrap: wrap`) en `.aa-hud-title` para que armas con daño, alcance y maestría largos no desborden el panel.

## 1.33.0 — Pulido integral de HUD, Tienda y Generador de Loot
- **HUD de armas (`apps/hud.mjs`, `styles/armas.css`)**:
  - Muestra ahora el **alcance** (`80/320 ft`) y la **maestría de arma** localizada junto al daño de cada arma equipada.
  - El indicador de **CA** detalla en su tooltip la armadura y el escudo equipados.
  - Aviso visual en ámbar (`.aa-hud-state.warn`) cuando quedan `5` o menos unidades de munición compatible.
  - Acceso directo al **Creador de Loot** en la cabecera del HUD para el DJ.
- **Tienda y Mercaderes (`apps/forge-app.mjs`, `apps/merchant-app.mjs`)**:
  - Añadidos botones `-` / `+` por fila dentro del **carrito de compra** para ajustar cantidades directamente.
  - `MerchantCreatorApp` sincroniza los campos del formulario antes de guardar, rerollear o abrir tienda, y preserva el foco/cursor al editar nombre o notas.
- **Creador de Loot (`loot.mjs`, `apps/loot-app.mjs`)**:
  - Añadido botón **`+ Munición`** (incluidas todas las flechas y los 179 virotes) al botín generado.
  - Corregido `awardActor` para coincidir siempre con el personaje mostrado en el selector y añadida reutilización de ventana activa en `openLoot()`.

## 1.32.1 — Filtro de munición, munición completa en tienda e inspección enriquecida
- **Tienda (`apps/forge-app.mjs`, `merchants.mjs`, `lang/*.json`)**:
  - Ampliado `merchantShopItems` para incluir toda la munición del catálogo (flechas, virotes, balas y proyectiles según la especialidad: herrero, arcanista o general), no solo `enchantedAmmo`.
  - Añadido selector **Tipo de munición** (*Toda la munición*, *Flechas*, *Virotes de ballesta*, *Balas, agujas y otros*) al filtrar por **Munición** en la tienda.
  - Enriquecido `inspectShopEntry` (usado tanto en la *Tienda* como en el *Creador de Loot*) para mostrar subtipo de munición traducido, cantidad del lote (`Lote ×20`), bonificador mágico (`+1/+2`), daño extra elemental, nombre localizado de maestría de arma y etiquetas ES/EN para CA y límite de DES.
  - Corregido el cambio de pestaña en `openForge()` al alternar entre abrir una tienda y abrir la forja sin mercader.
- **Migración (`migrate.mjs`)**:
  - `migrateIcons()` ahora usa `baseId` como respaldo para reparar iconos de variantes de virotes existentes.

## 1.32.0 — Variantes de virotes para toda la munición de flechas
- **Catálogo de munición (`data/catalog.mjs`)**:
  - Generadas automáticamente **164 variantes de virote (`crossbowBolt`)** a partir de todas las flechas y municiones compatibles del catálogo (`arrow`, excluyendo las variantes de virote ya existentes), con concordancia de género en español (*Virotes romos*, *Virote seductor*, etc.) e inglés (*Blunt bolts*, *Beguiling Bolt*, etc.).
- **Construcción, motor y tiendas (`build.mjs`, `engine/attack.mjs`, `engine/damage.mjs`, `merchants.mjs`)**:
  - Propagado `baseId` en los flags del objeto para que cada virote herede exactamente el icono, la descripción, las reglas especiales, las actividades/efectos (como *Humo*, *Destello*, *Trueno*, *Hechizo*, *Explosiva*, *Dentada*) y las automatizaciones de ataque y daño de su flecha original, además de aparecer en las tiendas con su icono correspondiente.

## 1.28.0 — Tiendas con catálogo completo, buscador y plantillas de Botín y Mercaderes
- **Tiendas y Mercaderes (`merchants.mjs`, `apps/merchant-app.mjs`, `apps/forge-app.mjs`)**:
  - La pestaña **Suministros** de los mercaderes incluye ahora también las categorías **Armas** y **Armaduras y escudos** (disponibles en herrerías y tiendas generales), junto con un **buscador por nombre** para filtrar al instante entre cientos de objetos.
  - Añadidas **4 plantillas rápidas** en el *Creador de Forjas y Mercaderes* (*Herrería de aldea*, *Armería real*, *Torre arcanista* y *Botica*).
- **Creador de Loot (`loot.mjs`, `apps/loot-app.mjs`)**:
  - Añadidas **3 plantillas de encuentro** en 1 clic (*Esbirro*, *Jefe / Élite* y *Tesoro legendario*), botones para **añadir piezas sueltas** (+Equipo, +Material, +Consumible) al botín ya generado y cálculo del **valor total estimado en po** tanto en la vista previa como en la tarjeta del chat.

## 1.27.3 — Corrección crítica de daño de Marcas de Arma e iconos 404
- **Motor de daño (`engine/damage.mjs`)**:
  - Corregido `ReferenceError: die is not defined` al calcular *Potencia de daño (Menor/Mayor)*, que interrumpía `onPreDamage` e impedía que se aplicaran los dados y bonificadores de las Marcas de Arma (*Potencia de daño*, *Golpe elemental*, *Dardo de fuerza*, *Herida mental*, *Golpe drenante*, *Pavorosa*, *Golpe etéreo* y *Metralla*).
  - Añadido respaldo `item.parent` en `actorOf(config)` para calcular siempre correctamente el nivel del portador.
- **Marcas de Arma (`brands.mjs`, `loot.mjs`, `engine/attack.mjs`)**:
  - *Alcance de fuerza* suma ahora `+5` pies sobre el alcance actual del arma (`reach`), *Retornante* añade la propiedad `ret`, y *Redirigir (Menor/Mayor)* muestran aviso automático en el chat al fallar un ataque.
- **Iconos (`build.mjs`, `archers.mjs`, `ghesh.mjs`, `enchanted-ammo.mjs`)**:
  - Sustituidas 4 rutas `.webp` inexistentes en Foundry v14 (`bomb-fire-orange.webp`, `shortbow-recurve-brown.webp`, `arrow-broadhead-glowing-blue.webp`, `arrows-barbed-brown.webp`) por iconos válidos del núcleo.

## 1.27.2 — Panel de token (HUD) y correcciones en armas de fuego
- **Panel de armas del token (`apps/hud.mjs`)**:
  - Muestra ahora las **Marcas de Arma** activas y latentes del arma equipada, así como el **Aceite de arma** activo.
- **Armas de fuego (`engine/guns.mjs`)**:
  - Corregida posible excepción `subject.actor` en `onGunRolled` cuando `subject` es nulo, y pasada la referencia del actor a `misfireOf(item, actor)` al calcular la CD de reparación con *Frasco de pólvora fina*.

## 1.27.1 — Pulido de automatizaciones, tiendas y Creador de Loot
- **Marcas de Arma (`brands.mjs`, `attack.mjs`, `main.mjs`)**:
  - Sincronización automática de `ActiveEffect` de *Sagrada* e *Impía* según el nivel del portador (`updateActor` / `createItem`): permanecen desactivados mientras la marca esté latente (< nivel 17).
  - Tirada automática de `1d20` al atacar con la marca *Frugal* (con 11+ conserva la munición).
- **Tiendas y Forja (`merchants.mjs`, `forge-app.mjs`)**:
  - Añadida la categoría **Pociones y venenos** en la pestaña *Suministros* (para alquimistas, arcanistas y tiendas generales), oculta la pestaña *Suministros* si el mercader tiene desactivada la venta, y alineados los precios con `priceMult` en los selectores de Arcanos, Runas y Munición especial.
- **Creador de Loot (`loot.mjs`, `loot-app.mjs`, `cards.mjs`)**:
  - Ampliados los fondos de botín para incluir **pociones**, **venenos** y **piedras rúnicas**, añadida la opción de **materiales especiales aleatorios** en armas y armaduras, y corregida la recogida desde tarjetas de chat mediante socket (`asGM("claimLoot")`) para que cualquier jugador pueda reclamar el botín sin errores de permisos.

## 1.27.0 — Creador de Loot y equilibrio de Marcas
- **Creador de Loot (`loot.mjs`, `apps/loot-app.mjs`, `engine/cards.mjs`, `forge-app.mjs`, `main.mjs`)**:
  - Nueva herramienta para el DJ (accesible desde *Ajustes del módulo → Abrir Creador de Loot*, el botón *Botín* en la cabecera de La Forja o `ArmasAmpliadas.openLoot()`) para generar botín rápido de enemigos derrotados y encuentros.
  - Filtra por **grado del encuentro** (1–4) y **rareza máxima** (`common` a `legendary`), combinando equipo de los compendios, materiales/lingotes/runas, aceites/bombas/munición, monedas con multiplicador y probabilidad configurable de generar armas con **Marcas de Arma** (por hito máx.) y **Crónica de los Reinos Olvidados**.
  - Vista previa interactiva con **re-tirada** y **eliminación individual** por objeto, entrega directa al token/personaje seleccionado o envío al chat con botón **Recoger botín** de un solo uso.
- **Exclusión mutua Marcas ↔ Encantamientos (`enchant.mjs`, `arcane.mjs`, `brands.mjs`)**:
  - Las armas con **Marcas de Arma** ya no pueden recibir **Encantamientos (E)** ni **Encantamientos arcanos** (y viceversa), manteniendo compatibilidad total con mejoras físicas de forja, materiales especiales y aceites.

## 1.26.0 — Marcas de Arma y Crónicas de los Reinos Olvidados
- **Marcas de Arma (`data/brands.mjs`, `brands.mjs`, `forge-app.mjs`, `attack.mjs`, `damage.mjs`)**:
  - Nueva pestaña independiente **Marcas** en La Forja (separada de mejoras y encantamientos, sin coste de oro ni ranuras) con las **28 marcas** de *Weapon Brands* y los 4 hitos de nivel de personaje (**1, 5, 11 y 17**).
  - Control automático de marcas activas vs. **latentes** según el nivel del portador, tirada en las tablas aleatorias del libro (1d8/2d8/1d20 c/c y 1d10/2d8/1d20 a distancia), efectos activos de resistencia radiante/necrótica (*Sagrada* / *Impía*) y automatización de combate (*Mágica +1*, *Golpe constante*, *Afilada* 18–20, *Potencia de daño*, *Golpe elemental*, *Dardo de fuerza*, *Alcance de fuerza*, *Herida mental*, *Golpe drenante*, *Pavorosa*, *Golpe etéreo* y *Arma de asedio*).
- **Crónicas de los Reinos Olvidados (`data/fr-lore.mjs`, `brands.mjs`, `forge-app.mjs`)**:
  - Generador de lore ambientado en Faerûn (forjas legendarias, eras históricas, facciones y presagios ligados a las marcas del arma) con botón directo para inscribir o reescribir la crónica en la ficha del arma.

## 1.25.0 — Arsenal Goblin y Arcane Artillery
- **Arsenal Goblin (`goblin.mjs`, `attack.mjs`, `build.mjs`)**:
  - Añadidas **20 armas goblin** (simples, marciales, a distancia y exóticas) con la propiedad automatizada **Ajuste goblin** (`aaGoblinFit`: impone desventaja al atacar a cualquier criatura que no sea goblin).
  - Soporte de daño elemental adicional (`bonusDamage`: `1d4` perforante + `1d4` fuego en la *Escopeta chatarra goblin*, con aviso automático de explosión por `1d4` fuego al sacar 1 natural).
- **Arcane Artillery: Grit N' Glory Edition (`arcane-artillery.mjs`, `upgrades.mjs`, `attack.mjs`, `damage.mjs`, `spells.mjs`)**:
  - Añadidas **30 armas de fuego** (Primitivas, Acción, Repetición y Especiales), **6 tipos de munición mundana** (incluyendo *Flechete* con *Desgarradora* y *Rompecobertura*) y **18 conjuros balísticos** en el compendio de conjuros.
  - Añadidos **23 accesorios y piezas de forja** para armas de fuego en La Forja (`aaRail`, `aaTelescopicSight`, `aaLongshotSight` +`hvy`, `aaGlowingDot` +1 ataque, `aaForegrip`, `aaMuzzleBrake` +2 daño, `aaUnderslungFlamer` cono 15 pies `6d6` fuego, `aaUnderslungShotgun` línea 15 pies `1d8` contundente, `aaRifledBarrel` +30/+10 pies de alcance y `aaRecoilComp`).
- **Correcciones de estabilidad (`catalog.mjs`, `build.mjs`, `properties.mjs`)**:
  - Corregido `ammoEntry` para conservar `Set` en propiedades de munición, añadido `"tower shield"` al analizador de propiedades, valor por defecto en `scatterActivity` y nuevos iconos `PROP_ICONS` para todas las propiedades nuevas.

## 1.24.0 — Creador de Forjas y Mercaderes
- **Creador de Forjas y Mercaderes (`merchants.mjs`, `merchant-app.mjs`, `forge-app.mjs`, `cards.mjs`, `settings.mjs`)**:
  - Nueva herramienta para el DJ (accesible desde *Ajustes del módulo → Abrir Creador de Forjas*, el botón *Mercaderes* en La Forja o `ArmasAmpliadas.openMerchants()`) para crear y guardar herrerías, arcanistas, alquimistas o forjas completas según el **tamaño del asentamiento** (*Aldea*, *Villa*, *Pueblo*, *Ciudad* o *Metrópolis*) y un **multiplicador de precios**.
  - Filtra automáticamente pestañas, rangos de Templado marcial, Sendas marciales, Encantamientos (E), Arcanos (Menor/Mayor y rango máx.), Piedras rúnicas y Materiales disponibles en `ForgeApp`.
  - Nueva pestaña **Suministros** dentro de La Forja de mercader para comprar directamente **Aceites de arma**, **Bombas de Ghesh** y **Munición encantada** acordes al nivel del asentamiento.
  - Dos formas de compartir con la mesa: **Enviar al chat** (tarjeta con botón directo para que cada jugador abra esa forja con su personaje) o **Vincular al token NPC** (añade el botón *Forja del mercader* a la cabecera de ese NPC).

## 1.23.5 — Preparaciones especiales de aceites y tabla de asentamientos
- **Preparaciones especiales de aceites (`oils.mjs`, `damage.mjs`, `es.json`, `en.json`)**:
  - Al aplicar cualquier aceite de *Monster Hunter's Weapon Oils*, ahora puedes elegir la preparación especial (*Estándar*, *Aceite condensado* de 10 min con CD +4, *Aceite de enjambre* o *Aceite látigo* a 15 pies), guardando la duración/CD y mostrándola en la tarjeta de chat y notas de daño.
- **Manual (`manual.mjs`)**:
  - Añadida la tabla de disponibilidad por tamaño de asentamiento de *Martial Weapon Upgrades* (Aldea a Metrópolis) y corregido el texto de *Brutal · Sutil (R3)* (*Asesinato brutal* contra criaturas ya dañadas con el arma).

## 1.23.4 — Interfaz profesional de La Forja
- **Tarjetas de objeto y contadores en `ForgeApp` (`forge-app.mjs`, `armas.css`, `es.json`, `en.json`)**:
  - Cada pestaña muestra ahora una tarjeta visual del objeto seleccionado (miniatura, estado equipado/mágico, valor en po, píldoras de color para material, encantamiento, arcanos, runas y aceites) y un botón directo **Ver objeto** para abrir su ficha.
  - Sincronización inteligente de selección entre pestañas (al cambiar de pestaña conserva el mismo objeto si es compatible) y contadores de objetos disponibles en las 6 pestañas.

## 1.23.3 — Pulido integral de Forja, iconos, aceites y Manual
- **Corrección de icono 404 (`oriental.mjs`, `ac.mjs`)**: sustituido el icono inexistente `icons/weapons/swords/sword-guard-steel.webp` por rutas `.webp` válidas de Foundry v14 (`sword-guard.webp`, `spear-flared-steel.webp`, `dagger-straight-steel.webp`, `trident-curved-steel.webp`).
- **Usabilidad de La Forja (`forge-app.mjs`, `es.json`, `en.json`)**: añadido el resumen de estado actual (`Forjado actualmente: ...`) bajo el selector de objeto en las pestañas *Mejoras*, *Encantar (E)*, *Arcanos*, *Runas* y *Materiales*.
- **Motor de combate y arcanos (`attack.mjs`, `damage.mjs`, `arcane.mjs`)**: soporte de aceites aplicados también sobre munición en ataque y daño, lectura de `config.options.isCritical` en *Atronadora*, respaldo de `data.ammunition` en `onAttackRolled` y umbral crítico `19` grabado en las actividades de ataque con *Crítico mejorado*.
- **Manual (`manual.mjs`)**: añadido el resumen rápido de límites y apilamiento por objeto al inicio de *La Forja: reglas, rangos y precios*.

## 1.23.2 — Daño elemental/arcano nativo en actividades y mejoras de La Forja
- **Automatización nativa en `dnd5e 6.1.1` + `Midi-QOL 14.7.2` (`util.mjs`, `enchant.mjs`, `arcane.mjs`, `runestones.mjs`, `upgrades.mjs`, `damage.mjs`)**:
  - Los encantamientos y mejoras con daño elemental o adicional fijo (*Elemental* +2d4, *Exótica* +1d8, *Voltaica* +1d4 relámpago, *Poder mágico* +1d4/2d6/3d8, *Runa de la tempestad* +1d10 relámpago, *Abrasadora* +1d_arma fuego y *Filo elemental* +1d4/1d6) ahora se graban directamente en `damage.parts` de las actividades de ataque del arma (`bakedParts`), evitando que *Midi-QOL* omita los dados adicionales y evitando duplicados en `damage.mjs`.
  - **Encantamientos (E) (`enchant.mjs`)**: ahora añaden la propiedad `mgc` al arma/munición, conservan los sufijos de material o encantamientos arcanos en el nombre al encantar, graban el umbral de crítico `19` en *Buscadora* y reconocen `attributes.spellcasting` en `canEnchant()`.
  - **Correcciones adicionales**: corregido el `ReferenceError` de `isCrit` en *Atronadora* (`aaThundering`) dentro de `damage.mjs`, preservada la propiedad `mgc` en `disenchant()` si el objeto conserva otro encantamiento/runa, y corregida la notificación de `submitMaterial()` en `ForgeApp`.
- **Manual (`manual.mjs`)**: actualizada la guía de *La Forja* con la mecánica nativa de daños adicionales, requisitos de fabricación y compatibilidad con *Midi-QOL*.

## 1.23.1 — Pulido de Aceites de arma y Sendas marciales
- **Motor de aceites (`oils.mjs`, `attack.mjs`, `damage.mjs`)**:
  - Añadido selector de **tipo de criatura** (`SLAYING_CREATURES`) al aplicar *Aceite matador* y verificación contra el objetivo en ataque y daño.
  - Control de **caducidad de 1 hora** (`isOilActive` por `worldTime` + limpieza automática en `dnd5e.restCompleted`) para evitar bonificadores permanentes tras expirar el aceite.
  - Aviso automático (`Oil.MoonSteelWarn`) al aplicar *Aceite lunar* sobre un arma no plateada.
- **Sendas marciales (`upgrades.mjs`)**: añadido `ActiveEffect` automático de `+1d4` a la Iniciativa (`system.attributes.init.bonus`) al combinar *Senda veloz* con *Templado marcial R2+* en armas cuerpo a cuerpo sutiles.
- **Manual (`manual.mjs`)**: traducida al español la columna *Objetivo* de la tabla de Aceites de arma y añadida la tabla completa de progresión de **Sendas marciales** (Base / Mayor / Superior / Maestro) en *La Forja: reglas, rangos y precios*.

## 1.23.0 — *Monster Hunter's Weapon Oils* y *Martial Weapon Upgrades*
- **75 Aceites de arma (*Monster Hunter's Weapon Oils*)**:
  - Integrados los 25 aceites en sus 3 grados (**Base** 50 po, **Mejorado** 200 po, **Perfeccionado** 800 po) dentro de `equipo` (carpeta *Aceites de arma (Monster Hunter)*) y la tabla aleatoria `AA · Aceites de arma (Monster Hunter)` en `tablas`.
  - Nuevo motor en `scripts/engine/oils.mjs`: al usar un aceite en la ficha, permite recubrir cualquier arma o munición cortante/perforante durante 1 hora (marcándola como mágica) y automatiza en `attack.mjs` / `damage.mjs` los bonificadores de *Aceite matador* (`+3/+6/+9`), *Aceite de verdugo* (crítico `+1/+2/+4`), *Aceite lunar* y los 20 aceites de criatura.
- **Mejoras Marciales (*Martial Weapon Upgrades*) en La Forja**:
  - Añadido **Templado marcial** (`aaMartialImp`, `R1` Mayor `+1` daño crítico `250 po` · `R2` Superior `+1` daño `500 po` · `R3` Maestro marcial `+1` ataque `1.000 po`) y las 3 **Sendas marciales** mutuamente excluyentes (`aaPathArcane`, `aaPathBrutal`, `aaPathSwift`, `250 po`, `1 día`) con sus 4 kits físicos en `materiales` y automatización en combate.
- **Manual actualizado**: añadida la página *Aceites de arma (Monster Hunter)* y documentado el sistema de Templado y Sendas marciales en *La Forja*.

## 1.22.6
- **Auditoría de claves i18n y scripts**: añadida la clave faltante `AA.Build.Act.venomousWhen` en `es.json` y `en.json` para la actividad *Inyectar veneno* (`aaVenomous`) y verificados los 46 módulos `.mjs` sin referencias rotas.

## 1.22.5
- **Acceso directo al Manual de La Forja**: añadido el botón **Reglas** en la cabecera de la ventana de **La Forja** (`ForgeApp`) y el método público `ArmasAmpliadas.openManual("forja")` para abrir directamente la página *La Forja: reglas, rangos y precios* del compendio `manual`; además, `placePacks()` asegura la ubicación de `manual` en la carpeta del módulo.

## 1.22.4
- **Corrección crítica en La Forja (`ForgeApp`)**: añadidos los imports faltantes de `upgrades.mjs` (`VENGEFUL_CREATURES`, `DETECT_CREATURES`, `ATTRACT_CREATURES`, `GHESH_RESIST_DAMAGE`, `GHESH_ELEM_DAMAGE`, `GHESH_SKILLS`) y devueltos en `state()` para que la pestaña **Mejoras** renderice sin errores.

## 1.22.3
- **Lógica y coherencia de La Forja**:
  - El desplegable de **Mejoras** ahora muestra el coste real del siguiente rango (`nextUpgradeCost`) y el nivel a aplicar (`R2`, `R3`, `R4`) en lugar de mostrar siempre el coste base de R1.
  - Añadida la casilla **Cobrar oro al personaje** (`epay`) a la pestaña **Encantar (E)** para que todas las pestañas de la Forja tengan el mismo control de DJ.
  - Corregida la vista previa de cantidad en inventario (`×N`) al usar piedras rúnicas físicas.
  - Actualizados los avisos de **Encantar (E)**, **Materiales** y selectores de daño/criatura en `es.json`/`en.json`, y documentado en el manual el tope de rango de *Protegida* (`R1` ligera / `R2` media / `R3` pesada) y el conteo dinámico de piedras rúnicas.

## 1.22.2
- **Manual de La Forja**: Corregida la interpolación de texto en materiales, actualizados los rangos reales de todas las mejoras (`R1–R2`, `R1–R3`, `R1–R4`) e incompatibilidades, documentadas las 6 pestañas de la Forja (incluyendo Encantamientos Arcanos, ritmo diario, desencantamiento y extracción/fabricación de Piedras Rúnicas), actualizada la bienvenida y eliminada la página duplicada antigua de la Forja.

# Cambios

## 1.22.1 — Iconos de paquetes y guía completa de la Forja en el Manual

- **Iconos de `paquetes` corregidos**: sustituidos todos los iconos SVG en blanco y negro de `PACKS` y `STD_GEAR` en `scripts/data/packs.mjs` por iconos `.webp` a color de Foundry VTT (`0` SVG restantes en `paquetes`).
- **Nueva página de Journal en el Manual (`La Forja: reglas, rangos y precios`)**: guía completa generada dinámicamente con las reglas de uso de la Forja, tabla de los 12 materiales especiales y Obra maestra, todas las mejoras de Forja con sus oficios, tiempos, conflictos, rangos (R1–R4) y precios, encantamientos (E), encantamientos arcanos (MrRhexx) con sus ranuras y rangos, piedras rúnicas y munición especial.
- **Claves de tiempo de Forja completas**: añadidas las 17 claves `AA.Upgrade.Time.*` faltantes (de `6d` a `150d`) en `lang/es.json` y `lang/en.json`.

## 1.22.0 — *Enchanted Ammunition 101* y *The Legendary Locker* (Thieves' Cant Games)

- **138 nuevas municiones en `municion`**:
  - **Enchanted Ammunition: 101 Alchemical Arrows and Booming Bolts (114 variantes)**: todas las municiones A–Z y sus niveles/variantes (*Auxilio* en 4 niveles, *Pólvora negra* estándar y tronadora, *Matanubes* 10'/20', *Elemental* 1d6/2d6, *Cegadora* 1/10', *Control mental* bestia/humanoide/monstruo, *Ligada a conjuro* Truco/Menor/Mayor/Arcanus Maximus, *Piedra de trueno* piedra/cristalina, *Traición*, *Espina de druida*, *Rompetrama*, etc.).
  - **Enchanted Ammunition: The Legendary Locker (24 variantes legendarias)**: *Caída de ceniza*, *Fragmento negro*, *Tormenta del caos*, *Devastación* (Aire, Tierra, Fuego, Agua), *Desintegración* y *Desintegración en masa*, *Estrella fugaz*, *Hemorragia*, *Garra de hierro*, *Virote nocturno de Mabar*, *Virote ratón*, *Aliento del caminante nocturno*, *Histeria fantasmal*, *Desterradora planar*, *Nana de Randyll*, *Garra de cuervo de Rictavio*, *Desgarradora de fisuras*, *Disparo solar*, *Sumidero de conjuros*, *Visión verdadera* y *Torbellino de Wyllow*.
- **4 nuevas propiedades de munición**: *Alquímica* (`aaAlchemical`), *Pesada (munición)* (`aaHeavyAmmo`, −20 % de alcance), *Impacto* (`aaImpact`, terreno CA 10) y *Desequilibrada (munición)* (`aaUnwieldyAmmo`, −2 al ataque).
- **Automatización completa y tablas aleatorias**:
  - `buildAmmo` ahora soporta `rarity`, `magicalBonus`, sustitución de daño base (`damage.replace`), actividades de salvación/curación/área y efectos de estado automáticos.
  - `engine/attack.mjs` y `engine/damage.mjs` automatizan penalizadores, alcances reducidos, crítico 19–20, ventaja contra armaduras metálicas, subida de dado en *Espina de druida*, +1 dado en *Traición*, y daño elemental/radiante/necrótico/fuerza condicional.
  - Nuevas tablas en `tablas`: `AA · Munición encantada 101` (`enchanted-ammo-101`) y `AA · El casillero legendario` (`legendary-locker`).

## 1.21.2 — Pulido y completitud de *Ghesh's Guide to Making Things*

- **Túnicas con mithral y *Tejida con mithral***: habilitado el forjado de **mithral** sobre túnicas (`clothing`) en `scripts/materials.mjs` y corregido el requisito de `aaMithralWeaved` en `scripts/upgrades.mjs` para que detecte `flags["armas-ampliadas"].material === "mithral"`.
- **Azurita en armas a distancia**: ampliado el soporte del material **azurita** a cualquier arma (incluidos arcos y ballestas) además de armaduras.
- **Automatización nativa de *Protegida* (`aaProtected`)**: implementada directamente en `scripts/engine/attack.mjs` (desventaja para aberraciones, celestiales, elementales, feéricos, infernales y muertos vivientes con motivo visible en la tarjeta).
- **Auditoría integral**: verificados todos los documentos generados por `buildAll()` (`0` actividades rotas, `0` efectos colgantes, `0` valores `undefined`).

## 1.21.1 — Modificaciones completas de *Ghesh's Guide to Making Things*

- **33 modificaciones nuevas de Forja (69 en total de Ghesh) + 33 kits en `materiales`**:
  - **17 de armadura y escudo**: *Disfrazada*, *Aptitud rúnica* (selector de habilidad `+1d4`), *Irrompible*, *Atrayente*, *Escudo protector*, *Disfrazarse*, *Tejida con mithral* (`+1..+3 CA`), *Bolsillo de contención*, *Resistente* (selector de 8 tipos de daño), *Escaldante*, *Afinidad elemental* (resistencia/inmunidad), *Glamourosa*, *Transfusión arcana*, *Réplica ilusoria*, *Etérea*, *Invulnerable* y *Protegida*.
  - **16 de arma**: *Iluminadora*, *Irrompible*, *De salto*, *Amansabestias*, *Detectora*, *Mejorada* (sube el dado de daño hasta `1d12`), *Paralizante*, *Soporífera*, *Doble engarce*, *Gancho aturdidor*, *Barrido amplio*, *Filo elemental* (`+1d4/+1d6` automático en `damage.mjs`), *Arpón arcano*, *Prodigiosa*, *Danzante* y *Permutadora*.
- **Correcciones en Azurita y Bombas**: corregido el flag de AC5e de azurita (`flags.ac5e.advantage.save.all`), añadida la fuente oficial `Build.SourceGhesh` sin aviso de precio propuesto, unificada la salvación simultánea de la *Mina de tropiezo* (`4d8` fuego + `4d8` perforante) y completados los estados automáticos en bombas (`incapacitated`, `restrained`, `blinded`, `unconscious`, `stunned` y `deafened`).

## 1.21.0 — Integración inicial de *Ghesh's Guide to Making Things*

- **Nuevo material: Azurita** (`Piedra marina de azurita` en `materiales` y en `forge-ingots`): ventaja en salvaciones contra conjuros en armaduras y penetración de barreras mágicas en armas.
- **20 Bombas y granadas alquímicas / arcanas** en `equipo` con CD de granadero automática (`8 + @prof + max(@abilities.int.mod, @abilities.wis.mod)`) y nueva tabla aleatoria `AA · Bombas y granadas (Ghesh)` en `tablas`.
- **Primer lote de 36 modificaciones de Forja** y sus selectores en `ForgeApp`.

## 1.20.0 — 1.20.2 — *The Archer's Armory*

- **Nuevo catálogo de arquería**: arcos exóticos y compuestos (*Arco boomerang*, *Ballesta de mano balista*, *Arco de descarga*, etc.), munición especial (*Flechas de beso de ghast*, *Colmillo de veneno*, *Supresoras*, *Cegadoras*, *Humo*, *Cobardía*, *Mata-dragones*, *Voltaicas*, *Buscadoras*, etc.) y tabla aleatoria `special-ammo` (54 entradas).
- **Nuevas mejoras y runas de Forja**: *Cuerda silenciosa* (`aaWhisperString`), *Palas curvas* (`aaCurvedLimbs`), *Runa voltaica* (`aaVoltaic`) y *Runa buscadora* (`aaSeeker`).
- **Automatización**: dispersión en cono de 15 pies (`aaScatter`), demolición (`aaDemolish`), `2d10` perforante contra dragones en `dragonbane-crossbow` y efectos activos en flechas especiales.

## 1.18.0 — 1.19.0 — *Oriental Campaigns* y pulido de pociones/aceites

- **Compendio oriental**: armas orientales, propiedades combinadas (*Doble*, *Oculta*, *Desarmar*, *Gancho*, *Cuchilla oculta*, *Lanza oculta*, *Compartimento secreto*), material *Tamahagane* y equipo oriental.
- **Pulido de botín, aceites y pociones**: mejoras en descripciones, curación ajustada de la *Poción de curación del borracho* (`4d4 + 6`) y efectos AC5e/Midi-QOL actualizados.

## 1.17.1

- **Pulido y ampliación de *The Complete Armorer's Handbook***:
  - **Las 39 piedras rúnicas completas**: añadidas las 17 runas restantes del capítulo 2 (*Caos*, *Paso ligero*, *Indetectabilidad*, *Berserker*, *Cáliz*, *Muerte*, *Caza*, *Atrapaalmas*, *Superconductor*, *Arma sangrienta*, *Sacudetierras*, *Mimo*, *Caminadiurno*, *Apertura*, *Bastión*, *Fénix*, *Desplazamiento*, *Marca y retorno* y *Represalia*), junto con filtros exactos por tipo de arma/armadura/escudo.
  - **Correcciones fieles al reglamento**: ajustadas raridades, costes, cargas/usos diarios y efectos de las 20 runas iniciales (*Serpiente* y *Escudo elemental* Poco comunes; *Sobreescudo* Muy rara; *Fuerza de voluntad* Legendaria; *Matalobos* +2d6 radiante contra cambiaformas; *Tempestad* +1d10 relámpago; *Guerrero* inmunidad a desarmar; *Gato* visión en la oscuridad 120 pies; *Alquimista* +2 PG al beber pociones; *Volante* vuelo 60 pies).
  - **Munición especial (Cap. 1)**: añadidas *Flechas petardo*, *Flechas sombrías*, *Flechas de punta ancha* (+1d6 perforante contra objetivos sin armadura), *Dardos frenéticos* y *Dardos soporíferos*, y automatizado *Flechas bodkin* (+1 ataque contra armadura).

## 1.17.0

- **Integración de *The Complete Armorer's Handbook***:
  - **Sistema de Piedras rúnicas (*Runestones*)**: nueva pestaña **Runas** en la ventana de la Forja (`ForgeApp`), con las 20 piedras rúnicas (10 para armas y 10 para armaduras/escudos), requisito previo de la mejora *Rúnico*, sintonización automática, efectos activos/actividades en la ficha, opción de extracción, automatización en combate (daño elemental/por tipo de criatura y repetición de 1 y 2 en *Guerrero*), carpeta *Piedras rúnicas* en `equipo` y tabla aleatoria `Piedras rúnicas` en `tablas`.
  - **5 materiales especiales nuevos**: *Madera oscura* (quita Pesada y reduce el peso a la mitad), *Cristal profundo* (canalizador), *Piel de dragón* (selector de resistencia elemental), *Maderaférrea* (inmune al fuego y conjuros de metal) y *Seda sombría* (ventaja en Sigilo en luz tenue u oscuridad), con sus respectivos recursos en `equipo` y en la tabla `Lingotes de forja`.
  - **12 mejoras de Forja nuevas (sin duplicar las existentes)**: *Templada* (3 niveles escalables por categoría de armadura), *Transpirable*, *Aislada*, *Arnés de escalada*, *Decorada*, *Silenciada* (elimina desventaja en Sigilo), *Liberación rápida*, *Reforzada*, *Rúnico*, *Con aletas*, *Dentada* (+1d4 cortante automático salvo constructos/no muertos) y *Superior* (aumenta en 1 tamaño el dado de daño del arma hasta 1d12), todas con sus kits de taller en `equipo`.
  - **Nuevos escudos y herramientas**: *Escudo cometa* (+2 CA, Fue 13), *Escudo torre* (+3 CA, Fue 15, aviso al intentar ataques de oportunidad) y *Herramientas de herrero rúnico*.

## 1.16.1 — Pulido de contenedores y compatibilidad dnd5e 6.1 en `paquetes`

- **Creación ordenada en `syncPack` (`scripts/packs.mjs`)**: Crea primero los documentos raíz (contenedores) y después los documentos con `system.container`, garantizando el enlazado limpio al sincronizar el compendio.
- **Esquema nativo `ContainerData` (`scripts/build.mjs`)**: Actualizado `system.capacity` al formato nativo de `dnd5e 6.x` (`weight: { value: 300, units: "lb" }`).
- **Correcciones en objetos de paquetes (`scripts/data/packs.mjs`)**: 10 usos en `healer-kit` (`autoDestroy: false`), subtipos de herramienta (`game`, `music`, `""`), `throwing-rock` como consumible estándar y `moonrod` sin plantilla de área al activarse.

## 1.16.0 — 40+ Equipment Packs (nuevo compendio `paquetes`)

- **Nuevo compendio `paquetes` (`Armas Ampliadas · Paquetes de equipo`)**:
  - **43 paquetes en contenedores reales (`type: "container"`)**: 5 paquetes iniciales alternativos, 23 paquetes de clase/trasfondo, 8 lotes de armas y armaduras y 7 lotes raciales, cada uno con todos sus objetos enlazados mediante `system.container`.
  - **Integración con el catálogo del módulo**: Reemplaza armas, armaduras, escudos y equipo táctico por las versiones automatizadas del módulo (*Rodela*, *Escudo con pinchos*, *Escudo de embestida*, *Malla con placas*, *Cueros de claro*, *Daga de parada*, *Bastón herrado*, *Arco de caza*, *Ballesta picaresca*, *Abrojos dentados*, *Cepo de hierro*, *Aceite de brillo argénteo*, *Aceite de piedra de afilar*, *Kit de reparación de armero*, etc.).
- **4 objetos nuevos en `equipo`**: *Vara lunar* (`moonrod`), *Ropa de invierno* (`winter-clothing`), *Equipo de monta completo* (`horse-kit`) y *Kit de cuerdas* (`rope-kit`).

## 1.15.1 — Pulido profundo de la Forja y motor de daño

- **Pestaña *Materiales* (`scripts/apps/forge-app.mjs`)**: Añadido el recuadro informativo con las reglas de cada material (*Adamantina*, *Plata*, *Hierro frío*, *Mithral*, *Acero oscuro*, *Obra maestra*) antes de forjar.
- **Deduplicación de *Hierro frío* (`scripts/engine/damage.mjs`)**: Si tanto el arma como la munición poseen `aaColdIron`, el `+1d4` adicional contra feéricos se aplica una sola vez.
- **Conflictos en mejoras de armas (`scripts/upgrades.mjs`)**: Declarada incompatibilidad mutua entre `aaStrengthened` y `aaLightened` / `aaFinesseConv` en armas para evitar que se anulen propiedades al forjar.

## 1.15.0 — Refuerzo de la Forja: materiales, mejoras de maestro armero y consumibles de taller

- **2 nuevos materiales especiales (`scripts/materials.mjs`, `FORGE_LOOT`)**:
  - **Hierro frío** (`coldIron`, `+200 po` en armas cuerpo a cuerpo y cada 10 piezas de munición): propiedad `aaColdIron`, supera resistencias de feéricos e infernales e inflige `+1d4` adicional contra feéricos en `damage.mjs`.
  - **Acero oscuro** (`darksteel`, `+1.500 po` en armaduras): propiedad `aaDarksteel` con efecto activo nativo (`transfer: true`) de resistencia al daño de rayo.
- **5 nuevas mejoras de maestro armero (`scripts/upgrades.mjs`, *A Travelling Merchant's Account*)**:
  - *Equilibrio afilado* (`aaKeenBalance`, `+1` ataque), *Impacto pesado* (`aaHeavyStriking`, `+1` daño), *Filo perforacorazas* (`aaArmorSetEdge`, `+2` daño contra enemigos con armadura equipada), *Vuelo certero* (`aaTrueFlight`, ignora desventaja a largo alcance) y *Conversión sutil* (`aaFinesseConv`, añade `fin` a armas ligeras), todas con sus respectivos kits en `FORGE_LOOT`.
- **4 consumibles/herramientas de taller y nueva tabla de botín (`scripts/data/gear.mjs`, `scripts/build.mjs`)**:
  - Añadidos *Aceite de brillo argénteo*, *Aceite de piedra de afilar*, *Bolsa de cargas de pólvora* y *Kit de reparación de armero*.
  - Añadida la tabla `potions-poisons` (*Pociones, aceites y venenos*) en `buildTables()` e incluidos `cold-iron-ingot` y `darksteel-ingot` en `forge-ingots`.

## 1.14.0 — What They Don't Tell You About Magic Items (MrRhexx Games)

- **Nueva pestaña *Arcano* en la Forja (`scripts/data/arcane.mjs`, `scripts/arcane.mjs`, `scripts/apps/forge-app.mjs`)**:
  - **28 encantamientos permanentes**: 15 para armas (10 menores y 5 mayores), 5 para armaduras, 6 para escudos y 2 para munición, respetando el límite de `2 menores` o `1 menor + 1 mayor` por objeto.
  - **Mejora por niveles**: permite subir de nivel (por ejemplo `+1` → `+2` → `+3`, `1d4` → `2d6` → `3d8`, `RD 3` → `4` → `5`) pagando únicamente la diferencia de oro.
  - **Tiempo de encantamiento y Desencantar**: calcula los días necesarios (`100 po/día` base, `200 po/día` con competencia en Arcano, `300 po/día` con experiencia o encargo) e incluye la acción **Desencantar (`3.000 po`)** para restaurar el objeto a su estado mundano.
- **Automatización en combate (`attack.mjs`, `damage.mjs`, `util.mjs`)**:
  - *Mejora de arma / escudo / munición*, *Vínculo con arma* (`ret` + actividad), *Foco de arma*, *Extender* (`+5 pies`), *Crítico mejorado* (`19-20` y aviso al superar CA en `10+`), *Crítico brutal* (acumulable), *Poder mágico* (`1d4/2d6/3d8`), *Azote de criaturas* (`+3d8`), *Hiriente*, *Armadura endurecida* (convierte críticos en impactos normales), *Reducción de daño* e *Invulnerabilidad*.
- **33 consumibles nuevos en `Equipo` (carpetas *Pociones y aceites* y *Venenos*)**:
  - Pociones de curación, **Pociones de maná** (`1d4+1`, `2d4+2`, `4d4+4`), pociones y aceites mágicos (*Invisibilidad*, *Velocidad*, *Vuelo*, *Heroísmo*, *Agudeza*, etc.) y 14 venenos (herida, contacto, inhalación e ingestión) con sus salvaciones, daños y estados automáticos.

## 1.13.1 — Pulido y automatización de virotes y ballestas (Monster Hunter's Armory)

- **Automatización en combate**:
  - *Virote perforante* (`piercing-bolt`): suma `+1` al ataque contra objetivos con armadura en `onBuildAttack`.
  - *Virote de precisión* (`precision-bolt`): reduce en 1 el umbral de golpe crítico en `onBuildAttack`.
  - *Virote de punta ancha* (`broadhead-bolt`): añade `1d4` cortante en `system.damage.base` (`replace: false`).
  - *Ballesta de asesino* (`assassins-crossbow`): suma `+1d6` perforante contra objetivos sorprendidos (`surprised`) en `onPreDamage`.
- **Actividades nativas en munición**: Añadidas actividades dnd5e a *Virote explosivo* (radio 5 pies, DES CD 12, `1d6` fuego), *Virote de metralla* (cono 15 pies, DES CD 12, `1d6` perforante), *Virote de cebo* (radio 30 pies, SAB CD 12) y *Virote sangrante* (`1d4` necrótico al inicio del turno).
- **Manual y Equipo**: Añadidas las etiquetas de origen de todos los suplementos a `BOOK` en `manual.mjs` y `affects: "creature"` en *Bomba aturdidora*.

## 1.13.0 — Monster Hunter's Armory & From Wrists to Fists 2.0

- **31 objetos nuevos sin duplicar el catálogo previo**:
  - *Monster Hunter's Armory (Anniversary Edition)* (Jani Hietikko): 4 armas marciales c/c (*Messer de plata caballeresco*, *Langmesser de acero caballeresco*, *Katzbalger de plata picaresco*, *Sable largo de plata hechicero*), 3 ballestas especializadas (*Ballesta caballeresca*, *Ballesta picaresca*, *Ballesta de asesino*), 7 virotes especiales, 2 armaduras (*Casaca corta de cazador*, *Jubón acuchillado picaresco*), 9 bombas alquímicas y el *Kit de conservación*.
  - *From Wrists to Fists 2.0*: 5 armas simples c/c (*Puño americano con hoja*, *Puño americano con púas*, *Vendas de combate*, *Cesto con púas*, *Abanico de acero*).
- **Nuevas propiedades**:
  - *Desgarradora* (`aaCrippling`): suma automáticamente el modificador secundario de Fuerza o Destreza a las tiradas de daño en `onPreDamage` y `onBuildDamage` (idempotente frente a `rebuild()`).
  - *A quemarropa* (`aaPointBlank`): aviso en `onBuildAttack` indicando que no sufre desventaja al atacar a 5 pies de un enemigo.
- **Estados en `buildGear()`**: Soporte nativo para efectos `stunned` (`icons/svg/daze.svg`) y `poisoned` (`icons/svg/poison.svg`) en bombas y equipo consumible.

## 1.12.2 — Corrección de ID de actividad en Escudo arrojadizo

- **ID de 16 caracteres exactos (`aaThrowShield000`)**: Corregido `DataModelValidationError` en *Escudo arrojadizo* al sincronizar el compendio `armaduras` en Foundry v14.

## 1.12.1 — Tipos de munición completos y automatizaciones de Arco de gran tensión / Frasco de pólvora

- **Munición asignada al 100% de las armas con `amm`**: Añadidas las 25 armas a distancia y de fuego recientes a `AMMO_FOR` en `scripts/build.mjs` (`arrow`, `crossbowBolt`, `blowgunNeedle`, `slingBullet`, `firearmBullet`, `shotgunShell`).
- **Automatización de *Arco de gran tensión* (`heavy-draw-bow`)**: Suma automáticamente `@abilities.str.mod` a las tiradas de ataque y daño (de forma idempotente frente a `rebuild()` de AC5e).
- **Automatización de *Frasco de pólvora de precisión* (`fine-powder-flask`)**: Reduce en 1 (mínimo 0) la puntuación de pifia (`aaMisfire`) en `guns.mjs` mientras el personaje lo lleve en su inventario.

## 1.12.0 — The Fighter's Manual, Zachary Tounzen & A Travelling Merchant's Account

- **78 objetos nuevos sin duplicar el catálogo previo**:
  - *The Fighter's Manual of Exotic Weapons* (3 armas exóticas): *Mayal funesto*, *Drakkar* y *Espada de doble filo*.
  - *Exotic Weapons — Zachary Tounzen* (7 armas exóticas): *Guantelete con hoja*, *Godendag*, *Gythka*, *Pico de cuervo* (contundente/perforante), *Hoja de resorte*, *Chakcha* y *Arco de gran tensión*.
  - *A Travelling Merchant's Account of Traditional & Exotic Weapons* (54 armas simples, marciales, exóticas y de fuego tempranas, 11 municiones especializadas y 3 accesorios de pólvora).
- **Propiedad *Letal* (`aaLethal`) automatizada**: Amplía el rango de crítico a `19-20` (o `18-20` si ya estaba ampliado) directamente en `onBuildAttack()`.
- **Citas de fuente exactas**: Añadidas etiquetas de origen para los 5 suplementos recientes en `build.mjs` y actualizado el *Manual* del compendio.

## 1.11.2 — Pulido de Escudo arrojadizo y compatibilidad v14 de Aspis

- **Actividades completas en *Escudo arrojadizo***: Añadida la actividad *Lanzar escudo* (`aaThrowShield00000`, acción, alcance `20/60 pies`, `1d6` cortante + FUE) y *Golpe de vuelta* (`aaReturn00000000`) en `buildArmor()`, además de su icono en el HUD.
- **Efecto de cobertura de *Aspis* nativo para Foundry v14**: Sustituido `mode` por `aeChange` (`type` en v14 / `mode` en v13) en `buildArmor()`.

## 1.11.1 — Nuevas mejoras de forja y kits físicos (Clockwork Dragon)

- **3 nuevas mejoras permanentes en la Forja (`scripts/upgrades.mjs`)**:
  - *Sigilosa* (`aaCovert`, 35 po, 3 días): silenciador para armas a distancia y de pólvora.
  - *Retorno* (`aaReturn`, 25 po, 2 días): cadena de agarre para armas arrojadizas (`thr`), añadiendo automáticamente la actividad *Golpe de vuelta* (`aaReturn00000000`) al aplicarse.
  - *Brutal* (`aaBrutal`, 50 po, 5 días): contrapeso cuerpo a cuerpo que suma +1 dado en críticos.
- **Kits físicos en `Equipo` y tabla `Botín de Herrero y Armero`**: Añadidos *Silenciador de cañón* (`kit-covert`), *Cadena de agarre* (`kit-return`) y *Contrapeso brutal* (`kit-brutal`) con iconos verificados del núcleo de Foundry.

## 1.11.0 — Clockwork Dragon's Expanded Armory & Exotic Weapons (Heath Harris)

- **41 armas nuevas** (sin duplicar las ya presentes en el catálogo):
  - *Clockwork Dragon*: *Cuchilla de carnicero*, *Garras de combate*, *Machete* (+1 dado automático contra criaturas planta), *Daga de puño*, *Garfio de escalada*, *Porra*, *Bastón-hoja*, *Bastón-espada* (doble tipo cortante/contundente), *Kpinga*, *Garrote*, *Urumi*, *Yo-yo de combate*; armas avanzadas (*Puño de batalla*, *Hacha sierra*, *Cortadora rotatoria*, *Espada sierra*, *Martillo balístico*, *Mandíbula mecánica*, *Porra eléctrica*, *Bastón-pistola*, *Pistola de palma*, *Rifle de ráfaga*, *Escopeta recortada*, *Aturdidor eléctrico*) y etéricas (*Puño arcano*, *Látigo de maná*, *Sable de conjuros*).
  - *Exotic Weapons (Heath Harris)*: *Akanabo*, *Daga doble*, *Urgosh enano*, *Espadas gancho*, *Garra de hierro*, *Látigo de nueve secciones*, *Dardo con cuerda*, *Taiaha*, *Hojas asta de ciervo*, *Punzones Emei*, *Ikwa*, *Espada ancha de nueve anillos*, *Hacha de petos* y *Ruedas de viento y fuego*.
- **6 armaduras y 3 escudos nuevos**: *Tejido sombrío*, *Seda drow*, *Piel mimética*, *Láminas de madera*, *Tejido explosivo*, *Placas de quitina*, *Escudo de embestida*, *Escudo plegable* y *Escudo arrojadizo*.
- **Manual e iconos**: Actualizado el *Manual* con los 7 suplementos del módulo y asignados iconos verificados del núcleo de Foundry a los 50 objetos nuevos.

## 1.10.11 — Aviso de alcance en Desmontable y Manual actualizado

- **Aviso en tarjeta de ataque para *Desmontable* (`aaSplit`)**: Tanto el modo *Separada* como la actividad *Mano torpe (separada)* muestran en la tarjeta el recordatorio de que el arma pierde *Alcance* (5 pies) mientras está separada.
- **Manual del compendio**: Actualizada la fila de *Separada* con la explicación del ataque adicional *Mano torpe (separada)* y *Lucha con dos armas*.

## 1.10.10 — Combate con dos armas en Desmontable (Split)

- **Actividad de mano torpe para *Desmontable* (`aaSplit`)**: Añadida la actividad adicional `aaSplitOffhand00` (*Mano torpe (separada)*, acción adicional) a *Hacha abanico* y *Cadena con pinchos* con el dado de separación (`1d6`) sin `@mod` por defecto, sumando `@mod` automáticamente con el estilo *Lucha con dos armas* o la propiedad *Diestra* (`aaNimble`).
- **HUD**: Añadido icono propio para `aaSplitOffhand00` en el panel de armas.

## 1.10.9 — Seguimiento de modo en armas versátiles puras

- **Respaldo de `Versátil` (`twoHanded`) en armas sin propiedades `aa*`**: `onBuildAttack` registra el `attackMode` seleccionado antes de filtrar por `touched(item)`, reforzando el cambio al dado versátil en diálogos con `Midi-QOL` / `AC5e`.

## 1.10.8 — Pulido general de modos de daño, salvaciones y ApplicationV2 en v14

- **Todos los modos de daño resistentes a AC5e / `rebuild()`**: *Ráfaga* (`aaVolley`), *Afianzado* (`aaSteady`), *Separada* (`aaSplit`), *Chatarra* (`aaJunk`) y *Con ki* (`aaKi`) ahora usan la misma lógica idempotente que *Con impulso* y *Versátil* en `onPreDamage` y `onBuildDamage`.
- **Resolución de actor en `rollSavingThrow` (`aaDistracting`)**: `onSaveRolled` admite tanto `subject` directo como `subject.actor`.
- **`ApplicationV2.render({ force: true })` en la Forja**: Actualizada la apertura de `ForgeApp` a la firma estándar de `ApplicationV2` en Foundry v13/v14.

## 1.10.7 — Efectos activos nativos de Foundry v14 y diálogos de armas de pólvora

- **Efectos activos sin avisos de obsolescencia en v14**: Añadido `aeChange` / `aeTypeOf` en `scripts/engine/util.mjs` y actualizado `ac.mjs`, `onhit.mjs` y `spells.mjs` para usar `type` (`"add"`, `"override"`) en Foundry v14 manteniendo `mode` numérico en Foundry v13.
- **Armas de pólvora en diálogos de `dnd5e 6.1`**: `guns.mjs` ahora resuelve `process.config.subject` en `onGunBuildAttack` y `rolls[0].options.attackMode` en `onGunRolled` para asegurar el rango de pifia y el gasto de 2 disparos en *Doble carga* (`aaDoubleDecked`).

## 1.10.6 — Corrección definitiva de Con impulso (Momentum) en v14 + Midi-QOL + AC5e

- **Lectura de `process.config.subject` en diálogos de dnd5e 6.1**: `onBuildAttack` y `onBuildDamage` ahora resuelven el arma y el actor tanto desde `process.subject` como desde `process.config.subject` (estructura de `RollConfigurationDialog` en dnd5e 6.1 / Foundry v14).
- **Prioridad del modo elegido frente al modo por defecto**: En armas a dos manos con *Con impulso* (como *Gran hacha* o *Mazo*), si `Midi-QOL` pasa `twoHanded` por defecto al daño, prevalece el modo `aaMomentum` recién tirado o guardado en la bandera `dnd5e.last.<actividad>.attackMode`.
- **Aplicación idempotente en `postBuildDamageRollConfig`**: El aumento de dados de *Con impulso* (p. ej. `1d12` → `2d12`) y *Versátil* se aplica también en `onBuildDamage` de forma idempotente, resistiendo reconstrucciones del diálogo por parte de `AC5e` (`rebuild()`) y `_finalizeRolls()` sin duplicar dados.

## 1.10.5 — Iconos verificados del núcleo de Foundry VTT

- **Eliminados todos los 404 de imágenes**: Sustituidos los 87 iconos con rutas no existentes de *Expanded Armoury*, materiales/runas/kits de forja, equipo táctico, *Expanded Armory and Gear* y *Tablas de botín* por iconos reales y verificados del núcleo de Foundry VTT.

## 1.10.4 — Corrección de pestañas de la Forja en Foundry v14

- **Cambio de pestañas sin errores**: Renombrada la acción de las pestañas de la Forja de `tab` a `switchTab` para evitar el conflicto con la acción nativa `tab` de `ApplicationV2` en Foundry v14 (*You must pass both the tab and tab group identifier*).

## 1.10.3 — Corrección de Con impulso (Momentum) en Midi-QOL y dnd5e 6.1

- **Modo final al tirar ataque (`rollAttackV2`)**: Al cambiar el selector de modo en el diálogo de ataque a *Con impulso* (`aaMomentum`) o *Versátil* (`twoHanded`), el modo elegido queda registrado al completarse la tirada de ataque y prevalece en la tirada de daño aunque Midi-QOL pase el modo inicial por defecto (`oneHanded`).
- **Sustitución de dado en fórmulas combinadas**: `onPreDamage` ahora reemplaza el dado inicial tanto si `parts` viene separado (`["1d12", "@mod"]`) como si viene combinado (`["1d12 + @mod"]`) o sin la marca `r.base`.

## 1.10.2 — Aspis en HUD y avisos de ataque

- **HUD del token**: Añadido icono y etiqueta de estado activa (*Cobertura ¾ (+5 CA)*) para el escudo *Aspis*.
- **Motor de ataque**: Añadidos avisos automáticos al atacar a un objetivo cubierto tras un *Aspis* o al atacar mientras estás cubierto tras él.

## 1.10.1 — Automatización de Aspis y doble tipo de daño en Jian / Brazalete

- **Escudo *Aspis* automatizado**: Añadida la actividad *Cubrirse tras el Aspis (¾)* (acción adicional) con efecto automático (`+5 CA`, `+5` salvaciones de Destreza y mitad de velocidad durante 1 asalto).
- **Doble tipo de daño nativo**: *Brazalete con garras* y *Jian* ahora ofrecen directamente la elección entre daño perforante y cortante en la tirada de dnd5e.
- **Manual**: Añadido *Aspis* a la lista de escudos especiales de la página *Armaduras y escudos*.

## 1.10.0 — Expanded Armory and Gear Vol. 1 & 2

- **10 armas nuevas** (sin duplicar las ya presentes en el catálogo): *Brazalete con garras*, *Mandoble colosal* (`2d8`, requiere FUE 20), *Jitte*, *Kama*, *Nekode*, *Jian*, *Kopis*, *Hacha doble orca*, *Hoja anular* y *Boleadoras*.
- **1 escudo nuevo**: *Aspis* (`+3 CA`, Pesado, cobertura de tres cuartos como acción adicional).
- **6 objetos de equipo y paquetes nuevos en *Equipo***: *Cuchillas de armadura* (con actividad de daño `3` cortante al apresar), *Alambre metálico flexible* y 4 paquetes de equipo (*Cazarrecompensas*, *Detective*, *Ninja* y *Explorador de campo*).
- **Botín y Manual**: Actualizada la tabla *Equipo de Aventura y Bombas* (`1d16`) y el listado de libros en el *Manual*.

## 1.9.1 — Aceite de armero automático y Manual al día

- **Reparación automática con *Aceite de armero***: Al reparar un arma de fuego encasquillada (desde el HUD o la tarjeta del chat), si llevas *Aceite de armero* en el inventario, consume 1 unidad y limpia el fallo automáticamente sin pedir prueba de herramientas.
- **Manual del módulo actualizado**: Añadida la documentación del botín físico de forja, las 5 *Tablas de botín* y el desplegable *Propiedades ampliadas* en Tidy 5e y dnd5e.

## 1.9.0 — Nuevo equipo táctico, munición especializada e iconos de forja

- **6 nuevos objetos en el compendio *Equipo*** (con actividades y efectos automáticos):
  - *Bomba cegadora* (salvación de CON o Cegado), *Frasco de escarcha* (`4d4` frío y `-10` pies), *Cepo de hierro* (`1d8` perforante y Apresado), *Abrojos dentados* (`1d4` perforante), *Cuerno de pólvora negra* y *Aceite de armero*.
- **Kit de templado maestro (`masterwork-kit`)**: Nuevo material de forja en *Materiales y kits de forja* que descuenta `100 po` al convertir un arma en *Obra maestra*.
- **3 nuevas municiones en el compendio *Munición***: *Flechas romas (20)* (contundente), *Flechas incendiarias (10)* (`+1d4` fuego) y *Virotes de agarre (5)*.
- **Iconos dedicados para toda la forja**: Asignados iconos propios del núcleo de Foundry a los 34 materiales, runas y kits de forja y a los 9 objetos nuevos.
- **Tablas de botín ampliadas**: Añadida la 5.ª tabla *Munición Especializada y Táctica* (`1d5`) y actualizadas *Lingotes y Materiales* (`1d8`) y *Equipo de Aventura y Bombas* (`1d14`).

## 1.8.0 — Tablas de botín (RollTables)

- **Nuevo compendio `Tablas de botín` (`packs/tablas`)**: Añadidas 4 tablas aleatorias enlazadas por UUID a los objetos del compendio *Equipo*:
  - *Botín de Herrero y Armero* (`1d18`)
  - *Botín de Arcanista: Núcleos y Runas (E)* (`1d12`)
  - *Lingotes de Materiales Especiales* (`1d6` ponderada: Plata 1–3, Adamantina 4–5, Mithral 6)
  - *Equipo de Aventura y Bombas* (`1d8`)

## 1.7.4 — HUD dinámico de Desbloquear y detalles en Munición

- **Botón dinámico en el HUD**: Cuando una armadura *Bloqueable* está cerrada (`armorLocked`), el botón del HUD cambia a *Desbloquear armadura*.
- **Detalles en la pestaña Munición de la Forja**: Muestra el tipo de daño y compatibilidad con lanzallamas antes de fabricar munición especial.

## 1.7.3 — Seguridad en armadura Bloqueable y stock en Forja

- **Limpieza automática al desequipar**: Si desequipas o retiras una armadura *Bloqueable* mientras estaba cerrada, el efecto de bloqueo (`+5 CA`, velocidad `0`, incapacitado) se retira automáticamente.
- **Stock visible en la Forja**: La vista previa indica cuántas unidades de kits, lingotes o runas tienes en el inventario (`×N`).

## 1.7.2 — Púas de armadura directas y selectores de Forja

- **Púas de armadura (`aaSpikedArmor`)**: La actividad pasa a ser una tirada de daño directa (`1d4 + FUE` perforante) al empujar o agarrar, sin pedir tirada de ataque.
- **Selectores de la Forja**: Muestran `(equipada)` junto a las piezas equipadas y ocultan el selector *Modo* al consumir una Runa de encantamiento del inventario.

## 1.7.1 — Runas de encantamiento (E) como botín

- **10 Runas de encantamiento (E)** añadidas a *Materiales y kits de forja* en el compendio *Equipo*: si el personaje tiene la runa en su inventario, la Forja la consume automáticamente sin cobrar oro ni exigir conjuros o herramientas de herrero.
- **Caparazón blindado (`Shellskin`)**: Configurado con `aaBolstered: 2` automático.

## 1.7.0 — Materiales y kits de forja en el compendio Equipo

- **23 objetos físicos de forja** añadidos a la carpeta *Materiales y kits de forja* del compendio *Equipo* (3 lingotes especiales + 20 kits de mejora de *Expanded Armoury*) listos para botín o tiendas.
- **Consumo automático en la Forja**: Detecta y consume lingotes o kits del inventario en lugar de cobrar oro.

## 1.6.4 — Propiedades plegables en Tidy 5e y dnd5e

- **Sección plegable en hojas de objeto**: Las propiedades adicionales no marcadas de *Armas Ampliadas* se agrupan en un desplegable (*Propiedades ampliadas*), manteniendo visibles arriba las que ya están activas (compatible con Tidy 5e Sheets y la hoja estándar).

## 1.6.3 — Manual del compendio actualizado

- **Guía interna ampliada**: La página de *Manual* documenta *Expanded Armoury*, el modo *Doble carga* y las mejoras de los 6 oficios en la pestaña *Mejoras* de la Forja.

## 1.6.2 — Etiquetas de nivel, HUD y consumo en Doble carga

- **Etiquetas legibles y HUD**: *Reforzada (+1/+2/+3)*, *Aligerada (-1/-2/-3)*, *Camuflada* (con terreno) y *Elemental/Exótica* muestran sus valores; el HUD muestra *Con pinchos*, *Bloqueada* y *Equilibrada inactiva*.
- **Doble carga**: Disparar en modo *Doble carga* consume 2 proyectiles cuando hay capacidad registrada.

## 1.6.1 — Pulido de automatización y lógica de Forja

- **Automatización en combate**: *Parada reactiva* aplica `+2 CA` hasta el inicio de tu próximo turno; *De precisión (Mira)* aplica `-1 CA` tras disparar; *Sangrante* expira al inicio del turno del objetivo; sacar 1 natural con *Incandescente* o *Gélida* avisa en el chat.
- **Lógica de Forja**: *Reforzada* en arma añade *Pesada* y retira *Sutil/Ligera*; *Aligerada* y *Parada reactiva* reducen un paso el dado de daño; *Incandescente* y *Gélida* pasan a la pestaña *Mejoras* (Arcanista).

## 1.6.0 — Forjadora y Encantamientos (4 pestañas) y armaduras automatizadas

- **Pestaña *Mejoras* en la Forja**: Permite aplicar propiedades de *Expanded Armoury* (Herrero, Arquero/Flechero, Arcanista, Armero, Peletero y Maestro armero) con costes, días de trabajo, niveles (`+1/+2/+3`) y selector de terreno.
- **Automatización de armaduras**: *Reforzada*, *Aligerada*, *Enchapada*, *Eslabonada*, *Encuerada*, *Camuflada*, *Con bolsillos*, *Equilibrada* (`FUE`/`DES`), *Con pinchos*, *Bloqueable* y *Arraigada* aplican sus efectos y actividades al equiparse.

## 1.5.0 — Expanded Armoury

- **17 armas adaptadas de Expanded Armoury** al estándar de *Expanded Weapons & Armor* (evitando colisiones con el catálogo previo):
  - **Simples c/c y distancia**: Facón (*Shiv*), Pernach, Pica de lezna (*Awl pike*), Chakram (con Retorno y Sangrante), Arco corto protegido y Ballesta ligera con bayoneta.
  - **Marciales y Avanzadas**: Bastón espada (*Swordstaff*, doble extremo `1d8` cortante / `1d6` contundente), Partesana, Espada de parada, Arco largo con mira, Ballesta pesada con bípode y la avanzada **Ballesta de mano doble** (`Double-decked`).
  - **5 Exóticas únicas**: Tantō, Katana dentada, Espada de caballero, Guadaña dentada y Cerbatana de dardos.
- **15 armaduras nuevas**: 4 ligeras, 4 medias, 4 pesadas y 3 especiales (*Piel de medianoche*, *Piel de centinela* y *Caparazón blindado* con acción de Bloqueo `+5 CA`).
- **20 propiedades nuevas automatizadas**: *Sangrante*, *Gélida* (sin reacciones y `-5` pies al impactar), *Incandescente* (`+1` dado de fuego), *Reforzada* (`+1` daño), *Aligerada*, *Parada reactiva*, *Doble extremo*, *De precisión* (`+1` ataque), *Con bayoneta*, *Doble carga* (`-2` ataque, 2 disparos) y las 10 propiedades de armadura (*Acorazada*, *Enchapada*, *Eslabonada*, *Encuerada*, *Camuflada*, *Con bolsillos*, *Equilibrada*, *Con pinchos*, *Bloqueable*, *Arraigada*).
- **Forja**: Añadidos los encantamientos arcanos *Incandescente* (`40 po`) y *Gélida* (`30 po`).

## 1.4.5 — Registro de novedades al actualizar

- **Aviso automático de actualización**: Al entrar el DJ por primera vez tras instalar una nueva versión, el módulo muestra un resumen discreto en el chat (susurrado al DJ) con los cambios de esa versión.
- **Sincronización de versión**: `VERSION` en `constants.mjs` sincronizado con `module.json` para que las migraciones y avisos de actualización detecten cada cambio de versión.

## 1.4.4 — Soporte completo para Tidy 5e Sheets y respaldo de modo

- **Momentum en Tidy 5e Sheets**: El bloque **Daño con impulso (Momentum)** (`Number / Die / Bonus`) ahora se inyecta también en hojas de **Tidy 5e Sheets** (`renderApplicationV2`, `tidy5e-sheet.renderItemSheet` y campos `data-tidy-field`), con el mismo estilo de sección `<fieldset>` que `VERSATILE`.
- **Memoria de modo entre ataque y daño (`lastAttackMode`)**: Si atacas en modo **Con impulso (`aaMomentum`)** o **Versátil (`twoHanded`)** y el diálogo o Midi-QOL omite `attackMode` en `preRollDamageV2`, el motor recuerda el último modo elegido en ese arma y aplica el dado correcto.

## 1.4.3 — Respaldo de Versátil y paso directo de modo

- **Respaldo de Versátil (`twoHanded`)**: Si usas un arma con `Versátil` en modo a dos manos y el dado no cambió automáticamente en la tirada de daño, el motor aplica `system.damage.versatile`.
- **Tiradas rápidas desde el HUD**: `attackWith()` pasa `attackMode` directamente a `activity.use({ event, attackMode })`.

## 1.4.2 — HUD compacto y compatible con BG3 Inspired HUD

- **Compatibilidad con BG3 Inspired HUD (`bg3-hud-core` + `bg3-hud-dnd5e`)**: El panel de armas detecta la barra de BG3 y se posiciona automáticamente encima de `#bg3-hotbar-container` sin tapar botones.
- **Modo compacto en pastilla**: Nuevo ajuste **Estilo del panel de armas (`hudMode`)** (`Automático`, `Siempre compacto`, `Siempre desplegado`) que arranca colapsado como una barra mínima con retrato, CA, contador/alertas de armas y acceso a la Forja.
- **Arrastrable y reanclable**: Arrastra la cabecera del HUD para moverlo donde prefieras y haz doble clic para devolverlo a su posición automática.

## 1.4.1 — Daño con impulso (Momentum) editable como Versátil

- **Campo de daño en la hoja del arma**: Al activar la propiedad **Con impulso (`aaMomentum`)**, aparece un selector de dados (`Dados / Dado / Bonus`) que guarda `flags.armas-ampliadas.props.aaMomentum` (con pre-relleno automático de `+1 dado` si estaba vacío).
- **Respaldo automático en daño**: Si atacas en modo `Con impulso` con un arma personalizada sin fórmula manual, añade automáticamente `+1 dado` sobre el daño base.

## 1.4.0 — The Asinine Armory

- **56 armas nuevas** de Asinine sobre la base de Expanded: 8 simples y 12 marciales cuerpo a cuerpo, 2 avanzadas
  cuerpo a cuerpo (Bola y cadena, Rueda de cuchillas), 5 simples y 4 marciales a distancia (naipes, bumerán,
  tirachinas, lanzagarfios, pistola de dardos, garra extractora, pistola de corcho) y 14 avanzadas a distancia: la
  Balista de mano y 13 armas de fuego (pistolas hidra y armónica, revólveres de cadena y de percusión, lanzagranadas,
  fusil arponero, escopeta hidra, pistola giro, fusiles Nock, de manivela y de torreta, lanzallamas y cañón).
- **11 exóticas más** con nombre propio, de las que ya estaban en Expanded o Galore: Guadaña de mies, Porra de mango
  lateral, Tekko, Cuchilla de muñeca, Guadaña de batalla, Shuang gou, Wakizashi, Berdysh, Huitzauhqui, Hira-shuriken y
  Fukiya.
- **13 palabras clave** como propiedades, con icono, regla y automatización: A medida (actividad Reconfigurar que pide
  el tipo de daño), Sujeta (desventaja en Juego de manos con un efecto; la tarjeta de Desarmar avisa de que no se la
  pueden quitar), Escudo (+n a la CA con un efecto, si no llevas escudo), Acorralar (tu Atletismo y tarjeta enfrentada),
  Explosiva, Gancho, Elevar y Retorno (actividades), Chatarra (modo «Con chatarra»), Retroceso (aviso en la tirada),
  Munición viva, Munición especial y Subacuática.
- **Munición nueva** (subtipos propios y carpetas): cartuchos de fusil, cartuchos de escopeta, granadas de lanzador,
  balas de cañón, virotes de balista y arpones.
- **Munición especial**: 12 tipos (de asedio, de aguja, trituradora, explosiva, criogénica, de choque, de eco, ácida,
  psiónica, silbante, consagrada, de entropía) que cambian el tipo de daño de las armas con «Munición especial». Se
  hacen en la Forja, al precio del libro por caja; el lanzallamas sólo admite las que valen para él.
- Las armas de fuego de Asinine se arreglan como dice su libro: una acción con herramientas, sin prueba.
- Armas de monje: las de la lista sugerida del libro.
- **Ajustes del módulo** a Asinine, marcados en cada descripción y en la página «Asinine» del manual: lo que rompía la
  escala (nudilleras de 2d6, espada ligera de 1d12, katar de 2d6…) baja de dado, sube de categoría o pierde algo; las
  armas de fuego quedan como el libro.
- Manual: página «Asinine», modo «Con chatarra», munición especial en la Forja.

## 1.3.0 — Armour, Items, and Weapons Galore

- **60 armas nuevas** de Galore sobre la base de Expanded: 4 simples, 30 marciales cuerpo a cuerpo, 5 avanzadas cuerpo
  a cuerpo (Claymore, Hacha abanico, Kanabō, Hacha masakari, Cadena con pinchos), 2 marciales a distancia (Ballesta de
  mano de repetición, Kunai) y 5 armas de fuego avanzadas (Arcabuz, Cañón dracónico enano, Pistola de chispa de cuatro
  cañones, Carabina, Mosquete estriado).
- **Categoría Exótica** con su competencia «Armas exóticas» (o la marcial, con el ajuste del mundo): las 14 armas de
  Galore que ya estaban en Expanded entran como variantes únicas con nombre propio (Puño americano, Guadaña de
  segador, Espada ropera, Espada de mano y media, Espada de cazoleta, Uchigatana, Sapara, Hacha de doble hoja, Arco de
  cuerno, Arco de guerra, Chu-ko-nu, Mosquetón, Pistola de chispa, Shuriken), y los escudos como Rodela de acero y Pavés.
- **16 propiedades de Galore**: Arma de monje, Capacidad, Fallo, Recarga, Exigente, Asta, Obra maestra, Ráfaga,
  Afianzada, Ki, Desmontable, Sutil a una mano, Doble, Trampa, Bloqueo y Volteo, con icono, regla y automatización.
- **Armas de fuego**: disparos cargados, pifia que las encasquilla con tarjeta de Reparar (herramientas de hojalatero,
  CD 10 + fallo), Recargar y Reparar como actividades del arma (ficha, panel o chat). El cañón dracónico tira su fallo
  al dispararse y gasta bombonas de fuelle.
- **Armaduras y escudos**: Coraza de madera, Placas segmentadas, Coraza de metal, Malla con placas (Des máx. 1, con un
  efecto), Escudo con pinchos, Rodela de acero, Pavés. **Munición**: Balas de metal (subtipo nuevo) y Virote de draconita.
- **Compendio Equipo**: silbato de la muerte, limpiador de draconita, frasco de fuego, trampa de fuego, bomba de
  clavos, Pugno Mortis, bomba de humo y placas de acero (+1 CA, con un efecto). Precios propuestos.
- **Obra maestra** en la Forja (Materiales): cualquier arma, 4 × su precio, repite los 1 del daño.
- **Asta** también en Guja, Alabarda, Bastón y Lanza corta de Expanded; el golpe con el asta sólo sale en el panel con
  la dote Maestro de armas de asta.
- **Nombres en el idioma de Foundry**: español si está en español; si no, inglés (los compendios se rehacen solos).
- Ágil y Sutil a una mano también pasan el daño a Fuerza cuando toca.
- Carpetas: Armas exóticas, Balas de metal y las del compendio Equipo (Bombas y frascos, Trampas, Accesorios).
- Ajustes del módulo a Galore, marcados en cada descripción: Martillo meteoro 1d8; Ballesta de mano de repetición
  3 lb; Naginata 6 lb; y una propiedad de Galore para las exóticas que no traían nada propio.

## 1.2.0

- **Compendios en carpetas**: las armas en Armas simples, Armas marciales y Armas avanzadas, cada una con Cuerpo a
  cuerpo y A distancia; las armaduras en Ropa, Armaduras ligeras, Armaduras medias, Armaduras pesadas y Escudos; la
  munición por clase (Flechas, Virotes, Balas de honda, Agujas de cerbatana, Cartuchos de pólvora, Bombonas de fuelle).
  Las carpetas siguen el orden de las reglas y dentro de cada una los objetos van por orden alfabético. Se crean solas
  al entrar el DJ y, si alguien borra o cambia una, se rehacen.
- **Actualizar armas de las fichas** y la **Forja** caben siempre en pantalla: lo largo se recorre con una barra de
  desplazamiento y el aviso de arriba y el botón de abajo quedan fijos (también al redimensionar la ventana).

## 1.1.0

- **Panel de armas del token** encima de la barra de macros: armas equipadas con daño, propiedades, un botón por modo
  de ataque (deja elegido el modo, p. ej. Con impulso, y lanza el ataque), acciones con su coste, estado (mojada con
  botón Secar, luz, ventaja de Veloz, ya usada este turno, pesada para su tamaño, material), CA con la Guardia,
  objetivo y Forja. Plegable; ajuste de cada jugador para ocultarlo.
- **Iconos**: uno propio para cada arma, armadura, escudo, munición y conjuro (todos del núcleo de Foundry; los de la
  1.0 que no existían quedan corregidos). Cada propiedad tiene su icono.
- **Propiedades con icono y regla al pasar el ratón** en la descripción, en las pastillas y casillas de la hoja del
  objeto, en las tarjetas y en el panel.
- **Tarjetas al estilo dnd5e**: Desarmar y Arrastrar (con la imagen del arma y «atacante → objetivo»), lluvia y
  pólvora, encantamiento; botones con icono; los motivos y avisos de las tiradas van como suplementos de dnd5e.
- **Forja**: bolsa en po, coste y nombre final antes de pulsar, avisos de lo que falta (oro, herramientas, tipo de
  daño), sólo los materiales que valen para el objeto y el botón desactivado si no se puede.
- **Actualizar armas de las fichas**: casilla por objeto (la del personaje marca o desmarca todo lo suyo), contador de
  marcados y lo que cambia en reglas («1d4 → 1d6 perforante · +Sutil · Precio 5 pp → 1 po»).
- Manual: página «Panel de armas del token» y lo nuevo de la Forja y de Actualizar.

## 1.0.0

- Primera versión: catálogo completo de *Expanded Weapons & Armor* en español (armas, armaduras, escudos, munición y
  conjuros revisados) en compendios que se llenan solos.
- 41 propiedades nuevas registradas en dnd5e, categoría Avanzada y modos de ataque nuevos (Con impulso, Montado,
  Ataque de oportunidad, Bajo el agua).
- Motor de propiedades en las tiradas de ataque y daño de dnd5e (compatible con Midi-QOL y AC5e): ventajas,
  desventajas, dados extra, efectos al impactar, Guardia (Defensiva y Parada), Desarmar y Arrastrar, Luminosa, pólvora
  mojada (y aviso de lluvia con Expedición por Chult).
- Herramientas: actualizar las armas de las fichas (conservando lo mágico) y la Forja (encantamientos y materiales).
- Regla opcional de armas de fuego comunes; manual en el compendio.## [1.31.0] - 2026-12-10
### Mejorado
- **HUD de Armas del Token**:
  - Conteo automático de **munición compatible** en armas a distancia (`×N`, en rojo si llega a 0).
  - Tooltips detallados en estados de **Marcas de Arma**, **Materiales especiales** y **Aceites** (con minutos restantes y botón rápido **Limpiar aceite**).
  - Resaltado visual urgente (`aa-hud-urgent`) en los botones de **Recargar** (si cargador = 0) y **Reparar** (si está rota).
  - Clic en la imagen o nombre del arma para abrir su ficha, y botón rápido de **Tienda** en la cabecera si hay mercaderes guardados.
- **Descripciones completas en todo el catálogo (`72` ítems)**: Añadidas descripciones en español e inglés (`ItemDesc.*`) a todas las armas, armaduras, escudos y municiones que solo mostraban la etiqueta de fuente.

## [1.30.1] - 2026-12-10
### Mejorado
- **Venta rápida de botín**: Botón **Vender todo el botín** en *Vender equipo* que liquida en una sola operación atómica todos los objetos de tipo `loot` no equipados con valor en monedas.
- **Reutilización limpia de ventana en Tienda**: `openForge()` actualiza la ventana activa si ya estaba abierta (en lugar de conservar la tienda o pestaña anterior).
- **Creador de Loot**: Botones `-` / `+` para ajustar cantidades por fila en la vista previa y preservación de foco en el campo de origen.

## [1.30.0] - 2026-12-10
### Añadido
- **Inspección inline de objetos en Tienda y Creador de Loot**: Al hacer clic en el nombre o el icono de ojo de cualquier arma, armadura, munición, aceite, bomba o poción en la tienda o en el generador de botín, se despliega su ficha técnica completa (daño/CA, alcance, maestría, peso, propiedades con su regla explicada y descripción completa). En *Vender equipo*, el botón de ojo abre la ficha real del objeto en tu inventario.
- **Ordenación y filtro de presupuesto en Tienda**: Selector de orden (Nombre, Precio ↑, Precio ↓, Rareza) y casilla **Solo lo que puedo pagar** respecto al oro del personaje activo.
- **Botón `+ Arma con Marca` y `Vaciar` en Creador de Loot**: Permite añadir al instante un arma con Marca de Arma y Lore de Faerûn al botín generado.

## [1.29.1] - 2026-12-10
### Mejorado
- **Tiendas y Forja**: Búsqueda instantánea en vivo (`input` con debounce de 140 ms) sin perder el foco ni el cursor en `shopSearch` y `sellSearch`, y botón rápido para vender todo el lote (`×N`) en `Vender equipo`.
- **Gestor de Tiendas**: Botón **Duplicar** para clonar tiendas guardadas y etiqueta con fecha/hora del último reroll del stock diario.
- **Creador de Loot**: Botón **Re-tirar monedas** en la vista previa y selector de personaje destinatario junto a **Entregar** para asignar el botín sin necesidad de tener un token seleccionado.

## [1.29.0] - 2026-12-10
### Mejorado
- **Tiendas renovadas (Stock del día, Carrito, Presupuesto y Venta de equipo)**:
  - **Inventario diario y Reroll**: Cada tienda guardada genera y conserva su `dailyStock` según su asentamiento y especialidad (6 a 24 artículos con cantidades limitadas que se descuentan al comprar). Incluye botón **Reroll día** para el DJ y opción de ver todo el catálogo si hace falta.
  - **Abrir para toda la mesa**: Botones **Abrir tienda** y **Abrir para la mesa** (envía la ventana de la tienda por socket a todos los jugadores conectados sin depender de vincular a un NPC).
  - **Selector de personaje y vista directa**: `ForgeApp` permite cambiar de personaje desde la cabecera y abre directamente en la pestaña **Tienda** cuando se accede desde un mercader, manteniendo las pestañas de **Mejoras, Encantar, Arcanos, Runas y Materiales** al lado.
  - **Escaparate visual, carrito y presupuesto**: Lista visual con icono, rareza, stock y precio en po; carrito interactivo que calcula el **total en po** frente al **oro disponible** del personaje y permite comprar todo de golpe.
  - **Vender equipo**: Nueva sub-pestaña para vender armas, armaduras, consumibles, herramientas o botín del inventario por monedas de oro según el porcentaje de recompra de la tienda (`sellMult`, 50 % por defecto).

## [1.28.1] - 2026-12-10
### Corregido
- **Iconos 404 en Foundry v14**: Reemplazadas 63 rutas de iconos inexistentes en munición encantada/alquímica, arsenal goblin, armaduras orientales, aceites, accesorios arcanos y efectos activos por iconos verificados del núcleo de Foundry.
- **Migración automática activa**: Actualizado `VERSION` en `scripts/constants.mjs` a `1.28.1` y ampliado `migrateIcons()` en `scripts/migrate.mjs` con `BROKEN_ICON_MAP` para corregir automáticamente iconos rotos en objetos y efectos ya existentes en actores y en el mundo.


