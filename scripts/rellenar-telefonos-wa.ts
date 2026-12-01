/**
 * Completa `telefonoWa` (número normalizado) en los alumnos que ya estaban cargados antes de
 * activar WhatsApp. No toca el consentimiento: eso lo registra administración alumno por alumno.
 *   npm run wa:rellenar-telefonos
 */
import { PrismaClient } from "@prisma/client";
import { normalizarTelefonoAR } from "../src/lib/whatsapp/telefono";

try {
  (process as unknown as { loadEnvFile?: (p: string) => void }).loadEnvFile?.(".env");
} catch {
  /* sin .env */
}

const prisma = new PrismaClient();

async function main() {
  const alumnos = await prisma.alumno.findMany({ where: { telefono: { not: null }, telefonoWa: null }, select: { id: true, telefono: true } });
  let ok = 0;
  const invalidos: string[] = [];
  for (const a of alumnos) {
    const n = normalizarTelefonoAR(a.telefono);
    if (n) {
      await prisma.alumno.update({ where: { id: a.id }, data: { telefonoWa: n } });
      ok++;
    } else invalidos.push(a.id);
  }
  console.log(`Normalizados: ${ok}. Con teléfono inválido (revisar a mano): ${invalidos.length}`);
  if (invalidos.length) console.log(invalidos.slice(0, 50).join("\n"));
}

main().finally(() => prisma.$disconnect());
