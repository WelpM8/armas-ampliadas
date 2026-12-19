/**
 * *The Amethyst Dragon's Hoard of Everything* (Nathaniel Bruha, 2024/2025, v1.03)
 * — Capítulo 5: Equipo (Armaduras y escudos, pp. 153–154)
 *
 * Adaptación para *Armas y Armaduras Ampliadas* (sin eliminar contenido existente):
 * - Variantes adaptadas para conservar el catálogo base (`leather`, `studded-leather`, `hide`):
 *   - `ad-winter-studded-leather` (Cuero tachonado polar) con ventaja contra frío extremo.
 *   - `hide` recibe la propiedad `cold-weather` (*Abrigada*).
 * - Propiedades formalizadas:
 *   - `aaConcealed` (*Ocultable*)
 *   - `aaNoisy` (*Ruidosa*)
 *   - `aaCumbersomeArmor` (*Aparatosa* — separada de `aaCumbersome` de armas)
 *   - `aaColdWeather` (*Abrigada*)
 *   - `aaMasterforged` (*Forja magistral* — calidad de armadura que reduce daño B/P/S no mágico en 1/2/3,
 *     distinta de `aaMasterwork` / *Obra maestra* de armas)
 *   - `aaWoodenArmor` (*Madera tratada* — armadura de madera: ½ coste/peso, -1 CA, sin FUE, inflamable)
 * - 7 piezas nuevas/variantes únicas (`ad-*`) con rasgos propios para que ninguna se sienta sosa.
 */

const E = (s) => `icons/equipment/${s}.webp`;

export const AD_PROPERTIES = Object.freeze([
  { key: "aaConcealed", en: "Concealed", kind: "armor", on: ["equipment"], book: "amethystDragon", how: "info" },
  { key: "aaNoisy", en: "Noisy", kind: "armor", on: ["equipment"], book: "amethystDragon", how: "auto" },
  { key: "aaCumbersomeArmor", en: "Cumbersome (Armor)", kind: "armor", on: ["equipment"], book: "amethystDragon", how: "info" },
  { key: "aaColdWeather", en: "Cold-Weather", kind: "armor", on: ["equipment"], book: "amethystDragon", how: "info" },
  { key: "aaMasterforged", en: "Masterforged", kind: "armor", on: ["equipment"], book: "amethystDragon", how: "auto" },
  { key: "aaWoodenArmor", en: "Wooden Armor", kind: "armor", on: ["equipment"], book: "amethystDragon", how: "info" }
]);

export const AD_PROP_ICONS = Object.freeze({
  aaConcealed: "fa-solid fa-eye-slash",
  aaNoisy: "fa-solid fa-volume-high",
  aaCumbersomeArmor: "fa-solid fa-anchor",
  aaColdWeather: "fa-solid fa-snowflake",
  aaMasterforged: "fa-solid fa-shield-halved",
  aaWoodenArmor: "fa-solid fa-tree"
});

const AD = { book: "amethystDragon" };

// ── Armaduras y escudos (The Amethyst Dragon's Hoard of Everything, pp. 153–154) ──
// Formato: [id, en, es, type, price, ac, dex, str, stealth, dmg, props, weight, base, opts]
export const AD_ARMOR = [
  // Variante polar de cuero tachonado (mantiene intactos `leather` y `studded-leather` del catálogo base)
  ["ad-winter-studded-leather", "Winter Studded Leather", "Cuero tachonado polar", "light", "55 gp", 12, null, 0, false, null, "cold-weather", "15 lb.", "studded", AD],
  // Armaduras ligeras / interiores ocultables
  ["ad-light-chain-shirt", "Light Chain Shirt", "Camisote de malla ligero", "light", "100 gp", 11, null, 0, false, null, "concealed", "12 lb.", "chainshirt", AD],
  ["ad-silk-underguard", "Silk Underguard", "Protección de seda interior", "clothing", "300 gp", 1, null, 0, false, null, "concealed, special", "2 lb.", null, AD],
  // Armaduras medias y pesadas ofensivas (presas y embestidas)
  ["ad-spiked-half-plate", "Grappler's Spiked Half Plate", "Semiplacas de púas de acometida", "medium", "775 gp", 15, 2, 0, true, "1d4 piercing", "noisy, spiked", "42 lb.", "halfplate", AD],
  ["ad-bladed-plate", "Bladed Plate", "Placas con cuchillas", "heavy", "1600 gp", 18, 0, 15, true, "1d6 slashing", "cumbersome-armor, noisy, spiked", "68 lb.", "plate", AD],
  // Escudos adaptados con mecánicas propias
  ["ad-buckler", "Dueling Buckler", "Broquel de duelo", "shield", "15 gp", 1, null, 0, false, null, "deflect, lightened", "2 lb.", null, AD],
  ["ad-spiked-shield", "Battering Spiked Shield", "Escudo de púas de carga", "shield", "25 gp", 2, null, 0, false, "1d4 piercing", "spiked", "7 lb.", "shield", AD],
  ["ad-tower-shield", "Bastion Tower Shield", "Escudo torre de bastión", "shield", "40 gp", 3, null, 15, false, null, "cumbersome-armor, tower shield", "32 lb.", "shield", AD]
];

export const AMETHYST_ICONS = Object.freeze({
  "ad-winter-studded-leather": E("chest/breastplate-leather-brown-gold"),
  "ad-light-chain-shirt": E("chest/shirt-chain-gray"),
  "ad-silk-underguard": E("chest/tunic-cloth-silver"),
  "ad-spiked-half-plate": E("chest/breastplate-riveted-grey"),
  "ad-bladed-plate": E("chest/breastplate-steel-grey"),
  "ad-buckler": E("shield/buckler-steel-round-blue"),
  "ad-spiked-shield": E("shield/heater-steel-grey"),
  "ad-tower-shield": E("shield/tower-steel-grey")
});
