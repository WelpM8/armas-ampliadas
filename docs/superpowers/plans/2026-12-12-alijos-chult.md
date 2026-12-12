# Alijos de Chult con hallazgos del arsenal — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Al abrir un alijo en Expedición por Chult, Armas Ampliadas puede añadir 1–2 hallazgos con sabor a Chult (armas con Marca o material, armadura ligera, materiales de selva, consumibles) que el DJ entrega con un clic.

**Architecture:** Expedición 1.8.1 anuncia `expedicion-chult.cacheOpened` al final de `openCache` (`/home/claude/expc/scripts/tables.mjs`). Armas Ampliadas 1.59.0 lo escucha en un módulo nuevo `scripts/chult-caches.mjs`, genera el hallazgo con la maquinaria de `scripts/loot.mjs` (temática nueva «chult», lore de Chult) y publica una tarjeta para el DJ cuyas acciones resuelve `scripts/engine/cards.mjs`.

**Tech Stack:** Foundry VTT v13–v14, dnd5e 6.x, ES modules, pruebas Node.

**Spec:** `docs/superpowers/specs/2026-12-12-alijos-chult-design.md`

**Repos:** Expedición en `/home/claude/expc` (rama `aviso-alijos`); Armas Ampliadas en `/home/claude/aa157` (rama `alijos-chult`).

## Global Constraints

- Foundry v13 mínimo, verificado v14; dnd5e 6.x; el aviso corre en el cliente del DJ que abrió el alijo.
- Nombre del aviso: `expedicion-chult.cacheOpened`; datos `{ name, text, total, rolls, extra, meatgrinder, recipientId, finderId, zone, terrain, terrainLabel, day, messageId }`.
- Cantidad 1 (2 con picadora); grados t1 ≤4, t2 ≤10, t3 ≤16, t4 ≥17; con 18–20 en el alijo, rareza máxima un escalón más.
- Pesos: arma 45 %, consumible 25 %, material 20 %, armadura ligera o escudo 10 %. Sin pólvora; sin armadura media ni pesada.
- Ajustes del mundo de AA: `chultCaches` (Boolean, true) y `chultCacheChance` (Number 0–100, paso 5, 50).
- Textos nuevos en `lang/es.json` y `lang/en.json` bajo `AA.` con paridad; versiones AA 1.59.0 (module.json, package.json, constants.mjs) y Expedición 1.8.1 (module.json); CHANGELOG en los dos.

## Review Focus

1. **Sin destinatario** (grupo vacío o `recipientId` de un actor borrado): la tarjeta sale sin «Entregar a…», con Generador y Descartar. → Task 3.
2. **Doble clic o dos DJ en «Entregar»**: sólo se entrega una vez. → Task 3.
3. **Un jugador** recibe el aviso (no debería, pero si ocurre) o el ajuste está apagado o la probabilidad es 0: nada. → Task 3.
4. **Arma sin material posible ni Marca**: se elige otra arma; ningún arma hallada sale «normal». → Task 3.
5. **Expedición sin Armas Ampliadas** (nadie escucha el aviso): el alijo funciona igual. → Task 1 (la prueba corre sin oyentes).

---

### Task 1: Expedición 1.8.1 — aviso `cacheOpened`

**Files:**
- Modify: `/home/claude/expc/scripts/tables.mjs` (`openCache`), `module.json`, `CHANGELOG.md`, `README.md`, `scripts/data/manual-pages.mjs` (fila de integraciones)
- Create: `/home/claude/expc/tests/cache-hook.test.mjs`, `.gitattributes` (`tests export-ignore`)

**Interfaces:**
- Produces: `Hooks.callAll("expedicion-chult.cacheOpened", data)` con el contrato de Global Constraints; `terrainLabel` = `loc(\`Zone.${terrain}\`)` o `""`; `day` = `getDay()`; `messageId` = id de la tarjeta del resultado.

- [ ] **Step 1: Failing test** `tests/cache-hook.test.mjs` con globales simulados (`Roll` de total fijo, `ChatMessage.create` → `{ id: "msg1" }`, `game.actors` con Ana, ajustes en memoria, `Hooks.callAll` que registra):
  - `await openCache({ finderId: "ana" })` con tirada 19 → un aviso `expedicion-chult.cacheOpened` con `name: "Bolsa de monedas"`, `total: 19`, `rolls: [19]`, `extra: null`, `meatgrinder: false`, `recipientId: "ana"`, `finderId: "ana"`, `messageId: "msg1"`, y las claves `zone`, `terrain`, `terrainLabel`, `day` presentes.
  - Con picadora (ajuste) y tiradas 3, 19, d8 = 6 → `rolls: [3, 19]`, `total: 19`, `meatgrinder: true`, `extra: { total: 6, name: "Gema" }`.
  - Sin ningún oyente el alijo reparte igual (Ana gana 2d6×10 po).
- [ ] **Step 2: Run** `node tests/cache-hook.test.mjs` — Expected: FAIL (no hay aviso).
- [ ] **Step 3: Implement** el aviso tras `postCard` en `openCache`; documentar el contrato en README, CHANGELOG 1.8.1 y la fila «Armas y Armaduras Ampliadas» de integraciones del manual; versión 1.8.1.
- [ ] **Step 4: Run** `node tests/cache-hook.test.mjs` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: aviso expedicion-chult.cacheOpened al abrir un alijo (1.8.1)`.

### Task 2: AA — temática «chult» y lore de Chult

**Files:**
- Modify: `scripts/loot.mjs`, `scripts/data/fr-lore.mjs`, `lang/*.json`
- Create: `tests/chult-caches.test.mjs` (y en `tests/run-all.mjs`)

**Interfaces:**
- Produces:
  - `LOOT_THEMES` incluye `"chult"`; `export function lootThemeMatches(entry, theme): boolean` (antes `matchesTheme`, privada).
  - `generateWeaponLore(item, brands, lang, rng, { region } = {})`: con `region: "chult"` usa sólo lugares, épocas y facciones de Chult.
  - `imbueWeaponWithBrands(itemData, maxMilestone, { region } = {})`; `buildLootEntry` acepta `opts.region` y `opts.materialChance` (por defecto 0.25) y pasa a exportarse.
- Regla «chult»: fuera pólvora (libros `lockedLoaded`/`arcaneArtillery`, propiedades `aaLLReload`/`aaBlackpowder`/`aaMisfire`, munición de armas de fuego, carpeta `bombs`); armadura sólo `light`; escudos, armas, munición y objetos maravillosos (no `lockedLoaded`) sí; materiales sólo de selva (`/wood|timber|lumber|dragonhide|amber|obsidian|riverine/`); consumibles `poisons`, `weaponOils`, `potions` y aceites de Monster Hunter.

- [ ] **Step 1: Failing tests**:
```js
assert.ok(LOOT_THEMES.includes("chult"));
assert.equal(lootThemeMatches(cat("longbow"), "chult"), true);
assert.equal(lootThemeMatches(cat("plate"), "chult"), false);
assert.equal(lootThemeMatches(cat("studded-leather"), "chult"), true);
assert.equal(lootThemeMatches(anyFirearm, "chult"), false);
assert.equal(lootThemeMatches(gear("darkwood-lumber"), "chult"), true);
assert.equal(lootThemeMatches(gear("adamantine-ingot"), "chult"), false);
assert.match(generateWeaponLore({ name: "Lanza" }, [{ key: "holy" }], "es", () => 0.3, { region: "chult" }), /Chult|Mezro|Omu|Nyanzaru|Kir Sabal|Orolunga|Hisari/);
assert.ok(flat["AA.Loot.Theme.chult"]); // y en en.json
```
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node tests/run-all.mjs` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: temática Chult en el botín y lore de Chult para las Marcas`.

### Task 3: AA — hallazgos del arsenal en los alijos

**Files:**
- Create: `scripts/chult-caches.mjs`
- Modify: `scripts/settings.mjs`, `scripts/main.mjs`, `scripts/engine/cards.mjs`, `scripts/apps/loot-app.mjs`, `lang/*.json`
- Test: `tests/chult-caches.test.mjs`

**Interfaces:**
- Consumes: Task 2 (`buildLootEntry`, `lootThemeMatches`, región `chult`); `partyMembers`, `LOOT_TIERS`, `awardLootToActor` de `loot.mjs`; `actorLevel` de `brands.mjs`.
- Produces:
  - `tierForLevel(level): "t1"|"t2"|"t3"|"t4"`; `partyLevel(): number` (media redondeada; 1 sin grupo).
  - `rollChultFind({ total, meatgrinder, level, day, terrainLabel, rng }): loot` con forma de `generateLoot` (`theme: "chult"`, monedas a 0).
  - `onCacheOpened(data): Promise<ChatMessage|null>`; `giveChultFind(message): Promise<number>`; `chultFindToGenerator(message)`; `discardChultFind(message)`.
  - `openLootWith(loot, { sourceName, theme })` en `apps/loot-app.mjs`.
  - Acciones de tarjeta `aa-chult-give`, `aa-chult-generator`, `aa-chult-discard` (sólo DJ).

- [ ] **Step 1: Failing tests**:
  - `tierForLevel`: 4→t1, 5→t2, 10→t2, 11→t3, 16→t3, 17→t4.
  - `rollChultFind({ total: 10, level: 3 })`: 1 objeto, `maxRarity: "uncommon"`; con `meatgrinder: true`, 2; con `total: 18`, `maxRarity: "rare"`.
  - 60 hallazgos con `rng` que fuerza arma: todos con `brands.length` o material (`flags.armas-ampliadas.material`); ninguno de pólvora.
  - 200 hallazgos mezclados: ninguna armadura media o pesada, ninguna pólvora; todos con `flags.armas-ampliadas.foundIn.kind === "chultCache"` y la línea «Hallado en un alijo» en la descripción.
  - `onCacheOpened`: jugador → null; `chultCaches` false → null; probabilidad 0 → null; probabilidad 100 → mensaje susurrado a los DJ con `flags["armas-ampliadas"].chultCache.loot.items.length === 1` y «Entregar a Ana»; `recipientId` inexistente → sin `aa-chult-give`.
  - `giveChultFind`: Ana recibe los objetos; mensaje público con «Ana» y los nombres; la tarjeta del DJ queda cerrada; un segundo `giveChultFind` devuelve 0 y no duplica.
  - Fuente: `cards.mjs` trata las tres acciones; `main.mjs` llama a `registerChultCaches(`; `settings.mjs` registra `chultCaches` y `chultCacheChance`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.** Arma: Marca con la probabilidad del grado (si sale, `brandChance: 1`, `region: "chult"`); si no, `materialChance: 1`; si aun así sale normal, otra arma (hasta 6 intentos).
- [ ] **Step 4: Run** `node tests/run-all.mjs` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: hallazgos del arsenal en los alijos de Expedición por Chult`.

### Task 4: Acabado y entrega

**Files:**
- Modify: `scripts/manual.mjs`, `CHANGELOG.md`, `module.json`, `package.json`, `scripts/constants.mjs`

- [ ] **Step 1:** Manual (integraciones: Expedición por Chult → alijos), CHANGELOG 1.59.0, versión 1.59.0.
- [ ] **Step 2: Run** `node tests/run-all.mjs` (AA) y `node tests/cache-hook.test.mjs` (Expedición) — Expected: PASS.
- [ ] **Step 3: Visual check:** la tarjeta del DJ y la pública renderizadas en el arnés de Chromium, tema claro y oscuro.
- [ ] **Step 4:** Commit; `armas-ampliadas-v1.59.0.zip` y `expedicion-chult-v1.8.1.zip` con `git archive` (carpetas `armas-ampliadas/` y `expedicion-chult/`); pruebas de AA desde el zip descomprimido.
