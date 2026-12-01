import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bell, CalendarDays, MapPin } from "lucide-react";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { CarnetDigital } from "@/components/marca/CarnetDigital";
import { formatoFechaHora } from "@/lib/fechas";
import { progresoDeCurso } from "@/lib/servicios/progreso";

export default async function AlumnoDashboardPage() {
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");

  const alumno = await prisma.alumno.findUnique({
    where: { usuarioId: session.user.id },
    select: {
      id: true,
      usuario: { select: { nombre: true, apellido: true } },
      carnets: {
        select: { codigo: true, estado: true, fechaEmision: true, fechaVencimiento: true, curso: { select: { nombre: true } } },
        orderBy: [{ estado: "asc" }, { fechaVencimiento: "desc" }],
        take: 1,
      },
      inscripciones: {
        where: { estado: "ACTIVA" },
        select: {
          id: true, cursoId: true, aprobadaAt: true,
          curso: { select: { nombre: true } },
          cursada: {
            select: { estado: true, fechaTeoria: true, fechaPractica: true, sede: { select: { nombre: true, localidad: true, direccion: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!alumno) return <p className="text-center py-16 text-gris-600 text-sm">Esta cuenta no tiene un perfil de alumno asociado.</p>;

  const avisos = await prisma.notificacion.findMany({
    where: { usuarioId: session.user.id, NOT: { tipo: "CREDENCIALES" } },
    select: { id: true, asunto: true, createdAt: true, leidaAt: true },
    orderBy: { createdAt: "desc" },
    take: 3,
  });

  const ahora = Date.now();
  const proxima = alumno.inscripciones
    .filter((i) => i.cursada && ["PROGRAMADA", "EN_CURSO"].includes(i.cursada.estado) && !i.aprobadaAt)
    .map((i) => ({ i, fecha: [i.cursada!.fechaTeoria, i.cursada!.fechaPractica].filter((f): f is Date => !!f && f.getTime() >= ahora - 86_400_000).sort((a, b) => a.getTime() - b.getTime())[0] }))
    .filter((x) => x.fecha)
    .sort((a, b) => a.fecha.getTime() - b.fecha.getTime())[0];

  // Material de estudio: solo cursos con clases cargadas (los presenciales sin material no muestran progreso)
  const vistos = new Set<string>();
  const conMaterial = [];
  for (const ins of alumno.inscripciones) {
    if (vistos.has(ins.cursoId)) continue;
    vistos.add(ins.cursoId);
    const p = await progresoDeCurso(alumno.id, ins.cursoId);
    if (p.total > 0) conMaterial.push({ ins, p });
  }

  const carnet = alumno.carnets[0];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-gris-950">Hola, {alumno.usuario.nombre}</h2>
        <p className="text-gris-600 mt-1">{carnet ? "Este es tu carnet y lo que viene en tu cursada." : "Acá vas a ver tu cursada, tu carnet y tus certificados."}</p>
      </div>

      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-6 items-start">
        <div>
          {carnet ? (
            <CarnetDigital
              nombre={`${alumno.usuario.nombre} ${alumno.usuario.apellido}`}
              curso={carnet.curso.nombre}
              codigo={carnet.codigo}
              emision={carnet.fechaEmision}
              vencimiento={carnet.fechaVencimiento}
              estado={carnet.estado}
            />
          ) : (
            <div className="rounded-hoja border-2 border-dashed border-turquesa-200 bg-turquesa-50/60 p-8 text-center">
              <p className="font-display text-lg font-semibold text-turquesa-800">Tu carnet te está esperando</p>
              <p className="text-sm text-gris-600 mt-1">Se emite solo cuando aprobás la teoría y la práctica.</p>
            </div>
          )}
          {carnet && (
            <Link href="/alumno/carnet" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-turquesa-700 hover:text-turquesa-800">
              Ver carnet y descargar PDF <ArrowRight size={14} />
            </Link>
          )}
        </div>

        <div className="space-y-6">
          <section className="bg-white border border-gris-100 rounded-panel shadow-suave p-5">
            <h3 className="font-display text-base font-semibold text-gris-950 flex items-center gap-2"><CalendarDays size={17} className="text-celeste-600" /> Tu próxima cita</h3>
            {proxima ? (
              <div className="mt-3">
                <p className="font-medium text-gris-900">{proxima.i.curso.nombre}</p>
                <p className="text-sm text-turquesa-800 font-semibold mt-1">{formatoFechaHora(proxima.fecha)}</p>
                <p className="text-sm text-gris-600 mt-2 flex items-start gap-1.5"><MapPin size={15} className="mt-0.5 shrink-0" />
                  {proxima.i.cursada!.sede.nombre}, {proxima.i.cursada!.sede.localidad}{proxima.i.cursada!.sede.direccion ? ` · ${proxima.i.cursada!.sede.direccion}` : ""}
                </p>
              </div>
            ) : (
              <p className="text-sm text-gris-500 mt-3">No tenés cursadas pendientes. Si necesitás renovar tu carnet, comunicate con el instituto.</p>
            )}
          </section>

          <section className="bg-white border border-gris-100 rounded-panel shadow-suave p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-gris-950 flex items-center gap-2"><Bell size={17} className="text-turquesa-600" /> Avisos</h3>
              <Link href="/alumno/notificaciones" className="text-sm font-medium text-turquesa-700">Ver todos</Link>
            </div>
            <ul className="mt-3 divide-y divide-gris-100">
              {avisos.map((a) => (
                <li key={a.id} className="py-2.5 flex items-start gap-2.5">
                  <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${a.leidaAt ? "bg-gris-300" : "bg-turquesa-500"}`} />
                  <span className="text-sm text-gris-800">{a.asunto}</span>
                </li>
              ))}
              {avisos.length === 0 && <li className="py-2 text-sm text-gris-500">No tenés avisos nuevos.</li>}
            </ul>
          </section>
        </div>
      </div>

      {conMaterial.length > 0 && (
        <section>
          <h3 className="font-display text-lg font-semibold text-gris-950 mb-3">Material de estudio</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            {conMaterial.map(({ ins, p }) => (
              <Link key={ins.cursoId} href={`/alumno/cursos/${ins.cursoId}`} className="block bg-white border border-gris-100 rounded-card shadow-suave p-5 hover:border-turquesa-300 transition-colors">
                <p className="font-medium text-gris-900">{ins.curso.nombre}</p>
                <p className="text-xs text-gris-500 mt-0.5">{p.completadas} de {p.total} clases</p>
                <div className="mt-3 h-2 rounded-full bg-gris-100 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-celeste-500 to-turquesa-500" style={{ width: `${p.porcentaje}%` }} /></div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
