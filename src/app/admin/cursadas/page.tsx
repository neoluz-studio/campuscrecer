import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { formatoFechaHora } from "@/lib/fechas";
import { NuevaCursadaForm, NuevaSedeForm } from "@/components/cursadas/FormulariosCursadas";

export default async function CursadasPage() {
  const [cursadas, cursos, sedes, profesores] = await Promise.all([
    prisma.cursada.findMany({
      include: {
        curso: { select: { nombre: true } },
        sede: { select: { nombre: true, localidad: true } },
        profesor: { select: { usuario: { select: { nombre: true, apellido: true } } } },
        _count: { select: { inscripciones: true } },
      },
      orderBy: [{ fechaPractica: "desc" }, { createdAt: "desc" }],
      take: 100,
    }),
    prisma.curso.findMany({ select: { id: true, nombre: true }, orderBy: { nombre: "asc" } }),
    prisma.sede.findMany({ where: { activa: true }, select: { id: true, nombre: true }, orderBy: { nombre: "asc" } }),
    prisma.profesor.findMany({ select: { id: true, usuario: { select: { nombre: true, apellido: true } } } }),
  ]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-institucional-100 rounded-card p-5">
        <h2 className="font-display text-base text-institucional-950 mb-4">Nueva cursada</h2>
        <NuevaCursadaForm
          cursos={cursos}
          sedes={sedes}
          profesores={profesores.map((p) => ({ id: p.id, nombre: `${p.usuario.nombre} ${p.usuario.apellido}` }))}
        />
      </section>

      <div className="bg-white border border-institucional-100 rounded-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-institucional-700/60 border-b border-institucional-100">
                <th className="px-5 py-3 font-medium">Curso</th>
                <th className="px-5 py-3 font-medium">Sede</th>
                <th className="px-5 py-3 font-medium">Profesor</th>
                <th className="px-5 py-3 font-medium">Teoría</th>
                <th className="px-5 py-3 font-medium">Práctica</th>
                <th className="px-5 py-3 font-medium">Inscriptos</th>
                <th className="px-5 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {cursadas.map((c) => (
                <tr key={c.id} className="border-b border-institucional-100 last:border-0">
                  <td className="px-5 py-3 font-medium">
                    <Link href={`/admin/cursadas/${c.id}`} className="text-acento-600 hover:underline">
                      {c.curso.nombre}
                    </Link>
                  </td>
                  <td className="px-5 py-3">{c.sede.nombre} · {c.sede.localidad}</td>
                  <td className="px-5 py-3">{c.profesor ? `${c.profesor.usuario.nombre} ${c.profesor.usuario.apellido}` : "—"}</td>
                  <td className="px-5 py-3 whitespace-nowrap">{c.fechaTeoria ? formatoFechaHora(c.fechaTeoria) : "—"}</td>
                  <td className="px-5 py-3 whitespace-nowrap">{c.fechaPractica ? formatoFechaHora(c.fechaPractica) : "—"}</td>
                  <td className="px-5 py-3">{c._count.inscripciones}{c.cupo ? ` / ${c.cupo}` : ""}</td>
                  <td className="px-5 py-3"><Badge tono={tonoDeEstado(c.estado)}>{c.estado.replace("_", " ")}</Badge></td>
                </tr>
              ))}
              {cursadas.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-institucional-700/50">Todavía no hay cursadas.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <section className="bg-white border border-institucional-100 rounded-card p-5">
        <h2 className="font-display text-base text-institucional-950 mb-4">Sedes</h2>
        <NuevaSedeForm />
        <ul className="mt-4 text-sm text-institucional-700/80 space-y-1">
          {sedes.length === 0 && <li>Todavía no cargaste ninguna sede.</li>}
          {sedes.map((s) => <li key={s.id}>• {s.nombre}</li>)}
        </ul>
      </section>
    </div>
  );
}
