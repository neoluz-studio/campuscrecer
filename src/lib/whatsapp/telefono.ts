/**
 * Normalización de teléfonos argentinos para WhatsApp.
 * Formato interno canónico: "549" + característica + número (13 dígitos, ej. 5491123456789).
 * Acepta como los escribe la gente: +54 9 11 2345-6789, 011 15 2345-6789, 15-2345-6789 (con área), etc.
 */
export function normalizarTelefonoAR(entrada: string | null | undefined): string | null {
  if (!entrada) return null;
  let d = entrada.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);

  let resto: string;
  if (d.startsWith("54")) {
    resto = d.slice(2);
    if (resto.startsWith("9") && resto.length === 11) resto = resto.slice(1); // 549...
  } else {
    resto = d;
  }

  if (resto.startsWith("0")) resto = resto.slice(1); // prefijo troncal (011, 0221...)

  // Prefijo "15" de celular: va después de la característica (2, 3 o 4 dígitos)
  if (resto.length === 12) {
    for (const largo of [2, 3, 4]) {
      if (resto.slice(largo, largo + 2) === "15") {
        resto = resto.slice(0, largo) + resto.slice(largo + 2);
        break;
      }
    }
  }

  // Características argentinas: 11 (AMBA) o 2xx / 3xx (resto del país). El "15" es el prefijo de celular, no un área.
  if (!/^(?:11\d{8}|[23]\d{9})$/.test(resto)) return null;
  return `549${resto}`;
}

/** Las dos formas con las que WhatsApp puede devolver el mismo número (con y sin el 9). */
export function variantesTelefono(wa: string): string[] {
  const n = wa.replace(/\D/g, "");
  const nacional = n.replace(/^549?/, "");
  return Array.from(new Set([`549${nacional}`, `54${nacional}`, n]));
}

/** Formato con el que se envía a Meta (configurable por si el operador/Meta lo exige distinto). */
export function formatoEnvio(canonico: string): string {
  if (process.env.WHATSAPP_AR_FORMATO === "sin9") return canonico.replace(/^549/, "54");
  return canonico;
}

/** Para mostrar: +54 9 11 2345-6789 (la agrupación es orientativa; el número guardado es el canónico). */
export function formatearTelefono(canonico: string | null | undefined): string {
  if (!canonico) return "—";
  const m = /^549((?:11\d{8})|(?:[23]\d{9}))$/.exec(canonico);
  if (!m) return canonico;
  const n = m[1];
  return n.startsWith("11") ? `+54 9 11 ${n.slice(2, 6)}-${n.slice(6)}` : `+54 9 ${n.slice(0, 3)} ${n.slice(3, 6)}-${n.slice(6)}`;
}
