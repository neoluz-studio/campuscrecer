import { NextResponse } from "next/server";
import { limitar } from "@/lib/rate-limit";

/**
 * Limita acciones sensibles por usuario (resetear contraseñas, altas masivas, cambios de clave...).
 * Devuelve una respuesta 429 lista para retornar, o null si la acción puede continuar.
 */
export async function controlarLimite(clave: string, max: number, ventanaMs: number): Promise<NextResponse | null> {
  const r = await limitar(clave, max, ventanaMs);
  if (r.ok) return null;
  return NextResponse.json(
    { error: "Demasiados intentos seguidos. Esperá unos minutos y volvé a probar." },
    { status: 429, headers: { "Retry-After": String(r.reintentarEnSeg) } }
  );
}
