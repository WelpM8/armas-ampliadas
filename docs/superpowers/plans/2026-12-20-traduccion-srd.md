# Traducción del Herbolario y vocabulario oficial SRD — registro

Pedido del usuario (2026-12-20): «Vamos con todo eso, que quede muy bien»: vocabulario oficial del SRD 5.1 en español e inglés en los tres módulos, y el Herbolario traducido al inglés (su Foundry está en inglés).

## Reglas
- Vocabulario de reglas: `docs/glosario-srd.md`. Las pruebas de guardia (`tests/srd-guard.mjs`) fallan si vuelven formas no oficiales.
- El idioma lo decide Foundry (`game.i18n.lang`): en español todo queda como estaba; en inglés, todo en inglés.
- Textos nuevos de interfaz del Herbolario: claves `AA.Herbal.*` (no `EXP.*`, que deben ser idénticas a Expedición).
- Descripciones inglesas en archivos gemelos con los mismos id (`*.en.mjs`); si falta una, se usa la española.
- El inglés se redacta con palabras propias a partir del español del módulo (no se copia de los libros). Mismos números (CD, dados, duraciones); la curva de alcoholes 8–17 no se toca.
- Los nombres propios de las hierbas conservan el nombre de su libro (ya existen en inglés en los datos).

## Fases
1. [x] Glosario + guardia + español oficial (AA 2.6.0, Expedición 1.40.0, HG 3.19.0).
2. [x] Interfaz del Herbolario y piezas de ficha (frases fijas, biomas, Efecto/Preparación/Tintura/actividades) — AA 2.6.1. Ayudante `scripts/herbolario/i18n.mjs`; gemelos `*.en.mjs` creados vacíos.
3. [x] 247 hierbas de Hamund en inglés — 2.6.2 (5715ada), prueba `tests/hamund-en.test.mjs` en run-all.
4. [x] Resto: flora y herbolario AD, Herbal Medicine, Medica Plantarum, remedios, pociones, dotes/conjuros/trasfondo, útiles, ventana (`herb-text.mjs`) — 2.6.3.
5. [x] Botón del Actualizador (`herbolario/refresh.mjs`) y atribución en los dos manuales — 2.6.3.
6. [ ] Pendiente (preguntar): el texto de los manuales (módulo y Herbolario) sigue en español; las tablas aleatorias y el manual se generan en español.

## Notas
- Detección por nombre: `hasHerbalismKit` (AA `herbolario/hamund.mjs`), `TOOLS` (Expedición `feats.mjs`), `HEALER_KIT.name` (HG `constants.mjs`).
- La propiedad `aaReload` se llama «Recargar» para no chocar con «Recarga» (Loading).
- Ruling: el resumen inglés de una hierba de Hamund es la primera frase de su efecto inglés (no hay 247 resúmenes cortos traducidos) — coste si falla: resúmenes algo más largos en la lista.
- Ruling: el refresco solo renombra si el nombre actual es uno del módulo; las pociones/remedios toman el nombre de lang/*.json y no se renombran desde otro idioma (solo su descripción) — coste: una poción creada en español conserva el nombre español.
- Ruling: corregido de paso el orden de la página 9 del manual del Herbolario (sort 900 → 9000).
