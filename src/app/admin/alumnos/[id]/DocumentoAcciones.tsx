"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Estado = "PENDIENTE" | "PRESENTADO" | "APROBADO" | "RECHAZADO";

const BOTON = "text-xs font-medium text-acento-600 hover:underline disabled:opacity-50";

export function DocumentoAcciones({ alumnoId, tipo, estado }: { alumnoId: string; tipo: string; estado: Estado }) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cambiar(nuevo: Estado, observacion?: string) {
    setCargando(true);
    setError(null);
    const res = await fetch(`/api/alumnos/${alumnoId}/documentos`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo, estado: nuevo, observacion }),
    });
    setCargando(false);
    if (!res.ok) {
      setError((await res.json()).error ?? "No se pudo actualizar");
      return;
    }
    router.refresh();
  }

  function rechazar() {
    const motivo = window.prompt("Motivo del rechazo (el alumno lo recibe por mail):");
    if (motivo && motivo.trim()) cambiar("RECHAZADO", motivo.trim());
  }

  return (
    <span className="flex items-center gap-2">
      {(estado === "PENDIENTE" || estado === "RECHAZADO") && (
        <button className={BOTON} disabled={cargando} onClick={() => cambiar("PRESENTADO")}>
          Marcar presentado
        </button>
      )}
      {estado === "PRESENTADO" && (
        <>
          <button className={BOTON} disabled={cargando} onClick={() => cambiar("APROBADO")}>
            Aprobar
          </button>
          <button className="text-xs font-medium text-peligro hover:underline disabled:opacity-50" disabled={cargando} onClick={rechazar}>
            Rechazar
          </button>
        </>
      )}
      {error && <span className="text-xs text-peligro">{error}</span>}
    </span>
  );
}
