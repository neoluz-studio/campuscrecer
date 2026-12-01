import { format, subDays } from "date-fns";
import { EstadoCurso, EstadoInscripcion, EstadoUsuario, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONFIG } from "@/lib/config";
import { notificar } from "./notificaciones";
import { enParalelo } from "@/lib/paralelo";
import { progresoDeCurso } from "./progreso";

/** Avisa (como máximo una vez por semana y curso) a los alumnos que dejaron de avanzar. */
export async function avisarInactivos(): Promise<Record<string, number>> {
  const limite = subDays(new Date(), CONFIG.diasInactividad);
  const semana = format(new Date(), "RRRR-II");

  const inscripciones = await prisma.inscripcion.findMany({
    where: {
      estado: EstadoInscripcion.ACTIVA,
      fecha: { lt: limite },
      curso: { estado: EstadoCurso.PUBLICADO },
      alumno: { usuario: { estado: EstadoUsuario.ACTIVO } },
    },
    select: {
      id: true,
      alumnoId: true,
      cursoId: true,
      fecha: true,
      curso: { select: { nombre: true } },
      alumno: { select: { usuarioId: true, usuario: { select: { nombre: true } } } },
    },
  });

  let avisados = 0;
  await enParalelo(inscripciones, async (i) => {
    const progreso = await progresoDeCurso(i.alumnoId, i.cursoId);
    if (progreso.total === 0 || progreso.porcentaje === 100) return;

    const ultima = await prisma.progresoClase.findFirst({
      where: { alumnoId: i.alumnoId, clase: { modulo: { cursoId: i.cursoId } } },
      orderBy: { fechaInicio: "desc" },
      select: { fechaInicio: true, fechaFin: true },
    });
    const referencia = Math.max(i.fecha.getTime(), ultima?.fechaInicio.getTime() ?? 0, ultima?.fechaFin?.getTime() ?? 0);
    if (referencia > limite.getTime()) return;

    const r = await notificar({
      usuarioId: i.alumno.usuarioId,
      tipo: TipoNotificacion.INACTIVIDAD,
      asunto: `Te estamos esperando en ${i.curso.nombre}`,
      cuerpo:
        `Hola ${i.alumno.usuario.nombre},\n\nHace más de ${CONFIG.diasInactividad} días que no avanzás en "${i.curso.nombre}" ` +
        `(llevás un ${progreso.porcentaje}%). Retomarlo es fácil: entrá al campus y seguí desde donde lo dejaste.\n\n` +
        `Si tenés alguna dificultad, escribinos y te ayudamos.\n\n${CONFIG.nombreInstituto}`,
      dedupKey: `inactividad:${i.id}:${semana}`,
      metadata: { inscripcionId: i.id, porcentaje: progreso.porcentaje },
    });
    if (r.estado === "creada") avisados++;
    });
  return { inscripcionesRevisadas: inscripciones.length, avisados };
}
