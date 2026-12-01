/**
 * Catálogo de plantillas de WhatsApp de Crecer Instituto.
 *
 * Meta exige que todo mensaje que el instituto inicia (fuera de una conversación abierta por el
 * alumno en las últimas 24 h) use una plantilla aprobada de antemano. Este catálogo es la fuente
 * única: el script `npm run wa:plantillas` las crea en Meta y `docs/WHATSAPP_PLANTILLAS.md`
 * se genera desde acá, así los textos nunca quedan desfasados.
 *
 * Todas son categoría UTILITY (avisos operativos sobre algo que el alumno ya contrató). Sin
 * promociones: eso sería MARKETING y tiene otras reglas y otro costo.
 * Variables con nombre ({{nombre}}), que evita errores de orden.
 */
export const IDIOMA_PLANTILLAS = "es_AR";

export interface DefinicionPlantilla {
  nombre: string;
  categoria: "UTILITY";
  cuerpo: string;
  parametros: Array<{ nombre: string; ejemplo: string }>;
}

export const PLANTILLAS = {
  crecer_acceso_habilitado: {
    nombre: "crecer_acceso_habilitado",
    categoria: "UTILITY",
    cuerpo:
      "Hola {{nombre}}, ya tenés acceso al campus de Crecer Instituto. Ingresá en {{enlace}} con tu usuario {{usuario}}. Tu contraseña temporal te la entrega el instituto.",
    parametros: [
      { nombre: "nombre", ejemplo: "Juan" },
      { nombre: "enlace", ejemplo: "campus.crecer.com.ar" },
      { nombre: "usuario", ejemplo: "juan.perez" },
    ],
  },
  crecer_cursada_asignada: {
    nombre: "crecer_cursada_asignada",
    categoria: "UTILITY",
    cuerpo:
      "Hola {{nombre}}, quedaste inscripto en {{curso}}. Teoría: {{teoria}}. Práctica: {{practica}}. Sede: {{sede}}. Recordá llevar tu DNI.",
    parametros: [
      { nombre: "nombre", ejemplo: "Juan" },
      { nombre: "curso", ejemplo: "Autoelevadores nivel principiante" },
      { nombre: "teoria", ejemplo: "3 de diciembre, 9:00" },
      { nombre: "practica", ejemplo: "5 de diciembre, 9:00" },
      { nombre: "sede", ejemplo: "Sede Central, Berazategui" },
    ],
  },
  crecer_recordatorio_cursada: {
    nombre: "crecer_recordatorio_cursada",
    categoria: "UTILITY",
    cuerpo:
      "Hola {{nombre}}, te recordamos que mañana tenés la {{etapa}} de {{curso}}: {{fecha}}, en {{sede}}. Recordá llevar tu DNI.",
    parametros: [
      { nombre: "nombre", ejemplo: "Juan" },
      { nombre: "etapa", ejemplo: "práctica" },
      { nombre: "curso", ejemplo: "Autoelevadores nivel principiante" },
      { nombre: "fecha", ejemplo: "5 de diciembre, 9:00" },
      { nombre: "sede", ejemplo: "Sede Central" },
    ],
  },
  crecer_carnet_habilitado: {
    nombre: "crecer_carnet_habilitado",
    categoria: "UTILITY",
    cuerpo:
      "Hola {{nombre}}, aprobaste {{curso}}. Tu certificado y tu carnet digital ya están habilitados en el campus. Tu carnet vence el {{vencimiento}}.",
    parametros: [
      { nombre: "nombre", ejemplo: "Juan" },
      { nombre: "curso", ejemplo: "Autoelevadores nivel principiante" },
      { nombre: "vencimiento", ejemplo: "5 de diciembre de 2027" },
    ],
  },
  crecer_carnet_por_vencer: {
    nombre: "crecer_carnet_por_vencer",
    categoria: "UTILITY",
    cuerpo:
      "Hola {{nombre}}, tu carnet de {{curso}} vence el {{vencimiento}} (en {{dias}} días). Comunicate con el instituto para renovarlo.",
    parametros: [
      { nombre: "nombre", ejemplo: "Juan" },
      { nombre: "curso", ejemplo: "Autoelevadores nivel principiante" },
      { nombre: "vencimiento", ejemplo: "5 de diciembre de 2027" },
      { nombre: "dias", ejemplo: "30" },
    ],
  },
  crecer_carnet_vencido: {
    nombre: "crecer_carnet_vencido",
    categoria: "UTILITY",
    cuerpo: "Hola {{nombre}}, tu carnet de {{curso}} venció el {{vencimiento}}. Comunicate con el instituto para renovarlo.",
    parametros: [
      { nombre: "nombre", ejemplo: "Juan" },
      { nombre: "curso", ejemplo: "Autoelevadores nivel principiante" },
      { nombre: "vencimiento", ejemplo: "5 de diciembre de 2027" },
    ],
  },
  crecer_aviso: {
    nombre: "crecer_aviso",
    categoria: "UTILITY",
    cuerpo: "Hola {{nombre}}, te escribimos de Crecer Instituto: {{mensaje}}",
    parametros: [
      { nombre: "nombre", ejemplo: "Juan" },
      { nombre: "mensaje", ejemplo: "ya podés retirar tu carnet en la sede" },
    ],
  },
} as const satisfies Record<string, DefinicionPlantilla>;

export type NombrePlantilla = keyof typeof PLANTILLAS;

/**
 * Meta no admite saltos de línea, tabulaciones ni 4 o más espacios seguidos dentro de una variable.
 * Además se recorta para no pasar el máximo del cuerpo (1024 caracteres).
 */
export function sanitizarParametro(valor: string, max = 400): string {
  const limpio = valor.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  const texto = limpio.length > max ? `${limpio.slice(0, max - 1)}…` : limpio;
  return texto || "-"; // Meta rechaza variables vacías
}

/** Texto final tal como lo recibe el alumno (para guardarlo en el historial). */
export function renderizarPlantilla(nombre: NombrePlantilla, valores: Record<string, string>): string {
  return PLANTILLAS[nombre].cuerpo.replace(/\{\{(\w+)\}\}/g, (_, k: string) => valores[k] ?? "");
}
