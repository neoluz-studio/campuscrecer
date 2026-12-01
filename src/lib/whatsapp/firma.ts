import { createHmac, timingSafeEqual } from "crypto";

/**
 * Valida la firma que Meta agrega a cada webhook: cabecera X-Hub-Signature-256 = "sha256=<hex>",
 * HMAC-SHA256 del cuerpo CRUDO (tal cual llegó, sin parsear) con el secreto de la app.
 */
export function firmaValida(cuerpoCrudo: string, cabecera: string | null, secretoApp: string): boolean {
  if (!cabecera || !cabecera.startsWith("sha256=") || !secretoApp) return false;
  const recibida = cabecera.slice("sha256=".length).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(recibida)) return false;

  const esperada = createHmac("sha256", secretoApp).update(cuerpoCrudo, "utf8").digest("hex");
  return timingSafeEqual(Buffer.from(recibida, "hex"), Buffer.from(esperada, "hex"));
}

/** Comparación en tiempo constante de textos (token de verificación). */
export function igualesSeguro(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
