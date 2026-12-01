import { format, subDays } from "date-fns";
import { EstadoDocumento, EstadoUsuario, Prisma, TipoDocumento, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONFIG } from "@/lib/config";
import { notificar } from "./notificaciones";
import { enParalelo } from "@/lib/paralelo";

/** Documentos que todo alumno debe presentar. Editar acá para sumar o quitar requisitos. */
export const DOCUMENTOS_REQUERIDOS: TipoDocumento[] = [
  TipoDocumento.DNI_FRENTE,
  TipoDocumento.DNI_DORSO,
  TipoDocumento.FOTO,
];

export const ETIQUETA_DOCUMENTO: Record<TipoDocumento, string> = {
  DNI_FRENTE: "DNI (frente)",
  DNI_DORSO: "DNI (dorso)",
  FOTO: "Foto carnet",
  CONSTANCIA_ESTUDIOS: "Constancia de estudios",
  OTRO: "Otro documento",
};

/** Crea el legajo en blanco de un alumno (idempotente). */
export async function crearLegajoInicial(db: Prisma.TransactionClient, alumnoId: string): Promise<void> {
  await db.documentoAlumno.createMany({
    data: DOCUMENTOS_REQUERIDOS.map((tipo) => ({ alumnoId, tipo })),
    skipDuplicates: true,
  });
}

const ABIERTOS = [EstadoDocumento.PENDIENTE, EstadoDocumento.RECHAZADO];

/** Recuerda semanalmente la documentación que falta o fue rechazada. */
export async function recordarDocumentacionPendiente(): Promise<Record<string, number>> {
  const limite = subDays(new Date(), CONFIG.diasRecordatorioDocs);

  const alumnos = await prisma.alumno.findMany({
    where: {
      usuario: { estado: EstadoUsuario.ACTIVO },
      documentos: { some: { estado: { in: ABIERTOS }, updatedAt: { lt: limite } } },
    },
    select: {
      id: true,
      usuarioId: true,
      usuario: { select: { nombre: true } },
      documentos: { where: { estado: { in: ABIERTOS } }, select: { tipo: true, estado: true, observacion: true } },
    },
  });

  const semana = format(new Date(), "RRRR-II");
  let avisados = 0;

  await enParalelo(alumnos, async (a) => {
    const lista = a.documentos
      .map((d) => `- ${ETIQUETA_DOCUMENTO[d.tipo]}${d.estado === "RECHAZADO" ? ` (rechazado${d.observacion ? `: ${d.observacion}` : ""})` : ""}`)
      .join("\n");

    const r = await notificar({
      usuarioId: a.usuarioId,
      tipo: TipoNotificacion.DOCUMENTACION_PENDIENTE,
      asunto: "Documentación pendiente en tu legajo",
      cuerpo:
        `Hola ${a.usuario.nombre},\n\nPara completar tu legajo necesitamos:\n\n${lista}\n\n` +
        `Podés entregarla en administración o enviarla respondiendo este mail.\n\n${CONFIG.nombreInstituto}`,
      dedupKey: `docs-pendientes:${a.id}:${semana}`,
      metadata: { alumnoId: a.id },
    });
    if (r.estado === "creada") avisados++;
    });
  return { alumnosConPendientes: alumnos.length, avisados };
}
