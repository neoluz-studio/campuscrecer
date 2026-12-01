# Seguridad

Este sistema guarda DNI, teléfonos, domicilios de localidad y documentación de miles de personas. Este documento
resume qué se revisó, qué se corrigió, qué controles están activos y qué queda por hacer antes de usarlo con datos reales.

> Aclaración: lo que sigue es una revisión técnica del código. No reemplaza una auditoría externa ni asesoramiento legal.

## Hallazgos de la revisión (etapa 5) y estado

| # | Hallazgo | Gravedad | Estado |
|---|---|---|---|
| 1 | Next.js 14.2.35 con 28 avisos de seguridad (ejecución remota, denegación de servicio, caché envenenada) | Crítica | **Corregido**: migrado a Next 15.5.29 + React 19 |
| 2 | `nodemailer` 6.x vulnerable (dependencia que agregué yo en la etapa 1) | Alta | **Corregido**: 10.6.1 |
| 3 | No existía `.gitignore`: el `.env` con las claves podía subirse al repositorio | Crítica | **Corregido** |
| 4 | Redirección abierta en el login (`?callbackUrl=https://sitio-falso.com`) | Alta | **Corregido** (`rutaInternaSegura`) |
| 5 | Cambiar o resetear una contraseña no cerraba las sesiones ya abiertas (una sesión robada vivía 8 h) | Alta | **Corregido** |
| 6 | Política de contraseñas débil (8 caracteres, sin lista de comunes, sin límite de intentos) | Media | **Corregido** |
| 7 | Sin defensa CSRF explícita en la API (solo cookie SameSite) | Media | **Corregido** (control de origen) |
| 8 | Sin cabeceras de seguridad (CSP, HSTS, anti-iframe, no-store en la API) | Media | **Corregido** |
| 9 | Optimizador de imágenes de Next activo sin usarse (puerta de varias vulnerabilidades críticas) | Alta | **Corregido**: desactivado |
| 10 | Límite de login por IP contaba también los ingresos exitosos: una clase en la sede se bloqueaba sola | Media | **Corregido**: solo cuentan los fallos |
| 11 | Generador de contraseñas temporales con sesgo estadístico (`bytes % 54`) | Baja | **Corregido** |
| 12 | `postcss` dentro de Next (XSS/lectura de archivos con CSS hostil **al compilar**) | Moderada | **Pendiente a propósito**: no es explotable en producción; se resuelve al pasar a Next 16 |
| 13 | Sin registro de quién consulta datos personales | Media | **Corregido**: auditoría de lectura de fichas + visor para dueños |

## Controles activos

**Acceso y sesión**
- Roles con matriz central de permisos; el rol y el estado de la cuenta se revalidan contra la base en cada pedido.
- Sesión por cookie `HttpOnly`, 8 horas. Cambiar o resetear la contraseña cierra todas las sesiones anteriores
  (marca propia dentro del token: el `iat` estándar se renueva y no sirve para esto).
- Bloqueo de cuenta tras 5 fallos (15 min). Respuesta genérica: no revela si el usuario existe. Tiempo de respuesta parejo.
- Límite por IP: 20 fallos cada 15 min y tope total configurable. Redis compartido (Upstash) si está configurado.
- Contraseñas: mínimo 10 caracteres, letras y números, sin raíces comunes (`Crecer2026!` se rechaza), sin nombre/usuario/email/DNI.
- Hash bcrypt costo 12 (nativo, con respaldo automático a bcryptjs). Los hashes viejos siguen funcionando.

**Pedidos y datos**
- Control de origen y `Sec-Fetch-Site` en todo pedido que modifica datos (anti-CSRF), salvo webhook, cron y NextAuth.
- Validación con zod en todas las rutas que leen JSON. Sin SQL crudo (Prisma parametriza).
- URLs de materiales y videos: solo `http(s)`. Webhook de WhatsApp: firma HMAC-SHA256 en tiempo constante.
- Límites de ritmo en acciones sensibles: resetear contraseñas (20/h), altas de alumnos (200/h), personal (20/h), cambio de clave (5/15 min).
- El profesor solo ve nombre, apellido y localidad; nunca DNI, teléfono, mail ni documentación.
- La contraseña temporal nunca viaja por WhatsApp. La auditoría registra quién hizo qué, no el contenido de mensajes.

**Navegador**
- CSP (scripts, estilos y marcos solo de orígenes permitidos), HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`, y `Cache-Control: no-store` en toda la API (los PDF con datos personales no se guardan en cachés).
- El service worker solo guarda archivos estáticos con hash, nunca páginas con sesión ni respuestas de la API.

**Control continuo**
- `npm run seguridad` recorre todas las rutas y falla si encuentra una sin control de acceso, un cuerpo sin validar,
  SQL crudo, `eval`, HTML inyectado, secretos en `NEXT_PUBLIC_*`, listas sin límite o redirecciones sin validar.
  Se probó inyectando código vulnerable a propósito: detecta los 8 casos. Corre en cada cambio vía `.github/workflows/ci.yml`.
- Visor `/admin/auditoria` (solo super administradores) con filtros.

## Riesgos que quedan (conocelos)

1. **CSP no probada en un navegador.** Se validó la compilación, no el comportamiento visual. Si algo no cargara tras
   desplegar, poné `CSP_REPORT_ONLY="true"` (solo avisa) y revisá la consola.
2. **IP detrás de un proxy.** El límite por IP usa `X-Forwarded-For`. En Vercel lo fija la plataforma; si usás otro
   hosting, el proxy tiene que *sobrescribir* ese encabezado (no agregarle valores), o un atacante podría falsearlo.
3. **Sesiones JWT.** No hay "cerrar sesión en todos los dispositivos" a pedido del usuario (sí se cierran al cambiar la clave).
4. **No se probó contra Meta, ni la aplicación completa contra una base real** (mi entorno no podía ejecutar el motor
   de Prisma). Lo medido directamente sobre PostgreSQL está en `docs/ESCALABILIDAD.md`.
5. **Dos factores (2FA)** no existen. Para super administradores sería la mejora de seguridad más valiosa que sigue.
6. **Mails.** Las credenciales temporales viajan por mail (caducan al primer ingreso). Es el compromiso práctico actual.

## Antes de usar con datos reales

- [ ] `.env` con claves nuevas y largas (`AUTH_SECRET`, `CRON_SECRET`...). Nunca reutilizar las de pruebas.
- [ ] Sin `ALLOW_SEED`. Cambiar la contraseña del super administrador en el primer ingreso.
- [ ] HTTPS en todo el dominio (HSTS ya está configurado).
- [ ] Base de datos con **backups automáticos y copia punto en el tiempo**; probar una restauración al menos una vez.
- [ ] Credenciales de base de datos con permisos mínimos (no usar el usuario administrador del servidor).
- [ ] Revisar `npm run seguridad` y `npm audit --omit=dev` el día de la salida y cada mes.
- [ ] Abrir la CSP en un navegador real (Chrome y Safari de celular) y revisar la consola.
- [ ] Probar el alta de un alumno, el login, el carnet y la descarga de PDF de punta a punta.
- [ ] Al menos **dos** super administradores (dueños), para no depender de una sola cuenta.

## Datos personales (Ley 25.326)

Orientativo, a validar con un profesional: el instituto es responsable de una base de datos personales. En Argentina
corresponde **inscribir la base en el registro de la Agencia de Acceso a la Información Pública**, informar la finalidad al
titular, obtener su consentimiento (el sistema ya guarda el de WhatsApp con fecha), permitir acceso, rectificación y
supresión, y aplicar medidas de seguridad. Ya hay trazabilidad de accesos (`VER_FICHA_ALUMNO`), minimización para
profesores y enmascarado de DNI en consultas públicas. Falta definir **plazos de conservación** y un procedimiento
de baja de datos.

## Si hay un incidente

1. Contener: pausar las cuentas afectadas y resetear sus contraseñas (eso además cierra sus sesiones).
2. Si se sospecha de una clave filtrada: rotar `AUTH_SECRET` (cierra **todas** las sesiones), `CRON_SECRET`,
   `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET` y la clave de la base de datos.
3. Revisar `/admin/auditoria` (acciones, usuarios, IP, horarios) para dimensionar el alcance.
4. Si hubo acceso a datos personales, evaluar la obligación de notificar a los afectados y a la autoridad con asesoramiento legal.
