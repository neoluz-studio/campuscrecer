import { NextResponse } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { API_EXENTAS_DE_ORIGEN, origenPermitido } from "@/lib/origen";

// Instancia liviana (sin Prisma ni bcrypt): solo lee y valida el token de sesión.
const { auth } = NextAuth(authConfig);

const RUTAS_PROTEGIDAS: { prefijo: string; roles: string[] }[] = [
  { prefijo: "/admin", roles: ["SUPER_ADMIN", "ADMIN"] },
  { prefijo: "/profesor", roles: ["SUPER_ADMIN", "ADMIN", "PROFESOR"] },
  { prefijo: "/alumno", roles: ["SUPER_ADMIN", "ADMIN", "ALUMNO"] },
];

const RUTAS_PUBLICAS = [
  "/login",
  "/verificar",
  "/api/verificar", // consulta pública (con rate limit propio)
  "/api/auth",
  "/api/whatsapp/webhook", // lo llama Meta: se protege con la firma X-Hub-Signature-256
  "/api/cron", // protegido con CRON_SECRET dentro de la propia ruta
  "/_next",
  "/favicon.ico",
  "/manifest.webmanifest",
  "/sw.js",
  "/offline",
  "/icons",
];

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Anti-CSRF: los pedidos que modifican datos tienen que originarse en este mismo sitio
  if (pathname.startsWith("/api/") && !API_EXENTAS_DE_ORIGEN.some((p) => pathname.startsWith(p))) {
    const ok = origenPermitido({
      metodo: req.method,
      origin: req.headers.get("origin"),
      secFetchSite: req.headers.get("sec-fetch-site"),
      hosts: [req.nextUrl.host, req.headers.get("host"), req.headers.get("x-forwarded-host")],
    });
    if (!ok) return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
  }

  if (
    RUTAS_PUBLICAS.some((ruta) => pathname.startsWith(ruta)) ||
    pathname === "/"
  ) {
    return NextResponse.next();
  }

  const session = req.auth;

  // Las API no redirigen a una página HTML (el cliente esperaría JSON): responden 401.
  if (!session?.user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname);

    return NextResponse.redirect(loginUrl);
  }

  // Forzar cambio de contraseña en primer ingreso
  // antes de permitir cualquier otra pantalla.
  if (
    session.user.debeCambiarPass &&
    pathname !== "/cambiar-password" &&
    pathname !== "/api/cambiar-password"
  ) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Debés cambiar tu contraseña antes de continuar" }, { status: 403 });
    }
    return NextResponse.redirect(
      new URL("/cambiar-password", req.nextUrl.origin)
    );
  }

  const regla = RUTAS_PROTEGIDAS.find((ruta) =>
    pathname.startsWith(ruta.prefijo)
  );

  if (regla && !regla.roles.includes(session.user.role)) {
    return NextResponse.redirect(
      new URL("/no-autorizado", req.nextUrl.origin)
    );
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.png$|.*\\.svg$).*)"],
};