import { z } from "zod";

/**
 * Banco de tests de estudio (sección /practica). Los ficheros de data/practica los trae tal cual la web
 * «tests-comercio-internacional», donde se auditan (sesgo de longitud, cifras contra fuentes, duplicados). Aquí solo se
 * validan al cargarlos: un fichero mal formado da error con su nombre, nunca una pregunta rota en pantalla.
 */
export const VERIFICACION = ["oficial", "secundaria", "general"] as const;
export type Verificacion = (typeof VERIFICACION)[number];

/** Qué significa cada nivel. «general» NO es «falso»: es conocimiento del sector sin fuente oficial leída. */
export const VERIFICACION_TEXTO: Record<Verificacion, string> = {
  // Ampliado el 03/12/2026: en Incoterms lo oficial que se puede leer gratis son publicaciones de la ICC, que dicta las reglas.
  oficial: "Contrastada con un texto oficial leído (BOE, convenio, reglamento o publicación del organismo que dicta la norma)",
  secundaria: "Basada en una fuente secundaria (libro de texto, guía), sin el texto oficial leído",
  general: "Conocimiento general del sector; no se ha contrastado con una fuente oficial",
};

export const preguntaSchema = z.object({
  // Código de módulo: cuatro cifras (RD 1574/2011), el de un módulo autonómico como COM001 (02/12/2026) o el de un
  // monográfico como INCOTERMS (03/12/2026).
  id: z.string().regex(/^(\d{4}|[A-Z]{3}\d{3}|INCOTERMS)-[\d.]+[a-z]?-\d{3}$/),
  tipo: z.literal("opcion_unica"),
  enunciado: z.string().min(5),
  opciones: z.array(z.string().min(1)).length(4),
  respuesta: z.number().int().min(0).max(3),
  explicacion: z.string().min(5),
  criterio: z.string(),
  fuente: z.string(),
  verificacion: z.enum(VERIFICACION),
  dificultad: z.number().int().min(1).max(3),
}).refine((q) => new Set(q.opciones).size === 4, { message: "opciones repetidas" });
export type Pregunta = z.infer<typeof preguntaSchema>;

export const bancoSchema = z.object({
  modulo: z.string(),
  tema: z.string(),
  titulo: z.string(),
  preguntas: z.array(preguntaSchema).min(1),
});

const testSchema = z.object({
  id: z.string(), titulo: z.string(), archivo: z.string(), apartados: z.array(z.string()), ra_extra: z.array(z.number()).optional(),
});
const unidadSchema = z.object({
  num: z.number(), titulo: z.string(), ra: z.array(z.number()), tests: z.array(testSchema),
});
export const catalogoSchema = z.object({
  modulos: z.array(z.object({
    // horas: null si no consta (COM001: ni el libro ni un currículo oficial localizado la dan; 02/12/2026). Ausente ≠ 0.
    codigo: z.string(), nombre: z.string(), horas: z.number().nullable(), disponible: z.boolean(),
    /**
     * Monográfico (03/12/2026, decisión del dueño: los Incoterms en un bloque propio que cuente en las dos asignaturas
     * que los tratan). No es una asignatura: no tiene RA propios y sus preguntas llevan el criterio con su asignatura
     * delante («0622-RA3.a», «0627-RA5.a»), así que el progreso se apunta en el RA oficial de esa asignatura.
     */
    monografico: z.boolean().optional(),
    /** Texto oficial de cada RA (RD 1574/2011, anexo I), por número. */
    resultados_aprendizaje: z.record(z.string(), z.string()).optional(),
    unidades: z.array(unidadSchema),
  })),
});
export type Catalogo = z.infer<typeof catalogoSchema>;
export type ModuloCat = Catalogo["modulos"][number];
export type UnidadCat = ModuloCat["unidades"][number];
export type TestCat = UnidadCat["tests"][number];

export const ejercicioSchema = z.object({
  id: z.string(), titulo: z.string(), criterios: z.array(z.string()), puntos: z.number(), dificultad: z.number().int().min(1).max(3),
  enunciado: z.string(), datos: z.array(z.string()),
  partes: z.array(z.object({ id: z.string(), puntos: z.number(), texto: z.string(), solucion: z.array(z.string()).min(1) })).min(1),
  resultado_final: z.string(), verificacion: z.enum(VERIFICACION), fuente: z.string(),
}).refine((e) => Math.abs(e.partes.reduce((s, p) => s + p.puntos, 0) - e.puntos) < 1e-9, { message: "las partes no suman los puntos del ejercicio" });
export type Ejercicio = z.infer<typeof ejercicioSchema>;
export const ejerciciosSchema = z.object({ modulo: z.string(), tema: z.string(), nota: z.string(), ejercicios: z.array(ejercicioSchema).min(1) });
