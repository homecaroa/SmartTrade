import Link from "next/link";
import { notFound } from "next/navigation";
import { ejerciciosDe, etiquetaTest, modulo, modulosDisponibles, preguntasDe, preguntasDeUnidad, rasDe, TAM_UNIDAD, totalPreguntas } from "@/lib/practica/catalog";
import { TAM_FINAL, TAM_TEMA } from "@/lib/practica/engine";
import { EstadoTestBadge, EstadoTestsProvider } from "@/components/practica/estado-tests";

export const dynamicParams = false;
export const generateStaticParams = () => modulosDisponibles().map((m) => ({ modulo: m.codigo }));

/**
 * Página de un módulo. Orden de estudio (decisión del dueño, 29/11/2026): primero cada unidad didáctica (tests de sus
 * apartados y luego el test de la unidad completa) y, al final, el test final del módulo. Un monográfico (Incoterms,
 * 03/12/2026) usa la misma página con otras palabras: «niveles» en vez de unidades didácticas y, en lugar de sus RA (no
 * tiene), los RA oficiales de las asignaturas en las que cuentan sus preguntas.
 */
export async function generateMetadata({ params }: { params: Promise<{ modulo: string }> }) {
  const m = modulo((await params).modulo);
  return { title: `${m?.nombre ?? "Módulo"} · Tests de estudio · SmarTrade` };
}

export default async function ModuloPage({ params }: { params: Promise<{ modulo: string }> }) {
  const m = modulo((await params).modulo);
  if (!m) notFound();
  const total = totalPreguntas(m);
  const mono = m.monografico === true;
  const ud = (n: number) => (mono ? `Nivel ${n}` : `UD${n}`);
  // En un monográfico, en vez de RA propios (no tiene), las asignaturas y RA oficiales en los que cuentan sus preguntas.
  const cuentaEn = (num: number) => {
    const porModulo = new Map<string, string[]>();
    for (const ra of rasDe(m.codigo, preguntasDeUnidad(m, num))) { const [cod, n] = ra.split("-"); porModulo.set(cod, [...(porModulo.get(cod) ?? []), n]); }
    return [...porModulo].map(([cod, ras]) => `${modulo(cod)?.nombre ?? cod} (${ras.sort().join(", ")})`).join(" y ");
  };
  return (
    <EstadoTestsProvider>
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">{mono ? `Monográfico · ${m.nombre}` : `${m.codigo} · ${m.nombre}`}</h1>
        <p className="text-sm text-slate-600">{m.unidades.length} {mono ? (m.unidades.length === 1 ? "nivel" : "niveles") : m.unidades.length === 1 ? "unidad didáctica" : "unidades didácticas"} · {total.toLocaleString("es-ES")} preguntas · <Link href="/progreso" className="underline">Mi progreso</Link></p>
        {mono && <p className="max-w-3xl text-sm text-slate-700">No es una asignatura: cada pregunta cuenta en «Mi progreso» en el resultado de aprendizaje oficial que trabaja, de Transporte internacional (0622) o de Gestión administrativa (0627). <Link href={`/practica/${m.codigo}/tabla`} className="font-semibold text-amber-900 underline">Tabla de reparto de costes y riesgos</Link></p>}
      </header>
      <ol className="space-y-4">
        {m.unidades.map((u) => {
          const n = preguntasDeUnidad(m, u.num).length;
          return (
            <li key={u.num} className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{ud(u.num)}. {u.titulo}</h2>
                <span className="text-xs text-slate-500">{mono ? `Cuenta en ${cuentaEn(u.num)}` : `RA ${u.ra.join(", ")}`} · {n} preguntas</span>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {u.tests.map((t) => (
                  <li key={t.id} className="rounded border border-slate-200 p-3 text-sm">
                    <Link href={`/practica/${m.codigo}/${t.id}`} className="font-semibold text-indigo-800 underline">{etiquetaTest(t)} · {t.titulo}</Link>
                    <span className="block text-slate-600">{preguntasDe(t).length > TAM_TEMA ? `${TAM_TEMA} preguntas por intento, de ${preguntasDe(t).length}: al repetir salen las que no has visto` : `${preguntasDe(t).length} preguntas`}, con corrección al momento</span>
                    <EstadoTestBadge clave={`${m.codigo}:${t.id}`} />
                    {ejerciciosDe(t) && <Link href={`/practica/${m.codigo}/${t.id}/ejercicios`} className="block text-emerald-800 underline">Ejercicios de cálculo</Link>}
                  </li>
                ))}
              </ul>
              {n > 0 && (
                <div className="rounded border border-indigo-300 bg-indigo-50 p-3 text-sm hover:bg-indigo-100">
                  <Link href={`/practica/${m.codigo}/ud/${u.num}`} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-indigo-900">Test final {mono ? `del nivel ${u.num}` : `de la UD${u.num}`}</span>
                    <span className="text-indigo-800">{Math.min(TAM_UNIDAD, n)} preguntas de todos sus apartados · nota al entregar</span>
                  </Link>
                  <EstadoTestBadge clave={`${m.codigo}:ud${u.num}`} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="rounded-lg border-2 border-emerald-500 bg-emerald-50 p-4 hover:bg-emerald-100">
        <Link href={`/practica/${m.codigo}/final`} className="block">
          <span className="text-lg font-bold text-emerald-900">Test final {mono ? "del monográfico" : "del módulo"}</span>
          <span className="block text-sm text-slate-700">Cuando hayas hecho {mono ? "los niveles" : "las unidades"}: {Math.min(TAM_FINAL, total)} preguntas repartidas entre {mono ? "los niveles" : "las unidades"} según su peso, sin corrección hasta entregar y con nota con penalización.</span>
        </Link>
        <EstadoTestBadge clave={`${m.codigo}:final`} />
      </div>
    </div>
    </EstadoTestsProvider>
  );
}
