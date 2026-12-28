# CLAUDE.md — Armería y Botica Ampliadas (`armas-ampliadas`)

Guía de proyecto para asistentes y revisiones en GitHub. Lee este archivo antes de modificar datos de objetos, precios, pesos, propiedades tácticas, mecánicas de herbolario o contratos entre módulos.

## 0. Antes de empezar (lo que más se olvida)

- **¿Vas a añadir armas, hierbas, drogas, venenos o un libro entero? Empieza por [`docs/anadir-contenido.md`](docs/anadir-contenido.md).** Lo nuevo se adapta a los sistemas de la mesa (fallo y averías, toxicidad, intoxicación, adicción, vías de veneno, propiedades que ya existen) aunque su libro traiga otros. Compruébalo con `npm run check:content -- <prefijo>`.
- **El usuario escribe en español; responde en español.** Juega *Tomb of Annihilation* con reglas de 2014.
- **Ecosistema de tres módulos propios**, que se tocan entre sí: este, *Expedición por Chult* (repo `expedici-n-chult`, id `expedicion-chult`) y *Heridas Graves* (`heridas-graves`). Cada uno tiene su `CLAUDE.md`; léelo antes de tocarlo.
- **Cuando el usuario sube un zip de una versión suya:** impórtala sobre el repo (sin borrar `.git`, `.github`, `docs/superpowers`, `tools/reference` ni `packs/*/LOCK`), haz **un commit solo con su versión** y después, aparte, tus arreglos con su propia subida de versión. Revisa el diff entero, no solo lo que dice el CHANGELOG. No mezcles tu trabajo sin commitear con `git stash` durante la importación: guárdalo en una carpeta aparte.
- **Commits, push y zips:**
  - Repos privados en GitHub (`WelpM8/armas-ampliadas`, `WelpM8/expedici-n-chult`, `WelpM8/heridas-graves`). **Pregunta siempre antes de subir**, con la pregunta en un párrafo propio al final.
  - Se sube con `git push origin HEAD:main` desde la rama en la que estés (antes: `git fetch origin main` y comprobar `git merge-base --is-ancestor origin/main HEAD`; después, verificar con `git ls-remote`). No hay releases ni tags (el push de tags da 403).
  - Zip para el usuario: `git archive --format=zip --prefix=armas-ampliadas/ -o armas-ampliadas-vX.Y.Z.zip HEAD`, y pasa las pruebas **desde el zip descomprimido** antes de entregarlo.
- **Sin red:** no se pueden instalar paquetes; trabaja con lo instalado.
- **Una sola fuente por texto:** las ventanas no tienen textos propios de los objetos; muestran la ficha que genera la función que crea el objeto (Tienda: `inspectShop`; Herbolario: `inspectHerb`). No crees resúmenes ni copias de descripciones para listas o tooltips, y no vuelvas a traducir lo que ya tiene inglés: se revisa. Estado en `docs/traduccion.md` §6: todo traducido; los manuales se quedan en español por decisión del usuario (no traducirlos salvo que lo pida).
- **Traducciones y vocabulario:** [`docs/glosario-srd.md`](docs/glosario-srd.md) (términos SRD 5.1 es/en) y [`docs/traduccion.md`](docs/traduccion.md) (dónde va cada texto, cómo se redacta, cómo se comprueba). `GEMINI.md` importa este archivo y esas dos guías: si cambias una regla, cámbiala aquí o en `docs/`, no en `GEMINI.md`.

## 1. Identidad del módulo y entorno objetivo

- **ID técnico (INMUTABLE):** `armas-ampliadas` — **nunca** lo cambies aunque el título visible sea *«Armería y Botica Ampliadas»*. De este ID dependen las banderas (`flags["armas-ampliadas"]`), los compendios, las campañas activas, *Expedición por Chult* y *Heridas Graves*.
- **Conflicto declarado:** `herbolario-y-alquimia` (ya integrado desde `v2.0.0`). Debe permanecer en `relationships.conflicts` dentro de `module.json`.
- **Plataforma:** Foundry VTT **13–14** (`compatibility.minimum: 13`, `verified: 14`; la mesa usa 14.371), sistema **`dnd5e` >= 6.0.0** (la mesa usa 6.1.2). Su Foundry está **en inglés**: lo que ve el usuario son los textos de `lang/en.json`.
- **Módulos de ecosistema habituales en la mesa:** `midi-qol`, `dae`, `automated-conditions-5e` (AC5E), `flash-rolls-5e` (`FlashAPI`), Nik's DnD5e Tweaks y Nik's Foundry Tweaks, BG3 HUD, Elkan5e, Tidy, Item Piles, `expedicion-chult` y `heridas-graves`.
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
| `herbolario` | `Item` | Compendio runtime de Hamund, Flora AD Cap. 13, Herbal Medicine, Medica Plantarum y botica (no viene en `packs/`: lo rellena `syncItemsPack` al arrancar) |

### Mapa rápido del código
- `scripts/data/*.mjs`: un archivo por libro (`catalog.mjs` reúne todo y genera las variantes en virote; `rebalance.mjs` guarda los parches de rebalanceo; los de armas de fuego y las de los Talleres de Gond están en `firearms.mjs`, con su criterio, y sus iconos salen de `tools/icons/guns.py`). El número de fallo de cada una y la tabla de averías están en `misfires.mjs` (los efectos, en `engine/misfire.mjs`); el fabricante y los nombres propios, en `firearm-makers.mjs`: es solo nombre e historia, los beneficios son de las marcas de L&L.
- `scripts/build.mjs`: convierte las entradas de datos en documentos de Foundry (descripciones incluidas). `tools/build-packs.mjs` lo usa para generar `packs/`.
- `scripts/engine/`: automatización de combate (`attack.mjs`, `damage.mjs`, `onhit.mjs`, `poisons.mjs`, `intoxication.mjs`…).
- `scripts/data/magic-{armor,weapon,gear,ammo}-fx.mjs` + `scripts/magic-parts.mjs`: lo que hacen solos los objetos mágicos con nombre propio (efectos, conjuros, acciones, cargas). Un objeto mágico nuevo va en su tabla o, si es solo de mesa, en `WEAPON_TEXT_ONLY`/`GEAR_TEXT_ONLY` con su motivo (`tests/magic-effects.test.mjs`). Lo que pasa al golpear está en `engine/magic-items.mjs`. Los números salen del texto de la ficha: si no coinciden, manda el texto. El motor lee los encantamientos de fábrica de una armadura con `enchantsOf(item)` (nunca `flags.nybor` a pelo) y solo si está puesta y sintonizada (`wornMagic`). Las defensas del objetivo van en `targetDefences` (`engine/attack.mjs`), antes de mirar si el arma del atacante tiene algo del módulo.
- `scripts/forge-fx.mjs`: efectos y acciones de las mejoras de la forja que ponen un estado. Una acción que pide salvación y promete un estado lleva su efecto enlazado.
- `tools/catalog/`: catálogo de armas en PDF para los jugadores (`python3 tools/catalog/render-catalog.py salida.pdf`). Solo armas normales, sin mencionar el programa. Un arma, propiedad o mejora nueva sin familia o sin texto hace fallar la generación.
- Precio, dado y propiedades de un arma normal se leen siempre con `applyTacticalRebalance(entry)`; `CATALOG` a secas tiene los valores del libro.
- `scripts/apps/`: ventanas (HUD, Forja, tienda, actualizador…).
- `scripts/herbolario/`: el Herbolario y Botica integrado (antes módulo aparte). Usa el espacio de nombres de textos `EXP.*` y la API `globalThis.HerbolarioAlquimia`.
- `scripts/migrate.mjs`: migraciones por versión y `UPDATE_NOTES` (texto HTML en español que ve el DJ al actualizar).

## 2. Regla de oro: no revertir rebalanceos ni adaptaciones al sincronizar con PDFs

Cuando se revisen descripciones o tablas contra PDFs originales (*Amethyst Dragon*, *Tome of Heroes*, *Grim Hollow*, *Enchanted Ammunition*, *Hamund*, etc.), **distingue siempre entre corregir una errata real y deshacer una decisión de balanceo/integración**.

**Antes de sobrescribir un precio, peso, rareza, daño, CD o propiedad `aa*` que difiera del PDF**, comprueba esta lista y el `CHANGELOG.md`.

**Pero ojo con lo contrario:** varias fichas antiguas de *Tome of Heroes* y *Amethyst Dragon* eran resúmenes inventados que no correspondían al libro (por ejemplo, el *keth* figuraba como «herramienta multiuso» y es una pelota orca; la *jabalina de teletransporte* movía al portador). Si un dato difiere del PDF y **no** está en esta lista ni en el CHANGELOG como decisión deliberada, lo normal es que sea un error: corrígelo y anótalo.

### Balanceos intencionales vigentes (NO revertir sin confirmación del usuario)
1. **Zapatos acolchados (`ad-shoes-padded`, `scripts/data/amethyst-dragon-gear.mjs`):**
   - **Estado del módulo:** `cost: 50` po, `rarity: "uncommon"`, bono pasivo `+2` a Sigilo (`system.skills.ste.bonuses.check`).
   - **PDF original:** `3 po` (`common`).
   - **Motivo:** a 3 po se volvían compra obligatoria para cualquier personaje; se subió a 50 po / poco común de forma deliberada en `v2.4.13`.
2. **Rebalanceo táctico permanente de armas, armaduras y munición (`scripts/data/rebalance.mjs`):**
   - ***Difícil de manejar* (desde `2.7.52`):** su regla incluye sumar un dado y el modificador por cada ataque adicional al que se renuncia. Es a propósito: sin eso quedan por debajo de un mandoble desde el nivel 5.
   - **Recarga en ballestas (desde `2.14.0`):** con Ataque adicional, el único disparo suma lo mismo que *Difícil de manejar* (`oneShot`). Es a propósito, y no vale con *Experto en ballestas*. Un arco o ballesta nuevos tienen que pasar `tests/bows.test.mjs`.
   - **Armas (desde `2.7.51`):** ninguna arma no mágica sin propiedad ni superada en todo por otra igual o más barata (`tests/weapon-choice.test.mjs`). Una propiedad nueva en un parche necesita su valor si lleva dados.
   - **Armaduras y escudos (desde `2.7.50`):** cada pieza no mágica, clásicas incluidas, tiene al menos una propiedad de la forja y ninguna es superada en todo por otra más barata (`tests/armor-choice.test.mjs`). Usa propiedades que ya existan antes de crear una nueva; si una propiedad de serie necesita efecto o acción, va en `scripts/armor-props.mjs`. La tienda clasifica los rasgos en `itemTraits` (`merchants.mjs`).
   - `REBALANCE_PATCHES`, `ARMOR_REBALANCE_PATCHES` y `AMMO_REBALANCE_PATCHES` (41): precios coherentes en *Grim Hollow*, mejoras de daño/impulso en armas pesadas o caras y propiedades tácticas `aa*` para armas simples, marciales y exóticas (`catalog.mjs`, `grim-hollow.mjs`, `archers.mjs`, `gunpowder-codex.mjs`, etc.).
3. **Armas, armaduras y escudos de *Tome of Heroes* (31 armas + 4 armaduras/escudos):**
   - Todas tienen propiedades tácticas `aa*` propias del módulo (no degradar a entradas básicas).
   - Ajustes explícitos: *Khopesh (ToH)* `25 → 15 po` (`aaBypass, aaDisarm, aaHook`); *Escudo cometa (ToH)* (`aaBlock, aaMount`); *Mánica* `6 → 10 po` (`aaBalanced, aaDefensive`).
4. **Variantes de virotes y virotes exclusivos de arbalesta (`v2.4.4`):**
   - Las variantes en virote de las flechas especiales de *Archer's Armory* (ids `*-bolts`) se normalizan a su flecha (`-bolts` → `-arrows`) en `scripts/engine/attack.mjs` y `scripts/engine/damage.mjs` para compartir automatización completa.
   - Los 4 virotes pesados exclusivos de arbalesta (*Rompecorazas*, *Asedio*, *Choque cinético*, *Silbantes*) son contenido táctico del módulo y deben conservar su automatización.
5. **Curva adaptada de alcoholes (`AD_HERB_ITEMS` en `scripts/herbolario/data/amethyst-dragon-herbalism.mjs`):**
   - **NO revertir a las CD del PDF (4–16).** Desde `v2.7.3`, las **21 bebidas** alcohólicas restauran la curva de balanceo del módulo (**8–18**) y añaden un **nuevo grado Extremo (`intoxLevel: 2`)** para que los destilados más brutales golpeen el doble en *Alcohol & Drugs*:

| Grado | CD | `intoxLevel` | Bebidas |
|---|---|---|---|
| **Baja** | `8–11` | `1` | `Small Beer` **8**, `Grog` **9**, `Ale` **9**, `Kumis` **9**, `Chicha` **10**, `Cider` **10**, `Gnomish Toadstool Tonic` **11** *(antiresaca)*, `Mead` **11**, `Wine, Common` **11** |
| **Media** | `12–14` | `1` | `Blackroot Ale` **12**, `Sapphiriate` **12**, `Sylvan Crystal Berry Wine` **12**, `Wine, Fine` **12**, `Brandy` **13**, `Kasani Sake` **13**, `Rum` **13**, `Halfling Amber Bourbon` **14**, `Whisky` **14** |
| **Alta** | `15–16` | `1` | `Moonshine` **15**, `Shadowkarst Vodka` **16** |
| **Extrema** *(nuevo en `v2.7.3`)* | `17–18+` | **`2`** | `Orcish Rotgut` **18** *(CD **16** para orcos/semiorcos; náuseas a no orcos)* |

   - **Legendaria (desde `v2.15.0`):** CD **19–22**, `intoxLevel` **3**. Solo *Sangre de Amn*, que se sirve en las posadas de Expedición: CD 22 a petición del usuario.
   - **Alcoholes no potables (solo veneno, `intoxLevel: 0`):** `Cleaning Alcohol` (veneno **CD 16**), `Disinfectant Alcohol` (veneno **CD 9**).
   - **Referencia cruzada en flora:** `ad_blueYew` (*Amethyst Dragon* Cap. 13) referencia `Sapphiriate (Alcohol CD 12)` en ES y EN.
   - **Motivo:** con las CD originales del PDF (`Small Beer` 4, `Grog` 7), prácticamente ningún personaje falla en *Alcohol & Drugs*. La escala `8–18` + grado Extremo (`intoxLevel: 2`) mantiene tiradas reales y progresión de mesa sin romper el contrato `0–10` de `INTOXICATION_LEVELS` con *Heridas Graves*.
   - **Unificación entre libros (`v2.7.4`):** los alcoholes de *Alcohol & Drugs* (`AD_GEAR`, suelo en CD **8** tras subir `goblin-boblin` y `table-wine` de 7→8; `terran-brandy` CD 17 ya en `intoxLevel: 2`) y los de *Plants and Fungi of the Realms* (`pfr_helmthornWine` CD **10** Baja, `pfr_angelWine` y `pfr_sunberryWine` CD **12** Media, `pfr_blackcornWhiskey` CD **15** Alta) siguen la misma escala de 4 grados.
   - **Catálogo de botica/alquimia:** las **81** entradas de `amethyst-dragon-herbalism.mjs` (+ `.en.mjs`) tienen sus reglas completas sin resúmenes desde `v2.7.1`.

6. **Ajustes conscientes frente a PDFs en `v2.4.10`–`v2.4.12`:**
   - *Chispa pegajosa* (*Enchanted Ammunition*): el libro la lista sin descripción; la ficha actual es una propuesta explícita del módulo.
   - *Disparo solar* (*Enchanted Ammunition*): el libro omite la CD; el módulo usa **CD 17** y la ficha lo avisa.
   - Los valores de bombas/alquimia de `amethyst-dragon-gear.mjs` (`ad-dragons-egg`, `ad-thunderstone`, `ad-jolt-crystal`, `ad-witchs-frost`, `ad-limburgs-cheese-bomb`, `ad-trippy-bouncing-orb`, `ad-arrow-acid`, `ad-vendars-purple-mistake`, `ad-keth`) y los venenos/manteletes de `tome-of-heroes.mjs` (`toh-poison-gu`, `toh-poison-bee-venom`, `toh-poison-karaskara`, etc.) **sí** están alineados intencionalmente con sus libros desde `v2.4.11`–`v2.4.12`.
   - *Red* (`ad-net`): la CD del libro es 8 + competencia + Destreza; el módulo usa **CD 12** fija y la ficha lo dice.

## 3. Adaptaciones mecánicas entre libros (Herbolario, Toxicidad, Alcohol, Drogas)

Un objetivo central del módulo es **que las hierbas, hongos, brebajes, drogas y alcoholes de distintos libros funcionen bajo un único sistema jugable**, en lugar de ser solo texto de lore. Al añadir o reescribir entradas en `scripts/herbolario/`, conserva y aplica todas las mecánicas siguientes:

1. **Sistema unificado de Toxicidad de Hamund:**
   - Toda hierba, hongo, planta de *Amethyst Dragon* Cap. 13 (`scripts/herbolario/data/amethyst-dragon-flora.mjs`), sustancia de *Herbal Medicine* y bebida/droga ingerible se integra en el conteo de toxicidad cuando corresponde (`CON CD 10 + 5 × dosis` en el flujo de Hamund, o su `alcoholDC` / `toxicity` específica).
   - Al adaptar una hierba nueva de otro libro, asígnale: `env` (bioma de Hamund), `rarity` (`common` / `uncommon` / `rare` / `veryRare`), `toxicity` / `toxDC` si aplica, `prep` (si requiere botica/alquimia) y `tags` coherentes.
   - Las tarjetas HTML deben construirse **siempre** llamando a `expCard({ pills, lead, body, rule, warn, source })` con un **objeto** — nunca con argumentos sueltos (eso dejaba tarjetas vacías en `v2.4.7` y se corrigió en `v2.4.8`; lo vigila `tests/herbolario-descriptions.test.mjs`).
2. **Identificación de hierbas en descansos (`v2.4.7`):**
   - Ajuste del mundo: `requireHerbIdentification` (por defecto `true`).
   - Las hierbas forrajeadas o halladas llegan como *Hierba sin identificar (rareza)* con `system.identified = false`.
   - CDs de identificación (`HERB_IDENTIFY_DC` en `hamund.mjs`; Naturaleza o Supervivencia; suma competencia con Kit de Herbolario o rasgos de herbolista): `common: 10`, `uncommon: 13`, `rare: 16`, `veryRare: 19`, `legendary: 21`.
   - Presupuesto de intentos (flag `herbIdentifyBudget`, 3 si no existe): tras un descanso **largo** vuelve a **3**; tras uno **corto** sube a **al menos 1** (no baja si ya tenías más). Enganchado a `dnd5e.restCompleted` en `scripts/herbolario/register.mjs`. Botón *Revelar* solo para DJ.
   - Comprar a Harry (`buyFromHarry`) entrega las hierbas **ya identificadas** (`{ identified: true }`).
3. **Forrajeo unificado y compendio de Herbolario:**
   - `rollBiomeHerb()` en `scripts/herbolario/hamund.mjs` sortea tanto las **269 entradas de `HAMUND_HERBS`** (`248` de *Hamund's Herbalism Handbook*, incluida *Polypad*, + `21` `pfr_*` de *Plants and Fungi of the Realms*) como las **24 plantas/hongos de *Amethyst Dragon* Cap. 13** (`AMETHYST_FLORA_HERBS`; **293** en total) según bioma y rareza.
   - `amethystFloraDocs()` en `scripts/herbolario/items-pack.mjs` expone esas 24 plantas en el compendio `herbolario` dentro de la carpeta de Hamund de su bioma (IDs `expAdFlora*`).
   - **Ids del compendio estables (desde `v2.7.5`):** el id de cada hierba (`expHamHrb…`) sale de `HAMUND_COMPENDIUM_ORDER` (`scripts/herbolario/data/hamund-compendium-order.mjs`), no de su posición en `HAMUND_HERBS`. Una hierba nueva puede ir en cualquier sitio de `HAMUND_HERBS` (orden visible), pero su id se **añade al final** de `HAMUND_COMPENDIUM_ORDER`; nunca se inserta ni se borra en medio. En `v2.7.4` *Polypad* se insertó en la posición 63 y cambió el id de 185 hierbas; lo vigila `tests/herb-compendium-ids.test.mjs` (ids de la 2.6.4 en `tests/fixtures`). Las otras listas con ids por posición (flora AD, herbolario AD, Herbal Medicine, Medica Plantarum) siguen la misma regla: **solo añadir al final**.
   - **Qué se automatiza en código vs. qué queda en ficha para el DJ (*Plants and Fungi of the Realms*, `v2.7.2`–`v2.7.3`):**
     - **Automatizado en `scripts/herbolario/data/hamund-effects.mjs` (13 entradas `pfr_*`):** `pfr_butterspiceWeed` (`-2` a salvaciones de Destreza; es para quien lo fuma: `buildHerbEffectData()`). Los otros 12 son **efectos de víctima** (`victim: true`, desde `v2.7.5`): van en la ficha como efecto `transfer: false` enlazado a la salvación (`victimItemEffect()`), dnd5e ofrece aplicarlo a quien falle, y **nunca** se aplican a quien usa el objeto ni cuentan como hierba ingerida (`handleSheetHerbUse` / `useHamundHerb` los saltan; en la ventana, «Usar» lanza la actividad del objeto): `pfr_bloodspinePoison` / `pfr_maragaPoison` / `pfr_serpentSweatPoison` (*paralyzed*), `pfr_calacazaPoison` / `pfr_chokingCinderFungus` / `pfr_devilsCrownOil` / `pfr_dragonsBreathPoison` / `pfr_firethornPoison` (*poisoned*), `pfr_greenSleepingDust` (*unconscious*), `pfr_scarletHeartMushroom` (*blinded*), `pfr_tormentToadstool` (*incapacitated*) y `pfr_violetSlime` (`OverTime` `2d6` ácido/asalto en Midi-QOL).
     - **Automatizado en `scripts/engine/intoxication.mjs` (`resolveIntoxEntry()`):** las 6 drogas/vinos `pfr_*` (`pfr_azureLeaves` con `addiction: "low"` y salv. SAB CD 10, `pfr_butterspiceWeed`, `pfr_blackcornWhiskey` CD 14, `pfr_angelWine` CD 10, `pfr_helmthornWine` CD 10, `pfr_sunberryWine` CD 10) abren la tarjeta interactiva de consumo en `dnd5e.postUseActivity`.
     - **Solo regla de mesa (texto completo en la ficha, sin automatización frágil):** la picazón lavable de `pfr_itchingPowder`, la amnesia por tramos de `pfr_roseOfForgetfulness`, el bloqueo de conjuros arcanos de `pfr_spellslayerWine`, la doble duración en medianos de `pfr_butterspiceWeed` y el `+1` al daño contra celestiales de `pfr_devilsCrownOil`.
   - **Recubrimientos de arma: una sola base (desde `v2.7.7`).** Aceites, hierbas y venenos usan `scripts/engine/coatings.mjs`: `coatTargets` para elegir arma o munición, `isOilActive`/`isCoatingActive`, y `coatingMagicUpdate` para la propiedad `mgc`. **No** toques `mgc` a mano al aplicar, caducar o limpiar un recubrimiento: pásalo por `coatingMagicUpdate`, o un arma se queda mágica para siempre o pierde la magia con un recubrimiento activo (pasaba hasta la 2.7.6). Los venenos piden la salvación y se gastan **al impactar** (`onDamageRolled` → `poisonSaveCard`), nunca al atacar. Las tarjetas de salvación de los recubrimientos salen también **sin objetivo** (el botón tira para el token seleccionado al pulsarlo). En un arma solo van los venenos de **herida**: cada veneno lleva `delivery` en sus datos (`injury`/`contact`/`ingested`/`inhaled`, lo que dice su ficha; `weapon-coatings` lo vigila) y un veneno nuevo tiene que traerlo.
   - **Recubrimientos de hierba (desde `v2.7.6`):** las hierbas que se untan en un arma o munición están en `HERB_COATINGS` (`scripts/herbolario/data/herb-coatings.mjs`) y **no se ingieren** (ni hueco de hierba activa ni toxicidad). Las aplica el motor de la Armería (`scripts/engine/herb-coatings.mjs`) con el mismo camino que los aceites: flag `herbCoating` en el arma, daño en `onPreDamage`/`onBuildDamage`, salvación en `onDamageRolled` (botón `aa-herb-coat-save`), nota en `onBuildAttack`, caducidad en `expireHerbCoatings`. Si añades una hierba de recubrimiento, ponla ahí con sus cifras (las mismas que su ficha) o se tratará como hierba ingerida.
4. **Drogas, intoxicación y adicciones:**
   - Esquema compartido en el actor: `flags["armas-ampliadas"].intoxication` (`points`, `level`, `addictions` con `addicted === true`, `updatedAt`, `warnedAt`).
   - La barra de intoxicación y la Clínica de *Heridas Graves* leen este esquema e invocan `ArmasAmpliadas.recoverIntoxication(patient, n)` para bajar puntos/nivel y actualizar el `ActiveEffect` real.
   - **Beber (desde `v2.15.0`):** `scripts/engine/drinking.mjs` (resaca, costumbre, adicción a `alcohol`); cifras en `DRINKING`. Otros módulos llaman a `ArmasAmpliadas.drink(...)`, con la CD ya final. Tras pasar la noche de golpe hay que llamar a `wakeUp`, o la resaca se gasta en el salto.
   - **`setFlag` mezcla, no sustituye:** para quitar una clave de una bandera, `unsetFlag` con su ruta. Un personaje de prueba tiene que mezclar también, o esconde el fallo.
   - Las drogas con fases (como *hoja de coca*, `coca-leaf`) deben conservar el resumen de fases (inicial, secundario, bajón, sobredosis) y sus botones rápidos.
   - `resolveIntoxEntry(item)` en `scripts/engine/intoxication.mjs` unifica cuatro fuentes: `AD_GEAR_BY_ID` (*Alcohol & Drugs*), `AD_HERB_BY_ID` (alcoholes, no potables, adictivos y `curesHangover` de ADHoE Cap. 5), `HERBS_BY_ID` (las 6 drogas/vinos `pfr_*` de *Plants and Fungi of the Realms*) y `AMETHYST_FLORA_BY_ID` (flora intoxicante/adictiva de ADHoE Cap. 13).
5. **Integración con *Heridas Graves*:**
   - Conserva `HG_SUPPORT` (en `amethyst-dragon-herbalism.mjs`) y las flags de hierbas curativas que lee la Clínica. `findHealingHerbs()` vive en *Heridas Graves* (`scripts/treatment.mjs`) y busca `flags["armas-ampliadas"].hamundHerb` (con respaldo en las flags de `herbolario-y-alquimia` y `expedicion-chult`).
   - Al estabilizar una adicción desde la Clínica, se reinicia `updatedAt` y se limpia `warnedAt` para restablecer el reloj de abstinencia.
6. **Automatización de combate y compatibilidad de flags:**
   - Mantener soporte para `dnd5e` 6.x nativo, `midi-qol`, `dae` y `ac5e` en efectos y propiedades (`aaStrongDraw`, `aaArmorPiercing`, `aaBlackpowder`, `aaMasterforged`, `aaWindforgedSteel`, `aaWoodenArmor`, etc.).
   - En `scripts/engine/damage.mjs`, obtener el actor mediante `actorOf(config)` (no asumir variable `actor` en ámbito).
   - En `scripts/herbolario/apps/hamund-app.mjs`, verificar siempre los nombres reales de variables en el renderizado (`items`, no `owned`).

## 4. Contratos de compatibilidad con otros módulos

### Con *Expedición por Chult* (`expedicion-chult`)
- **Claves `EXP.*` compartidas:** deben ser **100 % idénticas** en `lang/es.json` y `lang/en.json` entre ambos módulos (con los dos activos, el último en cargar pisa al otro). La prueba `tests/chult-integration.test.mjs` de **este** módulo lo valida; busca Expedición en `../../expedici-n-chult/` o en `AA_EXPEDICION_PATH`, y si no la encuentra se salta (SKIP), así que pásale la ruta.
- **Un solo Herbolario:** exponer `globalThis.HerbolarioAlquimia.openHerbalism` y `globalThis.HerbolarioAlquimia.hamund.rollBiomeHerb`. *Expedición por Chult* no tiene hierbas propias desde la 1.56.0: las busca y las pide aquí. Sus 18 pociones y 32 remedios sí son suyos, y con ella activa `chultCatalog()` vende esos y no la copia del Herbolario (2.11.4).
- **Tiendas en la ciudad (desde la 2.17.0):** Expedición lista y abre los mercaderes con `merchants()`, `openMerchant(id)`, `merchantPresets()` y `addMerchant(plantilla)`; no cambies sus nombres. Una plantilla nueva necesita `Merchant.Preset` y `Merchant.PresetName`.
- **Lluvia y pólvora negra:** mantener `globalThis.ArmasAmpliadas.setWet()`. En `scripts/engine/cards.mjs`, `onExpeditionState()` solo debe listar armas de pólvora **secas** (`!i.getFlag?.(MODULE_ID, "wet")`), porque Chult ya las moja al amanecer.
- **Puente de catálogo (`scripts/chult-bridge.mjs`):** las entradas legadas `ec_*` se enrutan a `ExpedicionChult.buildCatalogItem()`; no duplicar IDs entre `ec_*`, `hya_*` y `hya_adflora_*`.
- **CSS aislado:** no reintroducir un bloque `:root` global en `styles/herbolario.css` para no colisionar con variables `--exp-*`.

### Reacciones y Midi-QOL (desde la 2.13.0)
- Toda reacción nueva necesita su condición en `scripts/data/reactions.mjs` (por id, por runa, por objeto o por la clave de `acts`): sin ella, Midi-QOL la ofrece a cada impacto. `HAND` si depende de otro. En la condición no hay globales (`Object`…). `tests/reactions.test.mjs` recorre el catálogo entero.
- Si no trae efecto propio y su regla promete uno, va en `DOES` (`scripts/engine/reactions.mjs`).

### Con *Bane Weapons 5e* (`bane-weapons-5e`)
- Armería lo usa para sus bonos contra tipos de criatura (`scripts/bane-bridge.mjs`). Un bono nuevo de ese tipo se añade a `baneSpecsOf` **y** su tirada del motor lleva `!isBaneHandled(item, "<origen>")`: si falta una de las dos, no sale o sale doble. `tests/bane-link.test.mjs` lo prueba con el módulo real.
- El bane que pone el DJ a mano no se toca nunca.

### La Tienda Patentada de Volo (desde la 2.16.0)
- Lo de Volo solo lo vende Volo. Sus curiosidades, en `data/volo-goods.mjs`; sus libros e instrumental son de *Heridas Graves* y sus mapas, de *Expedición*: llegan por `voloCatalog()` y `buildVoloItem(id)` (`volo-bridge.mjs`) y no se copian.
- **Carpetas de los compendios:** `folderKeyOf` y `gearFolder` (`build.mjs`). Un objeto nuevo sin sitio propio cae en «Equipo de aventura»; `tests/volo-shop.test.mjs` falla si alguna carpeta pasa de 250.

### La tienda de expedición (desde la 2.18.0)
- Lo suyo es de *Expedición*: llega por `journeyWares()` y no se copia. Lo que ponemos aquí, en `OUTFIT_SHELF` (`data/outfitter.mjs`), con ids que existan. Una entrada con `fixed` lleva el precio cerrado: se pasa entera a `merchantPrice(cost, merchant, entrada)`. `tests/outfit-shop.test.mjs`.
- **Las existencias se cambian en fila** (`inLine` en `merchants.mjs`): leer, descontar y guardar. Lo de reponer (`restock`, `stockDay`) va por `shopDay()`, nunca por el reloj a secas.

### Con *Heridas Graves* (`heridas-graves`)
- Mantener la estructura de `flags["armas-ampliadas"].intoxication` y el método público `ArmasAmpliadas.recoverIntoxication(...)`.

## 5. Flujo de trabajo antes de publicar o subir a GitHub

1. **Sincronización de versión:** actualizar exactamente la misma versión en:
   - `module.json` (`version`)
   - `package.json` (`version`)
   - `scripts/constants.mjs` (`VERSION`)
   - `scripts/migrate.mjs` (`UPDATE_NOTES["<version>"]`, arriba del todo: lista de cadenas HTML en español)
   - `CHANGELOG.md` (entrada nueva arriba)
2. **Iconos:** usar rutas nativas válidas de Foundry v14 (o assets propios empaquetados); nunca dejar rutas 404.
3. **Compendios:** después de cambiar la versión o cualquier dato/texto de objetos, ejecutar **`npm run build:packs`** (regenera `packs/`). Si no, `tests/packs-prebuilt` falla con un mensaje del tipo «2.4.x:prebuilt-es».
4. **Pruebas obligatorias**, en este orden y comprobando cada salida (no encadenes con `;`: un fallo debe parar el commit):
   - `npm run build:packs`
   - `AA_EXPEDICION_PATH=/ruta/a/expedici-n-chult/scripts/aa-bridge.mjs npm test` → debe terminar en `ALL N TEST SUITES PASSED`. Una prueba nueva solo corre si la añades a la lista de `tests/run-all.mjs`.
   - Lint desde la carpeta que contiene los tres repos: `npx eslint armas-ampliadas/scripts armas-ampliadas/tests`. Mira sobre todo `no-undef`: ya cazó tres variables sin definir que rompían Foundry (`owned`, `actor`, `rules`).
5. **Notas de versión:** cuando un cambio sea un **balanceo intencional** (distinto al PDF), indicarlo explícitamente en `CHANGELOG.md` y `UPDATE_NOTES` para que futuras revisiones no lo reviertan.

### Propiedad mágica (`mgc`): una sola cuenta (desde `v2.7.10`)
- Todo lo que hace mágica un arma pasa por `magicUpdate` (`scripts/magic-sources.mjs`): `{ add: true }` al ponerlo, `{ remove: ["<fuente>"] }` al quitarlo. Nunca `props.add("mgc")` ni `props.delete("mgc")` a mano: se pisan entre sistemas (hasta la 2.7.9, quitar una runa o una marca dejaba el arma mágica para siempre). Una fuente nueva de magia se añade a `magicSources`.
- Quitar algo debe dejar la pieza **igual que antes de ponerlo**: guarda lo que cambias (como `nyborOrig`, `arcaneOrig`, `brandsOrig`, `materialOrig`, `upgradeHistory`) y restáuralo. Las Pruebas del módulo lo comprueban opción por opción.

### Pruebas dentro de Foundry (desde `v2.7.9`)
- `scripts/diagnostics.mjs` + ventana *Pruebas del módulo* (ajustes del módulo y Actualizador; solo DJ). Si el usuario dice que algo no va en su mesa, pídele que las ejecute y te pegue el informe (*Copiar informe*).
- Al añadir una mecánica importante (un recubrimiento nuevo, una propiedad con automatización), añade su comprobación en `runDiagnostics` y, si hace falta, su caso en `tests/diagnostics.test.mjs`. Las pruebas no pueden cambiar el mundo: todo sobre el personaje temporal, sin tocar la hora ni otros actores.

## 6. Estándar de descripciones (claridad antes que relleno)

No hace falta reescribir cada objeto sencillo con párrafos largos de lore ni repetir texto de adorno cuando no aporta valor en mesa. Sigue este criterio práctico:

- **Objetos simples** (ropa, comidas, equipo básico, consumibles de un solo efecto evidente): bastan **1–2 líneas claras y precisas** que expliquen qué hace, junto con sus datos (precio, peso, rareza, CD/toxicidad si aplica). No gastes tiempo inflando estas fichas con lore largo.
- **Objetos con mecánicas complejas** (venenos, drogas/alcoholes con fases o adicción, bombas/munición con variantes, tablas aleatorias, condiciones, repeticiones de salvación, restricciones o excepciones): **sí** deben llevar la **mecánica completa**, sin omitir CDs, dados de daño, radios, duraciones, estados ni tablas necesarias para jugar sin abrir el PDF.
- **Presentación visual cuidada (siempre con formato profesional):** que una descripción sea corta **no** significa dejar texto plano. Toda ficha debe conservar la maquetación estilizada del módulo:
  - En el **Herbolario y Botica**: usar siempre `expCard({ pills, lead, body, rule, warn, source })` con insignias/pills (tipo, rareza, bioma), `expSubhead(...)` y `expList(...)` para datos de campo, caja `warn` para toxicidad/sobredosis, caja `rule` para reglas de *Heridas Graves* o integración, y línea `source` con el libro de origen.
  - En **Armería / Munición / Equipo**: el formato estructurado del módulo (ver «Cómo se escriben» abajo), con **negritas** en CDs/dados/bonificadores, viñetas, subtítulos `###` cuando ayuden y tablas Markdown cuando haya variantes (resaltando en negrita la fila de la variante activa).
- **Prioridad:** primero exactitud mecánica y automatización correcta en Foundry; después claridad, concisión y presentación limpia en las fichas. Si una ficha existente ya explica bien su mecánica en corto y está bien maquetada, déjala así salvo que tenga datos incorrectos o le falte una regla importante.

### Dónde viven los textos
- **Armas, munición y objetos especiales:** `AA.Special.<id>` en `lang/es.json` y `lang/en.json`. Las variantes en virote **no** tienen texto propio: usan el de su flecha (`baseId`).
- **Equipo, herramientas, venenos, materiales, minerales y metales:** `AA.Gear.<id>`.
- **Algunas municiones y objetos sueltos:** `AA.ItemDesc.<id>`.
- **Herbolario (alcoholes, remedios y equipo de *Amethyst Dragon*, flora, Hamund, Herbal Medicine, Medica Plantarum):** el texto está **dentro de los datos** (`scripts/herbolario/data/*.mjs`): el español en el archivo de datos y el inglés en su gemelo `*.en.mjs` con los mismos ids (desde 2.6.2–2.6.3). Se maqueta con `expCard`. Dónde va cada texto, cómo se redacta y qué prueba lo vigila: [`docs/traduccion.md`](docs/traduccion.md).

### Cómo se escriben las fichas de Armería (`formatRichBody` en `scripts/build.mjs`)
- Una **línea en blanco** separa párrafos.
- El **primer párrafo**, si no contiene «:», se muestra como entradilla (`aa-item-lead`): úsalo para el aspecto del objeto y deja las reglas para los párrafos siguientes.
- Líneas que empiezan por `- ` forman una lista; por `|`, una tabla; por `### `, un subtítulo. Admite `**negrita**` y `*cursiva*`.
- **Trampa:** las palabras «Maldición:», «Maldito:», «Maldita:» o «Curse:» seguidas de dos puntos, en cualquier punto del texto, abren el recuadro de maldición. Úsalas **solo** en objetos malditos.
- Cada ficha debe mencionar la **CD**, los **dados** y el **bonificador** que usa su automatización: lo comprueban `enchanted-ammo-descriptions`, `tome-of-heroes-descriptions` y `amethyst-dragon-descriptions`. Si cambias un número en los datos, cámbialo también en el texto (en los dos idiomas).

## 7. Munición con bonificador solo al ataque (`attackOnlyBonus`)
- *Munición apresurada* (`hasted-ammo`, +2), *vampírica* (`vampiric-ammo`, +1), *de desintegración* (`disintegration-ammo`, +1) y *Virote nocturno de Mabar* (`mabaran-nightbolt`, +2) NO deben usar `system.magicalBonus`, porque `dnd5e` lo suma también al daño.
- Usar `attackOnlyBonus` en `scripts/data/enchanted-ammo.mjs` (se guarda en `flags["armas-ampliadas"].attackOnlyBonus`), que `scripts/engine/attack.mjs` suma únicamente a la tirada de ataque. `hud.mjs`, `update-app.mjs` y `migrateAttackOnlyAmmo()` ya lo respetan.
- Las variantes en virote (`hasted-bolts`, `vampiric-bolts`) guardan la flecha de origen en `flags["armas-ampliadas"].baseId`: cualquier búsqueda por id de munición debe mirar **primero `baseId`** y después `id` (lo vigila `tests/attack-only-ammo.test.mjs`).

## 8. Notas técnicas de `dnd5e` 6.x y la mesa (para tocar el motor sin romperlo)
- **Flujo de daño:** `preRollDamageV2` → (sin diálogo) `postBuildDamageRollConfig` por cada tirada; con diálogo, `RollConfigurationDialog` reconstruye la configuración desde la original y vuelve a llamar a los ganchos `dnd5e.buildDamageRollConfig` y `postBuild…`. AC5E la reescribe desde una copia (parte la fórmula por cada «+» y recorta las tiradas añadidas), así que **lo añadido solo en `preRoll` puede perderse**. `onPreDamage` guarda una foto de la tirada base y `restorePreDamage`, lo primero de `onBuildDamage`, la repone. Una propiedad nueva se escribe **solo en `onPreDamage`**; en `onBuildDamage` va únicamente lo que depende del crítico, con `addOnCrit`. El daño extra que no se duplica en crítico, con `addCrit` (`critical.bonusDamage`). `tests/damage-rebuild.test.mjs` saca las claves del propio motor y las prueba todas.
- **Ataques:** `onBuildAttack` (en `postBuildAttackRollConfig`) añade partes a `config.parts`; como la configuración se reconstruye entera, no hace falta protegerse de duplicados ahí. La **ventaja y la desventaja** se deciden antes: se declaran con `addSide` (o `adv`/`dis`) y `applyAttackSides` las pone en `preRollAttack`. `onBuildAttack` se llama también en seco para sacarlas: sin efectos secundarios.
- **Nik's DnD5e Tweaks** reescribe `rollConfig.parts` para etiquetar fórmulas (`@mod` → `@mod[Destreza]`) y se salta las partes que ya llevan `[…]`. Para detectar el modificador usa `hasModTerm`/`bareTerm` (quitan signo y etiqueta) y escribe el modificador explícito con `modTerm` (`@abilities.<car>.mod`).
- **Ventaja y desventaja en efectos:** `rollMode("save:con", "adv")` y, con condición, `rollWhen("skill:ste", "adv", WHEN.dark)` (`scripts/roll-modes.mjs`, igual en Expedición). Nunca claves `flags.midi-qol.(dis)advantage.…` ni `flags.ac5e.(dis)advantage.…`: Midi-QOL quitó `advantage.ability.save/check` y AC5E no mira la característica de la clave. `tests/roll-modes.test.mjs` lee todos los efectos como lo hacen dnd5e, Midi-QOL y AC5E.
- **AC5E:** el tipo de cambio de efecto es `ac5e` (`CONFIG.ActiveEffect.changeTypes.ac5e`); sus casillas opcionales aparecen en el diálogo de daño.
- **`DialogV2.wait`:** si el callback de un botón devuelve `null` o `undefined`, `wait` devuelve el `action` del botón (una cadena). Para un botón *Cancelar*, compara con su `action`, no con `null`.
- **`touched(item)`** (`scripts/engine/util.mjs`) decide si el motor procesa un arma o munición: si añades un libro o un objeto con automatización propia sin propiedades `aa*`, inclúyelo ahí o el ataque no lo verá.
