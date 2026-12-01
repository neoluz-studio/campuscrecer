import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { generarPlanCuotas } from "@/lib/servicios/cuotas";

const schema = z.object({
  alumnoId: z.string().min(1),
  inscripcionId: z.string().min(1).optional(),
  concepto: z.string().trim().min(1),
  montoTotal: z.number().positive(),
  cantidad: z.number().int().min(1).max(24),
  primerVencimiento: z.string().datetime(),
});

export async function POST(req: Request) {
  const { error, session } = await autorizar("GESTIONAR_PAGOS");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const d = parsed.data;

  const alumno = await prisma.alumno.findUnique({ where: { id: d.alumnoId }, select: { id: true } });
  if (!alumno) return NextResponse.json({ error: "Alumno no encontrado" }, { status: 404 });

  if (d.inscripcionId) {
    const insc = await prisma.inscripcion.findFirst({ where: { id: d.inscripcionId, alumnoId: d.alumnoId }, select: { id: true } });
    if (!insc) return NextResponse.json({ error: "La inscripción no pertenece a ese alumno" }, { status: 400 });
  }

  const plan = await prisma.$transaction(async (tx) => {
    const creado = await generarPlanCuotas(tx, { ...d, primerVencimiento: new Date(d.primerVencimiento) });
    await registrarAuditoria(
      {
        usuarioId: session!.user.id,
        accion: "CREAR_PLAN_CUOTAS",
        entidad: "Pago",
        entidadId: creado.planId,
        despues: { alumnoId: d.alumnoId, concepto: d.concepto, montoTotal: d.montoTotal, cuotas: d.cantidad },
        ip: ipDeHeaders(req.headers),
      },
      tx
    );
    return creado;
  });

  return NextResponse.json(plan);
}
