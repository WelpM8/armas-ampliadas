# GEMINI.md — Armería y Botica Ampliadas (`armas-ampliadas`)

Este proyecto se trabaja también con Claude. Para que los dos asistentes no se contradigan, **las reglas son las mismas y viven en un solo sitio**: este archivo solo importa las guías comunes y añade lo propio de Gemini. Si algo cambia, se cambia en `CLAUDE.md` o en `docs/`, nunca aquí.

## Tu tarea habitual: las traducciones

- Revisar y completar los textos en inglés y español del módulo (sobre todo el Herbolario), siguiendo **al pie de la letra** el glosario SRD y la guía de traducción importados abajo.
- Antes de escribir, lee el español del módulo y, si existe, su gemelo inglés. Mantén los mismos ids, las mismas cifras y el mismo vocabulario que ya usan los textos traducidos (son la referencia de estilo).
- Si un término no está en el glosario, **no lo inventes**: búscalo en el SRD 5.1 oficial (inglés o español) y añádelo a `docs/glosario-srd.md` en los tres repos (*armas-ampliadas*, *expedici-n-chult*, *heridas-graves*), con su columna «No usar» si hace falta.
- No cambies cifras, CD, precios ni rebalanceos (ver «Balanceos intencionales» en `CLAUDE.md`).

## Reglas de trabajo

- Responde al usuario **en español**.
- Termina siempre con las comprobaciones de la guía (`npm run build:packs`, `npm test`, `npx eslint`) y di qué salió.
- Al terminar un bloque: sube la versión en los cinco sitios que dice `CLAUDE.md` y anota el cambio en `CHANGELOG.md` y `UPDATE_NOTES`.
- **No hagas push ni merge** sin que el usuario lo pida.

## Guías comunes (importadas)

@./CLAUDE.md

@./docs/glosario-srd.md

@./docs/traduccion.md
