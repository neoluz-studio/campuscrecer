import Link from "next/link";
import { addDays, subDays } from "date-fns";
import { EstadoCarnet } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/Badge";
import { diasHasta, formatoFecha } from "@/lib/fechas";

export default async function VencimientosPage() {
  const ahora = new Date();
  const carnets = await prisma.carnet.findMany({
    where: {
      OR: [
        { estado: EstadoCarnet.ACTIVO, fechaVencimiento: { lte: addDays(ahora, 60) } },
        { estado: EstadoCarnet.VENCIDO, fechaVencimiento: { gte: subDays(ahora, 90) } },
      ],
    },
    select: {
      id: true,
      fechaVencimiento: true,
      estado: true,
      curso: { select: { nombre: true } },
      alumno: { select: { id: true, telefono: true, localidad: true, usuario: { select: { nombre: true, apellido: true } } } },
    },
    orderBy: { fechaVencimiento: "asc" },
    take: 300,
  });

  return (
    <div className="space-y-4">
      <p className="text-sm text-institucional-700/60">Carnets que vencen en los próximos 60 días y los vencidos de los últimos 90. Los avisos automáticos salen a los 30 y a los 7 días.</p>
      <div className="bg-white border border-institucional-100 rounded-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-institucional-700/60 border-b border-institucional-100">
                <th className="px-5 py-3 font-medium">Alumno</th>
                <th className="px-5 py-3 font-medium">Curso</th>
                <th className="px-5 py-3 font-medium">Localidad</th>
                <th className="px-5 py-3 font-medium">Teléfono</th>
                <th className="px-5 py-3 font-medium">Vence</th>
                <th className="px-5 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {carnets.map((c) => {
                const dias = c.fechaVencimiento ? diasHasta(c.fechaVencimiento) : null;
                return (
                  <tr key={c.id} className="border-b border-institucional-100 last:border-0">
                    <td className="px-5 py-3 font-medium">
                      <Link href={`/admin/alumnos/${c.alumno.id}`} className="text-acento-600 hover:underline">
                        {c.alumno.usuario.nombre} {c.alumno.usuario.apellido}
                      </Link>
                    </td>
                    <td className="px-5 py-3">{c.curso.nombre}</td>
                    <td className="px-5 py-3">{c.alumno.localidad ?? "—"}</td>
                    <td className="px-5 py-3">{c.alumno.telefono ?? "—"}</td>
                    <td className="px-5 py-3 whitespace-nowrap">{c.fechaVencimiento ? formatoFecha(c.fechaVencimiento) : "—"}</td>
                    <td className="px-5 py-3">
                      {dias === null ? "—" : dias < 0 ? <Badge tono="peligro">Vencido hace {-dias} d</Badge> : dias <= 7 ? <Badge tono="peligro">En {dias} d</Badge> : <Badge tono="alerta">En {dias} d</Badge>}
                    </td>
                  </tr>
                );
              })}
              {carnets.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-institucional-700/50">No hay vencimientos próximos.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
