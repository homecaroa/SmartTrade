"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Navegación principal de la cabecera (18/12/2026). Es de cliente solo para marcar la sección activa con
 * usePathname; los enlaces son los mismos que había antes en el layout. «Análisis de mercados» queda activo
 * también en sus pantallas de detalle (/oportunidad, /comparar, /compradores).
 */
const ENLACES: { href: string; texto: string; activoEn: string[] }[] = [
  { href: "/", texto: "Casos prácticos", activoEn: ["/aprendizaje"] },
  { href: "/simulador", texto: "Business Simulator", activoEn: [] },
  { href: "/practica", texto: "Tests de estudio", activoEn: [] },
  { href: "/progreso", texto: "Mi progreso", activoEn: [] },
  { href: "/logistica", texto: "Transporte e Incoterms®", activoEn: [] },
  { href: "/mercados", texto: "Análisis de mercados", activoEn: ["/oportunidad", "/comparar", "/compradores"] },
];

function activo(ruta: string, e: (typeof ENLACES)[number]) {
  if (e.href === "/") return ruta === "/" || e.activoEn.some((p) => ruta.startsWith(p));
  return [e.href, ...e.activoEn].some((p) => ruta === p || ruta.startsWith(p + "/"));
}

export function NavPrincipal() {
  const ruta = usePathname() ?? "/";
  const nav = useRef<HTMLElement>(null);
  // En el móvil la fila se desplaza en horizontal: se lleva la píldora activa a la vista. Se mueve solo el
  // scrollLeft de la fila (scrollIntoView podría mover también la página en vertical).
  useEffect(() => {
    const n = nav.current;
    const a = n?.querySelector<HTMLElement>('[aria-current="page"]');
    if (n && a && n.scrollWidth > n.clientWidth) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.offsetWidth) / 2;
  }, [ruta]);
  return (
    <nav ref={nav} aria-label="Secciones" className="nav-pildoras -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
      {ENLACES.map((e) => {
        const on = activo(ruta, e);
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={on ? "page" : undefined}
            className={`shrink-0 rounded-full px-3.5 py-1.5 font-semibold whitespace-nowrap transition ${
              on
                ? "bg-white text-indigo-900 shadow-md shadow-indigo-950/30"
                : "bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20"
            }`}
          >
            {e.texto}
          </Link>
        );
      })}
    </nav>
  );
}
