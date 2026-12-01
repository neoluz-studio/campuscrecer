import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { AppShell } from "@/components/layout/AppShell";

export default async function AlumnoLayout({ children }: { children: React.ReactNode }) {
  const session = await sesionActiva();

  if (!session) redirect("/login");
  if (!["SUPER_ADMIN", "ADMIN", "ALUMNO"].includes(session.user.role)) redirect("/no-autorizado");

  return <AppShell rol="ALUMNO">{children}</AppShell>;
}
