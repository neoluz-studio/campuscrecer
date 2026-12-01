import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, CheckCheck, TriangleAlert } from "lucide-react";
import { DireccionWa, EstadoMensajeWa } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { whatsappConfigurado } from "@/lib/whatsapp/config";
import { ventanaAbierta } from "@/lib/whatsapp/servicio";
import { formatearTelefono, normalizarTelefonoAR, variantesTelefono } from "@/lib/whatsapp/telefono";
import { ZONA } from "@/lib/fechas";
import { AutoRefresco } from "@/components/whatsapp/AutoRefresco";
import { EnviarWhatsappForm } from "@/components/whatsapp/EnviarWhatsappForm";

const fechaHora = (d: Date) => new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: ZONA }).format(d);

export default async function ConversacionPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const alumno = await prisma.alumno.findUnique({
    where: { id: params.id },
    select: { id: true, telefono: true, telefonoWa: true, whatsappConsentimiento: true, localidad: true, usuario: { select: { nombre: true, apellido: true } } },
  });
  if (!alumno) notFound();

  const numero = alumno.telefonoWa ?? normalizarTelefonoAR(alumno.telefono);
  const [ventana, recientes] = await Promise.all([
    numero ? ventanaAbierta(numero) : Promise.resolve({ abierta: false, hasta: null }),
    prisma.mensajeWhatsapp.findMany({
      where: numero ? { OR: [{ alumnoId: alumno.id }, { telefono: { in: variantesTelefono(numero) } }] } : { alumnoId: alumno.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, direccion: true, estado: true, tipo: true, texto: true, error: true, createdAt: true },
    }),
  ]);
  const mensajes = recientes.reverse();

  const configurado = whatsappConfigurado();
  const bloqueado = !configurado || !numero || (!ventana.abierta && !alumno.whatsappConsentimiento);

  let aviso: { tono: "ok" | "info" | "error"; texto: string };
  if (!configurado) aviso = { tono: "error", texto: "WhatsApp todavía no está conectado (ver docs/WHATSAPP.md)." };
  else if (!numero) aviso = { tono: "error", texto: "Este alumno no tiene un teléfono válido cargado." };
  else if (ventana.abierta) aviso = { tono: "ok", texto: `Te escribió hace poco: podés responderle con texto libre hasta ${fechaHora(ventana.hasta as Date)}.` };
  else if (alumno.whatsappConsentimiento) aviso = { tono: "info", texto: "Pasaron más de 24 h desde su último mensaje: se enviará con la plantilla de aviso (hasta 400 caracteres)." };
  else aviso = { tono: "error", texto: "No aceptó recibir WhatsApp y no te escribió en las últimas 24 h: no se le puede escribir." };

  const colores = { ok: "bg-exito/10 text-exito", info: "bg-celeste-100 text-celeste-700", error: "bg-peligro/10 text-peligro" } as const;

  return (
    <div className="max-w-3xl space-y-4">
      <AutoRefresco cadaSegundos={15} />

      <div className="flex items-center gap-3">
        <Link href="/admin/whatsapp" className="h-10 w-10 grid place-items-center rounded-full bg-white border border-gris-200 text-gris-600 hover:bg-gris-50" aria-label="Volver"><ArrowLeft size={18} /></Link>
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold text-gris-950 truncate">{alumno.usuario.nombre} {alumno.usuario.apellido}</p>
          <p className="text-xs text-gris-500">{formatearTelefono(numero)}{alumno.localidad ? ` · ${alumno.localidad}` : ""}</p>
        </div>
        <Link href={`/admin/alumnos/${alumno.id}`} className="ml-auto text-sm font-medium text-turquesa-700 hover:text-turquesa-800 shrink-0">Ver ficha</Link>
      </div>

      <div className={`flex gap-2.5 rounded-card px-4 py-3 text-sm ${colores[aviso.tono]}`}>
        {aviso.tono === "error" && <TriangleAlert size={17} className="shrink-0 mt-0.5" />}
        <p>{aviso.texto}</p>
      </div>

      <div className="bg-gradient-to-b from-celeste-50 to-white border border-gris-100 rounded-panel shadow-suave p-4 sm:p-5 min-h-[320px] max-h-[60dvh] overflow-y-auto scrollbar-fina flex flex-col gap-2.5">
        {mensajes.map((m) => {
          const mio = m.direccion === DireccionWa.SALIDA;
          return (
            <div key={m.id} className={`max-w-[82%] rounded-[18px] px-4 py-2.5 text-sm shadow-sm ${mio ? "self-end bg-turquesa-600 text-white rounded-br-md" : "self-start bg-white border border-gris-100 text-gris-900 rounded-bl-md"}`}>
              <p className="whitespace-pre-wrap break-words">{m.texto}</p>
              <p className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${mio ? "text-white/75" : "text-gris-500"}`}>
                {m.tipo === "plantilla" && <span className="mr-1">plantilla ·</span>}
                {fechaHora(m.createdAt)}
                {mio && m.estado === EstadoMensajeWa.ENVIADO && <Check size={13} />}
                {mio && m.estado === EstadoMensajeWa.ENTREGADO && <CheckCheck size={13} />}
                {mio && m.estado === EstadoMensajeWa.LEIDO && <CheckCheck size={13} className="text-celeste-200" />}
              </p>
              {m.estado === EstadoMensajeWa.FALLIDO && <p className="mt-1 text-[11px] font-medium text-[#FFD2CB]">No se pudo enviar{m.error ? `: ${m.error}` : ""}</p>}
            </div>
          );
        })}
        {mensajes.length === 0 && <p className="m-auto text-sm text-gris-500">Todavía no hay mensajes con este alumno.</p>}
      </div>

      <EnviarWhatsappForm alumnoId={alumno.id} deshabilitado={bloqueado} limite={ventana.abierta ? undefined : 400} />
    </div>
  );
}
