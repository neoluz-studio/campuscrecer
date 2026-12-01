"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/marca/Logo";

const ETIQUETAS_ROL: Record<string, string> = {
  SUPER_ADMIN: "Super administrador",
  ADMIN: "Administrador",
  PROFESOR: "Profesor",
  ALUMNO: "Alumno",
};

export function Topbar({ titulo, nombre, rol }: { titulo: string; nombre: string; rol: string }) {
  const iniciales = nombre.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-white/75 backdrop-blur-xl border-b border-gris-100 pt-[env(safe-area-inset-top)]">
      <div className="h-16 flex items-center justify-between px-4 sm:px-6 md:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <Logo size={30} className="md:hidden shrink-0" />
          <h1 className="font-display text-lg font-semibold text-gris-950 truncate">{titulo}</h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block leading-tight">
            <p className="text-sm font-semibold text-gris-900">{nombre}</p>
            <p className="text-xs text-gris-500">{ETIQUETAS_ROL[rol] ?? rol}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-celeste-500 to-turquesa-500 text-white text-xs font-semibold grid place-items-center" aria-hidden>
            {iniciales}
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="hidden md:grid h-10 w-10 place-items-center rounded-full text-gris-500 hover:bg-gris-50 hover:text-peligro transition-colors"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
