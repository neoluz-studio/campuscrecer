-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'PROFESOR', 'ALUMNO');

-- CreateEnum
CREATE TYPE "EstadoUsuario" AS ENUM ('ACTIVO', 'PAUSADO', 'BLOQUEADO');

-- CreateEnum
CREATE TYPE "EstadoCurso" AS ENUM ('BORRADOR', 'PUBLICADO', 'ARCHIVADO');

-- CreateEnum
CREATE TYPE "TipoMaterial" AS ENUM ('TEXTO', 'PDF', 'VIDEO', 'ARCHIVO');

-- CreateEnum
CREATE TYPE "EstadoCarnet" AS ENUM ('ACTIVO', 'SUSPENDIDO', 'VENCIDO');

-- CreateEnum
CREATE TYPE "EstadoPago" AS ENUM ('COMPLETO', 'PENDIENTE', 'VENCIDO', 'PARCIAL');

-- CreateEnum
CREATE TYPE "EstadoInscripcion" AS ENUM ('ACTIVA', 'PAUSADA', 'FINALIZADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "EstadoCursada" AS ENUM ('PROGRAMADA', 'EN_CURSO', 'FINALIZADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "ResultadoEtapa" AS ENUM ('PENDIENTE', 'APROBADO', 'DESAPROBADO', 'AUSENTE');

-- CreateEnum
CREATE TYPE "DireccionWa" AS ENUM ('ENTRADA', 'SALIDA');

-- CreateEnum
CREATE TYPE "EstadoMensajeWa" AS ENUM ('RECIBIDO', 'ENVIADO', 'ENTREGADO', 'LEIDO', 'FALLIDO');

-- CreateEnum
CREATE TYPE "CanalNotificacion" AS ENUM ('EMAIL', 'WHATSAPP', 'INTERNA');

-- CreateEnum
CREATE TYPE "EstadoNotificacion" AS ENUM ('PENDIENTE', 'ENVIADA', 'FALLIDA', 'LEIDA');

-- CreateEnum
CREATE TYPE "TipoNotificacion" AS ENUM ('CREDENCIALES', 'RECORDATORIO_CUOTA', 'PAGO_VENCIDO', 'DOCUMENTACION_PENDIENTE', 'INACTIVIDAD', 'CERTIFICADO_EMITIDO', 'AVISO_GENERAL', 'CURSADA_ASIGNADA', 'RECORDATORIO_CURSADA', 'CARNET_HABILITADO', 'CARNET_POR_VENCER', 'CARNET_VENCIDO');

-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('DNI_FRENTE', 'DNI_DORSO', 'FOTO', 'CONSTANCIA_ESTUDIOS', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoDocumento" AS ENUM ('PENDIENTE', 'PRESENTADO', 'APROBADO', 'RECHAZADO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellido" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "estado" "EstadoUsuario" NOT NULL DEFAULT 'ACTIVO',
    "debeCambiarPass" BOOLEAN NOT NULL DEFAULT true,
    "ultimoLogin" TIMESTAMP(3),
    "intentosFallidos" INTEGER NOT NULL DEFAULT 0,
    "bloqueadoHasta" TIMESTAMP(3),
    "sesionesValidasDesde" TIMESTAMP(3),
    "creadoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesiones" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "ip" TEXT,
    "userAgent" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alumnos" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "dni" TEXT NOT NULL,
    "telefono" TEXT,
    "telefonoWa" TEXT,
    "whatsappConsentimiento" BOOLEAN NOT NULL DEFAULT false,
    "whatsappConsentimientoAt" TIMESTAMP(3),
    "fechaNacimiento" TIMESTAMP(3),
    "direccion" TEXT,
    "fotoUrl" TEXT,
    "localidad" TEXT,
    "provincia" TEXT,
    "fechaIngreso" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "alumnos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profesores" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "especialidad" TEXT,
    "bio" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profesores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cursos" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "imagenUrl" TEXT,
    "duracionHoras" INTEGER,
    "estado" "EstadoCurso" NOT NULL DEFAULT 'BORRADOR',
    "precio" DECIMAL(10,2),
    "vigenciaCarnetMeses" INTEGER NOT NULL DEFAULT 12,
    "profesorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cursos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modulos_curso" (
    "id" TEXT NOT NULL,
    "cursoId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modulos_curso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clases" (
    "id" TEXT NOT NULL,
    "moduloId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "orden" INTEGER NOT NULL,
    "videoUrl" TEXT,
    "contenidoTexto" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "materiales" (
    "id" TEXT NOT NULL,
    "claseId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoMaterial" NOT NULL,
    "url" TEXT NOT NULL,
    "tamanoKb" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "materiales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "progreso_clases" (
    "id" TEXT NOT NULL,
    "alumnoId" TEXT NOT NULL,
    "claseId" TEXT NOT NULL,
    "completado" BOOLEAN NOT NULL DEFAULT false,
    "fechaInicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaFin" TIMESTAMP(3),

    CONSTRAINT "progreso_clases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inscripciones" (
    "id" TEXT NOT NULL,
    "alumnoId" TEXT NOT NULL,
    "cursoId" TEXT NOT NULL,
    "estado" "EstadoInscripcion" NOT NULL DEFAULT 'ACTIVA',
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "cursadaId" TEXT,
    "resultadoTeoria" "ResultadoEtapa" NOT NULL DEFAULT 'PENDIENTE',
    "resultadoPractica" "ResultadoEtapa" NOT NULL DEFAULT 'PENDIENTE',
    "notaTeoria" INTEGER,
    "notaPractica" INTEGER,
    "aprobadaAt" TIMESTAMP(3),

    CONSTRAINT "inscripciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carnets" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "alumnoId" TEXT NOT NULL,
    "cursoId" TEXT NOT NULL,
    "estado" "EstadoCarnet" NOT NULL DEFAULT 'ACTIVO',
    "fechaEmision" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaVencimiento" TIMESTAMP(3),
    "avisoVencidoAt" TIMESTAMP(3),
    "inscripcionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carnets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificados" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "alumnoId" TEXT NOT NULL,
    "cursoNombre" TEXT NOT NULL,
    "fechaEmision" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "urlPdf" TEXT,
    "inscripcionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "certificados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pagos" (
    "id" TEXT NOT NULL,
    "alumnoId" TEXT NOT NULL,
    "concepto" TEXT NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "estado" "EstadoPago" NOT NULL DEFAULT 'PENDIENTE',
    "fechaVencimiento" TIMESTAMP(3),
    "fechaPago" TIMESTAMP(3),
    "metodoPago" TEXT,
    "comprobanteUrl" TEXT,
    "planId" TEXT,
    "cuota" INTEGER,
    "totalCuotas" INTEGER,
    "inscripcionId" TEXT,
    "recordatorioEnviadoAt" TIMESTAMP(3),
    "avisoVencidoAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pagos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logs_actividad" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT,
    "accion" TEXT NOT NULL,
    "entidad" TEXT,
    "entidadId" TEXT,
    "detalle" TEXT,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logs_actividad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificaciones" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tipo" "TipoNotificacion" NOT NULL,
    "canal" "CanalNotificacion" NOT NULL DEFAULT 'EMAIL',
    "estado" "EstadoNotificacion" NOT NULL DEFAULT 'PENDIENTE',
    "asunto" TEXT NOT NULL,
    "cuerpo" TEXT NOT NULL,
    "dedupKey" TEXT,
    "metadata" JSONB,
    "error" TEXT,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "enviadaAt" TIMESTAMP(3),
    "leidaAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documentos_alumno" (
    "id" TEXT NOT NULL,
    "alumnoId" TEXT NOT NULL,
    "tipo" "TipoDocumento" NOT NULL,
    "estado" "EstadoDocumento" NOT NULL DEFAULT 'PENDIENTE',
    "url" TEXT,
    "observacion" TEXT,
    "revisadoPorId" TEXT,
    "revisadoAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "documentos_alumno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ejecuciones_tarea" (
    "id" TEXT NOT NULL,
    "tarea" TEXT NOT NULL,
    "ok" BOOLEAN NOT NULL DEFAULT false,
    "resultado" JSONB,
    "error" TEXT,
    "inicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fin" TIMESTAMP(3),

    CONSTRAINT "ejecuciones_tarea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sedes" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "localidad" TEXT NOT NULL,
    "provincia" TEXT NOT NULL,
    "direccion" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sedes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cursadas" (
    "id" TEXT NOT NULL,
    "cursoId" TEXT NOT NULL,
    "sedeId" TEXT NOT NULL,
    "profesorId" TEXT,
    "fechaTeoria" TIMESTAMP(3),
    "fechaPractica" TIMESTAMP(3),
    "cupo" INTEGER,
    "estado" "EstadoCursada" NOT NULL DEFAULT 'PROGRAMADA',
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cursadas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mensajes_whatsapp" (
    "id" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "alumnoId" TEXT,
    "direccion" "DireccionWa" NOT NULL,
    "estado" "EstadoMensajeWa" NOT NULL,
    "tipo" TEXT NOT NULL DEFAULT 'texto',
    "plantilla" TEXT,
    "texto" TEXT NOT NULL,
    "waId" TEXT,
    "error" TEXT,
    "notificacionId" TEXT,
    "enviadoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mensajes_whatsapp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_username_key" ON "usuarios"("username");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "usuarios_role_idx" ON "usuarios"("role");

-- CreateIndex
CREATE INDEX "usuarios_estado_idx" ON "usuarios"("estado");

-- CreateIndex
CREATE UNIQUE INDEX "sesiones_tokenHash_key" ON "sesiones"("tokenHash");

-- CreateIndex
CREATE INDEX "sesiones_usuarioId_idx" ON "sesiones"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "alumnos_usuarioId_key" ON "alumnos"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "alumnos_dni_key" ON "alumnos"("dni");

-- CreateIndex
CREATE INDEX "alumnos_localidad_idx" ON "alumnos"("localidad");

-- CreateIndex
CREATE INDEX "alumnos_telefonoWa_idx" ON "alumnos"("telefonoWa");

-- CreateIndex
CREATE UNIQUE INDEX "profesores_usuarioId_key" ON "profesores"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "cursos_slug_key" ON "cursos"("slug");

-- CreateIndex
CREATE INDEX "cursos_estado_idx" ON "cursos"("estado");

-- CreateIndex
CREATE INDEX "modulos_curso_cursoId_idx" ON "modulos_curso"("cursoId");

-- CreateIndex
CREATE INDEX "clases_moduloId_idx" ON "clases"("moduloId");

-- CreateIndex
CREATE INDEX "materiales_claseId_idx" ON "materiales"("claseId");

-- CreateIndex
CREATE INDEX "progreso_clases_alumnoId_idx" ON "progreso_clases"("alumnoId");

-- CreateIndex
CREATE UNIQUE INDEX "progreso_clases_alumnoId_claseId_key" ON "progreso_clases"("alumnoId", "claseId");

-- CreateIndex
CREATE INDEX "inscripciones_alumnoId_cursoId_idx" ON "inscripciones"("alumnoId", "cursoId");

-- CreateIndex
CREATE INDEX "inscripciones_cursadaId_idx" ON "inscripciones"("cursadaId");

-- CreateIndex
CREATE INDEX "inscripciones_cursoId_idx" ON "inscripciones"("cursoId");

-- CreateIndex
CREATE UNIQUE INDEX "inscripciones_alumnoId_cursadaId_key" ON "inscripciones"("alumnoId", "cursadaId");

-- CreateIndex
CREATE UNIQUE INDEX "carnets_codigo_key" ON "carnets"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "carnets_inscripcionId_key" ON "carnets"("inscripcionId");

-- CreateIndex
CREATE INDEX "carnets_alumnoId_idx" ON "carnets"("alumnoId");

-- CreateIndex
CREATE INDEX "carnets_estado_fechaVencimiento_idx" ON "carnets"("estado", "fechaVencimiento");

-- CreateIndex
CREATE UNIQUE INDEX "certificados_codigo_key" ON "certificados"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "certificados_inscripcionId_key" ON "certificados"("inscripcionId");

-- CreateIndex
CREATE INDEX "certificados_alumnoId_idx" ON "certificados"("alumnoId");

-- CreateIndex
CREATE INDEX "pagos_alumnoId_idx" ON "pagos"("alumnoId");

-- CreateIndex
CREATE INDEX "pagos_estado_idx" ON "pagos"("estado");

-- CreateIndex
CREATE INDEX "pagos_estado_fechaVencimiento_idx" ON "pagos"("estado", "fechaVencimiento");

-- CreateIndex
CREATE INDEX "pagos_planId_idx" ON "pagos"("planId");

-- CreateIndex
CREATE INDEX "logs_actividad_usuarioId_idx" ON "logs_actividad"("usuarioId");

-- CreateIndex
CREATE INDEX "logs_actividad_createdAt_idx" ON "logs_actividad"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "notificaciones_dedupKey_key" ON "notificaciones"("dedupKey");

-- CreateIndex
CREATE INDEX "notificaciones_usuarioId_createdAt_idx" ON "notificaciones"("usuarioId", "createdAt");

-- CreateIndex
CREATE INDEX "notificaciones_estado_idx" ON "notificaciones"("estado");

-- CreateIndex
CREATE INDEX "notificaciones_tipo_idx" ON "notificaciones"("tipo");

-- CreateIndex
CREATE INDEX "documentos_alumno_estado_idx" ON "documentos_alumno"("estado");

-- CreateIndex
CREATE UNIQUE INDEX "documentos_alumno_alumnoId_tipo_key" ON "documentos_alumno"("alumnoId", "tipo");

-- CreateIndex
CREATE INDEX "ejecuciones_tarea_tarea_inicio_idx" ON "ejecuciones_tarea"("tarea", "inicio");

-- CreateIndex
CREATE INDEX "cursadas_profesorId_estado_idx" ON "cursadas"("profesorId", "estado");

-- CreateIndex
CREATE INDEX "cursadas_fechaPractica_idx" ON "cursadas"("fechaPractica");

-- CreateIndex
CREATE INDEX "cursadas_cursoId_idx" ON "cursadas"("cursoId");

-- CreateIndex
CREATE UNIQUE INDEX "mensajes_whatsapp_waId_key" ON "mensajes_whatsapp"("waId");

-- CreateIndex
CREATE INDEX "mensajes_whatsapp_telefono_createdAt_idx" ON "mensajes_whatsapp"("telefono", "createdAt");

-- CreateIndex
CREATE INDEX "mensajes_whatsapp_alumnoId_createdAt_idx" ON "mensajes_whatsapp"("alumnoId", "createdAt");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alumnos" ADD CONSTRAINT "alumnos_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cursos" ADD CONSTRAINT "cursos_profesorId_fkey" FOREIGN KEY ("profesorId") REFERENCES "profesores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modulos_curso" ADD CONSTRAINT "modulos_curso_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "cursos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clases" ADD CONSTRAINT "clases_moduloId_fkey" FOREIGN KEY ("moduloId") REFERENCES "modulos_curso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "materiales" ADD CONSTRAINT "materiales_claseId_fkey" FOREIGN KEY ("claseId") REFERENCES "clases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "progreso_clases" ADD CONSTRAINT "progreso_clases_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "alumnos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "progreso_clases" ADD CONSTRAINT "progreso_clases_claseId_fkey" FOREIGN KEY ("claseId") REFERENCES "clases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inscripciones" ADD CONSTRAINT "inscripciones_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "alumnos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inscripciones" ADD CONSTRAINT "inscripciones_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "cursos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inscripciones" ADD CONSTRAINT "inscripciones_cursadaId_fkey" FOREIGN KEY ("cursadaId") REFERENCES "cursadas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carnets" ADD CONSTRAINT "carnets_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "alumnos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carnets" ADD CONSTRAINT "carnets_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "cursos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carnets" ADD CONSTRAINT "carnets_inscripcionId_fkey" FOREIGN KEY ("inscripcionId") REFERENCES "inscripciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificados" ADD CONSTRAINT "certificados_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "alumnos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificados" ADD CONSTRAINT "certificados_inscripcionId_fkey" FOREIGN KEY ("inscripcionId") REFERENCES "inscripciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "alumnos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_inscripcionId_fkey" FOREIGN KEY ("inscripcionId") REFERENCES "inscripciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logs_actividad" ADD CONSTRAINT "logs_actividad_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_alumno" ADD CONSTRAINT "documentos_alumno_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "alumnos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cursadas" ADD CONSTRAINT "cursadas_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "cursos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cursadas" ADD CONSTRAINT "cursadas_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "sedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cursadas" ADD CONSTRAINT "cursadas_profesorId_fkey" FOREIGN KEY ("profesorId") REFERENCES "profesores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensajes_whatsapp" ADD CONSTRAINT "mensajes_whatsapp_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "alumnos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
