import Link from "next/link";

export const metadata = { title: "Créditos y propiedad intelectual · SmarTrade" };

/**
 * Créditos y propiedad intelectual (27/12/2026), a petición del dueño antes de ofrecer la app a una escuela.
 *
 * Qué se comprobó y dónde (detalle y lo pendiente en docs/propiedad-intelectual.md):
 *  - Textos legales: art. 13 del TRLPI (BOE-A-1996-8930), leído en el BOE el 27/12/2026: las disposiciones legales o
 *    reglamentarias no son objeto de propiedad intelectual. Por eso se pueden copiar literales los RA del currículo.
 *  - Incoterms®: política de marca y copyright de la ICC en iccwbo.org, leída el 27/12/2026. Pide el ® junto a la
 *    marca, el aviso «Incoterms® y el logotipo Incoterms® 2020 son marcas de la ICC», decir que su uso no implica
 *    asociación con la ICC, y no reproducir trozos de las reglas ni traducirlas por cuenta propia.
 *  - Eurostat: aviso de copyright (ec.europa.eu/eurostat/web/main/help/copyright-notice), leído el 27/12/2026:
 *    reutilización comercial o no, citando la fuente.
 *  - Dependencias: licencias leídas en su package.json (MIT, ISC, BSD, Apache-2.0, MPL-2.0 en next/og).
 *
 * No se nombra aquí la editorial de los libros de texto: no hace falta para el alumno y la página es pública.
 * Lo que NO afirma esta página: que ninguna pregunta se parezca a un libro. No se ha cotejado con los libros (no los
 * tenemos); solo consta que las fuentes declaradas de cada pregunta no son textos de libros.
 */
export default function Creditos() {
  const h = "mt-6 text-base font-semibold";
  return (
    <article className="max-w-3xl space-y-3 rounded-lg bg-white p-6 text-sm leading-relaxed shadow-sm">
      <h1 className="text-xl font-bold">Créditos y propiedad intelectual</h1>

      <h2 className={h}>SmarTrade</h2>
      <p>
        Los textos, preguntas, explicaciones, casos prácticos, simuladores, el código y el diseño de SmarTrade están protegidos por la propiedad
        intelectual. Todos los derechos reservados: no se concede ninguna licencia para reproducirlos, distribuirlos ni explotarlos sin autorización
        escrita del titular. Que el código se pueda consultar no da permiso para usarlo.
      </p>

      <h2 className={h}>Currículo y normas</h2>
      <p>
        Los resultados de aprendizaje y los criterios de evaluación se copian literales del currículo oficial (Real Decreto 659/2023, Real Decreto
        1574/2011 y Decreto 95/2012 de la Comunidad de Madrid), y cada pregunta cita la norma de la que sale cuando la hay. Las leyes y reglamentos
        no son objeto de propiedad intelectual (art. 13 del texto refundido de la Ley de Propiedad Intelectual).
      </p>

      <h2 className={h}>Libros de texto</h2>
      <p>
        En algunas asignaturas los tests siguen el orden de los temas del libro que usa el alumnado, para que sea fácil estudiar con los dos a la vez.
        Las preguntas y sus explicaciones se han redactado para SmarTrade: cada una dice de dónde sale y con qué nivel de verificación.
      </p>

      <h2 className={h}>Incoterms®</h2>
      <p>
        Incoterms® y el logotipo Incoterms® 2020 son marcas de la Cámara de Comercio Internacional (ICC). Su uso en SmarTrade no implica asociación
        con la ICC ni su aprobación o patrocinio. Las reglas Incoterms® están protegidas por derechos de autor de la ICC: SmarTrade no reproduce su
        texto, sino que explica su funcionamiento con palabras propias. El texto oficial se obtiene de la ICC.
      </p>

      <h2 className={h}>Datos</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Comercio exterior de la UE: fuente Eurostat, base de datos Comext (DS-045409). Eurostat autoriza reutilizar sus datos con fines comerciales
          o no comerciales citando la fuente.
        </li>
        <li>Contexto económico de los países: Eurostat y OCDE (Economic Outlook), citados en cada ficha.</li>
        <li>Aranceles, cuando se consultan: Organización Mundial del Comercio, «WTO Tariff and Trade Data», citado en cada ficha.</li>
        <li>
          Los datos de casos, simuladores y modo demostración son inventados con fines didácticos y van siempre etiquetados como simulados. Las
          empresas que aparecen son ficticias.
        </li>
      </ul>
      <p>
        Cómo se obtiene y trata cada dato: <Link href="/metodologia" className="font-semibold text-indigo-800 underline">Metodología y fuentes</Link>.
      </p>

      <h2 className={h}>Software y tipografía</h2>
      <p>
        Construido con Next.js y React (licencia MIT), Recharts (MIT) con módulos de D3 (ISC) y Zod (MIT). Las imágenes para compartir se generan con
        el módulo de imágenes de Next.js (MPL-2.0) y la tipografía que incluye.
      </p>
    </article>
  );
}
