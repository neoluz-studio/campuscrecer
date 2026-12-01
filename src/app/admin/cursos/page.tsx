import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { Plus, Users, Layers } from "lucide-react";

export default async function CursosPage() {
  const cursos = await prisma.curso.findMany({
    include: { profesor: { include: { usuario: { select: USUARIO_SEGURO } } }, _count: { select: { inscripciones: true, modulos: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-institucional-700/60">{cursos.length} curso(s) cargado(s)</p>
        <Link
          href="/admin/cursos/nuevo"
          className="inline-flex items-center gap-2 rounded-card bg-institucional-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-institucional-800"
        >
          <Plus size={16} /> Nuevo curso
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cursos.map((curso) => (
          <Link
            key={curso.id}
            href={`/admin/cursos/${curso.id}`}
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
            {curso.profesor && (
              <p className="text-xs text-institucional-700/50 mt-2">
                Profesor: {curso.profesor.usuario.nombre} {curso.profesor.usuario.apellido}
              </p>
            )}
          </Link>
        ))}
        {cursos.length === 0 && (
          <p className="text-sm text-institucional-700/50 col-span-full py-10 text-center">Todavía no hay cursos cargados.</p>
        )}
      </div>
    </div>
  );
}
