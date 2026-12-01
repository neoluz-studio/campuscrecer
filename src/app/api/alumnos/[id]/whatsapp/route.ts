import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { normalizarTelefonoAR } from "@/lib/whatsapp/telefono";

const schema = z.object({
  telefono: z.string().trim().max(40).nullable().optional(),
  consentimiento: z.boolean().optional(),
});

/** Teléfono del alumno y consentimiento para recibir avisos por WhatsApp. */
export async function PUT(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("ENVIAR_WHATSAPP");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  const d = parsed.data;

  const alumno = await prisma.alumno.findUnique({ where: { id: params.id }, select: { id: true, telefono: true, telefonoWa: true, whatsappConsentimiento: true } });
  if (!alumno) return NextResponse.json({ error: "Alumno no encontrado" }, { status: 404 });

  let telefono = alumno.telefono;
  let telefonoWa = alumno.telefonoWa;
  if (d.telefono !== undefined) {
    if (!d.telefono) {
      telefono = null;
      telefonoWa = null;
    } else {
      const n = normalizarTelefonoAR(d.telefono);
      if (!n) return NextResponse.json({ error: "El teléfono no parece válido. Ejemplo: 11 2345-6789" }, { status: 400 });
      telefono = d.telefono;
      telefonoWa = n;
    }
  }

  const consentimiento = d.consentimiento ?? alumno.whatsappConsentimiento;
  if (consentimiento && !telefonoWa) {
    return NextResponse.json({ error: "Cargá un teléfono válido antes de registrar el consentimiento" }, { status: 400 });
  }

  await prisma.alumno.update({
    where: { id: alumno.id },
    data: {
      telefono,
      telefonoWa,
      whatsappConsentimiento: consentimiento,
      ...(d.consentimiento !== undefined && d.consentimiento !== alumno.whatsappConsentimiento
        ? { whatsappConsentimientoAt: consentimiento ? new Date() : null }
        : {}),
    },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "ACTUALIZAR_WHATSAPP_ALUMNO",
    entidad: "Alumno",
    entidadId: alumno.id,
    antes: { consentimiento: alumno.whatsappConsentimiento, tieneTelefono: Boolean(alumno.telefonoWa) },
    despues: { consentimiento, tieneTelefono: Boolean(telefonoWa) },
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ ok: true, telefonoWa, consentimiento });
}
