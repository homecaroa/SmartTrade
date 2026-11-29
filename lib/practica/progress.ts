import { loadState, saveState } from "@/lib/learning/storage";
import { raCode } from "@/lib/progress/links";
import type { Pregunta } from "./schema";

/**
 * Progreso por resultado de aprendizaje de los tests (29/11/2026). Se guarda en este navegador la ÚLTIMA respuesta a
 * cada pregunta (acertada o no) con su RA, para que «Mi progreso» y la Campaña puedan mostrar el acierto por RA. Es una
 * comodidad, no una nota: sin almacenamiento, los tests funcionan igual.
 */
export const RESPUESTAS_KEY = "smartrade:practica:v1:respuestas";
/** id de pregunta → [1 si acertó / 0 si no, código de RA]. */
export type Respuestas = Record<string, [0 | 1, string]>;

const esRespuestas = (x: unknown): x is Respuestas =>
  typeof x === "object" && x !== null && Object.values(x).every((v) => Array.isArray(v) && (v[0] === 0 || v[0] === 1) && typeof v[1] === "string");

export const leerRespuestas = (): Respuestas => loadState(RESPUESTAS_KEY, esRespuestas) ?? {};

/** Registra respuestas (la última cuenta). Las preguntas sin RA reconocible no se registran. */
export function registrar(items: { q: Pregunta; ok: boolean }[]) {
  if (!items.length) return;
  const r = leerRespuestas();
  for (const { q, ok } of items) { const ra = raCode(q.id.slice(0, 4), q.criterio); if (ra) r[q.id] = [ok ? 1 : 0, ra]; }
  saveState(RESPUESTAS_KEY, r);
}

/** Acierto por RA: preguntas distintas respondidas y acertadas. */
export function porRA(r: Respuestas): Record<string, { ok: number; n: number }> {
  const out: Record<string, { ok: number; n: number }> = {};
  for (const [ok, ra] of Object.values(r)) { const x = (out[ra] ??= { ok: 0, n: 0 }); x.n++; x.ok += ok; }
  return out;
}
