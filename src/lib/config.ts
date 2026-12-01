/** Parámetros operativos de las automatizaciones. Se pueden ajustar por variable de entorno. */
function entero(nombre: string, defecto: number): number {
  const n = Number.parseInt(process.env[nombre] ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : defecto;
}

export const CONFIG = {
  /** Días de anticipación para avisar el vencimiento de una cuota. */
  diasAvisoVencimiento: entero("DIAS_AVISO_VENCIMIENTO", 3),
  /** Días sin avanzar en un curso para considerar inactivo a un alumno. */
  diasInactividad: entero("DIAS_INACTIVIDAD", 14),
  /** Días que debe llevar pendiente un documento antes de recordarlo. */
  diasRecordatorioDocs: entero("DIAS_RECORDATORIO_DOCS", 3),
  /** Avisos de vencimiento de carnet: días de anticipación (ej. "30,7"). */
  diasAvisoCarnet: (process.env.DIAS_AVISO_CARNET ?? "30,7")
    .split(",")
    .map((n) => Number.parseInt(n.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b),
  /** Avisos que se procesan en simultáneo en las tareas programadas (1 a 20). */
  concurrenciaAvisos: Math.min(entero("CONCURRENCIA_AVISOS", 5), 20),
  nombreInstituto: process.env.NEXT_PUBLIC_NOMBRE_INSTITUTO ?? "Crecer Instituto",
  urlApp: process.env.NEXTAUTH_URL ?? process.env.AUTH_URL ?? "",
} as const;
