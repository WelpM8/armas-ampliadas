# Tienda, Forja de PNJ y Botín (1.58.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Encargos a PNJ con plazo (o al momento), tienda clara para el jugador, Forja con memoria y pestañas vacías atenuadas, y Botín rápido con reparto entre el grupo.

**Architecture:** Un módulo nuevo `scripts/commissions.mjs` envuelve los servicios que ya existen: el servicio se aplica y se cobra como hoy y, si lo hace un PNJ en modo plazo, el objeto resultante se guarda en una bandera del personaje y sale de la ficha hasta que el DJ activo lo devuelve al avanzar el tiempo del mundo. Tienda, Forja y Botín cambian en sus ventanas (`apps/*.mjs`) con funciones puras nuevas y probadas (`merchants.mjs`, `loot.mjs`) y CSS.

**Tech Stack:** Foundry VTT v13–v14 (ApplicationV2), dnd5e 6.x, ES modules, pruebas Node (`node tests/run-all.mjs`), Chromium (Playwright) para comprobar el aspecto.

**Spec:** `docs/superpowers/specs/2026-12-12-tienda-forja-botin-design.md`

## Global Constraints

- Foundry v13 mínimo, verificado v14; dnd5e 6.x; DJ y jugadores en clientes distintos.
- No cambian reglas, precios ni el contenido de los libros. Sin Item Piles.
- Textos nuevos en `lang/es.json` y `lang/en.json` bajo `AA.` con paridad (lo comprueba `tests/static.test.mjs`).
- Cada `loc("…")` con su clave en los dos idiomas; borrar claves con `unsetPath` (ForcedDeletion en v14).
- Versión 1.58.0 en `module.json`, `package.json` y `scripts/constants.mjs`; entrada en `CHANGELOG.md`.
- Pruebas nuevas en `tests/*.test.mjs` y en la lista de `tests/run-all.mjs`.

## Review Focus

1. Un **jugador** encarga en la tienda abierta para todos: su cliente sólo escribe su propio personaje (sin ajustes del mundo ni socket). → prueba en Task 1 con `game.user.isGM = false`.
2. **No había DJ conectado** cuando avanzó el tiempo: al entrar el DJ, `ready` entrega lo vencido. → prueba en Task 1.
3. **El PNJ se borró** antes de la entrega: el encargo se entrega igual con el nombre guardado. → prueba en Task 1.
4. **Arma equipada y en un contenedor que ya no existe**: vuelve sin equipar y suelta. → prueba en Task 1.
5. **Tienda estrecha** (ventana de 560 px): nada sobresale por la derecha. → comprobación en Chromium en Task 6.

---

### Task 1: Encargos (núcleo)

**Files:**
- Create: `scripts/commissions.mjs`
- Modify: `scripts/merchants.mjs` (`normalizeMerchant`: `workMode`), `scripts/engine/cards.mjs` (acciones de tarjeta), `scripts/main.mjs` (registro), `lang/es.json`, `lang/en.json`
- Test: `tests/commissions.test.mjs`, `tests/run-all.mjs`

**Interfaces:**
- Produces:
  - `COMMISSION_KINDS = ["upgrade","enchant","arcane","nybor","runestone","material"]`
  - `commissionDays(kind: string, plan: object, item?: Item): number` — mejoras: `plan.def.time` «Nd» → N, «1hUnit» → `quantity/24`; nybor/arcane: `plan.days`; enchant/runestone/material: `min(30, max(1, ceil(plan.rawCost ?? plan.cost) / 100))`.
  - `isTimedMerchant(merchant): boolean` — `merchant?.workMode !== "instant"` y hay mercader.
  - `async placeCommission(actor, { before, item, merchant, kind, service, days, paidGp, materials }): Promise<object>` — `before` = `item.toObject()` antes del servicio; borra `item`, añade el encargo a `flags.armas-ampliadas.commissions`, tarjeta en el chat; devuelve el encargo.
  - `commissionsOf(actor): object[]`; `allCommissions(): {actor, c}[]`.
  - `async deliverCommission(actor, id, { early = false } = {}): Promise<Item|null>` — crea `result` con `keepId`, `system.equipped=false`, contenedor perdido → sin contenedor; quita el encargo; tarjeta.
  - `async cancelCommission(actor, id): Promise<Item|null>` — crea `original` (keepId), devuelve `paidGp` con `addGold`, quita el encargo; tarjeta con `materials`.
  - `async deliverDue(worldTime = game.time.worldTime): Promise<number>` — sólo el DJ activo; entrega los vencidos de todos los personajes.
  - `timeLeftLabel(c, now = game.time.worldTime): string` — «3 días 4 h», «5 h», «Lista».
  - `registerCommissions()` — `updateWorldTime` y `ready` → `deliverDue`.
  - Acciones de tarjeta: `aa-commission-deliver`, `aa-commission-cancel` (datos `actor`, `id`; sólo DJ).
  - `normalizeMerchant(data).workMode` ∈ `"timed" | "instant"`, por defecto `"timed"`.

- [ ] **Step 1: Write the failing test** `tests/commissions.test.mjs` with fakes (actor with `items`, `flags`, `update`, `setFlag`, `createEmbeddedDocuments` honoring `keepId`, `deleteEmbeddedDocuments`; `game.time.worldTime`; `ChatMessage.create` recording). Assertions:

```js
assert.equal(commissionDays("upgrade", { def: { time: "10d" } }), 10);
assert.equal(commissionDays("upgrade", { def: { time: "1hUnit" } }, { system: { quantity: 12 } }), 0.5);
assert.equal(commissionDays("nybor", { days: 25 }), 25);
assert.equal(commissionDays("enchant", { cost: 1000 }), 10);
assert.equal(commissionDays("material", { cost: 40 }), 1);
assert.equal(commissionDays("runestone", { cost: 10000 }), 30);
assert.equal(normalizeMerchant({ id: "m" }).workMode, "timed");
assert.equal(normalizeMerchant({ id: "m", workMode: "instant" }).workMode, "instant");
assert.equal(isTimedMerchant(null), false); assert.equal(isTimedMerchant({ workMode: "instant" }), false); assert.equal(isTimedMerchant({}), true);
// jugador (no DJ) encarga: el objeto sale de la ficha y el encargo queda en su personaje
game.user.isGM = false;
const c = await placeCommission(ana, { before, item: sword, merchant: { id: "m1", name: "Herrería" }, kind: "upgrade", service: "Sangrante", days: 10, paidGp: 11, materials: [] });
assert.equal(ana.items.get(sword.id), undefined);
assert.equal(commissionsOf(ana).length, 1); assert.equal(c.readyAt, 1000 + 10 * 86400);
assert.match(lastChat(), /Herrería[\s\S]*Sangrante/);
assert.equal(timeLeftLabel(c, 1000 + 6 * 86400 + 3600), "3 días 23 h");
// antes de plazo no entrega; sin DJ activo tampoco
assert.equal(await deliverDue(1000 + 9 * 86400), 0);
game.user.isGM = true; assert.equal(await deliverDue(1000 + 10 * 86400), 1);
const back = ana.items.get(sword.id); assert.ok(back); assert.equal(back.system.equipped, false); assert.equal(back.system.container, null);
assert.equal(commissionsOf(ana).length, 0);
// el PNJ ya no existe: se entrega con el nombre guardado; «Entregar ya»
const c2 = await placeCommission(ana, { before: b2, item: axe, merchant: { id: "gone", name: "Taller viejo" }, kind: "material", service: "Plata", days: 3, paidGp: 100, materials: [] });
await deliverCommission(ana, c2.id, { early: true }); assert.ok(ana.items.get(axe.id)); assert.match(lastChat(), /Taller viejo/);
// cancelar: vuelve el original y el oro
const gp0 = ana.system.currency.gp;
const c3 = await placeCommission(ana, { before: { ...b3, name: "Lanza" }, item: spear, merchant: m, kind: "enchant", service: "E", days: 10, paidGp: 1000, materials: ["Kit de herrero"] });
await cancelCommission(ana, c3.id);
assert.equal(ana.items.get(spear.id).name, "Lanza"); assert.equal(ana.system.currency.gp, gp0 + 1000); assert.match(lastChat(), /Kit de herrero/);
```

- [ ] **Step 2: Run** `node tests/commissions.test.mjs` — Expected: FAIL (no existe `scripts/commissions.mjs`).
- [ ] **Step 3: Implement** the Interfaces above in `scripts/commissions.mjs`; `workMode` in `normalizeMerchant`; card actions in `onCardAction` (GM check → `Errors.notOwner`); `registerCommissions()` called from `main.mjs` `ready`. Strings under `AA.Commission.*`.
- [ ] **Step 4: Run** `node tests/commissions.test.mjs && node tests/run-all.mjs` — Expected: PASS, `ALL 12 TEST SUITES PASSED`.
- [ ] **Step 5: Commit** `feat: encargos a PNJ con plazo (núcleo)`.

### Task 2: Encargos en la Forja del PNJ y en el Creador de mercaderes

**Files:**
- Modify: `scripts/apps/forge-app.mjs`, `scripts/apps/merchant-app.mjs`, `lang/*.json`
- Test: `tests/commissions.test.mjs` (más casos)

**Interfaces:**
- Consumes: Task 1 (`placeCommission`, `commissionDays`, `isTimedMerchant`, `commissionsOf`, `allCommissions`, `deliverCommission`, `cancelCommission`, `timeLeftLabel`).
- Produces:
  - `ForgeApp.prototype._finishService(kind, plan, before, done, pay): Promise<object|null>` — si `isTimedMerchant(this.merchant)` y `kind` ∈ `COMMISSION_KINDS`, llama a `placeCommission` con `paidGp = pay ? merchantPrice(plan.rawCost ?? plan.cost, merchant) : 0` (materiales: el coste ya ajustado del plan), `materials` = nombres de `plan.kitItem/ingotItem/runeItem/stoneItem`; si no, `null`.
  - `commissionPreviewNote(kind, plan, merchant, item): string` — «Encargo: lista en N días» o `""`.
  - `commissionsPanelHTML(entries: {actor, c}[], { gm: boolean, now: number }): string` — filas con objeto, PNJ, servicio, tiempo; botones `data-action="commissionDeliver|commissionCancel"` sólo con `gm`.
  - Las seis `submit*` (Upgrade, Enchant, Arcane, Nybor, Runestone, Material) toman `before = item.toObject()` antes del servicio y llaman a `_finishService`; la notificación dice «encargado» en vez de «hecho» cuando hay encargo.
  - Forja con PNJ: sección «Encargos en curso» del personaje; cabecera del PNJ con «Encargo con plazo» / «Al momento».
  - Creador de mercaderes: selector `workMode` y panel «Encargos pendientes» (todos) con las mismas acciones.

- [ ] **Step 1: Failing tests** in `tests/commissions.test.mjs`:

```js
assert.equal(commissionPreviewNote("upgrade", { def: { time: "10d" } }, { workMode: "timed" }), "Encargo: lista en 10 días");
assert.equal(commissionPreviewNote("upgrade", { def: { time: "10d" } }, { workMode: "instant" }), "");
assert.equal(commissionPreviewNote("upgrade", { def: { time: "10d" } }, null), "");
const html = commissionsPanelHTML([{ actor: ana, c }], { gm: true, now: c.placedAt });
assert.match(html, /Espada larga[\s\S]*Herrería[\s\S]*10 días/); assert.match(html, /data-action="commissionDeliver"/);
assert.doesNotMatch(commissionsPanelHTML([{ actor: ana, c }], { gm: false, now: c.placedAt }), /commissionDeliver|commissionCancel/);
const src = fs.readFileSync("scripts/apps/forge-app.mjs", "utf8");
for (const fn of ["submitUpgrade", "submitEnchant", "submitArcane", "submitNybor", "submitRunestone", "submitMaterial"])
  assert.match(src.slice(src.indexOf(`async ${fn}()`), src.indexOf("\n  }\n", src.indexOf(`async ${fn}()`))), /_finishService\(/, fn);
assert.match(fs.readFileSync("scripts/apps/merchant-app.mjs", "utf8"), /name="workMode"/);
```

- [ ] **Step 2: Run** — Expected: FAIL (`commissionPreviewNote` no exportada).
- [ ] **Step 3: Implement** the Interfaces; los helpers puros viven en `scripts/commissions.mjs`; acciones nuevas en las `actions` de ambas ventanas.
- [ ] **Step 4: Run** `node tests/run-all.mjs` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: encargos en la Forja del PNJ y en el Creador de mercaderes`.

### Task 3: Tienda clara

**Files:**
- Modify: `scripts/merchants.mjs`, `scripts/apps/forge-app.mjs`, `styles/armas.css`, `lang/*.json`
- Test: `tests/shop-forge-loot.test.mjs` (nuevo), `tests/run-all.mjs`

**Interfaces:**
- Produces:
  - `shopSummary(shopEntry): string` — `inspectShopEntry(shopEntry).stats.join(" · ")`, con caché por `id`; `""` si no hay.
  - `compareWithEquipped(actor, shopEntry): { label: string, better: boolean } | null` — armadura del cuerpo vs. equipada del cuerpo (CA base), escudo vs. escudo equipado (CA), arma vs. la mejor equipada del mismo alcance (daño medio del dado base, `n*(d+1)/2`); `null` si igual o sin referencia. Etiquetas `AA.Merchant.CmpAC` («{sign}{n} CA») y `AA.Merchant.CmpDmg` («Daño medio {sign}{n}»), número con coma decimal en español (`toLocaleString`).
  - Fila: línea de resumen = `shopSummary` (o la descripción si vacío, nunca la rareza otra vez) + pastilla de comparación `aa-cmp is-better|is-worse`.
  - Barra fija `aa-shop-cartbar` al pie del panel de compra: nº, total, lo que queda, «Pagar» (`data-action="buyCart"`), y botón que despliega el detalle del carrito.
  - CSS: `.armas-ampliadas fieldset { min-inline-size: 0; }`; `.aa-shop-row { flex-wrap: wrap }` con `.aa-shop-buy { margin-left: auto }`; `.aa-shop-cartbar { position: sticky; bottom: 0 }`.

- [ ] **Step 1: Failing tests**:

```js
const longsword = shopItem("longsword"), plate = shopItem("plate"), chain = itemOn(ana, "chain-mail", { equipped: true });
assert.match(shopSummary(longsword), /^1d8 cortante/);
assert.deepEqual(compareWithEquipped(ana, plate), { label: "+2 CA", better: true });
equip(ana, "greatsword"); assert.equal(compareWithEquipped(ana, longsword).better, false); assert.match(compareWithEquipped(ana, longsword).label, /^Daño medio −2,5/);
assert.equal(compareWithEquipped(emptyActor, longsword), null);
const css = fs.readFileSync("styles/armas.css", "utf8");
assert.match(css, /\.armas-ampliadas fieldset\s*\{[^}]*min-inline-size:\s*0/); assert.match(css, /\.aa-shop-cartbar\s*\{[^}]*position:\s*sticky/);
```

- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node tests/run-all.mjs` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: tienda clara — resumen, comparación, carrito fijo y sin desbordes`.

### Task 4: Forja — pestañas vacías y memoria

**Files:**
- Modify: `scripts/apps/forge-app.mjs`, `scripts/settings.mjs`, `styles/armas.css`
- Test: `tests/shop-forge-loot.test.mjs`

**Interfaces:**
- Produces:
  - Ajuste de cliente oculto `forgeMemory` (`type: Object, default: {}`), forma `{ tab, items: { upgrades, enchant, arcane, nybor, runestones, materials, rounds } }`.
  - `forgeMemory(): object`, `async rememberForge(patch): Promise<void>` en `forge-app.mjs` (exportadas).
  - Pestaña con contador 0 → clase `is-empty`; al cambiar de pestaña u objeto se guarda; al abrir sin `sel.tab`, la pestaña y objetos recordados si siguen existiendo.

- [ ] **Step 1: Failing tests**: con `game.settings` falso en memoria, `await rememberForge({ tab: "materials", items: { materials: "x1" } }); assert.deepEqual(forgeMemory(), { tab: "materials", items: { materials: "x1" } });` y `await rememberForge({ items: { upgrades: "y" } })` conserva `materials`; `assert.match(css, /\.aa-forge-tab\.is-empty/)`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node tests/run-all.mjs` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: Forja con memoria y pestañas vacías atenuadas`.

### Task 5: Botín rápido y reparto

**Files:**
- Modify: `scripts/loot.mjs`, `scripts/apps/loot-app.mjs`, `scripts/settings.mjs`, `styles/armas.css`, `lang/*.json`
- Test: `tests/shop-forge-loot.test.mjs`

**Interfaces:**
- Produces:
  - `partyMembers(): Actor[]` en `loot.mjs` (personajes con dueño jugador; si no hay, todos los personajes) — y `splitCoinsToParty` la usa.
  - `async distributeLoot(loot, assignments: Record<uid, actorId>): Promise<{ given: {actor: string, items: string[]}[], count: number }>` — crea cada objeto asignado en su personaje (sin monedas), lo quita de `loot.items`, tarjeta en el chat; ignora asignaciones vacías o a personajes que no existen.
  - Ajuste de cliente oculto `lootConfig` (Object, `{}`); `LootCreatorApp.cfg` empieza con `{ ...defaults, ...lootConfig }` y se guarda en cada cambio.
  - Vista: fila superior con plantillas y «Generar botín»; campos principales; `<details class="aa-loot-more">` «Más opciones» con cantidades, casillas, multiplicador y Marcas; en cada objeto `<select data-assign="uid">`; botón «Repartir (n)» `data-action="distributeLoot"`.
  - CSS de `.aa-forge-pill.is-brand`: texto `#8a4510` por defecto y en `.theme-light`, `#f6cfa4` en `.theme-dark`, con la regla anidada `.theme-dark .theme-light` / `.theme-light .theme-dark` para ventanas con tema propio.

- [ ] **Step 1: Failing tests**: con dos personajes (Ana, Beto) y un botín de 3 objetos, `assignments = { u1: "ana", u2: "beto", u3: "" }` → `count === 2`, Ana recibe 1, Beto 1, `loot.items.length === 1`, chat con «Ana» y «Beto»; asignación a `"nadie"` se ignora; `assert.match(lootSrc, /<details class="aa-loot-more"/)`; `assert.match(css, /\.theme-dark[^{]*\.aa-forge-pill\.is-brand/)`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node tests/run-all.mjs` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: botín rápido, recordado y repartible entre el grupo`.

### Task 6: Acabado, comprobación visual y entrega

**Files:**
- Modify: `scripts/manual.mjs` (página de la Forja: encargos), `CHANGELOG.md`, `module.json`, `package.json`, `scripts/constants.mjs`

- [ ] **Step 1:** Manual (sección de mercaderes/encargos), CHANGELOG 1.58.0, versión 1.58.0 en los tres sitios.
- [ ] **Step 2: Run** `node tests/run-all.mjs` — Expected: `ALL 13 TEST SUITES PASSED`.
- [ ] **Step 3: Visual check** con `/tmp/aatest-ua/preview-shop.mjs` (Forja con y sin PNJ, Tienda, Creador de mercaderes, Botín) a 560 px, tema claro y oscuro: ninguna ventana con `scrollWidth > clientWidth` ni elementos más allá del borde derecho; mirar las capturas.
- [ ] **Step 4:** Commit y zip `armas-ampliadas-v1.58.0.zip` (`git archive`, carpeta `armas-ampliadas/`); pasar las pruebas desde el zip descomprimido.
