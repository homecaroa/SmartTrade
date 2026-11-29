// Comprobaciones de cálculo por fichero de ejercicios. Clave = `archivo` del test (p. ej. "0622/1.6").
// Cada fichero de ejercicios DEBE tener aquí su comprobación: el validador falla si no la hay.
// Las cifras se recalculan con código independiente de las soluciones escritas.

// Recalcula con código independiente las cifras de las soluciones. Cada cifra se exige en la
// PARTE que la calcula (no basta con que aparezca en cualquier sitio del ejercicio, porque el
// resultado final la repite y taparía una errata en el desarrollo).
// Ayudas comunes: formato es-ES (con miles también en 4 cifras: 1.080,00) y comprobación por parte.
function herramientas(ej, err) {
  const r2 = (x) => Math.round(x * 100) / 100;
  const fmt = (x) => r2(x).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const debe = (id, parte, cifras) => {
    const e = ej.ejercicios.find((x) => x.id === id);
    if (!e) return err(`${id}: ejercicio no encontrado`);
    // «a@» = solo la última línea de la parte (donde se da el resultado de esa parte)
    const ult = parte.endsWith('@'), id2 = ult ? parte.slice(0, -1) : parte;
    const sol = (e.partes.find((p) => p.id === id2) || {}).solucion;
    const t = parte === 'final' ? e.resultado_final : ult ? sol?.[sol.length - 1] : sol?.join(' ');
    if (!t) return err(`${id}.${parte}: sin texto de solución`);
    for (const c of cifras) if (!t.includes(c)) err(`${id}.${parte}: no contiene la cifra recalculada «${c}»`);
  };
  const ent = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); // enteros con miles: 3.332
  return { fmt, debe, ent };
}

function calc_0622_1_6(ej, err) {
  const { fmt, debe } = herramientas(ej, err);

  // E1: cuatro cajas de 35 kg, 80x60x50 cm
  const bruto = 4 * 35, vol = (4 * 80 * 60 * 50) / 6000, pt = Math.max(bruto, vol);
  const flete = pt * 4.2, combustible = pt * 0.45, seguridad = pt * 0.12, total = flete + combustible + seguridad + 20;
  const awb = `020-4821907${4821907 % 7}`;
  debe('0622-1.6-E1', 'a', [`${bruto} kg`, `${vol} kg`, `${pt} kg`]);
  debe('0622-1.6-E1', 'b', [fmt(pt * 6.1), fmt(pt * 5.2), fmt(flete), fmt(300 * 3.6)]);
  debe('0622-1.6-E1', 'b@', [`Flete aéreo = ${fmt(flete)} €`]);
  debe('0622-1.6-E1', 'c', [fmt(combustible), fmt(seguridad), fmt(total)]);
  debe('0622-1.6-E1', 'c@', [`= ${fmt(total)} €`]);
  debe('0622-1.6-E1', 'd', [awb, fmt(flete), 'NVD', 'XXX']);
  debe('0622-1.6-E1', 'final', [`${pt} kg`, fmt(flete), fmt(total), awb]);
  if (!(300 * 3.6 > flete)) err('E1: el escalón de 300 kg debería salir más caro que el flete');
  if (!(flete > 85)) err('E1: el flete debería superar el mínimo');

  // E2: escalones y mínimo
  const A = Math.min(92 * 5.6, 100 * 4.8), B = Math.min(70 * 5.6, 100 * 4.8), C = Math.max(6 * 7.4, 70);
  debe('0622-1.6-E2', 'a', [fmt(92 * 5.6), fmt(100 * 4.8)]);
  debe('0622-1.6-E2', 'a@', [`${fmt(A)} €`]);
  debe('0622-1.6-E2', 'b', [fmt(70 * 5.6), fmt(100 * 4.8)]);
  debe('0622-1.6-E2', 'b@', [`${fmt(B)} €`]);
  debe('0622-1.6-E2', 'c', [fmt(6 * 7.4)]);
  debe('0622-1.6-E2', 'c@', [`cargo mínimo: ${fmt(C)} €`]);
  debe('0622-1.6-E2', 'final', [`A: ${fmt(A)}`, `B: ${fmt(B)}`, `C: ${fmt(C)}`]);
  if (A !== 100 * 4.8) err('E2: A debería facturarse por el escalón de 100 kg');
  if (B !== 70 * 5.6) err('E2: B debería facturarse por su tramo');
  if (!(6 * 7.4 < 70)) err('E2: C debería caer en el cargo mínimo');

  // E3: Montreal, 26 DEG/kg y 1 DEG = 1,25 €
  const deg = 22.4 * 26;
  const nf1 = (x) => x.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  debe('0622-1.6-E3', 'a', [`${nf1(deg)} DEG`]);
  debe('0622-1.6-E3', 'a@', [`${fmt(deg * 1.25)} €`]);
  debe('0622-1.6-E3', 'b@', [`${fmt(deg * 1.25)} €`]);
  debe('0622-1.6-E3', 'c@', [`${fmt(1500)} €`]);
  const f = new Date(Date.UTC(2027, 2, 10)); f.setUTCDate(f.getUTCDate() + 14);
  if (f.getUTCDate() !== 24 || f.getUTCMonth() !== 2) err('E3: 10 de marzo + 14 días no es 24 de marzo');
  debe('0622-1.6-E3', 'd', ['24 de marzo']);
  debe('0622-1.6-E3', 'final', [`${nf1(deg)} DEG = ${fmt(deg * 1.25)} €`, fmt(1500), '24 de marzo']);
}

function calc_0622_1_2b(ej, err) {
  const { fmt, debe, ent } = herramientas(ej, err);
  const id = '0622-1.2b-E1';
  const perdidos = 400, total = 1000, precio = 800, valorKg = 18, degKg = 8.33, tipo = 1.25;
  const valor = perdidos * valorKg, deg = perdidos * degKg, limite = deg * tipo;
  const reembolso = (perdidos / total) * precio;
  const indemn = Math.min(valor, limite);
  const pagar = indemn + reembolso;
  debe(id, 'a', [fmt(valor)]);
  debe(id, 'a', [`${ent(deg)} DEG`]);
  debe(id, 'a@', [`${fmt(limite)} €`]);
  debe(id, 'b', [fmt(valor), fmt(limite), fmt(reembolso)]);
  debe(id, 'b@', [`= ${fmt(pagar)} €`]);
  if (!(valor > limite)) err(`${id}: el valor debería superar el límite para que se aplique el tope`);
  // 7 días contados desde el día siguiente a la entrega, sin domingos ni festivos.
  const d = new Date(Date.UTC(2027, 2, 1));
  if (d.getUTCDay() !== 1) err(`${id}: el 1 de marzo de 2027 debería ser lunes`);
  let n = 0;
  while (n < 7) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() !== 0) n++; }
  const limiteFecha = `${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][d.getUTCDay()]} ${d.getUTCDate()} de marzo de ${d.getUTCFullYear()}`;
  debe(id, 'c@', [limiteFecha]);
  debe(id, 'final', [fmt(valor), `${ent(deg)} DEG = ${fmt(limite)} €`, fmt(pagar), limiteFecha.replace(/^\S+ /, '')]);
  debe(id, 'd@', ['1 de marzo de 2028']);
}

function calc_0622_1_4(ej, err) {
  const { fmt, debe } = herramientas(ej, err);
  const id = '0622-1.4-E1';
  const feu = 1850, emb = 2, contratados = 3;
  const basico = emb * feu, baf = 0.12 * basico, thc = emb * 180, doc = 65;
  const total = basico + baf + thc + doc;
  const demoras = 3 * 900, vacio = (contratados - emb) * feu;
  debe(id, 'a', [`2 × 1.850,00 = ${fmt(basico)} €`, `12 % × ${fmt(basico)} = ${fmt(baf)} €`, `2 × 180,00 = ${fmt(thc)} €`, `Documentación: ${fmt(doc)} €`]);
  debe(id, 'a@', [`= ${fmt(total)} €`]);
  debe(id, 'b@', [`= ${fmt(demoras)} €`]);
  debe(id, 'c@', [`= ${fmt(vacio)} €`]);
  debe(id, 'final', [fmt(total), fmt(demoras), fmt(vacio)]);
}

function calc_0622_2_12(ej, err) {
  const { fmt, debe, ent } = herramientas(ej, err);
  const id = '0622-2.12-E1';
  const L = 13.6, W = 2.45, H = 2.7, carga = 24000, pw = 650, pl = [1.2, 0.8, 1.4];
  const suelo = Math.floor(L / pl[0]) * Math.floor(W / pl[1]);
  const peso = Math.floor(carga / pw);
  const n = Math.min(suelo, peso);
  const kg = n * pw, pctCarga = (kg / carga) * 100;
  const vp = pl[0] * pl[1] * pl[2], vtot = L * W * H, vcarg = n * vp, pctVol = (vcarg / vtot) * 100;
  const estiba = vp / (pw / 1000);
  debe(id, 'a@', [`${suelo} palés`]);
  debe(id, 'b@', [`${peso} palés`]);
  debe(id, 'c', [`${n} palés`, `${ent(kg)} kg`]);
  debe(id, 'c@', [`${fmt(pctCarga)} %`]);
  debe(id, 'd', [`${fmt(vtot)} m³`, `${vp.toFixed(3).replace('.', ',')} m³`, `${fmt(vcarg)} m³`, `${fmt(pctVol)} %`]);
  debe(id, 'd@', [`${fmt(estiba)} m³/t`]);
  debe(id, 'final', [`${n} palés`, `${ent(kg)} kg (${fmt(pctCarga)} %`, `${fmt(vcarg)} m³ (${fmt(pctVol)} %`, `${fmt(estiba)} m³/t`]);
  if (suelo >= peso) err(`${id}: el factor limitante debería ser el espacio`);
}

function calc_0622_2_15(ej, err) {
  const { fmt, debe } = herramientas(ej, err);
  const id = '0622-2.15-E1';
  const pesos = [0.4, 0.3, 0.2, 0.1];
  const punt = { A: [8, 9, 7, 6], B: [10, 4, 6, 7], C: [8, 6, 8, 8] };
  const pond = {};
  for (const k of Object.keys(punt)) pond[k] = punt[k].reduce((s, v, i) => s + v * pesos[i], 0);
  const flete = { A: 2400, B: 1300, C: 1700 }, dias = { A: 3, B: 12, C: 6 };
  const fin = {}, tot = {};
  for (const k of Object.keys(flete)) {
    fin[k] = Math.round(60000 * 0.10 * dias[k] / 365 * 100) / 100;
    tot[k] = Math.round((flete[k] + fin[k]) * 100) / 100;
  }
  const mejorPond = Object.keys(pond).sort((a, b) => pond[b] - pond[a])[0];
  debe(id, 'a', [`${fmt(pond.A)}`, `${fmt(pond.B)}`, `${fmt(pond.C)}`]);
  debe(id, 'a@', [`ruta ${mejorPond} (${fmt(pond[mejorPond])})`]);
  for (const k of ['A', 'B', 'C']) debe(id, 'b', [`${fmt(fin[k])} €`, `${fmt(tot[k])} €`]);
  const baratos = Object.keys(tot).sort((a, b) => tot[a] - tot[b]);
  debe(id, 'b@', [`ruta ${baratos[0]} (${fmt(tot[baratos[0]])} €)`]);
  const viables = Object.keys(dias).filter((k) => dias[k] <= 7).sort((a, b) => tot[a] - tot[b]);
  debe(id, 'c', [`${fmt(tot.C)} €`, `${fmt(tot.A)} €`]);
  debe(id, 'c@', [`${fmt(tot[viables[1]] - tot[viables[0]])} € más barata`, `Elección: ruta ${viables[0]}`]);
  debe(id, 'final', [`A ${fmt(pond.A)}`, `B ${fmt(pond.B)}`, `C ${fmt(pond.C)}`, `A ${fmt(tot.A)} €`, `B ${fmt(tot.B)} €`, `C ${fmt(tot.C)} €`, `ruta ${viables[0]}`]);
  if (dias.B <= 7) err(`${id}: la ruta B debería incumplir el plazo`);
}

function calc_0622_3_4(ej, err) {
  const { fmt, debe } = herramientas(ej, err);
  const id = '0622-3.4-E1';
  const iprem = 20, kg = 300, valor = 4000, precio = 600, total = 1000;
  const limite = (iprem / 3) * kg;
  const indemn = Math.min(valor, limite), reemb = (kg / total) * precio;
  const pagar = indemn + reemb, pagarDecl = valor + reemb;
  const parali = (4 - 1) * 2 * iprem;
  debe(id, 'a', [`300 kg × 20/3 = ${fmt(limite)} €`, `se paga el límite: ${fmt(indemn)} €`, `300/1.000 × 600,00 = ${fmt(reemb)} €`]);
  debe(id, 'a@', [`= ${fmt(pagar)} €`]);
  debe(id, 'b@', [`= ${fmt(pagarDecl)} €`]);
  debe(id, 'c', [`${fmt(2 * iprem)} €`]);
  debe(id, 'c@', [`= ${fmt(parali)} €`]);
  debe(id, 'final', [`Límite ${fmt(limite)} €`, `${fmt(pagar)} € (${fmt(pagarDecl)} €`, `Paralización ${fmt(parali)} €`]);
  if (!(valor > limite)) err(`${id}: el valor real debería superar el límite`);
}

function calc_0622_3_8(ej, err) {
  const { fmt, debe, ent } = herramientas(ej, err);
  const id = '0622-3.8-E1';
  const fijoKm = 60000 / 100000, totalKm = fijoKm + 0.50;
  const km = 800 * 2, coste = km * totalKm, precio = coste * 1.10, porKm = precio / 800;
  debe(id, 'a@', [`${fmt(fijoKm)} €/km`]);
  debe(id, 'b@', [`${fmt(totalKm)} €/km`]);
  debe(id, 'c', [`${ent(km)} km`]);
  debe(id, 'c@', [`${fmt(coste)} €`]);
  debe(id, 'd', [`${fmt(precio)} €`]);
  debe(id, 'd@', [`${fmt(porKm)} €/km`]);
  debe(id, 'final', [`${fmt(fijoKm)} €/km`, `${fmt(totalKm)} €/km`, `${fmt(coste)} €`, `${fmt(precio)} € (${fmt(porKm)} €/km`]);
}

function calc_0622_3_10(ej, err) {
  const { fmt, debe } = herramientas(ej, err);
  const id = '0622-3.10-E1';
  const fob = 48000 + 800 + 150 + 350, cfr = fob + 2300;
  const tasa = 1.10 * 0.004, cif = cfr / (1 - tasa), prima = cif - cfr;
  debe(id, 'a', [`48.000,00 + 800,00 + 150,00 + 350,00`]);
  debe(id, 'a@', [`= ${fmt(fob)} €`]);
  debe(id, 'b@', [`= ${fmt(cfr)} €`]);
  debe(id, 'c', [`${fmt(cfr)} ÷ ${(1 - tasa).toFixed(4).replace('.', ',')}`]);
  debe(id, 'c', [`= ${fmt(cif)} €`, `= ${fmt(prima)} €`]);
  debe(id, 'final', [`FOB ${fmt(fob)} €`, `CFR ${fmt(cfr)} €`, `CIF ${fmt(cif)} € (prima ${fmt(prima)} €)`]);
  // comprobación inversa: la prima es el 110 % del CIF por la tasa
  if (Math.abs(prima - 1.10 * cif * 0.004) > 0.005) err(`${id}: la prima no cuadra con 110 % × CIF × tasa`);
}

export const CALCULOS = {
  '0622/1.6': calc_0622_1_6,
  '0622/1.2b': calc_0622_1_2b,
  '0622/1.4': calc_0622_1_4,
  '0622/2.12': calc_0622_2_12,
  '0622/2.15': calc_0622_2_15,
  '0622/3.4': calc_0622_3_4,
  '0622/3.8': calc_0622_3_8,
  '0622/3.10': calc_0622_3_10,
};
