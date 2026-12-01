import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizarSobreCurso } from "@/lib/api-auth";

const schema = z.object({ titulo: z.string().min(1) });

export async function POST(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error } = await autorizarSobreCurso("ESTRUCTURAR_CURSO", params.id);
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const ultimoOrden = await prisma.moduloCurso.count({ where: { cursoId: params.id } });

  const modulo = await prisma.moduloCurso.create({
    data: { cursoId: params.id, titulo: parsed.data.titulo, orden: ultimoOrden + 1 },
  });

  return NextResponse.json({ modulo });
}
