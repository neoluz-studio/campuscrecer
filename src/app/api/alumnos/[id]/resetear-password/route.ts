import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/hash";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { generarPasswordTemporal } from "@/lib/utils";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { enviarCredenciales } from "@/lib/servicios/credenciales";
import { controlarLimite } from "@/lib/limites";

export async function POST(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("RESETEAR_PASSWORD");
  if (error) return error;

  // Un administrador no debería resetear más de 20 claves por hora: acota el daño de una cuenta comprometida
  const limite = await controlarLimite(`resetear-password:${session!.user.id}`, 20, 60 * 60_000);
  if (limite) return limite;

  const alumno = await prisma.alumno.findUnique({
    where: { id: params.id },
    include: { usuario: { select: { nombre: true, username: true } } },
  });
  if (!alumno) return NextResponse.json({ error: "Alumno no encontrado" }, { status: 404 });

  const passwordTemporal = generarPasswordTemporal();
  const passwordHash = await hashPassword(passwordTemporal);

  await prisma.usuario.update({
    where: { id: alumno.usuarioId },
    data: { passwordHash, debeCambiarPass: true, intentosFallidos: 0, bloqueadoHasta: null, sesionesValidasDesde: new Date() },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "RESETEAR_PASSWORD",
    entidad: "Alumno",
    entidadId: alumno.id,
    ip: ipDeHeaders(req.headers),
  });

  const emailEnviado = await enviarCredenciales({
    usuarioId: alumno.usuarioId,
    nombre: alumno.usuario.nombre,
    username: alumno.usuario.username,
    passwordTemporal,
    motivo: "reseteo",
  });

  return NextResponse.json({ passwordTemporal, emailEnviado });
}
