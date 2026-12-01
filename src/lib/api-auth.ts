import { NextResponse } from "next/server";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PermisoKey, tienePermiso } from "@/lib/permissions";
import { Role } from "@prisma/client";

/**
 * Verifica sesión + permiso para una API route.
 * Devuelve la sesión si es válida, o una NextResponse de error 401/403 para
 * que el caller pueda hacer `return` directamente.
 */
export async function autorizar(permiso: PermisoKey) {
  const session = await sesionActiva();

  if (!session?.user) {
    return { error: NextResponse.json({ error: "No autenticado" }, { status: 401 }) };
  }

  if (!tienePermiso(session.user.role as Role, permiso)) {
    return { error: NextResponse.json({ error: "No autorizado" }, { status: 403 }) };
  }

  return { session };
}

/**
 * Además de chequear el permiso, valida que si el usuario es PROFESOR, el
 * curso indicado sea efectivamente suyo. SUPER_ADMIN/ADMIN pueden operar
 * sobre cualquier curso. Esto evita que un profesor edite contenido de un
 * curso que no le pertenece (separación de datos por usuario).
 */
export async function autorizarSobreCurso(permiso: PermisoKey, cursoId: string) {
  const resultado = await autorizar(permiso);
  if ("error" in resultado) return resultado;

  const { session } = resultado;

  if (session.user.role === Role.PROFESOR) {
    const profesor = await prisma.profesor.findUnique({ where: { usuarioId: session.user.id } });
    const curso = await prisma.curso.findUnique({ where: { id: cursoId }, select: { profesorId: true } });

    if (!profesor || !curso || curso.profesorId !== profesor.id) {
      return { error: NextResponse.json({ error: "No autorizado sobre este curso" }, { status: 403 }) };
    }
  }

  return { session };
}
