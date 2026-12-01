import { normalizarTelefonoAR } from "./telefono";

/**
 * Enlace directo a WhatsApp (wa.me). Al tocarlo se abre la conversación con ese número en WhatsApp
 * (celular o WhatsApp Web), con el mensaje ya escrito si se indica. No pasa por la API de Meta: lo envía
 * la persona desde su propio WhatsApp, así que no tiene plantillas ni ventana de 24 h, pero tampoco
 * queda registrado dentro del sistema.
 */
export function enlaceWhatsapp(canonico: string | null | undefined, mensaje?: string): string | null {
  if (!canonico || !/^549(?:11\d{8}|[23]\d{9})$/.test(canonico)) return null;
  const base = `https://wa.me/${canonico}`;
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje.slice(0, 1000))}` : base;
}

/** Número canónico de un alumno: el ya normalizado, o el que resulte de normalizar lo que escribieron. */
export function numeroDeAlumno(a: { telefonoWa?: string | null; telefono?: string | null }): string | null {
  return a.telefonoWa ?? normalizarTelefonoAR(a.telefono);
}
