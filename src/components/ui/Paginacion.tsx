import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Paginación por enlaces (funciona sin JavaScript y se puede compartir/volver atrás). */
export function Paginacion({ pagina, totalPaginas, ruta, params }: { pagina: number; totalPaginas: number; ruta: string; params?: Record<string, string | undefined> }) {
  if (totalPaginas <= 1) return null;

  const href = (n: number) => {
    const sp = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([k, v]) => v && sp.set(k, v));
    if (n > 1) sp.set("pagina", String(n));
    const qs = sp.toString();
    return qs ? `${ruta}?${qs}` : ruta;
  };
  const clase = "inline-flex items-center gap-1 rounded-card border border-gris-200 bg-white px-3.5 py-2 text-sm font-medium text-gris-700 hover:bg-gris-50";

  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Paginación">
      {pagina > 1 ? (
        <Link href={href(pagina - 1)} className={clase}><ChevronLeft size={15} /> Anterior</Link>
      ) : <span />}
      <span className="text-sm text-gris-500">Página {pagina} de {totalPaginas}</span>
      {pagina < totalPaginas ? (
        <Link href={href(pagina + 1)} className={clase}>Siguiente <ChevronRight size={15} /></Link>
      ) : <span />}
    </nav>
  );
}
