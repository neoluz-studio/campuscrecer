/**
 * Gestión de las plantillas de WhatsApp de Crecer Instituto.
 *
 *   npm run wa:plantillas listar   -> imprime las plantillas en Markdown (para docs o para cargarlas a mano)
 *   npm run wa:plantillas crear    -> las crea en Meta por API (quedan "pendientes de aprobación")
 *   npm run wa:plantillas estado   -> muestra el estado de aprobación de cada una
 *
 * Necesita WHATSAPP_WABA_ID, WHATSAPP_ACCESS_TOKEN y WHATSAPP_API_VERSION en el .env
 */
import { IDIOMA_PLANTILLAS, PLANTILLAS } from "../src/lib/whatsapp/plantillas";

try {
  (process as unknown as { loadEnvFile?: (p: string) => void }).loadEnvFile?.(".env");
} catch {
  /* sin .env: se usan las variables del entorno */
}

const waba = process.env.WHATSAPP_WABA_ID ?? "";
const token = process.env.WHATSAPP_ACCESS_TOKEN ?? "";
const version = process.env.WHATSAPP_API_VERSION ?? "v25.0";
const base = `https://graph.facebook.com/${version}/${waba}/message_templates`;

function exigirCredenciales() {
  if (!waba || !token) {
    console.error("Faltan WHATSAPP_WABA_ID y/o WHATSAPP_ACCESS_TOKEN en el .env");
    process.exit(1);
  }
}

function listar() {
  console.log("# Plantillas de WhatsApp: Crecer Instituto\n");
  console.log(`Idioma: **${IDIOMA_PLANTILLAS}** · Categoría: **UTILITY** · Formato de variables: **con nombre**\n`);
  console.log("> Generado desde `src/lib/whatsapp/plantillas.ts`. No editar a mano: cambiar el catálogo y volver a generar.\n");
  for (const p of Object.values(PLANTILLAS)) {
    console.log(`## ${p.nombre}\n`);
    console.log(`**Texto:**\n\n> ${p.cuerpo}\n`);
    console.log("| Variable | Ejemplo para Meta |\n|---|---|");
    for (const v of p.parametros) console.log(`| \`{{${v.nombre}}}\` | ${v.ejemplo} |`);
    console.log("");
  }
}

async function crear() {
  exigirCredenciales();
  for (const p of Object.values(PLANTILLAS)) {
    const res = await fetch(base, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: p.nombre,
        language: IDIOMA_PLANTILLAS,
        category: "utility",
        parameter_format: "named",
        components: [
          {
            type: "body",
            text: p.cuerpo,
            example: { body_text_named_params: p.parametros.map((v) => ({ param_name: v.nombre, example: v.ejemplo })) },
          },
        ],
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; status?: string; category?: string; error?: { message?: string; error_user_msg?: string } };
    if (res.ok) {
      console.log(`✔ ${p.nombre}: ${data.status ?? "enviada"} (categoría ${data.category ?? "?"})`);
      if (data.category && data.category !== "UTILITY") console.log(`  ⚠ Meta la recategorizó como ${data.category}: revisá el texto, tiene otro costo y otras reglas.`);
    } else {
      console.log(`✘ ${p.nombre}: ${data.error?.error_user_msg ?? data.error?.message ?? `error ${res.status}`}`);
    }
  }
}

async function estado() {
  exigirCredenciales();
  const res = await fetch(`${base}?fields=name,status,category,language,rejected_reason&limit=100`, { headers: { Authorization: `Bearer ${token}` } });
  const data = (await res.json()) as { data?: Array<{ name: string; status: string; category: string; language: string; rejected_reason?: string }>; error?: { message?: string } };
  if (!res.ok) return console.error(data.error?.message ?? `Error ${res.status}`);
  const nuestras = (data.data ?? []).filter((t) => t.name.startsWith("crecer_"));
  for (const t of nuestras) console.log(`${t.status.padEnd(10)} ${t.category.padEnd(9)} ${t.language.padEnd(6)} ${t.name}${t.rejected_reason && t.rejected_reason !== "NONE" ? `  (rechazo: ${t.rejected_reason})` : ""}`);
  const faltan = Object.keys(PLANTILLAS).filter((n) => !nuestras.some((t) => t.name === n));
  if (faltan.length) console.log(`\nTodavía no creadas en Meta: ${faltan.join(", ")}`);
}

const comando = process.argv[2];
if (comando === "listar") listar();
else if (comando === "crear") void crear();
else if (comando === "estado") void estado();
else console.log("Uso: npm run wa:plantillas <listar|crear|estado>");
