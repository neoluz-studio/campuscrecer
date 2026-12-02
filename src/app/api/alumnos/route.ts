import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/hash";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { autorizar } from "@/lib/api-auth";
import { generarUsernameUnico, generarPasswordTemporal } from "@/lib/utils";
import { EstadoUsuario, Role } from "@prisma/client";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { crearLegajoInicial } from "@/lib/servicios/documentos";
import { enviarCredenciales } from "@/lib/servicios/credenciales";
import { controlarLimite } from "@/lib/limites";
import { normalizarTelefonoAR } from "@/lib/whatsapp/telefono";

const schemaCrear = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio"),
  apellido: z.string().min(1, "El apellido es obligatorio"),
  email: z.string().email("Email inválido"),
  dni: z.string().min(6, "DNI inválido").max(15),
  telefono: z.string().optional(),
  whatsappConsentimiento: z.boolean().optional(),
  localidad: z.string().trim().min(2, "La localidad es obligatoria").max(80),
  provincia: z.string().trim().min(2, "La provincia es obligatoria").max(80),
  cursoIds: z.array(z.string()).optional().default([]),
});

export async function GET(req: Request) {
  const { error } = await autorizar("VER_TODOS_ALUMNOS");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const estado = searchParams.get("estado");
  if (estado && !Object.values(EstadoUsuario).includes(estado as EstadoUsuario)) {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }

  const alumnos = await prisma.alumno.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { dni: { contains: q } },
              { usuario: { nombre: { contains: q, mode: "insensitive" } } },
              { usuario: { apellido: { contains: q, mode: "insensitive" } } },
              { usuario: { email: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
      ...(estado ? { usuario: { estado: estado as EstadoUsuario } } : {}),
    },
    include: {
      usuario: { select: USUARIO_SEGURO },
      inscripciones: { include: { curso: true } },
      pagos: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ alumnos });
}

export async function POST(req: Request) {
  const { error, session } = await autorizar("CREAR_ALUMNO");
  if (error) return error;

  const limite = await controlarLimite(`alta-alumno:${session!.user.id}`, 200, 60 * 60_000);
  if (limite) return limite;

  const body = await req.json();
  const parsed = schemaCrear.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const { nombre, apellido, email, dni, telefono, localidad, provincia, cursoIds, whatsappConsentimiento } = parsed.data;

  // Teléfono normalizado para WhatsApp. Si se carga y no es válido, se avisa en el momento.
  const telefonoWa = telefono ? normalizarTelefonoAR(telefono) : null;
  if (telefono && !telefonoWa) {
    return NextResponse.json({ error: "El teléfono no parece válido. Ejemplo: 11 2345-6789" }, { status: 400 });
  }
  if (whatsappConsentimiento && !telefonoWa) {
    return NextResponse.json({ error: "Para registrar el consentimiento de WhatsApp cargá un teléfono válido" }, { status: 400 });
  }

  const [emailExistente, dniExistente] = await Promise.all([
    prisma.usuario.findUnique({ where: { email } }),
    prisma.alumno.findUnique({ where: { dni } }),
  ]);
  if (emailExistente) return NextResponse.json({ error: "Ya existe un usuario con ese email" }, { status: 409 });
  if (dniExistente) return NextResponse.json({ error: "Ya existe un alumno con ese DNI" }, { status: 409 });

  const username = await generarUsernameUnico(nombre, apellido);
  const passwordTemporal = generarPasswordTemporal();
  const passwordHash = await hashPassword(passwordTemporal);

  const alumno = await prisma.$transaction(async (tx) => {
    const usuario = await tx.usuario.create({
      data: {
        username,
        email,
        nombre,
        apellido,
        passwordHash,
        role: Role.ALUMNO,
        debeCambiarPass: true,
      },
    });

    const nuevoAlumno = await tx.alumno.create({
      data: {
        usuarioId: usuario.id,
        dni,
        telefono,
        telefonoWa,
        whatsappConsentimiento: Boolean(whatsappConsentimiento),
        whatsappConsentimientoAt: whatsappConsentimiento ? new Date() : null,
        localidad,
        provincia,
      },
    });

    await crearLegajoInicial(tx, nuevoAlumno.id);

    if (cursoIds.length > 0) {
      await tx.inscripcion.createMany({
        data: cursoIds.map((cursoId) => ({ alumnoId: nuevoAlumno.id, cursoId })),
      });
    }

    await registrarAuditoria(
      {
        usuarioId: session!.user.id,
        accion: "CREAR_ALUMNO",
        entidad: "Alumno",
        entidadId: nuevoAlumno.id,
        despues: { username, email, dni, cursoIds },
        ip: ipDeHeaders(req.headers),
      },
      tx
    );

    return nuevoAlumno;
  });

  // Se devuelve la contraseña temporal UNA sola vez, para que el admin se la
  // entregue al alumno. Nunca se vuelve a exponer en texto plano.
  const emailEnviado = await enviarCredenciales({
    usuarioId: alumno.usuarioId,
    nombre,
    username,
    passwordTemporal,
    motivo: "alta",
  });

  return NextResponse.json({
    alumno: { id: alumno.id, username, email, nombre, apellido },
    credenciales: { username, passwordTemporal },
    emailEnviado,
  });
}
