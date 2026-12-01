/**
 * Rate limiter con dos implementaciones, misma firma:
 *  - Upstash Redis (REST) si están definidas UPSTASH_REDIS_REST_URL y
 *    UPSTASH_REDIS_REST_TOKEN: el contador es compartido entre instancias
 *    (necesario en serverless/Vercel). Ventana fija.
 *  - Memoria (ventana deslizante) como respaldo: sirve en un servidor único y
 *    como degradación si Redis no responde.
 */
const ventanas = new Map<string, number[]>();
let ultimaLimpieza = Date.now();

export interface ResultadoLimite {
  ok: boolean;
  restantes: number;
  reintentarEnSeg: number;
}

function limitarEnMemoria(clave: string, max: number, ventanaMs: number): ResultadoLimite {
  const ahora = Date.now();

  if (ahora - ultimaLimpieza > 60_000) {
    ultimaLimpieza = ahora;
    ventanas.forEach((marcas, k) => {
      if (marcas.every((t) => ahora - t > ventanaMs)) ventanas.delete(k);
    });
  }

  const recientes = (ventanas.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);

  if (recientes.length >= max) {
    ventanas.set(clave, recientes);
    return {
      ok: false,
      restantes: 0,
      reintentarEnSeg: Math.max(1, Math.ceil((recientes[0] + ventanaMs - ahora) / 1000)),
    };
  }

  recientes.push(ahora);
  ventanas.set(clave, recientes);
  return { ok: true, restantes: max - recientes.length, reintentarEnSeg: 0 };
}

async function limitarEnRedis(clave: string, max: number, ventanaMs: number): Promise<ResultadoLimite> {
  const url = process.env.UPSTASH_REDIS_REST_URL as string;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN as string;
  const k = `rl:${clave}`;

  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify([
      ["INCR", k],
      ["PEXPIRE", k, String(ventanaMs), "NX"],
      ["PTTL", k],
    ]),
    cache: "no-store",
    signal: AbortSignal.timeout(1500),
  });
  if (!res.ok) throw new Error(`Upstash respondió ${res.status}`);

  const datos = (await res.json()) as Array<{ result: number }>;
  const cuenta = Number(datos[0]?.result ?? 0);
  const ttlMs = Number(datos[2]?.result ?? ventanaMs);

  if (cuenta > max) {
    return { ok: false, restantes: 0, reintentarEnSeg: Math.max(1, Math.ceil(ttlMs / 1000)) };
  }
  return { ok: true, restantes: max - cuenta, reintentarEnSeg: 0 };
}

/** Consulta sin gastar cupo: ¿ya se alcanzó el máximo en la ventana? (ok = todavía hay margen) */
export async function consultar(clave: string, max: number, ventanaMs: number): Promise<ResultadoLimite> {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      const res = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify([["GET", `rl:${clave}`], ["PTTL", `rl:${clave}`]]),
        cache: "no-store",
        signal: AbortSignal.timeout(1500),
      });
      if (!res.ok) throw new Error(`Upstash respondió ${res.status}`);
      const datos = (await res.json()) as Array<{ result: string | number | null }>;
      const cuenta = Number(datos[0]?.result ?? 0);
      return cuenta >= max
        ? { ok: false, restantes: 0, reintentarEnSeg: Math.max(1, Math.ceil(Number(datos[1]?.result ?? ventanaMs) / 1000)) }
        : { ok: true, restantes: max - cuenta, reintentarEnSeg: 0 };
    } catch (e) {
      console.error("[rate-limit] Redis no disponible, uso memoria:", e instanceof Error ? e.message : e);
    }
  }
  const ahora = Date.now();
  const recientes = (ventanas.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);
  return recientes.length >= max
    ? { ok: false, restantes: 0, reintentarEnSeg: Math.max(1, Math.ceil((recientes[0] + ventanaMs - ahora) / 1000)) }
    : { ok: true, restantes: max - recientes.length, reintentarEnSeg: 0 };
}

export async function limitar(clave: string, max: number, ventanaMs: number): Promise<ResultadoLimite> {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      return await limitarEnRedis(clave, max, ventanaMs);
    } catch (e) {
      console.error("[rate-limit] Redis no disponible, uso memoria:", e instanceof Error ? e.message : e);
    }
  }
  return limitarEnMemoria(clave, max, ventanaMs);
}

/** Límite para consultas públicas de verificación: 30 por minuto por IP. */
export function limitarVerificacion(ip: string | null): Promise<ResultadoLimite> {
  return limitar(`verificar:${ip ?? "desconocida"}`, 30, 60_000);
}

const VENTANA_LOGIN_MS = 15 * 60_000;
const FALLOS_POR_IP = 20;

function totalPorIp(): number {
  const n = Number.parseInt(process.env.LIMITE_LOGIN_TOTAL_IP ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : 600;
}

/**
 * Política de login por IP. Solo los FALLOS gastan cupo (20 cada 15 minutos): una clase de 30 alumnos
 * conectada al mismo Wi-Fi de la sede comparte una IP pública y no debe bloquearse por ingresar bien.
 * Aparte hay un tope total alto (600 intentos por ventana, configurable con LIMITE_LOGIN_TOTAL_IP) que
 * protege la CPU: cada verificación de contraseña cuesta ~270 ms.
 * Devuelve false si el intento debe rechazarse sin siquiera mirar la contraseña.
 */
export async function permitirIntentoLogin(ip: string | null): Promise<boolean> {
  const clave = ip ?? "desconocida";
  const total = await limitar(`login-total:${clave}`, totalPorIp(), VENTANA_LOGIN_MS);
  if (!total.ok) return false;
  return (await consultar(`login-fallos:${clave}`, FALLOS_POR_IP, VENTANA_LOGIN_MS)).ok;
}

/** Anota un intento fallido (usuario inexistente, contraseña incorrecta o cuenta bloqueada). */
export function registrarFalloLogin(ip: string | null): Promise<ResultadoLimite> {
  return limitar(`login-fallos:${ip ?? "desconocida"}`, FALLOS_POR_IP, VENTANA_LOGIN_MS);
}
