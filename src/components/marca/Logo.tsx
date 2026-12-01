import { useId } from "react";

/** Isotipo de Crecer: una "C" abierta sobre degradé celeste a turquesa. */
export function Logo({ size = 40, className }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="Crecer Instituto">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2C98DD" />
          <stop offset="1" stopColor="#12A9B4" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="19" fill={`url(#${id})`} />
      <path d="M43.6 21.4A15.5 15.5 0 1 0 43.6 42.6" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <circle cx="46.5" cy="32" r="3.6" fill="#fff" />
    </svg>
  );
}
