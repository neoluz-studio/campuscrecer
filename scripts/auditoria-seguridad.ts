/**
 * Auditoría estática de seguridad. Recorre el código y falla (exit 1) si encuentra:
 *   - rutas de la API sin control de acceso
 *   - cuerpos JSON usados sin validar
 *   - respuestas que podrían filtrar hashes de contraseña
 *   - patrones peligrosos (SQL crudo sin parametrizar, eval, HTML inyectado, etc.)
 *   - áreas protegidas cuyo layout no verifica la sesión
 *
 *   npm run seguridad
 *
 * Está pensada para correr en cada cambio (CI). Una ruta pública nueva debe agregarse a PUBLICAS
 * a propósito: obliga a decidir y a dejar escrito por qué no pide sesión.
 */
import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";

const RAIZ = process.cwd();
const SRC = join(RAIZ, "src");

/** Rutas que NO exigen sesión, con el control alternativo que las protege. */
const PUBLICAS: Record<string, string> = {
  "src/app/api/auth": "NextAuth (login y callbacks)",
  "src/app/api/verificar": "consulta pública de validez de carnets; enmascara datos y tiene rate limit",
  "src/app/api/whatsapp/webhook": "firma X-Hub-Signature-256 de Meta",
  "src/app/api/cron": "CRON_SECRET con comparación en tiempo constante",
};
const GUARDAS = ["autorizar(", "autorizarSobreCurso(", "sesionActiva(", "firmaValida(", "autorizado(", "limitarVerificacion("];
const METODOS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

/** Quita comentarios para que no generen falsos positivos (respeta las URL tipo https://). */
function sinComentarios(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
}

function archivos(dir: string, acum: string[] = []): string[] {
  for (const nombre of readdirSync(dir)) {
    if (nombre === "node_modules" || nombre === ".next") continue;
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) archivos(ruta, acum);
    else if (/\.(ts|tsx)$/.test(nombre)) acum.push(ruta);
  }
  return acum;
}

interface Hallazgo { nivel: "CRÍTICO" | "ALTO" | "MEDIO"; archivo: string; texto: string }
const hallazgos: Hallazgo[] = [];
const revisar: string[] = [];
const rel = (r: string) => relative(RAIZ, r).replace(/\\/g, "/");
const agregar = (nivel: Hallazgo["nivel"], archivo: string, texto: string) => hallazgos.push({ nivel, archivo: rel(archivo), texto });

const todos = archivos(SRC);

// 1) Rutas de la API
for (const f of todos.filter((x) => /[\\/]route\.ts$/.test(x))) {
  const r = rel(f);
  const publica = Object.keys(PUBLICAS).find((p) => r.startsWith(p));
  const src = sinComentarios(readFileSync(f, "utf8"));

  const partes = src.split(/(?=export (?:async )?function (?:GET|POST|PUT|PATCH|DELETE)\b)|(?=export const (?:GET|POST|PUT|PATCH|DELETE)\b)/);
  for (const parte of partes) {
    const m = /^export (?:async )?function (GET|POST|PUT|PATCH|DELETE)\b|^export const (GET|POST|PUT|PATCH|DELETE)\b/.exec(parte);
    if (!m) continue;
    const metodo = m[1] ?? m[2];
    if (!METODOS.includes(metodo)) continue;

    const cuerpoCruzado = /export const (?:GET|POST|PUT|PATCH|DELETE) = (\w+);/.exec(parte);
    const protegido = publica ? true : GUARDAS.some((g) => parte.includes(g)) || Boolean(cuerpoCruzado);
    if (!protegido) agregar("CRÍTICO", f, `${metodo} sin control de acceso (ni autorizar() ni sesionActiva())`);

    if (/\.json\(\)/.test(parte) && !/\.(safeParse|parse)\(/.test(parte)) {
      agregar("ALTO", f, `${metodo} lee el cuerpo JSON sin validarlo con zod`);
    }
  }

  // Rutas con :id a las que puede entrar un alumno: revisión manual de que verifiquen que el recurso es suyo
  if (/\[id\]/.test(r) && /(sesionActiva\()/.test(src) && !/autorizar\(/.test(src)) revisar.push(`${r}: verifica propiedad del recurso (IDOR)`);
}

// 2) Patrones peligrosos en todo el código
const PATRONES: Array<[RegExp, Hallazgo["nivel"], string]> = [
  [/\$queryRawUnsafe|\$executeRawUnsafe/, "CRÍTICO", "SQL crudo sin parametrizar (inyección SQL)"],
  [/\beval\s*\(|new Function\s*\(/, "CRÍTICO", "ejecución dinámica de código"],
  [/dangerouslySetInnerHTML/, "ALTO", "HTML inyectado sin sanitizar (XSS)"],
  [/(?:usuario|user): true\b/, "ALTO", "incluye el usuario completo (puede arrastrar passwordHash a la respuesta)"],
  [/include:\s*\{\s*usuario:\s*true/, "ALTO", "incluye el usuario completo (puede arrastrar passwordHash a la respuesta)"],
  [/(?:localStorage|sessionStorage)\.setItem\([^)]*(?:token|password|pass)/i, "ALTO", "guarda credenciales en el navegador"],
  [/console\.(?:log|info|debug)\([^)]*(?:password|passwordHash|token|secret)/i, "ALTO", "registra datos sensibles en logs"],
  [/NEXT_PUBLIC_[A-Z_]*(?:SECRET|TOKEN|KEY|PASSWORD)/, "CRÍTICO", "secreto expuesto al navegador por prefijo NEXT_PUBLIC_"],
  [/(?:router\.(?:push|replace)|redirect|location\.(?:href|assign))\s*[=(]\s*(?:searchParams|params)\.get\(/, "ALTO", "redirección con un parámetro de la URL sin validar (redirección abierta): usar rutaInternaSegura()"],
  [/Access-Control-Allow-Origin['"]?\s*[:,]\s*['"]\*/, "MEDIO", "CORS abierto a cualquier origen"],
];
for (const f of todos) {
  const src = sinComentarios(readFileSync(f, "utf8"));
  for (const [re, nivel, texto] of PATRONES) if (re.test(src)) agregar(nivel, f, texto);
}

// 3) passwordHash nunca debe salir en una respuesta: solo puede aparecer donde se escribe o se compara
const ESCRIBEN_HASH = ["lib/auth.ts", "api/cambiar-password", "api/alumnos/route", "api/staff/route", "resetear-password", "prisma/seed"];
for (const f of todos.filter((x) => /[\\/]app[\\/]/.test(x))) {
  const src = readFileSync(f, "utf8");
  if (/passwordHash/.test(src) && !ESCRIBEN_HASH.some((p) => rel(f).includes(p))) agregar("ALTO", f, "menciona passwordHash fuera de los archivos que lo gestionan");
}

// 4) Las áreas protegidas verifican sesión y rol en su layout
for (const area of ["admin", "alumno", "profesor"]) {
  const lay = join(SRC, "app", area, "layout.tsx");
  const src = readFileSync(lay, "utf8");
  if (!/sesionActiva\(/.test(src) || !/role/.test(src)) agregar("CRÍTICO", lay, "el layout no verifica sesión activa y rol");
}

// 5) Archivos sensibles fuera del control de versiones
try {
  const gi = readFileSync(join(RAIZ, ".gitignore"), "utf8");
  if (!/^\.env/m.test(gi)) agregar("CRÍTICO", join(RAIZ, ".gitignore"), ".env no está ignorado: las claves podrían subirse al repositorio");
} catch {
  agregar("CRÍTICO", join(RAIZ, ".gitignore"), "no existe .gitignore: el .env con las claves podría subirse al repositorio");
}


// 6) Listas sin límite: con miles de registros tumban la pantalla o el servidor (y exponen de más)
const TABLAS_CHICAS = new Set(["curso", "sede", "profesor", "usuario", "progresoClase", "documentoAlumno", "cursada"]);
for (const f of todos.filter((x) => /[\\/]app[\\/]/.test(x))) {
  const src = sinComentarios(readFileSync(f, "utf8"));
  for (const m of src.matchAll(/prisma\.(\w+)\.findMany\(/g)) {
    let prof = 1, i = (m.index ?? 0) + m[0].length;
    while (i < src.length && prof > 0) { prof += (src[i] === "(" ? 1 : 0) - (src[i] === ")" ? 1 : 0); i++; }
    const cuerpo = src.slice((m.index ?? 0) + m[0].length, i);
    if (!/\btake\s*:/.test(cuerpo) && !TABLAS_CHICAS.has(m[1])) agregar("MEDIO", f, `prisma.${m[1]}.findMany sin "take": no escala con miles de registros`);
  }
}

// Resultado
const orden = { CRÍTICO: 0, ALTO: 1, MEDIO: 2 };
hallazgos.sort((a, b) => orden[a.nivel] - orden[b.nivel]);
console.log(`Archivos revisados: ${todos.length} · Rutas de API públicas declaradas: ${Object.keys(PUBLICAS).length}\n`);
if (hallazgos.length === 0) console.log("✔ Sin hallazgos automáticos.");
for (const h of hallazgos) console.log(`[${h.nivel}] ${h.archivo}\n         ${h.texto}`);
if (revisar.length) {
  console.log("\nPara revisión manual (la herramienta no puede comprobarlo sola):");
  revisar.forEach((r) => console.log("  · " + r));
}
console.log(`\n${hallazgos.length} hallazgo(s).`);
process.exit(hallazgos.length ? 1 : 0);
