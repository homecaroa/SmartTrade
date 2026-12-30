import type { Metadata } from "next";
import Link from "next/link";
import { ModeBadge } from "@/components/data-source-label";
import { NavPrincipal } from "@/components/nav-principal";
import { getConfig } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmarTrade · Simulador de comercio internacional",
  description: "Simulador educativo de comercio internacional para el Grado Superior, con análisis de mercados a partir de datos oficiales",
  // Al compartir el enlace (27/12/2026): la imagen es app/opengraph-image.tsx y el icono, app/icon.svg y
  // app/apple-icon.tsx. Sin título ni descripción aquí a propósito: si los hubiera, todas las páginas compartirían los
  // de la portada; sin ellos, quien lee el enlace usa el <title> y la descripción de cada página. La URL absoluta de la
  // imagen la pone Next en Vercel con el dominio de producción (VERCEL_PROJECT_PRODUCTION_URL): no se fija a mano.
  openGraph: { siteName: "SmarTrade", locale: "es_ES", type: "website" },
  twitter: { card: "summary_large_image" },
};

// Sin `dynamic = "force-dynamic"` desde el 30/12/2026. Estaba aquí, en la plantilla común, y volvía dinámicas las 30
// páginas: cada visita a un test, un caso o la portada se generaba de nuevo en el servidor, aunque su contenido solo
// cambia al desplegar. Ahora cada página decide: las de datos de mercados (/mercados, /comparar, /oportunidad/[id])
// declaran el suyo, porque consultan Eurostat y no pueden hacerlo durante el build. El aviso del modo de datos de la
// cabecera sale de SMARTRADE_DATA_MODE, que Vercel da también en el build: en las páginas ya generadas refleja el modo
// con que se desplegó. Cambiar esa variable exige volver a desplegar, igual que antes en Vercel.

export default function RootLayout({ children }: { children: React.ReactNode }) {
  let mode: "demo" | "comext" | "comtrade" = "demo";
  try { mode = getConfig().mode; } catch { /* la página mostrará el error de configuración */ }
  return (
    <html lang="es">
      <body>
        {/* Cabecera con degradado (18/12/2026): marca, secciones en píldoras y, aparte y más discretos, el
            aviso del modo de datos y las páginas de referencia del análisis. */}
        <header className="cabecera relative overflow-hidden text-white print:hidden">
          <div className="relative mx-auto max-w-6xl space-y-3 px-4 pt-4 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/" className="flex items-center gap-3">
                <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/30">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18M12 3c2.6 2.5 4 5.6 4 9s-1.4 6.5-4 9M12 3c-2.6 2.5-4 5.6-4 9s1.4 6.5 4 9" />
                  </svg>
                </span>
                <span className="leading-tight">
                  <span className="block text-2xl font-extrabold tracking-tight">Smar<span className="text-amber-300">Trade</span></span>
                  <span className="block text-sm text-indigo-100">Simulador de comercio internacional</span>
                </span>
              </Link>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-indigo-100">
                <ModeBadge mode={mode} />
                <Link href="/guia" className="underline decoration-white/40 underline-offset-4 hover:text-white">Guía del análisis</Link>
                <Link href="/metodologia" className="underline decoration-white/40 underline-offset-4 hover:text-white">Metodología y fuentes</Link>
              </div>
            </div>
            <NavPrincipal />
          </div>
        </header>
        <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">{children}</main>
        <footer className="pie mt-10 text-sm text-indigo-100 print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5">
            <span><strong className="text-white">SmarTrade</strong> · herramienta educativa para el CFGS de Comercio Internacional</span>
            <span>Los datos simulados van siempre etiquetados como tales · <Link href="/creditos" className="underline decoration-indigo-300 underline-offset-2 hover:text-white">Créditos y propiedad intelectual</Link></span>
          </div>
        </footer>
      </body>
    </html>
  );
}
