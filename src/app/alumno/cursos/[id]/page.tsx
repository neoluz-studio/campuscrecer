import { esUrlSegura } from "@/lib/validacion";
import { notFound, redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MarcarCompletada } from "./MarcarCompletada";
import { FileText, Video, Download, File } from "lucide-react";

const ICONOS_MATERIAL = {
  TEXTO: FileText,
  PDF: File,
  VIDEO: Video,
  ARCHIVO: Download,
} as const;

export default async function AlumnoCursoDetallePage({
  params: paramsPromise,
}: {
  params: Promise<{ id: string }>;
}) {
  const params = await paramsPromise;
  const session = await sesionActiva();

  if (!session?.user) {
    redirect("/login");
  }
const alumno = await prisma.alumno.findUnique({
    where: {
      usuarioId: session.user.id,
    },
    select: {
      id: true,
    },
  });

  if (!alumno) {
    return notFound();
  }
  const inscripcion = await prisma.inscripcion.findFirst({
    where: { alumnoId: alumno.id, cursoId: params.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      curso: {
        select: {
          id: true,
          nombre: true,
          descripcion: true,

          profesor: {
            select: {
              usuario: {
                select: {
                  nombre: true,
                  apellido: true,
                },
              },
            },
          },

          modulos: {
            orderBy: {
              orden: "asc",
            },
            select: {
              id: true,
              titulo: true,

              clases: {
                orderBy: {
                  orden: "asc",
                },
                select: {
                  id: true,
                  titulo: true,
                  descripcion: true,
                  videoUrl: true,
                  contenidoTexto: true,

                  materiales: {
                    select: {
                      id: true,
                      nombre: true,
                      url: true,
                      tipo: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!inscripcion) {
    return notFound();
  }

  const claseIds = inscripcion.curso.modulos.flatMap((modulo) =>
    modulo.clases.map((clase) => clase.id)
  );

  const progresos =
    claseIds.length > 0
      ? await prisma.progresoClase.findMany({
          where: {
            alumnoId: alumno.id,
            claseId: {
              in: claseIds,
            },
          },
          select: {
            claseId: true,
            completado: true,
          },
        })
      : [];

  const progresoPorClase = new Map<string, boolean>(
    progresos.map((progreso) => [
      progreso.claseId,
      progreso.completado,
    ])
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl text-institucional-950">
          {inscripcion.curso.nombre}
        </h2>

        <p className="text-sm text-institucional-700/60 mt-1">
          {inscripcion.curso.descripcion}
        </p>

        {inscripcion.curso.profesor && (
          <p className="text-xs text-institucional-700/50 mt-2">
            Profesor/a: {inscripcion.curso.profesor.usuario.nombre}{" "}
            {inscripcion.curso.profesor.usuario.apellido}
          </p>
        )}
      </div>

      <div className="space-y-5">
        {inscripcion.curso.modulos.map((modulo, idx) => (
          <div
            key={modulo.id}
            className="bg-white border border-institucional-100 rounded-card overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-institucional-100 bg-institucional-50/60">
              <h3 className="font-medium text-sm text-institucional-950">
                Módulo {idx + 1}: {modulo.titulo}
              </h3>
            </div>

            <div className="divide-y divide-institucional-100">
              {modulo.clases.map((clase) => (
                <div key={clase.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h4 className="text-sm font-medium text-institucional-900">
                      {clase.titulo}
                    </h4>

                    <MarcarCompletada
                      claseId={clase.id}
                      completadaInicial={
                        progresoPorClase.get(clase.id) ?? false
                      }
                    />
                  </div>

                  {clase.descripcion && (
                    <p className="text-sm text-institucional-700/60 mb-2">
                      {clase.descripcion}
                    </p>
                  )}

                  {clase.videoUrl && (
                    <div className="aspect-video bg-institucional-950 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                      <video
                        src={esUrlSegura(clase.videoUrl) ? clase.videoUrl : undefined}
                        controls
                        className="w-full h-full"
                      />
                    </div>
                  )}

                  {clase.contenidoTexto && (
                    <div className="text-sm text-institucional-800 bg-institucional-50/60 rounded-lg p-3.5 mb-2 whitespace-pre-wrap">
                      {clase.contenidoTexto}
                    </div>
                  )}

                  {clase.materiales.length > 0 && (
                    <div className="space-y-1.5 mt-2">
                      {clase.materiales.map((mat) => {
                        const Icono = ICONOS_MATERIAL[mat.tipo];

                        return (
                          <a
                            key={mat.id}
                            href={esUrlSegura(mat.url) ? mat.url : "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-sm text-acento-600 hover:text-acento-600/80 w-fit"
                          >
                            <Icono size={14} />
                            {mat.nombre}
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              {modulo.clases.length === 0 && (
                <p className="px-5 py-4 text-sm text-institucional-700/50">
                  Este módulo todavía no tiene clases cargadas.
                </p>
              )}
            </div>
          </div>
        ))}

        {inscripcion.curso.modulos.length === 0 && (
          <p className="text-sm text-institucional-700/50 text-center py-10">
            Este curso todavía no tiene contenido cargado.
          </p>
        )}
      </div>
    </div>
  );
}