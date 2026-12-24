# GEMINI.md — Armería y Botica Ampliadas (`armas-ampliadas`)

Este proyecto se trabaja también con Claude. Para que los dos asistentes no se contradigan, **las reglas son las mismas y viven en un solo sitio**: este archivo solo importa las guías comunes y añade lo propio de Gemini. Si algo cambia, se cambia en `CLAUDE.md` o en `docs/`, nunca aquí.

## Tu tarea habitual: revisar, no volver a traducir

- **Todo lo que ya tiene inglés está traducido una vez y es la referencia.** No lo vuelvas a traducir ni crees resúmenes o versiones cortas para listas: las ventanas despliegan la ficha del objeto (regla «Una sola fuente por texto» de `docs/traduccion.md`).
- Empieza siempre por la auditoría: `node armas-ampliadas/tools/i18n/audit-lang.mjs armas-ampliadas expedici-n-chult heridas-graves` (desde la carpeta de los repos) y las pruebas. Trabaja solo sobre lo que salga ahí o sobre lo que el usuario pida. Hoy no hay nada pendiente: los manuales se quedan **en español a propósito** (no los traduzcas salvo que el usuario lo pida).
- Al revisar un texto inglés: vocabulario del glosario, mismas cifras que el español, claridad de mesa. Si cambias una cifra o una regla, para y pregunta: puede ser un rebalanceo (ver «Balanceos intencionales» en `CLAUDE.md`).
- Si un término no está en el glosario, **no lo inventes**: búscalo en el SRD 5.1 oficial y añádelo a `docs/glosario-srd.md` en los tres repos, con su columna «No usar» si hace falta.

## Reglas de trabajo

- Responde al usuario **en español**.
- Termina siempre con las comprobaciones de la guía (`npm run build:packs`, `npm test`, `npx eslint`) y di qué salió.
- Al terminar un bloque: sube la versión en los cinco sitios que dice `CLAUDE.md` y anota el cambio en `CHANGELOG.md` y `UPDATE_NOTES`.
- **No hagas push ni merge** sin que el usuario lo pida.

## Guías comunes (importadas)

@./CLAUDE.md

@./docs/anadir-contenido.md

@./docs/glosario-srd.md

@./docs/traduccion.md
