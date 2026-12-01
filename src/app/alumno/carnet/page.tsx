import { redirect } from "next/navigation";
import { Download, IdCard } from "lucide-react";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { diasHasta } from "@/lib/fechas";
import { CarnetDigital } from "@/components/marca/CarnetDigital";

export default async function AlumnoCarnetPage() {
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");

  const alumno = await prisma.alumno.findUnique({
    where: { usuarioId: session.user.id },
    select: {
      usuario: { select: { nombre: true, apellido: true } },
      carnets: {
        select: { id: true, codigo: true, estado: true, fechaEmision: true, fechaVencimiento: true, curso: { select: { nombre: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!alumno) return <p className="text-sm text-gris-600 text-center py-16">Esta cuenta no tiene perfil de alumno.</p>;

  return (
    <div className="max-w-xl mx-auto space-y-8">
      {alumno.carnets.map((c) => (
        <section key={c.id} className="space-y-3">
          <CarnetDigital
            nombre={`${alumno.usuario.nombre} ${alumno.usuario.apellido}`}
            curso={c.curso.nombre}
            codigo={c.codigo}
            emision={c.fechaEmision}
            vencimiento={c.fechaVencimiento}
            estado={c.estado}
          />
          <AvisoRenovacion fecha={c.fechaVencimiento} vencido={c.estado === "VENCIDO"} />
          <a
            href={`/api/carnets/${c.id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-card bg-white border border-gris-200 py-3.5 text-sm font-semibold text-turquesa-800 hover:bg-turquesa-50 transition-colors"
          >
            <Download size={16} /> Descargar carnet en PDF
          </a>
        </section>
      ))}

      {alumno.carnets.length === 0 && (
        <div className="text-center bg-white border border-gris-100 rounded-hoja shadow-suave px-6 py-14">
          <div className="mx-auto h-14 w-14 rounded-full bg-turquesa-50 text-turquesa-600 grid place-items-center"><IdCard size={26} /></div>
          <p className="font-display text-lg font-semibold text-gris-950 mt-4">Todavía no tenés carnet</p>
          <p className="text-sm text-gris-600 mt-1">Se emite automáticamente cuando aprobás la teoría y la práctica de tu curso.</p>
        </div>
      )}
    </div>
  );
}

function AvisoRenovacion({ fecha, vencido }: { fecha: Date | null; vencido: boolean }) {
  if (!fecha) return null;
  const dias = diasHasta(fecha);
  if (!vencido && dias > 30) return null;
  const critico = vencido || dias <= 7;
  return (
    <div className={`rounded-card px-4 py-3 text-sm ${critico ? "bg-peligro/10 text-peligro" : "bg-alerta/10 text-alerta"}`}>
      {vencido || dias < 0
        ? "Tu carnet está vencido. Comunicate con el instituto para renovarlo."
        : dias === 0
          ? "Tu carnet vence hoy. Comunicate con el instituto para renovarlo."
          : `Tu carnet vence en ${dias} día${dias === 1 ? "" : "s"}. Comunicate con el instituto para renovarlo.`}
    </div>
  );
}
