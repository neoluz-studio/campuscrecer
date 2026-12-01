import Link from "next/link";
import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { formatoFechaHora } from "@/lib/fechas";

export default async function ProfesorCursadasPage() {
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");

  // El profesor ve solo sus cursadas; administración ve todas.
  const filtro = session.user.role === "PROFESOR" ? { profesor: { usuarioId: session.user.id } } : {};

  const cursadas = await prisma.cursada.findMany({
    where: { ...filtro, estado: { in: ["PROGRAMADA", "EN_CURSO"] } },
    select: {
      id: true,
      estado: true,
      fechaTeoria: true,
      fechaPractica: true,
      curso: { select: { nombre: true } },
      sede: { select: { nombre: true, localidad: true } },
      _count: { select: { inscripciones: true } },
    },
    orderBy: { fechaPractica: "asc" },
  });

  return (
    <div className="max-w-3xl space-y-3">
      <p className="text-sm text-institucional-700/60">Tus cursadas activas. Entrá a una para ver a los alumnos y cargar los resultados.</p>
      {cursadas.map((c) => (
        <Link key={c.id} href={`/profesor/cursadas/${c.id}`} className="block bg-white border border-institucional-100 rounded-card p-5 hover:border-acento-500/60 transition-colors">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium text-institucional-950">{c.curso.nombre}</p>
              <p className="text-sm text-institucional-700/60">{c.sede.nombre} · {c.sede.localidad} · {c._count.inscripciones} alumnos</p>
              <p className="text-xs text-institucional-700/50 mt-2">
                Teoría: {c.fechaTeoria ? formatoFechaHora(c.fechaTeoria) : "a definir"} · Práctica: {c.fechaPractica ? formatoFechaHora(c.fechaPractica) : "a definir"}
              </p>
            </div>
            <Badge tono={tonoDeEstado(c.estado)}>{c.estado.replace("_", " ")}</Badge>
          </div>
        </Link>
      ))}
      {cursadas.length === 0 && <p className="text-sm text-institucional-700/50 text-center py-16 bg-white border border-institucional-100 rounded-card">No tenés cursadas asignadas por ahora.</p>}
    </div>
  );
}
