import Link from "next/link";
import { MessageCircle, TriangleAlert } from "lucide-react";
import { DireccionWa } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { whatsappConfigurado } from "@/lib/whatsapp/config";
import { AutoRefresco } from "@/components/whatsapp/AutoRefresco";
import { ZONA } from "@/lib/fechas";

const hora = (d: Date) => new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: ZONA }).format(d);

export default async function WhatsappPage() {
  const conversaciones = await prisma.mensajeWhatsapp.findMany({
    where: { alumnoId: { not: null } },
    distinct: ["alumnoId"],
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      alumnoId: true, texto: true, direccion: true, createdAt: true,
      alumno: { select: { localidad: true, usuario: { select: { nombre: true, apellido: true } } } },
    },
  });

  return (
    <div className="max-w-3xl space-y-4">
      <AutoRefresco cadaSegundos={30} />

      {!whatsappConfigurado() && (
        <div className="flex gap-3 rounded-card bg-alerta/10 text-alerta text-sm px-4 py-3">
          <TriangleAlert size={18} className="shrink-0 mt-0.5" />
          <p>WhatsApp todavía no está conectado. Cargá las credenciales de Meta en las variables de entorno (guía en <code>docs/WHATSAPP.md</code>). Mientras tanto los avisos siguen saliendo por mail.</p>
        </div>
      )}

      <p className="text-sm text-gris-600">
        Las conversaciones se abren desde la ficha de cada alumno. Acá aparecen las últimas, incluidas las respuestas que te mandan.
      </p>

      <div className="bg-white border border-gris-100 rounded-panel shadow-suave overflow-hidden divide-y divide-gris-100">
        {conversaciones.map((c) => (
          <Link key={c.alumnoId} href={`/admin/whatsapp/${c.alumnoId}`} className="flex items-start gap-3 px-5 py-4 hover:bg-gris-50 transition-colors">
            <div className="h-10 w-10 shrink-0 rounded-full bg-turquesa-100 text-turquesa-700 grid place-items-center"><MessageCircle size={18} /></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-semibold text-gris-900 truncate">{c.alumno?.usuario.nombre} {c.alumno?.usuario.apellido}</p>
                <span className="text-xs text-gris-500 shrink-0">{hora(c.createdAt)}</span>
              </div>
              <p className="text-sm text-gris-600 truncate">
                {c.direccion === DireccionWa.SALIDA ? "Vos: " : ""}{c.texto}
              </p>
              {c.alumno?.localidad && <p className="text-xs text-gris-500 mt-0.5">{c.alumno.localidad}</p>}
            </div>
          </Link>
        ))}
        {conversaciones.length === 0 && <p className="px-5 py-14 text-center text-sm text-gris-500">Todavía no hay conversaciones.</p>}
      </div>
    </div>
  );
}
