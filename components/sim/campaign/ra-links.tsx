"use client";

import Link from "next/link";
import { createContext, useContext } from "react";
import type { RaTests } from "@/lib/progress/links";

/** Tests que practican cada RA (los calcula el servidor del banco de /practica y los pasa a la Campaña). */
export const RaTestsContext = createContext<RaTests>({});

/** Enlace «Practicar en los tests» para la primera competencia que tenga tests. */
export function PracticeLink({ competences, className = "" }: { competences: string[]; className?: string }) {
  const map = useContext(RaTestsContext);
  const hit = competences.map((c) => map[c]?.[0]).find(Boolean);
  if (!hit) return null;
  return <Link href={hit.href} className={`text-xs text-indigo-800 underline ${className}`}>Practicar en los tests: {hit.label.replace(/^Test /, "")}</Link>;
}
