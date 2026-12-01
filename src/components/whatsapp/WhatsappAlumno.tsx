"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";
import { formatearTelefono, normalizarTelefonoAR } from "@/lib/whatsapp/telefono";

/** Teléfono + consentimiento de WhatsApp en la ficha del alumno. */
export function WhatsappAlumno({ alumnoId, telefono, consentimiento }: { alumnoId: string; telefono: string | null; consentimiento: boolean }) {
  const router = useRouter();
  const [tel, setTel] = useState(telefono ?? "");
  const [cons, setCons] = useState(consentimiento);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  const normalizado = normalizarTelefonoAR(tel);
  const cambioTelefono = tel.trim() !== (telefono ?? "").trim();

  async function guardar(cuerpo: { telefono?: string | null; consentimiento?: boolean }) {
    setCargando(true);
    setMensaje(null);
    const res = await fetch(`/api/alumnos/${alumnoId}/whatsapp`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
    });
    setCargando(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMensaje({ ok: false, texto: data.error ?? "No se pudo guardar" });
      return false;
    }
    setMensaje({ ok: true, texto: "Guardado" });
    router.refresh();
    return true;
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gris-600 mb-1.5">Teléfono celular</label>
        <div className="flex gap-2">
          <input
            value={tel}
            onChange={(e) => setTel(e.target.value)}
            placeholder="11 2345-6789"
            inputMode="tel"
            className="flex-1 min-w-0 rounded-card border border-gris-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-4 focus:ring-turquesa-500/15 focus:border-turquesa-500"
          />
          <button
            disabled={cargando || !cambioTelefono}
            onClick={() => guardar({ telefono: tel.trim() || null })}
            className="rounded-card bg-gris-900 text-white text-sm font-semibold px-4 disabled:opacity-40"
          >
            Guardar
          </button>
        </div>
        <p className={`text-xs mt-1.5 ${tel && !normalizado ? "text-peligro" : "text-gris-500"}`}>
          {!tel ? "Sin teléfono cargado." : normalizado ? `Se enviará a ${formatearTelefono(normalizado)}` : "No parece un celular argentino válido."}
        </p>
      </div>

      <label className="flex items-start gap-3 rounded-card bg-gris-50 p-3.5 cursor-pointer">
        <input
          type="checkbox"
          checked={cons}
          disabled={cargando || (!cons && !telefono)}
          onChange={async (e) => {
            const nuevo = e.target.checked;
            setCons(nuevo);
            if (!(await guardar({ consentimiento: nuevo }))) setCons(!nuevo);
          }}
          className="mt-0.5 h-4 w-4 accent-turquesa-600"
        />
        <span className="text-sm text-gris-800">
          El alumno aceptó recibir avisos por WhatsApp
          <span className="block text-xs text-gris-500 mt-0.5">Sin su consentimiento el sistema no le escribe. Puede darse de baja respondiendo BAJA.</span>
        </span>
      </label>

      <div className="flex items-center justify-between gap-3">
        <span className={`text-xs ${mensaje?.ok ? "text-exito" : "text-peligro"}`}>{cargando ? <Loader2 size={14} className="animate-spin" /> : mensaje?.texto}</span>
        {telefono && (
          <Link href={`/admin/whatsapp/${alumnoId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-turquesa-700 hover:text-turquesa-800">
            <MessageCircle size={15} /> Abrir conversación
          </Link>
        )}
      </div>
    </div>
  );
}
