/**
 * Política de contraseñas. Criterios actuales (NIST SP 800-63B): se prioriza el LARGO y se bloquean
 * contraseñas conocidas o derivadas de datos personales, en vez de exigir símbolos raros.
 */
export const LARGO_MINIMO = 10;
const LARGO_MAXIMO_BYTES = 72; // bcrypt ignora en silencio lo que pase de 72 bytes

// Raíces muy usadas (sin números finales ni símbolos). "Crecer2026!" se reduce a "crecer" y se rechaza.
const RAICES_PROHIBIDAS = new Set([
  "password", "contrasena", "contrasenia", "clave", "admin", "administrador", "usuario", "bienvenido", "bienvenida", "welcome",
  "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbn", "abcdef", "abcdefg", "abcdefgh", "letmein", "iloveyou", "monkey", "dragon",
  "crecer", "crecerinstituto", "institutocrecer", "instituto", "campus", "autoelevador", "autoelevadores", "carnet", "alumno", "profesor",
  "argentina", "buenosaires", "boca", "river", "bocajuniors", "riverplate", "messi", "maradona", "futbol", "football",
]);
const SECUENCIAS = ["0123456789", "1234567890", "9876543210", "abcdefghij", "qwertyuiop", "asdfghjklñ"];

export interface ContextoPassword {
  username?: string | null;
  email?: string | null;
  dni?: string | null;
  nombre?: string | null;
  apellido?: string | null;
  /** Contraseña vigente: la nueva no puede ser igual. */
  actual?: string;
}

const base = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

/** Devuelve el motivo del rechazo, o null si la contraseña es aceptable. */
export function validarPasswordNueva(password: string, ctx: ContextoPassword = {}): string | null {
  if (password.length < LARGO_MINIMO) return `Debe tener al menos ${LARGO_MINIMO} caracteres`;
  if (Buffer.byteLength(password, "utf8") > LARGO_MAXIMO_BYTES) return "Es demasiado larga (máximo 72 caracteres)";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Debe combinar letras y números";
  if (ctx.actual !== undefined && password === ctx.actual) return "La nueva contraseña debe ser distinta de la actual";

  const b = base(password);
  if (/^(.)\1+$/.test(b)) return "No puede ser un mismo carácter repetido";
  if (SECUENCIAS.some((s) => b.includes(s.slice(0, 8)))) return "No uses secuencias como 12345678 o qwertyui";

  const raiz = b.replace(/\d+$/, "");
  if (raiz.length >= 6 && new Set(raiz).size <= 2) return "Es demasiado simple o repetitiva";
  if (RAICES_PROHIBIDAS.has(raiz) || RAICES_PROHIBIDAS.has(b)) return "Es una contraseña demasiado común. Elegí otra";

  const personales = [ctx.username, ctx.email?.split("@")[0], ctx.nombre, ctx.apellido].map((v) => base(v ?? "")).filter((v) => v.length >= 4);
  if (personales.some((v) => b.includes(v))) return "No debe contener tu nombre, usuario o email";
  const dni = (ctx.dni ?? "").replace(/\D/g, "");
  if (dni.length >= 6 && b.includes(dni)) return "No debe contener tu DNI";

  return null;
}
