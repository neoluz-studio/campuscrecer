# Fase 3: identidad, velocidad y app instalable

## Identidad Crecer
- Paleta turquesa + celeste + grises + blanco definida en `tailwind.config.ts`. Los nombres `institucional` y `acento`
  son alias que usa todo el código existente: cambiar la paleta ahí recolorea todo el campus.
- Tipografía: Sora (títulos) + Figtree (texto), cargadas con `next/font` (sin parpadeo ni pedidos externos en runtime).
- Isotipo propio (`components/marca/Logo.tsx`) y autoelevador vectorial animado en el login.
- Se reemplazó el `globals.css` heredado de otro proyecto ("GESTART CAMPUS"): usaba otra paleta, tipografías que nunca
  se cargaban y estilos globales sobre `input`/`table`/`h1` que chocaban con Tailwind.

## Pantallas rediseñadas
Login, navegación (barra flotante en escritorio, barra inferior tipo app en celular), panel de administración,
panel del alumno, carnet digital (anillo de vigencia) y listado de alumnos (tabla en escritorio, tarjetas en celular).
El resto de las pantallas adopta la nueva paleta automáticamente y se irá puliendo.

## Velocidad
- Listado de alumnos con búsqueda y **paginación en el servidor** (25 por página). Antes cargaba todos los alumnos.
- Pantallas de carga inmediatas (`loading.tsx`) en las tres áreas.
- Consultas con `select` acotado (no se traen columnas ni relaciones de más).
- Middleware 106 kB -> 79 kB: la configuración de sesión se separó en `lib/auth.config.ts` (sin Prisma ni bcrypt).
- Para decenas de miles de alumnos, la búsqueda por texto conviene apoyarla con una extensión `pg_trgm` en PostgreSQL.

## App instalable (PWA)
- `app/manifest.ts`, íconos en `public/icons`, `public/sw.js` y pantalla `/offline`.
- El service worker guarda SOLO archivos estáticos con hash. Nunca guarda páginas con sesión ni respuestas de `/api`.
- Para publicar en App Store / Play Store más adelante se puede envolver este mismo sitio con Capacitor.

## Corrección incluida
- `app/api/cursadas/route.ts` exportaba un esquema de validación, cosa que Next.js no permite en archivos de ruta
  y hacía fallar `next build`. Ya no se exporta.

## Pendiente a propósito
- Revisión visual en dispositivos reales (esta fase se validó con `tsc` y `next build`, no en un navegador).
- Pulir las pantallas secundarias (cursos, carnets, certificados, pagos, configuración) con el mismo lenguaje.
