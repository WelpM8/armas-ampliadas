/**
 * Notas de actualización susurradas al DJ la primera vez que carga una versión nueva.
 */
import { MODULE_ID } from "./constants.mjs";
import { getSetting, setSetting } from "./settings.mjs";

export const UPDATE_NOTES = Object.freeze({
  "1.8.3": [
    "<strong>Manual actualizado (página 8):</strong> documentada la automatización de <code>dnd5e.postUseActivity</code>, tablas aleatorias (<em>Polen marchito</em> 1d6 y otras tres), actividades nativas extra de Barovia, ciclo de vida automático (<code>deleteActiveEffect</code> y <code>dnd5e.restCompleted</code>) e integración con <em>Armas Ampliadas</em> (439 entradas) y <em>Heridas Graves</em>."
  ],
  "1.8.2": [
    "<strong>Pulidora de avisos y limpieza de estado:</strong> al intoxicarse usando una hierba desde la hoja del personaje ahora se muestra una notificación clara con el resultado y la CD; al borrarse o expirar el último efecto de hierba activo se limpia automáticamente <code>hamundActive</code> para evitar falsos chequeos de toxicidad."
  ],
  "1.8.1": [
    "<strong>Pulidora de ciclo de vida v14:</strong> conectados también los ganchos <code>deleteActiveEffect</code> (ejecuta <code>handleEffectEnded</code> para efectos con consecuencias al expirar, como agotamiento o envenenamiento) y <code>dnd5e.restCompleted</code> (reinicia la toxicidad acumulada al completar un descanso largo)."
  ],
  "1.8.0": [
    "<strong>Gancho <code>dnd5e.postUseActivity</code> conectado:</strong> al usar una hierba o remedio de <em>Herbolario y Alquimia</em> directamente desde la hoja del personaje (o la barra rápida / BG3 HUD / Midi-QOL), ahora se procesan automáticamente su efecto activo, la toxicidad acumulada y sus tablas aleatorias.",
    "<strong>Tablas aleatorias automáticas en el chat:</strong> añadidas <code>RANDOM_TABLE_HERBS</code> y <code>rollHerbRandomEffect()</code> para <em>Polen marchito</em> (<code>1d6</code> reacción alérgica grave + recordatorio de Envenenado), <em>Apuesta del sastre</em> (<code>1d8</code> color), <em>Nenúfar tonto</em> (<code>1d6</code> transformación cómica) y <em>Seta círculo feérico</em> (<code>1d4</code> bendición)."
  ],
  "1.7.0": [
    "<strong>Automatización extra en Barovia:</strong> añadidas actividades nativas de <code>check</code> (Supervivencia) para <em>Musgo del bufón</em> (CD 12) y <em>Orquídea fantasma</em> (CD 14).",
    "<strong>Actividades secundarias:</strong> <em>Pétalos yesca</em> añade <em>Polvo yesca azul</em> (salv. CON CD 10, cegado 1 asalto a 20 pies) y <em>Klob</em> añade <em>Sacudir frutos</em> (1 de daño perforante)."
  ],
  "1.6.1": [
    "<strong>Pulidora de <em>A Botanical Guide to Barovia</em>:</strong> sincronizadas las descripciones de <em>Pétalos yesca</em> y <em>Aivless</em> con sus actividades de salvación nativas (mitad de daño al superar).",
    "<strong>Toxicidad herbal y terminología 5e:</strong> añadida la nota de compatibilidad con toxicidad herbal en <em>Lágrimas de doncella</em>, <em>Berro de bosque</em>, <em>Acónito baroviano</em>, <em>Aivless</em> y <em>Doncellas ruborizadas</em>; pulida la redacción en español de <em>Berro de bosque</em> (<em>Hechizado</em>) y <em>Nudo de Morcant</em> (bonificación mágica <code>+1</code>).",
    "<strong>Auditoría completa v14:</strong> verificadas las <strong>247 hierbas</strong>, <strong>450 objetos</strong> del compendio, <strong>91 plantas de Barovia</strong> en el manual interno, <strong>439 entradas</strong> del puente con <em>Armas Ampliadas</em>, <code>0</code> iconos SVG rotos y <code>0</code> referencias heredadas."
  ],
  "1.6.0": [
    "<strong>Expansión exclusiva de Barovia — <em>A Botanical Guide to Barovia</em> (+25 plantas):</strong> la tabla de Barovia crece de <strong>66 → 91 entradas</strong> (<strong>42 comunes</strong> y <strong>49 raras</strong>), sin alterar los demás biomas. El compendio sube a <strong>450 objetos</strong> en 22 carpetas y el puente con <em>Armas Ampliadas</em> a <strong>439 entradas</strong>.",
    "<strong>Automatización completa:</strong> añadidas <strong>6 actividades de salvación</strong> nativas (<em>Lágrimas de doncella</em> CON 13, <em>Pétalos yesca</em> DES 12 + <code>1d4</code> fuego, <em>Acónito baroviano</em> CON 16 + <code>4d12</code> veneno, <em>Aivless</em> CON 13 + <code>1d4</code> necrótico, <em>Peonía ensoñadora</em> SAB 14 y <em>Doncellas ruborizadas</em> CON 13 + <code>6d6</code> veneno) y <strong>3 efectos activos v14</strong> (<em>Vid gritona</em> ventaja vs enfermedad 8 h, <em>Berro de bosque</em> desventaja vs hechizo 2 h y <em>Peonía ensoñadora</em> trance 1 min).",
    "<strong>Manual y créditos actualizados:</strong> la página de Barovia ahora lista las <strong>91 plantas y hongos</strong> con crédito a <em>A Botanical Guide to Barovia</em> (BrassikArts y XhangoGames). Solo se incorporaron las plantas y hierbas (sin subclases, monstruos ni aventura)."
  ],
  "1.5.1": [
    "<strong>Pulidora de iconos y compatibilidad Foundry v14:</strong> sustituidos 5 iconos SVG no estándar por sus equivalentes oficiales del núcleo de Foundry (<code>bone.svg</code> → <code>bones.svg</code>, <code>moon.svg</code> → <code>aura.svg</code>, <code>shadow.svg</code> → <code>blind.svg</code>, <code>holy-shield.svg</code> y <code>mage-shield.svg</code> → <code>shield.svg</code>) para evitar errores 404 en consola."
  ],
  "1.5.0": [
    "<strong>Expansión exclusiva de Barovia — <em>The Barovian Plant Companion</em> (+24 plantas):</strong> la tabla de Barovia crece de <strong>42 → 66 entradas</strong> (<strong>26 comunes</strong> y <strong>40 raras</strong>), sin alterar los demás biomas. El compendio sube a <strong>425 objetos</strong> en 22 carpetas y el puente con <em>Armas Ampliadas</em> a <strong>414 entradas</strong>.",
    "<strong>Automatización completa:</strong> añadidas <strong>9 actividades de salvación</strong> nativas (<em>Pino hoja-colmillo</em>, <em>Alga espejo oscura</em>, <em>Abeto viudo</em>, <em>Dudikova</em>, <em>Hierba de Zarovich</em>, <em>Baróvulas</em>, <em>Vespertilio amare</em>, <em>Flor aparativa</em> y <em>Látigo de niebla abrasadora</em>) y <strong>10 efectos activos v14</strong> (resistencia al frío en <em>Arbusto baya-calor</em> y <em>Aliento de dragón</em>, <code>+2 CAR</code> en <em>Arce hundido</em>, visión en la oscuridad en <em>Hierba de Roeyen</em>, ventaja en INT en <em>Hierba de Vaya</em>, <code>+10 pies</code> en <em>Compañero de grava</em>, <code>+1 SAB</code> en <em>Seta círculo feérico</em>, ventaja frío en <em>Cola de lobo</em> y desventaja en Sigilo en <em>Crista bajo el puente</em>).",
    "<strong>Manual y créditos actualizados:</strong> la página de Barovia lista las <strong>66 hierbas y hongos</strong> con crédito a <em>The Barovian Plant Companion</em> de Olivia Louise Dobbs."
  ],
  "1.4.1": [
    "<strong>Pulidora de automatización en las 30 hierbas nuevas:</strong> añadidas <strong>9 actividades de salvación</strong> nativas (<code>SAVE_HERBS</code>) con sus CDs exactas y daño (<em>Hoja de plata</em>, <em>Raíz de sangre</em>, <em>Tallo de Darmanzar</em>, <em>Bomba de cadáver</em>, <em>Musgo espiritual</em>, <em>Damas carmesí</em>, <em>Rosal rubor</em>, <em>Campanillas feéricas</em> y <em>Veneno de raíz negra</em>) y <strong>5 actividades de curación</strong> nativas (<code>HEAL_HERBS</code>).",
    "<strong>Efectos activos e iconos temáticos:</strong> incorporados <strong>14 efectos automáticos</strong> en <code>hamund-effects.mjs</code> compatibles con <code>dnd5e 6.1+</code>, <code>Midi-QOL</code>, <code>AC5e</code> y la regla de toxicidad herbal (<code>+2</code> salv. CON en <em>Raíz de sangre</em>, <code>+1 CA</code> en <em>Pasta de piedraflora</em>, desventaja CON/SAB en <em>Rosal rubor</em>, ventaja vs magia en <em>Azote de conjuros</em>). Corregido <code>herbIconFor()</code> para respetar los iconos SVG temáticos propios.",
    "<strong>Descripciones pulidas:</strong> corregida redacción (<em>Pétalos de dathlil</em>) y aclaradas las interacciones de toxicidad en <em>Raíz de sangre</em>, <em>Lágrimas de deva</em>, <em>Pasta de piedraflora</em> y <em>Pasta de raíz roja</em>."
  ],
  "1.4.0": [
    "<strong>Expansión <em>Plants and Fungi of the Realms</em> (+30 hierbas y hongos):</strong> el catálogo crece de <strong>168 → 198 hierbas</strong> (<strong>401 objetos</strong> en el compendio, <strong>390 entradas</strong> en el puente con <em>Armas Ampliadas</em>), ampliando los biomas generales de <em>Ártico</em>, <em>Cuevas</em>, <em>Desierto</em>, <em>Bosque</em>, <em>Pradera</em>, <em>Montaña</em> y <em>Pantano</em>.",
    "<strong>Tabla de Barovia ampliada (25 → 42):</strong> 17 incorporaciones góticas adaptadas para <em>Curse of Strahd</em> (<em>Hoja de plata</em>, <em>Flor espectral</em>, <em>Raíz de sangre</em>, <em>Flores sombrías</em>, <em>Puño de tumba</em>, <em>Baya oscura</em>, <em>Abedul del crepúsculo</em>, <em>Tallo de Darmanzar</em>, <em>Bomba de cadáver</em>, <em>Hierba de carne</em>, <em>Musgo espiritual</em>, <em>Damas carmesí</em>, <em>Rosal rubor</em>, <em>Árbol llorón</em>, <em>Té de malva</em>, <em>Campanillas feéricas</em> y <em>Hierba de sangre</em>).",
    "<strong>Tiradas de tabla corregidas:</strong> <code>rollBiomeHerb()</code> ahora alcanza el 100 % de las hierbas en las tablas ampliadas (manteniendo la curva clásica <code>2d8</code> en tablas de 15 raras)."
  ],
  "1.3.5": [
    "<strong>Notas de actualización automáticas:</strong> añadido este sistema de susurro al DJ al iniciar una versión nueva, con el historial completo desde la <code>1.0.0</code>."
  ],
  "1.3.4": [
    "<strong>Diálogos nativos en salvaciones de toxicidad y adicción:</strong> las 3 llamadas a <code>rollSavingThrow</code> en <code>hamund.mjs</code> ahora usan <code>{ configure: true }</code> para abrir la ventana original de <code>dnd5e</code>."
  ],
  "1.3.3": [
    "<strong>Pulidora v14:</strong> corregida la recuperación parcial de adicciones en <code>resetHamundLongRest()</code> para leer y escribir <code>system.changes</code> en lugar de <code>changes</code> de nivel superior. Eliminado el último texto residual de Chult en <em>Infusión de loto azul</em>."
  ],
  "1.3.2": [
    "<strong>Puente con <em>Armas Ampliadas</em>:</strong> añadido <code>scripts/aa-bridge.mjs</code> exponiendo las <strong>360 entradas</strong> del catálogo al Generador de Botín, Tiendas y Alijos."
  ],
  "1.3.1": [
    "<strong>Forrajeo unificado y diálogo de tirada:</strong> una sola prueba de <em>Supervivencia</em> entrega hierbas de <em>Hamund</em>, hierbas medicinales e ingredientes de <em>Medica Plantarum</em> (configurable con <code>unifiedForage</code>), y ahora abre la ventana nativa de <code>dnd5e</code> con cancelación segura."
  ],
  "1.3.0": [
    "<strong>CDs modulares (sin <em>Picadora de carne</em> ni Chult):</strong> nuevos ajustes configurables para <code>dcModifier</code>, <code>pickDC</code>, <code>useToxicity</code>, <code>toxicityBaseDC</code>, <code>mpCommonDC</code>, <code>mpUncommonDC</code> y <code>mpRareDC</code>, con control numérico rápido para el DJ en la cabecera del HUD."
  ],
  "1.2.1": [
    "<strong>Manual ampliado a 8 páginas:</strong> incorporadas las reglas exactas de <em>Hamund's Herbalism Handbook</em>, <em>Herbal Medicine</em> y <em>Medica Plantarum v1.0</em>."
  ],
  "1.2.0": [
    "<strong>Manual integrado y botón en el HUD:</strong> nuevo compendio <code>Herbolario y Alquimia · Manual</code> sincronizado automáticamente para el DJ y botón <em>Manual</em> en la cabecera de las 6 pestañas."
  ],
  "1.1.4": [
    "<strong>Pulidora de compendio:</strong> migrados 16 efectos de <em>Medica Plantarum</em> a <code>type: \"base\"</code> + <code>system.changes</code> (v14) y corregido el nombre duplicado de <em>Gato de la suerte</em>."
  ],
  "1.1.3": [
    "<strong>Correcciones de consola en Foundry v14:</strong> importado <code>herbStatus</code> en el HUD, creación de carpetas dentro de <code>withUnlocked()</code>, retirado <code>onClick</code> obsoleto y reemplazado el icono 404 de poción naranja."
  ],
  "1.1.2": [
    "<strong>Compatibilidad dnd5e 6.1+ / AC5e / Midi-QOL:</strong> claves de velocidad migradas a <code>system.attributes.movement.speeds.*</code> y ventajas/abstinencia reflejadas en <code>flags.dnd5e</code> y <code>flags.ac5e</code>."
  ],
  "1.1.1": [
    "<strong>Ajustes de HUD y tema oscuro:</strong> sincronización automática de bioma con <em>Medica Plantarum</em>, ID de ventana propio y estilos oscuros refinados."
  ],
  "1.1.0": [
    "<strong>Tabla especial de Barovia (25 hierbas) y nuevo HUD:</strong> cabecera moderna con avatar, estadísticas rápidas, pestañas en cápsula, tema gótico carmesí para Barovia y botón en la barra de Tokens."
  ],
  "1.0.0": [
    "<strong>Lanzamiento inicial independiente:</strong> extracción de <em>Hamund</em>, <em>Medica Plantarum</em>, <em>Herbal Medicine</em>, herramientas estilo <em>Xanathar</em> y compendio de <strong>371 objetos en 22 carpetas</strong>, agnóstico de campaña."
  ]
});

export async function whisperUpdateNotes() {
  if (!game.user?.isGM) return false;
  const current = game.modules?.get?.(MODULE_ID)?.version;
  if (!current) return false;
  const last = getSetting("lastSeenVersion") ?? "";
  if (last === current) return false;
  const notes = UPDATE_NOTES[current];
  if (notes?.length && globalThis.ChatMessage?.create) {
    const items = notes.map(n => `<li>${n}</li>`).join("");
    await ChatMessage.create({
      whisper: [game.user.id],
      content: `<div class="exp-card"><div class="exp-card-head"><i class="fa-solid fa-seedling"></i><div><h3>Herbolario y Alquimia v${current}</h3><p>Novedades de la actualización</p></div></div><div class="exp-body"><ul class="exp-list">${items}</ul></div></div>`
    });
  }
  await setSetting("lastSeenVersion", current);
  return true;
}
