import { Prisma, CanalNotificacion, EstadoNotificacion, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { emailConfigurado, enviarEmail } from "@/lib/email";
import { enParalelo } from "@/lib/paralelo";
import { whatsappConfigurado } from "@/lib/whatsapp/config";
import { destinoWhatsapp, enviarPlantillaADestino } from "@/lib/whatsapp/servicio";
import { renderizarPlantilla, type NombrePlantilla } from "@/lib/whatsapp/plantillas";

export interface DatosNotificacion {
  usuarioId: string;
  tipo: TipoNotificacion;
  asunto: string;
  /** Texto que se ENVÍA al destinatario. */
  cuerpo: string;
  /**
   * Texto que se GUARDA en la base. Usar cuando el cuerpo enviado contiene datos
   * sensibles (p. ej. una contraseña temporal) que no deben persistirse.
   */
  cuerpoRegistro?: string;
  canal?: CanalNotificacion;
  /** Si ya existe una notificación con esta clave, no se crea otra (idempotencia). */
  dedupKey?: string;
  metadata?: Prisma.InputJsonValue;
  /**
   * Si se indica, además del mail se envía una plantilla de WhatsApp, pero solo a alumnos que
   * dieron su consentimiento y tienen un teléfono válido. Si no, se omite sin error.
   */
  whatsapp?: { plantilla: NombrePlantilla; valores: Record<string, string> };
}

export type ResultadoNotificacion =
  | { estado: "creada"; id: string; enviada: boolean }
  | { estado: "duplicada" };

async function intentarEnvio(id: string, usuarioId: string, asunto: string, cuerpo: string): Promise<boolean> {
  if (!emailConfigurado()) return false;

  const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId }, select: { email: true } });
  if (!usuario?.email) return false;

  try {
    await enviarEmail({ para: usuario.email, asunto, texto: cuerpo });
    await prisma.notificacion.update({
      where: { id },
      data: { estado: EstadoNotificacion.ENVIADA, enviadaAt: new Date(), intentos: { increment: 1 }, error: null },
    });
    return true;
  } catch (e) {
    await prisma.notificacion.update({
      where: { id },
      data: {
        estado: EstadoNotificacion.FALLIDA,
        intentos: { increment: 1 },
        error: (e instanceof Error ? e.message : String(e)).slice(0, 300),
      },
    });
    return false;
  }
}

/**
 * Punto único para avisar a un usuario. Registra la notificación y, si el canal
 * es EMAIL y el SMTP está configurado, la envía. Nunca lanza por un fallo de
 * envío: queda FALLIDA/PENDIENTE y se reintenta en la tarea programada.
 */
export async function notificar(d: DatosNotificacion): Promise<ResultadoNotificacion> {
  const canal = d.canal ?? CanalNotificacion.EMAIL;

  if (d.dedupKey) {
    const existe = await prisma.notificacion.findUnique({ where: { dedupKey: d.dedupKey }, select: { id: true } });
    if (existe) return { estado: "duplicada" };
  }

  let id: string;
  try {
    const creada = await prisma.notificacion.create({
      data: {
        usuarioId: d.usuarioId,
        tipo: d.tipo,
        canal,
        asunto: d.asunto,
        cuerpo: d.cuerpoRegistro ?? d.cuerpo,
        dedupKey: d.dedupKey,
        metadata: d.metadata,
        estado: canal === CanalNotificacion.INTERNA ? EstadoNotificacion.ENVIADA : EstadoNotificacion.PENDIENTE,
        enviadaAt: canal === CanalNotificacion.INTERNA ? new Date() : null,
      },
      select: { id: true },
    });
    id = creada.id;
  } catch (e) {
    // Dos ejecuciones simultáneas con la misma dedupKey: la segunda pierde la carrera.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { estado: "duplicada" };
    throw e;
  }

  const enviada =
    canal === CanalNotificacion.EMAIL ? await intentarEnvio(id, d.usuarioId, d.asunto, d.cuerpo) : canal === CanalNotificacion.INTERNA;

  if (d.whatsapp) await avisarPorWhatsapp(d, d.whatsapp);

  return { estado: "creada", id, enviada };
}

/** Canal WhatsApp de una notificación. Nunca lanza: un fallo de WhatsApp no debe frenar el resto. */
async function avisarPorWhatsapp(d: DatosNotificacion, wa: NonNullable<DatosNotificacion["whatsapp"]>): Promise<void> {
  try {
    if (!whatsappConfigurado()) return;

    const dedupKey = d.dedupKey ? `${d.dedupKey}:wa` : undefined;
    if (dedupKey && (await prisma.notificacion.findUnique({ where: { dedupKey }, select: { id: true } }))) return;

    const destino = await destinoWhatsapp({ usuarioId: d.usuarioId });
    if (!destino || !destino.consentimiento) return; // sin teléfono válido o sin consentimiento: solo mail

    const fila = await prisma.notificacion.create({
      data: {
        usuarioId: d.usuarioId,
        tipo: d.tipo,
        canal: CanalNotificacion.WHATSAPP,
        estado: EstadoNotificacion.PENDIENTE,
        asunto: d.asunto,
        cuerpo: renderizarPlantilla(wa.plantilla, wa.valores),
        dedupKey,
        metadata: d.metadata,
      },
      select: { id: true },
    });

    const r = await enviarPlantillaADestino({ destino, plantilla: wa.plantilla, valores: wa.valores, notificacionId: fila.id });
    await prisma.notificacion.update({
      where: { id: fila.id },
      data: r.ok
        ? { estado: EstadoNotificacion.ENVIADA, enviadaAt: new Date(), intentos: 1 }
        : { estado: EstadoNotificacion.FALLIDA, error: r.error.slice(0, 300), intentos: 1 },
    });
  } catch (e) {
    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) {
      console.error("[whatsapp] no se pudo avisar:", e instanceof Error ? e.message : e);
    }
  }
}

/** Reintenta los mails pendientes o fallidos (máx. 5 intentos). */
export async function reintentarPendientes(limite = 50): Promise<Record<string, number>> {
  if (!emailConfigurado()) return { reintentadas: 0, enviadas: 0 };

  const pendientes = await prisma.notificacion.findMany({
    where: {
      canal: CanalNotificacion.EMAIL,
      estado: { in: [EstadoNotificacion.PENDIENTE, EstadoNotificacion.FALLIDA] },
      intentos: { lt: 5 },
      // Las credenciales no se guardan en claro, así que no se pueden reenviar.
      tipo: { not: TipoNotificacion.CREDENCIALES },
    },
    orderBy: { createdAt: "asc" },
    take: limite,
  });

  let enviadas = 0;
  await enParalelo(pendientes, async (n) => {
    if (await intentarEnvio(n.id, n.usuarioId, n.asunto, n.cuerpo)) enviadas++;
    });
  return { reintentadas: pendientes.length, enviadas };
}
