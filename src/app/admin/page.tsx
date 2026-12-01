import Link from "next/link";
import { addDays } from "date-fns";
import { Users, CalendarDays, AlarmClock, BellRing, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/ui/StatCard";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { diasHasta, formatoFechaHora } from "@/lib/fechas";
import { formatearFecha } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const ahora = new Date();
  const limite30 = addDays(ahora, 30);

  const [totalAlumnos, alumnosActivos, cursadasActivas, carnetsPorVencer, avisosConProblemas, proximasCursadas, carnetsProximos, ultimosAlumnos] = await Promise.all([
    prisma.alumno.count(),
    prisma.usuario.count({ where: { role: "ALUMNO", estado: "ACTIVO" } }),
    prisma.cursada.count({ where: { estado: { in: ["PROGRAMADA", "EN_CURSO"] } } }),
    prisma.carnet.count({ where: { estado: "ACTIVO", fechaVencimiento: { lte: limite30 } } }),
    prisma.notificacion.count({ where: { estado: "FALLIDA" } }),
    prisma.cursada.findMany({
      where: { estado: { in: ["PROGRAMADA", "EN_CURSO"] } },
      select: {
        id: true, fechaTeoria: true, fechaPractica: true, cupo: true,
        curso: { select: { nombre: true } },
        sede: { select: { nombre: true } },
        _count: { select: { inscripciones: true } },
      },
      orderBy: { fechaPractica: "asc" },
      take: 5,
    }),
    prisma.carnet.findMany({
      where: { estado: "ACTIVO", fechaVencimiento: { lte: limite30 } },
      select: {
        id: true, fechaVencimiento: true,
        curso: { select: { nombre: true } },
        alumno: { select: { id: true, localidad: true, usuario: { select: { nombre: true, apellido: true } } } },
      },
      orderBy: { fechaVencimiento: "asc" },
      take: 5,
    }),
    prisma.alumno.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, fechaIngreso: true, localidad: true, usuario: { select: { nombre: true, apellido: true, estado: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard etiqueta="Alumnos" valor={totalAlumnos} icono={Users} detalle={`${alumnosActivos} activos`} tono="turquesa" />
        <StatCard etiqueta="Cursadas en marcha" valor={cursadasActivas} icono={CalendarDays} detalle="programadas o en curso" tono="celeste" />
        <StatCard etiqueta="Carnets por vencer" valor={carnetsPorVencer} icono={AlarmClock} detalle="en los próximos 30 días" tono="alerta" />
        <StatCard etiqueta="Avisos con error" valor={avisosConProblemas} icono={BellRing} detalle={avisosConProblemas ? "revisá notificaciones" : "todo enviado"} tono={avisosConProblemas ? "peligro" : "gris"} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Panel titulo="Próximas cursadas" enlace="/admin/cursadas">
          {proximasCursadas.map((c) => (
            <Link key={c.id} href={`/admin/cursadas/${c.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-gris-50 transition-colors">
              <div className="min-w-0">
                <p className="font-medium text-gris-900 truncate">{c.curso.nombre}</p>
                <p className="text-xs text-gris-500">{c.sede.nombre} · práctica {c.fechaPractica ? formatoFechaHora(c.fechaPractica) : "a definir"}</p>
              </div>
              <Badge tono="info">{c._count.inscripciones}{c.cupo ? `/${c.cupo}` : ""} alumnos</Badge>
            </Link>
          ))}
          {proximasCursadas.length === 0 && <Vacio texto="No hay cursadas programadas. Creá la primera desde Cursadas." />}
        </Panel>

        <Panel titulo="Carnets por vencer" enlace="/admin/vencimientos">
          {carnetsProximos.map((c) => {
            const dias = c.fechaVencimiento ? diasHasta(c.fechaVencimiento) : 0;
            return (
              <Link key={c.id} href={`/admin/alumnos/${c.alumno.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-gris-50 transition-colors">
                <div className="min-w-0">
                  <p className="font-medium text-gris-900 truncate">{c.alumno.usuario.nombre} {c.alumno.usuario.apellido}</p>
                  <p className="text-xs text-gris-500">{c.curso.nombre}{c.alumno.localidad ? ` · ${c.alumno.localidad}` : ""}</p>
                </div>
                <Badge tono={dias <= 7 ? "peligro" : "alerta"}>{dias <= 0 ? "Vence hoy" : `${dias} d`}</Badge>
              </Link>
            );
          })}
          {carnetsProximos.length === 0 && <Vacio texto="Ningún carnet vence en los próximos 30 días." />}
        </Panel>
      </div>

      <Panel titulo="Últimos alumnos ingresados" enlace="/admin/alumnos">
        {ultimosAlumnos.map((a) => (
          <Link key={a.id} href={`/admin/alumnos/${a.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-gris-50 transition-colors">
            <div className="min-w-0">
              <p className="font-medium text-gris-900 truncate">{a.usuario.nombre} {a.usuario.apellido}</p>
              <p className="text-xs text-gris-500">{a.localidad ?? "Sin localidad"} · ingresó el {formatearFecha(a.fechaIngreso)}</p>
            </div>
            <Badge tono={tonoDeEstado(a.usuario.estado)}>{a.usuario.estado}</Badge>
          </Link>
        ))}
        {ultimosAlumnos.length === 0 && <Vacio texto="Todavía no cargaste alumnos." />}
      </Panel>
    </div>
  );
}

function Panel({ titulo, enlace, children }: { titulo: string; enlace: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-gris-100 rounded-panel shadow-suave overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gris-100">
        <h2 className="font-display text-base font-semibold text-gris-950">{titulo}</h2>
        <Link href={enlace} className="inline-flex items-center gap-1 text-sm font-medium text-turquesa-700 hover:text-turquesa-800">
          Ver todo <ArrowRight size={14} />
        </Link>
      </div>
      <div className="divide-y divide-gris-100">{children}</div>
    </section>
  );
}

function Vacio({ texto }: { texto: string }) {
  return <p className="px-5 py-10 text-center text-sm text-gris-500">{texto}</p>;
}
