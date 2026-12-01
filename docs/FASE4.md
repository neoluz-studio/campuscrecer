# Fase 4: WhatsApp

Integración con la API oficial de Meta (Cloud API). Guía de puesta en marcha: `docs/WHATSAPP.md`.
Textos de las plantillas para presentar a Meta: `docs/WHATSAPP_PLANTILLAS.md`.

## Qué se agregó
- **Avisos automáticos por WhatsApp** en todo el circuito: acceso al campus, cursada asignada, recordatorios, carnet
  habilitado, vencimientos próximos y vencido. Siempre sale también el mail; WhatsApp se suma si hay consentimiento.
- **Bandeja** `/admin/whatsapp` y chat por alumno: se ven las respuestas, los estados (enviado, entregado, leído, fallido)
  y se puede escribir a mano. Fuera de las 24 h el sistema usa solo plantilla y avisa por qué.
- **Consentimiento** por alumno (con fecha), casilla en el alta y en la ficha, y baja automática si el alumno responde BAJA.
- **Webhook** `/api/whatsapp/webhook` con verificación de firma `X-Hub-Signature-256`, procesamiento idempotente y estados
  que solo avanzan (nunca retroceden si llegan desordenados).
- **Herramientas**: `npm run wa:plantillas crear|estado|listar` y `npm run wa:rellenar-telefonos`.

## Modelo de datos
`Alumno.telefonoWa`, `whatsappConsentimiento`, `whatsappConsentimientoAt` y la tabla `MensajeWhatsapp`.
Migración: `npx prisma migrate dev --name fase4_whatsapp`.

## Decisiones de seguridad
- La contraseña temporal **nunca** viaja por WhatsApp (solo el usuario y el enlace).
- Credenciales solo en variables de entorno; el token no se escribe en logs ni llega al navegador.
- La auditoría guarda quién envió y por qué vía, no el contenido.
- Envío manual limitado a 30 mensajes por minuto por usuario.

## Cómo se validó (y qué no)
- Validado: `tsc`, `next build` de producción y pruebas de la lógica pura: normalización de teléfonos argentinos,
  firma del webhook (válida, alterada, otro secreto, cabecera inválida), lectura de payloads con mensajes, botones, imágenes,
  estados y eventos de otro número, y que cada plantilla cumpla las reglas de Meta (variables, largo, nombre).
- **No validado contra Meta real**: no tengo credenciales. Los payloads de prueba están armados según la documentación
  oficial. La primera prueba real (paso 6 de `docs/WHATSAPP.md`) es el momento de confirmarlo.
- Tampoco corrió contra una base de datos real (igual que en las etapas anteriores).

## Pendiente a propósito
- Envío de **archivos** (carnet en PDF por WhatsApp): requiere plantillas con documento adjunto.
- Respuestas automáticas con IA: queda para cuando se decida sumarla.
- Si un envío por plantilla falla (por ejemplo, plantilla aún no aprobada), no se reintenta solo: queda registrado como
  fallido en Notificaciones.
