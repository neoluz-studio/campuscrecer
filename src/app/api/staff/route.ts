import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/hash";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { generarUsernameUnico, generarPasswordTemporal } from "@/lib/utils";
import { Role } from "@prisma/client";
import { controlarLimite } from "@/lib/limites";
import { enviarCredenciales } from "@/lib/servicios/credenciales";

const schema = z.object({
  nombre: z.string().min(1),
  apellido: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["ADMIN", "PROFESOR"]),
});

export async function POST(req: Request) {
  // Solo el SUPER_ADMIN puede crear administradores o profesores (ver PERMISOS.CREAR_ADMIN).
  const { error, session } = await autorizar("CREAR_ADMIN");
  if (error) return error;

  const limite = await controlarLimite(`alta-staff:${session!.user.id}`, 20, 60 * 60_000);
  if (limite) return limite;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const { nombre, apellido, email, role } = parsed.data;

  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) return NextResponse.json({ error: "Ya existe un usuario con ese email" }, { status: 409 });

  const username = await generarUsernameUnico(nombre, apellido);
  const passwordTemporal = generarPasswordTemporal();
  const passwordHash = await hashPassword(passwordTemporal);

  const usuario = await prisma.usuario.create({
    data: {
      username,
      email,
      nombre,
      apellido,
      passwordHash,
      role: role as Role,
      debeCambiarPass: true,
      creadoPorId: session!.user.id,
      ...(role === "PROFESOR" ? { profesor: { create: {} } } : {}),
    },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: `CREAR_${role}`,
    entidad: "Usuario",
    entidadId: usuario.id,
    despues: { username, email, role },
    ip: ipDeHeaders(req.headers),
  });

  const emailEnviado = await enviarCredenciales({ usuarioId: usuario.id, nombre, username, passwordTemporal, motivo: "alta" });

  return NextResponse.json({ credenciales: { username, passwordTemporal }, emailEnviado });
}
