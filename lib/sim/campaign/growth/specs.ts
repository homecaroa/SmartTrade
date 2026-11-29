import { invest, learn, unlock } from "../helpers";
import type { CampaignState } from "../model";
import { growthOf, hasSpec, unmet, type Req } from "./core";

/**
 * Árbol de especialización (reglas 3). No son bonificaciones porcentuales: cada especialización ABRE algo (un segmento,
 * un canal, opciones en las historias) y tiene una LIMITACIÓN real. Dentro de una línea, el primer escalón es
 * excluyente: una empresa pequeña no puede ser la mejor en todo (estrategia de enfoque).
 *
 * Se distingue de las mejoras de la sede (`upgrades.ts`), que son activos con un efecto concreto. Una especialización
 * puede pedir una mejora (la presencia digital pide la web) en lugar de duplicarla.
 *
 * Primera experiencia jugable (25/11/2026): dos líneas con contenido (transporte y marketing y ventas). Las otras cuatro
 * se muestran con lo que traerán. Importes y sueldos SIMULADOS.
 */
export type Line = "transporte" | "almacen" | "exterior" | "marketing" | "direccion" | "digital";
export interface Spec {
  id: string; line: Line; name: string; cost: number; weekly?: number;
  requires?: Req;
  /** Lo que abre, en lenguaje llano (se muestra en el árbol). */
  unlocks: string[];
  /** Lo que limita o cuesta de forma permanente. */
  limits: string[];
  concept: string;
  competences: string[];
}

export const LINES: { id: Line; name: string; planned?: string[] }[] = [
  { id: "transporte", name: "Transporte" },
  { id: "marketing", name: "Marketing y ventas" },
  { id: "almacen", name: "Almacenamiento", planned: ["Almacén de temperatura controlada", "Preparación de pedidos (picking)"] },
  { id: "exterior", name: "Comercio exterior", planned: ["Rutas europeas (CMR)", "Representación aduanera"] },
  { id: "direccion", name: "Dirección empresarial", planned: ["Control de gestión", "Calidad certificada"] },
  { id: "digital", name: "Comercio digital", planned: ["Tienda en línea para clientes", "Factura electrónica e integración"] },
];

export const URBAN_KM_LOSS = 0.1;
/**
 * Agente comercial a comisión (no en plantilla). Medido el 25/11/2026: con una comercial en plantilla (1.700 € brutos),
 * las 12 campañas de prueba quebraban en el nivel 5: un sueldo fijo sin capacidad para servir a los clientes que trae.
 * Con un agente a comisión el coste es variable: solo pagas por lo que vende.
 */
export const SALES_REP = { name: "Irene Sanz", commission: 0.08 };

export const SPECS: Spec[] = [
  { id: "ultima-milla", line: "transporte", name: "Reparto urbano de última milla", cost: 2_500,
    requires: { minLevel: 3, role: "conductor", notSpecs: ["regional"] },
    unlocks: ["Puedes cerrar clientes del segmento «tiendas online» (entregas a domicilio, mejor pagadas por km)."],
    limits: [`Tus vehículos hacen un ${URBAN_KM_LOSS * 100} % menos de km: muchas paradas cortas.`, "Excluye las rutas regionales."],
    concept: "especializacion", competences: ["0623-RA1", "0622-RA2"] },
  { id: "regional", line: "transporte", name: "Rutas regionales de carga completa", cost: 2_000,
    requires: { minLevel: 3, vehicles: 2, notSpecs: ["ultima-milla"] },
    unlocks: ["Puedes cerrar clientes de la industria cerámica de Castellón (cargas completas, muchos km)."],
    limits: ["Pide al menos dos vehículos.", "Excluye la última milla."],
    concept: "especializacion", competences: ["0623-RA1", "0622-RA2"] },
  { id: "comercial", line: "marketing", name: "Agente comercial", cost: 300,
    requires: { minLevel: 3 },
    unlocks: [`${SALES_REP.name}, agente comercial autónoma, trabaja para ti: la prospección directa consigue el doble de contactos.`, "Nuevas opciones en las negociaciones de las historias (exclusividad parcial, rebajas a cambio de permanencia)."],
    limits: [`Se lleva un ${SALES_REP.commission * 100} % de lo que factures cada semana a los clientes conseguidos con marketing: menos margen en cada uno.`],
    concept: "fuerza-ventas", competences: ["0823-RA3", "0623-RA7"] },
  { id: "marca-digital", line: "marketing", name: "Marca y presencia digital", cost: 1_200, weekly: 80,
    requires: { minLevel: 3, upgrades: ["web"] },
    unlocks: ["Abre el canal de marketing digital (buscadores, redes, campañas).", "Un cliente satisfecho puede darte un caso de éxito para tu web."],
    limits: ["80 € a la semana de mantenimiento, captes o no.", "Pide la mejora «Web y teléfono comercial»."],
    concept: "marketing-digital", competences: ["0827-RA1", "0827-RA2"] },
];

export const specById = (id: string) => SPECS.find((x) => x.id === id);
const NAMES: Record<string, string> = { ...Object.fromEntries(SPECS.map((x) => [x.id, x.name])), web: "Web y teléfono comercial" };
export const specBlocked = (s: CampaignState, sp: Spec) => (hasSpec(s, sp.id) ? "Ya la tienes." : unmet(s, sp.requires, NAMES));

/** Especializarse. El coste es una inversión (activo que se amortiza en 3 años), como las mejoras de la sede. */
export function specialize(s: CampaignState, id: string) {
  const sp = specById(id);
  if (!sp) throw new Error("Especialización desconocida.");
  const why = specBlocked(s, sp);
  if (why) throw new Error(why);
  if (s.company.cash < sp.cost) throw new Error("No tienes caja suficiente.");
  const g = growthOf(s);
  if (sp.cost) invest(s, sp.cost, 156);
  g.specs.push(sp.id);
  unlock(s, sp.concept);
  // Aprendizaje: especializarse tiene sentido si sabes que hay demanda para lo que abre.
  const target = g.target;
  const coherent = (sp.id === "ultima-milla" && (target === "ecommerce" || g.research.ecommerce)) || (sp.id === "regional" && (target === "industria" || g.research.industria)) || (sp.id === "comercial" && g.channels.includes("prospeccion")) || (sp.id === "marca-digital" && (target === "ecommerce" || g.channels.length > 0));
  learn(s, { id: `spec-${sp.id}`, what: `Especialización: ${sp.name}`, answer: "Conseguida", grade: coherent ? "correcta" : "razonable", competences: sp.competences, key: false,
    feedback: `${coherent ? "Coherente con tu plan comercial: lo que abre tiene demanda que ya conoces o persigues." : "Te especializas sin saber aún si hay demanda para lo que abre: investiga el mercado o dirige tu captación hacia ese segmento para rentabilizarla."} ${sp.limits.join(" ")}` });
}

/** Coste semanal fijo que añaden las especializaciones (además de los sueldos, que van con la plantilla). */
export const specsWeekly = (s: CampaignState) => (s.company.growth?.specs ?? []).reduce((a, id) => a + (specById(id)?.weekly ?? 0), 0);
