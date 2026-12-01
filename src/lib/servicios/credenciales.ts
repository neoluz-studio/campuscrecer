import { TipoNotificacion } from "@prisma/client";
import { CONFIG } from "@/lib/config";
import { notificar } from "./notificaciones";

/**
 * Envía por mail las credenciales de acceso. La contraseña temporal viaja solo
 * en el mail: en la base se guarda un texto genérico (cuerpoRegistro). Devuelve
 * true si el mail salió; si el SMTP no está configurado, administración sigue
 * entregando las credenciales a mano como hasta ahora.
 */
export async function enviarCredenciales(p: {
  usuarioId: string;
  nombre: string;
  username: string;
  passwordTemporal: string;
  motivo: "alta" | "reseteo";
}): Promise<boolean> {
  const enlace = CONFIG.urlApp ? `${CONFIG.urlApp.replace(/\/$/, "")}/login` : "el campus virtual";
  const intro =
    p.motivo === "alta"
      ? `Te damos la bienvenida a ${CONFIG.nombreInstituto}. Ya tenés tu acceso al campus.`
      : "Restablecimos tu contraseña de acceso al campus.";

  const r = await notificar({
    usuarioId: p.usuarioId,
    tipo: TipoNotificacion.CREDENCIALES,
    asunto: p.motivo === "alta" ? "Tus credenciales de acceso al campus" : "Tu nueva contraseña temporal",
    cuerpo:
      `Hola ${p.nombre},\n\n${intro}\n\nIngresá en: ${enlace}\nUsuario: ${p.username}\nContraseña temporal: ${p.passwordTemporal}\n\n` +
      `Al ingresar por primera vez vas a tener que elegir una contraseña nueva.\n\n${CONFIG.nombreInstituto}`,
    cuerpoRegistro: `Se enviaron las credenciales de acceso (${p.motivo}). La contraseña no se almacena.`,
    // Por WhatsApp NUNCA viaja la contraseña: solo el aviso de acceso y el usuario
    whatsapp:
      p.motivo === "alta"
        ? {
            plantilla: "crecer_acceso_habilitado",
            valores: { nombre: p.nombre, enlace: CONFIG.urlApp ? CONFIG.urlApp.replace(/^https?:\/\//, "").replace(/\/$/, "") : "el campus de Crecer", usuario: p.username },
          }
        : undefined,
  });
  return r.estado === "creada" && r.enviada;
}
