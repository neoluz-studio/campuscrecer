import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { rutaHomePorRol } from "@/lib/permissions";
import { Role } from "@prisma/client";

export default async function Home() {
  const session = await sesionActiva();

  if (session?.user) {
    redirect(rutaHomePorRol(session.user.role as Role));
  }

  redirect("/login");
}
