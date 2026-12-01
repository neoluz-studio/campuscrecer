import Link from "next/link";
import { diasHasta, formatoFecha } from "@/lib/fechas";
import { Logo } from "./Logo";

const DIA_MS = 86_400_000;
const R = 34;
const LARGO = 2 * Math.PI * R;

/**
 * Carnet digital del alumno. El anillo muestra cuánta vigencia le queda:
 * se va vaciando con los días y cambia de color cuando conviene renovar.
 */
export function CarnetDigital(p: {
  nombre: string;
  curso: string;
  codigo: string;
  emision: Date;
  vencimiento: Date | null;
  estado: string;
}) {
  const dias = p.vencimiento ? diasHasta(p.vencimiento) : null;
  const vencido = p.estado === "VENCIDO" || (dias !== null && dias < 0);
  const total = p.vencimiento ? Math.max((p.vencimiento.getTime() - p.emision.getTime()) / DIA_MS, 1) : 1;
  const fraccion = vencido || dias === null ? (vencido ? 0 : 1) : Math.min(Math.max(dias / total, 0), 1);
  const resto = LARGO * (1 - fraccion);
  const color = vencido || (dias !== null && dias <= 7) ? "#FFB4A8" : dias !== null && dias <= 30 ? "#FFE08A" : "#FFFFFF";

  return (
    <article className="relative overflow-hidden rounded-hoja bg-gradient-to-br from-celeste-500 via-turquesa-500 to-turquesa-700 text-white p-6 shadow-flotante">
      <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10" />
      <div className="absolute right-24 -bottom-16 h-40 w-40 rounded-[45%_55%_60%_40%] bg-white/10" />

      <div className="relative flex items-center gap-2.5">
        <Logo size={30} />
        <span className="font-display text-sm font-semibold">Crecer Instituto</span>
        <span className="ml-auto rounded-full bg-white/20 px-3 py-1 text-xs font-medium">{vencido ? "Vencido" : p.estado === "SUSPENDIDO" ? "Suspendido" : "Vigente"}</span>
      </div>

      <div className="relative mt-7 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display text-2xl font-semibold leading-tight">{p.nombre}</p>
          <p className="mt-1 text-white/85 text-sm">{p.curso}</p>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
            <div><dt className="text-white/65">Emitido</dt><dd className="font-medium">{formatoFecha(p.emision)}</dd></div>
            {p.vencimiento && <div><dt className="text-white/65">Vence</dt><dd className="font-medium">{formatoFecha(p.vencimiento)}</dd></div>}
          </dl>
        </div>

        <div className="relative h-[88px] w-[88px] shrink-0" role="img" aria-label={vencido ? "Carnet vencido" : dias !== null ? `Faltan ${dias} días para el vencimiento` : "Sin vencimiento"}>
          <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90">
            <circle cx="44" cy="44" r={R} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="7" />
            <circle
              cx="44" cy="44" r={R} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
              strokeDasharray={LARGO}
              style={{ strokeDashoffset: resto, ["--largo" as string]: LARGO, ["--resto" as string]: resto }}
              className="animate-trazo"
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center leading-none">
            {vencido ? (
              <span className="text-[11px] font-semibold">Vencido</span>
            ) : dias !== null ? (
              <span><span className="font-display text-xl font-semibold tabular-nums">{dias}</span><span className="block text-[10px] text-white/75 mt-0.5">días</span></span>
            ) : (
              <span className="text-[11px] font-semibold">Sin<br />vencimiento</span>
            )}
          </div>
        </div>
      </div>

      <div className="relative mt-5 pt-4 border-t border-white/20 flex items-center justify-between gap-3 text-xs">
        <span className="text-white/70">Código <span className="font-mono text-white">{p.codigo}</span></span>
        <Link href={`/verificar/${p.codigo}`} className="rounded-full bg-white/20 px-3 py-1.5 font-medium hover:bg-white/30 transition-colors">Ver validación pública</Link>
      </div>
    </article>
  );
}
