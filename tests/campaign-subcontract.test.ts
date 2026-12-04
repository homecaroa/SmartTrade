import { describe, expect, it } from "vitest";
import { apply, newCampaign, restore, toSave, transportKm, capacityKm } from "@/lib/sim/campaign/engine";
import type { CampaignState } from "@/lib/sim/campaign/model";
import { SUB_RATE } from "@/lib/sim/campaign/params";
import { parseCampaignSave } from "@/lib/sim/campaign/save";
import { playCampaign, type Plan } from "@/lib/sim/campaign/strategies";
import { dilemmaSubs, gradeSub, subcontractCard } from "@/lib/sim/campaign/subcontract";

/**
 * Subcontratación con las reglas 5 (03/12/2026; docs/simulador-campana.md §4 septies). Medido con las reglas 4: «Encargo
 * urgente que no te cabe» salía 32-36 veces por campaña, siempre con la misma respuesta buena.
 */
const SEEDS = [1, 2, 3, 4, 5, 6].map((i) => i * 7919);
const P9 = ["equilibrio", "urbana", "poliza", "experta", "cruzado", "prevencion", "servicio", "leasing", "fijo"] as Plan;
const isPolicy = (what: string) => /qué haces con estos/.test(what);
const isDilemma = (what: string) => /con quién lo subcontratas/.test(what);

describe("reglas 5: política y dilema de subcontratación", () => {
  const runs = SEEDS.map((sd) => ({ v4: playCampaign(sd, P9, false, 4).state, v5: playCampaign(sd, P9, false, 5).state }));

  it("las reglas 4 no cambian: ni política ni dilema", () => {
    for (const { v4 } of runs) {
      expect(v4.company.subPolicy).toBeUndefined();
      expect(v4.learning.some((r) => isPolicy(r.what) || isDilemma(r.what))).toBe(false);
    }
  });

  it("con las reglas 5 la política se decide una vez y la carta repetida desaparece", () => {
    for (const { v4, v5 } of runs) {
      expect(v5.learning.filter((r) => isPolicy(r.what))).toHaveLength(1);
      expect(v5.learning.some((r) => r.what === "Encargo urgente que no te cabe")).toBe(false);
      expect(v5.company.subPolicy).toBe("sub");
      // Medido el 03/12/2026: ~36 cartas por campaña con las reglas 4, ~8 con las 5 (una de política y como mucho un dilema por nivel).
      const before = v4.learning.filter((r) => r.what === "Encargo urgente que no te cabe").length;
      const after = v5.learning.filter((r) => isPolicy(r.what) || isDilemma(r.what)).length;
      expect(after).toBeLessThanOrEqual(1 + P9.length - 1);
      expect(after).toBeLessThan(before / 2);
    }
  });

  it("como mucho un dilema por nivel y nunca en el nivel 1", () => {
    for (const { v5 } of runs) {
      const byLevel = new Map<number, number>();
      for (const r of v5.learning.filter((x) => isDilemma(x.what))) byLevel.set(r.level, (byLevel.get(r.level) ?? 0) + 1);
      expect(byLevel.get(0)).toBeUndefined();
      for (const n of byLevel.values()) expect(n).toBe(1);
      expect(byLevel.size).toBeGreaterThan(3);
    }
  });

  it("la política aplicada sola sale en el informe de la semana", () => {
    for (const { v5 } of runs) expect(v5.logs.some((l) => l.notes.some((n) => /Tu política de subcontratación/.test(n)))).toBe(true);
  });

  it("en el dilema salen las dos formas de pago como buena según la liquidez (no siempre la misma respuesta)", () => {
    const good = runs.flatMap(({ v5 }) => v5.learning.filter((r) => isDilemma(r.what) && r.grade === "correcta").map((r) => /a 30 días/.test(r.answer)));
    expect(good.length).toBeGreaterThan(20);
    expect(good.some((x) => x)).toBe(true);
    expect(good.some((x) => !x)).toBe(true);
  });
});

describe("dilema: subcontratistas y calificación", () => {
  const started = () => apply(newCampaign(7919, 5), { t: "empezar" });

  it("tres subcontratistas, exactamente uno sin autorización, uno a 30 días, nombres distintos y deterministas", () => {
    const s = started();
    for (let k = 0; k < 40; k++) {
      const subs = dilemmaSubs(s, `urgente-x-${k}`);
      expect(subs).toHaveLength(3);
      expect(subs.filter((x) => !x.licensed)).toHaveLength(1);
      expect(subs.filter((x) => x.licensed && x.deferred)).toHaveLength(1);
      expect(new Set(subs.map((x) => x.name)).size).toBe(3);
      expect(dilemmaSubs(s, `urgente-x-${k}`)).toEqual(subs);
    }
  });

  const subs = [
    { name: "A", price: SUB_RATE - 0.12, licensed: false, deferred: false },
    { name: "B", price: SUB_RATE - 0.04, licensed: true, deferred: false },
    { name: "C", price: SUB_RATE + 0.04, licensed: true, deferred: true },
  ];
  const withCash = (cash: number, limit?: number): CampaignState => { const s = started(); s.company.cash = cash; s.company.credit = limit ? { limit, annualRate: 0.07 } : null; return s; };

  it("sin autorización es grave aunque sea el más barato", () => {
    expect(gradeSub(withCash(50_000), subs, 0, 400)).toBe("grave");
  });
  it("con liquidez, el autorizado más barato al contado es la buena y el de 30 días, razonable", () => {
    const s = withCash(5_000);
    expect([gradeSub(s, subs, 1, 400), gradeSub(s, subs, 2, 400)]).toEqual(["correcta", "razonable"]);
  });
  it("sin caja, pagar al contado es grave y la buena es el de 30 días", () => {
    const s = withCash(100);
    expect([gradeSub(s, subs, 1, 400), gradeSub(s, subs, 2, 400)]).toEqual(["grave", "correcta"]);
  });
  it("la póliza cuenta como liquidez: tirar de ella es mejor que el recargo a 30 días", () => {
    const s = withCash(-1_000, 5_000);
    expect([gradeSub(s, subs, 1, 400), gradeSub(s, subs, 2, 400)]).toEqual(["correcta", "razonable"]);
  });
});

describe("política «semana» y cambio de política", () => {
  const ready = () => { const s = apply(newCampaign(7919, 5), { t: "empezar" }); s.company.subPolicy = "semana"; return s; };
  const base = { id: "urgente-test-1", key: false, data: {} };

  it("solo aplaza si la semana que viene hay sitio; si no, pasa de largo (no falla con penalización)", () => {
    const s = ready();
    const free = capacityKm(s.company) - transportKm(s.company, s.abs + 1);
    expect(subcontractCard(s, base, free + 10, SUB_RATE + 0.3, true, 0)).toBeNull();
    expect(Number(s.data.nextSpotKm ?? 0)).toBe(0);
    expect(Number(s.data.passedN)).toBe(1);
    expect(subcontractCard(s, base, Math.min(200, free), SUB_RATE + 0.3, true, 0)).toBeNull();
    expect(Number(s.data.nextSpotKm)).toBe(Math.min(200, free));
  });
  it("si el cliente no acepta otra fecha, pasa de largo", () => {
    const s = ready();
    subcontractCard(s, base, 100, SUB_RATE + 0.3, false, 0);
    expect(Number(s.data.nextSpotKm ?? 0)).toBe(0);
    expect(Number(s.data.passedN)).toBe(1);
  });

  it("cambiar la política: solo reglas 5, solo si ya hay una, y se guarda y restaura", () => {
    expect(() => apply(newCampaign(1, 4), { t: "subcontratacion", opcion: "sub" })).toThrow(/sin política/);
    expect(() => apply(newCampaign(1, 5), { t: "subcontratacion", opcion: "sub" })).toThrow(/Aún no/);
    const a = playCampaign(SEEDS[0], P9.slice(0, 4) as Plan, false, 5);
    const levels = a.levels.map((l, i) => (i === 2 ? [{ t: "subcontratacion" as const, opcion: "semana" as const }, ...l] : l));
    const p = parseCampaignSave(JSON.parse(JSON.stringify(toSave(SEEDS[0], levels, new Date(0), 5))));
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    const r = restore(p.save);
    expect(r.dropped).toBe(0);
    expect(r.state.company.subPolicy).toBe("semana");
    expect(parseCampaignSave({ app: "smartrade-campana", version: 5, seed: 1, levels: [[{ t: "subcontratacion", opcion: "siempre" }]] }).ok).toBe(false);
  }, 60_000);
});

describe("sin pregunta repetida (reglas 6, 04/12/2026)", () => {
  // La semana de la carta de política o del dilema ya no sale la pregunta del oficio «subcontratar un transporte».
  const clash = (v: number) => {
    let checked = 0, n = 0;
    for (const sd of Array.from({ length: 30 }, (_, i) => (i + 1) * 7919)) {
      const s = playCampaign(sd, P9, false, v).state;
      const weeks = new Set(s.learning.filter((r) => isPolicy(r.what) || isDilemma(r.what)).map((r) => `${r.level}-${r.week}`));
      checked += weeks.size;
      for (const r of s.learning) if (r.id.startsWith("pregunta-") && r.what === "subcontratar un transporte" && weeks.has(`${r.level}-${r.week}`)) n++;
    }
    expect(checked).toBeGreaterThan(100);
    return n;
  };
  it("con las reglas 6 nunca coinciden; con las 5 sí (se reproducen como se jugaron)", () => {
    expect(clash(6)).toBe(0);
    expect(clash(5)).toBeGreaterThan(0);
  }, 240_000);
});
