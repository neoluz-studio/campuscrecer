import bcryptjs from "bcryptjs";

/**
 * Hash de contraseñas: UN solo lugar para cambiar de algoritmo o de librería.
 *
 * - Usa `@node-rs/bcrypt` (nativo): trabaja en hilos aparte y NO congela el servidor mientras calcula,
 *   a diferencia de bcryptjs (JavaScript puro), que bloquea ~200 ms por cada login.
 * - Si la plataforma no tuviera el binario nativo, cae automáticamente en bcryptjs: mismo formato de hash,
 *   así que no hay nada que migrar y los hashes existentes siguen funcionando en ambos sentidos.
 * - Costo 12: ~270 ms por verificación. Es lo que frena a quien intente adivinar contraseñas.
 */
export const COSTO_BCRYPT = 12;

type Nativo = typeof import("@node-rs/bcrypt");
let nativo: Nativo | null | undefined;

async function cargarNativo(): Promise<Nativo | null> {
  if (nativo !== undefined) return nativo;
  try {
    nativo = await import("@node-rs/bcrypt");
  } catch {
    console.warn("[hash] bcrypt nativo no disponible en esta plataforma; se usa bcryptjs (más lento)");
    nativo = null;
  }
  return nativo;
}

export async function hashPassword(password: string): Promise<string> {
  const n = await cargarNativo();
  return n ? n.hash(password, COSTO_BCRYPT) : bcryptjs.hash(password, COSTO_BCRYPT);
}

export async function compararPassword(password: string, hash: string): Promise<boolean> {
  const n = await cargarNativo();
  if (!n) return bcryptjs.compare(password, hash);
  try {
    return await n.compare(password, hash);
  } catch {
    return false; // hash malformado: nunca debe validar
  }
}
