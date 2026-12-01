import { configWhatsapp } from "./config";
import { IDIOMA_PLANTILLAS, PLANTILLAS, sanitizarParametro, type NombrePlantilla } from "./plantillas";

export type ResultadoEnvio = { ok: true; waId: string } | { ok: false; error: string; codigo?: number };

async function llamar(cuerpo: unknown): Promise<ResultadoEnvio> {
  const c = configWhatsapp();
  if (!c.phoneNumberId || !c.token) return { ok: false, error: "WhatsApp no está configurado" };

  try {
    const res = await fetch(`https://graph.facebook.com/${c.version}/${c.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as {
      messages?: Array<{ id: string }>;
      error?: { message?: string; code?: number; error_data?: { details?: string } };
    };

    if (!res.ok || !data.messages?.[0]?.id) {
      const detalle = data.error?.error_data?.details ?? data.error?.message ?? `Error ${res.status}`;
      return { ok: false, error: detalle.slice(0, 300), codigo: data.error?.code };
    }
    return { ok: true, waId: data.messages[0].id };
  } catch (e) {
    // Nunca se incluye el token en el mensaje de error
    return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Meta no respondió a tiempo" : "No se pudo conectar con WhatsApp" };
  }
}

/** Texto libre: solo permitido dentro de las 24 h posteriores al último mensaje del alumno. */
export function enviarTexto(para: string, texto: string): Promise<ResultadoEnvio> {
  return llamar({ messaging_product: "whatsapp", recipient_type: "individual", to: para, type: "text", text: { body: texto, preview_url: false } });
}

/** Plantilla aprobada: se puede enviar en cualquier momento (al que dio su consentimiento). */
export function enviarPlantilla(para: string, nombre: NombrePlantilla, valores: Record<string, string>): Promise<ResultadoEnvio> {
  const def = PLANTILLAS[nombre];
  return llamar({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: para,
    type: "template",
    template: {
      name: def.nombre,
      language: { code: IDIOMA_PLANTILLAS },
      components: [
        {
          type: "body",
          parameters: def.parametros.map((p) => ({ type: "text", parameter_name: p.nombre, text: sanitizarParametro(valores[p.nombre] ?? "") })),
        },
      ],
    },
  });
}
