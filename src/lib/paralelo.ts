import { CONFIG } from "@/lib/config";
import { quedaTiempo } from "@/lib/presupuesto";

/**
 * Procesa una lista con un máximo de `limite` elementos en simultáneo, respetando el presupuesto de tiempo
 * de las tareas programadas. Procesar los avisos de a uno limitaba una corrida de 50 s a unos 150 avisos
 * (cada uno son unas consultas más un mail o WhatsApp); con 5 en paralelo se multiplica por casi 5.
 *
 * - Si se agota el tiempo, deja de tomar elementos nuevos (lo que falte se retoma en la próxima corrida).
 * - Si un elemento falla, los demás se procesan igual; al final se lanza UN error que resume los fallos, para
 *   que la tarea quede registrada como fallida y no se oculten problemas.
 */
export async function enParalelo<T>(items: T[], fn: (item: T) => Promise<void>, limite: number = CONFIG.concurrenciaAvisos): Promise<void> {
  let siguiente = 0;
  let fallos = 0;
  let primerError: unknown;

  async function trabajador() {
    while (quedaTiempo()) {
      const i = siguiente++;
      if (i >= items.length) return;
      try {
        await fn(items[i]);
      } catch (e) {
        fallos++;
        primerError ??= e;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.max(1, Math.min(limite, items.length)) }, trabajador));
  if (fallos > 0) {
    const motivo = primerError instanceof Error ? primerError.message : String(primerError);
    throw new Error(`${fallos} de ${items.length} elementos fallaron. Primer error: ${motivo}`.slice(0, 500));
  }
}
