import type { NextAuthConfig } from "next-auth";

/**
 * Parte de la configuración de autenticación SIN dependencias pesadas (sin Prisma ni bcrypt).
 * La usa el middleware, que corre en cada pedido: así se mantiene liviano y rápido.
 * La verificación de usuario y contraseña vive en lib/auth.ts (solo servidor Node).
 */
export const authConfig = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 }, // 8 horas
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.role = user.role;
        token.username = user.username;
        token.debeCambiarPass = user.debeCambiarPass;
        token.id = user.id;
        // Marca propia: el `iat` estándar se renueva en cada re-firma del token, esta no.
        token.sesionDesde = Math.floor(Date.now() / 1000);
      }

      if (trigger === "update" && session?.debeCambiarPass !== undefined) {
        token.debeCambiarPass = session.debeCambiarPass;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.username = token.username as string;
        session.user.debeCambiarPass = token.debeCambiarPass as boolean;
        session.user.sesionDesde = (token.sesionDesde as number | undefined) ?? 0;
      }

      return session;
    },
  },
} satisfies NextAuthConfig;
