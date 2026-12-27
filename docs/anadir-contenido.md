# Añadir contenido: armas, armas de fuego, hierbas, drogas, venenos…

Para meter algo nuevo (de un libro, de un PDF o inventado) y que juegue con **las mismas reglas que todo lo demás**, aunque su libro diga otra cosa o no diga nada. Los pasos están probados: siguiéndolos con un libro inventado, las pruebas quedan en verde.

## La idea: el libro pone el qué, la mesa pone el cómo

De cada libro se toma el nombre, el aspecto, para qué sirve y la gracia que lo hace distinto. **Los sistemas son siempre los nuestros:**

| Si el libro trae… | Aquí se convierte en… |
|---|---|
| Un arma de fuego, con sus reglas de atasco o sin ellas | Número de **fallo** (1–3), tabla de averías, reparación y fabricante |
| Una hierba, seta o planta que se come, se fuma o se frota | Hierba de **Hamund**: una activa a la vez y **toxicidad** si se juntan; se forrajea por bioma y llega sin identificar |
| Una bebida | **Alcohol** con CD de 8 a 18 y puntos de intoxicación |
| Una droga | Intoxicación, salvación y **riesgo de adicción** de la tabla |
| Un veneno | Una de las cuatro vías (herida, contacto, ingerido, inhalado); los de herida se untan y piden la salvación **al impactar** |
| Una hierba o aceite para el arma | **Recubrimiento**: no se ingiere ni cuenta para la toxicidad |
| Una propiedad con otro nombre | La nuestra que haga lo mismo. Una nueva, solo si no hay ninguna parecida |
| Un precio o un dado que rompe la mesa | El que le toque por comparación, y se anota como cambio a propósito |

Si algo no encaja en ninguna fila, **pregúntale al usuario** antes de inventar un sistema.

## Cómo se trabaja

1. **Clasifica** cada cosa con la tabla de arriba y busca si ya existe (otro libro puede traerla con otro nombre). Repetida e idéntica: no se añade. Nunca se borra una que ya esté.
2. **Enséñale al usuario una lista corta** antes de escribir: nombre, en qué se convierte, y qué cambias del libro y por qué.
3. Añade los datos (secciones 1 a 5).
4. Pásale el comprobador, que dice qué hará cada cosa en mesa y qué le falta:
   ```
   npm run check:content -- rio-        # lo que empiece o contenga «rio-»
   npm run check:content                # todo; solo lo que falla
   ```
   Con cualquier `ERROR` no se entrega. Un `AVISO` se arregla o se explica.
5. `npm run build:packs`, `npm test`, versión y notas, como dice `CLAUDE.md` §5.

**Vale para todo:** ids en inglés, en minúsculas con guiones y un prefijo del libro (`rio-pistol`; en hierbas, `rio_moonBerry`), que **no se cambian nunca** una vez publicados. Nombre en español y en inglés. Toda cifra que use el juego (CD, dado, bonificador, duración) está también en su ficha, en los dos idiomas. En las fichas no se habla del programa ni de «vosotros».

## 1. Un libro nuevo

Archivo propio `scripts/data/<libro>.mjs`, y registrarlo en:
- `scripts/data/catalog.mjs`: importar sus listas y añadirlas a `BASE_CATALOG`, cada una con su categoría (`weaponEntry("martialM")`…).
- `SOURCE_KEYS` en `scripts/build.mjs`, y su texto `AA.Build.Source…` en `lang/es.json` y `lang/en.json` (`"Nombre del libro ({name})"`). Si falta, la ficha dice que es de otro libro.
- Armas de fuego: `BY_BOOK` en `scripts/data/firearm-makers.mjs`.
- Si sus objetos hacen algo solos sin propiedades `aa*`: su libro en `touched()` (`scripts/engine/util.mjs`).

Para una o dos cosas sueltas no hace falta libro: van en la lista del que más se parezca.

## 2. Armas

Una fila: `[id, inglés, español, precio, daño, peso, propiedades, arma base, extra]`
```js
["rio-river-blade", "River blade", "Hoja de río", "20 gp", "1d8 slashing", "3 lb.", "Finesse, parry", "longsword", { book: "rio" }]
```
- **Categorías:** `simpleM`, `simpleR`, `martialM`, `martialR`, `advancedM/R`, `exoticM/R` (M, cuerpo a cuerpo; R, a distancia).
- **Propiedades:** en inglés, separadas por comas y con su valor entre paréntesis. Las que existen están en `NAMES` (`catalog.mjs`) y qué hace cada una, en `scripts/data/properties.mjs`. Una desconocida para la carga con un error.
- **Al menos una propiedad que la distinga**, y ninguna otra de su categoría y tipo de daño puede ser igual o mejor en todo por el mismo precio o menos. Si sobra: otra propiedad, otro dado o menos precio.
- Cambiar una que ya existe: parche en `REBALANCE_PATCHES` (`rebalance.mjs`), no la fila del libro.
- **Mágica con nombre propio:** lo que hace va en `magic-weapon-fx.mjs`; si es solo de mesa, en `WEAPON_TEXT_ONLY` con su motivo. Su texto, en `AA.Special.<id>`.

## 3. Armas de fuego: fallo y averías

Es arma de fuego si lleva munición de fuego (`ammo: "firearmBullet"`, `metalShot`, `rifleRound`, `shotgunShell`, `cannonball`) o `blackpowder`. Con eso **ya falla y se avería**, sin escribir nada más:
```js
["rio-pistol", "River pistol", "Pistola de río", "150 gp", "2d8 piercing", "3 lb.",
 "Ammunition (range 30/90), blackpowder, capacity (1), reload", null, { book: "rio", ammo: "firearmBullet" }]
```

| Fallo | Para | Dónde |
|---|---|---|
| **1** | Bien hechas: cerrojo, palanca, cargador, revólveres buenos | Nada: es el normal |
| **2** | Avancarga, mecha, chispa y toscas | Su id en `TWO` (`misfires.mjs`) |
| **3** | Automáticas, cañones, varios tiros a la vez e inventos | Su id en `THREE` |
| Nunca | Solo si es su gracia y el usuario lo quiere | `NEVER_MISFIRES` |

- **Bayonetas, culatas y sables:** su golpe es una actividad de ataque con `melee: true`. Así ni gasta bala ni falla (`isShot`).
- **Qué pasa solo:** con ese número o menos en el d20 el tiro falla, se tira 1d12 en la tabla de averías, y el número sube 1 (hasta 5) hasta limpiarla. Reparar: CD 10 + fallo. Lo que diga el libro sobre atascos se descarta.
- Hecha de cualquier manera: súmale puntos a la tirada de avería en `ROUGH`.
- **Arcos y ballestas:** su daño por turno se compara con el arco largo en `tests/bows.test.mjs`. *Recarga* ya compensa el Ataque adicional.
- **«Loading/Carga» no se usa** en armas de fuego: Capacidad 1 y Recargar.
- **Daño**, comparado con el arco largo (1d8), la ballesta pesada (1d10) y el mandoble (2d6):
  - Pistola de un tiro, 2d6 a 2d10. Larga de un tiro, 2d10 a 3d10.
  - De tambor, palanca o cargador, 2d6 a 2d8. De cerrojo, 3d8 a 3d12.
  - De perdigones, 2d6 a 3d6 y poco alcance.
  - Media de 20 o más: desde 700 po, o Pesada.
- **Fabricante:** el del libro en `BY_BOOK`, o uno suelto en `OWN`. Solo da nombre e historia; los beneficios son de las marcas de *Locked & Loaded*. Fabricante nuevo: `MAKERS` y sus textos `AA.Maker.<clave>.Name` y `.Story`.
- Icono propio en `tools/icons/guns.py`, si no se parece a ninguna.

## 4. Hierbas, setas y plantas: toxicidad

Una línea en `HAMUND_HERBS` (`scripts/herbolario/data/hamund-herbs.mjs`):
```js
h("rio_moonBerry", "Baya de luna", "Moon Berry", "forest", "rare", 60, false, "Resumen de una línea.", { tags: ["buff"] })
//  id             español         inglés       bioma     rareza  po  ¿hay que prepararla?
```
Biomas: `arctic`, `barovia`, `cave`, `coast`, `desert`, `forest` (también jungla), `grassland`, `mountain`, `swamp`. Rarezas que salen al forrajear: `common` y `rare`.

**Siempre, además:**
1. Descripción completa (`lore` y `effect`) en `hamund-descriptions.mjs` y su gemela en `hamund-descriptions.en.mjs`.
2. Su id **al final** de `HAMUND_COMPENDIUM_ORDER`. En medio cambia los ids de las demás y rompe las que ya se repartieron.
3. Su id en `HAMUND_TABLES.<bioma>.common` o `.rare`, para que se pueda encontrar.

**Y decide qué es, porque de eso depende la toxicidad:**

| Es… | Dónde se apunta | Toxicidad |
|---|---|---|
| Se come, fuma o frota, y afecta a quien la usa | `HERB_EFFECT_SPECS` (`seconds`, `changes`) para que el efecto sea automático. Sin eso, lo lleva la mesa | **Sí** |
| Cura | `HEAL_HERBS` | **Sí** |
| Tiene tabla de efectos al azar | `RANDOM_TABLE_HERBS` (`hamund.mjs`) | **Sí** |
| Se lanza, se pone o se sopla a otros | `SAVE_HERBS` (salvación), `CHECK_HERBS` o `DAMAGE_HERBS` | No |
| Veneno: el efecto lo sufre quien falla | `HERB_EFFECT_SPECS` con `victim: true`, y `saveDC` en la hierba | No |
| Se unta en un arma o munición | `HERB_COATINGS` | No |

- **La regla (ya hecha, no se reescribe):** solo una hierba activa a la vez. Al tomar otra mientras dura la primera, salvación de Constitución **CD 10 + 5 × hierbas tomadas desde el último descanso largo** (contando esta). Si falla, pierde la activa y queda envenenado 1 hora. El descanso largo pone la cuenta a cero.
- Si el libro trae su propia toxicidad, se cambia por esta. Si dice «no se puede tomar otra vez hasta…», eso sí se queda en la ficha.
- Ventaja y desventaja, siempre con `rollMode(…)` o, si dependen de algo, `rollWhen(…)`.
- Si cura y le sirve a la clínica, mira `findHealingHerbs()` en *Heridas Graves*.
- **Se añaden aquí y en ningún otro sitio.** *Expedición por Chult* las pide a este módulo: salen al forrajear sin tocar nada.

## 5. Bebidas, drogas y venenos

**Bebidas** (`MUG_ALCOHOL` y siguientes, en `scripts/data/alcohol-drugs.mjs`). Nunca la CD del libro si se sale de esta escala:

| Grado | CD | `intoxLevel` | Por ejemplo |
|---|---|---|---|
| Baja | 8–11 | 1 | cerveza, sidra, hidromiel |
| Media | 12–14 | 1 | vino bueno, ron, whisky |
| Alta | 15–16 | 1 | destilados caseros, vodka |
| Extrema | 17–18 | **2** | matarratas |
| Legendaria | 19–22 | **3** | Sangre de Amn (solo en las posadas de Expedición) |

Una fila es `[id, inglés, español, rareza, precio, CD, estilo, texto inglés, texto español]`; el `intoxLevel` lo pone sola la CD.

**Drogas** (`AD_DRUGS`, mismo archivo): `[id, inglés, español, rareza, precio, CD, característica, adicción, intoxLevel, ¿aturde?, texto inglés, texto español]`. CD y característica de la salvación, `intoxLevel` (0 si no intoxica) y riesgo de adicción. Si el libro no usa esta escala, se elige por lo rápido que engancha:

| Riesgo | CD de adicción | Días que sacia una dosis |
|---|---|---|
| `negligible` | 6 | 1 |
| `low` | 8 | 10 |
| `medium` | 11 | 5 |
| `high` | 14 | 2 |
| `extreme` | 18 | 1 |
| `vicious` | 20 | 1 |

Una **hierba** que además es bebida o droga va en `HAMUND_HERBS` con `alcoholDC`, `intoxLevel`, `addictionRisk`, `saveDC` y `saveAbility`: tiene la toxicidad de las hierbas y abre también la tarjeta de consumo.

**Venenos** (equipo, `subtype: "poison"`): `delivery` obligatorio, con `injury`, `contact`, `ingested` o `inhaled`. Solo los de herida se untan en armas.

## 6. Lo demás

- **Armaduras y escudos:** al menos una propiedad de la forja, y que ninguna más barata la supere en todo. Parches en `ARMOR_REBALANCE_PATCHES`.
- **Munición:** las flechas especiales crean solas su versión en virote. Si el bonificador es solo al ataque, `attackOnlyBonus`.
- **Equipo de viaje, platos y climas:** en *Expedición por Chult* (su `CLAUDE.md`). **Curación, prótesis y heridas:** en *Heridas Graves*.
- **Un sistema de verdad nuevo** (ni fallo, ni toxicidad, ni nada de esto): primero el diseño con el usuario; después, su sección aquí, su comprobación en `tools/check-content.mjs` y en `runDiagnostics`.

## Antes de entregar

- [ ] `npm run check:content -- <prefijo>`: ningún `ERROR`, y lo que dice que hará es lo que se quería.
- [ ] Las cifras de la ficha y las de los datos coinciden, en los dos idiomas.
- [ ] Lo que se aparta del libro está en `CHANGELOG.md` y en `UPDATE_NOTES`, con su motivo, para que nadie lo «corrija» después.
- [ ] `npm run build:packs` y `npm test` en verde. Zip probado descomprimido.
- [ ] El usuario sabe qué se cambió respecto a su libro.
