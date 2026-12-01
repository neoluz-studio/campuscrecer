"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Resultado = "PENDIENTE" | "APROBADO" | "DESAPROBADO" | "AUSENTE";

const OPCIONES: Array<{ valor: Resultado; etiqueta: string }> = [
  { valor: "PENDIENTE", etiqueta: "Pendiente" },
  { valor: "APROBADO", etiqueta: "Aprobado" },
  { valor: "DESAPROBADO", etiqueta: "Desaprobado" },
  { valor: "AUSENTE", etiqueta: "Ausente" },
];

const COLOR: Record<Resultado, string> = {
  PENDIENTE: "bg-institucional-100 text-institucional-700",
  APROBADO: "bg-exito/10 text-exito",
  DESAPROBADO: "bg-peligro/10 text-peligro",
  AUSENTE: "bg-alerta/10 text-alerta",
};

/** Selector de resultado de una etapa. Lo usan administración y el profesor de la cursada. */
export function ResultadoSelect(props: {
  cursadaId: string;
  inscripcionId: string;
  etapa: "TEORIA" | "PRACTICA";
  valor: Resultado;
  bloqueado?: boolean;
}) {
  const router = useRouter();
  const [valor, setValor] = useState<Resultado>(props.valor);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cambiar(nuevo: Resultado) {
    const anterior = valor;
    setValor(nuevo);
    setCargando(true);
    setError(null);
    const res = await fetch(`/api/cursadas/${props.cursadaId}/resultados`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inscripcionId: props.inscripcionId, etapa: props.etapa, resultado: nuevo }),
    });
    setCargando(false);
    if (!res.ok) {
      setValor(anterior);
      setError((await res.json()).error ?? "No se pudo guardar");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <select
        value={valor}
        disabled={cargando || props.bloqueado}
        onChange={(e) => cambiar(e.target.value as Resultado)}
        aria-label={props.etapa === "TEORIA" ? "Resultado de teoría" : "Resultado de práctica"}
        className={`rounded-full px-3 py-1.5 text-xs font-medium border-0 focus:outline-none focus:ring-2 focus:ring-acento-500/60 disabled:opacity-70 ${COLOR[valor]}`}
      >
        {OPCIONES.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-peligro mt-1 max-w-[220px]">{error}</p>}
    </div>
  );
}
