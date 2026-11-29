/**
 * Fecha de los registros de progreso (29/11/2026). Está aquí, fuera de lib/practica y components/practica, a propósito:
 * tests/practica.test.ts prohíbe la hora en los tests de estudio para que el azar salga SIEMPRE de una semilla. Una
 * fecha para el historial no interviene en ningún sorteo, pero se aísla para que esa regla siga siendo estricta.
 */
export const nowISO = (): string => new Date().toISOString();

/** «29/11/2026, 15:42» a partir de una fecha ISO guardada. */
export const shortDate = (iso: string): string => new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
