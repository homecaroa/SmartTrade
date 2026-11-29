# Esquema del banco de preguntas

## Catálogo

`data/practica/modulos.json` describe el módulo con las **unidades del libro** (7, que coinciden con los bloques del Decreto 95/2012).
Cada unidad lista sus **apartados** (con la página de inicio según el índice del libro) y los **tests** que los cubren.
Un test puede agrupar varios apartados pequeños (p. ej. «3.4» cubre 3.4 y 3.5). Id de test = primer apartado
(o `1.2a`/`1.2b` si un apartado grande se divide).

Campos de un test: `id`, `titulo`, `apartados[]`, `archivo` (`null` si está pendiente) y, opcional, `ra_extra[]`:
resultados de aprendizaje de **otras** unidades que sus preguntas pueden usar (el validador rechaza un criterio de otra unidad
si no está aquí; así un criterio mal puesto no pasa desapercibido).

## Preguntas

`data/practica/<módulo>/<test>.json` → `{ modulo, tema, titulo, preguntas: [...] }`.

```json
{
  "id": "0622-1.2b-007",
  "tipo": "opcion_unica",
  "enunciado": "…",
  "opciones": ["…", "…", "…", "…"],
  "respuesta": 0,
  "explicacion": "…",
  "criterio": "RA3.g",
  "fuente": "Convenio CMR, art. 23 (BOE-A-1974-753).",
  "verificacion": "oficial",
  "dificultad": 2,
  "visto_en": ["2025-26"]
}
```

| Campo | Regla |
|---|---|
| `id` | `<módulo>-<test>-<nº 3 cifras>`, único |
| `tipo` | solo `opcion_unica`; 4 opciones |
| `respuesta` | índice 0–3. La app baraja las opciones al mostrarlas: **no** usar «todas/ninguna de las anteriores» (el validador lo rechaza) |
| `criterio` | clave de `modulos.json › criterios` (`RA3.g` = resultado de aprendizaje 3, criterio g, texto literal del RD 1574/2011) |
| `verificacion` | `oficial` (texto normativo o documento oficial leído), `secundaria` (solo fuentes secundarias; revisar), `general` (conocimiento básico del currículo) |
| `visto_en` | convocatorias de Madrid donde el **tema** aparece (no que la pregunta sea copia). `[]` si no consta |
| `dificultad` | 1–3 |

El validador exige también: de 10 a 15 preguntas por test, enunciados no repetidos entre tests, ninguna posición de respuesta
correcta con más del 50 % y que todo apartado en alcance tenga un test asignado.

## Ejercicios

`data/practica/<módulo>/<test>.ejercicios.json`: `enunciado`, `datos[]`, `partes[]` (`texto`, `puntos`, `solucion[]` paso a paso),
`resultado_final`, `fuente`, `verificacion`. Las partes deben sumar `puntos`.

**Cada fichero de ejercicios debe tener su comprobación en `scripts/practica/calculos.mjs`**, que recalcula las cifras con código
independiente y las exige en la parte (y, para el resultado, en la última línea de la parte) que las calcula; si no, el
validador falla. Regla aprendida con mutaciones: comprobar «la cifra aparece en algún sitio» deja pasar erratas, porque el
resultado final la repite.

## Reglas de calidad (decididas con el dueño)

- Preguntas **originales**: los modelos de Madrid solo guían temas, estilo y dificultad. Su licencia (aviso legal de
  comunidad.madrid) permite reutilizar sin alterar el contenido y citando fuente y fecha; reformular queda fuera.
- Todo dato que cambia (límites, plazos, cifras) se contrasta con fuente oficial y se anota en `fuente`.
- Lo que no se pueda verificar se marca `secundaria` o `general`; nunca se presenta como oficial.
