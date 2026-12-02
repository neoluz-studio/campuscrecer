import { NextResponse } from "next/server";
import { z } from "zod";
import { EstadoInscripcion, EstadoNotificacion, EstadoUsuario, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { notificar } from "@/lib/servicios/notificaciones";
import { enParalelo } from "@/lib/paralelo";

export async function GET(req: Request) {
  const { error } = await autorizar("VER_NOTIFICACIONES");
  if (error) return error;

  const sp = new URL(req.url).searchParams;
  const estado = sp.get("estado");
  const tipo = sp.get("tipo");
  const limite = Math.min(Number(sp.get("limite")) || 100, 500);

  const notificaciones = await prisma.notificacion.findMany({
    where: {
      ...(estado && estado in EstadoNotificacion ? { estado: estado as EstadoNotificacion } : {}),
      ...(tipo && tipo in TipoNotificacion ? { tipo: tipo as TipoNotificacion } : {}),
    },
    include: { usuario: { select: { nombre: true, apellido: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: limite,
  });
  return NextResponse.json({ notificaciones });
}

// Aviso manual: a un alumno, o a todos los alumnos activos de un curso.
const schemaAviso = z
  .object({
    alumnoId: z.string().min(1).optional(),
    cursoId: z.string().min(1).optional(),
    asunto: z.string().trim().min(3).max(120),
    cuerpo: z.string().trim().min(3).max(2000),
  })
  .refine((v) => Boolean(v.alumnoId) !== Boolean(v.cursoId), { message: "Indicá un alumno o un curso (solo uno)" });

const MAX_DESTINATARIOS = 300;

export async function POST(req: Request) {
  const { error, session } = await autorizar("ENVIAR_AVISOS");
  if (error) return error;

  const parsed = schemaAviso.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const d = parsed.data;

  const alumnos = d.alumnoId
    ? await prisma.alumno.findMany({ where: { id: d.alumnoId }, select: { usuarioId: true, usuario: { select: { nombre: true } } }, take: 1 })
    : await prisma.alumno.findMany({
        where: {
          usuario: { estado: EstadoUsuario.ACTIVO },
          inscripciones: { some: { cursoId: d.cursoId, estado: EstadoInscripcion.ACTIVA } },
        },
        select: { usuarioId: true, usuario: { select: { nombre: true } } },
        take: MAX_DESTINATARIOS + 1,
      });

  if (alumnos.length === 0) return NextResponse.json({ error: "No hay destinatarios" }, { status: 404 });
  if (alumnos.length > MAX_DESTINATARIOS) {
    return NextResponse.json({ error: `El aviso supera los ${MAX_DESTINATARIOS} destinatarios. Dividilo en grupos.` }, { status: 400 });
  }

  let enviados = 0;
  await enParalelo(alumnos, async (a) => {
    const r = await notificar({
      usuarioId: a.usuarioId,
      tipo: TipoNotificacion.AVISO_GENERAL,
      asunto: d.asunto,
      cuerpo: d.cuerpo,
      whatsapp: { plantilla: "crecer_aviso", valores: { nombre: a.usuario.nombre, mensaje: `${d.asunto}. ${d.cuerpo}` } },
    });
    if (r.estado === "creada" && r.enviada) enviados++;
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "ENVIAR_AVISO",
    entidad: d.alumnoId ? "Alumno" : "Curso",
    entidadId: (d.alumnoId ?? d.cursoId) as string,
    despues: { asunto: d.asunto, destinatarios: alumnos.length },
    ip: ipDeHeaders(req.headers),
  });

  return NextResponse.json({ destinatarios: alumnos.length, enviadosPorEmail: enviados });
}
