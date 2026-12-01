import { TipoNotificacion, type Certificado } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONFIG } from "@/lib/config";
import { generarCodigoVerificacion } from "@/lib/utils";
import { registrarAuditoria } from "@/lib/audit";
import { notificar } from "./notificaciones";
import { progresoDeCurso } from "./progreso";

export type ResultadoEmision =
  | { ok: true; certificado: Certificado }
  | { ok: false; status: number; error: string };

/**
 * Emite un certificado con todos los controles: el alumno existe, está inscripto,
 * completó el curso (salvo `forzar`) y no tiene ya uno para ese curso.
 */
export async function emitirCertificado(p: {
  alumnoId: string;
  cursoId: string;
  actorId: string;
  ip: string | null;
  forzar?: boolean;
}): Promise<ResultadoEmision> {
  const [curso, alumno, inscripcion] = await Promise.all([
    prisma.curso.findUnique({ where: { id: p.cursoId } }),
    prisma.alumno.findUnique({ where: { id: p.alumnoId }, select: { id: true, usuarioId: true, usuario: { select: { nombre: true } } } }),
    prisma.inscripcion.findFirst({ where: { alumnoId: p.alumnoId, cursoId: p.cursoId }, orderBy: { createdAt: "desc" } }),
  ]);

  if (!curso) return { ok: false, status: 404, error: "Curso no encontrado" };
  if (!alumno) return { ok: false, status: 404, error: "Alumno no encontrado" };
  if (!inscripcion) return { ok: false, status: 400, error: "El alumno no está inscripto en este curso" };

  if (!p.forzar) {
    const progreso = await progresoDeCurso(p.alumnoId, p.cursoId);
    if (progreso.total === 0) return { ok: false, status: 409, error: "El curso todavía no tiene clases cargadas" };
    if (progreso.porcentaje < 100) {
      return { ok: false, status: 409, error: `El alumno completó el ${progreso.porcentaje}% del curso. Para emitir igual, usá la opción de forzar.` };
    }
  }

  const existente = await prisma.certificado.findFirst({ where: { alumnoId: p.alumnoId, cursoNombre: curso.nombre }, select: { codigo: true } });
  if (existente) return { ok: false, status: 409, error: `El alumno ya tiene un certificado de este curso (${existente.codigo})` };

  let codigo = generarCodigoVerificacion("CERT");
  while (await prisma.certificado.findUnique({ where: { codigo } })) codigo = generarCodigoVerificacion("CERT");

  const certificado = await prisma.certificado.create({ data: { codigo, alumnoId: p.alumnoId, cursoNombre: curso.nombre } });

  await registrarAuditoria({
    usuarioId: p.actorId,
    accion: "EMITIR_CERTIFICADO",
    entidad: "Certificado",
    entidadId: certificado.id,
    despues: { codigo, alumnoId: p.alumnoId, cursoNombre: curso.nombre, forzado: Boolean(p.forzar) },
    ip: p.ip,
  });

  await notificar({
    usuarioId: alumno.usuarioId,
    tipo: TipoNotificacion.CERTIFICADO_EMITIDO,
    asunto: `Tu certificado de ${curso.nombre} ya está disponible`,
    cuerpo:
      `¡Felicitaciones, ${alumno.usuario.nombre}!\n\nYa podés descargar tu certificado de "${curso.nombre}" desde la sección Mis certificados del campus.\n\n` +
      `Código de verificación: ${codigo}\n\n${CONFIG.nombreInstituto}`,
    dedupKey: `certificado:${certificado.id}`,
    metadata: { certificadoId: certificado.id },
  });

  return { ok: true, certificado };
}
