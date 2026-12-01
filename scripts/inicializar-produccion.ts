/**
 * Arranque limpio de producción: crea SOLO el/los super administradores (los dueños). No carga alumnos, cursos,
 * profesores ni ningún dato de ejemplo: el instituto empieza vacío y carga todo desde el campus.
 *
 *   INICIAL_SUPERADMIN_USERNAME=dueno1 INICIAL_SUPERADMIN_EMAIL=dueno@instituto.com \
 *   INICIAL_SUPERADMIN_NOMBRE=Ana INICIAL_SUPERADMIN_APELLIDO=Pérez \
 *   INICIAL_SUPERADMIN_PASSWORD='una-clave-larga-y-unica' npm run db:inicializar
 *
 * Se puede repetir para sumar más dueños (cambiando usuario y email). La clave es temporal: se cambia al primer ingreso.
 * La clave debe cumplir la política de contraseñas (mínimo 10, sin palabras comunes ni datos personales).
 */
import { PrismaClient, Role } from "@prisma/client";
import { hashPassword } from "../src/lib/hash";
import { validarPasswordNueva } from "../src/lib/password";

try {
  (process as unknown as { loadEnvFile?: (p: string) => void }).loadEnvFile?.(".env");
} catch {
  /* sin .env */
}

async function main() {
  const username = process.env.INICIAL_SUPERADMIN_USERNAME?.trim().toLowerCase() ?? "";
  const email = process.env.INICIAL_SUPERADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const nombre = process.env.INICIAL_SUPERADMIN_NOMBRE?.trim() || "Administrador";
  const apellido = process.env.INICIAL_SUPERADMIN_APELLIDO?.trim() || "Principal";
  const password = process.env.INICIAL_SUPERADMIN_PASSWORD ?? "";

  const faltan = [!username && "INICIAL_SUPERADMIN_USERNAME", !email && "INICIAL_SUPERADMIN_EMAIL", !password && "INICIAL_SUPERADMIN_PASSWORD"].filter(Boolean);
  if (faltan.length) {
    console.error(`Faltan variables: ${faltan.join(", ")}`);
    process.exit(1);
  }
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    console.error("El usuario debe tener de 3 a 30 caracteres: letras minúsculas, números, punto, guion o guion bajo.");
    process.exit(1);
  }
  const motivo = validarPasswordNueva(password, { username, email, nombre, apellido });
  if (motivo) {
    console.error(`La contraseña no es válida: ${motivo}`);
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const existente = await prisma.usuario.findFirst({ where: { OR: [{ username }, { email }] }, select: { id: true } });
    if (existente) {
      console.error("Ya existe un usuario con ese nombre de usuario o email. No se hizo nada.");
      process.exit(1);
    }
    await prisma.usuario.create({
      data: { username, email, nombre, apellido, passwordHash: await hashPassword(password), role: Role.SUPER_ADMIN, debeCambiarPass: true },
    });
    const total = await prisma.usuario.count({ where: { role: Role.SUPER_ADMIN } });
    console.log(`✔ Super administrador "${username}" creado (deberá cambiar la contraseña al ingresar). Super administradores en total: ${total}.`);
    if (total < 2) console.log("Recomendación: creá al menos dos dueños, para no depender de una sola cuenta.");
  } finally {
    await prisma.$disconnect();
  }
}

void main();
