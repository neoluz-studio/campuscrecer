import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { formatearFecha } from "@/lib/utils";
import { ETIQUETA_DOCUMENTO } from "@/lib/servicios/documentos";
import { headers } from "next/headers";
import { sesionActiva } from "@/lib/session";
import { registrarAuditoria, ipDeHeaders } from "@/lib/audit";
import { DocumentoAcciones } from "./DocumentoAcciones";
import { WhatsappAlumno } from "@/components/whatsapp/WhatsappAlumno";

export default async function DetalleAlumnoPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const alumno = await prisma.alumno.findUnique({
    where: { id: params.id },
    include: {
      usuario: { select: USUARIO_SEGURO },
      inscripciones: { include: { curso: true } },
      carnets: { include: { curso: true }, orderBy: { createdAt: "desc" } },
      certificados: { orderBy: { createdAt: "desc" } },
      pagos: { orderBy: [{ fechaVencimiento: "asc" }, { createdAt: "desc" }] },
      documentos: { orderBy: { tipo: "asc" } },
    },
  });

  if (!alumno) notFound();

  // Trazabilidad de acceso a datos personales (Ley 25.326): queda registrado quién abrió la ficha
  const sesion = await sesionActiva();
  if (sesion?.user) {
    await registrarAuditoria({ usuarioId: sesion.user.id, accion: "VER_FICHA_ALUMNO", entidad: "Alumno", entidadId: alumno.id, ip: ipDeHeaders(await headers()) });
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-institucional-100 rounded-card p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl text-institucional-950">
              {alumno.usuario.nombre} {alumno.usuario.apellido}
            </h2>
            <p className="text-sm text-institucional-700/60 mt-0.5">{alumno.usuario.email}</p>
          </div>
          <Badge tono={tonoDeEstado(alumno.usuario.estado)}>{alumno.usuario.estado}</Badge>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-institucional-100 text-sm">
          <div>
            <p className="text-institucional-700/50 text-xs mb-0.5">DNI</p>
            <p className="text-institucional-950 font-medium">{alumno.dni}</p>
          </div>
          <div>
            <p className="text-institucional-700/50 text-xs mb-0.5">Usuario</p>
            <p className="text-institucional-950 font-medium">{alumno.usuario.username}</p>
          </div>
          <div>
            <p className="text-institucional-700/50 text-xs mb-0.5">Teléfono</p>
            <p className="text-institucional-950 font-medium">{alumno.telefono ?? "—"}</p>
          </div>
          <div>
            <p className="text-institucional-700/50 text-xs mb-0.5">Procedencia</p>
            <p className="text-institucional-950 font-medium">{[alumno.localidad, alumno.provincia].filter(Boolean).join(", ") || "—"}</p>
          </div>
          <div>
            <p className="text-institucional-700/50 text-xs mb-0.5">Ingreso</p>
            <p className="text-institucional-950 font-medium">{formatearFecha(alumno.fechaIngreso)}</p>
          </div>
        </div>
      </div>

      <Seccion titulo="WhatsApp">
        <div className="p-5">
          <WhatsappAlumno alumnoId={alumno.id} telefono={alumno.telefono} consentimiento={alumno.whatsappConsentimiento} />
        </div>
      </Seccion>

      <Seccion titulo="Legajo: documentación">
        {alumno.documentos.length === 0 && <VacioTexto />}
        {alumno.documentos.map((d) => (
          <FilaSimple
            key={d.id}
            izquierda={`${ETIQUETA_DOCUMENTO[d.tipo]}${d.observacion ? ` · ${d.observacion}` : ""}`}
            derecha={
              <span className="flex items-center gap-3">
                <Badge tono={tonoDeEstado(d.estado)}>{d.estado}</Badge>
                <DocumentoAcciones alumnoId={alumno.id} tipo={d.tipo} estado={d.estado} />
              </span>
            }
          />
        ))}
      </Seccion>

      <div className="grid sm:grid-cols-2 gap-6">
        <Seccion titulo="Cursos inscriptos">
          {alumno.inscripciones.length === 0 && <VacioTexto />}
          {alumno.inscripciones.map((i) => (
            <FilaSimple key={i.id} izquierda={i.curso.nombre} derecha={<Badge tono={tonoDeEstado(i.estado)}>{i.estado}</Badge>} />
          ))}
        </Seccion>

        <Seccion titulo="Carnets emitidos">
          {alumno.carnets.length === 0 && <VacioTexto />}
          {alumno.carnets.map((c) => (
            <FilaSimple
              key={c.id}
              izquierda={c.curso.nombre}
              derecha={<Badge tono={tonoDeEstado(c.estado)}>{c.estado}</Badge>}
            />
          ))}
        </Seccion>

        <Seccion titulo="Certificados">
          {alumno.certificados.length === 0 && <VacioTexto />}
          {alumno.certificados.map((c) => (
            <FilaSimple key={c.id} izquierda={c.cursoNombre} derecha={formatearFecha(c.fechaEmision)} />
          ))}
        </Seccion>

        <Seccion titulo="Historial de pagos">
          {alumno.pagos.length === 0 && <VacioTexto />}
          {alumno.pagos.map((p) => (
            <FilaSimple
              key={p.id}
              izquierda={`${p.concepto}${p.fechaVencimiento ? ` · vence ${formatearFecha(p.fechaVencimiento)}` : ""}`}
              derecha={<Badge tono={tonoDeEstado(p.estado)}>{p.estado}</Badge>}
            />
          ))}
        </Seccion>
      </div>
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-institucional-100 rounded-card p-5">
      <h3 className="font-display text-base text-institucional-950 mb-3">{titulo}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function FilaSimple({ izquierda, derecha }: { izquierda: string; derecha: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm py-1.5 border-b border-institucional-100 last:border-0">
      <span className="text-institucional-900">{izquierda}</span>
      <span>{derecha}</span>
    </div>
  );
}

function VacioTexto() {
  return <p className="text-sm text-institucional-700/50">Sin registros todavía.</p>;
}
