import { z } from "zod";

/** Solo se aceptan enlaces http(s). Evita esquemas peligrosos como javascript: o data:. */
export function esUrlSegura(valor?: string | null): valor is string {
  if (!valor) return false;
  try {
    const u = new URL(valor);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export const urlHttp = z
  .string()
  .trim()
  .url("URL inválida")
  .refine(esUrlSegura, { message: "La URL debe empezar con http:// o https://" });

/**
 * Ruta interna segura para redirecciones (p. ej. `callbackUrl` del login).
 * Solo acepta rutas del propio sitio: bloquea https://sitio-falso.com, //sitio-falso.com y /\sitio-falso.com.
 */
export function rutaInternaSegura(valor: string | null | undefined, porDefecto = "/"): string {
  if (!valor) return porDefecto;
  if (!valor.startsWith("/") || valor.startsWith("//") || valor.startsWith("/\\")) return porDefecto;
  if (/[\u0000-\u001f\\]/.test(valor)) return porDefecto;
  return valor;
}
