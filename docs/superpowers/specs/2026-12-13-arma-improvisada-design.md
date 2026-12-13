# Arma improvisada — diseño

## Para qué

En la mesa (Tomb of Annihilation) los personajes cogen lo que tienen a mano: una pata de mesa, una botella, un ancla. Un jugador lo pidió. Hace falta un arma que represente «lo que sea del entorno», con el daño que diga el DJ (1d4 a 1d12) y, si el DJ lo acepta, alguna propiedad del módulo (p. ej. Brutal), que **funcione de verdad** en ese ataque.

**Quién decide:** el jugador elige el objeto, el dado y las propiedades, para no cortar el encuentro; el DJ lo ve al momento (tarjeta privada en el chat) y le dice sí o no de palabra.

## Objetivos

- Un objeto «Arma improvisada» en el compendio de Armas (simple, cuerpo a cuerpo), que se puede arrastrar a la ficha.
- Al atacar con él, primero una ventana: nombre del objeto, dado (1d4, 1d6, 1d8, 1d10, 1d12), tipo de daño, cuerpo a cuerpo o arrojada (20/60), competencia, y propiedades con buscador (las de D&D arriba, las del módulo debajo; las que llevan valor piden el suyo). Al confirmar, el ataque sigue solo.
- **Las 239 propiedades de arma funcionan**: también las que crean su actividad (Desarmar, Derribar, Gancho…), las que añaden un modo de ataque (Momentum, Ráfaga…) y las que llevan valor (Flexible 1d4, Precisa +1).
- La ventana recuerda lo último. Casilla «No volver a preguntar con este objeto» para atacar directo; una actividad «Cambiar objeto improvisado» la vuelve a abrir.
- Tarjeta privada al DJ cuando un jugador configura o cambia el objeto: quién, qué objeto, dado y tipo, propiedades.

## No objetivos

- Que el DJ tenga que aprobar en la aplicación antes del ataque (se decide de palabra; la tarjeta es para que lo vea).
- Lista curada de «propiedades que tienen sentido»: se ofrecen todas, con buscador.
- Venderlo en tiendas o sacarlo en botín.

## Enfoques considerados

1. **Reconstruir el arma con el constructor del catálogo (elegido).** La configuración genera una entrada de catálogo al vuelo (`id: "improvised-weapon"`, daño, propiedades, valores, alcance) y `buildItem` produce actividades, propiedades, valores y descripción exactamente como en cualquier arma del compendio; se actualiza el objeto del personaje con eso (borrando las actividades que ya no tocan). Funciona con las 239 propiedades y con lo que se añada en el futuro.
2. Marcar solo las propiedades en el objeto. Barato, pero las 55 que necesitan actividad, modo o valor no harían nada: descartado.
3. Propiedades temporales solo para ese ataque, sin tocar el objeto. Obligaría a cambiar el motor de ataque y daño en cientos de comprobaciones: descartado.

## Cómo funciona

- **Catálogo**: nueva arma simple cuerpo a cuerpo `improvised-weapon` («Arma improvisada» / «Improvised Weapon»), 1d4 contundente, sin coste, excluida de la tienda y del botín. Lleva siempre una actividad de utilidad «Cambiar objeto improvisado».
- **Configuración** en `flags.armas-ampliadas.improvised`: `{ label, die, type, thrown, proficient, props: [], values: {}, keep }`.
- **Antes de atacar** (`dnd5e.preUseActivity`): si el objeto es improvisado, la actividad es un ataque y no viene ya configurado (ni tiene «no volver a preguntar»), se cancela ese uso, se abre la ventana y, al confirmar, se reconstruye el arma y se vuelve a lanzar el mismo ataque con las mismas opciones (modo, munición, ventaja). Midi-QOL y el HUD siguen el camino normal.
- **Reconstrucción**: nombre «<objeto> (improvisada)», daño, propiedades, alcance, competencia (`system.proficient` 1 o 0; por defecto marcada si el personaje tiene Camorrista de taberna / Tavern Brawler), actividades (las que sobran se borran), valores en `flags.armas-ampliadas.props`, descripción del constructor.
- **Tarjeta al DJ**: susurro a los DJ cuando cambia la configuración y quien la cambia no es DJ.

## Lo que queda al constructor

Diseño exacto de la ventana (siguiendo el estilo de las de 1.63–1.66), textos, icono (uno ya usado por el módulo), y cómo se ordenan y agrupan las propiedades en la lista.
