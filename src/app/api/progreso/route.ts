import { NextResponse } from "next/server";
import { z } from "zod";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  claseId: z.string().min(1),
  completado: z.boolean(),
});

export async function POST(req: Request) {
  const session = await sesionActiva();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const alumno = await prisma.alumno.findUnique({ where: { usuarioId: session.user.id } });
  if (!alumno) return NextResponse.json({ error: "Perfil de alumno no encontrado" }, { status: 404 });

  // Verifica que la clase pertenezca a un curso en el que el alumno está inscripto.
  const clase = await prisma.clase.findUnique({
    where: { id: parsed.data.claseId },
    include: { modulo: { include: { curso: { include: { inscripciones: true } } } } },
  });
  if (!clase) return NextResponse.json({ error: "Clase no encontrada" }, { status: 404 });

  const inscripto = clase.modulo.curso.inscripciones.some((i) => i.alumnoId === alumno.id);
  if (!inscripto) return NextResponse.json({ error: "No estás inscripto en este curso" }, { status: 403 });

  const progreso = await prisma.progresoClase.upsert({
    where: { alumnoId_claseId: { alumnoId: alumno.id, claseId: parsed.data.claseId } },
    update: { completado: parsed.data.completado, fechaFin: parsed.data.completado ? new Date() : null },
    create: {
      alumnoId: alumno.id,
      claseId: parsed.data.claseId,
      completado: parsed.data.completado,
      fechaFin: parsed.data.completado ? new Date() : null,
    },
  });

  return NextResponse.json({ progreso });
}
