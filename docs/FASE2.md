# Fase 2: núcleo del instituto (cursos presenciales de autoelevadores)

## Flujo

1. Administración crea **sedes** y **cursadas** (curso + sede + profesor + fecha de teoría + fecha de práctica + cupo).
2. Inscribe alumnos pegando sus **DNI** (hasta 200 por vez). Cada alumno recibe por mail/WhatsApp sede y fechas.
3. El día anterior a la teoría y a la práctica se envía un recordatorio automático.
4. El **profesor** de la cursada (o administración) carga el resultado de teoría y de práctica.
5. Cuando ambas están **aprobadas** se emiten solos el certificado y el carnet. El carnet vence según la
   vigencia del curso (`Curso.vigenciaCarnetMeses`, por defecto 12: confirmar con el instituto) y el alumno recibe el aviso.
6. A los 30 y a los 7 días del vencimiento se avisa para renovar. Al vencer, el carnet pasa a VENCIDO.
7. Renovar = inscribir de nuevo al alumno en una nueva cursada. Un alumno puede cursar el mismo curso más de una vez.

## Privacidad del profesor

`/profesor/cursadas/[id]` selecciona únicamente nombre, apellido, localidad y provincia. No se consulta DNI, teléfono,
email, dirección ni documentación. Un profesor solo accede a cursadas donde figura como profesor (404 si no), y la
API de resultados rechaza con 403 cualquier intento sobre cursadas ajenas.

## Piezas

| Pieza | Dónde |
|---|---|
| Modelo: Sede, Cursada, resultados por etapa, carnet/certificado enlazados a la inscripción | `prisma/schema.prisma` |
| Aprobación y emisión automática (idempotente) | `servicios/aprobacion.ts` |
| Inscripción por DNI con cupo + recordatorios | `servicios/cursadas.ts` |
| Vencimientos y avisos de renovación | `servicios/vencimientos.ts` |
| Fechas en horario argentino (UTC-3) | `lib/fechas.ts` |
| Pantallas admin | `/admin/cursadas`, `/admin/cursadas/[id]`, `/admin/vencimientos` |
| Pantallas profesor | `/profesor/cursadas`, `/profesor/cursadas/[id]` |
| Alumno: aviso de renovación en Mi carnet | `app/alumno/carnet/page.tsx` |

## Migración

El cambio de `Inscripcion` reemplaza la clave única `(alumno, curso)` por `(alumno, cursada)`. Las inscripciones
existentes quedan con `cursadaId = null` y siguen funcionando. Correr:
`npx prisma migrate dev --name fase2_cursadas_y_carnets`

## Notas

- Sin pagos por ahora: las tareas de cuotas siguen en el catálogo pero no hacen nada sin registros.
- Las inscripciones creadas desde el alta del alumno (sin cursada) dan acceso al material del curso; ya no hay
  restricción de duplicado para ellas.
