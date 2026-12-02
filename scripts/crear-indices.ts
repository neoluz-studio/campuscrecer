/**
 * Aplica los índices de búsqueda (prisma/sql/indices-busqueda.sql). Se puede correr las veces que haga falta.
 *   npm run db:indices
 * Requiere que las tablas ya existan (correr antes `npx prisma migrate deploy`).
 */
import { readFileSync } from "fs";
import { join } from "path";
import { PrismaClient } from "@prisma/client";

/** Separa el archivo en sentencias sueltas, ignorando comentarios. */
export function dividirSentencias(sql: string): string[] {
  return sql
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function main() {
  try {
    (process as unknown as { loadEnvFile?: (p: string) => void }).loadEnvFile?.(".env");
  } catch {
    /* sin .env */
  }
  const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DIRECT_URL,
    },
  },
});
  const sentencias = dividirSentencias(readFileSync(join(__dirname, "..", "prisma", "sql", "indices-busqueda.sql"), "utf8"));
  try {
    for (const s of sentencias) {
      // El archivo es propio y fijo (no recibe datos de usuarios), por eso se puede ejecutar tal cual
      await prisma.$executeRawUnsafe(s);
      console.log("✔", s.split("\n")[0].slice(0, 90));
    }
    console.log(`\n${sentencias.length} sentencias aplicadas.`);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1]?.endsWith("crear-indices.ts")) void main();
