import { round2 } from "../../../learning/money";
import { intIn, stream } from "../../rng";
import { activeDeals, capacityKm, charge, clientName, learn, registerClients, transportKm, unlock, variablePerKm } from "../helpers";
import type { CampaignState, Decision, Grade, Lead } from "../model";
import { growthOf, hasFlag, hasSpec, unmet, type Req } from "./core";

/**
 * Marketing (reglas 3): el jugador sale a buscar clientes en lugar de esperar ofertas.
 *
 * Investigación → segmento → canal → contacto → interés → propuesta → negociación → contrato o rechazo.
 *
 * Calibrado el 25/11/2026: con los precios de partida (distribución a 0,90–1,00 €/km), los segmentos pagaban MENOS que
 * los clientes que llegan solos por reputación (0,95–1,15) y buscar clientes nunca compensaba. Ahora cada segmento
 * ofrece algo que lo que llega por casualidad no da: más volumen (distribución, industria) o más precio (tiendas online).
 *
 * TODO lo de este fichero es SIMULADO: los segmentos son un mercado inventado de la zona de Valencia, y tamaños,
 * precios, probabilidades de conversión y costes son hipótesis de diseño calibradas con estrategias automáticas
 * (docs/simulador-campana.md §4 quinquies), no estadísticas reales. La herramienta /mercados (datos reales de comercio
 * exterior) no se usa aquí: el simulador funciona sin datos externos.
 *
 * Correspondencia con el currículo (RD 1574/2011, anexo I; leído en el BOE el 09/11/2026, docs/curriculo.md). Los RA de
 * 0822 y 0823 hablan de productos y mercados exteriores; aquí se APLICAN a una empresa de servicios logísticos:
 * - 0822-RA1 variables del mercado; RA3 planes de obtención de información (fuentes secundarias y primarias); RA4
 *   muestreo; RA5 tratamiento de los datos.
 * - 0823-RA1 oportunidad de entrada (elegir segmento); RA2 políticas de precios; RA3 forma de entrada y canales.
 * - 0827-RA2 Internet como canal de promoción.
 */
export type ChannelId = "prospeccion" | "digital";

export interface Segment {
  id: string; name: string; desc: string;
  /** Clientes potenciales del segmento en tu zona (simulado). */
  size: number;
  km: [number, number];
  /** Precio de referencia (€/km) y cuánto por encima aceptaría como mucho cada cliente (factor). */
  rate: [number, number];
  limit: [number, number];
  sensitivity: "alta" | "media" | "baja";
  needs?: Req; needsLabel?: string;
  /** Lo bien que funciona cada canal con este segmento (1 = normal). */
  fit: Record<ChannelId, number>;
  names: string[];
}

export const SEGMENTS: Segment[] = [
  { id: "distribucion", name: "Distribución alimentaria regional", desc: "Mayoristas y cooperativas que reparten a tiendas y bares de la provincia.",
    size: 6, km: [300, 500], rate: [1.0, 1.1], limit: [1.0, 1.06], sensitivity: "alta", fit: { prospeccion: 1, digital: 0.5 },
    names: ["Cooperativa Horta Nord (ficticia)", "Mayorista El Grau (ficticia)", "Distribuciones Albufera (ficticia)", "Bebidas Ribera (ficticia)", "Congelados Marina (ficticia)", "Frutas Camp de Morvedre (ficticia)"] },
  { id: "ecommerce", name: "Tiendas online de la ciudad", desc: "Comercios que venden por internet y necesitan entregas a domicilio en el día.",
    size: 10, km: [150, 300], rate: [1.25, 1.45], limit: [1.03, 1.15], sensitivity: "media", fit: { prospeccion: 0.6, digital: 1.3 },
    needs: { specs: ["ultima-milla"] }, needsLabel: "reparto a domicilio (última milla)",
    names: ["Cerámica Natura online (ficticia)", "Zapatería Ruzafa Shop (ficticia)", "Cosmética Verde (ficticia)", "Librería Online Turia (ficticia)", "Tés del Mediterráneo (ficticia)", "Bici Urbana Store (ficticia)", "Moda Cabanyal (ficticia)", "Papelería Creativa (ficticia)", "Gourmet Huerta (ficticia)", "Juguetes Lúdica (ficticia)"] },
  { id: "industria", name: "Industria cerámica de Castellón", desc: "Fabricantes de azulejo que mueven cargas completas a almacenes de toda la región.",
    size: 4, km: [500, 800], rate: [0.98, 1.06], limit: [1.0, 1.05], sensitivity: "alta", fit: { prospeccion: 1.2, digital: 0.3 },
    needs: { specs: ["regional"] }, needsLabel: "rutas regionales de carga completa",
    names: ["Azulejos Plana Alta (ficticia)", "Cerámicas Vila-real Sud (ficticia)", "Porcelánicos Onda (ficticia)", "Gres l'Alcora (ficticia)"] },
];

export interface Channel { id: ChannelId; name: string; desc: string; weekly: number; contacts: number; interest: number; requires?: Req; competences: string[]; concept: string }
export const CHANNELS: Channel[] = [
  { id: "prospeccion", name: "Prospección directa", desc: "Llamadas y visitas a empresas del segmento. Pocos contactos, pero de calidad.",
    weekly: 150, contacts: 0.6, interest: 0.45, competences: ["0823-RA3"], concept: "canales-captacion" },
  { id: "digital", name: "Marketing digital", desc: "Buscadores, redes y campañas. Muchos contactos, menos interesados.",
    weekly: 250, contacts: 1.2, interest: 0.25, requires: { specs: ["marca-digital"] }, competences: ["0827-RA2", "0823-RA3"], concept: "marketing-digital" },
];

/** Estudios de mercado: fuentes secundarias (rápido y barato) o entrevistas con dos tamaños de muestra. */
export const STUDIES = {
  secundaria: { level: 1 as const, cost: 150, weeks: 1, name: "Fuentes secundarias", desc: "Informes sectoriales, directorios y estadísticas publicadas." },
  "entrevistas-5": { level: 2 as const, cost: 500, weeks: 2, sample: 5, error: 0.06, name: "Entrevistas a 5 empresas", desc: "Investigación primaria con una muestra pequeña: más barata, más margen de error." },
  "entrevistas-15": { level: 2 as const, cost: 1_100, weeks: 3, sample: 15, error: 0.02, name: "Entrevistas a 15 empresas", desc: "Investigación primaria con una muestra mayor: más cara, menos margen de error." },
};
export type StudyId = keyof typeof STUDIES;

export const segmentById = (id: string) => SEGMENTS.find((x) => x.id === id);
export const channelById = (id: string) => CHANNELS.find((x) => x.id === id);
const eur = (v: number) => `${Math.round(v).toLocaleString("es-ES")} €`;
const r2 = (v: number) => v.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const freeKm = (s: CampaignState) => capacityKm(s.company) - transportKm(s.company, s.abs) - Number(s.data.spotKm ?? 0);
/** Km libres en una semana futura: cuenta los contratos que ya habrán acabado (por ejemplo, un cliente que dejaste). */
export const freeKmAt = (s: CampaignState, abs: number) => capacityKm(s.company) - transportKm(s.company, abs);
/** Propuestas para empezar más adelante: cuántas semanas y qué parte de los clientes lo acepta (simulado). */
export const LATER = { weeks: 4, patience: 0.6 };
/** Un segmento queda cerrado al marketing si firmaste exclusividad con un cliente de ese sector. */
export const segmentBlocked = (s: CampaignState, seg: string) => hasFlag(s, `exclusiva-${seg}`);
const openLeads = (s: CampaignState, seg: string) => (s.company.growth?.leads ?? []).filter((l) => l.segment === seg && l.stage !== "perdido").length;

/** Lo que el jugador sabe de un segmento según lo que haya investigado (sin estudio: casi nada). */
export function knowledge(s: CampaignState, seg: Segment) {
  const lvl: number = s.company.growth?.research[seg.id] ?? 0;
  return {
    level: lvl,
    size: lvl >= 1 ? `${seg.size} empresas en tu zona` : "desconocido",
    rate: lvl >= 1 ? `${r2(seg.rate[0])}–${r2(seg.rate[1])} €/km` : "desconocido",
    km: lvl >= 1 ? `${seg.km[0]}–${seg.km[1]} km a la semana por cliente` : "desconocido",
    needs: lvl >= 1 ? (seg.needsLabel ? `Piden ${seg.needsLabel}.` : "Sin requisitos especiales.") : "desconocido",
    sensitivity: lvl >= 2 ? `Sensibilidad al precio ${seg.sensitivity}` : "desconocida (hacen falta entrevistas)",
    bestChannel: lvl >= 2 ? (Object.entries(seg.fit).sort((a, b) => b[1] - a[1])[0][0] === "digital" ? "Marketing digital" : "Prospección directa") : "desconocido",
  };
}

/** Estimación del precio máximo que aceptaría un cliente, según tus entrevistas (con su error de muestreo). */
export function estimate(s: CampaignState, l: Lead): { value: number; error: number } | null {
  const g = s.company.growth;
  if ((g?.research[l.segment] ?? 0) < 2) return null;
  const sample = g?.sample?.[l.segment] ?? 5;
  const error = sample >= 15 ? STUDIES["entrevistas-15"].error : STUDIES["entrevistas-5"].error;
  const noise = (stream(s.seed, 0, `campana-mk-error-${l.id}`)() * 2 - 1) * error;
  return { value: round2(l.rate * l.limit * (1 + noise)), error };
}

// ── Acciones del jugador ───────────────────────────────────────────────────────────────────────────────────────────

export function startStudy(s: CampaignState, seg: string, kind: string) {
  const sg = segmentById(seg), st = STUDIES[kind as StudyId];
  if (!sg || !st) throw new Error("Estudio no válido.");
  if (s.status !== "jugando") throw new Error("Los estudios llevan semanas: empiézalos durante la misión.");
  const g = growthOf(s);
  if (g.studies.some((x) => x.segment === seg)) throw new Error("Ya hay un estudio en marcha de ese segmento.");
  if ((g.research[seg] ?? 0) >= st.level && !(st.level === 2 && "sample" in st && (g.sample?.[seg] ?? 0) < st.sample)) throw new Error("Ya tienes esa información.");
  if (s.company.cash < st.cost) throw new Error("No tienes caja suficiente.");
  charge(s, `Estudio de mercado: ${st.name}`, st.cost);
  g.studies.push({ segment: seg, level: st.level, ...("sample" in st ? { sample: st.sample } : {}), readyAbs: s.abs + st.weeks - 1 });
  unlock(s, "investigacion-mercados");
}

export function setTarget(s: CampaignState, seg: string) {
  const sg = segmentById(seg);
  if (!sg) throw new Error("Segmento desconocido.");
  const g = growthOf(s);
  const first = !s.learning.some((l) => l.id === `segmento-${seg}`);
  g.target = seg;
  unlock(s, "segmentacion");
  if (!first) return;
  const lvl: number = g.research[seg] ?? 0, needs = unmet(s, sg.needs);
  const grade: Grade = lvl === 0 ? "razonable" : needs ? "razonable" : "correcta";
  learn(s, { id: `segmento-${seg}`, what: `Segmento objetivo: ${sg.name}`, answer: "Elegido", grade, competences: ["0823-RA1", "0822-RA1"], key: false,
    feedback: lvl === 0 ? "Eliges sin haber investigado: no sabes cuántos clientes hay, qué pagan ni qué necesitan. Segmentar es elegir con datos dónde tienes ventaja."
      : needs ? `Conoces el segmento, pero piden ${sg.needsLabel} y hoy no lo ofreces: conseguirás contactos que no podrás cerrar hasta que te especialices.`
      : "Eliges con datos un segmento al que puedes servir: tamaño, precio y necesidades encajan con lo que ofreces." });
}

export function toggleChannel(s: CampaignState, id: string, on: boolean) {
  const ch = channelById(id);
  if (!ch) throw new Error("Canal desconocido.");
  const g = growthOf(s);
  if (on) {
    const why = unmet(s, ch.requires, { "marca-digital": "Marca y presencia digital" });
    if (why) throw new Error(why);
    if (!g.channels.includes(ch.id)) g.channels.push(ch.id);
    unlock(s, ch.concept);
    if (!s.learning.some((l) => l.id === `canal-${ch.id}`)) {
      const seg = g.target ? segmentById(g.target) : undefined;
      const fit = seg ? seg.fit[ch.id] : 0;
      learn(s, { id: `canal-${ch.id}`, what: `Canal de captación: ${ch.name}`, answer: "Activado", grade: !seg ? "razonable" : fit >= 1 ? "correcta" : fit >= 0.6 ? "razonable" : "grave", competences: ch.competences, key: false,
        feedback: !seg ? "Sin un segmento objetivo, el canal no sabe a quién dirigirse: elige antes a quién quieres venderle." : fit >= 1 ? `Buen encaje: «${ch.name}» funciona bien con ${seg.name.toLowerCase()}.` : `«${ch.name}» encaja poco con ${seg.name.toLowerCase()}: pagarás ${eur(ch.weekly)} a la semana por contactos que rara vez se interesan. El canal se elige según cómo compra tu cliente.` });
    }
  } else g.channels = g.channels.filter((x) => x !== ch.id);
}

/**
 * Gestión de la cartera: dejar a un cliente poco rentable para hacer sitio a uno mejor. Preaviso de 4 semanas (pacto
 * SIMULADO: no se ha comprobado una norma que lo fije). No se puede con un contrato a plazo cerrado o con permanencia.
 */
export const NOTICE_WEEKS = 4;
export function dropClient(s: CampaignState, dealId: string) {
  if (s.status !== "jugando") throw new Error("Los clientes se dejan durante la misión, con preaviso.");
  const d = s.company.deals.find((x) => x.id === dealId && !x.ended);
  if (!d || d.kind !== "transporte" || d.sub) throw new Error("Solo puedes dejar un contrato de transporte propio en curso.");
  if (d.toAbs !== undefined) throw new Error("Este contrato ya tiene fecha de fin: tiene un plazo cerrado o ya lo has dejado.");
  if ((d.lockedUntilAbs ?? 0) >= s.abs) throw new Error("Este contrato tiene permanencia: no puedes dejarlo hasta que acabe.");
  d.toAbs = s.abs + NOTICE_WEEKS - 1;
  s.company.relation[d.client] = Math.max(0, (s.company.relation[d.client] ?? 50) - 20);
  unlock(s, "cartera");
  const v = variablePerKm(s.company), margin = d.rate! - v;
  const g = growthOf(s);
  const better = SEGMENTS.some((x) => (g.research[x.id] ?? 0) >= 1 && !unmet(s, x.needs) && x.rate[0] > d.rate! + 0.1);
  learn(s, { id: `cartera-${d.id}`, what: `Dejar a ${clientName(d.client)}`, answer: `Preaviso de ${NOTICE_WEEKS} semanas`, grade: margin < 0.45 && better ? "correcta" : margin < 0.45 ? "razonable" : "grave", competences: ["0623-RA7", "0823-RA1"], key: false,
    feedback: margin < 0.45 ? `Te dejaba ${r2(margin)} €/km después del gasóleo: libera ${d.km} km a la semana para clientes que paguen más.${better ? " Y sabes por tu investigación que hay segmentos que pagan más." : " Pero aún no sabes dónde encontrar algo mejor: investiga antes de soltar."}` : `Te dejaba ${r2(margin)} €/km después del gasóleo: era un cliente rentable. Dejarlo solo compensa si tienes uno claramente mejor esperando.` });
}

// ── La semana ──────────────────────────────────────────────────────────────────────────────────────────────────────

export function marketingCharges(s: CampaignState) {
  for (const id of s.company.growth?.channels ?? []) { const ch = channelById(id)!; charge(s, `Captación: ${ch.name}`, ch.weekly); }
}

/** Avanza el embudo al cerrar la semana. Devuelve los contratos ganados (para las historias). */
export function marketingWeek(s: CampaignState, notes: string[]): Lead[] {
  const g = s.company.growth;
  if (!g) return [];
  const won: Lead[] = [];
  // Estudios terminados.
  for (const st of g.studies.filter((x) => x.readyAbs <= s.abs)) {
    g.research[st.segment] = Math.max(g.research[st.segment] ?? 0, st.level) as 1 | 2;
    if (st.sample) { g.sample = { ...(g.sample ?? {}), [st.segment]: Math.max(g.sample?.[st.segment] ?? 0, st.sample) }; g.review = [...(g.review ?? []), st.segment]; }
    notes.push(`Estudio de mercado terminado: ${segmentById(st.segment)!.name}.`);
    if (st.level === 2) unlock(s, "muestreo");
  }
  g.studies = g.studies.filter((x) => x.readyAbs > s.abs);
  // Contactos que avanzan (los de semanas anteriores).
  for (const l of g.leads.filter((x) => x.nextAbs <= s.abs)) {
    const seg = segmentById(l.segment)!, ch = channelById(l.channel as ChannelId)!;
    const r = stream(s.seed, s.abs, `campana-mk-${l.id}`);
    if (l.stage === "contacto") {
      const rep = Math.min(1.2, Math.max(0.7, s.company.reputation.fiabilidad / 80));
      const p = ch.interest * seg.fit[ch.id] * rep * ((g.research[l.segment] ?? 0) >= 1 ? 1.1 : 1);
      if (r() >= p) { l.stage = "perdido"; l.why = "No le interesa cambiar de transportista ahora."; continue; }
      const why = unmet(s, seg.needs);
      if (why) { l.stage = "perdido"; l.why = `Le interesaba, pero pide ${seg.needsLabel} y no lo ofreces.`; notes.push(`${l.name} se interesó, pero pide ${seg.needsLabel}: no puedes ofrecérselo todavía.`); continue; }
      l.stage = "interes"; l.nextAbs = s.abs + 1; notes.push(`${l.name} está interesado: la semana que viene tendrás que hacerle una propuesta.`);
    } else if (l.stage === "negociacion" && l.offered !== undefined && !l.counter) {
      const max = round2(l.rate * l.limit);
      if (l.startIn && r() >= LATER.patience) { l.stage = "perdido"; l.why = "Necesitaba empezar ya: no podía esperar."; notes.push(`${l.name} no puede esperar ${l.startIn} semanas: se va con otro.`); continue; }
      if (l.offered <= max) { win(s, l); won.push(l); notes.push(`${l.name} acepta tu propuesta: nuevo cliente a ${r2(l.offered)} €/km.`); }
      else if (l.offered <= round2(max * 1.05)) { l.counter = max; l.nextAbs = s.abs + 1; notes.push(`${l.name} hace una contraoferta.`); }
      else { l.stage = "perdido"; l.why = `Tu precio (${r2(l.offered)} €/km) estaba muy por encima de lo que pagaba.`; notes.push(`${l.name} rechaza tu propuesta: demasiado cara.`); }
    }
  }
  // Contactos nuevos de los canales activos (y de las recomendaciones).
  const seg = g.target ? segmentById(g.target) : undefined;
  if (seg && !segmentBlocked(s, seg.id)) {
    const r = stream(s.seed, s.abs, "campana-mk-contactos");
    let n = 0;
    for (const id of g.channels) {
      const ch = channelById(id)!;
      if (unmet(s, ch.requires)) continue;
      const exp = ch.contacts * (id === "prospeccion" && hasSpec(s, "comercial") ? 2 : 1);
      for (let k = 0; k < 3; k++) if (r() < exp - k) { addLead(s, seg, ch.id, n++); }
    }
    const extra = g.boost?.[seg.id] ?? 0;
    if (extra && r() < extra) addLead(s, seg, "recomendacion", n++);
  }
  return won;
}

function addLead(s: CampaignState, seg: Segment, channel: string, i: number) {
  const g = s.company.growth!;
  if (openLeads(s, seg.id) >= seg.size) return;
  const r = stream(s.seed, s.abs, `campana-mk-nuevo-${i}`);
  const used = new Set(g.leads.map((l) => l.name));
  const free = seg.names.filter((x) => !used.has(x));
  if (!free.length) return;
  const name = free[Math.floor(r() * free.length)];
  g.leads.push({ id: `L${s.abs}-${i}`, name, segment: seg.id, channel: channel === "recomendacion" ? "prospeccion" : channel, km: intIn(r, seg.km[0], seg.km[1], 10),
    rate: round2(seg.rate[0] + r() * (seg.rate[1] - seg.rate[0])), limit: round2(seg.limit[0] + r() * (seg.limit[1] - seg.limit[0])), stage: "contacto", nextAbs: s.abs + 1, ...(channel === "recomendacion" ? { why: "Viene recomendado por un cliente." } : {}) });
}

function win(s: CampaignState, l: Lead, price = l.offered!) {
  l.stage = "ganado"; l.offered = price;
  const client = `mk-${l.id}`;
  registerClients({ [client]: l.name });
  s.company.deals.push({ id: client, client, kind: "transporte", km: l.km, rate: price, payWeeks: 4, fromAbs: s.abs + 1 + (l.startIn ?? 0), missed: 0 });
  s.company.relation[client] = 60;
}

// ── Cartas ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export function marketingDecisions(s: CampaignState): Decision[] {
  const g = s.company.growth;
  if (!g) return [];
  const out: Decision[] = [];
  for (const seg of g.review ?? []) {
    const sg = segmentById(seg)!, n = g.sample?.[seg] ?? 5;
    out.push({ id: `mk-revision-${seg}`, key: false, title: `Resultados de las entrevistas: ${sg.name}`,
      prompt: `Has entrevistado a ${n} de las ${sg.size} empresas del segmento. Dicen que la sensibilidad al precio es ${sg.sensitivity} y que lo que más valoran es ${sg.needsLabel ?? "la puntualidad y el precio"}.`,
      hint: "Con pocas entrevistas, ¿cuánto te puedes fiar de lo que dicen? ¿Cómo usarías esos datos al poner precio?",
      data: { seg, n },
      options: [{ id: "orientacion", label: "Usarlo como orientación, con margen de error" }, { id: "exacto", label: "Tomarlo como el dato exacto del mercado" }, { id: "descartar", label: "Descartarlo: son pocas entrevistas" }] });
  }
  for (const l of g.leads) {
    if (l.stage === "interes" && l.nextAbs <= s.abs) {
      const free = freeKm(s), est = estimate(s, l), lvl = g.research[l.segment] ?? 0;
      const margin = (p: number) => eur(l.km * (p - variablePerKm(s.company)));
      out.push({ id: `mk-prop-${l.id}`, key: false, title: `Propuesta para ${l.name}`, data: { lead: l.id },
        prompt: `Necesita ${l.km} km a la semana. Te quedan ${Math.max(0, free).toLocaleString("es-ES")} km libres. ${lvl >= 1 ? `En este segmento se paga entre ${r2(segmentById(l.segment)!.rate[0])} y ${r2(segmentById(l.segment)!.rate[1])} €/km.` : "No has investigado el segmento: no sabes qué suele pagarse."}${est ? ` Según tus entrevistas, aceptaría hasta unos ${r2(est.value)} €/km (±${Math.round(est.error * 100)} %).` : ""}`,
        hint: "Un precio alto deja más margen cada semana, pero puede hacer que lo pierdas. ¿Qué información tienes para decidir?",
        options: [
          { id: "ref", label: `Precio de referencia: ${r2(l.rate)} €/km`, detail: `Te dejaría ${margin(l.rate)} a la semana después del gasóleo.` },
          { id: "alto", label: `Por encima: ${r2(l.rate * 1.08)} €/km` },
          { id: "bajo", label: `Por debajo para asegurarlo: ${r2(l.rate * 0.94)} €/km` },
          ...(est ? [{ id: "estudio", label: `Al límite que indican tus entrevistas: ${r2(est.value * (1 - est.error))} €/km` }] : []),
          { id: "tarde", label: `Precio de referencia, empezando dentro de ${LATER.weeks} semanas`, detail: `Entonces tendrás ${Math.max(0, freeKmAt(s, s.abs + LATER.weeks + 1)).toLocaleString("es-ES")} km libres (cuenta los contratos que acaban). No todos los clientes pueden esperar.` },
          { id: "no", label: "No presentar propuesta" },
        ] });
    }
    if (l.stage === "negociacion" && l.counter && l.nextAbs <= s.abs) out.push({ id: `mk-contra-${l.id}`, key: false, title: `Contraoferta de ${l.name}`, data: { lead: l.id },
      prompt: `Le parece caro: te ofrece ${r2(l.counter)} €/km en vez de los ${r2(l.offered!)} que pediste, para ${l.km} km a la semana.`,
      hint: "¿Cuánto te deja a su precio después del coste variable? ¿Tienes alternativas para esa capacidad?",
      options: [{ id: "aceptar", label: `Aceptar ${r2(l.counter)} €/km` }, { id: "mantener", label: "Mantener tu precio" }] });
  }
  return out;
}

export function decideMarketing(s: CampaignState, d: Decision, op: string) {
  const g = growthOf(s);
  const say = (grade: Grade, feedback: string, competences: string[]) => learn(s, { id: d.id, what: d.title, answer: d.options.find((o) => o.id === op)!.label, grade, feedback, competences, key: false });
  if (d.id.startsWith("mk-revision-")) {
    const seg = String(d.data!.seg), n = Number(d.data!.n);
    g.review = (g.review ?? []).filter((x) => x !== seg);
    say(op === "orientacion" ? "correcta" : op === "exacto" ? "grave" : "razonable", op === "orientacion" ? `Correcto: una muestra de ${n} empresas da una estimación con margen de error (±${n >= 15 ? 2 : 6} % en el juego). Cuanto mayor es la muestra, menor el error, pero más cuesta.` : op === "exacto" ? `Con ${n} entrevistas no tienes el dato exacto: tienes una estimación con error de muestreo. Tratarla como exacta lleva a fijar precios demasiado justos.` : "Pocas entrevistas no son lo mismo que ninguna: dan una orientación útil si la usas con su margen de error.", ["0822-RA4", "0822-RA5"]);
    unlock(s, "muestreo");
    return;
  }
  const l = g.leads.find((x) => x.id === d.data!.lead)!;
  if (d.id.startsWith("mk-prop-")) {
    const est = estimate(s, l), lvl = g.research[l.segment] ?? 0;
    const later = op === "tarde";
    const free = later ? freeKmAt(s, s.abs + LATER.weeks + 1) : freeKm(s), fits = free >= l.km;
    unlock(s, "embudo-comercial");
    if (later) l.startIn = LATER.weeks;
    if (op === "no") { l.stage = "perdido"; l.why = "No le presentaste propuesta."; say(fits ? "razonable" : "correcta", fits ? "Te cabía: has dejado ir un cliente que ya estaba interesado, después de pagar por captarlo." : "No te cabía: mejor no comprometer lo que no puedes cumplir.", ["0823-RA2"]); return; }
    const price = round2(op === "ref" || op === "tarde" ? l.rate : op === "alto" ? l.rate * 1.08 : op === "bajo" ? l.rate * 0.94 : est!.value * (1 - est!.error));
    l.offered = price; l.stage = "negociacion"; l.nextAbs = s.abs + 1;
    const cap = fits ? "" : ` Ojo: solo te quedan ${Math.max(0, free)} km libres; si lo ganas, fallarás a alguien.`;
    const grade: Grade = !fits ? "grave" : op === "estudio" ? "correcta" : op === "alto" ? (est && price > est.value ? "grave" : "razonable") : op === "bajo" ? "razonable" : lvl >= 1 ? "correcta" : "razonable";
    say(grade, (later ? `Propones empezar cuando tendrás sitio: ${fits ? "cuadras captación y capacidad" : "pero ni entonces te cabe"}. A cambio, arriesgas que no pueda esperar.` : op === "estudio" ? "Pones precio con datos: cerca del máximo estimado, menos su margen de error." : op === "alto" ? (est && price > est.value ? "Tus propias entrevistas decían que no pagaría tanto: ignorar tus datos sale caro." : "Pides más de lo habitual sin saber cuánto aguanta: puede salir bien o perderlo.") : op === "bajo" ? "Lo aseguras, pero regalas margen: ese descuento se repite cada semana del contrato." : lvl >= 1 ? "El precio de referencia del segmento: razonable con lo que sabes." : "Precio a ciegas: sin investigar no sabes si es alto o bajo para este cliente.") + cap, ["0823-RA2", "0822-RA5"]);
    return;
  }
  if (d.id.startsWith("mk-contra-")) {
    if (op === "aceptar") { win(s, l, l.counter!); say(l.counter! - variablePerKm(s.company) > 0.5 ? "correcta" : "razonable", `Cierras a ${r2(l.counter!)} €/km: te deja ${eur(l.km * (l.counter! - variablePerKm(s.company)))} a la semana después del gasóleo. Ceder hasta su límite cierra el trato sin perder el cliente.`, ["0824-RA3", "0823-RA2"]); }
    else { l.stage = "perdido"; l.why = "No aceptaste su contraoferta."; say("razonable", "Pierdes un cliente interesado por una diferencia pequeña. Mantener el precio tiene sentido si tienes alternativas mejores para esa capacidad.", ["0824-RA3"]); }
    delete l.counter;
  }
}

export const wonLeads = (s: CampaignState) => (s.company.growth?.leads ?? []).filter((l) => l.stage === "ganado");
export const activeMarketingDeals = (s: CampaignState) => activeDeals(s.company, s.abs).filter((d) => d.id.startsWith("mk-"));
