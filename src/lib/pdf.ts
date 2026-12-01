import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { formatearFecha } from "@/lib/utils";

const COLOR_PRIMARIO = rgb(0.05, 0.2, 0.45); // azul institucional (ajustar a marca real)
const COLOR_ACENTO = rgb(0.95, 0.62, 0.07); // dorado/naranja institucional

function dataUrlABytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1];
  return Uint8Array.from(Buffer.from(base64, "base64"));
}

interface CarnetPdfInput {
  nombreCompleto: string;
  dni: string;
  cursoNombre: string;
  fechaEmision: Date;
  fechaVencimiento?: Date | null;
  estado: string;
  codigo: string;
  qrDataUrl: string;
  fotoDataUrl?: string | null;
}

/** Genera el PDF del carnet digital, tamaño tarjeta (estilo credencial). */
export async function generarCarnetPdf(input: CarnetPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  // Tamaño credencial estándar CR80 (85.6mm x 54mm) llevado a puntos PDF (1mm ≈ 2.8346pt)
  const width = 242;
  const height = 153;
  const page = pdfDoc.addPage([width, height]);

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Fondo
  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });
  page.drawRectangle({ x: 0, y: height - 34, width, height: 34, color: COLOR_PRIMARIO });
  page.drawRectangle({ x: 0, y: height - 36, width, height: 2, color: COLOR_ACENTO });

  page.drawText("CRECER INSTITUTO", {
    x: 12,
    y: height - 22,
    size: 11,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText("Carnet Digital de Alumno", {
    x: 12,
    y: height - 32,
    size: 6,
    font,
    color: rgb(0.9, 0.9, 0.95),
  });

  // Foto (si existe)
  let textoX = 12;
  if (input.fotoDataUrl) {
    try {
      const fotoBytes = dataUrlABytes(input.fotoDataUrl);
      const esPng = input.fotoDataUrl.includes("image/png");
      const img = esPng ? await pdfDoc.embedPng(fotoBytes) : await pdfDoc.embedJpg(fotoBytes);
      page.drawImage(img, { x: 12, y: height - 100, width: 55, height: 55 });
      textoX = 76;
    } catch {
      // si la foto falla, seguimos sin ella
    }
  }

  page.drawText(input.nombreCompleto, {
    x: textoX,
    y: height - 55,
    size: 9,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.1),
  });
  page.drawText(`DNI: ${input.dni}`, { x: textoX, y: height - 68, size: 7, font, color: rgb(0.3, 0.3, 0.3) });
  page.drawText(`Curso: ${input.cursoNombre}`, {
    x: textoX,
    y: height - 79,
    size: 7,
    font,
    color: rgb(0.3, 0.3, 0.3),
    maxWidth: width - textoX - 10,
  });
  page.drawText(`Emisión: ${formatearFecha(input.fechaEmision)}`, {
    x: textoX,
    y: height - 90,
    size: 6.5,
    font,
    color: rgb(0.4, 0.4, 0.4),
  });
  if (input.fechaVencimiento) {
    page.drawText(`Vence: ${formatearFecha(input.fechaVencimiento)}`, {
      x: textoX,
      y: height - 100,
      size: 6.5,
      font,
      color: rgb(0.4, 0.4, 0.4),
    });
  }

  const colorEstado =
    input.estado === "ACTIVO" ? rgb(0.1, 0.55, 0.25) : input.estado === "SUSPENDIDO" ? rgb(0.75, 0.15, 0.15) : rgb(0.6, 0.6, 0.1);
  page.drawText(input.estado, { x: textoX, y: 10, size: 7, font: fontBold, color: colorEstado });

  // QR
  const qrBytes = dataUrlABytes(input.qrDataUrl);
  const qrImg = await pdfDoc.embedPng(qrBytes);
  page.drawImage(qrImg, { x: width - 55, y: 8, width: 45, height: 45 });

  page.drawText(input.codigo, { x: width - 58, y: 2, size: 4.5, font, color: rgb(0.5, 0.5, 0.5) });

  return pdfDoc.save();
}

interface CertificadoPdfInput {
  nombreCompleto: string;
  dni: string;
  cursoNombre: string;
  fechaEmision: Date;
  codigo: string;
  qrDataUrl: string;
  duracionHoras?: number | null;
}

/** Genera el PDF del certificado, tamaño A4 apaisado, estilo diploma. */
export async function generarCertificadoPdf(input: CertificadoPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const width = 842; // A4 landscape en puntos
  const height = 595;
  const page = pdfDoc.addPage([width, height]);

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });
  // Borde decorativo
  page.drawRectangle({ x: 20, y: 20, width: width - 40, height: height - 40, borderColor: COLOR_PRIMARIO, borderWidth: 2 });
  page.drawRectangle({ x: 28, y: 28, width: width - 56, height: height - 56, borderColor: COLOR_ACENTO, borderWidth: 1 });

  const centrarTexto = (texto: string, y: number, size: number, f = font, color = rgb(0.1, 0.1, 0.1)) => {
    const anchoTexto = f.widthOfTextAtSize(texto, size);
    page.drawText(texto, { x: (width - anchoTexto) / 2, y, size, font: f, color });
  };

  centrarTexto("CRECER INSTITUTO", height - 90, 22, fontBold, COLOR_PRIMARIO);
  centrarTexto("Certificado de Finalización", height - 120, 14, font, rgb(0.4, 0.4, 0.4));

  centrarTexto("Se otorga el presente certificado a", height - 190, 12, fontItalic, rgb(0.3, 0.3, 0.3));
  centrarTexto(input.nombreCompleto.toUpperCase(), height - 225, 28, fontBold, rgb(0.1, 0.1, 0.1));
  centrarTexto(`DNI ${input.dni}`, height - 250, 10, font, rgb(0.5, 0.5, 0.5));

  centrarTexto("por haber completado satisfactoriamente el curso", height - 290, 12, fontItalic, rgb(0.3, 0.3, 0.3));
  centrarTexto(input.cursoNombre, height - 320, 18, fontBold, COLOR_PRIMARIO);

  if (input.duracionHoras) {
    centrarTexto(`Carga horaria: ${input.duracionHoras} hs`, height - 345, 10, font, rgb(0.4, 0.4, 0.4));
  }

  centrarTexto(`Emitido el ${formatearFecha(input.fechaEmision)}`, 110, 10, font, rgb(0.4, 0.4, 0.4));

  const qrBytes = dataUrlABytes(input.qrDataUrl);
  const qrImg = await pdfDoc.embedPng(qrBytes);
  page.drawImage(qrImg, { x: width - 130, y: 50, width: 70, height: 70 });
  page.drawText(`Validar: ${input.codigo}`, { x: width - 145, y: 40, size: 7, font, color: rgb(0.5, 0.5, 0.5) });

  return pdfDoc.save();
}
