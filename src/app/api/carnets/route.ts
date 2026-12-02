import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { autorizar } from "@/lib/api-auth";
import { generarCodigoVerificacion } from "@/lib/utils";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";

const schema = z.object({
  alumnoId: z.string().min(1),
  cursoId: z.string().min(1),
  fechaVencimiento: z.string().datetime().optional(),
});

export async function GET() {
  const { error } = await autorizar("EMITIR_CARNET");
  if (error) return error;

  const carnets = await prisma.carnet.findMany({
    take: 200, // tope: los listados completos se piden paginados desde las pantallas
    include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } }, curso: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ carnets });
}

export async function POST(req: Request) {
  const { error, session } = await autorizar("EMITIR_CARNET");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const [alumno, curso] = await Promise.all([
    prisma.alumno.findUnique({ where: { id: parsed.data.alumnoId }, select: { id: true } }),
    prisma.curso.findUnique({ where: { id: parsed.data.cursoId }, select: { id: true } }),
  ]);
  if (!alumno) return NextResponse.json({ error: "Alumno no encontrado" }, { status: 404 });
  if (!curso) return NextResponse.json({ error: "Curso no encontrado" }, { status: 404 });

  let codigo = generarCodigoVerificacion("CARN");
  // Colisión extremadamente improbable, pero se verifica igual.
  while (await prisma.carnet.findUnique({ where: { codigo } })) {
    codigo = generarCodigoVerificacion("CARN");
  }

  const carnet = await prisma.carnet.create({
    data: {
      codigo,
      alumnoId: parsed.data.alumnoId,
      cursoId: parsed.data.cursoId,
      fechaVencimiento: parsed.data.fechaVencimiento ? new Date(parsed.data.fechaVencimiento) : null,
    },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "EMITIR_CARNET",
    entidad: "Carnet",
    entidadId: carnet.id,
    despues: { codigo: carnet.codigo, alumnoId: carnet.alumnoId, cursoId: carnet.cursoId },
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ carnet });
}
