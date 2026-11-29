import { round2, sum } from "../../../learning/money";
import { stream } from "../../rng";
import { activeDeals, capacityKm, clientName, learn, relate, remember, transportKm, unlock } from "../helpers";
import type { CampaignState, Deal, Decision, Grade, StoryState } from "../model";
import { SUB_RATE } from "../params";
import { growthOf, unmet, type Req } from "./core";
import { segmentById, segmentBlocked } from "./market";
import { specById } from "./specs";

/**
 * Historias empresariales (reglas 3): episodios con decisiones ramificadas y consecuencias que se quedan en la empresa
 * (contratos, precios, plantilla, permanencias, reputación, marcas en la memoria y segmentos que se abren o se cierran
 * al marketing). Qué episodio llega depende del estado real: capacidad libre, si fallaste al cliente, cuánto pesa en
 * tu facturación y qué especializaciones tienes (abren opciones).
 *
 * Primera historia: «Crecer demasiado rápido». Se dispara cuando ganas tu primer cliente con marketing.
 * Importes, porcentajes y probabilidades: SIMULADOS. Normativa citada: Estatuto de los Trabajadores, art. 15.2 (leído en
 * el BOE el 23/11/2026).
 */
interface StoryOpt {
  id: string; label: string; detail?: string;
  requires?: Req;
  grade: (s: CampaignState, st: StoryState) => Grade;
  feedback: (s: CampaignState, st: StoryState) => string;
  competences: string[];
  apply: (s: CampaignState, st: StoryState) => void;
  /** Episodio siguiente (se decide al llegar la semana, según el estado) y cuántas semanas después; o el desenlace. */
  next?: { episode: string; inWeeks: number };
  outcome?: string;
}
interface Episode { title: (s: CampaignState, st: StoryState) => string; prompt: (s: CampaignState, st: StoryState) => string; hint: string; options: StoryOpt[] }

const eur = (v: number) => `${Math.round(v).toLocaleString("es-ES")} €`;
const pct = (v: number) => `${Math.round(v * 100)} %`;
const dealOf = (s: CampaignState, st: StoryState): Deal | undefined => s.company.deals.find((d) => d.id === st.data.deal && !d.ended);
const freeKm = (s: CampaignState) => capacityKm(s.company) - transportKm(s.company, s.abs);
const name = (st: StoryState) => String(st.data.name);
const extra = (st: StoryState) => Number(st.data.extra);
const half = (st: StoryState) => Math.round(extra(st) / 20) * 10;
/** Peso del cliente en tu facturación semanal (contratos activos). */
export function shareOf(s: CampaignState, st: StoryState): number {
  const all = activeDeals(s.company, s.abs);
  const total = sum(all.map((d) => (d.kind === "transporte" ? d.km! * d.rate! : d.pallets! * d.palletRate!)));
  const mine = sum(all.filter((d) => d.client === st.data.client).map((d) => d.km! * d.rate!));
  return total > 0 ? round2(mine / total) : 0;
}
const diversified = (s: CampaignState, st: StoryState) => s.company.memory.includes("diversifica") || ((s.company.growth?.channels.length ?? 0) > 0 && !segmentBlocked(s, String(st.data.segment))) || new Set(activeDeals(s.company, s.abs).map((d) => d.client)).size >= 6;

const EPISODES: Record<string, Episode> = {
  volumen: {
    title: (_, st) => `${name(st)} quiere crecer contigo… ya`,
    prompt: (s, st) => `${name(st)} está contento con tu servicio y quiere darte el resto de sus rutas: pasaría de ${dealOf(s, st)?.km ?? 0} a ${(dealOf(s, st)?.km ?? 0) + extra(st)} km a la semana desde la semana que viene, al mismo precio. Te quedan unos ${Math.max(0, freeKm(s)).toLocaleString("es-ES")} km libres.`,
    hint: "¿Puedes cumplir todo desde ya? Fallar a un cliente nuevo y grande cuesta más que decirle «por fases». ¿Y si acaba pesando demasiado en tu facturación?",
    options: [
      { id: "todo", label: "Aceptarlo todo desde la semana que viene", competences: ["0622-RA2", "0623-RA7"],
        grade: (s, st) => (freeKm(s) >= extra(st) ? "correcta" : "grave"),
        feedback: (s, st) => (freeKm(s) >= extra(st) ? "Te cabe: llenas capacidad que ya pagas con un cliente que te conoce." : `Solo te quedan ${Math.max(0, freeKm(s))} km libres para ${extra(st)} km más: vas a fallar, y un cliente estratégico no perdona dos semanas seguidas.`),
        apply: (s, st) => { const d = dealOf(s, st); if (d) d.km = d.km! + extra(st); }, next: { episode: "aprieto", inWeeks: 2 } },
      { id: "fases", label: "Proponer crecer por fases: la mitad ahora, el resto cuando tengas capacidad", competences: ["0622-RA2", "0824-RA3"],
        grade: (s, st) => (freeKm(s) >= extra(st) ? "razonable" : freeKm(s) >= half(st) ? "correcta" : "grave"),
        feedback: (s, st) => (freeKm(s) >= extra(st) ? "Prudente, pero te cabía todo: dejas ingresos sobre la mesa." : freeKm(s) >= half(st) ? "Correcto: creces a la velocidad de tu capacidad. Decir «sí, pero por fases» protege tu reputación." : `Ni la mitad te cabe (${Math.max(0, freeKm(s))} km libres para ${half(st)} más): por fases o no, vas a fallar. Antes de comprometerte, haz sitio o di que no.`),
        apply: (s, st) => { const d = dealOf(s, st); if (d) d.km = d.km! + half(st); }, next: { episode: "exclusiva", inWeeks: 3 } },
      { id: "equilibrar", label: "Aceptar la mitad y que tu agente comercial busque más clientes del sector para no depender de él", requires: { specs: ["comercial"] }, competences: ["0623-RA7", "0823-RA3"],
        grade: (s, st) => (freeKm(s) >= half(st) ? "correcta" : "grave"), feedback: (s, st) => (freeKm(s) >= half(st) ? "Creces y diversificas a la vez: tu agente trae más contactos del segmento, para que ningún cliente pese demasiado." : `Buena idea, pero ni la mitad te cabe (${Math.max(0, freeKm(s))} km libres): vas a fallar.`),
        apply: (s, st) => { const d = dealOf(s, st); if (d) d.km = d.km! + half(st); const g = growthOf(s); const seg = String(st.data.segment); g.boost = { ...(g.boost ?? {}), [seg]: round2((g.boost?.[seg] ?? 0) + 0.3) }; remember(s, "diversifica"); }, next: { episode: "exclusiva", inWeeks: 3 } },
      { id: "no", label: "Mantener el volumen actual", competences: ["0623-RA7"],
        grade: (s, st) => (freeKm(s) < half(st) ? "correcta" : "razonable"), feedback: (s, st) => (freeKm(s) < half(st) ? "No te cabía ni la mitad: decir que no a tiempo protege tu servicio y tu reputación, aunque el cliente busque a otro para crecer." : "Evitas el riesgo, pero te cabía crecer al menos por fases: un cliente que quiere crecer y no puede hacerlo contigo buscará a otro."),
        apply: (s, st) => relate(s, String(st.data.client), -15), next: { episode: "rival", inWeeks: 2 } },
    ],
  },
  aprieto: {
    title: (_, st) => `No estás llegando con ${name(st)}`,
    prompt: (s, st) => `Has tenido ${st.data.missed} ${Number(st.data.missed) === 1 ? "semana" : "semanas"} sin servir entero a ${name(st)}. Si se repite, se va. Te quedan ${Math.max(0, freeKm(s))} km libres.`,
    hint: "¿Qué cuesta cada salida: subcontratar (y quién responde), reconocer el límite o contratar? ¿Es una necesidad temporal o va a durar?",
    options: [
      { id: "sub", label: `Subcontratar lo que te sobra (${SUB_RATE.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €/km)`, competences: ["0622-RA3", "0623-RA7"],
        grade: () => "razonable", feedback: (s, st) => `No fallas, pero pagas ${SUB_RATE.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €/km por km que cobras a ${(dealOf(s, st)?.rate ?? 0).toLocaleString("es-ES", { minimumFractionDigits: 2 })}: creces perdiendo dinero en cada km de más. Y respondes tú del servicio aunque lo haga otro (Ley 15/2009, art. 6.1).`,
        apply: (s, st) => { const d = dealOf(s, st); if (d) { d.km = d.km! - extra(st); s.company.deals.push({ ...d, id: `${d.id}-sub`, km: extra(st), sub: true, fromAbs: s.abs }); } }, next: { episode: "exclusiva", inWeeks: 3 } },
      { id: "renegociar", label: "Reconocer el problema y renegociar: la mitad del aumento ahora, el resto más adelante", competences: ["0824-RA3", "0622-RA2"],
        grade: () => "correcta", feedback: () => "Correcto: reconocer a tiempo el límite y renegociar cuesta algo de relación, pero conserva al cliente y tu reputación.",
        apply: (s, st) => { const d = dealOf(s, st); if (d) d.km = d.km! - half(st); relate(s, String(st.data.client), -10); }, next: { episode: "dependencia", inWeeks: 4 } },
      { id: "temporal", label: "Contratar un conductor temporal 8 semanas para el aumento", competences: ["0625-RA2", "0623-RA7"],
        grade: () => "razonable", feedback: () => "Cubres el aumento, pero un contrato por circunstancias de la producción es para picos (como mucho 6 meses: Estatuto de los Trabajadores, art. 15.2). Si el volumen va a durar, la solución es otra.",
        apply: (s) => { (s.company.staff ??= []).push({ id: `temporal-${s.abs}`, name: "Conductor temporal", role: "temporal", contract: "temporal", salaryMonthly: 1_600, startAbs: s.abs, endAbs: s.abs + 7, trialUntilAbs: s.abs, kmBonus: 600, satisfaction: 50 }); }, next: { episode: "dependencia", inWeeks: 4 } },
    ],
  },
  exclusiva: {
    title: (_, st) => `${name(st)} te ofrece un contrato de dos años`,
    prompt: (s, st) => `Has cumplido. Ahora ${name(st)} te ofrece dos años de contrato y un 5 % más de precio, a cambio de exclusividad: no trabajar para otras empresas de su sector (${segmentById(String(st.data.segment))?.name.toLowerCase()}).`,
    hint: "Un contrato largo da seguridad. Pero ¿qué pierdes si no puedes captar más clientes de ese sector? ¿Cuánto pesaría entonces este cliente?",
    options: [
      { id: "si", label: "Aceptar la exclusividad", competences: ["0824-RA3", "0823-RA1"],
        grade: () => "razonable", feedback: (_, st) => `Ganas seguridad y precio, pero te cierras un segmento entero: tu captación ya no podrá buscar clientes de ${segmentById(String(st.data.segment))?.name.toLowerCase()}.`,
        apply: (s, st) => { const d = dealOf(s, st); if (d) { d.rate = round2(d.rate! * 1.05); d.lockedUntilAbs = s.abs + 103; } remember(s, `exclusiva-${st.data.segment}`); unlock(s, "concentracion"); }, next: { episode: "dependencia", inWeeks: 4 } },
      { id: "parcial", label: "Negociar una exclusividad solo de su zona, con un 3 % más y un año", requires: { specs: ["comercial"] }, competences: ["0824-RA3"],
        grade: () => "correcta", feedback: () => "Tu agente comercial negocia un punto medio: el cliente gana seguridad y tú no te cierras el sector.",
        apply: (s, st) => { const d = dealOf(s, st); if (d) { d.rate = round2(d.rate! * 1.03); d.lockedUntilAbs = s.abs + 51; } }, next: { episode: "dependencia", inWeeks: 4 } },
      { id: "no", label: "Rechazar la exclusividad y seguir como hasta ahora", competences: ["0823-RA1", "0623-RA7"],
        grade: (s, st) => (diversified(s, st) ? "correcta" : "razonable"),
        feedback: (s, st) => (diversified(s, st) ? "Mantienes tu libertad comercial, y la estás usando: sigues captando en el sector." : "Mantienes la libertad comercial, pero si no captas otros clientes, renunciar al 5 % no te aporta nada."),
        apply: (s, st) => relate(s, String(st.data.client), -5), next: { episode: "dependencia", inWeeks: 4 } },
    ],
  },
  rival: {
    title: (_, st) => `Otro transportista ronda a ${name(st)}`,
    prompt: (_, st) => `Como no pudiste crecer con ${name(st)}, otro transportista le ha ofrecido hacerle todas las rutas, también las tuyas.`,
    hint: "¿Prefieres un cliente más pequeño, crecer con él aunque sea por fases, o dejarlo ir?",
    options: [
      { id: "fases", label: "Ofrecerle ahora crecer por fases", competences: ["0824-RA3"], grade: () => "correcta", feedback: () => "Recuperas la iniciativa: creces a tu ritmo antes de que lo haga otro.",
        apply: (s, st) => { const d = dealOf(s, st); if (d) d.km = d.km! + half(st); relate(s, String(st.data.client), 10); }, next: { episode: "exclusiva", inWeeks: 3 } },
      { id: "repartir", label: "Aceptar que reparta: tú te quedas con la mitad de lo que hacías", competences: ["0623-RA7"], grade: () => "razonable", feedback: () => "Conservas parte del cliente, con menos ingresos. Compartir proveedor es normal en clientes grandes.",
        apply: (s, st) => { const d = dealOf(s, st); if (d) d.km = Math.max(100, Math.round(d.km! / 20) * 10); }, outcome: "compartido" },
      { id: "soltar", label: "Dejarlo ir", competences: ["0623-RA7"], grade: () => "razonable", feedback: () => "Liberas su capacidad para otros. Tiene sentido si tienes con qué llenarla.",
        apply: (s, st) => { const d = dealOf(s, st); if (d) { d.ended = true; d.toAbs = s.abs; } }, outcome: "perdido" },
    ],
  },
  dependencia: {
    title: (s, st) => `${name(st)} ya es el ${pct(shareOf(s, st))} de tu facturación`,
    prompt: (s, st) => `${name(st)} sabe cuánto depende tu empresa de él (${pct(shareOf(s, st))} de lo que facturas cada semana) y te pide un 8 % de rebaja.`,
    hint: "¿Qué alternativas tienes si se va? Tu poder en la negociación depende de ellas.",
    options: [
      { id: "aceptar", label: "Aceptar la rebaja del 8 %", competences: ["0623-RA7", "0824-RA3"], grade: () => "razonable", feedback: () => "Lo conservas, pero cada semana ganas menos, y has enseñado que presionar funciona.",
        apply: (s, st) => { const d = dealOf(s, st); if (d) d.rate = round2(d.rate! * 0.92); }, outcome: "dependiente" },
      { id: "negarse", label: "Negarte: tu precio es justo", competences: ["0623-RA7", "0824-RA3"],
        grade: (s, st) => (diversified(s, st) ? "correcta" : "grave"),
        feedback: (s, st) => (st.data.left ? `Se va. Sin alternativas, negarte con un cliente que pesa el ${pct(Number(st.data.shareAtNo))} era jugarte la empresa.` : diversified(s, st) ? "Se queda: sabe que tienes alternativas. La diversificación es poder de negociación." : "Esta vez se queda, pero sin alternativas te la has jugado."),
        apply: (s, st) => { st.data.shareAtNo = shareOf(s, st); const keep = stream(s.seed, s.abs, "campana-historia-negarse")() < (diversified(s, st) ? 0.8 : 0.4); if (!keep) { const d = dealOf(s, st); if (d) { d.ended = true; d.toAbs = s.abs; } st.data.left = 1; } }, outcome: "firme" },
      { id: "negociar", label: "Ofrecer un 3 % a cambio de un año de permanencia", requires: { specs: ["comercial"] }, competences: ["0824-RA3"], grade: () => "correcta", feedback: () => "Concedes poco y ganas algo que vale: un año asegurado. Negociar es intercambiar, no solo ceder.",
        apply: (s, st) => { const d = dealOf(s, st); if (d) { d.rate = round2(d.rate! * 0.97); d.lockedUntilAbs = s.abs + 51; } }, outcome: "pacto" },
    ],
  },
  referencia: {
    title: (_, st) => `${name(st)} habla bien de ti`,
    prompt: (s, st) => `${name(st)} solo es el ${pct(shareOf(s, st))} de tu facturación y está contento: se ofrece a recomendarte.${segmentBlocked(s, String(st.data.segment)) ? " Pero firmaste exclusividad en su sector: sus recomendaciones no te sirven allí." : ""}`,
    hint: "La mejor publicidad es un cliente satisfecho. ¿Cómo la aprovechas?",
    options: [
      { id: "caso", label: "Publicar un caso de éxito en tu web y tus redes", requires: { specs: ["marca-digital"] }, competences: ["0827-RA2", "0823-RA4"], grade: () => "correcta", feedback: () => "Un caso de éxito convierte la confianza de un cliente en contactos nuevos por el canal digital.",
        apply: (s, st) => { const g = growthOf(s); const seg = String(st.data.segment); g.boost = { ...(g.boost ?? {}), [seg]: round2((g.boost?.[seg] ?? 0) + 0.4) }; s.company.reputation.fiabilidad = Math.min(100, s.company.reputation.fiabilidad + 3); }, outcome: "referencia" },
      { id: "presentaciones", label: "Pedirle que te presente a otras empresas del sector", competences: ["0823-RA4"], grade: () => "correcta", feedback: () => "Las presentaciones de un cliente satisfecho son los contactos más fáciles de convertir.",
        apply: (s, st) => { const g = growthOf(s); const seg = String(st.data.segment); g.boost = { ...(g.boost ?? {}), [seg]: round2((g.boost?.[seg] ?? 0) + 0.3) }; }, outcome: "referencia" },
      { id: "nada", label: "Agradecérselo y seguir igual", competences: ["0823-RA4"], grade: () => "razonable", feedback: () => "Desaprovechas tu mejor argumento comercial: un cliente que habla bien de ti.", apply: () => {}, outcome: "estable" },
    ],
  },
};

export const STORY_NAMES: Record<string, string> = { crecer: "Crecer demasiado rápido" };
const OUTCOMES: Record<string, string> = { compartido: "Compartes el cliente con otro transportista.", perdido: "Has perdido al cliente.", dependiente: "Conservas al cliente con menos margen.", firme: "Has defendido tu precio.", pacto: "Rebaja pequeña a cambio de permanencia.", referencia: "El cliente te recomienda.", estable: "La relación sigue igual." };
export const outcomeText = (o?: string) => (o ? OUTCOMES[o] ?? o : "");

/** El episodio que toca de verdad depende del estado al llegar la semana. */
function route(s: CampaignState, st: StoryState): string | null {
  if (!dealOf(s, st)) return null;
  if (st.episode === "aprieto" && !Number(st.data.missed)) return "exclusiva";
  if (st.episode === "dependencia" && shareOf(s, st) < 0.3) return "referencia";
  return st.episode;
}

/** Pulso semanal de las historias: disparar, contar fallos y preparar el episodio que llega. */
export function storiesWeek(s: CampaignState, won: { id: string; name: string; segment: string; km: number }[], notes: string[]) {
  const g = s.company.growth;
  if (!g) return;
  if (won.length && !g.stories.some((x) => x.id === "crecer")) {
    const l = won[0];
    g.stories.push({ id: "crecer", episode: "volumen", status: "activa", dueAbs: s.abs + 3, choices: [], data: { deal: `mk-${l.id}`, client: `mk-${l.id}`, name: l.name, segment: l.segment, base: l.km, extra: Math.round((l.km * 2) / 10) * 10, missed: 0 } });
    unlock(s, "crecimiento");
  }
  for (const st of g.stories.filter((x) => x.status === "activa")) {
    const d = dealOf(s, st);
    if (d && d.missed > 0) st.data.missed = Number(st.data.missed) + 1;
    if (!d) { st.status = "terminada"; st.outcome = "perdido"; remember(s, `historia-${st.id}-perdido`); notes.push(`Historia «${STORY_NAMES[st.id]}»: ${name(st)} ya no trabaja contigo.`); }
  }
}

export function storyDecisions(s: CampaignState): Decision[] {
  const out: Decision[] = [];
  for (const st of s.company.growth?.stories ?? []) {
    if (st.status !== "activa" || st.dueAbs > s.abs) continue;
    // El episodio que llega se decide ahora, con el estado de la empresa de esta semana.
    const routed = route(s, st);
    if (!routed) continue;
    st.episode = routed;
    const ep = EPISODES[st.episode];
    const open = ep.options.filter((o) => !unmet(s, o.requires));
    const locked = ep.options.filter((o) => unmet(s, o.requires)).map((o) => specById(o.requires?.specs?.[0] ?? "")?.name).filter(Boolean);
    out.push({ id: `hist-${st.id}-${st.episode}`, key: true, title: ep.title(s, st), data: { story: st.id, episode: st.episode },
      prompt: `${ep.prompt(s, st)}${locked.length ? ` (Con «${[...new Set(locked)].join("» o «")}» tendrías otra opción.)` : ""}`, hint: ep.hint,
      options: open.map((o) => ({ id: o.id, label: o.label, ...(o.detail ? { detail: o.detail } : {}) })) });
  }
  return out;
}

export function decideStory(s: CampaignState, d: Decision, op: string) {
  const st = s.company.growth!.stories.find((x) => x.id === d.data!.story)!;
  const o = EPISODES[st.episode].options.find((x) => x.id === op)!;
  o.apply(s, st);
  st.choices.push({ episode: st.episode, option: op, abs: s.abs });
  learn(s, { id: d.id, what: `${STORY_NAMES[st.id]}: ${d.title}`, answer: o.label, grade: o.grade(s, st), feedback: o.feedback(s, st), competences: o.competences, key: true });
  if (o.next) { st.episode = o.next.episode; st.dueAbs = s.abs + o.next.inWeeks; }
  else { st.status = "terminada"; st.outcome = st.data.left ? "perdido" : o.outcome; remember(s, `historia-${st.id}-${st.outcome}`); }
  unlock(s, "concentracion");
}

export const storyClientName = (st: StoryState) => clientName(String(st.data.client));
