/** Esqueleto de carga: la pantalla responde al instante mientras llegan los datos. */
export function PanelSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-28 !rounded-card" />
        ))}
      </div>
      <div className="skeleton h-72 !rounded-panel" />
    </div>
  );
}
