import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { NuevoCursoForm } from "./NuevoCursoForm";

export default async function NuevoCursoPage() {
  const profesores = await prisma.profesor.findMany({
    include: { usuario: { select: USUARIO_SEGURO } },
    orderBy: { usuario: { nombre: "asc" } },
  });

  return (
    <div className="max-w-xl">
      <h2 className="font-display text-xl text-institucional-950 mb-1">Nuevo curso</h2>
      <p className="text-sm text-institucional-700/70 mb-6">
        Podés dejarlo en borrador y publicarlo cuando esté listo con sus módulos y clases.
      </p>
      <NuevoCursoForm
        profesores={profesores.map((p) => ({ id: p.id, nombre: `${p.usuario.nombre} ${p.usuario.apellido}` }))}
      />
    </div>
  );
}
