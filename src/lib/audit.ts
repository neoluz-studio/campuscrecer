import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

type Db = Pick<Prisma.TransactionClient, "logActividad">;

export interface EntradaAuditoria {
  /** Quién ejecutó la acción. Obligatorio salvo acciones del sistema o públicas. */
  usuarioId: string | null;
  accion: string;
  entidad?: string;
  entidadId?: string;
  /** Estado de la entidad antes del cambio (solo campos relevantes). */
  antes?: unknown;
  /** Estado de la entidad después del cambio. */
  despues?: unknown;
  ip?: string | null;
}

/**
 * Registro de auditoría único para todo el sistema.
 * Acepta un cliente de transacción para que el log quede atómico con el cambio.
 *
 * Por ahora serializa antes/después dentro de `detalle` (JSON); al aplicar la
 * migración de Fase 4 se pasa a columnas JSONB tipadas sin cambiar los callers.
 */
export async function registrarAuditoria(entrada: EntradaAuditoria, db: Db = prisma) {
  const { antes, despues, ...resto } = entrada;
  const tieneCambios = antes !== undefined || despues !== undefined;

  await db.logActividad.create({
    data: {
      usuarioId: resto.usuarioId,
      accion: resto.accion,
      entidad: resto.entidad,
      entidadId: resto.entidadId,
      ip: resto.ip ?? null,
      detalle: tieneCambios ? JSON.stringify({ antes, despues }) : null,
    },
  });
}

/** IP del cliente a partir de los headers (detrás de proxy/Vercel). */
export function ipDeHeaders(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip");
}
