import { ImageResponse } from "next/og";

/**
 * Icono para la pantalla de inicio de iPhone/iPad (27/12/2026). Safari no usa el icon.svg: pide un PNG, que se genera
 * aquí en el build con el mismo dibujo (globo blanco y punto ámbar sobre el degradado de la cabecera). iOS redondea
 * las esquinas por su cuenta, así que el fondo va a sangre.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(135deg, #1e1b4b 0%, #4338ca 50%, #0f766e 100%)" }}>
        <svg width="132" height="132" viewBox="0 0 64 64">
          <g fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round">
            <circle cx="32" cy="32" r="19" />
            <path d="M13 32h38M32 13c5.5 5.3 8.5 11.9 8.5 19S37.5 45.7 32 51M32 13c-5.5 5.3-8.5 11.9-8.5 19S26.5 45.7 32 51" />
          </g>
          <circle cx="50" cy="14" r="5" fill="#fbbf24" />
        </svg>
      </div>
    ),
    size,
  );
}
