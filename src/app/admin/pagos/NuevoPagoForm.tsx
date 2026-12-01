"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BuscadorAlumno, type AlumnoBusqueda } from "@/components/ui/BuscadorAlumno";
import { Wallet, Loader2 } from "lucide-react";

export function NuevoPagoForm() {
  const router = useRouter();
  const [alumno, setAlumno] = useState<AlumnoBusqueda | null>(null);
  const [form, setForm] = useState({ alumnoId: "", concepto: "", monto: "", fechaVencimiento: "", cuotas: "1" });
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError(null);

    const cuotas = Number(form.cuotas) || 1;
    if (cuotas > 1 && !form.fechaVencimiento) {
      setCargando(false);
      setError("Indicá el vencimiento de la primera cuota");
      return;
    }

    const res = await fetch(cuotas > 1 ? "/api/pagos/plan" : "/api/pagos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        cuotas > 1
          ? {
              alumnoId: form.alumnoId,
              concepto: form.concepto,
              montoTotal: Number(form.monto),
              cantidad: cuotas,
              primerVencimiento: new Date(form.fechaVencimiento).toISOString(),
            }
          : {
              alumnoId: form.alumnoId,
              concepto: form.concepto,
              monto: Number(form.monto),
              fechaVencimiento: form.fechaVencimiento ? new Date(form.fechaVencimiento).toISOString() : undefined,
            }
      ),
    });
    const data = await res.json();
    setCargando(false);

    if (!res.ok) {
      setError(data.error ?? "Error al registrar el pago");
      return;
    }

    setAlumno(null);
    setAlumno(null);
    setForm({ alumnoId: "", concepto: "", monto: "", fechaVencimiento: "", cuotas: "1" });
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-institucional-100 rounded-card p-5 flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-[180px]">
        <BuscadorAlumno valor={alumno} onChange={(a) => { setAlumno(a); setForm((f) => ({ ...f, alumnoId: a?.id ?? "" })); }} />
      </div>
      <div className="flex-1 min-w-[160px]">
        <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">Concepto</label>
        <input
          required
          value={form.concepto}
          onChange={(e) => setForm({ ...form, concepto: e.target.value })}
          placeholder="Cuota 1, matrícula..."
          className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
      </div>
      <div className="w-28">
        <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">
          {Number(form.cuotas) > 1 ? "Monto total" : "Monto"}
        </label>
        <input
          required
          type="number"
          min={0}
          value={form.monto}
          onChange={(e) => setForm({ ...form, monto: e.target.value })}
          className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
      </div>
      <div className="w-20">
        <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">Cuotas</label>
        <input
          type="number"
          min={1}
          max={24}
          value={form.cuotas}
          onChange={(e) => setForm({ ...form, cuotas: e.target.value })}
          className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
      </div>
      <div className="w-40">
        <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">
          {Number(form.cuotas) > 1 ? "1.ª cuota vence" : "Vencimiento"}
        </label>
        <input
          type="date"
          value={form.fechaVencimiento}
          onChange={(e) => setForm({ ...form, fechaVencimiento: e.target.value })}
          className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
      </div>

      <button
        type="submit"
        disabled={cargando}
        className="flex items-center gap-2 rounded-card bg-institucional-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-institucional-800 disabled:opacity-50"
      >
        {cargando ? <Loader2 size={15} className="animate-spin" /> : <Wallet size={15} />}
        Registrar
      </button>

      {error && <p className="text-sm text-peligro w-full">{error}</p>}
    </form>
  );
}
