import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { Paginacion } from "@/components/ui/Paginacion";
import { filtroAlumnos, numeroPagina, POR_PAGINA } from "@/lib/busqueda-alumnos";
import { diasHasta } from "@/lib/fechas";
import { formatearFecha } from "@/lib/utils";
import { AccionesAlumnoFila } from "./AccionesAlumnoFila";

export default async function AlumnosPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ q?: string; pagina?: string }> }) {
  const searchParams = await searchParamsPromise;
  const q = searchParams.q?.trim().slice(0, 80) || undefined;
  const pagina = numeroPagina(searchParams.pagina);

  const where = filtroAlumnos(q);

  // Paginación en el servidor: la pantalla carga igual de rápido con 50 o con 50.000 alumnos.
  const [total, alumnos] = await Promise.all([
    prisma.alumno.count({ where }),
    prisma.alumno.findMany({
      where,
      select: {
        id: true, dni: true, localidad: true, fechaIngreso: true,
        usuario: { select: { nombre: true, apellido: true, email: true, estado: true } },
        carnets: { select: { estado: true, fechaVencimiento: true }, orderBy: { fechaVencimiento: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
  ]);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const carnetBadge = (c?: { estado: string; fechaVencimiento: Date | null }) => {
    if (!c) return <span className="text-xs text-gris-400">Sin carnet</span>;
    const dias = c.fechaVencimiento ? diasHasta(c.fechaVencimiento) : null;
    if (c.estado === "VENCIDO" || (dias !== null && dias < 0)) return <Badge tono="peligro">Vencido</Badge>;
    if (dias !== null && dias <= 30) return <Badge tono="alerta">Vence en {dias} d</Badge>;
    return <Badge tono="exito">Vigente</Badge>;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form className="relative w-full sm:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gris-400" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar por nombre, DNI o localidad"
            aria-label="Buscar alumnos"
            className="w-full rounded-card border border-gris-200 bg-white pl-10 pr-3 py-3 text-sm focus:outline-none focus:ring-4 focus:ring-turquesa-500/15 focus:border-turquesa-500"
          />
        </form>
        <Link href="/admin/alumnos/nuevo" className="inline-flex items-center justify-center gap-2 rounded-card bg-gradient-to-r from-turquesa-600 to-celeste-600 text-white text-sm font-semibold px-5 py-3 shadow-flotante hover:brightness-110 shrink-0">
          <Plus size={16} /> Nuevo alumno
        </Link>
      </div>

      <p className="text-sm text-gris-500">{total.toLocaleString("es-AR")} alumno{total === 1 ? "" : "s"}{q ? ` para “${q}”` : ""}</p>

      {/* Escritorio: tabla */}
      <div className="hidden md:block bg-white border border-gris-100 rounded-panel shadow-suave overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gris-500 border-b border-gris-100 bg-gris-50/60">
              <th className="px-5 py-3 font-medium">Alumno</th>
              <th className="px-5 py-3 font-medium">DNI</th>
              <th className="px-5 py-3 font-medium">Localidad</th>
              <th className="px-5 py-3 font-medium">Carnet</th>
              <th className="px-5 py-3 font-medium">Estado</th>
              <th className="px-5 py-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {alumnos.map((a) => (
              <tr key={a.id} className="border-b border-gris-100 last:border-0 hover:bg-turquesa-50/40 transition-colors">
                <td className="px-5 py-3">
                  <Link href={`/admin/alumnos/${a.id}`} className="font-medium text-gris-900 hover:text-turquesa-700">{a.usuario.nombre} {a.usuario.apellido}</Link>
                  <p className="text-xs text-gris-500">{a.usuario.email}</p>
                </td>
                <td className="px-5 py-3 text-gris-600">{a.dni}</td>
                <td className="px-5 py-3 text-gris-600">{a.localidad ?? "—"}</td>
                <td className="px-5 py-3">{carnetBadge(a.carnets[0])}</td>
                <td className="px-5 py-3"><Badge tono={tonoDeEstado(a.usuario.estado)}>{a.usuario.estado}</Badge></td>
                <td className="px-5 py-3"><AccionesAlumnoFila alumnoId={a.id} estado={a.usuario.estado} /></td>
              </tr>
            ))}
            {alumnos.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center text-gris-500">No se encontraron alumnos{q ? " con esa búsqueda" : ""}.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Celular: tarjetas */}
      <div className="md:hidden space-y-3">
        {alumnos.map((a) => (
          <div key={a.id} className="bg-white border border-gris-100 rounded-card shadow-suave p-4">
            <div className="flex items-start justify-between gap-3">
              <Link href={`/admin/alumnos/${a.id}`} className="min-w-0">
                <p className="font-semibold text-gris-900 truncate">{a.usuario.nombre} {a.usuario.apellido}</p>
                <p className="text-xs text-gris-500 mt-0.5">DNI {a.dni}{a.localidad ? ` · ${a.localidad}` : ""}</p>
              </Link>
              {carnetBadge(a.carnets[0])}
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gris-100">
              <span className="text-xs text-gris-500">Ingresó el {formatearFecha(a.fechaIngreso)}</span>
              <AccionesAlumnoFila alumnoId={a.id} estado={a.usuario.estado} />
            </div>
          </div>
        ))}
        {alumnos.length === 0 && <p className="text-center text-sm text-gris-500 py-10">No se encontraron alumnos.</p>}
      </div>

      <Paginacion pagina={pagina} totalPaginas={totalPaginas} ruta="/admin/alumnos" params={{ q }} />
    </div>
  );
}
