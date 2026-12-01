import { Role } from "@prisma/client";

/**
 * Matriz de permisos del sistema.
 * Cada acción declara qué roles pueden ejecutarla.
 * Esta es la ÚNICA fuente de verdad para autorización — tanto el middleware
 * como las API routes y los componentes de servidor deben consultarla acá,
 * nunca hardcodear un chequeo de rol en otro lugar.
 */
export const PERMISOS = {
  // Gestión de usuarios administrativos
  CREAR_ADMIN: [Role.SUPER_ADMIN],
  CONFIGURACION_GENERAL: [Role.SUPER_ADMIN],

  // Gestión de alumnos
  CREAR_ALUMNO: [Role.SUPER_ADMIN, Role.ADMIN],
  EDITAR_ALUMNO: [Role.SUPER_ADMIN, Role.ADMIN],
  PAUSAR_ALUMNO: [Role.SUPER_ADMIN, Role.ADMIN],
  RESETEAR_PASSWORD: [Role.SUPER_ADMIN, Role.ADMIN],
  VER_TODOS_ALUMNOS: [Role.SUPER_ADMIN, Role.ADMIN],

  // Gestión de cursos
  CREAR_CURSO: [Role.SUPER_ADMIN, Role.ADMIN],
  EDITAR_CURSO: [Role.SUPER_ADMIN, Role.ADMIN],
  ELIMINAR_CURSO: [Role.SUPER_ADMIN, Role.ADMIN],
  // Estructurar módulos y cargar clases/materiales: el profesor también puede
  // hacerlo, pero SOLO dentro de sus propios cursos (verificado en cada route).
  ESTRUCTURAR_CURSO: [Role.SUPER_ADMIN, Role.ADMIN, Role.PROFESOR],
  SUBIR_CONTENIDO: [Role.SUPER_ADMIN, Role.ADMIN, Role.PROFESOR],

  // Carnets y certificados
  EMITIR_CARNET: [Role.SUPER_ADMIN, Role.ADMIN],
  EMITIR_CERTIFICADO: [Role.SUPER_ADMIN, Role.ADMIN],

  // Pagos
  GESTIONAR_PAGOS: [Role.SUPER_ADMIN, Role.ADMIN],

  // Sedes y cursadas (el profesor ve y carga resultados SOLO de sus propias cursadas)
  GESTIONAR_SEDES: [Role.SUPER_ADMIN, Role.ADMIN],
  GESTIONAR_CURSADAS: [Role.SUPER_ADMIN, Role.ADMIN],
  VER_CURSADAS_PROPIAS: [Role.SUPER_ADMIN, Role.ADMIN, Role.PROFESOR],
  CARGAR_RESULTADOS: [Role.SUPER_ADMIN, Role.ADMIN, Role.PROFESOR],

  // Buscador de alumnos para formularios (carnets, certificados, pagos)
  BUSCAR_ALUMNOS: [Role.SUPER_ADMIN, Role.ADMIN],

  // Auditoría: solo dueños / super administradores
  VER_AUDITORIA: [Role.SUPER_ADMIN],

  // WhatsApp
  VER_WHATSAPP: [Role.SUPER_ADMIN, Role.ADMIN],
  ENVIAR_WHATSAPP: [Role.SUPER_ADMIN, Role.ADMIN],

  // Legajo y comunicación
  GESTIONAR_DOCUMENTACION: [Role.SUPER_ADMIN, Role.ADMIN],
  VER_NOTIFICACIONES: [Role.SUPER_ADMIN, Role.ADMIN],
  ENVIAR_AVISOS: [Role.SUPER_ADMIN, Role.ADMIN],

  // Estadísticas
  VER_ESTADISTICAS: [Role.SUPER_ADMIN, Role.ADMIN],
} as const;

export type PermisoKey = keyof typeof PERMISOS;

export function tienePermiso(role: Role | undefined, permiso: PermisoKey): boolean {
  if (!role) return false;
  return (PERMISOS[permiso] as readonly Role[]).includes(role);
}

/** Ruta de "home" por defecto para cada rol al iniciar sesión. */
export function rutaHomePorRol(role: Role): string {
  switch (role) {
    case Role.SUPER_ADMIN:
    case Role.ADMIN:
      return "/admin";
    case Role.PROFESOR:
      return "/profesor";
    case Role.ALUMNO:
      return "/alumno";
    default:
      return "/login";
  }
}
