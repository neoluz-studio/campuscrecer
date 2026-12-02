/**
 * Presupuesto de tiempo de las tareas programadas. Una función serverless tiene un límite duro
 * (60 s por defecto en el cron); si lo alcanza se corta sin avisar. Las tareas recorren sus listas
 * mientras `quedaTiempo()` sea verdadero y, cuando se agota, terminan limpiamente: lo que falte se
 * procesa en la próxima corrida (todas son idempotentes y retomables).
 */
let limite = Number.POSITIVE_INFINITY;

export function iniciarPresupuesto(ms = 50_000): void {
  limite = Date.now() + ms;
}

/** Quita el límite: fuera de las tareas programadas no hay presupuesto que respetar. */
export function limpiarPresupuesto(): void {
  limite = Number.POSITIVE_INFINITY;
}

export function quedaTiempo(): boolean {
  return Date.now() < limite;
}
