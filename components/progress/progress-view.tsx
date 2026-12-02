"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { mastery, restore } from "@/lib/sim/campaign/engine";
import { parseCampaignSave } from "@/lib/sim/campaign/save";
import { CAMPAIGN_SAVE_KEY } from "@/lib/sim/campaign/engine";
import { leerHistorial, leerRespuestas, porRA, type Intento } from "@/lib/practica/progress";
import { applyLinks, raModule, type RaTests } from "@/lib/progress/links";
import { COMPETENCE_LABELS } from "@/lib/sim/competences";
import { shortDate } from "@/lib/progress/clock";

interface Props { modulos: { codigo: string; nombre: string; ras: { code: string; texto: string }[] }[]; raTests: RaTests }
type Stat = { pct: number; n: number };

/** Lee el progreso guardado en el navegador: respuestas de los tests y la Campaña (reconstruida con su motor). */
function useProgress() {
  const [data, setData] = useState<{ tests: Record<string, Stat>; campaign: Record<string, Stat>; hasCampaign: boolean; historial: Intento[] } | null>(null);
  useEffect(() => {
    const tests: Record<string, Stat> = {};
    for (const [ra, x] of Object.entries(porRA(leerRespuestas()))) tests[ra] = { pct: Math.round((x.ok / x.n) * 100), n: x.n };
    const campaign: Record<string, Stat> = {};
    let hasCampaign = false;
    try {
      const raw = window.localStorage.getItem(CAMPAIGN_SAVE_KEY);
      const p = raw ? parseCampaignSave(JSON.parse(raw)) : null;
      if (p?.ok) { hasCampaign = true; for (const m of mastery(restore(p.save).state)) campaign[m.competence] = { pct: m.pct, n: m.n }; }
    } catch { /* sin almacenamiento o partida dañada: se muestra sin Campaña */ }
    setData({ tests, campaign, hasCampaign, historial: leerHistorial().slice().reverse() });
  }, []);
  return data;
}

function Bar({ label, stat, color }: { label: string; stat?: Stat; color: string }) {
  return (
    <div className="min-w-0">
      <div className="flex justify-between gap-2 text-xs"><span className="text-slate-600">{label}</span><b>{stat ? `${stat.pct} %` : "sin datos"}</b></div>
      <div className="h-1.5 rounded bg-slate-200">{stat && <div className={`h-1.5 rounded ${color}`} style={{ width: `${stat.pct}%` }} />}</div>
      <span className="text-[11px] text-slate-500">{stat ? `${stat.n} ${label === "Tests" ? (stat.n === 1 ? "pregunta" : "preguntas") : stat.n === 1 ? "decisión" : "decisiones"}` : " "}</span>
    </div>
  );
}

export function ProgressView({ modulos, raTests }: Props) {
  const p = useProgress();
  if (!p) return <p className="text-sm text-slate-600" role="status">Cargando tu progreso…</p>;
  const known = new Set(modulos.flatMap((m) => m.ras.map((r) => r.code)));
  const others = Object.entries(p.campaign).filter(([c]) => !known.has(c));
  const empty = !Object.keys(p.tests).length && !p.hasCampaign && !p.historial.length;
  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Mi progreso</h1>
        <p className="max-w-3xl text-sm text-slate-700">Por resultado de aprendizaje oficial (RD 1574/2011): lo que aciertas en los <b>tests</b> (tu última respuesta a cada pregunta) y el <b>dominio</b> de tus decisiones en la Campaña. Desde cada uno puedes practicar o aplicarlo. Se guarda solo en este navegador y no es una nota oficial.</p>
        {empty && <p className="rounded bg-amber-50 p-2 text-sm text-amber-900">Aún no hay progreso guardado en este navegador: empieza por un <Link href="/practica" className="underline">test</Link> o por la <Link href="/simulador/campana" className="underline">Campaña</Link>.</p>}
      </header>
      <History items={p.historial} modulos={modulos.map((m) => m.codigo)} />
      {modulos.map((m) => (
        <section key={m.codigo} aria-labelledby={`m-${m.codigo}`} className="space-y-2">
          <h2 id={`m-${m.codigo}`} className="text-lg font-semibold">{m.codigo} · {m.nombre} <Link href={`/practica/${m.codigo}`} className="text-sm font-normal text-indigo-800 underline">ver tests</Link></h2>
          <ul className="grid gap-2 md:grid-cols-2">
            {m.ras.map((r) => {
              const tests = raTests[r.code] ?? [], apply = applyLinks(r.code);
              return (
                <li key={r.code} className="space-y-2 rounded-lg bg-white p-3 text-sm shadow-sm">
                  <p><b>{r.code.replace(`${m.codigo}-`, "")}</b> <span className="text-slate-700">{r.texto}</span></p>
                  <div className="grid grid-cols-2 gap-3"><Bar label="Tests" stat={p.tests[r.code]} color="bg-indigo-500" /><Bar label="Campaña" stat={p.campaign[r.code]} color="bg-violet-500" /></div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    {tests[0] && <Link href={tests[0].href} className="text-indigo-800 underline">Practicar: {tests[0].label.replace(/^Test [A-Z0-9]+ · /, "")}</Link>}
                    {apply.map((x) => <Link key={x.href + x.label} href={x.href} className="text-emerald-800 underline">{x.label}</Link>)}
                    {!tests[0] && !apply.length && <span className="text-slate-500">Aún sin tests ni simulación para este resultado.</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {others.length > 0 && (
        <section className="space-y-2 rounded-lg bg-white p-3 text-sm shadow-sm" aria-labelledby="otros">
          <h2 id="otros" className="font-semibold">Otros resultados trabajados en la Campaña (módulos sin tests todavía)</h2>
          <ul className="grid gap-2 md:grid-cols-2">{others.sort(([a], [b]) => a.localeCompare(b)).map(([c, s]) => <li key={c}><Bar label={`${c} · ${COMPETENCE_LABELS[c] ?? ""}`} stat={s} color="bg-violet-500" /><span className="sr-only">{raModule(c)}</span></li>)}</ul>
        </section>
      )}
    </div>
  );
}

const nota = (n: number) => n.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Historial de tests terminados (29/11/2026): fecha, test, tipo, aciertos y nota; filtro por módulo. */
function History({ items, modulos }: { items: Intento[]; modulos: string[] }) {
  const [mod, setMod] = useState("");
  const [all, setAll] = useState(false);
  const shown = items.filter((x) => !mod || x.clave.startsWith(`${mod}:`));
  const rows = all ? shown : shown.slice(0, 15);
  const media = shown.length ? shown.reduce((a, x) => a + x.nota, 0) / shown.length : 0;
  return (
    <section aria-labelledby="historial" className="space-y-2 rounded-lg bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="historial" className="text-lg font-semibold">Tests terminados</h2>
        <label className="text-sm">Módulo{" "}
          <select value={mod} onChange={(e) => setMod(e.target.value)} className="rounded border border-slate-300 px-1 py-0.5 text-sm"><option value="">Todos</option>{modulos.map((m) => <option key={m} value={m}>{m}</option>)}</select>
        </label>
      </div>
      {shown.length === 0 ? <p className="text-sm text-slate-600">Todavía no has terminado ningún test{mod ? ` de ${mod}` : ""}.</p> : (
        <>
          <p className="text-sm text-slate-700">{shown.length} {shown.length === 1 ? "test terminado" : "tests terminados"} · nota media {nota(media)}</p>
          <ul className="divide-y divide-slate-100">{rows.map((x) => (
            <li key={x.fecha + x.clave} className="flex items-center justify-between gap-3 py-1.5 text-sm">
              <span className="min-w-0">
                <Link href={x.href} className="text-indigo-800 underline">{x.titulo}</Link>
                <span className="block text-xs text-slate-500">{shortDate(x.fecha)} · {x.modo === "examen" ? "con nota" : "estudio"} · {x.aciertos} de {x.total} aciertos{x.blancos ? ` · ${x.blancos} en blanco` : ""}</span>
              </span>
              <span className={`shrink-0 rounded px-2 py-0.5 text-sm font-bold ${x.nota >= 5 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`} aria-label={`Nota ${nota(x.nota)}`}>{nota(x.nota)}</span>
            </li>
          ))}</ul>
          {shown.length > rows.length && <button type="button" onClick={() => setAll(true)} className="text-sm text-indigo-800 underline">Ver los {shown.length}</button>}
          <p className="text-xs text-slate-500">En los tests con nota se penaliza medio acierto por fallo (convención didáctica de SmarTrade, no la de un examen concreto). Guardado solo en este navegador.</p>
        </>
      )}
    </section>
  );
}
