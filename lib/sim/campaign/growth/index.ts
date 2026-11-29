import type { Action, CampaignState, Decision } from "../model";
import { growthOn } from "./core";
import { decideMarketing, dropClient, marketingCharges, marketingDecisions, marketingWeek, setTarget, startStudy, toggleChannel } from "./market";
import { SALES_REP, specialize, specsWeekly } from "./specs";
import { hasSpec } from "./core";
import { activeDeals, charge } from "../helpers";
import { decideStory, storiesWeek, storyDecisions } from "./stories";

/**
 * Punto de entrada del crecimiento para el motor (reglas 3). El motor solo llama a estas cinco funciones; así los tres
 * sistemas comparten un único camino: acciones del jugador → estado → cartas en la bandeja → aprendizaje.
 */
export { growthOn } from "./core";

/** Cartas de la semana: propuestas, contraofertas, resultados de estudios y episodios de historias. */
export function growthDecisions(s: CampaignState): Decision[] {
  if (!s.company.growth) return [];
  return [...marketingDecisions(s), ...storyDecisions(s)];
}

export const isGrowthCard = (id: string) => id.startsWith("mk-") || id.startsWith("hist-");

export function decideGrowth(s: CampaignState, d: Decision, op: string) {
  if (d.id.startsWith("hist-")) decideStory(s, d, op);
  else decideMarketing(s, d, op);
}

/** Acciones por iniciativa propia: investigar, elegir segmento, activar canales y especializarse. */
export function applyStrategy(s: CampaignState, a: Extract<Action, { t: "estrategia" }>) {
  if (!growthOn(s)) throw new Error("La estrategia comercial se abre en el nivel 4.");
  if (s.status !== "jugando" && s.status !== "sede") throw new Error("El nivel ha terminado.");
  if (a.accion === "investigar") startStudy(s, a.id, a.opcion ?? "");
  else if (a.accion === "segmento") setTarget(s, a.id);
  else if (a.accion === "canal") toggleChannel(s, a.id, a.opcion !== "off");
  else if (a.accion === "cartera") dropClient(s, a.id);
  else specialize(s, a.id);
}

/** Lo que cuesta cada semana: canales activos y mantenimiento de las especializaciones. */
export function growthCharges(s: CampaignState) {
  if (!s.company.growth) return;
  marketingCharges(s);
  const w = specsWeekly(s);
  if (w) charge(s, "Mantenimiento de la presencia digital", w);
  // Comisión del agente comercial: un porcentaje de lo que facturan esta semana los clientes de marketing.
  if (hasSpec(s, "comercial")) { const base = activeDeals(s.company, s.abs).filter((d) => d.id.startsWith("mk-") && !d.id.endsWith("-sub")).reduce((a, d) => a + d.km! * d.rate!, 0); if (base) charge(s, `Comisión de ${SALES_REP.name} (agente comercial)`, base * SALES_REP.commission); }
}

/** Al cerrar la semana: avanza el embudo y las historias. */
export function growthWeek(s: CampaignState, notes: string[]) {
  if (!s.company.growth) return;
  const won = marketingWeek(s, notes);
  storiesWeek(s, won, notes);
}
