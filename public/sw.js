/* Service worker de Crecer Campus.
 * Solo guarda archivos estáticos (JS/CSS/íconos con hash). NUNCA guarda páginas
 * con sesión ni respuestas de /api: contienen datos personales. */
const VERSION = "crecer-v1";
const ESTATICOS = `${VERSION}-estaticos`;
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(ESTATICOS).then((c) => c.add(OFFLINE_URL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((claves) => Promise.all(claves.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // nunca interceptar la API

  // Estáticos inmutables: primero caché
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copia = res.clone();
              caches.open(ESTATICOS).then((c) => c.put(req, copia));
            }
            return res;
          })
      )
    );
    return;
  }

  // Navegación: siempre red; si no hay conexión, pantalla offline
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
  }
});
