import nodemailer, { type Transporter } from "nodemailer";

/**
 * Envío de mails por SMTP (nodemailer). Se configura con:
 *   EMAIL_SERVER="smtp://usuario:clave@smtp.proveedor.com:587"
 *   EMAIL_FROM="Crecer Instituto <no-responder@tudominio.com>"
 * Si no están definidas, `emailConfigurado()` devuelve false y el sistema sigue
 * funcionando: las notificaciones quedan registradas como PENDIENTE.
 */
let transporte: Transporter | null = null;

export function emailConfigurado(): boolean {
  return Boolean(process.env.EMAIL_SERVER && process.env.EMAIL_FROM);
}

function obtenerTransporte(): Transporter {
  if (!transporte) transporte = nodemailer.createTransport(process.env.EMAIL_SERVER as string);
  return transporte;
}

function escapar(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function plantillaHtml(asunto: string, texto: string): string {
  const parrafos = texto
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;line-height:1.55">${escapar(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<div style="font-family:Arial,sans-serif;color:#10222e;max-width:560px;margin:0 auto;padding:24px">
<h2 style="font-size:18px;margin:0 0 18px">${escapar(asunto)}</h2>${parrafos}</div>`;
}

export async function enviarEmail(datos: { para: string; asunto: string; texto: string }): Promise<void> {
  await obtenerTransporte().sendMail({
    from: process.env.EMAIL_FROM,
    to: datos.para,
    subject: datos.asunto,
    text: datos.texto,
    html: plantillaHtml(datos.asunto, datos.texto),
  });
}
