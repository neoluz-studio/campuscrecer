import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { EstadoUsuario, Prisma } from "@prisma/client";

const schemaEditar = z.object({
  nombre: z.string().min(1).optional(),
  apellido: z.string().min(1).optional(),
  email: z.string().email().optional(),
  telefono: z.string().optional().nullable(),
  estado: z.nativeEnum(EstadoUsuario).optional(),
});

export async function GET(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error } = await autorizar("VER_TODOS_ALUMNOS");
  if (error) return error;

  const alumno = await prisma.alumno.findUnique({
    where: { id: params.id },
    include: {
      usuario: { select: USUARIO_SEGURO },
      inscripciones: { include: { curso: true } },
      carnets: { include: { curso: true }, orderBy: { createdAt: "desc" } },
      certificados: { orderBy: { createdAt: "desc" } },
      pagos: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!alumno) return NextResponse.json({ error: "Alumno no encontrado" }, { status: 404 });
  return NextResponse.json({ alumno });
}

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("EDITAR_ALUMNO");
  if (error) return error;

  const body = await req.json();
  const parsed = schemaEditar.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const alumno = await prisma.alumno.findUnique({ where: { id: params.id }, include: { usuario: { select: USUARIO_SEGURO } } });
  if (!alumno) return NextResponse.json({ error: "Alumno no encontrado" }, { status: 404 });

  const { estado, telefono, ...datosUsuario } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
    if (Object.keys(datosUsuario).length > 0 || estado) {
      await tx.usuario.update({
        where: { id: alumno.usuarioId },
        data: { ...datosUsuario, ...(estado ? { estado } : {}) },
      });
    }
    if (telefono !== undefined) {
      await tx.alumno.update({ where: { id: alumno.id }, data: { telefono } });
    }
    const previo: Record<string, unknown> = { ...alumno.usuario, telefono: alumno.telefono };
    const campos = Object.keys(parsed.data);
    await registrarAuditoria(
      {
        usuarioId: session!.user.id,
        accion: "EDITAR_ALUMNO",
        entidad: "Alumno",
        entidadId: alumno.id,
        antes: Object.fromEntries(campos.map((k) => [k, previo[k] ?? null])),
        despues: parsed.data,
        ip: ipDeHeaders(req.headers),
      },
      tx
    );
    });
  } catch (e) {
    // Email ya usado por otro usuario (restricción única)
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ error: "Ya existe un usuario con ese email" }, { status: 409 });
    }
    throw e;
  }

  return NextResponse.json({ ok: true });
}
