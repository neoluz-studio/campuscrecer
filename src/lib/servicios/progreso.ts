import { prisma } from "@/lib/prisma";

export interface ProgresoCurso {
  total: number;
  completadas: number;
  porcentaje: number;
}

export async function progresoDeCurso(alumnoId: string, cursoId: string): Promise<ProgresoCurso> {
  const [total, completadas] = await Promise.all([
    prisma.clase.count({ where: { modulo: { cursoId } } }),
    prisma.progresoClase.count({ where: { alumnoId, completado: true, clase: { modulo: { cursoId } } } }),
  ]);
  return { total, completadas, porcentaje: total === 0 ? 0 : Math.round((completadas / total) * 100) };
}
