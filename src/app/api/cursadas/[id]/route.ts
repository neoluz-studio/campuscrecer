import { NextResponse } from "next/server";
import { z } from "zod";
import { EstadoCursada } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";

const schema = z.object({
  profesorId: z.string().min(1).nullable().optional(),
  fechaTeoria: z.string().datetime().nullable().optional(),
  fechaPractica: z.string().datetime().nullable().optional(),
  cupo: z.number().int().min(1).max(500).nullable().optional(),
  estado: z.nativeEnum(EstadoCursada).optional(),
  notas: z.string().trim().max(300).nullable().optional(),
});

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("GESTIONAR_CURSADAS");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const d = parsed.data;

  const antes = await prisma.cursada.findUnique({ where: { id: params.id } });
  if (!antes) return NextResponse.json({ error: "Cursada no encontrada" }, { status: 404 });

  // Valida con los valores que quedarían (los campos no enviados conservan su valor actual)
  const teoriaFinal = d.fechaTeoria !== undefined ? (d.fechaTeoria ? new Date(d.fechaTeoria) : null) : antes.fechaTeoria;
  const practicaFinal = d.fechaPractica !== undefined ? (d.fechaPractica ? new Date(d.fechaPractica) : null) : antes.fechaPractica;
  if (teoriaFinal && practicaFinal && practicaFinal < teoriaFinal) {
    return NextResponse.json({ error: "La práctica no puede ser anterior a la teoría" }, { status: 400 });
  }
  if (d.profesorId) {
    const profesor = await prisma.profesor.findUnique({ where: { id: d.profesorId }, select: { id: true } });
    if (!profesor) return NextResponse.json({ error: "Profesor no encontrado" }, { status: 404 });
  }

  const cursada = await prisma.cursada.update({
    where: { id: params.id },
    data: {
      ...(d.profesorId !== undefined ? { profesorId: d.profesorId } : {}),
      ...(d.fechaTeoria !== undefined ? { fechaTeoria: d.fechaTeoria ? new Date(d.fechaTeoria) : null } : {}),
      ...(d.fechaPractica !== undefined ? { fechaPractica: d.fechaPractica ? new Date(d.fechaPractica) : null } : {}),
      ...(d.cupo !== undefined ? { cupo: d.cupo } : {}),
      ...(d.estado !== undefined ? { estado: d.estado } : {}),
      ...(d.notas !== undefined ? { notas: d.notas } : {}),
    },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "EDITAR_CURSADA",
    entidad: "Cursada",
    entidadId: cursada.id,
    antes: { profesorId: antes.profesorId, estado: antes.estado, fechaTeoria: antes.fechaTeoria, fechaPractica: antes.fechaPractica },
    despues: d,
    ip: ipDeHeaders(req.headers),
  });
  return NextResponse.json({ cursada });
}
