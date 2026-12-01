"use client";

import { useEffect, useState } from "react";

/** Número que se cuenta desde 0 al cargar (sin movimiento si el usuario pidió reducirlo). */
export function Contador({ valor }: { valor: number }) {
  const [n, setN] = useState(valor);

  useEffect(() => {
    if (valor === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const inicio = performance.now();
    const duracion = 750;
    let raf = 0;
    const paso = (t: number) => {
      const p = Math.min((t - inicio) / duracion, 1);
      setN(Math.round(valor * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(paso);
    };
    setN(0);
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [valor]);

  return <>{n.toLocaleString("es-AR")}</>;
}
