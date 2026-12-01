import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { formatearFecha } from "@/lib/utils";
import { Award, Download } from "lucide-react";

export default async function AlumnoCertificadosPage() {
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");

  const alumno = await prisma.alumno.findUnique({
    where: { usuarioId: session.user.id },
    include: { certificados: { orderBy: { createdAt: "desc" } } },
  });

  if (!alumno) {
    return <p className="text-sm text-institucional-700/60 text-center py-16">Esta cuenta no tiene perfil de alumno.</p>;
  }

  return (
    <div className="max-w-2xl space-y-4">
      <p className="text-sm text-institucional-700/60">
        Tus certificados de finalización de curso, con código de validación pública.
      </p>

      <div className="space-y-3">
        {alumno.certificados.map((cert) => (
          <div
            key={cert.id}
            className="bg-white border border-institucional-100 rounded-card p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-acento-100 flex items-center justify-center shrink-0">
                <Award size={18} className="text-acento-600" />
              </div>
              <div>
                <p className="font-medium text-institucional-950">{cert.cursoNombre}</p>
                <p className="text-xs text-institucional-700/50">Emitido el {formatearFecha(cert.fechaEmision)}</p>
              </div>
            </div>
            <a
              href={`/api/certificados/${cert.id}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-acento-600 hover:text-acento-600/80 shrink-0"
            >
              <Download size={15} /> Descargar
            </a>
          </div>
        ))}
        {alumno.certificados.length === 0 && (
          <p className="text-sm text-institucional-700/50 text-center py-16 bg-white border border-institucional-100 rounded-card">
            Todavía no tenés certificados emitidos.
          </p>
        )}
      </div>
    </div>
  );
}
