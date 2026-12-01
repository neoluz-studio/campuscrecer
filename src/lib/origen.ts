/**
 * Defensa contra CSRF para la API: un pedido que MODIFICA datos tiene que venir del propio sitio.
 * Se combina con las cookies SameSite=Lax de la sesión (defensa en capas).
 *   - Si el navegador declara Sec-Fetch-Site: cross-site, se rechaza.
 *   - Si trae Origin, el host del Origin debe coincidir con el host al que se pidió.
 * Pedidos sin Origin (curl, servidores) no son una amenaza CSRF: no hay navegador con cookies de por medio.
 */
export function origenPermitido(p: { metodo: string; origin: string | null; secFetchSite: string | null; hosts: Array<string | null> }): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(p.metodo.toUpperCase())) return true;
  if (p.secFetchSite === "cross-site") return false;
  if (!p.origin) return true;
  try {
    const host = new URL(p.origin).host;
    return p.hosts.some((h) => h && h === host);
  } catch {
    return false;
  }
}

/** Rutas de API que reciben pedidos de terceros y se protegen de otra forma (firma, secreto o NextAuth). */
export const API_EXENTAS_DE_ORIGEN = ["/api/auth", "/api/whatsapp/webhook", "/api/cron"];
