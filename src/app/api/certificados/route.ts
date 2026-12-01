import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { autorizar } from "@/lib/api-auth";
import { ipDeHeaders } from "@/lib/audit";
import { emitirCertificado } from "@/lib/servicios/certificados";

const schema = z.object({
  alumnoId: z.string().min(1),
  cursoId: z.string().min(1),
  /** Emitir aunque el alumno no haya completado el curso (queda registrado en la auditoría). */
  forzar: z.boolean().optional(),
});

export async function GET() {
  const { error } = await autorizar("EMITIR_CERTIFICADO");
  if (error) return error;

  const certificados = await prisma.certificado.findMany({
    take: 200, // tope: los listados completos se piden paginados desde las pantallas
    include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ certificados });
}

export async function POST(req: Request) {
  const { error, session } = await autorizar("EMITIR_CERTIFICADO");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const r = await emitirCertificado({ ...parsed.data, actorId: session!.user.id, ip: ipDeHeaders(req.headers) });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ certificado: r.certificado });
}
