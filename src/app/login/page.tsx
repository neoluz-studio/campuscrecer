import { Suspense } from "react";
import { Logo } from "@/components/marca/Logo";
import { Autoelevador } from "@/components/marca/Autoelevador";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Ingresar | Crecer Instituto" };

export default function LoginPage() {
  return (
    <div className="min-h-[100dvh] grid lg:grid-cols-[1.05fr_1fr]">
      {/* Panel de marca */}
      <section className="hidden lg:flex flex-col justify-between relative overflow-hidden rounded-r-[56px] bg-gradient-to-br from-celeste-600 via-turquesa-600 to-turquesa-800 text-white p-14">
        <div className="absolute -right-28 -top-28 h-96 w-96 rounded-full bg-white/10" />
        <div className="absolute right-20 bottom-40 h-40 w-40 rounded-[40%_60%_55%_45%] bg-turquesa-300/20" />

        <div className="relative flex items-center gap-3">
          <Logo size={44} />
          <span className="font-display text-xl font-semibold">Crecer Instituto</span>
        </div>

        <div className="relative">
          <Autoelevador className="w-full max-w-[520px] -ml-2" />
          <h1 className="font-display text-4xl font-semibold leading-tight mt-6 max-w-md">Tu carnet y tus cursos, siempre a mano.</h1>
          <p className="mt-3 text-white/85 max-w-md leading-relaxed">
            Consultá tu cursada, descargá tu carnet y tus certificados, y enterate a tiempo cuándo tenés que renovar.
          </p>
        </div>

        <p className="relative text-xs text-white/60">© {new Date().getFullYear()} Crecer Instituto</p>
      </section>

      {/* Formulario */}
      <main className="flex flex-col">
        <div className="lg:hidden bg-gradient-to-br from-celeste-600 to-turquesa-600 text-white px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-10 rounded-b-[36px]">
          <div className="flex items-center gap-3">
            <Logo size={40} />
            <span className="font-display text-lg font-semibold">Crecer Instituto</span>
          </div>
          <p className="mt-5 font-display text-2xl font-semibold leading-snug max-w-[16rem]">Tu carnet y tus cursos, siempre a mano.</p>
        </div>

        <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-sm">
            <h2 className="font-display text-2xl font-semibold text-gris-950">Ingresar al campus</h2>
            <p className="text-sm text-gris-600 mt-1 mb-8">Usá el usuario y la contraseña que te dio el instituto.</p>
            <Suspense>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
