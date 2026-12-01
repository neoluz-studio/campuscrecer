"use client";

import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { Topbar } from "./Topbar";

const TITULOS: Record<string, string> = {
  "/admin": "Panel general",
  "/admin/alumnos": "Alumnos",
  "/admin/cursos": "Cursos",
  "/admin/cursadas": "Cursadas",
  "/admin/vencimientos": "Vencimientos de carnets",
  "/admin/carnets": "Carnets",
  "/admin/certificados": "Certificados",
  "/admin/pagos": "Pagos",
  "/admin/notificaciones": "Notificaciones",
  "/admin/whatsapp": "WhatsApp",
  "/admin/auditoria": "Auditoría",
  "/admin/configuracion": "Configuración",
  "/profesor": "Mis cursos",
  "/profesor/cursadas": "Mis cursadas",
  "/alumno": "Mi panel",
  "/alumno/cursos": "Mis cursos",
  "/alumno/carnet": "Mi carnet",
  "/alumno/certificados": "Mis certificados",
  "/alumno/notificaciones": "Avisos",
};

function tituloParaRuta(pathname: string): string {
  if (TITULOS[pathname]) return TITULOS[pathname];
  const coincidencia = Object.keys(TITULOS)
    .filter((r) => pathname.startsWith(r))
    .sort((a, b) => b.length - a.length)[0];
  return coincidencia ? TITULOS[coincidencia] : "Campus Virtual";
}

export function TopbarSesion() {
  const { data: session } = useSession();
  const pathname = usePathname();

  if (!session?.user) return null;

  return <Topbar titulo={tituloParaRuta(pathname)} nombre={session.user.name ?? session.user.username} rol={session.user.role} />;
}
