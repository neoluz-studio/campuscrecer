"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";

export interface AlumnoBusqueda {
  id: string;
  nombre: string;
  dni: string;
  localidad: string | null;
  cursos: { id: string; nombre: string }[];
}

/**
 * Selector de alumno con búsqueda mientras se escribe. Reemplaza a los desplegables con TODOS los
 * alumnos, que con miles de registros hacían pesadas las pantallas. Se maneja con teclado
 * (flechas, Enter, Escape) y funciona con lectores de pantalla.
 */
export function BuscadorAlumno({ valor, onChange, etiqueta = "Alumno" }: { valor: AlumnoBusqueda | null; onChange: (a: AlumnoBusqueda | null) => void; etiqueta?: string }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [resultados, setResultados] = useState<AlumnoBusqueda[]>([]);
  const [cargando, setCargando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResultados([]);
      return;
    }
    const control = new AbortController();
    const espera = setTimeout(async () => {
      setCargando(true);
      try {
        const res = await fetch(`/api/alumnos/buscar?q=${encodeURIComponent(q.trim())}`, { signal: control.signal });
        if (res.ok) {
          setResultados((await res.json()).alumnos);
          setActivo(0);
        }
      } catch {
        /* búsqueda cancelada por una más nueva */
      } finally {
        if (!control.signal.aborted) setCargando(false);
      }
    }, 250);
    return () => {
      clearTimeout(espera);
      control.abort();
    };
  }, [q]);

  useEffect(() => {
    const fuera = (e: MouseEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, []);

  function elegir(a: AlumnoBusqueda) {
    onChange(a);
    setQ("");
    setResultados([]);
    setAbierto(false);
  }

  const etiquetaClase = "block text-xs font-medium text-gris-600 mb-1.5";

  if (valor) {
    return (
      <div>
        <span className={etiquetaClase}>{etiqueta}</span>
        <div className="flex items-center justify-between gap-2 rounded-card border border-turquesa-200 bg-turquesa-50 px-3.5 py-2.5 text-sm">
          <span className="min-w-0 truncate">
            <span className="font-semibold text-gris-900">{valor.nombre}</span>
            <span className="text-gris-600"> · DNI {valor.dni}</span>
          </span>
          <button type="button" onClick={() => onChange(null)} className="shrink-0 rounded-full p-1 text-gris-600 hover:bg-white" aria-label="Cambiar alumno">
            <X size={15} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={contenedor} className="relative">
      <label htmlFor={id} className={etiquetaClase}>{etiqueta}</label>
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-400" />
        <input
          id={id}
          role="combobox"
          aria-expanded={abierto && resultados.length > 0}
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          autoComplete="off"
          value={q}
          placeholder="Nombre, apellido o DNI"
          onChange={(e) => {
            setQ(e.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActivo((i) => Math.min(i + 1, resultados.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActivo((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && abierto && resultados[activo]) {
              e.preventDefault();
              elegir(resultados[activo]);
            } else if (e.key === "Escape") setAbierto(false);
          }}
          className="w-full rounded-card border border-gris-200 bg-white pl-9 pr-9 py-2.5 text-sm focus:outline-none focus:ring-4 focus:ring-turquesa-500/15 focus:border-turquesa-500"
        />
        {cargando && <Loader2 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-gris-400" />}
      </div>

      {abierto && q.trim().length >= 2 && (
        <ul id={`${id}-lista`} role="listbox" className="absolute z-20 mt-1.5 w-full max-h-72 overflow-y-auto rounded-card border border-gris-100 bg-white shadow-flotante">
          {resultados.map((a, i) => (
            <li key={a.id} role="option" aria-selected={i === activo}>
              <button
                type="button"
                onClick={() => elegir(a)}
                onMouseEnter={() => setActivo(i)}
                className={`w-full text-left px-3.5 py-2.5 text-sm ${i === activo ? "bg-turquesa-50" : ""}`}
              >
                <span className="font-medium text-gris-900">{a.nombre}</span>
                <span className="block text-xs text-gris-500">DNI {a.dni}{a.localidad ? ` · ${a.localidad}` : ""}</span>
              </button>
            </li>
          ))}
          {!cargando && resultados.length === 0 && <li className="px-3.5 py-3 text-sm text-gris-500">Sin resultados</li>}
        </ul>
      )}
    </div>
  );
}
