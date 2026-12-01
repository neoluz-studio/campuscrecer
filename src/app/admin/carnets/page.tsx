import { Search } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { Paginacion } from "@/components/ui/Paginacion";
import { filtroAlumnos, numeroPagina, POR_PAGINA } from "@/lib/busqueda-alumnos";
import { formatearFecha } from "@/lib/utils";
import { EmitirCarnetForm } from "./EmitirCarnetForm";
import { AccionesCarnet } from "./AccionesCarnet";

export default async function CarnetsPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ q?: string; pagina?: string }> }) {
  const searchParams = await searchParamsPromise;
  const q = searchParams.q?.trim().slice(0, 80) || undefined;
  const pagina = numeroPagina(searchParams.pagina);

  // Paginado y filtrado en el servidor: la pantalla carga igual con 100 o con 100.000 carnets
  const alumno = filtroAlumnos(q);
  const where: Prisma.CarnetWhereInput | undefined = q ? { OR: [{ codigo: { contains: q.toUpperCase() } }, ...(alumno ? [{ alumno }] : [])] } : undefined;
  const [total, carnets] = await Promise.all([
    prisma.carnet.count({ where }),
    prisma.carnet.findMany({
      where,
      select: {
        id: true, codigo: true, estado: true, fechaEmision: true,
        alumno: { select: { usuario: { select: { nombre: true, apellido: true } } } },
        curso: { select: { nombre: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
  ]);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="space-y-6">
      <EmitirCarnetForm />

      <form className="relative w-full sm:w-96">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gris-400" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por alumno, DNI o código"
          aria-label="Buscar"
          className="w-full rounded-card border border-gris-200 bg-white pl-10 pr-3 py-3 text-sm focus:outline-none focus:ring-4 focus:ring-turquesa-500/15 focus:border-turquesa-500"
        />
      </form>

      <div className="bg-white border border-institucional-100 rounded-panel shadow-suave overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-institucional-700/60 border-b border-institucional-100">
                <th className="px-5 py-3 font-medium">Alumno</th>
                <th className="px-5 py-3 font-medium">Curso</th>
                <th className="px-5 py-3 font-medium">Código</th>
                <th className="px-5 py-3 font-medium">Emisión</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {carnets.map((carnet) => (
                <tr key={carnet.id} className="border-b border-institucional-100 last:border-0">
                  <td className="px-5 py-3 font-medium text-institucional-950">
                    {carnet.alumno.usuario.nombre} {carnet.alumno.usuario.apellido}
                  </td>
                  <td className="px-5 py-3 text-institucional-700/70">{carnet.curso.nombre}</td>
                  <td className="px-5 py-3 font-mono text-xs text-institucional-700/60">{carnet.codigo}</td>
                  <td className="px-5 py-3 text-institucional-700/70">{formatearFecha(carnet.fechaEmision)}</td>
                  <td className="px-5 py-3">
                    <Badge tono={tonoDeEstado(carnet.estado)}>{carnet.estado}</Badge>
                  </td>
                  <td className="px-5 py-3">
                    <AccionesCarnet carnetId={carnet.id} estado={carnet.estado} />
                  </td>
                </tr>
              ))}
              {carnets.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-institucional-700/50">
                    Todavía no se emitieron carnets.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Paginacion pagina={pagina} totalPaginas={totalPaginas} ruta="/admin/carnets" params={{ q }} />
    </div>
  );
}
