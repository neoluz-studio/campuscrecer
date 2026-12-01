/** Argentina no usa horario de verano: UTC-3 fijo todo el año. */
export const ZONA = "America/Argentina/Buenos_Aires";
const MS_ART = 3 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

export const formatoFecha = (d: Date) => new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: ZONA }).format(d);
export const formatoFechaHora = (d: Date) =>
  new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeStyle: "short", timeZone: ZONA }).format(d);

/** Inicio y fin (en UTC) del día argentino que está `diasAdelante` días de hoy. */
export function rangoDiaART(diasAdelante = 0): [Date, Date] {
  const t = new Date(Date.now() - MS_ART);
  const inicio = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + diasAdelante) + MS_ART;
  return [new Date(inicio), new Date(inicio + DIA_MS - 1)];
}

/** Días enteros que faltan hasta `fecha` (negativo si ya pasó), contando por día argentino. */
export function diasHasta(fecha: Date): number {
  const [hoy] = rangoDiaART(0);
  const [objetivo] = (() => {
    const t = new Date(fecha.getTime() - MS_ART);
    const inicio = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) + MS_ART;
    return [new Date(inicio)];
  })();
  return Math.round((objetivo.getTime() - hoy.getTime()) / DIA_MS);
}
