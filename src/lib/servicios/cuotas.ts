import { randomUUID } from "crypto";
import { addMonths, subDays } from "date-fns";
import { EstadoPago, Prisma, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONFIG } from "@/lib/config";
import { formatoFecha, rangoDiaART } from "@/lib/fechas";
import { enParalelo } from "@/lib/paralelo";
import { notificar } from "./notificaciones";

const moneda = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const ESTADOS_ABIERTOS = [EstadoPago.PENDIENTE, EstadoPago.PARCIAL];

export interface DatosPlan {
  alumnoId: string;
  inscripcionId?: string;
  concepto: string;
  montoTotal: number;
  cantidad: number;
  primerVencimiento: Date;
}

/** Divide el total en cuotas (en centavos, la última absorbe el resto) y las crea. */
export async function generarPlanCuotas(db: Prisma.TransactionClient, p: DatosPlan): Promise<{ planId: string; cuotas: number }> {
  const planId = randomUUID();
  const centavos = Math.round(p.montoTotal * 100);
  const base = Math.floor(centavos / p.cantidad);
  const resto = centavos - base * p.cantidad;

  await db.pago.createMany({
    data: Array.from({ length: p.cantidad }, (_, i) => ({
      alumnoId: p.alumnoId,
      inscripcionId: p.inscripcionId,
      concepto: p.cantidad > 1 ? `${p.concepto} - Cuota ${i + 1}/${p.cantidad}` : p.concepto,
      monto: (base + (i === p.cantidad - 1 ? resto : 0)) / 100,
      estado: EstadoPago.PENDIENTE,
      fechaVencimiento: addMonths(p.primerVencimiento, i),
      planId,
      cuota: i + 1,
      totalCuotas: p.cantidad,
    })),
  });

  return { planId, cuotas: p.cantidad };
}

/**
 * 1) Marca como VENCIDO todo pago abierto cuyo vencimiento ya pasó (una sola consulta: no depende del tiempo).
 * 2) Avisa los vencidos recientes que todavía no recibieron aviso. Es retomable: cada pago guarda `avisoVencidoAt`,
 *    así que si la corrida se corta, la siguiente continúa donde quedó (antes esos avisos se perdían).
 */
export async function marcarVencidos(): Promise<Record<string, number>> {
  // Día argentino (no UTC del servidor): una cuota de hoy no debe figurar vencida de noche.
  const [hoy] = rangoDiaART(0);

  const marcados = await prisma.pago.updateMany({
    where: { estado: { in: ESTADOS_ABIERTOS }, fechaVencimiento: { lt: hoy } },
    data: { estado: EstadoPago.VENCIDO },
  });

  // Solo los últimos 30 días: no se avisa de deudas antiguas al activar el sistema
  const sinAviso = await prisma.pago.findMany({
    where: { estado: EstadoPago.VENCIDO, avisoVencidoAt: null, fechaVencimiento: { lt: hoy, gte: subDays(hoy, 30) } },
    select: {
      id: true,
      concepto: true,
      monto: true,
      fechaVencimiento: true,
      alumno: { select: { usuarioId: true, usuario: { select: { nombre: true } } } },
    },
    orderBy: { fechaVencimiento: "asc" },
    take: 500,
  });

  let notificados = 0;
  await enParalelo(sinAviso, async (v) => {
    const r = await notificar({
      usuarioId: v.alumno.usuarioId,
      tipo: TipoNotificacion.PAGO_VENCIDO,
      asunto: "Tenés una cuota vencida",
      cuerpo:
        `Hola ${v.alumno.usuario.nombre},\n\n` +
        `Tu pago "${v.concepto}" por ${moneda.format(Number(v.monto))} venció el ${formatoFecha(v.fechaVencimiento as Date)}.\n\n` +
        `Acercate a administración o respondé este mail para regularizarlo.\n\n${CONFIG.nombreInstituto}`,
      dedupKey: `pago-vencido:${v.id}`,
      metadata: { pagoId: v.id },
    });
    await prisma.pago.update({ where: { id: v.id }, data: { avisoVencidoAt: new Date() } });
    if (r.estado === "creada") notificados++;
    });
  return { marcados: marcados.count, notificados };
}

/** Avisa las cuotas que vencen dentro de los próximos N días (una sola vez por cuota). */
export async function enviarRecordatoriosCuotas(): Promise<Record<string, number>> {
  const [desde] = rangoDiaART(0);
  const hasta = rangoDiaART(CONFIG.diasAvisoVencimiento)[1];

  const proximos = await prisma.pago.findMany({
    where: {
      estado: { in: ESTADOS_ABIERTOS },
      fechaVencimiento: { gte: desde, lte: hasta },
      recordatorioEnviadoAt: null,
    },
    select: {
      id: true,
      concepto: true,
      monto: true,
      fechaVencimiento: true,
      alumno: { select: { usuarioId: true, usuario: { select: { nombre: true } } } },
    },
  });

  let enviados = 0;
  await enParalelo(proximos, async (p) => {
    const r = await notificar({
      usuarioId: p.alumno.usuarioId,
      tipo: TipoNotificacion.RECORDATORIO_CUOTA,
      asunto: "Recordatorio: tu cuota vence pronto",
      cuerpo:
        `Hola ${p.alumno.usuario.nombre},\n\n` +
        `Te recordamos que "${p.concepto}" por ${moneda.format(Number(p.monto))} vence el ${formatoFecha(p.fechaVencimiento as Date)}.\n\n` +
        `Si ya lo pagaste, ignorá este mensaje.\n\n${CONFIG.nombreInstituto}`,
      dedupKey: `cuota-recordatorio:${p.id}`,
      metadata: { pagoId: p.id },
    });
    await prisma.pago.update({ where: { id: p.id }, data: { recordatorioEnviadoAt: new Date() } });
    if (r.estado === "creada") enviados++;
    });
  return { cuotasPorVencer: proximos.length, recordatoriosEnviados: enviados };
}
