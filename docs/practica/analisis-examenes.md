# Análisis de los modelos de examen de Madrid (COMS04)

Fuente: https://www.comunidad.madrid/servicios/educacion/pruebas-obtencion-titulos-tecnico-tecnico-superior-fp
(sección «Modelos pruebas distintas convocatorias»). Consultado el 2026-11-27.
Los PDF originales NO están en este repositorio: viven fuera, en `datos-descargados/`.

## Qué contiene cada zip (confirmado)

Solo PDF (con texto extraíble, no escaneados). Sin ejecutables ni soluciones.

| Convocatoria | Módulos incluidos |
|---|---|
| 2022-23 | 0179, 0622, 0623, 0625, 0627, 0822–0827, 0829 |
| 2023-24 | 0179, 0622, 0623, 0625, 0627, 0822–0827, 0829 |
| 2024-25 | 0179, 0622, 0623, 0625, 0627, 0822–0827, 1709 |
| 2025-26 | 0179, 0622, 0623, 0625, 0627, 0822–0827, 0829 |

Nombres (confirmado en el RD 1574/2011): 0822 Sistema de información de mercados, 0823 Marketing internacional,
0824 Negociación internacional, 0825 Financiación internacional, 0826 Medios de pago internacionales,
0827 Comercio digital internacional, 0829 Formación y orientación laboral (FOL). Ninguno está en tu lista de 1.º de Madrid
(inferido: son de 2.º). El 1709 (Itinerario para la empleabilidad I) solo aparece en 2024-25; el 2025-26 trae FOL (0829)
y no 1709 (confirmado por la lista de archivos). Qué examen cuenta para ti en 2026-27 está **no verificado**.

## Formato por módulo

| Módulo | Test | Parte práctica | Penalización |
|---|---|---|---|
| 0622 Transporte | 50 preguntas en 2025-26 (≈30 en años previos), 4 opciones; algún año 5-6 opciones | 2025-26: 4 pts (flete aéreo + AWB). 2024-25: costes de envío aéreo. 2022-23: flete marítimo + indemnización. 2023-24: peso tarifario aéreo | 2025-26: −0,06 por fallo (+0,12 acierto) |
| 0623 Económica y financiera | ~18 preguntas (5 pts) | 5 pts: problemas a desarrollar | 2025-26: no resta |
| 0625 Logística de almacén | ~60 en 2025-26 (6 pts) | 4 pts: 2 ejercicios | 2025-26: −0,06 |
| 0627 Gestión administrativa | ~25 (0,25 c/u) | Modelo 303 de IVA, operaciones con IVA/aduanas | no resta; −0,1 por falta de ortografía |

El formato **cambió en 2025-26** (0622 y 0625 pasan a 6 pts test / 4 pts práctica, con respuestas en columna).

## Calidad de los enunciados (inferido, a partir de leerlos)

- Nivel de conocimiento declarativo y de reconocimiento; las preguntas del 0622 de 2025-26 tienen distractores
  evidentemente falsos (parecen generados en bloque). Los años anteriores son más técnicos (NIMF 15, días de plancha,
  póliza flotante, peso tarifario).
- Errores/erratas detectados: «TRNASPORTE» en la cabecera 2025-26; el modelo 2024-25 de 0622 usa opciones a–f en alguna pregunta.
- Hay preguntas ambiguas (p. ej. 2025-26 nº 42 «intermodal frente a multimodal»). **No hay solucionario oficial**:
  cualquier «respuesta correcta» que extraiga de ellos sería mía, no verificada por Madrid.

## Reutilización (confirmado)

Aviso legal de comunidad.madrid: reutilización permitida si no se altera el contenido, se cita la fuente, se indica la
fecha de extracción y no se sugiere patrocinio. Copiar literalmente exigiría citar; modificarlo (reformular) queda fuera de
esa licencia. Decisión: redactar preguntas originales usando los exámenes solo como guía de temas, estilo y dificultad.

## Implicaciones para el diseño

1. Los exámenes reales mezclan temas que el RD reparte en varios módulos (aduanas y perfeccionamiento pasivo caen en el 0622).
   Hay que decidir si el banco sigue el currículo estricto o también lo que se pregunta (propuesta: currículo, con un tema
   o etiquetas para lo que Madrid pregunta de más).
2. El 0622 exige **cálculo** (peso volumétrico/facturable, tarifas, flete, indemnización CMR/seguro, AWB):
   hace falta sección de ejercicios con solución, como pediste.
3. Tipos de pregunta necesarios: opción única (la mayoría). No hay verdadero/falso ni respuesta múltiple en los modelos.
