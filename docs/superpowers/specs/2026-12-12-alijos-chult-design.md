# Alijos de Chult con hallazgos del arsenal (AA 1.59.0 + Expedición por Chult 1.8.1)

## Intención

En la expedición por Chult, cuando el grupo encuentra un alijo (actividad «Explorar» del campamento o encuentro
«Alijo abandonado» del día) y el DJ lo abre, además de las tablas propias de Expedición por Chult puede aparecer
algo de Armas y Armaduras Ampliadas: un arma con Marca o de un material especial, una armadura ligera o escudo, un
lingote o madera de la selva, munición, aceites o venenos. El DJ decide con un clic a quién va.

El usuario: «alguien hace actividad de buscar cache, encuentra cache, se lanzan las tablas… quería implementar del
módulo de armas expandidas dado a que hay muchas cositas geniales». «Además de los encuentros que hay por día que
también se pueden encontrar caches, que esos también cuentan.» Dio vía libre: «lo que veas más profesional».

## Objetivos

- Los dos caminos de alijo (campamento y encuentro) cuentan: ambos terminan en `openCache` de Expedición.
- Hallazgo con sabor a Chult: nada de pólvora, nada de armadura media o pesada (calor), materiales de selva, y las
  armas con Marca llevan una historia de Chult (Mezro, Omu, Puerto Nyanzaru, Kir Sabal, Orolunga…).
- Cada arma hallada es especial: o tiene Marca o es de un material especial.
- Control del DJ: tarjeta sólo para él con «Entregar a <quien se quedó el alijo>», «Abrir en el Generador» y
  «Descartar». Al entregar, una línea pública en el chat.
- Ajustes del mundo en Armas Ampliadas: activar/desactivar y probabilidad por alijo (0–100 %, por defecto 50 %).
- Temática «Chult (selva)» también en el Generador de botín, para usarla a mano.

## No objetivos

- No se cambian las tablas de alijos ni el reparto de Expedición por Chult.
- No hay botín en los encuentros con criaturas (sólo alijos).
- Sin Expedición por Chult activo, Armas Ampliadas sigue igual (la temática «Chult» sigue disponible a mano).

## Enfoques

1. **Aviso en Expedición + escucha en Armas Ampliadas (elegido).** Expedición 1.8.1 anuncia
   `Hooks.callAll("expedicion-chult.cacheOpened", datos)` al terminar `openCache`. Exacto (sabe quién se quedó el
   alijo, la tirada, la picadora y la zona) y estable. Coste: actualizar los dos módulos.
2. Leer la tarjeta del resultado en el chat sin tocar Expedición. Descartado: la tarjeta no lleva con seguridad
   quién se quedó el alijo y se rompe si cambia su texto.
3. Envolver `api.openCache` desde Armas Ampliadas. Descartado: frágil y oculto.

## Contrato del aviso (Expedición 1.8.1)

`Hooks.callAll("expedicion-chult.cacheOpened", data)` en el cliente del DJ que abrió el alijo, después de publicar
la tarjeta del resultado, con:

```
{ name, text,             // resultado de la tabla «Alijo abandonado»
  total, rolls,           // tirada que manda (la mejor) y todas las tiradas
  extra: { total, name } | null,   // botín extra de la picadora
  meatgrinder: boolean,
  recipientId, finderId,  // quién se quedó el alijo / quién lo encontró (puede ser null)
  zone, terrain, terrainLabel,     // zona de encuentros (coastal/jungle/deep), terreno y su nombre localizado
  day,                    // día de la expedición (calendario de ToA)
  messageId }             // tarjeta del resultado
```

Documentado en el README, el CHANGELOG y el manual de Expedición (integraciones).

## Hallazgo (Armas Ampliadas)

- Sólo el DJ que recibe el aviso (`game.user.isGM`), con el ajuste activo y si sale la probabilidad.
- Cantidad: 1; con la picadora de carne, 2.
- Grado por nivel medio del grupo (personajes con jugador): t1 hasta 4, t2 hasta 10, t3 hasta 16, t4 desde 17.
  Rareza máxima la del grado; con 18–20 en la tirada del alijo, un escalón más (tope legendaria).
- Tipo de cada hallazgo (pesos): arma 45 %, consumible (munición, aceite, veneno, poción) 25 %, material 20 %,
  armadura ligera o escudo 10 %. Siempre con la temática «chult».
- Arma: con la probabilidad de Marca del grado lleva Marcas (historia de Chult); si no, lleva un material especial.
- Cada objeto hallado lleva `flags.armas-ampliadas.foundIn = { kind: "chultCache", day, terrain }` y una línea en su
  descripción: «Hallado en un alijo abandonado (<terreno>), día N de la expedición por Chult.»

## Tarjeta del DJ y acciones

Susurrada a los DJ, con la lista (nombre, rareza, Marcas, material) y los botones `aa-chult-give` («Entregar a
Ana»), `aa-chult-generator` y `aa-chult-discard`. El botín va en `flags.armas-ampliadas.chultCache`.

- Entregar: crea los objetos en el personaje, tarjeta pública «Entre los restos del alijo, Ana encuentra: …» y la
  tarjeta del DJ se cierra con «Entregado a Ana». Sin destinatario válido, el botón no aparece.
- Abrir en el Generador: abre el Generador de botín con ese botín cargado (temática «chult», nombre «Alijo
  abandonado (Jungla)») para retocarlo o repartirlo; la tarjeta se cierra con «Pasado al Generador».
- Descartar: la tarjeta se cierra con «Descartado».

## Lo que queda al constructor

Textos exactos, iconos, listas de lugares/épocas/facciones de Chult, qué materiales cuentan como «de selva» y la
forma de las pruebas.
