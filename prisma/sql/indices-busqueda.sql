-- Índices de búsqueda por texto (pg_trgm).
--
-- Prisma traduce `contains` con `mode: "insensitive"` a ILIKE '%texto%', y un índice común no puede
-- acelerar un comodín al principio. Los índices de trigramas sí. Se usan en: listado y buscador de
-- alumnos (nombre, apellido, DNI, localidad) y listas de carnets y certificados (código, curso).
--
-- Es seguro correrlo más de una vez (IF NOT EXISTS). Aplicar con:  npm run db:indices
-- Medición real con 100.000 alumnos en docs/ESCALABILIDAD.md.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS usuarios_nombre_trgm_idx        ON usuarios     USING gin (nombre gin_trgm_ops);
CREATE INDEX IF NOT EXISTS usuarios_apellido_trgm_idx      ON usuarios     USING gin (apellido gin_trgm_ops);
CREATE INDEX IF NOT EXISTS alumnos_dni_trgm_idx            ON alumnos      USING gin (dni gin_trgm_ops);
CREATE INDEX IF NOT EXISTS alumnos_localidad_trgm_idx      ON alumnos      USING gin (localidad gin_trgm_ops);
CREATE INDEX IF NOT EXISTS carnets_codigo_trgm_idx         ON carnets      USING gin (codigo gin_trgm_ops);
CREATE INDEX IF NOT EXISTS certificados_codigo_trgm_idx    ON certificados USING gin (codigo gin_trgm_ops);
CREATE INDEX IF NOT EXISTS certificados_curso_trgm_idx     ON certificados USING gin ("cursoNombre" gin_trgm_ops);
