"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function MarcarCompletada({ claseId, completadaInicial }: { claseId: string; completadaInicial: boolean }) {
  const [completada, setCompletada] = useState(completadaInicial);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function alternar() {
    const nuevoValor = !completada;
    setCompletada(nuevoValor);
    startTransition(async () => {
      const res = await fetch("/api/progreso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claseId, completado: nuevoValor }),
      });
      if (!res.ok) {
        setCompletada(!nuevoValor); // revertir en caso de error
        return;
      }
      router.refresh();
    });
  }

  return (
    <button
      onClick={alternar}
      disabled={isPending}
      className={cn(
        "flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-full transition-colors shrink-0",
        completada ? "bg-exito/10 text-exito" : "bg-institucional-100 text-institucional-700/70 hover:bg-institucional-100/70"
      )}
    >
      {isPending ? <Loader2 size={13} className="animate-spin" /> : completada ? <CheckCircle2 size={13} /> : <Circle size={13} />}
      {completada ? "Completada" : "Marcar como vista"}
    </button>
  );
}
