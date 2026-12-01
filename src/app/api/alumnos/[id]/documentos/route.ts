import { NextResponse } from "next/server";
import { z } from "zod";
import { EstadoDocumento, TipoDocumento, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { urlHttp } from "@/lib/validacion";
import { ETIQUETA_DOCUMENTO } from "@/lib/servicios/documentos";
import { notificar } from "@/lib/servicios/notificaciones";

const schema = z.object({
  tipo: z.nativeEnum(TipoDocumento),
  estado: z.nativeEnum(EstadoDocumento),
  url: urlHttp.optional(),
  observacion: z.string().trim().max(300).optional(),
});

export async function GET(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error } = await autorizar("GESTIONAR_DOCUMENTACION");
  if (error) return error;

  const documentos = await prisma.documentoAlumno.findMany({ where: { alumnoId: params.id }, orderBy: { tipo: "asc" } });
  return NextResponse.json({ documentos });
}

/** Registra la presentación, aprobación o rechazo de un documento del legajo. */
export async function PUT(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("GESTIONAR_DOCUMENTACION");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const d = parsed.data;

  const alumno = await prisma.alumno.findUnique({ where: { id: params.id }, select: { id: true, usuarioId: true, usuario: { select: { nombre: true } } } });
  if (!alumno) return NextResponse.json({ error: "Alumno no encontrado" }, { status: 404 });

  if (d.estado === EstadoDocumento.RECHAZADO && !d.observacion) {
    return NextResponse.json({ error: "Indicá el motivo del rechazo" }, { status: 400 });
  }

  const antes = await prisma.documentoAlumno.findUnique({ where: { alumnoId_tipo: { alumnoId: alumno.id, tipo: d.tipo } } });
  const documento = await prisma.documentoAlumno.upsert({
    where: { alumnoId_tipo: { alumnoId: alumno.id, tipo: d.tipo } },
    create: { alumnoId: alumno.id, tipo: d.tipo, estado: d.estado, url: d.url, observacion: d.observacion, revisadoPorId: session!.user.id, revisadoAt: new Date() },
    update: { estado: d.estado, url: d.url ?? antes?.url, observacion: d.observacion ?? null, revisadoPorId: session!.user.id, revisadoAt: new Date() },
  });

  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "ACTUALIZAR_DOCUMENTO",
    entidad: "DocumentoAlumno",
    entidadId: documento.id,
    antes: antes ? { estado: antes.estado } : undefined,
    despues: { tipo: d.tipo, estado: d.estado },
    ip: ipDeHeaders(req.headers),
  });

  if (d.estado === EstadoDocumento.RECHAZADO) {
    await notificar({
      usuarioId: alumno.usuarioId,
      tipo: TipoNotificacion.DOCUMENTACION_PENDIENTE,
      asunto: `Tenés que volver a presentar: ${ETIQUETA_DOCUMENTO[d.tipo]}`,
      cuerpo: `Hola ${alumno.usuario.nombre},\n\nRevisamos tu documento "${ETIQUETA_DOCUMENTO[d.tipo]}" y no pudimos aprobarlo.\nMotivo: ${d.observacion}\n\nPor favor presentalo de nuevo en administración.`,
      metadata: { documentoId: documento.id },
    });
  }

  return NextResponse.json({ documento });
}
