import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { AppShell } from "@/components/layout/AppShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await sesionActiva();

  // Sin sesión activa (token vencido, cuenta pausada o bloqueada): volver a login.
  if (!session) redirect("/login");
  if (!["SUPER_ADMIN", "ADMIN"].includes(session.user.role)) redirect("/no-autorizado");

  return <AppShell rol={session.user.role as "SUPER_ADMIN" | "ADMIN"}>{children}</AppShell>;
}
