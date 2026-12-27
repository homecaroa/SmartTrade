import { notFound } from "next/navigation";
import { Quiz } from "@/components/practica/quiz";
import { etiquetaTest, modulo as buscarModulo, modulosDisponibles, preguntasDe, rasDe, TAM_UNIDAD } from "@/lib/practica/catalog";
import { applyLinks } from "@/lib/progress/links";

export const dynamicParams = false;
export const generateStaticParams = () => modulosDisponibles().flatMap((m) => m.unidades.filter((u) => u.tests.length).map((u) => ({ modulo: m.codigo, num: String(u.num) })));

/** Test de una unidad didáctica completa: muestra de sus apartados repartida por peso, corrección al entregar. */
export async function generateMetadata({ params }: { params: Promise<{ modulo: string; num: string }> }) {
  const p = await params;
  const m = buscarModulo(p.modulo);
  const u = m?.unidades.find((x) => String(x.num) === p.num);
  return { title: `${u?.titulo ?? "Unidad"} · ${m?.nombre ?? "Módulo"} · SmarTrade` };
}

export default async function UnidadPage({ params }: { params: Promise<{ modulo: string; num: string }> }) {
  const p = await params;
  const m = buscarModulo(p.modulo);
  const u = m?.unidades.find((x) => String(x.num) === p.num);
  if (!m || !u) notFound();
  const porApartado = u.tests.map(preguntasDe).filter((g) => g.length > 0);
  const grupos: Record<string, string> = {};
  for (const t of u.tests) for (const q of preguntasDe(t)) grupos[q.id] = `${etiquetaTest(t)} ${t.titulo}`;
  const aplicar = [...new Map(rasDe(m.codigo, porApartado.flat()).flatMap(applyLinks).map((x) => [x.href + x.label, x])).values()].slice(0, 4);
  return (
    <Quiz clave={`${m.codigo}:ud${u.num}`} titulo={`${m.codigo} · Test final ${m.monografico ? `del nivel ${u.num}` : `de la UD${u.num}`}. ${u.titulo}`} modo="examen" preguntas={[]} porUnidad={porApartado} tam={TAM_UNIDAD} grupos={grupos}
      aplicar={aplicar} volver={{ href: `/practica/${m.codigo}`, texto: `Volver a ${m.codigo}` }} />
  );
}
