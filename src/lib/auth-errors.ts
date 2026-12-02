import { CredentialsSignin } from "next-auth";

/**
 * Errores de inicio de sesión con mensaje propio.
 *
 * Auth.js (v5) solo transmite al cliente los errores que heredan de `CredentialsSignin`:
 * el cliente recibe `error = "CredentialsSignin"` y el motivo concreto llega en `code`.
 * Un `throw new Error(...)` común no llega: se muestra como error genérico.
 */
export class DemasiadosIntentosError extends CredentialsSignin {
  code = "DEMASIADOS_INTENTOS";
}

export class CuentaBloqueadaError extends CredentialsSignin {
  code = "CUENTA_BLOQUEADA";
}

export class CuentaPausadaError extends CredentialsSignin {
  code = "CUENTA_PAUSADA";
}
