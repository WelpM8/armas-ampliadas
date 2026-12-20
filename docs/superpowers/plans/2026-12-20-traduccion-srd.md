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
3. [ ] 247 hierbas de Hamund en inglés — hecha: 247/247 (2.6.2) en `hamund-descriptions.en.mjs` (tandas en /tmp/en/bNN.txt; `dump.mjs a b`, `merge.py`, `check.mjs`; prueba `tests/hamund-en.test.mjs` aún no está en run-all).
4. [ ] Resto: flora y herbolario AD, Herbal Medicine, Medica Plantarum, remedios, pociones.
5. [ ] Botón del Actualizador para refrescar los textos de las hierbas en las fichas; atribución en el manual.

## Notas
- Detección por nombre: `hasHerbalismKit` (AA `herbolario/hamund.mjs`), `TOOLS` (Expedición `feats.mjs`), `HEALER_KIT.name` (HG `constants.mjs`).
- La propiedad `aaReload` se llama «Recargar» para no chocar con «Recarga» (Loading).
