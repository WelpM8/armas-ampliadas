# Guía de traducción (español ⇄ inglés)

Cómo se escriben y se comprueban los textos bilingües del módulo. Vale para cualquier asistente (Claude, Gemini…) y para personas: si dos traducen, deben sonar igual. El vocabulario de reglas está en [`glosario-srd.md`](glosario-srd.md); esta guía dice **dónde** va cada texto, **cómo** se redacta y **qué** lo comprueba.

## 0. Una sola fuente por texto (regla de oro)

Cada texto existe **una vez por idioma**. Las ventanas (Tienda, Forja, Herbolario…) **no tienen textos propios** de los objetos: muestran la ficha que genera la misma función que crea el objeto y el compendio. Por eso:

- **No se crean resúmenes, versiones cortas ni copias** de una descripción para una lista o un tooltip. Si una ventana necesita mostrar un objeto, despliega su ficha (como `inspectShop` en la Tienda de armas o `inspectHerb` en el Herbolario).
- Traducir = escribir el gemelo inglés del texto original, una sola vez. Si ese texto ya tiene inglés, no se vuelve a traducir: solo se **revisa** (vocabulario del glosario, cifras, claridad).
- Los campos `summary` de los datos del Herbolario solo se usan en español (búsqueda y tarjetas de chat); no hay que traducirlos.

## 1. Quién decide el idioma

- Foundry (`game.i18n.lang`): en español todo sale en español; en cualquier otro idioma, en inglés. La mesa juega con Foundry **en inglés**.
- Nunca se cambia el español al traducir. El español es la referencia: el inglés dice lo mismo, ni más ni menos.

## 2. Dónde va cada texto

| Qué | Dónde | Cómo se resuelve |
|---|---|---|
| Frases de interfaz del Herbolario | `lang/es.json` y `lang/en.json`, claves `AA.Herbal.*` | `HT("Clave", datos)` |
| Claves `EXP.*` | `lang/*.json` | Deben ser **idénticas** en *Expedición por Chult*; no se tocan desde aquí sin tocar las dos |
| Piezas cortas en código (rótulos, píldoras, actividades) | Objeto `{ es, en }` en el propio archivo | `L({ es: "…", en: "…" })` (`scripts/herbolario/i18n.mjs`) |
| Descripciones largas del Herbolario | Archivo gemelo `*.en.mjs` junto al español, **mismos ids** | El constructor de la ficha elige; si falta el inglés, usa el español |
| Armas, equipo, munición | `AA.Special.*`, `AA.Gear.*`, `AA.ItemDesc.*` en los dos lang | `loc()` / `formatRichBody` |

Gemelos ingleses existentes (cada uno con su prueba):

| Español | Inglés | Prueba |
|---|---|---|
| `data/hamund-descriptions.mjs` (269 hierbas: 248 Hamund + 21 PFR; `lore`, `effect`, `note`) | `data/hamund-descriptions.en.mjs` | `tests/hamund-en.test.mjs` |
| `data/amethyst-dragon-flora.mjs` (24: `flavor`, `summary`) | `data/amethyst-dragon-flora.en.mjs` | `tests/ad-flora-en.test.mjs` |
| `data/amethyst-dragon-herbalism.mjs` (81: `desc`) | `data/amethyst-dragon-herbalism.en.mjs` | `tests/ad-herbalism-en.test.mjs` |
| `data/herbal-medicine.mjs` (34: `summary`, `lore`, `effect`, `ingredient`) | `data/herbal-medicine.en.mjs` | `tests/herbal-medicine-en.test.mjs` |
| `data/medica-plantarum.mjs` (99 ingredientes, 41 fórmulas, rótulos) | `data/medica-plantarum.en.mjs` | `tests/medica-plantarum-en.test.mjs` |

(Rutas relativas a `scripts/herbolario/`.) La ventana **no lleva resúmenes propios**: el nombre de cada fila despliega la ficha completa, generada por la misma función que el compendio, así que no hay un segundo texto que traducir. Usa `scripts/herbolario/herb-text.mjs` para nombres y mensajes; `tests/hamund-app-en.test.mjs` pinta las seis pestañas en inglés y falla si queda una palabra con tilde.

## 3. Cómo se redacta

- **Mismas cifras.** Cada número del español (CD, dados, pies, horas, po, cargas, usos) aparece igual en inglés. Las pruebas comparan la lista de números de los dos textos.
  - «una vez» / «dos veces» sin cifra: en inglés **no** uses *once* / *twice* en otro sentido («Once dried…», «all at once», «I once had»), porque la prueba los cuenta como 1 y 2. Escribe *When dried*, *in one go*, *one time per long rest*.
  - Miles: «1.000 po» → *1,000 gp* (la prueba trata la coma y el punto igual). «8000 pies³» → *8000 cubic feet* (sin separador si el español no lo lleva).
- **Vocabulario de reglas del SRD 5.1** (ver glosario), con las fórmulas fijas del inglés:
  - *DC 15 Constitution saving throw*; *must succeed on a DC 12 Dexterity saving throw or be restrained*; *half on a success*.
  - En resúmenes compactos: *DC 15 Con save*, *DC 14 Wis save*.
  - Estados en minúscula: *poisoned, prone, restrained, frightened, charmed, incapacitated, paralyzed, unconscious, blinded*.
  - *temporary hit points*, *advantage / disadvantage*, *bonus action*, *reaction*, *Hit Dice*, *exhaustion*, *long rest*.
  - Herramientas: *herbalism kit*, *healer's kit*, *poisoner's kit*, *alchemist's supplies*, *brewer's supplies*.
  - Daño: *1d10 force damage*, *4d6 poison damage*. Pruebas: *Wisdom (Perception) check*, *Dexterity (Stealth) check*.
  - Conjuros en minúscula y cursiva cuando hay HTML: *haste*, *bless*, *revivify*, *enlarge/reduce*.
  - «DJ» → *GM*. «po» → *gp*. «PG» → *hit points*.
- **Nombres propios:** las hierbas y objetos conservan el nombre de su libro (campo `en` de los datos). No se inventan nombres nuevos.
- **Palabras propias, nunca copia de los libros.** Se traduce el texto del módulo; si se consulta un PDF para completar una regla, se escribe la regla entera con palabras propias (nunca párrafos copiados).
- **Tono:** claro y de mesa. Primero qué hace, luego cifras. Sin relleno.
- **Rebalanceos:** nunca se «corrigen» con el libro las cifras de la lista del `CLAUDE.md` (alcoholes 8–17, red CD 12, disparo solar CD 17…).

## 4. Cómo se comprueba

```bash
npm run build:packs
AA_EXPEDICION_PATH=../expedici-n-chult/scripts/aa-bridge.mjs npm test   # debe acabar en ALL N TEST SUITES PASSED
npx eslint scripts tests
```

Para una sola tanda: `node tests/hamund-en.test.mjs` (o la prueba del gemelo que toques). Una prueba nueva solo corre si se añade a `tests/run-all.mjs`.

## 5. Fichas ya repartidas

Las hierbas que los personajes ya llevan conservan el idioma con el que se crearon. El DJ las pone al día con el botón **Refrescar fichas del Herbolario** del Actualizador (`scripts/herbolario/refresh.mjs`): solo cambia nombre y descripción.

## 6. Estado (2.7.4) y lo que queda

Auditoría: `node armas-ampliadas/tools/i18n/audit-lang.mjs armas-ampliadas expedici-n-chult heridas-graves` (desde la carpeta de los repos; sale con código 1 si encuentra algo). Las pruebas de cada gemelo vigilan los datos del Herbolario.

| Qué | Estado |
|---|---|
| `lang/*.json` de los tres módulos | Completo: 0 claves sin inglés, 0 textos ingleses con español |
| Compendios de Armería (armas, armaduras, munición, equipo, materiales, paquetes, conjuros, tablas) | Se rehacen al arrancar en el idioma de Foundry; en inglés, sin español (solo nombres propios de *Arcanis* con tilde) |
| Herbolario: 269 hierbas (248 Hamund + 21 PFR), flora Cap. 13 (24) y herbolario AD (81/81 sin resúmenes), Herbal Medicine, Medica Plantarum, útiles, dotes, pociones, remedios, ventana | Completo en los dos idiomas |
| Manual de Armería (`scripts/manual.mjs`, 37 páginas) | **Solo en español, por decisión del usuario (2026-12-20)**: no se traduce salvo que lo pida |
| Manual del Herbolario (`scripts/herbolario/manual-pack.mjs`, 10 páginas) | **Solo en español, por decisión del usuario (2026-12-20)**: no se traduce salvo que lo pida |
| Manual de Expedición (`expedici-n-chult/scripts/data/manual-pages.mjs`) | **Solo en español, por decisión del usuario (2026-12-20)**: no se traduce salvo que lo pida |
| Revisión de las hierbas contra los libros originales (Hamund, *Plants & Fungi of the Realms*, *Barovian Plant Companion*, *Botanical Guide to Barovia*) | Pendiente; necesita los PDF. Primero lista de diferencias, revisada contra los rebalanceos, antes de tocar nada |

No queda nada pendiente de traducción. Si algún día se piden los manuales en inglés, se hacen igual que el resto: el inglés junto al español (`L({ es, en })` o un gemelo), en el idioma de Foundry, con una prueba que falle si queda una página sin inglés.
