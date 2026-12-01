import { NextResponse } from "next/server";
import { z } from "zod";
import { ResultadoEtapa, Role } from "@prisma/client";
import { autorizar } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { ipDeHeaders } from "@/lib/audit";
import { registrarResultado } from "@/lib/servicios/aprobacion";

const schema = z.object({
  inscripcionId: z.string().min(1),
  etapa: z.enum(["TEORIA", "PRACTICA"]),
  resultado: z.nativeEnum(ResultadoEtapa),
  nota: z.number().int().min(0).max(10).nullable().optional(),
});

/** Admin o profesor de la cursada. Al quedar teoría y práctica aprobadas se emiten certificado y carnet. */
export async function PUT(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("CARGAR_RESULTADOS");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  // La inscripción tiene que pertenecer a la cursada de la URL.
  const insc = await prisma.inscripcion.findFirst({ where: { id: parsed.data.inscripcionId, cursadaId: params.id }, select: { id: true } });
  if (!insc) return NextResponse.json({ error: "Inscripción no encontrada en esta cursada" }, { status: 404 });

  const r = await registrarResultado({
    ...parsed.data,
    actorId: session!.user.id,
    actorRole: session!.user.role as Role,
    ip: ipDeHeaders(req.headers),
  });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json(r);
}
