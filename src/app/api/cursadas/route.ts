import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";

const fecha = z.string().datetime().optional().nullable();

const schemaCursada = z.object({
  cursoId: z.string().min(1),
  sedeId: z.string().min(1),
  profesorId: z.string().min(1).optional().nullable(),
  fechaTeoria: fecha,
  fechaPractica: fecha,
  cupo: z.number().int().min(1).max(500).optional().nullable(),
  notas: z.string().trim().max(300).optional().nullable(),
});

export async function GET() {
  const { error } = await autorizar("GESTIONAR_CURSADAS");
  if (error) return error;

  const cursadas = await prisma.cursada.findMany({
    include: {
      curso: { select: { nombre: true } },
      sede: { select: { nombre: true, localidad: true } },
      profesor: { select: { usuario: { select: { nombre: true, apellido: true } } } },
      _count: { select: { inscripciones: true } },
    },
    orderBy: { fechaPractica: "desc" },
    take: 200,
  });
  return NextResponse.json({ cursadas });
}

export async function POST(req: Request) {
  const { error, session } = await autorizar("GESTIONAR_CURSADAS");
  if (error) return error;

  const parsed = schemaCursada.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const d = parsed.data;

  if (d.fechaTeoria && d.fechaPractica && new Date(d.fechaPractica) < new Date(d.fechaTeoria)) {
    return NextResponse.json({ error: "La práctica no puede ser anterior a la teoría" }, { status: 400 });
  }

  const [curso, sede] = await Promise.all([
    prisma.curso.findUnique({ where: { id: d.cursoId }, select: { id: true } }),
    prisma.sede.findUnique({ where: { id: d.sedeId }, select: { id: true } }),
  ]);
  if (!curso) return NextResponse.json({ error: "Curso no encontrado" }, { status: 404 });
  if (!sede) return NextResponse.json({ error: "Sede no encontrada" }, { status: 404 });
  if (d.profesorId) {
    const profesor = await prisma.profesor.findUnique({ where: { id: d.profesorId }, select: { id: true } });
    if (!profesor) return NextResponse.json({ error: "Profesor no encontrado" }, { status: 404 });
  }

  const cursada = await prisma.cursada.create({
    data: {
      cursoId: d.cursoId,
      sedeId: d.sedeId,
      profesorId: d.profesorId || null,
      fechaTeoria: d.fechaTeoria ? new Date(d.fechaTeoria) : null,
      fechaPractica: d.fechaPractica ? new Date(d.fechaPractica) : null,
      cupo: d.cupo ?? null,
      notas: d.notas || null,
    },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "CREAR_CURSADA",
    entidad: "Cursada",
    entidadId: cursada.id,
    despues: d,
    ip: ipDeHeaders(req.headers),
  });
  return NextResponse.json({ cursada });
}
