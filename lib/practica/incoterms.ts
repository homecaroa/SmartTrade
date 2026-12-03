/**
 * Tabla de reparto de costes y riesgos de las reglas Incoterms® 2020 (monográfico de /practica, 03/12/2026).
 *
 * Origen: el dueño trajo de sus apuntes una tabla «etapa a etapa» (diez etapas de origen a destino, una fila de coste y
 * otra de riesgo por regla). Se reproduce su modelo de etapas porque es el de su clase, pero NO sus celdas, que se han
 * rehecho contra lo leído:
 *  - Nota de orientación de la ICC «Uso de las Reglas Incoterms® 2020 para la gestión del riesgo arancelario» (abril de
 *    2025, en español): quién despacha la exportación y la importación y quién paga los aranceles en cada regla.
 *  - Página de la ICC sobre Incoterms® 2020 (iccwbo.org): en DAP el vendedor no descarga y en DPU sí; seguro con
 *    cláusulas C en CIF y A en CIP.
 *  Lo demás (punto de entrega, transmisión del riesgo) es conocimiento general de las reglas: el texto oficial de la
 *  ICC es de pago y no se ha leído.
 *
 * Diferencias con la tabla de los apuntes, a propósito:
 *  1. DAP, «Trámites de importación»: los apuntes lo ponen a cargo del vendedor. Es un ERROR: según la ICC, en DAP la
 *     importación la despacha y la paga el comprador; DDP es la única regla en que lo hace el vendedor. Con la tabla de
 *     los apuntes, DAP y DDP salían idénticas, y es justo lo que las distingue.
 *  2. Descarga a la llegada del transporte principal en CPT, CIP, CFR y CIF: los apuntes la cargan al vendedor en CPT/CIP
 *     y al comprador en CFR/CIF. En las cuatro reglas la paga el comprador salvo que el contrato de transporte la incluya
 *     en el flete; se marca como «según contrato» en lugar de elegir un lado.
 *  3. Riesgo durante los trámites de importación en DAP y DPU: los apuntes lo dan al comprador. El riesgo de la
 *     mercancía no pasa hasta la entrega en destino, así que sigue siendo del vendedor; lo que asume el comprador son el
 *     coste y las consecuencias de esos trámites.
 *  4. Seguro: los apuntes lo pintan desde el transporte en origen. El seguro que contrata el vendedor en CIF/CIP cubre
 *     el riesgo del COMPRADOR, que empieza en la entrega; aquí empieza ahí.
 *
 * Supuesto del modelo (como en los apuntes): en CPT y CIP el «lugar de destino convenido» es la terminal de llegada. Si
 * se pacta un lugar más lejano, el vendedor paga también el transporte hasta allí.
 */

export const ETAPAS = [
  "Embalaje y verificación",
  "Carga en origen",
  "Transporte en origen",
  "Despacho de exportación",
  "Carga en el transporte principal",
  "Transporte principal (flete)",
  "Descarga a la llegada",
  "Despacho de importación",
  "Transporte hasta destino",
  "Descarga en destino",
] as const;

/** V = vendedor, C = comprador, X = según el contrato de transporte (por defecto, el comprador). */
export type Lado = "V" | "C" | "X";
export const REGLAS = ["EXW", "FCA", "CPT", "CIP", "DAP", "DPU", "DDP", "FAS", "FOB", "CFR", "CIF"] as const;
export type Regla = (typeof REGLAS)[number];

export interface FilaIncoterm {
  regla: Regla;
  nombre: string;
  /** «cualquier» modo de transporte o solo «maritimo» y vías navegables interiores. */
  modo: "cualquier" | "maritimo";
  coste: Lado[];
  riesgo: Lado[];
  /** Etapas que cubre el seguro que contrata el vendedor (solo CIF y CIP), o null. */
  seguro: number[] | null;
  nota: string;
}

const fila = (s: string) => s.split("") as Lado[];

export const TABLA_INCOTERMS: FilaIncoterm[] = [
  { regla: "EXW", nombre: "En fábrica", modo: "cualquier", coste: fila("VCCCCCCCCC"), riesgo: fila("VCCCCCCCCC"), seguro: null,
    nota: "El comprador carga y despacha la exportación. Es la regla de mínima obligación para el vendedor." },
  { regla: "FCA", nombre: "Franco porteador", modo: "cualquier", coste: fila("VVVVCCCCCC"), riesgo: fila("VVVVCCCCCC"), seguro: null,
    nota: "Entrega al porteador del comprador ya despachada. Si es en las instalaciones del vendedor, este carga; si es en otro lugar, entrega sin descargar." },
  { regla: "CPT", nombre: "Transporte pagado hasta", modo: "cualquier", coste: fila("VVVVVVXCCC"), riesgo: fila("VVVVCCCCCC"), seguro: null,
    nota: "Coste y riesgo se separan: el riesgo pasa al entregar al primer porteador, aunque el vendedor pague el transporte hasta destino." },
  { regla: "CIP", nombre: "Transporte y seguro pagados hasta", modo: "cualquier", coste: fila("VVVVVVXCCC"), riesgo: fila("VVVVCCCCCC"), seguro: [4, 5, 6],
    nota: "Como CPT, más el seguro a favor del comprador con cobertura amplia (cláusulas A del Instituto)." },
  { regla: "DAP", nombre: "Entregado en lugar", modo: "cualquier", coste: fila("VVVVVVVCVC"), riesgo: fila("VVVVVVVVVC"), seguro: null,
    nota: "Entrega en destino lista para descargar, sin descargar. La importación la despacha y la paga el comprador." },
  { regla: "DPU", nombre: "Entregado en lugar descargado", modo: "cualquier", coste: fila("VVVVVVVCVV"), riesgo: fila("VVVVVVVVVV"), seguro: null,
    nota: "La única regla en que el vendedor descarga en destino. La importación sigue siendo del comprador." },
  { regla: "DDP", nombre: "Entregado con derechos pagados", modo: "cualquier", coste: fila("VVVVVVVVVC"), riesgo: fila("VVVVVVVVVC"), seguro: null,
    nota: "La única regla en que el vendedor despacha la importación y paga los aranceles. Máxima obligación para el vendedor." },
  { regla: "FAS", nombre: "Franco al costado del buque", modo: "maritimo", coste: fila("VVVVCCCCCC"), riesgo: fila("VVVVCCCCCC"), seguro: null,
    nota: "Entrega al costado del buque en el puerto de embarque, ya despachada para la exportación." },
  { regla: "FOB", nombre: "Franco a bordo", modo: "maritimo", coste: fila("VVVVVCCCCC"), riesgo: fila("VVVVVCCCCC"), seguro: null,
    nota: "Entrega a bordo del buque en el puerto de embarque. No es adecuada para contenedores, que se entregan antes en la terminal." },
  { regla: "CFR", nombre: "Coste y flete", modo: "maritimo", coste: fila("VVVVVVXCCC"), riesgo: fila("VVVVVCCCCC"), seguro: null,
    nota: "Coste y riesgo se separan: el riesgo pasa a bordo en origen, aunque el vendedor pague el flete hasta el puerto de destino." },
  { regla: "CIF", nombre: "Coste, seguro y flete", modo: "maritimo", coste: fila("VVVVVVXCCC"), riesgo: fila("VVVVVCCCCC"), seguro: [5, 6],
    nota: "Como CFR, más el seguro a favor del comprador con cobertura mínima (cláusulas C del Instituto)." },
];

export const filaDe = (r: Regla) => TABLA_INCOTERMS.find((f) => f.regla === r)!;
