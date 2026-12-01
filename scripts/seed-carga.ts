/**
 * Crea alumnos de PRUEBA para medir la carga (loadtest/campus.js). Todos usan la misma contraseña conocida,
 * por eso el script se niega a correr en producción y exige una confirmación explícita.
 *
 *   npm run db:seed-carga -- --cantidad=500 --confirmo-que-no-es-produccion
 */
import { PrismaClient, Role } from "@prisma/client";
import { hashPassword } from "../src/lib/hash";

try {
  (process as unknown as { loadEnvFile?: (p: string) => void }).loadEnvFile?.(".env");
} catch {
  /* sin .env */
}

const CLAVE = "ClaveDePrueba-1";
const LOCALIDADES = ["Berazategui", "Quilmes", "Florencio Varela", "Avellaneda", "Lanús", "La Plata"];

async function main() {
  const args = process.argv.slice(2);
  const cantidad = Number(args.find((a) => a.startsWith("--cantidad="))?.split("=")[1] ?? 200);
  if (process.env.NODE_ENV === "production" || !args.includes("--confirmo-que-no-es-produccion")) {
    console.error("Se niega a correr: agregá --confirmo-que-no-es-produccion y no lo uses con datos reales.");
    process.exit(1);
  }
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20000) {
    console.error("--cantidad debe ser un entero entre 1 y 20000");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const passwordHash = await hashPassword(CLAVE); // se calcula una sola vez y se reutiliza
    const nombres = Array.from({ length: cantidad }, (_, i) => `carga${String(i + 1).padStart(5, "0")}`);

    await prisma.usuario.createMany({
      data: nombres.map((u) => ({
        username: u,
        email: `${u}@prueba-carga.invalid`,
        nombre: "Carga",
        apellido: u.slice(5),
        passwordHash,
        role: Role.ALUMNO,
        debeCambiarPass: false,
      })),
      skipDuplicates: true,
    });

    const usuarios = await prisma.usuario.findMany({ where: { username: { in: nombres } }, select: { id: true, username: true } });
    await prisma.alumno.createMany({
      data: usuarios.map((u, i) => ({
        usuarioId: u.id,
        dni: String(90000000 + i),
        localidad: LOCALIDADES[i % LOCALIDADES.length],
        provincia: "Buenos Aires",
      })),
      skipDuplicates: true,
    });

    console.log(`${usuarios.length} alumnos de prueba (usuarios carga00001...). Contraseña: ${CLAVE}`);
    console.log(`USUARIOS="${nombres.slice(0, 50).map((n) => `${n}:${CLAVE}`).join(",")}"`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
