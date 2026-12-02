"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { rutaInternaSegura } from "@/lib/validacion";
import { Eye, EyeOff, Loader2 } from "lucide-react";

const schema = z.object({
  username: z.string().min(1, "Ingresá tu usuario"),
  password: z.string().min(1, "Ingresá tu contraseña"),
});

type FormValues = z.infer<typeof schema>;

// Claves = `code` que envía el servidor (ver lib/auth-errors.ts). "credentials" es el código por defecto
// de Auth.js cuando el usuario o la contraseña no coinciden, o la cuenta está bloqueada temporalmente.
const MENSAJES_ERROR: Record<string, string> = {
  credentials: "Usuario o contraseña incorrectos. Si superaste los intentos permitidos, esperá 15 minutos.",
  DEMASIADOS_INTENTOS: "Demasiados intentos desde tu conexión. Esperá unos minutos.",
  CUENTA_BLOQUEADA: "Tu cuenta está bloqueada. Contactá a administración.",
  CUENTA_PAUSADA: "Tu acceso está pausado. Contactá a administración.",
  default: "Ocurrió un error al iniciar sesión. Intentá nuevamente.",
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormValues) {
    setCargando(true);
    setErrorGeneral(null);

    const resultado = await signIn("credentials", {
      username: data.username.trim().toLowerCase(),
      password: data.password,
      redirect: false,
    });

    setCargando(false);

    if (resultado?.error) {
      // `error` es siempre "CredentialsSignin"; el motivo concreto viene en `code`.
      const codigo = resultado.code ?? "";
      setErrorGeneral(MENSAJES_ERROR[codigo] ?? MENSAJES_ERROR.default);
      return;
    }

    // Solo se redirige a rutas internas: evita enviar al usuario a un sitio falso tras ingresar.
    router.push(rutaInternaSegura(searchParams.get("callbackUrl")));
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {searchParams.get("cambio") === "ok" && (
        <p role="status" className="rounded-card bg-exito/10 text-exito text-sm px-4 py-3">
          Contraseña actualizada. Ingresá con tu nueva contraseña.
        </p>
      )}
      <div>
        <label htmlFor="username" className="block text-sm font-medium text-institucional-900 mb-1.5">
          Usuario
        </label>
        <input
          id="username"
          type="text"
          autoComplete="username"
          placeholder="nombre.apellido"
          className="w-full rounded-card border border-gris-200 bg-white px-4 py-3.5 text-sm text-institucional-950 placeholder:text-institucional-700/40 focus:outline-none focus:ring-4 focus:ring-turquesa-500/15 focus:border-turquesa-500 transition-shadow"
          {...register("username")}
        />
        {errors.username && <p className="mt-1 text-xs text-peligro">{errors.username.message}</p>}
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-institucional-900 mb-1.5">
          Contraseña
        </label>
        <div className="relative">
          <input
            id="password"
            type={mostrarPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            className="w-full rounded-card border border-gris-200 bg-white px-4 py-3.5 pr-10 text-sm text-institucional-950 placeholder:text-institucional-700/40 focus:outline-none focus:ring-4 focus:ring-turquesa-500/15 focus:border-turquesa-500 transition-shadow"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setMostrarPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-institucional-700/50 hover:text-institucional-900"
            aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {mostrarPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {errors.password && <p className="mt-1 text-xs text-peligro">{errors.password.message}</p>}
      </div>

      {errorGeneral && (
        <div className="rounded-card bg-peligro/10 border border-peligro/20 px-3.5 py-2.5 text-sm text-peligro">
          {errorGeneral}
        </div>
      )}

      <button
        type="submit"
        disabled={cargando}
        className="w-full flex items-center justify-center gap-2 rounded-card bg-gradient-to-r from-turquesa-600 to-celeste-600 text-white text-sm font-semibold py-3.5 shadow-flotante hover:brightness-110 active:scale-[.99] transition disabled:opacity-60"
      >
        {cargando && <Loader2 size={16} className="animate-spin" />}
        {cargando ? "Ingresando..." : "Ingresar"}
      </button>

      <p className="text-xs text-center text-institucional-700/60 pt-2">
        ¿Problemas para ingresar? Contactá a administración de Crecer Instituto.
      </p>
    </form>
  );
}
