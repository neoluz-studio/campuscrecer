import { cn } from "@/lib/utils";
import { Contador } from "./Contador";

type Tono = "turquesa" | "celeste" | "alerta" | "peligro" | "gris";

const ICONO: Record<Tono, string> = {
  turquesa: "bg-turquesa-100 text-turquesa-700",
  celeste: "bg-celeste-100 text-celeste-700",
  alerta: "bg-alerta/10 text-alerta",
  peligro: "bg-peligro/10 text-peligro",
  gris: "bg-gris-100 text-gris-600",
};

export function StatCard({
  etiqueta,
  valor,
  icono: Icono,
  detalle,
  tono = "turquesa",
}: {
  etiqueta: string;
  valor: string | number;
  icono: React.ElementType;
  detalle?: string;
  tono?: Tono;
}) {
  return (
    <div className="bg-white border border-gris-100 rounded-card shadow-suave p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-gris-600">{etiqueta}</p>
        <p className="font-display text-3xl font-semibold text-gris-950 mt-1 tabular-nums">
          {typeof valor === "number" ? <Contador valor={valor} /> : valor}
        </p>
        {detalle && <p className="text-xs text-gris-500 mt-1">{detalle}</p>}
      </div>
      <div className={cn("h-11 w-11 shrink-0 rounded-[14px_14px_14px_5px] grid place-items-center", ICONO[tono])}>
        <Icono size={20} />
      </div>
    </div>
  );
}
