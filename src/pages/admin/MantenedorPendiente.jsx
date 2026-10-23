import { Construction } from 'lucide-react';

/**
 * MantenedorPendiente — Marcador temporal para los mantenedores aún no implementados
 * en el portal de administración. Se reemplaza por la página real en la siguiente etapa.
 */
export default function MantenedorPendiente({ titulo }) {
  return (
    <>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">{titulo}</h1>
          <span className="page-subtitle">Mantenedor en construcción.</span>
        </div>
      </div>
      <div className="table-card">
        <div className="empty-state" style={{ padding: '4rem 1rem' }}>
          <div className="empty-state-icon">
            <Construction size={28} />
          </div>
          <h3 className="empty-state-title">Próximamente</h3>
          <p className="empty-state-desc">Este mantenedor se implementará en la siguiente etapa del portal.</p>
        </div>
      </div>
    </>
  );
}
