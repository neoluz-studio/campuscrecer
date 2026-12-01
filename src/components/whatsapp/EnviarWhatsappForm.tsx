"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";

export function EnviarWhatsappForm({ alumnoId, deshabilitado, limite }: { alumnoId: string; deshabilitado: boolean; limite?: number }) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar() {
    if (!texto.trim() || cargando || deshabilitado) return;
    setCargando(true);
    setError(null);
    const res = await fetch("/api/whatsapp/enviar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alumnoId, texto }),
    });
    setCargando(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? "No se pudo enviar");
    setTexto("");
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-2">
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) enviar();
          }}
          rows={2}
          disabled={deshabilitado}
          placeholder={deshabilitado ? "No se puede escribir a este alumno" : "Escribí tu mensaje…  (Ctrl + Enter para enviar)"}
          aria-label="Mensaje de WhatsApp"
          className="flex-1 resize-none rounded-card border border-gris-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-4 focus:ring-turquesa-500/15 focus:border-turquesa-500 disabled:bg-gris-50"
        />
        <button
          onClick={enviar}
          disabled={cargando || deshabilitado || !texto.trim()}
          className="h-12 w-12 shrink-0 grid place-items-center rounded-full bg-gradient-to-br from-celeste-500 to-turquesa-600 text-white shadow-flotante disabled:opacity-40 disabled:shadow-none"
          aria-label="Enviar"
        >
          {cargando ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </div>
      <div className="flex justify-between text-xs text-gris-500">
        <span>{error && <span className="text-peligro">{error}</span>}</span>
        {limite && <span className={texto.length > limite ? "text-peligro" : undefined}>{texto.length}/{limite}</span>}
      </div>
    </div>
  );
}
