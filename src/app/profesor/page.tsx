import Link from "next/link";
import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { Users, Layers } from "lucide-react";

export default async function ProfesorPage() {
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");

  // Un ADMIN viendo esta sección no tiene perfil de Profesor: se muestra vacío con aviso.
  const profesor = await prisma.profesor.findUnique({ where: { usuarioId: session.user.id } });

  const cursos = profesor
    ? await prisma.curso.findMany({
        where: { profesorId: profesor.id },
        include: { _count: { select: { inscripciones: true, modulos: true } } },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <div className="space-y-5">
      <p className="text-sm text-institucional-700/60">
        {profesor ? `${cursos.length} curso(s) asignado(s)` : "Esta cuenta no tiene un perfil de profesor asociado."}
      </p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cursos.map((curso) => (
          <Link
            key={curso.id}
            href={`/profesor/cursos/${curso.id}`}
            className="bg-white border border-institucional-100 rounded-card p-5 hover:border-acento-500/50 transition-colors"
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-display text-base text-institucional-950 pr-2">{curso.nombre}</h3>
              <Badge tono={tonoDeEstado(curso.estado)}>{curso.estado}</Badge>
            </div>
            <p className="text-sm text-institucional-700/60 line-clamp-2 mb-4">{curso.descripcion}</p>
            <div className="flex items-center gap-4 text-xs text-institucional-700/50">
              <span className="flex items-center gap-1">
                <Users size={13} /> {curso._count.inscripciones} alumnos
              </span>
              <span className="flex items-center gap-1">
                <Layers size={13} /> {curso._count.modulos} módulos
              </span>
            </div>
          </Link>
        ))}
        {profesor && cursos.length === 0 && (
          <p className="text-sm text-institucional-700/50 col-span-full py-10 text-center">
            Todavía no tenés cursos asignados.
          </p>
        )}
      </div>
    </div>
  );
}
