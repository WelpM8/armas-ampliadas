/**
 * Dotes, conjuros y trasfondo completos de Hamund's Herbalism Handbook para el compendio de objetos.
 */
import { MODULE_ID } from "../constants.mjs";
import { expCard, expList, expSubhead } from "./item-card.mjs";
import { L } from "../i18n.mjs";

/** Dotes, conjuros y trasfondo de Hamund, en el idioma de Foundry. */
export function hamundExtraDocs() {
  const T = (es, en) => L({ es, en });
  const source = T("Hamund's Herbalism Handbook · Herbolario y Alquimia", "Hamund's Herbalism Handbook · Herbalism & Apothecary");
  const inModule = T("<strong>En el módulo:</strong>", "<strong>In the module:</strong>");
  return [
    // ── DOTES (2) ──
    {
      _id: "expHamFeatTinct1",
      name: T("Maestría en tinturas", "Tincture Master"),
      type: "feat",
      img: "icons/svg/regen.svg",
      ownership: { default: 2 },
      system: {
        type: { value: "feat" },
        description: {
          value: expCard({
            pills: [
              { text: T("Dote", "Feat"), kind: "type", icon: "fa-solid fa-star" },
              { text: T("Destilación -50 %", "Distilling -50%"), kind: "craft", icon: "fa-solid fa-flask" }
            ],
            lead: T("Tincture Master · Especialista en destilación de tinturas", "A specialist in distilling tinctures"),
            body: T("<p>Has alcanzado tal maestría en el arte de destilar hierbas en tinturas que reduces a la mitad tanto el tiempo de trabajo como el coste en oro necesarios para elaborar una tintura.</p>", "<p>You have mastered the art of distilling herbs into tinctures so well that you halve both the working time and the gold cost of making a tincture.</p>"),
            rule: `${inModule} ${T("Reduce automáticamente el coste de destilación en la pestaña <em>Hamund</em> del Herbolario.", "It automatically lowers the distilling cost in the <em>Hamund</em> tab of the Herbalism window.")}`,
            source
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "tinctureMaster" } }
    },
    {
      _id: "expHamFeatBount1",
      name: T("Generosidad de la naturaleza", "Nature's Bounty"),
      type: "feat",
      img: "icons/svg/oak.svg",
      ownership: { default: 2 },
      system: {
        type: { value: "feat" },
        description: {
          value: expCard({
            pills: [
              { text: T("Dote", "Feat"), kind: "type", icon: "fa-solid fa-star" },
              { text: T("Forrajeo extra (nat. 20)", "Extra foraging (natural 20)"), kind: "biome", icon: "fa-solid fa-leaf" }
            ],
            lead: T("Nature's Bounty · Recolección afortunada", "Lucky gathering"),
            body: T("<p>Tu sintonía con la naturaleza hace que encuentres más hierbas allá donde vayas, casi como si la propia naturaleza intentara ayudarte.</p>", "<p>Your bond with nature means you find more herbs wherever you go, almost as if nature itself were trying to help you.</p>"),
            rule: T("<strong>Efecto:</strong> Cada vez que recolectes una hierba, tira <code>1d20</code>; con un resultado de <code>20</code>, obtienes una copia adicional de la hierba recién recolectada.", "<strong>Effect:</strong> Each time you gather an herb, roll <code>1d20</code>; on a <code>20</code>, you gain an extra copy of the herb you just gathered."),
            source
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "naturesBounty" } }
    },

    // ── CONJUROS (3) ──
    {
      _id: "expHamSplCornu01",
      name: "Cornucopia",
      type: "spell",
      img: "icons/svg/oak.svg",
      ownership: { default: 2 },
      system: {
        level: 5,
        school: "trs",
        properties: ["vocal", "somatic", "material", "ritual"],
        materials: { value: T("una bolsita de tierra fértil", "a pouch of fertile soil"), consumed: false, cost: 0, supply: 0 },
        activation: { type: "minute", value: 10 },
        range: { units: "self" },
        duration: { value: "1", units: "hour" },
        description: {
          value: expCard({
            pills: [
              { text: T("Conjuro · Nv. 5", "Spell · Level 5"), kind: "type", icon: "fa-solid fa-wand-sparkles" },
              { text: T("Transmutación", "Transmutation"), kind: "craft", icon: "fa-solid fa-sparkles" },
              { text: T("Ritual · 1 h", "Ritual · 1 hour"), kind: "uses", icon: "fa-solid fa-clock" }
            ],
            lead: T("Bardo, Clérigo, Druida · V, S, M (una bolsita de tierra fértil)", "Bard, Cleric, Druid · V, S, M (a pouch of fertile soil)"),
            body: [
              expSubhead(T("Datos de lanzamiento", "Casting")),
              expList(L({
                es: ["<strong>Tiempo de lanzamiento:</strong> 10 minutos.", "<strong>Alcance:</strong> Personal (vínculo hasta 30 pies).", "<strong>Duración:</strong> 1 hora."],
                en: ["<strong>Casting time:</strong> 10 minutes.", "<strong>Range:</strong> Self (link up to 30 feet).", "<strong>Duration:</strong> 1 hour."]
              })),
              T("<p>Al lanzar este conjuro, designas hasta 4 criaturas voluntarias que puedas ver a 30 pies para compartir un vínculo mágico contigo. Mientras dure el conjuro, cada vez que uses una hierba sobre ti mismo, los efectos de esa hierba se duplican entre todas las criaturas que compartan el vínculo mágico contigo, siempre que se encuentren en el mismo plano de existencia.</p>",
                "<p>When you cast this spell, you choose up to 4 willing creatures you can see within 30 feet to share a magical link with you. For the duration, each time you use an herb on yourself, its effects are copied to every creature sharing the link, as long as they are on the same plane of existence.</p>")
            ].join(""),
            source
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "cornucopia" } }
    },
    {
      _id: "expHamSplHypod01",
      name: T("Hipodérmica herbal de Hamund", "Hamund's Herbal Hypodermic"),
      type: "spell",
      img: "icons/svg/poison.svg",
      ownership: { default: 2 },
      system: {
        level: 2,
        school: "trs",
        properties: ["vocal", "somatic"],
        activation: { type: "bonus", value: 1 },
        range: { units: "self" },
        duration: { value: "10", units: "minute" },
        description: {
          value: expCard({
            pills: [
              { text: T("Conjuro · Nv. 2", "Spell · Level 2"), kind: "type", icon: "fa-solid fa-wand-sparkles" },
              { text: T("Transmutación", "Transmutation"), kind: "craft", icon: "fa-solid fa-sparkles" },
              { text: T("Acción adicional · 10 min", "Bonus action · 10 minutes"), kind: "uses", icon: "fa-solid fa-clock" }
            ],
            lead: T("Artífice, Brujo, Druida, Explorador, Hechicero, Mago · V, S", "Artificer, Druid, Ranger, Sorcerer, Warlock, Wizard · V, S"),
            body: [
              expSubhead(T("Datos de lanzamiento", "Casting")),
              expList(L({
                es: ["<strong>Tiempo de lanzamiento:</strong> 1 acción adicional.", "<strong>Alcance:</strong> Personal.", "<strong>Duración:</strong> 10 minutos."],
                en: ["<strong>Casting time:</strong> 1 bonus action.", "<strong>Range:</strong> Self.", "<strong>Duration:</strong> 10 minutes."]
              })),
              T("<p>Al lanzar este conjuro, de tu brazo brota una aguja hueca que puede usarse como arma natural sutil para realizar ataques sin armas que infligen <code>1d4 + modificador de Destreza</code> de daño.</p>",
                "<p>When you cast this spell, a hollow needle sprouts from your arm. You can use it as a natural weapon with the finesse property to make unarmed strikes that deal <code>1d4 + Dexterity modifier</code> damage.</p>"),
              T("<p>Los impactos con esta aguja sirven para aplicar rápidamente un veneno o una hierba. Como acción adicional, puedes absorber un veneno o hierba de recubrimiento; la aguja actúa como si estuviera recubierta con ese compuesto.</p>",
                "<p>Hits with the needle quickly deliver a poison or an herb. As a bonus action, you can draw up a coating poison or herb; the needle then acts as if it were coated with that compound.</p>")
            ].join(""),
            source
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "herbalHypodermic" } }
    },
    {
      _id: "expHamSplInfus01",
      name: T("Infusión herbal", "Herbal Infusion"),
      type: "spell",
      img: "icons/svg/regen.svg",
      ownership: { default: 2 },
      system: {
        level: 3,
        school: "trs",
        properties: ["somatic", "material"],
        materials: { value: T("una hierba que el conjuro consume", "an herb, which the spell consumes"), consumed: true, cost: 0, supply: 0 },
        activation: { type: "action", value: 1 },
        range: { units: "self" },
        duration: { units: "spec" },
        description: {
          value: expCard({
            pills: [
              { text: T("Conjuro · Nv. 3", "Spell · Level 3"), kind: "type", icon: "fa-solid fa-wand-sparkles" },
              { text: T("Transmutación", "Transmutation"), kind: "craft", icon: "fa-solid fa-sparkles" },
              { text: T("1 acción · Variable", "1 action · Varies"), kind: "uses", icon: "fa-solid fa-clock" }
            ],
            lead: T("Druida, Explorador, Hechicero, Mago · S, M (una hierba consumida)", "Druid, Ranger, Sorcerer, Wizard · S, M (an herb, consumed)"),
            body: T("<p>Extraes y absorbes mágicamente la esencia de una hierba que sostienes en la mano, lo que te permite usarla al instante sin importar cuánto tiempo requiera normalmente su preparación o uso.</p>", "<p>You magically draw out and absorb the essence of an herb you hold in your hand, letting you use it instantly no matter how long it normally takes to prepare or use.</p>"),
            rule: T("<strong>Restricción:</strong> Solo puede utilizarse con hierbas que afecten a tu propio cuerpo.", "<strong>Restriction:</strong> It only works with herbs that affect your own body."),
            source
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "herbalInfusion" } }
    },

    // ── TRASFONDO (1) ──
    {
      _id: "expHamBgHerbal01",
      name: T("Herbolario (Hamund)", "Herbalist (Hamund)"),
      type: "background",
      img: "icons/svg/oak.svg",
      ownership: { default: 2 },
      system: {
        description: {
          value: expCard({
            pills: [
              { text: T("Trasfondo", "Background"), kind: "type", icon: "fa-solid fa-scroll" },
              { text: T("Naturaleza · Supervivencia", "Nature · Survival"), kind: "biome", icon: "fa-solid fa-leaf" },
              { text: T("Útiles de herborista", "Herbalism kit"), kind: "craft", icon: "fa-solid fa-mortar-pestle" }
            ],
            lead: T("Herbalist · Unido al mundo salvaje y a sus plantas medicinales", "Bound to the wild and its medicinal plants"),
            body: [
              T("<p>Desde antes del descubrimiento de la agricultura, la sociedad ha dependido de los dones de la naturaleza y de los herbolarios que los recolectan y aprovechan para sanar enfermos, dar vigor a los débiles y obrar efectos mágicos.</p>",
                "<p>Since before farming was discovered, people have relied on nature's gifts and on the herbalists who gather and use them to heal the sick, strengthen the weak and work magical effects.</p>"),
              expSubhead(T("Competencias y equipo", "Proficiencies and equipment")),
              expList(L({ en: [
                "<strong>Skills:</strong> Nature, Survival.",
                "<strong>Tools:</strong> Herbalism kit.",
                "<strong>Languages:</strong> One of your choice.",
                "<strong>Equipment:</strong> Traveler's clothes, an herbalism kit, a trinket with a dried flower and a pouch with 10 gp."
              ], es: [
                "<strong>Habilidades:</strong> Naturaleza, Supervivencia.",
                "<strong>Herramientas:</strong> Útiles de herborista.",
                "<strong>Idiomas:</strong> Uno a tu elección.",
                "<strong>Equipo:</strong> Ropas de viajero, útiles de herborista, joya con una flor seca y bolsa con 10 po."
              ] })),
              expSubhead(T("Características sugeridas", "Suggested characteristics")),
              expList(L({ en: [
                "<strong>Personality trait (1d6):</strong> 1. I pick every pretty flower. 2. I revere plants as friends. 3. I give away flowers or scented sachets. 4. I can talk about botany for hours. 5. I decorate everything with flowers. 6. Deadly plants fascinate me.",
                "<strong>Ideal (1d6):</strong> 1. Naturalism (Any). 2. Sustainability (Lawful). 3. Wrath (Evil). 4. Discovery (Neutral). 5. Conservation (Chaotic). 6. Healing (Good).",
                "<strong>Bond (1d6):</strong> 1. Study herbs in the field. 2. Cure a disease in my village. 3. Find a legendary plant. 4. Raise gold to grow my own plot. 5. Sow my favorite flower across the world. 6. Repay the herbalist who saved me.",
                "<strong>Flaw (1d6):</strong> 1. I am always covered in dirt. 2. I value plant life over animal life. 3. I ask plants for permission before cutting them. 4. Secretly, I don't care about sustainability. 5. I get distracted when I see a rare herb. 6. I believe every crisis can be solved with a plant."
              ], es: [
                "<strong>Rasgo de personalidad (1d6):</strong> 1. Recojo cada flor bonita. 2. Reverencio a las plantas como amigas. 3. Regalo flores o saquitos aromáticos. 4. Puedo hablar horas de botánica. 5. Adorno todo con flores. 6. Me fascinan las plantas letales.",
                "<strong>Ideal (1d6):</strong> 1. Naturalismo (Cualquiera). 2. Sostenibilidad (Legal). 3. Ira (Malvado). 4. Descubrimiento (Neutral). 5. Conservación (Caótico). 6. Sanación (Bueno).",
                "<strong>Vínculo (1d6):</strong> 1. Investigar hierbas sobre el terreno. 2. Curar una enfermedad de mi aldea. 3. Hallar una planta legendaria. 4. Reunir oro para cultivar mi propia parcela. 5. Sembrar mi flor favorita por el mundo. 6. Devolver el favor al herbolario que me salvó.",
                "<strong>Defecto (1d6):</strong> 1. Siempre voy cubierto de tierra. 2. Valoro la vida vegetal sobre la animal. 3. Pido permiso a las plantas antes de cortarlas. 4. En secreto no me importa la sostenibilidad. 5. Me distraigo si veo una hierba rara. 6. Creo que toda crisis se resuelve con una planta."
              ] }))
            ].join(""),
            rule: T("<strong>Rasgo — Recolección madura (Ripe Pickings):</strong> Cada vez que recolectes una hierba que tenga cargas aleatorias, esa hierba empieza siempre con el número máximo de cargas posible.", "<strong>Feature — Ripe Pickings:</strong> Each time you gather an herb with random charges, it always starts with the maximum number of charges."),
            source
          })
        }
      },
      flags: { [MODULE_ID]: { hamundExtra: "herbalistBg" } }
    }
  ];
}
