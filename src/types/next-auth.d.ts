import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role: string;
    username: string;
    debeCambiarPass: boolean;
  }

  interface Session {
    user: {
      id: string;
      role: string;
      username: string;
      debeCambiarPass: boolean;
      /** Segundos (epoch) en que se inició esta sesión. No cambia cuando NextAuth renueva el token. */
      sesionDesde: number;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    username: string;
    debeCambiarPass: boolean;
    sesionDesde: number;
  }
}
