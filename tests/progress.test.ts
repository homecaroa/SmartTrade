import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { etiquetaTest, modulosDisponibles, preguntasDe, preguntasDeUnidad, rasDe, TAM_UNIDAD, testsPorRA } from "@/lib/practica/catalog";
import { muestraFinal, rng } from "@/lib/practica/engine";
import { anotarIntento, HISTORIAL_KEY, HISTORIAL_MAX, leerHistorial, leerRespuestas, porRA, registrar, resumenPorModulo, resumenPorTest, type Intento, type Respuestas } from "@/lib/practica/progress";
import { applyLinks, CAMPAIGN_LEVELS_BY_RA, CASES_BY_RA, raCode, raModule } from "@/lib/progress/links";
import { exportScenario } from "@/lib/learning/export/scenarios";
import { COMPETENCE_LABELS } from "@/lib/sim/competences";

/**
 * Integración de tests, Campaña y casos (29/11/2026, prioridad 1 del dueño). La llave común es el RA oficial; estas
 * pruebas vigilan que los enlaces apunten a algo que existe y que las tablas no se queden viejas.
 */
describe("integración por resultado de aprendizaje", () => {
  it("el criterio de cada pregunta se traduce al código de RA que usa el simulador", () => {
    expect(raCode("0622", "RA3.b")).toBe("0622-RA3");
    expect(raCode("0625", " RA6.a")).toBe("0625-RA6");
    expect(raCode("0622", "sin criterio")).toBeNull();
    // Criterio con su asignatura delante (monográfico de Incoterms, 03/12/2026): manda la asignatura que nombra.
    expect(raCode("INCOTERMS", "0627-RA5.a")).toBe("0627-RA5");
    expect(raCode("INCOTERMS", "0622-RA3.a")).toBe("0622-RA3");
    let total = 0, conRA = 0;
    for (const m of modulosDisponibles()) for (const u of m.unidades) for (const t of u.tests) for (const q of preguntasDe(t)) {
      total++;
      const c = raCode(m.codigo, q.criterio);
      if (c) { conRA++; expect(modulosDisponibles().find((x) => x.codigo === raModule(c))?.resultados_aprendizaje?.[c.split("RA")[1]], q.id).toBeDefined(); }
    }
    // Todas las preguntas del banco llevan un criterio con RA existente en su asignatura (la suya o, en un monográfico, la que nombra).
    expect(conRA).toBe(total);
  });
  it("la tabla RA → niveles de la Campaña coincide con lo que califica el código de cada nivel", () => {
    const fromCode: Record<string, number[]> = {};
    for (let n = 1; n <= 9; n++) {
      const src = readFileSync(`lib/sim/campaign/levels/l${n}.ts`, "utf8");
      for (const code of new Set(src.match(/"06\d\d-RA\d"/g)?.map((x) => x.slice(1, -1)) ?? [])) (fromCode[code] ??= []).push(n);
    }
    expect(CAMPAIGN_LEVELS_BY_RA).toEqual(fromCode);
  });
  it("los casos enlazados existen y cada RA enlazado tiene nombre", () => {
    for (const [ra, links] of Object.entries(CASES_BY_RA)) {
      expect(COMPETENCE_LABELS[ra] ?? ra).toBeTruthy();
      for (const l of links) {
        const [, , kind, id] = l.href.split("/");
        if (kind === "exportacion") expect(exportScenario(id)).not.toBeNull();
        else expect(readFileSync("lib/learning/import/scenarios/index.ts", "utf8")).toMatch(/bicicletas/);
      }
    }
    expect(applyLinks("0622-RA2").map((x) => x.label)).toEqual(expect.arrayContaining([expect.stringMatching(/Campaña: niveles 1, 2, 5, 7, 8/)]));
    expect(applyLinks("0627-RA1")).toEqual([]);
  });
  it("cada RA con preguntas tiene tests para practicarlo, ordenados de más a menos preguntas", () => {
    const map = testsPorRA();
    for (const m of modulosDisponibles()) for (const u of m.unidades) for (const t of u.tests) for (const q of preguntasDe(t)) {
      const ra = raCode(m.codigo, q.criterio)!;
      expect(map[ra]?.length).toBeGreaterThan(0);
    }
    for (const xs of Object.values(map)) { expect(xs.length).toBeLessThanOrEqual(3); for (let i = 1; i < xs.length; i++) expect(xs[i - 1].n).toBeGreaterThanOrEqual(xs[i].n); for (const x of xs) expect(x.href).toMatch(/^\/practica\/[A-Z0-9]+\/[\w.]+$/); }
    // Las competencias de la Campaña de los tres módulos que se cursan tienen test.
    for (const code of Object.keys(CAMPAIGN_LEVELS_BY_RA)) expect(map[code]?.length).toBeGreaterThan(0);
  });
  it("progreso por RA: cuenta la última respuesta de cada pregunta", () => {
    const r: Respuestas = { a: [1, "0622-RA1"], b: [0, "0622-RA1"], c: [1, "0625-RA2"] };
    expect(porRA(r)).toEqual({ "0622-RA1": { ok: 1, n: 2 }, "0625-RA2": { ok: 1, n: 1 } });
    expect(porRA({})).toEqual({});
  });
});

describe("estructura: primero por unidad didáctica y después el final", () => {
  it("cada unidad con tests tiene su test completo, con una muestra de todos sus apartados", () => {
    for (const m of modulosDisponibles()) for (const u of m.unidades) {
      const qs = preguntasDeUnidad(m, u.num);
      if (!qs.length) continue;
      const porApartado = u.tests.map(preguntasDe).filter((g) => g.length);
      const muestra = muestraFinal(porApartado, rng(1), TAM_UNIDAD);
      expect(muestra.length).toBe(Math.min(TAM_UNIDAD, qs.length));
      // Ningún apartado se queda fuera si hay sitio para todos.
      if (porApartado.length <= TAM_UNIDAD) for (const g of porApartado) expect(muestra.some((q) => g.includes(q))).toBe(true);
      expect(rasDe(m.codigo, qs).length).toBeGreaterThan(0);
    }
  });
});

describe("historial de tests terminados", () => {
  it("guarda cada intento terminado en orden, como mucho los últimos 500, y descarta lo mal formado", () => {
    const mem = new Map<string, string>();
    const g = globalThis as unknown as { window?: unknown };
    const before = g.window;
    g.window = { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } };
    try {
      const it = (n: number): Intento => ({ clave: "0622:1.1", titulo: "0622 · 1.1", href: "/practica/0622/1.1", modo: "examen", aciertos: n, fallos: 0, blancos: 0, total: 10, nota: n, fecha: `2026-11-29T10:00:${String(n % 60).padStart(2, "0")}Z` });
      expect(leerHistorial()).toEqual([]);
      anotarIntento(it(1)); anotarIntento(it(2));
      expect(leerHistorial().map((x) => x.aciertos)).toEqual([1, 2]);
      for (let i = 0; i < HISTORIAL_MAX + 5; i++) anotarIntento(it(3));
      expect(leerHistorial()).toHaveLength(HISTORIAL_MAX);
      mem.set(HISTORIAL_KEY, JSON.stringify([{ clave: 1 }]));
      expect(leerHistorial()).toEqual([]);
    } finally { g.window = before; }
  });
});

describe("tests hechos en la página del módulo (30/11/2026)", () => {
  const it0 = (clave: string, nota: number, fecha: string): Intento => ({ clave, titulo: clave, href: "/", modo: "examen", aciertos: 0, fallos: 0, blancos: 0, total: 10, nota, fecha });
  it("resume por test: veces, última nota (la más reciente) y mejor nota", () => {
    const r = resumenPorTest([it0("0622:1.1", 6, "a"), it0("0622:ud1", 4, "b"), it0("0622:1.1", 8.5, "c"), it0("0622:1.1", 7, "d")]);
    expect(r["0622:1.1"]).toEqual({ veces: 3, ultima: 7, mejor: 8.5, fecha: "d" });
    expect(r["0622:ud1"]).toEqual({ veces: 1, ultima: 4, mejor: 4, fecha: "b" });
    expect(resumenPorTest([])).toEqual({});
  });
  it("las insignias usan las mismas claves con que cada test guarda su intento", () => {
    // Si no coinciden, la marca no aparece nunca y ningún render lo delata (el historial solo existe en el navegador).
    const pagina = readFileSync("app/practica/[modulo]/page.tsx", "utf8");
    const pares: [string, string][] = [
      ["app/practica/[modulo]/[test]/page.tsx", "${modulo}:${test}"],
      ["app/practica/[modulo]/ud/[num]/page.tsx", "${m.codigo}:ud${u.num}"],
      ["app/practica/[modulo]/final/page.tsx", "${m.codigo}:final"],
    ];
    for (const [f, clave] of pares) expect(readFileSync(f, "utf8")).toContain(`clave={\`${clave}\`}`);
    for (const c of ["${m.codigo}:${t.id}", "${m.codigo}:ud${u.num}", "${m.codigo}:final"]) expect(pagina).toContain(`<EstadoTestBadge clave={\`${c}\`} />`);
    // Y la página de un apartado usa como «test» el id del apartado (el mismo t.id que la insignia).
    expect(readFileSync("app/practica/[modulo]/[test]/page.tsx", "utf8")).toMatch(/generateStaticParams[\s\S]*test: t\.id/);
  });
});

describe("los tests siguen la numeración del libro (01/12/2026)", () => {
  it("la etiqueta muestra los apartados del libro sin cambiar el id del test", () => {
    expect(etiquetaTest({ id: "1.3", apartados: ["1.6", "1.7"] })).toBe("1.6–1.7");
    expect(etiquetaTest({ id: "1.2", apartados: ["1.5"] })).toBe("1.5");
    expect(etiquetaTest({ id: "1.2a", apartados: ["1.2"] })).toBe("1.2a");
    expect(etiquetaTest({ id: "5.1", apartados: ["5.1", "5.2", "5.3", "5.8", "5.9"] })).toBe("5.1, 5.2, 5.3, 5.8, 5.9");
  });
  it("en Gestión económica cada unidad sigue el índice del libro y sus tests van en el orden del libro", () => {
    type U = { num: number; pagina: number | null; apartados: { id: string }[]; tests: { id: string; apartados: string[] }[] };
    const cat = JSON.parse(readFileSync("data/practica/modulos.json", "utf8")) as { modulos: { codigo: string; unidades: U[] }[] };
    const m = cat.modulos.find((x) => x.codigo === "0623")!;
    expect(m.unidades.map((u) => u.apartados.length)).toEqual([7, 9, 8, 8, 9, 14, 8]);
    for (const u of m.unidades) {
      expect(u.pagina).not.toBeNull();
      const orden = u.apartados.map((a) => a.id);
      const primeros = u.tests.map((t) => orden.indexOf(t.apartados[0]));
      expect(primeros).toEqual([...primeros].sort((a, b) => a - b));
    }
    // Los ids de siempre siguen existiendo: el historial guardado en el navegador no se pierde.
    expect(m.unidades.flatMap((u) => u.tests.map((t) => t.id)).sort()).toEqual(["1.1","1.2","1.3","2.1","2.2","2.3","2.4","2.5","3.1","3.2","3.3","3.4","3.5","4.1","4.2","4.3","5.1","5.2","5.3","6.1","6.2","6.3","6.4","6.5","7.1","7.2","7.3"]);
  });
  it("en Gestión administrativa del comercio internacional los tests también van en el orden del libro", () => {
    type U = { pagina: number | null; apartados: { id: string }[]; tests: { apartados: string[] }[] };
    const cat = JSON.parse(readFileSync("data/practica/modulos.json", "utf8")) as { modulos: { codigo: string; unidades: U[] }[] };
    const m = cat.modulos.find((x) => x.codigo === "0627")!;
    expect(m.unidades.map((u) => u.pagina)).toEqual([7, 70, 100, 133, 188]);
    for (const u of m.unidades) {
      const orden = u.apartados.map((a) => a.id);
      const primeros = u.tests.map((t) => orden.indexOf(t.apartados[0]));
      expect(primeros).toEqual([...primeros].sort((x, y) => x - y));
    }
  });
});

// 02/12/2026: Habilidades comunicativas tiene código COM001, no de cuatro cifras. Antes se sacaba el módulo con
// slice(0, 4) y sus respuestas se habrían guardado como «COM0-RA1», fuera de su módulo en «Mi progreso».
describe("módulos con código no numérico (COM001)", () => {
  it("las respuestas y los enlaces llevan el código completo del módulo", () => {
    expect(raModule("COM001-RA2")).toBe("COM001");
    expect(raModule("0622-RA3")).toBe("0622");
    const m = modulosDisponibles().find((x) => x.codigo === "COM001")!;
    const q = preguntasDe(m.unidades[0].tests[0])[0];
    const mem = new Map<string, string>();
    const g = globalThis as unknown as { window?: unknown };
    const before = g.window;
    g.window = { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } };
    try {
      registrar([{ q, ok: true }]);
      expect(leerRespuestas()[q.id]).toEqual([1, "COM001-RA1"]);
    } finally { g.window = before; }
    expect(m.horas).toBeNull();
  });
});

describe("resumen por asignatura en la lista de módulos (01/01/2027)", () => {
  const it0 = (clave: string, nota: number, fecha: string): Intento => ({ clave, titulo: clave, href: "/", modo: "estudio", aciertos: 0, fallos: 0, blancos: 0, total: 10, nota, fecha });
  const ids = ["1.1", "1.2", "2.1", "2.2"];
  it("cuenta tests hechos, intentos, media de la última nota de cada test y el examen más reciente", () => {
    const porTest = resumenPorTest([
      it0("0622:1.1", 8, "2027-01-01T10:00"), it0("0622:1.1", 4, "2027-01-01T11:00"), // cuenta la última (4), no la mejor (8)
      it0("0622:2.1", 5, "2027-01-01T12:00"),
      it0("0622:ud1", 6.5, "2027-01-01T13:00"), it0("0622:final", 3, "2027-01-01T09:00"),
      it0("0627:1.1", 10, "2027-01-01T14:00"), // otra asignatura: no cuenta
      it0("0622:9.9", 0, "2027-01-01T15:00"), // id retirado: cuenta como intento, no en la media
    ]);
    expect(resumenPorModulo(porTest, "0622", ids)).toEqual({ hechos: 2, total: 4, intentos: 6, media: 4.5, examen: { nota: 6.5, fecha: "2027-01-01T13:00" } });
  });
  it("sin intentos no hay media: ausente no es cero", () => {
    expect(resumenPorModulo({}, "0622", ids)).toEqual({ hechos: 0, total: 4, intentos: 0, media: null, examen: null });
  });
  it("un código que empieza igual que otro no se mezcla (INCOTERMS frente a INC…)", () => {
    const porTest = resumenPorTest([it0("INCOTERMS:1.1", 9, "a"), it0("INCOTERMSX:1.1", 1, "b")]);
    expect(resumenPorModulo(porTest, "INCOTERMS", ["1.1"]).media).toBe(9);
  });
});
