import { urlHttp } from "@/lib/validacion";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar, autorizarSobreCurso } from "@/lib/api-auth";

const schema = z.object({
  titulo: z.string().min(1),
  descripcion: z.string().optional(),
  videoUrl: urlHttp.optional().or(z.literal("")),
  contenidoTexto: z.string().optional(),
});

export async function POST(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const sesion = await autorizar("SUBIR_CONTENIDO");
  if (sesion.error) return sesion.error;

  const modulo = await prisma.moduloCurso.findUnique({ where: { id: params.id }, select: { cursoId: true } });
  if (!modulo) return NextResponse.json({ error: "Módulo no encontrado" }, { status: 404 });

  const { error } = await autorizarSobreCurso("SUBIR_CONTENIDO", modulo.cursoId);
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const ultimoOrden = await prisma.clase.count({ where: { moduloId: params.id } });

  const clase = await prisma.clase.create({
    data: {
      moduloId: params.id,
      titulo: parsed.data.titulo,
      descripcion: parsed.data.descripcion,
      videoUrl: parsed.data.videoUrl || null,
      contenidoTexto: parsed.data.contenidoTexto,
      orden: ultimoOrden + 1,
    },
  });

  return NextResponse.json({ clase });
}
