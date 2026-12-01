import { NextResponse } from "next/server";
import { configWhatsapp } from "@/lib/whatsapp/config";
import { firmaValida, igualesSeguro } from "@/lib/whatsapp/firma";
import { procesarWebhook } from "@/lib/whatsapp/servicio";

export const dynamic = "force-dynamic";

/** Verificación inicial: Meta llama con hub.mode=subscribe y espera recibir hub.challenge. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const token = sp.get("hub.verify_token");
  const challenge = sp.get("hub.challenge");
  const { verifyToken } = configWhatsapp();

  if (sp.get("hub.mode") === "subscribe" && verifyToken && token && challenge && igualesSeguro(token, verifyToken)) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

/**
 * Eventos de Meta (mensajes entrantes y estados de entrega). Se rechaza todo lo que no traiga una
 * firma X-Hub-Signature-256 válida: sin eso cualquiera podría inyectar mensajes falsos.
 */
export async function POST(req: Request) {
  const { appSecret } = configWhatsapp();
  if (!appSecret) return NextResponse.json({ error: "Webhook sin configurar" }, { status: 503 });

  if (Number(req.headers.get("content-length") ?? 0) > 2_000_000) {
    return NextResponse.json({ error: "Cuerpo demasiado grande" }, { status: 413 });
  }

  const crudo = await req.text(); // la firma se calcula sobre el cuerpo exacto, sin parsear
  if (!firmaValida(crudo, req.headers.get("x-hub-signature-256"), appSecret)) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(crudo);
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  await procesarWebhook(payload);
  return NextResponse.json({ ok: true });
}
