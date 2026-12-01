import { NextResponse } from "next/server";
import { compararPassword, hashPassword } from "@/lib/hash";
import { z } from "zod";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { controlarLimite } from "@/lib/limites";
import { validarPasswordNueva } from "@/lib/password";

const schema = z.object({
  passwordActual: z.string().min(1).max(200),
  passwordNueva: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  const session = await sesionActiva();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  // 5 intentos cada 15 minutos: frena el adivinar la contraseña actual con una sesión ajena abierta
  const limite = await controlarLimite(`cambiar-password:${session.user.id}`, 5, 15 * 60_000);
  if (limite) return limite;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });

  const usuario = await prisma.usuario.findUnique({
    where: { id: session.user.id },
    select: { id: true, username: true, email: true, nombre: true, apellido: true, passwordHash: true },
  });
  if (!usuario) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

  const actualValida = await compararPassword(parsed.data.passwordActual, usuario.passwordHash);
  if (!actualValida) return NextResponse.json({ error: "La contraseña actual es incorrecta" }, { status: 400 });

  const alumno = await prisma.alumno.findUnique({ where: { usuarioId: usuario.id }, select: { dni: true } });
  const motivo = validarPasswordNueva(parsed.data.passwordNueva, {
    username: usuario.username,
    email: usuario.email,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    dni: alumno?.dni,
    actual: parsed.data.passwordActual,
  });
  if (motivo) return NextResponse.json({ error: motivo }, { status: 400 });

  const nuevoHash = await hashPassword(parsed.data.passwordNueva);
  await prisma.usuario.update({
    where: { id: usuario.id },
    data: { passwordHash: nuevoHash, debeCambiarPass: false, intentosFallidos: 0, bloqueadoHasta: null, sesionesValidasDesde: new Date() },
  });

  await registrarAuditoria({ usuarioId: usuario.id, accion: "CAMBIO_PASSWORD", entidad: "Usuario", entidadId: usuario.id, ip: ipDeHeaders(req.headers) });

  // Todas las sesiones anteriores (incluida esta) quedan cerradas: hay que ingresar con la clave nueva
  return NextResponse.json({ ok: true, cerrarSesion: true });
}
