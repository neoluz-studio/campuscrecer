import { MessageCircle } from "lucide-react";
import { enlaceWhatsapp, numeroDeAlumno } from "@/lib/whatsapp/enlace";
import { formatearTelefono } from "@/lib/whatsapp/telefono";

/**
 * Botón que abre WhatsApp con el alumno, directo desde la pantalla. El número se muestra formateado y,
 * al tocarlo, se abre el chat (opcionalmente con un mensaje ya escrito). Sin número válido muestra un guion.
 */
export function BotonWhatsapp({
  alumno,
  mensaje,
  variante = "numero",
}: {
  alumno: { telefonoWa?: string | null; telefono?: string | null };
  mensaje?: string;
  variante?: "numero" | "boton";
}) {
  const numero = numeroDeAlumno(alumno);
  const href = enlaceWhatsapp(numero, mensaje);
  if (!href) return <span className="text-gris-400">{alumno.telefono ? "Número no válido" : "—"}</span>;

  if (variante === "boton") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-card bg-exito text-white text-sm font-semibold px-4 py-2.5 hover:brightness-110 transition"
      >
        <MessageCircle size={16} /> Abrir en WhatsApp
      </a>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Abrir chat en WhatsApp"
      className="inline-flex items-center gap-1.5 text-exito font-medium hover:underline whitespace-nowrap"
    >
      <MessageCircle size={14} className="shrink-0" />
      {formatearTelefono(numero)}
    </a>
  );
}
