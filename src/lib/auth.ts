import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compararPassword, hashPassword } from "@/lib/hash";
import { prisma } from "@/lib/prisma";
import { EstadoUsuario } from "@prisma/client";
import { permitirIntentoLogin, registrarFalloLogin } from "@/lib/rate-limit";
import { ipDeHeaders } from "@/lib/audit";
import { authConfig } from "@/lib/auth.config";
import { CuentaBloqueadaError, CuentaPausadaError, DemasiadosIntentosError } from "@/lib/auth-errors";

// Hash descartable para igualar el tiempo de respuesta cuando el usuario no existe.
let hashFalso: string | null = null;
async function obtenerHashFalso() {
  hashFalso ??= await hashPassword("contraseña-inexistente");
  return hashFalso;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        username: { label: "Usuario", type: "text" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials, request) {
        const username = credentials?.username as string | undefined;
        const password = credentials?.password as string | undefined;

        if (!username || !password) return null;

        // Límite por IP: solo los fallos gastan cupo (ver permitirIntentoLogin)
        const ip = request ? ipDeHeaders(request.headers) : null;
        if (!(await permitirIntentoLogin(ip))) throw new DemasiadosIntentosError();

        const usuario = await prisma.usuario.findUnique({
          where: { username: username.trim().toLowerCase() },
        });

        // Siempre se compara contra un hash (real o descartable) para no revelar por
        // tiempo de respuesta si el usuario existe.
        const passwordValida = await compararPassword(password, usuario?.passwordHash ?? (await obtenerHashFalso()));
        if (!usuario) {
          await registrarFalloLogin(ip);
          return null;
        }

        const ahora = new Date();
        const bloqueado = usuario.bloqueadoHasta !== null && usuario.bloqueadoHasta > ahora;

        // Cuenta bloqueada temporalmente: respuesta genérica (no confirma que la cuenta exista).
        if (bloqueado) {
          await registrarFalloLogin(ip);
          return null;
        }

        if (!passwordValida) {
          // Si el bloqueo ya venció, el conteo arranca de cero (antes un solo error volvía a bloquear).
          const base = usuario.bloqueadoHasta !== null ? 0 : usuario.intentosFallidos;
          const intentos = base + 1;
          await prisma.usuario.update({
            where: { id: usuario.id },
            data: {
              intentosFallidos: intentos,
              bloqueadoHasta: intentos >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null,
            },
          });
          await registrarFalloLogin(ip);
          return null;
        }

        // Estados administrativos: solo se informan a quien acreditó la contraseña correcta.
        if (usuario.estado === EstadoUsuario.BLOQUEADO) throw new CuentaBloqueadaError();
        if (usuario.estado === EstadoUsuario.PAUSADO) throw new CuentaPausadaError();

        // Login correcto: resetea contador y actualiza último ingreso
        await prisma.usuario.update({
          where: { id: usuario.id },
          data: { intentosFallidos: 0, bloqueadoHasta: null, ultimoLogin: new Date() },
        });

        await prisma.logActividad.create({
          data: {
            usuarioId: usuario.id,
            accion: "LOGIN",
            entidad: "Usuario",
            entidadId: usuario.id,
          },
        });

        return {
          id: usuario.id,
          name: `${usuario.nombre} ${usuario.apellido}`,
          email: usuario.email,
          username: usuario.username,
          role: usuario.role,
          debeCambiarPass: usuario.debeCambiarPass,
        };
      },
    }),
  ],
});
