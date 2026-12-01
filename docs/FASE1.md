# Fase 1: base lista para el agente

Todo lo que el agente va a necesitar ya existe como servicios reutilizables en
`src/lib/servicios/`. Las tareas programadas y la futura capa de agente llaman a
las mismas funciones, así que cada acción pasa por los mismos controles.

## Puesta en marcha

1. `npm install`
2. Completar `.env` a partir de `.env.example` (nuevas: `DIRECT_URL`, `CRON_SECRET`, `EMAIL_*`).
3. `npx prisma migrate dev --name fase1_notificaciones_cuotas_legajo`
4. `npm run db:seed` (solo desarrollo; en producción exige `ALLOW_SEED=true` y `SEED_SUPERADMIN_PASSWORD`).
5. Probar las tareas a mano: `curl -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3000/api/cron?tarea=pagos-vencidos"`

## Qué hay

| Pieza | Dónde |
|---|---|
| Notificaciones (registro + mail + reintentos + idempotencia) | `servicios/notificaciones.ts`, modelo `Notificacion` |
| Mails por SMTP | `lib/email.ts` |
| Credenciales por mail al crear alumno/staff y al resetear contraseña | `servicios/credenciales.ts` |
| Planes de cuotas, vencidos y recordatorios | `servicios/cuotas.ts`, `POST /api/pagos/plan` |
| Legajo de documentación | `servicios/documentos.ts`, `PUT /api/alumnos/[id]/documentos` |
| Detección de alumnos inactivos | `servicios/inactividad.ts` |
| Emisión de certificados con controles | `servicios/certificados.ts` |
| Tareas diarias + log de ejecuciones | `lib/tareas.ts`, `GET /api/cron`, `vercel.json` |
| Avisos manuales (a un alumno o a un curso) | `POST /api/notificaciones` |
| Pantallas | `/admin/notificaciones`, `/alumno/notificaciones`, legajo en el detalle del alumno, cuotas en Pagos |

## Tareas programadas (`/api/cron`, 08:00 hora de Argentina)

`pagos-vencidos` → `recordatorios-cuotas` → `documentacion-pendiente` → `inactividad` → `reintentar-notificaciones`.
Cada una es idempotente (`dedupKey`): correrla dos veces no duplica avisos.

## Correcciones de seguridad incluidas

- `DIRECT_URL` agregada al `.env.example`.
- Solo se aceptan URLs http(s) en materiales y videos (y se re-valida al mostrarlas).
- Login: límite por IP, respuesta genérica durante el bloqueo, estados PAUSADO/BLOQUEADO solo se informan con contraseña correcta, tiempo de respuesta parejo si el usuario no existe, el contador de fallos se reinicia al vencer el bloqueo.
- Rate limit compartido vía Upstash Redis (con respaldo en memoria).
- Certificados: exige inscripción, curso completo (o `forzar`, auditado) y evita duplicados.
- Seed bloqueado en producción sin confirmación explícita; el super admin debe cambiar la clave.
- `next/image` solo con hosts de `IMAGE_HOSTS`.
- Se quitaron los `console.time` y una consulta de "calentamiento" en la página del curso.

## Puntos de extensión para el agente

- `notificar()` ya acepta `canal: WHATSAPP` (queda PENDIENTE hasta conectar un proveedor).
- `TAREAS` en `lib/tareas.ts` es un catálogo: el agente puede invocar cualquiera por nombre.
- Toda acción debería registrarse con `registrarAuditoria` usando un `usuarioId` propio del agente.

## Pendiente a propósito

- WhatsApp (sin proveedor).
- Subida real de archivos al legajo (hoy se registra estado y URL; falta storage).
- Pasarela de pagos (los pagos siguen siendo manuales).
- Primera migración: no había carpeta `prisma/migrations`; `migrate dev` la crea.
