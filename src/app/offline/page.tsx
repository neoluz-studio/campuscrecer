import { Logo } from "@/components/marca/Logo";

export const metadata = { title: "Sin conexión | Crecer Instituto" };

export default function OfflinePage() {
  return (
    <main className="min-h-[100dvh] flex flex-col items-center justify-center text-center px-6">
      <Logo size={64} />
      <h1 className="font-display text-2xl text-gris-950 mt-6">Sin conexión</h1>
      <p className="text-gris-600 mt-2 max-w-xs">No pudimos conectarnos al campus. Revisá tu internet y volvé a intentar.</p>
    </main>
  );
}
