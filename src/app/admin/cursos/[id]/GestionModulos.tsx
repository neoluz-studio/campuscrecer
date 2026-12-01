"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, ChevronDown, ChevronRight, Video, FileText } from "lucide-react";

interface Clase {
  id: string;
  titulo: string;
  videoUrl: string | null;
  contenidoTexto: string | null;
}

interface Modulo {
  id: string;
  titulo: string;
  clases: Clase[];
}

export function GestionModulos({ cursoId, modulosIniciales }: { cursoId: string; modulosIniciales: Modulo[] }) {
  const router = useRouter();
  const [nuevoModulo, setNuevoModulo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [expandido, setExpandido] = useState<string | null>(modulosIniciales[0]?.id ?? null);

  async function agregarModulo(e: React.FormEvent) {
    e.preventDefault();
    if (!nuevoModulo.trim()) return;
    setCargando(true);
    await fetch(`/api/cursos/${cursoId}/modulos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titulo: nuevoModulo }),
    });
    setNuevoModulo("");
    setCargando(false);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {modulosIniciales.map((modulo) => (
        <div key={modulo.id} className="bg-white border border-institucional-100 rounded-card overflow-hidden">
          <button
            onClick={() => setExpandido(expandido === modulo.id ? null : modulo.id)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-left"
          >
            <span className="font-medium text-institucional-950 text-sm">{modulo.titulo}</span>
            <div className="flex items-center gap-3">
              <span className="text-xs text-institucional-700/50">{modulo.clases.length} clase(s)</span>
              {expandido === modulo.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </div>
          </button>

          {expandido === modulo.id && (
            <div className="border-t border-institucional-100 px-5 py-4 space-y-3">
              {modulo.clases.map((clase) => (
                <div key={clase.id} className="flex items-center gap-2 text-sm text-institucional-800 pl-2">
                  {clase.videoUrl ? <Video size={14} className="text-acento-600" /> : <FileText size={14} className="text-institucional-700/50" />}
                  {clase.titulo}
                </div>
              ))}
              <NuevaClaseForm moduloId={modulo.id} onCreada={() => router.refresh()} />
            </div>
          )}
        </div>
      ))}

      <form onSubmit={agregarModulo} className="flex gap-2">
        <input
          value={nuevoModulo}
          onChange={(e) => setNuevoModulo(e.target.value)}
          placeholder="Nombre del nuevo módulo (ej: Módulo 1 - Introducción)"
          className="flex-1 rounded-card border border-institucional-100 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
        />
        <button
          type="submit"
          disabled={cargando}
          className="flex items-center gap-1.5 rounded-card bg-institucional-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-institucional-800 disabled:opacity-60 shrink-0"
        >
          <Plus size={15} /> Agregar módulo
        </button>
      </form>
    </div>
  );
}

function NuevaClaseForm({ moduloId, onCreada }: { moduloId: string; onCreada: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!titulo.trim()) return;
    setCargando(true);
    await fetch(`/api/modulos/${moduloId}/clases`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titulo, videoUrl, contenidoTexto: texto }),
    });
    setCargando(false);
    setTitulo("");
    setVideoUrl("");
    setTexto("");
    setAbierto(false);
    onCreada();
  }

  if (!abierto) {
    return (
      <button onClick={() => setAbierto(true)} className="text-sm text-acento-600 hover:text-acento-600/80 font-medium pl-2">
        + Agregar clase
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 bg-institucional-50 rounded-card p-3">
      <input
        autoFocus
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        placeholder="Título de la clase"
        className="w-full rounded-lg border border-institucional-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
      />
      <input
        value={videoUrl}
        onChange={(e) => setVideoUrl(e.target.value)}
        placeholder="URL del video (opcional)"
        className="w-full rounded-lg border border-institucional-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
      />
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Contenido de texto (opcional)"
        rows={2}
        className="w-full rounded-lg border border-institucional-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={cargando}
          className="rounded-lg bg-institucional-900 text-white text-xs font-medium px-3 py-1.5 hover:bg-institucional-800"
        >
          Guardar clase
        </button>
        <button type="button" onClick={() => setAbierto(false)} className="text-xs text-institucional-700/60">
          Cancelar
        </button>
      </div>
    </form>
  );
}
