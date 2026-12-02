import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { autorizar, autorizarSobreCurso } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { EstadoCurso } from "@prisma/client";

const schemaEditar = z.object({
  nombre: z.string().min(1).optional(),
  descripcion: z.string().min(1).optional(),
  imagenUrl: z.string().url().optional().or(z.literal("")).nullable(),
  duracionHoras: z.number().int().positive().optional().nullable(),
  precio: z.number().nonnegative().optional().nullable(),
  profesorId: z.string().optional().nullable(),
  estado: z.nativeEnum(EstadoCurso).optional(),
});

export async function GET(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  // Admin: cualquier curso. Profesor: solo los suyos. Alumno: sin acceso por API.
  const { error } = await autorizarSobreCurso("ESTRUCTURAR_CURSO", params.id);
  if (error) return error;

  const curso = await prisma.curso.findUnique({
    where: { id: params.id },
    include: {
      profesor: { include: { usuario: { select: USUARIO_SEGURO } } },
      modulos: {
        orderBy: { orden: "asc" },
        include: { clases: { orderBy: { orden: "asc" }, include: { materiales: true } } },
      },
      inscripciones: { include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } } } },
    },
  });

  if (!curso) return NextResponse.json({ error: "Curso no encontrado" }, { status: 404 });
  return NextResponse.json({ curso });
}

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("EDITAR_CURSO");
  if (error) return error;

  const body = await req.json();
  const parsed = schemaEditar.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const previo = await prisma.curso.findUnique({ where: { id: params.id } });
  if (!previo) return NextResponse.json({ error: "Curso no encontrado" }, { status: 404 });

  if (parsed.data.profesorId) {
    const existe = await prisma.profesor.findUnique({ where: { id: parsed.data.profesorId }, select: { id: true } });
    if (!existe) return NextResponse.json({ error: "Profesor no encontrado" }, { status: 404 });
  }

  const curso = await prisma.curso.update({
    where: { id: params.id },
    data: {
      ...parsed.data,
      imagenUrl: parsed.data.imagenUrl || null,
      ...(parsed.data.profesorId !== undefined ? { profesorId: parsed.data.profesorId || null } : {}),
    },
  });

  // Solo se registran los campos que realmente cambiaron.
  const cambios = Object.keys(parsed.data).filter(
    (k) => String((previo as Record<string, unknown>)[k] ?? "") !== String((curso as Record<string, unknown>)[k] ?? "")
  );
  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "EDITAR_CURSO",
    entidad: "Curso",
    entidadId: curso.id,
    antes: Object.fromEntries(cambios.map((k) => [k, String((previo as Record<string, unknown>)[k] ?? "")])),
    despues: Object.fromEntries(cambios.map((k) => [k, String((curso as Record<string, unknown>)[k] ?? "")])),
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ curso });
}

export async function DELETE(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("ELIMINAR_CURSO");
  if (error) return error;

  const previo = await prisma.curso.findUnique({
    where: { id: params.id },
    select: { nombre: true, estado: true, _count: { select: { inscripciones: true, carnets: true } } },
  });
  if (!previo) return NextResponse.json({ error: "Curso no encontrado" }, { status: 404 });

  // Borrar el curso eliminaría en cascada inscripciones y carnets emitidos (registros legales y QR de verificación).
  if (previo._count.inscripciones > 0 || previo._count.carnets > 0) {
    return NextResponse.json(
      { error: "El curso tiene alumnos o carnets emitidos. Pasalo a ARCHIVADO en lugar de borrarlo." },
      { status: 409 }
    );
  }

  await prisma.curso.delete({ where: { id: params.id } });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "ELIMINAR_CURSO",
    entidad: "Curso",
    entidadId: params.id,
    antes: previo,
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ ok: true });
}
