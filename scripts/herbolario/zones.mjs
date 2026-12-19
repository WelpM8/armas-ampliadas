/**
 * Proveedor de bioma agnóstico de campaña con sincronización automática hacia
 * `expedicion-chult` cuando está activo (lee la zona del hexágono de ToA y la
 * mapea al bioma de Hamund correspondiente; fuera de Chult usa `defaultBiome`).
 */
import { getSetting } from "./settings.mjs";

export const CHULT_ZONE_TO_BIOME = Object.freeze({
  coastalJungle: "forest",
  jungle: "forest",
  deepJungle: "swamp",
  coast: "coast",
  lake: "coast",
  river: "coast",
  grassland: "grassland",
  hill: "mountain",
  mountain: "mountain",
  swamp: "swamp",
  wasteland: "desert",
  ruins: "cave",
  ocean: "coast"
});

export function biomeForChultZone(zoneId) {
  return CHULT_ZONE_TO_BIOME[zoneId] ?? null;
}

export function currentZone() {
  try {
    const ec = globalThis.game?.modules?.get?.("expedicion-chult");
    const ecApi = ec?.active ? (ec.api ?? globalThis.ExpedicionChult) : null;
    const z = ecApi?.currentZone?.();
    const zoneId = typeof z === "string" ? z : (z?.zone ?? z?.id ?? null);
    const mapped = biomeForChultZone(zoneId);
    if (mapped) {
      return { id: mapped, name: zoneId, zone: zoneId, biomes: [mapped], source: "expedicion-chult" };
    }
  } catch {
    // Fallback silencioso a bioma configurado
  }
  const biome = getSetting("defaultBiome") || "forest";
  return {
    id: biome,
    name: biome,
    biomes: [biome]
  };
}
