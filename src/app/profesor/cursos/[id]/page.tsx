import { notFound, redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { GestionModulos } from "@/app/admin/cursos/[id]/GestionModulos";
import { Role } from "@prisma/client";

export default async function CursoProfesorPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");

  const curso = await prisma.curso.findUnique({
    where: { id: params.id },
    include: {
      profesor: { include: { usuario: { select: USUARIO_SEGURO } } },
      modulos: { orderBy: { orden: "asc" }, include: { clases: { orderBy: { orden: "asc" } } } },
      _count: { select: { inscripciones: true } },
    },
  });

  if (!curso) notFound();

  // Un profesor solo puede gestionar sus propios cursos; admin/super admin ven cualquiera.
  const esAdmin = ([Role.SUPER_ADMIN, Role.ADMIN] as Role[]).includes(session.user.role as Role);
  if (!esAdmin && curso.profesor?.usuarioId !== session.user.id) {
    redirect("/no-autorizado");
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-white border border-institucional-100 rounded-card p-6">
        <div className="flex items-start justify-between mb-2">
          <h2 className="font-display text-xl text-institucional-950">{curso.nombre}</h2>
          <Badge tono={tonoDeEstado(curso.estado)}>{curso.estado}</Badge>
        </div>
        <p className="text-sm text-institucional-700/70 mb-4">{curso.descripcion}</p>
        <p className="text-xs text-institucional-700/50">{curso._count.inscripciones} alumnos inscriptos</p>
      </div>

      <div>
        <h3 className="font-display text-lg text-institucional-950 mb-3">Contenido del curso</h3>
        <GestionModulos cursoId={curso.id} modulosIniciales={curso.modulos} />
      </div>
    </div>
  );
}
