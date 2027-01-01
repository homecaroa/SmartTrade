import Link from "next/link";
import { modulosDisponibles, totalPreguntas } from "@/lib/practica/catalog";
import type { ModuloCat } from "@/lib/practica/schema";
import { EstadoModuloResumen, EstadoTestsProvider } from "@/components/practica/estado-tests";

export const metadata = { title: "Tests de estudio · SmarTrade" };

/** Ids de los tests de tema del módulo: la base de «X de Y tests hechos» (sin los exámenes de unidad ni el final). */
const testIds = (m: ModuloCat) => m.unidades.flatMap((u) => u.tests.map((t) => t.id));

export default function PracticaIndex() {
  const modulos = modulosDisponibles().filter((m) => !m.monografico);
  const monograficos = modulosDisponibles().filter((m) => m.monografico);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Tests de estudio</h1>
      <p className="max-w-3xl text-sm text-slate-700">
        Preguntas tipo test para practicar los módulos de 1.º del CFGS de Comercio Internacional. Cada pregunta indica su criterio de evaluación,
        su fuente y <strong>cuánto se ha contrastado</strong>: «oficial» (texto oficial leído), «secundaria» o «general». No son preguntas de un
        examen real ni sustituyen al libro; si dudas de una respuesta, comprueba la fuente.
      </p>
      <p className="text-sm"><Link href="/progreso" className="font-semibold text-indigo-800 underline">Mi progreso y tests terminados</Link></p>
      <p className="max-w-3xl text-xs text-slate-600">
        En cada asignatura ves cuántos tests has hecho en este navegador y con qué nota. La nota media es la de tu último intento en cada test de
        tema, sin penalizar. Los exámenes (tests finales) van aparte porque descuentan los fallos.
      </p>
      <EstadoTestsProvider>
      <ul className="grid gap-3 sm:grid-cols-2">
        {modulos.map((m) => (
          <li key={m.codigo} className="rounded-xl bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <Link href={`/practica/${m.codigo}`} className="font-semibold text-indigo-800 underline">{m.codigo} · {m.nombre}</Link>
            <p className="text-sm text-slate-600">{m.unidades.length} unidades · {totalPreguntas(m)} preguntas</p>
            <EstadoModuloResumen codigo={m.codigo} testIds={testIds(m)} />
          </li>
        ))}
      </ul>
      {monograficos.map((m) => (
        <div key={m.codigo} className="rounded-lg border-2 border-amber-400 bg-amber-50 p-4">
          <Link href={`/practica/${m.codigo}`} className="font-semibold text-amber-900 underline">Monográfico · {m.nombre}</Link>
          <p className="text-sm text-slate-700">{m.unidades.length} niveles · {totalPreguntas(m)} preguntas · cuenta en el progreso de Transporte internacional (0622) y Gestión administrativa (0627)</p>
          <EstadoModuloResumen codigo={m.codigo} testIds={testIds(m)} />
        </div>
      ))}
      </EstadoTestsProvider>
    </div>
  );
}
