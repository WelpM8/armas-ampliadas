# Tienda, Forja de PNJ y Generador de botín — diseño (1.58.0)

## Para qué
La mesa usa estas ventanas así (palabras del DJ): la **Tienda** la abre el DJ cuando el grupo encuentra un PNJ que
vende; la **Forja** existe para los jugadores, pero como ninguno se centra en fabricar, serán **PNJ** quienes mejoren sus
armas; el **Botín** lo usa el DJ. Objetivo: que quede «súper profesional» — claro para el jugador en la tienda, rápido
para el DJ en el botín, y con los encargos a PNJ como algo de la partida (en Chult los días cuentan).

## Metas
1. **Encargos a PNJ con plazo** (elegido B): cuando un PNJ mejora un objeto, el jugador paga, deja el objeto en el
   taller (sale de su ficha) y vuelve solo cuando se cumple el plazo en el calendario del mundo.
   - **Al momento** (pedido del DJ): interruptor por PNJ «Trabajo: Encargo con plazo / Al momento», y botón del DJ
     **«Entregar ya»** en cada encargo.
   - El DJ también puede **cancelar** un encargo: vuelve el objeto original y se devuelve el oro pagado.
2. **Tienda** clara para el jugador: nada cortado por la derecha; cada fila dice qué hace el objeto (daño y tipo, CA,
   propiedades clave) en vez de repetir la rareza; una marca de comparación con lo que lleva («+2 CA», «Daño medio
   +1,5»); el total del carrito y «Pagar» siempre visibles abajo.
3. **Forja**: las pestañas sin nada que hacer para ese personaje se ven atenuadas; recuerda la última pestaña y el
   último objeto elegido al volver a abrirla (por usuario).
4. **Botín** rápido para el DJ: plantillas y «Generar» arriba, el resto en «Más opciones» plegado; recuerda la última
   configuración; etiquetas de Marca legibles con tema claro y oscuro; **repartir** objetos entre el grupo (cada
   objeto «Para: …» y un botón «Repartir»), además de «Enviar al chat» y «Entregar todo a».

## No metas
- No cambian reglas, precios ni el contenido de los libros. Item Piles queda fuera (obsoleto según el DJ).
- La Forja del propio jugador (sin PNJ) sigue siendo inmediata: el plazo es su tiempo libre, lo lleva el DJ.

## Anti-metas
- Que un encargo se pierda (objeto borrado y nunca devuelto). Todo encargo debe poder entregarse o cancelarse.
- Que la ventana se corte o haga falta desplazarse de lado.

## Restricciones
- Foundry v13 mínimo, verificado v14; dnd5e 6.x; jugadores y DJ en clientes distintos (la tienda se abre «para todos»).
- Pruebas en el estilo del repo (`tests/*.test.mjs`, `node tests/run-all.mjs`), textos en `lang/es.json` y `lang/en.json`
  con paridad, versión en `module.json`, `package.json` y `scripts/constants.mjs`.

## Enfoque elegido
Envolver los servicios existentes en vez de reescribirlos: el servicio se aplica y se cobra como hoy; si lo hace un PNJ
con «Encargo con plazo», el objeto resultante se guarda en el personaje (bandera) y se quita de la ficha hasta el plazo.
Alternativas descartadas: (a) aplicar el servicio al entregar — obligaría a guardar el estado de cada uno de los seis
servicios y repetir su lógica; (b) guardar los encargos en un ajuste del mundo — exige que el DJ escriba cada encargo
por socket; en la bandera del personaje lo escribe su dueño.

## Diseño
### Encargos (`scripts/commissions.mjs`, nuevo)
- Servicios que pasan a encargo con un PNJ en modo plazo: **Mejoras, Encantar (E), Arcano, Nybor, Runas, Materiales**.
  Siempre al momento: munición especial, quitar mejoras/encantamientos/materiales, marcas y calidad de Locked & Loaded,
  Marcas de arma y Lore (narrativas del DJ), compras y ventas.
- **Plazo** (días, decimales = horas):
  - Mejoras: su tiempo del libro («10d» → 10; «1hUnit» → 1 hora por pieza).
  - Nybor y Arcano: los días que ya calcula su plan (`plan.days`).
  - Encantar (E), Runas y Materiales: `ceil(coste base / 100 po)` días, entre 1 y 30 (regla del módulo: un taller
    avanza unas 100 po de trabajo al día).
- **Guardado**: `flags.armas-ampliadas.commissions` del personaje, lista de
  `{ id, merchantId, merchantName, service, itemName, img, original, result, paidGp, materials[], placedAt, readyAt }`
  (`original`/`result` = datos del objeto antes/después; `readyAt` en segundos de `game.time.worldTime`).
- **Al encargar**: copia del objeto, servicio y cobro como hoy, copia del resultado, borrar el objeto de la ficha,
  guardar el encargo y tarjeta en el chat («Ana deja *Espada larga* en *Herrería…*: Sangrante · lista en 10 días»).
- **Entrega**: el DJ activo, al avanzar el tiempo del mundo (`updateWorldTime`) y al cargar (`ready`), devuelve los
  encargos cumplidos: crea el objeto con su id de antes (`keepId`, así siguen los atajos), sin equipar; si estaba en un
  contenedor que ya no existe, queda suelto; quita el encargo; tarjeta «*Espada larga [Sangrante]* está lista y vuelve
  a la ficha de Ana».
- **DJ**: «Entregar ya» y «Cancelar y devolver» en (1) la sección «Encargos en curso» de la Forja del PNJ, (2) un panel
  «Encargos pendientes» en el Creador de mercaderes (todos los personajes) y (3) la tarjeta del encargo (sólo el DJ ve
  los botones). Cancelar devuelve el objeto original y el oro pagado; los materiales gastados (kits, lingotes, runas)
  no se devuelven solos: la tarjeta los nombra.
- **PNJ**: campo `workMode: "timed" | "instant"` en el mercader (`normalizeMerchant`), por defecto `"timed"` (también
  para los ya creados), con selector en el Creador de mercaderes y aviso en la cabecera de la tienda.
- Jugador: en la Forja del PNJ ve «Encargos en curso» con lo que falta («3 días 4 h»), y la vista previa avisa «Encargo:
  lista en 10 días».

### Tienda
- `fieldset` de las ventanas del módulo con `min-inline-size: 0`; la fila de compra se parte en dos líneas si no cabe.
- Línea de resumen = estadísticas de `inspectShopEntry` (las mismas que el detalle) unidas con « · »; si no hay, la
  descripción; nunca la rareza otra vez.
- Comparación (sólo armas, armaduras y escudos): armadura del cuerpo con la equipada del cuerpo, escudo con el equipado,
  arma con la mejor equipada de su tipo (cuerpo a cuerpo/distancia) por daño medio del dado base; pastilla verde si
  mejora, roja si empeora, nada si iguala o no hay con qué comparar.
- Carrito: barra fija al pie de la lista con nº de objetos, total, lo que queda en la bolsa y «Pagar»; el detalle del
  carrito se despliega desde la barra.

### Forja
- Pestaña con 0 cosas que hacer: clase `is-empty` (atenuada, sigue pulsable).
- Memoria por usuario (ajuste de cliente oculto `forgeMemory`): última pestaña y último objeto elegido en cada pestaña.

### Botín
- Arriba: plantillas + «Generar botín»; campos principales (enemigo, grado y escala, temática, rareza máxima); el resto
  en `<details>` «Más opciones».
- Ajuste de cliente oculto `lootConfig` con la última configuración.
- Etiquetas de Marca: colores para tema claro y oscuro (y el resto de pastillas con texto claro fijo en estas ventanas).
- Reparto: grupo = personajes con dueño jugador (como el reparto de monedas); en cada objeto «Para: —/nombre»;
  «Repartir (n)» entrega cada objeto asignado a su personaje (sin monedas) y lo quita de la lista; tarjeta en el chat
  con quién se llevó qué.

## Lo que queda al constructor
Textos exactos de botones y avisos (en el tono del módulo), iconos de Font Awesome, detalles de CSS, y cómo enseñar el
tiempo restante (días y horas). Versión 1.58.0 con su entrada en el CHANGELOG y la página de la Forja del manual al día.
