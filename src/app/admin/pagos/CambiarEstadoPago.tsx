"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CambiarEstadoPago({ pagoId, estado }: { pagoId: string; estado: string }) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setCargando(true);
    await fetch(`/api/pagos/${pagoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: e.target.value }),
    });
    setCargando(false);
    router.refresh();
  }

  return (
    <select
      value={estado}
      onChange={handleChange}
      disabled={cargando}
      className="text-xs rounded-lg border border-institucional-100 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-acento-500/60"
    >
      <option value="PENDIENTE">Pendiente</option>
      <option value="PARCIAL">Parcial</option>
      <option value="COMPLETO">Completo</option>
      <option value="VENCIDO">Vencido</option>
    </select>
  );
}
