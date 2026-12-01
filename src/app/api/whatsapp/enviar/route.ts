import { NextResponse } from "next/server";
import { z } from "zod";
import { autorizar } from "@/lib/api-auth";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { limitar } from "@/lib/rate-limit";
import { enviarMensajeManual } from "@/lib/whatsapp/servicio";

const schema = z.object({ alumnoId: z.string().min(1), texto: z.string().trim().min(1, "Escribí un mensaje").max(1000) });

export async function POST(req: Request) {
  const { error, session } = await autorizar("ENVIAR_WHATSAPP");
  if (error) return error;

  const limite = await limitar(`wa-enviar:${session!.user.id}`, 30, 60_000);
  if (!limite.ok) return NextResponse.json({ error: "Estás enviando demasiado rápido. Esperá un momento." }, { status: 429 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const r = await enviarMensajeManual({ ...parsed.data, actorId: session!.user.id });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });

  // En la auditoría se guarda el hecho y la vía, no el contenido del mensaje
  await registrarAuditoria({
    usuarioId: session!.user.id,
    accion: "ENVIAR_WHATSAPP",
    entidad: "Alumno",
    entidadId: parsed.data.alumnoId,
    despues: { via: r.via, caracteres: parsed.data.texto.length },
    ip: ipDeHeaders(req.headers),
  });
  return NextResponse.json({ ok: true, via: r.via });
}
