/**
 * StatusBadge — Insignia de estado.
 *   <StatusBadge activo={true} />                     → "Activo" / "Inactivo"
 *   <StatusBadge etiqueta="Agendada" color="#f59e0b" /> → badge con color personalizado
 */
export default function StatusBadge({ activo, etiqueta, color }) {
  if (color) {
    return (
      <span
        className="badge"
        style={{
          backgroundColor: `${color}1f`,
          // Texto oscurecido para mantener contraste con colores claros (ej. ámbar).
          color: `color-mix(in srgb, ${color} 65%, #0f172a)`,
          border: `1px solid ${color}55`,
          gap: '0.4rem',
          textTransform: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        <span
          aria-hidden="true"
          style={{ width: '0.5rem', height: '0.5rem', borderRadius: '50%', backgroundColor: color }}
        />
        {etiqueta}
      </span>
    );
  }

  return (
    <span className={`badge ${activo ? 'badge-success' : 'badge-danger'}`}>
      {etiqueta ?? (activo ? 'Activo' : 'Inactivo')}
    </span>
  );
}
