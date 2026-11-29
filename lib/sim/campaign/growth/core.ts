import { activeStaff } from "../helpers";
import type { CampaignState, Growth, Person } from "../model";

/**
 * Núcleo compartido del crecimiento (reglas 3, 25/11/2026; docs/simulador-campana.md §4 quinquies).
 *
 * Marketing, especialización e historias NO son tres sistemas aparte: comparten el estado (`Company.growth`), este
 * evaluador de requisitos, la bandeja de decisiones y el ciclo de aprendizaje (`learn`, Manual y dominio) que ya tenía
 * la campaña. Así, lo que pasa en uno cambia lo que se puede hacer en los otros: una especialización abre segmentos y
 * opciones en las historias; un cliente ganado con marketing dispara una historia; una exclusividad firmada en una
 * historia cierra un segmento al marketing.
 */
export const GROWTH = {
  /** Desde el nivel 4 (índice 3): ya tienes equipo y algo de caja; antes, el juego enseña lo básico. */
  fromLevel: 3,
  version: 3,
};

/** ¿Están activos los sistemas de crecimiento en esta partida y en este nivel? */
export const growthOn = (s: CampaignState) => s.version >= GROWTH.version && s.level >= GROWTH.fromLevel;

/** El estado del crecimiento; se crea la primera vez que se usa (las partidas que no lo usan no lo llevan). */
export function growthOf(s: CampaignState): Growth {
  return (s.company.growth ??= { research: {}, studies: [], channels: [], leads: [], specs: [], stories: [] });
}
export const hasSpec = (s: CampaignState, id: string) => !!s.company.growth?.specs.includes(id);
export const hasFlag = (s: CampaignState, f: string) => s.company.memory.includes(f);

/** Requisito común: lo usan las especializaciones, los segmentos y las opciones de las historias. */
export interface Req {
  minLevel?: number;
  cash?: number;
  reputation?: number;
  specs?: string[];
  notSpecs?: string[];
  upgrades?: string[];
  role?: Person["role"];
  vehicles?: number;
  facility?: boolean;
  flags?: string[];
  notFlags?: string[];
}

/** Devuelve por qué NO se cumple el requisito (en lenguaje llano), o null si se cumple. */
export function unmet(s: CampaignState, r: Req | undefined, names: Record<string, string> = {}): string | null {
  if (!r) return null;
  const c = s.company;
  const n = (id: string) => names[id] ?? id;
  if (r.minLevel !== undefined && s.level < r.minLevel) return `Disponible desde el nivel ${r.minLevel + 1}.`;
  if (r.cash !== undefined && c.cash < r.cash) return `Necesitas al menos ${r.cash.toLocaleString("es-ES")} € en caja.`;
  if (r.reputation !== undefined && c.reputation.fiabilidad < r.reputation) return `Necesitas una fiabilidad de ${r.reputation} o más.`;
  for (const x of r.specs ?? []) if (!c.growth?.specs.includes(x)) return `Requiere la especialización «${n(x)}».`;
  for (const x of r.notSpecs ?? []) if (c.growth?.specs.includes(x)) return `Incompatible con «${n(x)}»: ya te has especializado en otra dirección.`;
  for (const x of r.upgrades ?? []) if (!c.upgrades.includes(x)) return `Requiere la mejora «${n(x)}».`;
  if (r.role && !activeStaff(c).some((p) => p.role === r.role)) return `Necesitas a alguien de ${r.role} en tu equipo.`;
  if (r.vehicles !== undefined && c.vehicles.length < r.vehicles) return `Necesitas al menos ${r.vehicles} vehículos.`;
  if (r.facility && !c.facility) return "Necesitas una nave.";
  for (const f of r.flags ?? []) if (!c.memory.includes(f)) return "Todavía no se dan las condiciones.";
  for (const f of r.notFlags ?? []) if (c.memory.includes(f)) return "Una decisión anterior lo impide.";
  return null;
}
