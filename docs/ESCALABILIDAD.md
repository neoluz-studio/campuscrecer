# Escalabilidad y carga

Objetivo del instituto: que puedan entrar **miles de alumnos** y que el campus sea **rápido**.
Este documento separa con cuidado lo que se **midió**, lo que se **estimó** y lo que **todavía no se midió**.

## 1. Lo que se midió

Entorno: PostgreSQL 16.15 real, **100.000 alumnos y 100.000 usuarios** simulados, equipo de 1 núcleo, conexión local
(sin latencia de red). Las consultas replican la forma de las que genera Prisma para la búsqueda de alumnos.
El detalle de cada medición se puede repetir con `prisma/sql/indices-busqueda.sql`.

### Búsqueda de alumnos (pantalla Alumnos, buscador de carnets/certificados/pagos)

| Búsqueda | Lista antes → después | Conteo antes → después |
|---|---|---|
| Una palabra frecuente | 83,6 → **4,0 ms** | 149,4 → 54,2 ms |
| DNI parcial | 118,9 → **15,9 ms** | 141,4 → 45,0 ms |
| Dos palabras (nombre y apellido) | 221,5 → **66,0 ms** | 192,6 → 56,9 ms |
| Localidad | 84,0 → **0,4 ms** | 142,1 → 45,1 ms |
| Sin resultados | 124,6 → **47,0 ms** | 187,9 → 45,4 ms |
| **Total de las 5 búsquedas** | **1.446 ms → 380 ms (3,8 veces más rápido)** | |

Los índices (`npm run db:indices`) se crean en menos de 1 segundo con 100.000 filas y se pueden aplicar más de una vez.
**Limitación:** el conteo exacto (para "Página 1 de N") sigue costando ~45–57 ms porque hay que recorrer todas las
coincidencias. Con cientos de miles de alumnos conviene mostrar "más de 1.000 resultados" en vez del total exacto.

### Verificación de contraseñas (login)

| | bcryptjs (antes) | bcrypt nativo (ahora) |
|---|---|---|
| Tiempo por verificación (costo 12) | 311 ms | 269 ms |
| **Pausa de TODO el servidor mientras calcula** | **203 ms** | **5 ms** |

La ganancia no está en la velocidad de cada cálculo sino en que **ya no congela el servidor**: con bcryptjs un solo
login frenaba a todos los demás pedidos de esa instancia ~200 ms. El nativo trabaja en hilos aparte y además se
reparte entre núcleos. Si la plataforma no tuviera el binario, el sistema cae solo a bcryptjs (mismo formato de hash).
El costo 12 se mantiene a propósito: es lo que encarece adivinar contraseñas.

### Procesamiento de avisos (tareas programadas)
Prueba con tareas simuladas de 100 ms: procesar de a uno 40 avisos tardó 4,0 s; con 5 en paralelo, 0,8 s (**5,0 veces**).
Nunca se supera el límite de simultáneos, se respeta el presupuesto de tiempo y un fallo no detiene a los demás.

### Peso de las pantallas (compilación de producción)
JavaScript compartido por todas las pantallas: 103 kB. Primera carga: login 147 kB, panel de administración 108 kB,
listado de alumnos 109 kB, panel del alumno 108 kB. Middleware: 87,8 kB.

## 2. Lo que se estimó (no es una medición)

- **Logins simultáneos.** Con el bcrypt nativo a ~270 ms, un núcleo resuelve unas 3,7 verificaciones por segundo. Si 500
  alumnos ingresaran *en el mismo segundo* en un servidor de 1 núcleo, el último esperaría ~2 minutos; con 4 núcleos,
  ~35 segundos. En un hosting serverless (Vercel) cada pedido puede atenderse en una instancia distinta. En la práctica
  los ingresos se reparten a lo largo del día y la sesión dura 8 horas.
- **Avisos por corrida.** Cada aviso (consultas + mail o WhatsApp) toma unos 300 ms *(estimado)*. Con el presupuesto de
  50 s y 5 en paralelo salen del orden de **700 a 800 avisos por corrida**. Si en un día hay más, el resto sale en la
  corrida siguiente (todas las tareas son retomables). Ajustes: subir `CONCURRENCIA_AVISOS` (hasta 20) o correr la tarea
  más seguido (en Vercel Pro el cron admite frecuencias de minutos; ver `vercel.json`).

## 3. Lo que todavía NO se midió

- **El rendimiento de la aplicación completa de punta a punta** (páginas + base + red). El entorno donde se desarrolló
  no podía ejecutar el motor de Prisma, así que no se pudo levantar la aplicación contra una base real.
  Para eso queda armada la prueba de carga (sección 5): **hay que correrla en un entorno de ensayo antes de lanzar**.
- Envíos reales de mail y de WhatsApp (dependen del proveedor).
- Comportamiento con la latencia real entre el servidor de la aplicación y la base de datos.

## 4. Recomendaciones de infraestructura

1. **Conexiones a la base de datos.** Cada instancia serverless abre su propio grupo de conexiones; con miles de
   usuarios se agotan las conexiones de PostgreSQL. Usar la URL del **pooler** (pgbouncer / Neon / Supabase) en
   `DATABASE_URL` con `?pgbouncer=true&connection_limit=3`, y la conexión directa solo en `DIRECT_URL` (migraciones).
2. **Rate limit compartido**: configurar Upstash Redis. Sin eso, cada instancia cuenta por separado y el límite es mucho más flojo.
3. **Índices de búsqueda**: correr `npm run db:indices` después de la primera migración.
4. **Región**: poner la aplicación y la base de datos en la misma región (idealmente la más cercana a Argentina, p. ej. São Paulo).
5. **Si el crecimiento supera lo que alcanzan las tareas diarias** (decenas de miles de avisos), mover el envío a una cola
   (QStash, Inngest u otra). El diseño actual (registro en `Notificacion` + `dedupKey` + reintentos) ya está preparado para eso.
6. **Backups** con restauración a un punto en el tiempo, y una restauración de prueba.

## 5. Cómo medir tu propio servidor

```bash
# 1) En el ENTORNO DE ENSAYO (nunca producción):
LIMITE_LOGIN_TOTAL_IP=100000     # variable de entorno del staging: toda la carga sale de una sola IP
npm run db:seed-carga -- --cantidad=500 --confirmo-que-no-es-produccion

# 2) Con k6 instalado (https://k6.io):
k6 run -e BASE_URL=https://staging.tu-dominio.com \
       -e USUARIOS="carga00001:ClaveDePrueba-1,carga00002:ClaveDePrueba-1" \
       -e VUS=300 loadtest/campus.js
```
Simula alumnos que ingresan una vez y navegan 15 pantallas con pausas de lectura. Criterios de aprobación incluidos:
menos de 1 % de errores, 95 % de las pantallas en menos de 0,8 s y 95 % de los logins en menos de 3 s.
Subí `VUS` por etapas (100, 300, 1.000) y mirá dónde empieza a degradarse: ahí está el límite real de tu configuración.
