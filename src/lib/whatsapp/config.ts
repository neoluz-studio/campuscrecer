export function configWhatsapp() {
  return {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
    wabaId: process.env.WHATSAPP_WABA_ID ?? "",
    token: process.env.WHATSAPP_ACCESS_TOKEN ?? "",
    appSecret: process.env.WHATSAPP_APP_SECRET ?? "",
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? "",
    version: process.env.WHATSAPP_API_VERSION ?? "v25.0",
  };
}

/** ¿Están cargadas las credenciales mínimas para ENVIAR mensajes? */
export function whatsappConfigurado(): boolean {
  const c = configWhatsapp();
  return Boolean(c.phoneNumberId && c.token);
}
