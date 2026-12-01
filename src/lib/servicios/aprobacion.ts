import { addMonths } from "date-fns";
import { EstadoInscripcion, ResultadoEtapa, Role, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONFIG } from "@/lib/config";
import { formatoFecha } from "@/lib/fechas";
import { generarCodigoVerificacion } from "@/lib/utils";
import { registrarAuditoria } from "@/lib/audit";
import { notificar } from "./notificaciones";

export type Etapa = "TEORIA" | "PRACTICA";

export type ResultadoCarga =
  | { ok: true; aprobada: boolean; emitido: boolean }
  | { ok: false; status: number; error: string };

class YaEmitido extends Error {}

/**
 * Carga el resultado de una etapa (teoría o práctica). Cuando ambas quedan
 * APROBADO se emiten en el acto el certificado y el carnet, con vencimiento
 * según la vigencia configurada en el curso. Es idempotente: si dos personas
 * cargan el último resultado a la vez, se emite una sola vez.
 *
 * Un profesor solo puede cargar resultados de SUS cursadas.
 */
export async function registrarResultado(p: {
  inscripcionId: string;
  etapa: Etapa;
  resultado: ResultadoEtapa;
  nota?: number | null;
  actorId: string;
  actorRole: Role;
  ip: string | null;
}): Promise<ResultadoCarga> {
  const insc = await prisma.inscripcion.findUnique({
    where: { id: p.inscripcionId },
    select: {
      id: true,
      alumnoId: true,
      cursoId: true,
      aprobadaAt: true,
      resultadoTeoria: true,
      resultadoPractica: true,
      curso: { select: { nombre: true, vigenciaCarnetMeses: true } },
      cursada: { select: { id: true, profesor: { select: { usuarioId: true } } } },
      alumno: { select: { usuarioId: true, usuario: { select: { nombre: true } } } },
    },
  });

  if (!insc || !insc.cursada) return { ok: false, status: 404, error: "Inscripción no encontrada en una cursada" };
  if (p.actorRole === Role.PROFESOR && insc.cursada.profesor?.usuarioId !== p.actorId) {
    return { ok: false, status: 403, error: "Esta cursada no está asignada a vos" };
  }
  if (insc.aprobadaAt) return { ok: false, status: 409, error: "El alumno ya aprobó y su carnet fue emitido; el resultado no se puede modificar" };
  if (p.etapa === "PRACTICA" && p.resultado === ResultadoEtapa.APROBADO && insc.resultadoTeoria !== ResultadoEtapa.APROBADO) {
    return { ok: false, status: 409, error: "Primero tiene que estar aprobada la teoría" };
  }

  const teoria = p.etapa === "TEORIA" ? p.resultado : insc.resultadoTeoria;
  const practica = p.etapa === "PRACTICA" ? p.resultado : insc.resultadoPractica;

  await prisma.inscripcion.update({
    where: { id: insc.id },
    data:
      p.etapa === "TEORIA"
        ? { resultadoTeoria: p.resultado, notaTeoria: p.nota ?? null }
        : { resultadoPractica: p.resultado, notaPractica: p.nota ?? null },
  });

  await registrarAuditoria({
    usuarioId: p.actorId,
    accion: "CARGAR_RESULTADO",
    entidad: "Inscripcion",
    entidadId: insc.id,
    antes: { teoria: insc.resultadoTeoria, practica: insc.resultadoPractica },
    despues: { teoria, practica, etapa: p.etapa },
    ip: p.ip,
  });

  if (teoria !== ResultadoEtapa.APROBADO || practica !== ResultadoEtapa.APROBADO) {
    return { ok: true, aprobada: false, emitido: false };
  }

  // ---- Aprobó todo: certificado + carnet ----
  const ahora = new Date();
  const vence = addMonths(ahora, insc.curso.vigenciaCarnetMeses);

  let codCert = generarCodigoVerificacion("CERT");
  while (await prisma.certificado.findUnique({ where: { codigo: codCert }, select: { id: true } })) codCert = generarCodigoVerificacion("CERT");
  let codCarnet = generarCodigoVerificacion("CARN");
  while (await prisma.carnet.findUnique({ where: { codigo: codCarnet }, select: { id: true } })) codCarnet = generarCodigoVerificacion("CARN");

  try {
    await prisma.$transaction(async (tx) => {
      const reclamo = await tx.inscripcion.updateMany({
        where: { id: insc.id, aprobadaAt: null },
        data: { aprobadaAt: ahora, estado: EstadoInscripcion.FINALIZADA },
      });
      if (reclamo.count === 0) throw new YaEmitido();

      const certificado = await tx.certificado.create({
        data: { codigo: codCert, alumnoId: insc.alumnoId, cursoNombre: insc.curso.nombre, inscripcionId: insc.id },
      });
      const carnet = await tx.carnet.create({
        data: { codigo: codCarnet, alumnoId: insc.alumnoId, cursoId: insc.cursoId, fechaVencimiento: vence, inscripcionId: insc.id },
      });

      await registrarAuditoria(
        {
          usuarioId: p.actorId,
          accion: "EMISION_AUTOMATICA_APROBACION",
          entidad: "Inscripcion",
          entidadId: insc.id,
          despues: { certificado: certificado.codigo, carnet: carnet.codigo, vence: vence.toISOString() },
          ip: p.ip,
        },
        tx
      );
    });
  } catch (e) {
    if (e instanceof YaEmitido) return { ok: true, aprobada: true, emitido: false };
    throw e;
  }

  await notificar({
    usuarioId: insc.alumno.usuarioId,
    tipo: TipoNotificacion.CARNET_HABILITADO,
    asunto: "¡Aprobaste! Tu certificado y tu carnet ya están habilitados",
    cuerpo:
      `¡Felicitaciones, ${insc.alumno.usuario.nombre}! Aprobaste ${insc.curso.nombre}.\n\n` +
      `Tu certificado y tu carnet digital ya están disponibles en el campus (secciones Mis certificados y Mi carnet).\n` +
      `Tu carnet vence el ${formatoFecha(vence)}; te avisaremos antes para que lo renueves.\n\n${CONFIG.nombreInstituto}`,
    dedupKey: `carnet-habilitado:${insc.id}`,
    metadata: { inscripcionId: insc.id },
    whatsapp: {
      plantilla: "crecer_carnet_habilitado",
      valores: { nombre: insc.alumno.usuario.nombre, curso: insc.curso.nombre, vencimiento: formatoFecha(vence) },
    },
  });

  return { ok: true, aprobada: true, emitido: true };
}
