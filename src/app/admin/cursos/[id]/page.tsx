import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { GestionModulos } from "./GestionModulos";

export default async function DetalleCursoPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const curso = await prisma.curso.findUnique({
    where: { id: params.id },
    include: {
      profesor: { include: { usuario: { select: USUARIO_SEGURO } } },
      modulos: { orderBy: { orden: "asc" }, include: { clases: { orderBy: { orden: "asc" } } } },
      _count: { select: { inscripciones: true } },
    },
  });

  if (!curso) notFound();

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-white border border-institucional-100 rounded-card p-6">
        <div className="flex items-start justify-between mb-2">
          <h2 className="font-display text-xl text-institucional-950">{curso.nombre}</h2>
          <Badge tono={tonoDeEstado(curso.estado)}>{curso.estado}</Badge>
        </div>
        <p className="text-sm text-institucional-700/70 mb-4">{curso.descripcion}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-institucional-700/50">
          <span>{curso._count.inscripciones} alumnos inscriptos</span>
          {curso.duracionHoras && <span>{curso.duracionHoras} horas</span>}
          {curso.profesor && (
            <span>
              Profesor: {curso.profesor.usuario.nombre} {curso.profesor.usuario.apellido}
            </span>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-display text-lg text-institucional-950 mb-3">Contenido del curso</h3>
        <GestionModulos cursoId={curso.id} modulosIniciales={curso.modulos} />
      </div>
    </div>
  );
}
