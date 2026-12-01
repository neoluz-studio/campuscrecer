import { notFound, redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/Badge";
import { formatoFechaHora } from "@/lib/fechas";
import { ResultadoSelect } from "@/components/cursadas/ResultadoSelect";

export default async function ProfesorCursadaPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const session = await sesionActiva();
  if (!session?.user) redirect("/login");

  const cursada = await prisma.cursada.findFirst({
    where: { id: params.id, ...(session.user.role === "PROFESOR" ? { profesor: { usuarioId: session.user.id } } : {}) },
    select: {
      id: true,
      fechaTeoria: true,
      fechaPractica: true,
      curso: { select: { nombre: true } },
      sede: { select: { nombre: true, localidad: true } },
      inscripciones: {
        orderBy: { alumno: { usuario: { apellido: "asc" } } },
        select: {
          id: true,
          resultadoTeoria: true,
          resultadoPractica: true,
          aprobadaAt: true,
          // PRIVACIDAD: el profesor solo ve quién es el alumno y de dónde es.
          // Nunca se selecciona DNI, teléfono, email, dirección ni documentación.
          alumno: { select: { localidad: true, provincia: true, usuario: { select: { nombre: true, apellido: true } } } },
        },
      },
    },
  });
  if (!cursada) notFound();

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="bg-white border border-institucional-100 rounded-card p-6">
        <h2 className="font-display text-xl text-institucional-950">{cursada.curso.nombre}</h2>
        <p className="text-sm text-institucional-700/60 mt-0.5">{cursada.sede.nombre} · {cursada.sede.localidad}</p>
        <p className="text-sm text-institucional-700/70 mt-3">
          Teoría: {cursada.fechaTeoria ? formatoFechaHora(cursada.fechaTeoria) : "a definir"} · Práctica: {cursada.fechaPractica ? formatoFechaHora(cursada.fechaPractica) : "a definir"}
        </p>
      </div>

      <div className="bg-white border border-institucional-100 rounded-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-institucional-700/60 border-b border-institucional-100">
                <th className="px-5 py-3 font-medium">Alumno</th>
                <th className="px-5 py-3 font-medium">Procedencia</th>
                <th className="px-5 py-3 font-medium">Teoría</th>
                <th className="px-5 py-3 font-medium">Práctica</th>
                <th className="px-5 py-3 font-medium">Carnet</th>
              </tr>
            </thead>
            <tbody>
              {cursada.inscripciones.map((i) => (
                <tr key={i.id} className="border-b border-institucional-100 last:border-0 align-top">
                  <td className="px-5 py-3 font-medium text-institucional-950">{i.alumno.usuario.apellido}, {i.alumno.usuario.nombre}</td>
                  <td className="px-5 py-3">{[i.alumno.localidad, i.alumno.provincia].filter(Boolean).join(", ") || "—"}</td>
                  <td className="px-5 py-3"><ResultadoSelect cursadaId={cursada.id} inscripcionId={i.id} etapa="TEORIA" valor={i.resultadoTeoria} bloqueado={Boolean(i.aprobadaAt)} /></td>
                  <td className="px-5 py-3"><ResultadoSelect cursadaId={cursada.id} inscripcionId={i.id} etapa="PRACTICA" valor={i.resultadoPractica} bloqueado={Boolean(i.aprobadaAt)} /></td>
                  <td className="px-5 py-3">{i.aprobadaAt ? <Badge tono="exito">Emitido</Badge> : <Badge tono="neutro">En curso</Badge>}</td>
                </tr>
              ))}
              {cursada.inscripciones.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-institucional-700/50">Todavía no hay alumnos inscriptos.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
