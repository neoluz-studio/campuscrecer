import { EstadoCursada, EstadoInscripcion, Prisma, TipoNotificacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CONFIG } from "@/lib/config";
import { formatoFechaHora, rangoDiaART } from "@/lib/fechas";
import { registrarAuditoria } from "@/lib/audit";
import { notificar } from "./notificaciones";
import { enParalelo } from "@/lib/paralelo";

export type ResultadoInscripcion =
  | { ok: true; inscriptos: number; yaInscriptos: string[]; noEncontrados: string[]; sinCupo: string[] }
  | { ok: false; status: number; error: string };

const soloDigitos = (s: string) => s.replace(/\D/g, "");

/** Inscribe alumnos (por DNI) en una cursada, respetando el cupo, y les avisa fechas y sede. */
export async function inscribirPorDni(p: { cursadaId: string; dnis: string[]; actorId: string; ip: string | null }): Promise<ResultadoInscripcion> {
  const cursada = await prisma.cursada.findUnique({
    where: { id: p.cursadaId },
    include: { curso: { select: { nombre: true } }, sede: true, _count: { select: { inscripciones: true } } },
  });
  if (!cursada) return { ok: false, status: 404, error: "Cursada no encontrada" };
  if (cursada.estado === EstadoCursada.FINALIZADA || cursada.estado === EstadoCursada.CANCELADA) {
    return { ok: false, status: 409, error: "La cursada ya no admite inscripciones" };
  }

  const pedidos = Array.from(new Set(p.dnis.map(soloDigitos).filter((d) => d.length >= 6)));
  if (pedidos.length === 0) return { ok: false, status: 400, error: "No hay DNI válidos" };
  if (pedidos.length > 200) return { ok: false, status: 400, error: "Máximo 200 DNI por vez" };

  const alumnos = await prisma.alumno.findMany({
    where: { dni: { in: pedidos.flatMap((d) => [d, d.replace(/(\d)(?=(\d{3})+$)/g, "$1.")]) } },
    select: { id: true, dni: true, usuarioId: true, usuario: { select: { nombre: true } } },
  });
  const porDni = new Map(alumnos.map((a) => [soloDigitos(a.dni), a]));

  const noEncontrados: string[] = [];
  const yaInscriptos: string[] = [];
  const sinCupo: string[] = [];
  let ocupados = cursada._count.inscripciones;
  let inscriptos = 0;

  for (const dni of pedidos) {
    const alumno = porDni.get(dni);
    if (!alumno) {
      noEncontrados.push(dni);
      continue;
    }
    if (cursada.cupo !== null && ocupados >= cursada.cupo) {
      sinCupo.push(dni);
      continue;
    }
    let inscripcionId: string;
    try {
      const creada = await prisma.inscripcion.create({
        data: { alumnoId: alumno.id, cursoId: cursada.cursoId, cursadaId: cursada.id, estado: EstadoInscripcion.ACTIVA },
        select: { id: true },
      });
      inscripcionId = creada.id;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        yaInscriptos.push(dni);
        continue;
      }
      throw e;
    }
    ocupados++;
    inscriptos++;

    const fechas = [
      cursada.fechaTeoria ? `Teoría: ${formatoFechaHora(cursada.fechaTeoria)}` : null,
      cursada.fechaPractica ? `Práctica: ${formatoFechaHora(cursada.fechaPractica)}` : null,
    ].filter(Boolean);

    await notificar({
      usuarioId: alumno.usuarioId,
      tipo: TipoNotificacion.CURSADA_ASIGNADA,
      asunto: `Ya estás inscripto en ${cursada.curso.nombre}`,
      cuerpo:
        `Hola ${alumno.usuario.nombre}, ya tenés lugar en ${cursada.curso.nombre}.\n\n` +
        `Sede: ${cursada.sede.nombre} (${cursada.sede.localidad})${cursada.sede.direccion ? `, ${cursada.sede.direccion}` : ""}\n` +
        `${fechas.join("\n")}\n\nTraé tu DNI. Podés ver todo desde el campus.\n\n${CONFIG.nombreInstituto}`,
      dedupKey: `cursada-asignada:${inscripcionId}`,
      metadata: { cursadaId: cursada.id, inscripcionId },
      whatsapp: {
        plantilla: "crecer_cursada_asignada",
        valores: {
          nombre: alumno.usuario.nombre,
          curso: cursada.curso.nombre,
          teoria: cursada.fechaTeoria ? formatoFechaHora(cursada.fechaTeoria) : "a confirmar",
          practica: cursada.fechaPractica ? formatoFechaHora(cursada.fechaPractica) : "a confirmar",
          sede: `${cursada.sede.nombre}, ${cursada.sede.localidad}`,
        },
      },
    });
  }

  await registrarAuditoria({
    usuarioId: p.actorId,
    accion: "INSCRIBIR_EN_CURSADA",
    entidad: "Cursada",
    entidadId: cursada.id,
    despues: { inscriptos, yaInscriptos: yaInscriptos.length, noEncontrados: noEncontrados.length, sinCupo: sinCupo.length },
    ip: p.ip,
  });

  return { ok: true, inscriptos, yaInscriptos, noEncontrados, sinCupo };
}

/** Recuerda el día anterior la teoría y la práctica (una sola vez por inscripto y etapa). */
export async function recordarCursadas(): Promise<Record<string, number>> {
  const [desde, hasta] = rangoDiaART(1);
  let enviados = 0;

  for (const etapa of ["teoria", "practica"] as const) {
    const campo = etapa === "teoria" ? "fechaTeoria" : "fechaPractica";
    const inscripciones = await prisma.inscripcion.findMany({
      where: {
        estado: EstadoInscripcion.ACTIVA,
        aprobadaAt: null,
        cursada: { estado: { in: [EstadoCursada.PROGRAMADA, EstadoCursada.EN_CURSO] }, [campo]: { gte: desde, lte: hasta } },
      },
      select: {
        id: true,
        curso: { select: { nombre: true } },
        alumno: { select: { usuarioId: true, usuario: { select: { nombre: true } } } },
        cursada: { select: { fechaTeoria: true, fechaPractica: true, sede: { select: { nombre: true, direccion: true } } } },
      },
    });

    await enParalelo(inscripciones, async (i) => {
      const fecha = (etapa === "teoria" ? i.cursada?.fechaTeoria : i.cursada?.fechaPractica) as Date;
      const r = await notificar({
        usuarioId: i.alumno.usuarioId,
        tipo: TipoNotificacion.RECORDATORIO_CURSADA,
        asunto: `Mañana: ${etapa === "teoria" ? "teoría" : "práctica"} de ${i.curso.nombre}`,
        cuerpo:
          `Hola ${i.alumno.usuario.nombre}, te recordamos que mañana tenés la ${etapa === "teoria" ? "teoría" : "práctica"} de ${i.curso.nombre}.\n\n` +
          `${formatoFechaHora(fecha)}\nSede: ${i.cursada?.sede.nombre}${i.cursada?.sede.direccion ? `, ${i.cursada.sede.direccion}` : ""}\n\n` +
          `No te olvides del DNI.\n\n${CONFIG.nombreInstituto}`,
        dedupKey: `recordatorio-cursada:${i.id}:${etapa}`,
        whatsapp: {
          plantilla: "crecer_recordatorio_cursada",
          valores: {
            nombre: i.alumno.usuario.nombre,
            etapa: etapa === "teoria" ? "teoría" : "práctica",
            curso: i.curso.nombre,
            fecha: formatoFechaHora(fecha),
            sede: i.cursada?.sede.nombre ?? "la sede",
          },
        },
      });
      if (r.estado === "creada") enviados++;
        });
  }
  return { recordatoriosEnviados: enviados };
}
