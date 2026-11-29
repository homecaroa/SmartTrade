// Uso: node scripts/practica/estadisticas.mjs  → escribe docs/practica/estado.md (generado; no editar a mano).
// Resume qué hay, cuánto está respaldado por fuente oficial y qué preguntas conviene revisar.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { raiz, cargarTodo } from './lib.mjs';

const { catalogo, bancos, ejercicios } = cargarTodo();
const L = ['# Estado del banco (generado)', '', 'Generado con `node scripts/practica/estadisticas.mjs`. No editar a mano.', ''];
const total = { oficial: 0, secundaria: 0, general: 0 };
let totalPreg = 0, totalEj = 0;
const revisar = [];

L.push('## Cobertura por test', '', '| Test | Apartados | Preguntas | Oficial | Secundaria | General | Ejercicios |', '|---|---|---|---|---|---|---|');
for (const mod of catalogo.modulos) {
  L.push(`| **${mod.codigo} ${mod.nombre}** | | | | | | |`);
  for (const u of mod.unidades.filter((x) => x.en_alcance)) {
    for (const t of u.tests) {
      const b = t.archivo && bancos[t.archivo];
      if (!b) { L.push(`| ${t.id} ${t.titulo} | ${t.apartados.join(', ')} | — | | | | |`); continue; }
      const c = { oficial: 0, secundaria: 0, general: 0 };
      for (const q of b.preguntas) {
        c[q.verificacion]++; total[q.verificacion]++;
        if (q.verificacion === 'secundaria') revisar.push([q.id, q.enunciado, q.fuente]);
      }
      const ne = ejercicios[t.archivo] ? ejercicios[t.archivo].ejercicios.length : 0;
      totalPreg += b.preguntas.length; totalEj += ne;
      L.push(`| ${t.id} ${t.titulo} | ${t.apartados.join(', ')} | ${b.preguntas.length} | ${c.oficial} | ${c.secundaria} | ${c.general} | ${ne} |`);
    }
  }
}
L.push('', `**Total:** ${totalPreg} preguntas y ${totalEj} ejercicios. Oficial ${total.oficial} (${Math.round((100 * total.oficial) / totalPreg)} %), secundaria ${total.secundaria}, general ${total.general}.`, '');
L.push('## Preguntas con fuente secundaria (revisar contra la fuente primaria)', '');
for (const [id, e, f] of revisar) L.push(`- **${id}** — ${e}  \n  _Fuente:_ ${f}`);
writeFileSync(join(raiz, 'docs', 'practica', 'estado.md'), L.join('\n') + '\n');
console.log(`docs/practica/estado.md: ${totalPreg} preguntas, ${totalEj} ejercicios; oficial ${total.oficial}, secundaria ${total.secundaria}, general ${total.general}`);
