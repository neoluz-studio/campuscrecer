import { urlHttp } from "@/lib/validacion";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar, autorizarSobreCurso } from "@/lib/api-auth";
import { TipoMaterial } from "@prisma/client";

const schema = z.object({
  nombre: z.string().min(1),
  tipo: z.nativeEnum(TipoMaterial),
  url: urlHttp,
  tamanoKb: z.number().int().positive().optional(),
});

export async function POST(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const sesion = await autorizar("SUBIR_CONTENIDO");
  if (sesion.error) return sesion.error;

  const clase = await prisma.clase.findUnique({
    where: { id: params.id },
    select: { modulo: { select: { cursoId: true } } },
  });
  if (!clase) return NextResponse.json({ error: "Clase no encontrada" }, { status: 404 });

  const { error } = await autorizarSobreCurso("SUBIR_CONTENIDO", clase.modulo.cursoId);
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const material = await prisma.material.create({
    data: { claseId: params.id, ...parsed.data },
  });

  return NextResponse.json({ material });
}
