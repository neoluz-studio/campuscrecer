import type { Prisma } from "@prisma/client";

export const POR_PAGINA = 25;

export const numeroPagina = (v?: string) => Math.max(1, Number.parseInt(v ?? "1", 10) || 1);

/**
 * Filtro de búsqueda de alumnos: cada palabra tiene que coincidir con nombre, apellido, DNI o localidad.
 * Una sola definición para el listado, el buscador con autocompletado y las listas de carnets/certificados/pagos.
 */
export function filtroAlumnos(q?: string | null): Prisma.AlumnoWhereInput | undefined {
  const palabras = (q ?? "").trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 4);
  if (palabras.length === 0) return undefined;
  return {
    AND: palabras.map((w) => ({
      OR: [
        { dni: { contains: w.replace(/\./g, "") } },
        { localidad: { contains: w, mode: "insensitive" as const } },
        { usuario: { nombre: { contains: w, mode: "insensitive" as const } } },
        { usuario: { apellido: { contains: w, mode: "insensitive" as const } } },
      ],
    })),
  };
}
