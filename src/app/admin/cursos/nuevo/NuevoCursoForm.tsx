"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface Profesor {
  id: string;
  nombre: string;
}

export function NuevoCursoForm({ profesores }: { profesores: Profesor[] }) {
  const router = useRouter();
  const [form, setForm] = useState({
    nombre: "",
    descripcion: "",
    imagenUrl: "",
    duracionHoras: "",
    precio: "",
    profesorId: "",
    estado: "BORRADOR",
  });
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);

    const res = await fetch("/api/cursos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        duracionHoras: form.duracionHoras ? Number(form.duracionHoras) : undefined,
        precio: form.precio ? Number(form.precio) : undefined,
        profesorId: form.profesorId || null,
      }),
    });
    const data = await res.json();
    setCargando(false);

    if (!res.ok) {
      setError(data.error ?? "Error al crear el curso");
      return;
    }

    router.push(`/admin/cursos/${data.curso.id}`);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-institucional-100 rounded-card p-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-institucional-900 mb-1.5">Nombre del curso</label>
        <input
          required
          value={form.nombre}
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
          className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-institucional-900 mb-1.5">Descripción</label>
        <textarea
          required
          rows={3}
          value={form.descripcion}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-institucional-900 mb-1.5">Imagen (URL, opcional)</label>
        <input
          value={form.imagenUrl}
          onChange={(e) => setForm({ ...form, imagenUrl: e.target.value })}
          placeholder="https://..."
          className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-1.5">Duración (hs)</label>
          <input
            type="number"
            min={1}
            value={form.duracionHoras}
            onChange={(e) => setForm({ ...form, duracionHoras: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-1.5">Precio (opcional)</label>
          <input
            type="number"
            min={0}
            value={form.precio}
            onChange={(e) => setForm({ ...form, precio: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-institucional-900 mb-1.5">Profesor asignado</label>
        <select
          value={form.profesorId}
          onChange={(e) => setForm({ ...form, profesorId: e.target.value })}
          className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        >
          <option value="">Sin asignar</option>
          {profesores.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-institucional-900 mb-1.5">Estado</label>
        <select
          value={form.estado}
          onChange={(e) => setForm({ ...form, estado: e.target.value })}
          className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        >
          <option value="BORRADOR">Borrador</option>
          <option value="PUBLICADO">Publicado</option>
        </select>
      </div>

      {error && (
        <div className="rounded-card bg-peligro/10 border border-peligro/20 px-3.5 py-2.5 text-sm text-peligro">{error}</div>
      )}

      <button
        type="submit"
        disabled={cargando}
        className="flex items-center gap-2 rounded-card bg-institucional-900 text-white text-sm font-medium px-5 py-2.5 hover:bg-institucional-800 disabled:opacity-60"
      >
        {cargando && <Loader2 size={16} className="animate-spin" />}
        {cargando ? "Creando..." : "Crear curso"}
      </button>
    </form>
  );
}
