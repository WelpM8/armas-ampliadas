# Arma improvisada — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un objeto «Arma improvisada» que, antes de atacar, pide objeto, dado (1d4–1d12), tipo, alcance, competencia y propiedades, se reconstruye con el constructor del catálogo para que las 239 propiedades funcionen, avisa al DJ y sigue con el ataque.

**Architecture:** Entrada nueva en el catálogo (`improvised-weapon`). Un módulo `scripts/improvised.mjs` convierte la configuración en una entrada de catálogo, la pasa por `buildItem` y calcula la actualización del objeto (con borrado de actividades sobrantes). Un diálogo (`scripts/apps/improvised-dialog.mjs`) pide la configuración. Un gancho `dnd5e.preUseActivity` corta el ataque, abre el diálogo, aplica y relanza el mismo ataque.

**Tech Stack:** Foundry VTT v14 (DialogV2, Hooks), dnd5e 6.1 (actividades), Node 22 para las pruebas (`tests/*.test.mjs`, `npm test`).

**Spec:** `docs/superpowers/specs/2026-12-13-arma-improvisada-design.md`

## Global Constraints

- Ids del módulo: `MODULE_ID = "armas-ampliadas"`; configuración en `flags.armas-ampliadas.improvised` = `{ label, die, type, thrown, proficient, props: [], values: {}, keep }`.
- Dados permitidos: 4, 6, 8, 10, 12 (cualquier otro → 4). Alcance arrojada: 20/60 ft.
- El catálogo identifica el objeto: `item.flags["armas-ampliadas"].id === "improvised-weapon"`.
- Nombre configurado: «<objeto> (improvisada)» en castellano, «<object> (improvised)» en inglés; sin objeto, el nombre del catálogo.
- Competencia por defecto: marcada si el actor tiene un rasgo que case con `/tavern brawler|camorrista|pendenciero/i`; si no, desmarcada.
- Tarjeta al DJ: susurro a todos los usuarios DJ, solo si quien configura no es DJ y la configuración cambió.
- Textos en `lang/es.json` y `lang/en.json` (mismas claves), bajo `AA.Improvised.*`.
- Cada versión: `module.json`, `package.json` y `scripts/constants.mjs` (`VERSION`); nota en `UPDATE_NOTES` (`scripts/migrate.mjs`); entrada en `CHANGELOG.md`; `npm run build:packs`.

## Review Focus

1. Propiedad con valor marcada sin escribir el valor → valor por defecto según su tipo (`dice` 1d4, `number` 1, `damageType` fire, `creatureType` el primero de su lista, `scatter` cono 15), nunca un error.
2. Reconfigurar quitando una propiedad con actividad (Desarmar) → su actividad desaparece del objeto (no queda un botón huérfano en el HUD).
3. Ataque lanzado desde el HUD con un modo (Momentum, a dos manos) → tras reconstruir, se relanza con el mismo modo si existe; si ya no existe, sin modo.
4. Arma improvisada sin dueño (en el compendio o la barra lateral) → el gancho no hace nada.
5. Las 239 propiedades de arma, una a una con su valor por defecto, se reconstruyen sin error.

---

### Task 1: El arma en el catálogo, fuera del botín

**Files:**
- Modify: `scripts/data/catalog.mjs` (fila en `SIMPLE_M`), `scripts/build.mjs` (`buildWeapon`: actividad de utilidad), `scripts/loot.mjs` (`equipmentPool`), `lang/es.json`, `lang/en.json`
- Test: `tests/improvised.test.mjs` (nuevo, en `tests/run-all.mjs`)

**Interfaces:**
- Produces: entrada `improvised-weapon` (`kind: "weapon"`, `category: "simpleM"`, daño 1d4 bludgeoning, coste 0); actividad `aaImprovise000000` (utility, `activation: "special"`, nombre `loc("Improvised.ChangeAct")`) en todo objeto construido desde una entrada con ese id.

- [ ] **Step 1: Write the failing test** `tests/improvised.test.mjs`, apartado 1:
```js
const e = CATALOG.find(c => c.id === "improvised-weapon");
assert.equal(e.category, "simpleM"); assert.deepEqual([e.damage.number, e.damage.die, e.damage.types[0]], [1, 4, "bludgeoning"]);
assert.equal(entryCostGp(e.cost), 0);
const built = buildItem(e);
assert.equal(built.flags["armas-ampliadas"].id, "improvised-weapon");
assert.equal(built.system.activities.aaImprovise000000.type, "utility");
assert.ok(!equipmentPool("legendary", "weapon").some(x => x.entry?.id === "improvised-weapon"), "fuera del botín");
```
(`entryCostGp` de `scripts/merchants.mjs`; la tienda ya descarta coste 0.)
- [ ] **Step 2:** `node tests/improvised.test.mjs` → falla (no existe la entrada).
- [ ] **Step 3:** Fila `["improvised-weapon", "Improvised Weapon", "Arma improvisada", "0 gp", "1d4 bludgeoning", "1 lb.", ""]` en `SIMPLE_M`; en `buildWeapon`, si `entry.id === "improvised-weapon"`, añadir la actividad; en `equipmentPool`, excluir esa id. Icono: uno de `ITEM_ICONS` ya usado (el de `club`).
- [ ] **Step 4:** prueba pasa; `npm test` → `fixes-1-57-1` (nombres únicos) y `packs-prebuilt` siguen; regenerar compendios si `packs-prebuilt` lo pide.
- [ ] **Step 5: Commit** `feat: arma improvisada en el catálogo`.

### Task 2: De configuración a arma (`scripts/improvised.mjs`)

**Files:**
- Create: `scripts/improvised.mjs`
- Test: `tests/improvised.test.mjs` (apartados 2–3)

**Interfaces:**
- Consumes: `buildItem(entry)` (`scripts/build.mjs`), `PROPERTIES` (`scripts/data/properties.mjs`).
- Produces:
  - `isImprovised(item): boolean`
  - `normalizeImprovised(cfg, actor?): Config` (dado válido, tipo, booleanos, props solo claves de arma conocidas, valores solo de props elegidas y con valor por defecto si falta)
  - `defaultImprovised(actor, item): Config` (lo guardado, o 1d4 contundente, cuerpo a cuerpo, competencia según rasgo)
  - `improvisedEntry(cfg): CatalogEntry`
  - `improvisedUpdate(item, cfg): object` (actualización para `item.update`)
  - `applyImprovised(item, cfg): Promise<Item>` (normaliza, actualiza, avisa al DJ — el aviso en Task 3)
  - `PARAM_DEFAULTS` (valores por defecto por tipo de `param`)

- [ ] **Step 1: Write the failing tests:**
```js
const cfg = normalizeImprovised({ label: "Pata de mesa", die: 8, type: "bludgeoning", thrown: true, proficient: true, props: ["aaBrutal", "aaDisarm", "aaFlexible", "nope"], values: {} });
assert.deepEqual(cfg.props, ["aaBrutal", "aaDisarm", "aaFlexible"]); assert.equal(cfg.values.aaFlexible, "1d4");
assert.equal(normalizeImprovised({ die: 7 }).die, 4);
const up = improvisedUpdate(item, cfg);
assert.equal(up.name, "Pata de mesa (improvisada)");
assert.equal(up["system.damage.base"].denomination, 8);
assert.deepEqual([up["system.range.value"], up["system.range.long"]], [20, 60]);
assert.ok(up["system.properties"].includes("thr") && up["system.properties"].includes("aaBrutal"));
assert.equal(up["system.proficient"], 1);
assert.ok(up["system.activities"].aaDisarm00000000 && up["system.activities"].aaFlexible000000);
assert.deepEqual(up[`flags.armas-ampliadas.improvised`], cfg);
// Review Focus 2: quitar Desarmar borra su actividad
item.system.activities = new Map(Object.entries(up["system.activities"]));
const up2 = improvisedUpdate(item, normalizeImprovised({ ...cfg, props: ["aaBrutal"] }));
assert.ok("system.activities.-=aaDisarm00000000" in up2);
assert.ok(!("system.activities.-=aaImprovise000000" in up2) && !("system.activities.-=aaAttack00000000" in up2));
// Review Focus 1 y 5: las 239, una a una, con su valor por defecto
for (const p of PROPERTIES.filter(p => p.kind === "weapon")) assert.doesNotThrow(() => improvisedUpdate(item, normalizeImprovised({ props: [p.key] })), p.key);
// Competencia por defecto con Camorrista de taberna
assert.equal(defaultImprovised(actorWith("Camorrista de taberna"), item).proficient, true);
assert.equal(defaultImprovised(actorWith("Atleta"), item).proficient, false);
```
- [ ] **Step 2:** falla (no existe el módulo).
- [ ] **Step 3:** implementar. `improvisedUpdate` toma de `buildItem(improvisedEntry(cfg))`: `system.damage.base`, `system.properties`, `system.range.value/long` (null si no es arrojada), `system.activities` (las nuevas) y `system.activities.-=<id>` para las que tiene el objeto y no el nuevo, `system.description.value`, `system.proficient` (1/0), `flags.armas-ampliadas.props` (valores) y `flags.armas-ampliadas.improvised`. El nombre según `game.i18n.lang`.
- [ ] **Step 4:** pasa.
- [ ] **Step 5: Commit** `feat: arma improvisada reconstruida con el constructor del catálogo`.

### Task 3: Tarjeta al DJ

**Files:** Modify `scripts/improvised.mjs`; Test `tests/improvised.test.mjs` (apartado 4)

**Interfaces:**
- Produces: `improvisedNoticeHTML(actor, item, cfg): string`; `applyImprovised` crea `ChatMessage` con `whisper` = ids de usuarios DJ.

- [ ] **Step 1:** pruebas: con `game.user.isGM = false` y una configuración nueva, `ChatMessage.create` recibe `whisper` con los ids DJ y el contenido nombra actor, objeto, «1d8», el tipo y cada propiedad (por su nombre traducido); con la misma configuración otra vez, no se crea; con `game.user.isGM = true`, no se crea.
- [ ] **Step 2:** falla. **Step 3:** implementar (comparar con la configuración guardada antes de actualizar). **Step 4:** pasa. **Step 5: Commit** `feat: aviso al DJ del arma improvisada`.

### Task 4: La ventana (`scripts/apps/improvised-dialog.mjs`)

**Files:** Create `scripts/apps/improvised-dialog.mjs`; Modify `styles/apps.css`, `lang/*.json`; Test `tests/improvised.test.mjs` (apartado 5)

**Interfaces:**
- Consumes: `defaultImprovised`, `normalizeImprovised`, `PARAM_DEFAULTS`.
- Produces: `improvisedDialogHTML(actor, item, cfg): string`; `readImprovisedForm(form | Record<string,string|string[]>): Config`; `openImprovisedDialog(actor, item, { attack = true } = {}): Promise<Config|null>` (DialogV2; botones «Atacar» (por defecto) o «Guardar» si `attack` es falso, y «Cancelar» → null).

- [ ] **Step 1:** pruebas del HTML: campo `name="label"`; radios `name="die"` 4/6/8/10/12 con el de la configuración marcado; `select name="type"` con los tipos de daño (contundente, cortante, perforante primero); casillas `thrown`, `proficient`, `keep`; buscador `name="propSearch"`; las de D&D (`lgt fin hvy rch two ver`) en su grupo arriba y las del módulo debajo, ordenadas por nombre traducido, cada una `name="props" value="<clave>"` con su descripción en `data-tooltip`; las elegidas, marcadas; las que tienen `param`, un campo `name="value.<clave>"`. `readImprovisedForm` con `{ label: "Ancla", die: "12", type: "bludgeoning", thrown: "on", props: ["aaBrutal","aaFlexible"], "value.aaFlexible": "1d6" }` → `{ label: "Ancla", die: 12, thrown: true, proficient: false, props: ["aaBrutal","aaFlexible"], values: { aaFlexible: "1d6" }, keep: false }`.
- [ ] **Step 2:** falla. **Step 3:** implementar (estilo de las ventanas 1.63: secciones con título, el dado como botones segmentados, buscador que filtra la lista en el sitio sin volver a pintar, contador de elegidas). **Step 4:** pasa. **Step 5: Commit** `feat: ventana del arma improvisada`.

### Task 5: Antes de atacar

**Files:** Modify `scripts/improvised.mjs` (`onImprovisedPreUse`, `registerImprovised`), `scripts/main.mjs` (llamar `registerImprovised()` junto a los demás `register*`); Test `tests/improvised.test.mjs` (apartado 6)

**Interfaces:**
- Consumes: `openImprovisedDialog`, `applyImprovised`.
- Produces: `onImprovisedPreUse(activity, usageConfig, dialogConfig, messageConfig): false|undefined`; `registerImprovised()` (gancho `dnd5e.preUseActivity`; la actividad `aaImprovise000000` abre la ventana con `attack: false`, aplica y no ataca).

- [ ] **Step 1:** pruebas con `openImprovisedDialog` sustituible (exportar `setImprovisedDialog(fn)` para las pruebas):
  - ataque de un arma improvisada sin configurar → devuelve `false`; tras resolver la ventana, `applyImprovised` actualiza el objeto y el ataque se relanza con `{ ...usageConfig, attackMode: "twoHanded", aaImprovisedReady: true }`;
  - si la ventana devuelve null → no se relanza;
  - `usageConfig.aaImprovisedReady` o configuración con `keep: true` → devuelve `undefined` (sigue);
  - arma normal → `undefined`; arma improvisada sin `actor` → `undefined` (Review Focus 4);
  - modo que ya no existe tras reconstruir → se relanza sin `attackMode` (Review Focus 3);
  - actividad de utilidad `aaImprovise000000` → abre con `attack: false`, aplica, devuelve `false`, no ataca.
- [ ] **Step 2:** falla. **Step 3:** implementar. **Step 4:** pasa; `npm test` completo. **Step 5: Commit** `feat: el arma improvisada pregunta antes de atacar`.

### Task 6: Versión 1.67.0

**Files:** `module.json`, `package.json`, `scripts/constants.mjs`, `scripts/migrate.mjs` (`UPDATE_NOTES["1.67.0"]`), `CHANGELOG.md`, `README.md`, `scripts/manual.mjs` (tarjeta «Armas improvisadas»: cómo usar el objeto), `packs/*` (`npm run build:packs`)

- [ ] **Step 1:** subir la versión y escribir nota, entrada, README y manual.
- [ ] **Step 2:** `npm run build:packs && npm test > /tmp/t.log; echo $?` → 0 y `ALL … TEST SUITES PASSED`.
- [ ] **Step 3:** ver la ventana en el banco (`/tmp/aahud`) y corregir lo que se vea mal.
- [ ] **Step 4:** `git archive` a `/home/claude/armas-ampliadas-v1.67.0.zip`, descomprimir aparte y `npm test` desde ahí → 0.
- [ ] **Step 5: Commit** `1.67.0: arma improvisada`.
