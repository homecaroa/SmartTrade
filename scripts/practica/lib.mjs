// Carga de datos de data/practica (catálogo, bancos de preguntas y ejercicios). Sin dependencias.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const leer = (r) => JSON.parse(readFileSync(join(raiz, 'data', 'practica', r), 'utf8'));
export const existe = (r) => existsSync(join(raiz, 'data', 'practica', r));

// Rutas relativas a datos/ de los ficheros de un test.
export const ficheros = (t) => ({ preguntas: `${t.archivo}.json`, ejercicios: `${t.archivo}.ejercicios.json` });

export function cargarTodo() {
  const catalogo = leer('modulos.json');
  const bancos = {}, ejercicios = {};
  for (const m of catalogo.modulos) for (const u of m.unidades) for (const t of u.tests) {
    if (!t.archivo) continue;
    const f = ficheros(t);
    bancos[t.archivo] = leer(f.preguntas);
    if (existe(f.ejercicios)) ejercicios[t.archivo] = leer(f.ejercicios);
  }
  return { catalogo, bancos, ejercicios };
}

