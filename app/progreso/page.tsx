import { ProgressView } from "@/components/progress/progress-view";
import { modulosDisponibles, testsPorRA } from "@/lib/practica/catalog";

export const metadata = { title: "Mi progreso · SmarTrade" };

/**
 * Mi progreso (29/11/2026): una sola vista por resultado de aprendizaje oficial que junta los tests de estudio, la
 * Campaña del simulador y los casos prácticos. El progreso vive en este navegador; la página solo lo lee.
 */
export default function ProgresoPage() {
  // El monográfico de Incoterms no es una asignatura: sus preguntas se apuntan en los RA de 0622 y 0627 (ver raCode).
  const modulos = modulosDisponibles().filter((m) => !m.monografico).map((m) => ({ codigo: m.codigo, nombre: m.nombre, ras: Object.entries(m.resultados_aprendizaje ?? {}).map(([n, texto]) => ({ code: `${m.codigo}-RA${n}`, texto })) }));
  return <ProgressView modulos={modulos} raTests={testsPorRA()} />;
}
