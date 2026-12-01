import { prisma } from "@/lib/prisma";
import { NuevoAlumnoForm } from "./NuevoAlumnoForm";

export default async function NuevoAlumnoPage() {
  const cursos = await prisma.curso.findMany({
    where: { estado: "PUBLICADO" },
    select: { id: true, nombre: true },
    orderBy: { nombre: "asc" },
  });

  return (
    <div className="max-w-xl">
      <h2 className="font-display text-xl text-institucional-950 mb-1">Nuevo alumno</h2>
      <p className="text-sm text-institucional-700/70 mb-6">
        El sistema genera automáticamente el usuario y una contraseña temporal.
      </p>
      <NuevoAlumnoForm cursos={cursos} />
    </div>
  );
}
