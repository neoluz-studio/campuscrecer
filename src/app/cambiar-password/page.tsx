"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { rutaHomePorRol } from "@/lib/permissions";
import { Role } from "@prisma/client";

export default function CambiarPasswordPage() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [passwordActual, setPasswordActual] = useState("");
  const [passwordNueva, setPasswordNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (passwordNueva !== confirmar) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setCargando(true);
    const res = await fetch("/api/cambiar-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passwordActual, passwordNueva }),
    });
     const data = await res.json();
    setCargando(false);

    if (!res.ok) {
      setError(data.error ?? "Error al cambiar la contraseña");
      return;
    }

    // La contraseña cambió: el servidor cerró todas las sesiones anteriores, así que se vuelve a ingresar.
    await signOut({ callbackUrl: "/login?cambio=ok" });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-papel p-8">
      <div className="w-full max-w-sm bg-white rounded-card border border-institucional-100 p-8">
        <h1 className="font-display text-xl text-institucional-950 mb-1">Creá tu nueva contraseña</h1>
        <p className="text-sm text-institucional-700/70 mb-6">
          Es tu primer ingreso. Por seguridad, tenés que definir una contraseña propia.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-institucional-900 mb-1.5">
              Contraseña temporal actual
            </label>
            <input
              type="password"
              required
              value={passwordActual}
              onChange={(e) => setPasswordActual(e.target.value)}
              className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-institucional-900 mb-1.5">Nueva contraseña</label>
            <input
              type="password"
              required
              value={passwordNueva}
              onChange={(e) => setPasswordNueva(e.target.value)}
              className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
            />
            <p className="mt-1 text-xs text-institucional-700/50">Mínimo 8 caracteres, con mayúscula y número.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-institucional-900 mb-1.5">Confirmar contraseña</label>
            <input
              type="password"
              required
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              className="w-full rounded-card border border-institucional-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-acento-500/60"
            />
          </div>

          {error && (
            <div className="rounded-card bg-peligro/10 border border-peligro/20 px-3.5 py-2.5 text-sm text-peligro">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full rounded-card bg-institucional-900 text-white text-sm font-medium py-2.5 hover:bg-institucional-800 disabled:opacity-60"
          >
            {cargando ? "Guardando..." : "Guardar y continuar"}
          </button>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full text-xs text-institucional-700/60 hover:text-institucional-900"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
