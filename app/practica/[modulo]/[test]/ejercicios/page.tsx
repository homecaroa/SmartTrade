import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarTest, ejerciciosDe, etiquetaTest, modulosDisponibles } from "@/lib/practica/catalog";
import { VERIFICACION_TEXTO } from "@/lib/practica/schema";

export const dynamicParams = false;
export const generateStaticParams = () => modulosDisponibles().flatMap((m) => m.unidades.flatMap((u) => u.tests.filter((t) => ejerciciosDe(t)).map((t) => ({ modulo: m.codigo, test: t.id }))));

const num = (n: number) => n.toLocaleString("es-ES");

/** Ejercicios de cálculo: enunciado, datos y cada parte con su solución plegada. Empresas y cifras son inventadas (lo dice `nota`). */
export async function generateMetadata({ params }: { params: Promise<{ modulo: string; test: string }> }) {
  const { modulo, test } = await params;
  const hit = buscarTest(modulo, test);
  return { title: `Ejercicios · ${hit?.test.titulo ?? "Test"} · SmarTrade` };
}

export default async function EjerciciosPage({ params }: { params: Promise<{ modulo: string; test: string }> }) {
  const { modulo, test } = await params;
  const hit = buscarTest(modulo, test);
  const ej = hit && ejerciciosDe(hit.test);
  if (!hit || !ej) notFound();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{modulo} · Test {etiquetaTest(hit.test)}: ejercicios de cálculo</h1>
      <p className="text-sm text-slate-700">{ej.nota}</p>
      {ej.ejercicios.map((e) => (
        <article key={e.id} className="space-y-2 rounded border bg-white p-4">
          <h2 className="font-semibold">{e.titulo} <span className="text-sm font-normal text-slate-600">({num(e.puntos)} puntos)</span></h2>
          <p className="text-xs text-slate-600">{e.criterios.join(" · ")} · <span className="rounded bg-slate-200 px-1.5 py-0.5 font-semibold">{e.verificacion}</span> {VERIFICACION_TEXTO[e.verificacion]}</p>
          <p className="text-sm">{e.enunciado}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">{e.datos.map((d) => <li key={d}>{d}</li>)}</ul>
          {e.partes.map((p) => (
            <details key={p.id} className="rounded border p-2 text-sm">
              <summary className="cursor-pointer font-medium">{p.id}) {p.texto} <span className="text-slate-600">({num(p.puntos)} p.)</span></summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5">{p.solucion.map((s) => <li key={s}>{s}</li>)}</ol>
            </details>
          ))}
          <p className="text-sm font-semibold">Resultado final: {e.resultado_final}</p>
          <p className="text-xs text-slate-600">Fuente: {e.fuente}</p>
        </article>
      ))}
      <Link href={`/practica/${modulo}`} className="inline-block rounded border px-3 py-1 text-sm">Volver a {modulo}</Link>
    </div>
  );
}
