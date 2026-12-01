"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";

export function AccionesCarnet({ carnetId, estado }: { carnetId: string; estado: string }) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);

  async function cambiarEstado(e: React.ChangeEvent<HTMLSelectElement>) {
    setCargando(true);
    await fetch(`/api/carnets/${carnetId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: e.target.value }),
    });
    setCargando(false);
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <select
        value={estado}
        onChange={cambiarEstado}
        disabled={cargando}
        className="text-xs rounded-lg border border-institucional-100 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-acento-500/60"
      >
        <option value="ACTIVO">Activo</option>
        <option value="SUSPENDIDO">Suspendido</option>
        <option value="VENCIDO">Vencido</option>
      </select>
      <a
        href={`/api/carnets/${carnetId}/pdf`}
        target="_blank"
        rel="noopener noreferrer"
        className="p-1.5 rounded-lg hover:bg-institucional-100 text-institucional-700/60"
        title="Descargar PDF"
      >
        <Download size={15} />
      </a>
    </div>
  );
}
