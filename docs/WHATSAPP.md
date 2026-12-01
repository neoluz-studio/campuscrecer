# WhatsApp: puesta en marcha

El campus usa la **API oficial de Meta (WhatsApp Business Platform, Cloud API)**. No usa librerías no oficiales
que "emulan" WhatsApp Web: esas pueden bloquear el número del instituto.

## Qué hace el sistema

| Situación | Qué se envía |
|---|---|
| Alumno cargado con acceso al campus | `crecer_acceso_habilitado` (usuario y enlace; **la contraseña nunca va por WhatsApp**) |
| Alumno inscripto en una cursada | `crecer_cursada_asignada` |
| Día anterior a teoría y práctica | `crecer_recordatorio_cursada` |
| Aprueba teoría y práctica | `crecer_carnet_habilitado` |
| 30 y 7 días antes del vencimiento | `crecer_carnet_por_vencer` |
| Carnet vencido | `crecer_carnet_vencido` |
| Mensaje escrito a mano desde `/admin/whatsapp` | texto libre si el alumno escribió en las últimas 24 h; si no, `crecer_aviso` |

Siempre se envía **también por mail**. WhatsApp se suma solo si el alumno dio su consentimiento y tiene un celular válido.

## Reglas que conviene conocer

1. **Plantillas.** Meta solo permite que el instituto inicie una conversación con una plantilla aprobada de antemano.
   Están en `src/lib/whatsapp/plantillas.ts` y en `docs/WHATSAPP_PLANTILLAS.md`. Son categoría UTILITY (avisos sobre algo
   que el alumno ya contrató). **No usar WhatsApp para promociones** con estas plantillas: sería MARKETING.
2. **Ventana de 24 horas.** Cuando el alumno escribe, se abre una ventana de 24 h en la que se le puede responder con
   texto libre. Pasado ese tiempo solo se pueden enviar plantillas.
3. **Consentimiento.** Meta exige que la persona haya aceptado recibir mensajes. El sistema guarda la fecha del consentimiento
   y respeta la baja: si el alumno responde **BAJA** (o STOP), deja de recibir avisos; con **ALTA** vuelve a recibirlos.
   Consultá con un abogado cómo documentar ese consentimiento según la Ley 25.326 de Protección de Datos Personales.
4. **Costos.** Meta cobra por mensaje de plantilla según su categoría y el país. Verificá la tarifa vigente para Argentina
   en el panel de Meta (Facturación) antes de enviar a miles de alumnos.
5. **Calidad.** Si muchos alumnos bloquean o denuncian los mensajes, Meta baja la calidad del número y limita los envíos.
   Por eso solo se escribe a quien dio su consentimiento.

## Paso a paso

### 1. Cuenta de Meta
- Crear (o usar) el **Portfolio comercial** del instituto en business.facebook.com. Conviene completar la **verificación del
  negocio**: sube los límites de envío.
- En developers.facebook.com crear una **app** de tipo *Business* y agregarle el producto **WhatsApp**.
- Elegir o registrar el **número emisor**. Preferentemente uno dedicado: un número que ya está activo en la app común de
  WhatsApp tiene que migrarse siguiendo el proceso de Meta.

### 2. Credenciales (van en `.env`, nunca en el código)
| Variable | Dónde se obtiene |
|---|---|
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp > Configuración de la API (es el ID del número, no el teléfono) |
| `WHATSAPP_WABA_ID` | Mismo lugar: ID de la cuenta de WhatsApp Business |
| `WHATSAPP_ACCESS_TOKEN` | Crear un **usuario del sistema** en Configuración del negocio, asignarle la app y generar un token **permanente** con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`. El token temporal del panel vence a las 24 h |
| `WHATSAPP_APP_SECRET` | Configuración de la app > Básica > Clave secreta |
| `WHATSAPP_VERIFY_TOKEN` | Un texto largo que elegís vos (ej. `openssl rand -hex 24`) |
| `WHATSAPP_API_VERSION` | Versión de Graph API que muestra el panel (por defecto `v25.0`) |

### 3. Webhook
En la app de Meta > WhatsApp > Configuración > Webhook:
- **URL de devolución de llamada:** `https://TU-DOMINIO/api/whatsapp/webhook`
- **Token de verificación:** el mismo `WHATSAPP_VERIFY_TOKEN`
- Suscribirse al campo **`messages`** (trae mensajes entrantes y estados de entrega: enviado, entregado, leído, fallido).

El sistema rechaza cualquier pedido que no venga firmado por Meta (`X-Hub-Signature-256`).

### 4. Plantillas
```bash
npm run wa:plantillas crear     # las crea en Meta
npm run wa:plantillas estado    # ver si ya fueron aprobadas
```
La aprobación suele tardar desde minutos hasta un día. Hasta que estén aprobadas, los envíos por plantilla fallan (quedan
registrados como fallidos en Notificaciones) y los mails siguen saliendo con normalidad. Si Meta recategoriza alguna como
MARKETING, el script lo avisa: conviene revisar el texto.

### 5. Base de datos y alumnos ya cargados
```bash
npx prisma migrate dev --name fase4_whatsapp
npm run wa:rellenar-telefonos   # normaliza los teléfonos existentes
```
El consentimiento **no** se completa solo: se registra alumno por alumno en su ficha (sección WhatsApp).

### 6. Probar
1. Con el número de prueba de Meta solo se puede escribir a los números verificados en el panel.
2. Cargar tu propio celular en una ficha de alumno de prueba y tildar el consentimiento.
3. Inscribirlo en una cursada: tendría que llegar `crecer_cursada_asignada`.
4. Responder al mensaje: aparece en `/admin/whatsapp` y se abre la ventana de 24 h para contestarle con texto libre.
5. Responder `BAJA`: queda sin consentimiento y recibe la confirmación.

## Números argentinos
Internamente se guarda el formato `549` + característica + número (ej. `5491123456789`). El sistema entiende cómo lo escribe la
gente (`011 15 2345-6789`, `+54 9 11 2345-6789`, etc.) y compara los mensajes entrantes con y sin el `9`. Si algún mensaje no
llega, probá `WHATSAPP_AR_FORMATO="sin9"` (envía `54...` en lugar de `549...`).

## Errores frecuentes (columna "error" del historial)
| Código | Significado habitual |
|---|---|
| 131030 | Número no autorizado: en modo de prueba solo se puede escribir a números verificados |
| 131047 | Pasaron más de 24 h desde el último mensaje del alumno: hay que usar plantilla |
| 132001 | La plantilla no existe o todavía no fue aprobada con ese nombre e idioma |
| 131026 | El mensaje no se pudo entregar (número sin WhatsApp, o versión antigua) |
| 190 / 401 | Token inválido o vencido |

## Seguridad
- Credenciales solo en variables de entorno. El token nunca se escribe en logs ni se devuelve al navegador.
- Webhook con verificación de firma, comparación en tiempo constante y procesamiento idempotente (los reintentos de Meta
  no duplican mensajes).
- La auditoría registra quién envió y por qué vía, **no** el contenido del mensaje.
- La contraseña temporal nunca viaja por WhatsApp.
