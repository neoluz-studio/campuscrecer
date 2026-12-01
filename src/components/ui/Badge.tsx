import { cn } from "@/lib/utils";

type Tono = "exito" | "alerta" | "peligro" | "neutro" | "info";

const ESTILOS: Record<Tono, string> = {
  exito: "bg-exito/10 text-exito",
  alerta: "bg-alerta/10 text-alerta",
  peligro: "bg-peligro/10 text-peligro",
  neutro: "bg-gris-100 text-gris-700",
  info: "bg-celeste-100 text-celeste-700",
};

export function Badge({ children, tono = "neutro" }: { children: React.ReactNode; tono?: Tono }) {
  return (
    <span className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium", ESTILOS[tono])}>
      {children}
    </span>
  );
}

/** Mapea estados de dominio a un tono visual consistente en toda la app. */
export function tonoDeEstado(estado: string): Tono {
  const mapa: Record<string, Tono> = {
    ACTIVO: "exito",
    ACTIVA: "exito",
    COMPLETO: "exito",
    PUBLICADO: "exito",
    PENDIENTE: "alerta",
    PARCIAL: "alerta",
    PAUSADO: "alerta",
    PAUSADA: "alerta",
    BORRADOR: "alerta",
    SUSPENDIDO: "peligro",
    BLOQUEADO: "peligro",
    VENCIDO: "peligro",
    VENCIDA: "peligro",
    CANCELADA: "peligro",
    ARCHIVADO: "neutro",
    FINALIZADA: "info",
    ENVIADA: "exito",
    LEIDA: "exito",
    APROBADO: "exito",
    PRESENTADO: "info",
    FALLIDA: "peligro",
    RECHAZADO: "peligro",
    DESAPROBADO: "peligro",
    AUSENTE: "alerta",
    PROGRAMADA: "info",
    EN_CURSO: "exito",
  };
  return mapa[estado] ?? "neutro";
}
