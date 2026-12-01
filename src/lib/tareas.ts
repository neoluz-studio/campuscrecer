import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { quedaTiempo } from "@/lib/presupuesto";
import { marcarVencidos, enviarRecordatoriosCuotas } from "@/lib/servicios/cuotas";
import { recordarDocumentacionPendiente } from "@/lib/servicios/documentos";
import { avisarInactivos } from "@/lib/servicios/inactividad";
import { recordarCursadas } from "@/lib/servicios/cursadas";
import { procesarVencimientosCarnets } from "@/lib/servicios/vencimientos";
import { reintentarPendientes } from "@/lib/servicios/notificaciones";

type Resultado = Record<string, number>;

/**
 * Catálogo de tareas programadas. El orden importa: primero se actualizan
 * estados, después se avisa, y al final se reintentan los envíos pendientes.
 * Cada tarea es independiente e idempotente: se puede correr a mano o dos veces
 * sin duplicar avisos.
 */
export const TAREAS: Record<string, () => Promise<Resultado>> = {
  "pagos-vencidos": marcarVencidos,
  "recordatorios-cuotas": enviarRecordatoriosCuotas,
  "carnets-vencimiento": procesarVencimientosCarnets,
  "recordatorios-cursadas": recordarCursadas,
  "documentacion-pendiente": recordarDocumentacionPendiente,
  inactividad: avisarInactivos,
  "reintentar-notificaciones": reintentarPendientes,
};

export interface ResultadoTarea {
  tarea: string;
  ok: boolean;
  resultado?: Resultado;
  error?: string;
}

export async function ejecutarTarea(nombre: string): Promise<ResultadoTarea> {
  const registro = await prisma.ejecucionTarea.create({ data: { tarea: nombre }, select: { id: true } });
  try {
    const resultado = await TAREAS[nombre]();
    // Si se agotó el tiempo, lo que faltó se procesa en la próxima corrida (todas las tareas son retomables)
    if (!quedaTiempo()) resultado.tiempoAgotado = 1;
    await prisma.ejecucionTarea.update({
      where: { id: registro.id },
      data: { ok: true, resultado: resultado as Prisma.InputJsonValue, fin: new Date() },
    });
    return { tarea: nombre, ok: true, resultado };
  } catch (e) {
    const error = (e instanceof Error ? e.message : String(e)).slice(0, 500);
    await prisma.ejecucionTarea.update({ where: { id: registro.id }, data: { ok: false, error, fin: new Date() } });
    return { tarea: nombre, ok: false, error };
  }
}

export async function ejecutarTodas(): Promise<ResultadoTarea[]> {
  const resultados: ResultadoTarea[] = [];
  for (const nombre of Object.keys(TAREAS)) resultados.push(await ejecutarTarea(nombre));
  return resultados;
}
