import { NextResponse } from "next/server";
import { z } from "zod";
import { autorizar } from "@/lib/api-auth";
import { ipDeHeaders } from "@/lib/audit";
import { inscribirPorDni } from "@/lib/servicios/cursadas";

const schema = z.object({ dnis: z.array(z.string().min(1)).min(1).max(200) });

export async function POST(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const { error, session } = await autorizar("GESTIONAR_CURSADAS");
  if (error) return error;

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Enviá al menos un DNI" }, { status: 400 });

  const r = await inscribirPorDni({ cursadaId: params.id, dnis: parsed.data.dnis, actorId: session!.user.id, ip: ipDeHeaders(req.headers) });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json(r);
}
