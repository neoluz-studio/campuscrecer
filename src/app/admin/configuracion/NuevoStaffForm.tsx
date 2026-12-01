"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Loader2 } from "lucide-react";

export function NuevoStaffForm() {
  const router = useRouter();
  const [form, setForm] = useState({ nombre: "", apellido: "", email: "", role: "ADMIN" });
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credenciales, setCredenciales] = useState<{ username: string; passwordTemporal: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError(null);

    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setCargando(false);

    if (!res.ok) {
      setError(data.error ?? "Error al crear el usuario");
      return;
    }

    setCredenciales(data.credenciales);
    setForm({ nombre: "", apellido: "", email: "", role: "ADMIN" });
    router.refresh();
  }

  return (
    <div className="bg-white border border-institucional-100 rounded-card p-5">
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">Nombre</label>
          <input
            required
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">Apellido</label>
          <input
            required
            value={form.apellido}
            onChange={(e) => setForm({ ...form, apellido: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">Email</label>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
        <div className="w-40">
          <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">Rol</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          >
            <option value="ADMIN">Administrador</option>
            <option value="PROFESOR">Profesor</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={cargando}
          className="flex items-center gap-2 rounded-card bg-institucional-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-institucional-800 disabled:opacity-50"
        >
          {cargando ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />}
          Crear cuenta
        </button>
      </form>

      {error && <p className="text-sm text-peligro mt-3">{error}</p>}

      {credenciales && (
        <div className="mt-4 bg-institucional-50 rounded-card p-4 flex items-center justify-between text-sm">
          <span className="text-institucional-700/70">
            Credenciales generadas — entregalas de forma segura:
          </span>
          <span className="font-mono font-medium text-institucional-950">
            {credenciales.username} / {credenciales.passwordTemporal}
          </span>
        </div>
      )}
    </div>
  );
}
