# Fase 5: seguridad y carga

Detalle de hallazgos y controles: `docs/SEGURIDAD.md`. Mediciones y límites: `docs/ESCALABILIDAD.md`.

## Resumen
- **Seguridad:** se migró a Next.js 15.5.29 + React 19 (la versión anterior tenía 28 avisos, varios críticos), se corrigieron
  11 problemas concretos y se agregó una auditoría automática del código (`npm run seguridad`) que corre en cada cambio.
- **Carga:** la búsqueda de alumnos es 3,8 veces más rápida con 100.000 alumnos (medido en PostgreSQL real), el login
  ya no congela el servidor, las listas se paginan y las tareas programadas procesan los avisos en paralelo y se pueden retomar.

## Qué se agregó
| Área | Cambio |
|---|---|
| Dependencias | Next 15.5.29, React 19, nodemailer 10.6.1; de 6 vulnerabilidades (1 crítica) a 1 que solo afecta al compilar |
| Sesiones | Cambiar/resetear contraseña cierra todas las sesiones anteriores |
| Contraseñas | Mínimo 10, sin comunes ni datos personales; límite de intentos; hash nativo con respaldo |
| Login | Redirección abierta corregida; límite por IP que solo cuenta fallos (una clase de 30 no se bloquea) |
| Navegador | CSP, HSTS, anti-iframe, no-store en la API; control de origen anti-CSRF |
| Datos personales | Visor de auditoría (dueños), trazabilidad de acceso a fichas, `.gitignore` |
| Búsqueda | Autocompletado de alumnos (reemplaza desplegables con todos los alumnos); listas paginadas; índices de trigramas |
| Tareas | Presupuesto de tiempo, retomables, avisos de vencido ya no se pierden, procesamiento en paralelo |
| Herramientas | `npm run seguridad`, `db:indices`, `db:seed-carga`, `loadtest/campus.js`, CI en `.github/workflows` |

## Migración
```bash
npm install                                   # (usa .npmrc con legacy-peer-deps)
npx prisma migrate dev --name fase5_seguridad # nuevos campos: sesionesValidasDesde, avisoVencidoAt
npm run db:indices                            # índices de búsqueda
```

## Cómo se verificó
- Instalación limpia desde `package-lock.json`, `tsc` sin errores, `next build` de producción, auditoría de código sin hallazgos
  y dependencias sin críticas, todo sobre una copia recién extraída.
- Pruebas automáticas de: política de contraseñas, redirección segura, control de origen, límite de login (incluye el caso de
  una clase en la misma IP), hash con y sin módulo nativo, helper paralelo. La auditoría se probó inyectando código vulnerable.
- Índices y mediciones sobre PostgreSQL 16 real con 100.000 alumnos.

## Lo que NO se verificó
- La aplicación corriendo contra una base real (el motor de Prisma no se pudo ejecutar en el entorno de desarrollo).
- La política de contenido (CSP) en un navegador. Si algo no carga, `CSP_REPORT_ONLY="true"` la deja solo en modo aviso.
- Envíos reales de mail y WhatsApp.
