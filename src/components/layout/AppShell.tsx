import { Sidebar } from "./Sidebar";
import { TopbarSesion } from "./TopbarSesion";

type Rol = "SUPER_ADMIN" | "ADMIN" | "PROFESOR" | "ALUMNO";

/** Estructura común de todas las áreas: navegación + barra superior + contenido. */
export function AppShell({ rol, children }: { rol: Rol; children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh]">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-card focus:bg-white focus:px-4 focus:py-2 focus:shadow-flotante">
        Saltar al contenido
      </a>
      <Sidebar rol={rol} />
      <div className="md:pl-[17.5rem] flex flex-col min-h-[100dvh]">
        <TopbarSesion />
        <main id="contenido" className="flex-1 w-full max-w-[1400px] mx-auto p-4 sm:p-6 md:px-8 pb-28 md:pb-10">
          {children}
        </main>
      </div>
    </div>
  );
}
