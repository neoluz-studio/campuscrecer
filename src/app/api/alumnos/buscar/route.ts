import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { controlarLimite } from "@/lib/limites";
import { filtroAlumnos } from "@/lib/busqueda-alumnos";
import { enmascararDni } from "@/lib/utils";

/** Buscador con autocompletado: devuelve pocos resultados y solo los datos necesarios para elegir. */
export async function GET(req: Request) {
  const { error, session } = await autorizar("BUSCAR_ALUMNOS");
  if (error) return error;

  const limite = await controlarLimite(`buscar-alumnos:${session!.user.id}`, 120, 60_000);
  if (limite) return limite;

  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ alumnos: [] });

  const alumnos = await prisma.alumno.findMany({
    where: filtroAlumnos(q),
    select: {
      id: true,
      dni: true,
      localidad: true,
      usuario: { select: { nombre: true, apellido: true } },
      inscripciones: { select: { curso: { select: { id: true, nombre: true } } }, distinct: ["cursoId"], take: 30 },
    },
    orderBy: [{ usuario: { apellido: "asc" } }, { usuario: { nombre: "asc" } }],
    take: 10,
  });

  return NextResponse.json({
    alumnos: alumnos.map((a) => ({
      id: a.id,
      nombre: `${a.usuario.nombre} ${a.usuario.apellido}`,
      dni: enmascararDni(a.dni),
      localidad: a.localidad,
      cursos: a.inscripciones.map((i) => i.curso),
    })),
  });
}
