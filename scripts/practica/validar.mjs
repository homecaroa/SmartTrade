// Validador del banco de preguntas. Uso: node scripts/practica/validar.mjs
// Sale con código 1 si hay algún error. Sin dependencias.
import { leer, existe, ficheros } from './lib.mjs';
import { CALCULOS } from './calculos.mjs';

const errores = [];
const err = (m) => errores.push(m);
const cat = leer('modulos.json');
const niveles = Object.keys(cat.niveles_verificacion);
const convs = cat.convocatorias_madrid;
const idsGlobales = new Set(), enunciados = new Map();
// Monográfico (03/12/2026): no tiene RA propios. Cada pregunta nombra el criterio OFICIAL de la asignatura en la que cuenta
// («0622-RA3.a»), y ese criterio tiene que existir en esa asignatura; un criterio sin asignatura no se apuntaría en ninguna.
const criterioMonografico = (c) => {
  const m = /^([0-9A-Z]+)-(RA\d+\.[a-z])$/.exec(c);
  if (!m) return `criterio «${c}» sin asignatura delante (en un monográfico se escribe «0622-RA3.a»)`;
  const otro = cat.modulos.find((x) => x.codigo === m[1] && !x.monografico);
  return otro?.criterios[m[2]] ? null : `criterio «${c}» no existe en el catálogo de ${m[1]}`;
};
let totalPreg = 0, totalEj = 0;
const resumen = [];

for (const mod of cat.modulos) {
  for (const u of mod.unidades) {
    const apIds = new Set(u.apartados.map((a) => a.id));
    if (apIds.size !== u.apartados.length) err(`U${u.num}: apartados repetidos`);
    for (const r of u.ra) if (!mod.resultados_aprendizaje[r]) err(`U${u.num}: RA${r} desconocido`);
    const testIds = u.tests.map((t) => t.id);
    if (new Set(testIds).size !== testIds.length) err(`U${u.num}: tests con id repetido`);
    const cubiertos = new Set();
    for (const t of u.tests) {
      for (const a of t.apartados) { if (!apIds.has(a)) err(`Test ${t.id}: apartado ${a} no existe en la unidad ${u.num}`); cubiertos.add(a); }
      if (!t.archivo) continue;
      const f = ficheros(t);
      if (!existe(f.preguntas)) { err(`Falta data/practica/${f.preguntas}`); continue; }
      const banco = leer(f.preguntas);
      if (banco.modulo !== mod.codigo || banco.tema !== t.id) err(`${f.preguntas}: modulo/tema no coinciden con el catálogo`);
      const n = banco.preguntas.length;
      if (n < 10 || n > 30) err(`${f.preguntas}: ${n} preguntas (deben ser 10-30 por test)`);
      const pos = [0, 0, 0, 0];
      banco.preguntas.forEach((q, i) => {
        const w = `${f.preguntas} #${i + 1} (${q.id})`;
        totalPreg++;
        const esc = `${mod.codigo}-${t.id}`.replace(/\./g, '\\.');
        if (!new RegExp(`^${esc}-\\d{3}$`).test(q.id)) err(`${w}: id con formato incorrecto`);
        if (idsGlobales.has(q.id)) err(`${w}: id repetido`);
        idsGlobales.add(q.id);
        const clave = (q.enunciado || '').trim().toLowerCase();
        if (enunciados.has(clave)) err(`${w}: enunciado repetido con ${enunciados.get(clave)}`);
        enunciados.set(clave, q.id);
        if (q.tipo !== 'opcion_unica') err(`${w}: tipo no soportado`);
        if (!q.enunciado?.trim()) err(`${w}: enunciado vacío`);
        if (!Array.isArray(q.opciones) || q.opciones.length !== 4) err(`${w}: debe tener 4 opciones`);
        else {
          if (new Set(q.opciones.map((o) => o.trim().toLowerCase())).size !== 4) err(`${w}: opciones repetidas o vacías`);
          if (q.opciones.some((o) => /todas (las )?anteriores|ninguna de las anteriores|ambas (son )?(correctas|ciertas)/i.test(o))) err(`${w}: opción tipo «todas/ninguna de las anteriores» (rompe el barajado)`);
        }
        if (!Number.isInteger(q.respuesta) || q.respuesta < 0 || q.respuesta > 3) err(`${w}: respuesta fuera de rango`);
        else pos[q.respuesta]++;
        if (!q.explicacion?.trim()) err(`${w}: sin explicación`);
        if (!q.fuente?.trim()) err(`${w}: sin fuente`);
        if (mod.monografico) { const e = criterioMonografico(q.criterio); if (e) err(`${w}: ${e}`); }
        else if (!mod.criterios[q.criterio]) err(`${w}: criterio «${q.criterio}» no está en el catálogo`);
        else if (![...u.ra, ...(t.ra_extra || [])].includes(Number(q.criterio.slice(2, 3)))) err(`${w}: criterio ${q.criterio} no corresponde a la unidad ${u.num} (si es intencionado, añade su RA a "ra_extra" del test en modulos.json)`);
        if (!niveles.includes(q.verificacion)) err(`${w}: verificacion inválida`);
        if (![1, 2, 3].includes(q.dificultad)) err(`${w}: dificultad debe ser 1, 2 o 3`);
        if (!Array.isArray(q.visto_en) || q.visto_en.some((c) => !convs.includes(c))) err(`${w}: visto_en con convocatoria desconocida`);
      });
      if (n >= 10 && Math.max(...pos) / n > 0.5) err(`${f.preguntas}: la respuesta correcta está sesgada hacia una posición (${pos.join('/')})`);
      resumen.push(`  ${t.id.padEnd(5)} ${String(n).padStart(2)} preguntas · A/B/C/D=${pos.join('/')}`);

      if (existe(f.ejercicios)) {
        const ej = leer(f.ejercicios);
        ej.ejercicios.forEach((e) => {
          totalEj++;
          const w = `${f.ejercicios} ${e.id}`;
          const suma = e.partes.reduce((s, p) => s + p.puntos, 0);
          if (Math.abs(suma - e.puntos) > 1e-9) err(`${w}: las partes suman ${suma}, no ${e.puntos}`);
          for (const c of e.criterios) { const x = mod.monografico ? criterioMonografico(c) : (mod.criterios[c] ? null : `criterio «${c}» desconocido`); if (x) err(`${w}: ${x}`); }
          for (const p of e.partes) if (!p.solucion?.length) err(`${w}.${p.id}: sin solución`);
          if (!niveles.includes(e.verificacion)) err(`${w}: verificacion inválida`);
        });
        if (!CALCULOS[t.archivo]) err(`${f.ejercicios}: no tiene comprobación de cálculo registrada en scripts/practica/calculos.mjs`);
        else CALCULOS[t.archivo](ej, err);
      }
    }
    if (u.en_alcance) {
      const sin = u.apartados.filter((a) => !cubiertos.has(a.id)).map((a) => a.id);
      if (sin.length) err(`Unidad ${u.num}: apartados sin ningún test asignado: ${sin.join(', ')}`);
    }
  }
}

console.log(resumen.join('\n'));
if (errores.length) {
  console.error(`\n❌ ${errores.length} error(es):`);
  for (const e of errores) console.error('  - ' + e);
  process.exit(1);
}
console.log(`\n✅ ${totalPreg} preguntas y ${totalEj} ejercicios válidos`);
