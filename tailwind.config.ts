import type { Config } from "tailwindcss";

/**
 * Identidad Crecer Instituto: turquesa + celeste + grises + blanco.
 * Los nombres "institucional" y "acento" son los que ya usa todo el código:
 * se mantienen como alias para que la identidad cambie sin reescribir cada pantalla.
 */
const turquesa = {
  50: "#E8F9FA", 100: "#C9F0F2", 200: "#9CE3E8", 300: "#66D3DA", 400: "#34C0C9",
  500: "#12A9B4", 600: "#0A8B95", 700: "#08717A", 800: "#0A5A62", 900: "#0B4950",
};
const celeste = {
  50: "#EEF8FE", 100: "#D9EEFB", 200: "#B4DEF6", 300: "#84C8F0", 400: "#54B0E8",
  500: "#2C98DD", 600: "#1A7DBF", 700: "#176497",
};
const gris = {
  50: "#F4F8FA", 100: "#E6EDF1", 200: "#D3DEE4", 300: "#B6C6CF", 400: "#94A8B4",
  500: "#5E7482", 600: "#4D6371", 700: "#435864", 800: "#2D414C", 900: "#1C2E38", 950: "#101E26",
};

const config: Config = {
  content: ["./src/components/**/*.{js,ts,jsx,tsx,mdx}", "./src/app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        turquesa,
        celeste,
        gris,
        // Alias de compatibilidad (todo el código existente usa estos nombres)
        institucional: {
          950: gris[950], 900: turquesa[800], 800: turquesa[700], 700: gris[700],
          600: gris[600], 100: gris[100], 50: gris[50],
        },
        acento: { 600: turquesa[700], 500: turquesa[500], 400: turquesa[400], 100: turquesa[100] },
        papel: "#F2F8FA",
        exito: "#1B8A5A",
        alerta: "#A86400",
        peligro: "#C0392B",
      },
      fontFamily: {
        display: ["var(--font-sora)", "system-ui", "sans-serif"],
        sans: ["var(--font-figtree)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "14px",
        panel: "24px",
        hoja: "28px 28px 28px 8px",
        hoja2: "8px 28px 28px 28px",
      },
      boxShadow: {
        suave: "0 1px 2px rgba(16,30,38,.04), 0 10px 28px -10px rgba(16,30,38,.10)",
        flotante: "0 18px 50px -16px rgba(10,139,149,.32)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        entrada: { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "none" } },
        subir: { "0%,12%": { transform: "translateY(0)" }, "55%,100%": { transform: "translateY(-74px)" } },
        trazo: { from: { strokeDashoffset: "var(--largo)" }, to: { strokeDashoffset: "var(--resto)" } },
      },
      animation: {
        entrada: "entrada .5s cubic-bezier(.2,.7,.2,1) both",
        subir: "subir 2.6s cubic-bezier(.45,.05,.2,1) .4s both",
        trazo: "trazo 1.1s cubic-bezier(.3,.7,.2,1) .15s both",
      },
    },
  },
  plugins: [],
};
export default config;
