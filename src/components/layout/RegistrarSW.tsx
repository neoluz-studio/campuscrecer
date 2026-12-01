"use client";

import { useEffect } from "react";

/** Registra el service worker (solo en producción) para que el campus se pueda instalar como app. */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
