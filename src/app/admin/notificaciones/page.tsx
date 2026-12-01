import Link from "next/link";
import { EstadoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { emailConfigurado } from "@/lib/email";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const FILTROS: Array<{ valor: string; etiqueta: string }> = [
  { valor: "", etiqueta: "Todas" },
  { valor: "PENDIENTE", etiqueta: "Pendientes" },
  { valor: "ENVIADA", etiqueta: "Enviadas" },
  { valor: "FALLIDA", etiqueta: "Fallidas" },
];

const fechaHora = (d: Date) => new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(d);

export default async function NotificacionesAdminPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ estado?: string }> }) {
  const searchParams = await searchParamsPromise;
  const estado = searchParams.estado && searchParams.estado in EstadoNotificacion ? (searchParams.estado as EstadoNotificacion) : undefined;

  const [notificaciones, tareas] = await Promise.all([
    prisma.notificacion.findMany({
      where: estado ? { estado } : {},
      include: { usuario: { select: { nombre: true, apellido: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.ejecucionTarea.findMany({ orderBy: { inicio: "desc" }, take: 6 }),
  ]);

  return (
    <div className="space-y-6">
      {!emailConfigurado() && (
        <div className="rounded-card border border-alerta/30 bg-alerta/10 text-alerta text-sm px-4 py-3">
          El envío de mails no está configurado (EMAIL_SERVER / EMAIL_FROM). Los avisos se registran como pendientes y se envían cuando se configure.
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {FILTROS.map((f) => (
          <Link
            key={f.valor}
            href={f.valor ? `/admin/notificaciones?estado=${f.valor}` : "/admin/notificaciones"}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-sm border",
              (estado ?? "") === f.valor ? "bg-institucional-900 text-white border-institucional-900" : "border-institucional-100 text-institucional-700 hover:bg-institucional-100/50"
            )}
          >
            {f.etiqueta}
          </Link>
        ))}
      </div>

      <div className="bg-white border border-institucional-100 rounded-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-institucional-700/60 border-b border-institucional-100">
                <th className="px-5 py-3 font-medium">Fecha</th>
                <th className="px-5 py-3 font-medium">Destinatario</th>
                <th className="px-5 py-3 font-medium">Tipo</th>
                <th className="px-5 py-3 font-medium">Asunto</th>
                <th className="px-5 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {notificaciones.map((n) => (
                <tr key={n.id} className="border-b border-institucional-100 last:border-0">
                  <td className="px-5 py-3 whitespace-nowrap text-institucional-700/70">{fechaHora(n.createdAt)}</td>
                  <td className="px-5 py-3 text-institucional-950">{n.usuario.nombre} {n.usuario.apellido}</td>
                  <td className="px-5 py-3 text-institucional-700/70">{n.tipo.replace(/_/g, " ").toLowerCase()}</td>
                  <td className="px-5 py-3" title={n.error ?? undefined}>{n.asunto}</td>
                  <td className="px-5 py-3"><Badge tono={tonoDeEstado(n.estado)}>{n.estado}</Badge></td>
                </tr>
              ))}
              {notificaciones.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-institucional-700/50">Sin notificaciones.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-institucional-100 rounded-card p-5">
        <h3 className="font-display text-base text-institucional-950 mb-3">Últimas tareas automáticas</h3>
        {tareas.length === 0 && <p className="text-sm text-institucional-700/50">Todavía no se ejecutó ninguna.</p>}
        {tareas.map((t) => (
          <div key={t.id} className="flex items-center justify-between text-sm py-1.5 border-b border-institucional-100 last:border-0">
            <span className="text-institucional-900">{t.tarea}</span>
            <span className="flex items-center gap-3 text-institucional-700/60">
              {fechaHora(t.inicio)}
              <Badge tono={t.ok ? "exito" : t.fin ? "peligro" : "alerta"}>{t.ok ? "OK" : t.fin ? "ERROR" : "EN CURSO"}</Badge>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
