import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/Badge";
import { formatoFechaHora } from "@/lib/fechas";
import { enmascararDni } from "@/lib/utils";
import { InscribirForm, EstadoCursadaSelect } from "@/components/cursadas/FormulariosCursadas";
import { ResultadoSelect } from "@/components/cursadas/ResultadoSelect";

export default async function CursadaDetallePage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const cursada = await prisma.cursada.findUnique({
    where: { id: params.id },
    include: {
      curso: { select: { nombre: true, vigenciaCarnetMeses: true } },
      sede: true,
      profesor: { select: { usuario: { select: { nombre: true, apellido: true } } } },
      inscripciones: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          resultadoTeoria: true,
          resultadoPractica: true,
          aprobadaAt: true,
          alumno: { select: { id: true, dni: true, telefono: true, localidad: true, usuario: { select: { nombre: true, apellido: true } } } },
        },
      },
    },
  });
  if (!cursada) notFound();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-institucional-100 rounded-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-institucional-950">{cursada.curso.nombre}</h2>
            <p className="text-sm text-institucional-700/60 mt-0.5">
              {cursada.sede.nombre} · {cursada.sede.localidad}
              {cursada.profesor ? ` · Profesor: ${cursada.profesor.usuario.nombre} ${cursada.profesor.usuario.apellido}` : " · Sin profesor asignado"}
            </p>
          </div>
          <EstadoCursadaSelect cursadaId={cursada.id} estado={cursada.estado} />
        </div>
        <div className="grid sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-institucional-100 text-sm">
          <Dato t="Teoría" v={cursada.fechaTeoria ? formatoFechaHora(cursada.fechaTeoria) : "A definir"} />
          <Dato t="Práctica" v={cursada.fechaPractica ? formatoFechaHora(cursada.fechaPractica) : "A definir"} />
          <Dato t="Cupo" v={`${cursada.inscripciones.length}${cursada.cupo ? ` / ${cursada.cupo}` : ""}`} />
          <Dato t="Vigencia del carnet" v={`${cursada.curso.vigenciaCarnetMeses} meses`} />
        </div>
      </div>

      <section className="bg-white border border-institucional-100 rounded-card p-5">
        <h3 className="font-display text-base text-institucional-950 mb-3">Inscribir alumnos</h3>
        <InscribirForm cursadaId={cursada.id} />
      </section>

      <div className="bg-white border border-institucional-100 rounded-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-institucional-700/60 border-b border-institucional-100">
                <th className="px-5 py-3 font-medium">Alumno</th>
                <th className="px-5 py-3 font-medium">DNI</th>
                <th className="px-5 py-3 font-medium">Localidad</th>
                <th className="px-5 py-3 font-medium">Teoría</th>
                <th className="px-5 py-3 font-medium">Práctica</th>
                <th className="px-5 py-3 font-medium">Carnet</th>
              </tr>
            </thead>
            <tbody>
              {cursada.inscripciones.map((i) => (
                <tr key={i.id} className="border-b border-institucional-100 last:border-0 align-top">
                  <td className="px-5 py-3 font-medium">
                    <Link href={`/admin/alumnos/${i.alumno.id}`} className="text-acento-600 hover:underline">
                      {i.alumno.usuario.nombre} {i.alumno.usuario.apellido}
                    </Link>
                  </td>
                  <td className="px-5 py-3">{enmascararDni(i.alumno.dni)}</td>
                  <td className="px-5 py-3">{i.alumno.localidad ?? "—"}</td>
                  <td className="px-5 py-3"><ResultadoSelect cursadaId={cursada.id} inscripcionId={i.id} etapa="TEORIA" valor={i.resultadoTeoria} bloqueado={Boolean(i.aprobadaAt)} /></td>
                  <td className="px-5 py-3"><ResultadoSelect cursadaId={cursada.id} inscripcionId={i.id} etapa="PRACTICA" valor={i.resultadoPractica} bloqueado={Boolean(i.aprobadaAt)} /></td>
                  <td className="px-5 py-3">{i.aprobadaAt ? <Badge tono="exito">Emitido</Badge> : <Badge tono="neutro">En curso</Badge>}</td>
                </tr>
              ))}
              {cursada.inscripciones.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-institucional-700/50">Todavía no hay alumnos inscriptos.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Dato({ t, v }: { t: string; v: string }) {
  return (
    <div>
      <p className="text-institucional-700/50 text-xs mb-0.5">{t}</p>
      <p className="text-institucional-950 font-medium">{v}</p>
    </div>
  );
}
