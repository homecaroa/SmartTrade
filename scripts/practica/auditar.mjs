// Auditoría de calidad del banco de preguntas. Uso: node scripts/practica/auditar.mjs
// Complementa a validar.mjs (que comprueba esquema y cálculos): aquí se miran defectos que no rompen
// nada pero invalidan un test como herramienta de estudio. Sale con código 1 si hay algún ❌.
// Sin dependencias.
import { cargarTodo } from './lib.mjs';

const { catalogo, bancos } = cargarTodo();
const fallos = [], avisos = [];
const ko = (m) => fallos.push(m), aviso = (m) => avisos.push(m);
const media = (a) => a.reduce((s, x) => s + x, 0) / a.length;

// Umbrales sacados de lo medido el 27/11/2026 sobre el banco real (ver docs/AUDITORIA.md), no inventados:
//  - Con 4 opciones de longitud independiente de la verdad, la correcta es la más larga en ~25 % de los casos.
//  - Se tolera hasta el 40 %: por encima, «elegir la opción más larga» aprueba el test sin saber nada.
const MAX_CORRECTA_MAS_LARGA = 0.40;
const MAX_RATIO_MEDIO = 1.6;
const SIMILITUD_DUPLICADO = 0.95;
// Distractores absolutos (29/11/2026): si dos o más opciones incorrectas son absolutas («solo…», «nunca…», «siempre…»,
// «ninguna…») y la correcta no lo es, se acierta descartando lo absoluto sin saber la materia. Medido ese día: 13 % de
// las preguntas en 0622 y 0623, 19 % en 0625 y 9 % en 0627. Tras reescribir sus distractores, 0 % en los cuatro. El 3 %
// es una decisión documentada, no estimada: deja margen para algún caso en que la restricción ES el error típico.
const MAX_ABSOLUTOS = 0.03;
const MIN_EXPLICACION = 60, MAX_EXPLICACION_CORTA = 0.02;
const ABSOLUTO = /^(solo|sólo|nunca|ninguna?|nada|no hay|siempre|todos? |cualquier)|\b(sin ning[uú]n[ao]?|nunca|siempre|en ning[uú]n caso|no (genera|tiene|necesita|requiere|existe)|ninguna diferencia)\b/i;

const palabras = (s) => new Set((s.toLowerCase().match(/[a-záéíóúñü0-9]+/g) || []));
const jaccard = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); };

for (const mod of catalogo.modulos) {
  const qs = [];
  for (const u of mod.unidades) for (const t of u.tests) {
    const b = t.archivo && bancos[t.archivo];
    if (b) for (const q of b.preguntas) qs.push({ q, test: `${mod.codigo}-${t.id}` });
  }
  if (!qs.length) continue;

  // 1. Sesgo de longitud: la correcta es la más larga y mucho más larga que las demás.
  let masLarga = 0, masCorta = 0; const ratios = []; const porTest = {};
  for (const { q, test } of qs) {
    const L = q.opciones.map((o) => o.length);
    const max = Math.max(...L);
    const esLarga = L[q.respuesta] === max && L.filter((x) => x === max).length === 1;
    if (esLarga) masLarga++;
    const min = Math.min(...L);
    if (L[q.respuesta] === min && L.filter((x) => x === min).length === 1) masCorta++;
    const dist = L.filter((_, i) => i !== q.respuesta);
    ratios.push(L[q.respuesta] / media(dist));
    (porTest[test] ||= { n: 0, larga: 0 }); porTest[test].n++; if (esLarga) porTest[test].larga++;
  }
  const pct = masLarga / qs.length;
  if (pct > MAX_CORRECTA_MAS_LARGA) ko(`${mod.codigo}: la respuesta correcta es la opción más larga en el ${Math.round(pct * 100)} % de las preguntas (esperable ~25 %, umbral ${MAX_CORRECTA_MAS_LARGA * 100} %)`);
  const pctCorta = masCorta / qs.length;
  if (pctCorta > MAX_CORRECTA_MAS_LARGA) ko(`${mod.codigo}: la respuesta correcta es la opción más corta en el ${Math.round(pctCorta * 100)} % de las preguntas (sesgo inverso; umbral ${MAX_CORRECTA_MAS_LARGA * 100} %)`);
  const rm = media(ratios);
  if (rm > MAX_RATIO_MEDIO) ko(`${mod.codigo}: la correcta mide de media ${rm.toFixed(2)}× los distractores (umbral ${MAX_RATIO_MEDIO}×)`);
  const peores = Object.entries(porTest).filter(([, v]) => v.n >= 10 && v.larga / v.n > 0.6).map(([k, v]) => `${k} ${Math.round(100 * v.larga / v.n)} %`);
  if (peores.length) aviso(`${mod.codigo}: tests con la correcta más larga en más del 60 %: ${peores.join(', ')}`);

  // 1 bis. Distractores absolutos que delatan la respuesta.
  const delatoras = qs.filter(({ q }) => !ABSOLUTO.test(q.opciones[q.respuesta].trim()) && q.opciones.filter((o, i) => i !== q.respuesta && ABSOLUTO.test(o.trim())).length >= 2);
  const pctAbs = delatoras.length / qs.length;
  if (pctAbs > MAX_ABSOLUTOS) ko(`${mod.codigo}: ${delatoras.length} preguntas (${Math.round(pctAbs * 100)} %) se aciertan descartando distractores absolutos («solo», «nunca», «siempre»…); umbral ${MAX_ABSOLUTOS * 100} %. Ej.: ${delatoras.slice(0, 3).map(({ q }) => q.id).join(', ')}`);
  else if (delatoras.length) aviso(`${mod.codigo}: con distractores absolutos: ${delatoras.map(({ q }) => q.id).join(', ')}`);

  // 2. Duplicados casi literales dentro del módulo.
  const W = qs.map(({ q }) => palabras(q.enunciado));
  for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) {
    if (W[i].size > 4 && W[j].size > 4 && jaccard(W[i], W[j]) >= SIMILITUD_DUPLICADO) ko(`${mod.codigo}: casi duplicadas ${qs[i].q.id} y ${qs[j].q.id}`);
  }

  // 1 ter. Explicaciones escuetas (30/11/2026, petición del dueño: la explicación es lo que enseña al fallar). Medido ese
  // día, con menos de 60 caracteres: 0625 76 %, 0623 46 %, 0627 23 % y 0622 16 %. Se reescribieron todas las de 0623 y
  // 0625 (quedan en 0 %). El 02/12/2026 se terminaron también 0627 y 0622: los cuatro módulos quedan en 0 %, y el umbral baja
  // del 25 % al 2 % (decisión documentada, no estimada: margen para alguna explicación breve que no necesite más).
  const cortas = qs.filter(({ q }) => q.explicacion.trim().length < MIN_EXPLICACION).length;
  if (cortas / qs.length > MAX_EXPLICACION_CORTA) ko(`${mod.codigo}: ${cortas} explicaciones (${Math.round(100 * cortas / qs.length)} %) tienen menos de ${MIN_EXPLICACION} caracteres; umbral ${MAX_EXPLICACION_CORTA * 100} %`);
  else if (cortas) aviso(`${mod.codigo}: ${cortas} explicaciones de menos de ${MIN_EXPLICACION} caracteres`);

  // 2 bis. Preguntas encadenadas (30/11/2026, fallo visto por el dueño en 0623-1.2-013: «Con los datos de la pregunta
  // anterior…» le salió detrás de otra que no tenía nada que ver). El orden se baraja y los tests de UD y de módulo sacan
  // muestras sueltas, así que una pregunta que remite a otra casi nunca la tiene delante: cada enunciado debe llevar sus
  // datos. Se buscan las fórmulas con que se escribían (36 casos ese día); «descanso anterior» y similares no remiten a
  // otra pregunta y no casan.
  const ENCADENADA = /pregunta anterior|datos anteriores|los mismos datos|(préstamo|base|coste|lote|presupuesto|ejercicio|proyecto|vehículo|apartado) anterior|\bcon (ese|esa|esos|esas|este|estos|estas) (datos|flujos|préstamo|base|cuota|activo|punto|coste|neto|lote|rotación|PMM|presupuesto|existencias|resultado|importe)|^Mism[oa] /i;
  for (const { q } of qs) if (ENCADENADA.test(q.enunciado)) ko(`${q.id}: remite a otra pregunta («${q.enunciado.slice(0, 60)}…»); el orden se baraja, así que el enunciado debe traer sus datos`);

  // 3. Coherencia entre nivel de verificación y texto de la fuente.
  for (const { q } of qs) {
    const f = q.fuente.toLowerCase();
    const sinLeer = /no leíd|no contrastad|no verificad|conocimiento general|no he leído/.test(f);
    if (q.verificacion === 'oficial' && sinLeer) ko(`${q.id}: marcada «oficial» pero su fuente dice que no se ha leído`);
  }
}

console.log(`Módulos auditados: ${catalogo.modulos.filter((m) => m.disponible).map((m) => m.codigo).join(', ')}`);
for (const a of avisos) console.log('⚠️  ' + a);
for (const f of fallos) console.log('❌ ' + f);
if (fallos.length) { console.error(`\n❌ ${fallos.length} defecto(s) de calidad`); process.exit(1); }
console.log('\n✅ Auditoría de calidad superada');
