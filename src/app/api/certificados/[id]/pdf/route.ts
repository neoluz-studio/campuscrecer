import { NextResponse } from "next/server";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { USUARIO_SEGURO } from "@/lib/selects";
import { generarQrDataUrl } from "@/lib/qr";
import { generarCertificadoPdf } from "@/lib/pdf";
import { tienePermiso } from "@/lib/permissions";
import { Role } from "@prisma/client";

export async function GET(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const session = await sesionActiva();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const certificado = await prisma.certificado.findUnique({
    where: { id: params.id },
    include: { alumno: { include: { usuario: { select: USUARIO_SEGURO } } } },
  });
  if (!certificado) return NextResponse.json({ error: "Certificado no encontrado" }, { status: 404 });

  const esDueno = session.user.role === Role.ALUMNO && certificado.alumno.usuarioId === session.user.id;
  const esAdmin = tienePermiso(session.user.role as Role, "EMITIR_CERTIFICADO");
  if (!esDueno && !esAdmin) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const qrDataUrl = await generarQrDataUrl(certificado.codigo);

  const pdfBytes = await generarCertificadoPdf({
    nombreCompleto: `${certificado.alumno.usuario.nombre} ${certificado.alumno.usuario.apellido}`,
    dni: certificado.alumno.dni,
    cursoNombre: certificado.cursoNombre,
    fechaEmision: certificado.fechaEmision,
    codigo: certificado.codigo,
    qrDataUrl,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="certificado-${certificado.codigo}.pdf"`,
    },
  });
}
