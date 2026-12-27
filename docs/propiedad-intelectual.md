# Propiedad intelectual (revisión del 27/12/2026)

Pedida por el dueño antes de ofrecer la app a una escuela. No es asesoramiento jurídico: antes de firmar un contrato de
venta o licencia, que lo revise un abogado. Lo que se dice «leído» se leyó ese día en la fuente primaria; lo demás va
marcado como inferencia o pendiente.

## Hecho

- **Página pública** `/creditos` (enlazada en el pie de página): titularidad, currículo y normas, libros de texto,
  Incoterms®, datos y software.
- **`LICENSE`**: todos los derechos reservados, con lo que es de terceros. El repositorio era público y no tenía licencia.
  Sin licencia ya rige «todos los derechos reservados», pero ahora queda escrito. `package.json` lleva
  `"license": "UNLICENSED"` (la convención de npm para software no libre).
- **Incoterms®:** aviso de marca y copyright de la ICC en `/creditos` y en `LICENSE`, y ® en el menú y en el título de
  `/logistica`.
- **Icono e imagen al compartir** (no es propiedad intelectual, se pidió a la vez): `app/icon.svg`,
  `app/apple-icon.tsx` y `app/opengraph-image.tsx`, más títulos propios en todas las páginas de `/practica`.

## Lo comprobado

| Qué | Fuente leída | Resultado |
|---|---|---|
| Leyes y currículos | TRLPI art. 13 (BOE-A-1996-8930) | «No son objeto de propiedad intelectual las disposiciones legales o reglamentarias…». Copiar literales los RA y criterios es lícito. |
| Autoría | TRLPI art. 5 | «Se considera autor a la persona natural que crea alguna obra». |
| Colecciones | TRLPI art. 12 | Se protege la estructura (selección o disposición), no cada elemento. |
| Bases de datos | TRLPI art. 133 | Derecho *sui generis* del fabricante que hace una «inversión sustancial» en obtener, verificar o presentar el contenido; puede prohibir extraer o reutilizar una parte sustancial. |
| Incoterms® | Política de marca y copyright de la ICC (iccwbo.org, «Incoterms rules trademark and copyright policy») | Exige el ® junto a la marca y el aviso «Incoterms® y el logotipo Incoterms® 2020 son marcas de la ICC», además de decir que su uso no implica asociación con la ICC. Las reglas tienen copyright: los extractos van enteros, sin cambiar la redacción y sin traducción propia. |
| Eurostat | Aviso de copyright (ec.europa.eu/eurostat/web/main/help/copyright-notice) | «Reuse … for commercial or non-commercial purposes is authorised provided the source is acknowledged.» |
| UN Comtrade | Acuerdo de licencia (comtrade.un.org/en/license-agreement) | Prohíbe «redistribution, publication, or commercial exploitation» sin permiso escrito de la ONU. No distingue entre clave gratuita y de pago. |
| Dependencias | `package.json` de cada paquete | Todas permisivas: MIT, ISC, BSD, Apache-2.0, 0BSD; MPL-2.0 en `next/og`, usado sin modificar. Ninguna impide vender. |
| Banco de preguntas | Campo `fuente` de las 3.714 preguntas | Ninguna declara copiar un libro. 360 de Inglés profesional y Habilidades comunicativas dicen «según el índice del libro»; los libros se usaron para el orden de los temas. |

## Lo que decide el dueño

1. **El repositorio es público.** Cualquiera puede ver y copiar el código, el banco y los casos. La licencia lo prohíbe,
   pero no lo impide en la práctica, y eso resta valor a lo que se quiere vender. Hacerlo privado no rompe nada del
   código.
   - **Sin verificar:** las condiciones de Vercel y de GitHub Actions para repositorios privados en el plan actual.
2. **Datos de UN Comtrade.** `data/snapshots/comtrade` (1,7 MB) está en el repositorio público y la app lo sirve en el
   modo `comtrade`. Según su licencia, eso es publicar y redistribuir sin permiso, y venderlo sería explotación comercial.
   Opciones:
   - a) dejar de guardar y servir Comtrade y usar solo Eurostat, que sí lo permite: se pierden los mercados de fuera de
     la UE;
   - b) pedir permiso por escrito a la División de Estadística de la ONU.

   Mientras sea público, quitarlo solo de la rama actual no lo borra del historial. No he tocado nada.
3. **Contenido redactado con IA.** Por el art. 5, autor es una persona. Lo generado por IA sin aportación creativa
   humana probablemente no tiene derechos de autor propios.
   - **Inferencia, a confirmar con un abogado:** la protección del banco descansaría sobre todo en la selección y
     organización (art. 12) y en el derecho sui generis por la inversión en obtenerlo y verificarlo (art. 133). El
     historial de git y las auditorías documentan esa inversión.
   - Conviene que el contrato con la escuela proteja el producto por licencia de uso, no solo por derechos de autor.
4. **Libros de texto.**
   - `data/practica/modulos.json` guarda los títulos de apartado tal como están en los libros, sus páginas y el nombre
     de la editorial. Las páginas no se muestran; los títulos sí, como nombre de cada test.
   - El art. 10.2 protege el título original de una obra, y el art. 12 la estructura de una colección. Muchos títulos
     repiten los bloques de contenidos del currículo oficial, que son libres.
   - **No cotejado:** si alguna pregunta se parece al texto de un libro. No tenemos los libros. Con unas páginas
     escaneadas se puede comparar una muestra.
5. **La marca «SmarTrade».** No se ha comprobado si está registrada por otro en la OEPM o la EUIPO. Antes de venderla
   con ese nombre, conviene buscarla y registrarla.
6. **Titular.** `LICENSE` y `/creditos` dicen «el titular de SmarTrade» porque no se ha decidido quién figura (persona o
   empresa). El aviso legal que exige la LSSI (identidad del titular) sigue pendiente.

## Decisiones tomadas aquí

- **® solo en lo visible y destacado.** «Incoterm» aparece 711 veces en el banco y decenas en el código, muchas como
  identificador o como nombre común, igual que en el currículo del BOE. Ponerlo en todas sería un cambio enorme con
  riesgo de tocar claves. Va en el menú, los títulos y los avisos, y la marca queda reconocida en `/creditos`. Decisión
  documentada, no medida.
- **La editorial no se nombra** en la página pública: no aporta nada al alumno.
