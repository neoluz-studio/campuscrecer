/**
 * Autoelevador dibujado en vectores. Al cargar la pantalla, las uñas suben un pallet
 * (una sola vez). Con "reducir movimiento" queda quieto con la carga elevada.
 */
export function Autoelevador({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 460 300" className={className} role="img" aria-label="Autoelevador levantando una carga" fill="none">
      <line x1="16" y1="262" x2="444" y2="262" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />

      {/* Cuerpo y contrapeso */}
      <path d="M68 238V170q0-22 22-22h118l32 42v48Z" fill="#fff" />
      <rect x="92" y="160" width="104" height="10" rx="5" fill="#9CE3E8" />
      {/* Cabina */}
      <path d="M112 150V94M206 150V94" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <rect x="100" y="84" width="118" height="11" rx="5.5" fill="#fff" />
      <rect x="126" y="126" width="34" height="26" rx="7" fill="#B4DEF6" />
      <path d="M192 150l-10-28" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      {/* Mástil */}
      <rect x="262" y="66" width="11" height="196" rx="5.5" fill="#fff" />
      <rect x="278" y="84" width="8" height="178" rx="4" fill="#fff" fillOpacity=".7" />

      {/* Uñas + carga (se elevan) */}
      <g className="animate-subir">
        <rect x="286" y="196" width="9" height="58" rx="4" fill="#fff" />
        <rect x="294" y="246" width="124" height="9" rx="3.5" fill="#fff" />
        <rect x="312" y="186" width="98" height="60" rx="8" fill="#C9F0F2" />
        <path d="M312 206h98M312 226h98M345 186v60M378 186v60" stroke="#12A9B4" strokeOpacity=".35" strokeWidth="3" />
      </g>

      {/* Ruedas */}
      <circle cx="240" cy="236" r="26" fill="#1C2E38" />
      <circle cx="240" cy="236" r="10" fill="#fff" />
      <circle cx="96" cy="246" r="16" fill="#1C2E38" />
      <circle cx="96" cy="246" r="6" fill="#fff" />
    </svg>
  );
}
