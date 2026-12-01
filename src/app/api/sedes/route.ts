import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";

const schema = z.object({
  nombre: z.string().trim().min(2).max(80),
  localidad: z.string().trim().min(2).max(80),
  provincia: z.string().trim().min(2).max(80),
  direccion: z.string().trim().max(160).optional(),
});

export async function GET() {
  const { error } = await autorizar("GESTIONAR_SEDES");
  if (error) return error;
  const sedes = await prisma.sede.findMany({ orderBy: { nombre: "asc" } });
  return NextResponse.json({ sedes });
}

export async function POST(req: Request) {
  const { error, session } = await autorizar("GESTIONAR_SEDES");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const sede = await prisma.sede.create({ data: parsed.data });
  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "CREAR_SEDE",
    entidad: "Sede",
    entidadId: sede.id,
    despues: parsed.data,
    ip: ipDeHeaders(req.headers),
  });
  return NextResponse.json({ sede });
}
