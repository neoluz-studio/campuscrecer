"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BuscadorAlumno, type AlumnoBusqueda } from "@/components/ui/BuscadorAlumno";
import { IdCard, Loader2 } from "lucide-react";

export function EmitirCarnetForm() {
  const router = useRouter();
  const [alumno, setAlumno] = useState<AlumnoBusqueda | null>(null);
  const alumnoId = alumno?.id ?? "";
  const [cursoId, setCursoId] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!alumnoId || !cursoId) return;
    setCargando(true);
    setError(null);

    const res = await fetch("/api/carnets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alumnoId, cursoId }),
    });
    const data = await res.json();
    setCargando(false);

    if (!res.ok) {
      setError(data.error ?? "Error al emitir el carnet");
      return;
    }

    setAlumno(null);
    setCursoId("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-institucional-100 rounded-card p-5 flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-[200px]">
        <BuscadorAlumno valor={alumno} onChange={(a) => { setAlumno(a); setCursoId(""); }} />
      </div>

      <div className="flex-1 min-w-[200px]">
        <label className="block text-xs font-medium text-institucional-700/70 mb-1.5">Curso</label>
        <select
          value={cursoId}
          onChange={(e) => setCursoId(e.target.value)}
          disabled={!alumno}
          className="w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60 disabled:opacity-50"
        >
          <option value="">Seleccionar curso...</option>
          {alumno?.cursos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        disabled={cargando || !alumnoId || !cursoId}
        className="flex items-center gap-2 rounded-card bg-institucional-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-institucional-800 disabled:opacity-50"
      >
        {cargando ? <Loader2 size={15} className="animate-spin" /> : <IdCard size={15} />}
        Emitir carnet
      </button>

      {error && <p className="text-sm text-peligro w-full">{error}</p>}
      {alumno && alumno.cursos.length === 0 && (
        <p className="text-xs text-alerta w-full">Este alumno no tiene cursos asignados todavía.</p>
      )}
    </form>
  );
}
