import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { EstadoPago } from "@prisma/client";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";

const schema = z.object({ estado: z.nativeEnum(EstadoPago), metodoPago: z.string().optional() });

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("GESTIONAR_PAGOS");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const previo = await prisma.pago.findUnique({ where: { id: params.id }, select: { estado: true, metodoPago: true } });
  if (!previo) return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });

  const pago = await prisma.pago.update({
    where: { id: params.id },
    data: {
      estado: parsed.data.estado,
      metodoPago: parsed.data.metodoPago,
      fechaPago: parsed.data.estado === EstadoPago.COMPLETO ? new Date() : undefined,
    },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "ACTUALIZAR_PAGO",
    entidad: "Pago",
    entidadId: pago.id,
    antes: previo,
    despues: { estado: pago.estado, metodoPago: pago.metodoPago },
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ pago });
}
