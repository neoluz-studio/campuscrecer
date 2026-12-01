/**
 * El DNI se guarda SIEMPRE solo con dígitos. Así "30.111.222", "30 111 222" y "30111222" son la misma persona
 * y no se puede cargar dos veces a un alumno por escribirlo distinto.
 */
export function normalizarDni(entrada: string | null | undefined): string | null {
  const d = (entrada ?? "").replace(/\D/g, "");
  return d.length >= 6 && d.length <= 12 ? d : null;
}
