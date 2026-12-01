import { DireccionWa, EstadoMensajeWa, EstadoNotificacion, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { configWhatsapp, whatsappConfigurado } from "./config";
import { enviarPlantilla, enviarTexto, type ResultadoEnvio } from "./cliente";
import { extraerEventos, type EstadoSaliente } from "./eventos";
import { PLANTILLAS, renderizarPlantilla, type NombrePlantilla } from "./plantillas";
import { formatoEnvio, normalizarTelefonoAR, variantesTelefono } from "./telefono";

const VENTANA_MS = 24 * 60 * 60 * 1000;

export interface DestinoWa {
  alumnoId: string;
  nombre: string;
  /** Número canónico (549...) */
  numero: string;
  consentimiento: boolean;
}

/** Busca el destino de un alumno (por id de alumno o de usuario). Null si no tiene un teléfono válido. */
export async function destinoWhatsapp(donde: { alumnoId: string } | { usuarioId: string }): Promise<DestinoWa | null> {
  const where: Prisma.AlumnoWhereUniqueInput = "alumnoId" in donde ? { id: donde.alumnoId } : { usuarioId: donde.usuarioId };
  const a = await prisma.alumno.findUnique({
    where,
    select: { id: true, telefono: true, telefonoWa: true, whatsappConsentimiento: true, usuario: { select: { nombre: true } } },
  });
  if (!a) return null;
  const numero = a.telefonoWa ?? normalizarTelefonoAR(a.telefono);
  if (!numero) return null;
  return { alumnoId: a.id, nombre: a.usuario.nombre, numero, consentimiento: a.whatsappConsentimiento };
}

/** ¿Escribió el alumno en las últimas 24 h? Entonces se puede responder con texto libre. */
export async function ventanaAbierta(numero: string): Promise<{ abierta: boolean; hasta: Date | null }> {
  const ultimo = await prisma.mensajeWhatsapp.findFirst({
    where: { telefono: { in: variantesTelefono(numero) }, direccion: DireccionWa.ENTRADA, createdAt: { gte: new Date(Date.now() - VENTANA_MS) } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return ultimo ? { abierta: true, hasta: new Date(ultimo.createdAt.getTime() + VENTANA_MS) } : { abierta: false, hasta: null };
}

async function registrarSalida(p: {
  numero: string;
  alumnoId: string | null;
  tipo: "texto" | "plantilla";
  plantilla?: string;
  texto: string;
  resultado: ResultadoEnvio;
  notificacionId?: string;
  actorId?: string;
}) {
  return prisma.mensajeWhatsapp.create({
    data: {
      telefono: p.numero,
      alumnoId: p.alumnoId,
      direccion: DireccionWa.SALIDA,
      estado: p.resultado.ok ? EstadoMensajeWa.ENVIADO : EstadoMensajeWa.FALLIDO,
      tipo: p.tipo,
      plantilla: p.plantilla,
      texto: p.texto,
      waId: p.resultado.ok ? p.resultado.waId : null,
      error: p.resultado.ok ? null : p.resultado.error,
      notificacionId: p.notificacionId,
      enviadoPorId: p.actorId,
    },
  });
}

/** Envía una plantilla a un destino ya validado (consentimiento y número los verifica quien llama). */
export async function enviarPlantillaADestino(p: {
  destino: DestinoWa;
  plantilla: NombrePlantilla;
  valores: Record<string, string>;
  notificacionId?: string;
  actorId?: string;
}): Promise<ResultadoEnvio> {
  const resultado = await enviarPlantilla(formatoEnvio(p.destino.numero), p.plantilla, p.valores);
  await registrarSalida({
    numero: p.destino.numero,
    alumnoId: p.destino.alumnoId,
    tipo: "plantilla",
    plantilla: PLANTILLAS[p.plantilla].nombre,
    texto: renderizarPlantilla(p.plantilla, p.valores),
    resultado,
    notificacionId: p.notificacionId,
    actorId: p.actorId,
  });
  return resultado;
}

export type ResultadoManual = { ok: true; via: "texto" | "plantilla" } | { ok: false; status: number; error: string };

/**
 * Mensaje escrito a mano desde el sistema. Si el alumno escribió en las últimas 24 h se envía como
 * texto libre; si no, Meta solo permite una plantilla aprobada: se usa "crecer_aviso" y además se
 * exige el consentimiento del alumno.
 */
export async function enviarMensajeManual(p: { alumnoId: string; texto: string; actorId: string }): Promise<ResultadoManual> {
  if (!whatsappConfigurado()) return { ok: false, status: 503, error: "WhatsApp todavía no está configurado" };

  const destino = await destinoWhatsapp({ alumnoId: p.alumnoId });
  if (!destino) return { ok: false, status: 400, error: "El alumno no tiene un teléfono válido cargado" };

  const ventana = await ventanaAbierta(destino.numero);

  if (ventana.abierta) {
    const r = await enviarTexto(formatoEnvio(destino.numero), p.texto);
    await registrarSalida({ numero: destino.numero, alumnoId: destino.alumnoId, tipo: "texto", texto: p.texto, resultado: r, actorId: p.actorId });
    return r.ok ? { ok: true, via: "texto" } : { ok: false, status: 502, error: r.error };
  }

  if (!destino.consentimiento) {
    return { ok: false, status: 409, error: "El alumno no aceptó recibir WhatsApp y no escribió en las últimas 24 h, así que no se le puede escribir." };
  }
  if (p.texto.length > 400) {
    return { ok: false, status: 400, error: "Fuera de la ventana de 24 h el mensaje viaja en una plantilla y admite hasta 400 caracteres." };
  }

  const r = await enviarPlantillaADestino({
    destino,
    plantilla: "crecer_aviso",
    valores: { nombre: destino.nombre, mensaje: p.texto },
    actorId: p.actorId,
  });
  return r.ok ? { ok: true, via: "plantilla" } : { ok: false, status: 502, error: r.error };
}

// ---------------------------------------------------------------------------
// Webhook entrante
// ---------------------------------------------------------------------------

const RANGO: Record<string, number> = { ENVIADO: 1, ENTREGADO: 2, LEIDO: 3 };
const quitarAcentos = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const clave = (s: string) => quitarAcentos(s).toLowerCase().replace(/[^a-z\s]/g, "").trim();

const BAJA = new Set(["baja", "stop", "no quiero recibir mensajes", "no quiero recibir avisos"]);
const ALTA = new Set(["alta"]);

async function actualizarEstado(e: EstadoSaliente, reintento = true): Promise<void> {
  const msg = await prisma.mensajeWhatsapp.findUnique({ where: { waId: e.waId }, select: { id: true, estado: true, notificacionId: true } });
  if (!msg) {
    // El estado pudo llegar antes de que guardáramos el envío: se reintenta una vez
    if (reintento) {
      await new Promise((r) => setTimeout(r, 1500));
      return actualizarEstado(e, false);
    }
    return;
  }

  const nuevo =
    e.estado === "failed" ? EstadoMensajeWa.FALLIDO : e.estado === "read" ? EstadoMensajeWa.LEIDO : e.estado === "delivered" ? EstadoMensajeWa.ENTREGADO : EstadoMensajeWa.ENVIADO;

  // Los estados pueden llegar desordenados: solo se avanza, nunca se retrocede
  if (nuevo !== EstadoMensajeWa.FALLIDO && (RANGO[nuevo] ?? 0) <= (RANGO[msg.estado] ?? 0)) return;

  await prisma.mensajeWhatsapp.update({ where: { id: msg.id }, data: { estado: nuevo, error: e.error ?? null } });

  if (msg.notificacionId) {
    await prisma.notificacion.update({
      where: { id: msg.notificacionId },
      data:
        nuevo === EstadoMensajeWa.FALLIDO
          ? { estado: EstadoNotificacion.FALLIDA, error: e.error }
          : nuevo === EstadoMensajeWa.LEIDO
            ? { estado: EstadoNotificacion.LEIDA, leidaAt: e.fecha }
            : { estado: EstadoNotificacion.ENVIADA, enviadaAt: e.fecha },
    }).catch(() => {});
  }
}

async function responderBajaOAlta(numero: string, alumnoId: string, alta: boolean) {
  await prisma.alumno.update({
    where: { id: alumnoId },
    data: { whatsappConsentimiento: alta, whatsappConsentimientoAt: alta ? new Date() : null },
  });
  const texto = alta
    ? "Listo, volverás a recibir los avisos de Crecer Instituto por WhatsApp. Si querés dejar de recibirlos, respondé BAJA."
    : "Listo, no vas a recibir más avisos por WhatsApp. Si querés volver a recibirlos, respondé ALTA.";
  const r = await enviarTexto(formatoEnvio(numero), texto);
  await registrarSalida({ numero, alumnoId, tipo: "texto", texto, resultado: r });
}

/** Procesa un payload ya verificado (firma válida). Es idempotente: Meta reintenta los envíos. */
export async function procesarWebhook(payload: unknown): Promise<{ mensajes: number; estados: number }> {
  const { mensajes, estados } = extraerEventos(payload, configWhatsapp().phoneNumberId);
  let nuevos = 0;

  for (const m of mensajes) {
    try {
      const numero = normalizarTelefonoAR(m.de) ?? m.de;
      const alumno = await prisma.alumno.findFirst({ where: { telefonoWa: { in: variantesTelefono(m.de) } }, select: { id: true } });

      await prisma.mensajeWhatsapp.create({
        data: { telefono: numero, alumnoId: alumno?.id ?? null, direccion: DireccionWa.ENTRADA, estado: EstadoMensajeWa.RECIBIDO, tipo: m.tipo === "text" ? "texto" : "otro", texto: m.texto, waId: m.waId, createdAt: m.fecha },
      });
      nuevos++;

      if (alumno && m.tipo === "text") {
        const k = clave(m.texto);
        if (BAJA.has(k)) await responderBajaOAlta(numero, alumno.id, false);
        else if (ALTA.has(k)) await responderBajaOAlta(numero, alumno.id, true);
      }
    } catch (e) {
      // waId duplicado = reintento de Meta: se ignora. Otro error: se registra y se sigue con el resto.
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) console.error("[whatsapp] error procesando mensaje:", e instanceof Error ? e.message : e);
    }
  }

  for (const s of estados) {
    try {
      await actualizarEstado(s);
    } catch (e) {
      console.error("[whatsapp] error actualizando estado:", e instanceof Error ? e.message : e);
    }
  }

  return { mensajes: nuevos, estados: estados.length };
}
