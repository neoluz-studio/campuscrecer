# Campus Crecer Instituto

Campus web para el instituto de cursos de autoelevadores: alumnos, cursadas, carnets con vencimiento, certificados,
avisos por mail y WhatsApp. Next.js 15 · React 19 · PostgreSQL · Prisma · NextAuth.

## Puesta en marcha
```bash
cp .env.example .env            # completar los valores (ver comentarios dentro)
npm install
npx prisma migrate dev --name init   # crea las tablas y genera la primera migración (prisma/migrations)
npm run db:indices              # índices de búsqueda
npm run db:seed                 # datos de ejemplo (solo desarrollo)
npm run dev                     # http://localhost:3000
```

## Comandos útiles
| Comando | Para qué |
|---|---|
| `npm run typecheck` | Verifica los tipos |
| `npm run seguridad` | Auditoría automática de seguridad del código |
| `npm run db:indices` | Índices de búsqueda por texto (idempotente) |
| `npm run wa:plantillas crear` | Crea las plantillas de WhatsApp en Meta |
| `npm run db:seed-carga -- --cantidad=500 --confirmo-que-no-es-produccion` | Alumnos de prueba para medir carga |

## Documentación (`docs/`)
`SEGURIDAD.md` (empezar acá antes de usar datos reales) · `ESCALABILIDAD.md` · `WHATSAPP.md` · `WHATSAPP_PLANTILLAS.md` ·
`FASE1.md` a `FASE5.md` (qué se hizo en cada etapa).
