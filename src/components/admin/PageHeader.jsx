import { Plus } from 'lucide-react';

/**
 * PageHeader — Título de página del portal de administración, con botón "Agregar" opcional.
 */
export default function PageHeader({ titulo, subtitulo, etiqueta = 'MANTENEDOR', textoAgregar, onAgregar }) {
  return (
    <div className="page-header">
      <div className="page-title-group">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <h1 className="page-title">{titulo}</h1>
          {etiqueta && <span className="admin-pill">{etiqueta}</span>}
        </div>
        {subtitulo && <span className="page-subtitle">{subtitulo}</span>}
      </div>
      {onAgregar && (
        <button
          type="button"
          onClick={onAgregar}
          className="btn-search btn-search-primary"
          style={{ padding: '0.75rem 1.25rem', boxShadow: '0 4px 12px rgba(14, 165, 233, 0.25)', fontWeight: 700 }}
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>{textoAgregar}</span>
        </button>
      )}
    </div>
  );
}
