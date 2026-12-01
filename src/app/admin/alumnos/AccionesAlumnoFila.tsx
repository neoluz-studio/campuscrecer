"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical, KeyRound, Pause, Play } from "lucide-react";

export function AccionesAlumnoFila({ alumnoId, estado }: { alumnoId: string; estado: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [passwordGenerada, setPasswordGenerada] = useState<string | null>(null);

  async function cambiarEstado(nuevoEstado: "ACTIVO" | "PAUSADO") {
    setCargando(true);
    await fetch(`/api/alumnos/${alumnoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    setCargando(false);
    setAbierto(false);
    router.refresh();
  }

  async function resetearPassword() {
    setCargando(true);
    const res = await fetch(`/api/alumnos/${alumnoId}/resetear-password`, { method: "POST" });
    const data = await res.json();
    setCargando(false);
    setAbierto(false);
    if (res.ok) setPasswordGenerada(data.passwordTemporal);
  }

  return (
    <div className="relative flex justify-end">
      <button
        onClick={() => setAbierto((v) => !v)}
        className="p-1.5 rounded-lg hover:bg-institucional-100 text-institucional-700/60"
        aria-label="Más acciones"
      >
        <MoreVertical size={16} />
      </button>

      {abierto && (
        <div className="absolute right-0 top-9 z-10 w-48 bg-white border border-institucional-100 rounded-card shadow-lg py-1 text-sm">
          {estado === "ACTIVO" ? (
            <button
              disabled={cargando}
              onClick={() => cambiarEstado("PAUSADO")}
              className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-institucional-50 text-alerta"
            >
              <Pause size={14} /> Pausar acceso
            </button>
          ) : (
            <button
              disabled={cargando}
              onClick={() => cambiarEstado("ACTIVO")}
              className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-institucional-50 text-exito"
            >
              <Play size={14} /> Reactivar acceso
            </button>
          )}
          <button
            disabled={cargando}
            onClick={resetearPassword}
            className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-institucional-50 text-institucional-900"
          >
            <KeyRound size={14} /> Resetear contraseña
          </button>
        </div>
      )}

      {passwordGenerada && (
        <div className="fixed inset-0 bg-institucional-950/40 flex items-center justify-center z-50 p-4" onClick={() => setPasswordGenerada(null)}>
          <div className="bg-white rounded-card p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg text-institucional-950 mb-2">Contraseña reseteada</h3>
            <p className="text-sm text-institucional-700/70 mb-4">
              Entregale esta contraseña temporal al alumno. Deberá cambiarla en su próximo ingreso.
            </p>
            <div className="bg-institucional-50 rounded-card px-4 py-3 font-mono text-center text-lg text-institucional-950 mb-4">
              {passwordGenerada}
            </div>
            <button
              onClick={() => setPasswordGenerada(null)}
              className="w-full rounded-card bg-institucional-900 text-white text-sm font-medium py-2.5 hover:bg-institucional-800"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
