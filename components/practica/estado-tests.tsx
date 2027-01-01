"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { leerHistorial, resumenPorModulo, resumenPorTest, type EstadoTest } from "@/lib/practica/progress";

/**
 * Marca de «hecho» y nota de cada test en la página del módulo (30/11/2026). El historial vive en este navegador: se lee
 * una vez al montar la página (el servidor no lo ve, así que antes de leerlo no se pinta nada) y lo comparten todas las
 * tarjetas a través del contexto.
 */
const Ctx = createContext<Record<string, EstadoTest>>({});

export function EstadoTestsProvider({ children }: { children: ReactNode }) {
  const [r, setR] = useState<Record<string, EstadoTest>>({});
  useEffect(() => { setR(resumenPorTest(leerHistorial())); }, []);
  return <Ctx.Provider value={r}>{children}</Ctx.Provider>;
}

const num = (x: number) => x.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Insignia de un test: nada si no se ha terminado nunca. */
export function EstadoTestBadge({ clave }: { clave: string }) {
  const e = useContext(Ctx)[clave];
  if (!e) return null;
  const aprobado = e.ultima >= 5;
  return (
    <span data-estado-test={clave} className={`mt-1 inline-flex flex-wrap items-center gap-x-2 rounded px-2 py-0.5 text-xs font-medium ${aprobado ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
      <span>✓ Hecho{e.veces > 1 ? ` ${e.veces} veces` : ""}</span>
      <span>Última nota: <b>{num(e.ultima)}</b></span>
      {e.veces > 1 && <span>Mejor: {num(e.mejor)}</span>}
    </span>
  );
}

/**
 * Resumen de una asignatura en la lista de módulos (01/01/2027): cuánto se ha practicado y con qué nota. Necesita el
 * EstadoTestsProvider por encima. Antes de leer el historial (primer render, en el servidor) no pinta nada, para no
 * enseñar un «Sin empezar» falso a quien sí tiene intentos.
 */
export function EstadoModuloResumen({ codigo, testIds }: { codigo: string; testIds: string[] }) {
  const porTest = useContext(Ctx);
  const [listo, setListo] = useState(false);
  useEffect(() => { setListo(true); }, []);
  if (!listo) return null;
  const e = resumenPorModulo(porTest, codigo, testIds);
  if (!e.intentos) return <p data-estado-modulo={codigo} className="mt-2 text-xs text-slate-500">Sin empezar</p>;
  const pct = e.total ? Math.round((e.hechos / e.total) * 100) : 0;
  const color = (n: number) => (n >= 5 ? "text-emerald-800" : "text-amber-800");
  return (
    <div data-estado-modulo={codigo} className="mt-2 space-y-1 text-xs text-slate-700">
      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${e.hechos} de ${e.total} tests hechos`}>
          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
        </div>
        <span className="shrink-0"><b>{e.hechos}</b> de {e.total} tests hechos</span>
      </div>
      <p className="flex flex-wrap gap-x-3">
        <span>{e.intentos} {e.intentos === 1 ? "intento" : "intentos"}</span>
        {e.media !== null && <span>Nota media: <b className={color(e.media)}>{num(e.media)}</b></span>}
        {e.examen && <span>Último examen: <b className={color(e.examen.nota)}>{num(e.examen.nota)}</b></span>}
      </p>
    </div>
  );
}
