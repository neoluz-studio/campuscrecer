import { subDays } from "date-fns";
import { EstadoCarnet, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONFIG } from "@/lib/config";
import { diasHasta, formatoFecha, rangoDiaART } from "@/lib/fechas";
import { enParalelo } from "@/lib/paralelo";
import { notificar } from "./notificaciones";

const seleccion = {
  id: true,
  alumnoId: true,
  cursoId: true,
  fechaVencimiento: true,
  curso: { select: { nombre: true } },
  alumno: { select: { usuarioId: true, usuario: { select: { nombre: true } } } },
} as const;

/** Si el alumno ya renovó (otro carnet vigente del mismo curso con vencimiento posterior), no se lo molesta. */
async function yaRenovo(c: { alumnoId: string; cursoId: string; fechaVencimiento: Date | null }) {
  if (!c.fechaVencimiento) return true;
  const n = await prisma.carnet.count({
    where: { alumnoId: c.alumnoId, cursoId: c.cursoId, estado: EstadoCarnet.ACTIVO, fechaVencimiento: { gt: c.fechaVencimiento } },
  });
  return n > 0;
}

/**
 * 1) Avisa los carnets próximos a vencer (umbrales de CONFIG.diasAvisoCarnet, uno por umbral).
 * 2) Marca como VENCIDO los que ya pasaron su fecha y avisa.
 */
export async function procesarVencimientosCarnets(): Promise<Record<string, number>> {
  const umbrales = CONFIG.diasAvisoCarnet;
  const [hoy] = rangoDiaART(0);
  let porVencer = 0;
  let vencidos = 0;

  if (umbrales.length > 0) {
    const maximo = umbrales[umbrales.length - 1];
    const proximos = await prisma.carnet.findMany({
      where: { estado: EstadoCarnet.ACTIVO, fechaVencimiento: { gte: hoy, lte: rangoDiaART(maximo)[1] } },
      select: seleccion,
    });

    await enParalelo(proximos, async (c) => {
      if (await yaRenovo(c)) return;
      const dias = diasHasta(c.fechaVencimiento as Date);
      const umbral = umbrales.find((u) => dias <= u);
      if (umbral === undefined) return;

      const r = await notificar({
        usuarioId: c.alumno.usuarioId,
        tipo: TipoNotificacion.CARNET_POR_VENCER,
        asunto: `Tu carnet de ${c.curso.nombre} vence ${dias <= 0 ? "hoy" : `en ${dias} día${dias === 1 ? "" : "s"}`}`,
        cuerpo:
          `Hola ${c.alumno.usuario.nombre}, tu carnet de ${c.curso.nombre} vence el ${formatoFecha(c.fechaVencimiento as Date)}.\n\n` +
          `Para renovarlo comunicate con el instituto y te asignamos una nueva cursada. Podés ver tu carnet en el campus.\n\n${CONFIG.nombreInstituto}`,
        dedupKey: `carnet-por-vencer:${c.id}:${umbral}`,
        metadata: { carnetId: c.id, dias },
        whatsapp: {
          plantilla: "crecer_carnet_por_vencer",
          valores: { nombre: c.alumno.usuario.nombre, curso: c.curso.nombre, vencimiento: formatoFecha(c.fechaVencimiento as Date), dias: String(Math.max(dias, 0)) },
        },
      });
      if (r.estado === "creada") porVencer++;
        });
  }

  // 1) Estado: una sola consulta, no depende del tiempo disponible
  const marcados = await prisma.carnet.updateMany({
    where: { estado: EstadoCarnet.ACTIVO, fechaVencimiento: { lt: hoy } },
    data: { estado: EstadoCarnet.VENCIDO },
  });

  // 2) Avisos pendientes (retomables: cada carnet guarda `avisoVencidoAt`). Solo los vencidos de los últimos 30 días.
  const sinAviso = await prisma.carnet.findMany({
    where: { estado: EstadoCarnet.VENCIDO, avisoVencidoAt: null, fechaVencimiento: { lt: hoy, gte: subDays(hoy, 30) } },
    select: seleccion,
    orderBy: { fechaVencimiento: "asc" },
    take: 500,
  });
  await enParalelo(sinAviso, async (c) => {
    if (!(await yaRenovo(c))) {
      const r = await notificar({
        usuarioId: c.alumno.usuarioId,
        tipo: TipoNotificacion.CARNET_VENCIDO,
        asunto: `Tu carnet de ${c.curso.nombre} está vencido`,
        cuerpo:
          `Hola ${c.alumno.usuario.nombre}, tu carnet de ${c.curso.nombre} venció el ${formatoFecha(c.fechaVencimiento as Date)}.\n\n` +
          `Comunicate con el instituto para renovarlo.\n\n${CONFIG.nombreInstituto}`,
        dedupKey: `carnet-vencido:${c.id}`,
        metadata: { carnetId: c.id },
        whatsapp: {
          plantilla: "crecer_carnet_vencido",
          valores: { nombre: c.alumno.usuario.nombre, curso: c.curso.nombre, vencimiento: formatoFecha(c.fechaVencimiento as Date) },
        },
      });
      if (r.estado === "creada") vencidos++;
    }
    await prisma.carnet.update({ where: { id: c.id }, data: { avisoVencidoAt: new Date() } });
    });

  return { avisadosPorVencer: porVencer, marcadosVencidos: marcados.count, avisadosVencidos: vencidos };
}
