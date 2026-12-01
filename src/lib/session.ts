import { cache } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EstadoUsuario } from "@prisma/client";

/**
 * Sesión REVALIDADA contra la base de datos.
 *
 * `auth()` solo lee el JWT (válido hasta 8 h), por lo que un usuario pausado,
 * bloqueado o con rol modificado conservaría su acceso. Esta función consulta
 * el estado y el rol actuales y devuelve `null` si la cuenta ya no está activa.
 * El rol de la base prevalece sobre el del token.
 *
 * Usar en layouts, páginas y API routes en lugar de `auth()`.
 * (El middleware sigue usando solo el token porque corre en el Edge Runtime,
 * donde Prisma no está disponible; por eso la revalidación vive acá.)
 */
export const sesionActiva = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;

  const usuario = await prisma.usuario.findUnique({
    where: { id: session.user.id },
    select: { estado: true, role: true, debeCambiarPass: true, sesionesValidasDesde: true },
  });

  if (!usuario || usuario.estado !== EstadoUsuario.ACTIVO) return null;

  // Cambio o reseteo de contraseña: las sesiones anteriores quedan cerradas (por ejemplo, una sesión robada).
  if (usuario.sesionesValidasDesde && session.user.sesionDesde < Math.floor(usuario.sesionesValidasDesde.getTime() / 1000)) {
    return null;
  }

  session.user.role = usuario.role;
  session.user.debeCambiarPass = usuario.debeCambiarPass;
  return session;
});
