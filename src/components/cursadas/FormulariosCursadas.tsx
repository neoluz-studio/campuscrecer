"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

const INPUT = "w-full rounded-card border border-institucional-100 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60";
const LABEL = "block text-xs font-medium text-institucional-700/70 mb-1.5";
const BOTON = "flex items-center gap-2 rounded-card bg-institucional-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-institucional-800 disabled:opacity-50";

interface Opcion {
  id: string;
  nombre: string;
}

async function enviar(url: string, body: unknown, metodo = "POST") {
  const res = await fetch(url, { method: metodo, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export function NuevaSedeForm() {
  const router = useRouter();
  const [f, setF] = useState({ nombre: "", localidad: "", provincia: "Buenos Aires", direccion: "" });
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError(null);
    const r = await enviar("/api/sedes", { ...f, direccion: f.direccion || undefined });
    setCargando(false);
    if (!r.ok) return setError(r.data.error ?? "No se pudo crear la sede");
    setF({ nombre: "", localidad: "", provincia: f.provincia, direccion: "" });
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      {(["nombre", "localidad", "provincia", "direccion"] as const).map((k) => (
        <div key={k} className="flex-1 min-w-[140px]">
          <label className={LABEL}>{k === "direccion" ? "Dirección (opcional)" : k[0].toUpperCase() + k.slice(1)}</label>
          <input className={INPUT} required={k !== "direccion"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        </div>
      ))}
      <button className={BOTON} disabled={cargando}>
        {cargando && <Loader2 size={15} className="animate-spin" />} Agregar sede
      </button>
      {error && <p className="text-sm text-peligro w-full">{error}</p>}
    </form>
  );
}

export function NuevaCursadaForm({ cursos, sedes, profesores }: { cursos: Opcion[]; sedes: Opcion[]; profesores: Opcion[] }) {
  const router = useRouter();
  const [f, setF] = useState({ cursoId: "", sedeId: "", profesorId: "", fechaTeoria: "", fechaPractica: "", cupo: "" });
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError(null);
    const r = await enviar("/api/cursadas", {
      cursoId: f.cursoId,
      sedeId: f.sedeId,
      profesorId: f.profesorId || null,
      fechaTeoria: f.fechaTeoria ? new Date(f.fechaTeoria).toISOString() : null,
      fechaPractica: f.fechaPractica ? new Date(f.fechaPractica).toISOString() : null,
      cupo: f.cupo ? Number(f.cupo) : null,
    });
    setCargando(false);
    if (!r.ok) return setError(r.data.error ?? "No se pudo crear la cursada");
    setF({ cursoId: "", sedeId: "", profesorId: "", fechaTeoria: "", fechaPractica: "", cupo: "" });
    router.refresh();
  }

  const select = (k: "cursoId" | "sedeId" | "profesorId", etiqueta: string, lista: Opcion[], requerido: boolean) => (
    <div className="flex-1 min-w-[170px]">
      <label className={LABEL}>{etiqueta}</label>
      <select className={INPUT} required={requerido} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
        <option value="">{requerido ? "Seleccionar..." : "Sin asignar"}</option>
        {lista.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nombre}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      {select("cursoId", "Curso", cursos, true)}
      {select("sedeId", "Sede", sedes, true)}
      {select("profesorId", "Profesor", profesores, false)}
      <div className="min-w-[190px]">
        <label className={LABEL}>Teoría</label>
        <input type="datetime-local" className={INPUT} value={f.fechaTeoria} onChange={(e) => setF({ ...f, fechaTeoria: e.target.value })} />
      </div>
      <div className="min-w-[190px]">
        <label className={LABEL}>Práctica</label>
        <input type="datetime-local" className={INPUT} value={f.fechaPractica} onChange={(e) => setF({ ...f, fechaPractica: e.target.value })} />
      </div>
      <div className="w-24">
        <label className={LABEL}>Cupo</label>
        <input type="number" min={1} max={500} className={INPUT} value={f.cupo} onChange={(e) => setF({ ...f, cupo: e.target.value })} />
      </div>
      <button className={BOTON} disabled={cargando}>
        {cargando && <Loader2 size={15} className="animate-spin" />} Crear cursada
      </button>
      {error && <p className="text-sm text-peligro w-full">{error}</p>}
    </form>
  );
}

export function InscribirForm({ cursadaId }: { cursadaId: string }) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tono: "ok" | "error"; texto: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setMensaje(null);
    const dnis = texto.split(/[\s,;]+/).filter(Boolean);
    const r = await enviar(`/api/cursadas/${cursadaId}/inscribir`, { dnis });
    setCargando(false);
    if (!r.ok) return setMensaje({ tono: "error", texto: r.data.error ?? "No se pudo inscribir" });

    const partes = [`${r.data.inscriptos} inscripto(s)`];
    if (r.data.yaInscriptos.length) partes.push(`ya estaban: ${r.data.yaInscriptos.join(", ")}`);
    if (r.data.noEncontrados.length) partes.push(`no encontrados: ${r.data.noEncontrados.join(", ")}`);
    if (r.data.sinCupo.length) partes.push(`sin cupo: ${r.data.sinCupo.join(", ")}`);
    setMensaje({ tono: r.data.noEncontrados.length || r.data.sinCupo.length ? "error" : "ok", texto: partes.join(" · ") });
    setTexto("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={LABEL}>DNI de los alumnos (separados por coma, espacio o salto de línea)</label>
        <textarea className={INPUT} rows={2} required value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="30111222, 30333444" />
      </div>
      <button className={BOTON} disabled={cargando}>
        {cargando && <Loader2 size={15} className="animate-spin" />} Inscribir y avisar
      </button>
      {mensaje && <p className={`text-sm ${mensaje.tono === "ok" ? "text-exito" : "text-peligro"}`}>{mensaje.texto}</p>}
    </form>
  );
}

export function EstadoCursadaSelect({ cursadaId, estado }: { cursadaId: string; estado: string }) {
  const router = useRouter();
  const [valor, setValor] = useState(estado);
  async function cambiar(nuevo: string) {
    setValor(nuevo);
    await enviar(`/api/cursadas/${cursadaId}`, { estado: nuevo }, "PATCH");
    router.refresh();
  }
  return (
    <select className={INPUT + " w-auto"} value={valor} onChange={(e) => cambiar(e.target.value)} aria-label="Estado de la cursada">
      <option value="PROGRAMADA">Programada</option>
      <option value="EN_CURSO">En curso</option>
      <option value="FINALIZADA">Finalizada</option>
      <option value="CANCELADA">Cancelada</option>
    </select>
  );
}
