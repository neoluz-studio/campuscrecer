/**
 * Campos de Usuario que PUEDEN salir en una respuesta de API o llegar a un
 * componente de cliente. Excluye passwordHash, intentosFallidos y bloqueadoHasta.
 * Nunca usar `usuario: true` en una query cuyo resultado se serialice hacia afuera.
 */
export const USUARIO_SEGURO = {
  id: true,
  username: true,
  email: true,
  nombre: true,
  apellido: true,
  role: true,
  estado: true,
  ultimoLogin: true,
  createdAt: true,
} as const;
