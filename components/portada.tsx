import Link from "next/link";
import { modulosDisponibles, totalPreguntas } from "@/lib/practica/catalog";
import { LEVELS } from "@/lib/sim/campaign/levels";

/**
 * Presentación de la portada (18/12/2026, a petición del dueño para la revisión del profesorado): titular, cifras y
 * las cuatro partes de SmarTrade. Las cifras se calculan del propio contenido (banco de tests, niveles jugables de la
 * Campaña y casos que recibe de la portada del Modo Aprendizaje); no hay ninguna escrita a mano que pueda quedarse
 * vieja. Vive fuera de components/learning porque presenta toda la herramienta, no solo los casos.
 */
export function Portada({ casos }: { casos: number }) {
  const modulos = modulosDisponibles();
  const asignaturas = modulos.filter((m) => !m.monografico).length;
  const preguntas = modulos.reduce((s, m) => s + totalPreguntas(m), 0);
  const cifras = [
    { valor: preguntas.toLocaleString("es-ES"), texto: "preguntas de test" },
    { valor: String(asignaturas), texto: "asignaturas del ciclo" },
    { valor: String(casos), texto: "casos prácticos" },
    { valor: String(LEVELS.length), texto: "niveles de campaña jugables" },
  ];
  const partes = [
    { href: "#casos", titulo: "Casos prácticos", texto: "Exporta, importa y negocia paso a paso: cada decisión tiene consecuencias y al final hay nota y resultado económico.", icono: ICONOS.maleta, color: "from-emerald-500 to-teal-600" },
    { href: "/simulador", titulo: "Business Simulator", texto: "Dirige una empresa de transporte y logística: acepta trabajos, cobra, paga y haz crecer el negocio nivel a nivel.", icono: ICONOS.camion, color: "from-indigo-500 to-violet-600" },
    { href: "/practica", titulo: "Tests de estudio", texto: "Preguntas por unidad y criterio de evaluación del currículo, con corrección explicada y la fuente de cada respuesta.", icono: ICONOS.test, color: "from-amber-500 to-orange-600" },
    { href: "/mercados", titulo: "Análisis de mercados", texto: "Estadísticas oficiales de comercio exterior para estudiar a qué países exportar un producto, sin puntuaciones ni promesas.", icono: ICONOS.grafico, color: "from-sky-500 to-cyan-600" },
  ];
  return (
    <section className="heroe relative overflow-hidden rounded-3xl px-5 py-8 text-white shadow-xl shadow-indigo-950/25 sm:px-10 sm:py-12 print:hidden" aria-labelledby="portada-titulo">
      <div className="relative max-w-3xl space-y-4">
        <p className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase ring-1 ring-white/25">CFGS Comercio Internacional</p>
        <h1 id="portada-titulo" className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">
          Aprende comercio internacional <span className="bg-linear-to-r from-amber-200 via-amber-300 to-pink-300 bg-clip-text text-transparent">tomando decisiones</span>
        </h1>
        <p className="max-w-2xl text-base text-indigo-100 sm:text-lg">Casos prácticos, un simulador de empresa, tests por asignatura y análisis de mercados con datos oficiales, en una sola herramienta pensada para el aula.</p>
      </div>

      <dl className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cifras.map((c) => (
          <div key={c.texto} className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/20 backdrop-blur-sm">
            <dt className="sr-only">{c.texto}</dt>
            <dd className="text-3xl font-extrabold tracking-tight">{c.valor}</dd>
            <dd className="text-sm text-indigo-100">{c.texto}</dd>
          </div>
        ))}
      </dl>

      <ul className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {partes.map((p) => (
          <li key={p.href}>
            <Link href={p.href} className="group flex h-full flex-col gap-3 rounded-2xl bg-white p-5 text-slate-800 shadow-lg shadow-indigo-950/20 transition hover:-translate-y-1 hover:shadow-xl">
              <span aria-hidden="true" className={`grid h-12 w-12 place-items-center rounded-xl bg-linear-to-br ${p.color} text-white shadow-md`}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{p.icono}</svg>
              </span>
              <span className="text-lg font-bold text-indigo-950">{p.titulo}</span>
              <span className="text-sm text-slate-600">{p.texto}</span>
              <span className="mt-auto text-sm font-semibold text-indigo-700 group-hover:underline">Entrar →</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ICONOS = {
  maleta: (<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" /></>),
  camion: (<><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>),
  test: (<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="m8.5 9 1.5 1.5L13 7.5M8.5 15l1.5 1.5 3-3M15 9.5h1M15 15.5h1" /></>),
  grafico: (<><path d="M4 20V4M4 20h16" /><path d="m7 15 4-4 3 3 5-6" /></>),
};
