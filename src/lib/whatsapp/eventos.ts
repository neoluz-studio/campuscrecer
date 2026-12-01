/** Extrae, de forma segura, los mensajes y estados de un payload de webhook de WhatsApp. */

export interface MensajeEntrante {
  waId: string;
  de: string;
  texto: string;
  tipo: string;
  fecha: Date;
}

export interface EstadoSaliente {
  waId: string;
  estado: "sent" | "delivered" | "read" | "failed";
  fecha: Date;
  error?: string;
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

function fechaDe(ts: unknown): Date {
  const n = Number(ts);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000) : new Date();
}

function textoDe(m: Obj): string {
  const tipo = str(m.type);
  if (tipo === "text") return str(obj(m.text).body);
  if (tipo === "button") return str(obj(m.button).text);
  if (tipo === "interactive") {
    const i = obj(m.interactive);
    return str(obj(i.button_reply).title) || str(obj(i.list_reply).title) || "[respuesta interactiva]";
  }
  return `[${tipo || "mensaje"}]`; // imagen, audio, documento, etc.: se registra el tipo, no el contenido
}

export function extraerEventos(payload: unknown, phoneNumberId: string): { mensajes: MensajeEntrante[]; estados: EstadoSaliente[] } {
  const mensajes: MensajeEntrante[] = [];
  const estados: EstadoSaliente[] = [];

  for (const entrada of arr(obj(payload).entry)) {
    for (const cambio of arr(obj(entrada).changes)) {
      const c = obj(cambio);
      if (c.field !== "messages") continue;
      const valor = obj(c.value);

      // Si el webhook recibe eventos de otro número de la misma cuenta, se ignoran
      const destino = str(obj(valor.metadata).phone_number_id);
      if (phoneNumberId && destino && destino !== phoneNumberId) continue;

      for (const m of arr(valor.messages)) {
        const mm = obj(m);
        if (!str(mm.id) || !str(mm.from)) continue;
        mensajes.push({ waId: str(mm.id), de: str(mm.from), texto: textoDe(mm), tipo: str(mm.type), fecha: fechaDe(mm.timestamp) });
      }

      for (const s of arr(valor.statuses)) {
        const ss = obj(s);
        const estado = str(ss.status);
        if (!str(ss.id) || !["sent", "delivered", "read", "failed"].includes(estado)) continue;
        const e0 = obj(arr(ss.errors)[0]);
        estados.push({
          waId: str(ss.id),
          estado: estado as EstadoSaliente["estado"],
          fecha: fechaDe(ss.timestamp),
          error: estado === "failed" ? (str(e0.title) || str(e0.message) || "Falló el envío").slice(0, 300) : undefined,
        });
      }
    }
  }
  return { mensajes, estados };
}
