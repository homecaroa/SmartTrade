/**
 * Integración de SmarTrade (29/11/2026, decisión del dueño: «total integración de los tests»). La llave común es el
 * resultado de aprendizaje (RA) oficial del RD 1574/2011, escrito como `0622-RA3`: cada pregunta de los tests lleva su
 * criterio (`RA3.b`), cada decisión del simulador lleva sus competencias (`0622-RA3`) y los casos prácticos tienen su
 * correspondencia documentada en docs/curriculo.md.
 *
 * Este módulo no lee ficheros ni el navegador: lo pueden usar el servidor, la Campaña y los tests.
 */

/**
 * «RA3.b» de un módulo → «0622-RA3». Devuelve null si el criterio no tiene forma de RA. Un criterio con su asignatura
 * delante («0627-RA5.a», el de las preguntas del monográfico de Incoterms, 03/12/2026) manda sobre el módulo que lo
 * contiene: esa pregunta cuenta en el RA de la asignatura que nombra, no en el monográfico, que no tiene RA.
 */
export function raCode(modulo: string, criterio: string): string | null {
  const m = /^(?:([A-Z0-9]+)-)?RA(\d+)/.exec(criterio.trim());
  return m ? `${m[1] ?? modulo}-RA${m[2]}` : null;
}

/** Módulo de un código de RA («0622-RA3» → «0622»; «COM001-RA1» → «COM001»: hay módulos de código no numérico). */
export const raModule = (code: string) => code.split("-")[0];

export interface Link { href: string; label: string }

/**
 * Niveles de la Campaña que califican decisiones de cada RA. Sacado del código de cada nivel
 * (lib/sim/campaign/levels/l*.ts) el 29/11/2026; una prueba (tests/progress.test.ts) comprueba que la tabla coincide con
 * las competencias que de verdad califica cada nivel, para que no se quede vieja.
 */
export const CAMPAIGN_LEVELS_BY_RA: Record<string, number[]> = {
  "0622-RA2": [1, 2, 5, 7, 8],
  "0622-RA3": [1, 6],
  "0622-RA4": [6],
  "0622-RA6": [6],
  "0623-RA1": [7],
  "0623-RA2": [9],
  "0623-RA3": [2, 3, 9],
  "0623-RA4": [2, 8],
  "0623-RA5": [3],
  "0623-RA6": [2, 8],
  "0623-RA7": [1, 2, 4, 5, 6, 9],
  "0625-RA2": [4, 7],
  "0625-RA3": [2, 3],
};

/**
 * Casos prácticos que trabajan cada RA «con decisiones y consecuencias» según la tabla de cobertura de
 * docs/curriculo.md (valoración propia documentada allí, no de un profesor). Solo se enlaza lo marcado como «Sí».
 */
const EXPORT_CASE = { href: "/aprendizaje/exportacion/aceite-alemania", label: "Caso: aceite de Jaén a Múnich" };
const SEA_CASE = { href: "/aprendizaje/exportacion/vino-japon", label: "Caso: vino de Logroño a Yokohama" };
const DG_CASE = { href: "/aprendizaje/exportacion/perfumes-dubai", label: "Caso: perfumes a Dubái (mercancía peligrosa)" };
const IMPORT_CASE = { href: "/aprendizaje/importacion/bicicletas-valencia", label: "Caso: bicicletas de Asia para Valencia" };
export const CASES_BY_RA: Record<string, Link[]> = {
  "0622-RA1": [EXPORT_CASE],
  "0622-RA2": [EXPORT_CASE],
  "0622-RA4": [DG_CASE],
  "0622-RA5": [SEA_CASE],
  "0622-RA6": [EXPORT_CASE],
  "0622-RA7": [SEA_CASE],
  "0627-RA3": [IMPORT_CASE],
};

/** Dónde aplicar un RA: niveles de la Campaña y casos prácticos. */
export function applyLinks(code: string): Link[] {
  const lv = CAMPAIGN_LEVELS_BY_RA[code] ?? [];
  return [...(lv.length ? [{ href: "/simulador/campana", label: `Campaña: nivel${lv.length > 1 ? "es" : ""} ${lv.join(", ")}` }] : []), ...(CASES_BY_RA[code] ?? [])];
}

/** Tests que más preguntas tienen de cada RA (lo calcula el servidor a partir del banco). */
export type RaTests = Record<string, { href: string; label: string; n: number }[]>;
