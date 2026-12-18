import Link from "next/link";

/**
 * Sección separada del análisis estadístico: rutas, componentes y datos propios (lib/learning). Nada de lo que ocurre
 * aquí se mezcla con los datos de mercados, y no se llama a ninguna API externa. La portada del modo es `/`.
 */
export default function LearningLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-linear-to-r from-emerald-700 via-emerald-600 to-teal-600 px-4 py-2 text-white shadow-md shadow-emerald-900/20 print:hidden">
        <p className="text-sm"><Link href="/" className="font-bold underline-offset-2 hover:underline">Modo Aprendizaje</Link> · simulador educativo de comercio internacional</p>
        <Link href="/" className="text-xs underline">Todos los casos</Link>
      </div>
      {children}
    </div>
  );
}
