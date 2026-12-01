import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

const fechaHora = (d: Date) => new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" }).format(d);

export default async function AlumnoNotificacionesPage() {
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");

  const avisos = await prisma.notificacion.findMany({
    where: { usuarioId: session.user.id, NOT: { tipo: "CREDENCIALES" } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  // Al abrir la bandeja, lo que se vio queda como leído.
  const sinLeer = avisos.filter((a) => !a.leidaAt).map((a) => a.id);
  if (sinLeer.length > 0) {
    await prisma.notificacion.updateMany({ where: { id: { in: sinLeer } }, data: { leidaAt: new Date() } });
  }

  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-sm text-institucional-700/60">Avisos del instituto: cuotas, documentación y novedades de tus cursos.</p>
      {avisos.length === 0 && <p className="text-sm text-institucional-700/50 text-center py-16">No tenés avisos por ahora.</p>}
      {avisos.map((a) => (
        <div
          key={a.id}
          className={cn("bg-white border rounded-card p-5", sinLeer.includes(a.id) ? "border-acento-500/50" : "border-institucional-100")}
        >
          <div className="flex items-start gap-3">
            <Bell size={16} className="text-acento-600 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="font-medium text-institucional-950">{a.asunto}</p>
              <p className="text-sm text-institucional-700/80 mt-1 whitespace-pre-line">{a.cuerpo}</p>
              <p className="text-xs text-institucional-700/50 mt-2">{fechaHora(a.createdAt)}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
