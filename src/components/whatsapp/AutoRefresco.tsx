"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Vuelve a pedir los datos del servidor cada tanto (solo con la pestaña visible). */
export function AutoRefresco({ cadaSegundos = 20 }: { cadaSegundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, cadaSegundos * 1000);
    return () => clearInterval(id);
  }, [router, cadaSegundos]);
  return null;
}
