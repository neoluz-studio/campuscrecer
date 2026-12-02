# Registro de correcciones

Revisión de código sobre el proyecto original. Verificado con `tsc --noEmit`, `next lint`, `npm run seguridad` y `next build`.

## Seguridad y acceso
- **Login**: los motivos de cuenta pausada, bloqueada o de demasiados intentos ahora llegan al usuario. Auth.js solo transmite los errores que heredan de `CredentialsSignin` (en `code`). Ver `src/lib/auth-errors.ts`.
- **Middleware**: las rutas `/api/` no autenticadas responden JSON 401 (antes redirigían a una página HTML). Si falta cambiar la contraseña, responden 403.
- **Materiales y módulos/clases**: se exige sesión antes de buscar el recurso.

## Integridad de datos
- **Cursos DELETE**: no se borra un curso con alumnos o carnets emitidos (409). Antes la cascada eliminaba carnets y rompía la verificación por QR. Usar estado ARCHIVADO.
- **Pagos PATCH**: `fechaPago` se conserva si ya estaba cobrado, se fija al cobrar y se limpia si vuelve a quedar abierto.
- **Alumnos PATCH**: email duplicado responde 409 (antes 500).
- **Carnets POST**: alumno y curso deben existir (404).
- **Cursos POST/PATCH, Cursadas POST/PATCH**: el profesor debe existir; cadena vacía se guarda como sin profesor. Cursadas PATCH valida que la práctica no sea anterior a la teoría.
- **Alumnos GET**: filtro de estado inválido responde 400.

## Fechas y vencimientos
- **Cuotas**: vencimientos y recordatorios usan el día argentino (antes UTC del servidor, con cuotas de hoy marcadas vencidas de noche). Las fechas en los mensajes se formatean en la zona del instituto.

## Rendimiento
- **Notificaciones masivas**: envío en paralelo (antes en serie, con riesgo de timeout con cientos de alumnos).
- **Cron**: el presupuesto de tiempo se libera al terminar, para que no afecte a otros pedidos de la misma instancia.

## Base de datos
- Eliminados índices duplicados de columnas ya `@unique` (`Alumno.dni`, `Carnet.codigo`, `Certificado.codigo`).
- Falta generar la primera migración: `npx prisma migrate dev --name init` (ver README).

## Calidad
- Agregado `.eslintrc.json` con `next/core-web-vitals` (el proyecto no tenía configuración y `next lint` la pedía).

## Pendiente de decisión
- "Pago pendiente pausa el acceso": está en la especificación pero no está implementado. Definir si bloquea todo el campus o solo el contenido de los cursos.
