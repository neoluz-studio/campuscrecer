import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { autorizar } from "@/lib/api-auth";
import { EstadoPago } from "@prisma/client";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";

const schema = z.object({
  alumnoId: z.string().min(1),
  concepto: z.string().min(1),
  monto: z.number().positive(),
  estado: z.nativeEnum(EstadoPago).optional().default(EstadoPago.PENDIENTE),
  fechaVencimiento: z.string().datetime().optional(),
});

export async function GET() {
  const { error } = await autorizar("GESTIONAR_PAGOS");
  if (error) return error;

  const pagos = await prisma.pago.findMany({
    take: 200, // tope: los listados completos se piden paginados desde las pantallas
    include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ pagos });
}

export async function POST(req: Request) {
  const { error, session } = await autorizar("GESTIONAR_PAGOS");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const pago = await prisma.pago.create({
    data: {
      ...parsed.data,
      fechaVencimiento: parsed.data.fechaVencimiento ? new Date(parsed.data.fechaVencimiento) : null,
      fechaPago: parsed.data.estado === EstadoPago.COMPLETO ? new Date() : null,
    },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "REGISTRAR_PAGO",
    entidad: "Pago",
    entidadId: pago.id,
    despues: { alumnoId: pago.alumnoId, concepto: pago.concepto, monto: pago.monto.toString(), estado: pago.estado },
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ pago });
}
