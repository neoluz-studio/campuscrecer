import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function NoAutorizadoPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-papel p-8">
      <div className="text-center max-w-sm">
        <div className="w-14 h-14 rounded-full bg-peligro/10 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="text-peligro" size={26} />
        </div>
        <h1 className="font-display text-xl text-institucional-950 mb-2">No tenés acceso a esta sección</h1>
        <p className="text-sm text-institucional-700/70 mb-6">
          Tu rol no tiene permisos para ver esta página. Si creés que es un error, contactá a administración.
        </p>
        <Link
          href="/"
          className="inline-block rounded-card bg-institucional-900 text-white text-sm font-medium px-5 py-2.5 hover:bg-institucional-800"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
