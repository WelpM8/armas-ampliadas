# CLAUDE.md — Armería y Botica Ampliadas (`armas-ampliadas`)

Guía de proyecto para asistentes y revisiones en GitHub. Lee este archivo antes de modificar datos de objetos, precios, pesos, propiedades tácticas, mecánicas de herbolario o contratos entre módulos.

## 1. Identidad del módulo y entorno objetivo

- **ID técnico (INMUTABLE):** `armas-ampliadas` — **nunca** lo cambies aunque el título visible sea *«Armería y Botica Ampliadas»*. De este ID dependen las banderas (`flags["armas-ampliadas"]`), los compendios, las campañas activas, *Expedición por Chult* y *Heridas Graves*.
- **Conflicto declarado:** `herbolario-y-alquimia` (ya integrado desde `v2.0.0`). Debe permanecer en `relationships.conflicts` dentro de `module.json`.
- **Plataforma:** Foundry VTT **13–14** (verificado en **14**), sistema **`dnd5e` >= 6.0.0** (probado en `6.1.x`).
- **Módulos de ecosistema habituales:** `midi-qol`, `dae`, `ac5e`, `flash-rolls-5e` (`FlashAPI`), `expedicion-chult` y `heridas-graves`.
- **Idiomas:** Español (`lang/es.json`) e inglés (`lang/en.json`). Toda clave nueva o editada debe mantener paridad exacta entre ambos idiomas.

### Compendios del módulo (`module.json`)
| Nombre técnico | Tipo | Propósito |
|---|---|---|
| `armas` | `Item` | Armas (catálogo unificado y propiedades `aa*`) |
| `armaduras` | `Item` | Armaduras y escudos |
| `municion` | `Item` | Munición normal, alquímica, mágica y variantes de virotes |
| `conjuros` | `Item` | Conjuros revisados |
| `equipo` | `Item` | Equipo, bombas, herramientas, venenos, pociones |
| `materiales` | `Item` | Materiales de forja, minerales y runas |
| `paquetes` | `Item` | Paquetes de equipo |
| `tablas` | `RollTable` | Tablas de botín |
| `manual` | `JournalEntry` | Manual principal (`Armería y Botica Ampliadas`) y página de herbolario |
| `herbolario` | `Item` | Compendio runtime de Hamund, Flora AD Cap. 13, Herbal Medicine, Medica Plantarum y botica |

## 2. Regla de oro: no revertir rebalanceos ni adaptaciones al sincronizar con PDFs

Cuando se revisen descripciones o tablas contra PDFs originales (*Amethyst Dragon*, *Tome of Heroes*, *Grim Hollow*, *Enchanted Ammunition*, *Hamund*, etc.), **distingue siempre entre corregir una errata real y deshacer una decisión de balanceo/integración**.

**Antes de sobrescribir un precio, peso, rareza, daño, CD o propiedad `aa*` que difiera del PDF**, comprueba esta lista y el `CHANGELOG.md`.

### Balanceos intencionales vigentes (NO revertir sin confirmación del usuario)
1. **Zapatos acolchados (`ad-shoes-padded`, `scripts/data/amethyst-dragon-gear.mjs`):**
   - **Estado del módulo:** `cost: 50` po, `rarity: "uncommon"`, bono pasivo `+2` a Sigilo (`system.skills.ste.bonuses.check`).
   - **PDF original:** `3 po` (`common`).
   - **Motivo:** a 3 po se volvían compra obligatoria para cualquier personaje; se subió a 50 po / poco común de forma deliberada en `v2.4.13`.
2. **Rebalanceo táctico permanente de 111 armas:**
   - Precios coherentes en *Grim Hollow*, mejoras de daño/impulso en armas pesadas o caras y propiedades tácticas `aa*` para armas simples, marciales y exóticas (`scripts/data/catalog.mjs`, `grim-hollow.mjs`, `archers.mjs`, `gunpowder-codex.mjs`, etc.).
3. **Armas, armaduras y escudos de *Tome of Heroes* (31 armas + 4 armaduras/escudos):**
   - Todas tienen propiedades tácticas `aa*` propias del módulo (no degradar a entradas básicas).
   - Ajustes explícitos: *Khopesh (ToH)* `25 → 15 po` (`bypass, disarm, hook`); *Escudo cometa (ToH)* (`block, mount`); *Mánica* `6 → 10 po` (`balanced, defensive`).
4. **Variantes de virotes y virotes exclusivos de arbalesta (`v2.4.4`):**
   - Las 23 variantes de virotes especiales de *Archer's Armory* normalizan `-bolts` → `-arrows` en `scripts/engine/attack.mjs` y `scripts/engine/damage.mjs` para compartir automatización completa.
   - Los 4 virotes pesados exclusivos de arbalesta (*Rompecorazas*, *Asedio*, *Choque cinético*, *Silbantes*) son contenido táctico del módulo y deben conservar su automatización.
5. **Curva de alcoholes (`AD_HERB_ITEMS` / `Alcohol & Drugs`):**
   - Las 22 bebidas alcohólicas siguen una progresión de CD controlada: **baja 8–11**, **media 12–14**, **alta 15–17**. No romper esa curva al editar descripciones.
6. **Ajustes conscientes frente a PDFs en `v2.4.10`–`v2.4.12`:**
   - *Chispa pegajosa* (*Enchanted Ammunition*): el libro la lista sin descripción; la ficha actual es una propuesta explícita del módulo.
   - *Disparo solar* (*Enchanted Ammunition*): el libro omite la CD; el módulo usa **CD 17** y la ficha lo avisa.
   - Los valores de bombas/alquimia de `amethyst-dragon-gear.mjs` (`ad-dragons-egg`, `ad-thunderstone`, `ad-jolt-crystal`, `ad-witchs-frost`, `ad-limburgs-cheese-bomb`, `ad-trippy-bouncing-orb`, `ad-arrow-acid`, `ad-vendars-purple-mistake`, `ad-keth`) y los venenos/manteletes de `tome-of-heroes.mjs` (`toh-poison-gu`, `toh-poison-bee-venom`, `toh-poison-karaskara`, etc.) **sí** están alineados intencionalmente con sus libros desde `v2.4.11`–`v2.4.12`.

## 3. Adaptaciones mecánicas entre libros (Herbolario, Toxicidad, Alcohol, Drogas)

Un objetivo central del módulo es **que las hierbas, hongos, brebajes, drogas y alcoholes de distintos libros funcionen bajo un único sistema jugable**, en lugar de ser solo texto de lore. Al añadir o reescribir entradas en `scripts/herbolario/`, conserva y aplica todas las mecánicas siguientes:

1. **Sistema unificado de Toxicidad de Hamund:**
   - Toda hierba, hongo, planta de *Amethyst Dragon* Cap. 13 (`scripts/herbolario/data/amethyst-dragon-flora.mjs`), sustancia de *Herbal Medicine* y bebida/droga ingerible se integra en el conteo de toxicidad cuando corresponde (`CON CD 10 + 5 × dosis` en el flujo de Hamund, o su `alcoholDC` / `toxicity` específica).
   - Al adaptar una hierba nueva de otro libro, asígnale: `env` (bioma de Hamund), `rarity` (`common` / `uncommon` / `rare` / `veryRare`), `toxicity` / `toxDC` si aplica, `prep` (si requiere botica/alquimia) y `tags` coherentes.
   - Las tarjetas HTML deben construirse **siempre** llamando a `expCard({ pills, lead, body, rule, warn, source })` con un **objeto** — nunca con argumentos sueltos (eso dejaba tarjetas vacías en `v2.4.7` y se corrigió en `v2.4.8`).
2. **Identificación de hierbas en descansos (`v2.4.7`):**
   - Ajuste del mundo: `requireHerbIdentification` (por defecto `true`).
   - Las hierbas forrajeadas o halladas llegan como *Hierba sin identificar (rareza)* con `system.identified = false`.
   - CDs de identificación (Naturaleza o Supervivencia; suma competencia con Kit de Herbolario o rasgos de herbolista): `common: 10`, `uncommon: 13`, `rare: 16`, `veryRare: 19`.
   - Presupuesto por descanso: `short` → **1 intento**, `long` → **3 intentos** (enganchado a `dnd5e.restCompleted` en `scripts/herbolario/register.mjs`), más botón *Revelar* solo para DJ.
   - Comprar a Harry (`buyFromHarry`) entrega las hierbas **ya identificadas** (`{ identified: true }`).
3. **Forrajeo unificado y compendio de Herbolario:**
   - `rollBiomeHerb()` en `scripts/herbolario/hamund.mjs` sortea tanto las **247 hierbas de Hamund** como las **24 plantas/hongos de *Amethyst Dragon* Cap. 13** (271 en total) según bioma y rareza.
   - `amethystFloraDocs()` en `scripts/herbolario/items-pack.mjs` expone esas 24 plantas en el compendio `herbolario` dentro de la carpeta de Hamund de su bioma (IDs `expAdFlora*`).
4. **Drogas, intoxicación y adicciones:**
   - Esquema compartido en el actor: `flags["armas-ampliadas"].intoxication` (`points`, `level`, `addictions` con `addicted === true`, `updatedAt`, `warnedAt`).
   - La barra de intoxicación y la Clínica de *Heridas Graves* leen este esquema e invocan `ArmasAmpliadas.recoverIntoxication(patient, n)` para bajar puntos/nivel y actualizar el `ActiveEffect` real.
   - Las drogas con fases (como *hoja de coca*, `coca-leaf`) deben conservar el resumen de fases (inicial, secundario, bajón, sobredosis) y sus botones rápidos.
5. **Integración con *Heridas Graves*:**
   - Conserva `HG_SUPPORT` y las flags duales de hierbas/curación que lee la Clínica de *Heridas Graves* (incluyendo `findHealingHerbs()`).
   - Al estabilizar una adicción desde la Clínica, se reinicia `updatedAt` y se limpia `warnedAt` para restablecer el reloj de abstinencia.
6. **Automatización de combate y compatibilidad de flags:**
   - Mantener soporte para `dnd5e` 6.x nativo, `midi-qol`, `dae` y `ac5e` en efectos y propiedades (`aaStrongDraw`, `aaArmorPiercing`, `aaBlackpowder`, `aaMasterforged`, `aaWindforgedSteel`, `aaWoodenArmor`, etc.).
   - En `scripts/engine/damage.mjs`, obtener el actor mediante `actorOf(config)` (no asumir variable `actor` en ámbito).
   - En `scripts/herbolario/apps/hamund-app.mjs`, verificar siempre los nombres reales de variables en el renderizado (`items`, no `owned`).

## 4. Contratos de compatibilidad con otros módulos

### Con *Expedición por Chult* (`expedicion-chult`)
- **Claves `EXP.*` compartidas:** deben ser **100 % idénticas** en `lang/es.json` y `lang/en.json` entre ambos módulos (con los dos activos, el último en cargar pisa al otro). La prueba `tests/chult-integration.test.mjs` valida esto automáticamente.
- **Un solo Herbolario:** exponer `globalThis.HerbolarioAlquimia.openHerbalism` y `globalThis.HerbolarioAlquimia.hamund.rollBiomeHerb`. *Expedición por Chult* v1.39+ delega aquí cuando `sharedHerbalism` está activo.
- **Lluvia y pólvora negra:** mantener `globalThis.ArmasAmpliadas.setWet()`. En `scripts/engine/cards.mjs`, `onExpeditionState()` solo debe listar armas de pólvora **secas** (`!i.getFlag?.(MODULE_ID, "wet")`), porque Chult ya las moja al amanecer.
- **Puente de catálogo (`scripts/chult-bridge.mjs`):** las entradas legadas `ec_*` se enrutan a `ExpedicionChult.buildCatalogItem()`; no duplicar IDs entre `ec_*`, `hya_*` y `hya_adflora_*`.
- **CSS aislado:** no reintroducir un bloque `:root` global en `styles/herbolario.css` para no colisionar con variables `--exp-*`.

### Con *Heridas Graves* (`heridas-graves`)
- Mantener la estructura de `flags["armas-ampliadas"].intoxication` y el método público `ArmasAmpliadas.recoverIntoxication(...)`.

## 5. Flujo de trabajo antes de publicar o subir a GitHub

1. **Sincronización de versión:** actualizar exactamente la misma versión en:
   - `module.json` (`version`)
   - `package.json` (`version`)
   - `scripts/constants.mjs` (`VERSION`)
   - `scripts/migrate.mjs` (`UPDATE_NOTES["<version>"]`)
   - `CHANGELOG.md`
2. **Iconos:** usar rutas nativas válidas de Foundry v14 (o assets propios empaquetados); nunca dejar rutas 404.
3. **Pruebas obligatorias:**
   - Ejecutar `node tests/run-all.mjs` (incluye `regressions-2-4.test.mjs`, `herbolario-descriptions.test.mjs`, `enchanted-ammo-descriptions.test.mjs`, `tome-of-heroes-descriptions.test.mjs`, `amethyst-dragon-descriptions.test.mjs`, `herbolario-merge.test.mjs` y `chult-integration.test.mjs`).
   - Si *Expedición por Chult* no está al lado en el repositorio, pasar `AA_EXPEDICION_PATH=/ruta/a/expedicion-chult/scripts/aa-bridge.mjs` para verificar la paridad de claves `EXP.*`.
4. **Notas de versión:** cuando un cambio sea un **balanceo intencional** (distinto al PDF), indicarlo explícitamente en `CHANGELOG.md` y `UPDATE_NOTES` para que futuras revisiones no lo reviertan.

## 6. Estándar de descripciones (claridad antes que relleno)

No hace falta reescribir cada objeto sencillo con párrafos largos de lore ni repetir texto de adorno cuando no aporta valor en mesa. Sigue este criterio práctico:

- **Objetos simples** (ropa, comidas, equipo básico, consumibles de un solo efecto evidente): bastan **1–2 líneas claras y precisas** que expliquen qué hace, junto con sus datos (precio, peso, rareza, CD/toxicidad si aplica). No gastes tiempo inflando estas fichas con lore largo.
- **Objetos con mecánicas complejas** (venenos, drogas/alcoholes con fases o adicción, bombas/munición con variantes, tablas aleatorias, condiciones, repeticiones de salvación, restricciones o excepciones): **sí** deben llevar la **mecánica completa**, sin omitir CDs, dados de daño, radios, duraciones, estados ni tablas necesarias para jugar sin abrir el PDF.
- **Presentación visual cuidada (siempre con formato profesional):** que una descripción sea corta **no** significa dejar texto plano. Toda ficha debe conservar la maquetación estilizada del módulo:
  - En el **Herbolario y Botica**: usar siempre `expCard({ pills, lead, body, rule, warn, source })` con insignias/pills (tipo, rareza, bioma), `expSubhead(...)` y `expList(...)` para datos de campo, caja `warn` para toxicidad/sobredosis, caja `rule` para reglas de *Heridas Graves* o integración, y línea `source` con el libro de origen.
  - En **Armería / Munición / Equipo**: mantener el formato estructurado con encabezados (`### Mecánica`), viñetas claras, **negritas** en CDs/dados/bonificadores y tablas Markdown cuando haya variantes (resaltando la fila de la variante activa).
- **Prioridad:** primero exactitud mecánica y automatización correcta en Foundry; después claridad, concisión y presentación limpia en las fichas. Si una ficha existente ya explica bien su mecánica en corto y está bien maquetada, déjala así salvo que tenga datos incorrectos o le falte una regla importante.

## 7. Munición con bonificador solo al ataque (`attackOnlyBonus`)
- *Munición apresurada* (`hasted-ammo`, +2), *vampírica* (`vampiric-ammo`, +1), *de desintegración* (`disintegration-ammo`, +1) y *Virote nocturno de Mabar* (`mabaran-nightbolt`, +2) NO deben usar `system.magicalBonus`, porque `dnd5e` lo suma también al daño.
- Usar `attackOnlyBonus` en `scripts/data/enchanted-ammo.mjs` (se guarda en `flags["armas-ampliadas"].attackOnlyBonus`), que `scripts/engine/attack.mjs` suma únicamente a la tirada de ataque. `hud.mjs`, `update-app.mjs` y `migrateAttackOnlyAmmo()` ya lo respetan.
- Las variantes en virote (`hasted-bolts`, `vampiric-bolts`) guardan la flecha de origen en `flags["armas-ampliadas"].baseId`: cualquier búsqueda por id de munición debe mirar **primero `baseId`** y después `id` (lo vigila `tests/attack-only-ammo.test.mjs`).
