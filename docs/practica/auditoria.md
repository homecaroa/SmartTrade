# Auditoría del banco y de la app (27/11/2026)

Alcance: 4 módulos (0622, 0623, 0625, 0627), 117 tests, 1.887 preguntas tras la limpieza, 10 ejercicios, app web.
Reproducible: `node scripts/practica/validar.mjs`, `node scripts/practica/auditar.mjs` y, con Playwright, la auditoría de interfaz
(`scratchpad`: abre los 117 tests en móvil y contesta todas las preguntas con su respuesta correcta).

## Resultado en una línea

La app y el esquema están bien. **El contenido tiene un defecto de fondo: en el 76-84 % de las preguntas la respuesta
correcta es la opción más larga** (por azar sería ~25 %). Un test se aprueba eligiendo siempre la opción más larga.

## Confirmado (medido)

| Comprobación | Resultado |
|---|---|
| Esquema, ids, 4 opciones, posiciones correctas (≤ 50 %), criterios, bundle al día | ✅ validar.mjs |
| Cálculo de los 10 ejercicios, recalculado de forma independiente | ✅ |
| Interfaz: 117 tests / 1.892 preguntas contestadas por la app, nota n/n en todos, veredicto «Correcto» en todas | ✅ (antes de la limpieza de duplicados; ahora 1.887) |
| Móvil (390 px): sin desbordamiento horizontal; 0 errores de consola; sin `localStorage` no se rompe | ✅ |
| Test final (nuevo): 60 preguntas por módulo, reparto proporcional por unidad, nota con penalización | ✅ probado en los 4 módulos |
| Cifras de las preguntas «oficiales» contra el texto de la fuente (65 comprobables) | ✅ 63; las 2 restantes son falsos positivos (cifra calculada; «tres mil» escrito en letras) |
| Casi duplicados dentro de un módulo | 5 pares → eliminadas 5 preguntas |
| Verificación «oficial» con fuente que dice «no leído» | 2 casos (0622-3.10-004 y 3.10-012, Incoterms) → pasadas a secundaria |

## Defecto principal (no resuelto)

Medido con `scripts/auditar.mjs`:

| Módulo | Correcta = opción más larga | Longitud correcta / distractores |
|---|---|---|
| 0622 | 79 % | 2,80× |
| 0623 | 76 % | 3,67× |
| 0625 | 81 % | 3,76× |
| 0627 | 84 % | 3,69× |

El 63 % de las preguntas tiene la correcta más de 2,5 veces más larga que la media de los distractores, y muchos
distractores son inverosímiles («Sin impuestos», «Solo el color»). Causa: las respuestas correctas se redactaron
completas (con matiz y cifra) y los distractores como etiquetas cortas.

Por qué importa: el objetivo es aprender, y el examen de Madrid tiene opciones de longitud comparable. Con este banco,
una nota alta no demuestra conocimiento.

**No se ha arreglado automáticamente** porque la única forma mecánica (tomar respuestas de preguntas hermanas como
distractores) puede producir preguntas con dos respuestas verdaderas, que es peor que el defecto. Hay que reescribir los
distractores a mano, con verosimilitud (error típico, cifra cercana, concepto vecino), prioritariamente en los tests
donde la correcta es la más larga en más del 60 % (lista en la salida de `auditar.mjs`).

`auditar.mjs` falla a propósito mientras no se corrija; no se debe bajar el umbral (sale de lo medido y del 25 % esperado).

## Otros riesgos conocidos (sin cambio)

- 38 % de las preguntas con fuente oficial leída; el resto, secundaria (≈13 %) o conocimiento general (≈50 %).
- El Código Aduanero leído es el texto original de 2013; el IVA descargado puede no tener las últimas reformas;
  el Reglamento 561/2006 es el original de 2006. Marcado en la fuente de cada pregunta.
- Los XML del BOE (`xml.php`) mezclan versiones históricas: **usar siempre el PDF «consolidado»** (así se detectó el
  error del art. 20 de la Ley 50/1980 en 0622-7.4, ya corregido).
- Sin ejercicios resueltos en 0623, 0625 y 0627.
- Currículo de Madrid posterior a 2012 no localizado (horas distintas en 0623/0625/Inglés).
