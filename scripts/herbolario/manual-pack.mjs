/**
 * Manual profesional de Herbolario y Alquimia (JournalEntry en compendio `herbolario-y-alquimia.manual`).
 * Basado en Hamund's Herbalism Handbook, Plants and Fungi of the Realms (B Simon Smith), The Barovian Plant Companion (Olivia Louise Dobbs), A Botanical Guide to Barovia (BrassikArts y XhangoGames), Herbal Medicine y Medica Plantarum v1.0.
 * Se sincroniza de forma segura dentro de `withUnlocked(pack, ...)` y puede abrirse en 1 clic desde el HUD.
 */
import { MODULE_ID } from "./constants.mjs";
import { HAMUND_HERBS, HAMUND_TABLES, HERBS_BY_ID } from "./data/hamund-herbs.mjs";
import { HERB_COATINGS } from "./data/herb-coatings.mjs";
import { HERB_IDENTIFY_DC } from "./hamund.mjs";
import { loc } from "../constants.mjs";
import { isAuthority } from "./socket.mjs";
import { withUnlocked } from "./pack-lock.mjs";
import { AMETHYST_FLORA_HERBS } from "./data/amethyst-dragon-flora.mjs";

export const MANUAL_PACK = "manual";
export const MANUAL_DOC_ID = "hyaManualMain001";
const HASH_PATH = `flags.${MODULE_ID}.manualHash`;

function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

function page(id, name, sort, content) {
  return {
    _id: id,
    name,
    type: "text",
    sort,
    title: { show: true, level: 1 },
    text: { format: 1, content }
  };
}

function baroviaRows(ids, rarityLabel) {
  return ids.map(id => {
    const h = HERBS_BY_ID[id];
    if (!h) return "";
    return `<tr>
      <td><strong>${h.name}</strong> <em>(${h.en})</em></td>
      <td>${rarityLabel}</td>
      <td>${h.price} po</td>
      <td>${h.prep ? "Sí (<em>1 h descanso</em>)" : "No"}</td>
      <td>${h.summary}</td>
    </tr>`;
  }).join("");
}

export function buildManualDoc() {
  const bCommon = baroviaRows(HAMUND_TABLES.barovia?.common ?? [], "Común");
  const setting = (key, text) => `<tr><td><strong>${loc(`Herbal.Setting.${key}.Name`)}</strong></td><td>${text}</td></tr>`;
  const tabName = (key) => `<em>${game.i18n?.localize?.(`EXP.Hamund.Tab.${key}`) ?? key}</em>`;
  const bRare = baroviaRows(HAMUND_TABLES.barovia?.rare ?? [], "Rara");

  const pages = [
    page("hyaManPage000001", "1 · Guía rápida y flujo de juego", 1000, `
<div class="exp-item-desc">
  <p><strong>Herbolario y Alquimia</strong> reúne tres subsistemas complementarios de <strong>D&amp;D 5e</strong> para Foundry 14 y dnd5e 6.1: <em>Hamund's Herbalism Handbook</em> y <em>Plants and Fungi of the Realms</em> (B Simon Smith) y <em>The Barovian Plant Companion</em> (Olivia Louise Dobbs) y <em>A Botanical Guide to Barovia</em> (BrassikArts y XhangoGames), <em>Herbal Medicine</em> (boticario, cataplasmas y remedios) y <em>Medica Plantarum v1.0</em> (alquimia botánica con cuaderno de recetas).</p>

  <h4 class="exp-subhead">Accesos rápidos</h4>
  <ul class="exp-item-list">
    <li><strong>Atajo de teclado:</strong> <code>Shift + B</code> abre o enfoca el HUD desde cualquier escena.</li>
    <li><strong>Panel de armas:</strong> si el personaje lleva hierbas sin identificar, sale un botón con cuántas son; abre la ventana en la pestaña donde se identifican.</li>
    <li><strong>Barra de Tokens:</strong> icono de brote verde (<i class="fa-solid fa-seedling"></i>) en el lateral izquierdo.</li>
    <li><strong>Manual integrado:</strong> botón <em>Manual</em> en la cabecera del HUD.</li>
    <li><strong>Compendio de objetos:</strong> <code>Armas Ampliadas · Herbolario y Botica</code> (compendio propio de <strong>Armería y Botica Ampliadas</strong> con ${HAMUND_HERBS.length} hierbas de Hamund y sus ampliaciones, ${AMETHYST_FLORA_HERBS.length} plantas y hongos de <em>Amethyst Dragon Cap. 13</em>, <em>Herbal Medicine</em>, <em>Medica Plantarum</em> y 81 ítems de botica/alcohol).</li>
  </ul>

  <h4 class="exp-subhead">El ciclo completo</h4>
  <table class="exp-item-table">
    <thead><tr><th>Paso</th><th>Dónde hacerlo</th><th>Qué ocurre</th></tr></thead>
    <tbody>
      <tr><td><strong>1. Forrajear o buscar</strong></td><td>Pestaña ${tabName("forage")} o ${tabName("medica")}</td><td>Encuentras hierbas de Hamund por bioma, ingredientes botánicos o hierbas medicinales.</td></tr>
      <tr><td><strong>2. Identificar</strong></td><td>Pestaña ${tabName("use")}</td><td>Lo hallado llega sin identificar. Se reconoce en un descanso, con Naturaleza o Supervivencia (página 3).</td></tr>
      <tr><td><strong>3. Preparar o destilar</strong></td><td>Pestaña ${tabName("use")}</td><td>Las hierbas con <em>Prep.: Sí</em> requieren 1 hora en un descanso corto o largo; también pueden destilarse en tinturas de 1 acción.</td></tr>
      <tr><td><strong>4. Consumir o fabricar</strong></td><td>${tabName("use")}, ${tabName("apothecary")} o ${tabName("medica")}</td><td>Aplica efectos v14 compatibles con Midi-QOL y AC5e, fabrica cataplasmas, remedios o pociones sin tirada.</td></tr>
      <tr><td><strong>5. Gestionar riesgos</strong></td><td>Barra superior / <em>Heridas Graves</em></td><td>Controla la única hierba activa permitida, las dosis del día, la toxicidad opcional y las adicciones.</td></tr>
    </tbody>
  </table>

  <h4 class="exp-subhead">Ajustes del mundo</h4>
  <table class="exp-item-table">
    <thead><tr><th>Ajuste</th><th>Descripción</th></tr></thead>
    <tbody>
      ${setting("defaultBiome", "Bioma inicial al abrir la ventana. Con Barovia se activa el tema gótico carmesí. Con Expedición por Chult activa manda el hexágono donde esté el grupo.")}
      ${setting("dcModifier", "De <code>-5</code> a <code>+10</code>, también desde la ventana del DJ. Se suma a todas las CD del Herbolario.")}
      ${setting("requireHerbIdentification", "Activado por defecto: lo forrajeado o hallado llega sin identificar. Apagado, llega ya reconocido.")}
      ${setting("pickDC", "Para buscar una hierba concreta (por defecto <code>25</code>, la de <em>Hamund</em>).")}
      ${setting("useToxicity", "Usar otra hierba bajo el efecto de una anterior pide una salvación de Constitución.")}
      ${setting("toxicityBaseDC", "CD inicial de esa salvación (por defecto <code>10 + 5 × dosis</code>).")}
      ${setting("mpCommonDC", "Resultado que pide un ingrediente común (<code>5</code>).")}
      ${setting("mpUncommonDC", "Uno poco común (<code>11</code>).")}
      ${setting("mpRareDC", "Uno raro (<code>18</code>).")}
      ${setting("unifiedForage", "Activado por defecto: una sola tirada entrega hierbas de <em>Hamund</em>, hierbas medicinales e ingredientes de <em>Medica Plantarum</em>.")}
      ${setting("autoSyncItems", "Pone al día los compendios de objetos y este manual cuando entra el DJ.")}
    </tbody>
  </table>
  <p>Con la <strong>picadora de carne</strong> del módulo suben también las CD de intoxicación, adicción y abstinencia.</p>
</div>`),

    page("hyaManPage000002", "2 · Forrajeo, recolección y Barovia (Hamund)", 2000, `
<div class="exp-item-desc">
  <p>Según <em>Hamund's Herbalism Handbook</em>, recolectar (<em>gathering</em>) se divide en dos métodos: <strong>Forrajeo</strong> (buscar lo que haya) y <strong>Recolección dirigida / <em>Picking</em></strong> (rastrear una hierba concreta).</p>

  <h4 class="exp-subhead">Forrajeo general (8 horas)</h4>
  <p>Puede realizarse como actividad de tiempo libre o mientras el grupo viaja a <strong>ritmo normal o lento</strong>. Por cada <strong>8 horas</strong> forrajeando, realiza una prueba de <strong>Sabiduría (Supervivencia)</strong>. Los resultados son <strong>acumulativos</strong> (cada fila incluye también lo de las filas anteriores):</p>
  <table class="exp-item-table">
    <thead><tr><th>Resultado d20</th><th>Recompensa acumulada</th></tr></thead>
    <tbody>
      <tr><td><strong>10 – 15</strong></td><td>Suficiente comida para alimentar a una criatura Mediana durante un día <em>(opcional, solo si tu mesa lleva raciones)</em>.</td></tr>
      <tr><td><strong>16 – 20</strong></td><td>Además, encuentras <strong>1 hierba común</strong> de la tabla del bioma actual.</td></tr>
      <tr><td><strong>21+</strong></td><td>Además, encuentras <strong>1 hierba rara</strong> de la tabla del bioma actual.</td></tr>
    </tbody>
  </table>

  <h4 class="exp-subhead">Recolección dirigida (<em>Picking</em>)</h4>
  <ul class="exp-item-list">
    <li>Solo puede hacerse como <strong>actividad de tiempo libre</strong> (no mientras se viaja).</li>
    <li>Declara exactamente qué hierba buscas (debe pertenecer al bioma actual) y dedica <strong>8 horas</strong> a rastrearla.</li>
    <li>Realiza una prueba de <strong>Sabiduría (Supervivencia) CD 25</strong> (más tu <em>modificador global de CDs</em> si lo cambias).</li>
    <li><strong>Éxito:</strong> encuentras la hierba buscada. <strong>Fallo:</strong> la hierba no está en la zona local; hay que viajar un día completo antes de que alguien del grupo pueda volver a buscarla.</li>
  </ul>

  <h4 class="exp-subhead">Tabla especial de Barovia (<em>Curse of Strahd</em>)</h4>
  <p>Selección curada de <strong>${(HAMUND_TABLES.barovia?.common.length ?? 0) + (HAMUND_TABLES.barovia?.rare.length ?? 0)} hierbas, plantas y hongos exclusivos y góticos</strong> (${HAMUND_TABLES.barovia?.common.length} comunes y ${HAMUND_TABLES.barovia?.rare.length} raras) listas para jugar en Ravenloft. En <em>Medica Plantarum</em>, el bioma <code>barovia</code> combina <em>Bosque templado</em>, <em>Agua dulce</em>, <em>Alpino</em> y <em>Tundra</em>.</p>
  <table class="exp-item-table">
    <thead><tr><th>Hierba</th><th>Rareza</th><th>Precio</th><th>Prep.</th><th>Resumen</th></tr></thead>
    <tbody>
      ${bCommon}
      ${bRare}
    </tbody>
  </table>
</div>`),

    page("hyaManPage000003", "3 · Identificar, preparar y destilar (Hamund)", 3000, `
<div class="exp-item-desc">
  <h4 class="exp-subhead">Identificar una hierba</h4>
  <p>Lo que se forrajea o se halla llega como <strong>Hierba sin identificar</strong>, con su rareza a la vista. Las iguales van en un montón: un intento por montón, no por hoja. También las hierbas medicinales a granel, las plantas silvestres y los ingredientes de <em>Medica Plantarum</em>. Lo que se compra o se recolecta a propósito ya se sabe qué es.</p>
  <ul class="exp-item-list">
    <li><strong>Tirada:</strong> Naturaleza o Supervivencia, la mejor, en la pestaña ${tabName("use")}.</li>
    <li><strong>Intentos:</strong> 1 por descanso corto y 3 por descanso largo.</li>
    <li><strong>CD por rareza:</strong> común ${HERB_IDENTIFY_DC.common}, poco común ${HERB_IDENTIFY_DC.uncommon}, rara ${HERB_IDENTIFY_DC.rare}, muy rara ${HERB_IDENTIFY_DC.veryRare} y legendaria ${HERB_IDENTIFY_DC.legendary}, más el modificador global.</li>
    <li><strong>Al reconocer una</strong>, se reconocen todas las iguales que lleve. El DJ puede revelarla sin tirada.</li>
    <li><strong>Hasta entonces</strong> no se puede usar, tampoco desde la ficha, ni untar, destilar o gastar en recetas y remedios.</li>
  </ul>

  <h4 class="exp-subhead">Regla de oro: solo 1 hierba o tintura activa</h4>
  <p>Una criatura solo puede estar bajo el efecto de <strong>una hierba o tintura a la vez</strong>. Si consumes una nueva mientras el efecto de otra sigue activo, el efecto de la primera <strong>termina inmediatamente</strong>. La barra rápida del HUD te muestra siempre cuál está activa y permite despejarla con <em>Limpiar</em>.</p>

  <h4 class="exp-subhead">Cómo preparar una hierba (<em>Prep.: Sí</em>)</h4>
  <p>Algunas hierbas solo requieren una acción para comerse o frotarse; otras necesitan ahumarse, hervirse, pelarse o quemarse antes de poder usarse. Si una hierba indica <strong><em>Prep.: Sí</em></strong>:</p>
  <ol class="exp-item-list">
    <li>Debes llevar unos <strong>Útiles de herborista</strong> (<em>herbalism kit</em>).</li>
    <li>Dedica <strong>1 hora durante un descanso corto o largo</strong> a procesarla. Cuenta como actividad ligera y no extenuante (si lo haces en un descanso corto, puedes gastar Dados de Golpe con normalidad).</li>
    <li><strong>Al terminar el descanso debe usarse de inmediato.</strong> No hace falta que quien la prepara y quien la usa sean la misma persona: un personaje puede prepararla y otro consumirla al final del descanso.</li>
  </ol>

  <h4 class="exp-subhead">Hierbas que se untan en un arma</h4>
  <p><strong>${Object.keys(HERB_COATINGS).length} hierbas</strong> no se toman: al usarlas se elige el arma o la munición, y el efecto salta al impactar, con su salvación en el chat. El panel de armas enseña lo que lleva el arma y lo que le queda, y desde <strong>Recubrir</strong> salen juntos aceites, hierbas y venenos.</p>

  <h4 class="exp-subhead">Tinturas: usar cualquier hierba en 1 acción</h4>
  <table class="exp-item-table">
    <thead><tr><th>Aspecto</th><th>Regla oficial de <em>Hamund</em></th></tr></thead>
    <tbody>
      <tr><td><strong>Uso</strong></td><td>Consumir una <em>Tintura de [hierba]</em> requiere solo <strong>1 acción</strong> y aplica todos los efectos descritos en la hierba original.</td></tr>
      <tr><td><strong>Fabricación propia</strong></td><td>Requiere competencia y acceso a <strong>Suministros de alquimista</strong>, gastar <strong>el doble del precio base</strong> de la hierba en materiales y <strong>1 semana laboral</strong>. La hierba original se consume.</td></tr>
      <tr><td><strong>Mona (destiladora)</strong></td><td>NPC destiladora de Hamund capaz de crear cualquier tintura en <strong>1 solo día</strong>. Cobra los materiales normales más un <strong>+20 % de recargo</strong> (el botón <em>Mona</em> del HUD calcula el precio exacto).</td></tr>
      <tr><td><strong>Harry Holderhek</strong></td><td>Mercader nómada medio mediano y medio enano, primo segundo de Hamund. Vende hierbas de su bolsa de especias sin fondo desde la pestaña ${tabName("shop")} del DJ (con opción de descuento).</td></tr>
    </tbody>
  </table>

  <h4 class="exp-subhead">Dotes, conjuros y trasfondo de <em>Hamund</em></h4>
  <ul class="exp-item-list">
    <li><strong>Dote <em>Maestro de tinturas</em> (Tincture Master):</strong> reduce a la <strong>mitad</strong> el tiempo y el coste en oro de crear una tintura.</li>
    <li><strong>Dote <em>Generosidad de la naturaleza</em> (Nature's Bounty):</strong> cada vez que recolectas una hierba, tira <code>d20</code>; con un <strong>20</strong> obtienes una copia adicional.</li>
    <li><strong>Trasfondo <em>Herbolario</em> — <em>Recolección madura</em>:</strong> toda hierba con cargas basada en dados comienza siempre con el <strong>máximo de cargas posibles</strong>.</li>
    <li><strong>Conjuros relacionados:</strong> <em>Infusión herbal</em> (Transmutación niv. 3, acción, absorbe al instante una hierba que afecte a tu cuerpo), <em>Hipodérmica herbal de Hamund</em> (niv. 2, aguja <code>1d4 + DES</code> para inyectar venenos o hierbas de recubrimiento) y <em>Cornucopia</em> (niv. 5, ritual, comparte el efecto de tu hierba con hasta 4 aliados vinculados a 30 pies durante 1 hora).</li>
  </ul>
</div>`),

    page("hyaManPage000004", "4 · Toxicidad, dosis diarias y adicción", 4000, `
<div class="exp-item-desc">
  <p>Esta capa es una <strong>regla opcional del módulo</strong> (añadida por encima de <em>Hamund's Herbalism Handbook</em> para mesas de supervivencia exigentes como <em>Curse of Strahd</em> o <em>Tomb of Annihilation</em>). Puede activarse o ajustarse en la configuración del mundo.</p>

  <h4 class="exp-subhead">Dosis diarias y toxicidad</h4>
  <ul class="exp-item-list">
    <li>Cada hierba consumida en el mismo día incrementa el contador de dosis y eleva la <strong>próxima CD de toxicidad</strong>, visible siempre en la barra superior del HUD.</li>
    <li>Puedes activar o desactivar esta regla y ajustar la <strong>CD base</strong> o el <strong>modificador global de CDs</strong> desde los ajustes del mundo.</li>
    <li>Si el personaje falla la salvación y queda <strong>envenenado</strong>, puede curarse gastando 1 uso de un <em>Botiquín de antídotos</em> (prueba de Sabiduría (Medicina) contra la CD del veneno, también accesible desde <em>Heridas Graves</em>).</li>
  </ul>

  <h4 class="exp-subhead">Adicción y abstinencia</h4>
  <p>El consumo repetido de hierbas potentes puede generar <strong>adicción</strong>. Mientras el personaje sufra abstinencia, el módulo aplica automáticamente un <code>ActiveEffect</code> nativo de Foundry v14 reflejado tanto en <strong>Midi-QOL</strong> como en <strong>AC5e</strong> (desventaja en ataques cuerpo a cuerpo y pruebas de Fuerza).</p>
</div>`),

    page("hyaManPage000005", "5 · Boticario y Medicina Herbal (Herbal Medicine)", 5000, `
<div class="exp-item-desc">
  <p>La pestaña <strong>Boticario</strong> implementa las reglas de <em>D&amp;D 5e — Herbal Medicine</em> para crear remedios no mágicos y consumibles con unos <strong>Útiles de herborista</strong>.</p>

  <h4 class="exp-subhead">Hierbas medicinales (<code>1 lb = 5 po</code>)</h4>
  <ul class="exp-item-list">
    <li>Son plantas curativas genéricas que sirven como materia prima para antitoxinas, pociones de curación y remedios de boticario.</li>
    <li><strong>Actividad de viaje <em>Recolectar hierbas</em>:</strong> haz una prueba de <strong>Sabiduría (Supervivencia)</strong> (puedes sumar tu competencia en <em>Útiles de herborista</em> si no tienes Supervivencia). En un éxito encuentras <code>1d6 + mod. SAB</code> libras de hierbas medicinales.</li>
    <li>En el HUD, marca <strong>Pagar con hierbas</strong> para abonar costes usando libras de hierbas (<code>1 lb = 5 po</code>) en lugar de monedas.</li>
  </ul>

  <h4 class="exp-subhead">Dote <em>Boticario</em> y <em>Códice de medicina herbal</em></h4>
  <table class="exp-item-table">
    <thead><tr><th>Elemento</th><th>Beneficios exactos</th></tr></thead>
    <tbody>
      <tr><td><strong>Dote <em>Boticario</em></strong><br><small>(prerr. comp. útiles de herborista)</small></td><td>
        • <strong>+1 INT o SAB</strong> (máx. 20).<br>
        • <strong>Fabricación por lotes (×2):</strong> en el tiempo de 1 consumible creas 2 (pagando materiales de ambos).<br>
        • <strong>CD propia:</strong> puedes sustituir la CD de salvación del objeto por <code>8 + comp. + mod. INT</code>.<br>
        • <strong>Forrajeo doble:</strong> obtienes <code>1d6 + mod. SAB</code> lb de hierbas medicinales al forrajear comida/agua.<br>
        • <strong>Cataplasma:</strong> en <strong>1 minuto</strong> conviertes <code>1 lb</code> de hierbas en 1 uso de botiquín.
      </td></tr>
      <tr><td><strong>Códice de medicina herbal</strong><br><small>(objeto maravilloso, común)</small></td><td>
        • Te considera <strong>competente</strong> con útiles de herborista y te da acceso a la dote <em>Boticario</em>.<br>
        • Permite crear durante un <strong>descanso largo</strong> antitoxina, botiquín, poción de curación común o cualquier objeto del libro de hasta <strong>50 po</strong> gastando <strong>la mitad de su valor</strong> en materias primas (<code>1 lb</code> por cada <code>50 po</code>). Los ingredientes exóticos se pagan aparte.
      </td></tr>
    </tbody>
  </table>

  <h4 class="exp-subhead">Botiquín de antídotos e integración con <em>Heridas Graves</em></h4>
  <p>El <strong>Botiquín de antídotos</strong> (<code>100 po</code>, <strong>10 usos</strong>) permite gastar 1 uso como acción para hacer una prueba de <strong>Sabiduría (Medicina)</strong> contra la CD del veneno y terminar el estado <em>envenenado</em>. Con <em>Heridas Graves</em> activo, su Clínica lee automáticamente el estado de este módulo para estabilizar pacientes con Cataplasmas, curar venenos y mostrar dosis/adicciones.</p>
</div>`),

    page("hyaManPage000006", "6 · Alquimia botánica (Medica Plantarum)", 6000, `
<div class="exp-item-desc">
  <p><em>Medica Plantarum v1.0</em> transforma los <strong>Útiles de herborista</strong> en un sistema de botánica aplicada con un <strong>Cuaderno de herbolario</strong> (similar al libro de conjuros de un mago).</p>

  <h4 class="exp-subhead">Forrajeo botánico (1 hora · Inteligencia [Naturaleza])</h4>
  <p>Invierte al menos <strong>1 hora</strong> durante un descanso, viaje o tiempo libre. Si no tienes competencia con los útiles, puedes adquirirla al nivel 1 o tras fabricar <strong>5 pociones con éxito</strong>.</p>
  <table class="exp-item-table">
    <thead><tr><th>Tirada base</th><th>Ajustable en</th><th>Resultado en el bioma</th></tr></thead>
    <tbody>
      <tr><td>1 – 4</td><td>—</td><td>Abundan plantas u hongos, pero ninguno sirve para herbolario.</td></tr>
      <tr><td><strong>5 – 10</strong></td><td><code>mpCommonDC</code></td><td>Encuentras ingredientes <strong>comunes</strong> del bioma.</td></tr>
      <tr><td><strong>11 – 17</strong></td><td><code>mpUncommonDC</code></td><td>Encuentras ingredientes <strong>comunes y poco comunes</strong>.</td></tr>
      <tr><td><strong>18+</strong></td><td><code>mpRareDC</code></td><td>Encuentras ingredientes de <strong>cualquier rareza</strong> (incluida rara).</td></tr>
    </tbody>
  </table>
  <p><em>Regla opcional «Ya lo he visto antes»:</em> si ya encontraste un ingrediente previamente, su rareza baja un escalón al volver a buscarlo.</p>

  <h4 class="exp-subhead">Las 5 recetas estándar del cuaderno</h4>
  <ul class="exp-item-list">
    <li><strong>Poción de curación básica</strong> (común): recupera <code>2d4 + 2</code> PG.</li>
    <li><strong>Poción de visión en la oscuridad</strong> (común): visión en la oscuridad 60 pies (o <code>+60 pies</code>) durante 1 hora.</li>
    <li><strong>Poción de búsqueda académica</strong> (común): ventaja en pruebas de Inteligencia y Herramientas de manitas durante 1 hora.</li>
    <li><strong>Poción de escalar</strong> (común): velocidad de trepar igual a la de caminar y ventaja en Atletismo durante 1 hora.</li>
    <li><strong>Poción de respirar bajo el agua</strong> (común): respiras bajo el agua durante 1 hora.</li>
  </ul>

  <h4 class="exp-subhead">Descifrar, copiar y fabricar</h4>
  <table class="exp-item-table">
    <thead><tr><th>Rareza</th><th>Tiempo de copia / deformulación</th><th>Requisito para descifrar</th></tr></thead>
    <tbody>
      <tr><td>Común</td><td>1 hora</td><td>Automático</td></tr>
      <tr><td>Poco común</td><td>4 horas</td><td>Automático</td></tr>
      <tr><td>Rara</td><td>10 horas</td><td><code>d100 &lt; 4 × recetas en tu cuaderno</code></td></tr>
      <tr><td>Muy rara / Legendaria</td><td>20 horas</td><td><code>d100 &lt; 4 × recetas en tu cuaderno</code></td></tr>
    </tbody>
  </table>
  <ul class="exp-item-list">
    <li>Al llegar a <strong>25 recetas</strong> en el cuaderno, descifras automáticamente cualquier nueva receta.</li>
    <li><strong>Elaborar una poción conocida:</strong> requiere los ingredientes y <strong>1 hora sin tirada</strong>.</li>
    <li><strong>Deformular una poción existente:</strong> con <em>Suministros de alquimista</em> puedes hacer ingeniería inversa (consume la poción; usa los tiempos de la tabla superior).</li>
    <li><strong>Descubrir una poción nueva:</strong> tras aprobarla el DJ, tira <code>d100 &lt; 4 × recetas</code>. Si fallas, consumes los ingredientes pero restas <strong>-35</strong> a tu próximo intento (o <strong>-20</strong> si amplías una receta ya conocida).</li>
    <li><strong>Perder el cuaderno:</strong> una copia de seguridad cuesta 1 hora por receta sin ingredientes. Si no tienes copia: <em>INT CD 15</em> por receta, recordar el <strong>20 %</strong> más usado (mín. 5) o el <strong>100 %</strong> con la dote <em>Mente aguda</em>.</li>
  </ul>
</div>`),

    page("hyaManPage000007", "7 · Herramientas rápidas (Xanathar)", 7000, `
<div class="exp-item-desc">
  <p>Referencia rápida de las CDs incluidas en el compendio de objetos para <strong>Útiles de herborista</strong> y <strong>Suministros de alquimista</strong> (<em>Guía del Xanathar</em>).</p>
  <table class="exp-item-table">
    <thead><tr><th>Herramienta</th><th>Actividad</th><th>CD</th></tr></thead>
    <tbody>
      <tr><td><strong>Útiles de herborista</strong></td><td>Identificar una planta</td><td>10</td></tr>
      <tr><td><strong>Útiles de herborista</strong></td><td>Encontrar una planta</td><td>15</td></tr>
      <tr><td><strong>Suministros de alquimista</strong></td><td>Crear humo espeso / Identificar veneno</td><td>10</td></tr>
      <tr><td><strong>Suministros de alquimista</strong></td><td>Identificar una sustancia / Iniciar fuego</td><td>15</td></tr>
      <tr><td><strong>Suministros de alquimista</strong></td><td>Neutralizar ácido</td><td>20</td></tr>
    </tbody>
  </table>
</div>`),

    page("hyaManPage000008", "8 · Con otros módulos y preguntas frecuentes", 8000, `
<div class="exp-item-desc">
  <h4 class="exp-subhead">Con otros módulos</h4>
  <ul class="exp-item-list">
    <li><strong>Expedición por Chult</strong> (1.56.0 o posterior): no lleva hierbas propias. Sus botones abren este Herbolario, dice en qué bioma está el grupo y entrega aquí lo que se forrajea y las hierbas de los alijos, sin identificar. Las que repartió antes se pasan solas al abrir el mundo. El clima del día ayuda o estorba al forrajeo.</li>
    <li><strong>Heridas Graves</strong>: su clínica lee las hierbas curativas, el botiquín de antídotos, la toxicidad, la intoxicación y las adicciones.</li>
    <li><strong>Midi-QOL y AC5e</strong>: las ventajas y desventajas usan los campos de dnd5e 6, que leen los dos. Las que dependen de una condición (luz tenue, contra veneno…) necesitan AC5e.</li>
    <li><strong>Generador de Botín y Tiendas</strong>: hierbas, ingredientes y pociones salen con todas las temáticas (Herbolario, Alquimista, Cazador, Taberna, Inframundo y Barovia).</li>
  </ul>

  <h4 class="exp-subhead">Lo que hace solo</h4>
  <ul class="exp-item-list">
    <li><strong>Al usar una hierba</strong> desde la ficha, la barra rápida, un HUD o esta ventana: tira su curación o su salvación, gasta la dosis, pone su efecto, suma la toxicidad (con aviso si se intoxica) y tira sus tablas. Las que se arrojan o se dan a otro no cuentan como tomadas.</li>
    <li><strong>Lo de Amethyst Dragon también se usa:</strong> cada bebida, remedio y brebaje tiene su botón, con sus dosis, su salvación y su efecto. Una bebida saca la tarjeta de intoxicación.</li>
    <li><strong>Tablas aleatorias automáticas en el chat:</strong> <em>Polen marchito</em> (<code>1d6</code> reacción alérgica grave + aviso de Envenenado), <em>Apuesta del sastre</em> (<code>1d8</code> color), <em>Nenúfar tonto</em> (<code>1d6</code> transformación cómica) y <em>Seta círculo feérico</em> (<code>1d4</code> bendición).</li>
    <li><strong>Con actividades propias en Barovia:</strong> <em>Musgo del bufón</em> (Supervivencia CD 12), <em>Orquídea fantasma</em> (Supervivencia CD 14), <em>Pétalos yesca — Polvo yesca azul</em> (CON CD 10, cegado 1 asalto a 20 pies) y <em>Klob — Sacudir frutos</em> (1 daño perforante).</li>
    <li><strong>Al acabar un efecto</strong> se aplica lo que venga después y la hierba deja de contar como activa. Una hierba sin efecto en la ficha cuenta como activa 1 hora. Un descanso largo pone a cero la toxicidad.</li>
    <li><strong>El veneno por toxicidad</strong> dura 1 hora de juego: se quita al avanzar el reloj del mundo o con cualquier descanso.</li>
  </ul>

  <h4 class="exp-subhead">Preguntas frecuentes</h4>
  <ul class="exp-item-list">
    <li><strong>¿Tengo que tener el módulo <em>Herbolario y Alquimia</em>?</strong> No: ya va dentro de este. Si lo tienes activo, desactívalo para no duplicar hierbas.</li>
    <li><strong>¿Por qué no puedo usar una hierba?</strong> Porque aún no saben qué es. Identifíquenla antes en ${tabName("use")}.</li>
    <li><strong>¿Y las fichas que ya llevan los personajes?</strong> En <em>Actualizar armas de las fichas</em>, el botón <em>Refrescar fichas del Herbolario</em> pone al día sus textos, acciones y efectos.</li>
    <li><strong>¿Qué pasa al actualizar el módulo?</strong> Al iniciar como DJ se sincronizan automáticamente todos los objetos en el compendio <code>Armas Ampliadas · Herbolario y Botica</code> y este manual (sin sobrescribir el manual principal de Armas Ampliadas), y los compendios quedan bloqueados como estaban.</li>
  </ul>
</div>`)
    ,page("hyaManualPage009", "9 · Flora de Amethyst Dragon (Cap. 13) y Toxicidad", 9000, `<div class="exp-manual-page">
  <h3 class="exp-page-title">9 · Flora de Amethyst Dragon (Cap. 13) y Toxicidad</h3>
  <p>Las <strong>${AMETHYST_FLORA_HERBS.length} plantas y hongos</strong> del Capítulo 13 de <em>The Amethyst Dragon's Hoard of Everything</em> están integradas en el mismo formato de Hamund: bioma, toxicidad, CD de salvación, texto de ambiente, actividades nativas <code>dnd5e 6.1+</code> y banderas de Midi-QOL / AC5e.</p>
  <table class="exp-table">
    <thead><tr><th>Planta / Hongo</th><th>Bioma</th><th>Toxicidad</th><th>Resumen</th></tr></thead>
    <tbody>
      ${AMETHYST_FLORA_HERBS.map(h => `<tr><td><strong>${h.name}</strong><br><small><em>${h.en}</em></small></td><td>${h.env}</td><td>${h.toxicity ?? "ninguna"}${h.toxDC ? ` (CD ${h.toxDC})` : ""}</td><td>${h.summary ?? ""}</td></tr>`).join("")}
    </tbody>
  </table>
</div>`)
    ,page("hyaManualPage010", "10 · Vocabulario oficial y atribución", 10000, `<div class="exp-manual-page">
  <h3 class="exp-page-title">10 · Vocabulario oficial y atribución</h3>
  <p>Los términos de reglas usan el vocabulario oficial del SRD 5.1 en español y en inglés (<em>útiles de herborista</em>, <em>suministros de alquimista</em>, <em>cansancio</em>, <em>tirada de salvación</em>, <em>acción adicional</em>…). Con Foundry en inglés, el Herbolario, sus fichas y su compendio salen en inglés con el vocabulario del SRD.</p>
  <p>Esta obra incluye materiales extraídos del Documento de referencia del sistema 5.1 («SRD 5.1») de Wizards of the Coast LLC, disponible en <a href="https://dnd.wizards.com/resources/systems-reference-document">https://dnd.wizards.com/resources/systems-reference-document</a>. El SRD 5.1 tiene la licencia Creative Commons Atribución 4.0 Internacional, disponible en <a href="https://creativecommons.org/licenses/by/4.0/legalcode.es">https://creativecommons.org/licenses/by/4.0/legalcode.es</a>.</p>
  <p><em>This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at <a href="https://dnd.wizards.com/resources/systems-reference-document">https://dnd.wizards.com/resources/systems-reference-document</a>. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at <a href="https://creativecommons.org/licenses/by/4.0/legalcode">https://creativecommons.org/licenses/by/4.0/legalcode</a>.</em></p>
</div>`)
  ];

  return {
    _id: MANUAL_DOC_ID,
    name: "Manual de Herbolario y Botica",
    pages,
    ownership: { default: 2 }
  };
}

let manualRunning = null;

export async function syncManualPack({ force = false } = {}) {
  const pack = game.packs?.get?.(`${MODULE_ID}.${MANUAL_PACK}`);
  if (!pack) return "missing";
  if (manualRunning) return manualRunning;
  manualRunning = (async () => {
    const doc = buildManualDoc();
    const version = game.modules?.get?.(MODULE_ID)?.version ?? "0";
    const hash = `${version}:${hashString(JSON.stringify(doc)).toString(36)}`;
    const index = await pack.getIndex({ fields: [HASH_PATH] });
    const entries = Array.from(index.values?.() ?? index);
    const own = entries.find(e => e._id === MANUAL_DOC_ID);
    const current = own && foundry.utils.getProperty(own, HASH_PATH) === hash;
    if (current && !force) return "current";
    foundry.utils.setProperty(doc, HASH_PATH, hash);
    await withUnlocked(pack, async () => {
      const cls = pack.documentClass;
      const now = await pack.getIndex({ fields: [HASH_PATH] });
      const ownIds = Array.from(now.values?.() ?? now).filter(e => e._id === MANUAL_DOC_ID).map(e => e._id);
      if (ownIds.length) await cls.deleteDocuments(ownIds, { pack: pack.collection });
      await cls.createDocuments([doc], { pack: pack.collection, keepId: true, keepEmbeddedIds: true });
    });
    console.log(`${MODULE_ID} | manual actualizado`);
    return "updated";
  })();
  try { return await manualRunning; } finally { manualRunning = null; }
}

/** Abre el Manual de Herbolario y Botica (compendio `manual`). */
export async function openManual() {
  const pack = game.packs?.get?.(`${MODULE_ID}.${MANUAL_PACK}`);
  if (!pack) {
    ui?.notifications?.warn?.("No se encontró el compendio del manual.");
    return null;
  }
  let doc = await pack.getDocument?.(MANUAL_DOC_ID);
  if (!doc && game.user?.isGM && isAuthority()) {
    await syncManualPack({ force: true });
    doc = await pack.getDocument?.(MANUAL_DOC_ID);
  }
  if (!doc) {
    const idx = await pack.getIndex();
    const first = Array.from(idx.values?.() ?? idx)[0];
    if (first) doc = await pack.getDocument?.(first._id);
  }
  if (doc?.sheet?.render) doc.sheet.render({ force: true });
  return doc ?? null;
}
