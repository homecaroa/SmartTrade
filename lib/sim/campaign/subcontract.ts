import { round2 } from "../../learning/money";
import { stream } from "../rng";
import { capacityKm, charge, learn, transportKm, unlock } from "./helpers";
import type { CampaignState, Decision, Grade, SubPolicy } from "./model";
import { SUB_RATE } from "./params";

/**
 * Subcontratación con las reglas 5 (03/12/2026; docs/simulador-campana.md §4 septies).
 *
 * Problema medido (12 campañas, reglas 4): la carta más repetida del juego era «Encargo urgente que no te cabe», 32-36
 * por campaña (26-33 % de todas las decisiones), y siempre con la misma respuesta buena (subcontratar) y la misma
 * explicación. El dueño: «aburre mucho y no se aprende nada».
 *
 * Qué cambia, solo en las partidas nuevas:
 *  1. La primera vez que un urgente no cabe, el jugador fija una POLÍTICA para todos los siguientes. Desde entonces se
 *     aplica sola, sale en el informe de la semana y se cambia en la misión cuando se quiera.
 *  2. Como mucho una vez por nivel (desde el 2.º), un urgente que no cabe llega como DILEMA: tres subcontratistas con
 *     precio, autorización y forma de pago distintos. Uno no tiene autorización de transporte; pagar al contado puede
 *     dejarte sin caja; pagar a 30 días cuesta más por km.
 *  3. Lo que no cabe y no enseña nada ya no interrumpe: lo hace la política y se resume en el informe.
 *
 * Normas, leídas en el BOE: Ley 15/2009, art. 6.1 (respondes ante el cliente aunque lo haga otro, ya en el manual) y
 * LOTT (Ley 16/1987), art. 141.27: es infracción grave «la contratación del transporte con transportistas o
 * intermediarios que no se hallen debidamente autorizados» (leído el 03/12/2026). La probabilidad de inspección y el
 * importe de la sanción del juego son SIMULADOS.
 */
export const SUBCONTRACT = {
  /** «Subcontratar solo si deja margen»: por debajo de esto por km, se propone otra fecha. Decisión de diseño, no medida. */
  minMargin: 0.15,
  /** Desde qué nivel (índice 0 = nivel 1) puede llegar el dilema; en el nivel 1 se fija la política. */
  dilemmaFromLevel: 1,
  inspection: { chance: 0.3, fine: 1_000 },
  /** Diferencias de precio respecto a SUB_RATE (simuladas): el que no tiene autorización suele ser el más barato. */
  price: { unlicensed: -0.12, cash: -0.04, deferred: 0.04 },
};

export const POLICY_LABEL: Record<SubPolicy, string> = {
  sub: "Subcontratarlos siempre que dejen margen",
  "sub-margen": `Subcontratarlos solo si dejan al menos ${SUBCONTRACT.minMargin.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €/km; si no, proponer otra fecha`,
  semana: "Proponer hacerlos la semana siguiente con mis medios",
  rechazar: "Rechazarlos",
};
export const POLICIES = Object.keys(POLICY_LABEL) as SubPolicy[];

const eur = (v: number) => `${Math.round(v).toLocaleString("es-ES")} €`;
const r2 = (v: number) => v.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n = (s: CampaignState, k: string) => Number(s.data[k] ?? 0);
const add = (s: CampaignState, k: string, v: number) => { s.data[k] = round2(n(s, k) + v); };

/** Km libres la semana que viene, contando lo ya aplazado a ella. */
const freeNextWeek = (s: CampaignState) => capacityKm(s.company) - transportKm(s.company, s.abs + 1) - n(s, "nextSpotKm");

/**
 * Lo que pasa con un urgente que no cabe (y deja margen) según la política. «semana» solo se propone si la semana que
 * viene hay sitio: con las reglas 2 se aceptaba aunque no lo hubiera y el urgente fallaba con penalización.
 */
function applyPolicy(s: CampaignState, policy: SubPolicy, km: number, rate: number, later: boolean) {
  const sub = policy === "sub" || (policy === "sub-margen" && rate - SUB_RATE >= SUBCONTRACT.minMargin);
  if (sub) {
    s.data.subSpotRev = round2(n(s, "subSpotRev") + km * rate); charge(s, "Subcontratista para un urgente", km * SUB_RATE);
    add(s, "polSubN", 1); add(s, "polSubRev", km * rate); add(s, "polSubCost", km * SUB_RATE);
    return "sub";
  }
  if (policy !== "rechazar" && later && freeNextWeek(s) >= km) {
    s.data.nextSpotKm = n(s, "nextSpotKm") + km; s.data.nextSpotRev = round2(n(s, "nextSpotRev") + km * rate);
    add(s, "polLaterN", 1);
    return "semana";
  }
  add(s, "passedN", 1); add(s, "passedRev", km * rate);
  return "pasa";
}

interface Sub { name: string; price: number; licensed: boolean; deferred: boolean }
const NAMES = ["Transportes Ruiz e Hijos", "Exprés Mediterráneo", "Furgos Low Cost", "Logística Albufera", "Rutas del Turia", "Trans-Ribera", "Carga Rápida Levante", "Portes Sánchez"];

/** Los tres subcontratistas del dilema (del sorteo de esa oferta; nombres ficticios). */
export function dilemmaSubs(s: CampaignState, id: string): Sub[] {
  const r = stream(s.seed, s.abs, `campana-subdilema-${id}`);
  const names = [...NAMES].sort((a, b) => a.localeCompare(b));
  const pick = () => names.splice(Math.floor(r() * names.length), 1)[0];
  const p = SUBCONTRACT.price;
  // El que no tiene autorización suele ser el más barato (7 de cada 10); si no, está a precio de mercado.
  const unlicensed: Sub = { name: pick(), price: round2(SUB_RATE + (r() < 0.7 ? p.unlicensed : 0)), licensed: false, deferred: false };
  // A veces el que cobra a 30 días es además el más barato de los autorizados: entonces no hay nada que pensar en la caja.
  const cheapDeferred = r() < 0.25;
  const cash: Sub = { name: pick(), price: round2(SUB_RATE + p.cash), licensed: true, deferred: false };
  const deferred: Sub = { name: pick(), price: round2(SUB_RATE + (cheapDeferred ? p.cash - 0.02 : p.deferred)), licensed: true, deferred: true };
  const subs = [unlicensed, cash, deferred];
  for (let i = subs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [subs[i], subs[j]] = [subs[j], subs[i]]; }
  return subs;
}

/**
 * Calificación de cada subcontratista: sin autorización, grave; pagar al contado más de lo que te llega con la caja y
 * la póliza, grave; entre los que quedan, el más barato es la buena y el resto, razonable. La póliza cuenta como
 * liquidez porque sale mucho más barata que el recargo de pagar a 30 días (la primera versión solo miraba la caja y
 * calificaba de grave tirar de una póliza que lo cubría).
 */
const liquidity = (s: CampaignState) => s.company.cash + (s.company.credit?.limit ?? 0);
export function gradeSub(s: CampaignState, subs: Sub[], i: number, km: number): Grade {
  const ok = (x: Sub) => x.licensed && (x.deferred || liquidity(s) - km * x.price >= 0);
  const x = subs[i];
  if (!ok(x)) return "grave";
  const best = Math.min(...subs.filter(ok).map((y) => y.price));
  return x.price <= best ? "correcta" : "razonable";
}

/** Para las estrategias automáticas: la buena elige el subcontratista calificado «correcta»; la mala, el que no tiene autorización. */
export function dilemmaChoice(s: CampaignState, d: Decision, bad: boolean): string {
  const subs = dilemmaSubs(s, d.id), km = Number(d.data!.km);
  const i = bad ? subs.findIndex((x) => !x.licensed) : subs.findIndex((_, k) => gradeSub(s, subs, k, km) === "correcta");
  return i < 0 ? "rechazar" : `sc-${i}`;
}

const subLabel = (x: Sub, km: number, rate: number) =>
  `${x.name}: ${r2(x.price)} €/km · autorización de transporte: ${x.licensed ? "sí, en vigor" : "no consta en el registro"} · cobra ${x.deferred ? "a 30 días" : "al contado"} · te quedan ${eur(km * (rate - x.price))}`;

/**
 * Carta para un urgente que no cabe y deja margen, o null si lo resuelve la política sin preguntar. `later` es el
 * sorteo de siempre de «acepta otra fecha» (el de las reglas 2), para no mover las demás secuencias.
 */
export function subcontractCard(s: CampaignState, base: Pick<Decision, "id" | "key" | "data">, km: number, rate: number, later: boolean, free: number): Decision | null {
  const money = km * rate;
  const head = `Un cliente necesita ${km} km esta semana a ${r2(rate)} €/km (${eur(money)}). Solo te quedan ${Math.max(0, free).toLocaleString("es-ES")} km libres.`;
  const policy = s.company.subPolicy;
  if (!policy) {
    // Si ya hay una carta de política esta semana, los demás urgentes esperan a esa decisión y se resuelven con ella.
    if (s.data.polCard) { s.data.polPend = `${s.data.polPend ?? ""}${km}:${rate}:${later ? 1 : 0};`; return null; }
    s.data.polCard = 1;
    return { ...base, title: "Encargo urgente que no te cabe: ¿qué haces con estos?", data: { ...base.data, mode: "politica" },
    prompt: `${head} Te van a llegar más como este mientras vayas lleno. Decide qué haces con todos: se aplicará sola desde ahora y podrás cambiarla en la misión.`,
    hint: `Un subcontratista autorizado te cobra unos ${r2(SUB_RATE)} €/km. ¿Te deja margen? Si algo sale mal en su viaje, ¿a quién reclama el cliente?`,
    options: POLICIES.map((id) => ({ id, label: POLICY_LABEL[id] })) };
  }
  if (s.level >= SUBCONTRACT.dilemmaFromLevel && !s.data.subDilema) {
    s.data.subDilema = 1;
    const subs = dilemmaSubs(s, base.id);
    return { ...base, title: "Urgente que no cabe: ¿con quién lo subcontratas?", data: { ...base.data, mode: "dilema" },
      prompt: `${head} Esta vez te importa a quién se lo das: tienes tres ofertas. Tu caja ahora: ${eur(s.company.cash)}${s.company.credit ? ` (y una póliza de ${eur(s.company.credit.limit)})` : ""}. El cliente te pagará a 4 semanas.`,
      hint: "¿Qué tienes que comprobar de un subcontratista antes de darle un porte? Si le pagas hoy y cobras dentro de cuatro semanas, ¿te llega la caja? ¿Cuánto te cuesta pagar a 30 días?",
      options: [...subs.map((x, i) => ({ id: `sc-${i}`, label: subLabel(x, km, rate) })), { id: "rechazar", label: "Rechazarlo" }] };
  }
  applyPolicy(s, policy, km, rate, later);
  return null;
}

export function decideSubcontract(s: CampaignState, d: Decision, op: string) {
  const km = Number(d.data!.km), rate = Number(d.data!.rate), mode = String(d.data!.mode);
  const answer = d.options.find((o) => o.id === op)!.label;
  const say = (grade: Grade, feedback: string, competences: string[]) => learn(s, { id: d.id, what: d.title, answer, grade, feedback, competences, key: false });
  unlock(s, "subcontratar");
  if (mode === "politica") {
    const p = op as SubPolicy;
    s.company.subPolicy = p;
    const done = applyPolicy(s, p, km, rate, Number(d.data!.later) === 1);
    // Los urgentes que no cabían y llegaron esta misma semana detrás de esta carta: se les aplica la política elegida.
    const queued = String(s.data.polPend ?? "").split(";").filter(Boolean).map((x) => x.split(":").map(Number));
    for (const [k, r, l] of queued) applyPolicy(s, p, k, r, l === 1);
    s.data.polPend = "";
    const now = done === "sub" ? `Este lo subcontratas: te quedan ${eur(km * (rate - SUB_RATE))}.` : done === "semana" ? "Este lo harás la semana que viene: el cliente acepta." : "Este se va con otro.";
    const why = "Ojo con dos cosas al subcontratar: el cliente contrató contigo y respondes tú de todo el transporte (Ley 15/2009, art. 6.1), y el subcontratista tiene que tener autorización de transporte: contratar con uno que no la tiene es infracción grave también para ti (LOTT, art. 141.27).";
    const grade: Grade = p === "sub" || p === "sub-margen" ? "correcta" : "razonable";
    const intro = grade === "correcta" ? "Política con sentido: capacidad que no tienes, convertida en margen." : p === "semana" ? "Aplazar solo vale si al cliente le sirve y la semana siguiente tienes sitio; subcontratar te dejaba margen seguro." : "Rechazar es prudente, pero dejas pasar un margen seguro.";
    say(grade, `${intro} ${now} ${queued.length ? `También a ${queued.length === 1 ? "otro que te llegó" : `${queued.length} más que te llegaron`} esta semana. ` : ""}A partir de ahora se aplica sola y lo verás en el informe de cada semana. ${why}`, ["0622-RA2", "0622-RA3"]);
    return;
  }
  // dilema
  if (op === "rechazar") { say("razonable", "No arriesgas nada, pero había un subcontratista autorizado que te dejaba margen.", ["0622-RA3"]); return; }
  const subs = dilemmaSubs(s, d.id), i = Number(op.slice(3)), x = subs[i];
  const grade = gradeSub(s, subs, i, km);
  s.data.subSpotRev = round2(n(s, "subSpotRev") + km * rate);
  charge(s, `Subcontratista ${x.name}${x.deferred ? " (a 30 días)" : ""}`, km * x.price, !x.deferred);
  if (!x.licensed) {
    const caught = Number(d.data!.hit) < SUBCONTRACT.inspection.chance;
    if (caught) charge(s, "Sanción por contratar a un transportista sin autorización (importe simulado)", SUBCONTRACT.inspection.fine);
    say(grade, `${caught ? `Inspección: ${eur(SUBCONTRACT.inspection.fine)} de sanción (importe simulado). ` : "Esta vez no hay inspección, pero "}contratar el transporte con quien no está autorizado es infracción grave también para quien lo contrata (LOTT, art. 141.27). Antes de subcontratar se comprueba que tiene autorización en vigor. Y si algo sale mal, respondes tú ante el cliente (Ley 15/2009, art. 6.1).`, ["0622-RA3", "0622-RA1"]);
    return;
  }
  const cost = km * x.price, after = s.company.cash - cost, credit = s.company.credit?.limit ?? 0;
  const deferredOpt = subs.find((y) => y.licensed && y.deferred)!, cashOpt = subs.find((y) => y.licensed && !y.deferred)!;
  // Lo que cuesta pagar a 30 días en vez de al contado, en % de 4 semanas (y su equivalente anual aproximado: × 13).
  const extra = (deferredOpt.price - cashOpt.price) / cashOpt.price;
  const finance = extra > 0 ? ` Pagar a 30 días te cuesta un ${r2(extra * 100)} % más por 4 semanas de plazo: alrededor de un ${Math.round(extra * 13 * 100)} % al año, mucho más caro que una póliza de crédito.` : "";
  if (x.deferred) say(grade, grade === "correcta" ? `Bien: está autorizado y pagas cuando cobras.${extra > 0 ? ` Al contado no te llegaba${credit ? " ni tirando de la póliza" : " la caja"} (te habría dejado en ${eur(s.company.cash - km * cashOpt.price)}).${finance}` : " Además era el más barato."}` : `Autorizado y sin tensión de caja, pero te llegaba para pagar al contado.${finance}`, ["0622-RA3", "0623-RA3"]);
  else say(grade, grade === "correcta" ? `Bien: autorizado y el más barato, y ${after >= 0 ? `la caja aguanta (te quedan ${eur(after)} hasta que cobres dentro de 4 semanas)` : `la póliza lo cubre (quedas en ${eur(after)} de un límite de ${eur(credit)}): sus intereses salen mucho más baratos que el recargo del que cobraba a 30 días`}.` : `Autorizado, pero pagas ${eur(cost)} hoy y cobras dentro de 4 semanas: te deja en ${eur(after)}${credit ? `, por debajo de lo que te deja la póliza (${eur(-credit)})` : ""}. Sin caja no pagas nóminas ni gasóleo; el que cobraba a 30 días era la salida.`, ["0622-RA3", "0623-RA3"]);
}

/** Resumen de la semana de lo que hizo la política (reglas 5). */
export function policyNotes(s: CampaignState, notes: string[]) {
  const subN = n(s, "polSubN"), laterN = n(s, "polLaterN");
  if (subN) notes.push(`Tu política de subcontratación: ${subN === 1 ? "un urgente subcontratado" : `${subN} urgentes subcontratados`} (facturas ${eur(n(s, "polSubRev"))}, el subcontratista cobra ${eur(n(s, "polSubCost"))}: te quedan ${eur(n(s, "polSubRev") - n(s, "polSubCost"))}).`);
  if (laterN) notes.push(`Tu política: ${laterN === 1 ? "un urgente aplazado" : `${laterN} urgentes aplazados`} a la semana que viene.`);
  s.data.polSubN = 0; s.data.polSubRev = 0; s.data.polSubCost = 0; s.data.polLaterN = 0;
}
