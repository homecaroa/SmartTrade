import { notFound } from "next/navigation";
import { Quiz } from "@/components/practica/quiz";
import Link from "next/link";
import { buscarTest, ejerciciosDe, etiquetaTest, modulosDisponibles, preguntasDe, rasDe } from "@/lib/practica/catalog";
import { applyLinks } from "@/lib/progress/links";
import { TAM_TEMA } from "@/lib/practica/engine";

export const dynamicParams = false;
export const generateStaticParams = () => modulosDisponibles().flatMap((m) => m.unidades.flatMap((u) => u.tests.map((t) => ({ modulo: m.codigo, test: t.id }))));

export async function generateMetadata({ params }: { params: Promise<{ modulo: string; test: string }> }) {
  const { modulo, test } = await params;
  const hit = buscarTest(modulo, test);
  return { title: hit ? `${hit.test.titulo} · ${hit.modulo.nombre} · SmarTrade` : "Test · SmarTrade" };
}

export default async function TestPage({ params }: { params: Promise<{ modulo: string; test: string }> }) {
  const { modulo, test } = await params;
  const hit = buscarTest(modulo, test);
  if (!hit) notFound();
  const hayEjercicios = ejerciciosDe(hit.test) !== null;
  const aplicar = [...new Map(rasDe(modulo, preguntasDe(hit.test)).flatMap(applyLinks).map((x) => [x.href + x.label, x])).values()].slice(0, 4);
  return (
    <>
    {hayEjercicios && <p className="mb-3 text-sm"><Link href={`/practica/${modulo}/${test}/ejercicios`} className="font-semibold text-emerald-800 underline">Ejercicios de cálculo de este test</Link></p>}
    <Quiz clave={`${modulo}:${test}`} titulo={`${modulo} · ${etiquetaTest(hit.test)} ${hit.test.titulo}`} modo="estudio" preguntas={preguntasDe(hit.test)} rotar={TAM_TEMA}
      aplicar={aplicar} volver={{ href: `/practica/${modulo}`, texto: `Volver a ${modulo}` }} />
    </>
  );
}
