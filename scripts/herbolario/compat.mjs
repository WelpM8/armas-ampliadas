/**
 * Compatibilidad Foundry v13/v14 para ActiveEffects y mensajes gestionados.
 */
import { MODULE_ID } from "./constants.mjs";

const AE_MODES = Object.freeze({ custom: 0, multiply: 1, add: 2, downgrade: 3, upgrade: 4, override: 5 });

export const aeChange = (key, type, value, priority = null) => (Number(globalThis.game?.release?.generation) || 14) >= 14
  ? { key, type, value: String(value), priority }
  : { key, mode: AE_MODES[type] ?? 2, value: String(value), priority };

export const IH = "inspiracion-heroica";
export const HG = "heridas-graves";
export const AA = "armas-ampliadas";

export function managedMessage(message = {}) {
  const data = message.data ?? {};
  return {
    ...message,
    data: {
      ...data,
      flags: {
        ...(data.flags ?? {}),
        [IH]: { ...(data.flags?.[IH] ?? {}), managed: MODULE_ID }
      }
    }
  };
}
