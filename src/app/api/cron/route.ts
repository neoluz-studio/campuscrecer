import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { TAREAS, ejecutarTarea, ejecutarTodas } from "@/lib/tareas";
import { iniciarPresupuesto, limpiarPresupuesto } from "@/lib/presupuesto";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Acepta solo `Authorization: Bearer <CRON_SECRET>` (Vercel Cron lo envía solo). */
function autorizado(req: Request): boolean {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || secreto.length < 16) return false;

  const recibido = Buffer.from(req.headers.get("authorization") ?? "");
  const esperado = Buffer.from(`Bearer ${secreto}`);
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

/**
 * GET /api/cron                    -> corre todas las tareas del día
 * GET /api/cron?tarea=inactividad  -> corre una sola (ver TAREAS en lib/tareas.ts)
 */
export async function GET(req: Request) {
  if (!autorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const tarea = new URL(req.url).searchParams.get("tarea");
  if (tarea && !Object.prototype.hasOwnProperty.call(TAREAS, tarea)) {
    return NextResponse.json({ error: `Tarea desconocida. Disponibles: ${Object.keys(TAREAS).join(", ")}` }, { status: 400 });
  }

  // Se corta con margen antes del límite de la función (60 s) para terminar limpio y registrar el resultado.
  iniciarPresupuesto(50_000);
  try {
    if (tarea) return NextResponse.json(await ejecutarTarea(tarea));
    return NextResponse.json({ resultados: await ejecutarTodas() });
  } finally {
    // El presupuesto es estado de la instancia: si quedara vencido afectaría a otros pedidos (enParalelo).
    limpiarPresupuesto();
  }
}

export const POST = GET;
