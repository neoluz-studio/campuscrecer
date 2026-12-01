import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { enmascararDni } from "@/lib/utils";
import { limitarVerificacion } from "@/lib/rate-limit";
import { ipDeHeaders } from "@/lib/audit";
import { normalizarCodigo } from "@/lib/verificacion";

export async function GET(req: Request, { params: paramsPromise }: { params: Promise<{ codigo: string }> }) {
  const params = await paramsPromise;
  const limite = await limitarVerificacion(ipDeHeaders(req.headers));
  if (!limite.ok) {
    return NextResponse.json(
      { error: "Demasiadas consultas. Intentá de nuevo en unos instantes." },
      { status: 429, headers: { "Retry-After": String(limite.reintentarEnSeg) } }
    );
  }

  const codigo = normalizarCodigo(params.codigo);
  if (!codigo) return NextResponse.json({ error: "Código inválido" }, { status: 400 });

  if (codigo.startsWith("CARN")) {
    const carnet = await prisma.carnet.findUnique({
      where: { codigo },
      include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } }, curso: true },
    });
    if (!carnet) return NextResponse.json({ error: "Código no encontrado" }, { status: 404 });

    return NextResponse.json({
      tipo: "CARNET",
      nombre: `${carnet.alumno.usuario.nombre} ${carnet.alumno.usuario.apellido}`,
      dni: enmascararDni(carnet.alumno.dni),
      curso: carnet.curso.nombre,
      estado: carnet.estado,
      fechaEmision: carnet.fechaEmision,
      fechaVencimiento: carnet.fechaVencimiento,
    });
  }

  if (codigo.startsWith("CERT")) {
    const certificado = await prisma.certificado.findUnique({
      where: { codigo },
      include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } } },
    });
    if (!certificado) return NextResponse.json({ error: "Código no encontrado" }, { status: 404 });

    return NextResponse.json({
      tipo: "CERTIFICADO",
      nombre: `${certificado.alumno.usuario.nombre} ${certificado.alumno.usuario.apellido}`,
      dni: enmascararDni(certificado.alumno.dni),
      curso: certificado.cursoNombre,
      fechaEmision: certificado.fechaEmision,
    });
  }

  return NextResponse.json({ error: "Código inválido" }, { status: 400 });
}
