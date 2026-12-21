import { describe, expect, it } from "vitest";
import { modulo, preguntasDe } from "@/lib/practica/catalog";
import { ETAPAS, REGLAS, TABLA_INCOTERMS, filaDe } from "@/lib/practica/incoterms";
import { raCode } from "@/lib/progress/links";
import { INCOTERMS } from "@/lib/logistics/incoterms";

/**
 * Monográfico de Incoterms (03/12/2026). La tabla de reparto se contrasta con lo LEÍDO de la ICC, no con la tabla de los
 * apuntes del dueño, que tenía la importación de DAP a cargo del vendedor (ver lib/practica/incoterms.ts).
 */
const EXPORTACION = ETAPAS.indexOf("Despacho de exportación");
const IMPORTACION = ETAPAS.indexOf("Despacho de importación");
const DESCARGA = ETAPAS.indexOf("Descarga en destino");

describe("tabla de reparto de Incoterms 2020", () => {
  it("tiene las once reglas, cada una con una celda de coste y otra de riesgo por etapa", () => {
    expect(TABLA_INCOTERMS.map((f) => f.regla)).toEqual([...REGLAS]);
    for (const f of TABLA_INCOTERMS) { expect(f.coste).toHaveLength(ETAPAS.length); expect(f.riesgo).toHaveLength(ETAPAS.length); }
  });

  // Nota de orientación de la ICC sobre riesgo arancelario (abril de 2025), apartado 3: tabla de despachos por regla.
  it("despacho de exportación: el comprador solo en EXW (ICC, nota de 2025)", () => {
    for (const r of REGLAS) expect(filaDe(r).coste[EXPORTACION], r).toBe(r === "EXW" ? "C" : "V");
  });
  it("despacho de importación y aranceles: el vendedor solo en DDP; en DAP, el comprador (ICC, nota de 2025)", () => {
    for (const r of REGLAS) expect(filaDe(r).coste[IMPORTACION], r).toBe(r === "DDP" ? "V" : "C");
  });

  // Página de Incoterms 2020 de la ICC: «under DAP the seller does not unload the goods, under DPU, the seller does».
  it("descarga en destino: el vendedor solo en DPU", () => {
    for (const r of REGLAS) expect(filaDe(r).coste[DESCARGA], r).toBe(r === "DPU" ? "V" : "C");
  });

  it("seguro a cargo del vendedor solo en CIF y CIP; cuatro reglas marítimas", () => {
    expect(TABLA_INCOTERMS.filter((f) => f.seguro).map((f) => f.regla)).toEqual(["CIP", "CIF"]);
    expect(TABLA_INCOTERMS.filter((f) => f.modo === "maritimo").map((f) => f.regla)).toEqual(["FAS", "FOB", "CFR", "CIF"]);
  });

  it("en las reglas C el vendedor paga el flete aunque el riesgo del flete ya es del comprador; en las D, no se separan", () => {
    const flete = ETAPAS.indexOf("Transporte principal (flete)");
    for (const r of ["CPT", "CIP", "CFR", "CIF"] as const) expect([filaDe(r).coste[flete], filaDe(r).riesgo[flete]], r).toEqual(["V", "C"]);
    for (const r of ["DAP", "DPU", "DDP"] as const) expect([filaDe(r).coste[flete], filaDe(r).riesgo[flete]], r).toEqual(["V", "V"]);
  });

  it("el seguro de CIF y CIP cubre el riesgo del comprador: empieza donde el riesgo ya es suyo", () => {
    for (const f of TABLA_INCOTERMS.filter((x) => x.seguro)) for (const i of f.seguro!) expect(f.riesgo[i], `${f.regla} ${ETAPAS[i]}`).toBe("C");
  });
});

// La guía de /logistica (lib/logistics/incoterms.ts, que usan también los casos prácticos) tiene su propia tabla, de texto.
// Son dos fuentes del mismo hecho: si una se corrige y la otra no, el alumno lee dos respuestas distintas.
describe("la tabla del monográfico coincide con la guía de /logistica", () => {
  const lado = (p: string) => (p === "vendedor" ? "V" : "C");
  const flete = ETAPAS.indexOf("Transporte principal (flete)");
  it.each(INCOTERMS.map((i) => [i.code, i] as const))("%s: despachos, flete, seguro y modo", (code, i) => {
    const f = filaDe(code as (typeof REGLAS)[number]);
    expect(f.coste[EXPORTACION]).toBe(lado(i.exportClearance));
    expect(f.coste[IMPORTACION]).toBe(lado(i.importClearance));
    expect(f.coste[flete]).toBe(lado(i.carriage));
    expect(f.seguro !== null).toBe(i.insurance !== "no obligatorio");
    expect(f.modo === "maritimo").toBe(i.modes === "solo marítimo y fluvial");
  });
});

describe("monográfico INCOTERMS en el banco", () => {
  const m = modulo("INCOTERMS")!;
  const qs = m.unidades.flatMap((u) => u.tests.flatMap(preguntasDe));

  it("nivel 3 (04/12/2026): tres tests de comparar reglas y trampas", () => {
    const u = m.unidades[2];
    expect(u.titulo).toBe("Comparar reglas y evitar trampas");
    expect(u.tests.map((t) => t.id)).toEqual(["3.1", "3.2", "3.3"]);
    expect(u.tests.flatMap(preguntasDe)).toHaveLength(60);
  });

  it("nivel 4 (12/12/2026): tres tests de casos prácticos", () => {
    const u = m.unidades[3];
    expect(u.titulo).toBe("Casos prácticos");
    expect(u.tests.map((t) => t.id)).toEqual(["4.1", "4.2", "4.3"]);
    expect(u.tests.flatMap(preguntasDe)).toHaveLength(60);
  });

  // Nivel 5 (21/12/2026, a petición del dueño): muchos más supuestos para elegir la regla idónea.
  it("nivel 5: seis tests de supuestos, 120 preguntas", () => {
    const u = m.unidades[4];
    expect(u.titulo).toBe("Elige el Incoterm idóneo: supuestos reales");
    expect(u.tests.map((t) => t.id)).toEqual(["5.1", "5.2", "5.3", "5.4", "5.5", "5.6"]);
    expect(u.tests.flatMap(preguntasDe)).toHaveLength(120);
  });
  // Cuando la correcta empieza por una regla («FCA Terminal…»), la explicación tiene que nombrar esa regla. Caza una
  // respuesta marcada en la opción equivocada, que la validación de forma no ve.
  // La explicación abre con la regla correcta. Comprobar solo que «aparece»
  // no bastaba: muchas explicaciones nombran también la regla descartada, y
  // cambiar la respuesta a esa opción seguía en verde (mutación del 21/12/2026).
  it("nivel 5: la primera regla que nombra la explicación es la de la opción correcta", () => {
    const qs5 = m.unidades[4].tests.flatMap(preguntasDe);
    const patron = new RegExp(`\\b(${REGLAS.join("|")})\\b`);
    const conRegla = qs5.filter((q) => (REGLAS as readonly string[]).includes(q.opciones[q.respuesta].slice(0, 3)));
    expect(conRegla.length).toBeGreaterThan(100);
    for (const q of conRegla) expect(q.explicacion.match(patron)?.[1], q.id).toBe(q.opciones[q.respuesta].slice(0, 3));
  });

  it("es un monográfico sin RA propios, con un test por cada regla", () => {
    expect(m.monografico).toBe(true);
    expect(Object.keys(m.resultados_aprendizaje ?? {})).toEqual([]);
    const reglas = m.unidades[1].tests.map((t) => t.titulo.split(" ")[0]);
    expect(reglas).toEqual([...REGLAS]);
  });

  // El hueco que esto cierra: con el criterio sin asignatura («RA3.a»), raCode lo apuntaría en «INCOTERMS-RA3», un RA que
  // no existe en «Mi progreso», y el acierto no contaría en ninguna asignatura.
  it("cada pregunta cuenta en un RA oficial de 0622 o 0627, no en el monográfico", () => {
    expect(qs.length).toBeGreaterThan(100);
    const ras = new Set(qs.map((q) => raCode(q.id.split("-")[0], q.criterio)));
    for (const ra of ras) expect(ra).toMatch(/^(0622|0627)-RA\d+$/);
    expect([...ras].sort()).toEqual(["0622-RA3", "0622-RA7", "0627-RA4", "0627-RA5"]);
  });
});
