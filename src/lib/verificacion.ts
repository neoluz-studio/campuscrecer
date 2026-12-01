/** Formato exacto de los códigos emitidos: CARN-/CERT- + 12 caracteres hexadecimales. */
const CODIGO_REGEX = /^(CARN|CERT)-[A-F0-9]{12}$/;

/** Normaliza y valida el código antes de tocar la base de datos. */
export function normalizarCodigo(crudo: string): string | null {
  let decodificado: string;
  try {
    decodificado = decodeURIComponent(crudo);
  } catch {
    return null; // secuencia %XX mal formada: se trata como código inválido
  }
  const codigo = decodificado.trim().toUpperCase();
  return CODIGO_REGEX.test(codigo) ? codigo : null;
}
