import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { AppShell } from "@/components/layout/AppShell";

export default async function ProfesorLayout({ children }: { children: React.ReactNode }) {
  const session = await sesionActiva();

  if (!session) redirect("/login");
  if (!["SUPER_ADMIN", "ADMIN", "PROFESOR"].includes(session.user.role)) redirect("/no-autorizado");

  return <AppShell rol="PROFESOR">{children}</AppShell>;
}
