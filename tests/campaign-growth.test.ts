import { describe, expect, it } from "vitest";
import { apply, balanceGap, capacityKm, levelDef, newCampaign, nextLevel, restore, toSave } from "@/lib/sim/campaign/engine";
import { growthOn, GROWTH } from "@/lib/sim/campaign/growth/core";
import { CHANNELS, estimate, freeKmAt, knowledge, LATER, NOTICE_WEEKS, SEGMENTS, segmentById, STUDIES } from "@/lib/sim/campaign/growth/market";
import { SPECS, specBlocked, specById } from "@/lib/sim/campaign/growth/specs";
import { shareOf } from "@/lib/sim/campaign/growth/stories";
import { manualById } from "@/lib/sim/campaign/manual";
import type { Action, CampaignState, Lead } from "@/lib/sim/campaign/model";
import { CAMPAIGN_VERSION } from "@/lib/sim/campaign/params";
import { parseCampaignSave } from "@/lib/sim/campaign/save";
import { playCampaign, type GrowthPolicy, type Plan } from "@/lib/sim/campaign/strategies";
import { COMPETENCE_LABELS } from "@/lib/sim/competences";

/**
 * Crecimiento (reglas 3, 25/11/2026; docs/simulador-campana.md §4 quinquies): marketing, especialización e historias
 * conectados. Determinismo, persistencia, migraciones, casos límite y combinaciones entre sistemas.
 */
const SEED = 3 * 7919;
const P9 = ["equilibrio", "urbana", "poliza", "experta", "cruzado", "prevencion", "servicio", "leasing", "fijo"] as Plan;
const DIST: GrowthPolicy = { segment: "distribucion", study: "entrevistas-5", channels: ["prospeccion"], specs: [], price: "estudio", replace: true, story: { volumen: "auto", exclusiva: "no", dependencia: "negarse", rival: "fases", referencia: "presentaciones" } };

/** Empresa al empezar el nivel 4 (cuando se abre el crecimiento). */
function atLevel4(seed = SEED, version = CAMPAIGN_VERSION): CampaignState {
  let s = playCampaign(seed, ["equilibrio", "urbana", "poliza"], false, version).state;
  s = nextLevel(s);
  s = apply(s, { t: "empezar" });
  // Como haría el jugador: contrata primero a la conductora (decisión del nivel 4).
  if (s.pending.some((d) => d.id === "conductor")) s = apply(s, { t: "decidir", id: "conductor", opcion: "marta" });
  return s;
}
const ensure = (s: CampaignState) => (s.company.growth ??= { research: {}, studies: [], channels: [], leads: [], specs: [], stories: [] });
const act = (s: CampaignState, a: Action) => apply(s, a);
const closeWeek = (x: CampaignState) => { const w = x.abs; while (x.abs === w && x.status === "jugando") x = x.pending.length ? apply(x, { t: "decidir", id: x.pending[0].id, opcion: x.pending[0].options.at(-1)!.id }) : apply(x, { t: "cerrar" }); return x; };
const lead = (over: Partial<Lead>): Lead => ({ id: "T1", name: "Cliente de prueba (ficticio)", segment: "distribucion", channel: "prospeccion", km: 200, rate: 1.05, limit: 1.04, stage: "interes", nextAbs: 0, ...over });

describe("versión, persistencia y migración", () => {
  // Hasta el 02/12/2026 las campañas nuevas usaban las reglas 3; las 4 solo corrigen dos fallos (indemnización del
  // temporal y nombres repetidos) y mantienen el crecimiento, que sigue abriéndose en el nivel 4.
  it("las campañas nuevas usan las reglas 4; el crecimiento solo se abre en el nivel 4", () => {
    expect(CAMPAIGN_VERSION).toBe(6);
    const s = apply(newCampaign(1), { t: "empezar" });
    expect(growthOn(s)).toBe(false);
    expect(() => apply(s, { t: "estrategia", accion: "segmento", id: "distribucion" })).toThrow(/nivel 4/);
    expect(growthOn(atLevel4())).toBe(true);
    expect(GROWTH.fromLevel).toBe(3);
  }, 60_000);
  it("una campaña de reglas 3 que no usa la estrategia no lleva estado de crecimiento (y juega como las reglas 2)", () => {
    const v3 = playCampaign(SEED, P9, false, 3).state, v2 = playCampaign(SEED, P9, false, 2).state;
    expect(v3.company.growth).toBeUndefined();
    expect(v3.company.cash).toBe(v2.company.cash);
    expect(JSON.stringify(v3.logs)).toBe(JSON.stringify(v2.logs));
  }, 120_000);
  it("las reglas 1 y 2 no aceptan acciones de estrategia", () => {
    for (const v of [1, 2]) expect(() => apply(atLevel4(SEED, v), { t: "estrategia", accion: "segmento", id: "distribucion" })).toThrow(/reglas sin estrategia/);
  }, 60_000);
  it("determinismo: misma semilla, acciones y versión, mismo resultado; y la partida guardada se reconstruye idéntica", () => {
    const a = playCampaign(SEED, P9, false, 3, DIST), b = playCampaign(SEED, P9, false, 3, DIST);
    expect(JSON.stringify(a.state)).toBe(JSON.stringify(b.state));
    expect(a.state.company.growth?.leads.length).toBeGreaterThan(0);
    const file = JSON.parse(JSON.stringify(toSave(SEED, a.levels, new Date(0), 3)));
    const p = parseCampaignSave(file);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    const r = restore(p.save);
    expect(r.dropped).toBe(0);
    expect(JSON.stringify(r.state)).toBe(JSON.stringify(a.state));
  }, 120_000);
  it("validación con Zod: rechaza archivos dañados, sin versión son reglas 1, y una versión desconocida avisa", () => {
    expect(parseCampaignSave({ app: "otra", seed: 1, levels: [] }).ok).toBe(false);
    expect(parseCampaignSave({ app: "smartrade-campana", seed: 1, levels: [[{ t: "volar" }]] }).ok).toBe(false);
    expect(parseCampaignSave({ app: "smartrade-campana", seed: 1, levels: [[{ t: "estrategia", accion: "hackear", id: "x" }]] }).ok).toBe(false);
    const old = parseCampaignSave({ app: "smartrade-campana", seed: 1, levels: [[{ t: "empezar" }]] });
    expect(old.ok && old.save.version).toBe(1);
    const future = parseCampaignSave({ app: "smartrade-campana", version: 99, seed: 1, levels: [] });
    expect(future.ok && future.warning).toMatch(/no conoce/);
  });
});

describe("marketing", () => {
  it("investigar revela el segmento por niveles y cuesta dinero y semanas", () => {
    let s = atLevel4();
    const seg = segmentById("distribucion")!;
    expect(knowledge(s, seg).rate).toBe("desconocido");
    s = act(s, { t: "estrategia", accion: "investigar", id: "distribucion", opcion: "secundaria" });
    expect(s.charges.some((c) => c.amount === STUDIES.secundaria.cost)).toBe(true);
    expect(() => act(s, { t: "estrategia", accion: "investigar", id: "distribucion", opcion: "secundaria" })).toThrow(/en marcha/);
    s = closeWeek(s);
    expect(knowledge(s, seg).level).toBe(1);
    expect(knowledge(s, seg).sensitivity).toMatch(/entrevistas/);
  }, 60_000);
  it("sin segmento ni canal no hay contactos; con ellos, sí (decisión del jugador)", () => {
    let a = atLevel4(), b = atLevel4();
    a = act(a, { t: "estrategia", accion: "segmento", id: "distribucion" });
    for (let i = 0; i < 6; i++) a = closeWeek(a);
    expect(a.company.growth?.leads.length ?? 0).toBe(0);
    b = act(b, { t: "estrategia", accion: "segmento", id: "distribucion" });
    b = act(b, { t: "estrategia", accion: "canal", id: "prospeccion" });
    for (let i = 0; i < 6; i++) b = closeWeek(b);
    expect(b.company.growth!.leads.length).toBeGreaterThan(0);
    expect(b.logs.at(-1)!.other).toBeGreaterThanOrEqual(CHANNELS[0].weekly);
  }, 60_000);
  it("el canal digital exige la especialización y la especialización exige la mejora web (no se duplica)", () => {
    const s = atLevel4();
    expect(() => act(s, { t: "estrategia", accion: "canal", id: "digital" })).toThrow(/Marca y presencia digital/);
    expect(specBlocked(s, specById("marca-digital")!)).toMatch(/Web y teléfono comercial/);
  }, 60_000);
  it("una propuesta dentro del límite del cliente se convierte en contrato; empezar más tarde retrasa el contrato", () => {
    const base = atLevel4();
    const run = (offered: number, startIn?: number) => {
      const s = structuredClone(base);
      s.company.growth = { research: {}, studies: [], channels: [], leads: [lead({ stage: "negociacion", offered, nextAbs: s.abs, ...(startIn ? { startIn } : {}) })], specs: [], stories: [] };
      return closeWeek(s);
    };
    const ok = run(1.05);
    const l = ok.company.growth!.leads[0];
    expect(l.stage).toBe("ganado");
    const d = ok.company.deals.find((x) => x.id === "mk-T1")!; expect(d.rate).toBe(1.05); expect(d.fromAbs).toBe(base.abs + 1);
    // Con empezar más tarde, unos esperan y otros no (paciencia simulada): se busca uno que espere.
    const lates = Array.from({ length: 20 }, (_, i) => { const x = structuredClone(base); x.company.growth = { research: {}, studies: [], channels: [], leads: [lead({ id: `D${i}`, stage: "negociacion", offered: 1.05, nextAbs: x.abs, startIn: LATER.weeks })], specs: [], stories: [] }; return closeWeek(x); });
    const waited = lates.find((x) => x.company.growth!.leads[0].stage === "ganado")!;
    expect(waited.company.deals.find((x) => x.id.startsWith("mk-D"))!.fromAbs).toBe(base.abs + 1 + LATER.weeks);
    expect(lates.some((x) => /no podía esperar/.test(x.company.growth!.leads[0].why ?? ""))).toBe(true);
    expect(run(1.3).company.growth!.leads[0].stage).toBe("perdido");
    const counter = run(1.05 * 1.04 * 1.03).company.growth!.leads[0];
    expect(counter.counter).toBeCloseTo(1.05 * 1.04, 2);
  }, 60_000);
  it("un interesado de un segmento cuyas necesidades no cubres se pierde y dice por qué", () => {
    const base = atLevel4();
    const outs = Array.from({ length: 30 }, (_, i) => { const s = structuredClone(base); s.company.growth = { research: {}, studies: [], channels: [], leads: [lead({ id: `E${i}`, segment: "ecommerce", stage: "contacto", nextAbs: s.abs })], specs: [], stories: [] }; return closeWeek(s).company.growth!.leads[0]; });
    expect(outs.some((l) => l.stage === "interes")).toBe(false);
    expect(outs.some((l) => /pide reparto a domicilio/.test(l.why ?? ""))).toBe(true);
  }, 60_000);
  it("las entrevistas dan una estimación con su error de muestreo: con 15 empresas el error es menor", () => {
    const s = atLevel4();
    s.company.growth = { research: { distribucion: 2 }, sample: { distribucion: 5 }, studies: [], channels: [], leads: [], specs: [], stories: [] };
    const l = lead({});
    const e5 = estimate(s, l)!;
    s.company.growth.sample = { distribucion: 15 };
    const e15 = estimate(s, l)!;
    expect(e5.error).toBeGreaterThan(e15.error);
    expect(Math.abs(e15.value - l.rate * l.limit)).toBeLessThanOrEqual(l.rate * l.limit * e15.error + 0.01);
  }, 60_000);
  it("cartera: dejar a un cliente le pone fecha de fin con preaviso; con permanencia no se puede", () => {
    let s = atLevel4();
    const d = s.company.deals.find((x) => x.kind === "transporte" && !x.sub && x.toAbs === undefined)!;
    const free0 = freeKmAt(s, s.abs + NOTICE_WEEKS + 1);
    s = act(s, { t: "estrategia", accion: "cartera", id: d.id });
    expect(s.company.deals.find((x) => x.id === d.id)!.toAbs).toBe(s.abs + NOTICE_WEEKS - 1);
    expect(freeKmAt(s, s.abs + NOTICE_WEEKS + 1)).toBe(free0 + d.km!);
    expect(() => act(s, { t: "estrategia", accion: "cartera", id: d.id })).toThrow(/fecha de fin/);
    const t = atLevel4(); const x = t.company.deals.find((y) => y.kind === "transporte" && !y.sub && y.toAbs === undefined)!; x.lockedUntilAbs = t.abs + 10;
    expect(() => act(t, { t: "estrategia", accion: "cartera", id: x.id })).toThrow(/permanencia/);
  }, 60_000);
});

describe("especialización", () => {
  it("abre posibilidades reales y limita: la última milla abre las tiendas online y quita km; excluye las rutas regionales", () => {
    let s = atLevel4();
    const cap0 = capacityKm(s.company);
    const um = specById("ultima-milla")!;
    expect(specBlocked(s, um)).toBeNull();
    s.company.cash = 50_000;
    s = act(s, { t: "estrategia", accion: "especializar", id: "ultima-milla" });
    expect(capacityKm(s.company)).toBeLessThan(cap0);
    expect(specBlocked(s, specById("regional")!)).toMatch(/Incompatible|vehículos/);
    // Y al revés: con las rutas regionales, la última milla queda excluida.
    const r = atLevel4(); r.company.cash = 50_000; r.company.vehicles.push({ ...r.company.vehicles[0], id: "otra" });
    const r2 = act(r, { t: "estrategia", accion: "especializar", id: "regional" });
    expect(specBlocked(r2, specById("ultima-milla")!)).toMatch(/Incompatible/);
    expect(() => act(s, { t: "estrategia", accion: "especializar", id: "ultima-milla" })).toThrow(/Ya la tienes/);
    // Ahora un interesado de tiendas online ya no se pierde por necesidades.
    s.company.growth!.leads.push(lead({ id: "U1", segment: "ecommerce", stage: "contacto", nextAbs: s.abs }));
    const after = closeWeek(s).company.growth!.leads.find((l) => l.id === "U1")!;
    expect(after.why ?? "").not.toMatch(/pide reparto/);
  }, 60_000);
  it("el agente comercial no es un sueldo fijo: cobra comisión solo sobre los clientes de marketing", () => {
    let s = atLevel4();
    s = act(s, { t: "estrategia", accion: "especializar", id: "comercial" });
    expect((s.company.staff ?? []).some((p) => p.role === "comercial")).toBe(false);
    let x = closeWeek(s);
    expect(x.logs.at(-1)!.notes.some((n) => n.includes("Comisión"))).toBe(false);
    s.company.deals.push({ id: "mk-Z", client: "mk-Z", kind: "transporte", km: 100, rate: 1, payWeeks: 4, fromAbs: s.abs, missed: 0 });
    x = closeWeek(s);
    expect(x.logs.at(-1)!.notes.some((n) => n.includes("Comisión") && n.includes("8 €"))).toBe(true);
  }, 60_000);
  it("cada especialización tiene coste o limitación, desbloqueos y un concepto del Manual; las competencias tienen nombre", () => {
    for (const sp of SPECS) { expect(sp.unlocks.length).toBeGreaterThan(0); expect(sp.limits.length).toBeGreaterThan(0); expect(manualById(sp.concept)).toBeDefined(); for (const c of sp.competences) expect(COMPETENCE_LABELS[c]).toBeDefined(); }
    for (const ch of CHANNELS) { expect(manualById(ch.concept)).toBeDefined(); for (const c of ch.competences) expect(COMPETENCE_LABELS[c]).toBeDefined(); }
    for (const seg of SEGMENTS) expect(seg.size).toBeGreaterThan(0);
  });
});

describe("historias y combinaciones entre sistemas", () => {
  /** Estado con la historia en su primer episodio, a punto de decidir. */
  function storyState(specs: string[] = []) {
    let s = atLevel4();
    s.company.cash = 50_000;
    for (const sp of specs) s = act(s, { t: "estrategia", accion: "especializar", id: sp });
    ensure(s).leads.push(lead({ id: "W1", stage: "negociacion", offered: 1.0, nextAbs: s.abs, km: 200 }));
    s = closeWeek(s);
    for (let i = 0; i < 6 && !s.pending.some((d) => d.id.startsWith("hist-")); i++) s = closeWeek(s);
    return s;
  }
  it("ganar un cliente con marketing dispara la historia; la especialización abre opciones nuevas en ella", () => {
    const plain = storyState(), withRep = storyState(["comercial"]);
    const d0 = plain.pending.find((d) => d.id === "hist-crecer-volumen")!, d1 = withRep.pending.find((d) => d.id === "hist-crecer-volumen")!;
    expect(d0).toBeDefined();
    expect(d0.options.map((o) => o.id)).not.toContain("equilibrar");
    expect(d0.prompt).toMatch(/Agente comercial/);
    expect(d1.options.map((o) => o.id)).toContain("equilibrar");
  }, 120_000);
  it("las decisiones dejan consecuencias: aceptar todo sube el contrato; la exclusividad cierra el segmento al marketing", () => {
    let s = storyState();
    const deal = () => s.company.deals.find((x) => x.id === "mk-W1")!;
    const km0 = deal().km!;
    s = act(s, { t: "decidir", id: "hist-crecer-volumen", opcion: "todo" });
    expect(deal().km).toBeGreaterThan(km0);
    // Saltamos al episodio de exclusividad y la aceptamos.
    const st = s.company.growth!.stories[0]; st.episode = "exclusiva"; st.dueAbs = s.abs; s.pending = [];
    s = closeWeek(s);
    const ex = s.pending.find((d) => d.id === "hist-crecer-exclusiva")!;
    expect(ex).toBeDefined();
    {
      s = act(s, { t: "decidir", id: ex.id, opcion: "si" });
      expect(s.company.memory).toContain("exclusiva-distribucion");
      expect(deal().lockedUntilAbs).toBeGreaterThan(s.abs + 50);
      s = act(s, { t: "estrategia", accion: "segmento", id: "distribucion" });
      s = act(s, { t: "estrategia", accion: "canal", id: "prospeccion" });
      const n0 = s.company.growth!.leads.length;
      for (let i = 0; i < 5; i++) s = closeWeek(s);
      expect(s.company.growth!.leads.filter((l) => l.segment === "distribucion").length).toBe(n0);
    }
  }, 120_000);
  it("el último episodio depende de cuánto pesa el cliente en tu facturación", () => {
    const s = storyState();
    const st = s.company.growth!.stories[0];
    expect(shareOf(s, st)).toBeGreaterThan(0);
    expect(shareOf(s, st)).toBeLessThan(1);
  }, 120_000);
});

describe("equilibrio y contabilidad (estrategias automáticas)", () => {
  it("el balance cuadra en cada acción con marketing, especialización e historias", () => {
    for (const gp of [DIST, { ...DIST, segment: "ecommerce", specs: ["ultima-milla"], study: "secundaria", price: "ref" as const }, { ...DIST, specs: ["comercial"], price: "ref" as const }]) {
      const { levels } = playCampaign(SEED, P9, false, 3, gp);
      let s = newCampaign(SEED, 3);
      levels.forEach((acts, i) => { if (i > 0) s = nextLevel(s); for (const a of acts) { s = apply(s, a); expect(balanceGap(s)).toBe(0); for (const d of s.company.deals) { expect(d.km ?? 0).toBeGreaterThanOrEqual(0); expect(d.pallets ?? 0).toBeGreaterThanOrEqual(0); } } });
    }
  }, 300_000);
  it("nivel 5: lo que falta para Hiper nunca supera el propio acuerdo (antes salían km negativos y se descuadraba el balance)", () => {
    // Caso límite del 25/11/2026: si ya ibas por encima de tu capacidad (un cliente de marketing grande), el reparto de
    // Hiper quedaba con km negativos. Se provoca a propósito justo cuando el nivel pregunta por la capacidad.
    const { levels } = playCampaign(SEED, P9.slice(0, 5) as unknown as Plan, false, 3);
    let s = newCampaign(SEED, 3);
    for (let i = 0; i < 4; i++) { if (i > 0) s = nextLevel(s); for (const a of levels[i]) s = apply(s, a); }
    s = nextLevel(s);
    for (const a of levels[4]) { if (s.pending.some((d) => d.id === "capacidad")) break; s = apply(s, a); }
    const before = s.logs.length ? structuredClone(s) : s;
    before.company.deals.push({ id: "mk-enorme", client: "mk-enorme", kind: "transporte", km: 5_000, rate: 1, payWeeks: 4, fromAbs: 1, missed: 0 });
    const d = levelDef(4).decisionsAt(before).find((x) => x.id === "capacidad");
    expect(d).toBeDefined();
    expect(Number(d!.data!.shortKm)).toBeLessThanOrEqual(500);
    before.pending = [d!];
    const after = apply(before, { t: "decidir", id: "capacidad", opcion: "externo" });
    for (const x of after.company.deals) expect(x.km ?? 0).toBeGreaterThanOrEqual(0);
    expect(balanceGap(closeWeek(after))).toBe(0);
  }, 120_000);
  it("hay varias estrategias viables: buscar clientes con datos mejora a no hacerlo, y no hacerlo sigue siendo viable", () => {
    // Medido de nuevo el 29/11/2026 en 12 semillas (docs §4 quinquies): caja + activo medio, sin marketing 53.483 €;
    // distribución con datos 71.101 €; agente comercial 64.353 €. Aquí, 4 semillas para que la prueba sea rápida.
    const worth = (gp?: GrowthPolicy) => [1, 2, 3, 4].map((k) => playCampaign(k * 7919, P9, false, 3, gp).state).map((s) => (s.status === "quiebra" ? -1e9 : s.company.cash + s.company.assets)).reduce((a, b) => a + b, 0);
    const none = worth(), dist = worth(DIST);
    expect(none).toBeGreaterThan(0);
    expect(dist).toBeGreaterThan(none);
  }, 300_000);
  it("el retraso de inicio de una propuesta usa la capacidad libre en esa fecha", () => {
    const s = atLevel4();
    expect(freeKmAt(s, s.abs + LATER.weeks + 1)).toBeGreaterThanOrEqual(capacityKm(s.company) - 5_000);
  }, 60_000);
});

// 02/12/2026: el bot de «tiendas online» captaba antes de tener la última milla y perdía a los interesados por «pide
// reparto a domicilio y no lo ofreces»; por eso esa estrategia parecía peor que no hacer marketing. Ahora no capta un
// segmento hasta poder servirlo, y puede comprar la web para abrir el canal digital.
describe("bot de tiendas online", () => {
  it("no pierde interesados por no ofrecer la última milla, y consigue clientes por el canal digital", () => {
    const ON: GrowthPolicy = { ...DIST, segment: "ecommerce", channels: ["digital", "prospeccion"], specs: ["ultima-milla", "marca-digital"], study: "secundaria", price: "ref", upgrades: ["web"] };
    let ganados = 0;
    for (let i = 1; i <= 12; i++) { const sd = i * 7919; // las 12 campañas de la medición (docs/simulador-campana.md)
      const g = playCampaign(sd, P9, false, CAMPAIGN_VERSION, ON).state.company.growth!;
      expect(g.leads.filter((l) => l.why?.includes("no lo ofreces"))).toEqual([]);
      ganados += g.leads.filter((l) => l.stage === "ganado").length;
    }
    expect(ganados).toBeGreaterThan(0);
  }, 300_000);
});
