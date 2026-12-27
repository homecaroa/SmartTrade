import { ImageResponse } from "next/og";
import { modulosDisponibles, totalPreguntas } from "@/lib/practica/catalog";
import { LEVELS } from "@/lib/sim/campaign/levels";

/**
 * Imagen que se ve al compartir el enlace (WhatsApp, correo, redes), 27/12/2026. Antes no había ninguna y el enlace
 * salía como un texto pelado. Se genera en el build y sirve para todas las páginas: ninguna define la suya.
 *
 * Las cifras se calculan del contenido, igual que en la portada (components/portada.tsx), para que no se queden
 * viejas al ampliar el banco. Fuente: la que trae next/og (Geist); no se descarga nada.
 */
export const alt = "SmarTrade: aprende comercio internacional tomando decisiones";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const modulos = modulosDisponibles();
  const cifras = [
    { valor: modulos.reduce((s, m) => s + totalPreguntas(m), 0).toLocaleString("es-ES"), texto: "preguntas de test" },
    { valor: String(modulos.filter((m) => !m.monografico).length), texto: "asignaturas" },
    { valor: String(LEVELS.length), texto: "niveles de campaña" },
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
        padding: "64px 72px", color: "#fff",
        background: "linear-gradient(125deg, #1e1b4b 0%, #4338ca 52%, #0f766e 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg width="76" height="76" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="14" fill="rgba(255,255,255,0.16)" />
            <g fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round">
              <circle cx="32" cy="32" r="19" />
              <path d="M13 32h38M32 13c5.5 5.3 8.5 11.9 8.5 19S37.5 45.7 32 51M32 13c-5.5 5.3-8.5 11.9-8.5 19S26.5 45.7 32 51" />
            </g>
            <circle cx="50" cy="14" r="5" fill="#fbbf24" />
          </svg>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>
            <span>Smar</span><span style={{ color: "#fcd34d" }}>Trade</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 68, fontWeight: 800, lineHeight: 1.08 }}>
            <span>Aprende comercio internacional</span>
            <span style={{ color: "#fcd34d" }}>tomando decisiones</span>
          </div>
          <div style={{ fontSize: 30, color: "rgba(255,255,255,0.85)" }}>
            Casos prácticos, simulador de empresa y tests para el Grado Superior de Comercio Internacional
          </div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {cifras.map((c) => (
            <div key={c.texto} style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "14px 24px", borderRadius: 18,
              background: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.3)" }}>
              <span style={{ fontSize: 40, fontWeight: 800 }}>{c.valor}</span>
              <span style={{ fontSize: 24, color: "rgba(255,255,255,0.85)" }}>{c.texto}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
