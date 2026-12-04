# Business Simulator · Campaña

Es el modo principal del Business Simulator desde el 23/11/2026. Es una campaña de gestión tipo *tycoon* con misiones: la empresa pasa de un autónomo con una furgoneta a un grupo empresarial en **18 niveles y 5 actos**. Diseño aprobado por el dueño el 23/11/2026, con estas decisiones:

- tipo *tycoon* con misiones y elementos de campaña de estrategia;
- motor nuevo;
- la Carrera, visible desde el principio como modo libre;
- personas con nombre solo en los puestos clave;
- sin IVA.

## 1. Por qué un modo nuevo

Al jugar la Temporada, el dueño la veía repetitiva: casi siempre consistía en calcular viajes y capacidad, y había que dejar pasar muchos trabajos desde el principio.

La campaña cambia el planteamiento:
- cada nivel introduce **una** mecánica;
- las misiones son de **naturaleza distinta**: construir, contratar, negociar, invertir, financiarse, competir, expandirse y operar;
- la empresa **persiste** de un nivel a otro;
- cada nivel admite **varias estrategias válidas**.

## 2. Los tres bucles

1. **Semana** (1–3 minutos): la cartera de clientes trabaja sola y al jugador le llegan 1–3 decisiones con peso. Las decisiones importantes (★) traen una **pista antes** y la **explicación de sus consecuencias después**.
2. **Nivel** (10–20 minutos, 4–8 semanas): un objetivo principal y dos secundarios. Al terminar, un informe con las estrellas, «¿qué habría pasado si…?» para cada decisión importante y como mucho 2–3 preguntas.
3. **Campaña:** la empresa sigue de un nivel a otro: caja, deudas, nave, clientes, reputación, mejoras y **memoria de las decisiones**. Por ejemplo, quien pagó tarde a un proveedor sin pactarlo queda marcado como «mal pagador». Entre niveles está la **sede**, donde se compran mejoras.

## 3. Los 18 niveles

| Acto | Niveles |
|---|---|
| **I. Arranque** | 1 El primer encargo (operación) · 2 Montar la base (construcción) · 3 El cliente que paga tarde (tesorería) · 4 Tu primer equipo (contratación) |
| **II. Consolidación** | 5 El gran cliente (negociación) · 6 Calidad o nada (operaciones) · 7 Llega la competencia · 8 Segundo vehículo (inversión) |
| **III. Crecimiento** | 9 El banco (financiación) · 10 Almacén de verdad · 11 La licitación · 12 Nueva delegación (expansión) |
| **IV. Internacional** | 13 Primera ruta europea · 14 Fuera de la UE (aduanas) · 15 Comprar y vender (comercio por cuenta propia) |
| **V. Grupo empresarial** | 16 Tormenta perfecta (crisis) · 17 Comprar un competidor · 18 El grupo |

Al final, el **Modo libre** (la Carrera).

**Antes de programar** hay que leer en la fuente oficial:
- nivel 4: Estatuto de los Trabajadores, cotizaciones y convenio;
- nivel 14: aduanas fuera de la UE;
- nivel 16: Ley Concursal;
- nivel 18: mercancías peligrosas.

## 4. Primera entrega (23/11/2026): motor y niveles 1–3

**Código:** `lib/sim/campaign/` (independiente del motor de la Temporada y la Carrera, `lib/sim/engine.ts`).

| Archivo | Contenido |
|---|---|
| `model.ts` | Empresa, estado, decisiones y acciones |
| `engine.ts` | Bucle semanal: cartera, capacidad, facturas y cobros, costes, quiebra, cuadre contable. También estrellas, dominio, guardado y «qué habría pasado si» |
| `helpers.ts`, `spot.ts` | Utilidades comunes y encargos urgentes |
| `levels/l1.ts`, `l2.ts`, `l3.ts` | Los tres niveles |
| `upgrades.ts`, `manual.ts` | Mejoras y Manual |
| `strategies.ts` | Estrategias automáticas para comprobar el diseño |

**Interfaz:** `components/sim/campaign/*`, en `/simulador/campana`.

### Los tres niveles

| Nivel | Mecánica nueva | Estrategias válidas | La mala |
|---|---|---|---|
| **1 · El primer encargo** (6 semanas) | Precio, volumen y capacidad: una tarifa por cliente; encargos urgentes si hay capacidad libre; un cliente pide rebaja | Premium (capacidad libre para los urgentes) · equilibrio · volumen | Tarifa económica a todos: no cabe, falla y pierde clientes |
| **2 · Montar la base** (8 semanas) | Elegir nave, pagar la fianza (LAU, art. 36.1), obra con plazo, cómo pagarla, retrasos, trámites y un segundo cliente | Nave urbana al contado · nave compartida renegociando el espacio · polígono a plazos llenándolo con un segundo cliente | Polígono al contado sin caja |
| **3 · El cliente que paga tarde** (8 semanas) | Ciclo de caja, Ley 3/2004 (plazos, mora, 40 €), póliza, pronto pago, adelanto de facturas, subarriendo de espacio | Póliza · cobrar antes · austeridad. En la ruta del polígono con poca caja: póliza (deuda) o socio (capital) | Aceptar 90 días, pagar tarde sin pactar y descontarlo todo: como mucho ★ |

**Normativa comprobada en el BOE:**
- **Ley 3/2004**, leída el 23/11/2026 (texto consolidado, actualización del 01/10/2014):
  - plazo de 30 días, y como mucho 60 por pacto (art. 4);
  - mora automática (art. 5);
  - interés de demora: tipo del BCE + 8 puntos (art. 7; **el tipo de cada semestre no se ha comprobado**, el del juego es simulado);
  - 40 € de costes de cobro (art. 8);
  - nulidad de las cláusulas que excluyan esos intereses o la indemnización (art. 9).
- **LAU, art. 36.1**, comprobado el 10/11/2026: fianza de dos mensualidades.
- **Ley 15/2009, art. 41**, comprobado el 09/11/2026.

Los trámites con el ayuntamiento del nivel 2 son **simulados**: dependen de cada municipio.

### Calibrado con estrategias (12 semillas por combinación)

| Ajuste | Por qué |
|---|---|
| Ahorros iniciales de 15.000 € (no 8.000) | Con 8.000 €, ninguna estrategia razonable superaba el nivel 2: la fianza y la obra se comían la caja mientras los cobros del nivel 1 seguían pendientes |
| Reparto de Bazar de 250 km a 0,85 €/km (no 400 km a 0,75) | No cabía en la furgoneta, y subcontratarlo perdía dinero cada semana |
| Nivel 3: subarriendo de espacio y calendario adelantado (adelanto de facturas en la semana 2, pronto pago en la 3, avería en la 4) | Con el polígono, solo la póliza permitía superarlo: las demás salidas llegaban tarde |
| Nivel 3: la ★★★ también exige no pagar tarde a ningún proveedor; la ★★ pide no pasar de 150 € de coste financiero | Antes, hasta la estrategia mala conseguía tres estrellas |

**Resultado** (comprobado en `tests/campaign.test.ts`):
- cada nivel lo superan al menos dos estrategias distintas con ★★;
- la mala falla en los niveles 1 y 2 y se queda en ★ en el 3.

### Evaluación

- **Estrellas (gestión):** se mide el resultado, no el método.
- **Dominio (aprendizaje):** por competencia del currículo (`lib/sim/competences.ts`). Sale de la calidad de las decisiones y de las preguntas finales, **no del dinero**. Se puede tener tres estrellas y poco dominio, o al revés.
- **«Qué habría pasado si»:** rejuega el nivel cambiando una sola decisión (el motor es determinista). Las acciones que ya no tengan sentido se saltan.

### Rescate y repetición

- **Repetir un nivel:** la empresa vuelve a como estaba al empezarlo.
- **Socio:** si al empezar un nivel la caja baja de 3.000 €, puede entrar un socio que aporta 10.000 € a cambio del 20 % de la empresa (financiarse con capital).
- **Para pasar de nivel hay que superar el anterior.**

## 4 bis. Segunda entrega (23/11/2026): niveles 4–6, dibujos y animaciones

### Niveles nuevos

| Nivel | Mecánica nueva | Estrategias válidas | La mala |
|---|---|---|---|
| **4 · Tu primer equipo** (contratación) | Plantilla con personas con nombre (puestos clave), coste para la empresa con cotizaciones, periodo de prueba, horas extra y temporal para un pico. Clientes nuevos que llegan por tu reputación y llenan el segundo turno | Conductora con experiencia · junior indefinido con formación · junior temporal con horas extra | No contratar a nadie |
| **5 · El gran cliente** (negociación) | Acuerdo marco negociado por paquetes: precio, plazo, penalización, exclusividad y volumen garantizado. Una alternativa a la vista. Decidir la capacidad al firmar (subcontratar, espacio externo o renegociar). Lo firmado se cumple después: penalizaciones, recorte de pedidos, exclusividad sin clientes nuevos | Paquete equilibrado · concesiones cruzadas · irse a la alternativa | Aceptar su primera oferta: se califica como error grave y nunca consigue ★★★, aunque con capacidad de sobra puede superar el nivel |
| **6 · Calidad o nada** (operaciones) | Prevención (formación, procedimiento de entrega, revisión, seguro), incidencias reales de reparto con la Ley 15/2009 vigente y auditorías en las semanas 4 y 8 | Prevención completa · selectiva · asegurar y responder bien | No prevenir y responder mal |

**Normativa leída en el BOE el 23/11/2026, texto literal:**
- **Estatuto de los Trabajadores** (consolidado, actualización del 18/11/2026):
  - art. 14.1: periodo de prueba;
  - art. 15.2: contrato por circunstancias de la producción, 6 meses (y 90 días al año para situaciones ocasionales);
  - art. 34.1: jornada;
  - art. 35.2: 80 horas extra al año;
  - art. 49.1.c: 12 días al acabar un contrato temporal;
  - art. 53.1.b: 20 días por despido objetivo;
  - art. 56.1: 33 días por despido improcedente.
- **Orden PJC/297/2026** (cotización de la empresa): 23,60 % de contingencias comunes, 5,50 % o 6,70 % de desempleo, 0,20 % de FOGASA, 0,60 % de formación y 0,75 % de MEI (art. 16).
- **Real Decreto 126/2026:** salario mínimo de 1.221 € al mes.

**Lo que no se ha encontrado ni comprobado:**
- No se ha encontrado publicado el **convenio de transporte de mercancías de Valencia**: los sueldos son simulados y quedan por encima del salario mínimo.
- La prima de **accidentes de trabajo** depende de la actividad: el 1,5 % del juego es simulado.

**Calibrado** (estrategias automáticas, 10–12 semillas por combinación):

| Problema medido | Ajuste |
|---|---|
| Al aceptar clientes nuevos con la capacidad prestada del pico (horas extra, temporal), luego se les fallaba | El pico se cubre aparte y no cuenta como capacidad permanente |
| Firmar el acuerdo grande hacía perder dinero a quien tenía la nave urbana: los palés no cabían | Decisión de capacidad al firmar, con almacenaje externo que no ocupa la nave |

**Resultado:**
- Cuatro rutas muy distintas completan los seis niveles en todas las semillas.
- Una ruta que no previene y responde mal falla el nivel 6.

### Dibujos y animaciones (petición del dueño: «dosis de videojuego»)

**Dibujo de la empresa** (`components/sim/campaign/scene.tsx`): la nave que alquilaste (en obras si lo está, con los palés que guardas), tus vehículos y tu plantilla con nombre. Desde el 25/11/2026 (petición del dueño) «Tu empresa» ya no es una pestaña: va dentro de la misión. En escritorio ocupa una columna fija junto a las decisiones, con el dibujo y un resumen (fiabilidad, capacidad, nave, fijos, contratos, lo que te deben y el equipo). En el móvil va arriba. En los dos casos, el detalle de equipo, medios, cuentas y clientes queda en desplegables.

**Las once animaciones de la página de muestras** (`fx.tsx` y `app/globals.css`):

| # | Animación |
|---|---|
| 1 | Estrellas que saltan |
| 2 | Caja y resultado que cuentan, con «+X €» o «−X €» |
| 3 | Confeti al superar un nivel con ★★ o más |
| 4 | Mejoras que aparecen girando con un reflejo |
| 5 | Barras de capacidad que se llenan y parpadean en rojo si te pasas |
| 6 | Furgoneta que cruza al cerrar la semana |
| 7 | Sello sobre la decisión recién tomada |
| 8 | Logros (`achievements.ts`: diez hitos que se calculan del estado, sin guardarse) |
| 9 | El concepto nuevo vuela al Manual |
| 10 | Temblor y destello si la caja baja del límite |
| 11 | Medidor de reputación |

Todas **sin dependencias nuevas**. Hay un interruptor «Animaciones: sí/no», que se recuerda en el navegador, y se respeta la preferencia del sistema de reducir el movimiento.

### Verificación de la segunda entrega

- **Campañas guardadas:** las 384 de la primera entrega (12 combinaciones de rutas en 6 semillas, con y sin socio) se reproducen idénticas. Los campos nuevos (plantilla, subcontratación propia, almacenaje externo) solo aparecen cuando se usan.
- **Pruebas:** 27 en `tests/campaign.test.ts`.
- **Mutaciones:** 15 sobre lo nuevo, todas en rojo. Cuatro estaban huecas en la primera pasada y se reforzaron sus pruebas: el almacén externo dentro de la nave, el seguro que no cubre, la prevención sin efecto y la prevención que el nivel no usa (con una prueba estadística).
- **App:** abierta en escritorio y móvil, con el informe del nivel 5, el nivel 4 a medias y la sede del nivel 6. Sin errores y sin desplazamiento horizontal.

## 4 ter. Tercera entrega (24/11/2026): niveles 7–9

### Niveles nuevos

| Nivel | Mecánica nueva | Estrategias válidas | La mala |
|---|---|---|---|
| **7 · Llega la competencia** (estrategia comercial) | Un rival entra un 15 % más barato. Cada cliente puede irse cada semana, con una probabilidad que sube con la diferencia de precio y baja con la relación y el servicio. El rival va a por tu cliente más grande. Si no le declaras la guerra de precios, sube sus precios en la semana 4 y los clientes perdidos te llaman para volver | Servicio diferenciado · contratos de permanencia con descuento · bajar precios y salir a tiempo | Pactar precios con el rival: se descubre, multa y el nivel no se supera |
| **8 · Segundo vehículo** (inversión) | Dos clientes nuevos que no caben. Furgoneta o camión, al contado, en leasing o en renting, con un conductor con nombre. Se mide el coste por km del vehículo nuevo frente al subcontratista. Hay avería si es tuyo, un posible recorte de un cliente y un tercer cliente que solo llena el camión | Furgoneta en renting · furgoneta en leasing · camión en leasing | Camión al contado sin caja: quiebra |
| **9 · El banco** (financiación) | Una cámara de frío de 45.000 € para un contrato de 3 años. Antes de pedir el préstamo, autónomo o SL (con 1 € o 3.000 € de capital). Después, préstamo fijo o variable, socio, caja o renunciar. El banco pide aval personal o cobra 1,5 puntos más sin él. En la semana 5 sube el Euríbor y en la 6 el cliente paga tarde: pagar la cuota, pedir carencia o impagar | SL y préstamo fijo sin aval · SL y variable con aval · socio | Autónomo, variable e impago de la cuota |

Además, en el nivel 7, si un conductor temporal del nivel 4 termina su contrato, hay que decidir: pasarlo a indefinido o dejar que acabe pagando los 12 días por año. Antes se iba sin avisar y la empresa perdía capacidad (lo destapó el calibrado).

**Motor:**
- Préstamos y leasing (`Company.loans`) con cuota constante cada 4 semanas. Los intereses son gasto financiero y el resto devuelve deuda.
- La deuda entra en el cuadre del balance.
- Vehículos con tipo y forma de pago, permanencia de los contratos (`Deal.lockedUntilAbs`) y forma jurídica (`Company.legal`).
- Todos los campos son opcionales y solo aparecen cuando se usan.

**Normativa leída en el BOE el 24/11/2026, texto literal:**
- **Ley 15/2007, de Defensa de la Competencia** (actualización del 28/12/2023):
  - art. 1.1 a) y c): prohibidos los acuerdos para fijar precios y repartirse el mercado;
  - art. 63.1.c: infracciones muy graves, multa de hasta el 10 % del volumen de negocios. La multa del juego (4.000 €) es simulada.
- **Ley 3/1991, de Competencia Desleal** (actualización del 27/12/2025):
  - art. 17.1: la fijación de precios es libre;
  - art. 17.2: casos en que la venta bajo coste es desleal; el c) es eliminar a un competidor.
- **Plan General de Contabilidad**, norma de registro y valoración 8.ª (actualización del 21/12/2024):
  - 1.2: el leasing financiero se registra como activo y pasivo por el mismo importe;
  - 2: las cuotas del arrendamiento operativo son gasto del ejercicio.
- **Ley de Sociedades de Capital** (actualización del 03/01/2025):
  - art. 1.2: los socios de la SL no responden personalmente de las deudas sociales;
  - art. 4: capital mínimo de 1 €; por debajo de 3.000 €, reserva legal del 20 % y responsabilidad solidaria de la diferencia.

**No comprobado:**
- **Código Civil, art. 1911** (responsabilidad con todos los bienes): no se pudo leer en el BOE, así que no se cita. Del autónomo solo se dice que no tiene la separación del art. 1.2 de la Ley de Sociedades de Capital.
- Precios, tipos, el umbral del banco (3 veces el EBITDA), la caja mínima de la ★★ del nivel 9 (5.000 €) y el socio son simulados o decisiones documentadas.

**Calibrado** (estrategias automáticas en 3 rutas de los niveles 1–6 y 12 semillas):

| Problema medido | Ajuste |
|---|---|
| Nivel 8: la ★★★ («resultado ≥ 2.000 €») se cumplía siempre (resultado entre 4.300 y 7.600 €) | ★★★ = vehículo nuevo a 0,80 €/km o menos, sacado de lo medido: la furgoneta en renting sale entre 0,77 y 0,86 €/km, y el camión lleno entre 0,67 y 0,81 €/km |
| Nivel 9: las empresas llegaban con 10.000–23.000 € de caja y una deuda de 0,4–0,7 veces el EBITDA, así que una cámara de 20.000 € se pagaba con la caja sin decidir nada | Cámara de 45.000 €; aval personal o tipo más alto; ★★ con caja mínima |
| Nivel 8: renting o leasing quebraban en la ruta con menos caja, porque se subcontrataba al tercer cliente perdiendo 0,03 €/km y pagando cada semana lo que se cobraba a 30 días. La explicación decía «ganas poco» | Explicación corregida (pierdes en cada km) y aviso de caja en la pista |

**Resultado medido** (36 partidas por estrategia en el nivel 7 y unas 30 en los niveles 8 y 9):

| Nivel | Estrategia | Resultado |
|---|---|---|
| 7 | Servicio | 24 superan, con ★★★ en 22 |
| 7 | Contratos | 24 superan |
| 7 | Guerra de precios | 28 superan, pero ganando de media 78 € frente a 775 y 2.171 € |
| 7 | Pacto | 0 superan |
| 8 | Renting y leasing | todas con ★★ o más |
| 8 | Camión | 3 quiebran (es su riesgo) |
| 8 | La mala | quiebra siempre |
| 9 | Fijo y socio | ★★★ |
| 9 | Variable con aval | ★★ |
| 9 | La mala | no lo supera |

**Pendiente, anterior a esta entrega:** los dos fallos que se anotaban aquí (el temporal del pico sin indemnización y
dos clientes con el mismo nombre) se corrigieron en las reglas 4 (§4 sexies).

### Verificación de la tercera entrega

- **Campañas guardadas:** se reproducen idénticas las 784 guardadas con el motor anterior: las 384 de la primera entrega y 400 nuevas de seis niveles.
- **Pruebas:** 40 en `tests/campaign.test.ts`; 660 en total.
- **Mutaciones:** 16 sobre lo nuevo. Dos estaban huecas:
  - los intereses fuera del gasto: la prueba se conformaba con el gasto de la póliza;
  - rechazar a los clientes nuevos: la condición era redundante y se quitó.

  Las pruebas también cazaron dos fallos: la multa del cártel se cargaba una semana tarde, y `round2` convertía un 8,5 % en un 9 %.
- **App:** abierta en escritorio y móvil con el nivel 7, el 8 a medias y el final del 9. Se ven el camión y la segunda furgoneta, los préstamos, la SL y «qué habría pasado si» con las decisiones nuevas. Sin errores y sin desplazamiento horizontal.

## 4 quater. Reglas 2 (24/11/2026): menos rechazos, más oficio

**Problema medido** (pedido por el dueño, «se vuelve monótono»): en 12 campañas completas con las reglas 1, la mitad de las semanas (402 de 808) solo traían encargos urgentes o clientes nuevos, y el 84 % de esas decisiones (859 de 1.023) eran ofertas que no cabían: la única respuesta era rechazar.

**Opciones presentadas y elegidas por el dueño:**
- **A** (más opciones al coger trabajo) y **B** (lo que no cabe no interrumpe): ahora.
- **C** (mazo de eventos variados): después.
- Además: más aprendizaje de los módulos, con más preguntas, documentación y trámites.

**Qué cambia** (`lib/sim/campaign/offers.ts` y `quiz.ts`; solo en las campañas nuevas):

| | Antes | Ahora |
|---|---|---|
| Oferta que no cabe | Carta de aceptar o rechazar | Si subcontratar deja al menos 0,05 €/km, carta con subcontratar (respondes tú: Ley 15/2009, art. 6.1), proponer la semana siguiente (acepta la mitad) o rechazar. Si no, pasa de largo y el informe de la semana dice cuánto no facturaste |
| Urgente que cabe | Aceptar o rechazar | Aceptar, pedir un 10 % más (el cliente tiene un límite oculto) o rechazar |
| Cliente fijo que cabe | Aceptar o rechazar | Aceptar, contrapropuesta del +5 % o rechazar. Si no cabe, pasa de largo |
| Casos (la mitad de las ofertas que caben) | — | Sin documentos: documento de control (Orden FOM/2861/2012; Ley 15/2009, art. 10). Estiba: art. 20. Mercancía de valor: declaración de valor, art. 61. Pago a 90 días: Ley 3/2004, art. 4.3, y Ley 15/2009, art. 41. Precio cerrado sin revisión por gasóleo: art. 38.3 |
| Almacenaje suelto | — | 40 palés durante 3 semanas, si la nave tiene sitio, con o sin albarán de entrada (buena práctica, sin norma). El sitio cuenta lo ya firmado y se vuelve a comprobar al decidir |
| Semanas tranquilas | Vacías o solo con rechazos | Una pregunta del oficio (24, sin repetir): transporte (0622), almacén (0625) y gestión (0623). Cuenta para el dominio, no para el dinero |

**Normativa nueva leída en el BOE el 24/11/2026:**
- LOTT, art. 42.1: el transporte público necesita autorización.
- ROTT, art. 33.2.d: exentos los vehículos de hasta 2 t (2,5 t algunos N1 de combustibles alternativos).
- LOTT, art. 103.2.e: la exención de 3,5 t es solo del transporte privado complementario. Corrige la idea común de que una furgoneta de 3,5 t no necesita autorización.

**No comprobado:**
- **Tiempos de conducción** (Reglamento 561/2006): EUR-Lex no devolvió el texto, así que ese caso no entra.
- **Sanciones, daños y suplementos:** los importes son simulados.

**Calibrado** (10 semillas por estrategia y nivel):

| Hallazgo | Corrección |
|---|---|
| El almacenaje suelto decía «te caben» sin contar lo firmado que aún no había empezado; en el nivel 2, Bazar se iba | El sitio cuenta todas las semanas del encargo y se vuelve a comprobar al decidir |
| La estrategia automática aceptaba cartas con caso que ya no cabían | Vuelve a comprobar el sitio al decidir |

Con las reglas 2, todas las estrategias buenas quedan igual o mejor que con las reglas 1, y la mala sigue fallando en los nueve niveles.

**Resultado** (las mismas 12 campañas):

| | Reglas 1 | Reglas 2 |
|---|---|---|
| Semanas en las que solo se podía rechazar | 325 | 0 |
| Rechazos | 859 | 42 |
| Ofertas con caso | 0 | 150 |
| Preguntas del oficio | 0 | 223 |
| Ofertas que pasaron de largo (al informe) | — | 528 |

**Compatibilidad:** cada campaña guarda su versión de reglas. Se reproducen idénticas 928 campañas guardadas con las reglas 1: las de las tres entregas, más 144 de nueve niveles.

**Verificación:**
- 9 pruebas nuevas.
- 13 mutaciones, todas en rojo. Una estaba hueca y se cubrió: el sitio que no contaba lo firmado.
- App abierta en escritorio y móvil con las cartas nuevas, sin errores.

## 4 quinquies. Reglas 3 (25/11/2026): marketing, especialización e historias (fase 2: primera experiencia jugable)

**Encargo del dueño:** evolucionar hacia un *tycoon* con tres sistemas conectados (marketing internacional, árbol de especialización e historias ramificadas), con aprendizaje integrado y prioridad a 0823, 0822 y 0827. Este apartado cubre las fases 1 (arquitectura) y 2 (primera experiencia). La fase 3 (ampliación) no se ha empezado.

### Arquitectura compartida (`lib/sim/campaign/growth/`)

Los tres sistemas comparten un solo camino, no tres motores:
- **Estado:** `Company.growth`, opcional. Se crea la primera vez que se usa: una partida que no usa la estrategia no lo lleva y juega igual que con las reglas 2 (está probado).
- **Requisitos:** `core.ts` tiene un evaluador común (`Req` y `unmet`) que dice en lenguaje llano por qué algo no está disponible. Lo usan las especializaciones, los segmentos y las opciones de las historias.
- **Acción del jugador:** una sola acción nueva, `estrategia`, con cinco variantes: investigar, segmento, canal, especializar y cartera.
- **Cartas:** propuestas, contraofertas, resultados de estudios y episodios llegan a la bandeja de siempre, con pista, calificación, explicación, Manual y dominio.
- **Pulso semanal:** cobra los canales, el mantenimiento y la comisión; hace avanzar el embudo; dispara y prepara las historias.
- **Motor:** solo llama a cinco funciones (`growth/index.ts`) y solo con `version >= 3`. Todo es puro y determinista, con el azar de `stream(semilla, semana, etiqueta)`.
- **Desde el nivel 4.** Antes, el juego enseña lo básico.

Cómo se conectan:
- **Especialización → marketing:** abre segmentos (la última milla abre las tiendas online; las rutas regionales, la industria) y canales (la presencia digital abre el marketing digital y pide la mejora «Web» que ya existía, sin duplicarla).
- **Especialización → historias:** abre opciones (el agente comercial permite la exclusividad parcial o una rebaja a cambio de permanencia).
- **Marketing → historias:** el primer cliente ganado con marketing dispara la historia.
- **Historias → marketing:** la exclusividad cierra el segmento a la captación, y una recomendación trae contactos.

### Qué hay en la fase 2

| Sistema | Contenido |
|---|---|
| **Marketing** | Tres segmentos simulados de la zona: distribución alimentaria, tiendas online y cerámica de Castellón. Investigación por fuentes secundarias (150 €, 1 semana) o entrevistas a 5 o a 15 empresas (500 o 1.100 €; ±6 % o ±2 % de error de muestreo). Elegir segmento. Dos canales: prospección directa (150 €/semana) y marketing digital (250 €/semana). Embudo: contacto, interés, propuesta (precio de referencia, por encima, por debajo, al límite de las entrevistas o empezar dentro de 4 semanas), contraoferta, y contrato o rechazo con el motivo. **Cartera:** dejar a un cliente poco rentable con 4 semanas de preaviso (simulado), salvo si tiene permanencia o plazo cerrado |
| **Especialización** | Árbol visual de 6 líneas. Con contenido, dos: transporte (última milla o rutas regionales, excluyentes) y marketing y ventas (agente comercial a comisión; marca y presencia digital). Las otras cuatro muestran lo que traerán. Cada nodo dice qué abre y qué limita |
| **Historias** | «Crecer demasiado rápido», con seis episodios posibles (volumen, aprieto, exclusiva, rival, dependencia y recomendación). El que llega depende del estado: capacidad libre, semanas sin servir al cliente, peso del cliente en tu facturación y especializaciones. Desenlaces: perdido, compartido, dependiente, firme, pacto, recomendación y estable. Las consecuencias se quedan: km y precio del contrato, permanencia, plantilla temporal, segmentos cerrados, contactos extra y marcas en la memoria |

**Aprendizaje.** Cada experiencia sigue el ciclo contexto → pista → decisión → resultado → explicación → Manual → dominio. Hay 10 conceptos nuevos en el Manual. La correspondencia con el currículo (RD 1574/2011, anexo I; ver `docs/curriculo.md`) es una **aplicación** a una empresa de servicios logísticos, porque los RA hablan de productos y mercados exteriores:
- 0822: RA1 (variables del mercado), RA3 (fuentes de información), RA4 (muestreo) y RA5 (tratamiento de datos);
- 0823: RA1 (oportunidad de entrada), RA2 (precios), RA3 (canales) y RA4 (comunicación comercial);
- 0827: RA1 y RA2 (marketing digital e Internet como canal);
- además, negociación (0824-RA3), gestión económica (0623-RA1, RA7) y personal (0625-RA2).

**Validación de archivos.** Las campañas importadas se validan con Zod (`lib/sim/campaign/save.ts`); antes solo se comprobaba `app`. Sin versión son reglas 1, y una versión desconocida avisa.

### Calibrado (estrategias automáticas, 12 semillas, ruta de los 9 niveles)

| Hallazgo medido | Corrección |
|---|---|
| Una comercial en plantilla (1.700 € brutos) hacía quebrar las 12 campañas en el nivel 5: sueldo fijo sin capacidad para servir lo que trae y sin forma de prescindir de ella | Agente comercial a comisión (8 % de lo que facturan los clientes de marketing). Enseña fuerza de ventas propia frente a agente |
| Los segmentos pagaban menos (0,90–1,00 €/km) que los clientes que llegan solos (0,95–1,15): buscar clientes nunca compensaba | Cada segmento aporta algo que no llega solo: más volumen o más precio |
| La capacidad va siempre llena y el marketing no podía cerrar nada | Cartera (dejar clientes malos con preaviso) y propuestas para empezar dentro de 4 semanas, con la capacidad libre en esa fecha |
| La historia calificaba «por fases» como correcto aunque no cupiera ni la mitad | Calificación según la capacidad real |
| Un estudio de «1 semana» tardaba 2 | Corregido (cambia los tiempos del marketing: ver la nota bajo la tabla de resultados) |
| **Fallo antiguo destapado:** en el nivel 5, si ya ibas por encima de tu capacidad, el reparto de Hiper quedaba con km negativos y el balance se descuadraba (330 € en una partida) | Lo que falta nunca supera el propio acuerdo. Las 928 campañas guardadas siguen idénticas: ninguna había pasado por ese caso |

**Resultado** (caja más activo al final de los 9 niveles, media de 12 campañas):

| Estrategia | Caja más activo | Quiebras |
|---|---|---|
| Sin estrategia comercial | 53.483 € | 0 |
| Distribución con entrevistas y cartera | 71.101 € | 0 |
| Agente comercial | 64.353 € | 0 |
| Tiendas online con última milla | 50.487 € | 0 |
| La mala (segmento que no puedes servir, precio alto) | 53.018 € | 0 |

**Corrección del 29/11/2026.** La primera versión de esta tabla se midió **antes** de corregir el estudio de «1 semana» que tardaba 2. Daba a las tiendas online 68.139 €, a distribución 70.380 € y al agente 63.296 €. Medido de nuevo con el código final, **las tiendas online quedan por debajo de no hacer marketing**. Pierden capacidad por la última milla (un 10 % menos de km) y consiguen pocos clientes, y 5 de 12 campañas no superan el nivel 7. Es un desequilibrio pendiente para la fase 3, no un resultado aceptado.

**Revisión del 02/12/2026: lo de las tiendas online era sobre todo del bot.** La estrategia automática de «tiendas
online» jugaba mal en dos cosas:

- **Canal equivocado:** captaba por prospección, que encaja poco con ese segmento (0,6). Nunca compraba la «Web», así que
  no podía abrir el canal digital (1,3).
- **Captar sin poder servir:** encendía la captación antes de tener la última milla, y 26 de sus 64 interesados se
  perdían por «pide reparto a domicilio y no lo ofreces».

El bot ahora puede comprar mejoras (`GrowthPolicy.upgrades`) y no capta un segmento hasta poder servirlo. Ninguna regla
del juego cambia, así que las campañas guardadas no se ven afectadas. Medido con las reglas 4 (12 campañas):

| Estrategia | Caja más activo | Sin superar el nivel 7 | Clientes de marketing por campaña |
|---|---|---|---|
| Sin estrategia comercial | 53.483 € | 3 | 0 |
| Distribución | 71.101 € | 2 | 1,1 |
| Agente comercial | 70.007 € | 2 | 1,7 |
| Tiendas online, como jugaba el bot | 50.487 € | 5 | 0,5 |
| Tiendas online coherente (web, marca digital, última milla, digital y prospección) | 57.077 € | 4 | 0,5 |

**Las tiendas online ya superan a no hacer marketing, pero quedan lejos de distribución.** Pruebas hechas sin cambiar
nada (cambios temporales, revertidos):

- **Pérdida de km de la última milla:** con un 5 %, 57.582 €; sin pérdida, 57.792 €. No es la causa.
- **Última milla a 1.500 € en vez de 2.500 €:** 0,8 clientes, pero 55.962 €.
- **La diferencia es estructural:** hacen falta tres inversiones (unos 4.500 € y 80 € a la semana) antes del primer
  cliente, y el canal digital convierte poco (25 % de interés).

Ajustarlo es una decisión de diseño pendiente del dueño.

**Constante duplicada:** `URBAN_KM_LOSS` (specs.ts) solo se usa en el texto; `capacityKm` aplica un 0,9 escrito a mano.
Hoy coinciden; si se cambia uno, hay que cambiar el otro.

**Recuperación del 29/11/2026.** Este trabajo se perdió al reiniciarse el entorno (estaba sin commit a la espera de revisión) y se reconstruyó reaplicando, en orden, las operaciones del historial de la sesión. Comprobación: deshaciendo la corrección del estudio, el calibrado reproduce exactamente las cinco cifras originales.

La mala no gana clientes y pierde algo de dinero; sus errores se califican como graves en el aprendizaje.

**Simulado:** el mercado, los tamaños, los precios, las conversiones, la paciencia, el preaviso, los costes y la comisión. Son hipótesis de diseño calibradas, no estadísticas. No se usa `/mercados` ni ningún dato externo.

### Verificación de la fase 2

- **Pruebas:** 22 en `tests/campaign-growth.test.ts` (determinismo, persistencia, migración, Zod, casos límite y combinaciones entre sistemas); 706 en total tras la recuperación, junto con las de `/practica`.
- **Mutaciones:** 20, todas en rojo. Cinco estaban huecas en la primera pasada y se reforzaron.
- **Campañas guardadas:** las 928 de las reglas 1 se reproducen idénticas. Tras la recuperación, 144 nuevas, generadas con el código de `main` (reglas 1 y 2), también.
- **App:** abierta en escritorio y móvil (Mercado, Embudo y cartera, Especialización, Historias, carta del episodio y sede del nivel 4). Un desbordamiento en el móvil se corrigió.
- **Sin commit:** por indicación del dueño, no hay commit, push ni PR.

### Pendiente (fase 3 y siguientes)

- **Marketing:**
  - más canales (ferias, catálogos, distribuidores, licitaciones);
  - segmentos exteriores, enlazados con los niveles internacionales;
  - conexión opcional y transparente con `/mercados`.
- **Especialización:** contenido de las otras cuatro líneas.
- **Historias:** más (oportunidad de internacionalización, competidor que amenaza, socio que propone expandirse, crisis por una decisión anterior).
- **Bots:** las estrategias automáticas solo usan la historia de forma sencilla.

## 4 sexies. Reglas 4 (02/12/2026): dos fallos antiguos

Solo para campañas nuevas; las guardadas se reproducen con sus reglas.

- **Fin de un contrato temporal sin indemnización.**
  - **Causa:** el motor daba de baja a quien acababa su contrato sin pagar nada. Los 12 días por año del art. 49.1.c
    solo se cargaban al decidir «no renovar» en el nivel 7.
  - **Quiénes se iban sin cobrar:**
    - el temporal del pico del nivel 4;
    - el temporal de la historia «Crecer demasiado rápido»;
    - un junior temporal cuyo contrato acabara fuera de la ventana del nivel 7.
  - **Corrección:** ahora se paga cuando acaba de verdad cualquier contrato temporal, y el nivel 7 deja de cargarla por
    adelantado.
  - **Cuánto es:** el temporal del pico (3 semanas, 1.500 € al mes) cobra 34,62 €. Aquí se anotaban «unos 90 €», que no
    salía de la fórmula.
  - **Un fallo evitado al corregirlo:** cargarla donde se da de baja a la persona la habría pasado a la semana siguiente,
    porque los gastos de la semana ya se habían sumado (el mismo fallo que tuvo la multa del cártel). Se carga antes.
- **Dos clientes fijos nuevos con el mismo nombre ficticio.**
  - **Corrección:** el nombre se sortea entre los que no lleva ya un cliente tuyo, consumiendo el mismo número del
    sorteo, así que el resto de la partida no cambia.
  - **Si no queda ninguno libre:** «…, segunda sede».
  - El marketing ya evitaba repetir nombres desde las reglas 3.
- **Comprobado:**
  - **Pruebas nuevas** en `tests/campaign.test.ts`. Con las reglas 4 se paga la indemnización la misma semana y el
    balance cuadra; con las 3, no se paga. Con las reglas 4 nunca sale un nombre ocupado; con las 3, sí salía.
  - **Mutaciones:** dos, una por corrección, y las dos ponen la prueba en rojo.
  - **Reproducción:** 576 campañas con las reglas 1–3 (12 semillas, 4 planes, con y sin rescate, y las políticas de
    crecimiento de las reglas 3) dan un resultado idéntico, byte a byte, con el código de `main` y con el nuevo.

## 4 septies. Reglas 5 (03/12/2026): subcontratar deja de ser una carta repetida

Solo para campañas nuevas; las guardadas se reproducen con sus reglas. Código: `lib/sim/campaign/subcontract.ts`.

- **Problema (lo dijo el dueño jugando, y se midió):** «la mayoría de transportes los tengo que subcontratar, aburre
  mucho y no se aprende nada». Con las reglas 4, en 12 campañas, «Encargo urgente que no te cabe» salía 32-36 veces por
  campaña (26-33 % de todas las decisiones), siempre con la misma respuesta buena y la misma explicación. Causa: los
  urgentes se sortean sin mirar si tienes sitio, y los clientes fijos llenan la furgoneta.
- **Cambio 1, política:** la primera vez que un urgente no cabe (y deja margen), eliges qué haces con todos:
  subcontratar si deja margen, solo si deja al menos 0,15 €/km (decisión de diseño, no medida), proponer la semana
  siguiente o rechazar. Desde entonces se aplica sola, sale en el informe de cada semana y se cambia en la misión
  (acción `subcontratacion`). «Semana siguiente» solo se aplica si la semana que viene hay sitio; si no, pasa de largo
  en vez de aceptarse y fallar con penalización.
- **Cambio 2, dilema:** como mucho una vez por nivel, desde el 2.º, un urgente que no cabe llega con tres
  subcontratistas (nombres ficticios, precios simulados): uno sin autorización de transporte, normalmente el más
  barato; uno autorizado que cobra al contado; uno autorizado que cobra a 30 días, más caro por km. Contratar con el que
  no tiene autorización es infracción grave (LOTT, art. 141.27, leído en el BOE; la inspección y la sanción del juego
  son simuladas). Entre los autorizados, la buena es el más barato que puedas pagar con tu caja y tu póliza. La póliza
  cuenta porque sus intereses son mucho menores que el recargo de pagar a 30 días; la primera versión solo miraba la
  caja y calificaba de grave tirar de una póliza que lo cubría. El dilema usa su propio sorteo, así que las demás
  secuencias no cambian.
- **Cambio 3:** lo que no enseña nada ya no interrumpe: lo resuelve la política.
- **Tiendas online:** sin cambios, por decisión del dueño.
- **Reglas 6 (04/12/2026), pregunta repetida:** la semana de la carta de política o del dilema podía salir también la
  pregunta del oficio «subcontratar un transporte», que repetía lo mismo. Desde las reglas 6 esa semana no sale (puede
  salir otra semana). Es versión nueva y no un arreglo de las 5 porque cambia qué pregunta sale: una partida de las 5
  ya guardada se reproduciría distinta y perdería las decisiones desde ese punto. En 30 semillas: con las 6 no coincide
  nunca, con las 5 sí; mutación en rojo; 1.344 campañas con las reglas 1–5 idénticas a `main`.
- **Medido** (12 semillas, la estrategia de 9 niveles):

  | | Reglas 4 | Reglas 5 |
  |---|---|---|
  | Cartas de subcontratar por campaña | 35,9 | 8,4 (1 de política, 7,4 dilemas) |
  | Decisiones por campaña (sin estrategia comercial) | 109 | 85 |
  | Decisiones por campaña (distribución) | 124 | 104 |

  En 30 semillas, la buena del dilema fue pagar al contado en el 72 % de los casos y a 30 días en el 28 %: no es
  siempre la misma respuesta. Caja final media de la estrategia buena: −2.167 € con las reglas 4 y −1.934 € con las 5;
  niveles superados, 8,13 y 8,20.
- **Comprobado:**
  - **Pruebas nuevas** en `tests/campaign-subcontract.test.ts` (14).
  - **Mutaciones:** seis, y las seis ponen las pruebas en rojo: quitar el límite de un dilema por nivel, no contar la
    póliza, aplazar sin mirar el sitio de la semana siguiente, quitar la versión, quitar la nota semanal y dar
    autorización a los tres subcontratistas.
  - **Reproducción:** 960 campañas con las reglas 1–4 dan un resultado idéntico, byte a byte, con el código de `main` y
    con el nuevo.

## 5. Conservación de los modos actuales

- **`/simulador`** es ahora el menú. La **Temporada** se ha movido a `/simulador/temporada` y lee **la misma clave** de siempre (`smartrade:simulador:partida`). La **Carrera** sigue en `/simulador/carrera` con su clave.
- **La campaña tiene su propio guardado** (`smartrade:simulador:campana`): semilla y acciones de cada nivel. **No se migra nada:** convertir una Temporada en una campaña sería inventar una historia que no se jugó.
- **No se ha tocado el motor de la Temporada ni el de la Carrera.** Comprobado: 650 partidas de `main` (Temporadas v1–v11 y Carreras v10–v11) se reproducen idénticas.

## 6. Verificación de la primera entrega

- **Pruebas:** 18 nuevas (`tests/campaign.test.ts`) sobre:
  - cuadre contable en cada acción;
  - reproducción idéntica;
  - reglas del bucle y continuidad entre niveles;
  - mejoras y socio;
  - varias estrategias válidas por nivel;
  - dominio separado de las estrellas y base legal;
  - Manual, pistas y «qué habría pasado si»;
  - urgentes, pérdida de clientes y los 40 €.
- **Mutaciones:** 15, todas en rojo. Tres estaban huecas en la primera pasada (el urgente que no ocupa km, el cliente que no se va y el signo de los 40 €) y se cubrieron.
- **App:** abierta en escritorio y móvil. Se jugó el nivel 1 entero desde la interfaz: informe, «qué habría pasado si», preguntas, sede del nivel 2 con compra de una mejora y recarga. Además, el menú con la Temporada guardada, sin errores de consola y sin desplazamiento horizontal en el móvil.

## 7. Siguiente entrega

- **Mazo de eventos variados** (opción C, aprobada por el dueño para después): un conductor de baja, un cliente que cambia el horario, una subida del gasóleo, un cliente que pide rebaja, una oportunidad de compra o un cliente que paga tarde.

Niveles 10–12 (acto III):
- **Almacén de verdad**;
- **La licitación**;
- **Nueva delegación** (expansión).

Antes de programar la licitación hay que leer en el BOE la normativa de contratación pública que aplique.
