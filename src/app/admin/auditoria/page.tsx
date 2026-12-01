import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { sesionActiva } from "@/lib/session";
import { tienePermiso } from "@/lib/permissions";
import { ZONA } from "@/lib/fechas";
import { Paginacion } from "@/components/ui/Paginacion";
import type { Role } from "@prisma/client";

const POR_PAGINA = 50;
const fechaHora = (d: Date) => new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "medium", timeZone: ZONA }).format(d);

export default async function AuditoriaPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ accion?: string; q?: string; pagina?: string }> }) {
  const searchParams = await searchParamsPromise;
  const session = await sesionActiva();
  if (!session?.user || !tienePermiso(session.user.role as Role, "VER_AUDITORIA")) redirect("/no-autorizado");

  const accion = searchParams.accion?.slice(0, 60) || undefined;
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const pagina = Math.max(1, Number.parseInt(searchParams.pagina ?? "1", 10) || 1);

  const where = {
    ...(accion ? { accion } : {}),
    ...(q ? { OR: [{ usuario: { username: { contains: q, mode: "insensitive" as const } } }, { entidadId: q }, { ip: { contains: q } }] } : {}),
  };

  const [total, registros, acciones] = await Promise.all([
    prisma.logActividad.count({ where }),
    prisma.logActividad.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
      select: { id: true, accion: true, entidad: true, entidadId: true, ip: true, detalle: true, createdAt: true, usuario: { select: { username: true, nombre: true, apellido: true } } },
    }),
    prisma.logActividad.findMany({ distinct: ["accion"], select: { accion: true }, orderBy: { accion: "asc" }, take: 80 }),
  ]);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="space-y-5">
      <p className="text-sm text-gris-600">
        Registro de quién hizo qué en el sistema: altas, cambios, reseteos de contraseña, mensajes y emisión de carnets. Solo lo ven los super administradores.
      </p>

      <form className="flex flex-col sm:flex-row gap-3">
        <select name="accion" defaultValue={accion ?? ""} aria-label="Filtrar por acción" className="rounded-card border border-gris-200 bg-white px-3.5 py-3 text-sm">
          <option value="">Todas las acciones</option>
          {acciones.map((a) => <option key={a.accion} value={a.accion}>{a.accion}</option>)}
        </select>
        <input name="q" defaultValue={q} placeholder="Usuario, ID de registro o IP" aria-label="Buscar" className="flex-1 rounded-card border border-gris-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-4 focus:ring-turquesa-500/15 focus:border-turquesa-500" />
        <button className="rounded-card bg-gris-900 text-white text-sm font-semibold px-5 py-3">Filtrar</button>
      </form>

      <p className="text-sm text-gris-500">{total.toLocaleString("es-AR")} registro{total === 1 ? "" : "s"}</p>

      <div className="bg-white border border-gris-100 rounded-panel shadow-suave overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gris-500 border-b border-gris-100 bg-gris-50/60">
              <th className="px-4 py-3 font-medium whitespace-nowrap">Fecha</th>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Acción</th>
              <th className="px-4 py-3 font-medium">Sobre</th>
              <th className="px-4 py-3 font-medium">IP</th>
              <th className="px-4 py-3 font-medium">Detalle</th>
            </tr>
          </thead>
          <tbody>
            {registros.map((r) => (
              <tr key={r.id} className="border-b border-gris-100 last:border-0 align-top">
                <td className="px-4 py-3 whitespace-nowrap text-gris-600">{fechaHora(r.createdAt)}</td>
                <td className="px-4 py-3">{r.usuario ? <><span className="font-medium text-gris-900">{r.usuario.nombre} {r.usuario.apellido}</span><span className="block text-xs text-gris-500">{r.usuario.username}</span></> : <span className="text-gris-500">Sistema</span>}</td>
                <td className="px-4 py-3 font-mono text-xs text-turquesa-800">{r.accion}</td>
                <td className="px-4 py-3 text-gris-600">{r.entidad ?? "—"}</td>
                <td className="px-4 py-3 text-gris-600 whitespace-nowrap">{r.ip ?? "—"}</td>
                <td className="px-4 py-3 text-xs text-gris-500 max-w-[260px] truncate" title={r.detalle ?? undefined}>{r.detalle ?? "—"}</td>
              </tr>
            ))}
            {registros.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-gris-500">No hay registros con esos filtros.</td></tr>}
          </tbody>
        </table>
      </div>

      <Paginacion pagina={pagina} totalPaginas={totalPaginas} ruta="/admin/auditoria" params={{ accion, q }} />
    </div>
  );
}
