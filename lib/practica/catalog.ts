import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { raCode, type RaTests } from "@/lib/progress/links";
import { bancoSchema, catalogoSchema, ejerciciosSchema, type Catalogo, type ModuloCat, type Pregunta, type TestCat } from "./schema";

/**
 * Carga (en el servidor, con fs) y valida el banco de data/practica. Se cachea en el proceso: son ficheros estáticos
 * del repositorio, no datos de red. Next debe copiarlos a las funciones (outputFileTracingIncludes en next.config.mjs).
 */
const RAIZ = join(process.cwd(), "data", "practica");
let catalogoCache: Catalogo | null = null;
const bancoCache = new Map<string, { titulo: string; preguntas: Pregunta[] }>();

export function catalogo(): Catalogo {
  if (!catalogoCache) catalogoCache = catalogoSchema.parse(JSON.parse(readFileSync(join(RAIZ, "modulos.json"), "utf8")));
  return catalogoCache;
}

export const modulosDisponibles = (): ModuloCat[] => catalogo().modulos.filter((m) => m.disponible);
export const modulo = (codigo: string): ModuloCat | undefined => modulosDisponibles().find((m) => m.codigo === codigo);

export function buscarTest(codigo: string, testId: string): { modulo: ModuloCat; unidadNum: number; test: TestCat } | undefined {
  const m = modulo(codigo);
  if (!m) return undefined;
  for (const u of m.unidades) for (const t of u.tests) if (t.id === testId) return { modulo: m, unidadNum: u.num, test: t };
  return undefined;
}

/**
 * Numeración que se enseña de un test: la de los apartados del libro que cubre (01/12/2026). El id del test NO se cambia
 * aunque el libro numere distinto, porque es la clave del historial, las notas y las respuestas guardadas en el navegador
 * (y forma parte del id de cada pregunta). Así, en Gestión económica el test «1.3» cubre los apartados 1.6 y 1.7 del libro
 * y se enseña como «1.6–1.7». Si el test cubre un solo apartado y su id empieza por él («1.2a» → 1.2), se enseña el id.
 */
export function etiquetaTest(t: Pick<TestCat, "id" | "apartados">): string {
  const a = t.apartados;
  if (!a.length) return t.id;
  if (a.length === 1) return t.id.startsWith(a[0]) ? t.id : a[0];
  const partes = a.map((x) => x.split("."));
  const mismaUd = partes.every((x) => x.length === 2 && x[0] === partes[0][0]);
  const seguidos = mismaUd && partes.every((x, i) => i === 0 || Number(x[1]) === Number(partes[i - 1][1]) + 1);
  return seguidos ? `${a[0]}–${a[a.length - 1]}` : a.join(", ");
}

export function preguntasDe(test: TestCat): Pregunta[] {
  const hit = bancoCache.get(test.archivo);
  if (hit) return hit.preguntas;
  let banco;
  try { banco = bancoSchema.parse(JSON.parse(readFileSync(join(RAIZ, `${test.archivo}.json`), "utf8"))); }
  catch (e) { throw new Error(`Banco de tests no válido (${test.archivo}): ${e instanceof Error ? e.message : String(e)}`); }
  bancoCache.set(test.archivo, { titulo: banco.titulo, preguntas: banco.preguntas });
  return banco.preguntas;
}

export const preguntasDeUnidad = (m: ModuloCat, unidadNum: number): Pregunta[] =>
  (m.unidades.find((u) => u.num === unidadNum)?.tests ?? []).flatMap(preguntasDe);

export const totalPreguntas = (m: ModuloCat): number => m.unidades.reduce((s, u) => s + u.tests.reduce((t, x) => t + preguntasDe(x).length, 0), 0);

/** Ejercicios de cálculo de un test (`<archivo>.ejercicios.json`), o null si ese test no tiene. Se validan al cargarse. */
export function ejerciciosDe(test: TestCat) {
  const f = join(RAIZ, `${test.archivo}.ejercicios.json`);
  if (!existsSync(f)) return null;
  try { return ejerciciosSchema.parse(JSON.parse(readFileSync(f, "utf8"))); }
  catch (e) { throw new Error(`Ejercicios no válidos (${test.archivo}): ${e instanceof Error ? e.message : String(e)}`); }
}

/** Tamaño del test de una unidad didáctica completa (entre los tests de apartado y el final del módulo). */
export const TAM_UNIDAD = 30;

/**
 * Para cada RA (`0622-RA3`), los tests que más preguntas suyas tienen (hasta 3), con el test de la unidad cuando la
 * unidad trabaja ese RA. Lo usan la Campaña y «Mi progreso» para enlazar «practicar este RA».
 */
export function testsPorRA(): RaTests {
  const out: RaTests = {};
  for (const m of modulosDisponibles()) for (const u of m.unidades) for (const t of u.tests) {
    const n = new Map<string, number>();
    for (const q of preguntasDe(t)) { const ra = raCode(m.codigo, q.criterio); if (ra) n.set(ra, (n.get(ra) ?? 0) + 1); }
    for (const [ra, k] of n) (out[ra] ??= []).push({ href: `/practica/${m.codigo}/${t.id}`, label: `Test ${m.codigo} · ${t.id} ${t.titulo}`, n: k });
  }
  for (const ra of Object.keys(out)) out[ra] = out[ra].sort((a, b) => b.n - a.n || a.href.localeCompare(b.href)).slice(0, 3);
  return out;
}

/** RA que trabaja un conjunto de preguntas, de más a menos preguntas. */
export function rasDe(modulo: string, qs: Pregunta[]): string[] {
  const n = new Map<string, number>();
  for (const q of qs) { const ra = raCode(modulo, q.criterio); if (ra) n.set(ra, (n.get(ra) ?? 0) + 1); }
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([ra]) => ra);
}
