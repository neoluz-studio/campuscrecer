"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface Curso {
  id: string;
  nombre: string;
}

export function NuevoAlumnoForm({ cursos }: { cursos: Curso[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ nombre: "", apellido: "", email: "", dni: "", telefono: "", localidad: "", provincia: "Buenos Aires", whatsappConsentimiento: false });
  const [cursoIds, setCursoIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [credenciales, setCredenciales] = useState<{ username: string; passwordTemporal: string } | null>(null);

  function toggleCurso(id: string) {
    setCursoIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);

    const res = await fetch("/api/alumnos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, cursoIds }),
    });
    const data = await res.json();
    setCargando(false);

    if (!res.ok) {
      setError(data.error ?? "Error al crear el alumno");
      return;
    }

    setCredenciales(data.credenciales);
  }

  if (credenciales) {
    return (
      <div className="bg-white border border-institucional-100 rounded-card p-6">
        <h3 className="font-display text-lg text-institucional-950 mb-2">Alumno creado correctamente</h3>
        <p className="text-sm text-institucional-700/70 mb-4">
          Entregale estas credenciales al alumno. La contraseña es temporal y deberá cambiarla en su primer ingreso.
        </p>
        <div className="bg-institucional-50 rounded-card p-4 space-y-2 mb-5">
          <div className="flex justify-between text-sm">
            <span className="text-institucional-700/60">Usuario</span>
            <span className="font-mono font-medium text-institucional-950">{credenciales.username}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-institucional-700/60">Contraseña temporal</span>
            <span className="font-mono font-medium text-institucional-950">{credenciales.passwordTemporal}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.push("/admin/alumnos")}
            className="rounded-card bg-institucional-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-institucional-800"
          >
            Ir al listado
          </button>
          <button
            onClick={() => {
              setCredenciales(null);
              setForm({ nombre: "", apellido: "", email: "", dni: "", telefono: "", localidad: "", provincia: "Buenos Aires", whatsappConsentimiento: false });
              setCursoIds([]);
            }}
            className="rounded-card border border-institucional-100 text-institucional-900 text-sm font-medium px-4 py-2.5 hover:bg-institucional-50"
          >
            Cargar otro alumno
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-institucional-100 rounded-card p-6 space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-1.5">Nombre</label>
          <input
            required
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-1.5">Apellido</label>
          <input
            required
            value={form.apellido}
            onChange={(e) => setForm({ ...form, apellido: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-institucional-900 mb-1.5">Email</label>
        <input
          required
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-1.5">DNI</label>
          <input
            required
            value={form.dni}
            onChange={(e) => setForm({ ...form, dni: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-1.5">Teléfono (opcional)</label>
          <input
            value={form.telefono}
            onChange={(e) => setForm({ ...form, telefono: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-1.5">Localidad</label>
          <input
            required
            value={form.localidad}
            onChange={(e) => setForm({ ...form, localidad: e.target.value })}
            placeholder="Berazategui"
            className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-1.5">Provincia</label>
          <input
            required
            value={form.provincia}
            onChange={(e) => setForm({ ...form, provincia: e.target.value })}
            className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
          />
        </div>
      </div>

      <label className="flex items-start gap-3 rounded-card bg-gris-50 p-3.5 cursor-pointer">
        <input
          type="checkbox"
          checked={form.whatsappConsentimiento}
          onChange={(e) => setForm({ ...form, whatsappConsentimiento: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-turquesa-600"
        />
        <span className="text-sm text-gris-800">
          El alumno aceptó recibir avisos por WhatsApp
          <span className="block text-xs text-gris-500 mt-0.5">Requiere un teléfono celular válido. Marcalo solo si te lo confirmó.</span>
        </span>
      </label>

      {cursos.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-institucional-900 mb-2">Inscribir en curso(s)</label>
          <div className="space-y-1.5 max-h-40 overflow-y-auto scrollbar-fina border border-institucional-100 rounded-card p-3">
            {cursos.map((curso) => (
              <label key={curso.id} className="flex items-center gap-2 text-sm text-institucional-900">
                <input type="checkbox" checked={cursoIds.includes(curso.id)} onChange={() => toggleCurso(curso.id)} />
                {curso.nombre}
              </label>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-card bg-peligro/10 border border-peligro/20 px-3.5 py-2.5 text-sm text-peligro">{error}</div>
      )}

      <button
        type="submit"
        disabled={cargando}
        className="flex items-center gap-2 rounded-card bg-institucional-900 text-white text-sm font-medium px-5 py-2.5 hover:bg-institucional-800 disabled:opacity-60"
      >
        {cargando && <Loader2 size={16} className="animate-spin" />}
        {cargando ? "Creando..." : "Crear alumno"}
      </button>
    </form>
  );
}
