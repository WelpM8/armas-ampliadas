# Ventanas de taller — plan de implementación

> Ejecución: inline (elegida por el usuario en este proyecto), continua, sin subagentes.

**Goal:** aplicar el marco visual «banco de taller» (maquetas aprobadas) a Forja/Tienda, Botín, Banco del armero, Creador de mercaderes, Actualizador, Herbolario, Mejoras y detalles, y Manos.

**Architecture:** hoja nueva `styles/workbench.css` (tokens `--wb-*`, marco y una capa de adaptación que viste las clases internas que ya existen dentro de `.aa-wb`) y helpers de maquetación en `scripts/apps/workbench.mjs`. Cada ventana envuelve su HTML en el marco; la lógica, el estado y los `data-action` no cambian.

**Spec:** `docs/superpowers/specs/2026-12-19-ventanas-taller-design.md`

## Global Constraints
- Sin cambios de reglas, datos ni acciones; conservar ids, clases raíz (`armas-ampliadas`, `aa-forge-app`, `exp-hamund-app`…) y todos los `data-action`/`name`.
- Temas oscuro y claro (`.theme-light`); nada de fuentes externas (Roboto Slab de dnd5e, Signika de Foundry, Roboto Condensed de dnd5e).
- Sin etiquetas en mayúsculas ni separadores «·» nuevos en la cabecera; paridad es/en; `EXP.*` idénticas entre AA y Expedición (el título del Herbolario usa una clave `AA.*`).
- Versión 2.5.0 en module.json, package.json, constants.mjs, migrate.mjs (UPDATE_NOTES) y CHANGELOG.

## Review Focus
- Ventana sin actor o sin mercader: el marco no debe romper el estado vacío.
- Tema claro: contraste de textos atenuados y botones principales.
- Ventanas estrechas (redimensionadas a ~520 px): el índice lateral no debe tapar el contenido.
- `_replaceHTML` que restaura foco y cantidades: los `name` y `data-*` siguen ahí.
- Integración: otros módulos que buscan `.aa-forge-tabs`/`.aa-forge-tab` (las pruebas) siguen encontrándolos.

## Tasks
1. **Base:** `styles/workbench.css` + registro en module.json; `workbench.mjs` con `wbPlaque({img, title, sub, purse, emblem})`, `wbPurse(actor)`, `wbIndex(tabs, active, counts)`, `wbHeading(icon, title, hint)`, `wbFrame({…})`; prueba `tests/workbench.test.mjs` (escapado, clases, pestañas activas/vacías, monedero solo con monedas >0). Arnés de capturas (fuera del repo) que renderiza las apps reales con el mismo simulacro de `apps-polish`.
2. **Forja y Tienda:** placa + rótulo de mercader + índice lateral (manteniendo `aa-forge-tabs`/`aa-forge-tab`), cabecera de sección, barra del carrito fija abajo; ancho 780.
3. **Botín:** marco con placa (cofre) y pie fijo con Generar / Enviar / Entregar.
4. **Banco del armero:** placa (kit), secciones como bloques del banco, mantenimiento con su barra.
5. **Creador de mercaderes y Actualizador:** placa y pie.
6. **Herbolario:** `is-herbal`, título traducido (`AA.Herbal.WindowTitle`), índice lateral.
7. **Mejoras y detalles + Manos (HUD):** cabecera de ficha con estadísticas, propiedades, barras de arma de fuego y acciones con el lenguaje del banco.
8. **Cierre:** versión 2.5.0, build:packs, pruebas, lint, capturas oscuro/claro de todas, zip probado.
