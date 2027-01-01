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
  for (const { q, ok } of items) { const ra = raCode(q.id.split("-")[0], q.criterio); if (ra) r[q.id] = [ok ? 1 : 0, ra]; }
  saveState(RESPUESTAS_KEY, r);
}

/** Acierto por RA: preguntas distintas respondidas y acertadas. */
export function porRA(r: Respuestas): Record<string, { ok: number; n: number }> {
  const out: Record<string, { ok: number; n: number }> = {};
  for (const [ok, ra] of Object.values(r)) { const x = (out[ra] ??= { ok: 0, n: 0 }); x.n++; x.ok += ok; }
  return out;
}

/**
 * Historial de tests terminados (petición del dueño, 29/11/2026): cada intento acabado con su fecha y su nota. Se guarda
 * en este navegador (como mucho los 500 últimos). La fecha la pone la interfaz al terminar; la lógica de los tests sigue
 * sin usar la hora.
 */
export const HISTORIAL_KEY = "smartrade:practica:v1:historial";
export const HISTORIAL_MAX = 500;
export interface Intento {
  clave: string; titulo: string; href: string; modo: "estudio" | "examen";
  aciertos: number; fallos: number; blancos: number; total: number;
  /** Nota sobre 10: con penalización en examen, sin penalizar en estudio. */
  nota: number;
  fecha: string;
}
const esIntento = (x: unknown): x is Intento => {
  if (typeof x !== "object" || x === null) return false;
  const i = x as Intento;
  return typeof i.clave === "string" && typeof i.titulo === "string" && typeof i.href === "string" && (i.modo === "estudio" || i.modo === "examen")
    && [i.aciertos, i.fallos, i.blancos, i.total, i.nota].every(Number.isFinite) && typeof i.fecha === "string";
};
const esHistorial = (x: unknown): x is Intento[] => Array.isArray(x) && x.every(esIntento);

export const leerHistorial = (): Intento[] => loadState(HISTORIAL_KEY, esHistorial) ?? [];

/** Añade un intento terminado (el más reciente, al final). */
export function anotarIntento(i: Intento) {
  saveState(HISTORIAL_KEY, [...leerHistorial(), i].slice(-HISTORIAL_MAX));
}

/**
 * Resumen por test para la página de selección (petición del dueño, 30/11/2026: ver qué tests están hechos y con qué
 * nota sin entrar en ellos). Cuenta los intentos TERMINADOS del historial; la última y la mejor nota, sobre 10.
 */
export interface EstadoTest { veces: number; ultima: number; mejor: number; fecha: string }
export function resumenPorTest(h: Intento[]): Record<string, EstadoTest> {
  const out: Record<string, EstadoTest> = {};
  for (const i of h) {
    const e = out[i.clave];
    out[i.clave] = e ? { veces: e.veces + 1, ultima: i.nota, mejor: Math.max(e.mejor, i.nota), fecha: i.fecha } : { veces: 1, ultima: i.nota, mejor: i.nota, fecha: i.fecha };
  }
  return out;
}

/**
 * Resumen por asignatura para la lista de módulos (petición del dueño, 01/01/2027: ver en qué asignatura hay que
 * dedicar más tiempo y cuál se ha practicado menos, sin entrar en ellas). Sale del resumen por test.
 *  - hechos / total: tests de tema con al menos un intento terminado, frente a los que tiene el módulo.
 *  - intentos: todos los terminados del módulo, exámenes incluidos.
 *  - media: media de la ÚLTIMA nota de cada test de tema hecho (cómo vas ahora, no cómo empezaste); sin penalizar,
 *    porque así puntúan los tests de tema. null si no hay ninguno: ausente ≠ 0.
 *  - examen: el test final (de unidad o del módulo) más reciente. Va aparte porque penaliza los fallos y su nota no es
 *    comparable con la media de los tests de tema.
 * Los intentos de tests que ya no existen en el catálogo (un id retirado) cuentan en «intentos» pero no en la media.
 */
export interface EstadoModulo { hechos: number; total: number; intentos: number; media: number | null; examen: { nota: number; fecha: string } | null }
export function resumenPorModulo(porTest: Record<string, EstadoTest>, codigo: string, testIds: string[]): EstadoModulo {
  const pref = `${codigo}:`;
  let intentos = 0;
  let examen: EstadoModulo["examen"] = null;
  for (const [clave, e] of Object.entries(porTest)) {
    if (!clave.startsWith(pref)) continue;
    intentos += e.veces;
    const id = clave.slice(pref.length);
    if ((id === "final" || /^ud\d+$/.test(id)) && (!examen || e.fecha > examen.fecha)) examen = { nota: e.ultima, fecha: e.fecha };
  }
  const notas = testIds.map((id) => porTest[pref + id]).filter((e): e is EstadoTest => !!e).map((e) => e.ultima);
  const media = notas.length ? Math.round((notas.reduce((s, n) => s + n, 0) / notas.length) * 100) / 100 : null;
  return { hechos: notas.length, total: testIds.length, intentos, media, examen };
}
