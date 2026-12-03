import { apply, capacityKm, nextLevel, newCampaign, rescueAvailable, transportKm } from "./engine";
import { dilemmaChoice } from "./subcontract";
import type { Action, CampaignState, Decision } from "./model";
import { QUIZ } from "./quiz";
import { specBlocked, specById } from "./growth/specs";
import { freeKmAt, LATER, segmentById } from "./growth/market";
import { activeDeals } from "./helpers";
import { OFFERS, storeRoom } from "./offers";
import { has, upgradeById } from "./upgrades";

/**
 * Estrategias automáticas de la campaña (23/11/2026). Sirven para comprobar el diseño: cada nivel tiene que poder
 * superarse con al menos dos estrategias distintas (★★) y la mala tiene que fallar. Se juegan nivel a nivel sobre la
 * misma empresa, como el jugador.
 */
export const L1_STRATEGIES = ["premium", "equilibrio", "volumen", "mala"] as const;
export const L2_STRATEGIES = ["urbana", "poligono", "compartida", "mala"] as const;
export const L3_STRATEGIES = ["poliza", "cobrar-antes", "austeridad", "mala"] as const;
export const L4_STRATEGIES = ["experta", "junior", "flexible", "mala"] as const;
export const L5_STRATEGIES = ["equilibrado", "cruzado", "alternativa", "mala"] as const;
export const L6_STRATEGIES = ["prevencion", "selectiva", "seguro", "mala"] as const;
export const L7_STRATEGIES = ["servicio", "contratos", "guerra", "mala"] as const;
export const L8_STRATEGIES = ["renting", "leasing", "camion", "mala"] as const;
export const L9_STRATEGIES = ["fijo", "variable", "socio", "mala"] as const;
export type Plan = [(typeof L1_STRATEGIES)[number], (typeof L2_STRATEGIES)[number]?, (typeof L3_STRATEGIES)[number]?, (typeof L4_STRATEGIES)[number]?, (typeof L5_STRATEGIES)[number]?, (typeof L6_STRATEGIES)[number]?, (typeof L7_STRATEGIES)[number]?, (typeof L8_STRATEGIES)[number]?, (typeof L9_STRATEGIES)[number]?];

/** Con marketing (reglas 3), la estrategia reserva sitio para los interesados que tiene en el embudo. */
const reserved = (s: CampaignState) => (s.company.growth?.leads ?? []).filter((l) => l.stage === "interes" || l.stage === "negociacion").reduce((a, l) => a + l.km, 0);
const fits = (s: CampaignState, d: Decision) => transportKm(s.company, s.abs) + Number(s.data.spotKm ?? 0) + Number(d.data?.km ?? 0) + (d.id.startsWith("cliente-") ? reserved(s) : 0) <= capacityKm(s.company);

/**
 * Reglas 3: política de crecimiento para las estrategias automáticas (calibrar el marketing, la especialización y las
 * historias). Sin política, el bot no usa la estrategia comercial (y juega igual que con las reglas 2).
 */
export interface GrowthPolicy {
  segment: string; study?: string; channels: string[]; specs: string[];
  price: "ref" | "alto" | "bajo" | "estudio";
  /** Dejar clientes poco rentables cuando sabes que el segmento paga claramente más. */
  replace?: boolean;
  /** Opción preferida en cada episodio de las historias (si no está disponible, la primera). */
  story?: Record<string, string>;
  /** Mejoras que compra en la sede en cuanto puede (02/12/2026: la tienda online necesita la «Web» para el canal digital). */
  upgrades?: string[];
}

/** Reglas 2: la estrategia buena acepta lo que cabe, subcontrata lo que deja margen y hace bien los trámites; la mala, al revés. */
function offerChoice(s: CampaignState, d: Decision, bad: boolean): string {
  const good: Record<string, string> = { lleno: "sub", documentos: "doc", estiba: "ellos", valor: "declarar", pago90: "30", combustible: "aviso" };
  const wrong: Record<string, string> = { lleno: "rechazar", documentos: "sin", estiba: "indicar", valor: "normal", pago90: "90", combustible: "renuncia" };
  const mode = String(d.data?.mode ?? "normal");
  // Reglas 5: la buena fija «subcontratar si deja margen» y en el dilema elige bien; la mala rechaza y elige al que no tiene autorización.
  if (mode === "politica") return bad ? "rechazar" : "sub";
  if (mode === "dilema") return dilemmaChoice(s, d, bad);
  if (mode === "normal") return bad || fits(s, d) ? "aceptar" : "rechazar";
  // Una carta con caso que ya no cabe (otra decisión de la semana ocupó el sitio): la buena la rechaza.
  if (!bad && mode !== "lleno" && !fits(s, d)) return "rechazar";
  return (bad ? wrong : good)[mode];
}

function choose(s: CampaignState, d: Decision, plan: Plan, gp?: GrowthPolicy): string {
  if (d.id.startsWith("mk-revision-")) return "orientacion";
  if (d.id.startsWith("mk-prop-")) { const ok = (id: string) => d.options.some((o) => o.id === id); const free = capacityKm(s.company) - transportKm(s.company, s.abs) - Number(s.data.spotKm ?? 0); const lead = s.company.growth!.leads.find((l) => l.id === d.data?.lead)!; if (free < lead.km) return freeKmAt(s, s.abs + LATER.weeks + 1) >= lead.km && ok("tarde") ? "tarde" : "no"; const want = gp?.price ?? "ref"; return ok(want) ? want : "ref"; }
  if (d.id.startsWith("mk-contra-")) return "aceptar";
  if (d.id.startsWith("hist-")) {
    const want = gp?.story?.[String(d.data?.episode)];
    // «auto» en el primer episodio: lo que cabe de verdad (todo, por fases o nada).
    if (want === "auto" && d.data?.episode === "volumen") { const st = s.company.growth!.stories.find((x) => x.id === d.data?.story)!; const free = capacityKm(s.company) - transportKm(s.company, s.abs); const ex = Number(st.data.extra); return free >= ex ? "todo" : free >= Math.round(ex / 20) * 10 ? (d.options.some((o) => o.id === "equilibrar") ? "equilibrar" : "fases") : "no"; }
    return want && d.options.some((o) => o.id === want) ? want : d.options[0].id;
  }
  const bad = plan[s.level] === "mala";
  if (d.id.startsWith("urgente-") || d.id.startsWith("cliente-")) return s.version >= 2 ? offerChoice(s, d, bad) : bad || fits(s, d) ? "aceptar" : "rechazar";
  if (d.id.startsWith("almacen-")) return bad ? "sin" : storeRoom(s) >= OFFERS.store.pallets ? "albaran" : "rechazar";
  if (d.id.startsWith("pregunta-")) { const q = QUIZ.find((x) => x.id === d.data?.q)!; return q.options.find((o) => o.grade === (bad ? "grave" : "correcta"))!.id; }
  const p = plan[s.level];
  if (s.level === 0) {
    const tiers: Record<string, [string, string, string]> = { premium: ["premium", "premium", "premium"], equilibrio: ["premium", "estandar", "estandar"], volumen: ["premium", "economica", "no"], mala: ["economica", "economica", "economica"] };
    if (d.id === "tarifa-flor") return tiers[p!][0];
    if (d.id === "tarifa-fresh") return tiers[p!][1];
    if (d.id === "tarifa-imprenta") return tiers[p!][2];
    if (d.id === "rebaja-fresh") return p === "premium" ? "mantener" : p === "mala" ? "aceptar" : "contraoferta";
  }
  if (s.level === 1) {
    if (d.id === "nave") return p === "mala" ? "poligono" : p!;
    if (d.id === "pago-obra") return p === "urbana" ? "contado" : p === "mala" ? "contado" : "plazos";
    if (d.id === "tramites") return bad ? "yo" : "gestor";
    if (d.id === "retraso") return p === "poligono" ? "urgencia" : "esperar";
    if (d.id === "transporte-bazar") return Number(d.data?.free) >= 250 ? "propio" : bad ? "propio" : "sub";
    if (d.id === "muebles") return "aceptar";
    if (d.id === "espacio") return bad ? "aceptar" : "renegociar";
  }
  if (s.level === 2) {
    const t: Record<string, Record<string, string>> = {
      poliza: { subarriendo: "no", poliza: "si", "plazo-bazar": "60", mora: "reclamar", averia: "pactar", "pronto-pago": "no", factoring: "no" },
      "cobrar-antes": { subarriendo: "si", poliza: "no", "plazo-bazar": "no", mora: "reclamar", averia: "pactar", "pronto-pago": "si", factoring: "si" },
      austeridad: { subarriendo: "si", poliza: "no", "plazo-bazar": "no", mora: "reclamar", averia: "pactar", "pronto-pago": "no", factoring: "no" },
      mala: { subarriendo: "no", poliza: "no", "plazo-bazar": "90", mora: "esperar", averia: "retrasar", "pronto-pago": "si", factoring: "si" },
    };
    if (t[p!]?.[d.id]) return t[p!][d.id];
  }
  if (s.level === 3) {
    const t: Record<string, Record<string, string>> = {
      experta: { conductor: "marta", subida: "mitad", pico: "extra" },
      junior: { conductor: "javi-indefinido", prueba: "formar", pico: "temporal" },
      flexible: { conductor: "javi-temporal", prueba: "seguir", pico: "extra" },
      mala: { conductor: "nadie", pico: "no" },
    };
    if (t[p!]?.[d.id]) return t[p!][d.id];
    if (d.id === "pico") return "sub";
  }
  if (s.level === 4) {
    const t: Record<string, Record<string, string>> = {
      equilibrado: { apertura: "equilibrado", ronda2: "garantia", capacidad: "externo", recorte: "exigir" },
      cruzado: { apertura: "cruzado", ronda2: "garantia", capacidad: "externo", recorte: "exigir" },
      alternativa: { apertura: "alternativa" },
      mala: { apertura: "suya", capacidad: "nada", recorte: "aguantar" },
    };
    if (t[p!]?.[d.id]) return t[p!][d.id];
    if (d.id === "recorte") return d.options[0].id;
  }
  if (s.level === 5) {
    if (d.id.startsWith("prev-")) {
      const k = d.id.slice(5);
      const yes: Record<string, string[]> = { prevencion: ["formacion", "procedimiento", "revision", "seguro"], selectiva: ["formacion", "procedimiento"], seguro: ["seguro", "revision"], mala: [] };
      return yes[p!].includes(k) ? "si" : "no";
    }
    if (d.id.startsWith("incidencia-")) {
      const good: Record<string, string> = { espera: "reclamar", ausente: "avisar", estiba: "escrito", bultos: "anotar", dano: "recibo" };
      const badA: Record<string, string> = { espera: "irse", ausente: "puerta", estiba: "indicar", bultos: "firmar", dano: "ignorar" };
      return (bad ? badA : good)[String(d.data?.kind)];
    }
  }
  if (s.level === 6) {
    const t: Record<string, Record<string, string>> = {
      servicio: { respuesta: "servicio", ataque: "valor", recuperar: "si" },
      contratos: { respuesta: "contratos", ataque: "igualar", recuperar: "si" },
      guerra: { respuesta: "guerra", ataque: "igualar", guerra2: "parar", recuperar: "si" },
      mala: { respuesta: "pacto", ataque: "dejar", recuperar: "no" },
    };
    if (t[p!]?.[d.id]) return t[p!][d.id];
  }
  if (s.level === 7) {
    const t: Record<string, Record<string, string>> = {
      renting: { vehiculo: "furgoneta", financiacion: "renting" },
      leasing: { vehiculo: "furgoneta", financiacion: "leasing" },
      camion: { vehiculo: "rigido", financiacion: "leasing" },
      mala: { vehiculo: "rigido", financiacion: "contado", tercero: "rechazar" },
    };
    if (t[p!]?.[d.id]) return t[p!][d.id];
    if (d.id === "tercero") return Number(d.data?.free) >= 800 ? "aceptar" : "rechazar";
  }
  if (s.level === 8) {
    const t: Record<string, Record<string, string>> = {
      fijo: { forma: "sl-3000", financiar: "fijo", aval: "sin-aval", cuota: "pagar" },
      variable: { forma: "sl-3000", financiar: "variable", aval: "firmar", cuota: "carencia" },
      socio: { forma: "sl-3000", financiar: "socio", cuota: "pagar" },
      mala: { forma: "autonomo", financiar: "variable", cuota: "impagar" },
    };
    if (t[p!]?.[d.id]) return t[p!][d.id];
  }
  return d.options[0].id;
}

/** Juega los niveles del plan con la misma empresa. Devuelve el estado y las acciones de cada nivel. */
/** `rescue`: si al empezar un nivel hay poca caja, aceptar el socio (financiación con capital en vez de deuda). */
export function playCampaign(seed: number, plan: Plan, rescue = false, version?: number, gp?: GrowthPolicy): { state: CampaignState; levels: Action[][] } {
  let s = newCampaign(seed, version);
  const levels: Action[][] = [];
  for (let lv = 0; lv < plan.length && plan[lv]; lv++) {
    if (lv > 0) { if (s.status !== "fin_nivel" || !s.results.at(-1)?.passed) break; s = nextLevel(s); }
    const acts: Action[] = [];
    const run = (a: Action) => { acts.push(a); s = apply(s, a); };
    if (rescue && rescueAvailable(s)) run({ t: "rescate" });
    for (const id of gp?.upgrades ?? []) { const u = upgradeById(id); if (u && !has(s.company, id) && u.unlockAfter <= s.level && s.company.cash >= u.cost + 1_500) { try { run({ t: "mejora", id }); } catch { /* aún no se puede */ } } }
    run({ t: "empezar" });
    if (gp && s.version >= 3 && lv >= 3) growthMoves(s, gp, run);
    for (let guard = 0; guard < 300 && s.status === "jugando"; guard++) {
      if (s.pending.length) { const d = s.pending[0]; if (gp?.replace && d.id.startsWith("mk-prop-")) makeRoom(s, d, run); run({ t: "decidir", id: d.id, opcion: choose(s, d, plan, gp) }); }
      else if (gp && s.version >= 3 && lv >= 3 && s.week % 2 === 0) { growthMoves(s, gp, run); run({ t: "cerrar" }); }
      else run({ t: "cerrar" });
    }
    levels.push(acts);
  }
  return { state: s, levels };
}

/** Movimientos de crecimiento que el bot intenta cuando puede (si una acción no vale todavía, la salta). */
function growthMoves(s: CampaignState, gp: GrowthPolicy, run: (a: Action) => void) {
  const tryRun = (a: Action) => { try { run(a); } catch { /* aún no se puede: se intentará otra semana */ } };
  const g = s.company.growth;
  for (const id of gp.specs) if (!g?.specs.includes(id)) { const sp = specById(id); if (sp && !specBlocked(s, sp) && s.company.cash >= sp.cost + 1_500) tryRun({ t: "estrategia", accion: "especializar", id }); }
  if (s.company.growth?.target !== gp.segment) tryRun({ t: "estrategia", accion: "segmento", id: gp.segment });
  if (gp.study && s.status === "jugando" && !s.company.growth?.research[gp.segment] && !s.company.growth?.studies.length && s.company.cash > 2_000) tryRun({ t: "estrategia", accion: "investigar", id: gp.segment, opcion: "secundaria" });
  else if (gp.study && gp.study !== "secundaria" && s.status === "jugando" && (s.company.growth?.research[gp.segment] ?? 0) < 2 && !s.company.growth?.studies.length && s.company.cash > 3_000) tryRun({ t: "estrategia", accion: "investigar", id: gp.segment, opcion: gp.study });
  // Cartera: con datos del segmento, deja al cliente que menos margen deja si está muy por debajo de lo que paga el segmento.
  const seg = segmentById(gp.segment);
  if (gp.replace && seg && (s.company.growth?.research[gp.segment] ?? 0) >= 1 && s.status === "jugando" && !s.company.deals.some((d) => d.toAbs !== undefined && d.toAbs >= s.abs && !d.ended && d.kind === "transporte" && !d.sub && (d.lockedUntilAbs ?? 0) < s.abs && d.id.startsWith("l"))) {
    const worst = activeDeals(s.company, s.abs).filter((d) => d.kind === "transporte" && !d.sub && d.toAbs === undefined && (d.lockedUntilAbs ?? 0) < s.abs && !d.id.startsWith("mk-")).sort((a, b) => a.rate! - b.rate!)[0];
    if (worst && worst.rate! < seg.rate[0] - 0.15) tryRun({ t: "estrategia", accion: "cartera", id: worst.id });
  }
  // Captar solo tiene sentido si puedes servir lo que captas: con la capacidad llena, el canal se apaga.
  const free = capacityKm(s.company) - transportKm(s.company, s.abs) - Number(s.data.spotKm ?? 0);
  const open = (s.company.growth?.leads ?? []).filter((l) => l.stage !== "perdido" && l.stage !== "ganado").reduce((a, l) => a + l.km, 0);
  // Y solo si ya puedes servir al segmento: captar tiendas online sin la última milla es pagar por clientes que se pierden.
  const canServe = (seg?.needs?.specs ?? []).every((x) => s.company.growth?.specs.includes(x));
  const room = free - open >= 300 && canServe;
  for (const ch of gp.channels) { const on = !!s.company.growth?.channels.includes(ch); if (room && !on) tryRun({ t: "estrategia", accion: "canal", id: ch }); if (!room && on) tryRun({ t: "estrategia", accion: "canal", id: ch, opcion: "off" }); }
}

/** Para un interesado que no cabe: deja (con preaviso) al cliente propio que menos paga, si paga claramente menos. */
function makeRoom(s: CampaignState, d: Decision, run: (a: Action) => void) {
  const lead = s.company.growth?.leads.find((l) => l.id === d.data?.lead);
  if (!lead || freeKmAt(s, s.abs + LATER.weeks + 1) >= lead.km) return;
  const worst = activeDeals(s.company, s.abs).filter((x) => x.kind === "transporte" && !x.sub && x.toAbs === undefined && (x.lockedUntilAbs ?? 0) < s.abs && !x.id.startsWith("mk-")).sort((a, b) => a.rate! - b.rate!)[0];
  if (worst && worst.rate! < lead.rate - 0.2 && freeKmAt(s, s.abs + LATER.weeks + 1) + worst.km! >= lead.km) { try { run({ t: "estrategia", accion: "cartera", id: worst.id }); } catch { /* no se puede dejar */ } }
}
