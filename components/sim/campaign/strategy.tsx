"use client";

import { useState } from "react";
import { activeDeals, capacityKm, clientName, transportKm, variablePerKm } from "@/lib/sim/campaign/engine";
import { CHANNELS, freeKmAt, knowledge, LATER, NOTICE_WEEKS, SEGMENTS, segmentBlocked, STUDIES, type StudyId } from "@/lib/sim/campaign/growth/market";
import { LINES, SPECS, specBlocked } from "@/lib/sim/campaign/growth/specs";
import { outcomeText, STORY_NAMES } from "@/lib/sim/campaign/growth/stories";
import { unmet } from "@/lib/sim/campaign/growth/core";
import type { Action, CampaignState, Lead } from "@/lib/sim/campaign/model";
import { eur } from "./campaign";

/**
 * Estrategia (reglas 3, 25/11/2026): marketing, embudo y cartera, árbol de especialización e historias. Una vista cada
 * vez para no saturar; las decisiones con consecuencias (propuestas, contraofertas, episodios) llegan como cartas a la
 * bandeja de la misión, con su explicación y su calificación.
 */
type View = "mercado" | "embudo" | "arbol" | "historias";
const r2 = (v: number) => v.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function StrategyPanel({ s, onAction }: { s: CampaignState; onAction: (a: Action) => void }) {
  const [view, setView] = useState<View>("mercado");
  const g = s.company.growth;
  const live = (g?.leads ?? []).filter((l) => l.stage !== "perdido" && l.stage !== "ganado").length;
  const pill = (v: View, label: string, badge?: number) => (
    <button type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`rounded-full border px-3 py-1 text-sm font-medium ${view === v ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400"}`}>
      {label}{badge ? <span className={`ml-1 rounded-full px-1.5 text-xs ${view === v ? "bg-white text-indigo-700" : "bg-indigo-100 text-indigo-800"}`}>{badge}</span> : null}
    </button>
  );
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-950">
        Sal a buscar clientes en lugar de esperarlos: investiga, elige a quién venderle, capta y negocia. Especialízate para abrir mercados nuevos. Las propuestas, contraofertas y episodios llegan a tu bandeja de la <b>Misión</b>. Todo el mercado es <b>simulado</b>.
      </p>
      <div role="tablist" aria-label="Estrategia" className="flex flex-wrap gap-2">
        {pill("mercado", "Mercado")}{pill("embudo", "Embudo y cartera", live)}{pill("arbol", "Especialización", g?.specs.length)}{pill("historias", "Historias", g?.stories.filter((x) => x.status === "activa").length)}
      </div>
      <div role="tabpanel">
        {view === "mercado" && <Market s={s} onAction={onAction} />}
        {view === "embudo" && <Funnel s={s} onAction={onAction} />}
        {view === "arbol" && <Tree s={s} onAction={onAction} />}
        {view === "historias" && <Stories s={s} />}
      </div>
    </div>
  );
}

function Capacity({ s }: { s: CampaignState }) {
  const now = capacityKm(s.company) - transportKm(s.company, s.abs) - Number(s.data.spotKm ?? 0), later = freeKmAt(s, s.abs + LATER.weeks + 1);
  return (
    <div className="grid grid-cols-2 gap-2 rounded-lg bg-white p-3 text-sm shadow-sm">
      <div><p className="text-xs text-slate-500">Km libres esta semana</p><p className={`text-lg font-bold ${now < 200 ? "text-rose-700" : "text-emerald-700"}`}>{Math.max(0, now).toLocaleString("es-ES")}</p></div>
      <div><p className="text-xs text-slate-500">Dentro de {LATER.weeks} semanas</p><p className="text-lg font-bold text-slate-800">{Math.max(0, later).toLocaleString("es-ES")}</p></div>
      <p className="col-span-2 text-xs text-slate-600">Captar solo compensa si podrás servir lo que captas. Si vas lleno, haz sitio en «Embudo y cartera» o propón empezar más adelante.</p>
    </div>
  );
}

function Market({ s, onAction }: { s: CampaignState; onAction: (a: Action) => void }) {
  const g = s.company.growth;
  const playing = s.status === "jugando";
  return (
    <div className="space-y-4">
      <Capacity s={s} />
      <section aria-labelledby="segmentos" className="space-y-2">
        <h2 id="segmentos" className="text-base font-semibold">Segmentos de tu zona</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {SEGMENTS.map((seg) => {
            const k = knowledge(s, seg), target = g?.target === seg.id, study = g?.studies.find((x) => x.segment === seg.id), blocked = segmentBlocked(s, seg.id), needs = unmet(s, seg.needs);
            return (
              <article key={seg.id} className={`flex min-w-0 flex-col gap-2 rounded-lg border-2 bg-white p-3 text-sm shadow-sm ${target ? "border-indigo-500" : "border-transparent"}`}>
                <header className="flex items-start justify-between gap-2"><h3 className="font-semibold">{seg.name}</h3>{target && <span className="shrink-0 rounded bg-indigo-600 px-1.5 py-0.5 text-xs font-semibold text-white">Objetivo</span>}</header>
                <p className="text-xs text-slate-600">{seg.desc}</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs">
                  <dt className="text-slate-500">Tamaño</dt><dd>{k.size}</dd>
                  <dt className="text-slate-500">Precio</dt><dd>{k.rate}</dd>
                  <dt className="text-slate-500">Volumen</dt><dd>{k.km}</dd>
                  <dt className="text-slate-500">Necesitan</dt><dd>{k.needs}</dd>
                  <dt className="text-slate-500">Precio y canal</dt><dd>{k.level >= 2 ? `${k.sensitivity}; mejor canal: ${k.bestChannel}` : k.sensitivity}</dd>
                </dl>
                {k.level >= 1 && seg.needsLabel && <p className={`rounded px-2 py-1 text-xs ${needs ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900"}`}>{needs ? `Aún no puedes servirles: ${needs}` : "Puedes servirles."}</p>}
                {blocked && <p className="rounded bg-rose-50 px-2 py-1 text-xs text-rose-900">Cerrado: firmaste exclusividad con un cliente de este sector.</p>}
                <div className="mt-auto space-y-1.5">
                  {study ? <p className="text-xs text-indigo-800">Estudio en marcha: listo en {study.readyAbs - s.abs} {study.readyAbs - s.abs === 1 ? "semana" : "semanas"}.</p> : <StudyPicker key={`${seg.id}-${k.level}-${g?.sample?.[seg.id] ?? 0}`} s={s} seg={seg.id} disabled={!playing} onAction={onAction} />}
                  {!target && <button type="button" onClick={() => onAction({ t: "estrategia", accion: "segmento", id: seg.id })} className="w-full rounded border border-indigo-600 px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Dirigir la captación aquí</button>}
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section aria-labelledby="canales" className="space-y-2">
        <h2 id="canales" className="text-base font-semibold">Canales de captación</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {CHANNELS.map((ch) => {
            const on = !!g?.channels.includes(ch.id), why = unmet(s, ch.requires, { "marca-digital": "Marca y presencia digital" });
            return (
              <article key={ch.id} className="flex items-start gap-3 rounded-lg bg-white p-3 text-sm shadow-sm">
                <div className="flex-1"><h3 className="font-semibold">{ch.name} · {eur(ch.weekly)}/semana</h3><p className="text-xs text-slate-600">{ch.desc}</p>{why && <p className="mt-1 text-xs text-amber-800">{why}</p>}</div>
                <button type="button" role="switch" aria-checked={on} aria-label={`${ch.name}: ${on ? "activo" : "inactivo"}`} disabled={!!why && !on} onClick={() => onAction({ t: "estrategia", accion: "canal", id: ch.id, opcion: on ? "off" : "on" })} className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${on ? "bg-emerald-500" : "bg-slate-300"}`}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-[1.375rem]" : "left-0.5"}`} />
                </button>
              </article>
            );
          })}
        </div>
        {!g?.target && <p className="text-xs text-slate-600">Elige primero un segmento objetivo: los canales captan en él.</p>}
      </section>
    </div>
  );
}

function StudyPicker({ s, seg, disabled, onAction }: { s: CampaignState; seg: string; disabled: boolean; onAction: (a: Action) => void }) {
  const lvl = s.company.growth?.research[seg] ?? 0, sample = s.company.growth?.sample?.[seg] ?? 0;
  const opts = (Object.keys(STUDIES) as StudyId[]).filter((k) => { const st = STUDIES[k]; return st.level > lvl || ("sample" in st && st.sample > sample && lvl === 2); });
  const [pick, setPick] = useState<string>(opts[0] ?? "");
  if (!opts.length) return <p className="text-xs text-emerald-800">Ya tienes toda la información.</p>;
  return (
    <div className="space-y-1">
      <div className="flex min-w-0 gap-1">
      <label className="sr-only" htmlFor={`est-${seg}`}>Tipo de estudio</label>
      <select id={`est-${seg}`} value={pick} onChange={(e) => setPick(e.target.value)} className="min-w-0 flex-1 rounded border border-slate-300 px-1 py-1 text-xs">
        {opts.map((k) => <option key={k} value={k} title={STUDIES[k].desc}>{STUDIES[k].name} · {eur(STUDIES[k].cost)} · {STUDIES[k].weeks} sem.</option>)}
      </select>
      <button type="button" disabled={disabled || !pick} title={disabled ? "Los estudios se hacen durante la misión" : undefined} onClick={() => onAction({ t: "estrategia", accion: "investigar", id: seg, opcion: pick })} className="shrink-0 rounded bg-indigo-600 px-2 py-1 text-xs font-semibold text-white disabled:opacity-40">Investigar</button>
      </div>
      {pick && <p className="text-xs text-slate-500">{STUDIES[pick as StudyId].desc}</p>}
    </div>
  );
}

const STAGES: { id: Lead["stage"]; label: string }[] = [{ id: "contacto", label: "Contacto" }, { id: "interes", label: "Interés" }, { id: "negociacion", label: "Propuesta" }, { id: "ganado", label: "Cliente" }];

function Funnel({ s, onAction }: { s: CampaignState; onAction: (a: Action) => void }) {
  const leads = s.company.growth?.leads ?? [];
  const lost = leads.filter((l) => l.stage === "perdido");
  const own = activeDeals(s.company, s.abs).filter((d) => d.kind === "transporte" && !d.sub).sort((a, b) => a.rate! - b.rate!);
  const v = variablePerKm(s.company);
  return (
    <div className="space-y-4">
      <section aria-labelledby="embudo" className="space-y-2">
        <h2 id="embudo" className="text-base font-semibold">Embudo comercial</h2>
        {leads.length === 0 ? <p className="rounded-lg bg-white p-3 text-sm text-slate-600 shadow-sm">Aún no tienes contactos. Elige un segmento y activa un canal en «Mercado».</p> : (
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {STAGES.map((st) => { const xs = leads.filter((l) => l.stage === st.id); return (
              <div key={st.id} className="rounded-lg bg-slate-100 p-2">
                <h3 className="mb-1 flex justify-between text-xs font-semibold uppercase tracking-wide text-slate-600"><span>{st.label}</span><span>{xs.length}</span></h3>
                <ul className="space-y-1">{xs.map((l) => <li key={l.id} className="rounded bg-white p-1.5 text-xs shadow-sm"><b className="block">{l.name}</b>{l.km} km/sem{l.offered ? ` · ${r2(l.offered)} €/km` : ""}{l.startIn ? ` · empieza en ${l.startIn} sem.` : ""}{l.counter ? " · contraoferta" : ""}</li>)}</ul>
              </div>
            ); })}
          </div>
        )}
        {lost.length > 0 && <details className="rounded-lg bg-white p-3 text-sm shadow-sm"><summary className="cursor-pointer font-semibold">Perdidos ({lost.length}) y por qué</summary><ul className="mt-1 space-y-0.5 text-xs">{lost.map((l) => <li key={l.id}><b>{l.name}</b>: {l.why}</li>)}</ul></details>}
      </section>
      <section aria-labelledby="cartera" className="space-y-2">
        <h2 id="cartera" className="text-base font-semibold">Tu cartera de transporte, de menos a más rentable</h2>
        <p className="text-xs text-slate-600">Dejar a un cliente que deja poco margen libera capacidad para uno mejor. Preaviso de {NOTICE_WEEKS} semanas (simulado). Los contratos con plazo o permanencia no se pueden dejar.</p>
        <ul className="divide-y divide-slate-100 rounded-lg bg-white text-sm shadow-sm">
          {own.map((d) => { const locked = d.toAbs !== undefined || (d.lockedUntilAbs ?? 0) >= s.abs; const m = d.rate! - v; return (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-2">
              <span><b>{clientName(d.client)}</b> · {d.km} km a {r2(d.rate!)} €/km · <span className={m < 0.45 ? "text-rose-700" : "text-emerald-700"}>margen {r2(m)} €/km</span>{d.toAbs !== undefined && <span className="text-xs text-slate-500"> · termina en la semana {d.toAbs - s.abs + s.week}</span>}</span>
              {!locked && s.status === "jugando" && <button type="button" onClick={() => { if (window.confirm(`¿Dejar a ${clientName(d.client)}? Le avisarás con ${NOTICE_WEEKS} semanas y la relación empeorará.`)) onAction({ t: "estrategia", accion: "cartera", id: d.id }); }} className="rounded border border-rose-400 px-2 py-0.5 text-xs font-semibold text-rose-700 hover:bg-rose-50">Dejar</button>}
            </li>
          ); })}
        </ul>
      </section>
    </div>
  );
}

function Tree({ s, onAction }: { s: CampaignState; onAction: (a: Action) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-600">Cada especialización abre posibilidades y tiene una limitación. Dentro de una línea, el primer escalón es excluyente: elige tu enfoque. Se pagan como una inversión.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LINES.map((line) => {
          const nodes = SPECS.filter((x) => x.line === line.id);
          return (
            <section key={line.id} aria-label={line.name} className="rounded-lg bg-white p-3 shadow-sm">
              <h3 className="mb-2 text-sm font-bold text-indigo-800">{line.name}</h3>
              <ol className="relative space-y-2 border-l-2 border-indigo-100 pl-3">
                {nodes.map((sp) => { const owned = !!s.company.growth?.specs.includes(sp.id), why = owned ? null : specBlocked(s, sp); return (
                  <li key={sp.id} className={`relative rounded border p-2 text-xs ${owned ? "border-emerald-400 bg-emerald-50" : why ? "border-slate-200 bg-slate-50" : "border-indigo-300 bg-white"}`}>
                    <span aria-hidden className={`absolute -left-[1.1rem] top-3 h-3 w-3 rounded-full border-2 ${owned ? "border-emerald-500 bg-emerald-500" : why ? "border-slate-300 bg-white" : "border-indigo-500 bg-white"}`} />
                    <p className="text-sm font-semibold">{sp.name}{sp.cost ? ` · ${eur(sp.cost)}` : ""}</p>
                    <p className="mt-1"><b className="text-emerald-800">Abre:</b> {sp.unlocks.join(" ")}</p>
                    <p className="mt-0.5"><b className="text-rose-800">Limita:</b> {sp.limits.join(" ")}</p>
                    {owned ? <p className="mt-1 font-semibold text-emerald-800">Conseguida</p> : why ? <p className="mt-1 text-slate-600">{why}</p> : <button type="button" disabled={s.company.cash < sp.cost} onClick={() => onAction({ t: "estrategia", accion: "especializar", id: sp.id })} className="mt-1 rounded bg-indigo-600 px-2 py-1 font-semibold text-white disabled:opacity-40">Especializarme</button>}
                  </li>
                ); })}
                {(line.planned ?? []).map((p) => <li key={p} className="relative rounded border border-dashed border-slate-300 p-2 text-xs text-slate-500"><span aria-hidden className="absolute -left-[1.1rem] top-3 h-3 w-3 rounded-full border-2 border-dashed border-slate-300 bg-white" />{p} · próximamente</li>)}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Stories({ s }: { s: CampaignState }) {
  const stories = s.company.growth?.stories ?? [];
  if (!stories.length) return <p className="rounded-lg bg-white p-3 text-sm text-slate-600 shadow-sm">Todavía no hay historias. La primera empieza cuando consigas tu primer cliente con marketing.</p>;
  return (
    <div className="space-y-3">
      {stories.map((st) => {
        const steps = s.learning.filter((l) => l.id.startsWith(`hist-${st.id}-`));
        return (
          <article key={st.id} className="space-y-2 rounded-lg bg-white p-3 text-sm shadow-sm">
            <header className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{STORY_NAMES[st.id]} · {clientName(String(st.data.client))}</h3><span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${st.status === "activa" ? "bg-amber-100 text-amber-900" : "bg-slate-200 text-slate-700"}`}>{st.status === "activa" ? (st.dueAbs <= s.abs ? "Decisión en tu bandeja" : `Siguiente episodio en ${st.dueAbs - s.abs} sem.`) : "Terminada"}</span></header>
            <ol className="space-y-1 border-l-2 border-amber-200 pl-3">{steps.map((l) => <li key={l.id}><p className="font-medium">{l.what.replace(`${STORY_NAMES[st.id]}: `, "")}</p><p className="text-xs text-slate-700">Decidiste: {l.answer}</p></li>)}</ol>
            {st.status === "terminada" && <p className="rounded bg-slate-100 px-2 py-1 text-xs"><b>Desenlace:</b> {outcomeText(st.outcome)}</p>}
          </article>
        );
      })}
    </div>
  );
}
