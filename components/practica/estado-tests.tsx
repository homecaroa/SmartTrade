"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { leerHistorial, resumenPorTest, type EstadoTest } from "@/lib/practica/progress";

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
