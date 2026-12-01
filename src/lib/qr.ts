import QRCode from "qrcode";

/**
 * Genera un QR (data URL en base64) que apunta a la página pública de
 * verificación del carnet o certificado: /verificar/[codigo]
 */
export async function generarQrDataUrl(codigo: string): Promise<string> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const url = `${baseUrl}/verificar/${codigo}`;

  return QRCode.toDataURL(url, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 300,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });
}
