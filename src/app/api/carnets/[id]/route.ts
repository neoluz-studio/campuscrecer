import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { EstadoCarnet } from "@prisma/client";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";

const schema = z.object({ estado: z.nativeEnum(EstadoCarnet) });

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("EMITIR_CARNET");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const previo = await prisma.carnet.findUnique({ where: { id: params.id }, select: { estado: true } });
  if (!previo) return NextResponse.json({ error: "Carnet no encontrado" }, { status: 404 });

  const carnet = await prisma.carnet.update({ where: { id: params.id }, data: { estado: parsed.data.estado } });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "CAMBIAR_ESTADO_CARNET",
    entidad: "Carnet",
    entidadId: carnet.id,
    antes: { estado: previo.estado },
    despues: { estado: carnet.estado },
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ carnet });
}
