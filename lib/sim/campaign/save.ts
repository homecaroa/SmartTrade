import { z } from "zod";
import { CAMPAIGN_VERSION } from "./params";
import type { CampaignSave } from "./model";

/**
 * Validación de las campañas guardadas e importadas (25/11/2026). Antes solo se comprobaba `app` y que `levels` fuera
 * una lista: un archivo con acciones mal formadas llegaba al motor. Las acciones de cada versión de reglas se aceptan
 * todas (una partida de las reglas 1 nunca trae «estrategia», pero el esquema es el mismo).
 */
const id = z.string().min(1).max(120);
const ActionSchema = z.discriminatedUnion("t", [
  z.object({ t: z.literal("decidir"), id, opcion: id }),
  z.object({ t: z.literal("cerrar") }),
  z.object({ t: z.literal("mejora"), id }),
  z.object({ t: z.literal("empezar") }),
  z.object({ t: z.literal("rescate") }),
  z.object({ t: z.literal("pregunta"), id, opcion: id }),
  z.object({ t: z.literal("estrategia"), accion: z.enum(["investigar", "segmento", "canal", "especializar", "cartera"]), id, opcion: id.optional() }),
  z.object({ t: z.literal("subcontratacion"), opcion: z.enum(["sub", "sub-margen", "semana", "rechazar"]) }),
]);
const SaveSchema = z.object({
  app: z.literal("smartrade-campana"),
  version: z.number().int().positive().optional(),
  seed: z.number().int().nonnegative(),
  levels: z.array(z.array(ActionSchema).max(2_000)).max(30),
  savedAt: z.string().optional(),
});

export const SUPPORTED_CAMPAIGN_VERSIONS = [1, 2, 3, 4, 5, 6] as const;

/**
 * Comprueba un archivo de campaña. Sin `version` (archivos muy antiguos): reglas 1. Una versión que esta aplicación no
 * conoce (más nueva) se reproduce con las reglas actuales y lo avisa.
 */
export function parseCampaignSave(raw: unknown): { ok: true; save: CampaignSave; warning: string | null } | { ok: false; error: string } {
  const r = SaveSchema.safeParse(raw);
  if (!r.success) return { ok: false, error: "El archivo no es una campaña del simulador o está dañado." };
  const v = r.data.version ?? 1;
  const known = (SUPPORTED_CAMPAIGN_VERSIONS as readonly number[]).includes(v);
  return {
    ok: true,
    save: { app: "smartrade-campana", version: known ? v : CAMPAIGN_VERSION, seed: r.data.seed, levels: r.data.levels, savedAt: r.data.savedAt ?? "" },
    warning: known ? null : `La campaña se guardó con unas reglas (versión ${v}) que esta aplicación no conoce: se reproduce con las actuales y el resultado puede variar.`,
  };
}
