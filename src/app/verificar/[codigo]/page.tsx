import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { limitarVerificacion } from "@/lib/rate-limit";
import { ipDeHeaders } from "@/lib/audit";
import { normalizarCodigo } from "@/lib/verificacion";
import { USUARIO_SEGURO } from "@/lib/selects";
import { enmascararDni, formatearFecha } from "@/lib/utils";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";
import { CheckCircle2, XCircle, GraduationCap } from "lucide-react";

async function buscarPorCodigo(codigoParam: string) {
  const codigo = normalizarCodigo(codigoParam);
  if (!codigo) return null;

  if (codigo.startsWith("CARN")) {
    const carnet = await prisma.carnet.findUnique({
      where: { codigo },
      include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } }, curso: true },
    });
    if (!carnet) return null;
    return {
      tipo: "Carnet de alumno" as const,
      nombre: `${carnet.alumno.usuario.nombre} ${carnet.alumno.usuario.apellido}`,
      dni: enmascararDni(carnet.alumno.dni),
      curso: carnet.curso.nombre,
      estado: carnet.estado,
      fechaEmision: carnet.fechaEmision,
      fechaVencimiento: carnet.fechaVencimiento,
      valido: carnet.estado === "ACTIVO",
    };
  }

  if (codigo.startsWith("CERT")) {
    const certificado = await prisma.certificado.findUnique({
      where: { codigo },
      include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } } },
    });
    if (!certificado) return null;
    return {
      tipo: "Certificado de finalización" as const,
      nombre: `${certificado.alumno.usuario.nombre} ${certificado.alumno.usuario.apellido}`,
      dni: enmascararDni(certificado.alumno.dni),
      curso: certificado.cursoNombre,
      estado: "ACTIVO",
      fechaEmision: certificado.fechaEmision,
      fechaVencimiento: null,
      valido: true,
    };
  }

  return null;
}

export default async function VerificarPage({ params: paramsPromise }: { params: Promise<{ codigo: string }> }) {
  const params = await paramsPromise;
  const limite = await limitarVerificacion(ipDeHeaders(await headers()));
  if (!limite.ok) {
    return (
      <div className="min-h-screen bg-institucional-950 flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white rounded-card p-8 text-center">
          <p className="font-medium text-institucional-950 mb-1">Demasiadas consultas</p>
          <p className="text-sm text-institucional-700/60">
            Por seguridad limitamos la cantidad de verificaciones. Intentá de nuevo en {limite.reintentarEnSeg} segundos.
          </p>
        </div>
      </div>
    );
  }

  const resultado = await buscarPorCodigo(params.codigo);

  return (
    <div className="min-h-screen bg-institucional-950 flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-9 h-9 rounded-lg bg-acento-500 flex items-center justify-center">
            <GraduationCap size={18} className="text-institucional-950" />
          </div>
          <span className="font-display text-white text-lg">Crecer Instituto</span>
        </div>

        <div className="bg-white rounded-card overflow-hidden">
          {resultado ? (
            <>
              <div
                className={`px-6 py-5 flex items-center gap-3 ${
                  resultado.valido ? "bg-exito/10" : "bg-peligro/10"
                }`}
              >
                {resultado.valido ? (
                  <CheckCircle2 className="text-exito shrink-0" size={28} />
                ) : (
                  <XCircle className="text-peligro shrink-0" size={28} />
                )}
                <div>
                  <p className={`font-medium ${resultado.valido ? "text-exito" : "text-peligro"}`}>
                    {resultado.valido ? "Documento válido" : "Documento no vigente"}
                  </p>
                  <p className="text-xs text-institucional-700/60">{resultado.tipo}</p>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <p className="text-xs text-institucional-700/50 mb-0.5">Nombre</p>
                  <p className="font-medium text-institucional-950">{resultado.nombre}</p>
                </div>
                <div>
                  <p className="text-xs text-institucional-700/50 mb-0.5">DNI</p>
                  <p className="font-medium text-institucional-950">{resultado.dni}</p>
                </div>
                <div>
                  <p className="text-xs text-institucional-700/50 mb-0.5">Curso</p>
                  <p className="font-medium text-institucional-950">{resultado.curso}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-institucional-100">
                  <div>
                    <p className="text-xs text-institucional-700/50 mb-0.5">Emisión</p>
                    <p className="text-sm text-institucional-950">{formatearFecha(resultado.fechaEmision)}</p>
                  </div>
                  <Badge tono={tonoDeEstado(resultado.estado)}>{resultado.estado}</Badge>
                </div>
                {resultado.fechaVencimiento && (
                  <div>
                    <p className="text-xs text-institucional-700/50 mb-0.5">Vencimiento</p>
                    <p className="text-sm text-institucional-950">{formatearFecha(resultado.fechaVencimiento)}</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-8 text-center">
              <XCircle className="text-peligro mx-auto mb-3" size={32} />
              <p className="font-medium text-institucional-950 mb-1">Código no encontrado</p>
              <p className="text-sm text-institucional-700/60">
                Este código no corresponde a ningún carnet o certificado emitido por Crecer Instituto.
              </p>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-institucional-100/40 mt-5">
          Verificación oficial · Crecer Instituto
        </p>
      </div>
    </div>
  );
}
