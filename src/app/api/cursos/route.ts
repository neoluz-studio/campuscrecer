import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { autorizar } from "@/lib/api-auth";
import { generarSlugUnico } from "@/lib/utils";
import { EstadoCurso } from "@prisma/client";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";

const schemaCrear = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio"),
  descripcion: z.string().min(1, "La descripción es obligatoria"),
  imagenUrl: z.string().url().optional().or(z.literal("")),
  duracionHoras: z.number().int().positive().optional(),
  precio: z.number().nonnegative().optional(),
  profesorId: z.string().optional().nullable(),
  estado: z.nativeEnum(EstadoCurso).optional().default(EstadoCurso.BORRADOR),
});

export async function GET() {
  const { error } = await autorizar("EDITAR_CURSO");
  if (error) return error;

  const cursos = await prisma.curso.findMany({
    include: {
      profesor: { include: { usuario: { select: USUARIO_SEGURO } } },
      _count: { select: { inscripciones: true, modulos: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ cursos });
}

export async function POST(req: Request) {
  const { error, session } = await autorizar("CREAR_CURSO");
  if (error) return error;

  const body = await req.json();
  const parsed = schemaCrear.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const profesorId = parsed.data.profesorId || null;
  if (profesorId) {
    const existe = await prisma.profesor.findUnique({ where: { id: profesorId }, select: { id: true } });
    if (!existe) return NextResponse.json({ error: "Profesor no encontrado" }, { status: 404 });
  }

  const slug = await generarSlugUnico(parsed.data.nombre);

  const curso = await prisma.curso.create({
    data: {
      ...parsed.data,
      profesorId,
      imagenUrl: parsed.data.imagenUrl || null,
      slug,
    },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "CREAR_CURSO",
    entidad: "Curso",
    entidadId: curso.id,
    despues: { nombre: curso.nombre, estado: curso.estado, profesorId: curso.profesorId },
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ curso });
}
