import { prisma } from "@/lib/prisma";
import crypto from "crypto";

/** Quita acentos y caracteres especiales (para generar usuarios/slugs consistentes). */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim();
}

/**
 * Genera un username único con formato nombre.apellido, agregando un número
 * al final si ya existe (nombre.apellido2, nombre.apellido3, ...).
 */
export async function generarUsernameUnico(nombre: string, apellido: string): Promise<string> {
  const base = `${normalizar(nombre).split(/\s+/)[0]}.${normalizar(apellido).split(/\s+/)[0]}`;
  let username = base;
  let contador = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existente = await prisma.usuario.findUnique({ where: { username } });
    if (!existente) return username;
    contador += 1;
    username = `${base}${contador}`;
  }
}

export { generarPasswordTemporal } from "./password-temporal";

/** Genera un slug único para cursos, a partir del nombre. */
export async function generarSlugUnico(nombre: string): Promise<string> {
  const base = normalizar(nombre).replace(/\s+/g, "-");
  let slug = base;
  let contador = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existente = await prisma.curso.findUnique({ where: { slug } });
    if (!existente) return slug;
    contador += 1;
    slug = `${base}-${contador}`;
  }
}

/** Código único para carnets / certificados, usado en la URL pública de verificación. */
export function generarCodigoVerificacion(prefijo: "CARN" | "CERT"): string {
  const random = crypto.randomBytes(6).toString("hex").toUpperCase();
  return `${prefijo}-${random}`;
}

/** Enmascara un DNI para mostrarlo parcialmente en vistas públicas (ej: 3*.***.678). */
export function enmascararDni(dni: string): string {
  if (dni.length <= 4) return "*".repeat(dni.length);
  return `${dni.slice(0, 1)}${"*".repeat(dni.length - 4)}${dni.slice(-3)}`;
}

export function formatearFecha(fecha: Date | string): string {
  const d = typeof fecha === "string" ? new Date(fecha) : fecha;
  return new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}

export function cn(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(" ");
}
