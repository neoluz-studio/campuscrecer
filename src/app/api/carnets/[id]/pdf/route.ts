import { NextResponse } from "next/server";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { generarQrDataUrl } from "@/lib/qr";
import { generarCarnetPdf } from "@/lib/pdf";
import { tienePermiso } from "@/lib/permissions";
import { Role } from "@prisma/client";

export async function GET(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const session = await sesionActiva();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const carnet = await prisma.carnet.findUnique({
    where: { id: params.id },
    include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } }, curso: true },
  });
  if (!carnet) return NextResponse.json({ error: "Carnet no encontrado" }, { status: 404 });

  const esDueno = session.user.role === Role.ALUMNO && carnet.alumno.usuarioId === session.user.id;
  const esAdmin = tienePermiso(session.user.role as Role, "EMITIR_CARNET");

  if (!esDueno && !esAdmin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const qrDataUrl = await generarQrDataUrl(carnet.codigo);

  const pdfBytes = await generarCarnetPdf({
    nombreCompleto: `${carnet.alumno.usuario.nombre} ${carnet.alumno.usuario.apellido}`,
    dni: carnet.alumno.dni,
    cursoNombre: carnet.curso.nombre,
    fechaEmision: carnet.fechaEmision,
    fechaVencimiento: carnet.fechaVencimiento,
    estado: carnet.estado,
    codigo: carnet.codigo,
    qrDataUrl,
    fotoDataUrl: carnet.alumno.fotoUrl,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="carnet-${carnet.codigo}.pdf"`,
    },
  });
}
