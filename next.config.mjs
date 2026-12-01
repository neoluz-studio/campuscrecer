/** @type {import('next').NextConfig} */

// Dominios permitidos para imágenes remotas (next/image), separados por coma.
// Ej: IMAGE_HOSTS="res.cloudinary.com,mi-bucket.s3.amazonaws.com"
// Si no se define, no se permite ningún host remoto.
const hosts = (process.env.IMAGE_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const produccion = process.env.NODE_ENV === "production";

// Política de contenido: el navegador solo carga scripts, estilos y marcos de orígenes permitidos.
// Videos de clases: YouTube y Vimeo. Otros proveedores se agregan en CSP_FRAME_SRC_EXTRA (separados por espacio).
// CSP_REPORT_ONLY=true la deja solo en modo aviso (no bloquea) por si hace falta diagnosticar algo.
const frames = ["https://www.youtube.com", "https://www.youtube-nocookie.com", "https://player.vimeo.com", ...(process.env.CSP_FRAME_SRC_EXTRA ?? "").split(/\s+/).filter(Boolean)];
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${produccion ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  `frame-src ${frames.join(" ")}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(produccion ? ["upgrade-insecure-requests"] : []),
].join("; ");

const cabecerasComunes = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(produccion ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig = {
  // No anunciar la tecnología del servidor
  poweredByHeader: false,
  // Módulo nativo: se carga desde node_modules, no se empaqueta
  serverExternalPackages: ["@node-rs/bcrypt"],
  images: {
    // El campus no usa next/image. Se desactiva el optimizador (/_next/image): era la puerta de varias
    // vulnerabilidades críticas de Next.js (ejecución remota con imágenes AVIF/SVG, denegación de servicio).
    unoptimized: true,
    remotePatterns: hosts.map((hostname) => ({ protocol: "https", hostname })),
  },
  async headers() {
    return [
      // Páginas: política de contenido + no permitir que otro sitio las muestre dentro de un marco
      {
        source: "/((?!api/).*)",
        headers: [
          ...cabecerasComunes,
          { key: "X-Frame-Options", value: "DENY" },
          { key: process.env.CSP_REPORT_ONLY === "true" ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", value: csp },
        ],
      },
      // API (JSON y PDF con datos personales): jamás se guardan en cachés del navegador ni de intermediarios
      { source: "/api/:path*", headers: [...cabecerasComunes, { key: "Cache-Control", value: "no-store, max-age=0" }] },
      // El service worker nunca debe quedar cacheado: así las actualizaciones llegan al instante.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
    ];
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
