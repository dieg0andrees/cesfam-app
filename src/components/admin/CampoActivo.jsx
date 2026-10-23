import StatusBadge from './StatusBadge';

/**
 * CampoActivo — Campo "activo" de los formularios de mantenedor.
 * Al crear se muestra como casilla; al editar solo informa la situación actual,
 * porque el cambio se hace desde el listado (con confirmación al deshabilitar).
 */
export default function CampoActivo({ modo, activo, onChange, etiqueta = 'Habilitado' }) {
  if (modo === 'crear') {
    return (
      <label className="checkbox-container admin-span-2" style={{ paddingLeft: '1.75rem', fontSize: '0.9rem' }}>
        {etiqueta}
        <input type="checkbox" checked={activo} onChange={(e) => onChange(e.target.checked)} />
        <span className="checkmark" style={{ top: '0px' }}></span>
      </label>
    );
  }

  return (
    <div
      className="admin-span-2"
      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--text-muted)' }}
    >
      <span>Situación actual:</span>
      <StatusBadge activo={activo} />
      <span>(se cambia con el botón Habilitar / Deshabilitar del listado)</span>
    </div>
  );
}
