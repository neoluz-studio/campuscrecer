import { Search } from "lucide-react";
import { EstadoPago, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { Paginacion } from "@/components/ui/Paginacion";
import { filtroAlumnos, numeroPagina, POR_PAGINA } from "@/lib/busqueda-alumnos";
import { formatearFecha } from "@/lib/utils";
import { NuevoPagoForm } from "./NuevoPagoForm";
import { CambiarEstadoPago } from "./CambiarEstadoPago";

export default async function PagosPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ q?: string; pagina?: string }> }) {
  const searchParams = await searchParamsPromise;
  const q = searchParams.q?.trim().slice(0, 80) || undefined;
  const pagina = numeroPagina(searchParams.pagina);

  const alumno = filtroAlumnos(q);
  const where: Prisma.PagoWhereInput | undefined = q
    ? { OR: [{ concepto: { contains: q, mode: "insensitive" } }, ...(alumno ? [{ alumno }] : []), ...(q.toUpperCase() in EstadoPago ? [{ estado: q.toUpperCase() as EstadoPago }] : [])] }
    : undefined;
  const [total, pagos] = await Promise.all([
    prisma.pago.count({ where }),
    prisma.pago.findMany({
      where,
      select: {
        id: true, concepto: true, monto: true, fechaVencimiento: true, estado: true,
        alumno: { select: { usuario: { select: { nombre: true, apellido: true } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
  ]);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="space-y-6">
      <NuevoPagoForm />

      <form className="relative w-full sm:w-96">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gris-400" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por alumno, concepto o estado"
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
                <th className="px-5 py-3 font-medium">Concepto</th>
                <th className="px-5 py-3 font-medium">Monto</th>
                <th className="px-5 py-3 font-medium">Vencimiento</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pagos.map((pago) => (
                <tr key={pago.id} className="border-b border-institucional-100 last:border-0">
                  <td className="px-5 py-3 font-medium text-institucional-950">
                    {pago.alumno.usuario.nombre} {pago.alumno.usuario.apellido}
                  </td>
                  <td className="px-5 py-3 text-institucional-700/70">{pago.concepto}</td>
                  <td className="px-5 py-3 text-institucional-700/70">${Number(pago.monto).toLocaleString("es-AR")}</td>
                  <td className="px-5 py-3 text-institucional-700/70">
                    {pago.fechaVencimiento ? formatearFecha(pago.fechaVencimiento) : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <Badge tono={tonoDeEstado(pago.estado)}>{pago.estado}</Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <CambiarEstadoPago pagoId={pago.id} estado={pago.estado} />
                  </td>
                </tr>
              ))}
              {pagos.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-institucional-700/50">
                    Todavía no hay pagos registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Paginacion pagina={pagina} totalPaginas={totalPaginas} ruta="/admin/pagos" params={{ q }} />
    </div>
  );
}
