"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard, Users, BookOpen, IdCard, Award, Wallet, Settings, Bell,
  CalendarDays, AlarmClock, Menu, LogOut, X, MessageCircle, ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/marca/Logo";

interface ItemNav {
  href: string;
  label: string;
  /** Etiqueta corta para la barra inferior del celular */
  corta?: string;
  icon: React.ElementType;
  /** Solo lo ven los super administradores (dueños) */
  soloSuper?: boolean;
}

const NAV_ADMIN: ItemNav[] = [
  { href: "/admin", label: "Panel general", corta: "Panel", icon: LayoutDashboard },
  { href: "/admin/alumnos", label: "Alumnos", icon: Users },
  { href: "/admin/cursadas", label: "Cursadas", icon: CalendarDays },
  { href: "/admin/vencimientos", label: "Vencimientos", corta: "Vencen", icon: AlarmClock },
  { href: "/admin/cursos", label: "Cursos", icon: BookOpen },
  { href: "/admin/carnets", label: "Carnets", icon: IdCard },
  { href: "/admin/certificados", label: "Certificados", icon: Award },
  { href: "/admin/pagos", label: "Pagos", icon: Wallet },
  { href: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { href: "/admin/notificaciones", label: "Notificaciones", icon: Bell },
  { href: "/admin/auditoria", label: "Auditoría", corta: "Auditoría", icon: ShieldCheck, soloSuper: true },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings },
];

const NAV_PROFESOR: ItemNav[] = [
  { href: "/profesor/cursadas", label: "Mis cursadas", corta: "Cursadas", icon: CalendarDays },
  { href: "/profesor", label: "Mis cursos", corta: "Cursos", icon: BookOpen },
];

const NAV_ALUMNO: ItemNav[] = [
  { href: "/alumno", label: "Mi panel", corta: "Inicio", icon: LayoutDashboard },
  { href: "/alumno/carnet", label: "Mi carnet", corta: "Carnet", icon: IdCard },
  { href: "/alumno/certificados", label: "Mis certificados", corta: "Diplomas", icon: Award },
  { href: "/alumno/cursos", label: "Mis cursos", corta: "Cursos", icon: BookOpen },
  { href: "/alumno/notificaciones", label: "Avisos", icon: Bell },
];

const RAIZ = ["/admin", "/alumno", "/profesor"];
const MAX_EN_BARRA = 4; // si hay más ítems, el resto va en "Más"

function estaActivo(pathname: string, href: string) {
  if (href === "/profesor") return pathname === href || pathname.startsWith("/profesor/cursos");
  if (RAIZ.includes(href)) return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar({ rol }: { rol: "SUPER_ADMIN" | "ADMIN" | "PROFESOR" | "ALUMNO" }) {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const items = (rol === "PROFESOR" ? NAV_PROFESOR : rol === "ALUMNO" ? NAV_ALUMNO : NAV_ADMIN).filter((i) => !i.soloSuper || rol === "SUPER_ADMIN");
  const enBarra = items.length > MAX_EN_BARRA + 1 ? items.slice(0, MAX_EN_BARRA) : items;
  const hayMas = items.length > enBarra.length;

  useEffect(() => setAbierto(false), [pathname]);
  useEffect(() => {
    if (!abierto) return;
    cerrarRef.current?.focus();
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [abierto]);

  return (
    <>
      {/* Escritorio: panel flotante */}
      <aside className="hidden md:flex fixed left-4 top-4 bottom-4 w-64 flex-col rounded-panel bg-white border border-gris-100 shadow-suave z-30">
        <div className="flex items-center gap-3 px-5 h-20">
          <Logo size={38} />
          <div className="leading-tight">
            <p className="font-display text-[15px] font-semibold text-gris-950">Crecer</p>
            <p className="text-xs text-gris-500">Instituto · Campus</p>
          </div>
        </div>

        <nav className="flex-1 px-3 pb-4 space-y-1 overflow-y-auto scrollbar-fina" aria-label="Navegación principal">
          {items.map((item) => {
            const activo = estaActivo(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-3 px-3.5 py-2.5 rounded-card text-sm transition-colors",
                  activo
                    ? "bg-gradient-to-r from-turquesa-50 to-celeste-50 text-turquesa-800 font-semibold"
                    : "text-gris-600 hover:bg-gris-50 hover:text-gris-900"
                )}
              >
                {activo && <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-full bg-turquesa-500" />}
                <Icon size={17} className={activo ? "text-turquesa-600" : undefined} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 rounded-hoja bg-gradient-to-br from-celeste-500 to-turquesa-500 text-white p-4">
          <p className="font-display text-sm font-semibold">Formación que se nota</p>
          <p className="text-xs text-white/80 mt-1">Cursos de autoelevadores con certificado y carnet.</p>
        </div>
      </aside>

      {/* Celular y tablet: barra inferior tipo app */}
      <nav
        aria-label="Navegación principal"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 backdrop-blur-xl border-t border-gris-100 area-segura-inferior"
      >
        <ul className="flex items-stretch justify-around px-2 pt-1.5 pb-1.5">
          {enBarra.map((item) => {
            const activo = estaActivo(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href} className="flex-1">
                <Link href={item.href} aria-current={activo ? "page" : undefined} className="flex flex-col items-center gap-0.5 py-1 min-h-[48px]">
                  <span className={cn("flex h-8 w-14 items-center justify-center rounded-full transition-colors", activo ? "bg-turquesa-100 text-turquesa-700" : "text-gris-500")}>
                    <Icon size={20} />
                  </span>
                  <span className={cn("text-[11px] leading-none", activo ? "font-semibold text-turquesa-800" : "text-gris-500")}>{item.corta ?? item.label}</span>
                </Link>
              </li>
            );
          })}
          {hayMas && (
            <li className="flex-1">
              <button onClick={() => setAbierto(true)} className="w-full flex flex-col items-center gap-0.5 py-1 min-h-[48px]" aria-haspopup="dialog">
                <span className="flex h-8 w-14 items-center justify-center rounded-full text-gris-500"><Menu size={20} /></span>
                <span className="text-[11px] leading-none text-gris-500">Más</span>
              </button>
            </li>
          )}
        </ul>
      </nav>

      {abierto && (
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menú">
          <button className="absolute inset-0 bg-gris-950/40" aria-label="Cerrar menú" onClick={() => setAbierto(false)} tabIndex={-1} />
          <div className="absolute bottom-0 inset-x-0 bg-white rounded-t-[28px] p-5 area-segura-inferior animate-entrada">
            <div className="flex items-center justify-between mb-4">
              <p className="font-display font-semibold text-gris-950">Menú</p>
              <button ref={cerrarRef} onClick={() => setAbierto(false)} className="h-10 w-10 grid place-items-center rounded-full bg-gris-50 text-gris-700" aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {items.map((item) => {
                const Icon = item.icon;
                const activo = estaActivo(pathname, item.href);
                return (
                  <Link key={item.href} href={item.href} className={cn("flex flex-col items-center gap-2 rounded-card p-3 text-center text-xs", activo ? "bg-turquesa-50 text-turquesa-800 font-semibold" : "bg-gris-50 text-gris-700")}>
                    <Icon size={20} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <button onClick={() => signOut({ callbackUrl: "/login" })} className="mt-4 w-full flex items-center justify-center gap-2 rounded-card border border-gris-200 py-3 text-sm font-medium text-gris-700">
              <LogOut size={16} /> Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </>
  );
}
