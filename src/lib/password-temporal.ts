import crypto from "crypto";

/** Contraseña temporal aleatoria. Sin caracteres ambiguos (0/O, 1/l/I) para poder dictarla o copiarla sin errores. */
export function generarPasswordTemporal(longitud = 10): string {
  const alfabeto = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let resultado = "";
  for (let i = 0; i < longitud; i++) {
    // randomInt elige de forma uniforme (bytes % 54 favorecía ligeramente a algunos caracteres)
    resultado += alfabeto[crypto.randomInt(alfabeto.length)];
  }
  return resultado;
}
