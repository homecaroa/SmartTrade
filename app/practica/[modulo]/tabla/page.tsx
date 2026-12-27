import Link from "next/link";
import { notFound } from "next/navigation";
import { modulo as buscarModulo, modulosDisponibles } from "@/lib/practica/catalog";
import { ETAPAS, TABLA_INCOTERMS, type FilaIncoterm, type Lado } from "@/lib/practica/incoterms";

export const dynamicParams = false;
// Solo el monográfico de Incoterms tiene tabla: /practica/0622/tabla no existe (404).
export const generateStaticParams = () => modulosDisponibles().filter((m) => m.monografico).map((m) => ({ modulo: m.codigo }));

const COLOR: Record<Lado, string> = { V: "bg-indigo-600", C: "bg-orange-400", X: "bg-[repeating-linear-gradient(45deg,#6366f1_0_4px,#fb923c_4px_8px)]" };
const TEXTO: Record<Lado, string> = { V: "Vendedor", C: "Comprador", X: "Según el contrato de transporte (si no lo incluye, el comprador)" };

function Celdas({ lados, fila, tipo }: { lados: Lado[]; fila: FilaIncoterm; tipo: string }) {
  return (
    <>
      {lados.map((l, i) => (
        <td key={i} className="p-0.5"><div className={`h-4 rounded-sm ${COLOR[l]}`} title={`${fila.regla} · ${tipo} · ${ETAPAS[i]}: ${TEXTO[l]}`} aria-label={`${ETAPAS[i]}: ${TEXTO[l]}`} /></td>
      ))}
    </>
  );
}

/**
 * Tabla de reparto de costes y riesgos (03/12/2026). Las celdas salen de lib/practica/incoterms.ts, donde está explicado
 * qué se leyó, qué es conocimiento general y en qué se aparta de la tabla de los apuntes del dueño.
 */
export const metadata = { title: "Tabla de reparto de costes y riesgos · Incoterms® 2020 · SmarTrade" };

export default async function TablaPage({ params }: { params: Promise<{ modulo: string }> }) {
  const m = buscarModulo((await params).modulo);
  if (!m?.monografico) notFound();
  const grupos = [
    { titulo: "Reglas para cualquier modo o modos de transporte", filas: TABLA_INCOTERMS.filter((f) => f.modo === "cualquier") },
    { titulo: "Reglas solo para transporte marítimo y por vías navegables interiores", filas: TABLA_INCOTERMS.filter((f) => f.modo === "maritimo") },
  ];
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Incoterms® 2020: quién paga y quién arriesga en cada etapa</h1>
        <p className="max-w-3xl text-sm text-slate-700">
          Cada regla tiene una fila de <strong>coste</strong> (quién paga esa etapa) y otra de <strong>riesgo</strong> (quién pierde si la mercancía se daña en ella).
          Fíjate en CPT, CIP, CFR y CIF: el vendedor paga más allá del punto en que el riesgo ya es del comprador.
        </p>
        <p className="flex flex-wrap gap-4 text-sm">
          <span className="flex items-center gap-1"><span className="inline-block h-3 w-6 rounded-sm bg-indigo-600" /> Vendedor</span>
          <span className="flex items-center gap-1"><span className="inline-block h-3 w-6 rounded-sm bg-orange-400" /> Comprador</span>
          <span className="flex items-center gap-1"><span className={`inline-block h-3 w-6 rounded-sm ${COLOR.X}`} /> Según el contrato de transporte</span>
          <span className="flex items-center gap-1"><span className="inline-block h-3 w-6 rounded-sm bg-emerald-500" /> Seguro que contrata el vendedor</span>
        </p>
      </header>
      {grupos.map((g) => (
        <section key={g.titulo} className="space-y-2">
          <h2 className="text-lg font-semibold">{g.titulo}</h2>
          <div className="overflow-x-auto rounded-lg bg-white p-3 shadow-sm">
            <table className="w-full min-w-[720px] table-fixed border-separate border-spacing-0 text-xs">
              <thead>
                <tr>
                  <th className="w-24" />
                  <th className="w-12" />
                  {ETAPAS.map((e) => <th key={e} className="px-0.5 pb-1 align-bottom font-medium text-slate-600">{e}</th>)}
                </tr>
              </thead>
              <tbody>
                {g.filas.map((f) => (
                  <FilasRegla key={f.regla} f={f} />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <section className="max-w-3xl space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
        <h2 className="font-semibold text-amber-900">Si la comparas con la tabla de tus apuntes</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>DAP, despacho de importación: lo hace y lo paga el comprador.</strong> Según la nota de la ICC sobre aranceles (2025), DDP es la única regla en que lo hace el vendedor. Si tus apuntes lo dan al vendedor en DAP, DAP y DDP quedan iguales, y eso es precisamente lo que las diferencia.</li>
          <li>Descarga a la llegada en CPT, CIP, CFR y CIF: la paga el comprador salvo que el contrato de transporte la incluya en el flete. Aquí sale rayada en vez de elegir un lado.</li>
          <li>Riesgo durante el despacho de importación en DAP y DPU: sigue siendo del vendedor, porque la entrega aún no se ha hecho; el comprador asume el coste y las consecuencias de los trámites.</li>
          <li>El seguro de CIF y CIP cubre el riesgo del comprador, así que empieza en la entrega, no en el transporte en origen.</li>
          <li>La tabla supone, como la de los apuntes, que en CPT y CIP el destino convenido es la terminal de llegada. Si se pacta un lugar más lejano, el vendedor paga también el transporte hasta allí.</li>
        </ul>
      </section>
      <p className="max-w-3xl text-xs text-slate-600">
        Fuentes: ICC, «Uso de las Reglas Incoterms® 2020 para la gestión del riesgo arancelario» (nota de orientación, abril de 2025) y página de Incoterms® 2020 en iccwbo.org, leídas el 03/12/2026.
        El resto es conocimiento general de las reglas: el texto oficial de la ICC es de pago y no se ha leído. Es un esquema de estudio, no el texto de las reglas.
      </p>
      <p className="text-sm"><Link href={`/practica/${m.codigo}`} className="underline">Volver al monográfico</Link></p>
    </div>
  );
}

function FilasRegla({ f }: { f: FilaIncoterm }) {
  return (
    <>
      <tr>
        <th rowSpan={f.seguro ? 3 : 2} className="border-t border-slate-200 pr-2 pt-1 text-left align-top">
          <span className="block text-sm font-bold">{f.regla}</span>
          <span className="block font-normal text-slate-600">{f.nombre}</span>
        </th>
        <td className="border-t border-slate-200 pt-1 text-slate-500">Coste</td>
        <Celdas lados={f.coste} fila={f} tipo="coste" />
      </tr>
      <tr><td className="text-slate-500">Riesgo</td><Celdas lados={f.riesgo} fila={f} tipo="riesgo" /></tr>
      {f.seguro && (
        <tr>
          <td className="text-slate-500">Seguro</td>
          {ETAPAS.map((e, i) => <td key={e} className="p-0.5">{f.seguro!.includes(i) && <div className="h-2 rounded-sm bg-emerald-500" title={`${f.regla} · seguro · ${e}`} />}</td>)}
        </tr>
      )}
      <tr><td colSpan={ETAPAS.length + 2} className="pb-2 text-slate-700">{f.nota}</td></tr>
    </>
  );
}
