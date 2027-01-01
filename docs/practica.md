# Tests de estudio (`/practica`)

Añadido el 28/11/2026. Banco de preguntas tipo test de los cuatro módulos de 1.º cuyo libro de texto tiene índice propio:
0622 Transporte internacional, 0623 Gestión económica y financiera, 0625 Logística de almacenamiento y 0627 Gestión
administrativa. 117 tests, 2.022 preguntas (1.887 hasta el 30/11/2026; ver «Ampliación de las unidades flojas»).

## Origen y dónde vive todo (cambio del 29/11/2026)

Hasta el 28/11/2026 el banco se escribía y auditaba en una web estática aparte (`tests-comercio-internacional`) y aquí solo
había una copia, de modo que había que mantener dos sitios sincronizados. **El dueño decidió fusionar ambos proyectos: la
fuente de verdad es ahora este repositorio** (`data/practica`). Esa web queda retirada; la interfaz es la de Next.js y lo que
tenía de valor se ha portado:

- **Datos:** `data/practica/modulos.json` (catálogo, RA, criterios, niveles de verificación) y un JSON por test; los ejercicios
  de cálculo (`*.ejercicios.json`, solo 0622) se ven en `/practica/<módulo>/<test>/ejercicios`.
- **Auditorías** (`scripts/practica/`, sin dependencias, salen con código 1 si fallan; `npm run practica:validar`,
  `practica:auditar`, `practica:estado`) y la prueba `tests/practica.test.ts` que las ejecuta: esquema, ids y enunciados únicos,
  criterios coherentes con la unidad, comprobación de cálculo de cada ejercicio (`calculos.mjs`), sesgo de longitud.
- **Informes y decisiones:** `docs/practica/` (auditoría del 27/11/2026, esquema, análisis de exámenes de Madrid, currículo
  de 0622, estado generado). Algunos se escribieron en la web antigua; sus rutas de scripts ya están actualizadas.
- **Lo que no se ha portado:** la app estática (HTML/JS, abrir con doble clic) y su paquete `js/datos.js`; ya no hacen falta.

Para corregir o añadir una pregunta: editar el JSON de `data/practica`, `npm run practica:validar && npm run practica:auditar`
y `npm test`. Las explicaciones y fuentes de cada pregunta son parte del dato: no se cambia una respuesta sin cambiar ambas.

## Decisiones

- **Sección propia, sin red y sin base de datos**, como el Modo Aprendizaje: ficheros estáticos validados con zod al
  cargarse (`lib/practica/schema.ts`); un fichero mal formado da un error con su nombre, nunca una pregunta rota.
- **Azar solo con semilla**: el orden de preguntas y de opciones sale de `semillaDe(clave, intento)`. «Repetir» sube el nº de
  intento; el mismo intento se reproduce igual. Una prueba vigila que `lib/practica` no use `Math.random` ni la hora.
- **Progreso en localStorage** (intento y mejor resultado), clave versionada `smartrade:practica:v1:…`. Es una comodidad:
  sin almacenamiento todo funciona igual.
- **Dos modos**: estudio (corrige cada pregunta, con explicación, criterio y fuente) y test final de 60 preguntas
  repartidas por peso de cada unidad (resto mayor, mínimo 1 por unidad), sin corrección hasta entregar.
- **Nota del test final** = (aciertos − 0,5 · fallos) / total · 10, mínimo 0; blancos no puntúan. Es una convención
  didáctica del proyecto, no la norma de ningún examen concreto, y la pantalla lo dice.

## Integración con el resto de SmarTrade y orden de estudio (29/11/2026)

Prioridades del dueño: integración total y estudio primero por unidad didáctica y después con el test final.

**La llave común es el resultado de aprendizaje oficial** (RD 1574/2011), escrito como `0622-RA3`:
- en las preguntas, el criterio (`RA3.b`) se traduce a ese código (`lib/progress/links.ts`, `raCode`);
- las decisiones de la Campaña ya usaban ese código;
- los casos prácticos tienen su correspondencia documentada en `docs/curriculo.md`.

**Qué se ha añadido:**
- **Progreso por resultado de aprendizaje** (`lib/practica/progress.ts`). El test guarda, en este navegador, la última respuesta a cada pregunta con su resultado. En modo estudio se guarda al contestar; en examen, al entregar.
- **«Mi progreso»** (`/progreso`, en el menú). Muestra cada resultado de aprendizaje del módulo con su texto oficial y dos barras: el acierto en los tests y el dominio de tus decisiones en la Campaña, que se reconstruye con su propio motor. Cada uno trae sus enlaces: el test que más lo trabaja, los niveles de la Campaña que lo califican y el caso práctico. «Sin datos» cuando no hay respuestas, nunca 0 %.
- **Enlaces cruzados:**
  - en la Campaña, cada competencia del dominio y cada decisión explicada enlazan al test que la practica;
  - al terminar un test, se ofrece dónde aplicarlo (nivel de la Campaña, caso práctico).
- **Test de la unidad didáctica completa** (`/practica/<módulo>/ud/<n>`): 30 preguntas de todos sus apartados, repartidas por peso y corregidas al entregar. La página del módulo sigue el orden de estudio: los tests de cada apartado, el test de la unidad y, al final, el test final del módulo.

- **Registro de tests terminados** (petición del dueño, 29/11/2026). Cada intento terminado guarda fecha, test, tipo (estudio o con nota), aciertos, blancos y nota sobre 10: con penalización en los tests con nota y sin penalizar en estudio. Se ve en «Mi progreso» (con filtro por módulo y nota media) y, al terminar un test, se muestran los últimos intentos de ese mismo test. Se guarda en el navegador, como mucho los 500 últimos. La fecha la pone la interfaz; la lógica de los tests sigue sin usar la hora.
- **Resumen por asignatura en la lista de módulos** (petición del dueño, 01/01/2027: saber a cuál dedicar más tiempo y
  cuál se ha practicado menos). Cada tarjeta de `/practica` muestra, del historial de este navegador:
  - los tests de tema hechos frente a los que tiene, con una barra;
  - los intentos terminados;
  - la **nota media**, que es la de la última nota de cada test de tema (cómo vas ahora) y se calcula sin penalizar;
  - el **último examen** (test final de unidad o del módulo), aparte porque penaliza los fallos.

  Sin intentos pone «Sin empezar», no un 0. El cálculo está en `resumenPorModulo` (`lib/practica/progress.ts`).
- El test de la unidad completa se llama **«Test final de la UD»**, como lo llama el dueño. Si la unidad tiene menos de 30 preguntas, entran todas (la UD6 de 0625 tiene 27).

**Tablas de correspondencia** (`lib/progress/links.ts`):
- **Resultado → niveles de la Campaña:** sacada del código de cada nivel. `tests/progress.test.ts` falla si deja de coincidir.
- **Resultado → casos:** solo enlaza lo que `docs/curriculo.md` marca como trabajado «Sí».

## Honestidad sobre la fiabilidad del contenido

Cada pregunta lleva `verificacion`, que la interfaz muestra al corregir:
- `oficial`: contrastada con el texto oficial leído (BOE, convenio, reglamento).
- `secundaria`: basada en libro o guía, sin el texto oficial leído.
- `general`: conocimiento del sector sin fuente oficial leída. **No es «falso»**, pero tampoco está verificado.

En el momento de la copia: 592 oficial, 249 secundaria, 1.046 general (≈ 62 % sin fuente oficial leída). Las normas
cambian (p. ej. el interés de mora del art. 20 de la Ley 50/1980 estaba mal por usar el texto de 1980). El currículo de
Madrid posterior a 2012 no se ha localizado: las horas y apartados de 0623, 0625 y 0627 siguen el índice del libro.

## Calidad del banco (qué vigila la prueba)

`tests/practica.test.ts` repite aquí las comprobaciones que lo hacen servir para estudiar:
- ids y enunciados únicos en todo el banco, opciones distintas, `oficial` incompatible con «no leída» en la fuente;
- **sesgo de longitud**: la correcta no puede ser la opción más larga ni la más corta en más del 40 % de un módulo. Medido el
  27/11/2026: era 79 % en 0622, 81 % en 0625, 84 % en 0627 y 76 % en 0623 (bastaba elegir la más larga para aprobar);
  tras reescribir distractores, 31 %, 21 %, 37 % y 37 %. El umbral sale de lo esperable con longitud independiente (~25 %).
- **ninguna pregunta remite a otra** (30/11/2026). El dueño vio «Con los datos de la pregunta anterior…» detrás de una pregunta
  ajena: el orden se baraja y los tests de UD y de módulo sacan muestras sueltas. Se reescribieron 36 enunciados de 0623, 0625
  y 0627 con sus datos dentro (cifras recalculadas) y la auditoría rechaza las fórmulas de encadenamiento (mutación: rojo).

## Distractores absolutos (29/11/2026, prioridad 2 del dueño: «fieles al temario y tipo test»)

**Problema medido.** En muchas preguntas, dos o más opciones incorrectas eran absolutas («solo…», «nunca…», «siempre…», «ninguna…») y la correcta no. Se acertaban descartando lo absoluto, sin saber la materia. Muchas veces la correcta era además la única enumeración completa («alquiler, personal, energía y seguros») frente a versiones con «solo» de un elemento. Afectaba al 13 % de las preguntas de 0622 y 0623, al 19 % de 0625 y al 9 % de 0627: 255 en total.

**Corrección.** Se reescribieron los distractores de esas 255 preguntas con errores **plausibles**:
- enumeraciones de la misma forma con un elemento equivocado o uno clave que falta;
- confusiones típicas entre convenios o figuras (CMR y Ley 15/2009, SL y colectiva, entrega intracomunitaria y exportación…);
- plazos, límites o porcentajes equivocados.

No se tocaron el enunciado, la respuesta correcta, la explicación ni la fuente. En las preguntas legales, cada distractor es incorrecto según la norma que cita la propia pregunta. En 0627 se reequilibraron longitudes: con distractores más cortos, la correcta pasaba a ser la más larga en el 41 %.

**Resultado:** 0 preguntas delatoras en los cuatro módulos. La auditoría lo vigila desde ahora (`auditar.mjs`, apartado 1 bis): falla por encima del 3 % por módulo. Con el banco anterior falla (comprobado: 0625, 77 preguntas, 19 %).

**Lo que esto NO cambia.** El nivel de verificación de cada pregunta sigue igual: una pregunta «general» sigue sin fuente oficial leída. Las explicaciones de muchas preguntas siguen siendo escuetas; mejorarlas es otro trabajo.

## Revisión de calidad antes de enseñarlo al profesorado (16/12/2026)

Encargo del dueño: el centro va a revisar la app. Se buscó lo que un profesor encontraría primero.

- **Cálculos (218 preguntas con cifra como respuesta).** Script que recalcula cada «a op b = c» de la explicación y
  exige que la cifra correcta aparezca en ella. Sin errores de cálculo: las 70 marcas eran cadenas de operaciones
  («a + b + c = d») leídas por tramos, revisadas a mano. Se corrigió una redacción (0622-2.12-010, «13,6 ÷ 1,0 = 13»).
  Diez explicaciones no decían cuál es la respuesta (56 horas, 90 días, régimen 40…): ahora empiezan por ella.
- **Normas que cambian.** Contrastadas en fuente primaria:
  - Brexit (0627-1.4-021): **estaba mal**. Decía que al salir de la UE el 31/01/2020 el Reino Unido quedó fuera del
    mercado único; hubo periodo transitorio hasta el 31/12/2020. Reescrita.
  - Impuesto sobre Sociedades (0623-6.5-003): el 25 % general y el 15 % de nueva creación siguen; la explicación
    omitía los tipos reducidos de la Ley 7/2024 (2026: 23 % reducida dimensión; 19 % y 21 % microempresas, AEAT).
  - Intrastat (0627-4.5-012): 400.000 € es correcto en 2026; se avisa del proyecto de 800.000 € desde 2027.
  - Sin cambios porque siguen vigentes: revisión del precio por gasóleo con umbral del 5 % (art. 38 Ley 15/2009,
    redacción del RDL 9/2026), Montreal 26 DEG, capital mínimo de la SL de 1 €, Ley 3/2004.
- **Términos obsoletos** (DAT, DDU, Incoterms 2010…): solo aparecen como historia, correctamente.
- **Supuestos prácticos.** El caso de Nueva York decía «sin acuerdo comercial»: desde 2025 hay un marco UE–EE. UU.
  con un arancel máximo del 15 %, y la aceituna negra española paga antidumping y compensatorios desde 2018. La
  lección (sin acuerdo preferencial, acreditar el origen no rebaja el arancel) sigue siendo correcta; la ficha ahora
  lo dice todo y avisa de que el 8 % del caso no es el tipo real. Bicicletas (antidumping revisado por el Reglamento
  2025/2146) y México (acuerdo de 2026 firmado, sin entrada en vigor confirmada) ya remitían a TARIC y al «acuerdo
  vigente»: sin cambios.
- **Límite:** no se han releído una a una las 2.839 preguntas; se priorizaron cálculos, cifras legales y normas con
  fecha. Lo marcado «general» sin fuente primaria sigue siéndolo.
- **Logística de almacenamiento (0625), lectura completa de las 498 preguntas.** 19 correcciones:
  - **Errores de contenido:** el depósito franco (2.4-007) se presentaba como figura vigente y el CAU lo suprimió en
    2016 (art. 210; se revocaron o pasaron a zona franca o depósito aduanero): ahora la pregunta es sobre eso. La
    zona franca (2.4-006) citaba un art. 158 que no corresponde: ahora arts. 243 y 245 CAU. La pregunta de envases
    (6.1-010) citaba como fuente la Ley 11/1997; ahora Ley 7/2022 y RD 1055/2022.
  - **Ambigüedades:** la desviación en euros (4.3-018) usaba B2/C2 al revés que su pregunta hermana (4.3-009); el
    corte del ABC al 80 % (5.4-014) admitía dos lecturas y ahora el enunciado da la regla; «más rotación (A)»
    (5.4-006) mezclaba el ABC por valor con el de ubicación por salidas.
  - **Forma:** una correcta que repetía el enunciado (3.6-012, WMS), otras con forma distinta o en un extremo de
    longitud, y explicaciones que no decían la respuesta o aludían a una «salida» que el enunciado no tenía (5.1-014).
  - Sin errores de cálculo en las fórmulas de stock, PMP, Wilson, PMM, ABC ni OTIF.

## Tests de tema con rotación (12/12/2026, decisión del dueño)

- **Antes:** cada intento de un test de tema mostraba el test entero; repetirlo solo cambiaba el orden de preguntas y
  opciones. Las preguntas nuevas solo salían en los tests finales de unidad (30) y de módulo (60), que muestrean.
- **Ahora:** cada intento toma 10 preguntas (`TAM_TEMA`) del banco del tema, primero las que aún no has visto.
  - Con 20 en el banco, el segundo intento es entero nuevo. Con 25, el tercero trae las 5 que faltaban y completa con
    vistas. Cuando las has visto todas empieza otra vuelta, sin repetir las del último intento.
  - Un test con 10 preguntas o menos se muestra entero, como antes, y su botón sigue diciendo «Repetir con otro orden».
  - Las vistas se guardan en el navegador junto al nº de intento y la mejor nota (`vistas`, opcional: lo guardado antes
    sigue valiendo). Se anotan al terminar un intento, así que recargar la página tras terminarlo ya trae otras.
  - Lógica pura y con pruebas en `lib/practica/engine.ts` (`rotacion`, `anotarVistas`); cuatro mutaciones en rojo.
  - Comprobado en el navegador con Inglés profesional 1.1 (20 preguntas): intento 2 sin ninguna del 1, intento 3 sin
    ninguna del 2, recarga sin ninguna del 3.
- **Ampliación a 20 por test (12/12/2026, en curso, asignatura a asignatura).**
  - Hecho: Incoterms, 19 tests × 20 = 380 preguntas (+167). Las nuevas van al final de cada test, así que los ids de
    las anteriores no cambian y el progreso guardado sigue valiendo.
  - Las nuevas son 34 oficiales y 133 generales. «Oficial» solo cuando la respuesta sale de lo que se leyó de la
    ICC: la tabla de la nota de riesgo arancelario (quién despacha exportación e importación, quién paga aranceles,
    qué reglas son solo marítimas) y el apartado de cambios de la página de 2020 (cláusulas A en CIP y C en CIF,
    DPU en lugar de DAT). Trece que al redactarlas citaban la nota pero dependían de algo que no dice
    (contenedores, carga, flete, qué incluye cada precio) se bajaron a «general», igual que el 110 % y la descarga
    en DAP, que no están en el texto leído. Las generales enseñan mecánica estable de la regla o son cálculos con los
    datos del enunciado.
  - Sesgo de longitud: al redactarlas, en torno al 45 % de las nuevas tenía la correcta en un extremo. Se corrigieron
    una a una (un distractor más largo o más corto) hasta cero; en el monográfico queda el 9 % más larga y el 3 % más
    corta.
  - Las auditorías cazaron dos casi duplicados (otra vez «¿qué diferencia hay entre CPT y CIP / CFR y CPT?», que ya
    estaban en 2.3, 2.4 y 0627) y un par de distractores absolutos: se sustituyeron o reescribieron.
  - Hecho (17/12/2026): Transporte internacional, sus 40 tests con 20 o más (+199: 73 de la unidad 1, 65 de la 2,
    52 de la 3 y 9 en siete tests sueltos). Todas «general»: conceptos, cálculos con los datos del enunciado y datos
    de convenios (La Haya-Visby, CMR) no releídos hoy en fuente primaria. Sesgo de longitud: al redactarlas, en torno
    al 70 % tenía la correcta como la más larga; corregidas una a una hasta cero. Las auditorías cazaron seis
    duplicados con otras asignaturas o con la unidad 1 (fluvio-marítimo, cross-docking, logística inversa, empatía en
    1709, descarga en DAP, agente de carga IATA) y se sustituyeron.
  - Hecho (17/12/2026): Logística de almacenamiento, sus 32 tests con 20 o más (+89 en 21 tests). Todas «general»
    (hoja de cálculo, depósito, normativa de almacenaje, equipos, stocks) o cálculos con los datos del enunciado.
    Sesgo de longitud: siete de cada diez con la correcta como la más larga al redactarlas; corregidas hasta cero.
  - Hecho (18/12/2026): Gestión administrativa, sus tests con 20 o más (+65 en 19 tests). Todas «general» (balanza
    de pagos, organismos, defensa comercial, origen, clasificación, valoración, IVA, DUA, deuda aduanera, OEA,
    regímenes y destinos) o cálculos con los datos del enunciado. Sesgo de longitud: 45 de 65 en un extremo al
    redactarlas; corregidas hasta cero. Tres distractores absolutos («nunca», «solo») reescritos.
  - Hecho (18/12/2026): Gestión económica, sus tests con 20 o más (+42 en 12 tests). Todas «general» (organismos
    del transporte, interés, IVA, balance, PGC, cuentas anuales, tributos, inversiones) o cálculos con los datos del
    enunciado. Sesgo de longitud corregido salvo un cálculo cuya correcta es «0 €». La auditoría cazó un enunciado
    casi repetido con la unidad 7 (fondo de maniobra), sustituido.
  - Con esto, todos los tests de todas las asignaturas tienen 20 preguntas o más.
- **Lo que cuesta:** un intento de un test que hoy tiene 20-30 preguntas pasa a tener 10. A cambio, repetir trae
  preguntas distintas.
- **El banco se amplía a un mínimo de 20 por test** (decisión del dueño), empezando por Transporte internacional e
  Incoterms, que tienen los tests más cortos.

## Tests hechos y su nota en la página del módulo (30/11/2026, petición del dueño)

Cada tarjeta de `/practica/<módulo>` (apartados, test final de cada UD y test final del módulo) muestra «✓ Hecho», la última
nota y, si se repitió, cuántas veces y la mejor. Sale del historial de intentos terminados de este navegador
(`resumenPorTest` en `lib/practica/progress.ts`; componente `components/practica/estado-tests.tsx`). Verde con 5 o más,
ámbar por debajo. `tests/progress.test.ts` comprueba que las insignias usan las mismas claves con que cada test guarda su
intento: si divergieran, la marca no saldría nunca y ningún render lo delataría (mutación comprobada: rojo).

## Ampliación de las unidades flojas (30/11/2026, prioridad 3 del dueño: «batería extensa»)

**Problema.** El test final de cada UD saca 30 preguntas (`TAM_UNIDAD`). Siete unidades de las asignaturas que se cursan tenían
menos de 60, y 0625 UD6 tenía solo 27, menos que el propio test: repetirlo daba casi siempre las mismas preguntas.

**Criterio.** Al menos 60 preguntas por unidad: el doble del tamaño del test, para que dos intentos seguidos no coincidan en su
mayor parte. Es una decisión documentada, no estimada. Las 7 unidades de 0622 ya lo cumplían.

**Qué se añadió: 135 preguntas** en los apartados existentes, con los ids correlativos.

| Unidad | Antes | Después |
|---|---|---|
| 0623 UD1 | 58 | 61 |
| 0623 UD4 | 38 | 60 |
| 0623 UD5 | 46 | 60 |
| 0623 UD7 | 49 | 60 |
| 0625 UD1 | 55 | 61 |
| 0625 UD4 | 43 | 60 |
| 0625 UD6 | 27 | 60 |
| 0625 UD7 | 31 | 60 |

- **Cálculos.** Algo más de un tercio son de cálculo con los datos del enunciado: payback, VAN, amortización, periodo de
  maduración, coste por hora y por pedido, presupuesto flexible, tasas de devolución o indicadores de calidad. Son comprobables
  sin fuente externa y sus cifras se recalcularon aparte.
- **Normativa leída en el BOE el 30/11/2026** (12 preguntas «oficial»):
  - Ley 7/2022: jerarquía de residuos del art. 8.1, y las definiciones de reutilización, preparación para la reutilización,
    reciclado, valorización y responsabilidad ampliada del productor del art. 2.
  - RD 1055/2022: envase reutilizable y envase industrial (art. 2), y el sistema de depósito, devolución y retorno y la
    obligación del productor (art. 17.1 f y h).
  - La exención de las exportaciones (art. 21 de la Ley del IVA), ya leída antes.
- **Cuando no se leyó la norma**, la pregunta queda como «general» y lo dice su fuente: PGC, art. 19 de la LPRL y proceso
  monitorio de la LEC.
- **Calidad.**
  - Los distractores se alargaron donde hacía falta: entre las nuevas, la correcta es la opción más larga en el 21 % (por azar
    sería ~25 %).
  - No hay distractores absolutos en pareja.
  - Tres preguntas de cobros que repetían otras de 0623 3.5 (factoring, confirming y descuento de efectos) se sustituyeron
    antes de entrar.
- **Resultado.** El banco pasa de 1.887 a 2.022 preguntas: oficial 604, secundaria 249, general 1.169.

## Transporte internacional: explicaciones reescritas (02/12/2026)

Las 100 explicaciones escuetas (16 %) de Transporte internacional de mercancías se reescriben, como antes las de las otras
tres asignaturas. En las preguntas «oficial» se cita el mismo artículo que su fuente (CMR, Ley 15/2009, ADR, Montreal,
Reglamento 561/2006, Ley de Contrato de Seguro, Ley de Navegación Marítima). Ningún nivel de verificación cambia.

Con esto, los cuatro módulos quedan sin explicaciones de menos de 60 caracteres, y la auditoría baja el umbral del 25 % al 2 %.
El test 7.2 (seguros) tenía la correcta como opción más larga en el 63 %; se alargan 9 distractores y la auditoría ya no da
avisos en ningún módulo.

## Aduanas contrastadas con la Agencia Tributaria (01/12/2026, decisión del dueño)

EUR-Lex rechaza la descarga automática del Código Aduanero de la Unión, y la copia del DOUE en el BOE tiene un control
antirrobots. El dueño eligió contrastar con la Agencia Tributaria, la autoridad aduanera española. Sus páginas explican la
norma, pero no son el texto legal, así que las preguntas quedan como **«secundaria»** y no como «oficial».

**23 preguntas contrastadas,** con la página de la AEAT citada en su fuente:
- clasificación (SA 6 dígitos, NC 8 y TARIC 10);
- valor en aduana: valor de transacción, orden de los métodos secundarios y DV1 a partir de 20.000 €;
- origen preferencial y no preferencial;
- declaración sumaria de entrada (en general la presenta el transportista, art. 127.4 del CAU);
- representación directa e indirecta;
- EORI;
- Intrastat (umbral de 400.000 € al año, por flujo);
- plazo de pago de la deuda aduanera: 10 días, según la nota informativa 03/2026, que cita el art. 108.1 del CAU;
- cuaderno ATA.

**Método.** Se leyó el texto de cada página o PDF de la sede electrónica. Los resúmenes del buscador no se usaron como
fuente. Ninguna respuesta ha tenido que cambiar; sí se han precisado las explicaciones.

**Pendiente:**
- unas 115 preguntas de los temas 3 a 5 sin fuente oficial: barreras comerciales, política agrícola común y otros
  regímenes;
- el texto del CAU, si algún día está accesible.

## Gestión administrativa del comercio internacional: tema 2 y explicaciones (01/12/2026)

- **Tema 2 (sistemas de información): de 33 a 60 preguntas.** Hay 14 nuevas sobre fuentes de información, estudio de
  mercado, oferta y riesgo país, y 13 sobre bases de datos, CRM, comunicación y archivo. Los dos tests quedan en 30, el máximo.
- **Código de Comercio, art. 30, leído en el BOE:**
  - la documentación se conserva seis años desde el último asiento;
  - el cese del empresario no le exime de conservarla, y si fallece la obligación pasa a sus herederos;
  - en las sociedades disueltas, la obligación recae en los liquidadores.

  La pregunta de conservación que ya había pasa a «oficial» y hay dos nuevas «oficial».
- **Explicaciones escuetas: de 94 a 0.**
  - En las preguntas «oficial», la explicación se ciñe al artículo citado.
  - En la de importación temporal se mantiene el artículo de su fuente leída (art. 250 del CAU) en lugar del que se
    recordaba (251), porque EUR-Lex no deja comprobarlo.
- **Sesgo de longitud.** Los tests 1.1–1.2 y 3.7–3.8 tenían la correcta como opción más larga en el 63 %. Se alargaron 24
  distractores y la auditoría ya no avisa. En las preguntas nuevas, la correcta es la más larga en el 4 %.
- **Banco:** 2.099 preguntas.

## Apartados flojos de Gestión económica, ampliados (01/12/2026)

Al seguir el libro quedaron apartados casi sin preguntas propias. Se añaden 50 preguntas, de modo que el banco pasa a 2.072:

| Apartado | Preguntas | Dónde |
|---|---|---|
| 2.5 Organismos con competencias en transporte | 12 | Test propio (`2.5`). 11 son «oficial», con la LOTT leída en el BOE: Conferencia Sectorial (art. 9), inspección (art. 33), Consejo Nacional de Transportes Terrestres (art. 36), Juntas Arbitrales (arts. 37-38, presunción de arbitraje hasta 15.000 €) y Registro de Empresas y Actividades de Transporte (art. 53). |
| 3.2 Necesidades de inversión | 8 | Test 3.1, que pasa a admitir criterios del RA4 (`ra_extra`). |
| 4.8 Aplicación de gestión de compras | 6 | Test 4.3. |
| 5.1 Presupuestos, 5.8 Base de datos de clientes y 5.9 Aplicación de facturación | 11 | Test 5.1, que queda en 30, el máximo. |
| 6.14 Aplicación de contabilidad | 6 | Test 6.5. |
| 7.8 Hoja de cálculo para ratios | 7 | Test 7.3. |

Los distractores se alargaron donde delataban la respuesta: la correcta es la más larga en el 22 % de las nuevas.

## Gestión administrativa del comercio internacional: índice cotejado (01/12/2026)

Con las fotos del índice del dueño se confirmó que el banco ya seguía su libro (Academia del Transportista). Los 51
apartados y sus páginas coincidían.

**Corregido:**
- Las páginas de inicio de los temas 1, 3 y 5: eran 8, 101 y 189, y el libro dice 7, 100 y 188.
- Los títulos de los apartados, que estaban abreviados y ahora son los completos del libro.
- El orden de los tests de los temas 1 y 3, que no seguía al libro: el de Incoterms (apartado 1.1) aparecía el último.

Una prueba vigila ese orden.

## Gestión económica y financiera sigue el libro (01/12/2026)

El dueño envió fotos del índice de su libro. Los 7 temas coincidían con las unidades del banco, que seguían el Decreto,
pero no los apartados: el libro tiene 59 y el banco tenía 26 tests.

**Qué cambia:**
- Títulos y páginas de los temas y de los 59 apartados, tal como están en el libro.
- Cada test se asigna a los apartados del libro que cubre y se ordena como en el libro.
- En pantalla, el test se numera como el libro («1.6–1.7»), con `etiquetaTest` en `lib/practica/catalog.ts`.

**Qué NO cambia, a propósito:** el id interno de cada test (0623:1.3…), que es la clave del historial, las notas y las
respuestas guardadas en el navegador, y parte del id de cada pregunta. Renumerarlos borraría el progreso del dueño.

**Cobertura.** Algunos apartados quedan asignados a un test cercano pero casi sin preguntas propias: 2.5, 3.2, 4.8, 5.1,
5.8, 5.9, 6.14 y 7.8 (organismos del transporte, aplicaciones informáticas, presupuestos). Es lo siguiente que hay que
ampliar.

## Explicaciones que enseñan (30/11/2026, petición del dueño)

**Problema.** Al fallar, la explicación es lo que enseña, y muchas no explicaban nada («Es la base del PGC», «Útil en
listados largos»). Con menos de 60 caracteres había: 0625 376 de 498 (76 %), 0623 227 de 493 (46 %), 0627 23 % y 0622 16 %.

**Qué se hizo.** Se reescribieron las 603 de 0623 y 0625 para que digan por qué la correcta lo es y, cuando hay un error
típico, en qué falla (en los cálculos, de dónde sale la cifra equivocada).
- En las preguntas «oficial», la explicación se ciñe a lo que dice el artículo citado: se recortaron añadidos que no se
  habían leído (arts. 306 y 309 del Código de Comercio, arts. 119 y 123 de la LOTT).
- No se cambió el nivel de verificación de ninguna pregunta.

**Defectos de contenido encontrados al reescribir:**

| Pregunta | Defecto | Arreglo |
|---|---|---|
| 0625-4.2-004 | Decía que el descuento por pronto pago es un ingreso financiero (era así con el plan contable de 1990). Con el PGC de 2007 reduce el importe de las compras. | Explicación corregida. |
| 0623-6.3-001 | La respuesta correcta omitía el estado de cambios en el patrimonio neto y el de flujos de efectivo. | Respuesta completada. |
| 0625-3.6-012 | El enunciado («¿Qué gestiona un WMS?») se respondía con «un sistema de gestión de almacenes». | Enunciado reescrito. |
| 0623-3.5-006 | Explicaba un distractor con un cálculo que no daba esa cifra. | Quitado. |

**Resultado.** Con menos de 60 caracteres quedan 0623 0 %, 0625 0 %, 0622 16 % y 0627 23 %. La auditoría falla si un módulo
supera el 25 %.

## Contraste de preguntas «general» con la fuente oficial (30/11/2026, prioridad 2 del dueño)

**Qué se hizo.** Se seleccionaron a mano las preguntas «general» de 0622, 0623 y 0625 que dependen de una norma localizable
(la búsqueda por palabras clave daba unas 300, en su mayoría falsas: «factura», «riesgo» o «lote» no implican norma) y se
leyó el artículo en el texto consolidado del BOE. Resultado: **oficial 604 → 651** (51 preguntas cotejadas); 4 más siguen «general» con la fuente
corregida para decir exactamente qué se leyó y qué no.

**Normas leídas:**
- Código Civil (arts. 392, 1665, 1669, 1911) y Código de Comercio (art. 25.1).
- LETA (art. 1.1), LGSS (art. 305) y Ley de Cooperativas (arts. 1, 26, 80).
- Ley del IVA (arts. 1, 88, 92, 99), Reglamento de facturación (art. 15), Ley de Impuestos Especiales (arts. 1 y 46) y
  TRLRHL (art. 97).
- IRPF (arts. 27, 28, 31), Reglamento del IRPF (arts. 109-111) e Impuesto sobre Sociedades (arts. 1, 4, 10.3).
- Ley Cambiaria (arts. 1, 51, 52, 94).
- PGC: Marco Conceptual 3.º, 4.º y 6.º; NRV 2.ª, 10.ª y 12.ª; norma 6.ª de elaboración de las cuentas anuales.
- Ley 15/2009 (art. 60), Convenio de Montreal (arts. 4-16), LPRL (art. 19) y RD 1215/1997 (anexo II).
- La web oficial de la ICC sobre los Incoterms.

**Defectos de contenido encontrados al leer** (además de lo que solo cambió de etiqueta):

| Pregunta | Defecto | Arreglo |
|---|---|---|
| 0623-6.4-002 | Un distractor («el IVA que se paga en una importación») también es IVA soportado según el art. 92. | Distractor sustituido. |
| 0623-6.1-004 | La respuesta igualaba patrimonio neto a fondos propios. | Respuesta con la definición del PGC: parte residual del activo una vez deducido el pasivo. |
| 0623-5.2-009 | Daba los peajes como impuesto. | Reescrita: IVA, hidrocarburos e IVTM. |
| 0623-3.5-021 | La correcta medía 110 caracteres y los distractores dos palabras. | Opciones equilibradas; el pagaré como distractor. |
| 0623-2.3-002 | Faltaba la excepción al voto único. | Explicación con el voto plural ponderado del art. 26.2. |
| 0622-1.9-007 | «Con sede en París» no consta en la web de la ICC. | Quitado de la respuesta. |

**Lo que sigue «general» y por qué.**
- Se queda así cuando la norma no lo dice:
  - la factura proforma no aparece en el Reglamento de facturación;
  - el Convenio de Montreal no dice que la carta de porte aérea sea no negociable.
- También cuando el texto leído no lo confirma:
  - «signos, índices o módulos» del art. 31 del IRPF;
  - los pagos fraccionados, cuyo texto en el BOE es el que entra en vigor el 01/01/2027.
- **No leído aún:** lo aduanero (el Código Aduanero de la Unión está en EUR-Lex, que rechaza las descargas automáticas) y el
  tacógrafo (Reglamento UE 165/2014, mismo motivo).
- La mayoría de las 1.126 «general» restantes son conceptos de gestión (DAFO, tipos de estantería, KPI…) que no tienen norma
  contra la que contrastar.

**Cómo leer el BOE sin que se corte.** La página `act.php` de una ley larga se trunca. Funciona la API de datos abiertos:
- `https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/<BOE-A-…>/texto/indice` da el índice de bloques;
- `…/texto/bloque/<id>` da el artículo literal;
- para encontrar el identificador: `…/legislacion-consolidada?query=…` (la Ley Cambiaria es BOE-A-1985-14880, no el que sale
  en algunas búsquedas).

## Pendiente (no hecho)
- Contrastar lo aduanero y el tacógrafo cuando haya acceso a EUR-Lex; ampliar las explicaciones escuetas.
- Ejercicios de cálculo para 0623, 0625 y 0627 (hoy solo 0622 tiene 10, con su comprobación en `scripts/practica/calculos.mjs`).
- Módulos restantes de 1.º y 2.º (0825, 0826, 0824…) y el test final con ejercicios.
- Enlazar cada test con el caso práctico del Modo Aprendizaje que trabaja el mismo RA (`docs/curriculo.md`).

## Inglés profesional (0179): alta y tema 1 (02/12/2026)

- **Currículo:** resultados de aprendizaje y criterios del módulo «Inglés» (código 0179, 70 h) leídos en el texto del RD
  1574/2011 en el BOE. Las preguntas citan esos criterios.
- **Estructura:** la del libro del alumno (Academia del Transportista, COM_B_0179). Su índice numera dos veces «1.5»: el
  segundo («Horarios, fechas y cantidades», p. 38) es el 1.7, y así se registra.
- **Tema 1, comprensión oral** (RA1, con RA5 para acentos y protocolo y RA3 para gramática): 3 tests de 20 preguntas.
  - Enunciados y opciones en inglés; explicación en español, porque es lo que enseña al fallar.
  - Nivel «general»: es conocimiento de la lengua, sin una fuente primaria que citar.
  - La correcta es la opción más larga en el 28 % (tras alargar 10 distractores; antes, 43 %).
- **Comprobado:** un criterio de otro RA en el tema 1 hace fallar `validar` (mutación revertida).
- **Pendiente:**
  - temas 2 a 4. Solo se dan de alta en el catálogo cuando tengan preguntas: el validador exige que cada apartado de una
    unidad en alcance esté cubierto, y una unidad vacía saldría en la página sin nada que hacer;
  - Habilidades comunicativas en lengua extranjera profesional (COM001): no figura en el RD del título ni en la Orden
    EFP/628/2022, y el documento autonómico que parece recogerla no se pudo descargar. Hace falta su programación o sus
    resultados de aprendizaje.
- **Banco:** 2.159 preguntas.

## Inglés profesional (0179): temas 2 a 4 (02/12/2026)

- **Tema 2, producción oral** (RA3; RA5 en protocolo y variedades): 3 tests.
- **Tema 3, comprensión escrita** (RA2): 3 tests. Incluye falsos amigos («actually», «library») y conectores lógicos
  y temporales, que el RD cita expresamente.
- **Tema 4, redacción** (RA4): 3 tests. Incluye facturas, CV, carta de presentación y fórmulas de correspondencia.
- **Total de la asignatura:** 12 tests y 240 preguntas, todas «general». Con esto se completan los cuatro temas del libro.
- **Sesgo de longitud:** en estas 180 preguntas la correcta era la opción más larga en el 41 %; tras alargar 19 distractores,
  el 30 %. En toda la asignatura queda en el 30 %.
- **Comprobado:** un criterio de otro RA en el tema 4 hace fallar `validar` (mutación revertida).
- **Banco:** 2.339 preguntas.

## Habilidades comunicativas en lengua extranjera profesional (COM001) (02/12/2026)

- **Sin currículo oficial.** El módulo no está en el RD 1574/2011 ni en la Orden EFP/628/2022, y el documento autonómico
  que parece recogerlo no se pudo descargar. El dueño decidió hacer los tests con el índice del libro (Academia del
  Transportista).
- **Criterios no oficiales.** Un resultado de aprendizaje por tema y un criterio por apartado (RA1.a = apartado 1.1…).
  - Todos dicen «No oficial» en su texto, que es lo que se ve en «Mi progreso».
  - La fuente de cada pregunta lo repite.
  - Si aparece la programación del profesor, se sustituyen por los reales y se reasignan los criterios.
- **Horas:** no constan. `horas` pasa a admitir `null` en el esquema, en lugar de escribir un 0 que no se sabe.
- **Código no numérico.** Hasta ahora el módulo se deducía de los 4 primeros caracteres del id de la pregunta.
  - Con `COM001`, las respuestas se habrían guardado como «COM0-RA1».
  - Ahora se toma lo que hay antes del primer guion: `progress.ts`, `raModule`, el patrón del id en el esquema y una
    etiqueta de «Mi progreso».
  - Una prueba lo vigila: con el `slice(0, 4)` antiguo, falla (mutación comprobada).
- **Contenido:** 3 temas, 6 tests de 20 preguntas.
  - Nivel más básico que Inglés profesional y sin repetir sus enunciados.
  - Todas son «general». Incluyen las sedes de la OMC (Ginebra) y de la OMA (Bruselas), el SA de la OMA y las
    Incoterms de la ICC, de conocimiento general no contrastado con fuente primaria.
  - Sesgo de longitud: 52 % al redactarlas; tras alargar 29 distractores, 29 %.
- **Un fallo del validador cazado al escribir:** las opciones se comparan sin mayúsculas, así que «con-TAIN-er» y
  «CON-tain-er» contaban como repetidas. Las preguntas de acentuación nombran ahora la sílaba («The second: …»).
- **Banco:** 2.459 preguntas.

## Monográfico de Incoterms® 2020 (03/12/2026)

- **Por qué un monográfico.** Los Incoterms son criterio oficial en dos asignaturas: Transporte internacional (0622,
  RA3.a y el seguro en RA7) y Gestión administrativa (0627, UD1, RA5.a). Ya había unas 55 preguntas repartidas en tres
  tests. El dueño eligió un bloque propio que cuente en las dos asignaturas, en lugar de ampliar esos tests.
- **Cómo cuenta en el progreso.** El monográfico es una entrada de `modulos.json` con `monografico: true`, sin RA
  propios.
  - Cada pregunta lleva el criterio oficial con su asignatura delante (`0622-RA3.a`, `0627-RA5.a`).
  - `raCode` da prioridad a esa asignatura sobre el módulo que contiene la pregunta, así que el acierto se apunta en el
    RA de 0622 o 0627.
  - El validador exige que el criterio tenga asignatura y exista en ella.
  - «Mi progreso» no lista el monográfico como asignatura.
  - Comprobado en el navegador: una respuesta del test de DAP queda guardada como `0622-RA3`.
- **Contenido, niveles 1 y 2:** 13 tests, 141 preguntas.
  - Nivel 1: qué son y qué no regulan; las once reglas, sus grupos y cómo se citan.
  - Nivel 2: un test de 10 preguntas por regla (entrega, riesgo, flete, despachos, carga y descarga, seguro y un
    cálculo de precio).
- **Nivel 3, comparar reglas y trampas (04/12/2026):** 3 tests, 36 preguntas.
  - 3.1, coste y riesgo no van juntos: el «doble punto crítico» de las reglas C, qué significa el lugar nombrado en
    cada grupo y con varios porteadores.
  - 3.2, reglas que se confunden: FCA frente a FOB y CPT frente a CFR con contenedores, FAS frente a FOB, EXW frente a
    FCA, DAP frente a DPU y DDP, CIF frente a CIP.
  - 3.3, errores frecuentes: reglas marítimas en avión, EXW en exportación, DDP sin estudiar el destino, lugar mal
    nombrado en FOB y CIF, propiedad frente a riesgo, comparar ofertas con reglas distintas.
  - 11 oficiales, 1 secundaria y 24 generales. Una explicación oficial que mezcla un dato no leído (la carga en FCA) lo
    dice en el texto.
  - Sesgo de longitud del nivel: 44 % al redactarlo (el módulo seguía en el 30 %, dentro del límite, pero el nivel
    delataba la respuesta); tras reescribir 23 opciones, en el nivel ninguna correcta es la más larga ni la más corta.
    Módulo: 20 % más larga, 7 % más corta.
  - La auditoría cazó cuatro defectos al escribirlo: una pregunta casi idéntica a otra del test de FAS y tres
    enunciados que remitían a «el mismo caso» de otra pregunta (el orden se baraja). Corregidos.
- **Nivel 4, casos prácticos (12/12/2026):** 3 tests, 36 preguntas. Cada enunciado es un caso de empresa con todos sus
  datos (el orden se baraja).
  - 4.1, qué regla elegirías: exportadores e importadores que describen su situación (contenedor o granel, quién
    contrata el transporte, quién puede despachar, quién descarga, riesgo arancelario, venta nacional).
  - 4.2, algo sale mal: daños en la carga y la descarga (FCA, EXW, DAP, DPU, FOB), subidas de aranceles en DDP y DAP,
    pérdida en el mar en CFR, retraso del porteador del comprador y seguro por debajo del 110 %.
  - 4.3, importar a España: qué paga la importadora en FOB, EXW, CIF, DAP y DDP, valor en aduana de la UE (flete y
    seguro hasta la entrada en la UE: conocimiento general, el Código Aduanero de la Unión no se ha leído), comparar
    ofertas FOB y CIF, compras dentro de la UE.
  - 17 oficiales y 19 generales.
  - Sesgo de longitud del nivel: 47 % al redactarlo; tras reescribir 17 preguntas, ninguna correcta es la más larga ni
    la más corta en el nivel. Módulo: 17 % más larga, 6 % más corta. La auditoría avisó de distractores absolutos
    («solo», «siempre», «nada») en cuatro preguntas; reescritos.
- **Nivel 5, elige el Incoterm idóneo: supuestos reales (21/12/2026):** 6 tests × 20 = 120 preguntas. Lo pidió el
  dueño: más supuestos que obliguen a pensar qué regla conviene, no solo a recordar qué dice cada una. Cada enunciado
  es una operación con sus datos (medio de transporte, quién contrata, quién puede despachar, dónde se carga y se
  descarga, qué quiere evitar cada parte) y las cuatro opciones son reglas con su lugar nombrado.
  - 5.1 carretera y ferrocarril; 5.2 mar (contenedor, granel, carga suelta); 5.3 avión y mensajería; 5.4 importar a
    España; 5.5 aduanas, licencias, cobros y seguros; 5.6 supuestos completos de negociación.
  - Criterios: 0622-RA3.a (elegir la regla), 0622-RA7.f (seguro) y 0627-RA4.g (aduanas).
  - Todas «general»: mecánica estable de las reglas aplicada a casos inventados; no contrastadas con el texto de la
    ICC, que es de pago.
  - Sesgo de longitud del nivel: corregido a 0 (ninguna correcta es la más larga ni la más corta). Módulo: 7 % más
    larga, 3 % más corta.
  - Prueba propia (`tests/incoterms.test.ts`): la primera regla que nombra la explicación es la de la opción
    correcta. La primera versión solo exigía que «apareciera», y la mutación (cambiar la respuesta de 5.2-004 a CFR)
    seguía en verde porque la explicación también nombraba la regla descartada; se reescribieron 9 explicaciones para
    que abran con la regla correcta y ahora la mutación sale roja.
- **Pendiente:** nivel 6 (ejercicios de cálculo).
- **Fuentes y verificación (recuento del 21/12/2026, 500 preguntas):** 112 oficiales, 7 de fuente secundaria y 381
  generales.
  - **Oficial:** solo lo leído de la ICC el 03/12/2026. La nota de orientación sobre Incoterms 2020 y riesgo
    arancelario (abril de 2025) da, regla a regla, quién despacha la exportación, quién despacha la importación y quién
    paga los aranceles. La página de Incoterms 2020 de la ICC da los cambios de 2020 (cláusulas C en CIF y A en CIP,
    conocimiento «a bordo» en FCA, DAT que pasa a DPU, descarga en DPU y no en DAP, costes reunidos en A9/B9).
  - **Secundaria:** trade.gov («Know your Incoterms»).
  - **General:** el resto, incluidos el punto de entrega, la transmisión del riesgo y el seguro por el 110 %. El texto
    de las reglas es de pago y no se ha leído.
  - Las guías de ICEX, DHL y UPS no se pudieron leer: límite de descargas, error 503 y acceso denegado.
- **Tabla de costes y riesgos** (`/practica/INCOTERMS/tabla`; datos en `lib/practica/incoterms.ts`).
  - Sigue el modelo de diez etapas de la tabla de los apuntes del dueño, pero con las celdas rehechas.
  - **Error de los apuntes:** daban la importación de DAP al vendedor, y así DAP y DDP quedaban iguales. Según la ICC, la
    despacha el comprador.
  - Otras tres diferencias, explicadas en la propia página: descarga a la llegada en las reglas C «según contrato»,
    riesgo durante la importación en DAP y DPU, y desde dónde cubre el seguro.
  - Una prueba contrasta la tabla con la nota de la ICC y otra con la guía de `/logistica`, que ahora enlaza al
    monográfico.
- **Sesgo de longitud:** 40 % al redactarlas (justo en el límite). Tras reescribir 35 distractores, 26 %.
- **Mutaciones:** se pusieron en rojo las cinco:
  - DAP con importación del vendedor en la tabla;
  - la misma en la guía de `/logistica`;
  - `raCode` sin la asignatura;
  - criterio sin asignatura;
  - criterio inexistente.
- **Banco:** 2.600 preguntas (2.636 con el nivel 3 y 2.672 con el 4; 2.839 tras ampliar Incoterms a 20 por test).

## Itinerario personal para la empleabilidad I (1709) (17/12/2026)

- **Origen.** El dueño mandó fotos de la portada y el índice del libro («Módulo Profesional 1709», edición de Técnico
  Superior en Transporte y Logística). Es un módulo común a todos los ciclos.
- **Currículo leído.** Los RA y los 39 criterios se copian literales del RD 659/2023 (BOE-A-2023-16889), **anexo V**.
  La búsqueda web decía anexo III; ese es el de Grado Básico (código 3159). El anexo V solo trae RA y criterios, sin
  contenidos, así que las unidades salen del índice del libro. Las páginas de las unidades 4 y 5 no se leen en la foto.
- **Estructura.** 5 unidades y 18 tests (uno por apartado del índice), 20 preguntas cada uno: 360 preguntas.
  - UD1 sector y competencias (RA1), UD2 prevención de riesgos (RA2), UD3 relación laboral y Seguridad Social (RA3),
    UD4 autoorientación (RA4), UD5 plan de desarrollo individual (RA5).
- **Fuentes.** Lo legal se leyó en el texto consolidado del BOE el 17/12/2026 y va como «oficial» con su artículo:
  Estatuto de los Trabajadores, Ley 31/1995, RD 39/1997 y Ley General de la Seguridad Social. El resto es «general».
  - Dos cifras que la memoria daba mal: el permiso por nacimiento es hoy de **20 semanas** por progenitor (34 en familia
    monoparental; art. 48.4 ET), y el desempleo es el 70 % los 180 primeros días y el 60 % después, sin tramo del 50 %
    (art. 270.2 LGSS).
  - Quedan como «general», sin fuente primaria leída: porcentajes de la IT (60 % / 75 %), tipo del 4,70 %, cotización
    de autónomos por tramos, umbrales de ruido 80/85 dB(A), 25 kg de carga manual y RCP 30:2.
- **Sesgo de longitud.** Al redactarlas, la correcta era la opción más larga en el 55-80 % según la unidad. Tras alargar
  distractores queda en el extremo (más larga o más corta) en 30 de 360 (8 %), casi todas con opciones de una palabra.
- **Solapes evitados.** La auditoría cazó «¿Qué es la empatía?» en 1.3 y 4.2; además se cambiaron otras cuatro de 4.2
  que repetían conceptos de 1.3 (inteligencia emocional, asertividad, proactividad, escucha activa) y una de 5.3 que
  llamaba «organismo» a Europass.
- **Horas:** 50 según el RD 659/2023; la Orden EFD/659/2024 da 100 en el currículo del Ministerio. Constan en la fuente.
- **Banco:** 3.272 preguntas (incluye las 73 nuevas de la unidad 1 de Transporte).
