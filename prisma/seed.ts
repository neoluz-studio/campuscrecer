/**
 * Seed inicial de la base de datos.
 * Ejecutar con: npm run db:seed
 *
 * Crea:
 * - 1 Super Admin
 * - 1 Admin
 * - 1 Profesor
 * - 1 Curso publicado con 2 módulos y 4 clases
 * - 2 Alumnos inscriptos, con progreso, carnet, pago y certificado de ejemplo
 *
 * IMPORTANTE: las contraseñas generadas acá son solo para el ambiente de
 * desarrollo/demo. Cambiarlas (o borrar estos usuarios) antes de producción.
 */
import { PrismaClient, Role, EstadoCurso, TipoMaterial, EstadoPago } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

// El seed carga contraseñas de demo conocidas: jamás debe correr en producción
// sin que alguien lo decida de forma explícita y con contraseñas propias.
const esProduccion = process.env.NODE_ENV === "production";
if (esProduccion && (process.env.ALLOW_SEED !== "true" || !process.env.SEED_SUPERADMIN_PASSWORD)) {
  console.error("Seed bloqueado en producción. Definí ALLOW_SEED=true y SEED_SUPERADMIN_PASSWORD para continuar.");
  process.exit(1);
}
const PASS_SUPERADMIN = process.env.SEED_SUPERADMIN_PASSWORD ?? "SuperAdmin123!";

async function hash(password: string) {
  return bcrypt.hash(password, 12);
}

function codigo(prefijo: "CARN" | "CERT") {
  return `${prefijo}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
}

async function main() {
  console.log("Sembrando base de datos...");

  // ---------------------------------------------------------------------
  // SUPER ADMIN
  // ---------------------------------------------------------------------
  const superAdmin = await prisma.usuario.upsert({
    where: { username: "superadmin" },
    update: {},
    create: {
      username: "superadmin",
      email: "superadmin@crecerinstituto.com.ar",
      nombre: "Super",
      apellido: "Admin",
      passwordHash: await hash(PASS_SUPERADMIN),
      role: Role.SUPER_ADMIN,
      debeCambiarPass: esProduccion,
    },
  });

  // ---------------------------------------------------------------------
  // ADMIN
  // ---------------------------------------------------------------------
  const admin = await prisma.usuario.upsert({
    where: { username: "admin.instituto" },
    update: {},
    create: {
      username: "admin.instituto",
      email: "admin@crecerinstituto.com.ar",
      nombre: "María",
      apellido: "González",
      passwordHash: await hash("Admin123!"),
      role: Role.ADMIN,
      debeCambiarPass: false,
      creadoPorId: superAdmin.id,
    },
  });

  // ---------------------------------------------------------------------
  // PROFESOR
  // ---------------------------------------------------------------------
  const usuarioProfesor = await prisma.usuario.upsert({
    where: { username: "carlos.rodriguez" },
    update: {},
    create: {
      username: "carlos.rodriguez",
      email: "carlos.rodriguez@crecerinstituto.com.ar",
      nombre: "Carlos",
      apellido: "Rodríguez",
      passwordHash: await hash("Profesor123!"),
      role: Role.PROFESOR,
      debeCambiarPass: false,
      creadoPorId: admin.id,
      profesor: { create: { especialidad: "Desarrollo Web", bio: "Docente con 10 años de experiencia." } },
    },
    include: { profesor: true },
  });
  const profesor = usuarioProfesor.profesor!;

  // ---------------------------------------------------------------------
  // CURSO DE EJEMPLO
  // ---------------------------------------------------------------------
  const curso = await prisma.curso.upsert({
    where: { slug: "introduccion-al-desarrollo-web" },
    update: {},
    create: {
      nombre: "Introducción al Desarrollo Web",
      slug: "introduccion-al-desarrollo-web",
      descripcion: "Aprendé los fundamentos de HTML, CSS y JavaScript desde cero.",
      duracionHoras: 40,
      estado: EstadoCurso.PUBLICADO,
      precio: 25000,
      profesorId: profesor.id,
      modulos: {
        create: [
          {
            titulo: "Fundamentos de HTML",
            orden: 1,
            clases: {
              create: [
                {
                  titulo: "Estructura de una página HTML",
                  orden: 1,
                  contenidoTexto:
                    "En esta clase vemos la estructura básica de un documento HTML: doctype, head y body.",
                  materiales: {
                    create: [{ nombre: "Guía HTML básico.pdf", tipo: TipoMaterial.PDF, url: "https://example.com/guia-html.pdf" }],
                  },
                },
                {
                  titulo: "Etiquetas semánticas",
                  orden: 2,
                  contenidoTexto: "Uso de header, nav, main, section, article y footer para un HTML más accesible.",
                },
              ],
            },
          },
          {
            titulo: "Fundamentos de CSS",
            orden: 2,
            clases: {
              create: [
                { titulo: "Selectores y especificidad", orden: 1, contenidoTexto: "Cómo funcionan los selectores CSS y la cascada." },
                { titulo: "Flexbox y Grid", orden: 2, contenidoTexto: "Layouts modernos con Flexbox y CSS Grid." },
              ],
            },
          },
        ],
      },
    },
    include: { modulos: { include: { clases: true } } },
  });

  // ---------------------------------------------------------------------
  // ALUMNOS DE EJEMPLO
  // ---------------------------------------------------------------------
  const usuarioAlumno1 = await prisma.usuario.upsert({
    where: { username: "juan.perez" },
    update: {},
    create: {
      username: "juan.perez",
      email: "juan.perez@email.com",
      nombre: "Juan",
      apellido: "Pérez",
      passwordHash: await hash("Bienvenido123!"),
      role: Role.ALUMNO,
      debeCambiarPass: true,
      creadoPorId: admin.id,
      alumno: { create: { dni: "30111222", telefono: "+54 9 11 1234-5678" } },
    },
    include: { alumno: true },
  });

  const usuarioAlumno2 = await prisma.usuario.upsert({
    where: { username: "pedro.lopez" },
    update: {},
    create: {
      username: "pedro.lopez",
      email: "pedro.lopez@email.com",
      nombre: "Pedro",
      apellido: "López",
      passwordHash: await hash("Bienvenido123!"),
      role: Role.ALUMNO,
      debeCambiarPass: true,
      creadoPorId: admin.id,
      alumno: { create: { dni: "30333444", telefono: "+54 9 11 8765-4321" } },
    },
    include: { alumno: true },
  });

  const alumno1 = usuarioAlumno1.alumno!;
  const alumno2 = usuarioAlumno2.alumno!;

  // Inscripciones (acceso al material del curso, sin cursada presencial)
  for (const a of [alumno1, alumno2]) {
    const ya = await prisma.inscripcion.findFirst({ where: { alumnoId: a.id, cursoId: curso.id, cursadaId: null } });
    if (!ya) await prisma.inscripcion.create({ data: { alumnoId: a.id, cursoId: curso.id } });
  }

  // Procedencia de los alumnos, una sede y una cursada de ejemplo con el profesor asignado
  await prisma.alumno.update({ where: { id: alumno1.id }, data: { localidad: "Berazategui", provincia: "Buenos Aires" } });
  await prisma.alumno.update({ where: { id: alumno2.id }, data: { localidad: "Quilmes", provincia: "Buenos Aires" } });

  const sede =
    (await prisma.sede.findFirst({ where: { nombre: "Sede Central" } })) ??
    (await prisma.sede.create({
      data: { nombre: "Sede Central", localidad: "Berazategui", provincia: "Buenos Aires", direccion: "Dirección de ejemplo 123" },
    }));
  const diasDesdeHoy = (n: number, hora: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    d.setHours(hora, 0, 0, 0);
    return d;
  };
  const cursada = await prisma.cursada.create({
    data: {
      cursoId: curso.id,
      sedeId: sede.id,
      profesorId: profesor.id,
      fechaTeoria: diasDesdeHoy(3, 9),
      fechaPractica: diasDesdeHoy(5, 9),
      cupo: 20,
    },
  });
  for (const a of [alumno1, alumno2]) {
    await prisma.inscripcion.create({ data: { alumnoId: a.id, cursoId: curso.id, cursadaId: cursada.id } });
  }

  // Progreso de ejemplo para Juan (2 de 4 clases completadas)
  const clasesCurso = curso.modulos.flatMap((m) => m.clases);
  for (const clase of clasesCurso.slice(0, 2)) {
    await prisma.progresoClase.upsert({
      where: { alumnoId_claseId: { alumnoId: alumno1.id, claseId: clase.id } },
      update: {},
      create: { alumnoId: alumno1.id, claseId: clase.id, completado: true, fechaFin: new Date() },
    });
  }

  // Carnet para Juan (activo) y Pedro (pausado por falta de pago)
  await prisma.carnet.create({
    data: {
      codigo: codigo("CARN"),
      alumnoId: alumno1.id,
      cursoId: curso.id,
      estado: "ACTIVO",
    },
  }).catch(() => undefined);

  await prisma.carnet.create({
    data: {
      codigo: codigo("CARN"),
      alumnoId: alumno2.id,
      cursoId: curso.id,
      estado: "SUSPENDIDO",
    },
  }).catch(() => undefined);

  // Pagos de ejemplo
  await prisma.pago.create({
    data: {
      alumnoId: alumno1.id,
      concepto: "Cuota mensual - Introducción al Desarrollo Web",
      monto: 25000,
      estado: EstadoPago.COMPLETO,
      fechaPago: new Date(),
    },
  });
  await prisma.pago.create({
    data: {
      alumnoId: alumno2.id,
      concepto: "Cuota mensual - Introducción al Desarrollo Web",
      monto: 25000,
      estado: EstadoPago.PENDIENTE,
      fechaVencimiento: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    },
  });

  // Legajo de ejemplo: un alumno con todo aprobado y otro con documentación pendiente.
  const TIPOS_LEGAJO = ["DNI_FRENTE", "DNI_DORSO", "FOTO"] as const;
  await prisma.documentoAlumno.createMany({
    data: [
      ...TIPOS_LEGAJO.map((tipo) => ({ alumnoId: alumno1.id, tipo, estado: "APROBADO" as const })),
      ...TIPOS_LEGAJO.map((tipo) => ({ alumnoId: alumno2.id, tipo, estado: "PENDIENTE" as const })),
    ],
    skipDuplicates: true,
  });

  console.log("\nSeed completado.");
  if (esProduccion) {
    console.log("Super admin creado con la contraseña de SEED_SUPERADMIN_PASSWORD (deberá cambiarla al ingresar).\n");
    return;
  }
  console.log("Usuarios de prueba (solo desarrollo):\n");
  console.log("  SUPER ADMIN   -> usuario: superadmin          | password: SuperAdmin123!");
  console.log("  ADMIN         -> usuario: admin.instituto     | password: Admin123!");
  console.log("  PROFESOR      -> usuario: carlos.rodriguez    | password: Profesor123!");
  console.log("  ALUMNO        -> usuario: juan.perez          | password: Bienvenido123!");
  console.log("  ALUMNO        -> usuario: pedro.lopez         | password: Bienvenido123!");
  console.log("\nTodos (excepto admins/profesor) deben cambiar la contraseña en el primer ingreso.\n");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
