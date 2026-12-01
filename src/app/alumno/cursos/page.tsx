import Link from "next/link";
import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { BookOpen, Layers } from "lucide-react";

export default async function AlumnoCursosPage() {
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");
console.time("CONSULTA_CURSOS");
  const alumno = await prisma.alumno.findUnique({
    where: { usuarioId: session.user.id },
    include: {
      inscripciones: {
        include: {
          curso: { include: { modulos: { include: { clases: true } }, profesor: { include: { usuario: { select: USUARIO_SEGURO } } } } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
console.timeEnd("CONSULTA_CURSOS");
  if (!alumno) {
    return <p className="text-sm text-institucional-700/60 text-center py-16">Esta cuenta no tiene perfil de alumno.</p>;
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {alumno.inscripciones.map((ins) => {
        const totalClases = ins.curso.modulos.reduce((acc, m) => acc + m.clases.length, 0);
        return (
          <Link
            key={ins.id}
            href={`/alumno/cursos/${ins.curso.id}`}
            className="bg-white border border-institucional-100 rounded-card p-5 hover:border-acento-500/50 transition-colors"
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <h3 className="font-display text-base text-institucional-950">{ins.curso.nombre}</h3>
              <Badge tono={tonoDeEstado(ins.estado)}>{ins.estado}</Badge>
            </div>
            <p className="text-sm text-institucional-700/60 line-clamp-2 mb-4">{ins.curso.descripcion}</p>
            <div className="flex items-center gap-4 text-xs text-institucional-700/50">
              <span className="flex items-center gap-1">
                <Layers size={13} /> {ins.curso.modulos.length} módulos
              </span>
              <span className="flex items-center gap-1">
                <BookOpen size={13} /> {totalClases} clases
              </span>
            </div>
            {ins.curso.profesor && (
              <p className="text-xs text-institucional-700/40 mt-2">
                Profesor/a: {ins.curso.profesor.usuario.nombre} {ins.curso.profesor.usuario.apellido}
              </p>
            )}
          </Link>
        );
      })}
      {alumno.inscripciones.length === 0 && (
        <p className="text-sm text-institucional-700/50 col-span-full py-16 text-center">
          Todavía no tenés cursos asignados.
        </p>
      )}
    </div>
  );
}
