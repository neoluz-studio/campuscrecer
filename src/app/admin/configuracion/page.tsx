import { redirect } from "next/navigation";
import { sesionActiva } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { NuevoStaffForm } from "./NuevoStaffForm";
import { Badge, tonoDeEstado } from "@/components/ui/Badge";

export default async function ConfiguracionPage() {
  const session = await sesionActiva();
  if (session?.user.role !== "SUPER_ADMIN") {
    redirect("/no-autorizado");
  }

  const staff = await prisma.usuario.findMany({
    where: { role: { in: ["ADMIN", "PROFESOR"] } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="font-display text-xl text-institucional-950 mb-1">Configuración general</h2>
        <p className="text-sm text-institucional-700/70">
          Como Super Administrador, podés crear cuentas de administradores y profesores.
        </p>
      </div>

      <NuevoStaffForm />

      <div className="bg-white border border-institucional-100 rounded-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-institucional-100">
          <h3 className="font-display text-base text-institucional-950">Equipo</h3>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {staff.map((u) => (
              <tr key={u.id} className="border-b border-institucional-100 last:border-0">
                <td className="px-5 py-3">
                  <p className="font-medium text-institucional-950">
                    {u.nombre} {u.apellido}
                  </p>
                  <p className="text-xs text-institucional-700/50">{u.email}</p>
                </td>
                <td className="px-5 py-3 text-institucional-700/70">{u.role === "ADMIN" ? "Administrador" : "Profesor"}</td>
                <td className="px-5 py-3">
                  <Badge tono={tonoDeEstado(u.estado)}>{u.estado}</Badge>
                </td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr>
                <td className="px-5 py-8 text-center text-institucional-700/50">Todavía no hay administradores ni profesores cargados.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
